"""Turn the simulator's CSV files into graphs and data for the viewer.

Run after ./pid_sim.out:
    python3 make_visuals.py

Writes:
    plots/NAME.svg   one graph per run (shown in the README on GitHub)
    runs/runs.js     every run bundled for viewer.html

Uses only the Python standard library, so there is nothing to install.
"""

import csv
import math
import json
import os

RUNS_DIR = "runs"
PLOTS_DIR = "plots"

# Colours (light mode). Terms use the first three slots of a palette checked
# for colour blindness; the "result" lines use plain ink.
INK = "#191919"
INK_SECONDARY = "#666666"
GRID = "#e7e7e7"
AXIS = "#c2c2c2"
TERM_COLOURS = {"p": "#257de0", "i": "#f47230", "d": "#00b894", "output": INK}
TERM_NAMES = {"p": "P", "i": "I", "d": "D", "output": "Output"}

# Moments in the timeline, matching main.c
EVENTS = [(0.2, "stick in"), (1.2, "stick out"), (2.0, "push starts")]

WIDTH = 760
PANEL_HEIGHT = 210
LEFT = 56       # room for y-axis numbers
RIGHT = 70      # room for line-end labels
TOP = 70
GAP = 64        # space between the two panels
BOTTOM = 40
TERM_RANGE = 1.5  # bottom panel shows -1.5 to +1.5; the motors only use +/-1


def read_summary():
    rows = []
    for name in ("summary.csv", "custom_summary.csv"):
        path = os.path.join(RUNS_DIR, name)
        if os.path.exists(path):
            with open(path, newline="") as f:
                rows.extend(csv.DictReader(f))
    return rows


def read_run(name):
    with open(os.path.join(RUNS_DIR, name + ".csv"), newline="") as f:
        rows = list(csv.DictReader(f))
    return {key: [float(r[key]) for r in rows] for key in rows[0]}


def nice_step(span, target_ticks=5):
    """A round tick spacing (1, 2 or 5 times a power of ten)."""
    raw = span / target_ticks
    power = 10 ** math.floor(math.log10(raw))
    for multiple in (1, 2, 5, 10):
        if power * multiple >= raw:
            return power * multiple
    return power * 10


def nice_range(low, high):
    """Widen low..high out to whole tick steps."""
    step = nice_step(high - low)
    return math.floor(low / step) * step, math.ceil(high / step) * step


def ticks(low, high):
    step = nice_step(high - low)
    count = round((high - low) / step)
    return [round(low + i * step, 6) for i in range(count + 1)]


def fmt(v):
    return f"{v:g}"


def polyline(times, values, x, y, colour, width=1.5, dash=None, every=2):
    points = " ".join(f"{x(t):.1f},{y(v):.1f}"
                      for t, v in list(zip(times, values))[::every])
    dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<polyline points="{points}" fill="none" stroke="{colour}" '
            f'stroke-width="{width}" stroke-linejoin="round"{dash_attr}/>')


def panel(top, low, high, times, title, unit, event_labels=True,
          tick_values=None):
    """Gridlines, axes and labels for one panel. Returns (svg parts, y mapper)."""
    plot_w = WIDTH - LEFT - RIGHT
    t_max = times[-1]

    def x(t):
        return LEFT + t / t_max * plot_w

    def y(v):
        v = max(low, min(high, v))
        return top + (high - v) / (high - low) * PANEL_HEIGHT

    parts = [f'<text x="{LEFT}" y="{top - 12}" class="title">{title}'
             f'<tspan class="unit"> {unit}</tspan></text>']
    for v in tick_values or ticks(low, high):
        parts.append(f'<line x1="{LEFT}" x2="{WIDTH - RIGHT}" y1="{y(v):.1f}" '
                     f'y2="{y(v):.1f}" stroke="{AXIS if v == 0 else GRID}" '
                     f'stroke-width="1"/>')
        parts.append(f'<text x="{LEFT - 8}" y="{y(v) + 4:.1f}" class="tick" '
                     f'text-anchor="end">{fmt(v)}</text>')
    for t, label in EVENTS:
        parts.append(f'<line x1="{x(t):.1f}" x2="{x(t):.1f}" y1="{top}" '
                     f'y2="{top + PANEL_HEIGHT}" stroke="{GRID}" '
                     f'stroke-dasharray="3 3"/>')
        if event_labels:
            parts.append(f'<text x="{x(t) + 4:.1f}" y="{top + 12}" '
                         f'class="event">{label}</text>')
    return parts, x, y


def end_label(text, x_pos, y_pos):
    return (f'<text x="{x_pos + 6:.1f}" y="{y_pos + 4:.1f}" '
            f'class="label">{text}</text>')


def spread_labels(positions, min_gap=14):
    """Nudge line-end labels apart so they don't overlap."""
    order = sorted(range(len(positions)), key=lambda i: positions[i])
    result = positions[:]
    for a, b in zip(order, order[1:]):
        if result[b] - result[a] < min_gap:
            result[b] = result[a] + min_gap
    return result


