---
title: Classes and Objects
description: Define your own types with fields, constructors and methods, protect state with encapsulation, and understand references, null, and static versus instance members.
difficulty: BEGINNER
estimatedTime: 80
order: 8
---

## Why this matters

Java is an **object-oriented** language: programs are built from objects that bundle data with the code that works on that data. A bank account knows its balance and knows how to deposit. Learning to model things this way is what lets a program grow from 50 lines to 500,000 without collapsing.

## Prerequisites

* [Variables and Types](lesson:variables-and-types)
* [Conditions, Loops, and Methods](lesson:conditions-loops-methods): you can write and call methods and know that arguments are copied.

## Concept: Classes and objects

A **class** is a blueprint: it describes what data something has and what it can do. An **object** (also called an **instance**) is one concrete thing built from that blueprint. One `Car` class can produce many car objects, each with its own colour and speed.

A class contains:

* **Fields** (also called instance variables): the data each object carries. Each object has its own copy.
* **Methods**: the behaviour, which can read and change the object's fields.
* **Constructors**: special code that runs when an object is created, and sets up its fields. A constructor has the class's name and no return type.

You create an object with `new`, which allocates memory for it, runs a constructor, and gives you back a **reference** to it:

```text
Counter counter = new Counter(4);
^type   ^variable    ^ create an object, calling Counter(int)
```

Inside a method or constructor, **`this`** means "the object I am running on". It is how you tell a field from a parameter with the same name: `this.value = value;`.

## Concept: Encapsulation and access control

**Encapsulation** means keeping an object's data private and letting the outside world touch it only through methods. The class can then enforce its own rules (a balance cannot go negative), and can change how it stores things without breaking the code that uses it.

Java enforces this with **access modifiers**:

| Modifier | Visible to |
|---|---|
| `private` | the same class only |
| (none, "package-private") | classes in the same **package** |
| `protected` | the same package, and subclasses |
| `public` | everyone |

A **package** is a named group of related classes (for example `java.util`). Fields should almost always be `private`. Methods are `public` when they are part of the class's intended interface.

A method that reads a field is a **getter** (`getBalance()`); one that changes it is a **setter**. Do not add setters automatically: a class with only getters, or where state changes through meaningful operations such as `deposit`, is easier to keep correct.

## Concept: References, null and equality

A variable of a class type does not contain the object. It contains a **reference** to it. Copying the variable copies the reference, so two variables can point to the same object (this is called **aliasing**). A reference may also hold **`null`**, meaning "no object". Calling a method on `null` throws `NullPointerException`.

`==` on references asks "are these the very same object?". To ask "do these objects have equal contents?" you use the `equals` method, which a class must define itself. Overriding `equals` properly is covered in the lesson on the `Object` class.

## Concept: static versus instance

A member marked **`static`** belongs to the class, not to any object. There is exactly one copy, shared by all instances, and you reach it through the class name (`Counter.created`). A **static method** has no `this`, so it cannot use instance fields or call instance methods directly. This is why `main`, which is static, must first create an object before calling an instance method.

Use `static` for utilities that need no object state (`Math.max`) and for constants (`static final`). Use instance members for everything that describes one particular object.

## Code examples

### A counter object

```java title="Create a counter object"
class Counter {
    private int value;

    Counter(int start) {
        value = start;
    }

    int increment() {
        return ++value;
    }
}

public class Main {
    public static void main(String[] args) {
        Counter counter = new Counter(4);
        System.out.println(counter.increment());
    }
}
```
```output
5
```
> The constructor sets the starting value, and increment changes the private field. Code outside Counter cannot touch value directly.

### A realistic class: fields, constructors, this, validation, toString

