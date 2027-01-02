<script lang="ts">
	import { Dialog } from 'bits-ui';
	import { m } from '$lib/paraglide/messages';
	import Button from '$lib/components/ui/Button.svelte';
	import Select from '$lib/components/ui/Select.svelte';
	import SegmentedControl from '$lib/components/ui/SegmentedControl.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import { LLM_PROVIDERS } from '$lib/services/providers/registry';
	import { settingsStore } from '$lib/stores/settings.svelte';
	import { modulesStore } from '$lib/stores/modules.svelte';
	import { vrmGalleryStore } from '$lib/stores/vrm-gallery.svelte';
	import { profileManager, profileError } from './manager.svelte';
	import { SwitchFailure } from './coordination';
	import { deleteUploadedModel, listUploadedModels, profilesUsing, type UploadedModel } from './uploaded-models';
	import { ASSISTANT_MODEL, ASSISTANT_PROVIDER, assistantPrompt } from './assistant';
	import { getLocale } from '$lib/paraglide/runtime';
	import { withProfileWrite } from './runtime';
	import type { AppMode } from '$lib/types/character';
	import { composeStory, describesMinor, emptyCard, readableCard, parseCardFile, CARD_FILE_LIMIT, type StoryCard } from '$lib/story/story';
	import { EXAMPLES } from '$lib/story/examples';
	import { storyLang, storyStrings } from '$lib/story/strings';
	import AiCreator from '$lib/story/AiCreator.svelte';
	import UserName from '$lib/story/UserName.svelte';
	import StoryPrompts from '$lib/story/StoryPrompts.svelte';
	import { storyPrompts } from '$lib/story/prompts.svelte';

	let nameInput: HTMLInputElement;
	let duplicate = $state(false);
	let footer = $state<HTMLElement>();
	let name = $state('');
	let mode = $state<AppMode | 'story' | 'assistant'>('companion');
	let geminiKey = $state('');
	const savedGemini = $derived(settingsStore.getProviderConfig(ASSISTANT_PROVIDER));
	let card = $state<StoryCard>(emptyCard());
	let cardError = $state('');
	const story = storyStrings();
	const storyFields = [['description', 3], ['personality', 2], ['scenario', 2], ['greeting', 3]] as const;

	function useCard(next: StoryCard) {
		card = readableCard(next);
		name = next.name;
		duplicate = false;
		cardError = '';
	}

	async function importCard(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		if (file.size > CARD_FILE_LIMIT) return void (cardError = story.tooBig);
		try {
			useCard(parseCardFile(new Uint8Array(await file.arrayBuffer())));
		} catch {
			cardError = story.notCard;
		}
	}
	let avatar = $state('default-sample-b');
	let reuse = $state(false);
	let selected = $state('');
	let error = $state('');
	let uploaded = $state.raw<UploadedModel[]>([]);
	const models = $derived<Array<{ id: string; name: string; previewUrl?: string; from?: string }>>(
		[...vrmGalleryStore.models.filter(model => model.isDefault), ...uploaded]);
	async function loadUploaded() {
		uploaded = await listUploadedModels(profileManager.profiles.filter(p => !p.blocked).map(p => p.id));
	}
	const es = getLocale() === 'es';
	// The uploaded model waiting for a yes or no, and who is wearing it.
	let doomed = $state.raw<UploadedModel>();
	let inUse = $state('');
	const FALLBACK = 'default-sample-b';
	const fallbackName = $derived(vrmGalleryStore.models.find(model => model.id === FALLBACK)?.name);
	let deletingModel = $state(false);
	async function askDelete(id: string) {
		doomed = undefined;
		inUse = '';
		const profiles = profileManager.profiles.filter(p => !p.blocked);
		const current = profileManager.active.id;
		const others = await profilesUsing(profiles.map(p => p.id).filter(p => p !== current), id);
		if (vrmGalleryStore.activeModelId === id) others.push(current);
		inUse = profiles.filter(p => others.includes(p.id)).map(p => p.name).join(', ');
		doomed = uploaded.find(model => model.id === id);
	}
	async function deleteModel() {
		const id = doomed?.id;
		if (!id || deletingModel) return;
		deletingModel = true;
		error = '';
		try {
			// The current companion's gallery is also held in memory.
			await vrmGalleryStore.removeModel(id);
			await withProfileWrite(async () => {
				for (const profile of profileManager.profiles) {
					if (!profile.blocked && profile.id !== profileManager.active.id) await deleteUploadedModel(profile.id, id, FALLBACK);
				}
			});
			if (avatar === id) avatar = FALLBACK;
			doomed = undefined;
		} catch (e) {
			error = profileError(e);
		}
		await loadUploaded();
		deletingModel = false;
	}
	const configured = $derived(settingsStore.getConfiguredProviders('llm'));
	const providers = $derived(LLM_PROVIDERS.filter(provider => configured.includes(provider.id)));
	const provider = $derived(providers.find(p => p.id === selected) ?? providers[0]);
	const connection = $derived(provider ? settingsStore.getProviderConfig(provider.id) : {});
	const endpoint = $derived.by(() => {
		try {
			// A custom URL can contain credentials, query parameters or path tokens.
			return new URL(connection.baseUrl || provider?.defaultBaseUrl || '').host;
		} catch { return ''; }
	});

	const activeChat = $derived(modulesStore.getModuleSettings('consciousness'));

	// The voice in use now, or else the phone's own.
	function storyVoice() {
		const speech = modulesStore.getModuleSettings('speech');
		if (modulesStore.isModuleEnabled('speech') && speech.activeProvider) {
			const config = settingsStore.getProviderConfig(speech.activeProvider);
			return { id: speech.activeProvider, voiceId: speech.activeVoiceId, model: speech.activeModel, language: speech.activeLanguage, apiKey: config.apiKey, baseUrl: config.baseUrl };
		}
		return 'UtsuwaTtsNative' in window ? { id: 'android-tts', language: storyLang() } : undefined;
	}

	// A new companion starts with no chat. For a story, offer the one in use.
	function chooseMode(next: AppMode | 'story' | 'assistant') {
		mode = next;
		const current = activeChat.activeProvider;
		if (next !== 'story' || !current || !providers.some(p => p.id === current)) return;
		reuse = true;
		selected = current;
	}

	$effect(() => {
		if (duplicate && nameInput) {
			nameInput.focus({ preventScroll: true });
			nameInput.scrollIntoView({ block: 'center' });
		} else if (error) footer?.scrollIntoView({ block: 'nearest' });
	});

	async function create(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		if (mode === 'story' && !storyPrompts.complete) return void (error = story.missing);
		const assistant = mode === 'assistant';
		const apiKey = geminiKey.trim() || savedGemini.apiKey;
		if (assistant && !apiKey) return void (error = es ? 'Falta la clave de Gemini.' : 'The Gemini key is missing.');
		try {
			await profileManager.create({
				name: name.trim(), avatar, avatarFrom: uploaded.find(model => model.id === avatar)?.from,
				mode: mode === 'assistant' ? 'companion' : mode !== 'story' ? mode : describesMinor(card) ? 'companion' : 'dating_sim',
				speech: mode === 'story' || assistant ? storyVoice() : undefined,
				assistant: assistant ? assistantPrompt(es) : undefined,
				story: mode === 'story' ? composeStory({ ...card, name: name.trim() }, storyLang(), storyPrompts.roleplay) : undefined,
				provider: assistant ? { id: ASSISTANT_PROVIDER, apiKey, baseUrl: savedGemini.baseUrl, model: ASSISTANT_MODEL }
					: reuse && provider ? { id: provider.id, apiKey: connection.apiKey, baseUrl: connection.baseUrl,
					model: activeChat.activeProvider === provider.id ? activeChat.activeModel : provider.models?.[0]?.id } : undefined
			});
		} catch (e) {
			if (e instanceof SwitchFailure && e.kind === 'name') duplicate = true;
			else error = profileError(e);
		}
	}
