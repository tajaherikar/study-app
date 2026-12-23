---
title: Packages, Imports and Access Modifiers
description: Organise code into packages, import what you need, compile and run multi-package programs, and use the four access levels to decide what each class exposes.
difficulty: BEGINNER
estimatedTime: 50
order: 12
---

## Why this matters

A real Java project has hundreds or thousands of classes. Packages keep them organised and prevent name clashes, and access modifiers decide which parts of your code other people may depend on. Both are the foundation of good design: expose a little, hide the rest, and you can change the hidden part later without breaking anyone.

## Prerequisites

* [Classes and Objects](lesson:classes-and-objects): `private`, `public` and the idea of encapsulation.
* [Setting Up Java and an IDE](lesson:setup-and-ide): the class path and the `java` and `javac` commands.

## Concept: Packages

A **package** is a named group of related classes and interfaces, like a folder for code. The name appears on the first line of the file:

```text
package com.example.shop;
```

Packages do three jobs:

1. **Organisation**: `java.util` holds collections, `java.io` holds input and output.
2. **Name-clash prevention**: two companies can each have a class called `Customer`, as `com.acme.Customer` and `org.example.Customer`. The full name, including the package, is the **fully qualified name**.
3. **Access control**: code in the same package gets extra access to each other (below).

**Naming convention:** all lower case, and a reversed domain name for uniqueness: `com.example.shop.orders`. Package names mirror the folder layout on disk: the class `com.example.shop.Item` lives in `com/example/shop/Item.java`.

A file with no `package` line belongs to the **unnamed (default) package**. That is fine for tiny experiments, such as most examples in this course, but classes in the default package cannot be imported from named packages. Real code always uses named packages.

## Concept: Imports

To use a class from another package, either write its fully qualified name every time (`java.util.List<String> names`) or **import** it once at the top, below the `package` line:

```text
import java.util.List;          // one class
import java.util.*;             // every class in java.util (not its sub-packages)
import static java.lang.Math.*; // static members, usable without the class name
```

Rules:

* `java.lang` (which holds `String`, `System`, `Math`, `Integer`, ...) is imported automatically.
* Classes in the **same package** need no import.
* `import java.util.*;` does **not** import `java.util.concurrent`. Sub-packages are separate packages, with no special relationship.
* An import is only a **naming convenience for the compiler**. It does not load anything, and it does not make the program bigger.
* If two imported classes have the same simple name (`java.util.Date` and `java.sql.Date`), import one and write the other's full name.
* A **static import** brings in static methods and fields, so you can write `sqrt(2)` instead of `Math.sqrt(2)`. Use it sparingly: it hides where a name comes from.

## Concept: The four access levels

Access modifiers control who can use a class or a member (field, method, constructor).

| Modifier | Same class | Same package | Subclass in another package | Everywhere |
|---|---|---|---|---|
| `private` | yes | no | no | no |
| (none): **package-private** | yes | yes | no | no |
| `protected` | yes | yes | yes (through inheritance) | no |
| `public` | yes | yes | yes | yes |

Details worth knowing:

* A **top-level class** can only be `public` or package-private. A file can contain at most one `public` top-level class, and its name must match the file name.
* The **default is not "public"**. Leaving the modifier out gives package-private, the access that classes in the same package share, which makes it a useful way to hide helper classes inside a package.
* `protected` is for subclasses (see the inheritance lesson). A subclass in another package may use a protected member of **its own** inherited type, but not through an unrelated reference.
* Prefer the **narrowest** level that works: start `private`, widen only when you must.

## Code examples

### A class in a package

```java title="package, getName and getPackageName"
package demo;

public class Main {
    public static void main(String[] args) {
        System.out.println(Main.class.getName());
        System.out.println(Main.class.getPackageName());
        System.out.println(String.class.getName());
        System.out.println(java.util.List.class.getPackageName());
    }
}
```
```output
demo.Main
demo
java.lang.String
java.util
```
> The class's real name includes the package: demo.Main. To run it from a compiled folder you write java -cp out demo.Main, with the fully qualified name and dots, never slashes or .class.

### Imports, wildcards and a name clash

