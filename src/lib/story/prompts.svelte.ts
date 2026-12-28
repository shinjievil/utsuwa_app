// The two prompts the user writes for Story mode, kept on this device.
import { STORY_PROMPTS } from '$lib/db/storage-inventory';
import type { StoryLang } from './story';
export const PROMPT_LIMIT = 20000;
export type PromptKind = 'generator' | 'roleplay';

export const TEMPLATES: Record<StoryLang, Record<PromptKind, string>> = {
	es: {
		generator: `Escribes fichas de personajes para una historia interactiva.
- Inventa un personaje original
- Trasfondo de 3 a 5 frases y personalidad de 1 o 2
- Se permiten temas maduros como terror, drama oscuro, violencia narrativa y romance entre adultos, sin contenido sexual explícito ni gore gráfico
- Nada de personajes de franquicias existentes`,
		roleplay: `Esto es una historia de rol interactiva. Interpretas a {{char}} y la otra persona es el protagonista.

REGLAS:
- Mantente siempre en el personaje de {{char}}, fiel a su ficha y al escenario
- Escribe en **negrita** todo lo que dices en voz alta, y narra tus acciones, gestos y el ambiente entre *asteriscos*
- Nunca decidas lo que dice, hace o siente la otra persona
- Haz avanzar la historia: propón giros y termina dejando algo a lo que responder
- Responde en el idioma en que te escriban, en 1 a 3 párrafos`
	},
	en: {
		generator: `You write character sheets for an interactive story.
- Invent an original character
- Background of 3 to 5 sentences and personality of 1 or 2
- Mature themes such as horror, dark drama, story violence and romance between adults are fine, without explicit sexual content or graphic gore
- No characters from existing franchises`,
		roleplay: `This is an interactive roleplay story. You play {{char}} and the other person is the protagonist.

RULES:
- Always stay in character as {{char}}, true to the character sheet and the scenario
- Put everything you say out loud in **bold**, and narrate your actions, gestures and surroundings between *asterisks*
- Never decide what the other person says, does or feels
- Move the story forward: offer turns and end with something they can react to
- Reply in the language they write in, in 1 to 3 paragraphs`
	}
};

function read(): Record<PromptKind, string> {
	const prompts = { generator: '', roleplay: '' };
	try {
		const saved = JSON.parse(localStorage.getItem(STORY_PROMPTS) ?? '{}');
		for (const kind of ['generator', 'roleplay'] as const) if (typeof saved?.[kind] === 'string') prompts[kind] = saved[kind];
	} catch {
		// No storage, or a damaged value: the user writes them again.
	}
	return prompts;
}

let loaded: Record<PromptKind, string> | undefined;
let version = $state(0);
function current() {
	void version;
	return (loaded ??= read());
}

export const storyPrompts = {
	get generator() { return current().generator; },
	get roleplay() { return current().roleplay; },
	get complete() { return !!this.generator.trim() && !!this.roleplay.trim(); },
	set(kind: PromptKind, text: string) {
		const next = { ...current(), [kind]: text.slice(0, PROMPT_LIMIT) };
		loaded = next;
		version++;
		try {
			localStorage.setItem(STORY_PROMPTS, JSON.stringify(next));
		} catch {
			// Kept for this session only.
		}
	}
};
