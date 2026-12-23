---
title: Polymorphism
description: Treat different objects through one common type, understand static versus dynamic types and dynamic dispatch, cast safely with instanceof and pattern matching, and avoid the classic overloading and array traps.
difficulty: INTERMEDIATE
estimatedTime: 80
order: 14
---

## Why this matters

Polymorphism is the reason object-oriented code can grow without being rewritten. Write the code that *uses* a `Shape` once, and it keeps working when someone adds a `Triangle`, because each shape knows how to compute its own area. It is also among the most-asked interview topics, and the questions are rarely about the definition: they are about what a given line of code actually prints.

## Prerequisites

* [Inheritance](lesson:inheritance): `extends`, `super`, overriding and `@Override`.

## Concept: Many forms behind one type

**Polymorphism** (Greek for "many forms") means that one expression can act in different ways depending on the actual object involved. In Java it comes from two things:

* A variable of a **superclass type** can refer to an object of **any subclass**: `Animal pet = new Dog();`.
* A call to an overridden **instance method** runs the version belonging to the **actual object**, not to the variable's declared type. This is called **dynamic dispatch** (or run-time polymorphism, or late binding).

```text
Animal pet = new Dog();
^^^^^^         ^^^^^^^^^
declared (static)  actual (dynamic)
type: Animal       type: Dog

pet.sound()  runs Dog's sound()      <- chosen at run time from the actual object
pet.bark()   does not compile        <- the compiler only knows Animal's members
```

The **static type** (declared type) decides what the compiler allows you to call. The **dynamic type** (the real class of the object) decides which override runs.

## Concept: Upcasting, downcasting and instanceof

* **Upcasting**: treating a subclass object as its superclass. It is always safe, so it is implicit: `Animal a = new Dog();`.
* **Downcasting**: going back to the subclass, to reach members that only it has. It can fail, so you must write the cast: `Dog d = (Dog) a;`. If the object is not really a `Dog`, the JVM throws `ClassCastException`.
* **`instanceof`** asks "is this object an instance of that type?" and is `false` for `null`. Since **Java 16**, **pattern matching for `instanceof`** combines the test, the cast and a new variable: `if (a instanceof Dog d) { d.bark(); }`.

A cast does not change the object. It only changes what the compiler allows you to do with the reference, and checks the claim at run time.

## Concept: Two kinds of polymorphism, chosen at different times

| | Overriding | Overloading |
|---|---|---|
| Same name, same parameters, in a subclass | same name, **different** parameters, usually in one class |
| Chosen **at run time** from the object's real class | chosen **at compile time** from the arguments' declared types |
| Called "dynamic dispatch" | called "static dispatch" or "static polymorphism" |

The most common source of confusion is mixing them up: with overloaded methods, `feed(a)` uses the **declared** type of `a`, even if the real object is a `Dog`.

## Concept: Why it is useful

Polymorphism lets you depend on an **abstraction** (a base type) instead of every concrete class. A method that takes a `Shape` works for every present and future shape. The alternative, a chain of `if (x instanceof Circle) ... else if (x instanceof Rectangle) ...`, must be edited every time a new type appears, and forgetting one is a bug. Good object-oriented design moves behaviour into the classes, so the caller simply says `shape.area()`.

## Code examples

### One loop, different behaviour

```java title="A list of shapes"
import java.util.List;
import java.util.Locale;

class Shape {
    double area() {
        return 0;
    }

    @Override
    public String toString() {
        return getClass().getSimpleName() + String.format(Locale.US, "[area=%.2f]", area());
    }
}

class Circle extends Shape {
    private final double radius;

    Circle(double radius) {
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
        this.width = width;
        this.height = height;
    }

    @Override
    double area() {
        return width * height;
    }
}

class Square extends Rectangle {
    Square(double side) {
        super(side, side);
    }
}

public class Main {
    static double totalArea(List<Shape> shapes) {
        double total = 0;
        for (Shape shape : shapes) {
            total += shape.area();               // which area()? decided per object
        }
        return total;
    }

    public static void main(String[] args) {
        List<Shape> shapes = List.of(new Circle(1), new Rectangle(2, 3), new Square(2));
        for (Shape shape : shapes) {
            System.out.println(shape);           // toString is also dispatched dynamically
        }
        System.out.println(String.format(Locale.US, "total %.2f", totalArea(shapes)));
    }
}
```
```output
Circle[area=3.14]
Rectangle[area=6.00]
Square[area=4.00]
total 13.14
```
> totalArea knows only about Shape. It works unchanged when you add a Triangle class, with no edit and no instanceof chain. Printing an object calls its toString, and getClass().getSimpleName() reports the real class.

