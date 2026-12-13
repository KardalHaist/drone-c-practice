#ifndef DRONE_H
#define DRONE_H

/* A very simple model of a quad rolling. Not real physics, but it has the
 * imperfections that make PID necessary: motor lag, delay, drag, gyro noise,
 * and an outside push (disturbance). */

#define DRONE_MAX_DELAY_STEPS 16

typedef struct {
    /* Parameters */
    float torqueGain;    /* deg/s^2 of roll acceleration at full motor command */
    float drag;          /* air resistance: slows the roll, per second */
    float motorLagSec;   /* how long motors take to respond (time constant) */
    int delaySteps;      /* loop cycles between command and motors acting */
    float gyroNoise;     /* typical size of gyro noise, deg/s */

    /* State */
    float rate;          /* TRUE roll rate, deg/s (the gyro sees it plus noise) */
    float motorOutput;   /* what the motors are actually doing right now */
    float delayLine[DRONE_MAX_DELAY_STEPS]; /* commands waiting to arrive */
    int delayIndex;
    unsigned int noiseSeed;
} DroneSim;

void droneInit(DroneSim *drone);
void droneStep(DroneSim *drone, float command, float disturbance, float dt);
float droneReadGyro(DroneSim *drone);

#endif
