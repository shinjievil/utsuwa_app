import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dialable } from './phone.ts';

test('only plain numbers can be dialled', () => {
	assert.equal(dialable('+51 999 111-222'), '+51999111222');
	assert.equal(dialable('(01) 234 5678'), '012345678');
	for (const bad of ['*#06#', '**21*999#', 'tel:999', 'Ana', '', '1', 999]) assert.equal(dialable(bad), null, String(bad));
});
