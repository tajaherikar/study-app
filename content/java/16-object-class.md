---
title: The Object Class
description: Learn the methods every Java object inherits, and master the toString, equals and hashCode contracts that collections depend on, plus getClass, shallow versus deep copies and why clone and finalize are best avoided.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 16
---

## Why this matters

Every class you will ever write already has behaviour you never typed: it can print itself, compare itself and hash itself. That behaviour comes from `java.lang.Object`, and the defaults are rarely what you want. Get `equals` and `hashCode` wrong and a `HashSet` quietly stores duplicates, a `HashMap` "loses" entries, and the bug shows up far from its cause. The `equals`/`hashCode` contract is one of the most reliable interview topics in Java, and getting it right is a daily professional skill.

## Prerequisites

* [Inheritance](lesson:inheritance): every class extends another, and overriding with `@Override`.
* [Polymorphism](lesson:polymorphism): the difference between `instanceof` and `getClass()` matters here.
* [Arrays and Collections](lesson:arrays-and-collections): you have seen `List`, `Set` and `Map`.

## Concept: Everything extends Object

If a class does not say `extends`, it silently extends `Object`. So `Object` sits at the top of every class hierarchy, and every object (including arrays) has its methods:

| Method | What it does by default | Do you override it? |
|---|---|---|
| `String toString()` | `ClassName@hexNumber` | Almost always, for readable output |
| `boolean equals(Object o)` | `this == o` (same object) | When objects have a "value" meaning |
| `int hashCode()` | A number derived from the object's identity | Always together with `equals` |
| `Class<?> getClass()` | The run-time class of the object | No, it is `final` |
| `Object clone()` | A shallow copy (protected) | Rarely; prefer a copy constructor |
| `void finalize()` | Run by the garbage collector before reclaiming | **Never**: deprecated for removal |
| `wait`, `notify`, `notifyAll` | Thread coordination | No, they are `final` (see the concurrency lessons) |

Because every object is an `Object`, a variable of type `Object` can hold anything, and collections such as `HashSet` can call `equals` and `hashCode` on whatever you put into them. That second fact is why these methods matter so much.

## Concept: toString

`toString()` returns a text description. `System.out.println(obj)`, string concatenation (`"x = " + obj`), logging and debuggers all call it. The default prints the class name, an `@`, and a hexadecimal number, which tells you nothing useful. Override it to show the data that identifies the object. Never return `null` from it.

## Concept: equals means "same value"

The `==` operator on references asks "are these the **same object**?" The method `equals` asks "do these represent the **same value**?" The default `equals` in `Object` is just `==`, so two separately created objects are never equal until you say what equality means for your class.

Java defines a **contract** for `equals`. For non-null references `x`, `y` and `z`:

* **Reflexive**: `x.equals(x)` is true.
* **Symmetric**: `x.equals(y)` is true exactly when `y.equals(x)` is true.
* **Transitive**: if `x.equals(y)` and `y.equals(z)`, then `x.equals(z)`.
* **Consistent**: repeated calls give the same answer as long as the compared data does not change.
* **Never equal to null**: `x.equals(null)` is false (and never throws).

## Concept: hashCode, and why the two go together

`hashCode()` returns an `int` that hash-based collections (`HashMap`, `HashSet`) use to find an object quickly: the hash picks a **bucket**, and only objects in that bucket are compared with `equals`. The contract between the two methods is:

* If `a.equals(b)` is true, then `a.hashCode() == b.hashCode()` **must** be true.
* If two objects are *not* equal, their hash codes may still collide, but fewer collisions mean faster collections.
* Within one run, `hashCode` must return the same value as long as the fields used in `equals` do not change.

The golden rule: **override both or neither**, and compute `hashCode` from exactly the fields that `equals` compares.

## Code examples

### Default versus custom toString

