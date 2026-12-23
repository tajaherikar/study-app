---
title: Optional
description: Model a value that may be missing with Optional, use map, flatMap, filter, orElse, orElseGet and orElseThrow correctly, and avoid the common Optional anti-patterns.
difficulty: INTERMEDIATE
estimatedTime: 60
order: 34
---

## Why this matters

`null` has been called the "billion-dollar mistake", and `NullPointerException` is probably the most common runtime exception in Java. A method that returns `null` for "nothing found" gives no hint in its signature, so callers forget to check. `Optional<T>` (Java 8) makes absence **visible in the type**: a method returning `Optional<User>` tells every caller "there may be no user" and gives them a vocabulary (`map`, `orElse`, `ifPresent`) to handle it. Streams return `Optional` from `findFirst`, `max` and `reduce`, so you will meet it constantly, and "how should you use `Optional`?" is a classic interview question.

## Prerequisites

* [Exceptions](lesson:exceptions): `NullPointerException` and `NoSuchElementException`.
* [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces): `Optional` methods take `Function`, `Supplier`, `Predicate` and `Consumer`.
* [Streams: Pipelines and Basic Operations](lesson:streams-pipelines-and-basic-operations): where most `Optional` values come from.
* [Generics](lesson:generics): `Optional<T>` is a generic class.

## Concept: A box that may be empty

An `Optional<T>` is a small **container** that holds either one non-null value or nothing. Think of a lunch box: you open it and either find a sandwich or find it empty, and the box itself is never "missing".

```text
Optional<String>  ──  Optional[hello]      (present)
Optional<String>  ──  Optional.empty       (absent)
```

You create one with three factory methods:

* `Optional.of(value)`: the value must not be null (otherwise `NullPointerException`).
* `Optional.ofNullable(value)`: a present value, or empty if the value is null.
* `Optional.empty()`: the empty box.

## Concept: Getting the value out safely

| Method | What it does |
|---|---|
| `isPresent()`, `isEmpty()` (Java 11) | tests |
| `ifPresent(consumer)` | run code only if present |
| `ifPresentOrElse(consumer, runnable)` (Java 9) | two branches |
| `orElse(other)` | the value, or `other` (always evaluated) |
| `orElseGet(supplier)` | the value, or the supplier's result (evaluated only if empty) |
| `orElseThrow()` (Java 10) | the value, or `NoSuchElementException` |
| `orElseThrow(supplier)` | the value, or your exception |
| `get()` | the value or `NoSuchElementException`: avoid it |

## Concept: Transforming without unwrapping

Instead of unpacking, **transform inside the box**:

* `map(f)`: applies `f` to the value if present; the result is wrapped again.
* `flatMap(f)`: like `map`, but `f` itself returns an `Optional`, so we avoid `Optional<Optional<T>>`.
* `filter(p)`: keeps the value only if it satisfies `p`.
* `or(supplier)` (Java 9): if empty, try another `Optional`.
* `stream()` (Java 9): a stream of zero or one element, which is handy in `flatMap` over a stream.

There are also `OptionalInt`, `OptionalLong` and `OptionalDouble` for primitives, returned by `IntStream.max()` or `average()`.

## Concept: Intended use

The designers state the purpose clearly: `Optional` is meant for **method return types** where "no result" is a normal outcome and `null` would likely cause errors. It is *not* meant for fields, method parameters, collection elements or as a general replacement for every `null`. It is also not serializable.

## Code examples

### Creating and inspecting

```java title="The three factories"
import java.util.Optional;

public class Main {
    public static void main(String[] args) {
        Optional<String> present = Optional.of("hello");
        Optional<String> absent = Optional.empty();
        Optional<String> maybe = Optional.ofNullable(null);

        System.out.println(present);
        System.out.println(absent);
        System.out.println(maybe.isEmpty());
        System.out.println(present.isPresent());

        try {
            Optional.of(null);
        } catch (NullPointerException e) {
            System.out.println("Optional.of(null) throws NullPointerException");
        }
    }
}
```
```output
Optional[hello]
Optional.empty
true
true
Optional.of(null) throws NullPointerException
```
> of() is for values you know are not null, and ofNullable() is for values that might be (typically coming from older APIs that return null). Optional.of(null) fails immediately, on purpose.

