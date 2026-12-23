---
title: Conditions, Loops, and Methods
description: Make decisions with if and switch, repeat work with loops, and package behaviour into methods, including overloading and your first recursion.
difficulty: BEGINNER
estimatedTime: 75
order: 7
---

## Why this matters

Up to now a program runs the same straight line every time. Real programs choose between paths, repeat work for each item, and break big jobs into named pieces. Conditions, loops and methods are those three tools, and nearly every program you will ever read is built from them.

## Prerequisites

* [Your First Java Program](lesson:first-program)
* [Variables and Types](lesson:variables-and-types): you can declare variables and know that `int / int` truncates.
* [Operators and Expressions](lesson:operators-and-expressions): comparison and logical operators, and precedence.

## Concept: Making decisions

A **condition** is an expression whose value is `boolean` (`true` or `false`). The **comparison operators** produce one: `==` (equal), `!=` (not equal), `<`, `<=`, `>`, `>=`. The **logical operators** combine them: `&&` (and), `||` (or) and `!` (not).

`&&` and `||` are **short-circuiting**: the right side is evaluated only if the left side did not already decide the result. `x != 0 && 10 / x > 1` is safe, because when `x` is `0` the division never runs.

```java no-run
if (score >= 90) {
    grade = "A";
} else if (score >= 80) {
    grade = "B";
} else {
    grade = "C";
}
```

`if` runs its block when the condition is true. `else if` and `else` are tried in order, and **only the first matching branch runs**. The **ternary operator** is a compact two-way choice that produces a value: `String label = age >= 18 ? "adult" : "minor";`.

Always use braces `{ }`, even for a single statement. Leaving them out is legal and a classic source of bugs.

## Concept: switch

When you compare one value against many fixed alternatives, `switch` is clearer than a long `else if` chain. Java has two forms.

The **classic** form uses `case X:` and falls through to the next case unless you write `break`. The **arrow** form (**Java 14+**) has no fall-through, accepts several labels per case, and can be used as an **expression** that produces a value. Use the arrow form in new code.

A switch **expression** must cover every possible value. For `String` and `int` that means a `default` branch. (With enums and sealed types, which come later, the compiler can check this without `default`.) Since Java 21, `switch` can also match on types and patterns; that arrives with records and sealed classes.

## Concept: Loops

A **loop** repeats a block of code.

| Loop | Use it when |
|---|---|
| `while (condition) { ... }` | you do not know in advance how many repeats; checks the condition **before** each pass |
| `do { ... } while (condition);` | the body must run at least once; checks **after** each pass |
| `for (init; condition; update) { ... }` | you count; init, check and update are all in one line |
| `for (Type x : collection) { ... }` | you visit every element of an array or collection (the "enhanced for" loop) |

`break` leaves the loop immediately. `continue` skips to the next pass. A loop whose condition never becomes false is an **infinite loop**, which is sometimes a mistake and sometimes intended (a server waiting for requests).

The **loop variable** declared in a `for` header exists only inside that loop. This idea, called **scope** (the part of the code where a name is visible), applies to every block: a variable declared inside `{ }` disappears at the closing brace.

## Concept: Methods

A **method** is a named, reusable block of code. Its declaration has a **return type**, a name and a list of **parameters** (the inputs):

```text
static int larger(int left, int right) { ... }
 ^       ^   ^       ^
 |       |   |       parameters: type + name
 |       |   method name (camelCase, usually a verb)
 |       return type (void = returns nothing)
 belongs to the class (until we meet objects)
```

When you call a method, the values you pass (**arguments**) are copied into the parameters. Java is always **pass-by-value**: a method receives a copy of each argument. Changing a primitive parameter inside the method never changes the caller's variable.

**Overloading** means several methods with the same name and different parameter lists. The compiler picks the one that fits the arguments. The return type alone cannot distinguish overloads.

Each method call creates a **stack frame**: a block of memory holding that call's parameters and local variables. The frame is discarded when the method returns.

## Concept: Recursion

A method may call itself. This is **recursion**. A recursive method needs a **base case** (an input answered directly, with no further call) and a **recursive case** that moves toward the base case. For example `factorial(n)` is `n * factorial(n - 1)`, with `factorial(0)` defined as 1. If the base case is missing or never reached, the calls pile up until the JVM throws `StackOverflowError`.

## Code examples

### Find the larger value

