---
title: Encapsulation and Immutability
description: Protect an object's state behind a small public interface, avoid leaky getters with defensive copies, understand why final does not mean immutable, and learn the recipe for immutable classes and read-only collections.
difficulty: INTERMEDIATE
estimatedTime: 80
order: 18
---

## Why this matters

Most bugs in large programs are not "the computer did the wrong thing". They are "some other part of the program changed my data when I was not looking". **Encapsulation** limits who can change an object's state, and **immutability** removes the possibility entirely. Together they make code easier to reason about, safe to share between threads and safe to use as a map key. You will meet both in every code review and in most interviews ("how do you create an immutable class?" is a classic).

## Prerequisites

* [Classes and Objects](lesson:classes-and-objects): fields, constructors and methods.
* [Packages, Imports and Access Modifiers](lesson:packages-and-access): `private`, package-private, `protected` and `public`.
* [The Object Class](lesson:object-class): `equals`, `hashCode` and why mutable keys are dangerous.
* [Nested, Inner, Local and Anonymous Classes](lesson:nested-and-inner-classes): the builder pattern uses a nested class.

## Concept: Encapsulation

**Encapsulation** means bundling data with the code that works on it, and **hiding** the data behind a small public interface. In Java you do it by making fields `private` and exposing only the methods that make sense.

The point is not "every field needs a getter and a setter". A class with a private field plus a public getter and setter for it is exactly as exposed as a public field. The point is to protect the object's **invariants**: facts that must always be true, such as "a balance is never negative" or "the start of a range is not after its end". If all changes go through methods, those methods can check the rules in one place. This is why a good class offers **behaviour** (`deposit`, `withdraw`) rather than raw access to the data ("tell, don't ask").

Encapsulation also lets you change the *inside* later (switch a `List` to an array, cache a value, add validation) without breaking any code that uses the class.

## Concept: Leaky encapsulation

A `private` field is not safe if a method hands out a reference to a **mutable** object inside it. The caller then holds the same list, array or date as the object does and can change it, bypassing every check. The cures are **defensive copies** (copy on the way in, copy on the way out), or returning a read-only view or an immutable object.

## Concept: Immutability

An **immutable** object cannot change after it has been constructed. `String`, the wrapper types (`Integer`, `Boolean`), `BigDecimal`, `LocalDate` and the collections made by `List.of` are all immutable. To "change" one, you create a new object.

Why this is valuable:

* **Simple to reason about**: it has one state, forever; no invariant can be broken later.
* **Thread-safe** with no locking, because nothing can change while others read it.
* **Safe as a key** in a `HashMap` or element in a `HashSet`: the hash code never changes.
* **Safe to share** and cache without copying.
* **Failure-atomic**: a failed operation cannot leave it half-modified.

The cost is that every change allocates a new object. For small objects, that is usually cheap on the JVM. For large ones that change often (a long text being built), use a mutable builder such as `StringBuilder` and produce the immutable result at the end.

## Concept: The recipe for an immutable class

1. Declare the class `final` (or make all its constructors private), so no subclass can add mutable state or override methods.
2. Make every field `private` and `final`.
3. Provide no setters or other methods that change fields.
4. **Copy mutable inputs** in the constructor (`List.copyOf(list)`, `array.clone()`).
5. **Do not leak mutable fields**: return copies or immutable types from getters.
6. Offer "wither" methods that return a new object (`withEnd(10)`) instead of changing this one.
7. Validate in the constructor, so an invalid object can never exist.

## Concept: final is not the same as immutable

`final` on a **variable** means the variable cannot be re-assigned. It says nothing about the object a reference points to: a `final List<String>` can still receive `add` calls. `final` on a **field** is one ingredient of an immutable class, not the whole recipe. (`final` on a method forbids overriding, and `final` on a class forbids subclassing.)

## Concept: Read-only collections

| Way | What you get | Changes in the source show through? |
|---|---|---|
| `List.of(...)` (Java 9) | A truly immutable list; no `null`s allowed | n/a (not built from another list) |
| `List.copyOf(c)` (Java 10) | An immutable **snapshot** copy | No |
| `Collections.unmodifiableList(c)` | A read-only **view** over the same list | **Yes** |
| `stream.toList()` (Java 16) | An unmodifiable list | No |

