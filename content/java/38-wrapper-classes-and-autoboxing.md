---
title: Wrapper Classes and Autoboxing
description: Understand Integer, Double, Boolean and the other wrapper classes, autoboxing and unboxing, the Integer cache, null and equality traps, number parsing and conversion, and overflow-safe arithmetic.
difficulty: INTERMEDIATE
estimatedTime: 60
order: 38
---

## Why this matters

Java has two worlds: **primitives** (`int`, `double`, `boolean`) that are fast and simple, and **objects** that can be `null`, have methods and can live in collections. Generics and collections work only with objects, so `List<int>` is illegal and you write `List<Integer>`. The bridge between the worlds is the **wrapper classes** and the compiler's automatic conversion, **autoboxing**. It is convenient, and it hides some of Java's best-known traps: `==` on `Integer` that is true for 127 and false for 128, a `NullPointerException` from a line that "only does arithmetic", and silent slowness in loops. These show up in interviews constantly.

## Prerequisites

* [Variables and Data Types](lesson:variables-and-types): the eight primitive types.
* [Operators and Expressions](lesson:operators-and-expressions): overflow and integer arithmetic.
* [The Object Class](lesson:object-class): `equals`, `hashCode` and `==` for objects.
* [Generics](lesson:generics): why type arguments must be objects.

## Concept: One wrapper per primitive

| Primitive | Wrapper |
|---|---|
| `byte` `short` `int` `long` | `Byte` `Short` `Integer` `Long` |
| `float` `double` | `Float` `Double` |
| `char` | `Character` |
| `boolean` | `Boolean` |

The numeric wrappers extend the abstract class `Number`, which provides `intValue()`, `doubleValue()` and so on. Wrappers are **immutable** (like `String`), `final`, and they are *value-based classes*. Each offers useful static methods: parsing, comparing, converting, constants (`Integer.MAX_VALUE`), and bit tools.

## Concept: Autoboxing and unboxing

The compiler converts automatically between primitive and wrapper:

```text
Integer boxed = 42;      // autoboxing:  Integer.valueOf(42)
int plain = boxed;       // unboxing:    boxed.intValue()
```

It happens when assigning, passing arguments, returning values, putting numbers in collections and in arithmetic with wrappers. It is only syntax sugar: the compiler inserts `valueOf` and `xxxValue()` calls.

## Concept: The Integer cache

`Integer.valueOf(int)` returns **cached, shared objects** for values from **-128 to 127**, and creates a new object otherwise. The same applies to `Long`, `Short`, `Byte`, `Character` (0 to 127) and `Boolean`. That makes `==` on wrappers unreliable: it compares **references**, not values. Compare wrapper objects with `equals`, or unbox them first.

## Concept: null and unboxing

A primitive cannot be `null`, a wrapper can. Unboxing a `null` throws a `NullPointerException`. That is also the reason to be careful when a `Map<String, Integer>` lookup returns `null` for a missing key, and you assign it to an `int`.

## Code examples

### Boxing and unboxing

```java title="Autoboxing in action"
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Integer a = 10;                 // boxing
        int b = a + 5;                  // unboxing, then addition
        Integer c = b;                  // boxing again
        System.out.println(a + " " + b + " " + c);

        List<Integer> numbers = new ArrayList<>();
        numbers.add(7);                 // int boxed to Integer
        numbers.add(Integer.valueOf(8));
        int first = numbers.get(0);     // unboxed
        System.out.println(first + numbers.get(1));

        Number n = 3.75;                // a Double is a Number
        System.out.println(n.intValue() + " " + n.doubleValue());
    }
}
```
```output
10 15 15
15
3 3.75
```
> You rarely write valueOf yourself: the compiler does. intValue() on a Double truncates toward zero.

### The Integer cache and ==

