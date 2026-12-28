import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, generatorRequest, parseGenerated, randomSelection, toggle } from './generate.ts';

test('a random selection respects each category limit without repeats', () => {
	for (const value of [0, 0.5, 0.999]) {
		const selection = randomSelection(() => value);
		for (const category of CATEGORIES) {
			const chosen = selection[category.id];
			assert.ok(chosen.length >= 1 && chosen.length <= category.max);
			assert.equal(new Set(chosen).size, chosen.length);
			assert.ok(chosen.every((i) => i >= 0 && i < category.options.length));
		}
	}
});

test('choosing past the limit replaces the oldest choice', () => {
	assert.deepEqual(toggle([0], 1, 1), [1]);
	assert.deepEqual(toggle([0, 1], 0, 3), [1]);
});

test('the request names the chosen traits and keeps the limits', () => {
	const { system, user } = generatorRequest({ genre: [5] }, ' un faro ', 'es', 'Escribe fichas.');
	assert.equal(user, 'Género: Terror\nIdea: un faro');
	assert.match(system, /adults/);
	assert.ok(system.startsWith('Escribe fichas.'));
	assert.match(system, /Never a real person/);
});

test('reads a fenced reply and rejects minors or unreadable ones', () => {
	const sheet = { name: 'Vera', age: 30, description: 'Farera', greeting: 'Hola' };
	assert.equal(parseGenerated('```json\n' + JSON.stringify(sheet) + '\n```').greeting, 'Hola');
	for (const bad of ['no', '{oops}', JSON.stringify({ ...sheet, age: 17 }), JSON.stringify({ ...sheet, age: undefined })]) {
		assert.throws(() => parseGenerated(bad), /bad-reply/);
	}
});
