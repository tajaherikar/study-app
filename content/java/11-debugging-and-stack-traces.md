---
title: Debugging and Reading Stack Traces
description: Find and fix bugs systematically: read a stack trace from top to bottom, use print debugging, assertions and the IDE debugger, and prevent the next bug with a small check.
difficulty: BEGINNER
estimatedTime: 70
order: 11
---

## Why this matters

Professional programmers spend more time finding bugs than writing new code. Two people can write the same bug, and the one who reads the stack trace calmly and tests one idea at a time fixes it in five minutes; the other changes random lines for an hour. Debugging is a learnable method, not a talent.

## Prerequisites

* [Conditions, Loops, and Methods](lesson:conditions-loops-methods): the call stack and `StackOverflowError`.
* [Classes and Objects](lesson:classes-and-objects): `NullPointerException` and the first stack trace.
* [What Is Programming?](lesson:what-is-programming): syntax, runtime and logic errors.

## Concept: A method for debugging

A **bug** is a difference between what the program does and what you expect. **Debugging** is the process of finding the cause and removing it. Use the same loop every time:

1. **Reproduce** it. Find the smallest input that makes the bug happen every time. A bug you cannot reproduce, you cannot fix.
2. **Shrink** it. Remove code and data until the smallest program that still fails remains. Half of the bugs reveal themselves at this step.
3. **Hypothesize**. Form one specific guess: "the loop stops one item early".
4. **Test the guess** with evidence: a print, a breakpoint, a quick experiment. Change one thing at a time.
5. **Fix** the cause, not the symptom.
6. **Verify** with the original failing case, then with a couple of others.
7. **Prevent**: add a test or a check so it cannot silently return.

Two habits help throughout. First, **state what you expect** before looking at what happens; a surprise points to the wrong assumption. Second, **search by halving**: if the data is correct at point A and wrong at point B, check the point halfway between, then repeat.

## Concept: Reading a stack trace

When a program throws an exception that nothing catches, Java prints a **stack trace** to the error stream and ends the program. The trace is a record of the **call stack** at the moment the exception was created: every method that was running, from the innermost call to `main`.

```text
Exception in thread "main" java.lang.NumberFormatException: For input string: "x3"      <- 1. what and why
	at java.base/java.lang.NumberFormatException.forInputString(NumberFormatException.java:67)   <- JDK code
	at java.base/java.lang.Integer.parseInt(Integer.java:565)
	at java.base/java.lang.Integer.parseInt(Integer.java:662)
	at Main.parse(Main.java:3)         <- 2. the first line of YOUR code: start looking here
	at Main.total(Main.java:9)         <- who called it
	at Main.main(Main.java:15)         <- who called that: the outermost call
```

How to read it:

1. **The first line** names the exception type and gives the message. Read it as a sentence: a `NumberFormatException` for the input string `"x3"`.
2. **Each `at` line** is one frame: `Class.method(File.java:line)`. The top line is where the exception was thrown; each line below is the caller of the one above it.
3. **Skip down to the first line that is your code** (`Main...`, not `java.base/...`). Library frames are rarely the bug. The reason is usually in how your code called them.
4. **Open that file and line.** Then look at the lines further down the trace to see which input or call led there. Here, `total` passed in `"x3"`, so the bad data came from `main`.
5. **`Caused by:`** shows an earlier exception that triggered the one above. The root cause is the **last** `Caused by` in the trace.

## Concept: Common exceptions and what they usually mean

| Exception | Typical cause | First thing to check |
|---|---|---|
| `NullPointerException` | calling a method or reading a field on `null` | which variable is `null`? (the message names it) |
| `ArrayIndexOutOfBoundsException` / `StringIndexOutOfBoundsException` | index below 0 or at least the length | loop bounds (`<` versus `<=`), empty input |
| `ArithmeticException: / by zero` | integer division or `%` by zero | the divisor's value |
| `NumberFormatException` | parsing text that is not a valid number | the exact text, extra spaces |
| `ClassCastException` | casting to a type the object is not | the real type of the object |
| `IllegalArgumentException` | a method rejected an argument | the argument values and the method's rules |
| `IllegalStateException` | a method was called at the wrong time | the object's state, call order |
| `ConcurrentModificationException` | changing a collection while looping over it | removal inside a for-each |
| `UnsupportedOperationException` | changing an immutable collection (`List.of`) | where the collection came from |
| `StackOverflowError` | recursion without a base case, or too deep | the base case and the argument change |
| `OutOfMemoryError` | too much data held in memory | what is being accumulated |
| `InputMismatchException` | `Scanner.nextInt()` on non-numeric input | the input |