```java title="The famous == trap"
public class Main {
    public static void main(String[] args) {
        Integer a = 127;
        Integer b = 127;
        System.out.println(a == b);

        Integer c = 128;
        Integer d = 128;
        System.out.println(c == d);
        System.out.println(c.equals(d));
        System.out.println(c.intValue() == d);
    }
}
```
```output
true
false
true
true
```
> Values from -128 to 127 are shared, so == happens to work there; 128 and above creates distinct objects, so == is false even though the numbers are equal. Always use equals for wrappers, or unbox one side (the last line) so that the numbers are compared.

### equals checks the type too

```java title="Same number, different wrapper"
public class Main {
    public static void main(String[] args) {
        Long big = 127L;
        System.out.println(big.equals(127L));
        System.out.println(big.equals(127));
        System.out.println(Integer.valueOf(1).equals(1L));
        System.out.println(big.longValue() == 127);
        System.out.println(Integer.valueOf(1).hashCode() + " " + Boolean.TRUE.hashCode());
    }
}
```
```output
true
false
false
true
1 1231
```
> A Long is never equal to an Integer, even for the same number. Comparing the primitive values with == works because both sides are widened to long.

### NullPointerException from unboxing

```java title="NullPointerException from arithmetic"
import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> stock = new HashMap<>();
        stock.put("pens", 5);

        try {
            int missing = stock.get("ink");           // get returns null, unboxing fails
            System.out.println(missing);
        } catch (NullPointerException e) {
            System.out.println("NullPointerException when unboxing null");
        }

        int safe = stock.getOrDefault("ink", 0);
        System.out.println(safe);

        Integer maybe = null;
        boolean flag = true;
        try {
            int result = flag ? maybe : 0;            // unboxes maybe
            System.out.println(result);
        } catch (NullPointerException e) {
            System.out.println("NullPointerException in the conditional");
        }
    }
}
```
```output
NullPointerException when unboxing null
0
NullPointerException in the conditional
```
> Assigning a null wrapper to a primitive fails at run time, not at compile time. Use getOrDefault, containsKey or Optional. In a conditional expression, when one operand is a primitive and the other a wrapper, the wrapper is unboxed, even when it is the chosen branch.

### Parsing and converting text

```java title="Parsing numbers and radixes"
public class Main {
    public static void main(String[] args) {
        System.out.println(Integer.parseInt("42") + 1);
        System.out.println(Integer.parseInt("+5") + Integer.parseInt("-5"));
        System.out.println(Double.parseDouble("3.5e2"));
        System.out.println(Boolean.parseBoolean("TRUE") + " " + Boolean.parseBoolean("yes"));

        for (String text : new String[] {"abc", " 5", "", "2147483648"}) {
            try {
                Integer.parseInt(text);
            } catch (NumberFormatException e) {
                System.out.println(e.getMessage());
            }
        }

        System.out.println(Integer.toBinaryString(10));
        System.out.println(Integer.toHexString(255));
        System.out.println(Integer.toString(255, 2));
        System.out.println(Integer.parseInt("ff", 16));
        System.out.println(String.valueOf(3.0) + Integer.toString(7));
    }
}
```
```output
43
0
350.0
true false
For input string: "abc"
For input string: " 5"
For input string: ""
For input string: "2147483648"
1010
ff
11111111
255
3.07
```
> parseInt accepts an optional sign but no spaces (use trim() first), and throws NumberFormatException with the offending text. parseBoolean is true only for "true" ignoring case; every other text, including "yes", gives false without any error. Integer has radix conversions for binary, hexadecimal and anything up to base 36.

### Useful static methods and constants

