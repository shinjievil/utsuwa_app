import { getSharedAudioContext, type ITTSProvider, type TTSOptions, type StreamOptions } from './index.ts';

interface PhoneVoices {
	voices: () => string;
	synthesize: (id: string, text: string, voice: string, rate: number) => void;
}

type Host = {
	UtsuwaTtsNative?: PhoneVoices;
	__utsuwaTts?: (result: { id: string; data: string | null }) => void;
};

const host = () => (typeof window === 'undefined' ? {} : window) as Host;
const waiting = new Map<string, (data: string | null) => void>();
let requests = 0;

/** Voices installed on the phone (TtsBridge.kt); empty outside the Android app. */
export function phoneVoices(): Array<{ id: string; name: string }> {
	const list = JSON.parse(host().UtsuwaTtsNative?.voices() ?? '[]') as Array<{ id: string; locale: string }>;
	const seen: Record<string, number> = {};
	return list.map(({ id, locale }) => ({ id, name: `${locale} · ${(seen[locale] = (seen[locale] ?? 0) + 1)}` }));
}

export class AndroidTTS implements ITTSProvider {
	private voice: string;
	private rate: number;
	readonly capabilities = { streaming: false, emotion: false, multilingual: false, maxConcurrentSynthesis: 1 };

	constructor(options: TTSOptions) {
		this.voice = options.voiceId ?? '';
		this.rate = options.speed || 1;
	}

	getAudioContext() {
		return getSharedAudioContext();
	}

	async speak(text: string) {
		const context = this.getAudioContext();
		const buffer = await this.fetchAudioBuffer(text);
		const source = context.createBufferSource();
		source.buffer = buffer;
		const analyser = context.createAnalyser();
		analyser.fftSize = 256;
		source.connect(analyser);
		analyser.connect(context.destination);
		source.start();
		return { source, analyser };
	}

	async fetchAudioBuffer(text: string, options?: StreamOptions): Promise<AudioBuffer> {
		const native = host().UtsuwaTtsNative;
		if (!native) throw new Error('Phone voices only work in the Android app.');
		host().__utsuwaTts = ({ id, data }) => waiting.get(id)?.(data);
		const id = `tts-${++requests}`;
		const data = await new Promise<string | null>((resolve) => {
			const timer = setTimeout(() => resolve(null), 30_000);
			waiting.set(id, (value) => {
				clearTimeout(timer);
				resolve(value);
			});
			native.synthesize(id, text, this.voice, this.rate);
		});
		waiting.delete(id);
		options?.signal?.throwIfAborted();
		if (!data) throw new Error('The phone could not create the voice. Check its text-to-speech settings.');
		const context = this.getAudioContext();
		if (context.state === 'suspended') await context.resume();
		return context.decodeAudioData(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer);
	}
}
