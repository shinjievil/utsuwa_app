// "Create with AI": builds the request for a new story character and reads the
// reply. Node-tested module: no $lib imports.
import { cardFromJson, fillMacros, type StoryCard, type StoryLang } from './story.ts';
import { storyUserName } from './user-name.ts';

type Option = readonly [es: string, en: string];

export const CATEGORIES = [
	{ id: 'gender', label: ['Personaje', 'Character'], max: 1, options: [['Mujer', 'Woman'], ['Hombre', 'Man'], ['No binario', 'Non-binary']] },
	{ id: 'genre', label: ['Género', 'Genre'], max: 3, options: [['Aventura', 'Adventure'], ['Fantasía', 'Fantasy'], ['Romance', 'Romance'], ['Drama', 'Drama'], ['Comedia', 'Comedy'], ['Terror', 'Horror'], ['Misterio', 'Mystery'], ['Ciencia ficción', 'Science fiction'], ['Sobrenatural', 'Supernatural'], ['Supervivencia', 'Survival'], ['Vida cotidiana', 'Slice of life'], ['Fantasía oscura', 'Dark fantasy'], ['Superpoderes', 'Superpowers'], ['Universidad', 'University']] },
	{ id: 'personality', label: ['Personalidad', 'Personality'], max: 3, options: [['Juguetón', 'Playful'], ['Leal', 'Loyal'], ['Amable', 'Kind'], ['Protector', 'Protective'], ['Reservado', 'Reserved'], ['Cariñoso', 'Affectionate'], ['Bromista', 'Teasing'], ['Tímido', 'Shy'], ['Inteligente', 'Clever'], ['Arrogante', 'Arrogant'], ['Hostil', 'Hostile'], ['Celoso', 'Jealous']] },
	{ id: 'relation', label: ['Relación contigo', 'Relationship to you'], max: 1, options: [['Extraño', 'Stranger'], ['Amigo', 'Friend'], ['Pareja', 'Partner'], ['Rival', 'Rival'], ['Enemigo', 'Enemy'], ['Compañero', 'Teammate'], ['Mentor', 'Mentor']] },
	{ id: 'identity', label: ['Identidad', 'Identity'], max: 2, options: [['Aventurero', 'Adventurer'], ['Líder', 'Leader'], ['Héroe', 'Hero'], ['Aristócrata', 'Aristocrat'], ['Mafia', 'Mafia'], ['Semihumano', 'Demi-human'], ['Vampiro', 'Vampire'], ['Hechicero', 'Spellcaster']] }
] as const satisfies readonly { id: string; label: Option; max: number; options: readonly Option[] }[];

/** Chosen options per category id, as indexes into its options. */
export type Selection = Record<string, number[]>;

export const langIndex = (lang: StoryLang) => (lang === 'es' ? 0 : 1);

/** Adds or removes a choice; past the limit the oldest one gives way. */
export function toggle(chosen: number[], option: number, max: number): number[] {
	return chosen.includes(option) ? chosen.filter((i) => i !== option) : [...chosen, option].slice(-max);
}

export function randomSelection(random: () => number = Math.random): Selection {
	return Object.fromEntries(CATEGORIES.map((category) => {
		const count = 1 + Math.floor(random() * Math.min(category.max, 2));
		const pool = category.options.map((_, i) => i);
		const chosen = Array.from({ length: count }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
		return [category.id, chosen];
	}));
}

export function generatorRequest(selection: Selection, idea: string, lang: StoryLang, instructions: string) {
	const index = langIndex(lang);
	const traits = CATEGORIES.flatMap((category) => {
		const names = (selection[category.id] ?? []).map((i) => category.options[i]?.[index]).filter(Boolean);
		return names.length ? [`${category.label[index]}: ${names.join(', ')}`] : [];
	});
	if (idea.trim()) traits.push(`Idea: ${idea.trim().slice(0, 500)}`);
	// The user's instructions come first. What follows keeps the reply readable
	// by the app, and the two limits it never drops.
	const written = fillMacros(instructions, lang === 'es' ? 'el personaje' : 'the character', storyUserName() || (lang === 'es' ? 'el protagonista' : 'the protagonist'));
	const system = `${written}

Write every value in ${lang === 'es' ? 'Spanish' : 'English'}.
The character and the protagonist are adults (18 or older). Never a real person.
Refer to the protagonist as {{user}} and to the character by name.

Reply with only one JSON object with these keys:
"name", "age" (number), "description" (background), "personality", "scenario" (where the story starts), "greeting" (the character's first message to the protagonist, with spoken words in **bold** and actions between *asterisks*).`;
	return { system, user: traits.join('\n') || (lang === 'es' ? 'Sorpréndeme.' : 'Surprise me.') };
}

export function parseGenerated(reply: string): StoryCard {
	const start = reply.indexOf('{');
	const end = reply.lastIndexOf('}');
	if (start < 0 || end < start) throw new Error('bad-reply');
	let data: Record<string, unknown>;
	try {
		data = JSON.parse(reply.slice(start, end + 1));
	} catch {
		throw new Error('bad-reply');
	}
	if (!(Number(data.age) >= 18) || typeof data.greeting !== 'string') throw new Error('bad-reply');
	return cardFromJson({ ...data, first_mes: data.greeting });
}
