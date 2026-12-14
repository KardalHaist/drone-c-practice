# dshot_anatomy

**Practice run of the new `/anatomy` skill** I added to Claude Code. The skill builds interactive isometric figures that explain an idea as a real physical object. This is the first one I made with it: how **bidirectional DShot600** works between a flight controller and an ESC.

Open [`bidirectional-dshot.html`](bidirectional-dshot.html) in a browser. It's one standalone file, dark theme, with no dependencies.

## What the figure shows

A bench with the flight controller (FC) board on the left and the ESC board with its motor on the right, joined by **one track**: the single signal wire.

- **Lit studs** are the low pulses on the wire. Bidirectional DShot inverts the line, so it idles high and the bits are pulled low.
- The FC sends **16 bits at 600 kbit/s**: 11 throttle bits, 1 telemetry bit and 4 CRC bits. A 1 is a 1.25 µs pulse and a 0 is a 0.625 µs pulse. The CRC is **inverted**, and that is how the ESC knows to answer.
- The **lever on the FC gate** flips from output to input. After that, the FC pin only listens.
- The **dial on the ESC gate** counts the ~30 µs the ESC waits before it answers.
- The ESC answers on the **same wire**: **21 bits at 750 kbit/s** (5/4 faster). There is one start bit, then four nibbles in GCR code, where a 1 is an edge and a 0 is no edge. The payload is the time for one electrical turn, sent as `mantissa << shift` (9 + 3 bits) plus a 4-bit checksum.
- The FC decodes it and checks that the four nibbles XOR to `0xF`. Then `eRPM = 60,000,000 / period_us` and `rpm = eRPM / 7` (a 14-pole motor). The dial on the left shows the result.
- **Front register:** the 16 bits sent (11 | 1 | 4). **Back register:** the 16 bits heard back (3 | 9 | 4).

Hover left to right (or use the arrow keys) to set throttle. Signal time runs 62,500× slower than real time (16 µs a second). The motor model is a rough no-load estimate (0.8 × 2450 Kv × 15.2 V × throttle), just so there is an rpm to send back.

## Files

| File | What it is |
|---|---|
| `dshot.mjs` | The pure model: frame + inverted CRC, period encoding, GCR table, wire levels, and the decoder. Every number on the page comes from here. |
| `build.mjs` | Builds the geometry and the live script, and writes the HTML. |
| `bidirectional-dshot.html` | The built page. |
| `kit/` | The isometric drawing kit from the anatomy skill (MIT, see `kit/LICENSE`). |

Rebuild with Node 18+:

```
node build.mjs            # dark (the committed page)
node build.mjs --light    # writes bidirectional-dshot-light.html
```

## C tie-in

`dshot.mjs` is JavaScript, but it uses the same bit tricks as lessons 6 and up (shifts, masks, XOR, joining nibbles). Writing `command()`, `telemetry()` and `decode()` in C would make a good exercise for later, alongside the CRSF parser project.