### A method that returns Optional

```java title="Return Optional instead of null"
import java.util.List;
import java.util.Optional;

public class Main {
    record User(int id, String name) {}

    static final List<User> USERS = List.of(new User(1, "Ada"), new User(2, "Bo"));

    static Optional<User> findById(int id) {
        return USERS.stream().filter(u -> u.id() == id).findFirst();
    }

    public static void main(String[] args) {
        System.out.println(findById(1));
        System.out.println(findById(99));

        findById(2).ifPresent(u -> System.out.println("found " + u.name()));
        findById(99).ifPresentOrElse(
                u -> System.out.println("found " + u.name()),
                () -> System.out.println("nobody with id 99"));
    }
}
```
```output
Optional[User[id=1, name=Ada]]
Optional.empty
found Bo
nobody with id 99
```
> The signature Optional<User> findById(int id) is documentation the compiler enforces: you cannot use the user without first dealing with the possibility that there is none.

### Default values: orElse, orElseGet, orElseThrow

```java title="Providing a fallback"
import java.util.Optional;

public class Main {
    static String expensiveDefault() {
        System.out.println("computing default...");
        return "default";
    }

    public static void main(String[] args) {
        Optional<String> value = Optional.of("real");

        System.out.println(value.orElse(expensiveDefault()));
        System.out.println(value.orElseGet(() -> expensiveDefault()));

        Optional<String> empty = Optional.empty();
        System.out.println(empty.orElseGet(() -> expensiveDefault()));

        try {
            empty.orElseThrow();
        } catch (java.util.NoSuchElementException e) {
            System.out.println(e.getMessage());
        }
        try {
            empty.orElseThrow(() -> new IllegalArgumentException("name is required"));
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
computing default...
real
real
computing default...
default
No value present
name is required
```
> The argument of orElse is an ordinary expression, so it is evaluated even when the Optional holds a value: the first call printed "computing default..." for nothing. orElseGet takes a Supplier and calls it only when needed. For constants such as orElse("none") the difference is irrelevant; for method calls, object creation or I/O, use orElseGet. orElseThrow with a supplier is the idiom for "this must exist".

### map, filter and flatMap

```java title="Transforming inside the Optional"
import java.util.Optional;

public class Main {
    record Address(String city) {}
    record Person(String name, Optional<Address> address) {}

    static Optional<Person> find(String name) {
        return name.equals("Ada")
                ? Optional.of(new Person("Ada", Optional.of(new Address("London"))))
                : Optional.empty();
    }

    public static void main(String[] args) {
        Optional<String> name = Optional.of("  Ada  ");
        System.out.println(name.map(String::trim).map(String::toUpperCase).orElse("?"));
        System.out.println(name.map(String::trim).filter(s -> s.length() > 5).isPresent());

        String city = find("Ada")
                .flatMap(Person::address)
                .map(Address::city)
                .orElse("unknown");
        System.out.println(city);
        System.out.println(find("Zed").flatMap(Person::address).map(Address::city).orElse("unknown"));
    }
}
```
```output
ADA
false
London
unknown
```
> Each step is skipped automatically once the Optional is empty, which replaces a staircase of if (x != null) checks. Use map when the function returns a plain value and flatMap when it returns another Optional; otherwise you would get Optional<Optional<...>>. (The record with an Optional component is used here only to demonstrate flatMap; fields of type Optional are discouraged, see the best practices.)

### Fallbacks with or and streams of Optionals

```java title="or() and stream()"
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        Optional<String> primary = Optional.empty();
        Optional<String> backup = Optional.of("backup");
        System.out.println(primary.or(() -> backup));

        List<Optional<String>> results = List.of(Optional.of("a"), Optional.empty(), Optional.of("c"));
        System.out.println(results.stream().flatMap(Optional::stream).collect(Collectors.joining(",")));
    }
}
```
```output
Optional[backup]
a,c
```
> or() chains alternative sources, for instance cache then database. Optional.stream() gives a stream of zero or one elements, so flatMap(Optional::stream) drops all the empty ones.