## Concept: Your debugging tools

* **Reading the code** and tracing it by hand on paper with a small input. Slow, but free and often enough.
* **Print debugging**: temporary `println` statements that show variables and which branch ran. Label them (`"DEBUG sum=" + sum`) so you can find and remove them.
* **Assertions**: `assert condition : "message";` stops the program if a thing you believe is true is false. They are **off by default** and switched on with the JVM option `-ea`. Use them for "this can never happen" checks while developing.
* **The IDE debugger**, the most powerful tool. You set a **breakpoint** (click in the margin next to a line), run in **debug mode**, and the program pauses at that line. You can then:
  * inspect all variables in scope, and the **call stack** (the same frames as in a trace, but live: click one to see its variables);
  * **step over** (run this line, stay in this method), **step into** (enter the method being called), **step out** (finish this method), **resume** (run to the next breakpoint);
  * add a **watch** expression, or **evaluate** an expression on the spot;
  * set a **conditional breakpoint** that only stops when, say, `i == 99`.
* **Small checks** (tests): code that calls your method with known inputs and compares to the expected result. A later lesson introduces JUnit; here you write them by hand.
* **Logging** replaces prints in real applications (later lesson).

## Code examples

### A bug with no error: reading the output

```java title="A logic error and its fix"
public class Main {
    static int buggyMax(int[] values) {
        int max = 0;                       // wrong assumption: all values are positive
        for (int v : values) {
            if (v > max) {
                max = v;
            }
        }
        return max;
    }

    static int fixedMax(int[] values) {
        int max = values[0];               // start from a real element
        for (int v : values) {
            if (v > max) {
                max = v;
            }
        }
        return max;
    }

    public static void main(String[] args) {
        int[] negatives = {-5, -2, -9};
        System.out.println(buggyMax(negatives));
        System.out.println(fixedMax(negatives));
    }
}
```
```output
0
-2
```
> No exception, no warning, and the program is wrong: 0 is not in the array. Only a test with the right kind of input (all negative) exposes it. Checking the boundaries (negative, zero, one element, empty) is how you find such bugs.

### Print debugging

```java title="Labelled prints show where it goes wrong"
public class Main {
    public static void main(String[] args) {
        int n = 5;
        int sum = 0;
        for (int i = 1; i < n; i++) {                    // expected: add 1..5
            sum += i;
            System.out.println("DEBUG i=" + i + " sum=" + sum);
        }
        System.out.println("sum of 1.." + n + " = " + sum);
    }
}
```
```output
DEBUG i=1 sum=1
DEBUG i=2 sum=3
DEBUG i=3 sum=6
DEBUG i=4 sum=10
sum of 1..5 = 10
```
> The prints show that the loop never runs with i=5, so the condition should be i <= n. Remove the DEBUG lines when you are done.

### Reading a real stack trace

This program calls `total`, which calls `parse`, which fails on the bad item `"x3"`:

```java title="Which frame is mine?" throws
public class Main {
    static int parse(String s) {
        return Integer.parseInt(s);
    }

    static int total(String[] items) {
        int sum = 0;
        for (String item : items) {
            sum += parse(item);
        }
        return sum;
    }

    public static void main(String[] args) {
        System.out.println(total(new String[]{"1", "2", "x3"}));
    }
}
```
```output
```
> It prints nothing to standard output and ends with the trace shown in the section above. The first line of your own code is Main.parse(Main.java:3), but the bad value was supplied by main on line 15. The line numbers inside JDK classes (Integer.java:565 and so on) vary with the JDK build.

### Caused by: the root cause

```java title="An exception wrapping another" throws
public class Main {
    static void load() {
        try {
            Integer.parseInt("x");
        } catch (NumberFormatException e) {
            throw new IllegalStateException("Config is broken", e);
        }
    }

    public static void main(String[] args) {
        load();
    }
}
```
```output
```
> The program ends with this trace:

