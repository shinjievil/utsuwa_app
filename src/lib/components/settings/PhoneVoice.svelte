<script lang="ts">
	import { onMount } from 'svelte';
	import { phoneVoices } from '$lib/services/tts/android-tts';
	import type { TtsSettingsState } from '$lib/stores/ai-services-settings.svelte';
	import { m } from '$lib/paraglide/messages';

	let { tts }: { tts: TtsSettingsState } = $props();
	let voices = $state(phoneVoices());

	// Android starts its voice engine a moment after the app opens.
	onMount(() => {
		const timer = setTimeout(() => (voices = phoneVoices()), 1200);
		return () => clearTimeout(timer);
	});
</script>

<label class="ai-field">
	<span class="settings-label">{m.app_set_voice()}</span>
	<select class="settings-field" value={tts.speechSettings.activeVoiceId ?? ''} onchange={(e) => tts.setSpeech('activeVoiceId', e.currentTarget.value)}>
		<option value="">{m.app_set_voice()} (Android)</option>
		{#each voices as voice (voice.id)}
			<option value={voice.id}>{voice.name}</option>
		{/each}
	</select>
</label>
