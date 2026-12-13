# cell_scanner

Arrays and `for` loops over the 4 cells of a pack.

- An array is several values of one type under one name, indexed from 0.
- The loop counter `i` picks the element.
- The lowest cell matters: a healthy average can hide a weak one.
- The last line reads past the array **on purpose**, to show undefined behavior. C does not check bounds.

```bash
gcc -Wall -Wextra -Wconversion -o cell_scanner.out cell_scanner.c && ./cell_scanner.out
```
