---
title: Abstract Classes and Interfaces
description: Define contracts with interfaces and partially built types with abstract classes, use default, static and private interface methods, resolve conflicts, and choose between the two.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 15
---

## Why this matters

Most of the Java standard library is described by interfaces: `List`, `Map`, `Comparable`, `Runnable`. Real applications are built the same way: code depends on a *contract* ("anything that can send a notification"), and the concrete classes are swapped in and out, mocked in tests, and extended without touching the callers. Knowing when to write an interface, when to write an abstract class, and how default methods behave is core to Java design and a certainty in interviews.

## Prerequisites

* [Inheritance](lesson:inheritance): `extends`, `super` and overriding.
* [Polymorphism](lesson:polymorphism): programming to a supertype and dynamic dispatch.

## Concept: Abstract classes

Sometimes a base class is too general to be created on its own. What is the area of a generic "shape"? An **abstract class** is a class declared with `abstract` that **cannot be instantiated** and may contain **abstract methods**: a signature with no body, ending in `;`.

```text
abstract class Shape {
    abstract double area();           // no body: every concrete subclass must provide one
    String describe() { ... }         // a normal method, inherited as it is
}
```

An abstract class can still have fields, constructors (called by subclasses through `super(...)`), concrete methods, and any access level. A subclass must implement **all** inherited abstract methods, or be declared `abstract` itself.

Abstract classes are good for **sharing code and state** among closely related classes, and for the **template method pattern**: the abstract class fixes the algorithm's steps and lets subclasses fill in some of them.

## Concept: Interfaces

An **interface** is a pure contract: a named set of methods that a class promises to provide. A class **implements** an interface, and a class can implement **any number** of them. An interface can also `extend` several other interfaces.

```text
interface Notifier {
    void send(String message);        // implicitly public and abstract
}

class EmailNotifier implements Notifier {
    public void send(String message) { ... }     // must be public
}
```

What an interface may contain:

| Member | Notes | Since |
|---|---|---|
| abstract methods | implicitly `public abstract`; the contract | 1.0 |
| constants | implicitly `public static final` | 1.0 |
| **default methods** | have a body, inherited by implementers, which may override them | Java 8 |
| **static methods** | helpers that belong to the interface; **not** inherited by implementers | Java 8 |
| **private methods** | share code between default and static methods; not visible outside | Java 9 |

An interface has **no instance fields** and **no constructors**: it holds no state of its own. That is the key difference from an abstract class, and the reason a class can implement many interfaces without the ambiguity of inheriting state from several parents.

An interface with **exactly one abstract method** is a **functional interface**. It can be written as a lambda expression (a short anonymous function), which a later lesson covers fully. `@FunctionalInterface` makes the compiler check that rule.

## Concept: Default methods and conflicts

Default methods were added in Java 8 so interfaces could gain new methods without breaking existing implementers (this is how `List.forEach` and `Collection.stream` were added). When a class gets the same method from several places, three rules decide the winner:

1. **A class always wins**: a method from a superclass (or the class itself) beats any interface default.
2. **A more specific interface wins**: if one interface extends another and overrides a default, that one is chosen.
3. Otherwise there is a **conflict**: the compiler forces the class to override the method itself. Inside it, `InterfaceName.super.method()` picks a specific parent's version.

## Concept: Abstract class or interface?

| | Interface | Abstract class |
|---|---|---|
| Represents | a capability or role ("can be sorted") | a partial base ("is a kind of shape") |
| How many per class | many (`implements A, B, C`) | one (`extends`) |
| Instance state (fields) | no (constants only) | yes |
| Constructors | no | yes |
| Method access | public (private for helpers) | any |
| Unrelated classes can share it | yes | no, must be in one hierarchy |

Guidance: **start with an interface** for the type that callers use. Add an abstract class only when several implementations really share code or state. Many libraries offer both: the `List` interface and the skeletal `AbstractList` class that implements most of it.

## Code examples

### An abstract class with shared code

