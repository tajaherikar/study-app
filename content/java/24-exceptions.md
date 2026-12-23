---
title: Exceptions
description: Handle errors with try, catch and finally, understand the exception hierarchy and the difference between checked and unchecked exceptions, and learn how exceptions travel up the call stack.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 24
---

## Why this matters

Real programs meet things that go wrong: a file is missing, the user types "abc" where a number is expected, the network drops, an index is out of range. Without a systematic way to report and handle failures, you end up with error codes that are ignored or programs that crash at random. Java's **exceptions** separate the normal path of your code from the error-handling path, and carry information about what went wrong and where. Exception handling is one of the most heavily tested areas in Java interviews (`finally`, checked versus unchecked, and "what does this print?" puzzles), and writing good error handling is a mark of professional code.

## Prerequisites

* [Debugging and Reading Stack Traces](lesson:debugging-and-stack-traces): what an exception and a stack trace look like.
* [Inheritance](lesson:inheritance) and [Polymorphism](lesson:polymorphism): exceptions are classes in a hierarchy, and `catch` matches by type.
* [Conditions, Loops, and Methods](lesson:conditions-loops-methods): calling methods and returning values.

## Concept: What an exception is

An **exception** is an object that represents an abnormal event. When something goes wrong, code **throws** an exception. Normal execution stops at once, and the JVM looks for a matching **handler**, first in the current method, then in its caller, then in the caller's caller, and so on up the call stack. This search is called **unwinding the stack**. If a handler is found, execution continues there. If none is found, the thread ends and the stack trace is printed.

```java no-run
try {
    // code that may throw
} catch (SomeException e) {
    // runs if a SomeException (or subclass) was thrown
} finally {
    // runs afterwards, whatever happened
}
```

## Concept: The exception hierarchy

All throwable objects descend from `java.lang.Throwable`:

```text
Throwable
 ├── Error                       serious JVM problems; do not catch: OutOfMemoryError, StackOverflowError
 └── Exception
      ├── RuntimeException       unchecked: NullPointerException, IllegalArgumentException,
      │                          IndexOutOfBoundsException, ArithmeticException, ClassCastException ...
      └── (all other subclasses) checked: IOException, SQLException, InterruptedException ...
```

* **`Error`** means the JVM is in trouble (out of memory, stack overflow, a corrupt class). Applications normally cannot recover and should not catch them.
* **`RuntimeException`** and its subclasses are **unchecked**: they usually signal a programming bug (wrong argument, `null`, bad index). The compiler does not force you to handle them.
* Every other subclass of `Exception` is **checked**: it signals a failure that can reasonably happen even in correct code (missing file, network error). The compiler **forces** each method to either **catch** it or **declare** it with `throws`.

## Concept: Checked versus unchecked

| | Checked | Unchecked |
|---|---|---|
| Superclass | `Exception` (not `RuntimeException`) | `RuntimeException` (or `Error`) |
| Compiler enforces handling? | **Yes**: catch or `throws` | No |
| Typical meaning | Expected, recoverable external failure | Programming error or violated precondition |
| Examples | `IOException`, `SQLException` | `NullPointerException`, `IllegalArgumentException` |

The rule of thumb: use a checked exception if the caller can reasonably be expected to recover from it; use an unchecked exception for bugs and violated preconditions. (Many modern libraries lean on unchecked exceptions even for I/O-style failures, because checked ones spread through every signature and are awkward with lambdas, which you will meet in the next level.)

## Concept: throw, throws and the three keywords

* `throw new SomeException("message")` **throws** one object (a statement).
* `throws SomeException` in a method signature **declares** that the method may throw a checked exception, so callers must deal with it.
* `try`, `catch`, `finally` handle exceptions.

`finally` runs **after** the `try` and any `catch`, whether or not an exception occurred, even if the block returns. It is meant for cleanup. It does not run if the JVM itself stops first (`System.exit`, a crash, an infinite loop).

## Concept: Catch rules

* Catch blocks are tried **top to bottom**; the first whose type matches wins. A **specific** exception must therefore come **before** its superclass, or the code does not compile.
* A **multi-catch** (`catch (A | B e)`) handles several unrelated types with one block. The types must not be related by inheritance.
* Catching a checked exception that the `try` body can never throw is a compile error.
* The variable `e` gives you `getMessage()`, `getCause()`, `getClass()` and the stack trace.