### Static type versus dynamic type

```java title="The compiler sees the declared type"
class Animal {
    String sound() {
        return "...";
    }
}

class Dog extends Animal {
    @Override
    String sound() {
        return "woof";
    }

    void fetch() {
        System.out.println("fetching");
    }
}

public class Main {
    public static void main(String[] args) {
        Animal pet = new Dog();                  // upcast: implicit and safe
        System.out.println(pet.sound());         // runs Dog's override
        // pet.fetch();                          // does not compile: Animal has no fetch()

        ((Dog) pet).fetch();                     // downcast to reach Dog-only members
        System.out.println(pet instanceof Dog);
        System.out.println(pet instanceof Animal);
        System.out.println(pet.getClass().getSimpleName());
    }
}
```
```output
woof
fetching
true
true
Dog
```
> Calling pet.fetch() fails with: error: cannot find symbol, symbol: method fetch(), location: variable pet of type Animal. The compiler only knows what the declared type promises.

### Overloading uses the declared type

```java title="Overload resolution happens at compile time"
class Animal { }

class Dog extends Animal { }

public class Main {
    static String feed(Animal animal) {
        return "feeding an animal";
    }

    static String feed(Dog dog) {
        return "feeding a dog";
    }

    public static void main(String[] args) {
        Dog dog = new Dog();
        Animal sameDogSeenAsAnimal = dog;

        System.out.println(feed(dog));
        System.out.println(feed(sameDogSeenAsAnimal));       // declared type Animal wins
        System.out.println(feed((Animal) dog));
        System.out.println(feed(new Dog()));
    }
}
```
```output
feeding a dog
feeding an animal
feeding an animal
feeding a dog
```
> The same object is passed twice, with two different results. The compiler picks the overload using the declared types of the arguments, and never looks at the real object. Only overriding is decided at run time.

### Safe casting with instanceof and pattern matching

```java title="Pattern matching for instanceof (Java 16+)"
public class Main {
    static String describe(Object o) {
        if (o instanceof String s && s.length() > 3) {      // test, cast and bind in one step
            return "long string of " + s.length();
        } else if (o instanceof String s) {
            return "short string " + s;
        } else if (o instanceof Integer n) {
            return "int " + (n + 1);
        } else if (o instanceof Double d) {
            return "double " + d * 2;
        }
        return "something else: " + o;
    }

    static int length(Object o) {
        if (!(o instanceof String s)) {                      // early return: s is in scope afterwards
            return -1;
        }
        return s.length();
    }

    public static void main(String[] args) {
        Object[] items = {"hello", "hi", 41, 1.5, null};
        for (Object item : items) {
            System.out.println(describe(item));
        }
        System.out.println(length("abc") + " " + length(5));
    }
}
```
```output
long string of 5
short string hi
int 42
double 3.0
something else: null
3 -1
```
> The binding variable (s, n, d) is only in scope where the test is known to be true. instanceof is false for null, so null falls through to the last branch.

### A failed downcast

```java title="ClassCastException" throws
class Animal { }

class Dog extends Animal { }

class Cat extends Animal { }

public class Main {
    public static void main(String[] args) {
        Animal pet = new Cat();
        System.out.println("before");
        Dog dog = (Dog) pet;                 // the compiler allows it, the JVM refuses
        System.out.println("after");
    }
}
```
```output
before
```
> The cast compiles, because a Dog is a kind of Animal, but at run time the object is a Cat:

```text
Exception in thread "main" java.lang.ClassCastException: class Cat cannot be cast to class Dog (Cat and Dog are in unnamed module of loader 'app')
	at Main.main(Main.java:11)
```

The fix is to check first: `if (pet instanceof Dog dog) { ... }`.

### Array covariance: a run-time trap

```java title="ArrayStoreException" throws
public class Main {
    public static void main(String[] args) {
        Object[] objects = new String[1];    // allowed: a String[] is an Object[]
        System.out.println("before");
        objects[0] = 42;                     // compiles, but an Integer cannot go into a String[]
    }
}
```
```output
before
```
> The program ends with java.lang.ArrayStoreException: java.lang.Integer. Arrays are covariant (a String[] is an Object[]) and carry their real element type, so every store is checked at run time. Generic collections avoid this by being invariant: a List<String> is not a List<Object>, and the compiler rejects the equivalent code.

