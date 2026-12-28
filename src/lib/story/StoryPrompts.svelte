<script lang="ts">
	import { storyPrompts, TEMPLATES, PROMPT_LIMIT, type PromptKind } from './prompts.svelte';
	import { storyLang, storyStrings } from './strings';

	const story = storyStrings();
	const fields = [['generator', story.generatorPrompt], ['roleplay', story.roleplayPrompt]] as const;
	let open = $state(!storyPrompts.complete);
	let error = $state('');

	async function upload(kind: PromptKind, event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		error = '';
		try {
			// The size check comes first so a huge file is never read.
			if (file.size > PROMPT_LIMIT * 4) throw new Error('too-big');
			const text = (await file.text()).replace(/^\uFEFF/, '').trim();
			if (!text || text.length > PROMPT_LIMIT || text.includes('\0')) throw new Error('not-text');
			storyPrompts.set(kind, text);
		} catch {
			error = story.notText;
		}
	}
</script>

<details bind:open>
	<summary>{story.prompts}</summary>
	<p>{story.promptsHint}</p>
	{#if !storyPrompts.complete}<p role="alert">{story.missing}</p>{/if}
	{#each fields as [kind, label] (kind)}
		<div class="prompt">
			<label for="story-prompt-{kind}">{label}</label>
			<textarea id="story-prompt-{kind}" class="settings-field" rows="5" maxlength={PROMPT_LIMIT} dir="auto"
				value={storyPrompts[kind]} oninput={event => storyPrompts.set(kind, event.currentTarget.value)}></textarea>
			<div class="actions">
				<label class="btn btn-secondary">{story.upload}
					<input type="file" accept=".txt,text/plain" class="file" onchange={event => upload(kind, event)} />
				</label>
				{#if !storyPrompts[kind].trim()}
					<button type="button" class="btn btn-ghost" onclick={() => storyPrompts.set(kind, TEMPLATES[storyLang()][kind])}>{story.template}</button>
				{/if}
			</div>
		</div>
	{/each}
	{#if error}<p role="alert">{error}</p>{/if}
</details>

<style>
	details { min-width: 0; }
	summary { min-height: 34px; cursor: pointer; }
	.prompt { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; margin-top: 12px; }
	textarea { resize: vertical; line-height: 1.5; }
	.actions { display: flex; flex-wrap: wrap; gap: 8px; }
	.file { position: absolute; width: 1px; height: 1px; opacity: 0; }
	p { margin: 6px 0 0; font-size: 13px; color: var(--text-secondary); line-height: 1.45; }
	p[role=alert] { color: var(--color-error-text); }
</style>
