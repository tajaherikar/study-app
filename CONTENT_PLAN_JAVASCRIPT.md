# JavaScript course content plan

Same standards as `CONTENT_PLAN.md` (Java): accuracy first, every code sample run with the shown output matching, small reviewable batches, lesson template with 11 sections plus References.
Status values: Not started / Draft / Verified / Done. **Verified** = every sample ran on Node 26 and matched its shown output (`npm run js:verify`).

Baseline: **ECMAScript 2026**, Node.js 26 (the current line, LTS from October 2026). Features are marked by edition. The Temporal API is a Stage 4 proposal expected in ES2027, so it is taught as "available in current engines, not yet in the standard" and never relied on without a note.
Sources of truth: lessons in `content/javascript/*.md` (format in `content/javascript/README.md`); interview questions in `content/interview/javascript/` (Phase JD).

## Progress summary

| Measure | Value |
|---|---|
| Phase JA (pipeline) | Done: tracks config, `--lang=javascript` verify/seed, Node runner, `npm run js:verify` / `js:seed` |
| Phase JB-JC (lessons) | In progress: **12 of 66 written** (J1: lessons 1-4, J2: 5-8, J3: 9-12), 156 samples run and matched on Node 26 |
| Phase JD (interview bank) | Not started |
| Phase JE (app: JavaScript stages on Languages/Roadmap pages, interview language) | Not started |

## Roadmap: 66 lessons in 11 stages

The four existing lessons keep their titles (database keys) and are rewritten to the full template.

| Stage | # | Lesson | Status |
|---|---|---|---|
| 1 Start here | 1 | What Is JavaScript? | Verified |
| | 2 | Setting Up: Node, an Editor and DevTools | Verified |
| | 3 | Your First JavaScript Program | Verified |
| | 4 | Variables and Scope (existing) | Verified |
| | 5 | Types, Values and Coercion Verified |
| | 6 | Operators and Equality Verified |
| 2 Core language | 7 | Conditions and Loops Verified |
| | 8 | Functions and Closures (existing) Verified |
| | 9 | Strings and Template Literals Verified |
| | 10 | Numbers, Math and BigInt Verified |
| | 11 | Errors and Debugging Verified |
| | 12 | Arrays and Objects (existing) Verified |
| 3 Data | 13 | Array Methods | |
| | 14 | Objects in Depth | |
| | 15 | Destructuring, Spread and Rest | |
| | 16 | Map, Set and Weak Collections | |
| | 17 | Copying and Immutability | |
| | 18 | JSON | |
| | 19 | Dates, Time and Intl | |
| | 20 | Regular Expressions | |
| 4 Functions and execution | 21 | Higher-Order Functions and Composition | |
| | 22 | this and Binding | |
| | 23 | Closures in Practice | |
| | 24 | Iterators and Generators | |
| | 25 | Recursion and the Call Stack | |
| | 26 | How JavaScript Runs Your Code | |
| 5 Objects and OOP | 27 | Prototypes | |
| | 28 | Classes | |
| | 29 | Inheritance and Composition | |
| | 30 | Encapsulation: Private Fields, Getters, Static | |
| | 31 | Symbols and Property Descriptors | |
| | 32 | Proxy and Reflect | |
| 6 Asynchronous JavaScript | 33 | The Event Loop | |
| | 34 | Callbacks | |
| | 35 | Promises and Async Functions (existing) | |
| | 36 | Async Patterns | |
| | 37 | Timers, Cancellation and Scheduling | |
| | 38 | Async Iteration and Streams | |
| | 39 | Workers and Concurrency | |
| 7 Modules and tooling | 40 | ES Modules | |
| | 41 | CommonJS and Interop | |
| | 42 | npm and Packages | |
| | 43 | Bundlers and Vite | |
| | 44 | Linting, Formatting and a TypeScript Primer | |
| 8 The browser | 45 | The DOM | |
| | 46 | Events | |
| | 47 | Forms and Validation | |
| | 48 | Storage and Cookies | |
| | 49 | fetch and Web APIs | |
| | 50 | Rendering and Browser Performance | |
| 9 Node.js | 51 | Node Basics: fs, path, process | |
| | 52 | An HTTP Server | |
| | 53 | Streams and Buffers | |
| | 54 | Testing with node:test | |
| | 55 | Building a REST API | |
| 10 Quality | 56 | Web Security Basics | |
| | 57 | Performance and Memory | |
| | 58 | Design Patterns in JavaScript | |
| | 59 | Functional Programming | |
| 11 Projects and interview | 60 | Project: A Command-Line Todo App | |
| | 61 | Project: A Dashboard with fetch and the DOM | |
| | 62 | Project: A REST API | |
| | 63 | Interview Guide and Behavioural Answers | |
| | 64 | Cheat Sheet: The Event Loop and Async | |
| | 65 | Cheat Sheet: this, Closures and Prototypes | |
| | 66 | Cheat Sheet: Modern JavaScript (ES2015 to ES2026) | |

Batches: J1 = lessons 1-4 (done), J2 = 5-8 (done), J3 = 9-12 (done), then stage by stage. Reminder after every batch: restart `npm run dev` (lesson route has `dynamicParams = false`).

Open items: lesson 12 ends with a plain-text "Next" (Array Methods) until lesson 13 exists; turn it into a `lesson:` link in batch J4. The one remaining old lesson (Promises and Async Functions) keeps its old content until its batch and has the temporary final `order` 35.

Authoring tip: `loadLessons` rejects duplicate block titles, so a `### Example` heading must not repeat the title of a `## Concept: ...` heading in the same lesson.
