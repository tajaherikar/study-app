---
title: Custom Exceptions and Robust Error Handling
description: Design your own exception types, chain causes so no information is lost, release resources reliably with try-with-resources, and apply the habits that make error handling clear and debuggable.
difficulty: INTERMEDIATE
estimatedTime: 80
order: 25
---

## Why this matters

The built-in exceptions describe technical failures ("index out of bounds"). Your application has its own failures ("insufficient funds", "order already shipped"), and callers need to tell them apart and react to them. Custom exceptions give those failures names, data and a place in the hierarchy. Equally important is how you handle them: keeping the original cause when you translate an error, closing files and connections even when something fails, and not losing information along the way. These habits separate code that is easy to debug at 3 a.m. from code that is not.

## Prerequisites

* [Exceptions](lesson:exceptions): try, catch, finally, checked and unchecked, and the hierarchy.
* [Inheritance](lesson:inheritance): a custom exception is a subclass.
* [Encapsulation and Immutability](lesson:encapsulation-and-immutability): exceptions should carry final, read-only data.

## Concept: Writing a custom exception

A custom exception is a class that extends `Exception` (checked) or `RuntimeException` (unchecked). Typically you provide constructors taking a message, and a message plus a cause, and sometimes extra fields that describe the failure.

```java no-run
class InsufficientFundsException extends Exception {          // checked
    InsufficientFundsException(String message) {
        super(message);
    }
}
```

Choose the base class by who is responsible for the failure:

* **Checked**: the caller can realistically recover (ask for another amount, try another server), and you want the compiler to make sure they think about it.
* **Unchecked**: the failure is a bug or a violated precondition, or a checked exception would force noise through many layers (this is the default choice in many modern code bases).

Name the class after the problem, end it with `Exception`, and make it specific enough that a caller can catch it without catching unrelated things.

## Concept: Exception chaining and the cause

When a low-level failure must be reported as a higher-level one (an `SQLException` becomes a `RepositoryException`), keep the original as the **cause**:

```java no-run
throw new ConfigException("cannot read port", originalException);
```

The cause appears in the stack trace under `Caused by:` and is available through `getCause()`. A chain of causes shows the whole story: what the application tried and what actually failed underneath. Never throw away the cause.

## Concept: try-with-resources

Resources such as files, sockets and database connections must be **closed**, even when something goes wrong. The old way is a `try`/`finally` with a nested `try` in the `finally`, which is long and easy to get wrong. **Try-with-resources** (Java 7) does it for you:

```java no-run
try (Reader in = open(); Writer out = create()) {
    // use in and out
}                                     // closed automatically, in reverse order, even on exceptions
```

Any class that implements `AutoCloseable` (or its sub-interface `Closeable`) can be used. The resources are closed in the **reverse** order of their declaration. If the body throws and `close()` also throws, the exception from the body is the one that propagates, and the one from `close()` is attached to it as a **suppressed** exception (`getSuppressed()`). Since Java 9 you can also use an existing effectively final variable: `try (in) { ... }`.

## Concept: Choosing which exception to throw

| Situation | Typical exception |
|---|---|
| A method argument is invalid | `IllegalArgumentException` |
| An argument is `null` where it must not be | `NullPointerException` (via `Objects.requireNonNull`) |
| The object is in the wrong state for this call | `IllegalStateException` |
| An operation is not supported (read-only collection) | `UnsupportedOperationException` |
| An index or position is out of range | `IndexOutOfBoundsException` |
| An external resource failed (file, network) | `IOException` (checked), or your own wrapper |
| A business rule is violated | A custom exception |

## Code examples

### A custom unchecked exception with data