Prefer the first, second and fourth: they are immutable. An unmodifiable *view* is only safe if nobody else keeps a reference to the underlying list.

## Code examples

### Protecting an invariant

```java title="A class that guards its rules"
class Account {
    private long balanceCents;

    Account(long openingCents) {
        if (openingCents < 0) {
            throw new IllegalArgumentException("opening balance must not be negative");
        }
        this.balanceCents = openingCents;
    }

    void deposit(long cents) {
        if (cents <= 0) {
            throw new IllegalArgumentException("deposit must be positive");
        }
        balanceCents += cents;
    }

    void withdraw(long cents) {
        if (cents <= 0 || cents > balanceCents) {
            throw new IllegalArgumentException("invalid withdrawal");
        }
        balanceCents -= cents;
    }

    long balance() {
        return balanceCents;
    }
}

public class Main {
    public static void main(String[] args) {
        Account account = new Account(1000);
        account.deposit(500);
        account.withdraw(200);
        System.out.println(account.balance());

        try {
            account.withdraw(5000);
        } catch (IllegalArgumentException e) {
            System.out.println("rejected: " + e.getMessage());
        }
        System.out.println(account.balance());
    }
}
```
```output
1300
rejected: invalid withdrawal
1300
```
> There is no setBalance. The only ways to change the balance are deposit and withdraw, and both enforce the rules, so no code anywhere can make the balance negative. A rejected call leaves the object unchanged. (Exceptions get a full lesson later; here, throw stops the method and the catch block handles it.)

### A getter that leaks

```java title="Leaking an internal list"
import java.util.ArrayList;
import java.util.List;

class Roster {
    private final List<String> names = new ArrayList<>();

    void add(String name) {
        names.add(name);
    }

    List<String> leaky() {
        return names;                  // hands out the real list
    }

    List<String> safe() {
        return List.copyOf(names);     // hands out an immutable snapshot
    }

    int size() {
        return names.size();
    }
}

public class Main {
    public static void main(String[] args) {
        Roster roster = new Roster();
        roster.add("Ada");

        roster.leaky().add("Intruder");        // bypasses add()
        System.out.println(roster.size());

        try {
            roster.safe().add("Another");
        } catch (UnsupportedOperationException e) {
            System.out.println("safe() is read-only");
        }
        System.out.println(roster.safe());
    }
}
```
```output
2
safe() is read-only
[Ada, Intruder]
```
> The names field is private and final, yet outside code added an element, because leaky() returned the same list object. Copying on the way out stops that. If Roster later needed to validate names in add(), the leaky version would make that validation pointless.

### An immutable class

```java title="Immutable Range with wither methods"
final class Range {
    private final int start;
    private final int end;

    Range(int start, int end) {
        if (start > end) {
            throw new IllegalArgumentException("start must not exceed end");
        }
        this.start = start;
        this.end = end;
    }

    int length() {
        return end - start;
    }

    Range shift(int by) {
        return new Range(start + by, end + by);      // a new object; this one is unchanged
    }

    Range withEnd(int newEnd) {
        return new Range(start, newEnd);
    }

    @Override
    public String toString() {
        return "[" + start + ", " + end + ")";
    }
}

public class Main {
    public static void main(String[] args) {
        Range range = new Range(2, 5);
        Range shifted = range.shift(10);
        System.out.println(range);
        System.out.println(shifted);
        System.out.println(range.length());

        try {
            range.withEnd(1);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
[2, 5)
[12, 15)
3
start must not exceed end
```
> Every rule of the recipe is here: final class, private final fields, no setters, validation in the constructor. Because withEnd goes through the constructor, even a modified copy cannot violate the invariant. A Range that exists is always valid.

### Defensive copies on the way in

```java title="Copy on input"
import java.util.ArrayList;
import java.util.List;

class Schedule {
    private final List<String> tasks;

    Schedule(List<String> tasks) {
        this.tasks = List.copyOf(tasks);         // snapshot
    }

    List<String> tasks() {
        return tasks;                            // already immutable, safe to return
    }
}

class WeakSchedule {
    private final List<String> tasks;

    WeakSchedule(List<String> tasks) {
        this.tasks = tasks;                      // keeps the caller's list!
    }

    List<String> tasks() {
        return tasks;
    }
}

public class Main {
    public static void main(String[] args) {
        List<String> input = new ArrayList<>(List.of("write", "test"));
        Schedule strong = new Schedule(input);
        WeakSchedule weak = new WeakSchedule(input);

        input.add("deploy");

        System.out.println(strong.tasks());
        System.out.println(weak.tasks());
    }
}
```
```output
[write, test]
[write, test, deploy]
```
> Both classes have private final fields, but WeakSchedule still shares its list with whoever created it. Copying in the constructor (and returning immutable data) is the second half of encapsulating a collection. For arrays use array.clone().

