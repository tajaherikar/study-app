---
title: Input and Output
description: Print with println and printf, read from the keyboard with Scanner and IO.readln, take command-line arguments, and handle the formatting, locale and newline traps.
difficulty: BEGINNER
estimatedTime: 55
order: 6
---

## Why this matters

A program that cannot read anything or show anything nicely is not much use. Input and output (I/O) is how your code meets the user, files and other programs, and the first place where real-world messiness, such as bad input and different languages, reaches your code.

## Prerequisites

* [Variables and Types](lesson:variables-and-types)
* [Operators and Expressions](lesson:operators-and-expressions)

## Concept: Standard streams

A **stream** is a flow of data. Every Java program starts with three **standard streams**, provided by the operating system:

| Stream | Java name | Default direction | Used for |
|---|---|---|---|
| standard output | `System.out` | the terminal | normal results |
| standard error | `System.err` | the terminal | error messages and diagnostics |
| standard input | `System.in` | the keyboard | data coming in |

Keeping output and errors separate lets users redirect one without the other: `java Main > results.txt` saves normal output to a file and still shows errors on screen.

## Concept: Printing

* `System.out.println(x)` prints `x` and a line break. `print(x)` prints without the line break.
* `System.out.printf(format, args...)` (and `String.format`) prints using a **format string**: ordinary text with **format specifiers** that start with `%` and are replaced by the arguments.

| Specifier | Meaning | Example (`Locale.US`) |
|---|---|---|
| `%d` | whole number | `%d` with 42: `42` |
| `%5d`, `%-5d`, `%05d` | width 5, right/left aligned, zero padded | `   42`, `42   `, `00042` |
| `%,d` | with grouping separators | `1,234,567` |
| `%f`, `%.2f`, `%8.3f` | decimal (6 places by default), 2 places, width 8 with 3 places | `3.14` |
| `%e` | scientific notation | `1.234568e+04` |
| `%s` | any value as a string | |
| `%10s`, `%-10s` | width 10, right or left aligned | |
| `%c` | one character | |
| `%b` | boolean | |
| `%x` | hexadecimal | `ff` |
| `%n` | the platform's line separator (use instead of `\n` in format strings) | |
| `%%` | a literal percent sign | |

`String.format(...)` returns the formatted string instead of printing it, and since Java 15 `"%d items".formatted(3)` does the same from a template string.

## Concept: Reading input

Java offers several ways to read input. For beginner programs, two matter:

