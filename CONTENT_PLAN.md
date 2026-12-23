# Java course content plan

Status values: Not started / Draft / Verified / Done.
**Verified** = every Java sample compiled and ran on JDK 25 (Temurin 25.0.5) with output matching what the lesson shows (`npm run java:verify`).
**Done** = Verified, plus reviewed by a human and seeded/exported into the snapshot.

Baseline: **Java 25 (LTS)**. Features are marked by version in the text ("Java 14+", "Java 21+", and so on).
Sources of truth: lessons in `content/java/*.md` (format in `content/java/README.md`); Java interview questions are still in `prisma/language-curricula.ts` until the Interview Track phase.

## Progress summary (updated after batch C6c)

| Measure | Value |
|---|---|
| Phase A (foundations) | Done |
| Phase B (upgrade the 5 existing lessons) | Done |
| Phase C batches | **15 of 15 done** (C0, C1, C2a-c, C3a-b, C4a-b, C5a-c, C6a-c) |
| Lessons written | **69**, all Verified (levels 0 to 4, testing, logging, build tools, data, Spring, distributed systems, three capstones, interview guide and five cheat sheets) |
| Java samples compiled and run | **811** lesson samples (JDK 25.0.5; last full verify 795 samples in 63 lessons passed, lessons 64-69 add 16) plus 26 verified interview samples |
| Commits (local branch `review-fixes`, nothing pushed) | one per batch, latest `65d86ce` plus uncommitted C6c |
| Phase D (Interview Prep Track) | **Done** (D1 to D5): 132 interview questions (34 verified code samples), lessons 64-69 (behavioural guide and five cheat sheets) |
| Phase E (app features) | Not started, needs approval |

Verification tooling grew along the way: `args=`, `jvm=`, `deps=` (jars from Maven Central into the gitignored `.java-deps/`, larger bundles resolved by a real Maven run) and `junit` (JUnit console launcher, stable parts of the report compared).

Known limitation: the in-browser Java playground (`@live-codes/java-wasm`) cannot run samples that use `deps=` (JUnit, Mockito, SLF4J, H2, Hibernate, Spring), nor threading/network samples. Decision pending: hide the Run button for those examples.

Reminder after every batch: restart `npm run dev` (lesson route has `dynamicParams = false`).

## Phase A: Foundations

| Item | Status | Notes |
|---|---|---|
| JDK 25 for verification | Done | Temurin 25.0.5 in `C:\Users\inssi4\jdk` (user folder, no admin). Run with `JAVA_HOME` pointing to it. |
| Markdown lesson pipeline | Done | `scripts/lib/java-lessons.mjs` (parser), `scripts/java-content.mjs` (`verify`, `seed`); `npm run java:verify`, `npm run java:seed`. |
| Compile-and-run verification | Done | Checks compile + run + output diff; planted-mismatch test fails as it should. |
| New block types | Done | `MISTAKES`, `UNDER_THE_HOOD`, `BEST_PRACTICES`, `PRACTICE`, `QUIZ`, `INTERVIEW` added to the `ContentType` enum (additive, `prisma db push`). |
| Renderer: tables, lesson links, reveal blocks | Done | `remark-gfm`; `lesson:slug` links; `:::hint/solution/answer` collapsibles. |
| Interview question columns (frequency, kind, linked lesson; level is the existing `difficulty`) | Done (D1) | Additive `db push`. |
| Syntax highlighting, progress, search, roadmap | Not started | Phase E, only if approved. |

## Phase B: Upgrade the existing five lessons

All five now follow the 11-part lesson template. Titles and database IDs are unchanged, so existing URLs still work.