```java title="Import one class, qualify the other"
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>();        // imported
        names.add("Ada");
        java.util.Map<String, Integer> ages = new java.util.HashMap<>();   // fully qualified, no import
        ages.put("Ada", 36);

        Date utilDate = new Date(0L);                  // java.util.Date, imported
        java.sql.Date sqlDate = new java.sql.Date(0L); // same simple name, so the full name is needed
        System.out.println(names + " " + ages);
        System.out.println(utilDate.getClass().getName());
        System.out.println(sqlDate.getClass().getName());
    }
}
```
```output
[Ada] {Ada=36}
java.util.Date
java.sql.Date
```
> Two classes named Date live in different packages. Only one can be imported by its short name; the other is written in full. The simple name alone never identifies a class.

### Static imports

```java title="import static"
import static java.lang.Math.PI;
import static java.lang.Math.pow;
import static java.lang.Math.sqrt;

public class Main {
    public static void main(String[] args) {
        double radius = 2;
        System.out.println(PI * pow(radius, 2));
        System.out.println(sqrt(144));
    }
}
```
```output
12.566370614359172
12.0
```
> Static imports shorten math-heavy code. Without them you would write Math.PI * Math.pow(radius, 2). Avoid wildcard static imports in production code, because readers can no longer see where a name comes from.

### Access levels at work (one package)

```java title="private blocks even a neighbour class"
class Account {
    private int pin = 1234;            // only Account may touch this
    int balance = 100;                 // package-private: classes in this package may
    public String owner = "Ada";       // everyone may
    protected String note = "vip";     // this package and subclasses

    boolean checkPin(int guess) {
        return guess == pin;
    }
}

public class Main {
    public static void main(String[] args) {
        Account account = new Account();
        System.out.println(account.owner + " " + account.balance + " " + account.note);
        System.out.println(account.checkPin(1234));
        // System.out.println(account.pin);   // error: pin has private access in Account
    }
}
```
```output
Ada 100 vip
true
```
> Main and Account are in the same (default) package, so Main can read balance and note. The private pin can only be used through the checkPin method. Uncommenting the last line gives: error: pin has private access in Account.

### Compiling and running several packages

A small project:

```text
my-shop/
  src/
    shop/Item.java        package shop;   public class Item { ... }
    shop/Hidden.java      package shop;   class Hidden { }          (package-private)
    app/Main.java         package app;    import shop.Item;  public class Main { ... }
```

```text
javac -d out src/shop/*.java src/app/Main.java     compile everything; -d out puts class files in out/<package>/
java -cp out app.Main                              run: the class path is out; the class is app.Main
```

`-d out` creates `out/shop/Item.class` and `out/app/Main.class`, mirroring the package names. `-cp` (class path) tells the JVM where the package roots are. An IDE, Maven or Gradle does all this for you.

### What access errors look like

If `app.Main` tries to use things in package `shop` that it should not, the compiler reports (messages from a real compile):

```text
app/Main.java:9: error: code is not public in Item; cannot be accessed from outside package
app/Main.java:10: error: price has protected access in Item
app/Main.java:11: error: secret has private access in Item
app/Main.java:12: error: restock() has protected access in Item
app/Main.java:13: error: Hidden is not public in shop; cannot be accessed from outside package
app/Main.java:14: error: cannot find symbol          <- List used without importing java.util.List
```

Here `code` and `audit()` were package-private, `price` and `restock()` protected, `secret` private, and `Hidden` a package-private class. Only the `public` member `name` could be used from `app`.

## Common mistakes and gotchas

**A package declaration that does not match the folder.** `package shop;` in a file under `src/store/` compiles with `javac` alone, but IDEs and build tools complain, and the class then cannot be found at run time.

**Running with the wrong name.** `java Main` fails with `Could not find or load main class Main` when the class is `app.Main`. Use `java -cp out app.Main`, run from the folder that contains the package root.

**Forgetting the import.** `List<String>` without `import java.util.List;` gives `cannot find symbol`. Most IDEs offer to add the import for you.

**Believing `import java.util.*;` includes sub-packages.** It does not: `java.util.concurrent.*` must be imported separately.

**Wildcard imports hiding a clash.** `import java.util.*; import java.sql.*;` makes `Date` ambiguous (`reference to Date is ambiguous`). Import the one you mean explicitly.

**Leaving everything in the default package.** It works for experiments, but you cannot import such classes from a named package, and tools expect real packages.

**Making members `public` "to make it compile".** That turns a private detail into a promise you must keep forever. Find the smaller access level that solves the problem.

