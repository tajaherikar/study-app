---
title: Sealed Types and Pattern Matching
description: Model a closed set of alternatives with sealed classes and interfaces, then take them apart with pattern matching for switch, record patterns, guards and null handling, with compiler-checked exhaustiveness.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 21
---

## Why this matters

Some data is naturally "one of these, and nothing else": a payment is a card, cash or a transfer; a parse either succeeds or fails; an expression is a number, a sum or a product. Older Java had two poor ways to express it. An open class hierarchy lets anyone add a new subclass, so every `if (x instanceof ...)` chain needs a defensive `else`. An `enum` is closed, but every constant must have the same shape. **Sealed types** plus **pattern matching** give you a closed set of alternatives where each alternative has its own data, and a `switch` the compiler checks for completeness. It is the modern, idiomatic way to write this kind of code in Java 21 to 25, and it appears in more and more interviews and code bases.

## Prerequisites

* [Records](lesson:records): the usual building block for the alternatives.
* [Polymorphism](lesson:polymorphism): `instanceof`, casting and dynamic dispatch.
* [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces): what a subtype is.
* [Enums](lesson:enums): exhaustive switch expressions.

## Concept: Sealed classes and interfaces (Java 17)

A **sealed** class or interface lists exactly which classes may extend or implement it, in a `permits` clause. Nobody else can.

```java no-run
sealed interface Shape permits Circle, Rectangle { }
```

Every permitted subtype must declare what happens next, by using exactly one of three modifiers:

| Modifier | Meaning |
|---|---|
| `final` | No further subclasses (records are implicitly final) |
| `sealed` | It restricts its own subclasses again, with its own `permits` |
| `non-sealed` | It opens the hierarchy again: anyone may extend it |

The permitted subclasses must be in the same module (or the same package if you are not using modules). If they are declared in the same source file as the sealed type, the `permits` clause may be omitted and the compiler infers it.

## Concept: Pattern matching for switch (Java 21)

A `switch` can now test the **type** of its selector and bind a variable in the same step. Each `case` has a **pattern**:

```java no-run
switch (shape) {
    case Circle c    -> ...       // type pattern: shape is a Circle, call it c
    case Rectangle r -> ...
}
```

Things to know:

* **Guards.** Add a condition after the pattern with `when`: `case Circle c when c.radius() > 10 -> ...`.
* **Order matters.** Cases are tried top to bottom. If an earlier pattern already matches everything a later one would, the later one is a compile error ("dominated").
* **`case null`.** A pattern switch can handle `null` explicitly. Without it, a `null` selector throws `NullPointerException`, as it always did.
* **Exhaustiveness.** A switch *expression* (and any switch using patterns) must cover every possible value. With a sealed hierarchy the compiler knows all subtypes, so covering them all needs **no `default`**.

## Concept: Record patterns (Java 21)

A **record pattern** tests the type and deconstructs the record into its components in one step, and patterns can be **nested**:

```java no-run
case Circle(double radius) -> ...
case Add(Num(int a), Num(int b)) -> ...      // nested: an Add whose two operands are both Num
```

Use `var` to let the compiler infer a component's type, and `_` (the **unnamed pattern**, final in Java 22) to say "there is a value here but I do not need it": `case Mul(Expr _, Num(int b))`.

## Concept: Which feature arrived when

| Feature | Final in |
|---|---|
| Switch expressions | Java 14 |
| Pattern matching for `instanceof` | Java 16 |
| Records | Java 16 |
| Sealed classes and interfaces | Java 17 |
| Pattern matching for `switch`, record patterns | **Java 21** |
| Unnamed variables and patterns (`_`) | Java 22 |

Patterns for primitive types (such as `case int i` over an `Object`) are still a **preview** feature in Java 25 (JEP 507), so this course does not rely on them.

## Code examples

### A sealed hierarchy and an exhaustive switch

