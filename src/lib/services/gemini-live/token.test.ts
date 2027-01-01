import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveToken } from './token.ts';

test('the key goes in a header and Google errors are shown', async () => {
	const ok = (async (url: string, init: RequestInit) => {
		assert.ok(!url.includes('AQ.key'));
		assert.equal((init.headers as Record<string, string>)['x-goog-api-key'], 'AQ.key');
		return new Response(JSON.stringify({ name: 'auth_tokens/abc' }));
	}) as typeof fetch;
	assert.equal(await liveToken('AQ.key', ok), 'auth_tokens/abc');
	const bad = (async () => new Response(JSON.stringify({ error: { message: 'API key not valid.' } }), { status: 400 })) as typeof fetch;
	await assert.rejects(liveToken('x', bad), /400.*API key not valid/);
});