**Putting two public top-level classes in one file.** Not allowed: `class X is public, should be declared in a file named X.java`.

**Misunderstanding `protected`.** It is not "visible to subclasses only": it also opens the member to the whole package.

**Package names with capital letters or hyphens.** Convention is lower case only. Hyphens are illegal in identifiers.

## Under the hood

**A package is just a name prefix.** The compiler writes the class file to a path that mirrors the package, and records the class's full name (`shop/Item`) inside the file. There is no actual hierarchy: `java.util` and `java.util.concurrent` have no special access to each other, and the dots only look like nesting.

**Imports vanish at compile time.** After compilation, every class reference in the bytecode is a fully qualified name. An import does not load a class, and unused imports have no run-time effect. This is also why `import` is nothing like C's `#include`.

**The class path.** At run time, the JVM's **class loader** finds a class by its full name: `shop.Item` becomes the path `shop/Item.class`, searched in each folder or JAR on the class path. A missing entry gives `ClassNotFoundException` or `NoClassDefFoundError`.

**Access is enforced twice.** The compiler checks access when you build, and the JVM checks it again when classes are linked (it throws `IllegalAccessError` if class files that were compiled against each other have since changed incompatibly). At run time, a **runtime package** is defined by the package name **and the class loader**, so two classes with the same package name loaded by different loaders do not get package-private access to each other.

**Modules.** Since Java 9 the **module system** (JPMS) adds a layer above packages: a `module-info.java` file declares which packages a module exports. A package that is not exported is invisible to other modules, even for `public` classes. The JDK itself is split into modules (`java.base`, `java.sql`, and so on). A later lesson covers modules.

## Best practices

* Use real packages from the start, with the reversed-domain naming convention and folders that match.
* Group classes **by feature or responsibility** (`orders`, `payments`) rather than by kind (`models`, `utils`) when a project grows.
* Make classes package-private unless other packages need them; make members as narrow as possible. That keeps your public surface small.
* Import classes by name; avoid wildcard imports in shared code unless your team's style allows them.
* Avoid `import static` except for constants, test assertions and very common helpers.
* Never depend on another library's classes in an `internal` or `impl` package, even if they are public.
* Let the IDE organise imports automatically (remove unused ones, sort the rest).
* Keep one top-level class per file, with the file named after it.

## Practice

**Exercise 1.** The class `com.acme.billing.Invoice` is in a file. Write the `package` line, the folder path (relative to the source root) where the file must be, and the exact command to run its `main` method from the compiled folder `out`.

:::answer
```text
package com.acme.billing;
```

The file is `com/acme/billing/Invoice.java`, and the compiled class lives at `out/com/acme/billing/Invoice.class`. Run it with `java -cp out com.acme.billing.Invoice`.
:::

**Exercise 2.** In package `shop`, the class `Item` has members `public name`, `protected price`, package-private `code` and `private secret`. For each place below, say which members it can use: (a) another class in `shop`; (b) a subclass of `Item` in package `app`; (c) an unrelated class in `app`; (d) `Item` itself.

:::answer
* (a) same package: `name`, `price`, `code` (not `secret`)
* (b) subclass in another package: `name`, and `price` through the subclass's own inheritance (not `code`, not `secret`)
* (c) unrelated class in `app`: `name` only
* (d) the class itself: all four
:::

**Exercise 3.** Compute the area of a circle of radius 3 and the hypotenuse of a right triangle with sides 3 and 4, using static imports of `Math` members only.

:::hint
`PI`, `pow` and `sqrt`; or `hypot` for the hypotenuse.
:::

:::solution
```java
import static java.lang.Math.PI;
import static java.lang.Math.hypot;
import static java.lang.Math.pow;

public class Main {
    public static void main(String[] args) {
        System.out.println(PI * pow(3, 2));
        System.out.println(hypot(3, 4));
    }
}
```
```output
28.274333882308138
5.0
```
:::

**Exercise 4.** A file contains `import java.util.*; import java.sql.*;` and the code `Date d = new Date(0L);`. The compiler says the reference is ambiguous. Show two ways to fix it.

