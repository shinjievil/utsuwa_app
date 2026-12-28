// Holding the microphone keeps it listening: each pause sends what was said,
// and it listens again once the reply has been written and spoken. A tap stops.
import { sttStore } from '$lib/stores/stt.svelte';
import { chatStore } from '$lib/stores/chat.svelte';
import { ttsStore } from '$lib/stores/tts.svelte';

const TICK_MS = 400;
let active = $state(false);
let timer: ReturnType<typeof setInterval> | undefined;
let idle = 0;
let send: (text: string) => void = () => {};

const listen = () => void sttStore.startListening((text) => send(text));

function tick() {
	const replying = chatStore.isLoading || ttsStore.isSpeaking;
	// Never record the character's own voice.
	if (replying && sttStore.isListening) return sttStore.cancel();
	if (sttStore.error) return stop();
	if (replying || sttStore.isListening || sttStore.isTranscribing) return void (idle = 0);
	// Two quiet ticks, so a gap between spoken sentences does not count.
	if (++idle >= 2) listen();
}

function stop() {
	if (!active) return;
	active = false;
	clearInterval(timer);
	document.removeEventListener('visibilitychange', whenHidden);
	sttStore.cancel();
}

// The microphone never stays on with the app in the background.
function whenHidden() {
	if (document.hidden) stop();
}

export const handsFree = {
	get active() {
		return active;
	},
	start(onText: (text: string) => void) {
		send = onText;
		if (active) return;
		sttStore.clearError();
		active = true;
		idle = 0;
		document.addEventListener('visibilitychange', whenHidden);
		timer = setInterval(tick, TICK_MS);
		if (!chatStore.isLoading && !ttsStore.isSpeaking) listen();
	},
	stop
};
