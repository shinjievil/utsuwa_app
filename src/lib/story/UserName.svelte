<script lang="ts">
	import { setStoryUserName, storyUserName } from './user-name';
	import { storyStrings } from './strings';

	const story = storyStrings();
	const id = $props.id();
	let name = $state(storyUserName());
</script>

<div>
	<label class="settings-label" for={id}>{story.userName}</label>
	<input {id} class="settings-field" maxlength="40" dir="auto" autocomplete="off" bind:value={name} oninput={() => setStoryUserName(name)} />
	<p>{story.userNameHint}</p>
</div>

<style>
	div { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
	p { margin: 0; font-size: 13px; color: var(--text-secondary); line-height: 1.45; }
</style>
