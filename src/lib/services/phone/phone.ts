// Phone calls from the chat, only in the Android app. Every call is confirmed
// by the user: there is no "always", so nothing the model reads can dial alone.
// Node-tested module: no $lib imports.
import { PHONE_CALLS } from '../../db/storage-inventory.ts';

export const CALL_TOOL = 'make_phone_call';
export const CALL_SERVER = 'phone-calls';
export const CALL_TOOL_INFO = {
	serverId: CALL_SERVER,
	serverName: 'Teléfono',
	name: CALL_TOOL,
	description:
		"Places a phone call from the user's phone. Only when the user asks to call in their latest message. If you only have a name, look up the number first; never guess a number.",
	inputSchema: {
		type: 'object' as const,
		properties: {
			number: { type: 'string' as const, description: 'Phone number to dial' },
			name: { type: 'string' as const, description: 'Who is being called' }
		},
		required: ['number']
	}
};

/** A plain number: no * or #, which can run carrier codes. */
export function dialable(value: unknown): string | null {
	const text = typeof value === 'string' ? value.trim() : '';
	if (!/^\+?[\d\s().-]+$/.test(text)) return null;
	const number = text.replace(/[\s().-]/g, '');
	const digits = number.replace('+', '').length;
	return digits >= 3 && digits <= 15 ? number : null;
}

type Host = {
	UtsuwaPhoneNative?: { call: (id: string, number: string) => void };
	__utsuwaPhone?: (result: { id: string; error: string }) => void;
};
const host = () => (typeof window === 'undefined' ? {} : window) as Host;

export const phoneAvailable = () => !!host().UtsuwaPhoneNative;

export function callsAllowed(): boolean {
	try {
		return localStorage.getItem(PHONE_CALLS) !== 'never';
	} catch {
		return true;
	}
}

export function setCallsAllowed(allowed: boolean) {
	try {
		localStorage.setItem(PHONE_CALLS, allowed ? 'ask' : 'never');
	} catch {
		// No storage: each call is still confirmed.
	}
}

/** Resolves once Android starts the call; asks for its permission if needed. */
export function placeCall(number: string): Promise<void> {
	const native = host().UtsuwaPhoneNative;
	if (!native) return Promise.reject(new Error('Calls only work in the Android app.'));
	return new Promise((resolve, reject) => {
		const id = crypto.randomUUID();
		const timer = setTimeout(() => reject(new Error('The phone did not answer.')), 60_000);
		host().__utsuwaPhone = (result) => {
			if (result.id !== id) return;
			clearTimeout(timer);
			if (result.error) reject(new Error(result.error));
			else resolve();
		};
		native.call(id, number);
	});
}
