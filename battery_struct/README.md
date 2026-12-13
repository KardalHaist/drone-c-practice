# battery_struct

Structs and pointers.

- A struct groups related values under one name.
- Passing a struct copies it; passing a pointer (`&pack`) lets the function change the original.
- `->` reaches a member through a pointer.
- `const` makes a pointer read-only and still avoids copying the struct.

```bash
gcc -Wall -Wextra -Wconversion -o battery_struct.out battery_struct.c && ./battery_struct.out
```
