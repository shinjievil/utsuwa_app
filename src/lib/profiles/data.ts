import Dexie from 'dexie';
import localforage from 'localforage';
import { clearLookFiles } from '$lib/services/storage/looks';
import { UtsuwaDatabase } from '$lib/db/database';
import { listProfileTargets, storageFor } from '$lib/db/storage-inventory';
import { createDefaultCharacterState } from '$lib/engine/character-defaults';
import type { AppMode } from '$lib/types/character';
import { pauseRestoredActions } from './restored-actions';
import { restoreBackup } from './backup';
import { ORIGINAL, type Profile } from './catalog';
import type { StorySetup } from '$lib/story/story';
import { inspectProfile } from './directory';
import { copyUploadedModel } from './uploaded-models';
import { profileState, setProfileState, withCreationLock } from './profile-state';

export type NewProfile = {
	name: string;
	avatar: string;
	/** Set when the avatar is an uploaded model: the companion that has the file. */
	avatarFrom?: string;
	mode: AppMode;
	story?: StorySetup;
	/** «Asistente AI»: its instructions; chat and voice start switched on. */
	assistant?: string;
	provider?: { id: string; apiKey?: string; baseUrl?: string; model?: string };
	/** Story characters start with a voice. */
	speech?: { id: string; voiceId?: string; model?: string; language?: string; apiKey?: string; baseUrl?: string };
} | { name: string; backup: string; member?: number } | {
	name: string;
	// Recovery uses this module before a live database is bound. The file
	// picker supplies the importer so recovery never initializes chat stores.
	importInto(destination: UtsuwaDatabase): Promise<unknown>;
};

export async function discardProfile(id: string) {
	if (id === ORIGINAL) throw new Error('Protected original save');
	if (profileState(id) !== 'stage') setProfileState(id, 'erase');
	const storage = storageFor(id);
	const targets = listProfileTargets(storage, Object.keys(localStorage));
	for (const key of targets.localStorage) localStorage.removeItem(key);
	sessionStorage.removeItem(storage.sessionDraft);
	sessionStorage.removeItem(storage.sessionTranscript);
	await clearLookFiles(storage);
	await Dexie.delete(storage.indexedDb);
	for (const asset of targets.localforage) {
		await localforage.dropInstance({ name: asset.name });
	}
	setProfileState(id, null);
}

// No changes to the live directory until the new stores can be read back.
type Publish = (profile: Profile) => Promise<void>;
export function stageProfile(draft: NewProfile, publish: Publish) {
	return withCreationLock(() => prepareProfile(draft, publish));
}

async function prepareProfile(draft: NewProfile, publish: Publish) {
	const id = crypto.randomUUID();
	const names = storageFor(id);
	const profile: Profile = { id, name: draft.name.trim() };
	if (profileState(id) !== null || await Dexie.exists(names.indexedDb)) throw new Error('Profile already exists');
	setProfileState(id, 'stage');
	const destination = new UtsuwaDatabase(names);
	try {
		if ('backup' in draft) {
			await restoreBackup(draft.backup, destination, id, draft.member);
			await pauseRestoredActions(destination, id);
		} else if ('importInto' in draft) {
			await draft.importInto(destination);
		} else {
			const state = createDefaultCharacterState();
			state.name = profile.name;
			// The existing default prompt names Utsuwa literally. Newly created
			// companions follow the editable character name, including later edits.
			state.systemPrompt = state.systemPrompt.replace('named Utsuwa', 'named {{char}}');
			state.appMode = draft.mode;
			if (draft.mode === 'companion') state.relationshipStage = 'companion';
			if (draft.assistant) state.systemPrompt = draft.assistant;
			if (draft.story) {
				state.systemPrompt = draft.story.systemPrompt;
				state.customSystemPrompt = draft.story.customSystemPrompt;
				state.storyGreeting = draft.story.greeting;
				state.storyMode = true;
			}
			state.lastInteraction = new Date();
			await destination.characterStates.add(state);
			const gallery = localforage.createInstance(names.localforage.vrm);
			if (draft.avatarFrom) await copyUploadedModel(draft.avatarFrom, draft.avatar, gallery);
			await gallery.setItem('active-model-id', draft.avatar);
			if (await gallery.getItem('active-model-id') !== draft.avatar) throw new Error('Avatar save failed');
			profile.avatar = draft.avatar;
			// Copy only the selected connection. No model, voice, cached model
			// metadata, generation options or other providers follow it.
			const save = (key: string, value: string) => {
				localStorage.setItem(key, value);
				if (localStorage.getItem(key) !== value) throw new Error('Provider save failed');
			};
			const connections = [draft.provider, draft.speech].filter(c => !!c);
			if (connections.length) {
				save(names.localStorage.settings, JSON.stringify({
					addedProviders: Object.fromEntries(connections.map(c => [c.id, true])),
					providerConfigs: Object.fromEntries(connections.map(c => [c.id, { apiKey: c.apiKey, baseUrl: c.baseUrl }]))
				}));
			}
			// A story starts talking right away, so its chat and voice come switched on.
			const enable = (module: string, settings: object) =>
				save(names.localStorageModulePrefix + module, JSON.stringify({ enabled: true, configured: true, settings }));
			if ((draft.story || draft.assistant) && draft.provider) enable('consciousness', { activeProvider: draft.provider.id, activeModel: draft.provider.model ?? '' });
			if (draft.speech) {
				const { id: activeProvider, voiceId, model, language } = draft.speech;
				enable('speech', { activeProvider, activeVoiceId: voiceId ?? '', activeModel: model ?? '', activeLanguage: language ?? '' });
			}
		}
		await inspectProfile(id);
		destination.close();
		await publish(profile);
	} catch (error) {
		destination.close();
		await discardProfile(id).catch(() => {});
		throw error;
	}
}