### Private methods and fields are not polymorphic

```java title="Only overridable instance methods dispatch dynamically"
class Parent {
    private String secret() {
        return "parent secret";
    }

    String reveal() {
        return secret();                       // private: always Parent's own method
    }

    String name() {
        return "parent";
    }

    String greet() {
        return "hello from " + name();         // overridable: dispatches to the real object
    }
}

class Child extends Parent {
    String secret() {                           // a new, unrelated method (not an override)
        return "child secret";
    }

    @Override
    String name() {
        return "child";
    }
}

public class Main {
    public static void main(String[] args) {
        Parent p = new Child();
        System.out.println(p.reveal());
        System.out.println(p.greet());
    }
}
```
```output
parent secret
hello from child
```
> secret is private, so Child's method of the same name does not override it: Parent.reveal always calls Parent's. name is overridable, so greet picks up Child's version. This is also why super-class code can be made to behave differently by subclasses, but only through the methods it chooses to leave open.

## Common mistakes and gotchas

**Expecting overloads to be chosen by the real type.** `feed(animal)` uses the declared type. Only overridden instance methods use the real object.

**Calling a subclass-only method on a base reference.** `cannot find symbol`. Downcast (after an `instanceof` check), or move the behaviour into the base class as an overridable method.

**Unchecked downcasts.** A bare `(Dog) pet` is a gamble. Use `instanceof` with a pattern: `if (pet instanceof Dog dog)`.

**`instanceof` chains where a method belongs.** If you write `if (x instanceof A) ... else if (x instanceof B) ...` to run different behaviour, put that behaviour in `A` and `B` as an override. (For closed sets of types, sealed classes and pattern matching in `switch`, covered later, are the modern alternative.)

**`Object equals(Object)` overloaded by accident.** `boolean equals(Point p)` is an *overload*, not an override of `equals(Object)`, so collections never call it. `@Override` catches this.

**Believing fields are polymorphic.** `parent.label` reads the field of the declared type.

**Covariant arrays.** `Object[] a = new String[1]; a[0] = 1;` compiles and throws at run time. Prefer generics (`List<String>`).

**Dispatch to a not-yet-initialised child** from a parent constructor (see the inheritance lesson).

**Forgetting that `null` has no type.** `null instanceof Anything` is `false`, and `feed(null)` picks the most specific applicable overload, which can surprise you; a call such as `print(null)` with overloads `print(Object)` and `print(String)` chooses `print(String)`, and is ambiguous if two unrelated overloads fit equally well.

**Using `getClass() ==` and `instanceof` interchangeably.** `x instanceof Base` is true for subclasses; `x.getClass() == Base.class` is true only for exactly `Base`. They matter when you write `equals`.

## Under the hood

**How a virtual call works.** `pet.sound()` compiles to `invokevirtual Animal.sound()`. At run time the JVM looks at the **actual class** of the object that `pet` refers to and finds that class's implementation of `sound` (searching up the superclass chain if needed). Real JVMs speed this up with a **virtual method table** (vtable): each class has a table of its method implementations, with each overridable method at a fixed index, and a call is an indexed jump through the object's class.

```text
javap -c on  Animal a = new Dog(); a.sound(); Dog d = (Dog) a; boolean b = a instanceof Dog;

  invokevirtual  Method Animal.sound:()Ljava/lang/String;     <- dynamic dispatch on the real class
  checkcast      class Dog                                    <- the downcast: throws ClassCastException if wrong
  instanceof     class Dog                                    <- the type test
```

**Overloads are resolved by the compiler.** It picks one method signature using the declared types and writes it into the bytecode (`invokevirtual Main.feed:(LAnimal;)Ljava/lang/String;`). Nothing is decided later about *which overload*; only *which override of that signature* runs.

**The JIT removes most of the cost.** HotSpot observes which classes actually reach a call site. If only one does (a monomorphic site), it inlines the method behind a cheap type guard; with two classes it can still inline both (bimorphic). With **class hierarchy analysis** it can even skip the guard when only one implementation is loaded at all, and undo that if a new subclass is loaded later. Polymorphism is therefore nearly free in practice, which is why you should not avoid it for speed.

