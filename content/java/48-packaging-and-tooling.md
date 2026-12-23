---
title: Packaging and Tooling - JAR Files, the Class Path and Runtime Images
description: Understand how Java code is compiled, packaged into JAR files and launched, how the class path and manifest work, the difference between ClassNotFoundException and NoClassDefFoundError, and what the JDK command-line tools are for.
difficulty: ADVANCED
estimatedTime: 75
order: 48
---

## Why this matters

You can write correct Java and still be stuck for hours because "it works in the IDE but not on the server": the wrong JDK version, a missing JAR on the class path, a `NoClassDefFoundError`, a JAR that will not start with `java -jar`. Build tools hide these details until the day something breaks, and then you need to know what the build tool does for you. This lesson walks through the plain JDK tools, so that Maven, Gradle and Spring Boot (next level) are no longer magic.

## Prerequisites

* [Setting Up Java and an IDE](lesson:setup-and-ide) and [Your First Java Program](lesson:first-program): `javac` and `java`.
* [Packages, Imports and Access Modifiers](lesson:packages-and-access): packages map to folders.
* [Modules and the Java Platform Module System](lesson:modules-and-jpms): module path versus class path.
* [Files and IO with NIO.2](lesson:files-io-and-nio2): the examples write temporary files.

## Concept: The pipeline

```text
Main.java ──javac──► Main.class ──jar──► app.jar ──java──► running program
 source               bytecode            archive            JVM
```

* **`javac`** compiles `.java` files into `.class` files, one per class, in folders that mirror the packages (`-d out` sets the output folder).
* **`jar`** packs classes (and resources such as properties files and images) into a **JAR**: an ordinary ZIP archive with a `META-INF/MANIFEST.MF` file.
* **`java`** starts the JVM. How you start it decides where classes are searched for.

## Concept: Four ways to launch

| Command | Meaning |
|---|---|
| `java Main.java` | **source-file mode**: compile in memory and run a single file (used in this course) |
| `java -cp out com.example.Main` | run a class from the **class path** |
| `java -jar app.jar` | run the `Main-Class` named in the JAR's manifest |
| `java -p mods -m app/com.example.Main` | run a **module** from the module path |

Arguments after the main class (or JAR) are passed to `main(String[] args)`.

## Concept: The class path

The **class path** is a list of directories and JARs where the JVM looks for classes, separated by `;` on Windows and `:` on Linux and macOS. It is given with `-cp` / `--class-path` or the `CLASSPATH` environment variable, and defaults to the current directory. Rules worth remembering:

* Directories contain **package folders** (`out/com/example/Main.class`), and JARs contain the same layout inside.
* **Order matters**: the first match wins. Two versions of one library on the class path give "JAR hell": unpredictable behaviour, `NoSuchMethodError`s.
* `lib/*` includes every JAR in `lib` (but not subfolders).
* With **`java -jar`, the `-cp` option and `CLASSPATH` are ignored**: dependencies must be listed in the manifest's `Class-Path` or be inside the JAR.

## Concept: The manifest

`META-INF/MANIFEST.MF` holds `Name: value` lines. The important ones:

| Attribute | Purpose |
|---|---|
| `Main-Class` | the class with `main`, for `java -jar` |
| `Class-Path` | space-separated JARs (relative URLs) to add to the class path |
| `Automatic-Module-Name` | stable module name when used on the module path |
| `Multi-Release: true` | the JAR may contain `META-INF/versions/N/` classes for newer JDKs |
| `Implementation-Version` | read by `Package.getImplementationVersion()` |

## Concept: Two errors that look alike

* **`ClassNotFoundException`** (a checked *Exception*): code asked **by name** for a class (`Class.forName("x.Y")`, a reflection or JDBC-driver lookup) and the class loader could not find it.
* **`NoClassDefFoundError`** (an *Error*): the class **was present when the code was compiled**, but cannot be found (or its static initialiser failed) at run time. Typical causes: a JAR missing from the class path, a dependency that was not packaged, or an exception in a `static` block (the first time you get `ExceptionInInitializerError`, later calls get `NoClassDefFoundError`).