```java title="Sealed interface with records"
import java.util.Locale;

sealed interface Shape permits Circle, Rectangle, Triangle { }

record Circle(double radius) implements Shape { }

record Rectangle(double width, double height) implements Shape { }

record Triangle(double base, double height) implements Shape { }

public class Main {
    static double area(Shape shape) {
        return switch (shape) {
            case Circle c -> Math.PI * c.radius() * c.radius();
            case Rectangle r -> r.width() * r.height();
            case Triangle t -> 0.5 * t.base() * t.height();
        };
    }

    public static void main(String[] args) {
        Shape[] shapes = {new Circle(1), new Rectangle(2, 3), new Triangle(4, 5)};
        for (Shape shape : shapes) {
            System.out.println(shape + " -> " + String.format(Locale.US, "%.2f", area(shape)));
        }
    }
}
```
```output
Circle[radius=1.0] -> 3.14
Rectangle[width=2.0, height=3.0] -> 6.00
Triangle[base=4.0, height=5.0] -> 10.00
```
> The compiler knows Shape has exactly three subtypes, so the switch needs no default. If you add a fourth permitted shape, area stops compiling until you handle it: the compiler finds every place that must change.

### Record patterns and guards

```java title="Deconstructing records"
sealed interface Shape permits Circle, Rectangle, Triangle { }

record Circle(double radius) implements Shape { }

record Rectangle(double width, double height) implements Shape { }

record Triangle(double base, double height) implements Shape { }

public class Main {
    static String describe(Shape shape) {
        return switch (shape) {
            case Circle(double r) when r > 10 -> "huge circle";
            case Circle(double r) -> "circle of radius " + r;
            case Rectangle(double w, double h) when w == h -> "square " + w;
            case Rectangle(double w, double h) -> w + " x " + h + " rectangle";
            case Triangle(var base, var height) -> "triangle " + base + "/" + height;
        };
    }

    public static void main(String[] args) {
        System.out.println(describe(new Circle(20)));
        System.out.println(describe(new Circle(2)));
        System.out.println(describe(new Rectangle(3, 3)));
        System.out.println(describe(new Rectangle(2, 5)));
        System.out.println(describe(new Triangle(1, 1)));
    }
}
```
```output
huge circle
circle of radius 2.0
square 3.0
2.0 x 5.0 rectangle
triangle 1.0/1.0
```
> The pattern Circle(double r) both checks the type and pulls out the radius, so no casts or accessor calls are needed. The guarded case comes before the general Circle case: a more specific pattern must come first. The sealed hierarchy still lets the switch omit default, because for each subtype some case matches every value.

### An expression tree: nested patterns

```java title="Evaluating and simplifying expressions"
sealed interface Expr permits Num, Add, Mul, Neg { }

record Num(int value) implements Expr { }

record Add(Expr left, Expr right) implements Expr { }

record Mul(Expr left, Expr right) implements Expr { }

record Neg(Expr inner) implements Expr { }

public class Main {
    static int eval(Expr e) {
        return switch (e) {
            case Num(int v) -> v;
            case Add(Expr l, Expr r) -> eval(l) + eval(r);
            case Mul(Expr l, Expr r) -> eval(l) * eval(r);
            case Neg(Expr in) -> -eval(in);
        };
    }

    static String show(Expr e) {
        return switch (e) {
            case Num(int v) -> String.valueOf(v);
            case Add(Expr l, Expr r) -> "(" + show(l) + " + " + show(r) + ")";
            case Mul(Expr l, Expr r) -> "(" + show(l) + " * " + show(r) + ")";
            case Neg(Expr in) -> "-" + show(in);
        };
    }

    static Expr simplify(Expr e) {
        return switch (e) {
            case Add(Num(int a), Num(int b)) -> new Num(a + b);
            case Mul(Num(int a), Expr _) when a == 0 -> new Num(0);
            case Mul(Expr _, Num(int b)) when b == 0 -> new Num(0);
            default -> e;
        };
    }

    public static void main(String[] args) {
        Expr e = new Add(new Num(2), new Mul(new Num(3), new Neg(new Num(4))));
        System.out.println(show(e) + " = " + eval(e));

        System.out.println(simplify(new Add(new Num(2), new Num(3))));
        System.out.println(simplify(new Mul(new Num(0), new Neg(new Num(9)))));
        System.out.println(simplify(new Neg(new Num(1))));
    }
}
```
```output
(2 + (3 * -4)) = -10
Num[value=5]
Num[value=0]
Neg[inner=Num[value=1]]
```
> This is the classic use: a recursive data type plus one function per operation, each a switch that the compiler checks for completeness. Nested patterns such as Add(Num(int a), Num(int b)) match a whole shape in one line. The underscore says "an Expr is here, I do not use it". The simplify method has a default because it only handles a few special shapes.