### Optional from streams and primitives

```java title="OptionalInt and OptionalDouble"
import java.util.List;
import java.util.OptionalDouble;
import java.util.OptionalInt;
import java.util.stream.IntStream;

public class Main {
    public static void main(String[] args) {
        OptionalInt max = IntStream.of(3, 9, 4).max();
        System.out.println(max);
        System.out.println(max.getAsInt());

        OptionalDouble average = IntStream.empty().average();
        System.out.println(average.isPresent());
        System.out.println(average.orElse(0.0));

        System.out.println(List.of("b", "a").stream().sorted().findFirst().orElse("none"));
    }
}
```
```output
OptionalInt[9]
9
false
0.0
a
```
> The primitive variants avoid boxing and have getAsInt, getAsDouble and so on instead of get. Average of an empty stream is empty, not NaN or an exception.

### Anti-patterns

```java title="Do not use Optional like this"
import java.util.Optional;

public class Main {
    static Optional<String> find(boolean found) {
        return found ? Optional.of("x") : Optional.empty();
    }

    public static void main(String[] args) {
        // Bad: isPresent + get is just a null check with extra steps
        Optional<String> r = find(true);
        if (r.isPresent()) {
            System.out.println(r.get());
        }

        // Better
        find(true).ifPresent(System.out::println);
        System.out.println(find(false).orElse("none"));

        // Bad: never return null from a method that returns Optional (not shown, it defeats the purpose)
        // Bad: Optional as a parameter forces callers to wrap values (use overloads or a nullable parameter)
        // Bad: Optional.get() on an empty Optional throws
        try {
            find(false).get();
        } catch (java.util.NoSuchElementException e) {
            System.out.println("get() on empty: " + e.getMessage());
        }
    }
}
```
```output
x
x
none
get() on empty: No value present
```
> Using isPresent() followed by get() gives you nothing over a null check. get() on an empty Optional throws, so it just moves the failure; the Java 10 orElseThrow() with no arguments says the same thing but states the intent, and the API documentation prefers it.

### Optional compared with null

```java title="The same lookup with and without Optional"
import java.util.Map;
import java.util.Optional;

public class Main {
    static final Map<String, String> CAPITALS = Map.of("Norway", "Oslo", "France", "Paris");

    static String capitalOrNull(String country) {
        return CAPITALS.get(country);
    }

    static Optional<String> capital(String country) {
        return Optional.ofNullable(CAPITALS.get(country));
    }

    public static void main(String[] args) {
        String c = capitalOrNull("Spain");
        System.out.println(c == null ? "no capital" : c.toUpperCase());

        System.out.println(capital("Norway").map(String::toUpperCase).orElse("no capital"));
        System.out.println(capital("Spain").map(String::toUpperCase).orElse("no capital"));
    }
}
```
```output
no capital
OSLO
no capital
```
> Both work, but only the Optional version makes it impossible to forget the absent case: the compiler will not let you call toUpperCase directly on an Optional<String>. Wrapping old null-returning APIs with ofNullable at the boundary is a good way to contain null.

## Common mistakes and gotchas

**Calling `get()` without checking.** `NoSuchElementException`. Use `orElse`, `orElseThrow` or `ifPresent`.

**`isPresent()` then `get()`.** Verbose and no safer than a null check; use `map`, `ifPresent` or `orElse`.

**Using `orElse` with an expensive or side-effecting argument.** It runs even when the value is present; use `orElseGet`.

**`Optional.of(x)` when `x` might be null.** `NullPointerException`; use `ofNullable`.

**Returning `null` from a method that returns `Optional`.** The worst of both worlds: callers who trust the type will crash. Return `Optional.empty()`.

**Optional fields.** Not serializable, adds an object per field, and makes constructors and frameworks awkward. Use a nullable field and expose an `Optional` getter if you wish.

**Optional parameters.** Callers must wrap, and the parameter itself can still be `null`. Use overloads or a plain nullable parameter.