```java title="Abstract shape"
import java.util.Locale;

abstract class Shape {
    private final String name;

    Shape(String name) {                      // abstract classes can have constructors
        this.name = name;
    }

    abstract double area();                   // each shape must define this

    String describe() {                       // shared, concrete behaviour
        return String.format(Locale.US, "%s with area %.2f", name, area());
    }
}

class Circle extends Shape {
    private final double radius;

    Circle(double radius) {
        super("Circle");
        this.radius = radius;
    }

    @Override
    double area() {
        return Math.PI * radius * radius;
    }
}

class Rectangle extends Shape {
    private final double width;
    private final double height;

    Rectangle(double width, double height) {
        super("Rectangle");
        this.width = width;
        this.height = height;
    }

    @Override
    double area() {
        return width * height;
    }
}

public class Main {
    public static void main(String[] args) {
        Shape[] shapes = {new Circle(1), new Rectangle(2, 5)};
        for (Shape shape : shapes) {
            System.out.println(shape.describe());
        }
        // new Shape("x");   // error: Shape is abstract; cannot be instantiated
    }
}
```
```output
Circle with area 3.14
Rectangle with area 10.00
```
> describe is written once and calls the abstract area, which each subclass fills in. Trying to create a Shape directly fails to compile. In the earlier polymorphism lesson Shape.area() returned a meaningless 0; abstract removes that.

### The template method pattern

```java title="Fixed steps, flexible details"
abstract class Report {
    final String render() {                   // final: the order of steps cannot be changed
        return header() + "\n" + body() + "\n" + footer();
    }

    String header() {
        return "=== Report ===";
    }

    abstract String body();                   // the part that varies

    String footer() {
        return "=== end ===";
    }
}

class SalesReport extends Report {
    @Override
    String body() {
        return "Sales: 42 units";
    }
}

class StaffReport extends Report {
    @Override
    String header() {
        return "=== Staff ===";
    }

    @Override
    String body() {
        return "Staff: 7 people";
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new SalesReport().render());
        System.out.println(new StaffReport().render());
    }
}
```
```output
=== Report ===
Sales: 42 units
=== end ===
=== Staff ===
Staff: 7 people
=== end ===
```
> The base class owns the algorithm (render) and the subclasses supply the steps. Frameworks use this constantly.

### An interface with default, static and private methods

```java title="default, static and private interface methods"
interface Greeter {
    String name();                                    // the one abstract method

    default String greet() {                          // Java 8: inherited behaviour
        return prefix() + name();
    }

    private String prefix() {                         // Java 9: hidden helper
        return "Hello, ";
    }

    static Greeter of(String name) {                  // Java 8: factory, lives on the interface
        return () -> name;                            // a lambda implements the single abstract method
    }
}

class LoudGreeter implements Greeter {
    @Override
    public String name() {                            // interface methods are public
        return "WORLD";
    }

    @Override
    public String greet() {                           // a default method may be overridden
        return Greeter.super.greet() + "!!!";
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(Greeter.of("Ada").greet());
        System.out.println(new LoudGreeter().greet());
        // new LoudGreeter().of("x");   // static interface methods are NOT inherited: use Greeter.of(...)
    }
}
```
```output
Hello, Ada
Hello, WORLD!!!
```
> Greeter has a single abstract method, so Greeter.of can return a lambda for it. A class that implements the interface must declare its implementation public, because interface methods are public.

### One class, many interfaces

```java title="Implementing several interfaces"
interface Swimmer {
    default String move() {
        return "swims";
    }
}

interface Flyer {
    default String move() {
        return "flies";
    }

    String altitude();
}

class Duck implements Swimmer, Flyer {
    @Override
    public String move() {                    // conflict: Duck must choose
        return Swimmer.super.move() + " and " + Flyer.super.move();
    }

    @Override
    public String altitude() {
        return "low";
    }
}

public class Main {
    public static void main(String[] args) {
        Duck duck = new Duck();
        System.out.println(duck.move());
        Swimmer s = duck;                     // the same object seen through each contract
        Flyer f = duck;
        System.out.println(s.move() + " / " + f.altitude());
    }
}
```
```output
swims and flies
swims and flies / low
```
> Swimmer and Flyer both offer move, so Duck must override it. Without the override the compiler says: types Swimmer and Flyer are incompatible; class Duck inherits unrelated defaults for move(). Through either interface type, the call still reaches Duck's version.

### A class beats an interface default

```java title="Rule 1: the class wins"
interface Speaker {
    default String speak() {
        return "interface speaks";
    }
}

class Person {
    public String speak() {
        return "class speaks";
    }
}

class Student extends Person implements Speaker { }

public class Main {
    public static void main(String[] args) {
        System.out.println(new Student().speak());
    }
}
```
```output
class speaks
```
> The inherited class method always takes priority over an interface default, which keeps older class-based code working when interfaces gain default methods.

### Comparable: the interface you will implement most

