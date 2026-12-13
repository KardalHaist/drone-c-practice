#include "modes.h"

static float absf(float x) {
    return x < 0.0f ? -x : x;
}

static float clamp(float value, float limit) {
    if (value > limit) {
        return limit;
    }
    if (value < -limit) {
        return -limit;
    }
    return value;
}

/* Bring an angle into -180 to +180. After two flips the drone is at 720 deg,
 * but it is level: without this, self-levelling would undo both flips. */
float wrapAngle(float angle) {
    while (angle > 180.0f) {
        angle -= 360.0f;
    }
    while (angle < -180.0f) {
        angle += 360.0f;
    }
    return angle;
}

/* RATES CURVE: stick (-1 to +1) to roll rate (deg/s).
 * With expo, the middle of the stick is gentle (fine control) and the ends
 * are fast (flips). x*x*x keeps the sign, so left stays left. */
float stickToRate(const ModeSettings *s, float stick) {
    float curved = s->expo * stick * stick * stick + (1.0f - s->expo) * stick;
    return s->maxRate * curved;
}

/* ANGLE MODE'S OUTER LOOP.
 * Angle error becomes a target RATE for the inner rate PID.
 * Only P is needed here: the inner loop already handles drag and pushes. */
static float levelRate(const ModeSettings *s, float targetAngle, float angle) {
    float rate = s->angleGain * wrapAngle(targetAngle - angle);
    return clamp(rate, s->angleRateLimit);
}

ModeOutput modeUpdate(FlightMode mode, const ModeSettings *s,
                      float stick, float angle) {
    ModeOutput out = {0.0f, 0.0f, 0.0f};

    switch (mode) {
    case MODE_ACRO:
        /* No outer loop. The stick IS the target rate. Centre stick asks for
         * 0 deg/s, which means "stop rotating", NOT "go level". */
        out.targetRate = stickToRate(s, stick);
        break;

    case MODE_ANGLE:
        /* The stick picks an angle; the outer loop works out the rate. */
        out.targetAngle = stick * s->maxAngle;
        out.targetRate = levelRate(s, out.targetAngle, angle);
        out.levelWeight = 1.0f;
        break;

    case MODE_HORIZON: {
        /* Mix: full levelling at centre stick, fading to pure acro at full
         * stick. The braces make a block so the variable below is allowed
         * inside a case. */
        float weight = s->horizonStrength * (1.0f - absf(stick));
        out.targetRate = stickToRate(s, stick) + weight * levelRate(s, 0.0f, angle);
        out.levelWeight = weight;
        break;
    }
    }
    return out;
}

const char *modeName(FlightMode mode) {
    switch (mode) {
    case MODE_ACRO:
        return "acro";
    case MODE_ANGLE:
        return "angle";
    case MODE_HORIZON:
        return "horizon";
    }
    return "unknown";
}
