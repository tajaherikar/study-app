---
category: Exceptions, I/O & Testing
---

## What is try-with-resources, and what are suppressed exceptions?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: exceptions

`try (var in = Files.newBufferedReader(path)) { ... }` closes every resource that implements `AutoCloseable` automatically, in reverse order, even when an exception is thrown. If the body throws and `close()` also throws, the body's exception is the main one and the close exception is attached to it as a **suppressed** exception (`getSuppressed()`), instead of replacing it as happened with hand-written `finally` blocks. It is the right way to handle streams, connections and statements.

## Can `finally` override a `return` or swallow an exception?
level: INTERMEDIATE
frequency: COMMON
kind: TRICK
lesson: exceptions

Yes, and that is why you should not `return` or `throw` inside `finally`: a `return` there replaces the value (or the exception) from the `try` block, silently discarding a real failure. `finally` runs after the `try` return value has been computed but before the method returns, and only `System.exit`, a crashing JVM or an endless loop prevent it from running.

## How should you design custom exceptions and handle errors in a layered application?
level: INTERMEDIATE
frequency: COMMON
kind: DESIGN
lesson: custom-exceptions-and-error-handling

Create a small hierarchy that expresses *domain* failures (`TaskNotFoundException`, `IllegalTransitionException`), usually unchecked, carrying a useful message and the **cause** when wrapping. Catch at the layer that can act (retry, compensate, translate); translate low-level exceptions (`SQLException`) into domain ones at boundaries; never catch `Exception` just to hide it; log once, where it is handled, not at every layer; and convert to a consistent API error (HTTP status and body) in a single place such as `@RestControllerAdvice`.

## What is the difference between `Error` and `Exception`, and what is `Throwable`?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: exceptions

`Throwable` is the root of everything that can be thrown. `Exception` represents conditions an application may handle. `Error` represents serious problems of the JVM or environment (`OutOfMemoryError`, `StackOverflowError`, `NoClassDefFoundError`) that applications should not normally catch because recovery is unreliable. `RuntimeException` and `Error` are unchecked.

## What is the difference between byte streams and character streams, and why use NIO.2?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: files-io-and-nio2

Byte streams (`InputStream`/`OutputStream`) move raw bytes; character streams (`Reader`/`Writer`) decode and encode text with a **charset** (always specify UTF-8 explicitly in older APIs). NIO.2 (`java.nio.file`: `Path`, `Files`) replaced `java.io.File` with a clearer API: `Files.readString`, `Files.lines`, `Files.walk`, atomic moves, file attributes, symbolic links and proper exceptions. Always close streams (try-with-resources), and use `Files.lines` or `walk` inside a try-with-resources because they hold open handles.

## What is serialization and why is it considered risky?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: files-io-and-nio2

Java serialization turns an object graph into bytes (`Serializable`). Problems: it bypasses constructors and invariants, ties the byte format to class internals (`serialVersionUID`), and **deserialising untrusted data can execute attacker-chosen code paths** (a long history of vulnerabilities). Prefer explicit formats such as JSON or Protocol Buffers with validation, and if you must use Java serialization, apply deserialization filters (`ObjectInputFilter`).

## What is the difference between `LocalDate`, `LocalDateTime`, `ZonedDateTime` and `Instant`?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: dates-and-times

`LocalDate` is a date without time or zone, `LocalDateTime` a date and time without zone (a wall-clock reading, not a point in time), `ZonedDateTime` a date-time with a time zone and rules (daylight saving), `Instant` a point on the UTC timeline. Store and exchange **instants** (or UTC) and convert to a zone for display; use `Duration` for time-based and `Period` for date-based amounts; inject a `Clock` so that time-dependent code is testable. All `java.time` types are immutable and thread-safe, unlike `Date` and `SimpleDateFormat`.

## What makes a good unit test?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: unit-testing-with-junit-5

Fast, isolated, repeatable and self-checking, testing one behaviour with a name that states it (`rejectsPaymentWhenBalanceIsTooLow`). Structure: arrange, act, assert. Test behaviour through the public API rather than private details, include edge cases and failure paths, avoid dependencies on time, the network, random numbers and test order, and keep one logical assertion per test. Tests are the specification and the safety net for refactoring.

## What is the difference between a mock, a stub and a fake?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: mocking-and-test-design

A **stub** returns canned answers. A **mock** also records interactions so that the test can verify them (`verify(repo).save(task)`). A **fake** is a simple working implementation (an in-memory repository). Prefer fakes and stubs for state-based tests; verify interactions only when the call itself is the behaviour (sending an email). Over-mocking couples tests to implementation and makes refactoring painful.

## What is test-driven development and what are its trade-offs?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: unit-testing-with-junit-5

TDD cycles through red (write a failing test), green (make it pass in the simplest way) and refactor. It drives small designs with clear interfaces and leaves a regression suite. Trade-offs: slower start, tests can calcify a poor design, and it fits less well for exploratory work or UI. A pragmatic stance: use it where the logic is clear and valuable (domain rules, bug fixes: write the failing test first), not as dogma.

## How does logging differ from `System.out.println`, and what are log levels for?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: logging-in-java

A logging framework (SLF4J with Logback or Log4j 2) adds levels, timestamps, thread names, configurable destinations and formats (including JSON), per-package control and runtime changes, at low cost when a level is disabled. Levels: `ERROR` (needs action), `WARN` (unexpected but handled), `INFO` (business events), `DEBUG`/`TRACE` (diagnostics, off in production). Use parameterised messages (`log.info("order {} shipped", id)`), never log secrets or personal data, log an exception with its stack trace once, and add a correlation id for requests.

## What is the difference between Maven and Gradle, and what is a dependency scope?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: build-tools-maven-and-gradle

Maven is declarative (XML `pom.xml`, a fixed lifecycle: validate, compile, test, package, verify, install, deploy) and convention-driven. Gradle uses a Groovy or Kotlin DSL with a task graph, incremental builds and caching, and is more flexible and often faster. Both resolve dependencies (and their transitive dependencies) from repositories such as Maven Central. Scopes/configurations control visibility: compile-time vs runtime vs test (`test`, `testImplementation`), `provided`/`compileOnly` for things the container supplies. Use a BOM or dependency management to keep versions aligned.