**Casts and `instanceof` are real instructions.** `checkcast` and `instanceof` compare the object's class with the target class. A cast to an interface or a generic type works the same way, with the generic arguments erased (a later lesson).

**Array stores are checked too.** Each array object remembers its element class, which is how `ArrayStoreException` is detected at run time.

## Best practices

* Program to the **supertype**: parameters, fields and return types should name the most general type that offers what you need (`List`, `Shape`).
* Put behaviour in the class that owns the data, and let overriding select it, instead of switching on types.
* Treat an `instanceof` chain as a design smell unless you are dealing with a closed, well-defined set of types.
* Use pattern-matching `instanceof` (Java 16+) instead of check-then-cast.
* Always use `@Override`; it protects you from accidental overloads.
* Prefer generics to covariant arrays.
* Make sure overrides obey the contract of the superclass: callers should not be able to tell which subclass they have, apart from the behaviour that is meant to vary (the Liskov substitution principle).
* Avoid overloading methods with many similar signatures that differ only in closely related types; it makes the compile-time choice hard to predict.
* Avoid overloads that take `null`-able arguments of unrelated types.

## Practice

**Exercise 1.** What does the following print? Explain each line before running it.

```java
class A {
    String who() { return "A"; }
    String call() { return who(); }
}

class B extends A {
    @Override
    String who() { return "B"; }
}

public class Main {
    public static void main(String[] args) {
        A x = new B();
        System.out.println(x.who());
        System.out.println(x.call());
        System.out.println(((A) x).who());
    }
}
```

:::solution
It prints `B`, `B`, `B`. `who()` is an overridden instance method, so the real object (`B`) decides every time, including when `call()` in `A` invokes it and when the reference is cast to `A`: a cast does not change the object.

```java
class A {
    String who() { return "A"; }
    String call() { return who(); }
}

class B extends A {
    @Override
    String who() { return "B"; }
}

public class Main {
    public static void main(String[] args) {
        A x = new B();
        System.out.println(x.who());
        System.out.println(x.call());
        System.out.println(((A) x).who());
    }
}
```
```output
B
B
B
```
:::

**Exercise 2.** Predict the output (overloads and the declared type).

```java
class Animal { }
class Dog extends Animal { }

public class Main {
    static void show(Object o) { System.out.println("Object"); }
    static void show(Animal a) { System.out.println("Animal"); }

    public static void main(String[] args) {
        Animal a = new Dog();
        Object o = a;
        show(a);
        show(o);
        show(new Dog());
        show(null);
    }
}
```

:::solution
The output is `Animal`, `Object`, `Animal`, `Animal`. The declared type decides: `a` is an `Animal`, `o` is an `Object` (even though it is the same dog). `new Dog()` is a `Dog`, which fits `show(Animal)` better than `show(Object)`. `null` fits both, and Java picks the **most specific** overload, `Animal`.

```java
class Animal { }
class Dog extends Animal { }

public class Main {
    static void show(Object o) { System.out.println("Object"); }
    static void show(Animal a) { System.out.println("Animal"); }

    public static void main(String[] args) {
        Animal a = new Dog();
        Object o = a;
        show(a);
        show(o);
        show(new Dog());
        show(null);
    }
}
```
```output
Animal
Object
Animal
Animal
```
:::

**Exercise 3.** Refactor this `instanceof` chain into polymorphism: put `fee()` in each class, and write `static double totalFees(List<Payment> payments)`.

```java no-run
class Payment { }
class Card extends Payment { double amount = 100; }
class Transfer extends Payment { double amount = 100; }

// current code:
static double fee(Payment p) {
    if (p instanceof Card c) return c.amount * 0.03;
    else if (p instanceof Transfer t) return 1.0;
    return 0;
}
```

:::hint
Give `Payment` an overridable `double fee()`. Each subclass implements its own rule. The total is a simple loop.
:::

:::solution
```java
import java.util.List;
import java.util.Locale;

class Payment {
    double fee() {
        return 0;
    }
}

class Card extends Payment {
    private final double amount;

    Card(double amount) {
        this.amount = amount;
    }

    @Override
    double fee() {
        return amount * 0.03;
    }
}

class Transfer extends Payment {
    @Override
    double fee() {
        return 1.0;
    }
}

public class Main {
    static double totalFees(List<Payment> payments) {
        double total = 0;
        for (Payment p : payments) {
            total += p.fee();
        }
        return total;
    }

    public static void main(String[] args) {
        List<Payment> payments = List.of(new Card(100), new Transfer(), new Card(50));
        System.out.println(String.format(Locale.US, "%.2f", totalFees(payments)));
    }
}
```
```output
5.50
```
A new payment type now means a new class; `totalFees` never changes.
:::

