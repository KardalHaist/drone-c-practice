#include <stdio.h>

int main(void) {
    printf("Lesson 2\n");

    /* FIX: was "= 4.30".
     * A number like 4.30 is a double (64-bit). The "f" suffix makes it a
     * float (32-bit), which is what a flight controller's FPU (floating-point
     * unit, the math hardware) handles natively. Without the suffix, gcc had
     * to squeeze a double into a float and warned that the value changed. */
    float cellvoltage = 4.30f;

    /* HOW THE CHAIN WORKS: conditions are checked from top to bottom. The
     * first true one runs its block, and all the others are skipped.
     * So each "else if" already knows that everything above it was false.
     *
     * Every threshold has the "f" suffix too. Comparing a float with a double
     * converts the float to double first, and the two can disagree at a
     * boundary. For example, a float holding 3.70f is very slightly MORE
     * than the double 3.70. */

    if (cellvoltage > 4.25f) {
        /* Highest range first. */
        printf("Cell voltage is above the safe limit!\n Rating: Overcharged or bad reading\n");

    } else if (cellvoltage >= 3.70f) {
        /* FIX: the GOOD range was missing.
         * Your first "else if" was "< 3.70" and printed "Good". That is the
         * wrong side of 3.70, and it caught every low voltage (even 3.10),
         * so the branches below it could never run.
         *
         * We don't need "&& cellvoltage <= 4.25f": getting here already
         * means the voltage is NOT above 4.25. */
        printf("Cell voltage is within the safe limit.\n Rating: Good\n");

    } else if (cellvoltage >= 3.50f) {
        /* FIX: was "cellvoltage >= 3.70 && cellvoltage =< 3.50".
         * 1) "=<" is not an operator. "Less than or equal" is "<=", written
         *    in the order you say it.
         * 2) No number is both at least 3.70 AND at most 3.50, so the block
         *    could never run.
         * Here we already know the voltage is below 3.70, so one check is
         * enough: 3.50 up to (but not including) 3.70. */
        printf("Cell voltage is getting low.\n Rating: Low\n");

    } else if (cellvoltage >= 2.50f) {
        /* CRITICAL: 2.50 up to (but not including) 3.50.
         *
         * FIX: the comment here had lost its closing marker (star, slash).
         * A block comment runs until the FIRST closing marker the compiler
         * finds, so it swallowed the code below it, including braces the
         * program needed. When an error points at the END of a file, look
         * higher up for an unclosed comment, brace or quote. */
        printf("Cell voltage is below the safe limit.\n Rating: Critical\n");

    } else {
        /* SENSOR FAULT: below 2.50.
         * A plain "else" takes no condition and catches whatever is left.
         *
         * FIX: the message said "below the safe limit", which treats the
         * number as a real cell voltage. A fault means the reading cannot
         * be trusted, so the message should say that. */
        printf("Cell voltage reading cannot be trusted.\n Rating: Sensor Fault\n");
    }

    /* %.2f prints 2 decimal places. */
    printf("Cell voltage: %.2f V\n", cellvoltage);
    return 0;
}