### Type patterns on Object, guards and null

```java title="Switching on Object"
public class Main {
    static String classify(Object o) {
        return switch (o) {
            case null -> "nothing";
            case Integer i when i > 100 -> "big int " + i;
            case Integer i -> "int " + i;
            case String s when s.isEmpty() -> "empty string";
            case String s -> "string of " + s.length();
            case int[] numbers -> "int array of " + numbers.length;
            default -> "something else: " + o;
        };
    }

    public static void main(String[] args) {
        System.out.println(classify(null));
        System.out.println(classify(500));
        System.out.println(classify(7));
        System.out.println(classify(""));
        System.out.println(classify("hello"));
        System.out.println(classify(new int[3]));
        System.out.println(classify(2.5));
    }
}
```
```output
nothing
big int 500
int 7
empty string
string of 5
int array of 3
something else: 2.5
```
> An Object selector has unlimited possible types, so the switch needs a default to be exhaustive. Each case tests the run-time type, in order. This replaces long if/else-if chains of instanceof and casts.

### Null in switch

```java title="case null versus NullPointerException"
public class Main {
    public static void main(String[] args) {
        String s = null;

        try {
            switch (s) {
                case "a" -> System.out.println("a");
                default -> System.out.println("other");
            }
        } catch (NullPointerException e) {
            System.out.println("NPE without case null");
        }

        System.out.println(switch (s) {
            case null -> "handled null";
            case "a" -> "a";
            default -> "other";
        });
    }
}
```
```output
NPE without case null
handled null
```
> Java has always thrown NullPointerException when you switch on null. Since Java 21 you can opt in to handling it as a normal case. Do it only when null is a legitimate input.

### A result type with sealed records

```java title="Success or failure, as data"
sealed interface ParseResult permits Parsed, Invalid { }

record Parsed(int value) implements ParseResult { }

record Invalid(String reason) implements ParseResult { }

public class Main {
    static ParseResult parse(String text) {
        try {
            return new Parsed(Integer.parseInt(text.trim()));
        } catch (NumberFormatException e) {
            return new Invalid("not a number: " + text);
        }
    }

    public static void main(String[] args) {
        for (String input : new String[] {"42", "x1", " 7 "}) {
            String message = switch (parse(input)) {
                case Parsed(int value) -> "ok " + value * 2;
                case Invalid(String reason) -> "error: " + reason;
            };
            System.out.println(message);
        }
    }
}
```
```output
ok 84
error: not a number: x1
ok 14
```
> Instead of returning null or throwing for an expected failure, the method returns one of two kinds of value, and the caller is forced by the compiler to handle both. This style, common in functional languages, is "make illegal states unrepresentable".

### final, sealed and non-sealed

```java title="The three subclass modifiers"
sealed class Vehicle permits Car, Truck, Bike { }

final class Car extends Vehicle { }

non-sealed class Truck extends Vehicle { }

class BigTruck extends Truck { }

final class Bike extends Vehicle { }

public class Main {
    public static void main(String[] args) {
        Vehicle v = new BigTruck();
        System.out.println(v instanceof Truck);
        System.out.println(Vehicle.class.isSealed());
        for (Class<?> permitted : Vehicle.class.getPermittedSubclasses()) {
            System.out.println(permitted.getSimpleName());
        }
    }
}
```
```output
true
true
Car
Truck
Bike
```
> BigTruck may extend Truck because Truck is non-sealed, which deliberately reopens that branch. The hierarchy is also visible at run time through reflection. A switch over Vehicle would have to treat Truck as covering any number of unknown subclasses.

## Common mistakes and gotchas

**A dominated case label.** A more general pattern placed before a specific one:

```java no-run
static String f(Object o) {
    return switch (o) {
        case CharSequence c -> "cs";
        case String s -> "s";       // never reached
        default -> "x";
    };
}
```

