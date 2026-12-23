---
title: Setting Up Java and an IDE
description: Choose and install a JDK, check that the tools work, set up an editor or IDE, and fix the most common setup problems.
difficulty: BEGINNER
estimatedTime: 40
order: 2
---

## Why this matters

Most beginners who give up in the first week are not stuck on Java. They are stuck on `'javac' is not recognized` or a wrong version. A short, careful setup now saves hours later.

## Prerequisites

* [What Is Programming?](lesson:what-is-programming)

## Concept: Which Java should I install?

Java is defined by an open specification, and several companies build and ship the same software from the OpenJDK source code. These are called **distributions**. Eclipse Temurin (from the Adoptium project), Oracle JDK, Amazon Corretto, Microsoft Build of OpenJDK and Azul Zulu are all valid choices, and for learning they behave the same. This course uses **Eclipse Temurin**.

**Versions.** A new Java version is released every six months (March and September). Most are supported for only six months. Every two years one is designated **LTS** (long-term support) and receives updates for years. The LTS versions are 8, 11, 17, 21 and **25** (September 2025). Oracle's roadmap lists Java 29 as the next one, planned for September 2027. Companies mostly run LTS versions, so:

* Learn on **Java 25**, the current LTS. This course marks features that need an older cutoff (for example "Java 14+").
* Expect to meet Java 8, 11, 17 and 21 at work. Newer code compiles to newer bytecode, so an older JVM cannot run it.

Install the **JDK**, not just a JRE. You need `javac`, the compiler.

## Concept: Installing

Use your platform's package manager if you have one, or the installer from adoptium.net.

```text
Windows:  winget install EclipseAdoptium.Temurin.25.JDK
macOS:    brew install --cask temurin@25
Linux:    add the Adoptium package repository (see adoptium.net/installation/linux), then
          install the package temurin-25-jdk with apt, dnf or zypper
```

Close and reopen your terminal afterwards, because a terminal only reads the system settings when it starts.

**Check the installation.** Both commands must work, and both must report 25:

```text
java -version
javac -version
```

You will see output similar to the following. The exact build numbers and date differ:

```text
openjdk version "25.0.x" 2026-xx-xx LTS
OpenJDK Runtime Environment Temurin-25.0.x+x (build 25.0.x+x-LTS)
OpenJDK 64-Bit Server VM Temurin-25.0.x+x (build 25.0.x+x-LTS, mixed mode, sharing)

javac 25.0.x
```

## Concept: PATH and JAVA_HOME

Two settings explain most setup trouble.

* **PATH** is the list of folders the terminal searches when you type a command. For `java` and `javac` to work, the JDK's `bin` folder must be on it. The official installers and package managers do this for you.
* **JAVA_HOME** is a variable that points to the JDK's install folder (the one that contains `bin`). Build tools such as Maven and Gradle, and some IDEs, read it to find the JDK.

You can have several JDKs installed. The one whose `bin` folder comes first on `PATH` is the one `java` runs. When `java -version` and `javac -version` disagree, two JDKs are fighting over `PATH`.

## Concept: Choosing an editor or IDE

An **IDE** (integrated development environment) combines an editor, the compiler, a debugger and tools for managing projects. You can write Java in any text editor, but an IDE underlines errors as you type, completes names, and runs and debugs with one click.

* **IntelliJ IDEA** (JetBrains). The most widely used Java IDE. Since version 2025.3, JetBrains ships one unified product instead of separate Community and Ultimate editions: core Java features are free, and extra professional features need a subscription.
* **Visual Studio Code** with the "Extension Pack for Java". Lighter, and a good choice if you already use VS Code.
* **Eclipse IDE**. Free and open source, long established in enterprises.

Choose one and stay with it while learning. The concepts are identical in all of them.

## Concept: What an IDE does for you

The first things to learn in any IDE:

* **Project**: a folder the IDE manages, with your source files, usually in a folder called `src`. Create a **new Java project**, choose JDK 25, and add a class called `Main`.
* **Run**: a button or shortcut that compiles and runs the class that has `main`. The output appears in a panel at the bottom.
* **Error underlining and quick fixes**: red underlines show compile errors before you run. A light-bulb or "quick fix" action can often fix them. Read the explanation before accepting.
* **Formatting**: a shortcut that tidies the indentation of your code.
* **Debugger**: you click in the margin to set a **breakpoint**, run in debug mode, and the program pauses there. You can then look at variable values and step line by line. This is the best tool for understanding why a program does what it does. A later lesson covers it.

