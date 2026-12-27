<script lang="ts">
	// The chat section of Settings > LLM Model, so a key can be added without
	// leaving (and losing) the form that needs it.
	import LlmSettings from '$lib/components/settings/LlmSettings.svelte';
	import { createLlmSettingsState } from '$lib/stores/ai-services-settings.svelte';
	import '../../routes/app/settings/settings-page.css';

	const state = createLlmSettingsState();
</script>

<LlmSettings {state} />
