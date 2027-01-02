import test from 'node:test';
import assert from 'node:assert/strict';
import { backupPermissions, restorePermissions } from './permission-backup.ts';

const server = { id: 's1', name: 'Calendario', transport: 'http' as const, enabled: true };

test('permissions survive a localStorage write that never reached disk', () => {
	const disk = new Map<string, string>();
	(globalThis as Record<string, unknown>).UtsuwaPermissionsNative = {
		get: (key: string) => disk.get(key) ?? '',
		set: (key: string, value: string) => void disk.set(key, value)
	};
	backupPermissions('a', [{ ...server, toolPermissions: { list_events: 'always' } }]);
	assert.deepEqual(restorePermissions('a', [server])[0].toolPermissions, { list_events: 'always' });
	// Another companion keeps its own.
	assert.equal(restorePermissions('b', [server])[0].toolPermissions, undefined);
	delete (globalThis as Record<string, unknown>).UtsuwaPermissionsNative;
	assert.deepEqual(restorePermissions('a', [server]), [server]);
});