## Concept: Fat JARs and runtime images

* A **fat (uber) JAR** bundles the application and all its dependencies into one file, so `java -jar app.jar` just works. Maven Shade and Gradle Shadow merge the classes; **Spring Boot** instead nests the dependency JARs inside the application JAR and uses its own launcher class loader.
* A **custom runtime image** (`jlink`) contains your modules and only the JDK modules you need; **`jpackage`** wraps an application and its runtime into a native installer (`.msi`, `.pkg`, `.deb`).
* **Containers**: most services ship as a Docker image containing a JRE and a JAR.

## Code examples

### Command-line arguments

```java title="What arrives in args" args="red green blue"
public class Main {
    public static void main(String[] args) {
        System.out.println("argument count: " + args.length);
        for (int i = 0; i < args.length; i++) {
            System.out.println(i + ": " + args[i]);
        }
        System.out.println("running on Java " + (Runtime.version().feature() >= 25 ? "25 or newer" : "older"));
    }
}
```
```output
argument count: 3
0: red
1: green
2: blue
running on Java 25 or newer
```
> Everything after the class name on the command line becomes an element of args: java Main red green blue. Arguments are separated by spaces (use quotes for an argument that contains spaces). Runtime.version() tells the program which JDK it is really running on, which is useful in diagnostics because the java on your PATH is often not the one you think.

### A JAR is just a ZIP with a manifest

```java title="Creating and reading a JAR in code"
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collections;
import java.util.jar.Attributes;
import java.util.jar.JarEntry;
import java.util.jar.JarFile;
import java.util.jar.JarOutputStream;
import java.util.jar.Manifest;

public class Main {
    public static void main(String[] args) throws IOException {
        Path jar = Files.createTempFile("demo", ".jar");

        Manifest manifest = new Manifest();
        manifest.getMainAttributes().put(Attributes.Name.MANIFEST_VERSION, "1.0");
        manifest.getMainAttributes().put(Attributes.Name.MAIN_CLASS, "com.example.Main");

        try (JarOutputStream out = new JarOutputStream(Files.newOutputStream(jar), manifest)) {
            out.putNextEntry(new JarEntry("com/example/Main.class"));
            out.write(new byte[] {(byte) 0xCA, (byte) 0xFE, (byte) 0xBA, (byte) 0xBE});
            out.closeEntry();
            out.putNextEntry(new JarEntry("readme.txt"));
            out.write("hi".getBytes(StandardCharsets.UTF_8));
            out.closeEntry();
        }

        try (JarFile file = new JarFile(jar.toFile())) {
            System.out.println(file.getManifest().getMainAttributes().getValue("Main-Class"));
            System.out.println(Collections.list(file.entries()).stream().map(JarEntry::getName).sorted().toList());
            System.out.println(new String(file.getInputStream(file.getEntry("readme.txt")).readAllBytes(), StandardCharsets.UTF_8));
        }
        Files.delete(jar);
    }
}
```
```output
com.example.Main
[META-INF/MANIFEST.MF, com/example/Main.class, readme.txt]
hi
```
> The jar tool does exactly this: a ZIP file whose entries follow the package layout, with the manifest as first entry. You can open any JAR with a ZIP program, and java.util.jar (or java.util.zip) reads and writes them. The four bytes CAFEBABE are the magic number at the start of every class file (the entry here is only a stand-in, not a real class).

### javac and java are libraries too