| # | Lesson | Status | Changes |
|---|---|---|---|
| 3 | Your First Java Program | Verified | Was one paragraph. Now covers how Java runs (javac, bytecode, JVM, JDK/JRE), setup, anatomy of `main`, compile errors, `javap`, Java 25 compact source files (JEP 512). The "class named Main" rule is now explained as a file-name rule, not a Playground convention. |
| 4 | Variables and Types | Verified | Was one paragraph. Adds the eight primitives, literals, integer division, floating-point error, casting, overflow, `var`, `final`, comments, naming. |
| 7 | Conditions, Loops, and Methods | Verified | Adds logic operators and short-circuiting, ternary, classic and arrow `switch` (Java 14+), all loops, `break`/`continue`, overloading, pass-by-value, recursion and stack frames. |
| 8 | Classes and Objects | Verified | Adds constructors, `this`, encapsulation, access modifiers, references and `null`, helpful NPE message (Java 14+), `static`, records (Java 16+). |
| 9 | Arrays and Collections | Verified | Difficulty changed INTERMEDIATE to BEGINNER. Adds arrays, `Arrays`, 2D arrays, `ArrayList`, `Set`, `Map`, immutable collections, removal traps, internals preview. |

Course positions shown in the first column are after batch C0 inserted four lessons. Counts after Phase B: 5 lessons, 65 Java samples, all verified. The old single examples are kept (same titles and output) inside the new lessons.

Known simplifications to revisit in later batches:
* `String` is not yet its own lesson (batch C1).
* Lessons 3 and 5 use arrays and lambdas briefly before their dedicated lessons; they say so where it happens.
* Interview corner entries are plain text. They get links once the Interview Track exists.

## Phase C: Gap-fill (one module per batch)

| Batch | Scope | Status |
|---|---|---|
| C0 | Level 0: what programming is, install/IDE, operators, input and output (type casting, comments and naming were already covered in Variables and Types) | Verified (4 new lessons, see below) |
| C1 | Level 1: Strings (immutability, pool, `StringBuilder`, text blocks), debugging and stack traces. Control flow, loops, switch, arrays, methods and recursion were already in lessons 7 and 9. | Verified (2 new lessons, see below) |
| C2a | Level 2, part 1: packages and access, inheritance, polymorphism, abstract classes and interfaces | Verified (4 new lessons, see below) |
| C2b | Level 2, part 2: `Object` contract (`equals`/`hashCode`/`toString`), nested/inner/local/anonymous classes, encapsulation and immutability | Verified |
| C2c | Level 2, part 3: enums, records, sealed classes and pattern matching for `switch`, composition vs inheritance, SOLID, Level 2 mini-project | Verified (5 new lessons, see below) |
| C3a | Level 3, part 1: exceptions (2 lessons), generics | Verified (3 new lessons, see below) |
| C3b | Level 3, part 2: collections internals (`ArrayList`, `LinkedList`, `HashMap`, `TreeMap`), `Comparable`/`Comparator`, queues and deques | Verified (4 new lessons, see below) |
| C4a | Level 3b, part 1: lambdas, functional interfaces, streams, collectors, Gatherers, `Optional` | Verified (4 new lessons, see below) |
| C4b | Level 3b, part 2: I/O and NIO.2, date/time, regex, wrapper classes | Verified (4 new lessons, see below) |
| C5a | Level 4, part 1: concurrency (threads, synchronization and the memory model, executors and `CompletableFuture`, concurrent collections and synchronizers) | Verified (4 new lessons, see below) |
| C5b | Level 4, part 2: JVM architecture and memory, garbage collection, reflection and annotations, design patterns | Verified (4 new lessons, see below) |
| C5c | Level 4, part 3: modules (JPMS), packaging and tooling, networking and HTTP client, performance and profiling | Verified |
| C6a | Professional toolkit: unit testing (JUnit 5), mocking (Mockito, AssertJ), logging (SLF4J, Logback), build tools (Maven, Gradle) | Verified |
| C6b | Data and frameworks: JDBC, JPA/Hibernate, Spring core and Spring Boot REST | Verified |
| C6c | Microservices, messaging and deployment basics, and three capstone projects | Verified |

