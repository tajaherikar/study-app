---
title: Logging in Java
description: Record what your application does in production with levels, parameterized messages, SLF4J and Logback, MDC context, and the habits that keep logs useful, fast and safe.
difficulty: INTERMEDIATE
estimatedTime: 75
order: 53
---

## Why this matters

When a program misbehaves in production you cannot attach a debugger, and `System.out.println` does not scale: no levels, no timestamps, no thread names, no way to switch it off, no routing to files or monitoring systems. **Logging** is how a running application tells you what it is doing and why it failed. Good logs shorten an outage from hours to minutes; bad logs (too many, too few, leaking passwords) cause the outage or the data breach. Every backend interview asks about log levels, SLF4J versus Logback and "what do you log, and what never?".

## Prerequisites

* [Exceptions](lesson:exceptions) and [Custom Exceptions and Error Handling](lesson:custom-exceptions-and-error-handling): logging errors with stack traces.
* [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces): lazy message suppliers.
* [Unit Testing with JUnit 5](lesson:unit-testing-with-junit-5) and [Packaging and Tooling](lesson:packaging-and-tooling): libraries on the class path.
* [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics): per-thread context.

## Concept: What a log line contains

A log event has a **timestamp**, a **level** (how serious), a **logger name** (usually the class), the **thread**, a **message** and optionally an **exception** and **context** (request id, user id). A logging **framework** turns events into text (or JSON) and sends them to **appenders** (console, rolling files, a log collector such as ELK, Loki or Datadog).

**Levels**, from most to least severe (names differ slightly between libraries):

| Level | Use it for |
|---|---|
| `ERROR` | the operation failed and needs attention (a request failed, data could not be saved) |
| `WARN` | something unexpected but handled (retry, deprecated use, fallback), may need attention if frequent |
| `INFO` | important business and lifecycle events (application started, order placed); readable in production |
| `DEBUG` | details for developers (inputs, branches, SQL); off in production by default |
| `TRACE` | extremely fine-grained flow; almost never on |

Each logger has a **threshold**: events below it are discarded cheaply.

## Concept: The Java logging landscape

Java has several logging libraries, and a classic source of confusion:

* **`java.util.logging` (JUL)**: built into the JDK, limited but dependency-free.
* **`System.Logger` (JDK 9+)**: a small facade in the JDK (`System.getLogger(name)`) that frameworks can plug into; by default it delegates to JUL.
* **Log4j 2** and **Logback**: full-featured frameworks (Logback is the default in Spring Boot).
* **SLF4J** (*Simple Logging Facade for Java*): a **facade**, an API that your code calls, with the real framework (Logback, Log4j 2, JUL, slf4j-simple) chosen at deployment through a *binding*. Libraries log through SLF4J so that applications decide where the output goes.

In application code, the normal choice is **SLF4J API + Logback** (or Log4j 2). Never log with `System.out` or `e.printStackTrace()` in real code.

## Code examples

### Logging with the JDK alone

```java title="java.util.logging and System.Logger"
import java.util.logging.Formatter;
import java.util.logging.Handler;
import java.util.logging.Level;
import java.util.logging.LogRecord;
import java.util.logging.Logger;
import java.util.logging.StreamHandler;

public class Main {
    static class PlainFormatter extends Formatter {
        @Override
        public String format(LogRecord record) {
            return record.getLevel() + " " + record.getLoggerName() + ": " + formatMessage(record) + "\n";
        }
    }

    public static void main(String[] args) {
        Logger app = Logger.getLogger("app");
        app.setUseParentHandlers(false);                                  // no default console output on stderr
        Handler handler = new StreamHandler(System.out, new PlainFormatter());
        handler.setLevel(Level.ALL);
        app.addHandler(handler);
        app.setLevel(Level.INFO);                                         // threshold

        app.info("server started");
        app.fine("this is below INFO and is dropped");
        app.log(Level.WARNING, "disk usage at {0}%", 91);
        app.log(Level.SEVERE, "cannot connect", new IllegalStateException("db down"));
        handler.flush();                                                  // StreamHandler buffers its output

        System.out.println("fine enabled? " + app.isLoggable(Level.FINE));

        // The child inherits the threshold of "app" and shares its handler
        Logger child = Logger.getLogger("app.orders");
        child.info("order placed");

        // System.Logger delegates to JUL by default, so the same handler sees it
        System.Logger system = System.getLogger("app.payments");
        system.log(System.Logger.Level.INFO, "payment {0} accepted", "P-17");

        handler.flush();
    }
}
```
```output
INFO app: server started
WARNING app: disk usage at 91%
SEVERE app: cannot connect
fine enabled? false
INFO app.orders: order placed
INFO app.payments: payment P-17 accepted
```
> Loggers form a hierarchy by dot-separated name, and a child inherits its parent's level and handlers, which is how you can switch on DEBUG for just com.example.orders. The formatter above does not print the exception, which a real one does. JUL's level names (SEVERE, WARNING, INFO, CONFIG, FINE, FINER, FINEST) differ from the common ERROR/WARN/DEBUG/TRACE, one reason why most projects use SLF4J instead.

