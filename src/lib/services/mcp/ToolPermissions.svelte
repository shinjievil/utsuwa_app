<script lang="ts">
	import { onMount } from 'svelte';
	import SettingsSection from '$lib/components/settings/SettingsSection.svelte';
	import { mcpStore } from '$lib/stores/mcp.svelte';
	import { isCalendarWrite } from '$lib/services/google/guard';
	import { getLocale } from '$lib/paraglide/runtime';
	import { callsAllowed, phoneAvailable, setCallsAllowed } from '$lib/services/phone/phone';

	const es = getLocale() === 'es';
	let phone = $state(false);
	let calls = $state(true);
	onMount(() => {
		phone = phoneAvailable();
		calls = callsAllowed();
	});

	const groups = $derived(
		mcpStore.servers
			.map((server) => ({ server, tools: mcpStore.tools.filter((tool) => tool.serverId === server.id) }))
			.filter((group) => group.tools.length)
	);
</script>

{#if phone || groups.length}
	<SettingsSection title={es ? 'Permisos' : 'Permissions'} description={es
		? 'Elige qué puede hacer el compañero sin preguntarte.'
		: 'Choose what your companion may do without asking.'}>
		{#if phone}
			<label class="row">
				<span>{es ? 'Hacer llamadas' : 'Phone calls'}</span>
				<select class="settings-field" value={calls ? 'ask' : 'never'}
					onchange={(e) => setCallsAllowed((calls = e.currentTarget.value === 'ask'))}>
					<option value="ask">{es ? 'Preguntar cada vez' : 'Ask every time'}</option>
					<option value="never">{es ? 'Nunca' : 'Never'}</option>
				</select>
			</label>
		{/if}
		{#each groups as { server, tools } (server.id)}
			<details>
				<summary>{server.name}</summary>
				{#each tools as tool (tool.name)}
					<label class="row">
						<span>{tool.name}</span>
						<select class="settings-field"
							value={server.toolPermissions?.[tool.name] ?? (server.askBeforeRun === false ? 'always' : 'ask')}
							onchange={(e) => mcpStore.setToolPermission(server.id, tool.name, e.currentTarget.value as 'ask' | 'always' | 'never')}>
							<option value="ask">{es ? 'Preguntar' : 'Ask'}</option>
							{#if !(server.auth?.type === 'google' && isCalendarWrite(server.url ?? '', tool.name))}
								<option value="always">{es ? 'Siempre' : 'Always'}</option>
							{/if}
							<option value="never">{es ? 'Nunca' : 'Never'}</option>
						</select>
					</label>
				{/each}
			</details>
		{/each}
	</SettingsSection>
{/if}

<style>
	details { margin-top: 8px; }
	summary { cursor: pointer; min-height: 32px; font-weight: 600; font-size: 14px; }
	.row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 0; font-size: 13px; }
	span { min-width: 0; overflow-wrap: anywhere; }
	select { width: 190px; max-width: 55%; flex: none; }
</style>
