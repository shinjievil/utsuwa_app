// Limits for the Google connection. Node-tested module: no $lib imports.

/** Google's own MCP servers, one per product. */
export const GOOGLE_SERVERS = [
	{ name: 'Gmail', url: 'https://gmailmcp.googleapis.com/mcp/v1' },
	{ name: 'Google Calendar', url: 'https://calendarmcp.googleapis.com/mcp/v1' },
	{ name: 'Google Drive', url: 'https://drivemcp.googleapis.com/mcp/v1' },
	{ name: 'Google Docs', url: 'https://docsmcp.googleapis.com/mcp/v1' },
	{ name: 'Google Contactos', url: 'https://people.googleapis.com/mcp/v1' }
] as const;

/** The token is only ever sent to Google over https. */
export function isGoogleUrl(url: string): boolean {
	try {
		const { protocol, hostname } = new URL(url);
		return protocol === 'https:' && hostname.endsWith('.googleapis.com');
	} catch {
		return false;
	}
}

/** Read-only connection: tools that create, change or send are not offered. */
export const isReadTool = (name: string) => /^(search|list|get|read|download|suggest)_/.test(name);