```java title="Compiling and loading code at run time"
import java.io.IOException;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.tools.JavaCompiler;
import javax.tools.ToolProvider;

public class Main {
    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("dyn");
        Path source = dir.resolve("Hello.java");
        Files.writeString(source, "public class Hello { public static String say() { return \"compiled at run time\"; } }");

        JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
        int status = compiler.run(null, null, null, source.toString());
        System.out.println("javac exit status: " + status);
        System.out.println("class file created: " + Files.exists(dir.resolve("Hello.class")));

        try (URLClassLoader loader = new URLClassLoader(new URL[] {dir.toUri().toURL()})) {
            Class<?> hello = loader.loadClass("Hello");
            System.out.println(hello.getMethod("say").invoke(null));
        }

        Files.delete(dir.resolve("Hello.java"));
        Files.delete(dir.resolve("Hello.class"));
        Files.delete(dir);
    }
}
```
```output
javac exit status: 0
class file created: true
compiled at run time
```
> The compiler is available as an API (the module jdk.compiler, which is why a JRE without it cannot do this), and a URLClassLoader loads the freshly compiled class from a directory, the same mechanism that application servers and IDEs use to load code. The same idea shows how the class path works: a loader searches a list of locations for package-shaped paths.

### ClassNotFoundException

```java title="Asking for a class that is not there"
public class Main {
    public static void main(String[] args) {
        try {
            Class.forName("com.example.missing.Driver");
        } catch (ClassNotFoundException e) {
            System.out.println("ClassNotFoundException: " + e.getMessage());
        }

        try {
            Class<?> type = Class.forName("java.util.ArrayList");
            System.out.println("found " + type.getName());
        } catch (ClassNotFoundException e) {
            System.out.println("unexpected");
        }
    }
}
```
```output
ClassNotFoundException: com.example.missing.Driver
found java.util.ArrayList
```
> This is the lookup-by-name case: the code compiled fine, because the name is only a string, and fails when it runs. The next transcript shows the other error.

## Real transcripts: building and running with the JDK tools

The commands below were run with JDK 25.0.5 on Windows (class-path separator `;`; on Linux and macOS use `:`). There are two directories: `lib` with a class `com.example.text.Shout` (`shout(String)` returns the text in upper case plus `!`), and `app` with a `Main` that prints `Shout.shout(args[0])`, or `HELLO!` without arguments.

```text
> javac -d build/lib lib/com/example/text/Shout.java
> jar --create --file shout.jar -C build/lib .
> jar tf shout.jar
META-INF/
META-INF/MANIFEST.MF
com/
com/example/
com/example/text/
com/example/text/Shout.class

> javac -cp shout.jar -d build/app app/com/example/cli/Main.java
> java -cp "build/app;shout.jar" com.example.cli.Main world
WORLD!
```

The compiler needs `shout.jar` on its class path to compile `Main`, and so does the JVM to run it. Forgetting the library at run time gives the classic error, and note that it is a **`NoClassDefFoundError`**, because `Main` was compiled successfully against `Shout`:

```text
> java -cp build/app com.example.cli.Main
Exception in thread "main" java.lang.NoClassDefFoundError: com/example/text/Shout
	at com.example.cli.Main.main(Main.java:7)
Caused by: java.lang.ClassNotFoundException: com.example.text.Shout
	at java.base/jdk.internal.loader.BuiltinClassLoader.loadClass(BuiltinClassLoader.java:580)
```

Now an executable JAR. The manifest names the entry point and the dependency:

```text
Main-Class: com.example.cli.Main
Class-Path: shout.jar
```
```text
> jar --create --file cli.jar --manifest manifest.txt -C build/app .
> java -jar cli.jar jars
JARS!
```

`Class-Path: shout.jar` is a path relative to the location of `cli.jar`, so the two JARs must stay in the same folder. If the dependency is not listed in the manifest, `java -jar` fails even when you add `-cp`, because **`-jar` ignores `-cp`**:

```text
> jar --create --file cli2.jar --main-class com.example.cli.Main -C build/app .
> java -cp "cli2.jar;shout.jar" -jar cli2.jar
Exception in thread "main" java.lang.NoClassDefFoundError: com/example/text/Shout
	at com.example.cli.Main.main(Main.java:7)
```

### jdeps: what does my JAR depend on?

