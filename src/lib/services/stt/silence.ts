// Tells when someone has finished talking, from the microphone level. The
// threshold follows the room's noise: the quietest level heard so far, tripled,
// within fixed bounds.
const MIN_THRESHOLD = 0.015;
const MAX_THRESHOLD = 0.05;
// Shorter bursts (a tap, a click) do not count as speech.
const MIN_SPEECH_MS = 200;

export function createSilenceDetector(silenceMs: number, stepMs: number) {
	let floor = Infinity;
	let loud = 0;
	let quiet = 0;
	let spoke = false;
	// Takes one RMS level (0 to 1) every stepMs; true once speech has ended.
	return (rms: number): boolean => {
		floor = Math.min(floor, rms);
		const threshold = Math.min(MAX_THRESHOLD, Math.max(MIN_THRESHOLD, floor * 3));
		if (rms > threshold) {
			loud += stepMs;
			quiet = 0;
			if (loud >= MIN_SPEECH_MS) spoke = true;
		} else {
			loud = 0;
			quiet += stepMs;
		}
		return spoke && quiet >= silenceMs;
	};
}