### Batch C0 detail (Level 0)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 1 | What Is Programming? | Verified | Programs, algorithms, CPU/memory, compiled vs interpreted, three error kinds, pseudocode. |
| 2 | Setting Up Java and an IDE | Verified | Distributions, LTS cadence, install commands, PATH/JAVA_HOME, IDE choices (IntelliJ unified distribution since 2025.3), troubleshooting. Install commands and release facts checked against Adoptium, Oracle roadmap and JetBrains pages. |
| 5 | Operators and Expressions | Verified | All operator groups, precedence table, evaluation order, numeric promotion, bitwise, NaN/Infinity, `Math`. |
| 6 | Input and Output | Verified | `printf`/format table, locale trap, `Scanner` (including the `nextInt`/`nextLine` trap), `IO.readln` (Java 25+), `args`, `BufferedReader`. |

Existing lessons touched: first-program (prerequisites, pointer to the setup lesson), variables-and-types (next-lesson link and wording), conditions-loops-methods (prerequisite). Orders shifted; titles and database IDs unchanged.
Verifier extended with `args="..."` for command-line arguments. 9 lessons, 106 samples, all verified.

### Batch C1 detail (Level 1)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 10 | Strings and Text | Verified | API tour, immutability, pool and `==`/`equals`, `compareTo`, null-safety, `StringBuilder`, text blocks (Java 15+), Unicode and code points, parsing, `split`/regex preview, `hashCode`. Under the hood: compact strings (JEP 254), indy concat (JEP 280). Six coding warm-ups with solutions. |
| 11 | Debugging and Reading Stack Traces | Verified | Debugging method, reading traces (real traces from JDK 25), `Caused by`, common exceptions table, print debugging, assertions (`-ea`), IDE debugger, hand-made checks, helpful NPE messages and `-g`. |

Verifier extended with `jvm="..."` for JVM options. Total now 11 lessons and 140 verified samples. The verifier caught two mistakes of mine in the Strings lesson (a `print` that should be `println`, and a digit miscount) before publishing.
Existing lessons touched: conditions-loops-methods and arrays-and-collections (links to the new lessons).

### Batch C2a detail (Level 2, part 1)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 12 | Packages, Imports and Access Modifiers | Verified | Packages, imports, static imports, the four access levels with a table, multi-package compile and run, real access-error messages, modules preview. |
| 13 | Inheritance | Verified | `extends`/`super`, constructor chaining, overriding rules, initialisation order, field hiding, constructor trap, flexible constructor bodies (Java 25, JEP 513 checked against openjdk.org). |
| 14 | Polymorphism | Verified | Static vs dynamic type, dynamic dispatch, overloading resolved at compile time, downcasting, pattern matching for `instanceof` (Java 16), array covariance trap, `javap` evidence. |
| 15 | Abstract Classes and Interfaces | Verified | Abstract classes and template method, interface members (default/static/private), conflict rules, `Comparable`, skeletal implementation, abstract vs interface table. |

Verifier extended: samples that declare a `package` are run as `package.Main`. Total now 15 lessons and 190 verified samples. The verifier caught one more mistake of mine (a wrong expected output in lesson 12).
Existing lessons touched: debugging-and-stack-traces (final "Next" link). Difficulty: lessons 12 is BEGINNER, 13-15 INTERMEDIATE.

### Batch C2b detail (Level 2, part 2)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 16 | The Object Class | Verified | Method table, `toString`, `equals` contract, `hashCode` contract, broken-without-hashCode demo, symmetry trap with inheritance, mutable-key bug, `getClass`, shallow vs deep copy and array `clone`, records preview, `BigDecimal` equals vs compareTo, `finalize` deprecated for removal (JEP 421). |
| 17 | Nested, Inner, Local and Anonymous Classes | Verified | Four kinds, builder, inner iterator, `Outer.this`, static members in inner classes (Java 16), local and anonymous classes, anonymous vs lambda `this`, generated class names and `this$0`, captured-variable errors with real compiler messages, nest-based access (JEP 181). |
| 18 | Encapsulation and Immutability | Verified | Invariants, leaky getters, defensive copies, immutable class recipe, `final` vs immutable, `List.of` / `copyOf` / `unmodifiableList`, validate-before-`super` (Java 25, JEP 513), record version, `final` field memory-model guarantee. |

Total now 18 lessons. The verifier caught three more mistakes of mine (wrong size printed, a missing synthetic field because javac 18+ omits an unused `this$0`, a class-only sample that needed `no-run`).
Existing lessons touched: abstract-classes-and-interfaces (final "Next" link). Difficulty: lessons 16-18 INTERMEDIATE.

