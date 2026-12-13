# pack_math

Variables, types and `printf`, using pack voltage and current per motor.

- Dividing two `int`s throws away the remainder: 37 / 4 gives 9.
- Casting one side to a decimal type keeps it: 9.25.
- This early exercise uses `double`; later ones use `float`, which flight controller hardware handles natively.

```bash
gcc -Wall -Wextra -Wconversion -o pack_math.out pack_math.c && ./pack_math.out
```