An IDE that has built your project has compiled it into class files in an output folder (often `out` or `target`). It uses the same `javac` and `java` commands you will use by hand.

## Code examples

### Checking the Java version from code

```java title="Which Java am I running?"
public class Main {
    public static void main(String[] args) {
        System.out.println(System.getProperty("java.specification.version"));
        System.out.println(Runtime.version().feature() >= 21);
    }
}
```
```output
25
true
```
> The first line shows the Java version that runs the program. If your IDE shows a different number, it is using a different JDK from the one on your command line. The second line asks whether the running version is 21 or newer.

### The same program, three ways to run it

```text
1. Terminal:   javac Main.java        then   java Main
2. One step:   java Main.java
3. IDE:        press Run (the green triangle) next to main
```

All three do the same work. The IDE builds on the same tools underneath, which is why a program that runs in the IDE but not in the terminal almost always means "different JDK" or "different folder".

### A first project layout

```text
my-first-java/
  src/
    Main.java        <- public class Main, with main(String[] args)
```

Class files go to a separate folder (the IDE chooses it), so that your source folder stays clean.

## Common mistakes and gotchas

**`'java' is not recognized as an internal or external command`** (Windows) or `command not found` (macOS, Linux). The JDK's `bin` folder is not on `PATH`, or the terminal was opened before installing. Reopen the terminal. If it still fails, fix `PATH`.

**`java` works but `javac` is not found.** You installed a JRE (runtime only), or `PATH` points to a runtime folder. Install the JDK.

**`java -version` and `javac -version` show different versions.** Two JDKs are installed. Put the one you want first on `PATH`, and set `JAVA_HOME` to it.

**`UnsupportedClassVersionError`.** You compiled with a newer JDK and ran with an older one, for example class files compiled by Java 25 on a machine running Java 17. Run with a JVM at least as new as the compiler, or compile with `javac --release 17` to target an older version.

**Spaces in `JAVA_HOME`**, or pointing it at the `bin` folder instead of its parent. It must be the folder that *contains* `bin`.

**IDE says "SDK not configured" or "No JDK found".** Open the project settings and select the installed JDK 25 explicitly.

**IDE project uses an older language level.** If `var` or the switch expression is underlined as an error in an IDE, the project's language level is too low. Set it to 25.

**Running from a different folder.** `java Main` must be run in the folder that contains `Main.class` (or with `-cp` pointing there).

**Installing every tool at once.** Start with the JDK and one editor. Build tools and frameworks come later.

## Under the hood

**What `java` does when you type it.** The `java` command is the **launcher**: it finds a JVM, starts it, loads the class you named from the **class path** (the list of folders and JAR files where classes are searched, `.` by default), and calls its `main` method.

**JAR files.** A **JAR** (Java archive) is a zip file of class files and resources. Libraries are distributed as JARs, and you can run one with `java -jar app.jar`.

**Why many JDKs can live together.** A JDK is a self-contained folder. Nothing global is modified except `PATH` and, optionally, `JAVA_HOME`. Tools such as SDKMAN (macOS, Linux) and IDE settings let each project use its own JDK, which is how teams work on projects that need different versions.

**Why version numbers look odd.** Java 8 was written `1.8` in `java -version`, and from Java 9 onwards the first number is the version (25.0.1 for update 1 of Java 25).

## Best practices

* Install the **current LTS** JDK for learning, and a second JDK only when a project needs it.
* Set `JAVA_HOME`, and check `java -version` and `javac -version` agree.
* Learn the command-line commands first (`javac`, `java`), and then use an IDE. You will understand what the IDE does for you.
* Keep one folder per project, with sources in `src`.
* Learn three IDE skills early: run, debug (breakpoints) and the quick-fix list.
* Keep your JDK updated: LTS versions receive security updates every quarter.
* Download tools only from their official sites or package managers.

## Practice

**Exercise 1.** Install JDK 25 and run `java -version` and `javac -version`. Write down both outputs. Do they agree?

:::hint
If they differ, run `where java` and `where javac` (Windows) or `which -a java javac` (macOS, Linux) to see which installs are found first.
:::

