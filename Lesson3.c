#include <stdio.h>

int main(void) {
    printf("Lesson 3\n");

    int cellCount = 4; /* FIX: spelling (was cellCouunt) */

    /* THE ARRAY is cellVoltage: one name holding 4 floats in a row.
     * [4] is how many. Each one is picked by its index, starting at 0:
     * cellVoltage[0] = 4.10, [1] = 4.08, [2] = 3.42, [3] = 4.11
     * FIX: spelling (was CellVoaltge), and last cell is 4.11, not 4.1. */
    float cellVoltage[4] = {4.10f, 4.08f, 3.42f, 4.11f};

    float packVoltage = 0.0f;           /* running total */
    float lowestVoltage = cellVoltage[0]; /* smallest so far: start with a real cell */

    /* i is the loop counter; here it is also the index into the array.
     * int i = 0      start at the first cell
     * i < cellCount  keep going while i is 0, 1, 2 or 3 (there is no [4])
     * i++            add 1 to i after each pass */
    for (int i = 0; i < cellCount; i++) {
        /* i + 1 so people see cells 1-4 instead of 0-3 */
        printf("Cell %d: %.2f V\n", i + 1, cellVoltage[i]);

        packVoltage += cellVoltage[i]; /* add this cell to the total */

        if (cellVoltage[i] < lowestVoltage) {
            lowestVoltage = cellVoltage[i]; /* found a smaller one */
        }
    }

    /* (float) turns the int count into a float for the division */
    float averageVoltage = packVoltage / (float)cellCount;

    printf("Pack voltage: %.2f V\n", packVoltage);
    printf("Average cell: %.2f V\n", averageVoltage);
    printf("Lowest cell: %.2f V\n", lowestVoltage);

    /* DELIBERATE BUG, for learning: valid indexes are 0 to 3, so [4] reads
     * past the end of the array (undefined behavior). Never do this for real. */
    printf("Past the end: %.2f V\n", cellVoltage[4]);
    return 0;
}
