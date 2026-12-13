#ifndef PID_H
#define PID_H

/* A header file (.h) lists what another .c file offers: types and function
 * declarations. Any file that #includes it can use them. The #ifndef lines
 * stop the contents from being pasted in twice. */

/* Settings you tune. They never change while flying. */
typedef struct {
    float kP;        /* proportional gain: push per deg/s of error now */
    float kI;        /* integral gain: push per (deg/s x seconds) of error built up */
    float kD;        /* derivative gain: brake per deg/s^2 of rate change */
    float iLimit;    /* largest the I term may grow (anti-windup); 0 = no limit */
    float dCutoffHz; /* D-term low-pass filter cutoff; 0 = no filter */
    float outLimit;  /* motor command limit, +/- this value */
} PidGains;

/* What the controller remembers between loop iterations. */
typedef struct {
    float integral;        /* sum of error x dt so far */
    float prevMeasurement; /* last gyro reading, for the derivative */
    float dFiltered;       /* smoothed derivative */
    int hasPrevious;       /* 0 on the first run: no previous reading yet */
} PidState;

/* Each term's contribution, returned so it can be logged and plotted. */
typedef struct {
    float p;
    float i;
    float d;
    float output; /* p + i + d, clamped to outLimit */
} PidTerms;

void pidReset(PidState *state);
PidTerms pidUpdate(const PidGains *gains, PidState *state,
                   float setpoint, float measurement, float dt);

#endif
