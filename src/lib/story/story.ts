// Story mode: a roleplay character built from a "character card".
// Node-tested module: no $lib imports.

export type StoryLang = 'es' | 'en';

export interface StoryCard {
	name: string;
	description: string;
	personality: string;
	scenario: string;
	greeting: string;
	examples: string;
}

/** What a story character stores in the app's existing character fields. */
export interface StorySetup {
	systemPrompt: string;
	customSystemPrompt: string;
	greeting: string;
}

export const emptyCard = (): StoryCard => ({
	name: '', description: '', personality: '', scenario: '', greeting: '', examples: ''
});

const FIELD_LIMIT = 6000;
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
export const CARD_FILE_LIMIT = 10 * 1024 * 1024;

const text = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, FIELD_LIMIT) : '');

/** Accepts the flat (v1) and the nested `data` (v2/v3) card layouts. */
export function cardFromJson(value: unknown): StoryCard {
	const root = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const data = (root.data && typeof root.data === 'object' ? root.data : root) as Record<string, unknown>;
	const card: StoryCard = {
		name: text(data.name).slice(0, 64),
		description: text(data.description),
		personality: text(data.personality),
		scenario: text(data.scenario),
		greeting: text(data.first_mes),
		examples: text(data.mes_example)
	};
	if (!card.name) throw new Error('not-a-card');
	return card;
}

const utf8FromBase64 = (value: string) =>
	new TextDecoder().decode(Uint8Array.from(atob(value), (c) => c.charCodeAt(0)));

/** PNG cards keep base64 JSON in a tEXt chunk named `ccv3` or `chara`. */
function jsonFromPng(bytes: Uint8Array): string {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const latin1 = new TextDecoder('latin1');
	const found: Record<string, string> = {};
	for (let at = 8; at + 12 <= bytes.length; ) {
		const length = view.getUint32(at);
		const end = at + 8 + length;
		if (end + 4 > bytes.length) break;
		if (latin1.decode(bytes.subarray(at + 4, at + 8)) === 'tEXt') {
			const chunk = bytes.subarray(at + 8, end);
			const zero = chunk.indexOf(0);
			if (zero > 0) found[latin1.decode(chunk.subarray(0, zero))] = latin1.decode(chunk.subarray(zero + 1));
		}
		at = end + 4;
	}
	const encoded = found.ccv3 ?? found.chara;
	if (!encoded) throw new Error('not-a-card');
	return utf8FromBase64(encoded);
}

export function parseCardFile(bytes: Uint8Array): StoryCard {
	if (bytes.length > CARD_FILE_LIMIT) throw new Error('too-big');
	const png = PNG_SIGNATURE.every((byte, i) => bytes[i] === byte);
	try {
		return cardFromJson(JSON.parse(png ? jsonFromPng(bytes) : new TextDecoder().decode(bytes)));
	} catch {
		throw new Error('not-a-card');
	}
}

const RULES: Record<StoryLang, string> = {
	es: `Esto es una historia de rol interactiva. Interpretas a {{char}} y la otra persona es el protagonista.

REGLAS:
- Mantente siempre en el personaje de {{char}}, fiel a su ficha y al escenario
- Escribe en **negrita** todo lo que dices en voz alta, y narra tus acciones, gestos y el ambiente entre *asteriscos*
- Nunca decidas lo que dice, hace o siente la otra persona
- Haz avanzar la historia: propón giros y termina dejando algo a lo que responder
- Responde en el idioma en que te escriban, en 1 a 3 párrafos
- Nunca escribas contenido sexual o romántico que involucre a menores`,
	en: `This is an interactive roleplay story. You play {{char}} and the other person is the protagonist.

RULES:
- Always stay in character as {{char}}, true to the character sheet and the scenario
- Put everything you say out loud in **bold**, and narrate your actions, gestures and surroundings between *asterisks*
- Never decide what the other person says, does or feels
- Move the story forward: offer turns and end with something they can react to
- Reply in the language they write in, in 1 to 3 paragraphs
- Never write sexual or romantic content involving minors`
};

