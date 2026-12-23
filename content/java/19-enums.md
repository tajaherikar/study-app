---
title: Enums
description: Model a fixed set of named values with enums, give them fields, constructors and behaviour, use them safely in switch, EnumMap and EnumSet, and understand what the compiler turns an enum into.
difficulty: INTERMEDIATE
estimatedTime: 70
order: 19
---

## Why this matters

Many things in a program come from a small, fixed list: days of the week, order statuses, directions, log levels, HTTP methods. Beginners store them as `int` codes (`status = 2`) or strings (`"shipped"`). Both compile happily with nonsense values (`status = 17`, `"shiped"`), and the bug appears later, far from the typo. An **enum** makes the list a real type, so the compiler rejects anything else, `switch` can check that you handled every case, and each value can carry its own data and behaviour. Enums appear in nearly every real code base and in many interview questions.

## Prerequisites

* [Conditions, Loops, and Methods](lesson:conditions-loops-methods): `switch` and switch expressions.
* [Classes and Objects](lesson:classes-and-objects): fields, constructors and methods.
* [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces): enums can implement interfaces and declare abstract methods.

## Concept: An enum is a class with a fixed set of instances

```java no-run
enum Day { MON, TUE, WED, THU, FRI, SAT, SUN }
```

This declares a type `Day` with exactly seven objects, one per name. Those objects are created once, when the enum is first used, and nobody else can create more: you cannot write `new Day()`. Each constant is a `public static final` object, so you refer to it as `Day.MON`.

Every enum automatically gets:

| Member | Meaning |
|---|---|
| `values()` | A new array of all constants, in declaration order |
| `valueOf(String)` | The constant with exactly that name, or `IllegalArgumentException` |
| `name()` and `toString()` | The constant's name as written (`toString` can be overridden, `name` cannot) |
| `ordinal()` | The position in the declaration, starting at 0 |
| `compareTo(other)` | Compares by ordinal, so enums are naturally ordered |

## Concept: Fields, constructors and methods

Because an enum is a class, its constants can hold data. List the constants first, with constructor arguments in parentheses, end the list with a semicolon, then write fields, a constructor and methods as usual. The constructor is implicitly `private`.

## Concept: Constant-specific behaviour

A constant may have its own body in braces, overriding methods or implementing an abstract method declared by the enum. This replaces long `if`/`switch` chains on "which kind is this" with one method per constant, the same idea as polymorphism.

## Concept: Comparing and switching

Use `==` to compare enum constants: there is only ever one object per constant, `==` is null-safe, and the compiler rejects comparing different enum types. A `switch` over an enum uses the bare constant names (`case MON`). A **switch expression** that covers every constant needs no `default`, and the compiler will refuse to compile it if you later add a constant and forget a branch. That is a major benefit.

## Code examples

### The basics

```java title="Declaring and using an enum"
import java.util.Arrays;

enum Day {
    MON, TUE, WED, THU, FRI, SAT, SUN;

    boolean isWeekend() {
        return this == SAT || this == SUN;
    }
}

public class Main {
    public static void main(String[] args) {
        Day d = Day.SAT;
        System.out.println(d + " " + d.name() + " " + d.ordinal());
        System.out.println(d.isWeekend());
        System.out.println(Day.valueOf("MON"));
        System.out.println(Arrays.toString(Day.values()));

        String kind = switch (d) {
            case SAT, SUN -> "weekend";
            default -> "weekday";
        };
        System.out.println(kind);

        System.out.println(Day.MON.compareTo(Day.WED));
        System.out.println(d == Day.SAT);
        System.out.println(Day.values() == Day.values());
    }
}
```
```output
SAT SAT 5
true
MON
[MON, TUE, WED, THU, FRI, SAT, SUN]
weekend
-2
true
false
```
> Printing an enum shows its name. SAT is the sixth constant, so its ordinal is 5. compareTo gives MON minus WED in ordinals, -2. The last line shows that values() returns a fresh copy of the array every time, so it is wise to store it once if you call it in a hot loop.

### Fields and a constructor

