<script lang="ts">
	import { Dialog } from 'bits-ui';
	import Icon from '$lib/components/ui/Icon.svelte';
	import { completeJson } from '$lib/services/llm/transport';
	import { resolveActiveLLM } from '$lib/services/llm/active-llm';
	import { CATEGORIES, generatorRequest, langIndex, parseGenerated, randomSelection, toggle, type Selection } from './generate';
	import { storyLang, storyStrings } from './strings';
	import type { StoryCard } from './story';
	import { storyPrompts } from './prompts.svelte';
	import ChatSetup from './ChatSetup.svelte';

	let { oncreate }: { oncreate: (card: StoryCard) => void } = $props();

	const story = storyStrings();
	const index = langIndex(storyLang());
	let open = $state(false);
	let selection = $state<Selection>({});
	let idea = $state('');
	let busy = $state(false);
	let error = $state('');
	// Stays on while the dialog is open: hiding it at the first typed character
	// of a key would take the field away.
	let setup = $state(false);
	const ready = $derived(open && !!resolveActiveLLM()?.model);
	let request: AbortController | undefined;

	async function generate() {
		error = '';
		if (!storyPrompts.complete) return void (error = story.missing);
		const llm = resolveActiveLLM();
		if (!llm?.model) {
			setup = true;
			return void (error = story.noModel);
		}
		const current = (request = new AbortController());
		busy = true;
		const reply = await completeJson({ ...llm, ...generatorRequest(selection, idea, storyLang(), storyPrompts.generator), maxTokens: 2000, signal: current.signal });
		if (current.signal.aborted) return;
		busy = false;
		try {
			oncreate(parseGenerated(reply ?? ''));
			open = false;
		} catch {
			error = story.failed;
		}
	}

	function onOpenChange(next: boolean) {
		if (next) {
			setup = !resolveActiveLLM()?.model;
			return;
		}
		request?.abort();
		busy = false;
		error = '';
	}
</script>

<Dialog.Root bind:open {onOpenChange}>
	<Dialog.Trigger type="button" class="btn btn-primary"><Icon name="sparkles" size={15}/>{story.ai}</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Overlay class="ui-dialog-backdrop" />
		<Dialog.Content class="ui-dialog ai-creator">
			<div class="body">
				<header>
					<Dialog.Title class="title">{story.ai}</Dialog.Title>
					<Dialog.Close type="button" class="btn btn-ghost btn-icon" aria-label={story.close}><Icon name="x" size={16}/></Dialog.Close>
				</header>
				<Dialog.Description class="description">{story.aiIntro}</Dialog.Description>
				<input class="settings-field" maxlength="500" dir="auto" placeholder={story.idea} aria-label={story.idea} bind:value={idea} />
				{#if setup}
					<ChatSetup />
					{#if ready}<p class="ready" role="status">{story.chatReady}</p>{/if}
				{/if}
				{#each CATEGORIES as category (category.id)}
					<fieldset>
						<legend>{category.label[index]}</legend>
						<div class="chips">
							{#each category.options as option, i (option[1])}
								<button type="button" class="chip" aria-pressed={selection[category.id]?.includes(i) ?? false}
									onclick={() => selection[category.id] = toggle(selection[category.id] ?? [], i, category.max)}>{option[index]}</button>
							{/each}
						</div>
					</fieldset>
				{/each}
				<footer>
					{#if !storyPrompts.complete}<p role="alert">{story.missing}</p>
					{:else if error && !(ready && error === story.noModel)}<p role="alert">{error}</p>{/if}
					<button type="button" class="btn btn-secondary" disabled={busy} onclick={() => selection = randomSelection()}>{story.random}</button>
					<button type="button" class="btn btn-primary" disabled={busy} onclick={generate}>{busy ? story.creating : story.create}</button>
				</footer>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>

<style>
	:global(.ai-creator) { --dialog-width: 460px; }
	.body { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 20px 20px 0; font-size: 14px; background: inherit; }
	header { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
	header :global(.title) { font-size: 18px; font-weight: 600; }
	:global(.ai-creator .description) { margin-top: -8px; font-size: 13px; color: var(--text-secondary); line-height: 1.45; }
	fieldset { min-width: 0; }
	legend { margin-bottom: 8px; color: var(--text-secondary); }
	.chips { display: flex; flex-wrap: wrap; gap: 8px; }
	.chip { min-height: 34px; padding: 0 14px; border-radius: 999px; background: var(--control-bg); cursor: pointer; }
	.chip:hover { background: var(--control-hover); }
	.chip[aria-pressed=true] { background: var(--accent); color: var(--accent-contrast); }
	footer { position: sticky; bottom: 0; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 12px 0 20px; background: inherit; }
	p { width: 100%; margin: 0; font-size: 13px; color: var(--color-error-text); }
	p.ready { color: var(--text-secondary); }
</style>