### final is not immutable

```java title="final only freezes the variable"
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        final List<String> list = new ArrayList<>();
        list.add("x");
        list.add("y");
        System.out.println(list);

        final int[] numbers = {1, 2};
        numbers[0] = 99;
        System.out.println(numbers[0]);
    }
}
```
```output
[x, y]
99
```
> The variables list and numbers can never point at a different object, but the objects themselves are fully mutable. Assigning list = new ArrayList<>() would be a compile error; calling list.add is not.

### Strings are immutable

```java title="Methods return new strings"
public class Main {
    public static void main(String[] args) {
        String s = "abc";
        s.toUpperCase();                    // result thrown away
        System.out.println(s);

        s = s.toUpperCase();                // re-assign the variable to the new String
        System.out.println(s);
    }
}
```
```output
abc
ABC
```
> A String never changes, so toUpperCase builds a new String and the original stays "abc". This is the most common beginner surprise with immutable types: ignoring the return value does nothing.

### Three kinds of read-only list

```java title="View versus snapshot versus List.of"
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> source = new ArrayList<>(List.of("a", "b"));
        List<String> view = Collections.unmodifiableList(source);
        List<String> snapshot = List.copyOf(source);
        List<String> literal = List.of("a", "b");

        source.add("z");
        System.out.println(view);
        System.out.println(snapshot);

        System.out.println(List.copyOf(literal) == literal);

        try {
            literal.add("c");
        } catch (UnsupportedOperationException e) {
            System.out.println("List.of is immutable");
        }
        try {
            List.of("a", null);
        } catch (NullPointerException e) {
            System.out.println("List.of rejects null");
        }
    }
}
```
```output
[a, b, z]
[a, b]
true
List.of is immutable
List.of rejects null
```
> The unmodifiable view is a window onto source, so it shows the later "z". copyOf made a snapshot. List.copyOf of a list that is already immutable returns the same instance instead of copying again, which is why that comparison is true. Immutable lists refuse nulls.

### Validate before super (Java 25)

```java title="Flexible constructor bodies"
class Base {
    final int value;

    Base(int value) {
        this.value = value;
    }
}

class Positive extends Base {
    Positive(int value) {
        if (value <= 0) {                     // runs before super(...): new in Java 25
            throw new IllegalArgumentException("value must be positive");
        }
        super(value);
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Positive(5).value);
        try {
            new Positive(-1);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
5
value must be positive
```
> Before Java 25 the call to super(...) had to be the first statement, so checks on the argument needed a static helper method trick. Flexible constructor bodies (JEP 513, final in Java 25) allow statements that do not touch this before super(...). That makes it natural to validate input and fail early, before a half-built object exists. This code does not compile on Java 21 or earlier.

### The same idea as a record

```java title="Range as a record (Java 16+)"
record Range(int start, int end) {
    Range {
        if (start > end) {
            throw new IllegalArgumentException("start must not exceed end");
        }
    }

    Range shift(int by) {
        return new Range(start + by, end + by);
    }
}

public class Main {
    public static void main(String[] args) {
        Range range = new Range(2, 5);
        System.out.println(range);
        System.out.println(range.shift(10));
        System.out.println(range.equals(new Range(2, 5)));
    }
}
```
```output
Range[start=2, end=5]
Range[start=12, end=15]
true
```
> A record is a ready-made immutable data class: private final fields, accessors, equals, hashCode and toString are generated, and the compact constructor (the block without parameters) validates. A record is only shallowly immutable: if a component is a mutable list, you still need List.copyOf inside the compact constructor. Records get their own lesson soon.

## Common mistakes and gotchas

**Public fields, or a setter for every field.** This provides the look of encapsulation with none of the protection. Add a setter only when changing the value is a real operation with rules.

**Returning the internal mutable object.** `getItems()` that returns the field lets callers change it. Return a copy, an immutable list or an unmodifiable view.

