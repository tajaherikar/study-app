---
title: Modules and the Java Platform Module System
description: Understand modules, module-info.java, requires and exports, strong encapsulation, services, the unnamed and automatic modules, and how to inspect modules and build a trimmed runtime with jlink.
difficulty: ADVANCED
estimatedTime: 90
order: 47
---

## Why this matters

Until Java 8 a program was a pile of JARs on the **class path**: any public class in any JAR could be used by any other, there was no way to say "this package is internal", missing JARs were discovered only when a `ClassNotFoundException` struck at run time, and the JDK itself was one huge `rt.jar`. Java 9 (2017) introduced the **Java Platform Module System** (JPMS, project Jigsaw): code is grouped into **modules** that state what they need and what they offer. The JDK is itself split into about seventy modules, which explains messages such as `InaccessibleObjectException: module java.base does not "opens java.lang"` and why `--add-opens` flags appear in many start-up scripts. Even if your application stays on the class path, as many do, you must understand modules to upgrade the JDK, to read library documentation, to build small runtime images, and to answer "what is JPMS?" in an interview.

## Prerequisites

* [Packages, Imports and Access Modifiers](lesson:packages-and-access): modules are the level above packages.
* [The JVM: Architecture, Class Loading and Memory](lesson:jvm-architecture-and-memory): class loaders and the class path.
* [Reflection and Annotations](lesson:reflection-and-annotations): `setAccessible` and strong encapsulation.
* [Design Patterns in Java](lesson:design-patterns-in-java): services are a form of dependency inversion.

## Concept: What a module is

A **module** is a named, self-describing group of packages (plus resources) with a **module descriptor**, the file `module-info.java` in the root of the source tree (compiled to `module-info.class`). The descriptor declares:

```text
module com.example.shop {
    requires java.sql;                          // I need this module
    requires transitive com.example.api;        // ... and my users need it too
    requires static lombok;                     // needed at compile time only

    exports com.example.shop.api;               // these packages are public API
    exports com.example.shop.spi to com.example.plugins;      // qualified export: only for specific modules
    opens com.example.shop.model to com.fasterxml.jackson.databind;   // allow deep reflection (private members)

    uses com.example.shop.spi.PaymentProvider;                   // I consume this service
    provides com.example.shop.spi.PaymentProvider with com.example.shop.pay.CardProvider;  // I supply one
}
```

| Directive | Meaning |
|---|---|
| `requires m` | module `m` must be present, and this module **reads** it |
| `requires transitive m` | anyone who reads this module also reads `m` (use for types that appear in your public API) |
| `requires static m` | needed to compile, optional at run time |
| `exports p` | the `public` types of package `p` are accessible to other modules |
| `exports p to m1, m2` | same, but only for the named modules |
| `opens p` / `opens p to m` | allows run-time **reflection** (including private members) on package `p` |
| `open module m { ... }` | opens all packages (convenient for frameworks, weakens encapsulation) |
| `uses s` / `provides s with impl` | service consumption and supply, resolved by `ServiceLoader` |

The module `java.base` (`Object`, `String`, collections, ...) is required by every module implicitly.

## Concept: Two big promises

1. **Reliable configuration.** At start-up the JVM builds a **module graph** from the root module. If a required module is missing, or two modules contain the same package, it **fails immediately and clearly** instead of crashing later with `NoClassDefFoundError`.
2. **Strong encapsulation.** `public` no longer means "visible to everyone". A public class is accessible from another module only if its package is **exported** to it (and the other module **requires** the module). Non-exported packages are invisible to the compiler *and* to reflection, even `setAccessible(true)`. This is what keeps JDK internals (`sun.misc`, `jdk.internal.*`) private.

There are therefore two separate questions: **readability** (does module A *read* module B, because of `requires`?) and **accessibility** (is the package exported by B to A?). Both must be true.

## Concept: Module path, class path, unnamed and automatic modules

* On the **module path** (`--module-path`, `-p`), each JAR or directory is treated as a module.
* On the **class path** (`-cp`), everything is lumped together into the **unnamed module**, which can read every module and exports all of its packages, exactly the old behaviour. That is why existing applications keep working on new JDKs.
* A plain (non-modular) JAR placed on the module path becomes an **automatic module**: its name comes from the `Automatic-Module-Name` manifest entry (or from the file name), it exports every package and reads every module. Automatic modules are the bridge for migration.
* The JDK's own modules can be listed with `java --list-modules`, and described with `java --describe-module java.sql`.