```java title="Enums with data"
enum Coin {
    PENNY(1), NICKEL(5), DIME(10), QUARTER(25);

    private final int cents;

    Coin(int cents) {
        this.cents = cents;
    }

    int cents() {
        return cents;
    }
}

public class Main {
    public static void main(String[] args) {
        int total = 0;
        for (Coin coin : Coin.values()) {
            total += coin.cents();
            System.out.println(coin + " = " + coin.cents());
        }
        System.out.println("total " + total);
    }
}
```
```output
PENNY = 1
NICKEL = 5
DIME = 10
QUARTER = 25
total 41
```
> Each constant is created by calling the constructor with its argument. Mark the fields final so the constants stay constant.

### Constant-specific bodies

```java title="Each constant has its own behaviour"
enum Operation {
    ADD("+") {
        @Override
        int apply(int a, int b) {
            return a + b;
        }
    },
    SUBTRACT("-") {
        @Override
        int apply(int a, int b) {
            return a - b;
        }
    },
    MULTIPLY("*") {
        @Override
        int apply(int a, int b) {
            return a * b;
        }
    };

    private final String symbol;

    Operation(String symbol) {
        this.symbol = symbol;
    }

    String symbol() {
        return symbol;
    }

    abstract int apply(int a, int b);
}

public class Main {
    public static void main(String[] args) {
        for (Operation op : Operation.values()) {
            System.out.println("6 " + op.symbol() + " 3 = " + op.apply(6, 3));
        }
        System.out.println(Operation.ADD.getClass() == Operation.class);
        System.out.println(Operation.ADD.getDeclaringClass() == Operation.class);
    }
}
```
```output
6 + 3 = 9
6 - 3 = 3
6 * 3 = 18
false
true
```
> The enum declares an abstract method, so every constant must supply a body, and the compiler enforces it. A constant with a body is an instance of an anonymous subclass, so getClass() is not Operation.class. getDeclaringClass() always returns the enum type itself, which is why you should use it (not getClass) when you need "the enum's class".

### Implementing an interface and parsing input safely

```java title="Interface and safe parsing"
interface Labeled {
    String label();
}

enum Level implements Labeled {
    LOW("low priority"),
    HIGH("HIGH priority");

    private final String label;

    Level(String label) {
        this.label = label;
    }

    @Override
    public String label() {
        return label;
    }

    static Level parse(String text) {
        for (Level level : values()) {
            if (level.name().equalsIgnoreCase(text)) {
                return level;
            }
        }
        throw new IllegalArgumentException("unknown level: " + text);
    }
}

public class Main {
    public static void main(String[] args) {
        try {
            Level.valueOf("URGENT");
        } catch (IllegalArgumentException e) {
            System.out.println("caught: " + e.getMessage());
        }
        System.out.println(Level.parse("high").label());
        System.out.println(Level.valueOf("LOW").label());
    }
}
```
```output
caught: No enum constant Level.URGENT
HIGH priority
low priority
```
> valueOf is exact and case-sensitive, and throws for unknown names. For user input, write your own parse method that fits your needs (case-insensitive, or with a default).

### A state machine

```java title="Enums as states"
enum Light {
    GREEN, YELLOW, RED;

    Light next() {
        return switch (this) {
            case GREEN -> YELLOW;
            case YELLOW -> RED;
            case RED -> GREEN;
        };
    }
}

public class Main {
    public static void main(String[] args) {
        Light light = Light.GREEN;
        for (int i = 0; i < 4; i++) {
            System.out.println(light);
            light = light.next();
        }
    }
}
```
```output
GREEN
YELLOW
RED
GREEN
```
> The switch expression has no default because it covers every constant. If someone adds FLASHING to the enum, this method stops compiling until the new case is handled, instead of failing at run time.

### EnumMap and EnumSet

