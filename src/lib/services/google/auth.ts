// Access tokens come from Android (GoogleBridge.kt) each time they are needed;
// the app never stores them.
type Host = {
	UtsuwaGoogleNative?: { token: (id: string, interactive: boolean) => void; forget: (token: string) => void };
	__utsuwaGoogle?: (result: { id: string; token: string; error: string }) => void;
};

const host = () => (typeof window === 'undefined' ? {} : window) as Host;
const waiting = new Map<string, (result: { token: string; error: string }) => void>();
let requests = 0;
let last = '';

export const googleAvailable = () => !!host().UtsuwaGoogleNative;

/** `interactive` lets Google show its permission screen. */
export function googleToken(interactive = false): Promise<string> {
	const native = host().UtsuwaGoogleNative;
	if (!native) return Promise.reject(new Error('Google only works in the Android app.'));
	host().__utsuwaGoogle = (result) => waiting.get(result.id)?.(result);
	const id = `google-${++requests}`;
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => finish({ token: '', error: 'Google did not answer.' }), interactive ? 180_000 : 20_000);
		function finish({ token, error }: { token: string; error: string }) {
			clearTimeout(timer);
			waiting.delete(id);
			if (token) resolve((last = token));
			else reject(new Error(error));
		}
		waiting.set(id, finish);
		native.token(id, interactive);
	});
}

export function forgetGoogleToken() {
	if (last) host().UtsuwaGoogleNative?.forget(last);
	last = '';
}