```java title="Find the larger value"
public class Main {
    static int larger(int left, int right) {
        if (left > right) {
            return left;
        }
        return right;
    }

    public static void main(String[] args) {
        for (int value = 1; value <= 3; value++) {
            System.out.println(larger(value, 2));
        }
    }
}
```
```output
2
2
3
```
> The method returns an int, and the for loop calls it once per iteration. return ends the method immediately and hands a value back.

### if / else if and the ternary operator

```java title="Branching on a score"
public class Main {
    static String grade(int score) {
        if (score >= 90) {
            return "A";
        } else if (score >= 80) {
            return "B";
        } else if (score >= 70) {
            return "C";
        } else {
            return "F";
        }
    }

    public static void main(String[] args) {
        int[] scores = {95, 80, 79, 40};
        for (int s : scores) {
            System.out.println(s + " -> " + grade(s));
        }
        int age = 17;
        System.out.println(age >= 18 ? "adult" : "minor");
    }
}
```
```output
95 -> A
80 -> B
79 -> C
40 -> F
minor
```
> Only the first matching branch runs, so the order of the tests matters. The int[] and the enhanced for loop are previewed here; arrays have their own lesson.

### Short-circuit evaluation

```java title="&& stops early"
public class Main {
    static boolean check(String name, boolean result) {
        System.out.println("checking " + name);
        return result;
    }

    public static void main(String[] args) {
        boolean a = check("left", false) && check("right", true);
        boolean b = check("left", true) || check("right", false);
        System.out.println(a + " " + b);

        int x = 0;
        if (x != 0 && 10 / x > 1) {
            System.out.println("big");
        } else {
            System.out.println("no division happened");
        }
    }
}
```
```output
checking left
checking left
false true
no division happened
```
> After the left side of && is false, and the left side of || is true, the right side is never evaluated. That is why the division by zero never occurs.

### switch: the classic form and its trap

```java title="Fall-through in a classic switch"
public class Main {
    public static void main(String[] args) {
        int day = 2;
        switch (day) {
            case 1:
                System.out.println("Mon");
            case 2:
                System.out.println("Tue");
            case 3:
                System.out.println("Wed");
                break;
            default:
                System.out.println("Other");
        }
    }
}
```
```output
Tue
Wed
```
> Without break, execution falls through into the next case. This is almost never what you want, which is the main reason for the newer arrow form.

### switch expression (Java 14+)

```java title="Arrow switch as an expression"
public class Main {
    static String dayType(int day) {
        return switch (day) {
            case 1, 2, 3, 4, 5 -> "weekday";
            case 6, 7 -> "weekend";
            default -> throw new IllegalArgumentException("Not a day: " + day);
        };
    }

    static int daysIn(String month, boolean leapYear) {
        return switch (month) {
            case "feb" -> {
                if (leapYear) {
                    yield 29;
                }
                yield 28;
            }
            case "apr", "jun", "sep", "nov" -> 30;
            default -> 31;
        };
    }

    public static void main(String[] args) {
        System.out.println(dayType(3));
        System.out.println(dayType(6));
        System.out.println(daysIn("feb", true));
        System.out.println(daysIn("jun", false));
        System.out.println(daysIn("jan", false));
    }
}
```
```output
weekday
weekend
29
30
31
```
> There is no fall-through. Several labels share one arm, and a block arm produces its value with yield. The switch itself is the value returned.

### while, do-while, for, break and continue

```java title="Four ways to loop"
public class Main {
    public static void main(String[] args) {
        int n = 1;
        while (n <= 3) {
            System.out.print(n + " ");
            n++;
        }
        System.out.println();

        int tries = 10;
        do {
            System.out.println("runs once even though 10 > 3");
            tries++;
        } while (tries < 3);

        for (int i = 1; i <= 10; i++) {
            if (i % 2 == 0) {
                continue;          // skip even numbers
            }
            if (i > 7) {
                break;             // stop completely
            }
            System.out.print(i + " ");
        }
        System.out.println();

        for (int row = 1; row <= 3; row++) {          // nested loops
            for (int col = 1; col <= 3; col++) {
                System.out.print(row * col + "\t");
            }
            System.out.println();
        }
    }
}
```
```output
1 2 3 
runs once even though 10 > 3
1 3 5 7 
1	2	3	
2	4	6	
3	6	9	
```
> while checks first, do-while checks last. continue jumps to the next pass, break leaves the loop. In nested loops, the inner loop restarts completely for every pass of the outer one.

### Methods, overloading and pass-by-value

