import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOOGLE_SERVERS, isAllowedTool, isGoogleUrl, isReadTool } from './guard.ts';

test('the token only goes to Google', () => {
	for (const server of GOOGLE_SERVERS) assert.ok(isGoogleUrl(server.url));
	for (const url of ['http://gmailmcp.googleapis.com/mcp', 'https://googleapis.com.evil.example/', 'https://evilgoogleapis.com/', 'x'])
		assert.equal(isGoogleUrl(url), false, url);
});

test('only reading tools are offered', () => {
	assert.ok(['search_threads', 'get_thread', 'list_events', 'read_file_content'].every(isReadTool));
	assert.ok(!['create_draft', 'send_message', 'delete_event', 'update_file', 'trash_thread'].some(isReadTool));
});

test('only calendar events can be created or edited', () => {
	const calendar = GOOGLE_SERVERS[1].url;
	assert.ok(isAllowedTool(calendar, 'create_event') && isAllowedTool(calendar, 'update_event'));
	assert.ok(!isAllowedTool(calendar, 'delete_event'));
	assert.ok(!isAllowedTool(GOOGLE_SERVERS[0].url, 'create_event'));
	assert.ok(!isAllowedTool('https://evil.example/mcp', 'update_event'));
});
