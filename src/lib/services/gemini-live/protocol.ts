// The Gemini Live API messages this app uses. Node-tested module: no $lib imports.
export const LIVE_MODEL = 'gemini-3.8-live';
export const LIVE_URL =
	'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';
export const INPUT_RATE = 16_000;
export const OUTPUT_RATE = 24_000;
export const LIVE_VOICES = ['Kore', 'Aoede', 'Leda', 'Puck', 'Charon', 'Fenrir'] as const;

type Tool = { name: string; description?: string; inputSchema: object };

export function setupMessage(options: { system: string; voice: string; tools: Tool[] }) {
	const declarations = options.tools.map((tool) => ({
		name: tool.name,
		description: tool.description ?? '',
		parametersJsonSchema: tool.inputSchema
	}));
	return {
		setup: {
			model: `models/${LIVE_MODEL}`,
			generationConfig: {
				responseModalities: ['AUDIO'],
				speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: options.voice } } }
			},
			systemInstruction: { parts: [{ text: options.system }] },
			...(declarations.length ? { tools: [{ functionDeclarations: declarations }] } : {}),
			inputAudioTranscription: {},
			outputAudioTranscription: {}
		}
	};
}

/** Microphone samples to base64 16-bit little-endian PCM at 16 kHz. */
export function encodeAudio(samples: Float32Array, rate: number): string {
	const step = rate / INPUT_RATE;
	const length = Math.floor(samples.length / step);
	let binary = '';
	for (let i = 0; i < length; i++) {
		// Average the samples that fall in this slot, a simple low-pass.
		const from = Math.floor(i * step);
		const to = Math.max(from + 1, Math.floor((i + 1) * step));
		let sum = 0;
		for (let j = from; j < to; j++) sum += samples[j];
		const value = Math.round(Math.max(-1, Math.min(1, sum / (to - from))) * 32767) & 0xffff;
		binary += String.fromCharCode(value & 255, value >> 8);
	}
	return btoa(binary);
}

export function decodeAudio(data: string): Float32Array<ArrayBuffer> {
	const bytes = atob(data);
	const samples = new Float32Array(bytes.length >> 1);
	for (let i = 0; i < samples.length; i++) {
		const value = bytes.charCodeAt(i * 2) | (bytes.charCodeAt(i * 2 + 1) << 8);
		samples[i] = (value >= 32768 ? value - 65536 : value) / 32768;
	}
	return samples;
}