```java title="Exceptions can carry information"
class InsufficientFundsException extends RuntimeException {
    private final long shortfallCents;

    InsufficientFundsException(long shortfallCents) {
        super("short by " + shortfallCents + " cents");
        this.shortfallCents = shortfallCents;
    }

    long shortfallCents() {
        return shortfallCents;
    }
}

class Account {
    private long balanceCents;

    Account(long balanceCents) {
        this.balanceCents = balanceCents;
    }

    void withdraw(long cents) {
        if (cents > balanceCents) {
            throw new InsufficientFundsException(cents - balanceCents);
        }
        balanceCents -= cents;
    }

    long balance() {
        return balanceCents;
    }
}

public class Main {
    public static void main(String[] args) {
        Account account = new Account(1000);
        account.withdraw(300);
        try {
            account.withdraw(900);
        } catch (InsufficientFundsException e) {
            System.out.println(e.getMessage());
            System.out.println("top up at least " + e.shortfallCents());
        }
        System.out.println(account.balance());
    }
}
```
```output
short by 200 cents
top up at least 200
700
```
> The exception has a name that says what went wrong and a field the caller can use to react (offer to top up the missing amount) without parsing the message text. Note that the failed withdrawal left the balance unchanged: check first, change state afterwards, so a failure leaves the object consistent.

### A custom checked exception

```java title="A checked exception forces a decision"
class InvalidEmailException extends Exception {
    InvalidEmailException(String message) {
        super(message);
    }
}

public class Main {
    static String validate(String email) throws InvalidEmailException {
        if (email == null || !email.contains("@")) {
            throw new InvalidEmailException("not an email address: " + email);
        }
        return email.toLowerCase();
    }

    public static void main(String[] args) {
        for (String input : new String[] {"Ada@Example.org", "nobody"}) {
            try {
                System.out.println("valid: " + validate(input));
            } catch (InvalidEmailException e) {
                System.out.println("invalid: " + e.getMessage());
            }
        }
    }
}
```
```output
valid: ada@example.org
invalid: not an email address: nobody
```
> Because InvalidEmailException is checked, validate must declare it, and every caller must catch it or declare it again. That is a good fit for input from a user, where invalid values are expected and the caller can ask again. For a bug, such as passing null by mistake, an unchecked exception is a better fit.

### Chaining the cause

```java title="Translating an exception without losing the cause"
class ConfigException extends Exception {
    ConfigException(String message, Throwable cause) {
        super(message, cause);
    }
}

public class Main {
    static int readPort(String text) throws ConfigException {
        try {
            return Integer.parseInt(text);
        } catch (NumberFormatException e) {
            throw new ConfigException("invalid port setting", e);
        }
    }

    public static void main(String[] args) {
        try {
            readPort("80a");
        } catch (ConfigException e) {
            Throwable current = e;
            while (current != null) {
                System.out.println(current.getClass().getSimpleName() + ": " + current.getMessage());
                current = current.getCause();
            }
        }
    }
}
```
```output
ConfigException: invalid port setting
NumberFormatException: For input string: "80a"
```
> The caller sees an exception in the vocabulary of the application (ConfigException) but can still find the real reason by following getCause(). A printed stack trace shows the same chain with Caused by lines. If you translate an exception without passing the cause, that information is gone for good.

### Closing resources automatically

```java title="Closing in reverse order"
class Resource implements AutoCloseable {
    private final String name;

    Resource(String name) {
        this.name = name;
        System.out.println("open " + name);
    }

    void use() {
        System.out.println("use " + name);
    }

    @Override
    public void close() {
        System.out.println("close " + name);
    }
}

public class Main {
    public static void main(String[] args) {
        try (Resource a = new Resource("A"); Resource b = new Resource("B")) {
            a.use();
            b.use();
            throw new IllegalStateException("failure in body");
        } catch (IllegalStateException e) {
            System.out.println("caught: " + e.getMessage());
        } finally {
            System.out.println("finally");
        }
    }
}
```
```output
open A
open B
use A
use B
close B
close A
caught: failure in body
finally
```
> Both resources were closed, last opened first, before the catch block ran, even though the body threw. Opening and closing follow the same discipline as stack frames. Compare with writing the nested try/finally yourself: three more levels of braces, and a bug if the second open fails.

### Suppressed exceptions

