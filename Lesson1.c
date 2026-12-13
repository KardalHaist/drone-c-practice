#include <stdio.h>

int main(void) {
    int cellCount = 4;
    double cellVoltage = 3.85;
    double packVoltage = cellCount * cellVoltage;
    printf("Pack voltage: %.2f V\n", packVoltage);

    int totalCurrent = 37;
    int motorCount = 4;
    int currentPerMotorInt = totalCurrent / motorCount;
    double currentPerMotorDecimal = (double)totalCurrent / motorCount;
    printf("Current per motor (int division): %d A\n", currentPerMotorInt);
    printf("Current per motor (decimal division): %.2f A\n", currentPerMotorDecimal);

    return 0;
}