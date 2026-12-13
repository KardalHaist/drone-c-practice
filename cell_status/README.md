# cell_status

`if` / `else if` chains that rate a LiPo cell voltage.

- Conditions are checked top to bottom, and only the first true one runs.
- So test the highest threshold first.
- A reading below 2.50 V is treated as a sensor fault, not a real voltage.

```bash
gcc -Wall -Wextra -Wconversion -o cell_status.out cell_status.c && ./cell_status.out
```
