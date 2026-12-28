<script lang="ts">
	// Turns the fingerprint lock of the Android app on and off. The lock itself
	// is native (AppLock.kt); this only shows in builds that include it.
	import { onMount } from 'svelte';
	import { getLocale } from '$lib/paraglide/runtime';

	const lock = (window as { UtsuwaLockNative?: { isEnabled(): boolean; setEnabled(value: boolean): void } }).UtsuwaLockNative;
	const text = getLocale() === 'es'
		? { label: 'Bloqueo con huella', on: 'Activar', off: 'Desactivar' }
		: { label: 'Fingerprint lock', on: 'Turn on', off: 'Turn off' };
	let enabled = $state(lock?.isEnabled() ?? false);
	let error = $state('');

	onMount(() => {
		const listen = (event: Event) => ({ enabled, error } = (event as CustomEvent).detail);
		window.addEventListener('fork-lock', listen);
		return () => window.removeEventListener('fork-lock', listen);
	});
</script>

{#if lock}
	<div class="row">
		<span>{text.label}</span>
		<button type="button" class="btn btn-secondary btn-sm" onclick={() => { error = ''; lock.setEnabled(!enabled); }}>
			{enabled ? text.off : text.on}
		</button>
	</div>
	{#if error}<p role="alert">{error}</p>{/if}
{/if}

<style>
	.row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 1rem; padding: 0 0.75rem; font-size: 0.85rem; color: var(--text-secondary); }
	p { margin: 6px 0 0; padding: 0 0.75rem; font-size: 0.75rem; color: var(--color-error-text); }
</style>
