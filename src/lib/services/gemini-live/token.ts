// A short-lived, single-use pass for one conversation. The key travels in a
// header, never in the socket address, which newer Google keys do not accept.
// Node-tested module: no $lib imports.
const TOKEN_URL = 'https://generativelanguage.googleapis.com/v1beta/auth_tokens';

export async function liveToken(apiKey: string, request: typeof fetch, signal?: AbortSignal, now = Date.now()): Promise<string> {
	const after = (minutes: number) => new Date(now + minutes * 60_000).toISOString();
	const response = await request(TOKEN_URL, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
		body: JSON.stringify({ uses: 1, newSessionExpireTime: after(2), expireTime: after(30) }),
		signal
	});
	const data = await response.json().catch(() => null);
	if (!response.ok || typeof data?.name !== 'string') {
		// Google's own explanation: a wrong key, a blocked country, a limit.
		throw new Error(`Gemini (${response.status}): ${data?.error?.message ?? 'no dio el pase para la conversación.'}`);
	}
	return data.name;
}
