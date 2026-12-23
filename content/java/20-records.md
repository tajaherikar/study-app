---
title: Records
description: Declare immutable data carriers in one line with records, customise them with compact constructors, methods and interfaces, and know their limits, including shallow immutability and the array trap.
difficulty: INTERMEDIATE
estimatedTime: 60
order: 20
---

## Why this matters

Much of a typical program is *data carrying*: a coordinate, an email address, a row from a database, an API response. Before Java 16, each of those meant a class with private final fields, a constructor, getters, `equals`, `hashCode` and `toString`: about forty lines of boilerplate for two fields, with a bug waiting in every hand-written `equals`. A **record** states the intent in one line, and the compiler writes the rest correctly. Records are also the building block for the modern features in the next lesson (sealed types and pattern matching), so this lesson is a prerequisite for writing idiomatic Java 17 to 25.

## Prerequisites

* [The Object Class](lesson:object-class): the `equals`, `hashCode` and `toString` contracts that records generate.
* [Encapsulation and Immutability](lesson:encapsulation-and-immutability): final fields, defensive copies, and why immutable values are good.
* [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces): records can implement interfaces.

## Concept: A record is a transparent, immutable data class

```java no-run
record Point(int x, int y) { }
```

The part in parentheses is the **record header**, listing the **components**. From it the compiler generates:

* a `private final` field for each component;
* a **canonical constructor** `Point(int x, int y)` that assigns them;
* an **accessor** method for each component, named like the component (`p.x()`, not `p.getX()`);
* `equals` and `hashCode` that compare all components;
* a `toString` of the form `Point[x=3, y=4]`.

"Transparent" means the data is the API: a record is meant to be exactly its components, with no hidden state. The record is implicitly `final`, extends `java.lang.Record`, and cannot declare extra instance fields.

## Concept: Compact constructors

To validate or normalise the components, write a **compact constructor**: the class name with no parameter list. The parameters are implicit, you may reassign them, and the fields are assigned automatically at the end.

```java no-run
record Email(String value) {
    Email {
        value = value.trim().toLowerCase();   // normalise the parameter
        if (!value.contains("@")) {
            throw new IllegalArgumentException("not an email: " + value);
        }
    }                                          // this.value = value happens here, for you
}
```

You can also declare the full canonical constructor yourself, other constructors (which must call another constructor with `this(...)`), static methods and fields, instance methods, and implement interfaces. You may override an accessor or `toString` if you must.

## Concept: What a record is not

* Not a way to avoid thinking about immutability: a record is **shallowly** immutable. A `List` component can still be changed unless you copy it into an immutable one.
* Not extensible: it is final and cannot extend another class (it may implement interfaces).
* Not a JavaBean: the accessors are `x()`, not `getX()`, and there are no setters. Frameworks that need mutable beans or a no-argument constructor (for example, most JPA entities) cannot use records directly.
* Not for objects with identity or changing state. Use a normal class for those.

## Code examples

### The basics

```java title="Declaring and using a record"
record Point(int x, int y) { }

public class Main {
    public static void main(String[] args) {
        Point p = new Point(3, 4);
        Point q = new Point(3, 4);

        System.out.println(p);
        System.out.println(p.x() + p.y());
        System.out.println(p.equals(q));
        System.out.println(p == q);
        System.out.println(p.hashCode() == q.hashCode());
    }
}
```
```output
Point[x=3, y=4]
7
true
false
true
```
> One line replaced a whole class. Two different Point objects with the same components are equal, as value objects should be, while == still compares identity.

### A compact constructor for validation and normalisation

```java title="Validating in a compact constructor"
record Email(String value) {
    Email {
        value = value.trim().toLowerCase();
        if (!value.contains("@")) {
            throw new IllegalArgumentException("not an email: " + value);
        }
    }
}

public class Main {
    public static void main(String[] args) {
        Email email = new Email("  Ada@Example.COM ");
        System.out.println(email);
        System.out.println(email.equals(new Email("ada@example.com")));

        try {
            new Email("nope");
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
Email[value=ada@example.com]
true
not an email: nope
```
> Because every object goes through the constructor, an invalid or unnormalised Email can never exist, and equality works on the cleaned value. The assignment to the field happens automatically after the compact body finishes.

### Methods, extra constructors and static members