* **`java.util.Scanner`** reads and **parses** text from a source: `nextInt()`, `nextDouble()`, `next()` (one word), `nextLine()` (the rest of the line), and the testers `hasNextInt()`, `hasNext()`. This is the classic way, and works in every Java version.
* **`IO.readln(prompt)`** (**Java 25+**, in `java.lang`, so no import) prints a prompt, reads one line and returns it, or returns `null` if the input has ended. It is the simplest way to read a line. It was finalized together with compact source files in [JEP 512](https://openjdk.org/jeps/512).

Everything read from a keyboard arrives as **text**. To get a number from a line you convert it with `Integer.parseInt(text)` or `Double.parseDouble(text)`, which throw `NumberFormatException` for bad input.

Programs can also take **command-line arguments**: the words you type after the class name arrive in `main`'s `String[] args` array.

Input does not only come from a keyboard. When a program's input is **redirected** (`java Main < data.txt`) or piped from another program, `System.in` reads the file or the other program's output instead, and the code does not change.

## Code examples

### println, print and escape characters

```java title="Printing basics"
public class Main {
    public static void main(String[] args) {
        System.out.print("No line break, ");
        System.out.println("then a break");
        System.out.println(42);
        System.out.println(3.5);
        System.out.println('x');
        System.out.println(true);
        System.out.println();                       // an empty line
        System.out.println("Tab\tseparated");
        System.out.println("Two\nlines");
        System.err.println("this goes to standard error");
    }
}
```
```output
No line break, then a break
42
3.5
x
true

Tab	separated
Two
lines
```
> println accepts any type. The last line goes to the error stream, so it does not appear in the normal output captured here, but it does show in your terminal or IDE console, often in red.

### printf and format specifiers

```java title="Formatting with printf"
import java.util.Locale;

public class Main {
    public static void main(String[] args) {
        String name = "Ada";
        int items = 3;
        double price = 4.5;

        System.out.printf(Locale.US, "%s bought %d items at %.2f each%n", name, items, price);
        System.out.printf(Locale.US, "Total: %8.2f|%n", items * price);
        System.out.printf(Locale.US, "[%5d] [%-5d] [%05d]%n", 42, 42, 42);
        System.out.printf(Locale.US, "%,d%n", 1234567);
        System.out.printf(Locale.US, "%x %c %b %10s|%-6s|%n", 255, 'x', true, "hi", "ab");
        System.out.printf(Locale.US, "%d%% done%n", 50);

        String line = String.format(Locale.US, "%.1f", 2.25);   // builds a String
        System.out.println(line);
        System.out.println("%d items".formatted(3));            // Java 15+
    }
}
```
```output
Ada bought 3 items at 4.50 each
Total:    13.50|
[   42] [42   ] [00042]
1,234,567
ff x true         hi|ab    |
50% done
2.3
3 items
```
> %.2f rounds to 2 decimals (half up here: 2.25 formatted with one decimal becomes 2.3). The width in %8.2f counts all characters, including the decimal point. Use %n rather than \n so the line break matches the platform.

### The locale trap

```java title="Formatting depends on the locale" 
import java.util.Locale;

public class Main {
    public static void main(String[] args) {
        double value = 3.14159;
        long big = 1234567;
        System.out.println(String.format(Locale.US, "%.2f %,d", value, big));
        System.out.println(String.format(Locale.GERMANY, "%.2f %,d", value, big));
    }
}
```
```output
3.14 1,234,567
3,14 1.234.567
```
> printf and String.format without a Locale use the computer's default locale. On a German or French machine, %.2f prints 3,14 with a comma. That is correct for display to a person there, but it breaks anything that parses the text back, such as CSV or JSON. For machine-readable output, pass Locale.ROOT or Locale.US explicitly.

### Reading with Scanner

```java title="Read numbers and words" stdin="12 7\nAda\n"
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int a = in.nextInt();             // skips whitespace, reads one int
        int b = in.nextInt();
        String name = in.next();          // one word
        System.out.println(name + ": " + (a + b));
    }
}
```
```output
Ada: 19
```
> Scanner splits input into tokens separated by whitespace, so 12 and 7 can be on one line or two. The input shown (12 7, then Ada) was fed to the program; when you run it, you type these values.

### The nextInt / nextLine trap

```java title="Why nextLine returns an empty string" stdin="5\nAda Lovelace\n"
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int age = in.nextInt();             // reads 5 but leaves the line break unread
        String leftover = in.nextLine();    // reads the rest of that first line: ""
        System.out.println("[" + leftover + "]");
        String name = in.nextLine();        // now reads the second line
        System.out.println(age + " " + name);
    }
}
```
```output
[]
5 Ada Lovelace
```
> nextInt stops right after the digits, so the line break is still waiting. The next nextLine consumes it and returns an empty string. The usual fix is to call nextLine() once to discard the rest of the line, or to read every line with nextLine and convert with Integer.parseInt.

### Reading until the input ends

```java title="hasNext loops" stdin="3 4 5 stop 6\n"
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int sum = 0;
        while (in.hasNextInt()) {          // true while the next token is an int
            sum += in.nextInt();
        }
        System.out.println("sum = " + sum);
        System.out.println("stopped at: " + in.next());
    }
}
```
```output
sum = 12
stopped at: stop
```
> The hasNext... methods let you look ahead without failing. The loop ends at the first token that is not an int, and that token is still unread.

### IO.readln (Java 25+)

```java title="Prompt and read a line" stdin="Ada\n"
public class Main {
    public static void main(String[] args) {
        String name = IO.readln("Name: ");
        IO.println("Hello, " + name + "!");
        String next = IO.readln("More: ");
        IO.println(next == null ? "(no more input)" : next);
    }
}
```
```output
Name: Hello, Ada!
More: (no more input)
```
> IO.readln prints the prompt without a line break and returns the line, or null when there is no more input. Because the input here is piped, the user's Enter key is not echoed, which is why Hello, Ada! appears on the same line as the prompt. In a real terminal the typed line and the Enter key put it on its own line. Before Java 25, use Scanner.

### Command-line arguments

```java title="Using args" args="Ada 36"
public class Main {
    public static void main(String[] args) {
        if (args.length < 2) {
            System.out.println("Usage: java Main <name> <age>");
            return;
        }
        String name = args[0];
        int age = Integer.parseInt(args[1]);        // text to int
        System.out.println(name + " will be " + (age + 1) + " next year");
    }
}
```
```output
Ada will be 37 next year
```
> Run it with: java Main Ada 36. Always check args.length before reading args[0]: with no arguments, args[0] throws ArrayIndexOutOfBoundsException.

### Bad numeric input

```java title="NumberFormatException" throws
public class Main {
    public static void main(String[] args) {
        System.out.println("before");
        int n = Integer.parseInt("12x");
        System.out.println(n);
    }
}
```
```output
before
```
> The program stops with an exception on the error stream:

```text
Exception in thread "main" java.lang.NumberFormatException: For input string: "12x"
	at java.base/java.lang.NumberFormatException.forInputString(NumberFormatException.java:67)
	...
	at Main.main(Main.java:4)
```

User input is untrusted. The exceptions lesson shows how to catch this error and ask again.

### BufferedReader: the other classic

```java title="Reading lines with BufferedReader" stdin="first\nsecond\n"
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
        String line;
        while ((line = reader.readLine()) != null) {     // null means end of input
            System.out.println("got: " + line);
        }
    }
}
```
```output
got: first
got: second
```
> BufferedReader only reads lines, and its readLine can throw IOException (a checked exception, covered later), which is why main declares throws IOException. It is much faster than Scanner for very large input, so programming contests use it. For everyday programs, Scanner is easier.

## Common mistakes and gotchas

**`nextLine()` right after `nextInt()` returns an empty string.** See the trap above.

**Using `\n` in `printf` and expecting the platform line break.** Use `%n` in format strings.

**A mismatched specifier.** `printf("%d", 3.5)` throws `IllegalFormatConversionException: d != java.lang.Double`. `%d` takes whole numbers, `%f` takes decimals, and `%s` takes anything. Too few arguments throws `MissingFormatArgumentException`.

**Forgetting that formatting depends on the locale**, so output works on your machine and breaks on someone else's.

**Closing `System.in`.** Calling `close()` on a `Scanner` that wraps `System.in` closes standard input for the whole program, and you cannot reopen it. Create one `Scanner` for `System.in` and keep it.

**Creating a new `Scanner(System.in)` for every read.** The first one may buffer input that the second never sees.

**Reading a number and not handling bad input.** `InputMismatchException` from `Scanner.nextInt()`, and `NumberFormatException` from `parseInt`, are routine. Check with `hasNextInt()` or catch the exception.

**Reading `args[0]` with no arguments.** Check `args.length`.

**Printing with `+` for money or percentages** and getting `0.30000000000000004`. Format with `%.2f`, or use integer cents.

**Printing errors with `System.out`.** Use `System.err` for diagnostics so that redirected output stays clean.

**Expecting `System.console()` to work in an IDE.** It returns `null` when input is not an interactive terminal, such as in many IDE consoles or when redirected.

## Under the hood

**`System.out` is an object.** `System` is a class with static fields `out`, `err` (both `PrintStream`) and `in` (an `InputStream`). `println` is a method of `PrintStream`. A `PrintStream` converts characters to bytes using a **character encoding**, such as UTF-8, and writes them to the operating system's output.

**Buffering.** Writing to the terminal one character at a time is slow, so Java buffers output and sends it in chunks. `System.out` is flushed at each line break, and `System.err` is unbuffered, which is why errors appear immediately even when they happen between ordinary lines.

**Bytes versus characters.** A stream carries **bytes**. Classes such as `InputStreamReader` convert bytes to characters using an encoding, and `Scanner` wraps that and adds parsing. Since Java 18 the default encoding for files and strings is UTF-8 on every platform ([JEP 400](https://openjdk.org/jeps/400)). The terminal encoding for `System.out` can still differ on some systems, which is why accented characters occasionally look wrong in a console.

**What `Scanner` does.** It reads a chunk of input into a buffer, and uses **regular expressions** to split it into tokens, then converts a token to `int`, `double` and so on. That convenience is why it is slower than `BufferedReader`.

**`printf` and varargs.** `printf(String format, Object... args)` uses **varargs**: any number of arguments are packed into an array. Primitive arguments are **autoboxed** to objects (`42` becomes an `Integer`). That is why `%d` matches `Integer` and `Long` values and why the argument types are checked only at run time.

**`IO` is a thin convenience class.** `IO.println` and `IO.readln` are built on `System.out` and on a reader for `System.in`, so they behave like the classic API, with less to type.

## Best practices

* Use `println` for simple output, and `printf` or `formatted` when you need layout or decimals.
* Use `%n`, not `\n`, in format strings; use `Locale.ROOT` or `Locale.US` for machine-readable text.
* Print errors and diagnostics with `System.err`, or better, a logging library (covered later).
* Read each line with `nextLine()` and convert it yourself, or use `hasNextInt()`, so a typo does not crash the program.
* Never trust input. Validate range and format before using it.
* One `Scanner` per input source, created once, not closed while the program still needs the input.
* On Java 25 and newer, `IO.readln` is the least ceremony for reading a line.
* Build text with `String.format` or `StringBuilder`, not long chains of `+` in a loop.
* Show a prompt, so the user knows the program is waiting.

## Practice

**Exercise 1.** Print a three-column table with a header and aligned columns for these items: `Tea 2.5 3`, `Cake 4.75 1`, `Coffee 3.0 2` (name, price, quantity). Use `printf` and `Locale.US`.

:::hint
Use `%-8s` for the name, `%6.2f` for the price and `%4d` for the quantity.
:::

:::solution
```java
import java.util.Locale;

public class Main {
    public static void main(String[] args) {
        System.out.printf(Locale.US, "%-8s%6s%4s%n", "Item", "Price", "Qty");
        System.out.printf(Locale.US, "%-8s%6.2f%4d%n", "Tea", 2.5, 3);
        System.out.printf(Locale.US, "%-8s%6.2f%4d%n", "Cake", 4.75, 1);
        System.out.printf(Locale.US, "%-8s%6.2f%4d%n", "Coffee", 3.0, 2);
    }
}
```
```output
Item     Price Qty
Tea       2.50   3
Cake      4.75   1
Coffee    3.00   2
```
:::

**Exercise 2.** Read two integers and print their sum, difference, product and quotient (as a decimal). Test with `12` and `5`.

:::hint
Use `(double) a / b` for the decimal quotient.
:::

:::solution
```java stdin="12 5\n"
import java.util.Locale;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int a = in.nextInt();
        int b = in.nextInt();
        System.out.println(a + " + " + b + " = " + (a + b));
        System.out.println(a + " - " + b + " = " + (a - b));
        System.out.println(a + " * " + b + " = " + (a * b));
        System.out.println(String.format(Locale.US, "%d / %d = %.2f", a, b, (double) a / b));
    }
}
```
```output
12 + 5 = 17
12 - 5 = 7
12 * 5 = 60
12 / 5 = 2.40
```
:::

**Exercise 3.** Read a whole name with spaces and an age on separate lines (name first), and print `Ada Lovelace is 36`. Beware of the newline trap.

:::hint
Read the name with `nextLine()` first, then the age with `nextInt()`. Or read both lines with `nextLine()` and use `Integer.parseInt`.
:::

:::solution
```java stdin="Ada Lovelace\n36\n"
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        String name = in.nextLine();
        int age = Integer.parseInt(in.nextLine().trim());
        System.out.println(name + " is " + age);
    }
}
```
```output
Ada Lovelace is 36
```
The input was the two lines `Ada Lovelace` and `36`.
:::

**Exercise 4.** Write a program that takes a temperature in Celsius as a command-line argument and prints it in Fahrenheit with one decimal. If no argument is given, print a usage message. Test with `args="100"`.

:::solution
```java args="100"
import java.util.Locale;

public class Main {
    public static void main(String[] args) {
        if (args.length == 0) {
            System.out.println("Usage: java Main <celsius>");
            return;
        }
        double celsius = Double.parseDouble(args[0]);
        double fahrenheit = celsius * 9 / 5 + 32;
        System.out.println(String.format(Locale.US, "%.1f C = %.1f F", celsius, fahrenheit));
    }
}
```
```output
100.0 C = 212.0 F
```
With no argument it prints the usage line instead.
:::

**Exercise 5.** Read integers until the input ends, then print how many were read, their sum and their average with two decimals (print `no numbers` if there were none).

:::hint
Loop with `while (in.hasNextInt())`, keep a count and a sum, and check `count == 0` before dividing.
:::

:::solution
```java stdin="4 9 11 2\n"
import java.util.Locale;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int count = 0;
        long sum = 0;
        while (in.hasNextInt()) {
            sum += in.nextInt();
            count++;
        }
        if (count == 0) {
            System.out.println("no numbers");
        } else {
            System.out.println(String.format(Locale.US, "count=%d sum=%d average=%.2f", count, sum, (double) sum / count));
        }
    }
}
```
```output
count=4 sum=26 average=6.50
```
With empty input it prints `no numbers`.
:::

**Mini-challenge: a tiny receipt.** Read an item name, a unit price in cents and a quantity (three lines). Print a receipt like this, with money formatted as dollars and cents:

```text
Tea x3 @ 2.50 = 7.50
```

Use `stdin="Tea\n250\n3\n"` for testing. Do not use `double` for the money calculation.

:::hint
Compute the total in cents with `long`, then print `cents / 100` and `cents % 100` with `%02d`.
:::

:::solution
```java stdin="Tea\n250\n3\n"
import java.util.Scanner;

public class Main {
    static String money(long cents) {
        return String.format("%d.%02d", cents / 100, cents % 100);
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        String item = in.nextLine();
        long unit = Long.parseLong(in.nextLine().trim());
        int quantity = Integer.parseInt(in.nextLine().trim());
        System.out.println(item + " x" + quantity + " @ " + money(unit) + " = " + money(unit * quantity));
    }
}
```
```output
Tea x3 @ 2.50 = 7.50
```
(`%d` and `%02d` with whole numbers are not affected by the decimal-separator locale issue, though grouping with `,` would be.)
:::

## Quick quiz

**1.** What is the difference between `print` and `println`?

:::answer
`println` adds a line break after the output; `print` does not.
:::

**2.** After `int n = in.nextInt();` the next call is `in.nextLine()`. What does it return, and why?

:::answer
An empty string (the rest of the line where the number was typed). `nextInt` reads only the number, not the line break after it.
:::

**3.** Why should you prefer `%n` to `\n` in `printf`?

:::answer
`%n` produces the platform's line separator (`\r\n` on Windows, `\n` on Linux and macOS), so output is correct everywhere.
:::

**4.** What does `String.format("%.2f", x)` print on a machine whose default locale is French or German, and how do you prevent it?

:::answer
A decimal comma (for example `3,14`). Pass a locale explicitly, such as `String.format(Locale.US, "%.2f", x)` or `Locale.ROOT`, when the result must be machine-readable.
:::

**5.** What does `IO.readln("Name: ")` return when the input has ended?

:::answer
`null`. (`IO.readln` is available from Java 25.) Always check for `null` if input may end early.
:::

## Interview corner

* What are `System.in`, `System.out` and `System.err`? *Three standard streams; why error output is separate.*
* How do you read input in Java, and what are the differences between `Scanner` and `BufferedReader`? (Fresher, common.) *Parsing convenience versus speed; `IOException`; tokens versus lines.*
* Why does `nextLine()` sometimes skip input? *The leftover line break after `nextInt()`.*
* What is the difference between `printf` and `String.format`? *Same formatting; one prints, one returns a `String`.*
* How do you pass arguments to `main`, and what type are they? *`String[]`, always text, convert with `parseInt`.*
* Is `System.out.println` thread-safe, and is it fast? *`PrintStream` synchronizes internally; printing in a hot loop is slow because of I/O, so use buffering or logging.*

## Summary

* Programs have three standard streams: `System.out`, `System.err` and `System.in`.
* `println`, `print` and `printf`/`String.format` produce output; use `%n`, width and precision, and an explicit `Locale` for machine-readable text.
* `Scanner` parses tokens and lines; `IO.readln` (Java 25+) reads a line with a prompt; command-line arguments arrive as strings in `args`.
* All input is text: convert and validate it, and expect `NumberFormatException` and `InputMismatchException`.
* Watch the `nextInt`/`nextLine` trap, and never close `System.in` accidentally.

Next: [Conditions, Loops, and Methods](lesson:conditions-loops-methods).

## References

* [Java SE 25 API: java.util.Formatter (format string syntax)](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Formatter.html)
* [Java SE 25 API: java.util.Scanner](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Scanner.html)
* [Java SE 25 API: java.lang.IO](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/IO.html)
* [JEP 512: Compact Source Files and Instance Main Methods](https://openjdk.org/jeps/512)
* [JEP 400: UTF-8 by Default](https://openjdk.org/jeps/400) (Java 18)
