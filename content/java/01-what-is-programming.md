---
title: What Is Programming?
description: What a program is, how a computer follows it, the three kinds of errors every programmer meets, and how to turn a problem into steps before writing any Java.
difficulty: BEGINNER
estimatedTime: 35
order: 1
---

## Why this matters

Learning Java syntax without understanding what programming is makes every error message feel random. This lesson gives you the mental model that the rest of the course relies on: a computer does exactly what you tell it, in the order you tell it, and the hard part is telling it correctly.

## Prerequisites

None. You do not need any programming or maths beyond school arithmetic.

## Concept: Programs and instructions

A **program** is a list of instructions that a computer carries out. An **algorithm** is the idea behind it: a precise, finite sequence of steps that solves a problem. A recipe for tea is an algorithm; the printed card is the "program"; the person who follows it is the computer.

Computers are fast, but not clever. They follow instructions **literally** and **in order**. They never guess what you meant. Two consequences shape everything you will do:

* An instruction must be exact. "Add some sugar" is a human instruction; "add 2 teaspoons" is a computer instruction.
* If the instructions are wrong, the computer still follows them, and gives you a wrong answer without complaint.

## Concept: What is inside a computer, simply

Four parts matter for a programmer:

* The **processor (CPU)** executes one tiny instruction at a time, billions of times per second.
* **Memory (RAM)** holds the data and instructions of running programs. It is fast, and it is emptied when the program ends or the machine is switched off. Variables live here.
* **Storage** (disk, SSD) keeps files permanently.
* **Input and output devices**: keyboard, screen, network, and so on.

A running program mostly does three things: **take input**, **process it** (calculate, compare, repeat), and **produce output**. Even a huge application is made of those three steps repeated and combined.

## Concept: Programming languages and Java

A processor only understands **machine code**, long patterns of 0s and 1s. Nobody wants to write that, so we write in a **programming language** closer to human language, and a tool translates it. That translation is why there are different styles of languages:

* A **compiled** language is translated ahead of time into machine code (C, for example).
* An **interpreted** language is read and run line by line by another program (classic Python and JavaScript).
* **Java** uses a middle route: the compiler translates your code into **bytecode**, a portable intermediate form, and the **Java Virtual Machine (JVM)** runs the bytecode. The next lessons cover this properly.

Java is **statically typed** (each value has a type checked before the program runs), **object-oriented**, and used for web back-ends, Android, banking and enterprise systems, large data pipelines and tools. It is also a good first language because the compiler catches many mistakes early.

## Concept: The three kinds of errors

Every programmer meets errors constantly. Knowing which kind you have tells you where to look.

| Kind | When it appears | Example | Who finds it |
|---|---|---|---|
| **Syntax (compile-time) error** | before the program runs | a missing `;` | the compiler, with a line number |
| **Runtime error** | while it runs | dividing by zero | the JVM, with an exception and stack trace |
| **Logic error** | the program runs and finishes | calculating an average wrongly | only you: the output is wrong |

Logic errors are the hardest because nothing complains. That is why testing and checking results by hand matter.

## Concept: From problem to program

Good programmers do not start by typing. A reliable routine:

1. **Understand** the problem. State the inputs and the desired output in your own words, with an example.
2. **Plan** in plain steps. Writing the steps in an informal, language-free way is called **pseudocode**.
3. **Translate** the plan into code, a little at a time.
4. **Run and test** with simple cases, then tricky ones (zero, negative, empty).
5. **Fix** what is wrong, and tidy the code.

## Code examples

### From pseudocode to Java

Problem: add up the numbers from 1 to 5. Pseudocode:

```text
total = 0
for each number from 1 to 5:
    add number to total
show total
```

The same plan in Java. You have not met every word yet, and that is fine: see how each line of the plan appears in the code.

```java title="Sum of 1 to 5"
public class Main {
    public static void main(String[] args) {
        int total = 0;                          // total = 0
        for (int number = 1; number <= 5; number++) {   // for each number from 1 to 5
            total = total + number;             // add number to total
        }
        System.out.println(total);              // show total
    }
}
```
```output
15
```
> Planning in steps first makes the code almost mechanical to write. Check by hand: 1+2+3+4+5 = 15.

### A runtime error

```java title="Dividing by zero" throws
public class Main {
    public static void main(String[] args) {
        int a = 10;
        int b = 0;
        System.out.println("before");
        System.out.println(a / b);
        System.out.println("after");
    }
}
```
```output
before
```
> The code compiles, because nothing is syntactically wrong. At run time the JVM stops the program, so "after" is never printed, and reports on the error stream:

```text
Exception in thread "main" java.lang.ArithmeticException: / by zero
	at Main.main(Main.java:6)
```

That message names what went wrong (`ArithmeticException: / by zero`) and where (`Main.java`, line 6).

### A logic error

```java title="Wrong average" 
public class Main {
    public static void main(String[] args) {
        int a = 3;
        int b = 4;
        System.out.println((a + b) / 2);        // meant 3.5
    }
}
```
```output
3
```
> Nothing failed, the program ran, and the answer is wrong: both operands are int, so the division drops the .5. Only checking against what you expected (3.5) reveals it. The fix is (a + b) / 2.0. Later lessons explain why.

## Common mistakes and gotchas

* **Coding before understanding.** Ten minutes of planning saves an hour of debugging.
* **Assuming the computer "knows what you mean".** It does only what the code says.
* **Not testing.** A program that runs is not necessarily correct. Compare the output with an answer you worked out by hand.
* **Changing many things at once.** Change one thing, run it, and observe. That is how you find which change mattered.
* **Ignoring error messages.** They look unfriendly, but they contain the file, the line and the problem. Read them from the top.
* **Copying code you do not understand.** It works until it does not, and then you cannot fix it.
* **Expecting to remember everything.** Programmers look things up all the time. Understanding concepts matters more than memorising syntax.

