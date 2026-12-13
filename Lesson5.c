#include <stdio.h>

/* A STRUCT groups related values under one name.
 * This describes the TYPE; it does not create a battery yet. */
struct Battery {
    int cellCount;
    float voltage; /* whole pack, in volts */
    float current; /* in amps */
};

void applyLoad(struct Battery b) {
    b.voltage = b.voltage - 1.2f;
}

/* "struct Battery *b" is a POINTER: it holds the address of a battery. */
void applyLoadToOriginal(struct Battery *b) {
    b->voltage = b->voltage - 1.2f; /* -> reaches a member through a pointer */
}

/* "const" promises this function will only READ the battery.
 * Writing b->voltage = 0.0f; in here would be a compile error.
 * Why a pointer if we only read? It passes just an address instead of
 * copying the whole struct, which matters as structs grow. */
void printBattery(const struct Battery *b) {
    printf("%dS pack: %.1f V, %.1f A\n", b->cellCount, b->voltage, b->current);
}

int main(void) {
    /* Create one battery. Values fill the members in the order listed above. */
    struct Battery pack = {.cellCount = 4, .voltage = 15.2f, .current = 20.0f};

    /* The dot picks one member out of the struct. */
    float power = pack.voltage * pack.current;

    printf("Cells: %d\n", pack.cellCount);
    printf("Power: %.1f W\n", power);

    applyLoad(pack);
    printf("Voltage after load: %.1f V\n", pack.voltage);

    applyLoadToOriginal(&pack); /* & means "the address of" */
    applyLoadToOriginal(&pack);
    printf("Voltage now: %.1f V\n", pack.voltage);
    printBattery(&pack);
    return 0;
}
