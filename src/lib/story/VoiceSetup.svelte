<script lang="ts">
	// Each companion keeps its own voice, so this sets the story character's.
	import TtsSettings from '$lib/components/settings/TtsSettings.svelte';
	import { createTtsSettingsState } from '$lib/stores/ai-services-settings.svelte';
	import '../../routes/app/settings/settings-page.css';

	const state = createTtsSettingsState();
</script>

<TtsSettings {state} />
