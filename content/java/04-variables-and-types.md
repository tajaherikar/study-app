---
title: Variables and Types
description: Store and name values with Java's static type system: primitive types, strings, casting, overflow, var, constants, comments and naming conventions.
difficulty: BEGINNER
estimatedTime: 60
order: 4
---

## Why this matters

A program that cannot remember anything can only print fixed text. Variables let it hold a score, a price or a name, change it, and use it later. Java's type system also catches a whole class of mistakes before the program ever runs, which is a large part of why big Java codebases stay maintainable.

## Prerequisites

* [Your First Java Program](lesson:first-program): you can write, compile and run a `Main` class.

## Concept: Variables and types

A **variable** is a named place in memory that holds a value. You **declare** it by stating its **type** and its name, and you usually **initialize** it (give it a first value) at the same time:

```text
type name = value;
int  score = 10;
```

A **type** says what kind of value a variable can hold, and therefore what you can do with it. Java is **statically typed**: every variable has a type that is fixed at compile time, and the compiler rejects code that mixes types incorrectly. `int score = "ten";` never gets as far as running.

The `=` sign is **assignment**, not mathematical equality: it means "evaluate the right side, then store the result in the variable on the left".

## Concept: Primitive types

Java has eight **primitive types**. They hold simple values directly, and they are always written in lowercase.

| Type | Holds | Size | Range or notes |
|---|---|---|---|
| `byte` | whole number | 8 bits | -128 to 127 |
| `short` | whole number | 16 bits | -32,768 to 32,767 |
| `int` | whole number | 32 bits | about ±2.1 billion (the default for whole numbers) |
| `long` | whole number | 64 bits | about ±9.2 × 10^18 |
| `float` | decimal number | 32 bits | about 7 significant digits |
| `double` | decimal number | 64 bits | about 15-16 significant digits (the default for decimals) |
| `char` | one UTF-16 character unit | 16 bits | `'A'`, `'7'`, `'\n'` (single quotes) |
| `boolean` | `true` or `false` | not fixed by the language | used for conditions |

Rules of thumb for now: use `int` for whole numbers, `double` for decimals, `boolean` for yes/no, and `long` when `int` is not big enough.

**Literals** are values written directly in code. A whole-number literal is an `int` unless it ends in `L` (`3_000_000_000L` is a `long`). A decimal literal is a `double` unless it ends in `f` (`1.5f` is a `float`). Underscores in numbers (`1_000_000`) are allowed for readability. `0xFF` is hexadecimal and `0b1010` is binary.

