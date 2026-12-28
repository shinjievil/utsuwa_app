<script lang="ts">
	// The Android WebView can't paste a copied image into a text box, so the app
	// reads the clipboard natively and offers it here.
	import { onMount } from 'svelte';
	import { getLocale } from '$lib/paraglide/runtime';
	import { queueFiles } from './attach-files';

	let { visionCapable }: { visionCapable: boolean } = $props();

	const clipboard = (window as { UtsuwaClipboardNative?: { imageStamp(): string; readImage(): string } }).UtsuwaClipboardNative;
	const es = getLocale() === 'es';
	let stamp = $state('');
	// The copied image stays on the clipboard; don't offer the same one again.
	let used = $state('');
	let failed = $state(false);

	onMount(() => {
		if (!clipboard) return;
		const look = () => { if (!document.hidden) stamp = clipboard.imageStamp(); };
		look();
		const timer = setInterval(look, 1500);
		return () => clearInterval(timer);
	});

	async function paste() {
		const data = clipboard!.readImage();
		failed = !data;
		if (!data) return;
		const blob = await (await fetch(data)).blob();
		const files = new DataTransfer();
		files.items.add(new File([blob], 'imagen-pegada', { type: blob.type }));
		await queueFiles(files.files, visionCapable);
		if (visionCapable) used = stamp;
	}
</script>

{#if stamp && stamp !== used}
	<div class="paste">
		<button type="button" class="btn btn-secondary btn-sm" onclick={paste}>{es ? 'Pegar imagen' : 'Paste image'}</button>
		{#if failed}<span role="alert">{es ? 'No se pudo leer la imagen.' : 'Could not read the image.'}</span>{/if}
	</div>
{/if}

<style>
	.paste { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 0.5rem; padding: 0 0.5rem; }
	span { font-size: 12px; color: var(--color-error-text); }
</style>
