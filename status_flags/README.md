# status_flags

Bit operations: 8 on/off flags in one byte.

- `|=` sets a flag, `&= ~` clears it, `^=` flips it, `&` tests it.
- `(high << 8) | low` joins two bytes into a 16-bit number, as when decoding radio packets.

```bash
gcc -Wall -Wextra -Wconversion -o status_flags.out status_flags.c && ./status_flags.out
```
