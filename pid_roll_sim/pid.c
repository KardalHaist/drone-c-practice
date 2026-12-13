#include "pid.h"

static float clamp(float value, float limit) {
    if (value > limit) {
        return limit;
    }
    if (value < -limit) {
        return -limit;
    }
    return value;
}

void pidReset(PidState *state) {
    state->integral = 0.0f;
    state->prevMeasurement = 0.0f;
    state->dFiltered = 0.0f;
    state->hasPrevious = 0;
}

PidTerms pidUpdate(const PidGains *gains, PidState *state,
                   float setpoint, float measurement, float dt) {
    PidTerms terms;

    /* ERROR: how far we are from what the pilot asked for. */
    float error = setpoint - measurement;

    /* P looks at the error NOW. Bigger error, bigger push. */
    terms.p = gains->kP * error;

    /* I looks at the error ADDED UP OVER TIME. A small error that never goes
     * away keeps growing the sum until the push is big enough to fix it. */
    state->integral += error * dt;
    terms.i = gains->kI * state->integral;
    if (gains->iLimit > 0.0f) {
        /* Anti-windup: stop I growing without bound while the motors are
         * already maxed out and can't do any more anyway. */
        terms.i = clamp(terms.i, gains->iLimit);
        if (gains->kI > 0.0f) {
            state->integral = terms.i / gains->kI; /* keep the sum in step */
        }
    }

    /* D looks at HOW FAST the measurement is CHANGING.
     * It uses the measurement rather than the error, so a sudden stick move
     * doesn't cause a huge spike ("derivative kick"). The minus sign makes it
     * oppose the motion: a brake. */
    float rawDerivative = 0.0f;
    if (state->hasPrevious) {
        rawDerivative = -(measurement - state->prevMeasurement) / dt;
    }
    state->prevMeasurement = measurement;
    state->hasPrevious = 1;

    if (gains->dCutoffHz > 0.0f) {
        /* First-order low-pass filter: move only part of the way towards the
         * new value each step, which smooths out gyro noise.
         * alpha = dt / (RC + dt), where RC = 1 / (2 * pi * cutoff). */
        float rc = 1.0f / (2.0f * 3.14159265f * gains->dCutoffHz);
        float alpha = dt / (rc + dt);
        state->dFiltered += alpha * (rawDerivative - state->dFiltered);
    } else {
        state->dFiltered = rawDerivative;
    }
    terms.d = gains->kD * state->dFiltered;

    terms.output = clamp(terms.p + terms.i + terms.d, gains->outLimit);
    return terms;
}