```java title="Specialised collections for enums"
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

enum Day { MON, TUE, WED, THU, FRI, SAT, SUN }

public class Main {
    public static void main(String[] args) {
        EnumMap<Day, List<String>> plan = new EnumMap<>(Day.class);
        plan.put(Day.WED, List.of("study", "read"));
        plan.put(Day.MON, List.of("gym"));
        System.out.println(plan);

        Set<Day> weekend = EnumSet.of(Day.SAT, Day.SUN);
        Set<Day> workdays = EnumSet.complementOf(EnumSet.copyOf(weekend));
        System.out.println(weekend);
        System.out.println(workdays);
        System.out.println(EnumSet.range(Day.TUE, Day.THU));
    }
}
```
```output
{MON=[gym], WED=[study, read]}
[SAT, SUN]
[MON, TUE, WED, THU, FRI]
[TUE, WED, THU]
```
> EnumMap and EnumSet always iterate in declaration order, whatever the insertion order, and are faster and smaller than HashMap and HashSet for enum keys. Use them whenever the key or element type is an enum.

## Common mistakes and gotchas

**Using `int` or `String` constants instead of an enum.** Nothing stops invalid values, and the compiler cannot check a `switch`. Use an enum.

**Persisting `ordinal()`.** Saving the position in a database or file breaks as soon as someone inserts a constant in the middle or reorders them. Store `name()` or an explicit code field instead. Avoid `ordinal()` in logic as well.

**Writing `default` in a `switch` expression over an enum you control.** It hides the compile-time check: a new constant silently falls into `default`. Leave it out when you handle every constant.

**Forgetting `break` in an old-style `switch` statement.** Fall-through. Use the arrow form.

**Expecting `valueOf` to be forgiving.** `Day.valueOf("mon")` throws `IllegalArgumentException` (`No enum constant Day.mon`), and `null` throws `NullPointerException`.

**Comparing with `equals` or `==` against a string.** `day.equals("MON")` compiles and is always false. Compare with the constant: `day == Day.MON`.

**Referencing a static field from an enum constructor.** The constants are created before other static fields are initialised, so the compiler rejects `illegal reference to static field from initializer`. Put shared state in a nested helper class or compute it lazily.

**Mutable enum fields.** A constant is shared by the whole program, so a non-final field that changes is global mutable state. Keep fields `final`.

**Trying to extend an enum or `new` one.** Both are compile errors: the set of constants is fixed.

**Calling `values()` repeatedly in a hot path.** Each call clones the array. Cache it in a `private static final` field if it matters.

## Under the hood

**An enum is a class.** `javac` compiles `enum Day { MON, TUE }` into a class that extends `java.lang.Enum<Day>`, roughly:

```text
final class Day extends Enum<Day> {
    public static final Day MON = new Day("MON", 0);   // name and ordinal passed to Enum
    public static final Day TUE = new Day("TUE", 1);
    private static final Day[] $VALUES = { MON, TUE };

    public static Day[] values()          { return $VALUES.clone(); }
    public static Day valueOf(String s)   { return Enum.valueOf(Day.class, s); }
    private Day(String name, int ordinal) { super(name, ordinal); }
}
```

The constants are created in the class's static initialiser, so they exist exactly once per class loader, and the JVM's class-initialisation guarantee makes that thread-safe. This is also why a single-constant enum is a good **singleton**: it is thread-safe, and (unlike a normal class) it cannot be duplicated by serialization or reflection.

**Why `==` is right.** There is one object per constant, so reference equality is value equality, and `Enum.equals` is final and is just `==`. Serialization writes only the constant's *name* and looks it up again when reading, which preserves the one-object-per-constant property.

**Constants with bodies** become anonymous subclasses (`Operation$1`, `Operation$2`, ...). The enum class is then no longer `final`. Since Java 17 such an enum is treated as an implicitly sealed class, which is what lets the compiler check switches for it.

**`EnumMap` and `EnumSet` are array and bit-set based.** An `EnumMap` is a plain array indexed by `ordinal()`, so `get` and `put` are array accesses with no hashing. An `EnumSet` is a bit vector, one bit per constant (one `long` for up to 64 constants), so union and intersection are single instructions.

**`switch` on an enum** is compiled using the constants' ordinals through a table the compiler generates, or in recent javac versions through `invokedynamic`. Because of the table, adding a constant to an enum in another jar without recompiling the `switch` can fail at run time with `MatchException` or `IncompatibleClassChangeError`: recompile callers when an enum changes.