```java title="Overloads and copies"
public class Main {
    static int add(int a, int b) {
        return a + b;
    }

    static double add(double a, double b) {
        return a + b;
    }

    static String add(String a, String b) {
        return a + b;
    }

    static void tryToChange(int number) {
        number = 99;          // changes only the method's own copy
    }

    public static void main(String[] args) {
        System.out.println(add(2, 3));
        System.out.println(add(2.5, 3.0));
        System.out.println(add("Ja", "va"));

        int mine = 5;
        tryToChange(mine);
        System.out.println(mine);
    }
}
```
```output
5
5.5
Java
5
```
> The compiler chooses the overload from the argument types. The caller's variable is untouched because only a copy of its value was passed.

### Recursion in action

```java title="Factorial and the base case"
public class Main {
    static long factorial(int n) {
        if (n <= 1) {
            return 1;                    // base case
        }
        return n * factorial(n - 1);     // recursive case, closer to the base
    }

    public static void main(String[] args) {
        for (int i = 0; i <= 5; i++) {
            System.out.println(i + "! = " + factorial(i));
        }
        System.out.println("20! = " + factorial(20));
    }
}
```
```output
0! = 1
1! = 1
2! = 2
3! = 6
4! = 24
5! = 120
20! = 2432902008176640000
```
> factorial(3) waits for factorial(2), which waits for factorial(1). Once the base case answers, each waiting call finishes in reverse order. 21! no longer fits in a long.

### When recursion never ends

```java title="StackOverflowError" throws
public class Main {
    static int broken(int n) {
        return broken(n + 1);      // no base case
    }

    public static void main(String[] args) {
        System.out.println("before");
        broken(1);
        System.out.println("never printed");
    }
}
```
```output
before
```
> The program ends with an uncaught StackOverflowError (printed on the error stream, not shown here) because every call adds a stack frame and the stack has a limited size.

## Common mistakes and gotchas

**Using `=` instead of `==` in a condition.** `if (x = 5)` does not compile, because an assignment has the type of its value:

```text
error: incompatible types: int cannot be converted to boolean
```

(With `boolean` variables, `if (flag = true)` does compile and silently assigns. Write `if (flag)`.)

**Comparing strings with `==`.** `==` on objects compares whether they are the very same object, not whether their text is equal. Use `a.equals(b)`. The [Strings and Text](lesson:strings-and-text) lesson explains why `==` sometimes appears to work.

**A semicolon straight after the condition.** `if (x > 5);` ends the `if` with an empty statement, so the block below always runs. The same goes for `while (...);`.

**Forgetting `break` in a classic `switch`.** Execution falls through into the next case (see the example above). Prefer the arrow form.

**Off-by-one errors.** `i <= n` versus `i < n` decides whether the last item is included. For a loop over `n` items counted from 0, the condition is `i < n`.

**An infinite loop** because the loop variable is never updated, or is updated in the wrong direction. If a program hangs, press Ctrl+C in the terminal.

**A missing return.** A non-void method must return on every path:

```text
error: missing return statement
```

**Believing a method can change the caller's primitive.** It cannot, since it only has a copy.

**Missing base case, or a recursive case that does not shrink.** Both end in `StackOverflowError`.

**Dangling else.** An `else` belongs to the nearest `if`, whatever the indentation suggests. Braces make the meaning visible.

## Under the hood

**Short-circuiting is compiled into jumps.** `a && b` becomes "evaluate `a`; if false, jump past `b`". That is why it is a guarantee of the language and not an optimization.

**`switch` is compiled to a jump table.** For dense integer cases the compiler emits a `tableswitch` bytecode instruction (an array lookup), and for sparse values a `lookupswitch` (a binary search). A switch on a `String` is compiled using the string's hash code followed by an `equals` check. Neither is a chain of `if`s, so `switch` can be faster than a long `else if` ladder, though readability is the real reason to choose it.

**Each call is a stack frame.** The JVM keeps, per thread, a stack of frames. A frame holds the method's parameters, local variables and working data. `factorial(3)` looks like this at the deepest point:

```text
top of stack
+---------------------------+
| factorial(1)  n=1         |  <- base case returns 1
| factorial(2)  n=2         |  waiting: 2 * ?
| factorial(3)  n=3         |  waiting: 3 * ?
| main          i=3 ...     |
+---------------------------+
bottom of stack
```

A frame is small, but the stack is limited: by default about 1 MB per thread on common 64-bit platforms (the `-Xss` option changes it). That allows somewhere in the order of ten thousand frames for simple methods, so very deep recursion fails.

**Java does not optimize tail calls.** Some languages turn a recursive call in last position into a loop. The JVM does not guarantee this, so a deep recursion that would be fine elsewhere can overflow in Java. When the depth can be large, write a loop.

