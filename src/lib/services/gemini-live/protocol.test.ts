import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeAudio, encodeAudio, setupMessage } from './protocol.ts';

test('audio is resampled to 16 kHz PCM and read back', () => {
	const decoded = decodeAudio(encodeAudio(new Float32Array(4800).fill(0.5), 48_000));
	assert.equal(decoded.length, 1600);
	assert.ok(Math.abs(decoded[0] - 0.5) < 0.001);
	assert.ok(decodeAudio(encodeAudio(new Float32Array([-2]), 16_000))[0] < -0.99);
});

test('setup asks for speech, both transcripts and the tools', () => {
	const { setup } = setupMessage({ system: 's', voice: 'Kore', tools: [{ name: 'a', inputSchema: { type: 'object' } }] });
	assert.deepEqual(setup.generationConfig.responseModalities, ['AUDIO']);
	assert.ok(setup.inputAudioTranscription && setup.outputAudioTranscription);
	assert.equal(setup.tools?.[0].functionDeclarations[0].name, 'a');
	assert.equal(setupMessage({ system: 's', voice: 'Kore', tools: [] }).setup.tools, undefined);
});