## Code examples

### The basic try and catch

```java title="Catching a parse failure"
public class Main {
    static int parseOr(String text, int fallback) {
        try {
            return Integer.parseInt(text.trim());
        } catch (NumberFormatException e) {
            System.out.println("not a number: '" + text + "'");
            return fallback;
        }
    }

    public static void main(String[] args) {
        System.out.println(parseOr("42", -1));
        System.out.println(parseOr(" 7 ", -1));
        System.out.println(parseOr("forty", -1));
        System.out.println("program continues");
    }
}
```
```output
42
7
not a number: 'forty'
-1
program continues
```
> Without the catch, the third call would have ended the program. With it, the failure is handled in the place that knows what to do (use a fallback) and execution continues normally.

### The hierarchy at work

```java title="Walking up the class hierarchy"
public class Main {
    public static void main(String[] args) {
        Class<?> type = NumberFormatException.class;
        while (type != null) {
            System.out.println(type.getName());
            type = type.getSuperclass();
        }

        System.out.println(RuntimeException.class.getSuperclass().getSimpleName());
        System.out.println(Error.class.getSuperclass().getSimpleName());
    }
}
```
```output
java.lang.NumberFormatException
java.lang.IllegalArgumentException
java.lang.RuntimeException
java.lang.Exception
java.lang.Throwable
java.lang.Object
Exception
Throwable
```
> A NumberFormatException is an IllegalArgumentException, which is a RuntimeException, so it is unchecked. A catch for any of these superclasses would also catch it. Error is a sibling of Exception, not a child, which is why catch (Exception e) does not catch an OutOfMemoryError.

### Several catch blocks, multi-catch and ordering

```java title="Ordering catch blocks"
public class Main {
    static String run(int index, int divisor) {
        try {
            if (index < 0) {
                throw new IllegalStateException("negative index");
            }
            int[] values = new int[2];
            values[index] = 10 / divisor;
            return "ok " + values[index];
        } catch (ArithmeticException | ArrayIndexOutOfBoundsException e) {
            return "math or index problem: " + e.getClass().getSimpleName();
        } catch (RuntimeException e) {
            return "other runtime problem: " + e.getMessage();
        }
    }

    public static void main(String[] args) {
        System.out.println(run(0, 2));
        System.out.println(run(0, 0));
        System.out.println(run(5, 1));
        System.out.println(run(-1, 1));
    }
}
```
```output
ok 5
math or index problem: ArithmeticException
math or index problem: ArrayIndexOutOfBoundsException
other runtime problem: negative index
```
> One multi-catch block handles two unrelated exception types in the same way. The broader RuntimeException is last, so it catches only what the specific block did not. In a multi-catch, e has the closest common supertype of the alternatives.

### finally

```java title="finally always runs"
public class Main {
    static int withReturn() {
        try {
            return 1;
        } finally {
            System.out.println("cleanup runs before the method returns");
        }
    }

    @SuppressWarnings("finally")
    static int returnInFinally() {
        try {
            return 1;
        } finally {
            return 2;                 // overrides the return above: a bad idea
        }
    }

    public static void main(String[] args) {
        System.out.println(withReturn());
        System.out.println(returnInFinally());
    }
}
```
```output
cleanup runs before the method returns
1
2
```
> The finally block runs even though the try block executes return. Putting a return (or a throw) inside finally silently replaces the original result, and even swallows an exception that was on its way up. Never do that. Use finally only for cleanup.

### Checked exceptions: catch or declare

```java title="throws and the catch-or-declare rule"
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;

public class Main {
    static String read(String name) throws IOException {
        if (name.isEmpty()) {
            throw new IOException("no file name given");
        }
        return Files.readString(Path.of(name));
    }

    public static void main(String[] args) {
        try {
            read("");
        } catch (IOException e) {
            System.out.println("IOException: " + e.getMessage());
        }

        try {
            read("definitely-missing.txt");
        } catch (NoSuchFileException e) {
            System.out.println("missing file: " + e.getMessage());
        } catch (IOException e) {
            System.out.println("other I/O problem");
        }
    }
}
```
```output
IOException: no file name given
missing file: definitely-missing.txt
```
> IOException is checked, so read must declare it, and main must catch it (or declare it too): omit either and the code does not compile. NoSuchFileException is a subclass of IOException, so its catch must come first. Reading files is covered properly in the I/O lesson; here only the exception handling matters.

