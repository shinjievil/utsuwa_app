<script module lang="ts">
	// Once per launch, so a history the user cleared stays cleared.
	let loaded = false;
	let shown = false;
</script>

<script lang="ts">
	// Opens and closes the conversation from the main screen, so a reply that
	// was dismissed can be read again.
	import { onMount, untrack } from 'svelte';
	import { db } from '$lib/db';
	import { chatStore } from '$lib/stores/chat.svelte';
	import { displayStore } from '$lib/stores/display.svelte';
	import { getLocale } from '$lib/paraglide/runtime';
	import { Icon } from '$lib/components/ui';

	const open = $derived(displayStore.chatDisplayMode === 'sidebar');
	const label = getLocale() === 'es' ? 'Ver conversación' : 'Show conversation';
	// After the app is reopened the window starts empty: bring back the last
	// saved messages, unless something has been said since.
	let loading: Promise<void> | undefined;
	function loadHistory() {
		return (loading ??= readHistory());
	}
	async function readHistory() {
		if (loaded || chatStore.transcript.some((t) => t.id !== 'story-greeting')) return;
		loaded = true;
		const rows = await db.conversationTurns.orderBy('id').reverse().limit(60).toArray();
		if (!rows.length || chatStore.transcript.some((t) => t.id !== 'story-greeting')) return;
		chatStore.restoreTranscript(rows.reverse().flatMap((row) =>
			typeof row.content === 'string' && (row.role === 'user' || row.role === 'assistant')
				? [{ id: 'turn-' + row.id, role: row.role, content: row.content, timestamp: new Date(row.createdAt) }]
				: []));
	}

	// Also when the window is already open, as after switching companions.
	$effect(() => {
		if (open) untrack(() => void loadHistory().catch((e) => console.error('[chat] history', e)));
	});

	// Entering a companion shows its last reply in the bubble, as if just said.
	let { onLastReply }: { onLastReply?: (text: string) => void } = $props();
	onMount(() => void loadHistory().then(() => {
		if (shown) return;
		shown = true;
		const last = chatStore.transcript.findLast((t) => t.role === 'assistant' && t.id !== 'story-greeting');
		if (!last) return;
		displayStore.setChatDisplayMode('bubble');
		onLastReply?.(last.content);
	}).catch((e) => console.error('[chat] history', e)));

	function toggle() {
		displayStore.setChatDisplayMode(open ? 'bubble' : 'sidebar');
	}
</script>

<button type="button" class="chat-toggle" aria-pressed={open} aria-label={label} title={label} onclick={toggle}>
	<Icon name={open ? 'x' : 'message-circle'} size={20} />
</button>

<style>
	.chat-toggle {
		position: fixed; top: calc(1rem + 52px); right: 1rem; z-index: 46;
		display: grid; place-items: center; width: 44px; height: 44px; cursor: pointer;
		border: 1px solid var(--border-subtle); border-radius: var(--control-radius, var(--radius-md));
		background: color-mix(in srgb, var(--control-bg) 45%, transparent); color: var(--text-primary);
	}
</style>