```text
error: this case label is dominated by a preceding case label
```

Put the more specific pattern first (`String` before `CharSequence`) and guarded cases before unguarded ones.

**Missing a case.**

```text
error: the switch expression does not cover all possible input values
```

Add the case. Do not silence it with a `default` on a sealed type, because the next added subtype will then be treated as "other" silently.

**Adding a class that is not permitted.**

```text
error: class is not allowed to extend sealed class: S (as it is not listed in its 'permits' clause)
```

**Using `default` on a sealed hierarchy.** It compiles, but defeats the exhaustiveness check. Prefer listing all cases.

**Forgetting a subtype modifier.** A permitted subclass must be `final`, `sealed` or `non-sealed` (records and enums are implicitly final).

**Expecting `switch` on `null` to just work.** Without `case null` it throws `NullPointerException`.

**Shadowing and scope of pattern variables.** A pattern variable is only in scope where the match is known to have succeeded, and it may not reuse a name that is already in scope.

**Using patterns where polymorphism fits better.** If every subtype can implement a method `area()` on the interface, calling it is simpler and open to extension. Pattern-matching `switch` is best when the operations are many and change often, or when the hierarchy is closed and the logic does not belong in the types themselves.

**Open hierarchies with `instanceof` chains.** Without `sealed`, adding a subtype goes unnoticed by every chain. Seal it, or use a virtual method.

**Over-sealing.** A library type that users are expected to extend (such as `Reader`) should not be sealed.

## Under the hood

**Sealed types are checked twice.** `javac` rejects an unlisted subclass at compile time, and the JVM checks it again when the class is loaded: the sealed type's class file carries a `PermittedSubclasses` attribute, and loading a class that extends a sealed class without being listed fails with `IncompatibleClassChangeError`. A hand-crafted class file cannot bypass the restriction.

**How a pattern `switch` is compiled.** `javac` emits an `invokedynamic` instruction that calls `java.lang.runtime.SwitchBootstraps.typeSwitch`. At run time, that returns the index of the first case whose type matches (and whose guard, compiled as an ordinary condition, holds), and a normal jump table then runs the chosen branch. The type tests are cached, so the cost is close to a chain of `instanceof` checks.

```text
switch (shape) { case Circle c -> A; case Rectangle r -> B; ... }

   idx = invokedynamic typeSwitch(shape, lastIndex)   // which case matches?
   tableswitch idx { 0: A; 1: B; ... ; default: throw new MatchException }
```

**Exhaustiveness and `MatchException`.** For an exhaustive switch without a `default`, the compiler adds a hidden default that throws `MatchException` (Java 21+). It can only be reached if a sealed hierarchy changes after your code was compiled, for example a new permitted subclass in a newer library version you did not recompile against. Likewise, a record pattern calls the record's accessor methods; if an accessor throws, the exception is wrapped in a `MatchException`.

**Record patterns are accessor calls.** `case Circle(double r)` compiles to a type test followed by a call to `radius()`. Nested patterns are the same recursively, so `Add(Num(int a), Num(int b))` calls `left()`, tests for `Num`, calls `value()`, and so on. The compiler removes redundant tests.

**Dominance and the order of cases.** The compiler's checks for "dominated" labels and exhaustiveness are done on the types and guards in the source, so a guard that is a constant `true` counts as unguarded, while any other guard is treated as possibly false.

**`instanceof` with patterns (Java 16)** uses the same machinery for single tests: the cast and the binding are generated for you.

## Best practices

* Use **sealed interfaces of records** to model "one of several shapes" data, and switch over them without a `default`.
* Use a **switch expression with patterns** instead of `instanceof` chains and casts.
* Put **specific** cases before general ones, and guarded cases before unguarded ones.
* Avoid `default` when the hierarchy is sealed, so adding a subtype produces a compile error at every `switch` that needs updating.
* Prefer a virtual method when each subtype just implements one operation; prefer a pattern `switch` when you have many operations over a closed set of types.
* Return sealed result types for expected failures; use exceptions for unexpected ones.
* Use `case null` only when null is a valid input; otherwise validate earlier.
* Use `var` and `_` in record patterns to keep them short.
* Keep sealed hierarchies small and in one file or package so they are easy to see.
* Do not seal types that are meant to be extended by other people.