```java title="Constants and helpers"
public class Main {
    public static void main(String[] args) {
        System.out.println(Integer.MAX_VALUE + " " + Integer.MIN_VALUE);
        System.out.println(Long.MAX_VALUE);
        System.out.println(Integer.compare(3, 7) + " " + Integer.compare(7, 7));
        System.out.println(Integer.max(3, 7) + " " + Integer.sum(3, 7));
        System.out.println(Character.isDigit('7') + " " + Character.isLetter('x') + " " + Character.getNumericValue('7'));
        System.out.println(Character.toUpperCase('q') + " " + (char) ('a' + 1));
        System.out.println(Integer.bitCount(255) + " " + Integer.reverse(1) );
        System.out.println(Double.isNaN(0.0 / 0.0) + " " + Double.isInfinite(1 / 0.0));
    }
}
```
```output
2147483647 -2147483648
9223372036854775807
-1 0
7 10
true true 7
Q b
8 -2147483648
true true
```
> Integer.compare is the safe way to write a comparator (no subtraction overflow, see the sorting lesson). Integer.max and sum are method-reference friendly: reduce(0, Integer::sum). Integer.reverse reverses the bits, so the lowest set bit becomes the highest, which is the sign bit.

### Floating point oddities

```java title="NaN, negative zero and equals"
public class Main {
    public static void main(String[] args) {
        double nan = Double.NaN;
        System.out.println(nan == nan);
        System.out.println(Double.valueOf(nan).equals(nan));

        System.out.println(0.0 == -0.0);
        System.out.println(Double.valueOf(0.0).equals(-0.0));
        System.out.println(Double.compare(0.0, -0.0));

        System.out.println(0.1 + 0.2);
        System.out.println(0.1 + 0.2 == 0.3);
        System.out.println(Math.abs(0.1 + 0.2 - 0.3) < 1e-9);
    }
}
```
```output
false
true
true
false
1
0.30000000000000004
false
true
```
> With primitives NaN is not equal to itself and 0.0 equals -0.0. The wrapper equals and compare methods use a different, total ordering so that sorting and hash-based collections behave consistently: NaN equals NaN, and -0.0 sorts before 0.0. For money use BigDecimal or integer cents, never double. Compare doubles with a tolerance.

### Overflow

```java title="Silent overflow and exact arithmetic"
public class Main {
    public static void main(String[] args) {
        int big = Integer.MAX_VALUE;
        System.out.println(big + 1);
        System.out.println(Math.abs(Integer.MIN_VALUE));

        try {
            Math.addExact(big, 1);
        } catch (ArithmeticException e) {
            System.out.println(e.getMessage());
        }
        try {
            Math.toIntExact(3_000_000_000L);
        } catch (ArithmeticException e) {
            System.out.println(e.getMessage());
        }

        long widened = (long) big + 1;
        System.out.println(widened);
        System.out.println(1_000_000 * 1_000_000);
        System.out.println(1_000_000L * 1_000_000);
    }
}
```
```output
-2147483648
-2147483648
integer overflow
integer overflow
2147483648
-727379968
1000000000000
```
> Integer arithmetic wraps around without any warning. Math.abs of the minimum value is still negative because +2147483648 does not fit. The exact variants (addExact, multiplyExact, toIntExact) throw instead of wrapping. The last two lines show the common bug of multiplying two ints before widening: make one operand long first.

### The cost of boxing

```java title="Boxed values are objects"
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Long sumBoxed = 0L;
        for (long i = 0; i < 1_000; i++) {
            sumBoxed += i;                 // unbox, add, box a new Long each time
        }
        long sumPrimitive = 0;
        for (long i = 0; i < 1_000; i++) {
            sumPrimitive += i;
        }
        System.out.println(sumBoxed + " " + sumPrimitive);

        List<Integer> list = new ArrayList<>(List.of(10, 20, 30));
        list.remove(1);                    // remove(int index)
        list.remove(Integer.valueOf(10));  // remove(Object)
        System.out.println(list);
    }
}
```
```output
499500 499500
[30]
```
> Both loops give the same sum, but the boxed one creates a new Long object on nearly every iteration, which is far slower in hot code with millions of iterations. Use primitives for local arithmetic and primitive streams (IntStream) or specialised collections for large numeric data. The second half repeats a trap from the list lesson: on a List<Integer>, remove(1) removes the element at index 1, and you need valueOf to remove by value.

## Common mistakes and gotchas

**Comparing wrappers with `==`.** True for small cached values, false for others. Use `equals`.

