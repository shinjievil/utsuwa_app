// Google Search through Gemini's own grounding, offered when Gemini answers.
// Node-tested module: no $lib imports.
export const SEARCH_TOOL = 'google_search';
export const SEARCH_SERVER = 'gemini-search';
export const SEARCH_TOOL_INFO = {
	serverId: SEARCH_SERVER,
	serverName: 'Google',
	name: SEARCH_TOOL,
	description: 'Searches Google for recent or factual information: news, weather, prices, scores.',
	inputSchema: {
		type: 'object' as const,
		properties: { query: { type: 'string' as const, description: 'What to search for' } },
		required: ['query']
	}
};

export async function googleSearch(query: string, model: string, apiKey: string, signal?: AbortSignal, request = fetch): Promise<string> {
	const response = await request(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
		body: JSON.stringify({ contents: [{ parts: [{ text: query }] }], tools: [{ google_search: {} }] }),
		signal
	});
	if (!response.ok) throw new Error(`Google Search failed (${response.status}).`);
	const data = await response.json();
	const candidate = data.candidates?.[0];
	const text = (candidate?.content?.parts ?? []).map((part: { text?: string }) => part.text ?? '').join('').trim();
	const sources = (candidate?.groundingMetadata?.groundingChunks ?? [])
		.map((chunk: { web?: { title?: string } }) => chunk.web?.title)
		.filter(Boolean)
		.slice(0, 5);
	if (!text) return 'No results.';
	return sources.length ? `${text}\nSources: ${sources.join(', ')}` : text;
}