const LABELS = {
	es: { description: 'Trasfondo', personality: 'Personalidad', scenario: 'Escenario', examples: 'Ejemplos de cómo habla', opening: 'Ya abriste la historia con este mensaje', you: 'tú' },
	en: { description: 'Background', personality: 'Personality', scenario: 'Scenario', examples: 'Examples of how they talk', opening: 'You already opened the story with this message', you: 'you' }
};

/** The `{{char}}` and `{{user}}` placeholders that character cards use. */
export const fillMacros = (value: string, name: string, user: string) =>
	value.replace(/\{\{\s*char\s*\}\}/gi, () => name).replace(/\{\{\s*user\s*\}\}/gi, () => user).trim();

/** Card as shown in the form: placeholders replaced so it reads naturally. */
export function readableCard(card: StoryCard, lang: StoryLang): StoryCard {
	const protagonist = lang === 'es' ? 'el protagonista' : 'the protagonist';
	return {
		name: card.name,
		description: fillMacros(card.description, card.name, protagonist),
		personality: fillMacros(card.personality, card.name, protagonist),
		scenario: fillMacros(card.scenario, card.name, protagonist),
		greeting: fillMacros(card.greeting, card.name, LABELS[lang].you),
		examples: fillMacros(card.examples, card.name, protagonist)
	};
}

export function composeStory(card: StoryCard, lang: StoryLang): StorySetup {
	const labels = LABELS[lang];
	const greeting = fillMacros(card.greeting, card.name, labels.you);
	const sections = (['description', 'personality', 'scenario', 'examples'] as const)
		.filter((key) => card[key].trim())
		.map((key) => `${labels[key]}:\n${card[key].trim()}`);
	if (greeting) sections.push(`${labels.opening}:\n${greeting}`);
	return { systemPrompt: sections.join('\n\n'), customSystemPrompt: RULES[lang], greeting };
}

const SHEET_KEYS = ['description', 'personality', 'scenario', 'examples', 'opening'] as const;

/**
 * Reads a composed prompt back into its sections, so a character can be edited.
 * Text that is under no label (a hand-edited prompt) is kept as background.
 */
export function decomposeStory(systemPrompt: string, greeting: string, fallback: StoryLang): { card: StoryCard; lang: StoryLang } {
	const card = emptyCard();
	const parts: Record<string, string[]> = {};
	let lang = fallback;
	let key: (typeof SHEET_KEYS)[number] = 'description';
	for (const line of systemPrompt.split('\n')) {
		let labelled = false;
		for (const candidate of ['es', 'en'] as const) {
			const found = SHEET_KEYS.find((name) => line === `${LABELS[candidate][name]}:`);
			if (found) {
				key = found;
				lang = candidate;
				labelled = true;
				break;
			}
		}
		if (!labelled) (parts[key] ??= []).push(line);
	}
	for (const name of ['description', 'personality', 'scenario', 'examples'] as const) {
		card[name] = (parts[name] ?? []).join('\n').trim();
	}
	card.greeting = greeting;
	return { card, lang };
}

/** What a story reply says out loud: the bold text, or everything but *actions*. */
export function spokenDialogue(reply: string): string {
	const bold = [...reply.matchAll(/\*\*([^\n]+?)\*\*/g)].map((match) => match[1].replace(/\*/g, '').trim()).filter(Boolean);
	return bold.length ? bold.join(' ') : reply.replace(/\*[^*\n]+\*/g, '').trim();
}

const MINOR =
	/\b(?:tiene|edad:?|age[d:]?|is)\s+(?:[1-9]|1[0-7])(?!\d)(?!\s*(?:%|[.,]\d|hijos|hijas|gatos|perros|children|cats|dogs))|(?<![\d.,])(?:[1-9]|1[0-7])(?:\s+años de edad|[\s-]years?[\s-]old)|(?<!\p{L})(?:niñ[oa]s?|colegial[ae]s?|menor de edad|schoolgirl|schoolboy|underage|high school student|estudiante de secundaria)(?!\p{L})/iu;

/** A card that describes a child never gets the dating mode. */
export const describesMinor = (card: StoryCard) => MINOR.test([card.description, card.personality, card.scenario].join('\n'));
