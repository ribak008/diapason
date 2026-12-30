import { describe, expect, it } from 'vitest';
import { gaussian, pluckedSignal, seeded, type SignalOptions } from '../test/pluckedSignal';
import { midiToFrequency } from './intervalPractice';
import { detectPitch } from './pitch';
import { STANDARD_GUITAR } from './tuning';

const OPEN = STANDARD_GUITAR.strings.map(midiToFrequency);
const shift = (hz: number, cents: number) => hz * 2 ** (cents / 1200);

/** Error of one reading in cents; NaN when nothing was detected. */
function errorOf(hz: number, options: SignalOptions = {}): number {
  const pitch = detectPitch(pluckedSignal(hz, options), options.sampleRate ?? 48000);
  return pitch ? 1200 * Math.log2(pitch.hz / hz) : NaN;
}

describe('detectPitch', () => {
  it.each(OPEN)('reads a clean string at %f Hz within half a cent, in tune, flat and sharp', (open) => {
    for (const cents of [-40, 0, 40]) expect(Math.abs(errorOf(shift(open, cents)))).toBeLessThan(0.5);
  });

  it.each(OPEN)('reads %f Hz with noise at 20 dB within 3 cents (median of five)', (open) => {
    const errors = [1, 2, 3, 4, 5].map((seed) => errorOf(open, { snrDb: 20, seed })).sort((a, b) => a - b);
    expect(Math.abs(errors[2]!)).toBeLessThan(3);
  });

  it.each(OPEN)('does not jump an octave when the fundamental of %f Hz is weak', (open) => {
    expect(Math.abs(errorOf(open, { fundamental: 0.1 }))).toBeLessThan(5);
  });

  it('works at 44.1 kHz too', () => {
    expect(Math.abs(errorOf(OPEN[0]!, { sampleRate: 44100 }))).toBeLessThan(0.5);
    expect(Math.abs(errorOf(OPEN[5]!, { sampleRate: 44100 }))).toBeLessThan(0.5);
  });

  it('hears nothing in silence, an empty buffer, a very quiet tone or white noise', () => {
    expect(detectPitch(new Float32Array(4096), 48000)).toBeNull();
    expect(detectPitch(new Float32Array(0), 48000)).toBeNull();
    expect(detectPitch(pluckedSignal(110, { level: 0.0005 }), 48000)).toBeNull();
    const random = seeded(3);
    expect(detectPitch(Float32Array.from({ length: 4096 }, () => 0.1 * gaussian(random)), 48000)).toBeNull();
  });
});