```java title="When close() fails too"
class Noisy implements AutoCloseable {
    private final String name;

    Noisy(String name) {
        this.name = name;
    }

    @Override
    public void close() {
        throw new IllegalStateException("close failed: " + name);
    }
}

public class Main {
    public static void main(String[] args) {
        try (Noisy first = new Noisy("first"); Noisy second = new Noisy("second")) {
            throw new RuntimeException("body failed");
        } catch (RuntimeException e) {
            System.out.println("main: " + e.getMessage());
            for (Throwable suppressed : e.getSuppressed()) {
                System.out.println("suppressed: " + suppressed.getMessage());
            }
        }
    }
}
```
```output
main: body failed
suppressed: close failed: second
suppressed: close failed: first
```
> The primary exception is the one from the body, which is almost always the one you want to see. The failures from closing are attached to it instead of replacing it. With the old try/finally style, the exception from close() would have replaced the original and the real cause would be lost.

### The old try/finally trap

```java title="finally can hide the original exception"
public class Main {
    static void work() {
        try {
            throw new IllegalStateException("the real problem");
        } finally {
            throw new IllegalArgumentException("a problem while cleaning up");
        }
    }

    public static void main(String[] args) {
        try {
            work();
        } catch (RuntimeException e) {
            System.out.println(e.getMessage());
            System.out.println(e.getSuppressed().length);
        }
    }
}
```
```output
a problem while cleaning up
0
```
> The exception from finally replaced the exception from the try block, and nothing records that the first one ever happened. The person debugging sees only the cleanup failure. This is a main reason to prefer try-with-resources.

### Choosing built-in exceptions for preconditions

```java title="Fail fast with the right type"
import java.util.Objects;

class Door {
    private boolean open = false;
    private int angle = 0;

    void open() {
        if (open) {
            throw new IllegalStateException("door is already open");
        }
        open = true;
    }

    void setAngle(int degrees) {
        if (degrees < 0 || degrees > 90) {
            throw new IllegalArgumentException("angle must be 0..90 but was " + degrees);
        }
        angle = degrees;
    }

    void paint(String colour) {
        Objects.requireNonNull(colour, "colour must not be null");
    }

    int angle() {
        return angle;
    }
}

public class Main {
    public static void main(String[] args) {
        Door door = new Door();
        door.open();
        try {
            door.open();
        } catch (IllegalStateException e) {
            System.out.println(e.getMessage());
        }
        try {
            door.setAngle(120);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
        try {
            door.paint(null);
        } catch (NullPointerException e) {
            System.out.println(e.getMessage());
        }
        System.out.println(door.angle());
    }
}
```
```output
door is already open
angle must be 0..90 but was 120
colour must not be null
0
```
> Each failed precondition is reported immediately, at the place where the mistake was made, with a message containing the bad value. The wrong-argument cases are IllegalArgumentException; the wrong-state case is IllegalStateException. Checking arguments at the start of a method (fail fast) is much easier to debug than a strange error many calls later.

### Exceptions in other threads

```java title="An uncaught exception handler"
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            throw new IllegalStateException("boom in worker");
        }, "worker-1");

        worker.setUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
            @Override
            public void uncaughtException(Thread thread, Throwable error) {
                System.out.println(thread.getName() + " died: " + error.getMessage());
            }
        });

        worker.start();
        worker.join();
        System.out.println("main continues");
    }
}
```
```output
worker-1 died: boom in worker
main continues
```
> An exception that escapes a thread's run method ends that thread only, and the rest of the program carries on, so it is easy to miss. A handler is the place to log such failures. (Threads are covered in the concurrency lessons; this shows why error handling must consider every thread.)

## Common mistakes and gotchas

**Losing the cause.** `catch (IOException e) { throw new AppException("failed"); }` discards the original. Always pass `e` as the cause.

**Logging and rethrowing at every layer.** The same stack trace appears five times in the log. Either handle (and log) in one place, or rethrow without logging.

**Creating a hierarchy of dozens of exception classes** that nobody catches separately. Create a custom exception when callers will react to it differently, or when it carries data. Otherwise use the standard types with a good message.

**Making every custom exception checked.** Checked exceptions spread through every method signature and break with lambdas. Use checked exceptions only for failures the caller can reasonably recover from.

**Putting logic in constructors of exceptions** or doing slow work there. Exceptions can be created in the middle of a failing system.

**Mutable exception data.** Make fields `final`.

**Catching an exception to return `null`.** The caller then fails with a `NullPointerException` far from the cause. Prefer propagating the exception, returning a result type, or using a default only if it is meaningful.

