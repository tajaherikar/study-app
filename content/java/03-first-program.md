---
title: Your First Java Program
description: How Java turns source code into a running program, how to set up the tools, and how to write, compile, run and read your first program.
difficulty: BEGINNER
estimatedTime: 45
order: 3
---

## Why this matters

Every Java skill you will ever build sits on one loop: write code, compile it, run it, read what went wrong. This lesson makes that loop familiar, so that later lessons can focus on ideas instead of tooling.

## Prerequisites

* [What Is Programming?](lesson:what-is-programming)
* [Setting Up Java and an IDE](lesson:setup-and-ide): a working JDK 25, so that `java -version` and `javac -version` both work.

If a word is new, it is defined where it first appears.

## Concept: What a program is

A **program** is a list of instructions a computer follows. You write those instructions in a **programming language**, as plain text called **source code**. A computer's processor cannot read Java text directly, so another program has to translate it first.

Think of a recipe. The recipe (source code) is not a meal. A cook (the machine) has to carry it out, and the recipe has to be written in steps precise enough that nothing is left to guess.

## Concept: How Java runs your code

Java uses two steps, and the split is what makes Java programs portable.

1. The **compiler** (`javac`) reads your source file (`Main.java`) and checks it for mistakes. If it is valid, the compiler writes a **class file** (`Main.class`) containing **bytecode**, a compact instruction set designed for Java rather than for any one processor.
2. The **Java Virtual Machine** (**JVM**, started with the `java` command) loads the class file and executes the bytecode on your actual computer.

```text
Main.java  --javac-->  Main.class  --java-->  output on your screen
(source code)          (bytecode)             (the JVM runs the bytecode)
```

Each operating system has its own JVM, but they all understand the same bytecode. That is the idea behind "write once, run anywhere": you compile once, and any machine with a JVM can run the result.

Three names are easy to confuse:

| Name | Stands for | What it is |
|---|---|---|
| JVM | Java Virtual Machine | The engine that runs bytecode. |
| JRE | Java Runtime Environment | The JVM plus the standard libraries needed to run programs. Modern distributions mostly ship only the JDK, so you rarely install a separate JRE. |
| JDK | Java Development Kit | Everything in the JRE plus the developer tools: `javac`, `jar`, `javap` and others. This is what you install. |

## Concept: Setting up

The previous lesson covers installation in detail; this is the short version.

1. Install a **JDK**. This course targets **Java 25**, a **long-term support (LTS)** release, meaning it receives updates for years. Free builds come from Eclipse Temurin (adoptium.net), among other vendors.
2. Open a terminal and check both tools:

```text
java -version
javac -version
```

`java -version` should report a version starting with `25`, and `javac -version` should print `javac 25...`. If a command is "not found", the JDK's `bin` folder is not on your `PATH` (the list of folders your terminal searches for commands), so fix that first.

3. Choose an editor. An **IDE** (integrated development environment) bundles an editor, compiler and debugger. IntelliJ IDEA Community, Eclipse and VS Code with the Java extension are all fine. Using a plain text editor and a terminal for the first few programs is also fine, and shows you what the IDE does for you.

You do not have to install anything to try the examples. Every example in this course that uses the `Main` class convention also runs in the app's [Playground](/playground).

## Concept: Anatomy of a program

Here is the smallest useful Java program, line by line.

```java title="Print a greeting"
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, Java!");
    }
}
```
```output
Hello, Java!
```
> System.out.println writes a line to the program output. The class is named Main so that it can live in a file named Main.java.

* `public class Main { ... }` declares a **class**, Java's basic unit of code. Everything in a classic Java program lives inside one. `public` means other code may use it. The name `Main` must exactly match the file name `Main.java`, including capitals.
* `public static void main(String[] args) { ... }` is the **entry point**, the method (a named block of code) the JVM calls to start your program.
  * `public`: the JVM must be allowed to call it.
  * `static`: it belongs to the class itself, so the JVM can call it without creating an object first.
  * `void`: it returns no result.
  * `main`: the name the JVM looks for.
  * `String[] args`: the command-line arguments, as an array (a numbered list) of text values. You will use it later.
* `System.out.println("Hello, Java!");` prints the text and then a line break. `"Hello, Java!"` is a **string literal**: text in double quotes. The `;` ends a **statement**, one complete instruction. Java requires it.
* `{` and `}` mark a **block**. Every opening brace needs a closing one.

Indentation (the leading spaces) is for humans. Java ignores it, but you should not.

## Code examples

### Compile and run from a terminal

Save the program above as `Main.java`, then in the same folder:

```text
javac Main.java
java Main
```

`javac` produces `Main.class` and prints nothing when it succeeds. `java Main` takes the class **name**, not the file name. Do not write `Main.class` or `Main.java` after `java` here.

