// Picks the newest release of this fork. Node-tested module: no $lib imports.

export interface Release {
	tag_name: string;
	html_url: string;
	draft?: boolean;
	body?: string;
	assets: { name: string; browser_download_url: string }[];
}

export interface NewBuild {
	version: string;
	notes: string;
	page: string;
	apk?: string;
}

const TAG = /^android-v(.+)-(\d+)$/;

/** The newest release with a higher build number; on Android it must carry an APK. */
export function newerBuild(releases: Release[], build: number, android: boolean): NewBuild | null {
	let best: { number: number; update: NewBuild } | null = null;
	for (const release of releases) {
		const match = TAG.exec(release.tag_name);
		if (!match || release.draft) continue;
		const number = Number(match[2]);
		const apk = release.assets.find((asset) => asset.name.endsWith('.apk'))?.browser_download_url;
		if (number <= build || number <= (best?.number ?? 0) || (android && !apk)) continue;
		best = { number, update: { version: `${match[1]} (${number})`, notes: release.body ?? '', page: release.html_url, apk } };
	}
	return best?.update ?? null;
}
