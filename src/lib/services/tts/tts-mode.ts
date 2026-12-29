// Whether replies are read aloud on their own or only from their play button.
// One choice for every companion, kept on this device.
import { TTS_MODE } from '../../db/storage-inventory.ts';

export type TtsMode = 'auto' | 'manual';

export function getTtsMode(): TtsMode {
	try {
		return localStorage.getItem(TTS_MODE) === 'manual' ? 'manual' : 'auto';
	} catch {
		return 'auto';
	}
}

export function setTtsMode(mode: TtsMode) {
	try {
		localStorage.setItem(TTS_MODE, mode);
	} catch {
		// No storage: replies keep being read automatically.
	}
}
