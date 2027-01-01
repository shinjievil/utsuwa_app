// A live voice conversation with Gemini, heard through the avatar.
import { chatStore } from '$lib/stores/chat.svelte';
import { characterStore } from '$lib/stores/character.svelte';
import { settingsStore } from '$lib/stores/settings.svelte';
import { ttsStore } from '$lib/stores/tts.svelte';
import { prepareMcpTurn, runToolCall } from '$lib/services/chat/companion-chat';
import { recordTurn } from '$lib/engine/memory-session';
import { applyPromptMacros } from '$lib/ai/prompt-builder';
import { providerFetch } from '$lib/services/platform/provider-fetch';
import { liveToken } from './token';
import { LIVE_URL, OUTPUT_RATE, decodeAudio, encodeAudio, setupMessage } from './protocol';

type Line = { id: string; role: 'user' | 'assistant'; text: string };

function createLive() {
	let status = $state<'off' | 'connecting' | 'on'>('off');
	let error = $state('');
	let caption = $state('');
	let close: (() => void) | undefined;

	async function start(voice: string) {
		if (status !== 'off') return;
		status = 'connecting';
		error = caption = '';
		const abort = new AbortController();
		let socket: WebSocket | undefined;
		let stream: MediaStream | undefined;
		let user: Line | undefined;
		let reply: Line | undefined;
		const playing = new Set<AudioBufferSourceNode>();
		// Created inside the tap, or the phone keeps it silent.
		const audio = new AudioContext();
		const analyser = audio.createAnalyser();
		analyser.fftSize = 2048;
		analyser.connect(audio.destination);
		let playAt = 0;

		const save = (line?: Line) => {
			if (line?.text.trim()) {
				void recordTurn({ role: line.role, content: line.text.trim() }).catch(() => {});
			}
		};
		const write = (line: Line | undefined, role: Line['role'], text: string): Line => {
			const next = line ?? { id: chatStore.addMessage(role, '').id, role, text: '' };
			next.text += text;
			chatStore.updateMessage(next.id, next.text);
			caption = next.text;
			return next;
		};
		const endTurn = () => {
			save(user);
			save(reply);
			user = reply = undefined;
		};
		const hush = () => {
			for (const source of playing) source.stop();
			playing.clear();
			playAt = 0;
		};
		const stop = (message = '') => {
			if (abort.signal.aborted) return;
			abort.abort();
			endTurn();
			hush();
			socket?.close();
			stream?.getTracks().forEach((track) => track.stop());
			void audio.close();
			ttsStore.setLiveAnalyser(null);
			document.removeEventListener('visibilitychange', hidden);
			close = undefined;
			status = 'off';
			error = message;
		};
		const hidden = () => document.hidden && stop();
		close = stop;
		document.addEventListener('visibilitychange', hidden);

		try {
			const apiKey = settingsStore.getProviderConfig('google').apiKey;
			if (!apiKey) throw new Error('Falta la clave de Gemini en Ajustes.');
			ttsStore.stop();
			await audio.resume();
			stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
			if (abort.signal.aborted) return void stream.getTracks().forEach((track) => track.stop());
			const { mcpTools, mcpToolNames, confirmToolNames, security } = await prepareMcpTurn('google', '');
			if (abort.signal.aborted) return;
			const { name, systemPrompt } = characterStore.state;
			const system = [
				applyPromptMacros(systemPrompt, name),
				'Es una conversación de voz en vivo: responde hablando, de forma natural y breve.',
				`Fecha y hora actual del usuario: ${new Date().toString()}.`,
				security
			].filter(Boolean).join('\n\n');

			const token = await liveToken(apiKey, providerFetch, abort.signal);
			if (abort.signal.aborted) return;
			const ws = (socket = new WebSocket(`${LIVE_URL}?access_token=${encodeURIComponent(token)}`));
			// Read in arrival order; Google sends its JSON as binary frames.
			ws.binaryType = 'arraybuffer';
			const send = (message: object) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(message));
			ws.onopen = () => send(setupMessage({ system, voice, tools: mcpTools }));
			// The close that follows any error carries the reason.
			ws.onclose = (event) =>
				stop(`${status === 'on' ? 'Gemini cerró la conversación' : 'No se pudo conectar con Gemini Live'} (${event.code}${event.reason ? `: ${event.reason}` : ''}).`);

			const microphone = () => {
				const source = audio.createMediaStreamSource(stream!);
				const processor = audio.createScriptProcessor(4096, 1, 1);
				processor.onaudioprocess = (event) => {
					if (abort.signal.aborted) return;
					const data = encodeAudio(event.inputBuffer.getChannelData(0), audio.sampleRate);
					send({ realtimeInput: { audio: { data, mimeType: 'audio/pcm;rate=16000' } } });
				};
				source.connect(processor);
				// It only runs while connected; its output stays silent.
				processor.connect(audio.destination);
			};
			const play = (data: string) => {
				const samples = decodeAudio(data);
				if (!samples.length) return;
				const buffer = audio.createBuffer(1, samples.length, OUTPUT_RATE);
				buffer.copyToChannel(samples, 0);
				const source = audio.createBufferSource();
				source.buffer = buffer;
				source.connect(analyser);
				playAt = Math.max(playAt, audio.currentTime);
				source.start(playAt);
				playAt += buffer.duration;
				playing.add(source);
				ttsStore.setLiveAnalyser(analyser);
				source.onended = () => {
					playing.delete(source);
					if (!playing.size && !abort.signal.aborted) ttsStore.setLiveAnalyser(null);
				};
			};

			ws.onmessage = (event) => {
				const message = JSON.parse(typeof event.data === 'string' ? event.data : new TextDecoder().decode(event.data));
				if (abort.signal.aborted) return;
				if (message.setupComplete) {
					status = 'on';
					microphone();
				}
				const content = message.serverContent;
				if (content?.interrupted) {
					hush();
					ttsStore.setLiveAnalyser(null);
					endTurn();
				}
				if (content?.inputTranscription?.text) user = write(user, 'user', content.inputTranscription.text);
				for (const part of content?.modelTurn?.parts ?? []) {
					if (part.inlineData?.data) play(part.inlineData.data);
				}
				if (content?.outputTranscription?.text) reply = write(reply, 'assistant', content.outputTranscription.text);
				if (content?.turnComplete) endTurn();
				for (const call of message.toolCall?.functionCalls ?? []) {
					// The same permissions and confirmations as in the text chat.
					void runToolCall({ id: call.id, name: call.name, args: call.args ?? {} }, mcpTools, mcpToolNames, confirmToolNames, abort.signal)
						.then((result) => send({ toolResponse: { functionResponses: [{ id: call.id, name: call.name, response: { output: result.content } }] } }))
						.catch((e) => send({ toolResponse: { functionResponses: [{ id: call.id, name: call.name, response: { error: String(e) } }] } }));
				}
			};
		} catch (e) {
			stop(e instanceof Error && e.name === 'NotAllowedError' ? 'No diste el permiso del micrófono.' : e instanceof Error ? e.message : String(e));
		}
	}

	return {
		get status() {
			return status;
		},
		get error() {
			return error;
		},
		get caption() {
			return caption;
		},
		start,
		stop: () => close?.()
	};
}

export const geminiLive = createLive();
