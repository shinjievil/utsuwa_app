// On Android, a second copy of the tool permissions in native storage: the
// WebView writes localStorage late and loses it if the app is closed first.
import type { McpServerConfig } from '$lib/types/mcp';

type Native = { get(key: string): string; set(key: string, value: string): void };

const native = () => (globalThis as { UtsuwaPermissionsNative?: Native }).UtsuwaPermissionsNative;

export function backupPermissions(key: string, servers: McpServerConfig[]) {
	const saved = Object.fromEntries(
		servers.filter((s) => s.toolPermissions).map((s) => [s.id, s.toolPermissions])
	);
	try {
		native()?.set(key, JSON.stringify(saved));
	} catch {
		// localStorage still has them.
	}
}

export function restorePermissions(key: string, servers: McpServerConfig[]): McpServerConfig[] {
	try {
		const saved = JSON.parse(native()?.get(key) || '{}') as Record<string, McpServerConfig['toolPermissions']>;
		return servers.map((s) => (saved[s.id] ? { ...s, toolPermissions: saved[s.id] } : s));
	} catch {
		return servers;
	}
}