```text
Exception in thread "main" java.lang.IllegalStateException: Config is broken
	at Main.load(Main.java:6)
	at Main.main(Main.java:11)
Caused by: java.lang.NumberFormatException: For input string: "x"
	at java.base/java.lang.NumberFormatException.forInputString(NumberFormatException.java:67)
	at java.base/java.lang.Integer.parseInt(Integer.java:565)
	at java.base/java.lang.Integer.parseInt(Integer.java:662)
	at Main.load(Main.java:4)
	... 1 more
```

The top exception is the one the program decided to throw (a friendly message); `Caused by` is the original failure and where it happened (`Main.java:4`). `... 1 more` means one remaining frame (`Main.main`) is identical to the frame already shown above, so it is not repeated. Always read down to the last `Caused by`.

### Catching an exception and inspecting its trace

```java title="getMessage and getStackTrace"
public class Main {
    static int divide(int a, int b) {
        return a / b;
    }

    public static void main(String[] args) {
        try {
            divide(10, 0);
        } catch (ArithmeticException e) {
            StackTraceElement top = e.getStackTrace()[0];
            System.out.println(e.getMessage());
            System.out.println(top.getMethodName() + " line " + top.getLineNumber());
            System.out.println(e.getStackTrace().length + " frames");
        }
    }
}
```
```output
/ by zero
divide line 3
2 frames
```
> A caught exception is an object whose trace you can inspect, and e.printStackTrace() prints it in the usual format. Handling exceptions properly gets its own lesson.

### Assertions

```java title="assert is off by default"
public class Main {
    public static void main(String[] args) {
        int x = -1;
        assert x >= 0 : "x must not be negative but was " + x;
        System.out.println("done");
    }
}
```
```output
done
```
> Without -ea the assert line is skipped completely. Run with java -ea Main (or tick "enable assertions" in your IDE) and it fails:

```java title="The same program with -ea" jvm="-ea" throws
public class Main {
    public static void main(String[] args) {
        int x = -1;
        assert x >= 0 : "x must not be negative but was " + x;
        System.out.println("done");
    }
}
```
```output
```
> It stops with: Exception in thread "main" java.lang.AssertionError: x must not be negative but was -1. Never use assert to validate user input or arguments of public methods, because it can be switched off.

### A tiny hand-made check

```java title="Checks before JUnit"
public class Main {
    static int max(int[] values) {
        int max = values[0];
        for (int v : values) {
            if (v > max) {
                max = v;
            }
        }
        return max;
    }

    static int failures = 0;

    static void check(String name, int expected, int actual) {
        if (expected == actual) {
            System.out.println("PASS " + name);
        } else {
            System.out.println("FAIL " + name + ": expected " + expected + " but got " + actual);
            failures++;
        }
    }

    public static void main(String[] args) {
        check("positives", 9, max(new int[]{3, 9, 4}));
        check("negatives", -2, max(new int[]{-5, -2, -9}));
        check("single element", 7, max(new int[]{7}));
        check("deliberate mistake", 10, max(new int[]{1, 2}));
        System.out.println(failures + " failure(s)");
    }
}
```
```output
PASS positives
PASS negatives
PASS single element
FAIL deliberate mistake: expected 10 but got 2
1 failure(s)
```
> Each check names the case, so a failure tells you which scenario broke. Test frameworks such as JUnit do exactly this, with more convenience. Note that the empty array is a case this max does not handle: it throws, which is a decision you should make deliberately.

### The helpful NullPointerException message

Since Java 14 the JVM says exactly what was `null`. For a local variable, the name appears only if the class was compiled with debug information (`javac -g`, which IDEs, Maven and Gradle do by default):

```text
String s = null;
System.out.println(s.length());

compiled with plain javac:  ... because "<local1>" is null
compiled with javac -g:     ... because "s" is null
```

For fields and method results the message always names them, for example `because "this.name" is null` or `because the return value of "Main.find(String)" is null`.

## Common mistakes and gotchas

**Reading only the last line of the trace**, or only the first. Read the message, then find the first frame of your code, then check who called it.

