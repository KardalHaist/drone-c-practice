#include <stdio.h>
#include <stdlib.h>    /* strtof */
#include <sys/stat.h>  /* mkdir (Linux) */
#include "pid.h"
#include "drone.h"

/* Loop timing: 1000 updates per second, like a modest flight controller. */
#define LOOP_HZ 1000
#define DT (1.0f / (float)LOOP_HZ)
#define STEPS 3000 /* 3 seconds at 1 kHz. A plain integer, because an array
                     size must be a whole-number constant. */

/* Timeline for every experiment:
 *   0.0 - 0.2 s  hover, pilot asks for 0 deg/s
 *   0.2 - 1.2 s  pilot holds the stick: asks for stepSize deg/s of roll
 *   1.2 - 3.0 s  stick back to centre: 0 deg/s
 *   2.0 s on     outside push (off-centre battery or gust) starts */
#define STEP_START 0.2f
#define STEP_END 1.2f
#define DISTURBANCE_START 2.0f
#define DISTURBANCE -300.0f /* deg/s^2 */

typedef struct {
    const char *name;
    const char *lesson; /* what this run is meant to show */
    float stepSize;     /* deg/s the pilot asks for */
    PidGains gains;
} Experiment;

/* Gains in order: kP, kI, kD, iLimit, dCutoffHz, outLimit
 * Each run changes ONE thing from the run before it, so you can see what
 * that one change does. */
static const Experiment experiments[] = {
    {"1_p_low", "P only, low: slow, and never quite reaches the target", 200.0f,
     {0.004f, 0.0f, 0.0f, 0.0f, 0.0f, 1.0f}},
    {"2_p_high", "P only, high: closer, but overshoots and keeps ringing", 200.0f,
     {0.080f, 0.0f, 0.0f, 0.0f, 0.0f, 1.0f}},
    {"3_pd", "Add D: it brakes the motion, so the ringing calms down", 200.0f,
     {0.080f, 0.0f, 0.0003f, 0.0f, 60.0f, 1.0f}},
    {"4_pid", "Add I: removes the leftover error and fights the push", 200.0f,
     {0.080f, 0.6f, 0.0003f, 0.3f, 60.0f, 1.0f}},
    {"5_d_no_filter", "D filter off: gyro noise goes straight to the motors", 200.0f,
     {0.080f, 0.6f, 0.0003f, 0.3f, 0.0f, 1.0f}},
    {"6_d_filter_slow", "D filter too low: quiet motors, but the delay brings wobble back", 200.0f,
     {0.080f, 0.6f, 0.0003f, 0.3f, 25.0f, 1.0f}},
    {"7_windup", "Big flip, no I limit: I keeps growing while motors are maxed", 1500.0f,
     {0.080f, 0.6f, 0.0003f, 0.0f, 60.0f, 1.0f}},
    {"8_windup_fixed", "Big flip, I limited: the drone stops when the stick does", 1500.0f,
     {0.080f, 0.6f, 0.0003f, 0.3f, 60.0f, 1.0f}},
};
#define EXPERIMENT_COUNT ((int)(sizeof experiments / sizeof experiments[0]))

static float absf(float x) {
    return x < 0.0f ? -x : x;
}

/* Index of the loop step at time t (seconds). */
static int stepAt(float t) {
    return (int)(t * (float)LOOP_HZ);
}

/* Average of values[from] up to (not including) values[to]. */
static float average(const float values[], int from, int to) {
    float sum = 0.0f;
    for (int k = from; k < to; k++) {
        sum += values[k];
    }
    return sum / (float)(to - from);
}

/* Average distance of values from their own average: how much they swing. */
static float wobble(const float values[], int from, int to) {
    float mean = average(values, from, to);
    float sum = 0.0f;
    for (int k = from; k < to; k++) {
        sum += absf(values[k] - mean);
    }
    return sum / (float)(to - from);
}