```java title="toString"
class Plain { }

class Point {
    private final int x;
    private final int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public String toString() {
        return "Point(" + x + ", " + y + ")";
    }
}

public class Main {
    public static void main(String[] args) {
        Plain plain = new Plain();
        System.out.println(plain.toString().startsWith("Plain@"));
        Point point = new Point(3, 4);
        System.out.println(point);
        System.out.println("Location: " + point);
    }
}
```
```output
true
Point(3, 4)
Location: Point(3, 4)
```
> The default text is Plain@ followed by hex digits, which changes from run to run, so the program only tests its start. println and string concatenation both call toString for you.

### == versus equals

```java title="Identity versus value"
class Plain { }

public class Main {
    public static void main(String[] args) {
        String a = new String("java");
        String b = new String("java");
        System.out.println(a == b);
        System.out.println(a.equals(b));

        Plain p1 = new Plain();
        Plain p2 = new Plain();
        System.out.println(p1.equals(p2));
        System.out.println(p1.equals(p1));
    }
}
```
```output
false
true
false
true
```
> String overrides equals to compare the characters, so two different String objects with the same text are equal. Plain does not override it, so the inherited Object.equals falls back to ==.

### Overriding equals alone is a bug

```java title="equals without hashCode"
import java.util.HashSet;
import java.util.Set;

class Broken {
    private final int id;

    Broken(int id) {
        this.id = id;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Broken other && id == other.id;
    }
    // hashCode() not overridden: still the identity-based default
}

public class Main {
    public static void main(String[] args) {
        Set<Broken> set = new HashSet<>();
        set.add(new Broken(1));
        set.add(new Broken(1));
        System.out.println(set.size());
        System.out.println(set.contains(new Broken(1)));
    }
}
```
```output
2
false
```
> The two objects are equal, but each has its own identity-based hash code, so the set looks in different buckets and never even calls equals. (In theory two identity hashes could land in the same bucket by chance, but it is vanishingly unlikely.) The set holds a "duplicate" and cannot find an object equal to one it contains.

### A correct equals and hashCode

```java title="The recipe"
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

final class Money {
    private final long cents;
    private final String currency;

    Money(long cents, String currency) {
        this.cents = cents;
        this.currency = currency;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Money other)) {
            return false;
        }
        return cents == other.cents && Objects.equals(currency, other.currency);
    }

    @Override
    public int hashCode() {
        return Objects.hash(cents, currency);
    }

    @Override
    public String toString() {
        return cents / 100 + "." + String.format("%02d", cents % 100) + " " + currency;
    }
}

public class Main {
    public static void main(String[] args) {
        Money a = new Money(1050, "EUR");
        Money b = new Money(1050, "EUR");
        Money c = new Money(1050, "USD");

        System.out.println(a.equals(b) + " " + (a.hashCode() == b.hashCode()));
        System.out.println(a.equals(c));
        System.out.println(a.equals(null));

        Set<Money> set = new HashSet<>();
        set.add(a);
        set.add(b);
        set.add(c);
        System.out.println(set.size());

        Map<Money, String> labels = new HashMap<>();
        labels.put(a, "lunch");
        System.out.println(labels.get(new Money(1050, "EUR")));
    }
}
```
```output
true true
false
false
2
lunch
```
> The steps: (1) return true for the same reference, (2) return false if the argument is the wrong type or null (instanceof is false for null), (3) compare every significant field, using Objects.equals for fields that can be null. hashCode feeds the same fields to Objects.hash. The class is final, which sidesteps the inheritance trap shown next.

### The symmetry trap with inheritance