**Optional in collections.** `List<Optional<T>>` or `Map<K, Optional<V>>` is almost always a design smell; leave the element out or use a better key.

**Comparing with `==`.** Compare the contents (`equals`) or use `isPresent`; Optionals are value-based, and identity is meaningless (and may warn).

**Synchronising on an `Optional`.** They are value-based classes; do not lock on them.

**Using `Optional` for a collection result.** Return an empty list instead, not `Optional<List<T>>`.

**Chaining too many steps.** A very long `map/flatMap/filter` chain is as unreadable as nested ifs; extract methods.

**Assuming `Optional` removes the need to think about null.** Values entering through `ofNullable`, `map` returning null (it quietly produces an empty `Optional`) and old APIs still need attention.

## Under the hood

**`Optional` is a tiny final class.** It has a single field, `private final T value`, which is `null` for the empty instance. `Optional.empty()` returns one shared, cached `EMPTY` instance, so empty Optionals cost nothing. A present Optional is one extra small object around your value.

```text
Optional.of("hi")  ->  [ Optional | value ] ----> "hi"
Optional.empty()   ->  the shared EMPTY instance (value == null)
```

**Value-based class.** The API documentation marks `Optional` as a *value-based class*: it is immutable, equality depends only on the contents (`equals` compares the values), identity is meaningless, and you must not synchronise on it. The JVM is allowed to treat such objects specially. The long-term goal of Project Valhalla is to let value classes like this be stored without a separate object header, so the cost mostly disappears.

**Why `Optional.map` quietly handles `null`.** `map(f)` calls `ofNullable(f.apply(value))`, so a function that returns null yields `Optional.empty()` instead of an exception, whereas `flatMap(f)` requires the function to return a non-null `Optional` itself.

**`orElse` versus `orElseGet`.** Java evaluates all method arguments before the call. `orElse(compute())` therefore calls `compute()` first, and only then asks the Optional. `orElseGet(() -> compute())` passes a lambda, and the Optional invokes it only on the empty path.

**Cost.** One allocation per present `Optional`, which the JIT compiler often removes with escape analysis when the Optional does not leave the method. This is why `Optional` is fine as a return type in most code, and why it is a poor choice for hot inner loops and large collections of elements.

**Why not serializable.** The designers deliberately did not make it `Serializable`, to discourage using it for fields and transfer objects.

## Best practices

* Use `Optional` as a **return type** for "might not have a result".
* Never return `null` from a method with an `Optional` return type.
* Prefer `map`, `flatMap`, `filter`, `ifPresent`, `ifPresentOrElse` and `orElse*` to `isPresent` + `get`.
* Prefer `orElseThrow()` over `get()`, and `orElseThrow(Supplier)` to give a meaningful exception.
* Use `orElseGet` when the fallback is costly; `orElse` when it is a constant.
* Do not use `Optional` for **fields, parameters, collection elements**, or to wrap collections; return an empty collection instead.
* Use `OptionalInt`, `OptionalLong`, `OptionalDouble` for primitives.
* Wrap legacy null-returning APIs with `ofNullable` at the boundary.
* Do not call `Optional.of` on something that might be null.
* Keep chains short and readable.

## Practice

**Exercise 1.** Predict the output.

```java
import java.util.Optional;

public class Main {
    public static void main(String[] args) {
        Optional<String> a = Optional.of("java");
        Optional<String> b = Optional.empty();
        System.out.println(a.map(String::length));
        System.out.println(b.map(String::length));
        System.out.println(a.filter(s -> s.startsWith("p")));
        System.out.println(b.orElse("none"));
    }
}
```

:::solution
```java
import java.util.Optional;

public class Main {
    public static void main(String[] args) {
        Optional<String> a = Optional.of("java");
        Optional<String> b = Optional.empty();
        System.out.println(a.map(String::length));
        System.out.println(b.map(String::length));
        System.out.println(a.filter(s -> s.startsWith("p")));
        System.out.println(b.orElse("none"));
    }
}
```
```output
Optional[4]
Optional.empty
Optional.empty
none
```
`map` wraps the result again (4 in an `Optional`), an empty `Optional` stays empty, the filter fails because `java` does not start with `p`, and `orElse` supplies the fallback.
:::