```java title="A richer record"
record Point(int x, int y) {
    static final Point ORIGIN = new Point(0, 0);

    Point(int both) {
        this(both, both);                      // another constructor must delegate to the canonical one
    }

    double distanceTo(Point other) {
        return Math.hypot(x - other.x, y - other.y);
    }

    Point withX(int newX) {
        return new Point(newX, y);             // "change" by creating a new record
    }
}

public class Main {
    public static void main(String[] args) {
        Point p = new Point(3, 4);
        System.out.println(p.distanceTo(Point.ORIGIN));
        System.out.println(new Point(7));
        System.out.println(p.withX(10));
        System.out.println(p);
    }
}
```
```output
5.0
Point[x=7, y=7]
Point[x=10, y=4]
Point[x=3, y=4]
```
> Records can have ordinary methods, static fields and extra constructors. Inside the record you can use the component names directly (x, y) or other.x for another instance. To "modify" a record you create a new one, here with a wither method.

### Shallow immutability and the array trap

```java title="Components that are themselves mutable"
import java.util.ArrayList;
import java.util.List;

record Team(String name, List<String> members) {
    Team {
        members = List.copyOf(members);        // defensive copy: now truly immutable
    }
}

record Box(int[] values) { }

public class Main {
    public static void main(String[] args) {
        List<String> list = new ArrayList<>(List.of("Ada"));
        Team team = new Team("core", list);
        list.add("Linus");
        System.out.println(team);

        Box a = new Box(new int[] {1, 2});
        Box b = new Box(new int[] {1, 2});
        System.out.println(a.equals(b));
        System.out.println(a.equals(a));
    }
}
```
```output
Team[name=core, members=[Ada]]
false
true
```
> Without the compact constructor the record would hold the caller's list, which can still change. Arrays are worse: a record's generated equals compares each component with equals, and arrays use identity, so two boxes with equal contents are not equal. Prefer a List component, or write equals yourself with Arrays.equals.

### Records implementing an interface

```java title="Records and interfaces"
import java.util.List;
import java.util.Locale;

interface Shape {
    double area();
}

record Circle(double radius) implements Shape {
    @Override
    public double area() {
        return Math.PI * radius * radius;
    }

    @Override
    public String toString() {
        return "Circle r=" + radius;
    }
}

record Rect(double w, double h) implements Shape {
    @Override
    public double area() {
        return w * h;
    }
}

public class Main {
    public static void main(String[] args) {
        List<Shape> shapes = List.of(new Circle(1), new Rect(2, 3));
        for (Shape shape : shapes) {
            System.out.println(shape + " area " + String.format(Locale.US, "%.2f", shape.area()));
        }
    }
}
```
```output
Circle r=1.0 area 3.14
Rect[w=2.0, h=3.0] area 6.00
```
> Records cannot extend a class, but they can implement interfaces, so they fit naturally into polymorphic code. Circle overrides toString; Rect keeps the generated one.

### Local records and a first look at record patterns

```java title="Local record and deconstruction"
public class Main {
    record Point(int x, int y) { }

    public static void main(String[] args) {
        record Range(int lo, int hi) { }          // a record declared inside a method

        Range range = new Range(1, 5);
        System.out.println(range);

        Object o = new Point(3, 4);
        if (o instanceof Point(int x, int y)) {   // a record pattern (Java 21)
            System.out.println("x=" + x + " y=" + y);
        }
    }
}
```
```output
Range[lo=1, hi=5]
x=3 y=4
```
> A local record is a handy way to name a temporary group of values without writing a class file by hand. The instanceof line tests the type and takes the record apart in one step: this is a record pattern, finalised in Java 21 and the subject of the next lesson.

## Common mistakes and gotchas

**Trying to add instance fields.** Not allowed; every field must come from the header:

```text
error: field declaration must be static
```

**Trying to modify a component, or extend a record.**

```text
error: cannot assign a value to final variable x
error: cannot inherit from final Point
```

**Expecting `getX()`.** The accessor is `x()`.

**Assuming a record is deeply immutable.** A `List`, `Map`, `Date` or array component is shared and mutable. Copy it in the compact constructor.

**Array components.** The generated `equals`, `hashCode` and `toString` use the array's identity (a `toString` like `[I@1b2c3d`). Use a `List`, or override all three.

**Assigning to the field in a compact constructor.** Inside it, write `value = ...` (the parameter). Writing `this.value = ...` is a compile error, because the compiler assigns the fields itself.

**Forgetting that extra constructors must delegate.** A non-canonical constructor must start with `this(...)`.

**Using records as JPA entities or JavaBeans.** They have no setters and no no-argument constructor. Use them for DTOs, query results and value objects instead.

**Overusing records for types with behaviour and identity.** A `BankAccount` that changes over time is not a record.