static void runExperiment(const Experiment *exp, FILE *summary) {
    char path[128];
    snprintf(path, sizeof path, "runs/%s.csv", exp->name);
    FILE *csv = fopen(path, "w");
    if (csv == NULL) {
        printf("Could not open %s\n", path);
        return;
    }
    fprintf(csv, "time,setpoint,gyro,true_rate,p,i,d,output,motor,disturbance\n");

    DroneSim drone;
    PidState state;
    droneInit(&drone);
    pidReset(&state);

    /* Kept for the summary. "static" puts these big arrays in permanent
     * memory instead of on the stack, which is small on a microcontroller. */
    static float rate[STEPS];
    static float output[STEPS];

    for (int k = 0; k < STEPS; k++) {
        float t = (float)k * DT;

        float setpoint = (t >= STEP_START && t < STEP_END) ? exp->stepSize : 0.0f;
        float disturbance = (t >= DISTURBANCE_START) ? DISTURBANCE : 0.0f;

        /* The flight controller loop: read sensor, compute, command motors. */
        float gyro = droneReadGyro(&drone);
        PidTerms terms = pidUpdate(&exp->gains, &state, setpoint, gyro, DT);
        droneStep(&drone, terms.output, disturbance, DT);

        rate[k] = drone.rate;
        output[k] = terms.output;

        fprintf(csv, "%.3f,%.1f,%.2f,%.2f,%.4f,%.4f,%.4f,%.4f,%.4f,%.0f\n",
                (double)t, (double)setpoint, (double)gyro, (double)drone.rate,
                (double)terms.p, (double)terms.i, (double)terms.d,
                (double)terms.output, (double)drone.motorOutput,
                (double)disturbance);
    }
    fclose(csv);

    /* Overshoot: highest roll rate during the hold, compared with the target. */
    float peak = 0.0f;
    for (int k = stepAt(STEP_START); k < stepAt(STEP_END); k++) {
        if (rate[k] > peak) {
            peak = rate[k];
        }
    }
    float overshoot = (peak - exp->stepSize) / exp->stepSize * 100.0f;

    /* Wobble: swinging during the second half of the hold. */
    float holdWobble = wobble(rate, stepAt(0.7f), stepAt(STEP_END));

    /* Hold error: target minus average rate, last 0.2 s of the hold. */
    float holdError = exp->stepSize
                    - average(rate, stepAt(STEP_END - 0.2f), stepAt(STEP_END));

    /* Swing: furthest the drone rolls the WRONG way after the stick is
     * released, before the push starts. */
    float swing = 0.0f;
    for (int k = stepAt(STEP_END); k < stepAt(DISTURBANCE_START); k++) {
        if (-rate[k] > swing) {
            swing = -rate[k];
        }
    }

    /* Push error: average rate in the last 0.2 s, while being pushed. */
    float pushError = 0.0f - average(rate, STEPS - stepAt(0.2f), STEPS);

    /* Jitter: average change in motor command per loop. High = hot motors. */
    float jitterSum = 0.0f;
    for (int k = 1; k < STEPS; k++) {
        jitterSum += absf(output[k] - output[k - 1]);
    }
    float jitter = jitterSum / (float)(STEPS - 1) * 1000.0f;

    fprintf(summary, "%s,%.1f,%g,%g,%g,%g,%g,%.1f,%.1f,%.1f,%.1f,%.1f,%.1f,\"%s\"\n",
            exp->name, (double)exp->stepSize,
            (double)exp->gains.kP, (double)exp->gains.kI, (double)exp->gains.kD,
            (double)exp->gains.iLimit, (double)exp->gains.dCutoffHz,
            (double)overshoot, (double)holdWobble, (double)holdError,
            (double)swing, (double)pushError, (double)jitter, exp->lesson);

    printf("%-15s %5.0f%% %7.1f %7.1f %7.0f %7.1f %7.0f   %s\n",
           exp->name, (double)overshoot, (double)holdWobble, (double)holdError,
           (double)swing, (double)pushError, (double)jitter, exp->lesson);
}

static void printHeader(void) {
    printf("%-15s %6s %7s %7s %7s %7s %7s\n",
           "run", "over", "wobble", "hold", "swing", "push", "jitter");
    printf("%-15s %6s %7s %7s %7s %7s %7s\n",
           "", "shoot", "", "error", "back", "error", "");
}

int main(int argc, char *argv[]) {
    mkdir("runs", 0755); /* fine if it already exists */
    if (argc != 1 && argc != 4) {
        printf("Usage: %s            run all experiments\n", argv[0]);
        printf("       %s kP kI kD   run your own gains\n", argv[0]);
        return 1;
    }

    /* A custom run gets its own summary, so it doesn't wipe out the others. */
    const char *summaryPath = (argc == 4) ? "runs/custom_summary.csv"
                                          : "runs/summary.csv";
    FILE *summary = fopen(summaryPath, "w");
    if (summary == NULL) {
        printf("Could not open %s\n", summaryPath);
        return 1;
    }
    fprintf(summary, "name,step,kP,kI,kD,iLimit,dCutoffHz,"
                     "overshoot,wobble,hold_error,swing_back,push_error,jitter,lesson\n");
    printHeader();

    if (argc == 4) {
        /* Custom run: ./pid_sim.out kP kI kD */
        Experiment custom = {"custom", "your gains", 200.0f,
                             {strtof(argv[1], NULL), strtof(argv[2], NULL),
                              strtof(argv[3], NULL), 0.3f, 60.0f, 1.0f}};
        runExperiment(&custom, summary);
    } else {
        for (int i = 0; i < EXPERIMENT_COUNT; i++) {
            runExperiment(&experiments[i], summary);
        }
    }
    fclose(summary);
    printf("\nCSV files written to runs/\n");
    return 0;
}