`String` is not a primitive. It is a **class** (a type defined by Java's library) that holds text, which is why it starts with a capital letter. Strings are covered in depth in a later lesson. For now: `"text"` in double quotes, and `+` joins strings together.

## Concept: Arithmetic and the traps in it

The arithmetic operators are `+ - * / %`. `%` is the **remainder** (7 % 3 is 1). Two behaviours surprise almost every beginner.

**Integer division drops the fraction.** When both sides are whole numbers, the result is a whole number: `7 / 2` is `3`, not `3.5`. If either side is a `double`, the division is a decimal division.

**Decimals are binary approximations.** `double` stores numbers in binary, and some decimal fractions such as 0.1 have no exact binary form, so tiny errors appear. This is not a Java bug; every language that uses IEEE 754 doubles behaves the same way.

## Concept: Casting and conversion

Sometimes a value of one type has to become another type.

* **Widening** goes from a smaller to a larger type (`int` to `long`, `int` to `double`). It is always safe, so Java does it automatically.
* **Narrowing** goes from larger to smaller (`double` to `int`, `long` to `int`). It can lose information, so Java makes you say so explicitly with a **cast**, a type name in parentheses: `(int) 3.99`.

Narrowing a decimal to a whole number **truncates** (cuts off the fraction, it does not round). Narrowing between whole-number types keeps only the low-order bits, which can change the value completely.

## Concept: var, final, comments and naming

* **`var`** (Java 10+) asks the compiler to infer the type from the right-hand side: `var count = 10;` is exactly `int count = 10;`. The variable is still statically typed. `var` works only for local variables with an initializer.
* **`final`** marks a variable that can be assigned once. Use it for constants. A constant that belongs to the whole program is conventionally written in `UPPER_SNAKE_CASE`.
* **Comments** are notes for humans that the compiler ignores: `// to the end of the line`, or `/* across several lines */`. A third form, `/** ... */`, is a **Javadoc** comment that tools turn into documentation.
* **Naming conventions** (not enforced by the compiler, but followed by virtually all Java code): variables and methods use `camelCase` (`totalPrice`), classes use `PascalCase` (`BankAccount`), constants use `UPPER_SNAKE_CASE` (`MAX_RETRIES`). Names may contain letters, digits, `_` and `$` but cannot start with a digit and cannot be a **keyword** such as `class` or `int`.

## Code examples

### Declaring typed values

```java title="Declare typed values"
public class Main {
    public static void main(String[] args) {
        int attempts = 3;
        double price = 12.5;
        boolean available = true;
        String topic = "Java";
        final int maxAttempts = 5;

        System.out.println(topic + ": " + attempts + "/" + maxAttempts);
        System.out.println(available);
        System.out.println(price);
    }
}
```
```output
Java: 3/5
true
12.5
```
> The declared type constrains which values can be assigned to each variable. final stops maxAttempts from being reassigned.

### Changing a variable

```java title="Assignment changes the stored value"
public class Main {
    public static void main(String[] args) {
        int score = 10;
        System.out.println("Start: " + score);

        score = score + 5;   // read 10, add 5, store 15
        System.out.println("After +5: " + score);

        score += 5;          // shorthand for score = score + 5
        score++;             // shorthand for score = score + 1
        System.out.println("After += and ++: " + score);
    }
}
```
```output
Start: 10
After +5: 15
After += and ++: 21
```
> The right side is evaluated first, using the old value, and the result is stored back into the variable.

### Integer division, remainder and decimals

```java title="Arithmetic traps"
public class Main {
    public static void main(String[] args) {
        System.out.println(7 / 2);        // both int: fraction dropped
        System.out.println(7 / 2.0);      // one double: decimal division
        System.out.println(7 % 3);        // remainder
        System.out.println(0.1 + 0.2);    // binary approximation
        System.out.println(0.1 + 0.2 == 0.3);
    }
}
```
```output
3
3.5
1
0.30000000000000004
false
```
> Never compare doubles with ==. For money, use whole cents in a long, or BigDecimal (covered later).

### Casting and overflow

```java title="Casting, truncation and overflow"
public class Main {
    public static void main(String[] args) {
        double d = 3.99;
        int truncated = (int) d;                 // cuts off .99, does not round
        long big = 3_000_000_000L;               // too big for an int, so the L is required
        int tooSmall = (int) big;                // narrowing keeps only the low 32 bits

        System.out.println(truncated);
        System.out.println(tooSmall);

        int max = Integer.MAX_VALUE;
        System.out.println(max);
        System.out.println(max + 1);             // overflow wraps around silently
        System.out.println((byte) 200);          // 200 does not fit in -128..127

        int i = 5;
        double widened = i;                      // widening needs no cast
        System.out.println(widened);
    }
}
```
```output
3
-1294967296
2147483647
-2147483648
-56
5.0
```
> Integer arithmetic never throws on overflow: it wraps around. The result of max + 1 is the smallest int. If the range matters, use Math.addExact, which throws ArithmeticException instead.

### char is a number in disguise

```java title="char and text"
public class Main {
    public static void main(String[] args) {
        char letter = 'a';
        System.out.println(letter);
        System.out.println(letter + 1);          // arithmetic promotes char to int
        System.out.println((char) (letter + 1)); // cast back to char
        System.out.println("Total: " + 1 + 2);   // evaluated left to right: text, so text
        System.out.println(1 + 2 + " total");    // 1 + 2 is numeric first
    }
}
```
```output
a
98
b
Total: 12
3 total
```
> A char stores a numeric code. Arithmetic on a char produces an int, so cast it back if you want a character. + joins as soon as one side is a String, and evaluation goes left to right.

### var and a constant

```java title="var and final"
public class Main {
    public static void main(String[] args) {
        final double TAX_RATE = 0.2;   // constant: UPPER_SNAKE_CASE
        var net = 50.0;                // inferred as double
        var name = "Ada";              // inferred as String
        double gross = net * (1 + TAX_RATE);
        System.out.println(name + " pays " + gross);
    }
}
```
```output
Ada pays 60.0
```
> var saves typing, not safety: net is a double for its whole life. Use it when the type is obvious from the right-hand side.

## Common mistakes and gotchas

**Assigning a larger type to a smaller one without a cast.** `int x = 3.9;` fails with:

```text
error: incompatible types: possible lossy conversion from double to int
```

Add a cast only when you really mean to lose the fraction: `int x = (int) 3.9;`.

**A number literal that is too big for `int`.** `int big = 3000000000;` fails with `error: integer number too large`. Write `3000000000L` and store it in a `long`.

**Reading a variable before giving it a value.** Local variables have no default value:

```text
error: variable x might not have been initialized
```

**Reassigning a `final` variable:** `error: cannot assign a value to final variable x`.

**Declaring a name twice** in the same scope: `error: variable x is already defined in method main(String[])`.

**Using the wrong quotes.** `'a'` is a `char` (exactly one character). `"a"` is a `String`. `char c = "a";` fails with `incompatible types: String cannot be converted to char`.

**Confusing `=` and `==`.** `=` assigns, `==` compares. The comparison operators, and the trap of comparing strings with `==`, come in the next lessons.

**Expecting `/` to round.** `5 / 2` is `2`. If you want `2.5`, make one operand a `double`: `5 / 2.0`.

**Silent overflow.** `int` arithmetic that exceeds about 2.1 billion wraps around to a negative number without any warning. Counting seconds, money in cents, file sizes and IDs are common places where a `long` is the right choice from the start.

## Under the hood

**Where variables live.** Local variables (declared inside a method) and their primitive values live on the **stack**, a per-thread region of memory that is created when a method is called and discarded when it returns. That is why a local variable does not exist outside its method. Objects, including strings, live on the **heap**. A `String` variable holds a **reference** (an address-like handle) to the object, not the characters themselves. Primitive variables hold the value directly. This distinction explains why two `String` variables can refer to the same object, a point that matters a great deal in later lessons.

```text
 stack (method main)            heap
 +----------------------+
 | int score  = 21      |
 | double price = 12.5  |
 | String topic  --------------> "Java"  (a String object)
 +----------------------+
```

**Two's complement.** Integers are stored in binary two's complement, where the leftmost bit is the sign. In 32 bits, the largest `int` is `0111...1` and adding one carries into the sign bit, giving `1000...0`, which is -2,147,483,648. That is the whole mechanism behind overflow. `Math.abs(Integer.MIN_VALUE)` is still negative for the same reason.

**IEEE 754.** `float` and `double` follow the IEEE 754 standard: a sign, an exponent and a binary fraction. Fractions that are sums of powers of two (0.5, 0.25) are exact; 0.1 is a repeating binary fraction, so it is rounded.

**`var` is compile-time only.** The compiler writes the inferred type into the class file. At run time there is no difference between `var n = 10` and `int n = 10`.

**Compile-time constants.** A `final` variable initialized with a constant expression is inlined by the compiler wherever it is used.

## Best practices

* Choose the most specific meaningful **name**: `totalPrice` rather than `x` or `tp`. A good name removes the need for a comment.
* Declare a variable **as late as possible and in the smallest scope**, ideally at its first use.
* Prefer `final` for values that should not change. Fewer things that can change means fewer bugs.
* Use `int` and `double` by default. `byte`, `short` and `float` are for specific cases (large arrays, binary file formats, graphics).
* Use `long` for counts and identifiers that may outgrow 2 billion, and for timestamps in milliseconds.
* **Never use `double` or `float` for money.** Store cents in a `long`, or use `BigDecimal`.
* Use `var` when the right-hand side makes the type obvious (`var names = new ArrayList<String>()`). Avoid it when the type would be unclear to a reader (`var x = compute();`).
* Use `Math.addExact`, `Math.multiplyExact` and `Math.toIntExact` where overflow would be a real bug.
* Write comments to explain **why**, not **what** the code obviously does.

## Practice

**Exercise 1.** Declare an `int` named `age` and a `String` named `name`, and print `Ada is 36 years old.` using both variables.

:::hint
Join the pieces with `+`.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        int age = 36;
        String name = "Ada";
        System.out.println(name + " is " + age + " years old.");
    }
}
```
```output
Ada is 36 years old.
```
:::

**Exercise 2.** Predict the output without running it, then check.

```java
public class Main {
    public static void main(String[] args) {
        int a = 10;
        int b = 4;
        System.out.println(a / b);
        System.out.println(a % b);
        System.out.println((double) a / b);
        System.out.println((double) (a / b));
    }
}
```

:::solution
The output is `2`, `2`, `2.5`, `2.0`. In the third line the cast applies to `a` first, so the division is decimal. In the fourth line the integer division happens first (giving `2`), and only then is the result turned into a `double`.

```java
public class Main {
    public static void main(String[] args) {
        int a = 10;
        int b = 4;
        System.out.println(a / b);
        System.out.println(a % b);
        System.out.println((double) a / b);
        System.out.println((double) (a / b));
    }
}
```
```output
2
2
2.5
2.0
```
:::

**Exercise 3.** Swap the values of two `int` variables `x` and `y` without any extra library help, then print both.

:::hint
You need a third variable to hold one value temporarily.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        int x = 3;
        int y = 8;
        int temp = x;
        x = y;
        y = temp;
        System.out.println(x + " " + y);
    }
}
```
```output
8 3
```
:::

