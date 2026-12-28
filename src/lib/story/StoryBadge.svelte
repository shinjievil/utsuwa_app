<script lang="ts">
	// Marks story characters in companion lists.
	import { isStory } from './remove';
	import { storyStrings } from './strings';
	import type { Profile } from '$lib/profiles/catalog';

	let { profile }: { profile: Profile } = $props();
	let story = $state(false);

	$effect(() => {
		let closed = false;
		void isStory(profile).then((value) => { if (!closed) story = value; });
		return () => { closed = true; };
	});
</script>

{#if story}<span>{storyStrings().mode}</span>{/if}

<style>
	span { flex: none; justify-self: start; padding: 1px 8px; border-radius: 999px; background: var(--accent); color: var(--accent-contrast); font-size: 11px; font-weight: 600; line-height: 1.5; }
</style>
