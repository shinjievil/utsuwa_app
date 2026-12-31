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
async function readGallery<T>(profile: string, read: (get: (key: string) => Promise<unknown>) => Promise<T>) {
	const { name, storeName } = storageFor(profile).localforage.vrm;
	const gallery = new Dexie(name);
	try {
		await gallery.open();
		const table = gallery.table<unknown, string>(storeName);
		return await read((key) => table.get(key));
	} finally {
		gallery.close();
	}
}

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