**Unboxing `null`.** `NullPointerException` from `int x = map.get(key)` or from arithmetic on a null `Integer`. Check, or use `getOrDefault`.

**Mixing wrapper types in `equals`.** `Long.valueOf(1).equals(1)` is `false` because `1` is an `Integer`.

**`List<Integer>.remove(int)` versus `remove(Object)`.** Index versus value.

**Boxing in hot loops.** `Long sum = 0L; sum += i;` allocates; declare `long`.

**Ternary unboxing.** `cond ? integerOrNull : 0` unboxes and may throw.

**Integer overflow.** `int` arithmetic wraps silently; use `long`, `Math.addExact` or `BigInteger`.

**`new Integer(5)`.** Deprecated for removal; use `Integer.valueOf(5)` or autoboxing.

**Parsing without handling `NumberFormatException`.** User input fails often; catch it, or validate first.

**Spaces in `parseInt`.** `" 5"` fails; `trim()` it first.

**Using `double` for money.** `0.1 + 0.2 != 0.3`. Use `BigDecimal` or integer cents.

**Overloading with boxing.** `print(long)` versus `print(Integer)`: the compiler prefers widening to boxing, and boxing to varargs, which can surprise you.

**Using wrappers where primitives are fine.** Fields and locals that are never null should be primitives: faster, no NPE risk.

## Under the hood

**What the compiler generates.** Boxing is a call to `Integer.valueOf(int)`; unboxing is a call to `intValue()`. `sum += i` with a `Long sum` compiles to `sum = Long.valueOf(sum.longValue() + i)`, which allocates when the result is outside the cache.

**The cache.** `Integer.valueOf` consults an array of 256 pre-built `Integer` objects, one for each value from -128 to 127 (`IntegerCache`). The upper bound can be raised with the JVM option `-XX:AutoBoxCacheMax=N`. `Boolean` has two constants, `TRUE` and `FALSE`; `Character` caches 0 to 127. `Float` and `Double` have **no** cache.

**Object layout.** An `Integer` on a 64-bit HotSpot JVM is an object with a header (typically 12 bytes with compressed class pointers) plus the 4-byte value, padded to 16 bytes, while an `int` takes 4. A `List<Integer>` also stores a reference per element (4 or 8 bytes), so a list of a million Integers can take about 20 MB, compared to 4 MB for an `int[]`. This is why numeric code uses arrays and primitive streams.

**Escape analysis.** The JIT compiler can sometimes remove a short-lived box that never leaves the method (scalar replacement), so not every boxing costs an allocation, but you should not rely on it.

**Value-based classes and Project Valhalla.** The wrapper classes are documented as *value-based*: do not synchronise on them or depend on their identity. The Valhalla project is working on **value classes** that would let the JVM store such objects flat, without headers or identity, and eventually make `List<int>` style generics cheaper. Check current JEPs for the status.

**Widening, boxing, varargs.** Overload resolution happens in phases: first without boxing (identity, widening), then with boxing and unboxing, then with varargs. So `m(long)` beats `m(Integer)` for an `int` argument, and an `int` cannot be widened and boxed in one step to `Long` (`Long l = 1;` does not compile, but `long l = 1;` and `Long l = 1L;` do).

**Number formats.** `Integer.parseInt` is locale-independent and supports only ASCII digits plus (since Java 7 or so) Unicode digits; for locale-aware parsing of "1,234.5" use `NumberFormat`.

## Best practices

* Use **primitives** by default; use wrappers only when you need `null`, generics or a collection.
* Compare wrappers with **`equals`** (or `Integer.compare`), never `==`.
* Guard against **null** before unboxing; use `getOrDefault`, `Optional` or `containsKey`.
* Use `Integer.valueOf`, never a constructor; prefer `parseInt` when you want a primitive.
* **Validate** user numbers and handle `NumberFormatException`.
* Watch for **overflow**: use `long`, the `xxxExact` methods or `BigInteger` where values can be large.
* Use **`BigDecimal`** (constructed from a `String`) or integer minor units for money.
* Prefer `IntStream`, `LongStream` and `int[]` for large numeric data.
* Remember `remove(int)` versus `remove(Object)` on `List<Integer>`.
* Compare floating-point values with a tolerance, and use `Double.compare` in comparators.

