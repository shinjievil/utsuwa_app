// A second voice for the narration of a story: the dialogue (bold) uses the
// companion's TTS settings, everything else uses this one. Kept per companion.
// Node-tested module: no $lib imports.
import { STORAGE_INVENTORY } from '../db/storage-inventory.ts';

export interface Narrator {
	enabled: boolean;
	provider: string;
	model: string;
	voiceId: string;
}

const OFF: Narrator = { enabled: false, provider: '', model: '', voiceId: '' };

export function getNarrator(): Narrator {
	try {
		const saved = JSON.parse(localStorage.getItem(STORAGE_INVENTORY.localStorage.narrator) ?? '{}');
		return {
			enabled: saved?.enabled === true,
			provider: typeof saved?.provider === 'string' ? saved.provider : '',
			model: typeof saved?.model === 'string' ? saved.model : '',
			voiceId: typeof saved?.voiceId === 'string' ? saved.voiceId : ''
		};
	} catch {
		return { ...OFF };
	}
}

export function setNarrator(narrator: Narrator) {
	try {
		localStorage.setItem(STORAGE_INVENTORY.localStorage.narrator, JSON.stringify(narrator));
	} catch {
		// No storage: the story keeps its single voice.
	}
}

export interface SpeechPart {
	role: 'dialogue' | 'narration';
	text: string;
}

/** A reply in reading order, split into what is said and what is narrated. */
export function speechParts(reply: string): SpeechPart[] {
	const bold = /\*\*([^\n]+?)\*\*/g;
	// Without bold, *actions* are the narration and the rest is said.
	const marked = bold.test(reply);
	const pattern = marked ? /\*\*([^\n]+?)\*\*/g : /\*([^*\n]+)\*/g;
	const inside: SpeechPart['role'] = marked ? 'dialogue' : 'narration';
	const outside: SpeechPart['role'] = marked ? 'narration' : 'dialogue';
	const parts: SpeechPart[] = [];
	const add = (role: SpeechPart['role'], raw: string) => {
		const text = raw.replace(/\*/g, '').trim();
		// Punctuation left between two marks is not worth a change of voice.
		if (!/[\p{L}\p{N}]/u.test(text)) return;
		const last = parts.at(-1);
		if (last?.role === role) last.text += ' ' + text;
		else parts.push({ role, text });
	};
	let from = 0;
	for (const match of reply.matchAll(pattern)) {
		add(outside, reply.slice(from, match.index));
		add(inside, match[1]);
		from = match.index + match[0].length;
	}
	add(outside, reply.slice(from));
	return parts;
}