```java title="A BankAccount with rules"
class BankAccount {
    private final String owner;     // final: assigned once, in a constructor
    private long balanceInCents;

    BankAccount(String owner) {
        this(owner, 0);             // reuse the other constructor
    }

    BankAccount(String owner, long openingBalanceInCents) {
        if (openingBalanceInCents < 0) {
            throw new IllegalArgumentException("Opening balance cannot be negative");
        }
        this.owner = owner;         // this.owner is the field; owner is the parameter
        this.balanceInCents = openingBalanceInCents;
    }

    void deposit(long cents) {
        if (cents <= 0) {
            throw new IllegalArgumentException("Deposit must be positive");
        }
        balanceInCents += cents;
    }

    boolean withdraw(long cents) {
        if (cents <= 0 || cents > balanceInCents) {
            return false;           // refuse instead of going negative
        }
        balanceInCents -= cents;
        return true;
    }

    long getBalanceInCents() {
        return balanceInCents;
    }

    @Override
    public String toString() {
        return owner + ": " + balanceInCents / 100 + "." + String.format("%02d", balanceInCents % 100);
    }
}

public class Main {
    public static void main(String[] args) {
        BankAccount account = new BankAccount("Ada", 10_00);
        account.deposit(5_50);
        System.out.println(account);
        System.out.println(account.withdraw(100_00));
        System.out.println(account.withdraw(3_25));
        System.out.println(account);

        BankAccount other = new BankAccount("Grace");
        System.out.println(other);
    }
}
```
```output
Ada: 15.50
false
true
Ada: 12.25
Grace: 0.00
```
> The only ways to change the balance are deposit and withdraw, so the "never negative" rule holds everywhere. Printing an object calls its toString method; without one you would see something like BankAccount@1b6d3586.

### References, aliasing and null

```java title="Two variables, one object"
class Box {
    int size;

    Box(int size) {
        this.size = size;
    }
}

public class Main {
    static void grow(Box box) {
        box.size = box.size + 10;       // changes the shared object
        box = new Box(1);               // changes only the local copy of the reference
    }

    public static void main(String[] args) {
        Box a = new Box(5);
        Box b = a;                      // copies the reference, not the object
        b.size = 8;
        System.out.println(a.size);

        System.out.println(a == b);                     // same object
        System.out.println(new Box(8) == new Box(8));   // two different objects

        grow(a);
        System.out.println(a.size);

        Box nothing = null;
        System.out.println(nothing == null);
    }
}
```
```output
8
true
false
18
true
```
> a and b are two names for one object, so changing it through b is visible through a. grow can modify the object it was given, but reassigning its own parameter does not affect the caller: Java passes the reference by value.

### A NullPointerException

A field of a class type starts as `null`. Calling a method on `null` stops the program with an exception. Since Java 14 the message says exactly what was null:

```text
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "String.length()" because "this.name" is null
	at Person.nameLength(Main.java:3)
	at Main.main(Main.java:9)
```

Read it from the top: the exception type and message, then the **stack trace**, one line per active method with the file and line number. The first `at` line is where it happened; the lines below show who called it. The program below produces that output.

```java title="Calling a method on null" throws
class Person {
    String name;            // fields of reference type start as null

    int nameLength() {
        return name.length();
    }
}

public class Main {
    public static void main(String[] args) {
        Person p = new Person();
        System.out.println("before");
        System.out.println(p.nameLength());
    }
}
```
```output
before
```
> The program stops at the uncaught exception, so only "before" reaches the normal output; the trace above goes to the error stream.

### static versus instance members

```java title="A shared counter and a utility method"
class Ticket {
    private static int issued = 0;        // one copy, shared by all tickets
    private final int number;             // one copy per ticket

    Ticket() {
        issued++;
        number = issued;
    }

    int getNumber() {
        return number;
    }

    static int totalIssued() {            // no object needed, and no access to number
        return issued;
    }
}

public class Main {
    public static void main(String[] args) {
        Ticket first = new Ticket();
        Ticket second = new Ticket();
        System.out.println(first.getNumber());
        System.out.println(second.getNumber());
        System.out.println(Ticket.totalIssued());
    }
}
```
```output
1
2
2
```
> issued belongs to the class, so it counts across all instances. number belongs to each ticket. totalIssued is called on the class itself.

### A modern shortcut: records (Java 16+)

When a class is only a carrier of immutable data, a **record** generates the constructor, accessors, `equals`, `hashCode` and `toString` for you:

