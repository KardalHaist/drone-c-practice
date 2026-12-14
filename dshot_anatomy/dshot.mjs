// Bidirectional DShot600: the pure model that drives the figure.
// Every number the page shows comes from these functions.

export const BIT_US = 1 / 0.6;          // DShot600: 600 kbit/s, 1.667 µs a bit
export const REPLY_BIT_US = 1 / 0.75;   // the reply runs 5/4 faster: 750 kbit/s, 1.333 µs a bit
export const FRAME_BITS = 16;           // 11 throttle + 1 telemetry request + 4 CRC
export const REPLY_BITS = 21;           // 1 start bit + 4 nibbles x 5 GCR bits
export const TURNAROUND_US = 30;        // the ESC answers about 30 µs after the frame ends
export const DUTY_ONE = 0.75;           // a 1 is a pulse 75 % of the bit long
export const DUTY_ZERO = 0.375;         // a 0 is a pulse 37.5 % of the bit long
export const POLE_PAIRS = 7;            // a 14-pole motor: eRPM = 7 x mechanical rpm
export const KV = 2450, VOLTS = 15.2;   // 2306 2450 Kv motor on a loaded 4S pack

// FC to ESC. value = throttle (11 bits) << 1 | telemetry bit.
// Bidirectional DShot inverts the CRC, which is how the ESC knows to answer.
export function command(throttle, telemetry = 0) {
  const value = ((throttle & 0x7ff) << 1) | (telemetry & 1);
  const crc = ~(value ^ (value >> 4) ^ (value >> 8)) & 0xf;
  return { throttle, telemetry, crc, packet: (value << 4) | crc };
}

// ESC to FC. The ESC sends the time for one electrical turn, in µs,
// as a 3-bit shift and a 9-bit mantissa: period = mantissa << shift.
export function period(erpm) {
  const MAX = 511 << 7; // 65408 µs, what a stopped motor reports
  return erpm < 60e6 / MAX ? MAX : Math.round(60e6 / erpm);
}

export function telemetry(periodUs) {
  let shift = 0;
  while (periodUs >> shift > 511) shift++;
  const mantissa = periodUs >> shift;
  const value = (shift << 9) | mantissa;
  const crc = ~(value ^ (value >> 4) ^ (value >> 8)) & 0xf; // the four nibbles XOR to 0xF
  return { shift, mantissa, crc, packet: (value << 4) | crc, period: mantissa << shift };
}

// Group code recording: each nibble becomes 5 bits that never hold more than two zeros
// in a row, so the receiver always sees an edge soon enough to stay in step.
export const GCR = [0x19, 0x1b, 0x12, 0x13, 0x1d, 0x15, 0x16, 0x17, 0x1a, 0x09, 0x0a, 0x0b, 0x1e, 0x0d, 0x0e, 0x0f];

export function gcr(packet) {
  let bits = 0;
  for (let n = 3; n >= 0; n--) bits = (bits << 5) | GCR[(packet >> (n * 4)) & 0xf];
  return bits; // 20 bits
}

// Line levels on the wire, 21 bits: a low start bit, then a 1 is an edge and a 0 is no edge.
export function replyLevels(packet) {
  const code = gcr(packet);
  const levels = [0];
  for (let i = 19; i >= 0; i--) levels.push((code >> i) & 1 ? 1 - levels[levels.length - 1] : levels[levels.length - 1]);
  return levels; // 0 = line pulled low
}

// What the FC does with what it hears: edges back to GCR, GCR back to nibbles, check, eRPM.
export function decode(levels) {
  let code = 0;
  for (let i = 1; i < levels.length; i++) code = (code << 1) | (levels[i] !== levels[i - 1] ? 1 : 0);
  let packet = 0;
  for (let n = 3; n >= 0; n--) packet = (packet << 4) | GCR.indexOf((code >> (n * 5)) & 0x1f);
  const ok = (((packet >> 12) ^ (packet >> 8) ^ (packet >> 4) ^ packet) & 0xf) === 0xf;
  const value = packet >> 4;
  const periodUs = (value & 0x1ff) << (value >> 9);
  const erpm = Math.round(60e6 / periodUs);
  return { packet, ok, periodUs, erpm, rpm: Math.round(erpm / POLE_PAIRS) };
}

// A no-load approximation of the motor: rpm about 0.8 x Kv x volts x throttle share.
export function rpmFor(throttle) {
  return throttle < 48 ? 0 : 0.8 * KV * VOLTS * ((throttle - 47) / 2000);
}

export const bitsOf = (value, count) => Array.from({ length: count }, (_, i) => (value >> (count - 1 - i)) & 1);
