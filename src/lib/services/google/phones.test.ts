import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchPhones } from './phones.ts';

test('returns the phone numbers of the matching contacts', async () => {
	const asked: string[] = [];
	const result = await searchPhones(async (url, init) => {
		asked.push(new URL(url).searchParams.get('query')!);
		assert.equal((init.headers as Record<string, string>).Authorization, 'Bearer t');
		return Response.json({ results: [{ person: { names: [{ displayName: 'Ana' }], phoneNumbers: [{ value: '999 111 222', type: 'mobile' }] } }] });
	}, 't', 'Ana');
	assert.deepEqual(asked, ['', 'Ana']);
	assert.match(result, /999 111 222/);
});

test('reports a refusal from Google', async () => {
	await assert.rejects(
		searchPhones(async () => Response.json({ error: { message: 'denied' } }, { status: 403 }), 't', 'Ana'),
		/denied/
	);
});