```java title="Breaking symmetry"
class Point {
    final int x;
    final int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Point p && x == p.x && y == p.y;
    }

    @Override
    public int hashCode() {
        return 31 * x + y;
    }
}

class ColorPoint extends Point {
    final String color;

    ColorPoint(int x, int y, String color) {
        super(x, y);
        this.color = color;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof ColorPoint cp && super.equals(o) && color.equals(cp.color);
    }

    @Override
    public int hashCode() {
        return 31 * super.hashCode() + color.hashCode();
    }
}

public class Main {
    public static void main(String[] args) {
        Point plain = new Point(1, 2);
        ColorPoint red = new ColorPoint(1, 2, "red");
        System.out.println(plain.equals(red));
        System.out.println(red.equals(plain));
    }
}
```
```output
true
false
```
> plain.equals(red) is true but red.equals(plain) is false, which violates symmetry. There is no way to add a value-bearing field in a subclass and keep equals correct for both classes. The usual answers are to make value classes final, or to use composition (a ColorPoint that has a Point) instead of inheritance. Changing equals to compare getClass() restores symmetry, but then a trivial subclass is never equal to its parent, which breaks the substitution principle you met in the polymorphism lesson.

### A key that changes after insertion

```java title="Mutable keys"
import java.util.HashSet;
import java.util.Set;

class Key {
    int id;

    Key(int id) {
        this.id = id;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Key k && id == k.id;
    }

    @Override
    public int hashCode() {
        return Integer.hashCode(id);
    }
}

public class Main {
    public static void main(String[] args) {
        Set<Key> set = new HashSet<>();
        Key key = new Key(1);
        set.add(key);
        key.id = 2;                                  // changes its hash after insertion
        System.out.println(set.contains(key));
        System.out.println(set.contains(new Key(1)));
        System.out.println(set.size());
    }
}
```
```output
false
false
1
```
> The key was filed under the bucket for hash 1. After the change, looking it up by itself searches bucket 2, and looking up an equal-to-the-old-value key finds the object in bucket 1 but equals now says no. The size is still 1, because the element is still in the set, but it is effectively lost. Use immutable fields in equals and hashCode, or never mutate objects stored in hash-based collections.

### getClass and run-time types

```java title="getClass"
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Object o = "hi";
        System.out.println(o.getClass().getName());
        System.out.println(o.getClass().getSimpleName());

        List<Integer> list = new ArrayList<>();
        System.out.println(list.getClass().getName());

        Object array = new int[0];
        System.out.println(array.getClass().getSimpleName());
        System.out.println("a".getClass() == String.class);
    }
}
```
```output
java.lang.String
String
java.util.ArrayList
int[]
true
```
> getClass returns the object's actual class (here, regardless of the declared type Object or List), as a Class object you can inspect. Writing String.class gives the same Class object without needing an instance. Reflection, a later lesson, builds on this.

### Copying: shallow versus deep

```java title="Shallow and deep copies"
import java.util.ArrayList;
import java.util.List;

class Team {
    final String name;
    final List<String> members;

    Team(String name, List<String> members) {
        this.name = name;
        this.members = members;
    }

    static Team shallowCopy(Team t) {
        return new Team(t.name, t.members);                 // shares the same list
    }

    static Team deepCopy(Team t) {
        return new Team(t.name, new ArrayList<>(t.members)); // its own list
    }
}

public class Main {
    public static void main(String[] args) {
        Team original = new Team("core", new ArrayList<>(List.of("Ada")));
        Team shallow = Team.shallowCopy(original);
        Team deep = Team.deepCopy(original);

        original.members.add("Linus");

        System.out.println(shallow.members);
        System.out.println(deep.members);

        int[][] grid = {{1, 2}, {3, 4}};
        int[][] copy = grid.clone();             // arrays have a public clone()
        copy[0][0] = 99;
        System.out.println(grid[0][0]);
    }
}
```
```output
[Ada, Linus]
[Ada]
99
```
> A shallow copy duplicates the object but shares the objects it refers to. A deep copy duplicates those too. Array.clone() is shallow as well: the outer array is new, but the rows are shared, so writing through the copy changed the original grid.

### Records generate all three methods

```java title="Records write them for you"
record Pair(int left, int right) { }

public class Main {
    public static void main(String[] args) {
        Pair a = new Pair(1, 2);
        Pair b = new Pair(1, 2);
        System.out.println(a);
        System.out.println(a.equals(b));
        System.out.println(a.hashCode() == b.hashCode());
    }
}
```
```output
Pair[left=1, right=2]
true
true
```
> Since Java 16, a record is a class whose purpose is to carry values: the compiler generates equals, hashCode and toString from its components. A later lesson covers records fully; for a plain value holder they remove all the boilerplate in this lesson.

