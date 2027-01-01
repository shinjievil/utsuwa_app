<script lang="ts">
	import { onDestroy } from 'svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import { modulesStore } from '$lib/stores/modules.svelte';
	import { getLocale } from '$lib/paraglide/runtime';
	import { LIVE_VOICE } from '$lib/db/storage-inventory';
	import { LIVE_VOICES } from './protocol';
	import { geminiLive } from './session.svelte';

	const es = getLocale() === 'es';
	const gemini = $derived(modulesStore.getModuleSettings('consciousness').activeProvider === 'google');
	let voice = $state((typeof localStorage === 'undefined' ? null : localStorage.getItem(LIVE_VOICE)) ?? LIVE_VOICES[0]);
	onDestroy(() => geminiLive.stop());
</script>

{#if gemini}
	<div class="live">
		{#if geminiLive.error}<p role="alert">{geminiLive.error}</p>{/if}
		{#if geminiLive.status === 'on' && geminiLive.caption}<p class="caption">{geminiLive.caption}</p>{/if}
		<div class="controls">
			{#if geminiLive.status === 'off'}
				<button type="button" class="btn btn-primary" onclick={() => geminiLive.start(voice)}>
					<Icon name="mic" size={15} />{es ? 'Gemini en vivo' : 'Gemini Live'}
				</button>
				<select class="settings-field" aria-label={es ? 'Voz' : 'Voice'} bind:value={voice}
					onchange={() => localStorage.setItem(LIVE_VOICE, voice)}>
					{#each LIVE_VOICES as name (name)}<option value={name}>{name}</option>{/each}
				</select>
			{:else}
				<button type="button" class="btn btn-danger" onclick={() => geminiLive.stop()}>
					{geminiLive.status === 'connecting' ? (es ? 'Conectando… Cancelar' : 'Connecting… Cancel') : es ? 'Terminar' : 'End'}
				</button>
			{/if}
		</div>
	</div>
{/if}

<style>
	.live { position: fixed; left: 12px; right: 12px; bottom: 160px; z-index: 40; display: grid; justify-items: center; gap: 8px; pointer-events: none; }
	.controls, p { pointer-events: auto; }
	.controls { display: flex; gap: 8px; }
	select { width: auto; }
	p { margin: 0; max-width: 420px; max-height: 120px; overflow-y: auto; padding: 8px 12px; border-radius: var(--radius-panel); background: var(--control-bg); font-size: 13px; line-height: 1.45; }
	p[role=alert] { color: var(--color-error-text); }
</style>