```text
> jdeps -cp shout.jar cli.jar
cli.jar -> java.base
cli.jar -> shout.jar
   com.example.cli     -> com.example.text      shout.jar
   com.example.cli     -> java.io               java.base
   com.example.cli     -> java.lang             java.base

> jdeps --print-module-deps --ignore-missing-deps cli.jar
java.base
```

`jdeps` lists the packages and modules a JAR uses. The second form prints the JDK modules you need, the input for `jlink`.

### --release: compile for an older Java

```text
> javac --release 17 R.java        (R.java calls List.of(1).reversed(), added in Java 21)
R.java:1: error: cannot find symbol
public class R { ... java.util.List.of(1).reversed() ... }
                                                      ^
  symbol:   method reversed()
```

`--release N` compiles against the **API of Java N**, not only with its language level: using a newer library method is a compile error. This is the safe way to build for an older runtime. The older `-source`/`-target` flags do not check the API and allow a program that compiles but fails with `NoSuchMethodError` on the old JVM.

### jshell: an interactive scratchpad

```text
> jshell
|  Welcome to JShell -- Version 25.0.5.1
jshell> int x = 6 * 7;
x ==> 42
jshell> /exit
```

`jshell` (Java 9) evaluates snippets without a class or a `main`, which is handy for trying out an API or a regular expression.

## The JDK tool belt

| Tool | What it does |
|---|---|
| `javac` | compiler (also available as `javax.tools` API) |
| `java` | launcher: runs classes, JARs, modules, single source files |
| `jar` | create and inspect JARs |
| `javadoc` | generates HTML API documentation from `/** ... */` comments |
| `javap` | disassembler: `javap -c -p Foo.class` |
| `jshell` | read-eval-print loop |
| `jdeps` | dependency analyser |
| `jlink` / `jpackage` | custom runtime images / native installers |
| `jcmd`, `jstack`, `jmap`, `jstat` | inspect and diagnose running JVMs (threads, heap, GC) |
| `jfr`, `jconsole`, `jvisualvm` (separate) | profiling and monitoring |
| `keytool`, `jarsigner` | certificates and JAR signing |

## Common mistakes and gotchas

**Using the wrong `java`.** Several JDKs installed; `java -version` and `javac -version` differ, or `JAVA_HOME` points to an old one. Check both, and `Runtime.version()` at run time.

**Wrong class-path separator.** `;` on Windows, `:` on Linux and macOS. `File.pathSeparator` gives the right one in code.

**Forgetting the current directory on the class path.** `-cp lib.jar` replaces the default `.`; write `-cp ".;lib.jar"` if you also want classes in the current folder.

**Mixing up the package folders.** Running `java com.example.Main` from inside `com/example` fails; run it from the root folder (or point `-cp` at it).

**`-cp` together with `-jar`.** Ignored. Use the manifest `Class-Path`, or a fat JAR.

**A missing `Main-Class`.** "no main manifest attribute, in app.jar".

**Dependencies at compile time but not at run time.** `NoClassDefFoundError`; Maven's `provided` scope and Gradle's `compileOnly` are made for this, and also cause it.

**Two versions of one library.** Unpredictable method resolution and `NoSuchMethodError`; inspect the dependency tree (`mvn dependency:tree`, `gradle dependencies`).

**Class file version mismatch.** `UnsupportedClassVersionError: ... has been compiled by a more recent version of the Java Runtime`: compile with `--release` matching the target JVM.

**Treating class names and file names as unrelated.** A `public` class must live in a file with the same name; the package must match the folder.

**Shipping source `.java` or test classes in production JARs**, or secrets in resources.

**Relying on the IDE's hidden build.** If you cannot build and run from the command line (or CI), the project is not reproducible.

## Under the hood

**The launcher.** `java` is a small native program that loads the JVM library (`jvm.dll` / `libjvm.so`), parses the options, creates the JVM, loads the main class through the application class loader and calls `main` on a new thread. In source-file mode it first compiles the file in memory with the compiler API and uses a special in-memory class loader, which explains why a single-file program's class loader is not the usual "app" loader.

