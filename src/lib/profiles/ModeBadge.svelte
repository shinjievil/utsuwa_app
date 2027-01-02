<script lang="ts">
	// Tells the kinds of companion apart in the list.
	import { m } from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { storyStrings } from '$lib/story/strings';
	import { profileMode, type Mode } from './mode-label';
	import type { Profile } from './catalog';

	let { profile }: { profile: Profile } = $props();
	let mode = $state<Mode>();

	const labels = (): Record<Mode, string> => ({
		story: storyStrings().mode,
		assistant: getLocale() === 'es' ? 'Asistente AI' : 'AI assistant',
		dating: m.app_set_mode_dating(),
		companion: m.app_set_mode_companion()
	});

	$effect(() => {
		let closed = false;
		void profileMode(profile).then((value) => { if (!closed) mode = value; });
		return () => { closed = true; };
	});
</script>

{#if mode}<span data-mode={mode}>{labels()[mode]}</span>{/if}

<style>
	span { flex: none; justify-self: start; padding: 1px 8px; border-radius: 999px; background: var(--accent); color: var(--accent-contrast); font-size: 11px; font-weight: 600; line-height: 1.5; }
	/* Story keeps the filled pill; the others are outlined. */
	span:not([data-mode='story']) { background: transparent; color: var(--text-primary); border: 1px solid var(--accent); }
</style>