```java title="Point as a record"
record Point(int x, int y) {
    double distanceFromOrigin() {
        return Math.sqrt(x * x + y * y);
    }
}

public class Main {
    public static void main(String[] args) {
        Point p = new Point(3, 4);
        System.out.println(p);
        System.out.println(p.x());
        System.out.println(p.distanceFromOrigin());
        System.out.println(p.equals(new Point(3, 4)));
    }
}
```
```output
Point[x=3, y=4]
3
5.0
true
```
> Records are covered fully in the lesson on enums and records. They are what you should reach for first when you need a simple immutable data holder.

## Common mistakes and gotchas

**Forgetting that defining any constructor removes the free default one.** If a class declares only `Counter(int start)`, then `new Counter()` no longer compiles:

```text
error: constructor Counter in class Counter cannot be applied to given types;
  required: int
  found:    no arguments
```

**Shadowing a field with a parameter.** In `Counter(int value) { value = value; }` both names mean the parameter, so the field stays 0. Write `this.value = value;`.

**Calling an instance method from `static main` without an object:**

```text
error: non-static method hello() cannot be referenced from a static context
```

Create an object first (`new Main().hello()`) or make the method `static` if it needs no state.

**Reaching into a private field from another class:** `error: value has private access in Counter`. Add a method instead of loosening the modifier.

**Using `==` to compare objects.** It checks identity (same object), not equality. `new Box(8) == new Box(8)` is `false`.

**Believing `Box b = a` copies the object.** It copies the reference. To get an independent copy you must create a new object.

**Not guarding against `null`.** Fields and variables of class type default to or can be `null`. Decide, for each class, whether `null` is allowed, and validate in the constructor.

**Public fields.** They let any code put the object into an invalid state and make later changes expensive.

**Forgetting `new`.** `Counter c = Counter(4);` is an error: Java treats it as a call to a method named `Counter`.

## Under the hood

**Objects live on the heap.** `new Counter(4)` asks the JVM to allocate memory for an object on the **heap**, the shared memory area for objects. The local variable `counter` lives in the method's stack frame and holds a reference to that heap object:

```text
 stack (main)                       heap
 +--------------------+            +------------------------+
 | Counter counter ---------------> | Counter object        |
 +--------------------+            |   int value = 4       |
                                    +------------------------+
```

An object is reclaimed by the **garbage collector** (GC) once no live reference can reach it. Java has no `delete`. This removes whole categories of memory bugs, and the JVM lessons later look at how it works.

**What `new` does, in order:** the JVM allocates zeroed memory (so fields start as `0`, `false` or `null`), runs the constructor chain, then the reference is available. Local variables, in contrast, get no default value, so the compiler forces you to assign them.

**Instance methods get a hidden parameter.** When you write `counter.increment()`, the JVM passes `counter` as an invisible first argument, and that is what `this` refers to inside. A static method has no such argument. That is the real reason it cannot use instance members.

**The default constructor** is generated by the compiler, with the same access level as the class, when you declare no constructors. You saw it in the bytecode in the first lesson.

**Static fields** live with the class's runtime data and are initialized once, when the class is first used. Mutable static state is shared across the whole program (and across threads), which is why it is risky.

## Best practices

* Make fields `private` and `final` wherever you can. **Immutable** objects (state never changes after construction) are the easiest to reason about and are safe to share between threads.
* Validate in the constructor, so an object can never exist in an invalid state.
* Expose behaviour (`deposit`, `withdraw`) rather than raw setters.
* Give each class one clear responsibility. A name like `Manager` or `Utils` for everything is a warning sign.
* Override `toString` for any class you will print or log.
* Use `this(...)` to chain constructors instead of repeating code.
* Avoid mutable `static` fields. Use `static final` for constants only.
* Prefer a **record** for plain data carriers (Java 16+).
* Choose `private` first, and widen visibility only when you have a reason.
* Class names are nouns in `PascalCase`; method names are verbs in `camelCase`.

## Practice

**Exercise 1.** Write a class `Rectangle` with `width` and `height` (both `int`, set in the constructor) and a method `area()`. Print the area of a 3 by 4 rectangle.