### Exceptions travel up the call stack

```java title="Stack unwinding and finally"
public class Main {
    static void c() {
        System.out.println("c: throwing");
        throw new IllegalStateException("something broke in c");
    }

    static void b() {
        try {
            c();
            System.out.println("b: never printed");
        } finally {
            System.out.println("b: finally");
        }
    }

    static void a() {
        b();
        System.out.println("a: never printed");
    }

    public static void main(String[] args) {
        try {
            a();
        } catch (IllegalStateException e) {
            System.out.println("main caught: " + e.getMessage());
        }
        System.out.println("main continues");
    }
}
```
```output
c: throwing
b: finally
main caught: something broke in c
main continues
```
> The exception leaves c, passes through b (whose finally runs on the way out) and through a (which has no handler and is simply abandoned), and is caught in main. The lines after each call are skipped. This is what "unwinding" means.

### Rethrowing

```java title="Log and rethrow"
public class Main {
    static void risky(int n) {
        if (n > 2) {
            throw new IllegalArgumentException("too big: " + n);
        }
    }

    static void wrapper(int n) {
        try {
            risky(n);
        } catch (Exception e) {
            System.out.println("wrapper saw: " + e.getMessage());
            throw e;                         // rethrown unchanged
        }
    }

    public static void main(String[] args) {
        try {
            wrapper(5);
        } catch (IllegalArgumentException e) {
            System.out.println("main saw: " + e.getMessage());
        }
    }
}
```
```output
wrapper saw: too big: 5
main saw: too big: 5
```
> Even though wrapper catches the broad type Exception, the compiler knows that the try body can only throw unchecked exceptions, so rethrowing e does not require a throws clause. This is called precise rethrow. Rethrow when you need to do something on the way past (log, clean up) but cannot handle the problem yourself.

### What common messages look like

```java title="Reading the messages"
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

public class Main {
    static void show(Runnable action) {
        try {
            action.run();
        } catch (RuntimeException e) {
            System.out.println(e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    public static void main(String[] args) {
        show(() -> Integer.parseInt("x"));
        show(() -> System.out.println(10 / 0));
        show(() -> new ArrayList<>(List.of(1, 2)).get(5));
        show(() -> {
            int[] numbers = new int[2];
            numbers[2] = 1;
        });
        show(() -> Objects.requireNonNull(null, "name must not be null"));
        show(() -> List.of(1).add(2));
    }
}
```
```output
NumberFormatException: For input string: "x"
ArithmeticException: / by zero
IndexOutOfBoundsException: Index 5 out of bounds for length 2
ArrayIndexOutOfBoundsException: Index 2 out of bounds for length 2
NullPointerException: name must not be null
UnsupportedOperationException: null
```
> The messages are written for developers: they usually include the offending value and the limit. The arrow syntax passes a small piece of code to show; it is a lambda, which has its own lesson soon. For now, read it as "run this action and report any runtime exception".

### Errors are not for catching

```java title="StackOverflowError"
public class Main {
    static int depth = 0;

    static void recurse() {
        depth++;
        recurse();
    }

    public static void main(String[] args) {
        try {
            recurse();
        } catch (StackOverflowError e) {
            System.out.println("stack overflow after many calls: " + (depth > 1000));
        }
    }
}
```
```output
stack overflow after many calls: true
```
> Infinite recursion fills the thread's stack and the JVM throws StackOverflowError. It can be caught, which is useful in a demo or in a framework that must keep running, but ordinary application code should fix the recursion instead. Do not catch Throwable or Error to "keep going": after an OutOfMemoryError nothing about the program's state can be trusted.

## Common mistakes and gotchas

**The empty catch block.**

```java no-run
try {
    save();
} catch (Exception e) { }       // the failure disappears; nobody ever knows
```

