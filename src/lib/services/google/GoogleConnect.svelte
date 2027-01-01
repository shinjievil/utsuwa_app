<script lang="ts">
	import { onMount } from 'svelte';
	import SettingsSection from '$lib/components/settings/SettingsSection.svelte';
	import { Button } from '$lib/components/ui';
	import { mcpStore } from '$lib/stores/mcp.svelte';
	import { getLocale } from '$lib/paraglide/runtime';
	import { forgetGoogleToken, googleAvailable, googleToken } from './auth';
	import { GOOGLE_SERVERS } from './guard';

	const es = getLocale() === 'es';
	const connected = $derived(mcpStore.servers.filter((server) => server.auth?.type === 'google'));
	let busy = $state(false);
	let error = $state('');
	// Only known on the phone, not while the page is being built.
	let available = $state(false);
	onMount(() => void (available = googleAvailable()));

	async function connect() {
		busy = true;
		error = '';
		try {
			await googleToken(true);
			for (const { name, url } of GOOGLE_SERVERS) {
				if (connected.some((server) => server.url === url)) continue;
				mcpStore.addServer({ name, url, transport: 'http', auth: { type: 'google' }, enabled: true });
			}
			void mcpStore.refreshTools();
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
		}
		busy = false;
	}

	function disconnect() {
		for (const server of connected) mcpStore.removeServer(server.id);
		forgetGoogleToken();
	}
</script>

{#if available}
	<SettingsSection title="Google" description={es
		? 'Deja que tu compañero lea tu correo, calendario, Drive, documentos y contactos, y crear o editar eventos de tu calendario (confirmando cada uno). No puede enviar correos ni borrar. Lo que lea se envía a tu proveedor de IA.'
		: 'Lets your companion read your mail, calendar, Drive, documents and contacts, and create or edit calendar events (you confirm each one). It cannot send mail or delete. What it reads is sent to your AI provider.'}>
		<div class="google">
			<Button disabled={busy} onclick={connect}>{es ? 'Conectar con Google' : 'Connect with Google'}</Button>
			{#if connected.length}<Button variant="ghost" onclick={disconnect}>{es ? 'Desconectar' : 'Disconnect'}</Button>{/if}
		</div>
		{#if error}<p role="alert">{error}</p>{/if}
	</SettingsSection>
{/if}

<style>
	.google { display: flex; flex-wrap: wrap; gap: 8px; }
	p { color: var(--color-error-text); font-size: 13px; margin: 8px 0 0; }
</style>
