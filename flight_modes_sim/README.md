# flight_modes_sim

Acro, angle and horizon mode compared. Four simulated drones get exactly the same stick input and the same gust; only the flight mode changes.

## The big idea: every mode ends in the same rate PID

A flight controller is two loops stacked, a **cascade**:

```
            OUTER PART (the mode)                 INNER LOOP (always the same)
stick ──► [ acro:    rates curve          ] ──► target ──► [ rate PID ] ──► motors ──► drone
          [ angle:   angle P loop         ]      rate                                    │
          [ horizon: rates + some levelling ]                ▲                           │
                 ▲                                           └──── gyro (rate) ◄─────────┤
                 └──────────── angle (angle and horizon only) ◄───────────────────────────┘
```

- The **inner loop** is the rate PID from [`pid_roll_sim`](../pid_roll_sim). This project compiles that same `pid.c`; it doesn't copy it.
- The **mode** only decides what roll *rate* to ask the inner loop for.

| Mode | The stick means | Let go of the stick | Full stick | Fed back to the outer part |
|---|---|---|---|---|
| **Acro** (rate) | "rotate this fast" | stops rotating, **stays at whatever angle** | keeps rotating: flips | nothing |
| **Angle** (self-level) | "tilt to this angle" | **levels itself** | holds the max angle (55°), **can't flip** | angle |
| **Horizon** | angle-ish near centre, acro at full stick | levels itself | flips | angle, fading out as the stick moves |

Acro is what freestyle and racing pilots fly: full control, but nothing catches you. Angle is for beginners and cinematic flying. Horizon sits in between, and its feel can be odd, because it changes as you move the stick.

## How each mode works in `modes.c`

**Acro.** `targetRate = stickToRate(stick)`. Centre stick asks for 0 deg/s, which means *stop rotating*, not *go level*.

**Rates curve and expo.** The middle of the stick is soft for fine control, and full stick still reaches the max rate:

![rates curve](plots/rates_curve.svg)

**Angle.** The stick sets a target angle (stick × 55°). A P controller turns the angle error into a target rate:

```
targetRate = angleGain × (targetAngle - angle)      limited to ±400 deg/s
```

It needs no I or D, because the inner loop already handles drag, pushes and braking.

**Horizon.** Acro's target rate plus some of angle mode's levelling. The levelling weight is `1 - |stick|`: 100% at centre and 0% at full stick.

**Angle wrapping.** After two flips the drone is at 720°, which is level. Levelling must aim for the *nearest* level, or it would un-roll both flips. `wrapAngle()` keeps the angle error between −180° and +180°.

## Rule of cascades: the outer loop must be slower than the inner

The outer loop assumes the inner loop delivers whatever rate it asks for, almost instantly. If the outer loop reacts nearly as fast as the inner loop can, the two fight and the drone wobbles. The `angle_outer_too_fast` run uses an angle gain 5× too high, and its wobble jumps from about 1 to 27 deg/s.

## The experiments

The pilot's stick and the gust are the same for every run:

| Time | Stick | Acro | Angle | Horizon |
|---|---|---|---|---|
| 0.5 to 1.5 s | 30% right | rolls steadily at 110 deg/s | tilts to 16.5° and holds | tilts about 19° and holds |
| 1.5 s | let go | **stays at 109°** | levels | levels |
| 2.5 to 3.5 s | full right | flips | stops at 55° | flips |
| 3.5 s | let go | stays tilted | levels | finishes the flip to the nearest level |
| 4.5 to 4.8 s | gust left (stronger than the motors) | **left 61° tilted** | recovers to level | recovers to level |

![acro](plots/acro.svg)
![angle](plots/angle.svg)
![horizon](plots/horizon.svg)
![angle_outer_too_fast](plots/angle_outer_too_fast.svg)

## Run it

```bash
cd ~/drone-c-practice/flight_modes_sim
gcc -Wall -Wextra -Wconversion -I../pid_roll_sim -o modes_sim.out \
    main.c modes.c ../pid_roll_sim/pid.c ../pid_roll_sim/drone.c
./modes_sim.out
python3 make_visuals.py
explorer.exe viewer.html
```

`-I../pid_roll_sim` tells gcc where to find `pid.h` and `drone.h`. The two `../pid_roll_sim/*.c` files are compiled in alongside this project's code. **A change to `pid.c` changes both projects**, so check both after editing it.

The viewer shows all four drones playing side by side, the stick, and live values flowing through the loops. Click a drone to inspect its loops. You can link to a moment, for example `viewer.html#run=angle&t=4.6`.

## The code

| File | What it does |
|---|---|
| `modes.h`, `modes.c` | **The flight modes**: the rates curve, angle mode's outer loop, horizon's mix, angle wrapping. Introduces `enum` and `switch`. |
| `main.c` | The pilot's stick script, the gust, the loop (mode, then PID, then drone), CSV output and summary |
| `../pid_roll_sim/pid.c` | The rate PID (inner loop), shared |
| `../pid_roll_sim/drone.c` | The simulated drone, shared |
| `make_visuals.py` | Graphs and viewer data (standard library only) |
| `viewer.html` | The side-by-side viewer |

## Limits of the model

- Roll only. A real quad also needs pitch and yaw, and a mixer.
- Tilting doesn't make the drone drift sideways or lose height here.
- The angle is exact (the true rate added up). Real firmware *estimates* it by combining the gyro with the accelerometer, and that estimate drifts and lags.
- Betaflight's real horizon mode and rates formulas are more involved. These are simplified versions that behave the same way in principle.