def make_svg(summary, data):
    times = data["time"]
    rate = data["true_rate"]
    setpoint = data["setpoint"]

    # Top panel: roll rate, with the range picked to fit the data
    low = min(min(rate), min(setpoint))
    high = max(max(rate), max(setpoint))
    pad = (high - low) * 0.05
    low, high = nice_range(low - pad, high + pad)

    height = TOP + PANEL_HEIGHT * 2 + GAP + BOTTOM
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" '
        f'height="{height}" viewBox="0 0 {WIDTH} {height}" '
        f'font-family="system-ui, -apple-system, Segoe UI, sans-serif">',
        '<style>'
        f'.heading{{font-size:15px;font-weight:600;fill:{INK}}}'
        f'.title{{font-size:13px;font-weight:600;fill:{INK}}}'
        f'.unit{{font-weight:400;fill:{INK_SECONDARY}}}'
        f'.tick{{font-size:11px;fill:{INK_SECONDARY};font-variant-numeric:tabular-nums}}'
        f'.event{{font-size:10px;fill:{INK_SECONDARY}}}'
        f'.label{{font-size:11px;fill:{INK}}}'
        f'.note{{font-size:11px;fill:{INK_SECONDARY}}}'
        '</style>',
        f'<rect width="{WIDTH}" height="{height}" fill="#ffffff"/>',
        f'<text x="{LEFT}" y="22" class="heading">{summary["name"]}</text>',
        f'<text x="{LEFT}" y="40" class="note">{summary["lesson"]}</text>',
    ]

    # --- Top panel
    top1 = TOP
    grid, x, y = panel(top1, low, high, times, "Roll rate", "(deg/s)")
    parts += grid
    parts.append(polyline(times, setpoint, x, y, INK_SECONDARY, 1.5, "5 4"))
    parts.append(polyline(times, rate, x, y, INK, 1.5))
    labels = spread_labels([y(setpoint[-1]) - 8, y(rate[-1]) + 8])
    parts.append(end_label("target", WIDTH - RIGHT, labels[0]))
    parts.append(end_label("actual", WIDTH - RIGHT, labels[1]))

    # --- Bottom panel: what each term asks the motors to do
    top2 = top1 + PANEL_HEIGHT + GAP
    grid, x, y = panel(top2, -TERM_RANGE, TERM_RANGE, times,
                       "Motor command, split into P, I and D",
                       "(-1 to +1 = full range)", event_labels=False,
                       tick_values=[-1.5, -1, -0.5, 0, 0.5, 1, 1.5])
    parts += grid
    keys = ["p", "i", "d", "output"]
    for key in keys:
        parts.append(polyline(times, data[key], x, y, TERM_COLOURS[key],
                              2 if key == "output" else 1.5))
    ends = spread_labels([y(data[k][-1]) for k in keys])
    for key, pos in zip(keys, ends):
        parts.append(f'<line x1="{WIDTH - RIGHT + 2}" x2="{WIDTH - RIGHT + 10}" '
                     f'y1="{pos:.1f}" y2="{pos:.1f}" stroke="{TERM_COLOURS[key]}" '
                     f'stroke-width="2"/>')
        parts.append(end_label(TERM_NAMES[key], WIDTH - RIGHT + 6, pos))

    clipped = any(abs(v) > TERM_RANGE for k in "pid" for v in data[k])
    note = ("Lines that leave the panel are cut off: the motors can only use "
            "-1 to +1." if clipped else "")
    parts.append(f'<text x="{LEFT}" y="{height - 12}" class="note">'
                 f'Time (s), 0 to {fmt(times[-1] + 0.001)}. {note}</text>')

    # x-axis numbers under the bottom panel
    for t in ticks(0, times[-1]):
        parts.append(f'<text x="{x(t):.1f}" y="{top2 + PANEL_HEIGHT + 16}" '
                     f'class="tick" text-anchor="middle">{fmt(t)}</text>')

    parts.append("</svg>")
    return "\n".join(parts)


def main():
    summary = read_summary()
    if not summary:
        print("No runs found. Run ./pid_sim.out first.")
        return
    os.makedirs(PLOTS_DIR, exist_ok=True)

    bundle = {"summary": summary, "runs": {}}
    for row in summary:
        name = row["name"]
        data = read_run(name)
        with open(os.path.join(PLOTS_DIR, name + ".svg"), "w") as f:
            f.write(make_svg(row, data))
        bundle["runs"][name] = data
        print(f"plots/{name}.svg")

    with open(os.path.join(RUNS_DIR, "runs.js"), "w") as f:
        f.write("window.PID_DATA = ")
        json.dump(bundle, f, separators=(",", ":"))
        f.write(";\n")
    print("runs/runs.js (open viewer.html)")


if __name__ == "__main__":
    main()
