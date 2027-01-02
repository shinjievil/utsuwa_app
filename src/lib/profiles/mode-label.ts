// Which kind of companion each one is, for the label in the companion list.
import Dexie from 'dexie';
import { storageFor } from '$lib/db/storage-inventory';
import { characterStore } from '$lib/stores/character.svelte';
import { profileManager } from './manager.svelte';
import { assistantPrompt } from './assistant';
import { ORIGINAL, type Profile } from './catalog';

export type Mode = 'story' | 'assistant' | 'dating' | 'companion';
type Saved = { storyMode?: boolean; appMode?: string; systemPrompt?: string };

// Assistants carry no flag of their own: they are known by how their prompt starts.
const assistants = [true, false].map((es) => assistantPrompt(es).split('.')[0]);

const modeOf = (state: Saved): Mode =>
	state.storyMode ? 'story'
	: assistants.some((start) => state.systemPrompt?.startsWith(start)) ? 'assistant'
	: state.appMode === 'dating_sim' ? 'dating' : 'companion';

export async function profileMode(profile: Profile): Promise<Mode | undefined> {
	if (profile.id === profileManager.active.id) return modeOf(characterStore.state);
	// An upgraded install keeps the first companion in a second database.
	const converted = storageFor(ORIGINAL, '', true).indexedDb;
	const name = profile.id === ORIGINAL && await Dexie.exists(converted) ? converted : storageFor(profile.id).indexedDb;
	const data = new Dexie(name);
	try {
		await data.open();
		const [state] = await data.table('characterStates').toArray();
		return state ? modeOf(state) : undefined;
	} catch {
		return undefined;
	} finally {
		data.close();
	}
}