**Storing the caller's mutable argument.** Constructor takes a `List`, `Date` or `int[]` and keeps it. The caller can change it afterwards. Copy it first.

**Thinking `final` makes things immutable.** `final List<String>` is a constant *reference* to a mutable list.

**Forgetting to use the result of a method on an immutable object.** `s.trim();` and `date.plusDays(1);` do nothing on their own. Assign the result.

**Using `Collections.unmodifiableList(x)` and believing it is immutable.** It is a view: whoever holds `x` can still change it.

**Mutable `Date`.** `java.util.Date` is mutable and error-prone. Use `java.time` (`LocalDate`, `Instant`), which is immutable, in new code.

**Not making the class `final`.** A subclass can add mutable fields or override accessors, breaking the immutability promise callers rely on.

**Shallow immutability.** All fields `final`, but one of them points at a mutable object that you share. The class is only as immutable as its deepest field.

**Leaking `this` from a constructor.** Passing `this` to another thread or registry before the constructor ends lets others see a half-built object, and can defeat the thread-safety guarantees of `final` fields.

**Making everything immutable regardless of cost.** Rebuilding a large object on every small change can be wasteful. Use a builder or a mutable object kept private to one place.

**Reflection and serialization can still break encapsulation.** `private` is a design tool and a compile-time check, not a security boundary.

## Under the hood

**`private` is checked by the compiler and the JVM.** The access flags are recorded in the class file and enforced when classes are linked and when members are accessed. Reflection can override them with `setAccessible(true)` unless the module system or a security policy forbids it, which is why encapsulation protects against mistakes, not against attackers inside your process.

**What `final` fields buy you in the memory model.** The Java Memory Model (JLS chapter 17, section 17.5) gives `final` fields a special guarantee: once a constructor has finished, any thread that sees a reference to the object is also guaranteed to see the correct values of its `final` fields, even if the reference was shared through a data race, with no synchronisation. Non-final fields get no such promise. This **safe publication** guarantee, together with the absence of later changes, is what makes immutable objects thread-safe. It only holds if `this` does not escape during construction.

**How `List.of` is built.** The factories return instances of private JDK classes (`ImmutableCollections.List12` for one or two elements and `ListN` for more) that throw `UnsupportedOperationException` from every mutator. `List.copyOf` checks whether its argument is already one of these immutable classes and returns it unchanged. Otherwise it copies the elements into a new `ListN`.

```text
Collections.unmodifiableList(source)        List.copyOf(source)
  +-------------+                              +-------------+      +-------------+
  | wrapper     | ---> source (live) ---> ...  | ListN       |      | source      |
  +-------------+                              | [a, b]      |      | [a, b, z]   |
  view sees later changes                      +-------------+      +-------------+
                                               snapshot, independent
```

**How `String` stays immutable.** Its characters are held in a private `final byte[]` that is never exposed; no method modifies it. Because it can never change, `String` can cache its own hash code, be shared safely (the string pool), and be used for security-sensitive values such as class names and file paths without anyone changing them after a check.

**Why immutable objects are cheap to share, and cheap enough to create.** The JVM allocates small objects by bumping a pointer in a thread-local buffer, and short-lived garbage is collected very cheaply by the young-generation collector. The JIT compiler can often remove the allocation altogether (**escape analysis**) when a short-lived object never leaves a method.

**Records.** A record's fields are `private final`, and the generated accessor, `equals`, `hashCode` and `toString` methods are produced from them (the compiler links `toString` and friends with `invokedynamic` through `ObjectMethods`). Like any class, a record is only as immutable as its components.

## Best practices

* Make fields `private`. Expose **behaviour**, not data.
* Validate in constructors and mutators so invariants always hold.
* **Default to immutable.** Make a class mutable only when you have a reason, and keep the mutable surface small.
* Follow the recipe: `final` class, `private final` fields, no setters, defensive copies, validation, wither methods.
* Copy mutable arguments in and mutable fields out, or hold immutable types (`List.copyOf`, `Map.copyOf`, `Set.copyOf`).
* Prefer immutable factories (`List.of`, `stream.toList()`) to unmodifiable views.
* Use **records** for plain immutable data (Java 16+). Make the record's mutable components defensive inside the compact constructor.
* Use `java.time` instead of `Date` and `Calendar`.
* Use a **builder** for classes with many optional values, and make the built object immutable.
* Mark local variables and fields `final` when they should not change. It documents intent and catches mistakes, even though it does not by itself make an object immutable.
* Do not let `this` escape from a constructor.
* Document the thread-safety of your class.