</script>

<Dialog.Root onOpenChange={open => {
	if (!open) return;
	void loadUploaded();
	doomed = undefined; inUse = '';
	name = ''; geminiKey = ''; duplicate = false; mode = 'companion'; card = emptyCard(); cardError = ''; avatar = 'default-sample-b'; reuse = false; selected = ''; error = '';
}}>
	<Dialog.Trigger class="btn btn-primary"><Icon name="plus" size={15}/>{m.app_profile_add()}</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Overlay class="ui-dialog-backdrop" />
		<Dialog.Content class="ui-dialog new-companion" onOpenAutoFocus={event => {
			// The default action focuses Close on the next frame, which can
			// interrupt someone who has already started typing a name.
			event.preventDefault();
			nameInput.focus({ preventScroll: true });
		}}>
			<form onsubmit={create}>
				<header>
					<Dialog.Title class="title">{m.app_profile_new()}</Dialog.Title>
					<Dialog.Close class="btn btn-ghost btn-icon" aria-label={m.app_ui_close()}><Icon name="x" size={16}/></Dialog.Close>
				</header>
				<Dialog.Description class="description">{profileManager.profiles.length === 1 ? m.app_profile_new_detail() : m.app_profile_existing_detail()}</Dialog.Description>
				<label class="field">{m.app_profile_label()}
					<input bind:this={nameInput} class="settings-field" required maxlength="64" dir="auto" autocomplete="off"
						bind:value={name} oninput={() => duplicate = false} aria-invalid={duplicate}
						aria-describedby={duplicate ? 'companion-name-error' : undefined} />
				</label>
				{#if duplicate}<p id="companion-name-error" role="alert">{m.app_profile_duplicate()}</p>{/if}
				<fieldset>
					<legend>{m.app_set_avatar()}</legend>
					<div class="avatars">
						{#each models as model (model.id)}
							<div class="slot">
							<button type="button" class="avatar" aria-pressed={avatar === model.id} onclick={() => avatar = model.id}>
								{#if model.previewUrl}<img src={model.previewUrl} alt="" />{:else}<Icon name="user" size={32} />{/if}
								<span class="model-name">{model.name}</span>
								{#if avatar === model.id}<span class="check"><Icon name="check" size={12} /></span>{/if}
							</button>
								{#if model.from}
									<button type="button" class="trash" onclick={() => askDelete(model.id)}
										aria-label={(es ? 'Eliminar ' : 'Delete ') + model.name}><Icon name="trash" size={13} /></button>
								{/if}
							</div>
						{/each}
					</div>
					{#if doomed}
						<div class="confirm">
							<span>{es ? `¿Eliminar «${doomed.name}»?` : `Delete “${doomed.name}”?`}
								{#if inUse}{es ? `Lo está usando ${inUse}, que pasará a ${fallbackName}.` : `${inUse} is using it and will change to ${fallbackName}.`}{/if}</span>
							<button type="button" class="btn btn-ghost" onclick={() => doomed = undefined}>No</button>
							<button type="button" class="btn btn-danger" disabled={deletingModel} onclick={deleteModel}>{es ? 'Sí' : 'Yes'}</button>
						</div>
					{/if}
					<p>{m.app_profile_setup_later()}</p>
				</fieldset>
				<div class="mode">
					<span>{m.app_set_app_mode()}</span>
					<SegmentedControl label={m.app_set_app_mode()} value={mode} onchange={chooseMode}
						options={[{ value: 'companion', label: m.app_set_mode_companion(), icon: 'sparkles' }, { value: 'dating_sim', label: m.app_set_mode_dating(), icon: 'heart' }, { value: 'story', label: story.mode, icon: 'user' },
							{ value: 'assistant', label: es ? 'Asistente AI' : 'AI assistant', icon: 'sparkles' }]} compact />
				</div>
				{#if mode === 'story'}
					<fieldset>
						<legend>{story.mode}</legend>
						<p>{story.intro}</p>
						<UserName />
						<StoryPrompts />
						<div class="story-sources">
							{#each EXAMPLES[storyLang()] as example (example.name)}
								<button type="button" class="btn btn-secondary" onclick={() => useCard(example)}>{example.name}</button>
							{/each}
							<AiCreator oncreate={card => { useCard(card); chooseMode('story'); }} />
							<label class="btn btn-secondary">{story.import}
								<input type="file" accept=".png,.json,image/png,application/json" class="story-file" onchange={importCard} />
							</label>
						</div>
						{#if cardError}<p role="alert">{cardError}</p>{/if}
						{#each storyFields as [key, rows] (key)}
							<label class="field">{story[key]}
								<textarea class="settings-field" {rows} maxlength="6000" dir="auto" bind:value={card[key]}></textarea>
							</label>
						{/each}
					</fieldset>
				{/if}
				{#if mode === 'assistant'}
					<fieldset>
						<legend>Google Gemini</legend>
						<p>{es ? 'Tu avatar contesta con Gemini: habla, mueve la boca, escribe en el chat y puede buscar en Google. Toca «Gemini en vivo» para conversar por voz.' : 'Your avatar answers with Gemini: it speaks, moves its mouth, writes in the chat and can search Google. Tap “Gemini Live” to talk.'}</p>
						<label class="field">{es ? 'Clave de API de Gemini' : 'Gemini API key'}
							<input class="settings-field" type="password" autocomplete="off" bind:value={geminiKey}
								placeholder={savedGemini.apiKey ? (es ? 'Se usará la que ya guardaste' : 'Your saved key will be used') : ''} />
						</label>
						<p><a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">{es ? 'Crear una clave en Google AI Studio' : 'Create a key in Google AI Studio'}</a></p>
					</fieldset>
				{:else}
				<fieldset>
					<legend>{m.app_profile_provider()}</legend>
					{#if providers.length}
						<label class="option"><input type="radio" bind:group={reuse} value={false} />{m.app_profile_fresh()}</label>
						<label class="option"><input type="radio" bind:group={reuse} value={true} />{m.app_profile_reuse()}</label>
					{/if}
					{#if providers.length && reuse}
						<Select label={m.app_profile_connection()} value={provider.id} onchange={id => selected = id}
							options={providers.map(p => ({ value: p.id, label: p.name }))} />
						{#if endpoint}<p>{endpoint}</p>{/if}
						<p>{m.app_profile_connection_hint()}</p>
					{:else}<p>{m.app_profile_fresh_hint()}</p>{/if}
				</fieldset>
				{/if}
				{#if error}<p role="alert">{error}</p>{/if}
				<footer bind:this={footer}>
					<Dialog.Close type="button" class="btn btn-ghost">{m.app_data_cancel()}</Dialog.Close>
					<Button type="submit" disabled={!name.trim() || profileManager.busy}>{m.app_profile_create()}</Button>
				</footer>
			</form>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>

<style>
	:global(.new-companion) { --dialog-width: 460px; }
	form { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; padding: 20px; font-size: 14px; min-width: 0; }
	header, .mode, footer { display: flex; align-items: center; gap: 8px; justify-content: space-between; flex-wrap: wrap; }
	header :global(.title) { font-size: 18px; font-weight: 600; }
	:global(.new-companion .description) { margin-top: -10px; }
	p, :global(.new-companion .description) { font-size: 13px; color: var(--text-secondary); line-height: 1.45; overflow-wrap: anywhere; }
	p { margin: 6px 0 0; }
	.field, fieldset { display: grid; gap: 6px; min-width: 0; }
	legend { margin-bottom: 6px; }
	.avatars { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; max-height: 260px; overflow-y: auto; }
	.avatar { display: grid; grid-template-columns: minmax(0, 1fr); position: relative; place-items: center; gap: 6px; min-height: 80px; background: var(--control-bg); border-radius: var(--radius-panel); padding: 8px; cursor: pointer; }
	.slot { display: grid; position: relative; min-width: 0; }
	.trash { position: absolute; left: 4px; top: 4px; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--control-bg); color: var(--color-error-text); cursor: pointer; }
	.confirm { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
	.confirm span { flex: 1; overflow-wrap: anywhere; }
	.avatar:hover { background: var(--control-hover); }
	.avatar[aria-pressed=true] { background: var(--control-selected); }
	.avatar img { width: 64px; aspect-ratio: 1; object-fit: cover; border-radius: var(--radius-control); }
	.model-name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.check { display: grid; place-items: center; position: absolute; right: 6px; top: 6px; width: 18px; height: 18px; border-radius: 50%; background: var(--accent); color: var(--accent-contrast); }
	.story-sources { display: flex; flex-wrap: wrap; gap: 8px; }
	.story-file { position: absolute; width: 1px; height: 1px; opacity: 0; }
	textarea { resize: vertical; line-height: 1.5; }
	.option { display: flex; gap: 8px; align-items: center; min-height: 28px; cursor: pointer; }
	p[role=alert] { color: var(--color-error-text); }
	#companion-name-error { margin-top: -10px; }
	footer { justify-content: flex-end; scroll-margin-block: 16px; }
</style>