**Exercise 4.** This program throws `ClassCastException`. Fix it using `instanceof` pattern matching so that it prints `rex barks` and `tom is a cat`.

```java throws
class Animal {
    final String name;
    Animal(String name) { this.name = name; }
}

class Dog extends Animal {
    Dog(String name) { super(name); }
    String bark() { return name + " barks"; }
}

class Cat extends Animal {
    Cat(String name) { super(name); }
}

public class Main {
    public static void main(String[] args) {
        Animal[] pets = {new Dog("rex"), new Cat("tom")};
        for (Animal pet : pets) {
            System.out.println(((Dog) pet).bark());
        }
    }
}
```

:::solution
```java
class Animal {
    final String name;
    Animal(String name) { this.name = name; }
}

class Dog extends Animal {
    Dog(String name) { super(name); }
    String bark() { return name + " barks"; }
}

class Cat extends Animal {
    Cat(String name) { super(name); }
}

public class Main {
    public static void main(String[] args) {
        Animal[] pets = {new Dog("rex"), new Cat("tom")};
        for (Animal pet : pets) {
            if (pet instanceof Dog dog) {
                System.out.println(dog.bark());
            } else {
                System.out.println(pet.name + " is a cat");
            }
        }
    }
}
```
```output
rex barks
tom is a cat
```
(The `else` branch treats anything that is not a dog as the cat case; with more types you would give `Animal` an overridable `describe()` instead.)
:::

**Exercise 5.** Why does this code print `false`, and how do you fix it?

```java
class Point {
    final int x;
    final int y;
    Point(int x, int y) { this.x = x; this.y = y; }

    boolean equals(Point other) {
        return x == other.x && y == other.y;
    }
}

public class Main {
    public static void main(String[] args) {
        Object a = new Point(1, 2);
        Object b = new Point(1, 2);
        System.out.println(a.equals(b));
    }
}
```

:::solution
`equals(Point)` is an **overload**, not an override of `Object.equals(Object)`. The call `a.equals(b)` has declared types `Object` and `Object`, so the compiler chooses `Object.equals(Object)`, which compares identity. The fix is to override the real method, and `@Override` would have caught the mistake:

```java
class Point {
    final int x;
    final int y;
    Point(int x, int y) { this.x = x; this.y = y; }

    @Override
    public boolean equals(Object o) {
        return o instanceof Point other && x == other.x && y == other.y;
    }

    @Override
    public int hashCode() {
        return 31 * x + y;
    }
}

public class Main {
    public static void main(String[] args) {
        Object a = new Point(1, 2);
        Object b = new Point(1, 2);
        System.out.println(a.equals(b));
    }
}
```
```output
true
```
The next lessons cover the full `equals` and `hashCode` contract.
:::

**Mini-challenge: a plug-in notifier.** Write a base class `Notifier` with `String send(String message)`. Add `EmailNotifier`, `SmsNotifier` (which truncates messages to 10 characters) and `PushNotifier`. Write a method `static List<String> broadcast(List<Notifier> notifiers, String message)` that calls them all. Then add a fourth notifier class, `SlackNotifier`, *without changing* `broadcast` or the existing classes, and show that it takes part. The sent text should look like `email: hello world`, `sms: hello worl`, and so on.

:::hint
Each subclass overrides `send`. Use `message.substring(0, Math.min(10, message.length()))` for the SMS truncation.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.List;

class Notifier {
    String send(String message) {
        return "log: " + message;
    }
}

class EmailNotifier extends Notifier {
    @Override
    String send(String message) {
        return "email: " + message;
    }
}

class SmsNotifier extends Notifier {
    @Override
    String send(String message) {
        return "sms: " + message.substring(0, Math.min(10, message.length()));
    }
}

class PushNotifier extends Notifier {
    @Override
    String send(String message) {
        return "push: " + message;
    }
}

// Added later, without touching anything above or broadcast():
class SlackNotifier extends Notifier {
    @Override
    String send(String message) {
        return "slack: #general " + message;
    }
}

public class Main {
    static List<String> broadcast(List<Notifier> notifiers, String message) {
        List<String> results = new ArrayList<>();
        for (Notifier notifier : notifiers) {
            results.add(notifier.send(message));
        }
        return results;
    }