**Depending on a particular `toString` format.** It is not specified in detail, so do not parse it.

**Putting too many components in a record.** More than about six is a sign you need a builder, grouping into smaller records, or a normal class.

## Under the hood

**What the compiler generates.** `javap -p` on `record Point(int x, int y) { }` shows a `final class Point extends java.lang.Record` with two `private final int` fields, a constructor, the accessors `x()` and `y()`, and `toString`, `hashCode` and `equals`. A `Record` attribute in the class file lists the components, which is how reflection (`Class.getRecordComponents()`) and serialization find them.

```text
final class Point extends java.lang.Record {
    private final int x;
    private final int y;
    Point(int, int);
    public final String toString();   // invokedynamic -> ObjectMethods.bootstrap
    public final int hashCode();      // invokedynamic -> ObjectMethods.bootstrap
    public final boolean equals(Object);
    public int x();
    public int y();
}
```

**`equals`, `hashCode` and `toString` are not source code.** They are `invokedynamic` calls to `java.lang.runtime.ObjectMethods`, which builds the implementation the first time it runs, from the component list. This keeps class files small and lets the JDK improve the implementation later without recompiling your code. `equals` compares primitive components by value (`Double.compare` for `double`) and reference components with `Objects.equals`; `hashCode` combines the component hashes in an unspecified but consistent way.

**Records and serialization.** Record deserialization always goes through the canonical constructor, so the validation in your compact constructor also protects against hand-crafted or corrupted serialized data. Ordinary classes can be forged that way.

**Memory and performance.** A record is an ordinary object with ordinary fields: no overhead compared with a hand-written class. (Project Valhalla is working on value classes that would remove object identity; that is future work, not part of Java 25.)

**Why records are final and unextendable.** Their equality is defined as "same type and equal components". A subclass adding state would break the symmetry rule you saw in [The Object Class](lesson:object-class).

## Best practices

* Use a record for plain data: coordinates, money amounts, API responses, map keys, results returned from a method that needs several values.
* Validate and normalise in the **compact constructor**, so invalid records cannot exist.
* Copy mutable components (`List.copyOf`, `Map.copyOf`, `array.clone()`) in the constructor, or avoid mutable components.
* Avoid arrays as components.
* Add behaviour as ordinary methods (`distanceTo`), and "change" values with `withX` methods that return new records.
* Prefer the generated `equals`, `hashCode` and `toString`; override only with a reason.
* Keep records small and focused. Nest or group when a header grows long.
* Use a normal class for entities with identity, mutable state or framework requirements.
* Use local records to name temporary groupings inside a method.

## Practice

**Exercise 1.** Predict the output.

```java
record Pair(String name, int score) { }

public class Main {
    public static void main(String[] args) {
        Pair a = new Pair("Ada", 90);
        Pair b = new Pair("Ada", 90);
        Pair c = new Pair("Ada", 91);
        System.out.println(a);
        System.out.println(a.equals(b) + " " + a.equals(c));
        System.out.println(a == b);
        System.out.println(a.name().length() + a.score());
    }
}
```

:::solution
It prints `Pair[name=Ada, score=90]`, `true false`, `false` and `93`. Equality compares the components, identity compares the object, and `a.name().length() + a.score()` is `3 + 90`.

```java
record Pair(String name, int score) { }

public class Main {
    public static void main(String[] args) {
        Pair a = new Pair("Ada", 90);
        Pair b = new Pair("Ada", 90);
        Pair c = new Pair("Ada", 91);
        System.out.println(a);
        System.out.println(a.equals(b) + " " + a.equals(c));
        System.out.println(a == b);
        System.out.println(a.name().length() + a.score());
    }
}
```
```output
Pair[name=Ada, score=90]
true false
false
93
```
:::

**Exercise 2.** Write a record `Temperature(double celsius)` with a compact constructor that rejects values below `-273.15` with an `IllegalArgumentException("below absolute zero")`, and a method `fahrenheit()`. Print the Fahrenheit value of 100 degrees Celsius and try `-300`.

:::hint
Fahrenheit is `celsius * 9 / 5 + 32`. The compact constructor has no parameter list.
:::

:::solution
```java
record Temperature(double celsius) {
    Temperature {
        if (celsius < -273.15) {
            throw new IllegalArgumentException("below absolute zero");
        }
    }

    double fahrenheit() {
        return celsius * 9 / 5 + 32;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Temperature(100).fahrenheit());
        try {
            new Temperature(-300);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
212.0
below absolute zero
```
:::

**Exercise 3.** This record is meant to be immutable but is not. Show how to break it, then fix it.