### SLF4J: the facade you use in applications

```java title="Logging through SLF4J" deps="slf4j" jvm="-Dorg.slf4j.simpleLogger.logFile=System.out -Dorg.slf4j.simpleLogger.showDateTime=false -Dorg.slf4j.simpleLogger.showThreadName=false -Dorg.slf4j.simpleLogger.defaultLogLevel=debug"
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class Main {
    private static final Logger log = LoggerFactory.getLogger(Main.class);

    record Order(int id, String customer, double total) {
    }

    static void process(Order order) {
        log.info("Processing order {} for {}", order.id(), order.customer());   // {} placeholders
        log.debug("Order details: {}", order);
        try {
            if (order.total() <= 0) {
                throw new IllegalArgumentException("total must be positive: " + order.total());
            }
            log.info("Order {} accepted", order.id());
        } catch (IllegalArgumentException e) {
            log.warn("Order {} rejected: {}", order.id(), e.getMessage());
            log.debug("Rejection detail: {}", e.toString());
        }
    }

    public static void main(String[] args) {
        log.info("Starting with {} arguments", args.length);
        process(new Order(1, "Ann", 25.0));
        process(new Order(2, "Bob", 0));
        log.trace("not printed: trace is below debug");
        System.out.println("debug enabled: " + log.isDebugEnabled() + ", trace enabled: " + log.isTraceEnabled());
    }
}
```
```output
INFO Main - Starting with 0 arguments
INFO Main - Processing order 1 for Ann
DEBUG Main - Order details: Order[id=1, customer=Ann, total=25.0]
INFO Main - Order 1 accepted
INFO Main - Processing order 2 for Bob
DEBUG Main - Order details: Order[id=2, customer=Bob, total=0.0]
WARN Main - Order 2 rejected: total must be positive: 0.0
DEBUG Main - Rejection detail: java.lang.IllegalArgumentException: total must be positive: 0.0
debug enabled: true, trace enabled: false
```
> This sample runs against the small slf4j-simple binding, configured with system properties so that it prints to standard output without time stamps. The code itself only knows the SLF4J API; with Logback on the class path instead, nothing in it would change. The {} placeholders are filled in only if the level is enabled, so no string is built for disabled messages. When the last argument of a log call is a Throwable and has no placeholder, the framework prints its stack trace after the message; the sample avoids that so that the output does not contain line numbers.

### Messages cost something: lazy evaluation

