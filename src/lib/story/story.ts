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

// The user writes the roleplay prompt; this line is always added after it.
const FIXED_RULES: Record<StoryLang, string> = {
	es: 'Nunca escribas contenido sexual o romántico que involucre a menores.',
	en: 'Never write sexual or romantic content involving minors.'
};

const LABELS = {
	es: { description: 'Trasfondo', personality: 'Personalidad', scenario: 'Escenario', examples: 'Ejemplos de cómo habla', opening: 'Ya abriste la historia con este mensaje' },
	en: { description: 'Background', personality: 'Personality', scenario: 'Scenario', examples: 'Examples of how they talk', opening: 'You already opened the story with this message' }
};

/** The `{{char}}` and `{{user}}` placeholders that character cards use. */
export const fillMacros = (value: string, name: string, user = '{{user}}') =>
	value.replace(/\{\{\s*char\s*\}\}/gi, () => name).replace(/\{\{\s*user\s*\}\}/gi, () => user).trim();

/** Card as shown in the form: placeholders replaced so it reads naturally. */
export function readableCard(card: StoryCard): StoryCard {
	return {
		name: card.name,
		description: fillMacros(card.description, card.name),
		personality: fillMacros(card.personality, card.name),
		scenario: fillMacros(card.scenario, card.name),
		greeting: fillMacros(card.greeting, card.name),
		examples: fillMacros(card.examples, card.name)
	};
}

export function composeStory(card: StoryCard, lang: StoryLang, rules = ''): StorySetup {
	const labels = LABELS[lang];
	const greeting = fillMacros(card.greeting, card.name);
	const sections = (['description', 'personality', 'scenario', 'examples'] as const)
		.filter((key) => card[key].trim())
		.map((key) => `${labels[key]}:\n${card[key].trim()}`);
	if (greeting) sections.push(`${labels.opening}:\n${greeting}`);
	return { systemPrompt: sections.join('\n\n'), customSystemPrompt: `${rules.trim()}\n\n${FIXED_RULES[lang]}`.trim(), greeting };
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