## Concept: Services

A module can use another's behaviour without depending on its implementation: the consumer declares `uses Service`, the provider declares `provides Service with Impl`, and the consumer asks `ServiceLoader.load(Service.class)`. The module system finds the providers on the module path, **resolving them automatically** (service binding). JDBC drivers, logging back ends and `FileSystemProvider`s work this way.

## Code examples

### Am I in a named module?

```java title="The unnamed module and java.base"
public class Main {
    public static void main(String[] args) {
        Module mine = Main.class.getModule();
        Module base = String.class.getModule();

        System.out.println("my module is named: " + mine.isNamed());
        System.out.println("String lives in: " + base.getName());
        System.out.println("java.base is named: " + base.isNamed());
        System.out.println("my module reads java.base: " + mine.canRead(base));
        System.out.println("java.base reads my module: " + base.canRead(mine));
    }
}
```
```output
my module is named: false
String lives in: java.base
java.base is named: true
my module reads java.base: true
java.base reads my module: false
```
> Code started from the class path (or the single-file launcher used for these lessons) lives in the unnamed module of its class loader. It reads all modules, but named modules like java.base do not read the unnamed module, so the JDK can never depend on your code.

### Strong encapsulation of the JDK

```java title="Exported and non-exported packages"
public class Main {
    public static void main(String[] args) {
        Module base = String.class.getModule();
        Module mine = Main.class.getModule();

        System.out.println("java.lang exported: " + base.isExported("java.lang"));
        System.out.println("jdk.internal.misc exported: " + base.isExported("jdk.internal.misc"));
        System.out.println("jdk.internal.misc exported to me: " + base.isExported("jdk.internal.misc", mine));
        System.out.println("java.lang open for reflection: " + base.isOpen("java.lang"));
    }
}
```
```output
java.lang exported: true
jdk.internal.misc exported: false
jdk.internal.misc exported to me: false
java.lang open for reflection: false
```
> The public API (java.lang) is exported, so you can call its public members. Internal packages exist, but nobody outside java.base may use them: code that tries gets a compile error, or an IllegalAccessError at run time. Also notice that java.lang is exported but not open, so reflection cannot reach its private fields, which is the cause of the InaccessibleObjectException from the reflection lesson. The command-line flags --add-exports and --add-opens exist as an escape hatch for old libraries.

### Reading module descriptors

```java title="The module graph of the JDK"
import java.lang.module.ModuleDescriptor;
import java.lang.module.ModuleDescriptor.Requires;
import java.lang.module.ModuleFinder;

public class Main {
    public static void main(String[] args) {
        ModuleDescriptor sql = ModuleFinder.ofSystem().find("java.sql").orElseThrow().descriptor();

        System.out.println("requires: " + sql.requires().stream().map(Requires::name).sorted().toList());
        System.out.println("requires transitive: " + sql.requires().stream()
                .filter(r -> r.modifiers().contains(Requires.Modifier.TRANSITIVE))
                .map(Requires::name).sorted().toList());
        System.out.println("uses: " + sql.uses());

        ModuleDescriptor base = String.class.getModule().getDescriptor();
        System.out.println("java.util exported: " + base.exports().stream()
                .anyMatch(e -> e.source().equals("java.util") && !e.isQualified()));
        System.out.println("system modules found: " + (ModuleFinder.ofSystem().findAll().size() > 50));
    }
}
```
```output
requires: [java.base, java.logging, java.transaction.xa, java.xml]
requires transitive: [java.logging, java.transaction.xa, java.xml]
uses: [java.sql.Driver]
java.util exported: true
system modules found: true
```
> java.sql requires three modules transitively, because their types (java.util.logging.Logger, javax.xml.transform.Source, javax.transaction.xa.Xid) appear in the signatures of its public API: anyone who reads java.sql therefore reads them too, and does not have to add requires lines for them. The uses entry shows that java.sql consumes java.sql.Driver services, which JDBC driver modules provide. The same API (ModuleFinder, ModuleDescriptor) can read your own modules.

### The boot layer

```java title="What modules did the JVM resolve?"
public class Main {
    public static void main(String[] args) {
        ModuleLayer boot = ModuleLayer.boot();

        System.out.println("java.base resolved: " + boot.findModule("java.base").isPresent());
        System.out.println("java.sql resolved: " + boot.findModule("java.sql").isPresent());
        System.out.println("no such module: " + boot.findModule("com.example.nothing").isPresent());
        System.out.println("more than 10 modules: " + (boot.modules().size() > 10));
    }
}
```
```output
java.base resolved: true
java.sql resolved: true
no such module: false
more than 10 modules: true
```
> A ModuleLayer is the result of module resolution: the set of modules that make up the running program. The boot layer is created at start-up from the root module(s). Frameworks (application servers, plug-in systems, IDEs) create further layers at run time to load and unload parts of an application.

