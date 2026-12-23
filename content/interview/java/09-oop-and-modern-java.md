---
category: OOP & Modern Java
---

## What are the four pillars of object-oriented programming?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: classes-and-objects

**Encapsulation**: keep state private and expose behaviour, so invariants are enforced in one place. **Abstraction**: expose *what* something does through interfaces and abstract types, hiding *how*. **Inheritance**: a subclass reuses and specialises a superclass ("is-a"). **Polymorphism**: the same call behaves differently depending on the actual object (method overriding, interface implementations). Show you know the modern bias: prefer **composition over inheritance** and keep inheritance hierarchies shallow.

## What is the difference between composition and inheritance, and which do you prefer?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: composition-and-solid

Inheritance couples a subclass to the implementation details of its parent and is fixed at compile time; composition ("has-a") holds a reference to another object and delegates to it, and can be changed at run time and tested with fakes. Prefer composition and interfaces; use inheritance only for a true, stable "is-a" relationship that the parent was designed for (or mark classes `final`). Joshua Bloch's rule: "design and document for inheritance or else prohibit it".

## Explain the SOLID principles with one example each.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: composition-and-solid

**S**ingle responsibility: a class has one reason to change (separate parsing from persistence). **O**pen/closed: extend behaviour by adding code, not editing tested code (a new `PricingPolicy` implementation instead of another `if`). **L**iskov substitution: a subtype must be usable wherever the parent is expected without surprising callers (a `Square` that breaks `Rectangle`'s width/height contract violates it). **I**nterface segregation: many small interfaces beat one fat one. **D**ependency inversion: depend on abstractions and inject implementations (constructor injection).

## What is polymorphism, and what is the difference between compile-time and run-time polymorphism?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: polymorphism

Polymorphism lets code written against a type work with many concrete types. **Compile-time** (static): overloading, resolved by the compiler from the declared argument types. **Run-time** (dynamic): overriding, resolved by the JVM from the object's actual class when the method is called (virtual dispatch through the class's method table). Fields and static methods are *not* polymorphic: they are chosen by the declared type.

## What are access modifiers in Java?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: packages-and-access

`private`: the class only. Package-private (no modifier): the same package. `protected`: the same package plus subclasses. `public`: everywhere. Since Java 9, modules add another layer: a package must also be *exported* by its module to be visible outside. Use the narrowest access that works; it keeps the public surface small.

## What are sealed classes and interfaces, and why were they added?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: sealed-types-and-pattern-matching

A sealed type (final in Java 17) restricts which classes may extend or implement it, using `permits` (or by living in the same file). Subclasses must be `final`, `sealed` or `non-sealed`. This models a closed set of alternatives (an algebraic data type), and lets the compiler check `switch` for **exhaustiveness** without a `default`, so adding a new variant produces compile errors where it is not handled.

## What is pattern matching for `instanceof` and `switch`?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: sealed-types-and-pattern-matching

`if (o instanceof String s && s.length() > 3)` tests and binds in one step (Java 16), removing the cast. `switch` with **type patterns** (Java 21) selects by type and can add `when` guards, deconstruct records (`case Point(int x, int y)`) and, with sealed types, be exhaustive; `null` can be a case. It replaces long `if/else instanceof` chains and the visitor pattern in many places.

## Which Java features, version by version, should a modern developer know?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: lambdas-and-functional-interfaces

**8**: lambdas, streams, `Optional`, default methods, `java.time`. **9**: modules, `List.of`, private interface methods. **10**: `var`. **11** (LTS): `String` helpers (`isBlank`, `lines`, `repeat`), `HttpClient`, single-file launch. **14-16**: switch expressions, text blocks, records, pattern `instanceof`. **17** (LTS): sealed classes. **21** (LTS): virtual threads, pattern matching for `switch`, record patterns, sequenced collections. **25** (LTS): the current LTS, with finalised features such as compact source files and instance `main`, and scoped values. Mention that LTS releases come every two years and that you check the JEP page for what is final or still preview.

### Tips
Be ready to name a feature you actually use and why; interviewers dislike memorised lists without opinions.

## What is `var` and when should you not use it?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: variables-and-types

`var` (Java 10) lets the compiler infer the type of a **local** variable from its initialiser; the variable is still statically typed. Use it when the type is obvious from the right-hand side (`var users = new ArrayList<User>()`). Avoid it when it hides information (`var result = service.process()`), for fields, parameters and return types (not allowed), and with `null` or lambdas without a target type.

## What are text blocks and switch expressions?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: conditions-loops-methods

**Text blocks** (Java 15) are multi-line string literals in `"""..."""` that keep line breaks, strip common indentation and need no escaping of quotes, ideal for JSON, SQL and HTML. **Switch expressions** (Java 14) produce a value (`int days = switch (month) { case 2 -> 28; default -> 31; };`), use arrows with no fall-through, and must be exhaustive.

## What are default methods in interfaces and why do they exist?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: abstract-classes-and-interfaces

A `default` method has a body inside an interface (Java 8). It lets library authors **add methods to an existing interface without breaking implementers** (that is how `Collection.stream()` and `List.sort` were added). If a class inherits two defaults with the same signature, it must override and choose one with `A.super.method()`. A class method always wins over an interface default.

## What is the difference between an inner class, a static nested class, a local class and an anonymous class?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: nested-and-inner-classes

A **static nested** class is just a class scoped inside another (no outer instance). An **inner** class is bound to an instance of the outer class and can access its members; it silently holds a reference to the outer object (a leak risk). A **local** class is declared in a method and may capture effectively final variables. An **anonymous** class is a one-off, unnamed implementation; most are now lambdas. Prefer static nested classes unless you really need the outer instance.

## What are enums in Java and what can they do that constants cannot?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: enums

An enum is a class with a fixed set of instances: type-safe constants that can have fields, constructors, methods and even per-constant behaviour, implement interfaces, work in `switch` and in `EnumMap`/`EnumSet` (very fast). `values()` and `valueOf()` are generated; `ordinal()` should not be persisted. A single-element enum is the safest singleton.

## What is the `Object` class and which of its methods should you know?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: object-class

Every class extends `Object`. Know: `equals`, `hashCode` (identity by default), `toString` (class name and hash by default), `getClass`, `wait`/`notify`/`notifyAll` (monitor coordination), and the protected `clone` (awkward: prefer copy constructors or records) and deprecated `finalize`. Overriding `toString` for logging and `equals`/`hashCode` for value semantics is standard practice.

## What is a marker interface and what replaced it?
level: INTERMEDIATE
frequency: RARE
kind: CONCEPT
lesson: reflection-and-annotations

A marker interface has no methods and only tags a class (`Serializable`, `Cloneable`). Annotations now serve this role for most new code, since they can carry parameters and be read at compile or run time. A marker interface still has one advantage: it creates a *type* that methods can require in their signature.

## What are the design patterns you have used in Java, and where?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: design-patterns-in-java

Give real examples, not a list: **Builder** (`StringBuilder`, `HttpRequest.newBuilder`), **Factory** (`List.of`, `Executors`), **Strategy** (`Comparator`, a pricing policy), **Observer** (listeners, `Flow`), **Decorator** (`BufferedReader` wrapping a reader), **Singleton** (managed by DI, or the holder idiom), **Template method** (`AbstractList`), **Adapter** (`Arrays.asList`), **Proxy** (Spring `@Transactional`), **Iterator** (`for-each`). Add the caution that patterns solve recurring problems; they are not goals.