### Batch C2c detail (Level 2, part 3)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 19 | Enums | Verified | Constants as instances, fields and constructors, constant-specific bodies, interfaces, safe parsing, state machine, `EnumMap`/`EnumSet`, ordinal pitfall, what `javac` generates (implicitly sealed with bodies). |
| 20 | Records | Verified | Generated members, compact constructors, extra constructors and static members, shallow immutability, array component trap, interfaces, local records, record patterns preview, real compiler errors. |
| 21 | Sealed Types and Pattern Matching | Verified | Sealed/final/non-sealed, pattern `switch` (Java 21), guards, `case null`, record patterns, unnamed `_` (Java 22), exhaustiveness, dominance, `MatchException`, `typeSwitch`. Primitive patterns noted as preview (JEP 507). |
| 22 | Composition over Inheritance and SOLID | Verified | Fragile base class (`HashSet.addAll` self-use), delegation, strategy, one runnable example per SOLID letter, Liskov counter-example, constructor injection. |
| 23 | Level 2 Mini-project: Library Manager | Verified | Three cumulative steps (model, borrowing with sealed results, fee strategy), exercises and a wait-list challenge. |

Total now 23 lessons. Verifier caught: my wrong claim that `ArrayList.addAll` calls `add` (it does not; the example now uses `HashSet`), two wrong expected outputs, one class-only sample needing `no-run`. Level 2 is complete.
Existing lessons touched: encapsulation-and-immutability (final "Next" link). Difficulty: lessons 19-23 INTERMEDIATE.

### Batch C3a detail (Level 3, part 1)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 24 | Exceptions | Verified | try/catch/finally, hierarchy (checked/unchecked/Error), multi-catch and ordering, finally return trap, throws, unwinding, precise rethrow, real messages, exception tables and finally duplication. |
| 25 | Custom Exceptions and Robust Error Handling | Verified | Custom checked/unchecked with data, cause chaining, try-with-resources (order, suppressed), finally masking, choosing standard exceptions, uncaught handler for threads, failure atomicity. |
| 26 | Generics | Verified | Type parameters, generic methods, bounds, wildcards and PECS, invariance, erasure, heap pollution, bridge methods (checked with reflection), generic stack with nested node. |

Total now 26 lessons, 364 samples checked in the last full run plus 46 new. Lesson 26 ends with a "coming up" line, to be linked when C3b exists.
Difficulty: lessons 24-26 INTERMEDIATE.

### Batch C3b detail (Level 3, part 2)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 27 | The Collections Framework and Lists | Verified | Hierarchy, `remove(int)` vs `remove(Object)`, views (`asList`, `subList`), safe removal, `ListIterator`, a miniature growing array (same 1.5x formula as ArrayList), Collections utilities, ArrayList vs LinkedList. |
| 28 | Sets and Maps in Depth | Verified | Three sets, TreeSet navigation, a runnable mini hash table (buckets, collision "Aa"/"BB", resize), unspecified HashMap order, LRU via LinkedHashMap, TreeMap, merge/computeIfAbsent, null rules, views, two-sum. |
| 29 | Sorting with Comparable and Comparator | Verified | Natural vs external order, comparator builders, subtraction overflow bug, stability, Arrays.sort, binarySearch, TreeSet comparator pitfall, sorting entries by value. |
| 30 | Queues, Deques and Priority Queues | Verified | Two method families, ArrayDeque as queue and stack, PriorityQueue heap and non-sorted iteration, top-K, BFS, bracket matching, "choosing a collection" table. |

Total now 30 lessons. The verifier caught: a missing import, two missing output lines. Level 3 is complete.
Existing lessons touched: generics (final "Next" link). Difficulty: lessons 27-30 INTERMEDIATE.