**Exercise 2.** Write `static Optional<Integer> parse(String text)` that returns the number if `text` is a valid integer and an empty `Optional` otherwise. Print the results for `"42"` and `"abc"`.

:::hint
Catch `NumberFormatException` from `Integer.parseInt` and return `Optional.empty()`.
:::

:::solution
```java
import java.util.Optional;

public class Main {
    static Optional<Integer> parse(String text) {
        try {
            return Optional.of(Integer.parseInt(text));
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
    }

    public static void main(String[] args) {
        System.out.println(parse("42"));
        System.out.println(parse("abc"));
    }
}
```
```output
Optional[42]
Optional.empty
```
:::

**Exercise 3.** Rewrite this code without `isPresent` and `get`, in one expression: print the upper-cased name or `ANONYMOUS`.

```java
import java.util.Optional;

public class Main {
    public static void main(String[] args) {
        Optional<String> name = Optional.empty();
        String shown;
        if (name.isPresent()) {
            shown = name.get().toUpperCase();
        } else {
            shown = "ANONYMOUS";
        }
        System.out.println(shown);
    }
}
```

:::solution
```java
import java.util.Optional;

public class Main {
    public static void main(String[] args) {
        Optional<String> name = Optional.empty();
        String shown = name.map(String::toUpperCase).orElse("ANONYMOUS");
        System.out.println(shown);
    }
}
```
```output
ANONYMOUS
```
:::

**Exercise 4.** From `List.of("apple", "kiwi", "banana")` find the first word with exactly 4 letters, and print it, or print `no match` if none. Then do the same for words with 10 letters.

:::solution
```java
import java.util.List;

public class Main {
    static String firstWithLength(List<String> words, int length) {
        return words.stream()
                .filter(w -> w.length() == length)
                .findFirst()
                .orElse("no match");
    }

    public static void main(String[] args) {
        List<String> words = List.of("apple", "kiwi", "banana");
        System.out.println(firstWithLength(words, 4));
        System.out.println(firstWithLength(words, 10));
    }
}
```
```output
kiwi
no match
```
:::

**Exercise 5.** This code is meant to print `unknown` but fails. Why, and how do you fix it with `flatMap`?

```java
import java.util.Optional;

public class Main {
    static Optional<String> email(String user) {
        return user.equals("ada") ? Optional.of("ada@example.com") : Optional.empty();
    }

    public static void main(String[] args) {
        Optional<String> user = Optional.of("bob");
        Optional<Optional<String>> nested = user.map(Main::email);
        System.out.println(nested.isPresent());
    }
}
```

:::hint
`map` wraps the result of `email` once more. `flatMap` does not.
:::

:::solution
`map` returns `Optional<Optional<String>>`, so `nested.isPresent()` is `true` even though there is no e-mail: the outer box is full, and the inner one is empty. `flatMap` removes the extra layer.

```java
import java.util.Optional;

public class Main {
    static Optional<String> email(String user) {
        return user.equals("ada") ? Optional.of("ada@example.com") : Optional.empty();
    }

    public static void main(String[] args) {
        Optional<String> user = Optional.of("bob");
        System.out.println(user.flatMap(Main::email).orElse("unknown"));
    }
}
```
```output
unknown
```
:::

**Mini-challenge: safe configuration.** Write a `Config` class that wraps a `Map<String, String>`. Add `Optional<String> get(String key)` and `Optional<Integer> getInt(String key)` (empty when the key is missing or not a number). Then print the port (default `8080`) for a config with `port=9090`, one with `port=abc`, and an empty one.

:::hint
`getInt` can use `get(key).flatMap(Main::parse)` where `parse` returns an `Optional<Integer>` as in exercise 2. Use `orElse(8080)` at the call site.
:::