```java no-run
import java.util.List;

record Playlist(String title, List<String> songs) { }
```

:::solution
The record stores whatever list it is given, so the caller keeps a handle on it:

```java
import java.util.ArrayList;
import java.util.List;

record Playlist(String title, List<String> songs) { }

public class Main {
    public static void main(String[] args) {
        List<String> songs = new ArrayList<>(List.of("one"));
        Playlist playlist = new Playlist("mix", songs);
        songs.add("two");
        System.out.println(playlist);
    }
}
```
```output
Playlist[title=mix, songs=[one, two]]
```
The fix is a compact constructor that takes an immutable copy:

```java
import java.util.ArrayList;
import java.util.List;

record Playlist(String title, List<String> songs) {
    Playlist {
        songs = List.copyOf(songs);
    }
}

public class Main {
    public static void main(String[] args) {
        List<String> songs = new ArrayList<>(List.of("one"));
        Playlist playlist = new Playlist("mix", songs);
        songs.add("two");
        System.out.println(playlist);
    }
}
```
```output
Playlist[title=mix, songs=[one]]
```
Because `List.copyOf` returns an immutable list, `playlist.songs().add(...)` now also throws `UnsupportedOperationException`, so the leak in the other direction is closed too.
:::

**Exercise 4.** Predict the output and explain the second line.

```java
import java.util.Arrays;

record Data(int[] values) { }

public class Main {
    public static void main(String[] args) {
        int[] numbers = {1, 2, 3};
        Data one = new Data(numbers);
        Data two = new Data(numbers);
        Data three = new Data(new int[] {1, 2, 3});
        System.out.println(one.equals(two));
        System.out.println(one.equals(three));
        System.out.println(Arrays.equals(one.values(), three.values()));
    }
}
```

:::solution
It prints `true`, `false` and `true`. `one` and `two` share the same array object, so the generated `equals` (which compares the component with `equals`, that is identity for arrays) says true. `three` holds a different array with the same contents, so the records differ. `Arrays.equals` compares contents.

```java
import java.util.Arrays;

record Data(int[] values) { }

public class Main {
    public static void main(String[] args) {
        int[] numbers = {1, 2, 3};
        Data one = new Data(numbers);
        Data two = new Data(numbers);
        Data three = new Data(new int[] {1, 2, 3});
        System.out.println(one.equals(two));
        System.out.println(one.equals(three));
        System.out.println(Arrays.equals(one.values(), three.values()));
    }
}
```
```output
true
false
true
```
Use `List<Integer>` for a component like this, or override `equals`, `hashCode` and `toString` with `Arrays.equals`, `Arrays.hashCode` and `Arrays.toString`.
:::

**Exercise 5.** Convert this class to a record, keeping the behaviour of `describe()`.

```java no-run
final class Book {
    private final String title;
    private final int pages;

    Book(String title, int pages) {
        this.title = title;
        this.pages = pages;
    }

    String getTitle() { return title; }
    int getPages() { return pages; }

    String describe() {
        return title + " (" + pages + " pages)";
    }

    // plus equals, hashCode, toString written by hand
}
```

:::solution
```java
record Book(String title, int pages) {
    String describe() {
        return title + " (" + pages + " pages)";
    }
}

public class Main {
    public static void main(String[] args) {
        Book book = new Book("Dune", 612);
        System.out.println(book.describe());
        System.out.println(book);
        System.out.println(book.title());
    }
}
```
```output
Dune (612 pages)
Book[title=Dune, pages=612]
Dune
```
About twenty lines became four. Callers that used `getTitle()` must change to `title()`.
:::

**Mini-challenge: money.** Write a record `Money(long cents, String currency)` with a compact constructor that rejects negative cents or a currency that is not exactly 3 characters (`IllegalArgumentException`), and normalises the currency to upper case. Add `plus(Money other)`, which returns a new `Money` and throws `IllegalArgumentException("currency mismatch")` for different currencies. Add `toString` that prints `12.50 EUR`. Show `12.50 EUR + 0.75 EUR`, an invalid creation, and a currency mismatch.

:::hint
`cents / 100` and `cents % 100` give euros and cents; format the cents part with `String.format("%02d", ...)`. Normalise with `currency = currency.toUpperCase()` before checking the length.
:::