Since Java 11 you can skip the explicit compile step for a single file: `java Main.java` compiles it in memory and runs it straight away. That is convenient for small experiments. Real projects still use compiled class files, which is why you learn both.

### `print`, `println` and escape sequences

```java title="Controlling line breaks"
public class Main {
    public static void main(String[] args) {
        System.out.print("Java ");
        System.out.print("is ");
        System.out.println("compiled.");
        System.out.println("Name:\tAda");
        System.out.println("She said \"hi\".");
        System.out.println("Line one\nLine two");
        System.out.println("C:\\temp");
    }
}
```
```output
Java is compiled.
Name:	Ada
She said "hi".
Line one
Line two
C:\temp
```
> print stays on the same line; println ends it. Inside a string, a backslash starts an escape sequence: \t is a tab, \n a new line, \" a quote, and \\ a single backslash.

### Several statements run top to bottom

```java title="Statements run in order"
public class Main {
    public static void main(String[] args) {
        System.out.println("Step 1: compile");
        System.out.println("Step 2: run");
        System.out.println("Step 3: read the output");
    }
}
```
```output
Step 1: compile
Step 2: run
Step 3: read the output
```
> The JVM runs main's statements one after another, in the order they are written.

### A shorter form (Java 25+)

Java 25 finalized **compact source files and instance main methods** ([JEP 512](https://openjdk.org/jeps/512)) so that a beginner's first program does not need the ceremony of `public static void main(String[] args)`. A file can contain just:

```java
void main() {
    IO.println("Hello, Java!");
}
```
```output
Hello, Java!
```

`IO` is a small class in `java.lang` for simple console input and output. This form is good for learning and scripts. This course still shows the classic form, because you will meet it in every existing codebase and in interviews, and because it is what every JDK version since 1.0 understands.

## Common mistakes and gotchas

**1. A missing semicolon.** The compiler points at where it noticed the problem:

```text
Main.java:3: error: ';' expected
        System.out.println("Hello, Java!")
                                          ^
1 error
```

Read the message in three parts: the file and line (`Main.java:3`), what is wrong (`';' expected`), and the caret `^` showing where the compiler stopped. Often the real mistake is on the line just before the one reported.

**2. A typo in a name.** Java is **case-sensitive** (`System` is not `system`) and spelling must be exact:

```text
Main.java:4: error: cannot find symbol
        System.out.printn("oops");
                  ^
  symbol:   method printn(String)
  location: variable out of type PrintStream
1 error
```

`cannot find symbol` means "you used a name I do not know". It is the most common beginner error.

**3. A file name that does not match the public class.**

```text
Hello.java:1: error: class Main is public, should be declared in a file named Main.java
public class Main {
       ^
1 error
```

**4. Running the wrong thing.** `java Mian` gives `Error: Could not find or load main class Mian`. The name after `java` must be the class name, spelled exactly as declared.

**5. Fixing only the first error.** The compiler can report many errors, and one early mistake can cause several later ones. Fix the first, recompile, and repeat.

## Under the hood

`javac` does not produce machine code. You can look at what it produced with `javap`, a tool in the JDK:

```text
javac Main.java
javap -c -p Main
```

```text
Compiled from "Main.java"
public class Main {
  public Main();
    Code:
         0: aload_0
         1: invokespecial #1                  // Method java/lang/Object."<init>":()V
         4: return

  public static void main(java.lang.String[]);
    Code:
         0: getstatic     #7                  // Field java/lang/System.out:Ljava/io/PrintStream;
         3: ldc           #13                 // String Hello, Java!
         5: invokevirtual #15                 // Method java/io/PrintStream.println:(Ljava/lang/String;)V
         8: return
}
```

Two things to notice. First, the compiler added a constructor (`public Main()`) that you never wrote; Java gives every class a default one. Second, `main` is just four bytecode instructions: fetch `System.out`, load the constant text, call `println`, return.

Every class file starts with the bytes `CA FE BA BE` (a "magic number"), followed by a version number. Bytecode from Java 25 has major version 69 (Java version + 44). A JVM refuses to load class files newer than it understands. That is why you can get `UnsupportedClassVersionError` when you compile with a newer JDK and run on an older one.

At run time the JVM starts by interpreting bytecode, and its **JIT compiler** (just-in-time compiler) turns frequently used code into native machine code while the program runs. This is why Java is "compiled" and also fast. Later lessons on the JVM return to this.

## Best practices

* **Compile often.** After every few lines, not after a hundred. A short list of errors is easier to read than a long one.
* **Read the first error first**, and read the whole message.
* **One public class per file**, named exactly like the file.
* **Use the current LTS** (Java 25 for this course) for new learning. Java 8 and 11 still run in many companies, so this course marks which features need newer versions, for example "Java 21+".
* **Class names start with a capital letter** (`Main`, `BankAccount`); method names with a lowercase letter (`main`, `printReport`). Following naming conventions from day one makes your code readable to other Java developers.
* Prefer an IDE once you are comfortable with the command line. It shows compile errors as you type.

## Practice

**Exercise 1.** Print your name on one line and your city on the next.

:::hint
Two `System.out.println` statements.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Ada Lovelace");
        System.out.println("London");
    }
}
```
:::

**Exercise 2.** Using only `print` and `\n`, make a program print the three lines `a`, `b`, `c` from a single `System.out.print` call.

:::hint
`\n` inside a string starts a new line.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        System.out.print("a\nb\nc\n");
    }
}
```
:::

