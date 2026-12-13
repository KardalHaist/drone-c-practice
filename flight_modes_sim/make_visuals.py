"""Graphs and viewer data for flight_modes_sim.

Run after ./modes_sim.out:
    python3 make_visuals.py

Writes plots/NAME.svg (one per run), plots/rates_curve.svg and
runs/runs.js (for viewer.html). Standard library only.
"""

import csv
import json
import math
import os

INK = "#191919"
INK_2 = "#666666"
GRID = "#e7e7e7"
AXIS = "#c2c2c2"
BLUE = "#257de0"
ORANGE = "#f47230"

EVENTS = [(0.5, "gentle right"), (1.5, "let go"), (2.5, "full right"),
          (3.5, "let go"), (4.5, "gust")]

WIDTH = 760
LEFT, RIGHT = 56, 76
FONT = "system-ui, -apple-system, Segoe UI, sans-serif"
STYLE = ('<style>'
         f'.h{{font-size:15px;font-weight:600;fill:{INK}}}'
         f'.t{{font-size:13px;font-weight:600;fill:{INK}}}'
         f'.u{{font-weight:400;fill:{INK_2}}}'
         f'.k{{font-size:11px;fill:{INK_2};font-variant-numeric:tabular-nums}}'
         f'.e{{font-size:10px;fill:{INK_2}}}'
         f'.l{{font-size:11px;fill:{INK}}}'
         f'.n{{font-size:11px;fill:{INK_2}}}'
         '</style>')


def nice_step(span, target=5):
    raw = span / target
    power = 10 ** math.floor(math.log10(raw))
    for m in (1, 2, 5, 10):
        if power * m >= raw:
            return power * m
    return power * 10


def nice_ticks(low, high):
    step = nice_step(high - low)
    low = math.floor(low / step) * step
    high = math.ceil(high / step) * step
    count = round((high - low) / step)
    return [round(low + i * step, 6) for i in range(count + 1)]


def read_csv(path):
    with open(path, newline="") as f:
        return list(csv.DictReader(f))


def columns(rows):
    return {key: [float(r[key]) for r in rows] for key in rows[0]}


class Panel:
    """One stacked chart: a title, a y-axis and some lines."""

    def __init__(self, title, unit, height, tick_values):
        self.title, self.unit, self.height = title, unit, height
        self.ticks = tick_values
        self.low, self.high = tick_values[0], tick_values[-1]
        self.lines = []      # (values, colour, width, dash, label)
        self.levels = []     # extra reference lines: (value, label)

    def svg(self, top, times, show_events, events=EVENTS):
        t_max = times[-1]
        plot_w = WIDTH - LEFT - RIGHT

        def x(t):
            return LEFT + t / t_max * plot_w

        def y(v):
            v = max(self.low, min(self.high, v))
            return top + (self.high - v) / (self.high - self.low) * self.height

        out = [f'<text x="{LEFT}" y="{top - 10}" class="t">{self.title}'
               f'<tspan class="u"> {self.unit}</tspan></text>']
        for v in self.ticks:
            out.append(f'<line x1="{LEFT}" x2="{WIDTH - RIGHT}" y1="{y(v):.1f}" '
                       f'y2="{y(v):.1f}" stroke="{AXIS if v == 0 else GRID}"/>')
            out.append(f'<text x="{LEFT - 8}" y="{y(v) + 4:.1f}" class="k" '
                       f'text-anchor="end">{v:g}</text>')
        for v, label in self.levels:
            out.append(f'<line x1="{LEFT}" x2="{WIDTH - RIGHT}" y1="{y(v):.1f}" '
                       f'y2="{y(v):.1f}" stroke="{AXIS}" stroke-dasharray="2 3"/>')
            out.append(f'<text x="{LEFT + 4}" y="{y(v) - 4:.1f}" '
                       f'class="n">{label} ({v:g})</text>')
        for t, label in events:
            out.append(f'<line x1="{x(t):.1f}" x2="{x(t):.1f}" y1="{top}" '
                       f'y2="{top + self.height}" stroke="{GRID}" stroke-dasharray="3 3"/>')
            if show_events:
                out.append(f'<text x="{x(t) + 4:.1f}" y="{top + 11}" class="e">{label}</text>')
        ends = []
        for values, colour, width, dash, label in self.lines:
            pts = " ".join(f"{x(t):.1f},{y(v):.1f}"
                           for t, v in list(zip(times, values))[::4])
            dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
            out.append(f'<polyline points="{pts}" fill="none" stroke="{colour}" '
                       f'stroke-width="{width}" stroke-linejoin="round"{dash_attr}/>')
            if label:
                ends.append([y(values[-1]), label])
        ends.sort()
        for a, b in zip(ends, ends[1:]):      # keep end labels apart
            if b[0] - a[0] < 13:
                b[0] = a[0] + 13
        for pos, label in ends:
            out.append(f'<text x="{WIDTH - RIGHT + 6}" y="{pos + 4:.1f}" class="l">{label}</text>')
        return out


