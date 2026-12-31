/**
 * Client-side MCP client for the Tauri desktop build. HTTP requests go through
 * the Tauri HTTP plugin, which runs in the Rust core and therefore bypasses
 * webview CORS (plain fetch would be blocked by servers like Home Assistant).
 * stdio is server-side only and reports a clear error here.
 */
import type { McpServerConfig, McpTool, McpToolResult } from '$lib/types/mcp';
import { createHttpMcpClient, type FetchLike } from './http-client.ts';
import { googleToken } from '../google/auth.ts';
import { isGoogleUrl, isReadTool } from '../google/guard.ts';

async function authorized(config: McpServerConfig): Promise<McpServerConfig> {
	if (config.auth?.type !== 'google') return config;
	if (!isGoogleUrl(config.url ?? '')) throw new Error('The Google sign-in is only used with Google servers.');
	return { ...config, auth: { type: 'bearer', token: await googleToken() } };
}

let clientPromise: Promise<ReturnType<typeof createHttpMcpClient>> | null = null;

function getHttpClient() {
	if (!clientPromise) {
		clientPromise = import('@tauri-apps/plugin-http').then(({ fetch }) =>
			createHttpMcpClient(fetch as unknown as FetchLike)
		);
	}
	return clientPromise;
}

export async function listTools(config: McpServerConfig): Promise<McpTool[]> {
	if (config.transport === 'stdio') {
		// Surface this through the per-server error channel instead of an
		// empty list (callTool reports the same for stdio on desktop).
		throw new Error('stdio MCP servers are only available in the server (web) build.');
	}
	const client = await getHttpClient();
	const tools = await client.listTools(await authorized(config));
	return config.auth?.type === 'google' ? tools.filter((tool) => isReadTool(tool.name)) : tools;
}

export async function callTool(
	config: McpServerConfig,
	toolName: string,
	args: Record<string, unknown>
): Promise<McpToolResult> {
	if (config.transport === 'stdio') {
		return {
			toolName,
			content: 'Error: stdio MCP servers are only available in the server (web) build.',
			isError: true
		};
	}
	const client = await getHttpClient();
	if (config.auth?.type === 'google' && !isReadTool(toolName)) {
		return { toolName, content: 'Error: the Google connection is read-only.', isError: true };
	}
	try {
		return await client.callTool(await authorized(config), toolName, args);
	} catch (error) {
		return { toolName, content: `Error: ${error instanceof Error ? error.message : error}`, isError: true };
	}
}
