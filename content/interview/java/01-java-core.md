---
category: Java Core
---

## What is the difference between the JDK, the JRE and the JVM?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: jvm-architecture-and-memory

The **JVM** (Java Virtual Machine) runs compiled bytecode: it loads classes, verifies them, interprets and JIT-compiles them, and manages memory. The **JRE** was the JVM plus the standard class library, i.e. what you need to *run* a program. The **JDK** is the JRE plus the development tools (`javac`, `jar`, `jshell`, `jlink`, debuggers). Since Java 11 Oracle and OpenJDK no longer ship a separate JRE download; you install a JDK (or build a trimmed runtime with `jlink`).

### Tips
Add the one-line pipeline: source `.java` → `javac` → bytecode `.class` → JVM → machine code. That is "write once, run anywhere".

### Follow-ups
What does the JIT compiler do? What is bytecode?

## What is the difference between `==` and `equals()`?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: object-class

`==` compares **primitive values**, and for objects compares **references** (are these the same object?). `equals()` compares **logical equality** as defined by the class. `Object.equals` is the same as `==`, so classes such as `String`, the wrappers, `List` and records override it. Always use `equals` (or `Objects.equals`, which is null-safe) to compare objects by content.

### Follow-ups
Why can `"a" == "a"` be true while `new String("a") == "a"` is false? (String pool.)

## Why is `String` immutable, and what does that give you?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: strings-and-text

Once created, a `String` never changes; operations return new strings. Benefits: **safe sharing** between threads without locks, a **cached hash code** (so strings are fast and reliable `HashMap` keys), the **string pool** can reuse literals, and **security** (a file name or class name checked once cannot be altered afterwards).

### Tips
The cost is that repeated concatenation in a loop creates many temporary objects; mention `StringBuilder`.

## What is the difference between `String`, `StringBuilder` and `StringBuffer`?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: strings-and-text

`String` is immutable. `StringBuilder` is a mutable character buffer, not thread-safe, and the right choice for building text in a loop. `StringBuffer` is the older, synchronised version of `StringBuilder`; it is rarely needed because shared mutable buffers are usually a design smell. Concatenating a few values with `+` is fine, the compiler optimises it.

## Is Java pass-by-value or pass-by-reference?
level: BEGINNER
frequency: VERY_COMMON
kind: TRICK
lesson: classes-and-objects

Always **pass-by-value**. For primitives the value is copied. For objects the value that is copied is the **reference**, so the method can change the object the caller sees (`list.add(x)`), but re-assigning the parameter (`list = new ArrayList<>()`) only changes the method's local copy of the reference, never the caller's variable.

### Tips
Interviewers want exactly that distinction; draw the two arrows if you have a whiteboard.

## What is the contract between `equals()` and `hashCode()`?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: object-class

If two objects are `equals`, they **must** return the same `hashCode()`. The reverse is not required (collisions are allowed). `equals` must be reflexive, symmetric, transitive, consistent and return false for `null`. If you override one, override the other, and base both on the same fields. Hash-based collections (`HashMap`, `HashSet`) first use the hash code to find the bucket and then `equals` to find the key, so a violation makes entries "disappear". Records generate both correctly; avoid mutable fields in them when the object is used as a key.

### Follow-ups
What happens if you mutate a key after putting it in a `HashMap`?

## What is the difference between an abstract class and an interface?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: abstract-classes-and-interfaces

A class can extend **one** abstract class but implement **many** interfaces. An abstract class can have state (instance fields), constructors and any access modifiers; an interface has no instance state (only constants), and its methods are public. Since Java 8 interfaces can have `default` and `static` methods, since Java 9 `private` ones, so the line is blurrier. Use an **interface** for a capability or contract that unrelated classes can share, an **abstract class** when subclasses share state and partial implementation ("is-a" with common code).

## What is the difference between method overloading and overriding?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: polymorphism

**Overloading**: same name, different parameter lists in the same class; chosen by the **compiler** from the static types of the arguments (compile-time polymorphism). **Overriding**: a subclass provides its own implementation of an inherited method with the same signature; chosen at **run time** from the actual object type (dynamic dispatch). Use `@Override` so that the compiler checks you really override. Static, private and final methods cannot be overridden.

## What is the difference between `final`, `finally` and `finalize`?
level: BEGINNER
frequency: COMMON
kind: TRICK
lesson: exceptions

`final` is a modifier: a final variable is assigned once, a final method cannot be overridden, a final class cannot be extended. `finally` is a block after `try`/`catch` that runs whether or not an exception occurred (prefer try-with-resources for closing). `finalize()` was a method called by the garbage collector before reclaiming an object; it is **deprecated for removal** (unreliable, slow, a security risk). Use try-with-resources or `Cleaner` instead.

## What is the difference between checked and unchecked exceptions?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: exceptions

Checked exceptions (subclasses of `Exception` except `RuntimeException`) must be caught or declared with `throws`; the compiler enforces it. They model recoverable conditions outside the programmer's control (`IOException`). Unchecked exceptions (`RuntimeException` and `Error`) need not be declared; they usually signal programming errors (`NullPointerException`, `IllegalArgumentException`). Modern guidance: use unchecked exceptions for programming errors, checked ones sparingly where the caller can really recover, never swallow an exception silently, and keep the cause when wrapping.

### Follow-ups
Can `finally` override a `return`? What is try-with-resources and suppressed exceptions?

## Why does `Integer a = 127, b = 127; a == b` give true but 128 gives false?
level: INTERMEDIATE
frequency: COMMON
kind: TRICK
lesson: wrapper-classes-and-autoboxing

Autoboxing uses `Integer.valueOf`, which returns **cached** objects for values from -128 to 127, so both variables point to the same object. Outside that range new objects are created, and `==` compares references, so it is false. The lesson: compare wrappers with `equals`, never `==`. Also beware of unboxing a `null` wrapper (a `NullPointerException`) and of boxing in hot loops (allocation cost).

## How do you create an immutable class in Java?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: encapsulation-and-immutability

Make the class `final` (or all constructors private), make all fields `private final`, provide no setters, set everything in the constructor, and **defensively copy** mutable inputs and outputs (a `Date`, array or `List` passed in or returned). The simplest modern way is a **record**, with a compact constructor to validate and copy collections with `List.copyOf`. Benefits: thread safety, safe sharing, safe use as map keys.

## What are records and when should you use them?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: records

A record (Java 16) is a concise, immutable data carrier: the compiler generates the private final fields, the canonical constructor, accessors (`name()`), `equals`, `hashCode` and `toString`. Use it for DTOs, value objects, map keys and results. A record cannot extend a class, is implicitly final, and its components are shallowly immutable (a `List` component can still change unless copied). They work with pattern matching and deconstruction patterns.

## What is the difference between `throw` and `throws`?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: exceptions

`throw` is a statement that actually throws one exception object (`throw new IllegalStateException("...")`). `throws` is part of a method signature that **declares** which checked exceptions the method may let escape, so callers know to handle them.