**Exercise 4.** A shop sells an item for 4.99 and a customer buys 3. Compute the total in cents using only `int` variables and print `1497`. Explain in a comment why this avoids the floating-point problem.

:::hint
Store the price as `499` cents.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        int priceInCents = 499;
        int quantity = 3;
        // Whole numbers are exact in binary, so there is no rounding error.
        int totalInCents = priceInCents * quantity;
        System.out.println(totalInCents);
    }
}
```
```output
1497
```
:::

**Exercise 5.** Convert 1,000,000 hours into seconds. First do it with `int`, observe the problem, then fix it.

:::hint
1,000,000 × 3600 is larger than `Integer.MAX_VALUE`. Make at least one operand a `long` before the multiplication happens.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        int wrong = 1_000_000 * 3600;          // overflows
        long right = 1_000_000L * 3600;        // the L makes the whole multiplication long
        System.out.println(wrong);
        System.out.println(right);
    }
}
```
```output
-694967296
3600000000
```
A common mistake is `long right = 1_000_000 * 3600;`: the multiplication is still done in `int` and overflows before the result is widened.
:::

**Mini-challenge: temperature converter.** Store 36.6 in a `double` named `celsius`. Compute Fahrenheit (`celsius * 9 / 5 + 32`). Print the exact line `36.6 C = 97.88 F`. If the output shows many extra digits, look up `Math.round` and think about how to keep two decimals.

