import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOOGLE_SERVERS, isGoogleUrl, isReadTool } from './guard.ts';

test('the token only goes to Google', () => {
	for (const server of GOOGLE_SERVERS) assert.ok(isGoogleUrl(server.url));
	for (const url of ['http://gmailmcp.googleapis.com/mcp', 'https://googleapis.com.evil.example/', 'https://evilgoogleapis.com/', 'x'])
		assert.equal(isGoogleUrl(url), false, url);
});

test('only reading tools are offered', () => {
	assert.ok(['search_threads', 'get_thread', 'list_events', 'read_file_content'].every(isReadTool));
	assert.ok(!['create_draft', 'send_message', 'delete_event', 'update_file', 'trash_thread'].some(isReadTool));
});