:::solution
```java
import java.util.Map;
import java.util.Optional;

public class Main {
    static class Config {
        private final Map<String, String> values;

        Config(Map<String, String> values) {
            this.values = values;
        }

        Optional<String> get(String key) {
            return Optional.ofNullable(values.get(key));
        }

        Optional<Integer> getInt(String key) {
            return get(key).flatMap(Main::parse);
        }
    }

    static Optional<Integer> parse(String text) {
        try {
            return Optional.of(Integer.parseInt(text.trim()));
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
    }

    public static void main(String[] args) {
        System.out.println(new Config(Map.of("port", "9090")).getInt("port").orElse(8080));
        System.out.println(new Config(Map.of("port", "abc")).getInt("port").orElse(8080));
        System.out.println(new Config(Map.of()).getInt("port").orElse(8080));
    }
}
```
```output
9090
8080
8080
```
The `Optional` return types push the decision about missing and invalid values to one place, the call site, where the default is chosen. No `null` appears anywhere in the code except inside `ofNullable`, which converts the `Map` API's `null` once.
:::

## Quick quiz

**1.** What is the difference between `Optional.of(x)` and `Optional.ofNullable(x)`?

:::answer
`of` requires a non-null value and throws `NullPointerException` for null. `ofNullable` returns an empty `Optional` when the value is null.
:::

**2.** What is the difference between `orElse` and `orElseGet`?

:::answer
The argument of `orElse` is always evaluated, even when the `Optional` has a value. `orElseGet` takes a `Supplier` that is called only when the `Optional` is empty, so it is better for costly fallbacks.
:::

**3.** When do you use `flatMap` instead of `map` on an `Optional`?

:::answer
When the function you apply already returns an `Optional`. `map` would produce `Optional<Optional<T>>`, while `flatMap` flattens it into `Optional<T>`.
:::

**4.** Name two places where you should not use `Optional`.

:::answer
Fields and method parameters (also collection elements, and wrapping collections that could simply be empty). It is designed mainly for return types.
:::

**5.** What happens if you call `get()` on an empty `Optional`?

:::answer
It throws `NoSuchElementException` ("No value present"). Prefer `orElseThrow()` with no arguments, which does the same thing but states the intent, or better, `orElse`, `orElseGet`, `ifPresent` or `map`.
:::

## Interview corner

* What is `Optional` and why was it introduced? (Very common.) *Make absence explicit in return types, reduce NPEs.*
* `orElse` versus `orElseGet`. (Very common.) *Eager versus lazy.*
* `map` versus `flatMap` for `Optional`. *Nested Optional.*
* Should you use `Optional` for fields or parameters? (Mid to senior.) *No, with the reasons: serialization, overhead, ergonomics.*
* How do you avoid `NullPointerException` in modern Java? *Optional returns, `Objects.requireNonNull`, empty collections, defensive design, annotations.*
* What does `Optional.of(null)` do? *Throws NPE.*
* How do you get the first element of a stream safely? *`findFirst()` returns `Optional`.*
* Is `Optional` serializable? Is it a value-based class? *No; yes.*
* Rewrite a nested null-check chain with `Optional`. *`ofNullable`, `map`, `orElse`.*

## Summary

* `Optional<T>` is a container with at most one non-null value, used mainly as a **return type** to say "the result may be absent".
* Create with `of`, `ofNullable`, `empty`. Read with `orElse`, `orElseGet`, `orElseThrow`, `ifPresent`, `ifPresentOrElse`. Transform with `map`, `flatMap`, `filter`, `or` and `stream`.
* Avoid `get()`, `isPresent()` + `get()`, `Optional` fields, parameters and collection elements, and never return `null` from an `Optional` method.
* `orElse` always evaluates its argument; `orElseGet` is lazy.
* `OptionalInt`, `OptionalLong` and `OptionalDouble` serve primitive streams.

Next: [Files and IO with NIO.2](lesson:files-io-and-nio2), then dates and times, regular expressions and the wrapper classes.

## References

* [Java SE 25 API: `Optional`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Optional.html) (includes the API note on intended use and value-based classes)
* [Java SE 25 API: "Value-based Classes"](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/doc-files/ValueBased.html)
* [Oracle article "Tired of Null Pointer Exceptions? Consider Using Java SE 8's Optional!"](https://www.oracle.com/technical-resources/articles/java/java8-optional.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Item 55: Return optionals judiciously (book)