### Equal does not always mean compareTo equals zero

```java title="BigDecimal gotcha"
import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;
import java.util.TreeSet;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        BigDecimal one = new BigDecimal("1.0");
        BigDecimal oneAgain = new BigDecimal("1.00");

        System.out.println(one.equals(oneAgain));
        System.out.println(one.compareTo(oneAgain));

        Set<BigDecimal> hashed = new HashSet<>(List.of(one, oneAgain));
        Set<BigDecimal> sorted = new TreeSet<>(List.of(one, oneAgain));
        System.out.println(hashed.size() + " " + sorted.size());
    }
}
```
```output
false
0
2 1
```
> BigDecimal.equals also compares the scale (the number of decimal places), so 1.0 and 1.00 are different. compareTo ignores scale and says they are the same number. HashSet uses equals and TreeSet uses compareTo, so the same data gives different sizes. When you write a Comparable class, keep compareTo consistent with equals, and document it when you cannot.

## Common mistakes and gotchas

**Overriding `equals` without `hashCode`.** The most famous Java bug. Collections silently misbehave. Always override both.

**Writing `equals(Point other)` instead of `equals(Object other)`.** That is an overload, not an override, so collections never call it. `@Override` makes the compiler catch this.

**Comparing strings (or boxed numbers) with `==`.** It sometimes works for small cached values and string literals, and then fails in production. Use `equals`. Inside your own `equals`, compare reference fields with `Objects.equals`, which also handles `null`.

**Using fields in `hashCode` that `equals` ignores** (or the reverse). Equal objects must produce equal hashes. The fields should match exactly.

**Mutable fields in `equals`/`hashCode` of objects used as keys.** An object that changes after insertion is lost inside the collection.

**A `toString` that throws, loops or leaks secrets.** Two objects whose `toString` prints each other recurse until `StackOverflowError`. Do not print passwords or tokens: logs live for a long time.

**`equals` that throws on `null` or a wrong type.** It must return `false`, not throw `NullPointerException` or `ClassCastException`.

**Relying on `hashCode` for anything but hashing.** It is not unique, not stable across runs, and not an ID. The default value is not a memory address either.

**Calling `getClass() != o.getClass()` versus `instanceof` without thinking.** `instanceof` allows subclass instances to be equal, but cannot be made symmetric once a subclass adds state; `getClass()` is strict, so subclasses are never equal to the parent. Pick one deliberately; for a `final` class, `instanceof` is the simplest.

**Using `clone()` and `Cloneable`.** It is a famously flawed design (see below). Use a copy constructor or a static factory.

**Overriding `finalize()`.** It is deprecated for removal, unreliable and slow. Use `try`-with-resources or `Cleaner` instead.

## Under the hood

**The default `toString` and `hashCode`.** `Object.toString()` is defined as `getClass().getName() + "@" + Integer.toHexString(hashCode())`. The default `hashCode()` is an **identity hash**: HotSpot generates a pseudo-random number the first time it is asked and stores it in the object's header, so it stays the same for the object's lifetime. It is not the memory address (objects move during garbage collection), and different objects can share a value.

```text
Object layout (conceptually):

  +---------------------------+
  | header: identity hash,    |   <- set lazily on the first hashCode() call
  |         lock bits, GC age,|
  |         pointer to class  |
  +---------------------------+
  | fields declared by Plain, |
  | its superclasses, ...     |
  +---------------------------+
```