```java title="Implementing Comparable"
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

class Person implements Comparable<Person> {
    private final String name;
    private final int age;

    Person(String name, int age) {
        this.name = name;
        this.age = age;
    }

    String name() {
        return name;
    }

    @Override
    public int compareTo(Person other) {          // the natural order: by age
        return Integer.compare(age, other.age);
    }

    @Override
    public String toString() {
        return name + "(" + age + ")";
    }
}

public class Main {
    public static void main(String[] args) {
        List<Person> people = new ArrayList<>();
        people.add(new Person("Grace", 45));
        people.add(new Person("Ada", 36));
        people.add(new Person("Linus", 28));

        people.sort(null);                        // null means: use compareTo
        System.out.println(people);

        people.sort(Comparator.comparing(Person::name));   // another order, without changing the class
        System.out.println(people);
    }
}
```
```output
[Linus(28), Ada(36), Grace(45)]
[Ada(36), Grace(45), Linus(28)]
```
> Comparable defines a type's single natural order, and sort methods rely on it. A Comparator describes any other order from the outside. Both are covered in depth in the collections lessons.

### An interface plus a skeletal abstract class

```java title="Interface for callers, abstract class for reuse"
import java.util.List;

interface Notifier {
    String send(String message);
}

abstract class BaseNotifier implements Notifier {      // skeletal implementation
    private int sent = 0;

    @Override
    public final String send(String message) {
        sent++;
        return format(message) + " (#" + sent + ")";
    }

    protected abstract String format(String message);  // only this varies
}

class EmailNotifier extends BaseNotifier {
    @Override
    protected String format(String message) {
        return "email: " + message;
    }
}

class SmsNotifier extends BaseNotifier {
    @Override
    protected String format(String message) {
        return "sms: " + message;
    }
}

public class Main {
    public static void main(String[] args) {
        List<Notifier> notifiers = List.of(new EmailNotifier(), new SmsNotifier());
        for (Notifier notifier : notifiers) {
            System.out.println(notifier.send("hi"));
            System.out.println(notifier.send("again"));
        }
    }
}
```
```output
email: hi (#1)
email: again (#2)
sms: hi (#1)
sms: again (#2)
```
> Callers depend only on Notifier. The abstract class holds state and the shared logic. A class that needs a different base class can still implement Notifier directly.

### What the compiler says

```text
abstract class Shape { abstract double area(); }   ...  new Shape()
  error: Shape is abstract; cannot be instantiated

abstract class Shape { abstract double area(); }   class Circle extends Shape { }
  error: Circle is not abstract and does not override abstract method area() in Shape

interface I { void m(); }   class K implements I { void m() { } }
  error: m() in K cannot implement m() in I
         attempting to assign weaker access privileges; was public

interface I { default void m() { } }  interface J { default void m() { } }  class C implements I, J { }
  error: types I and J are incompatible;
         class C inherits unrelated defaults for m() from types I and J

abstract class A { abstract void f() { } }
  error: abstract methods cannot have a body

interface I { static void s() { } }  class K implements I { }  ...  K.s()
  error: cannot find symbol   symbol: method s()   location: class K

@FunctionalInterface interface F { void a(); void b(); }
  error: Unexpected @FunctionalInterface annotation ... multiple non-overriding abstract methods found in interface F

interface I { int MAX = 3; }  ...  I.MAX = 4;
  error: cannot assign a value to static final variable MAX
```

All of these are real `javac` messages.

## Common mistakes and gotchas

**Forgetting `public` on the implementing method.** Interface methods are public, and an implementation with weaker access fails to compile (`attempting to assign weaker access privileges; was public`).

**Expecting to instantiate an abstract class or an interface.** You can create an *anonymous class* or a lambda that implements them, but never `new Shape()` for an abstract `Shape`.

**Giving an abstract method a body**, or a non-abstract method no body, or combining `abstract` with `private`, `static` or `final` (all contradictions).

**Ignoring default-method conflicts.** Two interfaces with the same default method force you to override it. Use `Interface.super.method()` to reuse one.

**Calling a static interface method through the implementing class or an instance.** It is only reachable as `InterfaceName.method()`.

**Adding a method to a published interface.** Every implementer breaks unless it is a `default` method. Interfaces are hard to evolve, which is why default methods exist.

**Using an interface for constants** ("constant interface" anti-pattern). Implementing `Config` just to read `MAX` leaks the constants into the type. Use a final class or an `enum`.

**Defaulting everything to an abstract class.** It uses up your single `extends` slot. Interfaces leave it free.