**Exercise 3.** This program does not compile. Find all the mistakes without running it, then fix it.

```java no-run
public class main {
    public static void Main(String[] args) {
        system.out.println("Hello")
    }
}
```

:::hint
Count three: a capitalisation mistake in the class, a mistake in the entry-point name, and one more pair of problems on the `println` line.
:::

:::solution
Mistakes: the class should be `Main` (matching `Main.java`; a lowercase class name also breaks the convention), the method must be named `main` in lowercase, `system` must be `System`, and the statement needs a semicolon.

```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello");
    }
}
```
:::

**Exercise 4.** Print this tab-separated table exactly:

```text
Item	Price
Tea	2
Cake	5
```

:::hint
Use `\t` between the columns, and one `println` per row.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Item\tPrice");
        System.out.println("Tea\t2");
        System.out.println("Cake\t5");
    }
}
```
:::

**Mini-challenge: a text banner.** Print this banner using only `println` and escape sequences. Make the quotation marks and the backslash come out correctly.

```text
+----------------+
| "Hello" \ Java |
+----------------+
```

:::solution
```java
public class Main {
    public static void main(String[] args) {
        System.out.println("+----------------+");
        System.out.println("| \"Hello\" \\ Java |");
        System.out.println("+----------------+");
    }
}
```
```output
+----------------+
| "Hello" \ Java |
+----------------+
```
:::

## Quick quiz

**1.** What does `javac` produce from `Main.java`?

:::answer
`Main.class`, a file of bytecode. It does not produce machine code, and it does not run the program.
:::

**2.** What is the difference between the JDK and the JVM?

:::answer
The JVM runs bytecode. The JDK is the full development kit: it contains a JVM and runtime libraries, plus the tools (`javac`, `javap`, `jar`, and more) needed to build programs.
:::

**3.** Which command runs the compiled class `Main`: `java Main`, `java Main.class` or `java Main.java`?

:::answer
`java Main` runs the compiled class. `java Main.java` also works, but it compiles the source in memory first (Java 11+). `java Main.class` fails, because the launcher expects a class name, not a file name.
:::

**4.** Why does `public static void main(String[] args)` need to be `static`?

:::answer
The JVM must call it before any object exists. A `static` method belongs to the class itself and needs no object. (Java 25's compact source files relax this for beginners, but the classic form is still the standard one.)
:::

**5.** A file `Hello.java` contains `public class Main { ... }`. What happens when you compile it, and why?

:::answer
A compile error: `class Main is public, should be declared in a file named Main.java`. A public class must live in a file named after the class.
:::

## Interview corner

Questions this lesson prepares you for (more are in the [Interview Q&A](/interview) section, under Java Fundamentals):

* What are the JVM, JRE and JDK? (Fresher, very common.) *The interviewer is checking that you know the roles, and the compile-to-bytecode-then-run flow.*
* Why is Java called platform independent? *The answer is bytecode plus a JVM for each platform; the JVM itself is platform dependent.*
* Why is `main` static, and can you change its signature? *Because the JVM calls it without an object. Since Java 25 the instance `main` forms exist, but the classic signature remains the portable one.*
* Is Java compiled or interpreted? *Both: compiled to bytecode, then interpreted and JIT-compiled by the JVM.*

## Summary

* Java source (`.java`) is compiled by `javac` into bytecode (`.class`), which the JVM runs.
* The JDK is what you install: it includes the compiler, the JVM and the libraries.
* The entry point is `public static void main(String[] args)`; statements run in order; each ends with `;`.
* Compile errors name the file, line and problem. Read the first one first.
* Java 25 is the current LTS and introduces a shorter first-program form.

Next: [Variables and Types](lesson:variables-and-types), where programs start to remember things.

## References

* [JEP 512: Compact Source Files and Instance Main Methods](https://openjdk.org/jeps/512), OpenJDK.
* [Java SE 25 language guide: compact source files](https://docs.oracle.com/en/java/javase/25/language/compact-source-files-instance-main-methods.html), Oracle.
* [JEP 330: Launch Single-File Source-Code Programs](https://openjdk.org/jeps/330) (Java 11).
* The `javac`, `java` and `javap` tool documentation in the [JDK 25 documentation](https://docs.oracle.com/en/java/javase/25/docs/specs/man/index.html).