## Practice

**Exercise 1.** Predict the output. Which line shows a broken encapsulation?

```java
import java.util.ArrayList;
import java.util.List;

class Library {
    private final List<String> books = new ArrayList<>();

    void add(String title) {
        if (title != null && !title.isBlank()) {
            books.add(title);
        }
    }

    List<String> getBooks() {
        return books;
    }
}

public class Main {
    public static void main(String[] args) {
        Library library = new Library();
        library.add("Dune");
        library.add("   ");
        library.getBooks().add("");
        System.out.println(library.getBooks());
        System.out.println(library.getBooks().size());
    }
}
```

:::solution
It prints `[Dune, ]` and `2`. `add` rejects the blank title, but `getBooks()` hands out the real list, so the caller added an empty title directly, bypassing the validation. Returning `List.copyOf(books)` (or `Collections.unmodifiableList(books)`) closes the hole.

```java
import java.util.ArrayList;
import java.util.List;

class Library {
    private final List<String> books = new ArrayList<>();

    void add(String title) {
        if (title != null && !title.isBlank()) {
            books.add(title);
        }
    }

    List<String> getBooks() {
        return books;
    }
}

public class Main {
    public static void main(String[] args) {
        Library library = new Library();
        library.add("Dune");
        library.add("   ");
        library.getBooks().add("");
        System.out.println(library.getBooks());
        System.out.println(library.getBooks().size());
    }
}
```
```output
[Dune, ]
2
```
:::

**Exercise 2.** Make this class immutable. Keep the names `name()` and `hobbies()` for the accessors, and add `withName(String)` that returns a changed copy.

```java no-run
import java.util.ArrayList;
import java.util.List;

class Person {
    private String name;
    private List<String> hobbies = new ArrayList<>();

    void setName(String name) {
        this.name = name;
    }

    String getName() {
        return name;
    }

    List<String> getHobbies() {
        return hobbies;
    }
}
```

:::hint
`final` class, `private final` fields, a constructor that takes the name and the hobbies and copies the list with `List.copyOf`, no setters.
:::

:::solution
```java
import java.util.List;

final class Person {
    private final String name;
    private final List<String> hobbies;

    Person(String name, List<String> hobbies) {
        this.name = name;
        this.hobbies = List.copyOf(hobbies);
    }

    String name() {
        return name;
    }

    List<String> hobbies() {
        return hobbies;
    }

    Person withName(String newName) {
        return new Person(newName, hobbies);
    }
}

public class Main {
    public static void main(String[] args) {
        Person ada = new Person("Ada", List.of("chess", "maths"));
        Person grace = ada.withName("Grace");
        System.out.println(ada.name() + " " + ada.hobbies());
        System.out.println(grace.name() + " " + grace.hobbies());
    }
}
```
```output
Ada [chess, maths]
Grace [chess, maths]
```
The setter is gone, the list is copied in and is immutable, and "changing" the name produces a new `Person`. Sharing the hobby list between the two people is safe because it cannot change.
:::

**Exercise 3.** What does this print? Is `sb` immutable?

```java
public class Main {
    public static void main(String[] args) {
        final StringBuilder sb = new StringBuilder("a");
        sb.append("b").append("c");
        System.out.println(sb);

        final String s = "a";
        String t = s.concat("b");
        System.out.println(s + " " + t);
    }
}
```

:::solution
It prints `abc` and then `a ab`. `final` stops `sb` from being re-assigned, but the `StringBuilder` object is mutable, so `append` changes it. The `String` is immutable: `concat` returns a new string and `s` still holds `a`.

```java
public class Main {
    public static void main(String[] args) {
        final StringBuilder sb = new StringBuilder("a");
        sb.append("b").append("c");
        System.out.println(sb);

        final String s = "a";
        String t = s.concat("b");
        System.out.println(s + " " + t);
    }
}
```
```output
abc
a ab
```
:::

**Exercise 4.** `ScoreBoard` keeps the array it is given. Predict what the program prints, then fix the class so that the second line prints `10`.