**Closing resources manually in `finally`** when try-with-resources is available.

**Forgetting that `close()` may throw** (for `AutoCloseable` it declares `throws Exception`). Narrow the `throws` in your implementation (as in the examples) so callers need not handle `Exception`.

**Using exceptions for validation of expected input in hot paths.** For frequent failures (parsing user input), check first or return a result.

**Printing the message only.** `System.out.println(e.getMessage())` loses the class and the stack. Log the exception itself so the trace and causes are kept (`logger.error("...", e)`).

**Overlooking suppressed exceptions** when you build your own cleanup logic with `finally`.

**Serialization warnings for exception classes.** Exceptions implement `Serializable`; the compiler may warn about a missing `serialVersionUID` with `-Xlint:serial`. For application exceptions that are never serialized, it is usually safe to ignore, or add `private static final long serialVersionUID = 1L;`.

## Under the hood

**What the constructors do.** `new MyException("msg", cause)` calls the `Throwable` constructor, which stores the message and the cause and calls `fillInStackTrace()`. If you do not need the trace (for example, an exception used for control flow in a parser), a protected `Throwable` constructor takes a `writableStackTrace` flag to skip it, but such tricks make debugging hard and are rarely justified.

**How try-with-resources is compiled.** The compiler rewrites it into nested `try`/`catch`/`finally` logic roughly like this:

```text
try (R r = open()) { body }

R r = open();
Throwable primary = null;
try {
    body
} catch (Throwable t) {
    primary = t;
    throw t;
} finally {
    if (r != null) {
        if (primary != null) {
            try { r.close(); } catch (Throwable s) { primary.addSuppressed(s); }
        } else {
            r.close();
        }
    }
}
```

That is the logic you would otherwise write by hand, with its subtle cases (the resource is `null`, `close` throws, the body throws, both throw) handled in one place. Resources are closed before the `catch` and `finally` clauses of the same statement run.

**The cause chain is a linked list.** Each `Throwable` has a `cause` field, and `getCause()` walks it. The default `printStackTrace` prints each exception in the chain with `Caused by:` and uses `... n more` to avoid repeating frames that two exceptions share.

**Suppressed exceptions** are stored in a list on the primary exception (`getSuppressed()`, `addSuppressed()`), which the stack-trace printer shows as `Suppressed:` sections.

**Exceptions and the JIT.** Custom exceptions behave like any other exception for HotSpot. The cost of creating one is dominated by `fillInStackTrace`, so a custom exception thrown in a tight loop is slow regardless of how simple the class is.

## Best practices

* Create a custom exception when callers need to **react differently** or you want to carry **data**; otherwise reuse standard exceptions with informative messages.
* Offer at least the constructors `(String message)` and `(String message, Throwable cause)`.
* **Always chain the cause** when translating exceptions.
* Use **try-with-resources** for everything that is `AutoCloseable`.
* Validate arguments and state **early**, and report the offending value in the message.
* Choose the standard type that fits: `IllegalArgumentException`, `IllegalStateException`, `UnsupportedOperationException`, `NullPointerException` via `Objects.requireNonNull`.
* Keep objects consistent: check preconditions before modifying state, so a failure leaves nothing half-done.
* **Handle exceptions at the layer that can do something about them**, translate at module boundaries, and log once.
* Use unchecked exceptions by default for application errors; use checked exceptions deliberately.
* Document the exceptions a method may throw with `@throws` in its Javadoc.
* Make exception fields `final`, and keep exception classes small and simple.
* Never swallow an exception. If you truly mean to ignore one, say why in a comment.

## Practice

**Exercise 1.** Predict the output, in particular the order of the lines.

```java
class Res implements AutoCloseable {
    private final String name;

    Res(String name) {
        this.name = name;
        System.out.println("open " + name);
    }

    @Override
    public void close() {
        System.out.println("close " + name);
    }
}

public class Main {
    public static void main(String[] args) {
        try (Res a = new Res("a"); Res b = new Res("b")) {
            System.out.println("body");
        }
        System.out.println("after");
    }
}
```

:::solution
It prints `open a`, `open b`, `body`, `close b`, `close a`, `after`. Resources are opened in declaration order and closed in the opposite order, and closing happens when the `try` block ends, before the statement after it.