## A complete modular project

The remaining examples are command-line transcripts from a real run with JDK 25.0.5 (Temurin on Windows), because a modular program needs several directories, not one source file. The project has three modules:

```text
src/
  greeting.api/    module-info.java            exports the interface Greeter
                   com/example/greeting/api/Greeter.java
  greeting.impl/   module-info.java            provides Greeter with PoliteGreeter
                   com/example/greeting/impl/PoliteGreeter.java
                   com/example/greeting/internal/Formatter.java      (NOT exported)
  app/             module-info.java            requires greeting.api; uses Greeter
                   com/example/app/Main.java
```

The three descriptors:

```text
module greeting.api {
    exports com.example.greeting.api;
}

module greeting.impl {
    requires greeting.api;
    provides com.example.greeting.api.Greeter with com.example.greeting.impl.PoliteGreeter;
}

module app {
    requires greeting.api;
    uses com.example.greeting.api.Greeter;
}
```

`app` never mentions `greeting.impl`: it depends only on the API and finds an implementation through the `ServiceLoader`:

```text
public class Main {
    public static void main(String[] args) {
        Module module = Main.class.getModule();
        System.out.println("module: " + module.getName() + ", named: " + module.isNamed());
        for (Greeter greeter : ServiceLoader.load(Greeter.class)) {
            System.out.println(greeter.getClass().getName() + " -> " + greeter.greet("Ada"));
        }
    }
}
```

### Compile and run

```text
> javac -d out --module-source-path src $(find src -name "*.java")
> java --module-path out -m app/com.example.app.Main
module: app, named: true
com.example.greeting.impl.PoliteGreeter -> Good day, Ada.
```

`--module-source-path` compiles all modules together, producing `out/greeting.api`, `out/greeting.impl` and `out/app`. `-m module/mainclass` starts the program. Notice that `greeting.impl` was not mentioned on the command line: because `app` declares `uses Greeter`, the module system **binds** the provider found on the module path and adds `greeting.impl` to the module graph by itself.

### Describing modules

```text
> java --module-path out --describe-module greeting.impl
greeting.impl file:///.../out/greeting.impl/
requires java.base mandated
requires greeting.api
provides com.example.greeting.api.Greeter with com.example.greeting.impl.PoliteGreeter
contains com.example.greeting.impl
contains com.example.greeting.internal
```

`contains` lists packages that are inside the module but **neither exported nor opened**: they are the hidden implementation.

### Strong encapsulation at compile time

If `app` tries to use the internal package `com.example.greeting.internal.Formatter` (even though `Formatter` is a public class) the compiler refuses:

```text
Main.java:3: error: package com.example.greeting.internal is not visible
import com.example.greeting.internal.Formatter;
                           ^
  (package com.example.greeting.internal is declared in module greeting.impl, which does not export it)
```

And if a module uses a package whose module it forgot to `require` (readability), the message is different:

```text
Main.java:3: error: package com.example.greeting.api is not visible
import com.example.greeting.api.Greeter;
                           ^
  (package com.example.greeting.api is declared in module greeting.api, but module app does not read it)
```

### Reliable configuration at start-up

Starting `app` with a module path that lacks one of its dependencies fails **immediately**, not halfway through the program:

```text
> java --module-path out/app -m app/com.example.app.Main
Error occurred during initialization of boot layer
java.lang.module.FindException: Module greeting.api not found, required by app
```

### Packaging a module and a trimmed runtime

```text
> jar --create --file app.jar -C out/app .
> jar --describe-module --file app.jar
app jar:file:///.../app.jar!/module-info.class
requires greeting.api
requires java.base mandated
uses com.example.greeting.api.Greeter
contains com.example.app

> jlink --module-path out --add-modules app,greeting.impl --output rt --strip-debug --no-header-files --no-man-pages
> rt/bin/java --list-modules
app
greeting.api
greeting.impl
java.base@25.0.5.1
> rt/bin/java -m app/com.example.app.Main
module: app, named: true
com.example.greeting.impl.PoliteGreeter -> Good day, Ada.
```