```java
class ScoreBoard {
    private final int[] scores;

    ScoreBoard(int[] scores) {
        this.scores = scores;
    }

    int best() {
        int best = scores[0];
        for (int s : scores) {
            best = Math.max(best, s);
        }
        return best;
    }
}

public class Main {
    public static void main(String[] args) {
        int[] input = {3, 10, 7};
        ScoreBoard board = new ScoreBoard(input);
        System.out.println(board.best());
        input[1] = 99;
        System.out.println(board.best());
    }
}
```

:::solution
Before the fix it prints `10` and then `99`: the board shares the caller's array, so changing the input changes the board. The fix is a defensive copy in the constructor with `scores.clone()`.

```java
class ScoreBoard {
    private final int[] scores;

    ScoreBoard(int[] scores) {
        this.scores = scores.clone();
    }

    int best() {
        int best = scores[0];
        for (int s : scores) {
            best = Math.max(best, s);
        }
        return best;
    }
}

public class Main {
    public static void main(String[] args) {
        int[] input = {3, 10, 7};
        ScoreBoard board = new ScoreBoard(input);
        System.out.println(board.best());
        input[1] = 99;
        System.out.println(board.best());
    }
}
```
```output
10
10
```
Arrays are always mutable, so an array field can never be made immutable. Copy it in, copy it out, or store a `List.copyOf` instead.
:::

**Exercise 5.** Predict the output.

```java
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> source = new ArrayList<>(List.of(1, 2, 3));
        List<Integer> view = Collections.unmodifiableList(source);
        List<Integer> copy = List.copyOf(source);
        source.remove(0);
        System.out.println(view);
        System.out.println(copy);
        System.out.println(view.size() + copy.size());
    }
}
```

:::solution
It prints `[2, 3]`, `[1, 2, 3]` and `5`. The view reflects the removal because it is a window onto `source`; the copy is a snapshot taken before the removal. The sizes are 2 and 3.

```java
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> source = new ArrayList<>(List.of(1, 2, 3));
        List<Integer> view = Collections.unmodifiableList(source);
        List<Integer> copy = List.copyOf(source);
        source.remove(0);
        System.out.println(view);
        System.out.println(copy);
        System.out.println(view.size() + copy.size());
    }
}
```
```output
[2, 3]
[1, 2, 3]
5
```
:::

**Mini-challenge: an immutable shopping cart.** Write a `final` class `Cart` with a constructor that creates an empty cart and a method `add(String name, int cents)` that returns a **new** cart containing the extra item, leaving the original unchanged. Provide `items()` (an immutable list of names), `totalCents()` and a `toString`. In `main`, create an empty cart, add a `pen` (150) and a `book` (1200) one after another, and print all three carts to show that the earlier ones did not change.

:::hint
Keep two `private final` fields: a `List<String>` and an `int`. A private constructor takes both. `add` copies the list into a new `ArrayList`, appends the name, and passes `List.copyOf(...)` and the new total to the private constructor.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.List;

final class Cart {
    private final List<String> names;
    private final int totalCents;

    Cart() {
        this(List.of(), 0);
    }

    private Cart(List<String> names, int totalCents) {
        this.names = names;
        this.totalCents = totalCents;
    }

    Cart add(String name, int cents) {
        List<String> updated = new ArrayList<>(names);
        updated.add(name);
        return new Cart(List.copyOf(updated), totalCents + cents);
    }

    List<String> items() {
        return names;
    }

    int totalCents() {
        return totalCents;
    }

    @Override
    public String toString() {
        return names + " total " + totalCents;
    }
}

