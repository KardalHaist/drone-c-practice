#include <stdio.h>
#include <sys/stat.h>  /* mkdir (Linux) */
#include "pid.h"       /* shared with pid_roll_sim: the SAME rate PID */
#include "drone.h"
#include "modes.h"

#define LOOP_HZ 1000
#define DT (1.0f / (float)LOOP_HZ)
#define STEPS 6000 /* 6 seconds at 1 kHz */

/* The rate PID (inner loop) is identical in every mode: the 4_pid gains
 * from pid_roll_sim. Order: kP, kI, kD, iLimit, dCutoffHz, outLimit */
static const PidGains RATE_GAINS = {0.080f, 0.6f, 0.0003f, 0.3f, 60.0f, 1.0f};

/* Mode settings, in ModeSettings order:
 * maxRate, expo, maxAngle, angleGain, angleRateLimit, horizonStrength */
static const ModeSettings NORMAL = {670.0f, 0.5f, 55.0f, 8.0f, 400.0f, 1.0f};
static const ModeSettings OUTER_TOO_FAST = {670.0f, 0.5f, 55.0f, 40.0f, 400.0f, 1.0f};

typedef struct {
    const char *name;
    const char *lesson;
    FlightMode mode;
    const ModeSettings *settings;
} Experiment;

static const Experiment experiments[] = {
    {"acro", "Stick sets the RATE. Let go and it stays tilted; full stick flips", MODE_ACRO, &NORMAL},
    {"angle", "Stick sets the ANGLE. Let go and it levels; it can never flip", MODE_ANGLE, &NORMAL},
    {"horizon", "Levels near centre stick, flips at full stick", MODE_HORIZON, &NORMAL},
    {"angle_outer_too_fast", "Angle mode, outer loop 5x too strong: it fights the inner loop and wobbles", MODE_ANGLE, &OUTER_TOO_FAST},
};
#define EXPERIMENT_COUNT ((int)(sizeof experiments / sizeof experiments[0]))

/* THE PILOT. The same stick moves for every mode, so the modes can be
 * compared directly. -1 = full left, 0 = centre, +1 = full right. */
static float pilotStick(float t) {
    if (t >= 0.5f && t < 1.5f) {
        return 0.3f;   /* gentle right */
    }
    if (t >= 2.5f && t < 3.5f) {
        return 1.0f;   /* full right: try to flip */
    }
    return 0.0f;       /* hands off */
}

/* A gust pushes the drone left between 4.5 and 4.8 s. */
static float gust(float t) {
    return (t >= 4.5f && t < 4.8f) ? -5000.0f : 0.0f; /* deg/s^2: stronger than the motors (4000) */
}

static float absf(float x) {
    return x < 0.0f ? -x : x;
}

static void runExperiment(const Experiment *exp, FILE *summary) {
    char path[128];
    snprintf(path, sizeof path, "runs/%s.csv", exp->name);
    FILE *csv = fopen(path, "w");
    if (csv == NULL) {
        printf("Could not open %s\n", path);
        return;
    }
    fprintf(csv, "time,stick,angle,target_angle,level_weight,target_rate,"
                 "rate,p,i,d,output,motor,disturbance\n");

    DroneSim drone;
    PidState pid;
    droneInit(&drone);
    pidReset(&pid);

    /* The drone's true angle, NOT wrapped, so flips add up (360 = one flip).
     * Real firmware estimates angle from the gyro and accelerometer; here
     * we simply add up the true rate. */
    float angle = 0.0f;
    float holdAngle = 0.0f;      /* while holding the gentle stick */
    float releasedAngle = 0.0f;  /* 0.5 s after letting go */
    float beforeGust = 0.0f;
    float maxAngle = 0.0f;
    float wobbleSum = 0.0f;

    for (int k = 0; k < STEPS; k++) {
        float t = (float)k * DT;
        float stick = pilotStick(t);

        /* OUTER part: the mode turns stick (+ angle) into a target rate. */
        ModeOutput m = modeUpdate(exp->mode, exp->settings, stick, wrapAngle(angle));

        /* INNER part: the same rate PID as pid_roll_sim. */
        float gyro = droneReadGyro(&drone);
        PidTerms terms = pidUpdate(&RATE_GAINS, &pid, m.targetRate, gyro, DT);
        droneStep(&drone, terms.output, gust(t), DT);
        angle += drone.rate * DT;

        fprintf(csv, "%.3f,%.2f,%.2f,%.2f,%.2f,%.1f,%.1f,%.4f,%.4f,%.4f,%.4f,%.4f,%.0f\n",
                (double)t, (double)stick, (double)angle, (double)m.targetAngle,
                (double)m.levelWeight, (double)m.targetRate, (double)drone.rate,
                (double)terms.p, (double)terms.i, (double)terms.d,
                (double)terms.output, (double)drone.motorOutput, (double)gust(t));

        if (k == 1400) {
            holdAngle = angle;
        }
        if (k == 2000) {
            releasedAngle = angle;
        }
        if (k == 4499) {
            beforeGust = angle;
        }
        if (absf(angle) > maxAngle) {
            maxAngle = absf(angle);
        }
        if (k >= 900 && k < 1500) { /* while holding the gentle stick */
            wobbleSum += absf(drone.rate - m.targetRate);
        }
    }
    fclose(csv);

    float turns = maxAngle / 360.0f;
    float gustLeft = angle - beforeGust; /* tilt the gust left behind */
    float wobble = wobbleSum / 600.0f;

    fprintf(summary, "%s,%s,%.1f,%.1f,%.2f,%.1f,%.1f,%.1f,\"%s\"\n",
            exp->name, modeName(exp->mode), (double)holdAngle,
            (double)releasedAngle, (double)turns, (double)gustLeft,
            (double)wobble, (double)exp->settings->angleGain, exp->lesson);
    printf("%-21s %-8s %7.1f %8.1f %6.2f %7.1f %7.1f   %s\n",
           exp->name, modeName(exp->mode), (double)holdAngle,
           (double)releasedAngle, (double)turns, (double)gustLeft,
           (double)wobble, exp->lesson);
}

int main(void) {
    mkdir("runs", 0755);
    FILE *summary = fopen("runs/summary.csv", "w");
    if (summary == NULL) {
        printf("Could not open runs/summary.csv\n");
        return 1;
    }
    fprintf(summary, "name,mode,hold_angle,released_angle,turns,gust_tilt,"
                     "wobble,angle_gain,lesson\n");

    printf("%-21s %-8s %7s %8s %6s %7s %7s\n",
           "run", "mode", "hold", "let go", "turns", "gust", "wobble");
    printf("%-21s %-8s %7s %8s %6s %7s %7s\n",
           "", "", "(deg)", "(deg)", "", "(deg)", "(deg/s)");
    for (int i = 0; i < EXPERIMENT_COUNT; i++) {
        runExperiment(&experiments[i], summary);
    }
    fclose(summary);
    printf("\nCSV files written to runs/\n");
    return 0;
}
