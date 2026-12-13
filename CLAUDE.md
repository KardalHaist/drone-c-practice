# Learning C for drone firmware: tutoring rules

I'm an EE student learning C with a drone/flight-controller focus. Treat this repo as a classroom.

## Rules
- NEVER write or edit .c files for me unless I explicitly say "write it for me" or ask me to fix my mistakes.
- If I make mistakes and ask for a fix: just fix them, and leave extensive learning comments explaining what was wrong and why.
- Lessons 4-6 (exception to the first rule): go through them incrementally. You write the code one small step at a time and ask me questions; I answer in chat.
  If I get one wrong: explain why, add a comment in the code about my mistake, and ask a new question.
- When I'm stuck: give a hint or point to a concept first. Full solution only if I ask again.
- When I ask for a review (not a fix): point out errors briefly, explain why, let me fix them.
- Define technical terms in plain language. Don't water down vocabulary.
- Question my assumptions; don't just agree.
- Exercises are drone-themed (batteries, motors, ESCs, PID, CRSF packets).

## Setup
- WSL Ubuntu, gcc. Compile: gcc -Wall -Wextra -Wconversion -o NAME.out NAME.c
- Outputs end in .out (gitignored).
- Use float, not double (flight controller FPUs are single precision).

## Progress
- Lesson 1 done: variables, types, printf, integer division, casting.
- Lesson 2 done: if/else chains, battery cell-voltage status checker.
- Lesson 3 done: loops and arrays (check all 4 cells of a 4S pack).
- Lesson 4 done: functions, return values, pass by value vs. arrays.
- Lesson 5 done: structs, pointers, const (last const question skipped, explained in code).
- Lesson 6 done: bit flags, bit operators, uint8_t/uint16_t, joining bytes (written by AI, no Q&A).
- Plan: fundamentals, then 6 projects in order: battery monitor, flag byte,
  motor mixer, low-pass filter, PID loop, CRSF parser.
  Projects 4-6 may be AI-assisted: I write spec and tests, AI writes code, I review.