### Batch C4a detail (Level 3b, part 1)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 31 | Lambdas and Functional Interfaces | Verified | Lambda forms, four method-reference kinds, `java.util.function` table, composition, effectively final capture, checked exceptions, what a lambda is at run time (hidden synthetic class, non-capturing reuse). |
| 32 | Streams - Pipelines and Basic Operations | Verified | Source/intermediate/terminal, laziness shown with interleaved output, short-circuiting, primitive streams, single use, `toList()` immutability, loop vs stream. |
| 33 | Streams - Collectors and Advanced Operations | Verified | `groupingBy` with downstream collectors, `partitioningBy`, `toMap` duplicates, `flatMap`, `reduce`, `teeing`, println inference gotcha, Gatherers (JEP 485, final in Java 24), parallel caution. |
| 34 | Optional | Verified | Factories, `orElse` vs `orElseGet`, `map`/`flatMap`/`filter`/`or`/`stream`, primitive variants, anti-patterns, value-based class. |

Total now 34 lessons. The verifier caught: duplicate block titles, `distinct()` order, a collect-into-println inference error (turned into a documented gotcha).
Difficulty: lessons 31-34 INTERMEDIATE.

### Batch C4b detail (Level 3b, part 2)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 35 | Files and IO with NIO.2 | Verified | `Path`/`Files`, charsets (UTF-8 vs ISO-8859-1 bytes), append, buffered IO, directory list/walk and cleanup, copy/move and specific exceptions, byte streams, `Properties`. All samples use temp files. |
| 36 | Dates and Times with java.time | Verified | Type chooser, immutability, month-end clamping, `Period` vs `Duration`, zones, DST gap/overlap, formatter patterns, `Clock.fixed`, legacy `Date` bridge. |
| 37 | Regular Expressions | Verified | `matches`/`find`, numbered and named groups, greedy vs lazy, `replaceAll` with `$n` and with a function, flags, `results()`, `split(".")` trap, catastrophic backtracking. |
| 38 | Wrapper Classes and Autoboxing | Verified | Integer cache, `equals` type check, unboxing NPE incl. ternary, parsing and radix, NaN/-0.0, overflow and `xxxExact`, boxing cost. |

Total now 38 lessons. The verifier caught: directory listing sort order, a wrong overflow constant, missing `throws` flags, duplicate block titles. Level 3b is complete.
Difficulty: lessons 35-38 INTERMEDIATE.

### Batch C5a detail (Level 4, part 1: concurrency)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 39 | Threads and Concurrency Basics | Verified | `start` vs `run`, join, states, interruption (flag restore), daemon, uncaught handler, virtual threads (10,000), `ThreadLocal`, lost-update race. |
| 40 | Synchronization and the Java Memory Model | Verified | `synchronized`, reentrancy, `volatile` flag, atomics/CAS/`LongAdder`, `ReentrantLock.tryLock`, wait/notify mailbox, real deadlock detected via `ThreadMXBean`, lock ordering, immutable snapshot. |
| 41 | Executors, Futures and CompletableFuture | Verified | Pools, `invokeAll`, `ExecutionException`, timeout and cancel, thread factory and shutdown, scheduler, virtual-thread executor, `CompletableFuture` chaining, errors, `allOf`/`anyOf`/timeouts, `ThreadPoolExecutor` rejection. |
| 42 | Concurrent Collections and Synchronizers | Verified | `ConcurrentHashMap` `merge`/`computeIfAbsent`, `CopyOnWriteArrayList`, `BlockingQueue` producer-consumer, latch, barrier, semaphore, read-write lock, skip list, synchronized wrapper rule, `MiniPool` challenge. |

Total now 42 lessons. Timing-dependent samples print only facts that always hold (never raw timings or racy counts); the four lessons were verified three times in a row. The verifier caught two concept snippets that were not full programs. Lessons 39-42 are marked ADVANCED.

### Batch C5b detail (Level 4, part 2)