**Changing code at random.** If you cannot say why a change should help, you are guessing. Form a hypothesis, test it, and undo changes that did not help.

**Fixing the symptom.** Wrapping the failing line in `try { ... } catch (Exception e) { }` hides the bug and creates a worse one. An empty `catch` is almost always wrong.

**Trusting an assumption.** "That variable can't be null" is the sentence that precedes most `NullPointerException`s. Check with a print or the debugger.

**Debugging stale code.** If your edit seems to have no effect, the old class files may be running: recompile, check that the IDE rebuilt, and confirm you are running the class you edited.

**Leaving debug prints in**, or committing them. Search for `DEBUG` before you finish.

**Debugging a huge program instead of a small one.** Reproduce the bug in the smallest piece of code you can.

**Misjudging breakpoints in a loop.** A plain breakpoint in a loop stops on every pass. Use a conditional breakpoint.

**Ignoring warnings.** `javac -Xlint:all` and the IDE's warnings flag many bugs (unchecked casts, fall-through in `switch`) before they run.

**Not writing down the fix.** After finding the cause, add a check so the bug stays fixed.

## Under the hood

**Where the trace comes from.** When an exception object is **created**, the JVM captures the current call stack into it (`Throwable.fillInStackTrace`). That is why the trace shows where the exception was *created* (usually where it was thrown), not where it was caught or printed. Capturing the stack costs time, which is one reason not to use exceptions for ordinary control flow.

**Line numbers.** `javac` records a **line number table** in each class file (a default), so frames can show `Main.java:9`. It does not record local variable names by default. That is why the helpful NPE message says `"<local1>"` for a local. Compile with `-g` to include them. IDEs and build tools do.

**What the debugger is.** Debugging uses the **JDWP** wire protocol (the Java Debug Wire Protocol). Your IDE starts the JVM with a debug agent (`-agentlib:jdwp=transport=dt_socket,server=y,suspend=y,address=*:5005`) and connects to it. A breakpoint asks the JVM to pause threads at a bytecode location, and the IDE then reads frames and variables from the paused JVM. The same technique lets you debug a program running on another machine.

**Uncaught exceptions.** If an exception escapes `main`, the thread dies after the JVM prints the trace through the thread's **uncaught exception handler**. A program with no other non-daemon threads then ends with exit code 1. Scripts and CI use that code to detect failure.

**`StackOverflowError`.** The call stack has a fixed size per thread. When recursion exhausts it, the JVM throws `StackOverflowError`. The printed trace is limited to the innermost 1,024 frames by default (`-XX:MaxJavaStackTraceDepth`), so the outermost `main` frame may not appear in it. That is not a sign of a different bug.

**Assertions are compiled in.** `assert` compiles to a check of a hidden flag, set from `-ea`. When disabled the cost is a single test, and the message expression is not evaluated.

## Best practices

* Reproduce first, then shrink the example, then guess, then test the guess.
* Read the whole message; find the first frame that belongs to your code; read the `Caused by` chain to the end.
* Change one thing at a time, and write down what you tried.
* Prefer the debugger to scattered prints once a bug is not obvious; learn step over, step into and conditional breakpoints.
* Label every temporary print; remove them before committing.
* Never swallow exceptions silently. If you catch one, handle it, log it with its trace, or rethrow it with the original as the cause.
* Write a failing check **before** fixing the bug, so you know the fix works, and so the bug stays fixed.
* Test boundaries: empty, one element, negative, zero, maximum, `null`.
* Take a break. Explain the problem aloud to someone (or a rubber duck): stating it precisely often solves it.
* Turn on compiler lint and IDE warnings.

## Practice

**Exercise 1.** This method should count the even numbers in an array. For `{2, 4, 5, 6}` it should return `3`. It returns `2`. Find and fix the bug.

```java
public class Main {
    static int countEvens(int[] nums) {
        int count = 0;
        for (int i = 0; i < nums.length - 1; i++) {
            if (nums[i] % 2 == 0) {
                count++;
            }
        }
        return count;
    }

    public static void main(String[] args) {
        System.out.println(countEvens(new int[]{2, 4, 5, 6}));
    }
}
```

:::hint
Add a debug print of `i` and `nums[i]`. Which index is never visited?
:::

