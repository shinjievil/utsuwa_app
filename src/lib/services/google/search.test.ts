import { test } from 'node:test';
import assert from 'node:assert/strict';
import { googleSearch } from './search.ts';

test('search asks Gemini with grounding and lists the sources', async () => {
	let sent = '';
	const answer = await googleSearch('clima', 'gemini-test', 'k', undefined, (async (url: string, init: RequestInit) => {
		sent = `${url} ${init.body}`;
		return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Soleado.' }] }, groundingMetadata: { groundingChunks: [{ web: { title: 'senamhi.gob.pe' } }] } }] }));
	}) as typeof fetch);
	assert.match(sent, /gemini-test:generateContent .*google_search/);
	assert.equal(answer, 'Soleado.\nSources: senamhi.gob.pe');
});
