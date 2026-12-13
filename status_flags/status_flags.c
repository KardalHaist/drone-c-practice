#include <stdio.h>
#include <stdint.h> /* exact-size types: uint8_t is 8 bits, uint16_t is 16 */

/* A byte has 8 bits, so it can hold 8 yes/no flags.
 * 1u << n means "a 1 moved n places to the left". */
#define FLAG_ARMED       (1u << 0) /* 0000 0001 */
#define FLAG_FAILSAFE    (1u << 1) /* 0000 0010 */
#define FLAG_LOW_BATTERY (1u << 2) /* 0000 0100 */

void printStatus(uint8_t flags) {
    /* & keeps only the bits set in BOTH, so it tests one flag */
    printf("flags 0x%02X  armed:%d failsafe:%d lowbatt:%d\n",
           (unsigned)flags,
           (flags & FLAG_ARMED) != 0,
           (flags & FLAG_FAILSAFE) != 0,
           (flags & FLAG_LOW_BATTERY) != 0);
}

int main(void) {
    uint8_t flags = 0; /* everything off */

    flags |= FLAG_ARMED;                  /* OR sets a bit */
    printStatus(flags);

    flags |= FLAG_LOW_BATTERY;            /* other bits are untouched */
    printStatus(flags);

    flags &= (uint8_t)~FLAG_LOW_BATTERY;  /* AND with NOT clears a bit */
    printStatus(flags);

    flags ^= FLAG_FAILSAFE;               /* XOR flips a bit */
    printStatus(flags);

    /* Joining two received bytes into one 16-bit number.
     * Shift the high byte up 8 places, then OR in the low byte. */
    uint8_t highByte = 0x01;
    uint8_t lowByte = 0x2C;
    uint16_t raw = (uint16_t)(((unsigned)highByte << 8) | lowByte);

    float current = (float)raw / 10.0f; /* sent in tenths of an amp */
    printf("raw %u -> %.1f A\n", (unsigned)raw, current);
    return 0;
}
