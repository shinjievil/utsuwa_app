<script lang="ts">
	// The Android WebView can't paste a copied image into a text box, so the app
	// reads the clipboard natively and offers it here.
	import { onMount } from 'svelte';
	import { getLocale } from '$lib/paraglide/runtime';
	import { queueFiles } from './attach-files';
	import { PASTE_SEEN } from '$lib/db/storage-inventory';

	let { visionCapable }: { visionCapable: boolean } = $props();

	const clipboard = (window as { UtsuwaClipboardNative?: { imageStamp(): string; readImage(): string } }).UtsuwaClipboardNative;
	const es = getLocale() === 'es';
	let stamp = $state('');
	// The copied image stays on the clipboard after pasting it, so remember it:
	// every chat box and the next app start must stop offering that one.
	let seen = $state(localStorage.getItem(PASTE_SEEN) ?? '');

	function done() {
		seen = stamp;
		localStorage.setItem(PASTE_SEEN, stamp);
	}

	onMount(() => {
		if (!clipboard) return;
		const look = () => {
			if (document.hidden) return;
			stamp = clipboard.imageStamp();
			seen = localStorage.getItem(PASTE_SEEN) ?? '';
		};
		look();
		const timer = setInterval(look, 1500);
		return () => clearInterval(timer);
	});

	async function paste() {
		const data = clipboard!.readImage();
		// An image that can't be read isn't one the user can paste.
		if (!data) return done();
		const blob = await (await fetch(data)).blob();
		const files = new DataTransfer();
		files.items.add(new File([blob], 'imagen-pegada', { type: blob.type }));
		await queueFiles(files.files, visionCapable);
		done();
	}
</script>

{#if stamp && stamp !== seen}
	<div class="paste">
		<button type="button" class="btn btn-secondary btn-sm" onclick={paste}>{es ? 'Pegar imagen' : 'Paste image'}</button>
		<button type="button" class="btn btn-secondary btn-sm" onclick={done} aria-label={es ? 'Ocultar' : 'Dismiss'}>✕</button>
	</div>
{/if}

<style>
	.paste { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 0.5rem; padding: 0 0.5rem; }
</style>