:::hint
Use `this.width = width;` in the constructor.
:::

:::solution
```java
class Rectangle {
    private final int width;
    private final int height;

    Rectangle(int width, int height) {
        this.width = width;
        this.height = height;
    }

    int area() {
        return width * height;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Rectangle(3, 4).area());
    }
}
```
```output
12
```
:::

**Exercise 2.** Predict the output, then explain why:

```java
class Item {
    int count;
}

public class Main {
    static void addOne(Item item) {
        item.count++;
    }

    static void addOne(int count) {
        count++;
    }

    public static void main(String[] args) {
        Item item = new Item();
        int plain = 0;
        addOne(item);
        addOne(plain);
        System.out.println(item.count + " " + plain);
    }
}
```

:::solution
It prints `1 0`. The first call changes the object that the copied reference still points to. The second call increments a local copy of a primitive.

```java
class Item {
    int count;
}

public class Main {
    static void addOne(Item item) {
        item.count++;
    }

    static void addOne(int count) {
        count++;
    }

    public static void main(String[] args) {
        Item item = new Item();
        int plain = 0;
        addOne(item);
        addOne(plain);
        System.out.println(item.count + " " + plain);
    }
}
```
```output
1 0
```
:::

**Exercise 3.** Write a `Temperature` class that stores degrees Celsius privately, refuses values below -273.15 (throw `IllegalArgumentException`), and has `toFahrenheit()`. Show that `new Temperature(-300)` is rejected by printing the exception message with a `try`/`catch` (`try { ... } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }`; exceptions get their own lesson).

:::hint
Validate in the constructor so no invalid object can exist.
:::

:::solution
```java
class Temperature {
    private final double celsius;

    Temperature(double celsius) {
        if (celsius < -273.15) {
            throw new IllegalArgumentException("Below absolute zero: " + celsius);
        }
        this.celsius = celsius;
    }

    double toFahrenheit() {
        return celsius * 9 / 5 + 32;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Temperature(100).toFahrenheit());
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
Below absolute zero: -300.0
```
:::

**Exercise 4.** Add a `static` counter to a class `Player` so that every new player gets an id 1, 2, 3, and a static method `count()` returns how many players exist. Create three players and print their ids and the count.

:::hint
Same pattern as `Ticket` above.
:::

:::solution
```java
class Player {
    private static int created = 0;
    private final int id;

    Player() {
        created++;
        id = created;
    }

    int getId() {
        return id;
    }

    static int count() {
        return created;
    }
}

public class Main {
    public static void main(String[] args) {
        Player a = new Player();
        Player b = new Player();
        Player c = new Player();
        System.out.println(a.getId() + " " + b.getId() + " " + c.getId());
        System.out.println(Player.count());
    }
}
```
```output
1 2 3
3
```
:::

**Exercise 5.** Model a `Stack` of ints with a fixed capacity: methods `push(int)`, `pop()` (returns the top value), `isEmpty()`, and a constructor taking the capacity. Make `push` return `false` when full and `pop` throw `IllegalStateException` when empty. Keep the array private.

:::hint
Keep an `int[] data` and an `int size`. `push` writes `data[size]` and then increments `size`.
:::

:::solution
```java
class IntStack {
    private final int[] data;
    private int size;

    IntStack(int capacity) {
        data = new int[capacity];
    }

    boolean push(int value) {
        if (size == data.length) {
            return false;
        }
        data[size++] = value;
        return true;
    }

    int pop() {
        if (size == 0) {
            throw new IllegalStateException("Stack is empty");
        }
        return data[--size];
    }

    boolean isEmpty() {
        return size == 0;
    }
}

public class Main {
    public static void main(String[] args) {
        IntStack stack = new IntStack(2);
        System.out.println(stack.push(1));
        System.out.println(stack.push(2));
        System.out.println(stack.push(3));
        System.out.println(stack.pop());
        System.out.println(stack.pop());
        System.out.println(stack.isEmpty());
    }
}
```
```output
true
true
false
2
1
true
```
:::