| # | Lesson | Status | Notes |
|---|---|---|---|
| 43 | The JVM - Architecture, Class Loading and Memory | Verified | Real `javap` bytecode, loader hierarchy (bootstrap/platform/app), lazy class init, static/instance init order, pass-by-value, StackOverflow and OOM (VM limit), `Class.forName`, shutdown hook. |
| 44 | Garbage Collection | Verified | Reachability and cycles via `WeakReference`, soft refs, `WeakHashMap`, `ReferenceQueue`, try-with-resources vs `Cleaner`, LRU cache fix for leaks, real heap OOM with `-Xmx16m`, GC MXBeans, real `-Xlog:gc` line. |
| 45 | Reflection and Annotations | Verified | Inspecting classes, invoke/get/set, `InvocationTargetException`, module encapsulation, records/enums/sealed via reflection, dynamic proxy, mini test runner, bean validator, repeatable and retention. |
| 46 | Design Patterns in Java | Verified | Singleton (enum, holder), factory, builder, adapter, decorator, strategy, observer, template method, command, sealed-type visitor, constructor DI, JDK pattern table. |

Total now 46 lessons. All four passed on the first verify run; GC lessons re-run twice for stability. JPMS was moved to C5c so the batch stays reviewable. Lessons 43-46 are ADVANCED.

### Batch C5c detail

| # | Lesson | Status | Notes |
|---|---|---|---|
| 47 | Modules and the Java Platform Module System | Verified | Real modular project transcripts: module-info, exports/requires, not-visible errors, `jar --describe-module`, `jlink`; `ModuleDescriptor` and `ModuleLayer` in-JVM |
| 48 | Packaging and Tooling | Verified | javac/jar/java, class path, manifest, `-jar`, `jdeps`, `--release`, `jshell`, JAR via `java.util.jar`, in-process compiler |
| 49 | Networking and the HTTP Client | Verified | `URI`, sockets, loopback `HttpServer` + `HttpClient` (GET/POST/timeouts/async) on port 0 |
| 50 | Performance, Profiling and Benchmarking | Verified | Operation counts instead of timings, allocation via `ThreadMXBean`, custom JFR event, JMH skeleton (not run) |

Total now 50 lessons. Lessons 47-50 are ADVANCED. Timing-sensitive samples print only comparisons with wide margins.

### Batch C6a detail

| # | Lesson | Status | Notes |
|---|---|---|---|
| 51 | Unit Testing with JUnit 5 | Verified | Real JUnit console runs: assertions, failure report, lifecycle, parameterized, `@Nested`/`@Disabled` |
| 52 | Mocking and Test Design with Mockito and AssertJ | Verified | Hand-written doubles, `when`/`verify`, captors, `InOrder`, `MockitoExtension`, AssertJ |
| 53 | Logging in Java | Verified | JUL and `System.Logger`, SLF4J (slf4j-simple), Logback with MDC, lazy messages |
| 54 | Build Tools - Maven and Gradle | Verified | Real Maven 3.9.9 and Gradle 9.1.0 runs on JDK 25 (transcripts), dependency conflict model in Java |

Total now 54 lessons. Samples that need libraries use the new `deps=` fence flag (jars are downloaded into the gitignored `.java-deps/`) and `junit` (run with the JUnit console launcher, timings and stack traces filtered out). Mockito needs 5.25+ for JDK 25 class files.

### Batch C6b detail

| # | Lesson | Status | Notes |
|---|---|---|---|
| 55 | JDBC and Relational Databases | Verified | H2 in memory: queries, SQL injection demo, transactions, batches and generated keys, repository over a `DataSource` |
| 56 | JPA and Hibernate | Verified | Hibernate 7.4 via the JPA 3.2 `PersistenceConfiguration`: lifecycle with SQL shown, persistence context, N+1 measured with statistics, JPQL, `LazyInitializationException` |
| 57 | Spring Core and Dependency Injection | Verified | Spring 7 container: `@Bean`, stereotypes, scopes and lifecycle, `@Primary`/`@Qualifier`, profiles, `@Value`, events, AOP proxies |
| 58 | Spring Boot and REST APIs | Verified | Boot 4.1: real server on a random port called with `HttpClient` (validation, `ProblemDetail`, Spring Data JPA), `@ConfigurationProperties`, MockMvc tests |

Total now 58 lessons. New dependency bundles `h2`, `hibernate`, `spring`, `boot`, `boottest` (the larger ones are resolved by a real Maven run, Maven itself is downloaded into `.java-deps/`). Samples whose `deps=` include Spring or Boot are compiled with `-parameters`.

