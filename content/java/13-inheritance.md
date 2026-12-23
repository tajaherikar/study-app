---
title: Inheritance
description: Build new classes from existing ones with extends and super, override methods safely, understand constructor chaining and initialisation order, and know when not to use inheritance.
difficulty: INTERMEDIATE
estimatedTime: 80
order: 13
---

## Why this matters

Many things are special cases of other things: a dog is an animal, a savings account is an account. **Inheritance** lets a class reuse and specialise the code of another, instead of copying it. It is also the mechanism behind polymorphism, which is the next lesson, and behind much of the Java standard library: every exception, every GUI component and every collection class sits in an inheritance hierarchy. Used well it removes duplication; used badly it creates the tangled code that experienced developers warn about, so this lesson also covers when to avoid it.

## Prerequisites

* [Classes and Objects](lesson:classes-and-objects): fields, methods, constructors and `this`.
* [Packages, Imports and Access Modifiers](lesson:packages-and-access): `protected`, package-private and `private`.

## Concept: Inheritance and the is-a relationship

When a class **extends** another, it **inherits** the parent's accessible fields and methods. The parent is called the **superclass** (or base class), the child the **subclass** (or derived class).

```text
class Animal { ... }              superclass: what all animals have
class Dog extends Animal { ... }  subclass: an Animal, plus dog-specific things
```

Inheritance models an **is-a** relationship: a `Dog` *is an* `Animal`. If "X is a Y" sounds wrong, inheritance is the wrong tool. A `Car` *has an* `Engine`, which is **composition** (a field), not inheritance.

What a subclass gets and does not get:

* It inherits **non-private** fields and methods. Private members exist in the object but the subclass cannot name them directly.
* It does **not** inherit constructors. Each class defines its own, and must call a superclass constructor.
* It may **add** new fields and methods, and **override** inherited methods.
* A class has **exactly one** direct superclass (Java has single inheritance for classes). A class that does not say `extends` extends `Object`, the root of every hierarchy.

## Concept: Constructors and super

Building a `Dog` must first build the `Animal` part. The **first thing** every constructor does is call a superclass constructor, `super(...)`. If you write nothing, the compiler inserts `super();`, a call to the parent's **no-argument** constructor. If the parent has none, the code does not compile, and you must call the right one explicitly:

```text
class Dog extends Animal {
    Dog(String name) {
        super(name);        // run the Animal constructor first
        ...
    }
}
```

`super` has two other uses: `super.method()` calls the parent's version of an overridden method, and `super.field` reaches a parent field that is hidden.