**Class lookup on the class path.** The application loader (`jdk.internal.loader.ClassLoaders$AppClassLoader`) turns `com.example.text.Shout` into `com/example/text/Shout.class` and asks each class-path entry in order: a directory is checked with a file lookup, a JAR through its ZIP central directory (an index of all entries, so no scanning). The first match wins, and the result is cached.

**The JAR format.** A ZIP file: local entry headers with (usually deflate-compressed) data, then a **central directory** listing all entries. The `jar` tool writes `META-INF/MANIFEST.MF` first. Signed JARs add `META-INF/*.SF` and signature block files with digests of every entry. **Multi-release JARs** store alternative class versions under `META-INF/versions/N/`, and the JVM chooses the highest version it supports.

**`Class-Path` in the manifest** is resolved relative to the JAR's own location, as space-separated URLs; it is not the same as the `-cp` option and cannot use wildcards or absolute Windows paths easily.

**Spring Boot's layout.** The executable JAR has a `BOOT-INF/classes` (your code) and `BOOT-INF/lib` (dependency JARs stored uncompressed), and its manifest's `Main-Class` is a launcher (`JarLauncher`) that builds a class loader reading nested JARs, then calls your `Start-Class`. A plain `java -jar` can run it, because the standard loader never sees the nested JARs.

**Build tools do this for you.** Maven (`mvn package`) and Gradle (`gradle build`) compile with `javac`, run the tests, build the JAR (with manifest entries from configuration) and, via plugins, assemble fat JARs, Docker images or `jlink` images. They download dependencies from repositories (Maven Central) into a local cache and compute the class path for each step, including the transitive dependencies.

**Versions and releases.** A new feature release comes every six months (Java 21 and 25 are long-term-support releases); `java -version` shows the vendor build, such as Temurin, Oracle JDK, Amazon Corretto or Microsoft Build of OpenJDK, which differ in support and packaging, not in the language.

## Best practices

