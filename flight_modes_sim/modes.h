#ifndef MODES_H
#define MODES_H

/* An ENUM gives names to a small set of choices. Under the hood they are
 * just ints (MODE_ACRO = 0, MODE_ANGLE = 1, MODE_HORIZON = 2), but the
 * names make the code readable and the compiler can warn about missing
 * cases in a switch. */
typedef enum {
    MODE_ACRO,    /* stick = roll RATE. Let go: it stays at whatever angle. */
    MODE_ANGLE,   /* stick = roll ANGLE. Let go: it levels itself. Can't flip. */
    MODE_HORIZON  /* angle mode near centre stick, acro at full stick */
} FlightMode;

typedef struct {
    /* Rates: how stick position becomes a roll rate (acro and horizon) */
    float maxRate;       /* deg/s at full stick */
    float expo;          /* 0 = straight line, 1 = very soft around centre */

    /* Angle mode: the OUTER loop, a P controller on angle */
    float maxAngle;      /* deg at full stick */
    float angleGain;     /* deg/s of target rate per deg of angle error */
    float angleRateLimit;/* fastest the outer loop may ask the inner loop to go */

    /* Horizon: how strongly it levels at centre stick (0 to 1) */
    float horizonStrength;
} ModeSettings;

/* The result of one mode step. Logged so it can be plotted. */
typedef struct {
    float targetRate;   /* deg/s, handed to the rate PID (the inner loop) */
    float targetAngle;  /* deg, only meaningful in angle mode */
    float levelWeight;  /* how much self-levelling is mixed in: 0 to 1 */
} ModeOutput;

float wrapAngle(float angle);
float stickToRate(const ModeSettings *s, float stick);
ModeOutput modeUpdate(FlightMode mode, const ModeSettings *s,
                      float stick, float angle);
const char *modeName(FlightMode mode);

#endif