**Why enums cannot be cloned or extended.** `Enum.clone()` is `final` and throws `CloneNotSupportedException`, and the constructor of `Enum` is `protected` and only usable by the compiler-generated code.

## Best practices

* Use an enum whenever a value comes from a fixed, known set. Prefer it to `int` and `String` constants.
* Compare with `==`.
* Store `name()` or an explicit code, never `ordinal()`, when saving enums.
* Use a **switch expression without `default`** over your own enums, so the compiler flags missing cases when the enum grows.
* Put behaviour in the enum (an abstract method or a field), instead of switching on it all over the program.
* Keep fields `final` and the enum immutable.
* Use `EnumMap` and `EnumSet` for enum keys.
* Give enums a `parse` or `fromCode` method for external input; do not leak `valueOf` exceptions to users.
* Name constants in `UPPER_SNAKE_CASE`, and the enum type in singular `PascalCase` (`Color`, not `Colors`).
* Do not use an enum for values that change at run time or come from a database table that users edit.

## Practice

**Exercise 1.** Predict the output.

```java
enum Color { RED, GREEN, BLUE }

public class Main {
    public static void main(String[] args) {
        Color c = Color.GREEN;
        System.out.println(c.ordinal());
        System.out.println(Color.valueOf("BLUE").compareTo(c));
        System.out.println(c == Color.valueOf("GREEN"));
        System.out.println(c.equals("GREEN"));
        System.out.println(Color.values().length);
    }
}
```

:::solution
It prints `1`, `1`, `true`, `false`, `3`. `GREEN` is at index 1. `BLUE` (2) compared with `GREEN` (1) is `2 - 1 = 1`. There is only one `GREEN` object, so `==` is true. An enum is never equal to a `String`, even one with the same text, so `equals` is false. There are three constants.

```java
enum Color { RED, GREEN, BLUE }

public class Main {
    public static void main(String[] args) {
        Color c = Color.GREEN;
        System.out.println(c.ordinal());
        System.out.println(Color.valueOf("BLUE").compareTo(c));
        System.out.println(c == Color.valueOf("GREEN"));
        System.out.println(c.equals("GREEN"));
        System.out.println(Color.values().length);
    }
}
```
```output
1
1
true
false
3
```
:::

**Exercise 2.** Write an enum `Size` with constants `SMALL(250)`, `MEDIUM(350)` and `LARGE(500)` (millilitres) and a static method `forMl(int needed)` that returns the smallest size holding at least `needed` ml, or throws `IllegalArgumentException("too big: " + needed)`. Call it with 100, 300, 500 and 600.

:::hint
Loop over `values()` in order, and return the first constant whose capacity is at least `needed`.
:::

:::solution
```java
enum Size {
    SMALL(250), MEDIUM(350), LARGE(500);

    private final int ml;

    Size(int ml) {
        this.ml = ml;
    }

    static Size forMl(int needed) {
        for (Size size : values()) {
            if (size.ml >= needed) {
                return size;
            }
        }
        throw new IllegalArgumentException("too big: " + needed);
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(Size.forMl(100));
        System.out.println(Size.forMl(300));
        System.out.println(Size.forMl(500));
        try {
            Size.forMl(600);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
SMALL
MEDIUM
LARGE
too big: 600
```
The search relies on the constants being declared from smallest to largest, which is a good reason to keep a comment or a test next to such an enum.
:::

**Exercise 3.** Write an enum `Discount` with constants `NONE`, `TEN_PERCENT` and `HALF`, each implementing an abstract method `double apply(double price)`. Print each constant with the result for a price of 80.

:::hint
Declare `abstract double apply(double price);` after the constants, and give each constant a body. For ten percent off use `price * 90 / 100`.
:::