A swallowed exception is the most damaging error-handling mistake: the program carries on in a broken state and the bug surfaces much later. At minimum log it with the stack trace; better, handle it or let it propagate.

**Catching `Exception` or `Throwable` too broadly.** You catch bugs (`NullPointerException`) together with the failure you meant to handle, and hide them. Catch the most specific types you can handle.

**Wrong catch order.**

```text
error: exception FileNotFoundException has already been caught
```

The subclass must come before the superclass.

**Catching a checked exception that cannot be thrown.**

```text
error: exception IOException is never thrown in body of corresponding try statement
```

**Forgetting to handle or declare a checked exception.**

```text
error: unreported exception IOException; must be caught or declared to be thrown
```

**Related types in a multi-catch.**

```text
error: Alternatives in a multi-catch statement cannot be related by subclassing
```

**`return` or `throw` inside `finally`.** It replaces the normal result or hides the exception in flight.

**Using exceptions for normal control flow.** Parsing every number with `try`/`catch` to see whether it is a number, or ending a loop by throwing, is slow (the stack trace is filled in at creation) and hard to read.

**Losing the original exception.** `catch (IOException e) { throw new RuntimeException("failed"); }` throws away the cause. Pass `e` as the cause (the next lesson).

**Printing instead of handling.** `e.printStackTrace()` writes to standard error and then execution continues as if nothing happened. In real code, use a logger and then handle or rethrow.

**Catching an exception far too close, or far too far.** Catch where you can do something meaningful about it (retry, use a default, show a message), not necessarily where it is thrown.

**Assuming `finally` always runs.** It does not after `System.exit()`, a JVM crash or when the thread is killed.

## Under the hood

**An exception is an ordinary object.** `Throwable` has fields for the message, the cause, a list of suppressed exceptions and the **stack trace**. The stack trace is captured by the constructor, which calls `fillInStackTrace()`: the JVM walks the stack and records every frame. That walk is the expensive part of an exception, which is why you should not create them in hot loops, and why throwing and catching an existing object is cheap by comparison.

**How `catch` works at the bytecode level.** There is no run-time `try` instruction. The compiler generates an **exception table** for each method: ranges of bytecode, the exception type and the address of the handler. When `athrow` executes, the JVM searches the current method's table for an entry covering the throwing instruction and matching the type (a subclass match counts), jumps to it if found, and otherwise pops the frame and repeats in the caller. Normal execution through a `try` therefore costs nothing.

```text
(simplified javap view)
Exception table:
   from    to  target  type
      0     8      11  Class java/lang/NumberFormatException
      0     8      25  any                 <- the code of 'finally'
```

**`finally` is copied.** The compiler duplicates the body of `finally` at the end of the normal path, at the end of each `catch`, before each `return` inside the `try`, and in a catch-any handler that rethrows. That is why it runs in every case; the return value is saved in a temporary before the copy executes, which is why changing the returned variable in `finally` does not change what is returned (but a `return` in `finally` does).

**Checked exceptions exist only in the compiler.** The JVM does not know the difference between checked and unchecked: `throws` clauses are checked by `javac` and recorded as metadata. Code in other languages on the JVM (or sneaky generics tricks) can throw a checked exception without declaring it.

**Errors versus exceptions in practice.** `StackOverflowError` is thrown when a thread's stack (about 512 KB to 1 MB by default, set by `-Xss`) is exhausted; `OutOfMemoryError` when the heap (`-Xmx`) or another memory area is exhausted. Both are `Error` subclasses because neither is a condition normal code can fix.

**Cost in the JIT.** HotSpot can compile a throw and catch inside one inlined method into a simple jump, and it avoids filling in stack traces for some built-in exceptions in hot code (the "OmitStackTraceInFastThrow" optimisation). You still should not rely on exceptions for ordinary control flow.

## Best practices

