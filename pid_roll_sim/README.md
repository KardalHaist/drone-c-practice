# pid_roll_sim

A simulated quad tries to roll at the rate the pilot asks for, controlled by a PID loop written in C. Eight experiments change one thing at a time, so you can see what each term does.

## What a PID loop is

The loop runs 1000 times a second. Each time, it compares what the pilot **wants** with what the gyro **measures**:

```
error = setpoint - measurement      (deg/s)
output = P + I + D                  (motor command, -1 to +1)
```

It then speeds up the motors on one side and slows the other.

| Term | Looks at | Does | Too little | Too much |
|---|---|---|---|---|
| **P** (proportional) | the error **now** | pushes harder the further off you are | sluggish, never quite reaches the target | overshoots and keeps ringing (fast wobble) |
| **I** (integral) | the error **added up over time** | slowly builds a push for errors that won't go away (drag, an off-centre battery, wind) | drifts, small leftover error | slow overshoot and wobble, **windup** |
| **D** (derivative) | how fast the measurement is **changing** | brakes the motion before it overshoots | overshoot and ringing | amplifies gyro noise: hot motors, twitchy feel |

Why each term is needed:

- **P alone always leaves some error.** To hold a roll against drag, the motors need a steady push. P only pushes when there's error, so a little error has to remain.
- **I removes that error.** While any error remains, the sum keeps growing until the push is enough, even once the error itself is zero.
- **D is a brake.** P reacts to where you are now. Because motors lag and there's a delay, by the time P eases off the drone has already gone past. D sees the motion and pushes against it early.

## The experiments

Each one changes one thing from the one before it.

| Run | Change | What to look for |
|---|---|---|
| `1_p_low` | P only, small | Slow rise; never reaches 200 (about 22 deg/s short) |
| `2_p_high` | P much bigger | Closer, but overshoots and **never stops ringing** |
| `3_pd` | add D | Ringing calms down. Motor jitter goes up: D also reacts to noise |
| `4_pid` | add I | Leftover error goes to zero, and the push at 2.0 s is cancelled out |
| `5_d_no_filter` | turn the D filter off | Same flight, but the motors shake about 3x more |
| `6_d_filter_slow` | D filter at 25 Hz | Quieter than unfiltered, but the filter's delay makes D brake late, so the wobble comes back |
| `7_windup` | ask for 1500 deg/s, no I limit | Motors max out, I keeps growing, and the drone **keeps rolling after the stick is released**, then swings back |
| `8_windup_fixed` | same, I limited to 0.3 | Stops when the stick does. Cost: small leftover error, because a 0.3 cap is not enough to hold 1500 deg/s |

Timeline of every run: stick in at 0.2 s, stick out at 1.2 s, then a steady outside push from 2.0 s (like an off-centre battery).

### P only, too high: rings forever
![2_p_high](plots/2_p_high.svg)

### Full PID
![4_pid](plots/4_pid.svg)

### Windup
![7_windup](plots/7_windup.svg)

The other graphs are in [`plots/`](plots).

## Run it

```bash
cd ~/drone-c-practice/pid_roll_sim
gcc -Wall -Wextra -Wconversion -o pid_sim.out main.c pid.c drone.c
./pid_sim.out                  # all 8 experiments, prints a summary table
python3 make_visuals.py        # graphs in plots/, data for the viewer
explorer.exe viewer.html       # opens the animated viewer in Windows
```

Try your own gains (kP kI kD):

```bash
./pid_sim.out 0.05 0.4 0.0002
python3 make_visuals.py
```

The viewer shows the drone from behind, the live P, I and D values, and the graphs with a playhead. You can link to a moment, for example `viewer.html#run=7_windup&t=1.3`.

## Reading the summary table

| Column | Meaning | Good value |
|---|---|---|
| overshoot | how far past 200 deg/s it went, in % | small |
| wobble | swinging while holding (deg/s). Ignore for the 1500 deg/s runs, which are still speeding up | small |
| hold error | target minus actual at the end of the hold | 0 |
| swing back | how far it rolled the wrong way after the stick was released | small |
| push error | leftover error while being pushed | 0 |
| jitter | how much the motor command shakes per loop (x1000). High means hot motors | low |

## The code

| File | What it does |
|---|---|
| `pid.h`, `pid.c` | **The PID controller.** The part that matters most, and the part real firmware has. |
| `drone.h`, `drone.c` | A simple simulated drone: motor lag, 4 ms delay, drag, gyro noise |
| `main.c` | Runs the experiments, writes CSV files, prints the summary |
| `make_visuals.py` | Draws the graphs and bundles data for the viewer (Python standard library only) |
| `viewer.html` | The animated viewer |

Choices made the way real flight controllers make them:

- **D uses the measurement, not the error.** When the stick jumps, the error jumps, and its derivative would spike ("derivative kick"). The measurement doesn't jump.
- **The I term is clamped** (anti-windup) and the stored sum is kept in step with the clamp.
- **The output is limited to the motor range**, because motors can't do more than 100%.
- **`float`, not `double`**, because flight controller FPUs are single precision.

## Limits of the model

This is a teaching model, not real physics. It's one axis only, with no mixer, battery sag, prop wash or gyro filters before the PID. The numbers (gains, 4 ms delay, noise) were picked so each effect is easy to see, not taken from a real quad. Real Betaflight gains use different units and are not comparable.