## Practice

**Exercise 1.** Predict the output.

```java
public class Main {
    public static void main(String[] args) {
        Integer a = 100, b = 100, c = 1000, d = 1000;
        System.out.println(a == b);
        System.out.println(c == d);
        System.out.println(c.equals(d));
    }
}
```

:::solution
`true`, `false`, `true`. 100 is inside the cache range (-128 to 127), so `a` and `b` are the same object. 1000 is outside, so `c` and `d` are different objects with equal values, and only `equals` compares the values.

```java
public class Main {
    public static void main(String[] args) {
        Integer a = 100, b = 100, c = 1000, d = 1000;
        System.out.println(a == b);
        System.out.println(c == d);
        System.out.println(c.equals(d));
    }
}
```
```output
true
false
true
```
:::

**Exercise 2.** Convert the text `"101101"` from binary to a number, and the number `255` to a hexadecimal string. Print both.

:::solution
```java
public class Main {
    public static void main(String[] args) {
        System.out.println(Integer.parseInt("101101", 2));
        System.out.println(Integer.toHexString(255));
    }
}
```
```output
45
ff
```
`101101` in binary is 32 + 8 + 4 + 1 = 45.
:::

**Exercise 3.** This program crashes. Find the line and fix it so it prints `0`.

```java throws
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> scores = Map.of("Ada", 90);
        int score = scores.get("Bo");
        System.out.println(score);
    }
}
```

:::solution
`scores.get("Bo")` returns `null`, and unboxing it into an `int` throws `NullPointerException`. Provide a default:

```java
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> scores = Map.of("Ada", 90);
        int score = scores.getOrDefault("Bo", 0);
        System.out.println(score);
    }
}
```
```output
0
```
:::

**Exercise 4.** Write `static Integer parseOrNull(String text)` that returns the parsed value, or `null` when the text is not an integer. Print the results for `"12"` and `"1x"`.

:::solution
```java
public class Main {
    static Integer parseOrNull(String text) {
        try {
            return Integer.valueOf(text.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public static void main(String[] args) {
        System.out.println(parseOrNull("12"));
        System.out.println(parseOrNull("1x"));
    }
}
```
```output
12
null
```
Here a wrapper return type is legitimate because we need to represent "no value". In new code `Optional<Integer>` (or `OptionalInt`) is clearer.
:::

**Exercise 5.** Compute the number of seconds in 100 years (365 days each) so that the result is correct. A naive `100 * 365 * 24 * 60 * 60` prints a wrong number. Print both.

:::hint
Make one operand a `long` before the multiplication.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        System.out.println(100 * 365 * 24 * 60 * 60);
        System.out.println(100L * 365 * 24 * 60 * 60);
    }
}
```
```output
-1141367296
3153600000
```
The true value, 3,153,600,000, is larger than `Integer.MAX_VALUE`, so the `int` calculation wraps around. With `100L` the whole expression is computed in `long`.
:::

**Mini-challenge: safe average.** Write `static OptionalDouble average(List<String> texts)` that parses each entry as an integer, **ignores** entries that are not numbers, and returns the average of the rest (empty if there are none). Print the result for `["10", "x", "20", "", "30"]` and for `["a", "b"]`.

:::hint
Stream the list, `mapToInt` after a helper that parses, or `flatMap` to an `Optional`. A simple approach is a loop with try/catch and two counters.
:::

:::solution
```java
import java.util.List;
import java.util.OptionalDouble;

public class Main {
    static OptionalDouble average(List<String> texts) {
        long sum = 0;
        int count = 0;
        for (String text : texts) {
            try {
                sum += Integer.parseInt(text.trim());
                count++;
            } catch (NumberFormatException e) {
                // not a number: ignore the entry
            }
        }
        return count == 0 ? OptionalDouble.empty() : OptionalDouble.of((double) sum / count);
    }