def stack(heading, subheading, panels, times, note=""):
    gap = 52
    top = 74
    height = top + sum(p.height + gap for p in panels) + 14
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{height}" '
           f'viewBox="0 0 {WIDTH} {height}" font-family="{FONT}">', STYLE,
           f'<rect width="{WIDTH}" height="{height}" fill="#ffffff"/>',
           f'<text x="{LEFT}" y="24" class="h">{heading}</text>',
           f'<text x="{LEFT}" y="42" class="n">{subheading}</text>']
    for i, p in enumerate(panels):
        out += p.svg(top, times, show_events=(i == 0))
        top += p.height + gap
    t_max = times[-1]
    for t in range(0, int(t_max) + 1):
        xp = LEFT + t / t_max * (WIDTH - LEFT - RIGHT)
        out.append(f'<text x="{xp:.1f}" y="{top - gap + 18}" class="k" '
                   f'text-anchor="middle">{t}{" s" if t == 0 else ""}</text>')
    if note:
        out.append(f'<text x="{LEFT}" y="{height - 8}" class="n">{note}</text>')
    out.append("</svg>")
    return "\n".join(out)


def run_svg(row, d):
    times = d["time"]

    stick = Panel("Stick", "(-1 left, +1 right)", 50, [-1, 0, 1])
    stick.lines.append((d["stick"], INK, 2, None, None))

    angles = d["angle"] + d["target_angle"]
    angle = Panel("Roll angle", "(deg, 360 = one full flip)", 190,
                  nice_ticks(min(angles) - 5, max(angles) + 5))
    if row["mode"] == "angle":
        angle.lines.append((d["target_angle"], INK_2, 1.5, "5 4", "target"))
    angle.lines.append((d["angle"], BLUE, 2, None, "angle"))
    if angle.high >= 360:
        angle.levels = [(v, "level") for v in range(360, int(angle.high) + 1, 360)]

    rates = d["target_rate"] + d["rate"]
    rate = Panel("Roll rate", "(deg/s): the inner loop's job", 150,
                 nice_ticks(min(rates) - 10, max(rates) + 10))
    rate.lines.append((d["target_rate"], INK_2, 1.5, "5 4", "target"))
    rate.lines.append((d["rate"], INK, 1.5, None, "actual"))

    return stack(f'{row["name"]} ({row["mode"]} mode)', row["lesson"],
                 [stick, angle, rate], times,
                 "Same stick and gust in every run. Only the mode (outer part) changes.")


def rates_curve_svg():
    """Stick position to roll rate, with and without expo (matches main.c)."""
    max_rate, expo = 670.0, 0.5
    sticks = [i / 100 for i in range(-100, 101)]
    curved = [max_rate * (expo * s ** 3 + (1 - expo) * s) for s in sticks]
    linear = [max_rate * s for s in sticks]
    # Reuse Panel by treating stick position as "time" shifted to 0..2
    shifted = [s + 1 for s in sticks]
    p = Panel("Target roll rate", "(deg/s) for each stick position", 220,
              [-800, -400, 0, 400, 800])
    p.lines.append((linear, INK_2, 1.5, "5 4", "no expo"))
    p.lines.append((curved, BLUE, 2, None, "expo 0.5"))
    body = p.svg(84, shifted, show_events=False, events=[])
    height = 84 + 220 + 50
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{height}" '
           f'viewBox="0 0 {WIDTH} {height}" font-family="{FONT}">', STYLE,
           f'<rect width="{WIDTH}" height="{height}" fill="#ffffff"/>',
           f'<text x="{LEFT}" y="24" class="h">Rates curve (acro and horizon)</text>',
           f'<text x="{LEFT}" y="42" class="n">Expo makes the middle of the stick '
           f'gentle for fine control, while full stick still reaches 670 deg/s.</text>']
    out += body
    for s in (-1, -0.5, 0, 0.5, 1):
        xp = LEFT + (s + 1) / 2 * (WIDTH - LEFT - RIGHT)
        out.append(f'<text x="{xp:.1f}" y="{84 + 220 + 18}" class="k" '
                   f'text-anchor="middle">{s:g}</text>')
    out.append(f'<text x="{LEFT}" y="{height - 8}" class="n">Stick position '
               f'(-1 full left, +1 full right)</text></svg>')
    return "\n".join(out)


def main():
    summary_path = os.path.join("runs", "summary.csv")
    if not os.path.exists(summary_path):
        print("No runs found. Run ./modes_sim.out first.")
        return
    os.makedirs("plots", exist_ok=True)
    summary = read_csv(summary_path)
    bundle = {"summary": summary, "runs": {}}
    for row in summary:
        d = columns(read_csv(os.path.join("runs", row["name"] + ".csv")))
        with open(os.path.join("plots", row["name"] + ".svg"), "w") as f:
            f.write(run_svg(row, d))
        bundle["runs"][row["name"]] = d
        print(f"plots/{row['name']}.svg")
    with open(os.path.join("plots", "rates_curve.svg"), "w") as f:
        f.write(rates_curve_svg())
    print("plots/rates_curve.svg")
    with open(os.path.join("runs", "runs.js"), "w") as f:
        f.write("window.MODES_DATA = ")
        json.dump(bundle, f, separators=(",", ":"))
        f.write(";\n")
    print("runs/runs.js (open viewer.html)")


if __name__ == "__main__":
    main()