:::solution
The loop condition `i < nums.length - 1` skips the last element. It should be `i < nums.length`.

```java
public class Main {
    static int countEvens(int[] nums) {
        int count = 0;
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] % 2 == 0) {
                count++;
            }
        }
        return count;
    }

    public static void main(String[] args) {
        System.out.println(countEvens(new int[]{2, 4, 5, 6}));
    }
}
```
```output
3
```
:::

**Exercise 2.** Read this trace and answer: which file and line did the exception occur on, which method of *your* code was running, what was the cause, and what is the likely fix?

```text
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "String.length()" because the return value of "Main.findName(int)" is null
	at Main.printLength(Main.java:12)
	at Main.main(Main.java:20)
```

:::answer
It happened in `Main.java` at line 12, inside `printLength`. The method `findName(int)` returned `null` and the code called `length()` on that result. `main` (line 20) called `printLength`. The fix is to handle the case where `findName` finds nothing: check for `null`, return a default value, or make `findName` return an `Optional`. Check *why* `findName` returned `null` for that id.
:::

**Exercise 3.** This program ends with a `StackOverflowError`. Fix it so it prints `15`.

```java throws
public class Main {
    static int sumTo(int n) {
        return n + sumTo(n - 1);
    }

    public static void main(String[] args) {
        System.out.println(sumTo(5));
    }
}
```

:::hint
What stops the recursion? Decide what `sumTo(0)` should return.
:::

:::solution
```java
public class Main {
    static int sumTo(int n) {
        if (n <= 0) {
            return 0;                 // base case
        }
        return n + sumTo(n - 1);
    }

    public static void main(String[] args) {
        System.out.println(sumTo(5));
    }
}
```
```output
15
```
:::

**Exercise 4.** The program below crashes with a `NullPointerException`. Find the cause using the message, and fix it so it prints `0` for a missing key.

```java throws
import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, String> settings = new HashMap<>();
        settings.put("theme", "dark");
        String font = settings.get("font");
        System.out.println(font.length());
    }
}
```

:::solution
`settings.get("font")` returns `null` because there is no such key. Use `getOrDefault`, or check for `null`:

```java
import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, String> settings = new HashMap<>();
        settings.put("theme", "dark");
        String font = settings.getOrDefault("font", "");
        System.out.println(font.length());
    }
}
```
```output
0
```
:::

**Exercise 5.** Write three checks (using the `check` helper pattern from the examples) for a method `static boolean isLeapYear(int year)`: 2024 is a leap year, 1900 is not, 2000 is. Implement the method so all three pass.

:::hint
A year is a leap year if it is divisible by 4, except years divisible by 100, unless they are divisible by 400.
:::

:::solution
```java
public class Main {
    static boolean isLeapYear(int year) {
        return (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
    }

    static void check(String name, boolean expected, boolean actual) {
        System.out.println((expected == actual ? "PASS " : "FAIL ") + name);
    }

    public static void main(String[] args) {
        check("2024", true, isLeapYear(2024));
        check("1900", false, isLeapYear(1900));
        check("2000", true, isLeapYear(2000));
    }
}
```
```output
PASS 2024
PASS 1900
PASS 2000
```
:::

**Mini-challenge: three bugs.** This program should print `Average: 4.5` and then `admin access`. It has three bugs and currently crashes. Find them all, using the stack trace for the first.

```java throws
public class Main {
    static double average(int[] values) {
        int sum = 0;
        for (int i = 0; i <= values.length; i++) {
            sum += values[i];
        }
        return sum / values.length;
    }

    static boolean isAdmin(String role) {
        return role == "admin";
    }

    public static void main(String[] args) {
        System.out.println("Average: " + average(new int[]{4, 5, 4, 5}));
        if (isAdmin("ADMIN".toLowerCase())) {
            System.out.println("admin access");
        }
    }
}
```

:::hint
One bug throws `ArrayIndexOutOfBoundsException` (look at the loop bound). Once it runs, the first output is `Average: 4.0`, not `4.5`. The last bug is silent.
:::