**How a `HashMap` uses your methods.** On `put(key, value)` it computes `key.hashCode()`, mixes the high bits into the low bits (`h ^ (h >>> 16)`), and uses the result to choose one slot of an internal array (the array length is a power of two, so the slot is `hash & (length - 1)`). If that **bucket** already holds entries, it compares hashes first, then calls `equals` on those with the same hash. A bucket is a small linked list, and a long one (8 or more entries, in a large enough table) is converted to a balanced tree, so even many collisions degrade to `O(log n)` rather than `O(n)`. This is why a wrong `hashCode` cannot be rescued by a correct `equals`: `equals` is only reached once the bucket is right.

```text
set.add(new Broken(1)); set.add(new Broken(1));

  hash(first)  = 1284527  -> bucket 7
  hash(second) = 9932011  -> bucket 3        <- never meets the first; equals() is never called
```

**What `Objects.hash` does.** `Objects.hash(a, b, c)` boxes its arguments into an array and calls `Arrays.hashCode`, which computes `result = 31 * result + element.hashCode()` for each element, starting from 1. That is why `Objects.hash(1, 2)`, `List.of(1, 2).hashCode()` and `Arrays.hashCode(new int[]{1, 2})` are all `994`. The array allocation is negligible in most code; hot paths can write the formula by hand.

**Why 31?** It is an odd prime, so multiplication does not lose information the way an even factor would, and the JIT can compute `31 * x` as `(x << 5) - x`.

**Why `clone` is considered broken.** `Object.clone()` is `protected` and works by copying the object's memory field by field without calling any constructor. You must implement the marker interface `Cloneable` (which declares no methods) or it throws `CloneNotSupportedException`; the copy is shallow, so mutable fields are shared; and `final` fields cannot be re-assigned for a deep copy. Arrays are the one place where `clone()` is public and useful.

**`finalize()` and its replacement.** Deprecated since Java 9 and **deprecated for removal in Java 18** (JEP 421), because finalizers run at unpredictable times on a special thread, can resurrect objects and slow down garbage collection. For cleanup, use `try`-with-resources for deterministic closing, and `java.lang.ref.Cleaner` as a safety net.

**`wait`, `notify` and `notifyAll`** let threads coordinate on an object's monitor lock. Every object carries a lock, which is why they live on `Object`. You will use them via higher-level tools in the concurrency lessons.

## Best practices

* Override `toString` on every value-like class, and include the identifying fields.
* Override `equals` and `hashCode` **together**, from the same set of immutable fields.
* Follow the `equals` recipe: same reference, then type check with `instanceof` (or `getClass`), then compare fields. Use `Objects.equals` and `Objects.hash`.
* Prefer **immutable** classes for anything used as a map key or set element.
* Make value classes `final` (or use a `record`), which avoids the symmetry trap.
* Use `@Override` on all three methods.
* Prefer a **record** for plain data carriers (Java 16+).
* Prefer a copy constructor or factory method over `clone()`. Be explicit about shallow versus deep.
* Never rely on identity hash codes or the default `toString` in logic.
* Do not use `finalize()`.
* When a class implements `Comparable`, keep `compareTo` consistent with `equals`.

## Practice

**Exercise 1.** Predict the output. Then explain which line depends on string interning.

```java
public class Main {
    public static void main(String[] args) {
        String s1 = "hi";
        String s2 = "hi";
        String s3 = new String("hi");
        System.out.println(s1 == s2);
        System.out.println(s1 == s3);
        System.out.println(s1.equals(s3));
        System.out.println(s1 == s3.intern());
    }
}
```

:::solution
The output is `true`, `false`, `true`, `true`. Identical string literals in the source are stored once in the string pool, so `s1 == s2`. `new String("hi")` always creates a separate object, so `s1 == s3` is false even though the text matches, and `equals` says true. `intern()` returns the pooled instance, so it is the same object as `s1`. Never rely on `==` for strings: use `equals`.

```java
public class Main {
    public static void main(String[] args) {
        String s1 = "hi";
        String s2 = "hi";
        String s3 = new String("hi");
        System.out.println(s1 == s2);
        System.out.println(s1 == s3);
        System.out.println(s1.equals(s3));
        System.out.println(s1 == s3.intern());
    }
}
```
```output
true
false
true
true
```
:::