### Batch C6c detail (Verified)

| # | Lesson | Notes |
|---|---|---|
| 59 | Microservices and Distributed Systems Basics | JDK-only: two services over `HttpServer` with timeout and fallback, retries with backoff and idempotency keys, circuit breaker with injected clock, orchestrated saga |
| 60 | Messaging, Containers and Deployment | In-memory broker (ack, redelivery, idempotent consumer, dead-letter queue), back pressure, outbox with H2, env config, probes, graceful shutdown. Docker, Compose and Kubernetes are unrun `text` fences (no Docker on the authoring machine) |
| 61 | Capstone 1: Library Management Console App | Full app run with `stdin=`, records, sealed `Outcome`, injected clock, JUnit tests |
| 62 | Capstone 2: Task Manager REST API | Real Maven project: `mvn clean package` green, 8 tests, jar run and curl transcript captured. Code in `text` fences, so verified by the real build, not the sample verifier |
| 63 | Capstone 3: Concurrent Order Processor | Forced check-then-act race, atomic inventory with `compute`, `CompletableFuture` pipeline on virtual threads with timeout and compensation, bulkhead, invariant-based JUnit stress test. Output prints only invariants and counts, re-run 3 times without flakiness |

Phase C is complete: 63 lessons.

## Phase D: Interview Prep Track: in progress

### Batch D1 (done): infrastructure and first question bank

* Schema: `InterviewQuestion` gained `frequency`, `kind`, `lessonPath`, `lessonTitle` (nullable, additive).
* Bank format: `content/interview/java/NN-category.md` (see `content/interview/README.md`), parser `scripts/lib/interview-bank.mjs`, tooling `npm run interview:check` and `npm run interview:seed`. The bank owns its categories and removes questions deleted from the files.
* UI: `/interview` has level, frequency and kind filters, tags on each question and a "Learn it" link to the lesson.
* Content: 51 questions in Java Core (14), Collections & Streams (12), Concurrency & JVM (12), Spring & Backend (13); 14 beginner, 28 intermediate, 9 advanced; each linked to a lesson. Answers contain no code (coding problems come in D2, where the verifier checks them).

### Batch D2 (done): verified coding problems

* Tooling: shared `scripts/lib/java-runner.mjs`; `npm run interview:verify` compiles and runs every ```java sample in the answers and compares the following ```output block (`no-run` for fragments).
* 20 problems in two categories: Arrays, Strings & Hashing (10: two sum, anagrams, palindrome, first unique char, longest unique substring, merge intervals, move zeroes, top-k, valid brackets, missing number) and Recursion, Trees & Concurrency (10: Fibonacci, reverse list, cycle detection, tree depth and BFS, validate BST, binary search, LRU cache, producer-consumer, odd-even threads, lazy singleton). Each has the idea, complexity, a verified solution, tips and follow-ups. Concurrency samples print only invariants and were re-run 4 times.
* Bank now: 71 questions (25 beginner, 37 intermediate, 9 advanced; 20 coding).

### Batch D3 (done): low-level and system design

* Low-Level Design (6, verified code with an injected clock where time matters): parking lot, token-bucket rate limiter, vending machine (state), single elevator (SCAN), notification system (strategy), URL shortener (Base62).
* System Design Basics (10, no code): approach, CAP, scaling databases, caching, load balancing, URL shortener at scale, REST API design, horizontal scaling, payments (idempotency, outbox, saga), monitoring.
* Bank now: 87 questions (27 beginner, 49 intermediate, 11 advanced; 55 very common).

### Batch D4 (done): behavioural guidance and cheat sheets, as lessons in the Java topic