## Under the hood

At the lowest level, a processor repeats a loop: **fetch** an instruction from memory, **decode** what it asks for, **execute** it (an addition, a comparison, copying a value), then move to the next. All the things you see, such as windows, sounds and web pages, are built from millions of such small steps.

Everything in memory is stored as **bits**, a bit being 0 or 1. Eight bits make a **byte**. A number, a letter and a picture are all patterns of bits; what decides whether a pattern means `65` or `A` is the **type** you have given it. This is why programming languages have types, and why Java makes you state them.

A language such as Java sits on top of several layers: your code, the JVM, the operating system, and the hardware. Each layer hides the details of the one below, which is what lets the same program run on a laptop, a server and a phone.

## Best practices

* Write the plan before the code, even as two lines of pseudocode or comments.
* Work in small steps: write a few lines, run, check.
* Use small, meaningful test cases, including edge cases: zero, one, empty input, very large values.
* Keep a habit of predicting the output **before** running. If you are surprised, you have learned something.
* Read error messages fully, starting from the first line.
* Choose clear names. A program is read far more often than it is written.

## Practice

**Exercise 1.** Write pseudocode (not Java) for making a cup of tea, including one decision (sugar or no sugar) and one repetition (stir until mixed).

:::solution
One possible answer:

```text
boil water
put tea bag in cup
pour water into cup
wait 3 minutes
remove tea bag
if you want sugar:
    add 1 teaspoon of sugar
    repeat: stir
    until sugar is dissolved
add milk if wanted
```

Decisions use "if", repetition uses "repeat until" or "for each". Every step is precise enough for someone who has never made tea.
:::

**Exercise 2.** Classify each problem as syntax, runtime or logic error:

1. A program prints `Total: 100` when the correct answer is `120`.
2. `System.out.println("Hi")` with no semicolon.
3. A program tries to read item 5 of a list that only has 3 items.

:::answer
1. Logic error: it runs and gives a wrong result.
2. Syntax error: the compiler rejects it.
3. Runtime error: the code is valid, but the program fails while running (in Java, an exception).
:::

**Exercise 3.** Write the pseudocode, then Java code, to print the numbers 1 to 5 each on its own line.

:::hint
Use the same `for` structure as in the example, and `System.out.println(number)` inside the loop.
:::

:::solution
```text
for each number from 1 to 5:
    show number
```

```java
public class Main {
    public static void main(String[] args) {
        for (int number = 1; number <= 5; number++) {
            System.out.println(number);
        }
    }
}
```
```output
1
2
3
4
5
```
:::

**Exercise 4.** The program below should print the total of `10`, `20` and `30`, but it prints `30`. Which kind of error is it, and what is the mistake?

```java
public class Main {
    public static void main(String[] args) {
        int total = 0;
        total = 10;
        total = 20;
        total = 30;
        System.out.println(total);
    }
}
```

:::solution
It is a logic error. `=` replaces the old value, so each line overwrites the previous one. To accumulate, use `total = total + 10;` (or `total += 10;`).

```java
public class Main {
    public static void main(String[] args) {
        int total = 0;
        total += 10;
        total += 20;
        total += 30;
        System.out.println(total);
    }
}
```
```output
60
```
:::

**Mini-challenge.** Write pseudocode for finding the largest of three numbers `a`, `b` and `c`. Test it by hand with `(3, 9, 5)`, `(7, 7, 2)` and `(-1, -5, -3)`. Do not write Java yet; you will implement it after the lesson on conditions.

## Quick quiz

**1.** What is the difference between an algorithm and a program?

:::answer
An algorithm is the idea: a precise sequence of steps that solves a problem. A program is one implementation of an algorithm, written in a programming language that a computer can run.
:::

**2.** A program compiles, runs, and prints a wrong number. What kind of error is it?

:::answer
A logic error. The compiler and the JVM found nothing wrong, so only checking the result against the expected answer reveals it.
:::

**3.** What does "statically typed" mean?

:::answer
Each variable and value has a type that is known and checked before the program runs (at compile time), so many type mistakes are caught early.
:::

**4.** Why is Java called a "middle route" between compiled and interpreted languages?

:::answer
The compiler translates Java source to bytecode (compiled). The JVM then runs that bytecode, interpreting it and compiling the hot parts to machine code as it runs.
:::

**5.** Why write pseudocode before code?

:::answer
It lets you check the logic of the solution without being distracted by syntax, so mistakes are cheaper to find, and the code becomes a translation of a plan you already trust.
:::

## Interview corner

This is a very early lesson, so interviews rarely ask it directly. These ideas appear later in other forms:

* What is the difference between a compile-time error and a runtime error? (Fresher.) *Be able to give an example of each, and mention that logic errors are neither.*
* Is Java compiled or interpreted? *Both: bytecode compilation, then JVM interpretation and JIT compilation.*
* What is an algorithm? How do you decide between two algorithms? *Correctness first, then time and space cost.*

## Summary

* A program is a list of exact instructions; a computer follows them literally and in order.
* Programs take input, process it and produce output; data lives in memory as bits whose meaning depends on the type.
* Java compiles to bytecode, and the JVM runs it.
* Three kinds of errors: syntax (compiler), runtime (exception), logic (wrong answer, no complaint).
* Plan first (pseudocode), build in small steps, test with examples, and read error messages.

Next: [Setting Up Java and an IDE](lesson:setup-and-ide).

## References

* [Oracle: The Java Tutorials, "About the Java Technology"](https://docs.oracle.com/javase/tutorial/getStarted/intro/index.html)
* [Java Language Specification, SE 25: Introduction](https://docs.oracle.com/javase/specs/jls/se25/html/jls-1.html)