**Pass-by-value, precisely.** Java always copies the argument. For a primitive the copy is the value. For an object the copy is the **reference**, a handle to the same object, so a method can modify the object it refers to but cannot make the caller's variable point somewhere else. This clears up the old "is Java pass-by-reference?" argument: it is not.

## Best practices

* Always write braces, even for one-line bodies.
* Put the most common or most specific test first, and keep conditions free of side effects.
* Prefer **early returns** (guard clauses) to deeply nested `if` blocks.
* Prefer the **arrow `switch`** and the switch expression in new code (Java 14+). Add a `default` that throws for impossible values so bugs do not pass silently.
* Choose the loop that states your intent: `for` to count, enhanced `for` to visit every element, `while` when the number of passes depends on a condition.
* Keep methods **short and single-purpose**. If you struggle to name a method, it probably does two things.
* Name methods with verbs (`calculateTotal`, `isValid`) and boolean methods as questions (`isEmpty`, `hasNext`).
* Avoid **magic numbers**: give 3.14159 or 86400 a named constant.
* Choose recursion for naturally recursive structures (trees, divide-and-conquer). Choose a loop when the depth is unbounded.

## Practice

**Exercise 1.** Write `static boolean isEven(int n)` and use it to print the even numbers from 1 to 10.

:::hint
`n % 2 == 0`.
:::

:::solution
```java
public class Main {
    static boolean isEven(int n) {
        return n % 2 == 0;
    }

    public static void main(String[] args) {
        for (int i = 1; i <= 10; i++) {
            if (isEven(i)) {
                System.out.print(i + " ");
            }
        }
        System.out.println();
    }
}
```
```output
2 4 6 8 10 
```
:::

**Exercise 2 (FizzBuzz).** For the numbers 1 to 15, print `Fizz` for multiples of 3, `Buzz` for multiples of 5, `FizzBuzz` for multiples of both, and the number otherwise.

:::hint
Test the "both" case first. Otherwise the multiples of 15 would be caught by the multiples-of-3 branch.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 15; i++) {
            if (i % 15 == 0) {
                System.out.println("FizzBuzz");
            } else if (i % 3 == 0) {
                System.out.println("Fizz");
            } else if (i % 5 == 0) {
                System.out.println("Buzz");
            } else {
                System.out.println(i);
            }
        }
    }
}
```
```output
1
2
Fizz
4
Buzz
Fizz
7
8
Fizz
Buzz
11
Fizz
13
14
FizzBuzz
```
:::

**Exercise 3.** Write `static int sumDigits(int n)` that returns the sum of the digits of a non-negative number (`sumDigits(1234)` is `10`), using a `while` loop.

:::hint
`n % 10` is the last digit and `n / 10` removes it.
:::

:::solution
```java
public class Main {
    static int sumDigits(int n) {
        int sum = 0;
        while (n > 0) {
            sum += n % 10;
            n /= 10;
        }
        return sum;
    }

    public static void main(String[] args) {
        System.out.println(sumDigits(1234));
        System.out.println(sumDigits(0));
    }
}
```
```output
10
0
```
:::

**Exercise 4.** Write `static String season(int month)` as an arrow `switch` expression (`12, 1, 2` winter; `3, 4, 5` spring; `6, 7, 8` summer; `9, 10, 11` autumn; anything else throws `IllegalArgumentException`). Then write a recursive `static int power(int base, int exponent)`.

:::hint
For `power`, the base case is exponent 0, which gives 1.
:::

:::solution
```java
public class Main {
    static String season(int month) {
        return switch (month) {
            case 12, 1, 2 -> "winter";
            case 3, 4, 5 -> "spring";
            case 6, 7, 8 -> "summer";
            case 9, 10, 11 -> "autumn";
            default -> throw new IllegalArgumentException("Bad month: " + month);
        };
    }

    static int power(int base, int exponent) {
        if (exponent == 0) {
            return 1;
        }
        return base * power(base, exponent - 1);
    }

    public static void main(String[] args) {
        System.out.println(season(7));
        System.out.println(power(2, 10));
    }
}
```
```output
summer
1024
```
:::

**Exercise 5 (Fibonacci).** Write a recursive `fib(n)` (`fib(0)=0`, `fib(1)=1`, otherwise the sum of the two previous values) and an iterative version. Print `fib(10)` from both. Which would you use for `fib(50)`, and why?

:::hint
The recursive version recomputes the same values many times; the number of calls roughly doubles with each step up in `n`.
:::

:::solution
```java
public class Main {
    static long fibRecursive(int n) {
        if (n < 2) {
            return n;
        }
        return fibRecursive(n - 1) + fibRecursive(n - 2);
    }