```java
class Res implements AutoCloseable {
    private final String name;

    Res(String name) {
        this.name = name;
        System.out.println("open " + name);
    }

    @Override
    public void close() {
        System.out.println("close " + name);
    }
}

public class Main {
    public static void main(String[] args) {
        try (Res a = new Res("a"); Res b = new Res("b")) {
            System.out.println("body");
        }
        System.out.println("after");
    }
}
```
```output
open a
open b
body
close b
close a
after
```
:::

**Exercise 2.** Write a checked exception `AccountNotFoundException` (message includes the id) and a method `static long balanceOf(Map<String, Long> accounts, String id) throws AccountNotFoundException`. Print the balance for `"ada"` and the error for `"nobody"`.

:::hint
Use `accounts.get(id)`; it returns `null` when the key is missing. Build the map with `Map.of("ada", 500L)`.
:::

:::solution
```java
import java.util.Map;

class AccountNotFoundException extends Exception {
    AccountNotFoundException(String id) {
        super("no account with id " + id);
    }
}

public class Main {
    static long balanceOf(Map<String, Long> accounts, String id) throws AccountNotFoundException {
        Long balance = accounts.get(id);
        if (balance == null) {
            throw new AccountNotFoundException(id);
        }
        return balance;
    }

    public static void main(String[] args) {
        Map<String, Long> accounts = Map.of("ada", 500L);
        for (String id : new String[] {"ada", "nobody"}) {
            try {
                System.out.println(id + ": " + balanceOf(accounts, id));
            } catch (AccountNotFoundException e) {
                System.out.println("error: " + e.getMessage());
            }
        }
    }
}
```
```output
ada: 500
error: no account with id nobody
```
A missing account is a situation the caller can handle (create it, ask again), which is a reasonable use of a checked exception.
:::

**Exercise 3.** Write `static int loadPort(String text)` that parses a port, and on `NumberFormatException` throws `IllegalStateException("bad port configuration", e)`. In `main`, print the exception message and the message of its cause.

:::solution
```java
public class Main {
    static int loadPort(String text) {
        try {
            return Integer.parseInt(text);
        } catch (NumberFormatException e) {
            throw new IllegalStateException("bad port configuration", e);
        }
    }

    public static void main(String[] args) {
        try {
            loadPort("eighty");
        } catch (IllegalStateException e) {
            System.out.println(e.getMessage());
            System.out.println(e.getCause().getMessage());
        }
    }
}
```
```output
bad port configuration
For input string: "eighty"
```
`IllegalStateException` has a constructor taking a message and a cause, like most standard exceptions. The cause keeps the offending text available for diagnosis.
:::

**Exercise 4.** The method below hides every problem. Predict what it prints and explain why that is a poor design, then rewrite it so the problem is visible to the caller while still printing `done`.

```java
public class Main {
    static int parse(String text) {
        try {
            return Integer.parseInt(text);
        } catch (Exception e) {
        }
        return 0;
    }

    public static void main(String[] args) {
        int port = parse("eighty");
        System.out.println("port " + port);
        System.out.println("done");
    }
}
```

:::solution
It prints `port 0` and `done`. The failure is swallowed and replaced by a plausible-looking value (0), so the program continues with a wrong port and nobody learns why connections fail later. A better design lets the exception propagate (or translates it with the cause), and the caller decides what to do:

```java
public class Main {
    static int parse(String text) {
        return Integer.parseInt(text);
    }

    public static void main(String[] args) {
        try {
            int port = parse("eighty");
            System.out.println("port " + port);
        } catch (NumberFormatException e) {
            System.out.println("invalid port: " + e.getMessage());
        }
        System.out.println("done");
    }
}
```
```output
invalid port: For input string: "eighty"
done
```
Now the problem is reported where it can be handled meaningfully. If a default really is acceptable, say so in the code (`return DEFAULT_PORT`) and log that the fallback was used.
:::

**Exercise 5.** Pick the best standard exception for each situation, and show them in one program: (a) `setAge(-3)` on a `Person`; (b) calling `start()` on an engine that is already running; (c) calling `add` on a list created with `List.of`; (d) passing `null` as a name. Print the exception class name and message for each.