**Exercise 2.** This class has `equals` but not `hashCode`. Using it as a `HashMap` key, `get` returns `null` even for an equal key. Add the missing method so the program prints `Ada` and then `true`.

```java
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

class Person {
    private final String name;
    private final int age;

    Person(String name, int age) {
        this.name = name;
        this.age = age;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Person p && age == p.age && Objects.equals(name, p.name);
    }
}

public class Main {
    public static void main(String[] args) {
        Map<Person, String> nicknames = new HashMap<>();
        nicknames.put(new Person("Ada", 36), "Ada");
        System.out.println(nicknames.get(new Person("Ada", 36)));
        System.out.println(new Person("Ada", 36).equals(new Person("Ada", 36)));
    }
}
```

:::hint
Use the same two fields as `equals`: `return Objects.hash(name, age);`.
:::

:::solution
```java
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

class Person {
    private final String name;
    private final int age;

    Person(String name, int age) {
        this.name = name;
        this.age = age;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Person p && age == p.age && Objects.equals(name, p.name);
    }

    @Override
    public int hashCode() {
        return Objects.hash(name, age);
    }
}

public class Main {
    public static void main(String[] args) {
        Map<Person, String> nicknames = new HashMap<>();
        nicknames.put(new Person("Ada", 36), "Ada");
        System.out.println(nicknames.get(new Person("Ada", 36)));
        System.out.println(new Person("Ada", 36).equals(new Person("Ada", 36)));
    }
}
```
```output
Ada
true
```
The hash must be computed from the same fields as `equals`. Without it, the two equal keys had different identity hashes, so `get` searched the wrong bucket.
:::

**Exercise 3.** Predict the output of this program.

```java
import java.util.List;
import java.util.Objects;

public class Main {
    public static void main(String[] args) {
        System.out.println(Objects.hash(1, 2) == List.of(1, 2).hashCode());
        System.out.println(Objects.hashCode(null));
        System.out.println(Objects.hash());
        System.out.println("".hashCode());
    }
}
```

:::solution
The output is `true`, `0`, `1`, `0`. `Objects.hash` and `List.hashCode` both use the 31-multiplier formula starting from 1, so they agree. `Objects.hashCode(null)` is defined as 0. `Objects.hash()` with no arguments is the hash of an empty array, which is the starting value, 1. The empty string has hash 0.

```java
import java.util.List;
import java.util.Objects;

public class Main {
    public static void main(String[] args) {
        System.out.println(Objects.hash(1, 2) == List.of(1, 2).hashCode());
        System.out.println(Objects.hashCode(null));
        System.out.println(Objects.hash());
        System.out.println("".hashCode());
    }
}
```
```output
true
0
1
0
```
:::

**Exercise 4.** Write a `toString` for `Book` (fields `title` and a possibly-`null` `subtitle`) that prints `Dune` when there is no subtitle and `Dune: Messiah` when there is. Do not let a `null` subtitle print the text `null`.

```java
class Book {
    private final String title;
    private final String subtitle;      // may be null

    Book(String title, String subtitle) {
        this.title = title;
        this.subtitle = subtitle;
    }

    // write toString here
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Book("Dune", null));
        System.out.println(new Book("Dune", "Messiah"));
    }
}
```

:::solution
```java
class Book {
    private final String title;
    private final String subtitle;      // may be null

    Book(String title, String subtitle) {
        this.title = title;
        this.subtitle = subtitle;
    }

    @Override
    public String toString() {
        return subtitle == null ? title : title + ": " + subtitle;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Book("Dune", null));
        System.out.println(new Book("Dune", "Messiah"));
    }
}
```
```output
Dune
Dune: Messiah
```
Check for `null` explicitly. (Concatenating a `null` reference does not throw, it prints the text `null`, which is exactly the bug the exercise warns about.)
:::

**Exercise 5.** What does this program print, and what is wrong with the design? Fix it so the last line prints `found`.