**Exercise 2.** Create `Main.java` that prints your name, compile it with `javac`, run it with `java Main`, and then delete `Main.class` and run it again with `java Main.java`. What is different?

:::solution
```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Ada Lovelace");
    }
}
```
```output
Ada Lovelace
```
After deleting `Main.class`, `java Main` fails with `Could not find or load main class Main`, but `java Main.java` works, because it compiles the source in memory.
:::

**Exercise 3.** In your IDE, create a new project, set a breakpoint on the `println` line of the program above, and run it in debug mode. Which window shows the program's variables?

:::answer
The debugger's variables view (called "Variables" in IntelliJ IDEA and VS Code, and "Variables" in Eclipse's Debug perspective). This program has only the `args` parameter, so you will see it there; later you will watch your own variables change.
:::

**Exercise 4.** Break your setup on purpose, then fix it: temporarily rename `Main.java` to `Hello.java` and compile it. Read the error message.

:::solution
`javac Hello.java` fails with `class Main is public, should be declared in a file named Main.java`. Rename the file back, or rename the class to `Hello`.
:::

**Mini-challenge.** Write a program that prints the Java version it runs on and a message that says whether it is running on an LTS version (8, 11, 17, 21 or 25). Hint: `Runtime.version().feature()` returns the number.

:::solution
```java
public class Main {
    public static void main(String[] args) {
        int version = Runtime.version().feature();
        boolean lts = version == 8 || version == 11 || version == 17 || version == 21 || version == 25;
        System.out.println("Java " + version + (lts ? " (LTS)" : " (not LTS)"));
    }
}
```
```output
Java 25 (LTS)
```
:::

## Quick quiz

**1.** What is the difference between a JDK and a JRE?

:::answer
The JRE is what you need to run Java programs. The JDK contains that, plus developer tools such as the `javac` compiler. To write programs you need the JDK.
:::

**2.** `java -version` says 17, `javac -version` says 25. What has probably happened?

:::answer
Two JDKs are installed, and `PATH` finds a different one for each command. Put the folder of the JDK you want first on `PATH`, and set `JAVA_HOME` to it.
:::

**3.** What is `JAVA_HOME`?

:::answer
An environment variable that points to the JDK's installation folder, the one containing `bin`. Build tools and IDEs use it to find the JDK.
:::

**4.** Why do companies use LTS versions?

:::answer
They are supported with updates for years, so teams do not have to upgrade every six months.
:::

**5.** What does `UnsupportedClassVersionError` mean?

:::answer
The class files were compiled by a newer Java than the one you are using to run them. Run with a newer JVM, or recompile with `--release` set to the older version.
:::

## Interview corner

* Difference between JDK, JRE and JVM. (Fresher, very common; see [Interview Q&A](/interview).)
* What is the `PATH`, and what is `JAVA_HOME`? *Practical question to see whether you have configured a real environment.*
* What is an LTS release and which versions are LTS? *Showing you know the release cadence is a good signal.*
* What is the class path? How do you run a JAR? *Later in the course, in the build tools lesson.*

## Summary

* Install a **JDK** (Temurin 25 here). Java 25 is the current LTS; new versions arrive every six months and an LTS every two years.
* Verify with `java -version` and `javac -version`; both must work and agree.
* `PATH` lets the terminal find the tools; `JAVA_HOME` lets build tools and IDEs find the JDK.
* An IDE (IntelliJ IDEA, VS Code, Eclipse) adds editing help, one-click run and a debugger; it uses the same tools underneath.
* Most setup errors are about `PATH`, two JDKs, or a project pointing at the wrong JDK.

Next: [Your First Java Program](lesson:first-program).

## References

* [Adoptium: Install Eclipse Temurin](https://adoptium.net/installation)
* [Oracle Java SE Support Roadmap](https://www.oracle.com/java/technologies/java-se-support-roadmap.html)
* [JetBrains: IntelliJ IDEA unified distribution](https://blog.jetbrains.com/idea/2025/07/intellij-idea-unified-distribution-plan/)
* [JDK 25 documentation: the `java` command](https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html)
* [JDK 25 documentation: the `javac` command](https://docs.oracle.com/en/java/javase/25/docs/specs/man/javac.html)
