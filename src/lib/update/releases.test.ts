import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newerBuild, type Release } from './releases.ts';

const release = (number: number, assets = ['app.apk'], draft = false): Release => ({
	tag_name: `android-v0.24.0-${number}`,
	html_url: `https://example.test/${number}`,
	draft,
	assets: assets.map((name) => ({ name, browser_download_url: `https://example.test/${number}/${name}` }))
});

test('offers only the highest newer build', () => {
	const found = newerBuild([release(9), release(21), release(17)], 9, true);
	assert.equal(found?.version, '0.24.0 (21)');
	assert.equal(found?.apk, 'https://example.test/21/app.apk');
	assert.equal(newerBuild([release(9)], 9, true), null);
});

test('skips drafts, other tags and, on Android, releases without an APK', () => {
	const list = [release(30, ['app.apk'], true), { ...release(31), tag_name: 'v9.9.9' }, release(29, ['setup.exe'])];
	assert.equal(newerBuild(list, 1, true), null);
	assert.equal(newerBuild(list, 1, false)?.version, '0.24.0 (29)');
});
