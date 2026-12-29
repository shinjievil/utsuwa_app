<script lang="ts">
	// Reads one reply aloud with the current companion's voice; tap again to stop.
	import { Icon } from '$lib/components/ui';
	import { modulesStore } from '$lib/stores/modules.svelte';
	import { settingsStore } from '$lib/stores/settings.svelte';
	import { characterStore } from '$lib/stores/character.svelte';
	import { ttsStore } from '$lib/stores/tts.svelte';
	import { getTTSProvider } from '$lib/services/providers/registry';
	import type { TTSProvider } from '$lib/types';
	import { buildTTSOptions } from '$lib/services/tts/tts-options';
	import { unlockAudioContext } from '$lib/services/tts';
	import { replyReadings } from '$lib/services/tts/speak-reply';
	import { getLocale } from '$lib/paraglide/runtime';

	let { text }: { text: string } = $props();

	const es = getLocale() === 'es';
	const speech = $derived(modulesStore.getModuleSettings('speech'));
	const available = $derived(!!modulesStore.getModuleState('speech')?.enabled && !!speech.activeProvider);
	let playing = $state(false);
	const active = $derived(playing && ttsStore.isSpeaking);
	const label = $derived(active ? (es ? 'Detener voz' : 'Stop voice') : es ? 'Escuchar' : 'Play');

	async function toggle(event: MouseEvent) {
		// The speech bubble closes on tap; this button must not close it.
		event.stopPropagation();
		if (active) {
			playing = false;
			return ttsStore.stop();
		}
		unlockAudioContext();
		ttsStore.stop();
		const provider = speech.activeProvider as TTSProvider;
		const options = buildTTSOptions(speech, provider, settingsStore.getProviderConfig(provider), getTTSProvider(provider));
		playing = true;
		for (const reading of replyReadings(text, options, speech, !!characterStore.state.storyMode)) {
			void ttsStore.speak(reading.text, reading.options);
		}
	}
</script>

{#if available}
	<button type="button" class="btn btn-ghost play" aria-label={label} title={label} onclick={toggle}>
		<Icon name={active ? 'stop' : 'play'} size={14} />
	</button>
{/if}

<style>
	.play { width: 36px; height: 36px; padding: 0; justify-content: center; }
</style>
