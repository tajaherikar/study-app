# Interview question bank

One markdown file per category in `java/NN-name.md`. Seed with `npm run interview:seed`, validate with `npm run interview:check`.

```
---
category: Java Core
---

## The question exactly as an interviewer would ask it?
level: BEGINNER            # BEGINNER | INTERMEDIATE | ADVANCED | EXPERT
frequency: VERY_COMMON     # RARE | COMMON | VERY_COMMON
kind: CONCEPT              # CONCEPT | CODING | DESIGN | BEHAVIOURAL | TRICK
lesson: object-class       # optional: slug of a lesson in content/java

Model answer in markdown (what a strong candidate says, short).

### Tips
How to present it, what interviewers look for.

### Follow-ups
Likely next questions.
```

Rules: questions are unique across the bank; answers are short model answers, not lessons (link to the lesson instead); no code that has not been compiled and run (coding problems live in a later batch where the verifier checks them). The bank owns its categories: questions removed from a file are removed from the database on seed.