```java
import java.util.HashMap;
import java.util.Map;

class Id {
    int value;

    Id(int value) {
        this.value = value;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Id other && value == other.value;
    }

    @Override
    public int hashCode() {
        return Integer.hashCode(value);
    }
}

public class Main {
    public static void main(String[] args) {
        Map<Id, String> map = new HashMap<>();
        Id key = new Id(1);
        map.put(key, "found");
        key.value = 2;
        System.out.println(map.get(key));
        System.out.println(map.get(new Id(1)));
    }
}
```

:::solution
It prints `null` twice: after `key.value = 2` the entry sits in the bucket for hash 1, so looking it up by the changed key searches bucket 2, and looking up `new Id(1)` reaches the right bucket but `equals` now fails because the stored key has value 2. The design flaw is a mutable field used in `equals` and `hashCode`. Making the field `final` removes the possibility of changing the key.

```java
import java.util.HashMap;
import java.util.Map;

class Id {
    private final int value;

    Id(int value) {
        this.value = value;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Id other && value == other.value;
    }

    @Override
    public int hashCode() {
        return Integer.hashCode(value);
    }
}

public class Main {
    public static void main(String[] args) {
        Map<Id, String> map = new HashMap<>();
        Id key = new Id(1);
        map.put(key, "found");
        System.out.println(map.get(key));
        System.out.println(map.get(new Id(1)));
    }
}
```
```output
found
found
```
With a `final` field, the compiler rejects `key.value = 2`, and the bug cannot happen.
:::

**Mini-challenge: a Version value class.** Write a `final` class `Version` with `int major, minor, patch`. Give it a static factory `Version.parse("1.2.3")`, `toString()` that prints `1.2.3`, and a correct `equals` and `hashCode`. In `main`, show that two `parse("1.2.3")` results are equal, that a `HashSet` containing both has size 1, and that `parse("1.2.4")` is different.

:::hint
`"1.2.3".split("\\.")` gives the parts as strings; convert each with `Integer.parseInt`. The dot is a regex special character, so it must be escaped.
:::

:::solution
```java
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

final class Version {
    private final int major;
    private final int minor;
    private final int patch;

    private Version(int major, int minor, int patch) {
        this.major = major;
        this.minor = minor;
        this.patch = patch;
    }

    static Version parse(String text) {
        String[] parts = text.split("\\.");
        return new Version(
                Integer.parseInt(parts[0]),
                Integer.parseInt(parts[1]),
                Integer.parseInt(parts[2]));
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        return o instanceof Version v
                && major == v.major && minor == v.minor && patch == v.patch;
    }

    @Override
    public int hashCode() {
        return Objects.hash(major, minor, patch);
    }

    @Override
    public String toString() {
        return major + "." + minor + "." + patch;
    }
}

public class Main {
    public static void main(String[] args) {
        Version a = Version.parse("1.2.3");
        Version b = Version.parse("1.2.3");
        Version c = Version.parse("1.2.4");

        System.out.println(a + " equals " + b + ": " + a.equals(b));

        Set<Version> set = new HashSet<>();
        set.add(a);
        set.add(b);
        System.out.println(set.size());
        System.out.println(a.equals(c));
    }
}
```
```output
1.2.3 equals 1.2.3: true
1
false
```
The class is `final` and its fields are `final`, so it is safe as a map key and cannot break symmetry. With a `record Version(int major, int minor, int patch)`, you would get `equals` and `hashCode` for free, and only the custom `toString` and `parse` would remain.
:::

## Quick quiz

**1.** What does the default `equals` in `Object` do?

:::answer
It compares references with `==`, so an object is only equal to itself. Classes with value meaning must override it.
:::

**2.** You override `equals` but not `hashCode`. What can go wrong?

:::answer
Two equal objects may have different hash codes, so hash-based collections search different buckets: a `HashSet` can hold "duplicates" and `contains` or `get` can fail for an equal object. It violates the contract that equal objects have equal hash codes.
:::

