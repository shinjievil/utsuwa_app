// Updates for builds of this fork, read from its GitHub releases. It has the
// same shape as @tauri-apps/plugin-updater, so the app's notice and the About
// window work unchanged.
import { newerBuild } from './releases';

const REPO = import.meta.env.VITE_FORK_REPO as string | undefined;
const BUILD = Number(import.meta.env.VITE_FORK_BUILD ?? 0);

/** True in apps built by this fork's release workflow. */
export const isForkBuild = Boolean(REPO && BUILD);
export const forkBuild = BUILD;

interface AndroidInstaller {
	install: (url: string) => void;
}

type Progress =
	| { event: 'Started'; data: { contentLength?: number } }
	| { event: 'Progress'; data: { chunkLength: number } }
	| { event: 'Finished' };

function installApk(installer: AndroidInstaller, url: string, onEvent?: (event: Progress) => void) {
	return new Promise<void>((resolve, reject) => {
		let received = 0;
		const listen = (event: Event) => {
			const { type, done, total, message } = (event as CustomEvent).detail;
			if (type === 'progress') {
				if (!received) onEvent?.({ event: 'Started', data: { contentLength: total } });
				onEvent?.({ event: 'Progress', data: { chunkLength: done - received } });
				received = done;
				return;
			}
			window.removeEventListener('fork-update', listen);
			if (type === 'installer') resolve();
			else reject(new Error(message));
		};
		window.addEventListener('fork-update', listen);
		installer.install(url);
	});
}

export async function check() {
	const response = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100`, {
		headers: { Accept: 'application/vnd.github+json' }
	});
	if (!response.ok) throw new Error(`GitHub ${response.status}`);
	const installer = (window as { UtsuwaUpdateNative?: AndroidInstaller }).UtsuwaUpdateNative;
	const found = newerBuild(await response.json(), BUILD, Boolean(installer));
	if (!found) return null;
	return {
		version: found.version,
		body: found.notes,
		// Android installs the APK; on desktop the download page opens instead.
		downloadAndInstall: async (onEvent?: (event: Progress) => void) => {
			if (installer && found.apk) return installApk(installer, found.apk, onEvent);
			const { openUrl } = await import('@tauri-apps/plugin-opener');
			await openUrl(found.page);
		}
	};
}