**Java 25+:** a constructor may now run statements *before* `super(...)`, as long as they do not use `this`. This allows argument checks and computations in the right place ([JEP 513](https://openjdk.org/jeps/513), flexible constructor bodies). Before Java 25, `super(...)` had to be the first statement.

## Concept: Overriding

A subclass can supply its own version of an inherited method by declaring a method with the **same name and parameter types**. This is **overriding**. Rules:

* The method must be visible and not `final`, `static` or `private`.
* The access level may stay the same or widen (package-private to `public`), never narrow.
* The return type must be the same, or a subtype of it (a **covariant return type**).
* It may not throw broader **checked** exceptions than the original (exceptions get their own lesson).
* Always add the annotation **`@Override`**. It tells the compiler "this is meant to override", so a typo in the name or parameters becomes a compile error instead of a silent new method.

Overriding is different from **overloading**, which is several methods with the same name and *different* parameters in the same class.

## Concept: final, and initialisation order

* `final` on a **method** forbids overriding it. `final` on a **class** forbids extending it (`String` and all the wrapper classes are final).
* When you create an object, Java runs things in a strict order. The first time a class is used, its **static initialisers** run, **superclass first**. Then for each `new`: the superclass is fully initialised (its field initialisers, instance initialiser blocks and constructor body), then the subclass is.

## Code examples

### A first hierarchy

```java title="Dog extends Animal"
class Animal {
    protected final String name;

    Animal(String name) {
        this.name = name;
    }

    void eat() {
        System.out.println(name + " eats");
    }

    String describe() {
        return "Animal " + name;
    }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);                       // build the Animal part first
    }

    void bark() {                          // new behaviour
        System.out.println(name + " barks");
    }

    @Override
    String describe() {                    // specialised behaviour
        return "Dog, which is an " + super.describe();
    }
}

public class Main {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        rex.eat();                         // inherited
        rex.bark();                        // own
        System.out.println(rex.describe());
        System.out.println(rex instanceof Animal);
    }
}
```
```output
Rex eats
Rex barks
Dog, which is an Animal Rex
true
```
> Dog never declared eat or name, but both exist because it extends Animal. super.describe() reuses the parent's logic instead of copying it. An object of a subclass is an instance of every superclass above it.

### Constructor chaining and initialisation order

```java title="Which runs first?"
class Base {
    static { System.out.println("Base static init"); }
    { System.out.println("Base instance init"); }

    Base() {
        System.out.println("Base constructor");
    }
}

class Derived extends Base {
    static { System.out.println("Derived static init"); }
    { System.out.println("Derived instance init"); }

    Derived() {
        System.out.println("Derived constructor");
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println("main starts");
        new Derived();
        System.out.println("--- second object");
        new Derived();
    }
}
```
```output
main starts
Base static init
Derived static init
Base instance init
Base constructor
Derived instance init
Derived constructor
--- second object
Base instance init
Base constructor
Derived instance init
Derived constructor
```
> Static initialisers run once, when the class is first used, with the superclass first. Each new object runs the whole chain from the top of the hierarchy down: instance initialisers, then the constructor body, parent before child.

### Overriding rules: covariant return and wider access

```java title="Covariant return types"
class Animal {
    Animal reproduce() {
        return new Animal();
    }

    String sound() {
        return "...";
    }
}

class Cat extends Animal {
    @Override
    Cat reproduce() {                      // a Cat is an Animal, so this return type is allowed
        return new Cat();
    }

    @Override
    public String sound() {                // widening package-private to public is allowed
        return "meow";
    }
}

public class Main {
    public static void main(String[] args) {
        Cat cat = new Cat();
        Cat kitten = cat.reproduce();      // no cast needed thanks to the covariant return
        System.out.println(kitten.sound());
    }
}
```
```output
meow
```
> A covariant return type lets callers who hold a Cat get a Cat back, not just an Animal. Narrowing access (public to package-private) would not compile.

### Fields are not overridden

```java title="Field hiding versus method overriding"
class Parent {
    String label = "parent field";

    String label() {
        return "parent method";
    }

    static String kind() {
        return "parent static";
    }
}

class Child extends Parent {
    String label = "child field";          // hides, does not override

    @Override
    String label() {
        return "child method";
    }

    static String kind() {                 // hides, does not override
        return "child static";
    }
}

public class Main {
    public static void main(String[] args) {
        Parent p = new Child();
        System.out.println(p.label);       // decided by the declared type: Parent
        System.out.println(p.label());     // decided by the real object: Child
        System.out.println(p.kind());      // decided by the declared type: Parent (avoid calling statics like this)
        Child c = new Child();
        System.out.println(c.label + " / " + ((Parent) c).label);
    }
}
```
```output
parent field
child method
parent static
child field / parent field
```
> Only instance methods are overridden. Fields and static methods are looked up by the declared type of the reference, which is almost never what you want. Do not reuse a field name from a superclass, and call static methods through the class name.

### A trap: calling an overridable method from a constructor

```java title="The child is not ready yet"
class Parent {
    Parent() {
        System.out.println("Parent constructor calls init()");
        init();                            // dispatches to the child's version
    }

    void init() {
        System.out.println("Parent init");
    }
}

class Child extends Parent {
    private String name = "Ada";           // assigned after the Parent constructor finishes

    Child() {
        super();
        System.out.println("Child constructor, name=" + name);
    }

    @Override
    void init() {
        System.out.println("Child init, name=" + name);
    }
}

public class Main {
    public static void main(String[] args) {
        new Child();
    }
}
```
```output
Parent constructor calls init()
Child init, name=null
Child constructor, name=Ada
```
> The Parent constructor runs before Child's fields are initialised, so the overridden init sees name as null. (It would be inlined as "Ada" if the field were a final constant, one more reason this is confusing.) Never call an overridable method from a constructor.

### Checks before super (Java 25+)

```java title="Flexible constructor bodies"
class Animal {
    final String name;

    Animal(String name) {
        this.name = name;
    }
}

class Dog extends Animal {
    Dog(String name) {
        if (name == null || name.isBlank()) {          // runs before super(...), without using this
            throw new IllegalArgumentException("name required");
        }
        super(name.trim());
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Dog("  Rex ").name);
    }
}
```
```output
Rex
```
> Before Java 25 you had to push this validation into a helper method or the parent. Statements before super(...) must not read or write this, and cannot call instance methods.

### final and the compiler's complaints

```text
class A { final void f() {} }   class B extends A { void f() {} }
  error: f() in B cannot override f() in A
         overridden method is final

final class A {}   class B extends A {}
  error: cannot inherit from final A

class A { public void hi() {} }   class B extends A { void hi() {} }
  error: hi() in B cannot override hi() in A
         attempting to assign weaker access privileges; was public

class A { void hi() {} }   class B extends A { @Override void hello() {} }
  error: method does not override or implement a method from a supertype

class Animal { Animal(String n) {} }   class Dog extends Animal { Dog() { } }
  error: constructor Animal in class Animal cannot be applied to given types;
         required: String   found: no arguments
```

These are real compiler messages. The last one is the most common: `Dog()` has an implicit `super()`, but `Animal` only has a constructor that takes a `String`.

## Common mistakes and gotchas

**Missing `super(...)` call.** If the parent has no no-argument constructor, every subclass constructor must call one explicitly.

**Typos in an override without `@Override`.** `void descirbe()` silently becomes a new method and the parent's version still runs. Always write `@Override`.

**Narrowing access in an override** (`public` to package-private) is a compile error.

**Accessing a parent's private field.** `error: x has private access in P`. Provide a `protected` or `public` accessor in the parent, or keep the field private and use the parent's methods.

**Using inheritance only to reuse code.** `Stack extends Vector` in the JDK's old `java.util.Stack` lets callers insert in the middle of a stack, which breaks the idea of a stack. If the "is-a" test fails, use a field (composition) instead.

**A subclass that breaks the parent's promises.** A `Square extends Rectangle` with `setWidth` also changing the height violates what callers of `Rectangle` expect (the Liskov substitution principle, covered with SOLID).

**Deep hierarchies.** Five levels of inheritance are hard to understand and change. Prefer shallow hierarchies and composition.

**Calling overridable methods from constructors.** See the trap above.

**Hiding fields or static methods** and expecting overriding. Different names avoid the confusion.

**Forgetting `equals` and `hashCode` when adding fields in a subclass.** An inherited `equals` that ignores the new fields gives wrong results (see the `Object` lesson).

**Inheriting from a class that was not designed for it.** Extending a library class that is not documented for subclassing ties your code to its internals, which can change in the next release.

## Under the hood

**Object layout.** An object holds the fields of every class in its hierarchy, **superclass fields first**. A `Dog` has the `Animal` fields followed by `Dog`'s own. That is why a `Dog` can be used wherever an `Animal` is expected: the Animal part sits at the same position.

```text
Dog object on the heap
+----------------------+
| header (class ptr...)|
| Animal.name          |  <- superclass fields first
| Dog.tricks           |  <- then the subclass's
+----------------------+
```

**Class loading is superclass first.** Before the JVM can initialise `Derived`, it has to load and initialise `Base`. That is the reason `Base static init` appears before `Derived static init`.

**Constructors are methods named `<init>`.** The compiler puts the call to the superclass `<init>` (with `invokespecial`) at the start of each constructor, then the field initialisers and instance blocks of this class, then your constructor body. So instance initialiser code is **copied into every constructor** that starts with `super(...)`. A constructor that begins with `this(...)` does not repeat it.

**Method calls.** A call to an instance method compiles to `invokevirtual`, and the JVM looks up the method in the **actual class** of the object at run time. That is dynamic dispatch, and it is why overriding works. `super.method()` compiles to `invokespecial`, which calls the parent's version directly and non-virtually. Calls to `private`, `static` and `final` methods need no lookup.

**Why the constructor trap exists.** The JVM must allocate memory for the whole object before the first constructor runs. The `Child` fields exist at that point, with default values (`null`, `0`), but their initialisers have not run, because those run after the `super()` call. The overridden method, running in the middle of `Parent`'s constructor, sees the defaults.

**`final` helps both the programmer and the JIT.** A final method cannot have another override, so the JIT compiler can inline calls to it with no check.

## Best practices

* Use inheritance only for a true is-a relationship, and only when the superclass was designed for it. Otherwise prefer **composition**: hold the other object in a field and delegate to it.
* Always write `@Override`.
* Keep hierarchies shallow, and keep fields `private` with `protected` or public accessors, so the parent can change its internals.
* Make classes `final` by default unless you document how to extend them ("design for inheritance, or else prohibit it", from *Effective Java*).
* Never call overridable methods from constructors or initialisers.
* Do not reuse field names, and call static methods through the class name.
* Put shared code in the superclass, and keep subclasses to what is *different*.
* Prefer interfaces for describing capabilities (next lesson), and classes for sharing implementation.
* Let a subclass honour the contract of its parent: it should accept at least what the parent accepts and promise at least what the parent promises.

## Practice

**Exercise 1.** Create `Vehicle` with a `String brand` and a method `describe()` returning `"Vehicle: " + brand`. Make `Car extends Vehicle` with a `doors` field, and override `describe()` to add the door count (`"Car with 4 doors, Vehicle: Fiat"`). Print it.

:::hint
The `Car` constructor has to call `super(brand)`. Use `super.describe()` in the override.
:::

:::solution
```java
class Vehicle {
    protected final String brand;

    Vehicle(String brand) {
        this.brand = brand;
    }

    String describe() {
        return "Vehicle: " + brand;
    }
}

class Car extends Vehicle {
    private final int doors;

    Car(String brand, int doors) {
        super(brand);
        this.doors = doors;
    }

    @Override
    String describe() {
        return "Car with " + doors + " doors, " + super.describe();
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Car("Fiat", 4).describe());
    }
}
```
```output
Car with 4 doors, Vehicle: Fiat
```
:::

**Exercise 2.** Predict the output, then run it.

```java
class A {
    A() { System.out.println("A"); }
}

class B extends A {
    B() { System.out.println("B"); }
}

class C extends B {
    C() {
        this(1);
        System.out.println("C()");
    }

    C(int x) {
        System.out.println("C(int)");
    }
}

public class Main {
    public static void main(String[] args) {
        new C();
    }
}
```

:::solution
The output is `A`, `B`, `C(int)`, `C()`. `C()` calls `this(1)`, so `C(int)` runs, and that constructor starts with an implicit `super()` which runs `B()` (and `A()` first). Control then returns to `C()`.

```java
class A {
    A() { System.out.println("A"); }
}

class B extends A {
    B() { System.out.println("B"); }
}

class C extends B {
    C() {
        this(1);
        System.out.println("C()");
    }

    C(int x) {
        System.out.println("C(int)");
    }
}

public class Main {
    public static void main(String[] args) {
        new C();
    }
}
```
```output
A
B
C(int)
C()
```
:::

**Exercise 3.** The following does not compile. Explain why, and give two different ways to fix it.

```java no-run
class Animal {
    Animal(String name) { }
}

class Dog extends Animal {
    Dog() { }
}
```

:::solution
`Dog()` has an implicit `super()`, and `Animal` has no no-argument constructor. Fixes: (1) call the existing constructor explicitly: `Dog() { super("dog"); }`; or (2) add a no-argument constructor to `Animal`. Option 1 is usually better, because it keeps `Animal`'s rule that a name is required.

```java
class Animal {
    final String name;

    Animal(String name) {
        this.name = name;
    }
}

class Dog extends Animal {
    Dog() {
        super("dog");
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Dog().name);
    }
}
```
```output
dog
```
:::

**Exercise 4.** `Shape` has a method `double area()` returning `0`. Write `Rectangle` and `Circle` that extend it and override `area()`, using `@Override`. Print the areas of a 3 by 4 rectangle and a radius-1 circle with two decimals.

:::hint
`Math.PI * r * r`, and `String.format(Locale.US, "%.2f", ...)`.
:::

:::solution
```java
import java.util.Locale;

class Shape {
    double area() {
        return 0;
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

public class Main {
    public static void main(String[] args) {
        System.out.println(String.format(Locale.US, "%.2f", new Rectangle(3, 4).area()));
        System.out.println(String.format(Locale.US, "%.2f", new Circle(1).area()));
    }
}
```
```output
12.00
3.14
```
(A base class with a meaningless `area()` is a hint to use an abstract class, which comes next.)
:::

**Exercise 5.** Find the bug. The program should print `Hello, Ada` but prints `Hello, null`. Explain what happens, then fix it.

```java
class Greeter {
    Greeter() {
        System.out.println(message());
    }

    String message() {
        return "Hello";
    }
}

class NameGreeter extends Greeter {
    private String name = "Ada";

    @Override
    String message() {
        return "Hello, " + name;
    }
}

public class Main {
    public static void main(String[] args) {
        new NameGreeter();
    }
}
```

:::solution
The `Greeter` constructor calls the overridable `message()`, which dispatches to `NameGreeter.message()`, but `NameGreeter`'s field `name` has not been initialised yet (it is still `null`). Fix: do not call overridable methods from a constructor. For example, move the printing out of the constructor into a separate `greet()` method that the caller invokes once the object is fully built.

```java
class Greeter {
    String message() {
        return "Hello";
    }

    void greet() {
        System.out.println(message());
    }
}

class NameGreeter extends Greeter {
    private final String name = "Ada";

    @Override
    String message() {
        return "Hello, " + name;
    }
}

public class Main {
    public static void main(String[] args) {
        new NameGreeter().greet();
    }
}
```
```output
Hello, Ada
```
:::

**Mini-challenge: payroll.** Create `Employee` (name, base salary in whole dollars) with `pay()` returning the monthly pay `baseSalary / 12`. Subclass `Manager` that adds a bonus (also whole dollars per year), so its `pay()` is `(baseSalary + bonus) / 12`, reusing the parent's code through `super`. Subclass `Intern` with `pay()` returning half of what an `Employee` with the same salary would get. Print each person's pay in the form `Ada: 5000`.

:::hint
For `Manager`, you can compute `super.pay() + bonus / 12`. For `Intern`, `super.pay() / 2`.
:::

:::solution
```java
class Employee {
    protected final String name;
    protected final int baseSalary;

    Employee(String name, int baseSalary) {
        this.name = name;
        this.baseSalary = baseSalary;
    }

    int pay() {
        return baseSalary / 12;
    }

    @Override
    public String toString() {
        return name + ": " + pay();
    }
}

class Manager extends Employee {
    private final int bonus;

    Manager(String name, int baseSalary, int bonus) {
        super(name, baseSalary);
        this.bonus = bonus;
    }

    @Override
    int pay() {
        return super.pay() + bonus / 12;
    }
}

class Intern extends Employee {
    Intern(String name, int baseSalary) {
        super(name, baseSalary);
    }

    @Override
    int pay() {
        return super.pay() / 2;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Employee("Ada", 60000));
        System.out.println(new Manager("Grace", 72000, 12000));
        System.out.println(new Intern("Linus", 24000));
    }
}
```
```output
Ada: 5000
Grace: 7000
Linus: 1000
```
`toString` is written once in `Employee` and works for all three, because it calls `pay()`, which is overridden. That is polymorphism, the next lesson.
:::

## Quick quiz

**1.** Does a subclass inherit its parent's constructors?

:::answer
No. Constructors are not inherited. A subclass must define its own constructors, and each of them calls a superclass constructor (explicitly with `super(...)` or implicitly with `super()`).
:::

**2.** What does `@Override` do, and what happens if you misspell the method name?

:::answer
It asks the compiler to check that the method really overrides something. If the name or parameters do not match a superclass method, compilation fails with "method does not override or implement a method from a supertype".
:::

**3.** In which order do the constructors of `class C extends B`, `class B extends A` run when you call `new C()`?

:::answer
`A`'s constructor body first, then `B`'s, then `C`'s. (Before Java 25 `super(...)` had to be the first statement; Java 25 allows statements that do not use `this` before it, but the superclass constructor still completes before the subclass body continues.)
:::

**4.** A class declares a field with the same name as a field in its parent. What happens?

:::answer
The subclass field **hides** the parent field; the two are separate fields, and which one you see depends on the declared type of the reference. Fields are not overridden, which is why this practice is discouraged.
:::

**5.** Why is `final` on a class useful?

:::answer
It prevents subclassing, so the class's behaviour cannot be altered by overriding. It is how immutable classes such as `String` stay safe, and it makes the class's design simpler to guarantee.
:::

## Interview corner

* What is inheritance, and what types does Java support? (Fresher, very common.) *Single inheritance of classes, multiple inheritance of type through interfaces; the reason Java avoids the diamond problem for state.*
* What is the difference between overriding and overloading? *Run-time, same signature versus compile-time, different parameters.*
* What is the order of constructor and initialiser execution in a class hierarchy? *Static, then parent instance init and constructor, then child.*
* Can a constructor be inherited or overridden? Can `static`, `private` or `final` methods be overridden? *No for all.*
* What does `super` do? *Parent constructor, parent method, parent field.*
* Inheritance versus composition: when would you choose each? (Mid-level.) *Is-a versus has-a; fragile base class; "favour composition over inheritance".*
* What is a covariant return type? *Narrower return type in an override.*
* What happens if you call an overridable method in a constructor? *Sees uninitialised subclass state.*
* Why is `Object` the root class, and what does every class inherit from it? *`toString`, `equals`, `hashCode`; the next lessons cover them.*

## Summary

* `extends` creates a subclass that inherits non-private members; a class has one superclass, and `Object` is the root.
* Constructors are not inherited. Each constructor starts by running a superclass constructor with `super(...)`; Java 25 allows argument checks before it.
* Override with the same signature, never narrower access, and always with `@Override`. Fields and static methods are hidden, not overridden.
* Initialisation order: static initialisers (parent first), then for every object the parent's instance initialisers and constructor, then the child's.
* Do not call overridable methods in constructors. Use inheritance for real is-a relationships and prefer composition otherwise.

Next: [Polymorphism](lesson:polymorphism).

## References

* [Java Language Specification, SE 25: Classes, inheritance and overriding (chapter 8)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html)
* [JLS SE 25: Initialization of classes and instances (section 12.4 and 12.5)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-12.html#jls-12.4)
* [JEP 513: Flexible Constructor Bodies](https://openjdk.org/jeps/513) (Java 25)
* [Oracle Java tutorial: Inheritance](https://docs.oracle.com/javase/tutorial/java/IandI/subclasses.html)
* Joshua Bloch, *Effective Java*, 3rd edition: Items 18 ("Favor composition over inheritance") and 19 ("Design and document for inheritance or else prohibit it").