**3.** Do two objects with the same `hashCode` have to be equal?

:::answer
No. Collisions are allowed (the number of possible objects is far larger than the number of `int` values). The hash only narrows the search; `equals` makes the final decision.
:::

**4.** Why is `x.equals(y)` safer than `x == y` for strings, and when can `x.equals(y)` throw?

:::answer
`==` compares object identity, so equal text in different objects gives false. `equals` compares the characters. `x.equals(y)` throws `NullPointerException` only when `x` is `null`; `y` may be null (it returns false). Write `"literal".equals(x)` or `Objects.equals(x, y)` to be null-safe.
:::

**5.** What is the difference between a shallow and a deep copy?

:::answer
A shallow copy duplicates the object itself but shares the objects its fields refer to, so changing a shared mutable object shows through both copies. A deep copy also duplicates the referenced objects, so the copy is fully independent.
:::

## Interview corner

* What is the `equals`/`hashCode` contract? What breaks if you violate it? (Fresher to mid, extremely common.) *The five `equals` properties, equal objects have equal hashes, and the `HashSet` failure case in this lesson.*
* Difference between `==` and `equals()`. (Fresher, very common.) *Identity versus value; the string pool.*
* Why must you override `hashCode` when you override `equals`? *Buckets, then `equals`.*
* How does `HashMap` work internally? (Mid, very common.) *Hash, spread, index, bucket, `equals`, treeification, resizing.*
* Can two different objects have the same hash code? Is `hashCode` unique? *Yes; collisions are normal.*
* What happens if a key is mutated after being put in a `HashMap`? *It becomes unreachable by normal lookup.*
* What is the default `toString`, and what is the default `hashCode`? *Class name plus hex identity hash; the identity hash is not the address.*
* Why is `clone()` considered problematic? What are the alternatives? *`Cloneable` marker, shallow copy, `final` fields, no constructor; use a copy constructor or factory.*
* Why was `finalize()` deprecated? What replaces it? *JEP 421; `try`-with-resources and `Cleaner`.*
* How do you write a correct `equals` for a class hierarchy? (Senior.) *Symmetry trap, `getClass` versus `instanceof`, composition, or `final` value classes.*
* Why are `HashMap` keys usually immutable? Why is `String` a popular key? *Stable hash; `String` is immutable and caches its hash.*
* Why does `new BigDecimal("1.0").equals(new BigDecimal("1.00"))` return false? *The scale is part of `equals`; use `compareTo`.*

## Summary

* Every class extends `Object`, so every object has `toString`, `equals`, `hashCode`, `getClass`, and the other inherited methods.
* Override `toString` for readable output. The default tells you nothing.
* `==` is identity; `equals` is value equality, and by default it is the same as `==`.
* `equals` must be reflexive, symmetric, transitive, consistent and false for `null`.
* Equal objects must have equal hash codes. Override both methods together, using the same immutable fields, with `Objects.equals` and `Objects.hash`.
* Mutable fields in `equals`/`hashCode` can lose objects inside hash collections.
* Inheritance and `equals` do not mix well: use `final` classes, records or composition.
* Copies are shallow unless you make them deep; prefer a copy constructor to `clone()`, and never use `finalize()`.
* Records (Java 16+) generate `equals`, `hashCode` and `toString` for you.

Next: [Nested, Inner, Local and Anonymous Classes](lesson:nested-and-inner-classes).

## References

* [Java SE 25 API: `java.lang.Object`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html) (the authoritative `equals` and `hashCode` contracts)
* [Java SE 25 API: `java.util.Objects`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Objects.html)
* [Java SE 25 API: `java.util.HashMap`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html)
* [JEP 421: Deprecate Finalization for Removal](https://openjdk.org/jeps/421) (Java 18)
* [JEP 395: Records](https://openjdk.org/jeps/395) (Java 16)
* [Oracle Java tutorial: Object as a Superclass](https://docs.oracle.com/javase/tutorial/java/IandI/objectclass.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 10 to 14 (book)
