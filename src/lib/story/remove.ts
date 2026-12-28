// Deleting a story character from its edit dialog. The app only removes an
// archived companion that is not in use, so this takes those steps in order.
import Dexie from 'dexie';
import { STORY_DELETE, storageFor } from '$lib/db/storage-inventory';
import { characterStore } from '$lib/stores/character.svelte';
import { profileManager } from '$lib/profiles/manager.svelte';
import { ORIGINAL, type Profile } from '$lib/profiles/catalog';

export async function isStory(profile: Profile): Promise<boolean> {
	if (profile.id === ORIGINAL) return false;
	if (profile.id === profileManager.active.id) return !!characterStore.state.storyMode;
	const data = new Dexie(storageFor(profile.id).indexedDb);
	try {
		await data.open();
		const [state] = await data.table('characterStates').toArray();
		return !!state?.storyMode;
	} catch {
		return false;
	} finally {
		data.close();
	}
}

async function archiveAndRemove(id: string) {
	if (!profileManager.profiles.find((p) => p.id === id)?.archived) await profileManager.change({ type: 'archive', id });
	await profileManager.change({ type: 'remove', id });
}

export async function removeStory(profile: Profile) {
	if (profile.id !== profileManager.active.id) return archiveAndRemove(profile.id);
	// The one in use: switch to another first. The switch reloads the app, and
	// finishStoryRemoval() completes the job.
	const others = profileManager.visible.filter((p) => p.id !== profile.id);
	const next = others.find((p) => p.id === ORIGINAL) ?? others[0];
	if (!next) throw new Error('no-other-companion');
	sessionStorage.setItem(STORY_DELETE, profile.id);
	try {
		await profileManager.change({ type: 'activate', id: next.id });
	} catch (e) {
		sessionStorage.removeItem(STORY_DELETE);
		throw e;
	}
}

export async function finishStoryRemoval() {
	const id = sessionStorage.getItem(STORY_DELETE);
	if (!id) return;
	sessionStorage.removeItem(STORY_DELETE);
	if (id !== profileManager.active.id && profileManager.profiles.some((p) => p.id === id)) await archiveAndRemove(id);
}