* Throw exceptions for **exceptional** situations, not for ordinary control flow.
* Catch the **most specific** exception you can handle, and handle it where you can do something useful.
* **Never swallow** an exception. Handle it, log it with its stack trace, or let it propagate.
* Use `finally` (or, better, try-with-resources in the next lesson) for cleanup, and never `return` or `throw` from it.
* Include helpful detail in messages: what failed, and the offending values.
* Use unchecked exceptions for programming errors and violated preconditions; checked for recoverable external failures the caller is realistically able to handle.
* Do not catch `Error`, and avoid catching `Throwable`.
* Validate arguments early and fail fast with `IllegalArgumentException` or `NullPointerException` (via `Objects.requireNonNull`).
* Keep `try` blocks small, so it is clear which statement can throw.
* Prefer a return value for expected, frequent outcomes ("not found" is not exceptional); the sealed result types from the earlier lesson are one way.
* Do not log and rethrow the same exception at every layer: you get the same stack trace many times.

## Practice

**Exercise 1.** Predict the output.

```java
public class Main {
    static String test(int n) {
        StringBuilder sb = new StringBuilder();
        try {
            sb.append("try ");
            if (n == 1) {
                throw new RuntimeException("boom");
            }
            sb.append("end-try ");
        } catch (RuntimeException e) {
            sb.append("catch ");
        } finally {
            sb.append("finally");
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        System.out.println(test(0));
        System.out.println(test(1));
    }
}
```

:::solution
It prints `try end-try finally` and `try catch finally`. With `n == 0` nothing is thrown: the `try` completes, the `catch` is skipped, and `finally` runs. With `n == 1` the exception skips the rest of the `try` (so `end-try` is not appended), the `catch` runs, and `finally` runs last. In both cases `finally` runs.

```java
public class Main {
    static String test(int n) {
        StringBuilder sb = new StringBuilder();
        try {
            sb.append("try ");
            if (n == 1) {
                throw new RuntimeException("boom");
            }
            sb.append("end-try ");
        } catch (RuntimeException e) {
            sb.append("catch ");
        } finally {
            sb.append("finally");
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        System.out.println(test(0));
        System.out.println(test(1));
    }
}
```
```output
try end-try finally
try catch finally
```
:::

**Exercise 2.** This code does not compile. Explain why and fix it.

```java no-run
import java.io.FileNotFoundException;
import java.io.IOException;

public class Main {
    static void open() throws IOException {
        throw new FileNotFoundException("config.txt");
    }

    public static void main(String[] args) {
        try {
            open();
        } catch (IOException e) {
            System.out.println("I/O problem");
        } catch (FileNotFoundException e) {
            System.out.println("file not found: " + e.getMessage());
        }
    }
}
```

:::solution
`FileNotFoundException` is a subclass of `IOException`, so the first `catch` already handles it and the second can never run: `exception FileNotFoundException has already been caught`. Put the specific one first.

```java
import java.io.FileNotFoundException;
import java.io.IOException;

public class Main {
    static void open() throws IOException {
        throw new FileNotFoundException("config.txt");
    }

    public static void main(String[] args) {
        try {
            open();
        } catch (FileNotFoundException e) {
            System.out.println("file not found: " + e.getMessage());
        } catch (IOException e) {
            System.out.println("I/O problem");
        }
    }
}
```
```output
file not found: config.txt
```
:::

**Exercise 3.** Predict the output of this program.

```java
public class Main {
    static int a() {
        int x = 1;
        try {
            return x;
        } finally {
            x = 2;
        }
    }

    static int b() {
        try {
            throw new RuntimeException();
        } catch (RuntimeException e) {
            return 1;
        } finally {
            System.out.println("cleanup");
        }
    }

    public static void main(String[] args) {
        System.out.println(a());
        System.out.println(b());
    }
}
```

:::solution
It prints `1`, then `cleanup`, then `1`. In `a()`, the value of `x` (1) is saved as the return value before `finally` runs, so changing `x` afterwards does not change the result. In `b()`, the `finally` block prints `cleanup` before the method actually returns, so that line appears before `println` prints the returned `1`.

```java
public class Main {
    static int a() {
        int x = 1;
        try {
            return x;
        } finally {
            x = 2;
        }
    }

    static int b() {
        try {
            throw new RuntimeException();
        } catch (RuntimeException e) {
            return 1;
        } finally {
            System.out.println("cleanup");
        }
    }

    public static void main(String[] args) {
        System.out.println(a());
        System.out.println(b());
    }
}
```
```output
1
cleanup
1
```
:::