* **Build with a build tool** (Maven or Gradle), commit the wrapper (`mvnw`, `gradlew`) and make builds reproducible from the command line and CI.
* Use **`--release`** (the build tool's equivalent) to target the Java version you deploy.
* Keep **one JDK version per project** (and pin it with the toolchain feature of the build tool, `.sdkmanrc` or a Docker image).
* Prefer **fat JARs or Docker images** for services; **modular libraries with `Automatic-Module-Name`** for shared code.
* **Never put a dependency on the class path twice**; inspect the dependency tree and exclude duplicates.
* Treat **`NoClassDefFoundError`** as a packaging question and **`ClassNotFoundException`** as a name or lookup question.
* Use **`jdeps`**, `jlink` and `jpackage` for lean runtimes and native installers.
* **Sign** or **checksum** released artifacts, and store build outputs outside the source tree.
* Print **version information** (`Implementation-Version`, git commit) at start-up; it is priceless in bug reports.
* Practice the **raw `javac`/`jar`/`java`** flow once for each new project type, so that you understand what the tool does.

## Practice

**Exercise 1.** Which command starts a program whose classes are in the folder `out` and whose main class is `shop.App`? Write it for Windows and for Linux, with an extra library `lib/money.jar`.

:::solution
Windows: `java -cp "out;lib/money.jar" shop.App`. Linux or macOS: `java -cp "out:lib/money.jar" shop.App`. The separator is the only difference; `shop.App` is the fully qualified class name (not a file path), and the folders in `out` must mirror the packages (`out/shop/App.class`).
:::

**Exercise 2.** A teammate sends `app.jar`; running `java -jar app.jar` prints `no main manifest attribute, in app.jar`. What is wrong and how do you fix it when building with the `jar` tool?

:::solution
The manifest has no `Main-Class` attribute, so `java -jar` does not know which class to start. Create the JAR with `jar --create --file app.jar --main-class com.example.Main -C build/classes .` (or with a manifest file containing `Main-Class: com.example.Main`). In Maven this is the `maven-jar-plugin` configuration `mainClass`; in Gradle the `jar { manifest { attributes 'Main-Class': ... } }` block.
:::

**Exercise 3.** Write a program that prints each argument on its own line, upper-cased, and prints `no arguments` if there are none. Run it with the arguments `a b`.

:::solution
```java args="a b"
public class Main {
    public static void main(String[] args) {
        if (args.length == 0) {
            System.out.println("no arguments");
            return;
        }
        for (String arg : args) {
            System.out.println(arg.toUpperCase());
        }
    }
}
```
```output
A
B
```
:::

**Exercise 4.** Using `java.util.jar`, create a temporary JAR with two entries, `a.txt` (content `one`) and `b/c.txt` (content `two`), and print the entry names in sorted order, excluding the manifest.

:::solution
```java
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collections;
import java.util.jar.JarEntry;
import java.util.jar.JarFile;
import java.util.jar.JarOutputStream;

public class Main {
    public static void main(String[] args) throws IOException {
        Path jar = Files.createTempFile("ex4", ".jar");

        try (JarOutputStream out = new JarOutputStream(Files.newOutputStream(jar))) {
            out.putNextEntry(new JarEntry("a.txt"));
            out.write("one".getBytes(StandardCharsets.UTF_8));
            out.closeEntry();
            out.putNextEntry(new JarEntry("b/c.txt"));
            out.write("two".getBytes(StandardCharsets.UTF_8));
            out.closeEntry();
        }

        try (JarFile file = new JarFile(jar.toFile())) {
            System.out.println(Collections.list(file.entries()).stream()
                    .map(JarEntry::getName)
                    .filter(name -> !name.startsWith("META-INF"))
                    .sorted()
                    .toList());
        }
        Files.delete(jar);
    }
}
```
```output
[a.txt, b/c.txt]
```
Without a manifest argument the stream writes no manifest entry at all; the filter would be needed if it did.
:::

**Exercise 5.** Decide for each message whether it is a `ClassNotFoundException` or a `NoClassDefFoundError`, and name the likely fix: (a) `Class.forName("org.postgresql.Driver")` fails. (b) The program compiled, but at start-up `java.lang.NoClassDefFoundError: org/slf4j/LoggerFactory` appears.

:::solution
(a) `ClassNotFoundException`: the class was looked up by name at run time. The PostgreSQL driver JAR is not on the class path (add the dependency, make sure it is packaged), or the name is misspelled. (b) `NoClassDefFoundError`: slf4j was available at compile time but is missing at run time. Add the library to the run-time class path (for example a dependency with `provided` or `compileOnly` scope that should be `runtime` or `implementation`), or include it in the fat JAR.
:::

**Mini-challenge: a build script.** Write the exact commands (as a shell script in your head or on paper) to build and run a project with the sources in `src` (package `demo`, main class `demo.Main`), producing the classes in `out` and an executable JAR `demo.jar` that you start with `java -jar demo.jar`. The program has no dependencies.

:::hint
`javac -d out $(find src -name "*.java")`, then `jar --create --file demo.jar --main-class demo.Main -C out .`, then `java -jar demo.jar`.
:::

:::solution
```text
javac --release 25 -d out $(find src -name "*.java")
jar --create --file demo.jar --main-class demo.Main -C out .
java -jar demo.jar
```
`--release 25` pins the language level and API. `-d out` mirrors the packages under `out`, `-C out .` tells `jar` to change into `out` and add everything below it so that the entries start with `demo/` and not with `out/`, and `--main-class` writes the `Main-Class` manifest line. With dependencies you would add `-cp lib/*` to `javac` and a `Class-Path` manifest entry (or build a fat JAR) for `java -jar`.
:::

## Quick quiz

**1.** What is a JAR file?

:::answer
A ZIP archive of class files and resources, laid out in package folders, with a `META-INF/MANIFEST.MF` that carries metadata such as `Main-Class` and `Class-Path`.
:::

**2.** What does `java -jar app.jar` ignore?

:::answer
The `-cp`/`--class-path` option and the `CLASSPATH` environment variable. The class path comes from the JAR itself and its manifest `Class-Path`.
:::

**3.** What is the difference between `ClassNotFoundException` and `NoClassDefFoundError`?

:::answer
`ClassNotFoundException` is a checked exception thrown when code loads a class by name (such as `Class.forName`) and it is not found. `NoClassDefFoundError` is an error thrown when a class that existed at compile time cannot be found (or failed to initialise) at run time, usually because of a missing dependency on the run-time class path.
:::

**4.** Why use `javac --release 17` instead of `-source 17 -target 17`?

:::answer
`--release` also restricts the API to what Java 17 offers, so a call to a method added in a later version is a compile error. The older flags would let it compile and fail only at run time on the old JVM.
:::

**5.** What is a fat JAR?

:::answer
A single JAR that contains the application and all of its dependencies (merged, or nested as in Spring Boot), so that it can be started with `java -jar` and no separate class path.
:::

## Interview corner

* Explain what happens from `javac Main.java` to the program output. (Common.) *Bytecode, class loader, verification, interpretation and JIT.*
* What is the class path? What problems does it cause? (Common.) *Order, duplicates, "JAR hell", no encapsulation; modules as the answer.*
* `ClassNotFoundException` versus `NoClassDefFoundError`. (Very common.) *Lookup by name versus missing at run time after compilation; initialisation failures.*
* What is in a JAR manifest? How do you make a JAR executable? *`Main-Class`, `Class-Path`.*
* What is a fat JAR, and how does Spring Boot's differ? (Mid.) *Shading versus nested JARs and a launcher.*
* How would you reduce the size of a Docker image for a Java service? (Senior.) *`jlink` runtime, a slim base image, layered JARs, class-data sharing.*
* What do `jcmd`, `jstack`, `jmap` and `jdeps` do? *Diagnostic and analysis tools.*
* How do you make sure a library built with a newer JDK still runs on an older one? *`--release`, multi-release JARs, testing on the old JDK.*
* Maven versus Gradle. (Common, see the build tools lesson.) *Declarative XML versus a Groovy/Kotlin DSL; both manage dependencies, lifecycle and plugins.*

## Summary

* `javac` turns sources into class files, `jar` packs them into a ZIP-based **JAR** with a manifest, and `java` runs source files, classes (`-cp`), JARs (`-jar`) or modules (`-p -m`).
* The **class path** lists directories and JARs searched in order; separators differ by platform; `-jar` ignores `-cp`, so executable JARs rely on `Main-Class` and `Class-Path`.
* `ClassNotFoundException` means a lookup by name failed; `NoClassDefFoundError` means a compiled-against class is missing at run time.
* `--release` targets an older Java safely; `jdeps`, `jlink` and `jpackage` analyse dependencies and build small runtimes and installers; `jshell`, `javap`, `jcmd` and friends help with exploration and diagnosis.
* Build tools (Maven, Gradle) automate this pipeline and dependency management; understanding the plain tools makes their errors readable.

Next: [Networking and the HTTP Client](lesson:networking-and-http-client).

## References

* [JDK 25 Tool Specifications](https://docs.oracle.com/en/java/javase/25/docs/specs/man/index.html) (`java`, `javac`, `jar`, `jdeps`, `jlink`, `jpackage`, `jshell`)
* [JAR File Specification](https://docs.oracle.com/en/java/javase/25/docs/specs/jar/jar.html)
* [Oracle Java tutorial: Packaging Programs in JAR Files](https://docs.oracle.com/javase/tutorial/deployment/jar/index.html)
* [Java SE 25 API: `java.util.jar`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/jar/package-summary.html) and [`javax.tools`](https://docs.oracle.com/en/java/javase/25/docs/api/java.compiler/javax/tools/package-summary.html)
* [JEP 330: Launch Single-File Source-Code Programs](https://openjdk.org/jeps/330) and [JEP 247: Compile for Older Platform Versions](https://openjdk.org/jeps/247)