```java title="Avoiding wasted work for disabled levels"
import java.util.logging.Level;
import java.util.logging.Logger;

public class Main {
    static int expensiveCalls = 0;

    static String expensiveDescription() {
        expensiveCalls++;
        return "details";
    }

    public static void main(String[] args) {
        Logger log = Logger.getLogger("demo");
        log.setUseParentHandlers(false);
        log.setLevel(Level.INFO);

        for (int i = 0; i < 1_000; i++) {
            log.fine("state: " + expensiveDescription());               // string is built although FINE is off
        }
        System.out.println("after eager concatenation: " + expensiveCalls);

        expensiveCalls = 0;
        for (int i = 0; i < 1_000; i++) {
            log.fine(() -> "state: " + expensiveDescription());         // supplier runs only if FINE is on
        }
        System.out.println("after supplier: " + expensiveCalls);

        expensiveCalls = 0;
        for (int i = 0; i < 1_000; i++) {
            if (log.isLoggable(Level.FINE)) {                            // explicit guard
                log.fine("state: " + expensiveDescription());
            }
        }
        System.out.println("after guard: " + expensiveCalls);
    }
}
```
```output
after eager concatenation: 1000
after supplier: 0
after guard: 0
```
> The arguments of a method are evaluated before the call, so concatenating in the argument builds the message even if the level discards it. In a hot loop that is a measurable cost, and calling an expensive method can even have side effects. Use placeholders (SLF4J's {}), a lambda supplier, or an explicit level check when computing the arguments is expensive. A plain variable as a placeholder argument costs nothing.

### Logback with context (MDC)

```java title="Pattern layout and MDC" deps="logback"
import ch.qos.logback.classic.LoggerContext;
import ch.qos.logback.classic.joran.JoranConfigurator;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;

public class Main {
    private static final Logger log = LoggerFactory.getLogger(Main.class);
    private static final Logger audit = LoggerFactory.getLogger("com.example.audit");

    // Normally this lives in src/main/resources/logback.xml; it is loaded from a string here to keep the sample in one file.
    static final String CONFIG = """
            <configuration>
              <appender name="STDOUT" class="ch.qos.logback.core.ConsoleAppender">
                <target>System.out</target>
                <encoder><pattern>%-5level %logger{0} [%X{requestId}] %msg%n%ex{0}</pattern></encoder>
              </appender>
              <logger name="com.example.audit" level="WARN"/>
              <root level="INFO"><appender-ref ref="STDOUT"/></root>
            </configuration>
            """;

    static void handleRequest(String requestId, String user) {
        MDC.put("requestId", requestId);                          // context for every line in this thread
        try {
            log.info("request from {}", user);
            audit.info("below WARN: dropped by the audit logger threshold");
            audit.warn("sensitive action by {}", user);
            log.error("request failed", new IllegalStateException("boom"));
        } finally {
            MDC.clear();                                          // always clean up: threads are reused
        }
    }

    public static void main(String[] args) throws Exception {
        LoggerContext context = (LoggerContext) LoggerFactory.getILoggerFactory();
        context.reset();
        JoranConfigurator configurator = new JoranConfigurator();
        configurator.setContext(context);
        configurator.doConfigure(new ByteArrayInputStream(CONFIG.getBytes(StandardCharsets.UTF_8)));

        handleRequest("req-1", "ann");
        log.info("outside a request");
    }
}
```
```output
INFO  Main [req-1] request from ann
WARN  audit [req-1] sensitive action by ann
ERROR Main [req-1] request failed
java.lang.IllegalStateException: boom
INFO  Main [] outside a request
```
> The pattern %X{requestId} prints a value from the MDC (Mapped Diagnostic Context), a thread-local map, so every line written while handling one request carries its id, which makes it possible to find all lines of one request in a busy log. Loggers can have their own levels: the audit logger only lets WARN and above through, while everything else uses the root level INFO. Logback prints the stack trace after the message automatically; %ex{0} in this pattern limits it to the exception line without any frames, and the default (without it) prints the complete trace.

## A typical Logback configuration

In a real project this file is `src/main/resources/logback.xml`. This one writes to the console and to a rolling file (a new file per day, 30 days kept) and silences a noisy library:

```text
<configuration>
  <property name="PATTERN" value="%d{yyyy-MM-dd HH:mm:ss.SSS} %-5level [%thread] %logger{36} - %msg%n"/>

  <appender name="CONSOLE" class="ch.qos.logback.core.ConsoleAppender">
    <encoder><pattern>${PATTERN}</pattern></encoder>
  </appender>

  <appender name="FILE" class="ch.qos.logback.core.rolling.RollingFileAppender">
    <file>logs/app.log</file>
    <rollingPolicy class="ch.qos.logback.core.rolling.TimeBasedRollingPolicy">
      <fileNamePattern>logs/app.%d{yyyy-MM-dd}.log</fileNamePattern>
      <maxHistory>30</maxHistory>
    </rollingPolicy>
    <encoder><pattern>${PATTERN}</pattern></encoder>
  </appender>

  <logger name="org.apache.http" level="WARN"/>          <!-- quiet a chatty library -->
  <logger name="com.example.orders" level="DEBUG"/>      <!-- more detail for one package -->

  <root level="INFO">
    <appender-ref ref="CONSOLE"/>
    <appender-ref ref="FILE"/>
  </root>
</configuration>
```

In containers and cloud platforms it is common to log to the **console only**, as one line per event (often **JSON**), and let the platform collect it. In Spring Boot the same settings are available as properties such as `logging.level.com.example.orders=DEBUG`.

## What to log, and what never to log

**Log:**
* application start and stop, configuration in effect (without secrets), version;
* business events at INFO (order placed, payment captured), with ids so they can be correlated;
* handled problems at WARN (retry number 2 of 3, fallback used), unhandled failures at ERROR **once**, with the stack trace;
* outgoing calls to other systems with duration and outcome.

**Never log:** passwords, tokens, API keys, full card numbers, personal data you are not allowed to keep (e-mail addresses, health data, national ids), or whole request bodies by default. Mask or leave them out; log files are copied around and kept for months. Beware of `toString()` of domain objects that contain secrets.

## Common mistakes and gotchas

**`System.out.println` and `e.printStackTrace()` in production code.** No level, no routing, often lost in containers. Use a logger and pass the exception as the last argument.

**Logging the exception message but not the exception.** `log.error("failed: " + e.getMessage())` loses the stack trace. Write `log.error("failed to save order {}", id, e)`.

**Log and rethrow.** Logging an exception and then throwing it makes every layer log it again: one failure appears ten times. Log at the place where you *handle* the error, not where you pass it on.

**Concatenation instead of placeholders.** `log.debug("user " + user)` builds the string even when DEBUG is off.

**Wrong levels.** Everything at ERROR (alert fatigue), or business-critical failures at DEBUG (invisible). A client sending bad input is usually WARN or INFO, not ERROR.

**Logging in tight loops** or per-item for millions of items: slow and floods the disk. Log a summary or sample.

**Logging secrets and personal data.** The most expensive mistake on this list.

**Forgetting `MDC.clear()`** in thread pools: the next request on that thread shows the previous request id. Also, MDC does not automatically follow work to other threads (executors, `CompletableFuture`); copy it explicitly.

**Several logging bindings on the class path.** SLF4J prints "multiple SLF4J providers" and picks one; exclude the extra dependencies. Library projects should depend only on the SLF4J **API**.

**Non-static loggers per instance** (`new` for every object) waste memory; use `private static final Logger log = LoggerFactory.getLogger(MyClass.class);`.

**Log4Shell lessons.** Log4j 2 versions before 2.17 contained a critical remote-code-execution vulnerability (CVE-2021-44228) through message lookups. Keep logging libraries up to date; they process attacker-controlled strings.

**Synchronous file logging on the hot path.** For very high volume use an asynchronous appender, and understand what is lost when the process crashes.

## Under the hood

**The facade pattern.** `LoggerFactory.getLogger(...)` looks up an SLF4J **provider** on the class path using the [`ServiceLoader`](lesson:modules-and-jpms) mechanism (`META-INF/services/org.slf4j.spi.SLF4JServiceProvider`) and asks it for a logger factory. If none is found, SLF4J falls back to a no-operation logger and prints a warning once. This is why libraries can log without choosing an implementation, and why the application's dependencies decide where logs go.

**What `log.info("x {}", a)` does.** First a cheap check whether INFO is enabled for this logger (Logback caches the effective level in each logger and updates it when the configuration changes). If not, the call returns at once. Otherwise the message and arguments become a logging event, the `{}` placeholders are substituted by a message formatter, the event goes through appender filters and an encoder that renders it according to the pattern, and the appender writes it. The varargs form `info(String, Object...)` allocates an array, which is why SLF4J has dedicated one- and two-argument overloads.

**Logger hierarchy and additivity.** Logger names form a tree (`com.example.orders` is a child of `com.example`, a child of the root logger). A logger without an explicit level inherits the nearest ancestor's level, and by default an event is passed up to the appenders of all ancestors (additivity), which is why a duplicated appender produces duplicated lines.

**MDC.** The MDC is a `ThreadLocal<Map<String, String>>` (see [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics)); the layout reads it when it formats the event. Because it is thread-local it does not follow tasks handed to other threads, and with virtual threads each thread has its own copy.

**Asynchronous appenders.** An `AsyncAppender` puts events on a bounded queue that another thread drains into the real appender, keeping slow disks off the request threads. When the queue is full it can block or drop events (configurable), and events still in the queue are lost if the JVM is killed.

**Structured logging.** Instead of text lines, each event is written as JSON with fields (`level`, `message`, `requestId`, `durationMs`), which log platforms can index and query, and which avoids fragile regular expressions over free text.

## Best practices

* Code against **SLF4J**; use **Logback** (or Log4j 2) in the application; one binding per application.
* One `private static final Logger` per class, named after the class.
* Use **parameterized messages** (`{}`), and a supplier or a guard when computing an argument is expensive.
* Choose levels deliberately: **ERROR** needs a human, **WARN** is suspicious but handled, **INFO** is the business story, **DEBUG** is for developers.
* **Log an exception once**, with the stack trace, where it is handled; add context (ids) in the message.
* Add **correlation ids** through the MDC and include them in the pattern, and forward them to downstream calls.
* **Never log secrets or personal data**; review what `toString` prints.
* Configure levels per package, not in code, so you can change them without a deployment; consider JSON output and rolling files or console-only in containers.
* Write messages that make sense on their own: *what happened, to which entity, with what outcome*.
* Remember that logs are not metrics or traces: count and time things with a metrics library (see the performance lesson), and use logs to explain individual events.

## Practice

**Exercise 1.** Rewrite so that it follows the best practices: `System.out.println("Error saving user " + user.getId() + ": " + e);`

:::solution
`log.error("Error saving user {}", user.getId(), e);` with a static SLF4J logger. It uses a level, a placeholder instead of concatenation, and passes the exception as the last argument so that the stack trace is kept.
:::

**Exercise 2.** A service method catches `SQLException`, logs it at ERROR, and throws a `RepositoryException`. The caller logs that at ERROR too, and so does the controller. What happens in the log, and what is the better convention?

:::solution
One failure shows up three times with three stack traces, which wastes space and makes counting errors impossible. Convention: **handle or log, not both**. Wrap and rethrow the exception (with the original as cause) in the lower layers without logging, and log it once at the boundary that finally handles it (for example a global exception handler), with the full chain of causes.
:::

**Exercise 3.** Using only `java.util.logging`, write a program that logs one message at each of SEVERE, WARNING, INFO and FINE to a handler on `System.out` whose threshold is `Level.ALL`, with the logger threshold at WARNING, and prints which levels appear.

:::solution
```java title="Logger threshold versus handler threshold"
import java.util.logging.Formatter;
import java.util.logging.Handler;
import java.util.logging.Level;
import java.util.logging.LogRecord;
import java.util.logging.Logger;
import java.util.logging.StreamHandler;

public class Main {
    public static void main(String[] args) {
        Logger log = Logger.getLogger("exercise");
        log.setUseParentHandlers(false);
        log.setLevel(Level.WARNING);

        Handler handler = new StreamHandler(System.out, new Formatter() {
            @Override
            public String format(LogRecord record) {
                return record.getLevel() + ": " + record.getMessage() + "\n";
            }
        });
        handler.setLevel(Level.ALL);
        log.addHandler(handler);

        log.severe("severe message");
        log.warning("warning message");
        log.info("info message");
        log.fine("fine message");
        handler.flush();
    }
}
```
```output
SEVERE: severe message
WARNING: warning message
```
The logger's threshold (WARNING) decides first; the handler's own threshold can only filter further, never let through more than the logger allows.
:::

**Exercise 4.** In a web application every log line of a request should show the user name. How do you do it without passing the name to every method that logs, and what must you not forget?

:::solution
Put it into the **MDC** at the start of the request (typically in a servlet filter or interceptor): `MDC.put("user", name)`, add `%X{user}` to the log pattern, and `MDC.clear()` in a `finally` block at the end, because server threads are reused. If the request hands work to other threads (an executor, `CompletableFuture`), copy the MDC map to those threads explicitly.
:::

**Mini-challenge: a request logger.** Using SLF4J with the simple binding, write a method `handle(String user, double amount)` that logs INFO on entry, WARN when the amount is negative (and returns), DEBUG with the details, and INFO on success, and call it with two users. Never log anything that would reveal a password argument you also receive.

:::solution
```java title="A small request handler" deps="slf4j" jvm="-Dorg.slf4j.simpleLogger.logFile=System.out -Dorg.slf4j.simpleLogger.showDateTime=false -Dorg.slf4j.simpleLogger.showThreadName=false -Dorg.slf4j.simpleLogger.defaultLogLevel=info"
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class Main {
    private static final Logger log = LoggerFactory.getLogger(Main.class);

    static boolean handle(String user, char[] password, double amount) {
        log.info("handling request from {}", user);                  // never the password
        log.debug("amount={}, password length={}", amount, password.length);
        if (amount < 0) {
            log.warn("rejected negative amount {} from {}", amount, user);
            return false;
        }
        log.info("request from {} succeeded", user);
        return true;
    }

    public static void main(String[] args) {
        handle("ann", "s3cret".toCharArray(), 12.5);
        handle("bob", "hunter2".toCharArray(), -3);
    }
}
```
```output
INFO Main - handling request from ann
INFO Main - request from ann succeeded
INFO Main - handling request from bob
WARN Main - rejected negative amount -3.0 from bob
```
The DEBUG line is not printed at the INFO threshold, but even when it is on, it only logs the length of the password, never its value.
:::

## Quick quiz

**1.** What is the difference between SLF4J and Logback?

:::answer
SLF4J is a facade (an API) that your code calls; Logback is an implementation (a framework with appenders, layouts and configuration) that SLF4J can delegate to. Libraries depend on the facade, applications choose the implementation.
:::

**2.** Why use `log.debug("user {}", user)` instead of `log.debug("user " + user)`?

:::answer
With placeholders the message is only built when DEBUG is enabled; the concatenation builds the string (and calls `toString`) every time, even if the message is discarded.
:::

**3.** How do you log an exception correctly?

:::answer
Pass it as the last argument: `log.error("could not save order {}", id, e)`. The framework then prints the message and the stack trace including the causes; `e.getMessage()` alone loses the trace.
:::

**4.** What is the MDC used for?

:::answer
To attach context (request id, user, tenant) to the current thread so that the log pattern can print it on every line, which lets you follow one request through a busy log. It is thread-local and must be cleared at the end of the request.
:::

**5.** Name three kinds of information that must never be written to logs.

:::answer
Passwords and other credentials, access tokens and API keys, and sensitive personal data (full card numbers, national ids, health data, and generally personal data without a legal need), including whole request bodies that may contain them.
:::

## Interview corner

* What are the log levels and when do you use each? (Very common.) *ERROR/WARN/INFO/DEBUG/TRACE with examples.*
* SLF4J versus Log4j versus Logback? (Very common.) *Facade versus implementations; Spring Boot defaults to Logback.*
* Why use parameterized logging? *Lazy formatting, performance; plus the lambda and guard alternatives.*
* How do you trace a request across services? (Senior.) *Correlation id in MDC and HTTP headers, distributed tracing (OpenTelemetry), structured logs.*
* What happens if you log and rethrow? *Duplicate entries; handle once.*
* How would you change the log level of a running production service? *Actuator `loggers` endpoint (Spring Boot), JMX, or a reloadable configuration file (`scan`).*
* What was Log4Shell? (Awareness question.) *A 2021 remote code execution vulnerability through Log4j 2 message lookups; update dependencies.*
* What is structured logging and why use it? *JSON events with fields, queryable in log platforms.*

## Summary

* Logging records what a running application does; use **levels** (ERROR, WARN, INFO, DEBUG, TRACE) and loggers named after classes, never `System.out`.
* **SLF4J** is the standard facade; **Logback** or **Log4j 2** are the implementations; the JDK offers `java.util.logging` and `System.Logger`.
* Use `{}` placeholders (or suppliers) so that disabled messages cost nothing, and pass the exception as the last argument.
* The **MDC** adds per-request context to every line; clear it afterwards.
* Configure outputs and levels per package in `logback.xml` or Spring Boot properties: console and rolling files, often JSON.
* Log an error once where it is handled, add ids for correlation, and **never log secrets or personal data**.

Next: [Build Tools - Maven and Gradle](lesson:build-tools-maven-and-gradle), which download libraries such as JUnit and SLF4J for you.

## References

* [SLF4J user manual](https://www.slf4j.org/manual.html)
* [Logback manual](https://logback.qos.ch/manual/index.html)
* [Apache Log4j 2 manual](https://logging.apache.org/log4j/2.x/manual/index.html)
* [Java SE 25 API: `java.util.logging`](https://docs.oracle.com/en/java/javase/25/docs/api/java.logging/java/util/logging/package-summary.html) and [`System.Logger`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/System.Logger.html)
* [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