## Practice

**Exercise 1.** Predict the output.

```java
public class Main {
    public static void main(String[] args) {
        Object[] items = {42, "hi", 3.5, null};
        for (Object o : items) {
            String r = switch (o) {
                case Integer i -> "I" + i;
                case String s -> "S" + s;
                case null -> "N";
                default -> "D";
            };
            System.out.println(r);
        }
    }
}
```

:::solution
It prints `I42`, `Shi`, `D` and `N`. Each case tests the run-time type in order. `3.5` is a `Double`, which matches neither `Integer` nor `String`, so it takes `default`. The `null` is handled by `case null`, which does not need to come first.

```java
public class Main {
    public static void main(String[] args) {
        Object[] items = {42, "hi", 3.5, null};
        for (Object o : items) {
            String r = switch (o) {
                case Integer i -> "I" + i;
                case String s -> "S" + s;
                case null -> "N";
                default -> "D";
            };
            System.out.println(r);
        }
    }
}
```
```output
I42
Shi
D
N
```
:::

**Exercise 2.** Declare a sealed interface `Payment` with three records: `Card(long cents)`, `Cash(long cents)` and `Transfer(long cents, boolean international)`. Write `fee(Payment p)` as a switch expression with no default: a card costs 2 percent of the amount, cash costs 0, and a transfer costs 500 if international and 100 otherwise. Print the fee for `Card(10000)`, `Cash(5000)`, `Transfer(1, false)` and `Transfer(1, true)`.

:::hint
`record Cash(long cents) implements Payment { }`. Use record patterns: `case Card(long cents) -> cents * 2 / 100`.
:::

:::solution
```java
sealed interface Payment permits Card, Cash, Transfer { }

record Card(long cents) implements Payment { }

record Cash(long cents) implements Payment { }

record Transfer(long cents, boolean international) implements Payment { }

public class Main {
    static long fee(Payment payment) {
        return switch (payment) {
            case Card(long cents) -> cents * 2 / 100;
            case Cash c -> 0;
            case Transfer(long cents, boolean international) -> international ? 500 : 100;
        };
    }

    public static void main(String[] args) {
        System.out.println(fee(new Card(10000)));
        System.out.println(fee(new Cash(5000)));
        System.out.println(fee(new Transfer(1, false)));
        System.out.println(fee(new Transfer(1, true)));
    }
}
```
```output
200
0
100
500
```
If a `Crypto` payment type is added to the `permits` list, `fee` stops compiling until a case is added: that is the benefit of omitting `default`.
:::

**Exercise 3.** This switch does not compile. Say why and fix it so that `"abc"` prints `String`, a `StringBuilder` prints `CharSequence`, and `5` prints `other`.

```java no-run
static String kind(Object o) {
    return switch (o) {
        case CharSequence c -> "CharSequence";
        case String s -> "String";
        default -> "other";
    };
}
```

:::solution
`String` implements `CharSequence`, so the first case already matches every `String` and the second is *dominated*. The specific case must come first.

```java
public class Main {
    static String kind(Object o) {
        return switch (o) {
            case String s -> "String";
            case CharSequence c -> "CharSequence";
            default -> "other";
        };
    }

    public static void main(String[] args) {
        System.out.println(kind("abc"));
        System.out.println(kind(new StringBuilder("x")));
        System.out.println(kind(5));
    }
}
```
```output
String
CharSequence
other
```
:::

**Exercise 4.** Predict the output (guards and record patterns).

```java
record Point(int x, int y) { }

public class Main {
    static String describe(Object o) {
        return switch (o) {
            case Point(int x, int y) when x == y -> "diagonal";
            case Point(int x, int y) when x == 0 || y == 0 -> "axis";
            case Point p -> "point";
            default -> "unknown";
        };
    }

    public static void main(String[] args) {
        System.out.println(describe(new Point(2, 2)));
        System.out.println(describe(new Point(0, 5)));
        System.out.println(describe(new Point(1, 2)));
        System.out.println(describe("x"));
    }
}
```