**`jlink`** assembles a **custom runtime image** containing only the modules your application needs, here `java.base` and our three modules: about 46 MB, compared with several hundred MB for a full JDK, and it starts with no JDK installed on the target machine. (With JDK builds that ship a `jmods` folder, you add it to `--module-path`. This Temurin build has none, and `jlink` used the runtime image directly.) The tool `jdeps` finds which JDK modules your code needs: `jdeps --print-module-deps app.jar`.

## Common mistakes and gotchas

**Thinking `public` is enough.** A public class in a non-exported package is invisible to other modules.

**Confusing `requires` and `exports`.** `requires` is about what I read; `exports` is about what I offer. Both sides of a dependency are needed.

**Forgetting `requires transitive`** for types that appear in your API (the user of your module gets "package is not visible" errors for the types in your method signatures).

**Cyclic dependencies.** Modules cannot require each other (compile-time error); extract an interface module or merge.

**Split packages.** The same package in two modules is forbidden ("module X reads package p from both Y and Z"); the class path tolerated it. A frequent migration obstacle.

**Reflection-based frameworks failing with `InaccessibleObjectException`.** Add `opens package to framework.module` (or `open module`), or `--add-opens` as a stop-gap.

**`ClassNotFoundException` for `ServiceLoader` providers** because the `provides` clause or the `uses` clause is missing, or because `META-INF/services` is used on the module path (module path needs `module-info`, class path needs `META-INF/services`).

**Putting everything on the module path at once during migration.** Migrate gradually: first run on the class path, then move leaves to the module path as automatic modules.

**Relying on automatic module names derived from file names.** `guava-33.jar` yields an unstable name; libraries should declare `Automatic-Module-Name`, and you should prefer real module descriptors.

**Believing modules are a security boundary.** They are encapsulation and configuration tools; they do not sandbox code.

**Different behaviour between class path and module path.** The same code may behave differently (unnamed module, strong encapsulation); test in both modes if you support both.

**Using modules where they add nothing.** Many applications (including Spring Boot fat JARs) run well on the class path; JPMS pays off for libraries, platforms, large systems and small runtime images.

## Under the hood

**Resolution.** At start the JVM takes the **root modules** (the module given with `-m`, or all system modules plus the unnamed module when using the class path), then **resolves** transitively: it finds each `requires` among the observable modules (system, module path, upgrade path), adds **service providers** for `uses` clauses, and verifies that the graph has no cycles, no missing modules and no packages in two modules that can read each other. The result is a `Configuration`, from which the boot `ModuleLayer` is built, defining one class loader (or the built-in ones) for each module.

**Packages map to modules.** Each package belongs to exactly one module in a layer, so the loader can go straight to the right module (no linear class-path search), which also speeds up class loading.

**Access check order.** The JVM checks, on every cross-class access to a type (link time, and `Method.invoke` for reflection): (1) is the class public (or in the same package/nest), (2) does the accessing module read the target module, (3) does the target module export (or open, for non-public members via reflection) the package to the accessor. All three must hold.

**The classes themselves are unchanged.** Modularity is enforced by the loader and by `module-info.class`; the bytecode of ordinary classes is identical. The descriptor attribute lists `requires`, `exports`, `opens`, `uses`, `provides`, a list of packages, and a main class.

**The JDK is modular.** `java --list-modules` shows about seventy modules (`java.base`, `java.sql`, `java.desktop`, `java.net.http`, `jdk.compiler`, ...). `java.base` is the root of the graph: it requires nothing, and everything requires it. Application code that wants only part of the JDK pulls fewer modules into the runtime image.

**Multi-release JARs** (Java 9) contain `META-INF/versions/N/` directories, so a library can ship different class versions for different JDKs, and modular JARs can use the same mechanism for their `module-info.class`.

**Class path mode.** With no module information the JVM still builds the boot layer from the JDK's modules, and puts the class path into the unnamed module of the application loader, which reads every module and opens/exports all packages. Only the JDK's internals stay closed (since Java 16/17 by default, with `--add-opens` as the escape).

## Best practices