:::solution
```java
record Money(long cents, String currency) {
    Money {
        currency = currency.toUpperCase();
        if (cents < 0) {
            throw new IllegalArgumentException("negative amount");
        }
        if (currency.length() != 3) {
            throw new IllegalArgumentException("currency must have 3 letters");
        }
    }

    Money plus(Money other) {
        if (!currency.equals(other.currency)) {
            throw new IllegalArgumentException("currency mismatch");
        }
        return new Money(cents + other.cents, currency);
    }

    @Override
    public String toString() {
        return cents / 100 + "." + String.format("%02d", cents % 100) + " " + currency;
    }
}

public class Main {
    public static void main(String[] args) {
        Money a = new Money(1250, "eur");
        Money b = new Money(75, "EUR");
        System.out.println(a.plus(b));

        try {
            new Money(-1, "EUR");
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
        try {
            a.plus(new Money(100, "USD"));
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
13.25 EUR
negative amount
currency mismatch
```
All validation is in one place, the compact constructor, so every `Money` anywhere is valid. Money amounts in `long` cents (or `BigDecimal`) avoid the rounding errors of `double`.
:::

## Quick quiz

**1.** What does the compiler generate for `record Point(int x, int y) { }`?

:::answer
Private final fields `x` and `y`, a canonical constructor, accessors `x()` and `y()`, and `equals`, `hashCode` and `toString` based on all components. The class is final and extends `java.lang.Record`.
:::

**2.** What is a compact constructor?

:::answer
A constructor declared without a parameter list inside a record. It can validate or reassign the implicit parameters; the compiler assigns the fields from the parameters when it finishes.
:::

**3.** Is a record with a `List<String>` component immutable?

:::answer
Not by itself: the record's reference is final but the list may be changeable, by the caller or through the accessor. Make a defensive copy with `List.copyOf` in the compact constructor to get a truly immutable record.
:::

**4.** Can a record extend a class? Implement an interface? Have a setter?

:::answer
It cannot extend a class (it already extends `Record` and is final), but it can implement interfaces. It has no setters, since fields are final, and cannot declare instance fields beyond the components.
:::

**5.** Why do two records holding equal arrays compare as not equal?

:::answer
The generated `equals` compares each component with `equals`, and arrays do not override it, so it falls back to identity. Use a `List`, or override `equals` and `hashCode` with `Arrays.equals` and `Arrays.hashCode`.
:::

## Interview corner

* What is a record in Java and when would you use one? (Fresher to mid, very common since Java 16.) *Immutable data carrier; DTOs, value objects, keys, multiple return values.*
* What does a record give you automatically? *Fields, canonical constructor, accessors, `equals`, `hashCode`, `toString`.*
* Are records immutable? What are the limits? *Shallow only; mutable components need defensive copies.*
* What is a compact constructor, and how does it differ from a canonical one? *Validation and normalisation; fields assigned automatically.*
* Can records implement interfaces, have static members, be nested, be generic? *Yes to all; they cannot extend classes or declare instance fields.*
* Records versus Lombok `@Value` versus ordinary classes. *Language-level, no annotation processor; final and transparent.*
* Can you use a record as a JPA entity? *Generally no: entities need a no-arg constructor and mutability. Use them for projections and DTOs.* (Mid.)
* Why does `equals` on a record with an array component misbehave? *Arrays use identity equality.*
* How are record `equals` and `toString` implemented? (Senior.) *`invokedynamic` and `ObjectMethods`.*
* How do records relate to pattern matching and sealed types? *Record patterns deconstruct them; sealed interfaces of records model "one of several shapes" (next lesson).*

## Summary

* A record declares an immutable data carrier in one line: fields, constructor, accessors, `equals`, `hashCode` and `toString` are generated (Java 16+).
* Accessors are `x()`, not `getX()`; records are final, cannot extend classes or add instance fields, but can implement interfaces, have methods and static members.
* A compact constructor validates and normalises; every instance goes through it.
* Records are only shallowly immutable: copy mutable components, and avoid arrays.
* "Changing" a record means creating a new one, for example with a `withX` method.
* Record patterns (Java 21) take a record apart in `instanceof` and `switch`, as the next lesson shows.

Next: [Sealed Types and Pattern Matching](lesson:sealed-types-and-pattern-matching).

## References

* [Java Language Specification, SE 25: 8.10 Record Classes](https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html#jls-8.10)
* [JEP 395: Records](https://openjdk.org/jeps/395) (final in Java 16)
* [JEP 440: Record Patterns](https://openjdk.org/jeps/440) (final in Java 21)
* [Java SE 25 API: `java.lang.Record`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Record.html)
* [Oracle Java tutorial: Record Classes](https://docs.oracle.com/javase/tutorial/java/javaOO/record.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 17 and 50 (book, which predates records)