:::solution
It prints `diagonal`, `axis`, `point` and `unknown`. `Point(2, 2)` satisfies the first guard. `Point(0, 5)` fails the first guard (`0 != 5`) and satisfies the second. `Point(1, 2)` fails both guards and falls through to the unguarded `Point p`. A string matches no `Point` case, so `default` runs. Note that `Point(0, 0)` would print `diagonal`, because the first matching case wins.

```java
record Point(int x, int y) { }

public class Main {
    static String describe(Object o) {
        return switch (o) {
            case Point(int x, int y) when x == y -> "diagonal";
            case Point(int x, int y) when x == 0 || y == 0 -> "axis";
            case Point p -> "point";
            default -> "unknown";
        };
    }

    public static void main(String[] args) {
        System.out.println(describe(new Point(2, 2)));
        System.out.println(describe(new Point(0, 5)));
        System.out.println(describe(new Point(1, 2)));
        System.out.println(describe("x"));
    }
}
```
```output
diagonal
axis
point
unknown
```
:::

**Exercise 5.** Rewrite this method as a single switch expression with the same results.

```java
public class Main {
    static String f(Object o) {
        if (o instanceof Integer i) {
            return "int " + i;
        } else if (o instanceof String s && !s.isBlank()) {
            return "text " + s;
        } else if (o == null) {
            return "null";
        }
        return "other";
    }

    public static void main(String[] args) {
        System.out.println(f(5));
        System.out.println(f(" "));
        System.out.println(f("go"));
        System.out.println(f(null));
    }
}
```

:::solution
```java
public class Main {
    static String f(Object o) {
        return switch (o) {
            case Integer i -> "int " + i;
            case String s when !s.isBlank() -> "text " + s;
            case null -> "null";
            default -> "other";
        };
    }

    public static void main(String[] args) {
        System.out.println(f(5));
        System.out.println(f(" "));
        System.out.println(f("go"));
        System.out.println(f(null));
    }
}
```
```output
int 5
other
text go
null
```
The `&&` condition became a `when` guard. A blank string fails the guard and no other case matches it, so it reaches `default`, exactly as in the original.
:::

**Mini-challenge: a JSON value model.** Define a sealed interface `Json` with records `JNull()`, `JBool(boolean value)`, `JNum(int value)`, `JStr(String value)` and `JArray(List<Json> items)`. Write a recursive `render(Json)` using a switch expression that produces compact JSON text (strings in double quotes, array items separated by commas without spaces). Render `[1, "a", true, null, [2]]` built from these types.

:::hint
For the array case, make a `List<String> parts`, loop over `items` adding `render(item)`, and return `"[" + String.join(",", parts) + "]"`. A string with quotes is written as `"\"" + value + "\""`.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.List;

sealed interface Json permits JNull, JBool, JNum, JStr, JArray { }

record JNull() implements Json { }

record JBool(boolean value) implements Json { }

record JNum(int value) implements Json { }

record JStr(String value) implements Json { }

record JArray(List<Json> items) implements Json { }

public class Main {
    static String render(Json json) {
        return switch (json) {
            case JNull n -> "null";
            case JBool(boolean value) -> String.valueOf(value);
            case JNum(int value) -> String.valueOf(value);
            case JStr(String value) -> "\"" + value + "\"";
            case JArray(List<Json> items) -> {
                List<String> parts = new ArrayList<>();
                for (Json item : items) {
                    parts.add(render(item));
                }
                yield "[" + String.join(",", parts) + "]";
            }
        };
    }

