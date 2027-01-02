// The 3D models the user uploaded live in each companion's own gallery. These
// helpers offer them all when creating a companion, and copy the chosen one.
import Dexie from 'dexie';
import { storageFor } from '$lib/db/storage-inventory';

const PREVIEW = 'model-preview-v2-';

interface SavedModel {
	id: string;
	name: string;
	isDefault: boolean;
	createdAt: number;
}

export interface UploadedModel {
	id: string;
	name: string;
	previewUrl?: string;
	/** The companion whose gallery holds the file. */
	from: string;
}

// Dexie opens an existing gallery without creating it.
async function withGallery<T>(profile: string, use: (table: Dexie.Table<unknown, string>) => Promise<T>) {
	const { name, storeName } = storageFor(profile).localforage.vrm;
	const gallery = new Dexie(name);
	try {
		await gallery.open();
		return await use(gallery.table<unknown, string>(storeName));
	} finally {
		gallery.close();
	}
}

const readGallery = <T>(profile: string, read: (get: (key: string) => Promise<unknown>) => Promise<T>) =>
	withGallery(profile, (table) => read((key) => table.get(key)));

const savedList = async (get: (key: string) => Promise<unknown>) =>
	(((await get('model-list')) as SavedModel[] | undefined) ?? []).filter((model) => !model.isDefault);

export async function listUploadedModels(profiles: string[]): Promise<UploadedModel[]> {
	const found = new Map<string, UploadedModel>();
	for (const from of profiles) {
		try {
			await readGallery(from, async (get) => {
				for (const { id, name } of await savedList(get)) {
					if (found.has(id) || !(await get('model-blob-' + id))) continue;
					found.set(id, { id, name, previewUrl: (await get(PREVIEW + id)) as string | undefined, from });
				}
			});
		} catch {
			// A companion that never saved a model has no gallery yet.
		}
	}
	return [...found.values()];
}

export async function copyUploadedModel(from: string, id: string, target: LocalForage) {
	const { model, blob, preview } = await readGallery(from, async (get) => ({
		model: (await savedList(get)).find((saved) => saved.id === id),
		blob: (await get('model-blob-' + id)) as Blob | undefined,
		preview: (await get(PREVIEW + id)) as string | undefined
	}));
	if (!model || !blob) throw new Error('The 3D model could not be read.');
	await target.setItem('model-blob-' + id, blob);
	if (preview) await target.setItem(PREVIEW + id, preview);
	await target.setItem('model-list', [model]);
}

/** Which of these companions are wearing the model. */
export async function profilesUsing(profiles: string[], id: string) {
	const using: string[] = [];
	for (const profile of profiles) {
		try {
			if ((await readGallery(profile, (get) => get('active-model-id'))) === id) using.push(profile);
		} catch {
			// No gallery: this companion wears a bundled model.
		}
	}
	return using;
}

/** Removes the file from one companion's gallery, if it has it. Whoever was
 *  wearing it changes to `fallback`. */
export async function deleteUploadedModel(profile: string, id: string, fallback: string) {
	try {
		await withGallery(profile, async (table) => {
			const list = (await table.get('model-list')) as SavedModel[] | undefined;
			if (!list?.some((model) => model.id === id)) return;
			await table.put(list.filter((model) => model.id !== id), 'model-list');
			if ((await table.get('active-model-id')) === id) await table.put(fallback, 'active-model-id');
			await table.bulkDelete(['model-blob-' + id, PREVIEW + id]);
		});
	} catch (error) {
		if ((error as Error)?.name !== 'NoSuchDatabaseError') throw error;
	}
}