public class Main {
    public static void main(String[] args) {
        Cart empty = new Cart();
        Cart withPen = empty.add("pen", 150);
        Cart withBoth = withPen.add("book", 1200);

        System.out.println(empty);
        System.out.println(withPen);
        System.out.println(withBoth);
    }
}
```
```output
[] total 0
[pen] total 150
[pen, book] total 1350
```
Every `add` returns a new `Cart` and the old ones are untouched, so they can be shared freely (between threads, in caches, as history for an "undo" feature). The private constructor guarantees that only already-immutable lists are stored. For a large cart, copying on every add would become slow, and a builder or a persistent data structure would be the next step.
:::

## Quick quiz

**1.** Why is a class with private fields and a public getter and setter for each not really encapsulated?

:::answer
Anyone can read and change every field, exactly as if it were public. Encapsulation protects invariants by routing changes through methods that enforce the rules. A raw setter has no rules, and a getter for a mutable object may also hand out the internals.
:::

**2.** What is a defensive copy, and where do you make one?

:::answer
A defensive copy is a duplicate of a mutable object made so the original cannot be changed through the copy (or vice versa). Make one when **storing** a mutable argument in a constructor or setter, and when **returning** a mutable field from a getter.
:::

**3.** `final List<String> names = new ArrayList<>(); names.add("x");` Does this compile? Why?

:::answer
Yes. `final` only prevents re-assigning the variable `names`. The `ArrayList` it points to remains mutable, so `add` works. `names = new ArrayList<>();` would not compile.
:::

**4.** Name the main steps to make a class immutable.

:::answer
Make the class `final`; make all fields `private final`; no setters or mutating methods; initialise everything in the constructor, validating it; copy mutable inputs in and do not return mutable fields (or return copies/immutable types); return new objects for "changes".
:::

**5.** What is the difference between `Collections.unmodifiableList(list)` and `List.copyOf(list)`?

:::answer
`unmodifiableList` returns a read-only view that still reflects changes made to the original list. `copyOf` returns an independent immutable snapshot. Only the snapshot is truly immutable.
:::

## Interview corner

* What is encapsulation? Why is it useful? (Fresher, extremely common.) *Hiding data, protecting invariants, freedom to change internals. Avoid the answer "getters and setters".*
* How do you create an immutable class? (Fresher to mid, very common.) *The recipe, with defensive copies. Mention `final` class and why.*
* Why is `String` immutable? (Very common.) *String pool, hash caching, thread safety, security, safe map keys.*
* Is a class with all `final` fields always immutable? *No: shallow immutability, mutable components.*
* What is the difference between `final`, `finally` and `finalize`? (Classic.) *Variable/method/class modifier; the `try` clause; the deprecated-for-removal GC hook.*
* `List.of` versus `Collections.unmodifiableList` versus `List.copyOf`. (Common.) *Immutable, view, snapshot; null handling.*
* What is a defensive copy, and when do you need one? *Constructor arguments and getters, for mutable types.*
* Are immutable objects thread-safe? Why? *No mutation, plus the `final`-field safe-publication guarantee.*
* What are the downsides of immutability? *Allocation on every change; use builders for heavy construction.*
* How do records relate to immutability? *Shallow immutable data carriers; compact constructors for validation.*
* How can you break `private`? *Reflection (`setAccessible`), serialization, `Unsafe`; which is why it is not a security mechanism.* (Senior.)
* What is "tell, don't ask"? *Put behaviour with the data instead of pulling data out to decide elsewhere.*

## Summary

* Encapsulation hides state behind a small interface so the class can protect its **invariants** and change its internals freely. Getters and setters for everything are not encapsulation.
* Mutable fields leak through getters and constructors. Copy on the way in and out, or hold immutable values.
* An immutable object never changes after construction. It is simple, thread-safe and a perfect map key.
* The recipe: `final` class, `private final` fields, no setters, validated constructor, defensive copies, "wither" methods that return new objects.
* `final` fixes a variable's reference, not the referenced object's contents.
* `List.of`/`copyOf`/`toList()` are immutable; `unmodifiableList` is only a read-only view.
* Records (Java 16+) are concise immutable data classes; flexible constructor bodies (Java 25) allow validating before `super(...)`.

Next: [Enums](lesson:enums).

## References

* [Oracle Java tutorial: Controlling Access to Members of a Class](https://docs.oracle.com/javase/tutorial/java/javaOO/accesscontrol.html)
* [Oracle Java tutorial: A Strategy for Defining Immutable Objects](https://docs.oracle.com/javase/tutorial/essential/concurrency/imstrat.html)
* [Java Language Specification, SE 25: 17.5 `final` Field Semantics](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html#jls-17.5)
* [Java SE 25 API: `java.util.List` (the `of` and `copyOf` factory methods)](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/List.html)
* [Java SE 25 API: `Collections.unmodifiableList`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collections.html#unmodifiableList(java.util.List))
* [JEP 513: Flexible Constructor Bodies](https://openjdk.org/jeps/513) (final in Java 25)
* [JEP 395: Records](https://openjdk.org/jeps/395) (Java 16)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 15 to 17 and 50 (book)
