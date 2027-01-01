/**
 * Tool-call delta aggregation for OpenAI-compatible streams. Streamed calls
 * arrive split across chunks (id/name first, arguments in fragments), so the
 * transport buffers them per index and emits each call once complete.
 */
export interface ToolCallBuffer {
	id: string;
	name: string;
	args: string;
	/** Provider data to send back with the call (Gemini's thought signature). */
	extra?: unknown;
}

export type ToolCallHandler = (
	name: string,
	args: Record<string, unknown>,
	id: string,
	extra?: unknown
) => void;

/**
 * Emit every buffered tool call after the stream ended. A no-arg tool streams
 * an empty argument string (or none at all) — that is a valid `{}`, not a
 * reason to drop the call. Malformed argument JSON is skipped.
 */
export function emitToolCalls(
	buffers: Map<number, ToolCallBuffer>,
	onToolCall?: ToolCallHandler
): void {
	if (!onToolCall) return;
	for (const [index, buf] of buffers) {
		if (!buf.name) continue;
		try {
			const args = buf.args ? JSON.parse(buf.args) : {};
			const id = buf.id || `call_${index}`;
			if (buf.extra) onToolCall(buf.name, args, id, buf.extra);
			else onToolCall(buf.name, args, id);
		} catch {
			// Skip malformed tool call arguments
		}
	}
}
