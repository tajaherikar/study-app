# Java lesson source files

One Markdown file per lesson: `NN-slug.md` (`NN` is only a sort key; the slug is what other lessons link to).
`npm run java:verify` compiles and runs every Java sample; `npm run java:seed` loads the lessons into the database.
Lesson files are the single source of truth for the Java track's lessons. Do not edit those rows in the database.

## Front matter

```
---
title: Your First Java Program      # unique within the topic; the database key, so do not rename casually
description: One sentence shown under the lesson title.
difficulty: BEGINNER                # BEGINNER | INTERMEDIATE | ADVANCED | EXPERT
estimatedTime: 40                   # minutes
order: 1                            # position in the Java track
---
```

## Sections (`## ` headings) follow the lesson template

Each `##` heading becomes one content block. The heading decides the block type:

| Heading starts with | Block type |
|---|---|
| Why this matters, Prerequisites, Concept..., anything else | EXPLANATION |
| Analogy | REAL_LIFE_ANALOGY |
| Code examples | EXAMPLE (each `###` inside it becomes its own block, with its own examples) |
| Common mistakes | MISTAKES |
| Under the hood | UNDER_THE_HOOD |
| Best practices | BEST_PRACTICES |
| Practice | PRACTICE |
| Quick quiz | QUIZ |
| Interview corner | INTERVIEW |
| Summary / Key takeaways | KEY_POINTS |

## Code samples

Every ```` ```java ```` fence is compiled with JDK 25 and run by `java:verify`, unless flagged `no-run`.

* `title="..."` makes the fence a code example (copy button, output panel). Required fence order:
  the `java` fence, then an ```` ```output ```` fence with the exact stdout, then optional `> ` lines (the explanation).
* Without `title`, the fence stays inline in the prose but is still compiled and run.
  An ```` ```output ```` fence right after it is compared with the real output.
* Flags after `java`: `no-run` (snippet or intentional compile error), `throws` (the program is expected to exit with an exception;
  stdout is still compared), `preview` (compile with `--enable-preview`), `stdin="a\nb"` (input fed to the program), `args="x y"` (command-line arguments), `jvm="-ea"` (JVM options), `deps="junit,mockito"` (third-party jars from `scripts/lib/java-deps.mjs`, downloaded into the gitignored `.java-deps/`), `junit` (run the public class with the JUnit console launcher; only the test tree and counts are compared).
* Samples are one file. The public class decides the file name; use `Main` unless there is a reason not to,
  so that the same code also runs in the in-app Playground.
* Compiler errors and stack traces shown in prose use a ```` ```text ```` fence containing the real tool output.

## Practice, quiz and hints

Hide answers with a reveal block (renders as a collapsible):

```
:::hint Optional title
text
:::
```

`:::solution` and `:::answer` work the same way. Solutions that contain Java must still compile and run.

## Links

Link to another lesson with `[text](lesson:slug)`. The seeder rewrites it to the real URL, and fails on unknown slugs.