:::solution
```java
enum Discount {
    NONE {
        @Override
        double apply(double price) {
            return price;
        }
    },
    TEN_PERCENT {
        @Override
        double apply(double price) {
            return price * 90 / 100;
        }
    },
    HALF {
        @Override
        double apply(double price) {
            return price * 0.5;
        }
    };

    abstract double apply(double price);
}

public class Main {
    public static void main(String[] args) {
        for (Discount discount : Discount.values()) {
            System.out.println(discount + ": " + discount.apply(80.0));
        }
    }
}
```
```output
NONE: 80.0
TEN_PERCENT: 72.0
HALF: 40.0
```
Adding a new discount means adding one constant with its own `apply`; the code that uses discounts does not change.
:::

**Exercise 4.** Predict the output of this program, in particular the order.

```java
import java.util.EnumMap;

enum Day { MON, TUE, WED, THU, FRI, SAT, SUN }

public class Main {
    public static void main(String[] args) {
        EnumMap<Day, String> map = new EnumMap<>(Day.class);
        map.put(Day.WED, "c");
        map.put(Day.MON, "a");
        map.put(Day.TUE, "b");
        System.out.println(map);
        System.out.println(map.keySet().iterator().next());
        System.out.println(map.containsKey(Day.FRI));
    }
}
```

:::solution
It prints `{MON=a, TUE=b, WED=c}`, `MON` and `false`. An `EnumMap` is ordered by the constants' declaration order, not by insertion order.

```java
import java.util.EnumMap;

enum Day { MON, TUE, WED, THU, FRI, SAT, SUN }

public class Main {
    public static void main(String[] args) {
        EnumMap<Day, String> map = new EnumMap<>(Day.class);
        map.put(Day.WED, "c");
        map.put(Day.MON, "a");
        map.put(Day.TUE, "b");
        System.out.println(map);
        System.out.println(map.keySet().iterator().next());
        System.out.println(map.containsKey(Day.FRI));
    }
}
```
```output
{MON=a, TUE=b, WED=c}
MON
false
```
:::

**Exercise 5.** What does this print, and why does the first call fail?

```java
enum Color { RED, GREEN, BLUE }

public class Main {
    public static void main(String[] args) {
        try {
            Color.valueOf("red");
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
        System.out.println(Color.valueOf("RED").name().toLowerCase());
        System.out.println(Color.RED.toString());
    }
}
```

:::solution
It prints `No enum constant Color.red`, `red` and `RED`. `valueOf` matches the constant name exactly, including case, so `"red"` is unknown. The second line converts the name of the real constant to lower case. `toString` returns the name unless the enum overrides it.

```java
enum Color { RED, GREEN, BLUE }

public class Main {
    public static void main(String[] args) {
        try {
            Color.valueOf("red");
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
        System.out.println(Color.valueOf("RED").name().toLowerCase());
        System.out.println(Color.RED.toString());
    }
}
```
```output
No enum constant Color.red
red
RED
```
:::

**Mini-challenge: an order workflow.** Write an enum `Status` with `NEW`, `PAID`, `SHIPPED`, `DELIVERED` and `CANCELLED`, and a method `canMoveTo(Status target)` that implements these rules: `NEW` may go to `PAID` or `CANCELLED`; `PAID` to `SHIPPED` or `CANCELLED`; `SHIPPED` to `DELIVERED`; `DELIVERED` and `CANCELLED` are final. Start with `NEW` and try the moves `PAID`, `SHIPPED`, `CANCELLED`, `DELIVERED` in that order, moving when allowed and printing `cannot go from X to Y` when not.

:::hint
Use a switch expression on `this` with no `default`, so the compiler checks that each status has a rule.
:::

:::solution
```java
enum Status {
    NEW, PAID, SHIPPED, DELIVERED, CANCELLED;

    boolean canMoveTo(Status target) {
        return switch (this) {
            case NEW -> target == PAID || target == CANCELLED;
            case PAID -> target == SHIPPED || target == CANCELLED;
            case SHIPPED -> target == DELIVERED;
            case DELIVERED, CANCELLED -> false;
        };
    }
}

public class Main {
    public static void main(String[] args) {
        Status current = Status.NEW;
        Status[] plan = {Status.PAID, Status.SHIPPED, Status.CANCELLED, Status.DELIVERED};
        for (Status target : plan) {
            if (current.canMoveTo(target)) {
                System.out.println(current + " -> " + target);
                current = target;
            } else {
                System.out.println("cannot go from " + current + " to " + target);
            }
        }
    }
}
```
```output
NEW -> PAID
PAID -> SHIPPED
cannot go from SHIPPED to CANCELLED
SHIPPED -> DELIVERED
```
The rules live in the enum, in one place. A later lesson on sealed types and state patterns shows richer alternatives when each state also needs different data.
:::