**Exercise 4.** Write `static String safeDivide(String a, String b)` that parses both numbers and returns the quotient as text, `"invalid number"` for a `NumberFormatException`, and `"divide by zero"` for an `ArithmeticException`. Test `("10", "2")`, `("x", "2")` and `("10", "0")`.

:::hint
Put both parses and the division in one `try`, with two `catch` blocks.
:::

:::solution
```java
public class Main {
    static String safeDivide(String a, String b) {
        try {
            int x = Integer.parseInt(a);
            int y = Integer.parseInt(b);
            return String.valueOf(x / y);
        } catch (NumberFormatException e) {
            return "invalid number";
        } catch (ArithmeticException e) {
            return "divide by zero";
        }
    }

    public static void main(String[] args) {
        System.out.println(safeDivide("10", "2"));
        System.out.println(safeDivide("x", "2"));
        System.out.println(safeDivide("10", "0"));
    }
}
```
```output
5
invalid number
divide by zero
```
The two causes are unrelated, so each gets its own message. A multi-catch would be right only if both were handled in the same way.
:::

**Exercise 5.** Classify each class as `checked`, `unchecked` or `error`, by writing a helper that uses the class hierarchy, and predict the results before you run it: `IOException`, `IllegalArgumentException`, `InterruptedException`, `NullPointerException`, `StackOverflowError`, `ClassNotFoundException`.

:::hint
`RuntimeException.class.isAssignableFrom(type)` is true for unchecked exceptions; `Error.class.isAssignableFrom(type)` for errors; everything else under `Exception` is checked.
:::

:::solution
```java
public class Main {
    static String kind(Class<? extends Throwable> type) {
        if (Error.class.isAssignableFrom(type)) {
            return "error";
        }
        if (RuntimeException.class.isAssignableFrom(type)) {
            return "unchecked";
        }
        return "checked";
    }

    public static void main(String[] args) {
        System.out.println("IOException: " + kind(java.io.IOException.class));
        System.out.println("IllegalArgumentException: " + kind(IllegalArgumentException.class));
        System.out.println("InterruptedException: " + kind(InterruptedException.class));
        System.out.println("NullPointerException: " + kind(NullPointerException.class));
        System.out.println("StackOverflowError: " + kind(StackOverflowError.class));
        System.out.println("ClassNotFoundException: " + kind(ClassNotFoundException.class));
    }
}
```
```output
IOException: checked
IllegalArgumentException: unchecked
InterruptedException: checked
NullPointerException: unchecked
StackOverflowError: error
ClassNotFoundException: checked
```
The classification follows the class hierarchy, exactly as the compiler uses it. Surprising members of the "checked" group: `InterruptedException` (threads) and `ClassNotFoundException` (reflection).
:::

**Mini-challenge: validated age.** Write `static int parseAge(String text)` that returns the age, or throws `IllegalArgumentException` with a clear message: `not a number: <text>` for non-numeric text, `age cannot be negative: <n>` for negative values and `age is unrealistic: <n>` above 150. In `main`, try `"42"`, `"abc"`, `"-5"` and `"200"`, printing either the age or the error message.

:::hint
Catch `NumberFormatException` from `Integer.parseInt` and throw the `IllegalArgumentException` with your own message. Do the range checks after parsing, outside the `try`, so they are not caught by mistake.
:::

:::solution
```java
public class Main {
    static int parseAge(String text) {
        int age;
        try {
            age = Integer.parseInt(text.trim());
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("not a number: " + text);
        }
        if (age < 0) {
            throw new IllegalArgumentException("age cannot be negative: " + age);
        }
        if (age > 150) {
            throw new IllegalArgumentException("age is unrealistic: " + age);
        }
        return age;
    }

    public static void main(String[] args) {
        for (String input : new String[] {"42", "abc", "-5", "200"}) {
            try {
                System.out.println("age " + parseAge(input));
            } catch (IllegalArgumentException e) {
                System.out.println("error: " + e.getMessage());
            }
        }
    }
}
```
```output
age 42
error: not a number: abc
error: age cannot be negative: -5
error: age is unrealistic: 200
```
The method translates a low-level failure (`NumberFormatException`) into one with a message about the domain, and the caller handles one exception type. The next lesson shows how to keep the original exception attached as the *cause* when you translate like this.
:::

