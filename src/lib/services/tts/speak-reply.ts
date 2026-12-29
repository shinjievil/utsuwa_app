// What to read for one reply and with which voice, in order.
import { buildTTSOptions } from './tts-options';
import type { TTSOptions } from './index';
import { getTTSProvider } from '$lib/services/providers/registry';
import { settingsStore } from '$lib/stores/settings.svelte';
import { getNarrator, speechParts } from '$lib/story/narrator';
import { spokenDialogue } from '$lib/story/story';
import type { SpeechSettings } from '$lib/services/modules/settings';
import type { TTSProvider } from '$lib/types';

export const usesNarrator = (story: boolean) => story && getNarrator().enabled && !!getNarrator().provider;

export function replyReadings(
	text: string,
	options: TTSOptions,
	speech: SpeechSettings,
	story: boolean
): Array<{ text: string; options: TTSOptions }> {
	// Story mode puts dialogue in bold and narration in *asterisks*.
	if (!usesNarrator(story)) return [{ text: story ? spokenDialogue(text) : text, options }];
	const narrator = getNarrator();
	const provider = narrator.provider as TTSProvider;
	const voice = buildTTSOptions(
		{ ...speech, activeProvider: provider, activeModel: narrator.model, activeVoiceId: narrator.voiceId },
		provider,
		settingsStore.getProviderConfig(provider),
		getTTSProvider(provider)
	);
	return speechParts(text).map((part) => ({ text: part.text, options: part.role === 'dialogue' ? options : voice }));
}
