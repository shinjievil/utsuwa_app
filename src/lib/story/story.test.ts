import { test } from 'node:test';
import assert from 'node:assert/strict';
import { composeStory, decomposeStory, describesMinor, spokenDialogue, parseCardFile } from './story.ts';
import { EXAMPLES } from './examples.ts';
import { parseResponse } from '../ai/response-parser.ts';

const json = { spec: 'chara_card_v2', data: { name: 'Nia', description: 'Exploradora de Ñandú', first_mes: 'Hola {{user}}, soy {{char}}.', scenario: 'La selva' } };
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

function png(keyword: string, value: unknown) {
	const data = Buffer.from(`${keyword}\0${Buffer.from(JSON.stringify(value)).toString('base64')}`, 'latin1');
	const length = Buffer.alloc(4);
	length.writeUInt32BE(data.length);
	return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), length, Buffer.from('tEXt'), data, Buffer.alloc(4)]));
}

test('reads JSON cards in both layouts and PNG cards', () => {
	assert.equal(parseCardFile(bytes(json)).description, 'Exploradora de Ñandú');
	assert.equal(parseCardFile(bytes(json.data)).name, 'Nia');
	assert.equal(parseCardFile(png('chara', json)).description, 'Exploradora de Ñandú');
});

test('rejects files that are not character cards', () => {
	for (const file of [bytes({ hello: 1 }), new TextEncoder().encode('nope'), png('other', json)]) {
		assert.throws(() => parseCardFile(file), /not-a-card/);
	}
});

test('composes the prompt fields and fills the card macros', () => {
	const story = composeStory(parseCardFile(bytes(json)), 'es', 'Narra entre *asteriscos*.');
	assert.equal(story.greeting, 'Hola {{user}}, soy Nia.');
	assert.match(story.systemPrompt, /Trasfondo:\nExploradora/);
	assert.match(story.systemPrompt, /Escenario:\nLa selva/);
	assert.doesNotMatch(story.systemPrompt, /Personalidad/);
	assert.match(story.customSystemPrompt, /asteriscos/);
});

test('every example character is complete in both languages', () => {
	for (const lang of ['es', 'en'] as const) {
		for (const card of EXAMPLES[lang]) assert.ok(composeStory(card, lang).greeting && card.scenario);
	}
});

test('story replies keep their actions; other modes still drop them', () => {
	const reply = '*Sonríe* Hola.\n```json\n{"mood_change": null}\n```';
	assert.equal(parseResponse(reply, 'Akari', true).dialogue, '*Sonríe* Hola.');
	assert.equal(parseResponse(reply, 'Akari').dialogue, 'Hola.');
});

test('a composed story can be read back and saved again unchanged', () => {
	const card = { name: 'Akari', description: 'Vive en el puerto.\nPinta.', personality: 'Alegre', scenario: '', greeting: '¡Hola!', examples: '«Ay, tú»' };
	for (const lang of ['es', 'en'] as const) {
		const setup = composeStory(card, lang);
		const read = decomposeStory(setup.systemPrompt, setup.greeting, 'es');
		assert.equal(read.lang, lang);
		assert.deepEqual({ ...read.card, name: card.name }, card);
		assert.deepEqual(composeStory({ ...read.card, name: card.name }, read.lang), setup);
	}
});

test('a hand-written prompt is kept as background', () => {
	const { card, lang } = decomposeStory('Eres una bruja.\nVives sola.', '', 'es');
	assert.equal(card.description, 'Eres una bruja.\nVives sola.');
	assert.equal(lang, 'es');
});

test('only the bold dialogue of a story reply is read aloud', () => {
	assert.equal(spokenDialogue('*Sonríe* **Hola.** *Se sienta* **¿Café?**'), 'Hola. ¿Café?');
	assert.equal(spokenDialogue('*Sonríe* Hola sin negrita'), 'Hola sin negrita');
});

test('a card that describes a child is told apart from adults', () => {
	const card = (description: string) => ({ name: 'x', description, personality: '', scenario: '', greeting: '', examples: '' });
	for (const text of ['Tiene 15 años.', 'A 12-year-old girl', 'Edad: 16', 'Es una niña curiosa']) assert.ok(describesMinor(card(text)), text);
	for (const text of ['Tiene 24 años.', 'Is 27 and works nights', 'Lleva 10 años en el equipo', 'Tiene 2 gatos']) assert.ok(!describesMinor(card(text)), text);
});

test('a story keeps the written prompt and always adds the limit about minors', () => {
	const card = EXAMPLES.es[0];
	assert.match(composeStory(card, 'es', 'Mis reglas.').customSystemPrompt, /^Mis reglas\.\n\n.*menores\.$/);
});
