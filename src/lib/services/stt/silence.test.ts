import test from 'node:test';
import assert from 'node:assert/strict';

import { createSilenceDetector } from './silence.ts';

const run = (levels: number[]) => {
	const ended = createSilenceDetector(1500, 100);
	return levels.findIndex((level) => ended(level));
};
const times = (level: number, n: number) => Array<number>(n).fill(level);

test('ends 1.5 s after the last word', () => {
	assert.equal(run([...times(0.002, 5), ...times(0.1, 10), ...times(0.002, 30)]), 29);
});

test('never ends if nobody speaks', () => {
	assert.equal(run(times(0.004, 100)), -1);
});

test('a short pause between words does not end it', () => {
	assert.equal(run([...times(0.002, 3), ...times(0.1, 5), ...times(0.002, 10), ...times(0.1, 5)]), -1);
});

test('a single click is not speech', () => {
	assert.equal(run([0.002, 0.3, ...times(0.002, 40)]), -1);
});
