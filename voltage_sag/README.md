# voltage_sag

Functions, parameters and return values.

- A function receives a copy of a `float`, so changing it leaves the original alone.
- Passing an array passes its address, so changes reach the original.
- A returned value is lost unless you store it.

```bash
gcc -Wall -Wextra -Wconversion -o voltage_sag.out voltage_sag.c && ./voltage_sag.out
```