:::solution
```java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Date a = new Date(0L);                         // java.util.Date, from the wildcard import
        java.sql.Date b = new java.sql.Date(0L);       // fully qualified name for the other one
        System.out.println(a.getClass().getName() + " " + b.getClass().getName());
    }
}
```
```output
java.util.Date java.sql.Date
```
The two fixes are: (1) import the one you want by its exact name, `import java.util.Date;`, which takes priority over wildcard imports; (2) keep a wildcard but write `java.sql.Date` in full for the other one. Do not wildcard-import both packages when names overlap.
:::

**Exercise 5.** A class `Helper` is only used by other classes inside the package `report`. Which access level should it have, and what is the benefit?

:::answer
Package-private (no modifier). Classes outside `report` cannot see or use it, so you can rename, change or delete it later without breaking anyone else. A public class is a promise to the whole world.
:::

**Mini-challenge: design a layout.** A small library application has classes `Book`, `Member`, `Loan`, `LibraryService` and `Main`. Propose a package structure (with names), say which classes should be `public`, which could be package-private, and write the compile and run commands for it. There is no single right answer, but you must be able to defend your access choices.

:::solution
One sensible answer:

```text
src/
  com/example/library/model/Book.java        public  (used by other packages)
  com/example/library/model/Member.java      public
  com/example/library/model/Loan.java        public
  com/example/library/service/LibraryService.java   public (the entry point of the service layer)
  com/example/library/service/LoanValidator.java    package-private (only LibraryService uses it)
  com/example/library/app/Main.java          public (has main)
```

```text
javac -d out $(find src -name "*.java")
java -cp out com.example.library.app.Main
```

The three data classes are public because the service and app packages use them. The helper `LoanValidator` is an implementation detail of `service`, so it is package-private. In an IDE or build tool you would not write the `javac` command by hand.
:::

## Quick quiz

**1.** What is the fully qualified name of a class `Item` declared with `package com.example.shop;`?

:::answer
`com.example.shop.Item`.
:::

**2.** What access does a member have if you write no modifier?

:::answer
Package-private: visible to all classes in the same package, and nowhere else. It is not public.
:::

**3.** Does `import java.util.*;` let you use `java.util.concurrent.ConcurrentHashMap` by its simple name?

:::answer
No. The wildcard imports only the classes directly in `java.util`, not those in its sub-packages. Import `java.util.concurrent.ConcurrentHashMap` (or the `concurrent` package) separately.
:::

**4.** What does an import cost at run time?

:::answer
Nothing. It is only a naming convenience used by the compiler; the bytecode always contains fully qualified names, and an import does not load a class.
:::

**5.** A subclass is in a different package from its parent. Which of the parent's members can it use?

:::answer
`public` and `protected` members (the latter through inheritance). Not package-private members and not private ones.
:::

## Interview corner

* What are the access modifiers in Java, and what does each allow? (Fresher, very common.) *Draw the table, and mention that package-private is the default.*
* What is the difference between `protected` and package-private? *`protected` additionally allows subclasses in other packages.*
* What is the difference between an import and `#include`? *Compile-time naming only; no code is copied.*
* What is a classpath? What happens with `ClassNotFoundException`? *How the JVM finds classes.*
* What is the default package, and why should you avoid it? *No import possible from named packages.*
* Can a top-level class be `private` or `protected`? *No.*
* Can you have two public classes in one file? *No.*
* What is a static import, and when is it useful? *Constants and test helpers; avoid overuse.*

## Summary

* A package is a namespace that mirrors the folder layout; use reversed-domain lower-case names.
* `import` is a compile-time shortcut for the full class name, with `java.lang` and the same package imported automatically. Wildcards do not include sub-packages.
* The four access levels, from narrow to wide: `private`, package-private (no modifier), `protected`, `public`.
* A top-level class is public or package-private; one public class per file.
* Compile with `javac -d out ...` and run with `java -cp out package.Class`.
* Give each member the narrowest access that works.

Next: [Inheritance](lesson:inheritance).

## References

* [Java Language Specification, SE 25: Packages and Modules (chapter 7)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-7.html)
* [JLS SE 25: Access control (section 6.6)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-6.html#jls-6.6)
* [Oracle Java tutorial: Packages](https://docs.oracle.com/javase/tutorial/java/package/index.html)
* [Oracle Java tutorial: Controlling access to members of a class](https://docs.oracle.com/javase/tutorial/java/javaOO/accesscontrol.html)
* [JDK 25 documentation: the `javac` command (`-d`, `-cp`)](https://docs.oracle.com/en/java/javase/25/docs/specs/man/javac.html)