    static long fibIterative(int n) {
        long previous = 0;
        long current = 1;
        for (int i = 0; i < n; i++) {
            long next = previous + current;
            previous = current;
            current = next;
        }
        return previous;
    }

    public static void main(String[] args) {
        System.out.println(fibRecursive(10));
        System.out.println(fibIterative(10));
        System.out.println(fibIterative(50));
    }
}
```
```output
55
55
12586269025
```
For `fib(50)` use the loop: the recursive version makes billions of calls because it keeps recomputing the same values, while the loop does 50 steps. Remembering earlier answers (memoization) is a standard fix and comes up in interviews.
:::

**Mini-challenge: number guessing logic.** Without reading input yet, hard-code a `secret` of `42` and an array of guesses `{50, 30, 42, 10}`. Loop over the guesses and print `too high`, `too low` or `correct!` for each, stopping the loop at the first correct guess.

:::solution
```java
public class Main {
    public static void main(String[] args) {
        int secret = 42;
        int[] guesses = {50, 30, 42, 10};
        for (int guess : guesses) {
            if (guess > secret) {
                System.out.println(guess + ": too high");
            } else if (guess < secret) {
                System.out.println(guess + ": too low");
            } else {
                System.out.println(guess + ": correct!");
                break;
            }
        }
    }
}
```
```output
50: too high
30: too low
42: correct!
```
:::

## Quick quiz

**1.** What does `int x = 5; if (x > 3 || 10 / (x - 5) > 1) { ... }` do when evaluated?

:::answer
It runs the block with no error. `x > 3` is true, so `||` short-circuits and `10 / (x - 5)`, which would be a division by zero, is never evaluated.
:::

**2.** In a classic `switch`, what happens if you forget `break` at the end of a case?

:::answer
Execution falls through and runs the statements of the next case as well, until a `break` or the end of the switch.
:::

**3.** What is the difference between `while` and `do-while`?

:::answer
`while` tests its condition before each pass and may run zero times. `do-while` tests after each pass, so the body always runs at least once.
:::

**4.** A method changes its `int` parameter. Does the caller's variable change?

:::answer
No. Java passes a copy of the value, so the method changes only its own copy.
:::

**5.** What is the base case of a recursive method for, and what happens without one?

:::answer
The base case is an input that is answered without another recursive call, so the recursion can stop. Without it (or if the calls never move toward it), frames keep accumulating until the JVM throws `StackOverflowError`.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* Is Java pass-by-value or pass-by-reference? (Fresher, extremely common.) *Always by value; for objects the value is a reference. The interviewer wants you to show you can demonstrate it, for example by explaining why a swap method cannot work.*
* Difference between `break`, `continue` and `return`. *Leave the loop, skip to the next pass, leave the method.*
* What is method overloading, and how does it differ from overriding? *Overloading is compile-time selection by parameter types; overriding comes with inheritance.*
* Compare the classic `switch` and the Java 14+ switch expression. *No fall-through, multiple labels, returns a value, exhaustive.*
* Write FizzBuzz, reverse a number, check whether a number is prime. *Warm-up coding questions: they test loops, `%` and tidy boundary handling.*
* Recursion versus iteration: when would you pick each, and what is a stack overflow? *Depth limits, no tail-call optimization in Java, memoization.*

## Summary

* Conditions use `boolean` expressions; `&&` and `||` short-circuit. Use braces always.
* Prefer arrow `switch` (Java 14+): no fall-through, can return a value.
* `for` counts, enhanced `for` visits, `while` waits for a condition, `do-while` runs at least once.
* Methods take copies of their arguments (pass-by-value); overloads are chosen by parameter types.
* Recursion needs a base case and a step toward it; each call uses a stack frame, and Java does no tail-call optimization.

Next: [Classes and Objects](lesson:classes-and-objects) lets you create your own types, and [Arrays and Collections](lesson:arrays-and-collections) shows how to hold many values at once.

## References

* [JEP 361: Switch Expressions](https://openjdk.org/jeps/361) (Java 14).
* [Java Language Specification, SE 25: Blocks, Statements and Patterns (chapter 14)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-14.html)
* [Java Language Specification, SE 25: Methods (section 8.4)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html#jls-8.4)
* [Java Virtual Machine Specification, SE 25: frames and the stack](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html#jvms-2.6)