    public static void main(String[] args) {
        List<Notifier> all = List.of(new EmailNotifier(), new SmsNotifier(), new PushNotifier(), new SlackNotifier());
        for (String line : broadcast(all, "hello world")) {
            System.out.println(line);
        }
    }
}
```
```output
email: hello world
sms: hello worl
push: hello world
slack: #general hello world
```
This is the **open/closed principle**: the code is open for extension (new notifiers) and closed for modification (`broadcast` is stable). Interfaces, next lesson, are the best way to express this kind of "any notifier" type.
:::

## Quick quiz

**1.** Given `Animal a = new Dog();`, which `sound()` runs if `Dog` overrides it, and what decides it?

:::answer
`Dog`'s version. The actual class of the object at run time decides, through dynamic dispatch.
:::

**2.** What decides which overload of `feed(Animal)` or `feed(Dog)` is called?

:::answer
The compiler, using the declared (static) types of the arguments. The real class of the object is not considered.
:::

**3.** What does `x instanceof Dog d` do, and what is `d`'s scope?

:::answer
It tests whether `x` is a `Dog` (false if `x` is `null`) and, if so, binds `x` to the new variable `d` of type `Dog`. `d` is only in scope where the test is known to be true, for example in the `if` branch or after an early return on `!(x instanceof Dog d)`.
:::

**4.** Why does `Object[] o = new Integer[1]; o[0] = "text";` compile but fail?

:::answer
Arrays are covariant, so an `Integer[]` can be assigned to an `Object[]` variable, and the compiler only sees the store of a `String` into an `Object[]`. At run time the array knows it holds `Integer`, so the store throws `ArrayStoreException`.
:::

**5.** A parent method calls `helper()`, which is `private` in the parent and has a same-named method in the child. Which one runs?

:::answer
The parent's. Private methods are not inherited and cannot be overridden, so the call is bound at compile time to the parent's own method.
:::

## Interview corner

* What is polymorphism? Give an example. What are the types of polymorphism? (Fresher, extremely common.) *Compile-time (overloading) and run-time (overriding); give the `Shape.area()` example, then explain dynamic dispatch.*
* Static binding versus dynamic binding. *Which methods use each (private, static, final, constructors, overloads versus overridden instance methods).*
* Can you override a `static` method? A `private` method? *No; hiding versus overriding.*
* What happens when you call `a.method()` where `a` is declared as the parent type but holds a child? *Dynamic dispatch.*
* What are upcasting and downcasting? When does `ClassCastException` occur? *And how `instanceof` prevents it.*
* Output-prediction puzzles with overloads (`show(Object)` versus `show(String)` and `null`), fields hidden by subclasses, and calls inside constructors. (Very common; the tricks are in this lesson.)
* What is the difference between `instanceof` and `getClass()`? *Subtypes included or not; matters for `equals`.*
* How does the JVM implement virtual calls efficiently? (Senior.) *vtables, inline caches, class hierarchy analysis.*
* Why are arrays covariant while generics are invariant? *A historical design; run-time versus compile-time checks.*

## Summary

* A variable of a supertype can refer to any subtype object; the declared type fixes what you may call, the actual class chooses the overridden version that runs.
* Overriding is resolved at run time (dynamic dispatch); overloading is resolved at compile time from declared types.
* Upcasting is implicit; downcasting needs a cast and can throw `ClassCastException`. Check with `instanceof`, using pattern matching (Java 16+).
* Fields, static methods and private methods are not polymorphic.
* Replace type-checking `if` chains with overridden methods. New subclasses then need no change to the calling code.
* Covariant arrays can throw `ArrayStoreException`; generic collections avoid that.

Next: [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces).

## References

* [Java Language Specification, SE 25: Method invocation expressions (section 15.12)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.12)
* [JLS SE 25: The `instanceof` operator and patterns (sections 15.20.2 and 14.30)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.20.2)
* [JEP 394: Pattern Matching for instanceof](https://openjdk.org/jeps/394) (Java 16)
* [Java Virtual Machine Specification, SE 25: `invokevirtual`, `checkcast`, `instanceof`](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-6.html#jvms-6.5.invokevirtual)
* [Oracle Java tutorial: Polymorphism](https://docs.oracle.com/javase/tutorial/java/IandI/polymorphism.html)