:::solution
```java
public class Main {
    public static void main(String[] args) {
        double celsius = 36.6;
        double fahrenheit = celsius * 9 / 5 + 32;
        double rounded = Math.round(fahrenheit * 100) / 100.0;
        System.out.println(celsius + " C = " + rounded + " F");
    }
}
```
```output
36.6 C = 97.88 F
```
`Math.round` returns a `long`, so dividing by `100.0` (not `100`) keeps the division decimal. Formatted printing with `String.format` is the cleaner tool, and arrives in a later lesson.
:::

## Quick quiz

**1.** What is the value of `7 / 2 * 2.0`?

:::answer
`6.0`. Evaluation is left to right: `7 / 2` is integer division giving `3`, and `3 * 2.0` is `6.0`.
:::

**2.** What does `int x = (int) 9.99;` store?

:::answer
`9`. Casting a decimal to `int` truncates, it does not round.
:::

**3.** Why does `long big = 3000000000;` fail to compile?

:::answer
The literal `3000000000` is an `int` literal and is too large for an `int`, so the error occurs before the assignment to `long` is considered. Write `3000000000L`.
:::

**4.** Is `var` the same as a dynamically typed variable such as in JavaScript?

:::answer
No. `var` only asks the compiler to infer the type once. The variable stays statically typed, and `var x = 5; x = "five";` does not compile.
:::

**5.** What does `System.out.println('a' + 1);` print, and why?

:::answer
`98`. Arithmetic on a `char` promotes it to `int` (the code of `'a'` is 97), so the result is an `int`, not a `char`.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What are the primitive types in Java, and what are their sizes? (Fresher, very common.) *Expect the table above; the interviewer also listens for "default is int and double".*
* What is the difference between a primitive and an object/reference type? *Value held directly versus a handle to a heap object; null is possible only for references.*
* What happens on integer overflow? *It wraps silently; mention `Math.addExact`.*
* Why can `0.1 + 0.2 != 0.3`, and how would you handle money? *IEEE 754 binary representation; use `BigDecimal` or integer cents.*
* Explain implicit versus explicit casting, and what `byte b = 10; b = b + 1;` does. *It fails to compile, because `b + 1` is an `int`; `b += 1` compiles because compound assignment includes an implicit cast.*

## Summary

* A variable has a type, a name and a value; Java checks types at compile time.
* Eight primitives; use `int`, `double`, `boolean` and `long` most of the time. `String` is a class, not a primitive.
* Integer division truncates, `%` is the remainder, `double` is approximate.
* Widening is automatic; narrowing needs a cast and can lose data; integer overflow wraps silently.
* `var` infers a local variable's type (Java 10+); `final` prevents reassignment.
* Names: `camelCase` for variables and methods, `PascalCase` for classes, `UPPER_SNAKE_CASE` for constants.

Next: [Operators and Expressions](lesson:operators-and-expressions), the rules for combining values.

## References

* [Java Language Specification, SE 25: Types, Values, and Variables (chapter 4)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html)
* [Java Language Specification, SE 25: Conversions and Contexts (chapter 5)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-5.html)
* [JEP 286: Local-Variable Type Inference](https://openjdk.org/jeps/286) (Java 10)
* [Oracle Java tutorial: Primitive Data Types](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/datatypes.html)
