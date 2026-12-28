<script lang="ts">
	import SettingsSection from '$lib/components/settings/SettingsSection.svelte';
	import VoiceSetup from './VoiceSetup.svelte';
	import { characterStore } from '$lib/stores/character.svelte';
	import UserName from './UserName.svelte';
	import { composeStory, decomposeStory, emptyCard } from './story';
	import { storyLang, storyStrings } from './strings';

	const story = storyStrings();
	const fields = [['description', 4], ['personality', 3], ['scenario', 3], ['greeting', 4]] as const;
	// Strings, not the state object: every turn replaces the state, which would
	// wipe a half-typed edit.
	const prompt = $derived(characterStore.systemPrompt);
	const greeting = $derived(characterStore.state.storyGreeting ?? '');
	const saved = $derived(decomposeStory(prompt, greeting, storyLang()));
	let card = $state(emptyCard());
	$effect(() => { card = { ...saved.card }; });

	function save() {
		if (fields.every(([key]) => card[key] === saved.card[key])) return;
		const next = composeStory({ ...card, name: characterStore.state.name }, saved.lang);
		characterStore.updatePersona({ systemPrompt: next.systemPrompt, storyGreeting: next.greeting });
	}
</script>

<SettingsSection title={story.sheet} description={story.sheetHint}>
	<div class="ai-fields">
		<UserName />
		{#each fields as [key, rows] (key)}
			<div class="ai-field">
				<label class="settings-label" for="story-{key}">{story[key]}</label>
				<textarea id="story-{key}" class="settings-field" {rows} maxlength="6000" dir="auto" bind:value={card[key]} onblur={save}></textarea>
			</div>
		{/each}
	</div>
</SettingsSection>

<VoiceSetup />