:::solution
1. `i <= values.length` reads one element past the end; use `i < values.length`.
2. `sum / values.length` is integer division, which gives `4`; divide as a `double`: `(double) sum / values.length`.
3. `role == "admin"` compares references. `"ADMIN".toLowerCase()` creates a new string at run time, so `==` is `false`. Use `"admin".equals(role)`.

```java
public class Main {
    static double average(int[] values) {
        int sum = 0;
        for (int i = 0; i < values.length; i++) {
            sum += values[i];
        }
        return (double) sum / values.length;
    }

    static boolean isAdmin(String role) {
        return "admin".equals(role);
    }

    public static void main(String[] args) {
        System.out.println("Average: " + average(new int[]{4, 5, 4, 5}));
        if (isAdmin("ADMIN".toLowerCase())) {
            System.out.println("admin access");
        }
    }
}
```
```output
Average: 4.5
admin access
```
Only the first bug announced itself. The other two would have shipped if the program had not crashed first, which is why you test after every fix.
:::

## Quick quiz

**1.** In a stack trace, which line shows where the exception was thrown?

:::answer
The first `at` line (the top of the list), the innermost frame. The lines below it are the callers, ending with `main` at the bottom. If the top frames are JDK code, move down to the first frame of your own code.
:::

**2.** What does `Caused by:` mean, and which one is the root cause?

:::answer
It shows an earlier exception that was wrapped in the one above it. The root cause is the last `Caused by` in the trace.
:::

**3.** Your edited program behaves exactly as before the edit. Name two likely reasons.

:::answer
The old compiled classes are still running (the project was not recompiled or you ran a different class), or the code path you edited is not the one being executed. Rebuild, and confirm with a print or a breakpoint that your edited line runs.
:::

**4.** Why are assertions a bad way to validate method arguments from callers?

:::answer
Assertions are disabled by default and can be turned off, so the check may silently disappear in production. Use `if` plus an exception such as `IllegalArgumentException`.
:::

**5.** What is the difference between "step over" and "step into" in a debugger?

:::answer
Step over runs the current line (including any method it calls) and stops at the next line in the same method. Step into enters the called method and stops at its first line.
:::

## Interview corner

* How do you debug a production problem you cannot reproduce on your machine? *Logs, stack traces, a minimal reproduction, remote debugging, metrics; a very frequent mid-level question.*
* How do you read a stack trace? *Top message, first of your frames, callers, `Caused by`. Be ready to walk through one.*
* What does `NullPointerException` mean, and how do you prevent it? *Helpful NPE messages (Java 14+), validation, `Optional`, annotations.*
* Difference between `StackOverflowError` and `OutOfMemoryError`. *One is the call stack, the other is heap.*
* What is a breakpoint? What are conditional breakpoints? *Pause at a line, only when a condition holds.*
* What is `assert`, and when is it disabled? *Off by default; for developer checks only.*
* "Find the bug" snippets (output prediction and spot-the-bug questions) are a big part of interviews, and appear in the Interview Prep Track.

## Summary

* Debug with a method: reproduce, shrink, hypothesize, test one idea, fix the cause, verify, prevent.
* A stack trace lists the call stack innermost first: read the message, find your first frame, check the callers, and follow `Caused by` to the root.
* Know the usual suspects: `NullPointerException`, index errors, `NumberFormatException`, `ClassCastException`, `StackOverflowError`.
* Tools: labelled prints, assertions (`-ea`), the IDE debugger (breakpoints, stepping, watches), and small checks.
* Never swallow exceptions; compile with debug information (`-g`) so messages name local variables.

Next: Level 2, object-oriented Java in depth, starting with [Packages, Imports and Access Modifiers](lesson:packages-and-access) and then [Inheritance](lesson:inheritance).

## References

* [Java SE 25 API: java.lang.Throwable (stack traces, causes)](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Throwable.html)
* [JEP 358: Helpful NullPointerExceptions](https://openjdk.org/jeps/358) (Java 14)
* [Java Language Specification, SE 25: Exceptions (chapter 11) and assert (section 14.10)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-14.html#jls-14.10)
* [Java Platform Debugger Architecture (JPDA)](https://docs.oracle.com/en/java/javase/25/docs/specs/jpda/jpda.html)
* [JDK 25 documentation: the `java` command (`-ea`, `-agentlib`)](https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html)