:::solution
(a) `IllegalArgumentException`, (b) `IllegalStateException`, (c) `UnsupportedOperationException`, (d) `NullPointerException` (through `Objects.requireNonNull`).

```java
import java.util.List;
import java.util.Objects;

class Person {
    private int age;
    private String name = "unknown";

    void setAge(int age) {
        if (age < 0) {
            throw new IllegalArgumentException("age must not be negative: " + age);
        }
        this.age = age;
    }

    void setName(String name) {
        this.name = Objects.requireNonNull(name, "name must not be null");
    }

    int age() {
        return age;
    }
}

class Engine {
    private boolean running = false;

    void start() {
        if (running) {
            throw new IllegalStateException("engine is already running");
        }
        running = true;
    }
}

public class Main {
    static void show(Runnable action) {
        try {
            action.run();
        } catch (RuntimeException e) {
            System.out.println(e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    public static void main(String[] args) {
        Person person = new Person();
        Engine engine = new Engine();
        engine.start();

        show(() -> person.setAge(-3));
        show(() -> engine.start());
        show(() -> List.of(1, 2).add(3));
        show(() -> person.setName(null));
    }
}
```
```output
IllegalArgumentException: age must not be negative: -3
IllegalStateException: engine is already running
UnsupportedOperationException: null
NullPointerException: name must not be null
```
The first and last problems are caused by the *argument*, the second by the *state of the object*, and the third by the *kind* of object. The built-in `List.of(...).add` throws with no message, which is a reminder to write one in your own code.
:::

**Mini-challenge: an atomic transfer.** Write custom checked exceptions `InsufficientFundsException` (with the shortfall in the message) and `UnknownAccountException`. Write `static void transfer(Map<String, Long> balances, String from, String to, long amount)` that throws them as appropriate, and that **changes nothing** if it fails (check everything first, then update both balances). Start with a mutable `HashMap` of `ada=500` and `linus=100`. Try transferring 200 from ada to linus, then 1000 from linus to ada, then 10 from ada to `grace`. After each attempt print the outcome, and finally print the two balances.

:::hint
Look up both balances first and throw `UnknownAccountException` if either is `null`. Check `amount > fromBalance` next. Only then call `put` twice. Use a `TreeMap` or print by looking up each name so the order is predictable.
:::

:::solution
```java
import java.util.HashMap;
import java.util.Map;

class InsufficientFundsException extends Exception {
    InsufficientFundsException(long shortfall) {
        super("short by " + shortfall);
    }
}

class UnknownAccountException extends Exception {
    UnknownAccountException(String id) {
        super("unknown account: " + id);
    }
}

public class Main {
    static void transfer(Map<String, Long> balances, String from, String to, long amount)
            throws InsufficientFundsException, UnknownAccountException {
        Long fromBalance = balances.get(from);
        Long toBalance = balances.get(to);
        if (fromBalance == null) {
            throw new UnknownAccountException(from);
        }
        if (toBalance == null) {
            throw new UnknownAccountException(to);
        }
        if (amount > fromBalance) {
            throw new InsufficientFundsException(amount - fromBalance);
        }
        balances.put(from, fromBalance - amount);
        balances.put(to, toBalance + amount);
    }

    static void attempt(Map<String, Long> balances, String from, String to, long amount) {
        try {
            transfer(balances, from, to, amount);
            System.out.println("transferred " + amount + " from " + from + " to " + to);
        } catch (InsufficientFundsException | UnknownAccountException e) {
            System.out.println("failed: " + e.getMessage());
        }
    }

    public static void main(String[] args) {
        Map<String, Long> balances = new HashMap<>();
        balances.put("ada", 500L);
        balances.put("linus", 100L);

        attempt(balances, "ada", "linus", 200);
        attempt(balances, "linus", "ada", 1000);
        attempt(balances, "ada", "grace", 10);

        System.out.println("ada=" + balances.get("ada") + " linus=" + balances.get("linus"));
    }
}
```
```output
transferred 200 from ada to linus
failed: short by 700
failed: unknown account: grace
ada=300 linus=300
```
All validation happens before the first `put`, so a failed transfer leaves both balances untouched: this is a simple form of **failure atomicity**. (In a real system with concurrent users, the check and the update would also have to be protected against interleaving, which is what transactions and the concurrency lessons are for.) The multi-catch is fine here because both exceptions are handled the same way and neither is a subclass of the other.
:::