**Putting state or logic that needs state into default methods.** An interface cannot hold instance fields, so a default method can only use the interface's other methods.

**Marker interfaces without meaning.** An empty interface (like `Serializable` or `Cloneable`) is a flag the runtime or a library checks for. Today an annotation is usually the better tool.

## Under the hood

**How the compiler marks them.** An abstract class gets the `ACC_ABSTRACT` flag in its class file, and the JVM refuses to instantiate it. An interface is a class file with `ACC_INTERFACE`, whose abstract methods have no code and whose constants are `static final` fields. Default methods are ordinary methods with bytecode inside the interface's class file.

**Calling an interface method.** A call through an interface type compiles to `invokeinterface`; a call through a class type uses `invokevirtual`. A class's method table is easy to index because its parents form a single chain, whereas a class can implement many interfaces, so the JVM needs a slower lookup (an *itable*) the first time and caches the result. After a few calls the JIT compiler inlines the target when the call site only ever sees one or two classes, so the extra cost is negligible in practice.

**Default method resolution** happens when the JVM links a class: it looks for the method in the class and its superclasses first (rule 1), then picks the most specific interface (rule 2). The compiler has already rejected true conflicts (rule 3), which is why you meet them as compile errors, not run-time surprises. `X.super.m()` compiles to an `invokespecial` of exactly that interface's method.

**Why no multiple inheritance of state.** If two parents both had a field `count`, a child would have two conflicting copies and constructors with no clear order (the "diamond problem"). Java forbids multiple class inheritance, and interfaces have no instance fields, so only *behaviour* can be inherited from several sources, and the three rules above settle any clash.

**Lambdas and functional interfaces.** A lambda such as `() -> name` is not an anonymous inner class in the bytecode. It compiles to an `invokedynamic` instruction that asks `LambdaMetafactory` at run time to create an object implementing the interface. That is why functional interfaces must have exactly one abstract method: it is the method the lambda body becomes.

**Interface fields** are `public static final` and initialised when the interface is first used. Because they are inlined as constants when they are compile-time constants, changing one requires recompiling the code that uses it.

## Best practices

* **Program to an interface**: declare parameters, fields and return types as `List`, `Notifier`, `Comparable`, not as the concrete class.
* Start with an interface for the contract. Add a skeletal abstract class only when several implementations really share code.
* Keep interfaces **small and focused** (one reason to implement them): the interface segregation principle.
* Use `default` methods to evolve an interface without breaking existing implementers, not to build up a pile of implementation logic.
* Use `private` interface methods to avoid repeating code across default methods.
* Annotate single-method interfaces meant for lambdas with `@FunctionalInterface`.
* Use abstract classes for the **template method** pattern, and make the template method `final`.
* Always `@Override` implementations of interface methods.
* Avoid constant interfaces; use classes with `static final` fields or enums.
* Name interfaces for what they are or can do (`Shape`, `Comparable`, `Closeable`), not with an `I` prefix or `Impl` suffix on the implementation.
* Prefer composition and interfaces over deep abstract-class hierarchies.

## Practice

**Exercise 1.** Make `Animal` abstract with an abstract method `sound()` and a concrete method `intro()` that returns `name + " says " + sound()`. Write `Dog` and `Cat` and print both intros.

:::solution
```java
abstract class Animal {
    protected final String name;

    Animal(String name) {
        this.name = name;
    }

    abstract String sound();

    String intro() {
        return name + " says " + sound();
    }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);
    }

    @Override
    String sound() {
        return "woof";
    }
}

class Cat extends Animal {
    Cat(String name) {
        super(name);
    }

    @Override
    String sound() {
        return "meow";
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Dog("Rex").intro());
        System.out.println(new Cat("Tom").intro());
    }
}
```
```output
Rex says woof
Tom says meow
```
:::

**Exercise 2.** Define an interface `Discount` with one method `double apply(double price)`. Write two implementations (10 percent off, and a flat 5 off that never goes below zero), and a method `static double best(double price, List<Discount> discounts)` that returns the lowest result.

:::hint
Loop over the discounts, apply each to the original price, and keep the minimum.
:::