## Quick quiz

**1.** Why is an enum better than a set of `int` constants?

:::answer
It is a real type: only the declared constants are valid, the compiler checks `switch` statements and assignments, the constants have readable names when printed, and they can carry fields and methods.
:::

**2.** What does `ordinal()` return, and why should you not store it?

:::answer
The zero-based position of the constant in the declaration. Inserting or reordering constants changes it, so stored ordinals would silently point at the wrong constants. Store `name()` or an explicit code instead.
:::

**3.** Why can a switch expression over an enum omit `default`?

:::answer
The compiler knows every possible constant, so if all are covered the expression is exhaustive. If a constant is added later, the code stops compiling until the new case is handled, which is the desired safety.
:::

**4.** Can an enum extend a class? Implement an interface?

:::answer
It cannot extend a class, because it already extends `java.lang.Enum` and Java has single inheritance. It can implement any number of interfaces.
:::

**5.** Why prefer `EnumMap` to `HashMap` when the key is an enum?

:::answer
It is implemented as an array indexed by the constant's ordinal, so it is faster and smaller, and it iterates in the declaration order of the constants.
:::

## Interview corner

* What is an enum in Java? How is it different from constants in C-style languages? (Fresher, very common.) *A class with a fixed set of instances; type safety, fields, methods, interfaces.*
* Can an enum have a constructor? Can it be public? *Yes; implicitly private.*
* Can an enum extend a class or be extended? *No, and no.* Why? *It extends `Enum`; constants are fixed.*
* Difference between `==` and `equals` for enums. *Same; `==` is null-safe and type-checked at compile time.*
* How do you implement a singleton with an enum, and why is it recommended? (Mid, common.) *Thread-safe class initialisation, serialization-safe, reflection-safe.*
* What do `values()`, `valueOf()` and `ordinal()` do? *And why not to persist ordinals.*
* What are `EnumSet` and `EnumMap`, and how are they implemented? *Bit vector and ordinal-indexed array.*
* How do you give each enum constant different behaviour? *Constant-specific class bodies with an abstract method; compare with a `switch`.*
* Can an enum be used in a `switch`? What happens when a constant is added? *Yes; exhaustive switch expressions stop compiling.*
* What class files does `javac` produce for an enum with constant bodies? (Senior.) *`Operation.class`, `Operation$1.class`, and so on; implicitly sealed since Java 17.*

## Summary

* An enum is a class with a fixed set of named instances. Use it instead of `int` or `String` codes.
* Every enum has `values()`, `valueOf()`, `name()`, `ordinal()` and natural ordering by declaration.
* Enums can have final fields, a private constructor, methods, and can implement interfaces. A constant can have its own body overriding an abstract method.
* Compare with `==`. Use switch expressions without `default` to get compile-time exhaustiveness.
* Never persist `ordinal()`. Use `EnumMap` and `EnumSet` for enum keys and sets.
* Under the hood an enum is a final-or-sealed class extending `java.lang.Enum`, with constants as `public static final` fields created once.

Next: [Records](lesson:records).

## References

* [Java Language Specification, SE 25: Chapter 8.9 Enum Classes](https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html#jls-8.9)
* [Java SE 25 API: `java.lang.Enum`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Enum.html)
* [Java SE 25 API: `EnumMap`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/EnumMap.html) and [`EnumSet`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/EnumSet.html)
* [Oracle Java tutorial: Enum Types](https://docs.oracle.com/javase/tutorial/java/javaOO/enum.html)
* [JEP 361: Switch Expressions](https://openjdk.org/jeps/361) (Java 14)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 34 to 38 (book)
