/**
 * Client-side MCP client for the Tauri desktop build. HTTP requests go through
 * the Tauri HTTP plugin, which runs in the Rust core and therefore bypasses
 * webview CORS (plain fetch would be blocked by servers like Home Assistant).
 * stdio is server-side only and reports a clear error here.
 */
import type { McpServerConfig, McpTool, McpToolResult } from '$lib/types/mcp';
import { createHttpMcpClient, type FetchLike } from './http-client.ts';
import { googleToken } from '../google/auth.ts';
import { isAllowedTool, isCalendarWrite, isGoogleUrl } from '../google/guard.ts';
import { PHONE_TOOL, PHONE_TOOL_INFO, isContactsServer, searchPhones } from '../google/phones.ts';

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
	if (config.auth?.type !== 'google') return tools;
	const url = config.url ?? '';
	// The model needs today's date to turn «mañana a las 5» into an event.
	const now = `The user's time now: ${new Date().toString()}.`;
	const read = tools
		.filter((tool) => isAllowedTool(url, tool.name))
		.map((tool) => (isCalendarWrite(url, tool.name) ? { ...tool, description: `${tool.description ?? ''}\n${now}` } : tool));
	if (isContactsServer(config.url)) read.push({ serverId: config.id, serverName: config.name, ...PHONE_TOOL_INFO });
	return read;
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
	if (config.auth?.type === 'google' && !isAllowedTool(config.url ?? '', toolName)) {
		return { toolName, content: 'Error: this action is not allowed with the Google connection.', isError: true };
	}
	try {
		if (toolName === PHONE_TOOL && config.auth?.type === 'google' && isContactsServer(config.url)) {
			const { fetch } = await import('@tauri-apps/plugin-http');
			return { toolName, content: await searchPhones(fetch, await googleToken(), String(args.query ?? '')), isError: false };
		}
		return await client.callTool(await authorized(config), toolName, args);
	} catch (error) {
		return { toolName, content: `Error: ${error instanceof Error ? error.message : error}`, isError: true };
	}
}
