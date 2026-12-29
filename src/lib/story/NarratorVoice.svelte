<script lang="ts">
	import { onMount } from 'svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import SettingsSection from '$lib/components/settings/SettingsSection.svelte';
	import { ProviderDropdown } from '$lib/components/ui';
	import { getTTSProvider } from '$lib/services/providers/registry';
	import { settingsStore } from '$lib/stores/settings.svelte';
	import { phoneVoices } from '$lib/services/tts/android-tts';
	import { getNarrator, setNarrator, type Narrator } from './narrator';
	import { storyStrings } from './strings';

	const story = storyStrings();
	let narrator = $state(getNarrator());
	let voices = $state(phoneVoices());
	const provider = $derived(narrator.provider ? getTTSProvider(narrator.provider) : undefined);

	function change(next: Partial<Narrator>) {
		narrator = { ...narrator, ...next };
		setNarrator(narrator);
	}

	// Android starts its voice engine a moment after the app opens.
	onMount(() => {
		const timer = setTimeout(() => (voices = phoneVoices()), 1200);
		return () => clearTimeout(timer);
	});
</script>

<SettingsSection title={story.narrator} description={story.narratorHint}>
	{#snippet actions()}<Switch checked={narrator.enabled} onchange={(enabled: boolean) => change({ enabled })} label={story.narrator} />{/snippet}
	{#if narrator.enabled}
		<div class="ai-fields">
			<div class="ai-field">
				<span class="settings-label">{story.narratorProvider}</span>
				<ProviderDropdown type="tts" value={narrator.provider} placeholder={story.narratorProvider}
					onSelect={(id: string) => change({ provider: id, model: getTTSProvider(id)?.models?.[0]?.id ?? '', voiceId: '' })} />
			</div>
			{#if provider}
				{#if provider.requiresApiKey}
					<label class="ai-field">
						<span class="settings-label">API key</span>
						<input type="password" class="settings-field" autocomplete="off"
							value={settingsStore.getProviderConfig(provider.id).apiKey ?? ''}
							oninput={(e) => settingsStore.setProviderConfig(provider.id, { apiKey: e.currentTarget.value.trim() })} />
					</label>
				{/if}
				{#if provider.id === 'android-tts'}
					<label class="ai-field">
						<span class="settings-label">{story.narratorVoice}</span>
						<select class="settings-field" value={narrator.voiceId} onchange={(e) => change({ voiceId: e.currentTarget.value })}>
							<option value="">Android</option>
							{#each voices as voice (voice.id)}<option value={voice.id}>{voice.name}</option>{/each}
						</select>
					</label>
				{:else}
					<label class="ai-field">
						<span class="settings-label">{story.narratorModel}</span>
						<input class="settings-field" list="narrator-models" value={narrator.model} onchange={(e) => change({ model: e.currentTarget.value.trim() })} />
						<datalist id="narrator-models">{#each provider.models ?? [] as model (model.id)}<option value={model.id}>{model.name}</option>{/each}</datalist>
					</label>
					<label class="ai-field">
						<span class="settings-label">{story.narratorVoice}</span>
						<input class="settings-field" list="narrator-voices" value={narrator.voiceId} onchange={(e) => change({ voiceId: e.currentTarget.value.trim() })} />
						<datalist id="narrator-voices">{#each provider.voices ?? [] as voice (voice.id)}<option value={voice.id}>{voice.name}</option>{/each}</datalist>
					</label>
				{/if}
			{/if}
		</div>
	{/if}
</SettingsSection>