    public static void main(String[] args) {
        System.out.println(average(List.of("10", "x", "20", "", "30")));
        System.out.println(average(List.of("a", "b")));
    }
}
```
```output
OptionalDouble[20.0]
OptionalDouble.empty
```
The sum is a `long`, which protects against overflow; the cast to `double` before the division avoids integer division. `OptionalDouble` says honestly that an average of nothing does not exist.
:::

## Quick quiz

**1.** What is autoboxing?

:::answer
The automatic conversion by the compiler from a primitive to its wrapper (`int` to `Integer`, via `Integer.valueOf`), and unboxing is the reverse (`intValue()`).
:::

**2.** Why is `Integer a = 128, b = 128; a == b` false?

:::answer
`Integer.valueOf` caches only the values -128 to 127. Larger values create separate objects, and `==` compares object references. Use `equals`.
:::

**3.** What happens when you unbox a `null` `Integer`?

:::answer
A `NullPointerException` is thrown at run time.
:::

**4.** Why can't you write `List<int>`?

:::answer
Generic type arguments must be reference types, because of how generics work with type erasure. Use `List<Integer>` (with boxing), or an `int[]` or `IntStream` when performance matters.
:::

**5.** What does `Integer.parseInt("12a")` do?

:::answer
It throws `NumberFormatException` with the message `For input string: "12a"`.
:::

## Interview corner

* What are wrapper classes and why do they exist? (Very common.) *Objects for primitives, needed for generics, collections and null.*
* Explain autoboxing and its pitfalls. (Very common.) *Cache, `==`, NPE, performance.*
* `Integer a = 127, b = 127` versus `128`: what does `==` print and why? (Extremely common.) *Cache from -128 to 127.*
* `int` versus `Integer`: differences. *Null, memory, speed, generics, default values 0 versus null.*
* What does `new Integer(5)` do and why avoid it? *Always a new object; deprecated for removal.*
* How do you convert a `String` to an `int` and handle errors? *`parseInt`, `NumberFormatException`.*
* What happens on integer overflow? How do you detect it? *Wraps; `Math.addExact`, `long`, `BigInteger`.*
* Why should you not use `double` for money? *Binary floating point; `BigDecimal`.*
* What does `list.remove(1)` do on a `List<Integer>`? *Removes by index.*

## Summary

* Every primitive has an immutable **wrapper** (`Integer`, `Double`, `Boolean`, `Character`, ...) that you need for generics and collections, and for `null`.
* **Autoboxing** and **unboxing** are compiler-inserted `valueOf` and `xxxValue()` calls.
* `Integer.valueOf` caches -128 to 127, so compare wrappers with **`equals`**, never `==`.
* Unboxing `null` throws `NullPointerException`; a wrapper's `equals` also checks the type.
* `parseInt` and friends throw `NumberFormatException`; the wrappers also offer conversions, constants and helpers.
* Integer arithmetic **overflows silently**; use `long`, the `xxxExact` methods or `BigInteger`, and `BigDecimal` for money.
* Boxing costs memory and time; prefer primitives, arrays and primitive streams in hot or large numeric code.

That completes Level 3b. Next: [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics), the start of Level 4.

## References

* [Oracle Java tutorial: Autoboxing and Unboxing](https://docs.oracle.com/javase/tutorial/java/data/autoboxing.html) and [Numbers](https://docs.oracle.com/javase/tutorial/java/data/numbers.html)
* [Java SE 25 API: `Integer`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Integer.html) and [`Number`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Number.html)
* [Java Language Specification, section 5.1.7 Boxing Conversion](https://docs.oracle.com/javase/specs/jls/se25/html/jls-5.html#jls-5.1.7) (the cache guarantee for -128 to 127)
* Joshua Bloch, *Effective Java*, 3rd edition, Item 61: Prefer primitive types to boxed primitives (book)
