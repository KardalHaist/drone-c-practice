#include "drone.h"

void droneInit(DroneSim *drone) {
    drone->torqueGain = 4000.0f;
    drone->drag = 2.0f;
    drone->motorLagSec = 0.015f;
    drone->delaySteps = 4; /* 4 ms at 1 kHz: ESC + sensor latency */
    drone->gyroNoise = 0.7f; /* after the gyro's own filtering */

    drone->rate = 0.0f;
    drone->motorOutput = 0.0f;
    for (int i = 0; i < DRONE_MAX_DELAY_STEPS; i++) {
        drone->delayLine[i] = 0.0f;
    }
    drone->delayIndex = 0;
    drone->noiseSeed = 12345u; /* fixed seed: every run gets the same noise */
}

/* A pseudo-random number between 0 and 1 (a linear congruential generator).
 * Written by hand so results are identical on every computer. */
static float randomUnit(unsigned int *seed) {
    *seed = *seed * 1664525u + 1013904223u;
    return (float)(*seed >> 8) / 16777216.0f; /* top 24 bits / 2^24 */
}

float droneReadGyro(DroneSim *drone) {
    /* Adding 12 random numbers and subtracting 6 gives bell-curve noise
     * with a spread of about 1. */
    float noise = -6.0f;
    for (int i = 0; i < 12; i++) {
        noise += randomUnit(&drone->noiseSeed);
    }
    return drone->rate + noise * drone->gyroNoise;
}

void droneStep(DroneSim *drone, float command, float disturbance, float dt) {
    /* DELAY: the command goes into a ring buffer and comes out delaySteps
     * later. Delay is what makes too much gain turn into oscillation. */
    float delayed = drone->delayLine[drone->delayIndex];
    drone->delayLine[drone->delayIndex] = command;
    drone->delayIndex = (drone->delayIndex + 1) % drone->delaySteps;

    /* MOTOR LAG: motors move part of the way towards the command each step. */
    drone->motorOutput += (delayed - drone->motorOutput) * dt / drone->motorLagSec;

    /* PHYSICS: acceleration = motor torque - drag + outside push. */
    float accel = drone->torqueGain * drone->motorOutput
                - drone->drag * drone->rate
                + disturbance;
    drone->rate += accel * dt;
}