:::solution
```java
import java.util.List;
import java.util.Locale;

interface Discount {
    double apply(double price);
}

class PercentOff implements Discount {
    private final double percent;

    PercentOff(double percent) {
        this.percent = percent;
    }

    @Override
    public double apply(double price) {
        return price * (1 - percent / 100);
    }
}

class FlatOff implements Discount {
    private final double amount;

    FlatOff(double amount) {
        this.amount = amount;
    }

    @Override
    public double apply(double price) {
        return Math.max(0, price - amount);
    }
}

public class Main {
    static double best(double price, List<Discount> discounts) {
        double lowest = price;
        for (Discount d : discounts) {
            lowest = Math.min(lowest, d.apply(price));
        }
        return lowest;
    }

    public static void main(String[] args) {
        List<Discount> discounts = List.of(new PercentOff(10), new FlatOff(5));
        System.out.println(String.format(Locale.US, "%.2f", best(100, discounts)));
        System.out.println(String.format(Locale.US, "%.2f", best(30, discounts)));
    }
}
```
```output
90.00
25.00
```
:::

**Exercise 3.** Add a `default` method `describe()` to a `Vehicle` interface (with abstract `int wheels()`) returning `"vehicle with N wheels"`. Make `Bike` use it unchanged and `Car` override it to say `"car with N wheels"`.

:::solution
```java
interface Vehicle {
    int wheels();

    default String describe() {
        return "vehicle with " + wheels() + " wheels";
    }
}

class Bike implements Vehicle {
    @Override
    public int wheels() {
        return 2;
    }
}

class Car implements Vehicle {
    @Override
    public int wheels() {
        return 4;
    }

    @Override
    public String describe() {
        return "car with " + wheels() + " wheels";
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Bike().describe());
        System.out.println(new Car().describe());
    }
}
```
```output
vehicle with 2 wheels
car with 4 wheels
```
:::

**Exercise 4.** The class below implements two interfaces and does not compile. Explain the error and fix it so it prints `A and B`.

```java no-run
interface A {
    default String name() { return "A"; }
}

interface B {
    default String name() { return "B"; }
}

class C implements A, B { }
```

:::solution
`C` inherits two unrelated default methods named `name()`, so the compiler cannot choose. `C` must override it and may delegate to either parent with `Interface.super`:

```java
interface A {
    default String name() { return "A"; }
}

interface B {
    default String name() { return "B"; }
}

class C implements A, B {
    @Override
    public String name() {
        return A.super.name() + " and " + B.super.name();
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new C().name());
    }
}
```
```output
A and B
```
:::

**Exercise 5.** Make a `Money` class (amount in cents, `long`) that implements `Comparable<Money>`, then sort a list of `Money` values in ascending order and print the largest.

:::hint
Use `Long.compare(cents, other.cents)`. Never subtract the two values: it can overflow.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

class Money implements Comparable<Money> {
    private final long cents;

    Money(long cents) {
        this.cents = cents;
    }

    @Override
    public int compareTo(Money other) {
        return Long.compare(cents, other.cents);
    }

    @Override
    public String toString() {
        return cents / 100 + "." + String.format("%02d", cents % 100);
    }
}

public class Main {
    public static void main(String[] args) {
        List<Money> values = new ArrayList<>(List.of(new Money(1250), new Money(99), new Money(30000)));
        Collections.sort(values);
        System.out.println(values);
        System.out.println(Collections.max(values));
    }
}
```
```output
[0.99, 12.50, 300.00]
300.00
```
:::

**Mini-challenge: a plug-in text processor.** Define an interface `TextFilter` with `String apply(String text)`. Provide filters `Trim`, `UpperCase` and `CollapseSpaces` (replace runs of spaces with one). Write an abstract class `FilterChain implements TextFilter` that holds a list of filters and applies them in order, and show that a chain can itself be used as a filter (a chain inside a chain). Print `"  hello    big   world "` after `Trim`, `CollapseSpaces`, `UpperCase`.

:::hint
A chain applies `apply` of each element to the running result. Because a chain *is a* `TextFilter`, you can add one chain to another's list. For a concrete chain you can make a small subclass or a non-abstract class; the point is the shared interface.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.List;

interface TextFilter {
    String apply(String text);
}

class Trim implements TextFilter {
    @Override
    public String apply(String text) {
        return text.trim();
    }
}

class UpperCase implements TextFilter {
    @Override
    public String apply(String text) {
        return text.toUpperCase();
    }
}

class CollapseSpaces implements TextFilter {
    @Override
    public String apply(String text) {
        return text.replaceAll(" +", " ");
    }
}

abstract class FilterChain implements TextFilter {
    private final List<TextFilter> filters = new ArrayList<>();

    FilterChain add(TextFilter filter) {
        filters.add(filter);
        return this;
    }

    @Override
    public String apply(String text) {
        String result = text;
        for (TextFilter filter : filters) {
            result = filter.apply(result);
        }
        return result;
    }
}

class CleanupChain extends FilterChain { }

public class Main {
    public static void main(String[] args) {
        FilterChain cleanup = new CleanupChain().add(new Trim()).add(new CollapseSpaces());
        FilterChain full = new CleanupChain().add(cleanup).add(new UpperCase());   // a chain inside a chain
        System.out.println("[" + full.apply("  hello    big   world ") + "]");
    }
}
```
```output
[HELLO BIG WORLD]
```
This is the **composite** and **decorator**-style design you find in servlet filters, logging pipelines and stream processing: because everything shares one small interface, pieces can be combined freely.
:::