| # | Lesson | Notes |
|---|---|---|
| 64 | Behavioural Interview Guide for Java Developers | STAR, story bank, worked answers, rubric view; no code |
| 65 | Cheat Sheet: Collections and Complexity | Big-O/ordering/null/thread-safety tables; 2 verified samples |
| 66 | Cheat Sheet: Streams and Functional Programming | Functional interfaces, operations, collectors; 2 verified samples |
| 67 | Cheat Sheet: Concurrency | Decision guide, tools, memory-model rules, problems; verified tour of tools and a forced deadlock with lock ordering |
| 68 | Cheat Sheet: Spring and JPA | Annotation tables, pitfalls; verified hand-written DI container (annotation tables are reference text) |
| 69 | Cheat Sheet: JVM Flags and Diagnostic Tools | Flags, tools, symptom-to-tool table; verified samples run with `jvm=` flags (heap limit, Serial GC) |

### Batch D5 (done): more questions and a review pass

* New categories: OOP & Modern Java (16), Exceptions, I/O & Testing (12), What Does This Print? (8 tricky-output questions, all verified), Advanced Deep Dives (8: double-checked locking, JIT, GC choice, ConcurrentHashMap, optimistic locking, proxies, class-loader leaks, scoped values and structured concurrency, distributed job scheduler).
* Review pass: unique questions enforced by the parser; every question links to a lesson; all 34 interview code samples re-verified twice; the level mix was too thin at the top, so the Advanced Deep Dives file was added (advanced 17, expert 3).
* **Final bank: 132 questions** (41 beginner, 71 intermediate, 17 advanced, 3 expert; 66 very common, 62 common, 4 rare; 80 concept, 20 coding, 19 design, 13 tricky). This is below the "about 150" estimate; quality and verification were preferred over count. Further questions can be added by dropping markdown into `content/interview/java/`.

Original plan notes:

Planned deliverables (each needs the user's go-ahead before starting):

* New `InterviewQuestion` columns: level, frequency, kind, linked lesson (needs `prisma db push`, additive).
* Question bank by topic with level and frequency tags, short model answers and a link to the lesson that teaches it (the lessons' Interview corners are the seed).
* Coding problems with verified solutions (same compile-and-run check), low-level design exercises, behavioural-question guidance.
* Cheat sheets (collections complexity, streams, concurrency, Spring annotations, JVM flags).


## Phase E: App features: done (E1 to E5)

The site is a static export with no accounts, so every feature stores its data in the browser (`localStorage`) and nothing leaves the device.

| Batch | Feature | Status |
|---|---|---|
| E1 | Progress tracking: "Mark as complete" on each lesson, check marks and progress bars on the topics pages, "Continue where you left off" and reset on the home page | Done (`lib/progress.ts`, `components/ProgressWidgets.tsx`) |
| E2 | Search across lessons and interview questions: `scripts/build-search-index.mjs` writes a gitignored `public/search-index.json` (about 1.1 MB, 376 KB gzipped, loaded only on `/search`) before dev and build; client-side AND matching with title, heading and body weighting, highlighted snippets, links straight to a lesson or to an interview question (`/interview/#q-id`). Code blocks are not indexed | Done |
| E3 | Java roadmap page `/roadmap`: 11 stages over the 69 lessons (stage ranges are defined in `app/roadmap/page.tsx`), per-stage and overall progress, hours left, a "Next lesson" button and the first unfinished stage open; linked from the header and home page | Done |
| E4 | Flashcards `/flashcards`: 489 cards (144 interview questions, 345 lesson-quiz questions) written to a gitignored `public/flashcards.json` by `scripts/build-search-index.mjs`; SM-2-style scheduler in `lib/srs.ts` (tested standalone), review state in the browser, decks by category or lesson, at most 10 new cards per session, keyboard shortcuts (space, 1 to 4) | Done |
| E5 | Highlighting and notes: select text in a lesson and press Highlight (painted with the CSS Custom Highlight API, so the lesson HTML is never modified; browsers without it still get notes), a notes box per lesson, a `/notes` page that lists, copies and deletes everything. Stored in the browser (`lib/notes.ts`, `components/Annotations.tsx`) | Done (not tested in a real browser) |

Notes for E1: progress is per browser and per device; storage keys are `studyhub:progress:v1`; blocked storage (private mode) degrades to "not saved". Not yet clicked through in a real browser by the author of the change: only server rendering, ESLint and `tsc` were checked.
