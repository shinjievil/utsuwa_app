import { test } from 'node:test';
import assert from 'node:assert/strict';
import { speechParts } from './narrator.ts';

test('splits narration and dialogue in reading order', () => {
	assert.deepEqual(speechParts('*Te mira.* **Hola.** Sonríe despacio. **¿Vienes?**'), [
		{ role: 'narration', text: 'Te mira.' },
		{ role: 'dialogue', text: 'Hola.' },
		{ role: 'narration', text: 'Sonríe despacio.' },
		{ role: 'dialogue', text: '¿Vienes?' }
	]);
});

test('without bold, actions are narrated and the rest is said', () => {
	assert.deepEqual(speechParts('*Saluda* Hola'), [
		{ role: 'narration', text: 'Saluda' },
		{ role: 'dialogue', text: 'Hola' }
	]);
});