## Quick quiz

**1.** How do you preserve the original exception when you throw a new one?

:::answer
Pass it as the cause: `throw new AppException("message", e);` (or call `initCause`). It is then available from `getCause()` and printed as `Caused by:` in the stack trace.
:::

**2.** In what order does try-with-resources close multiple resources?

:::answer
In reverse order of declaration (last opened, first closed), automatically, before any `catch` or `finally` of the same statement runs.
:::

**3.** What is a suppressed exception?

:::answer
An exception thrown while closing a resource that could not be reported because the body had already thrown. It is attached to the primary exception (see `getSuppressed()`) instead of replacing it.
:::

**4.** When should a custom exception be checked, and when unchecked?

:::answer
Checked when callers can reasonably recover and you want the compiler to make them consider it (user input, external services). Unchecked for programming errors, violated preconditions, and failures that most callers cannot handle usefully.
:::

**5.** Which exception fits "this method was called in the wrong object state"?

:::answer
`IllegalStateException`. For a bad argument value use `IllegalArgumentException`.
:::

## Interview corner

* How do you create a custom exception? Checked or unchecked? (Fresher to mid, very common.) *Extend `Exception` or `RuntimeException`; constructors with message and cause; extra fields.*
* What is exception chaining and why is it important? *`cause`, `getCause()`, `Caused by:`; never lose the root cause.*
* What is try-with-resources? What interface must the resource implement? *`AutoCloseable`; reverse-order closing; suppressed exceptions; Java 7, with the Java 9 improvement for effectively final variables.*
* What happens if both the `try` body and `close()` throw? (Common.) *Body's exception propagates; the other is suppressed.*
* What are suppressed exceptions? *`addSuppressed`, `getSuppressed`.*
* How would you handle exceptions in a layered application (controller, service, repository)? (Mid to senior.) *Translate at boundaries, keep causes, log once, map to user-facing errors at the top.*
* `IllegalArgumentException` versus `IllegalStateException` versus `UnsupportedOperationException`. *Argument, state, capability.*
* Should you catch `Exception` in `main`? Where should a catch-all go? *At the top of a thread, request or job, to log and keep the process healthy.*
* What does failure atomicity mean, and how do you achieve it? *Validate before mutating; or work on a copy and swap.*
* What are the downsides of checked exceptions? *Signature pollution, lambdas, leaking implementation details; wrapping.*
* How do you handle an exception thrown inside a thread? *Uncaught exception handler, `Future.get`, executor frameworks.*

## Summary

* A custom exception extends `Exception` (checked) or `RuntimeException` (unchecked), has message and cause constructors, and may carry data in `final` fields.
* Translate low-level exceptions into the language of your application, but always **keep the cause**.
* Use **try-with-resources** for anything `AutoCloseable`: closing is automatic, in reverse order, and failures from `close` become **suppressed** exceptions instead of masking the original.
* Fail fast with the right standard exception and an informative message that includes the offending value.
* Check before you change state so failures leave objects consistent.
* Do not swallow, over-catch, log at every layer, or build large exception hierarchies nobody needs.

Next: [Generics](lesson:generics).

## References

* [Java SE 25 API: `java.lang.Throwable` (cause, suppressed)](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Throwable.html) and [`java.lang.AutoCloseable`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/AutoCloseable.html)
* [Java Language Specification, SE 25: 14.20.3 try-with-resources](https://docs.oracle.com/javase/specs/jls/se25/html/jls-14.html#jls-14.20.3)
* [Oracle Java tutorial: The try-with-resources Statement](https://docs.oracle.com/javase/tutorial/essential/exceptions/tryResourceClose.html) and [Chained Exceptions](https://docs.oracle.com/javase/tutorial/essential/exceptions/chained.html)
* [Java SE 25 API: `java.lang.Thread.UncaughtExceptionHandler`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.UncaughtExceptionHandler.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 9 and 69 to 77 (book)