**Mini-challenge: a tiny library.** Create a `Book` class (title, author, `borrowed` flag) with `borrow()` and `giveBack()` methods that return `false` if the action makes no sense (already borrowed, or not borrowed), and a `toString` that prints `Title by Author (available)` or `(borrowed)`. Borrow a book twice, return it, and print the book after each step.

:::solution
```java
class Book {
    private final String title;
    private final String author;
    private boolean borrowed;

    Book(String title, String author) {
        this.title = title;
        this.author = author;
    }

    boolean borrow() {
        if (borrowed) {
            return false;
        }
        borrowed = true;
        return true;
    }

    boolean giveBack() {
        if (!borrowed) {
            return false;
        }
        borrowed = false;
        return true;
    }

    @Override
    public String toString() {
        return title + " by " + author + (borrowed ? " (borrowed)" : " (available)");
    }
}

public class Main {
    public static void main(String[] args) {
        Book book = new Book("Dune", "Frank Herbert");
        System.out.println(book);
        System.out.println(book.borrow());
        System.out.println(book);
        System.out.println(book.borrow());
        System.out.println(book.giveBack());
        System.out.println(book);
    }
}
```
```output
Dune by Frank Herbert (available)
true
Dune by Frank Herbert (borrowed)
false
true
Dune by Frank Herbert (available)
```
:::

## Quick quiz

**1.** What is the difference between a class and an object?

:::answer
A class is the blueprint (fields, methods, constructors); an object is one instance created from it with `new`, with its own copy of the instance fields.
:::

**2.** What does `this` refer to inside an instance method?

:::answer
The object the method is currently running on. It is how you distinguish a field from a parameter of the same name, and how a constructor can call another constructor with `this(...)`.
:::

**3.** Given `Box a = new Box(5); Box b = a; b.size = 9;` what is `a.size`?

:::answer
`9`. `b = a` copies the reference, so both variables refer to the same object.
:::

**4.** Why can a `static` method not read an instance field directly?

:::answer
A static method belongs to the class and receives no `this`, so there is no particular object whose field it could read. You must pass an object in, or create one.
:::

**5.** You write a class with only the constructor `Account(String owner)` and then call `new Account()`. What happens and why?

:::answer
It fails to compile. The compiler only generates a no-argument default constructor when a class declares no constructors at all.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What is the difference between a class and an object? What is a constructor? Can a constructor be private, and why would you? (Fresher.) *Private constructors power singletons, factory methods and utility classes.*
* What does `static` mean on a field, a method and (later) a nested class? *Class-level, one shared copy, no `this`.*
* What is encapsulation, and how does Java support it? *Private state plus access modifiers; invariants enforced in one place.*
* What is the difference between `==` and `equals`? *Identity versus logical equality; the follow-up is the `equals`/`hashCode` contract.*
* Explain `NullPointerException` and how to avoid it. *Common causes, helpful NPE messages (Java 14+), validation, and `Optional` for return values.*
* How are Java objects passed to methods? *By value of the reference. See the aliasing example.*
* What are records, and when would you use one? *Immutable data carriers (Java 16+).*

## Summary

* A class is a blueprint; an object is an instance made with `new`. Fields hold state, methods hold behaviour, constructors set up new objects.
* `this` is the current object. Keep fields `private`, validate in constructors, and expose behaviour rather than setters.
* Variables hold references to heap objects, so assignment shares the object; `==` compares identity, `equals` compares content.
* `null` means no object, and calling a method on it throws `NullPointerException`.
* `static` members belong to the class, not to any object. Records (Java 16+) are the compact form for immutable data.

Next: [Arrays and Collections](lesson:arrays-and-collections), for holding many objects at once.

## References

* [Java Language Specification, SE 25: Classes (chapter 8)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html)
* [JEP 358: Helpful NullPointerExceptions](https://openjdk.org/jeps/358) (Java 14)
* [JEP 395: Records](https://openjdk.org/jeps/395) (Java 16)
* [Oracle Java tutorial: Classes and Objects](https://docs.oracle.com/javase/tutorial/java/javaOO/index.html)