* Keep your application on the **class path** unless modules give you something concrete; do not adopt JPMS for its own sake.
* For **libraries**, at least add an **`Automatic-Module-Name`** to the manifest, or a real `module-info.java`, so that others can use you on the module path.
* **Export as little as possible**: public API packages only; keep implementation packages hidden (name them `internal` or `impl`).
* Use **`requires transitive`** for types in your public signatures.
* Prefer **services** (`uses`/`provides`) to a hard dependency on implementations.
* **`open`** only the packages that frameworks need (`opens ... to specific.module`) rather than the whole module.
* Use **`jdeps`** to find dependencies and to detect use of internal APIs, before upgrading the JDK.
* Use **`jlink`** for small, self-contained runtime images (containers, desktop apps), and `jpackage` for installers.
* Avoid **split packages**; one package, one module.
* Resolve `--add-opens` flags at their source (upgrade or replace the library) instead of growing the list of flags.

## Practice

**Exercise 1.** Write the `module-info.java` for a module `inventory` that (a) uses `java.sql`, (b) exports the package `com.acme.inventory.api`, (c) hides `com.acme.inventory.db`, and (d) lets the module `org.hibernate.orm.core` reflect on `com.acme.inventory.model`.

:::solution
```text
module inventory {
    requires java.sql;

    exports com.acme.inventory.api;
    opens com.acme.inventory.model to org.hibernate.orm.core;
}
```
The package `com.acme.inventory.db` is not mentioned, so it is inaccessible from other modules (neither exported nor opened). `opens ... to` allows deep reflection only for the named module.
:::

**Exercise 2.** A library module `shop.core` has a public method `public Money total()`, where `Money` is a class from the module `money.api`. The users of `shop.core` get "package is not visible" errors for `Money`. What is missing in `module-info.java` of `shop.core`, and why?

:::solution
It should say `requires transitive money.api;` instead of (or in addition to) a plain `requires money.api;`. A normal `requires` only gives `shop.core` itself the right to read `money.api`. Because `Money` appears in the public API of `shop.core`, its users must read `money.api` as well, and `requires transitive` grants that automatically.
:::

**Exercise 3.** Complete the program so that it prints whether the module of `java.util.List` is named `java.base` and whether the package `java.util` is exported to everybody.

:::solution
```java
public class Main {
    public static void main(String[] args) {
        Module module = java.util.List.class.getModule();
        System.out.println(module.getName().equals("java.base"));
        System.out.println(module.isExported("java.util"));
    }
}
```
```output
true
true
```
`isExported(String)` without a module argument asks whether the package is exported unconditionally.
:::

**Exercise 4.** List the system modules whose name starts with `java.` and contains `sql`, in alphabetical order, using `ModuleFinder.ofSystem()`.

:::solution
```java
import java.lang.module.ModuleFinder;
import java.lang.module.ModuleReference;

public class Main {
    public static void main(String[] args) {
        System.out.println(ModuleFinder.ofSystem().findAll().stream()
                .map(ModuleReference::descriptor)
                .map(descriptor -> descriptor.name())
                .filter(name -> name.startsWith("java.") && name.contains("sql"))
                .sorted()
                .toList());
    }
}
```
```output
[java.sql, java.sql.rowset]
```
`ModuleFinder.ofSystem()` finds the modules in the runtime image, and each `ModuleReference` exposes its `ModuleDescriptor`.
:::

**Exercise 5.** Your application fails at start-up with `java.lang.reflect.InaccessibleObjectException: Unable to make field private final byte[] java.lang.String.value accessible: module java.base does not "opens java.lang" to unnamed module`. Name two ways to deal with it and say which one is better.

:::solution
(1) Start the JVM with `--add-opens java.base/java.lang=ALL-UNNAMED`, which opens the package to code on the class path: a quick workaround that keeps an unsupported hack alive. (2) Fix the cause: find which library reflects on JDK internals (the stack trace shows it) and upgrade it to a version that uses the supported APIs, or replace it. Option 2 is better, because internal fields and classes change between JDK versions, so reliance on them breaks again on the next upgrade.
:::

**Mini-challenge: design a modular plug-in system.** On paper: an application `editor` should support spell-checkers supplied by separate modules, without `editor` knowing them in advance. Write the three `module-info.java` files (the API module `editor.spi` with the interface `SpellChecker`, the application module `editor`, and one plug-in `spell.english`), and the line of code in `editor` that finds all plug-ins.

:::hint
Use `exports` in the SPI, `uses` in the application, `provides ... with` in the plug-in, and `ServiceLoader.load(SpellChecker.class)`.
:::

:::solution
```text
module editor.spi {
    exports com.example.editor.spi;                 // contains the interface SpellChecker
}

module editor {
    requires editor.spi;
    uses com.example.editor.spi.SpellChecker;
}

module spell.english {
    requires editor.spi;
    provides com.example.editor.spi.SpellChecker with com.example.spell.english.EnglishChecker;
}
```