## Quick quiz

**1.** Can an abstract class have a constructor? Can an interface?

:::answer
An abstract class can, and it runs when a subclass is constructed (through `super(...)`). An interface cannot have constructors, because it has no instance state and cannot be instantiated.
:::

**2.** A class implements two interfaces that both define `default void log()`. What must the class do?

:::answer
Override `log()` itself (compile error otherwise), optionally calling one parent's version with `InterfaceName.super.log()`.
:::

**3.** Class `P` has `public String speak()`, interface `S` has `default String speak()`, and `class K extends P implements S {}`. Which `speak` does `new K().speak()` run?

:::answer
`P`'s. A method inherited from a class always wins over an interface default.
:::

**4.** Why must a class's implementation of an interface method be `public`?

:::answer
Interface methods are implicitly public, and an implementation cannot have weaker access than the method it implements.
:::

**5.** When would you pick an abstract class instead of an interface?

:::answer
When implementations need to share **state** (fields), constructors, or non-public helper code, and they are naturally part of one hierarchy. Otherwise an interface is more flexible, since a class can implement many of them and unrelated classes can share one.
:::

## Interview corner

* Abstract class versus interface: differences and when to use each. (Fresher through mid, extremely common.) *State, constructors, multiple inheritance, default methods; a design answer, not just a table.*
* Can an abstract class have no abstract methods? Can an interface have a method body? *Yes (to forbid instantiation); yes, default, static and private since Java 8/9.*
* What is the diamond problem, and how does Java handle it? *Single class inheritance; default-method rules; `X.super.m()`.*
* Why were default methods introduced? *Evolve interfaces (`Iterable.forEach`, `Collection.stream`) without breaking implementers.*
* What is a functional interface? Name some. *`Runnable`, `Comparator`, `Function`; lambdas.*
* What is a marker interface? *`Serializable`, `Cloneable`; annotations are the alternative.*
* `Comparable` versus `Comparator`. *Natural order inside the class versus external orders.*
* Can an interface extend a class? Can an interface be `final`? *No, no.*
* Are static interface methods inherited? *No.*
* Design question: model a payment system with several payment methods. *Interface for the contract, abstract class for shared validation, factory method, open/closed principle.*

## Summary

* An **abstract class** cannot be instantiated; it can hold state, constructors, and a mix of abstract and concrete methods. Subclasses must implement every abstract method.
* An **interface** is a contract with no instance state. A class may implement many interfaces; interfaces may extend many interfaces.
* Interfaces can have `default` (Java 8), `static` (Java 8) and `private` (Java 9) methods. Static interface methods are not inherited.
* Conflicts between default methods: **class wins**, **more specific interface wins**, otherwise override and use `X.super.m()`.
* A single-abstract-method interface is a **functional interface** and works with lambdas.
* Design to interfaces first; add an abstract class only for shared state or code; use `Comparable` for a natural order.

Next: [The Object Class](lesson:object-class). Coming up after that in this module: nested and inner classes, immutability, then enums, records, sealed types, composition and SOLID.

## References

* [Java Language Specification, SE 25: Interfaces (chapter 9)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-9.html)
* [JLS SE 25: Abstract classes and methods (sections 8.1.1.1 and 8.4.3.1)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html#jls-8.1.1.1)
* [Oracle Java tutorial: Interfaces and default methods](https://docs.oracle.com/javase/tutorial/java/IandI/defaultmethods.html)
* [Oracle Java tutorial: Abstract methods and classes](https://docs.oracle.com/javase/tutorial/java/IandI/abstract.html)
* [JEP 126: Lambda Expressions and Virtual Extension Methods](https://openjdk.org/jeps/126) (Java 8)
* Joshua Bloch, *Effective Java*, 3rd edition: Items 20 ("Prefer interfaces to abstract classes") and 21 ("Design interfaces for posterity").
