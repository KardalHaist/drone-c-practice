#include <stdio.h>

/* A FUNCTION is a named block of code that you can run ("call") by name.
 * This one takes two inputs and hands back one float. */
float averageCell(float packVoltage, int cellCount) {
    return packVoltage / (float)cellCount;
}

/* "void" means this function hands nothing back. */
void applySag(float voltage) {
    voltage = voltage - 0.30f; /* voltage drops under load */
    printf("Inside applySag: %.2f V\n", voltage);
}

/* "cells[]" means this parameter is an array of floats. */
void applySagToPack(float cells[], int cellCount) {
    for (int i = 0; i < cellCount; i++) {
        cells[i] = cells[i] - 0.30f;
    }
}

/* Hands a new value back to the caller. */
float saggedVoltage(float voltage) {
    return voltage - 0.30f;
}

/* The program always starts at main, even though it is written second. */
int main(void) {
    float average = averageCell(15.2f, 4);

    printf("Average cell: %.2f V\n", average);

    float cell = 3.80f;
    applySag(cell);
    printf("Back in main: %.2f V\n", cell);

    float pack[4] = {4.10f, 4.08f, 3.42f, 4.11f};
    applySagToPack(pack, 4);
    printf("Cell 1 in main: %.2f V\n", pack[0]);

    float spare = 3.80f;
    saggedVoltage(spare);
    printf("First:  %.2f V\n", spare);
    spare = saggedVoltage(spare);
    printf("Second: %.2f V\n", spare);
    return 0;
}