In `editor`:

```java no-run
List<SpellChecker> checkers = ServiceLoader.load(SpellChecker.class)
        .stream()
        .map(ServiceLoader.Provider::get)
        .toList();
```
The editor depends only on the SPI, so plug-ins can be added by putting another module on the module path, with no change to the editor. Neither the plug-in's implementation package nor the editor's internals need to be exported, since the interface is the contract. This is the same mechanism JDBC drivers and logging back ends use.
:::

## Quick quiz

**1.** What does a module's `exports` clause do, and how is it different from `requires`?

:::answer
`exports` makes the public types of a package accessible to other modules; it is about what this module offers. `requires` declares that this module needs another module and reads it. For code in module A to use a class of module B, A must require B and B must export the package.
:::

**2.** What are the two main benefits of the module system?

:::answer
Reliable configuration (missing or conflicting modules are detected at start-up) and strong encapsulation (non-exported packages cannot be used by other modules, not even with reflection), plus the ability to build smaller runtime images.
:::

**3.** What is the unnamed module?

:::answer
The module that contains everything loaded from the class path. It reads all modules and exports and opens all its packages, which keeps old class-path applications working.
:::

**4.** What is an automatic module?

:::answer
A plain JAR placed on the module path. It gets a module name (from `Automatic-Module-Name` or the file name), exports all its packages and reads all modules, so it can serve as a stepping stone when migrating to modules.
:::

**5.** What does `jlink` do?

:::answer
It builds a custom, minimal Java runtime image that contains only the modules an application needs (found with `jdeps`), so the application can be distributed and run without a full JDK installation.
:::

## Interview corner

* What is JPMS and why was it introduced? (Common.) *Reliable configuration, strong encapsulation, a modular JDK, smaller images; the end of "JAR hell" and of reliance on `sun.misc`.*
* `exports` versus `opens` versus `requires` (and `transitive`). (Common.) *Compile-time access, reflective access, dependencies.*
* What is the difference between the class path and the module path? (Common.) *Unnamed module versus named modules.*
* What are automatic and unnamed modules? How do you migrate a big application? (Senior.) *Bottom-up or top-down, `jdeps`, automatic modules.*
* Why do I see `InaccessibleObjectException` after upgrading Java, and what are `--add-opens` and `--add-exports`? (Very common in practice.) *Strong encapsulation of JDK internals.*
* How do services work with `ServiceLoader`? *`uses`, `provides`, service binding.*
* What is `jlink`, and what are `jdeps` and `jpackage`? (Mid to senior.) *Custom runtime images, dependency analysis, installers.*
* What is a split package? *The same package in two modules; not allowed.*
* Do you use JPMS in your projects? Why or why not? (Honest answers are fine.) *Libraries and runtime images versus Spring Boot fat JARs on the class path.*

## Summary

* A **module** groups packages and declares in **`module-info.java`** what it `requires` and what it `exports` (and `opens` for reflection, `uses`/`provides` for services).
* The module system gives **reliable configuration** and **strong encapsulation**: `public` is accessible across modules only for exported packages of modules that are read.
* Code on the **class path** lives in the **unnamed module** and behaves as before; plain JARs on the **module path** are **automatic modules** that ease migration.
* The JDK itself is modular (`java.base` and about seventy others), which is why internal APIs are closed and `--add-opens` exists.
* **Services** decouple consumers from implementations; **`jdeps`**, **`jlink`** and **`jpackage`** analyse dependencies and build small runtimes and installers.
* Adopt modules for libraries, platforms and small runtime images; ordinary applications can stay on the class path.

Next: [Packaging and Tooling: JAR Files, the Class Path and Runtime Images](lesson:packaging-and-tooling).

## References

* [JEP 261: Module System](https://openjdk.org/jeps/261) and [JEP 396](https://openjdk.org/jeps/396) / [JEP 403](https://openjdk.org/jeps/403) (strong encapsulation of JDK internals)
* [Oracle: The State of the Module System](https://openjdk.org/projects/jigsaw/spec/sotms/)
* [Java SE 25 API: `java.lang.module`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/module/package-summary.html) and [`Module`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Module.html)
* [JDK 25 tools: `jlink`, `jdeps`, `jar`](https://docs.oracle.com/en/java/javase/25/docs/specs/man/jlink.html)
* [Oracle Java tutorial: Modules](https://dev.java/learn/modules/)