## Quick quiz

**1.** What is the difference between checked and unchecked exceptions?

:::answer
Checked exceptions (subclasses of `Exception` other than `RuntimeException`) must be caught or declared with `throws`, and the compiler enforces it. Unchecked exceptions (`RuntimeException` and `Error` subclasses) need no handling. Checked ones represent recoverable external failures; unchecked ones usually represent bugs.
:::

**2.** In which order must `catch` blocks be written?

:::answer
From most specific to most general. A catch for a superclass placed before a catch for its subclass makes the second unreachable, which is a compile error.
:::

**3.** When does `finally` not run?

:::answer
When the JVM stops before reaching it: `System.exit()`, a fatal crash, or the thread being killed (and in an infinite loop or deadlock inside the `try`). Otherwise it runs, even after a `return` or an exception.
:::

**4.** What does this return? `try { return 1; } finally { return 2; }`

:::answer
`2`. A `return` in `finally` replaces the earlier return (and would also hide an exception). It is legal but a bad practice.
:::

**5.** Why should you not write `catch (Exception e) { }`?

:::answer
The empty block swallows every exception, including bugs such as `NullPointerException`, so failures vanish and the program continues in an unknown state. Catch specific exceptions and handle, log or rethrow them.
:::

## Interview corner

* Checked versus unchecked exceptions: which would you use and why? (Fresher to mid, extremely common.) *Compiler enforcement, recoverable versus bugs; the modern tendency toward unchecked.*
* What is the exception hierarchy? Difference between `Error` and `Exception`? *`Throwable`, `Error`, `Exception`, `RuntimeException`.*
* What is `finally`, and does it always run? What if `try` and `finally` both return? (Very common.) *The puzzles from this lesson.*
* `final` versus `finally` versus `finalize`. (Classic.) *Modifier, cleanup block, deprecated-for-removal hook.*
* What is a multi-catch? What are its restrictions? *Unrelated types; the variable is implicitly final.*
* Can you have `try` without `catch`? *Yes, with `finally` or with resources.*
* What happens to an exception thrown in a `catch` or `finally` block? *Replaces the original (use try-with-resources and suppressed exceptions; next lesson).*
* What is the cost of an exception? Why not use them for control flow? (Mid.) *Stack trace capture; readability.*
* How are exceptions implemented in the JVM? (Senior.) *Exception tables, `athrow`, unwinding, `finally` duplication.*
* What is precise rethrow? *Catching `Exception` and rethrowing it without declaring more than the body can throw.*
* What should you do when you catch an exception? *Handle, translate (with the cause) or rethrow; never swallow.*

## Summary

* An exception is an object thrown to signal an abnormal event; it travels up the call stack until a matching `catch` handles it, or the thread ends.
* `Throwable` splits into `Error` (do not catch) and `Exception`; `RuntimeException` and its subclasses are unchecked, everything else under `Exception` is checked and must be caught or declared with `throws`.
* Catch blocks are matched top to bottom, so the most specific type goes first. Multi-catch handles unrelated types in one block.
* `finally` runs after `try` and `catch` in nearly all cases, and is for cleanup. Never `return` or `throw` from it.
* Do not swallow exceptions, do not catch too broadly, do not use exceptions for ordinary control flow.
* Exceptions are cheap on the normal path (an exception table) but expensive to create (stack trace capture).

Next: [Custom Exceptions and Robust Error Handling](lesson:custom-exceptions-and-error-handling).

## References

* [Java Language Specification, SE 25: Chapter 11, Exceptions](https://docs.oracle.com/javase/specs/jls/se25/html/jls-11.html) and [14.20 The `try` statement](https://docs.oracle.com/javase/specs/jls/se25/html/jls-14.html#jls-14.20)
* [Java SE 25 API: `java.lang.Throwable`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Throwable.html)
* [Oracle Java tutorial: Exceptions](https://docs.oracle.com/javase/tutorial/essential/exceptions/index.html)
* [Java Virtual Machine Specification, SE 25: Exceptions (2.10) and `athrow`](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html#jvms-2.10)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 69 to 77 (book)