    public static void main(String[] args) {
        Json value = new JArray(List.of(
                new JNum(1),
                new JStr("a"),
                new JBool(true),
                new JNull(),
                new JArray(List.of(new JNum(2)))));
        System.out.println(render(value));
    }
}
```
```output
[1,"a",true,null,[2]]
```
The `JArray` case uses a block with `yield` to return a value because it needs several statements. The recursion mirrors the recursive data type, and adding `JObject` later would make the compiler point at `render` (and every other switch over `Json`).
:::

## Quick quiz

**1.** What does `sealed` do, and what must each permitted subclass declare?

:::answer
It restricts which classes may extend or implement the type to those named in `permits`. Each permitted subclass must be `final`, `sealed` or `non-sealed` (records and enums count as final).
:::

**2.** Why can a switch over a sealed type omit `default`?

:::answer
The compiler knows the complete list of subtypes, so if every one is covered the switch is exhaustive. Adding a new permitted subtype then causes a compile error in every switch that does not handle it.
:::

**3.** What is a guard, and how do you write one?

:::answer
An extra boolean condition on a pattern case: `case Circle c when c.radius() > 10 -> ...`. The case matches only if the pattern matches and the guard is true.
:::

**4.** What happens when you switch on a `null` selector without `case null`?

:::answer
A `NullPointerException` is thrown, as it always was. With `case null`, the null selector is handled by that case instead.
:::

**5.** Why does `case CharSequence c` before `case String s` fail to compile?

:::answer
The first pattern already matches every `String`, so the second case can never be reached; the compiler reports that it is dominated. Order specific patterns before general ones.
:::

## Interview corner

* What are sealed classes and why were they introduced? (Mid, increasingly common.) *Restricted hierarchies, exhaustive switches, modelling closed alternatives. Java 17.*
* What are `final`, `sealed` and `non-sealed` for permitted subclasses? *The three options.*
* What is pattern matching for `switch`? How is it different from the old `switch`? *Types and patterns, guards, `case null`, exhaustiveness; Java 21.*
* What is a record pattern? Can they be nested? *Deconstruction in `instanceof` and `switch`; yes.*
* What is exhaustiveness, and what happens if a sealed hierarchy gains a subtype after compilation? *Compile-time check; `MatchException` at run time.* (Senior.)
* What is a dominated case label? *An earlier, more general pattern makes a later one unreachable.*
* Sealed interface with records versus an enum versus an abstract class with subclasses: when to use which? *Enum: same shape, fixed instances; sealed records: different shapes; open classes: extension by others.*
* How would you model an "either success or error" result in Java? *Sealed interface with two records.*
* How is a pattern `switch` implemented? (Senior.) *`invokedynamic` with `SwitchBootstraps.typeSwitch`.*
* Visitor pattern versus pattern-matching `switch` over a sealed hierarchy. *Less boilerplate, exhaustiveness checked by the compiler; the visitor remains useful for open hierarchies.*

## Summary

* A **sealed** type names its permitted subtypes (`permits`); each must be `final`, `sealed` or `non-sealed`. Introduced in Java 17.
* **Pattern matching for `switch`** (Java 21) tests types, supports `when` guards and `case null`, and rejects dominated cases.
* **Record patterns** (Java 21) deconstruct records, can be nested, and use `var` and `_` (Java 22) to stay short.
* A switch over a sealed hierarchy is **exhaustive without `default`**, so adding a subtype produces compile errors exactly where code must change.
* Sealed interfaces of records are Java's form of algebraic data types: ideal for results, expression trees and message types.
* Prefer virtual methods when each type has one natural operation; prefer pattern `switch` for many operations over a closed set.
* Primitive patterns are only a preview in Java 25.

Next: [Composition over Inheritance and SOLID](lesson:composition-and-solid).

## References

* [JEP 409: Sealed Classes](https://openjdk.org/jeps/409) (final in Java 17)
* [JEP 441: Pattern Matching for switch](https://openjdk.org/jeps/441) (final in Java 21)
* [JEP 440: Record Patterns](https://openjdk.org/jeps/440) (final in Java 21)
* [JEP 456: Unnamed Variables and Patterns](https://openjdk.org/jeps/456) (final in Java 22)
* [JEP 507: Primitive Types in Patterns, instanceof, and switch (Third Preview)](https://openjdk.org/jeps/507) (preview in Java 25)
* [Java Language Specification, SE 25: 8.1.6 Permitted direct subclasses, 14.11 switch, 14.30 Patterns](https://docs.oracle.com/javase/specs/jls/se25/html/jls-14.html#jls-14.30)
* [Oracle Java documentation: Pattern Matching](https://docs.oracle.com/en/java/javase/25/language/pattern-matching.html)
* [Java SE 25 API: `java.lang.runtime.SwitchBootstraps`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/runtime/SwitchBootstraps.html)
