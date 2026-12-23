---
title: Strings and Text
description: Work with text in Java: the String API, immutability and the string pool, equals versus ==, StringBuilder, text blocks, Unicode, and the traps that come up in interviews.
difficulty: BEGINNER
estimatedTime: 90
order: 10
---

## Why this matters

Names, messages, file contents, JSON, SQL, log lines: most real data is text. `String` is the most used class in Java, and also the source of some of its most famous interview questions: immutability, the string pool, and `==` versus `equals`. Knowing exactly how strings behave makes you faster at everyday coding and safer in interviews.

## Prerequisites

* [Classes and Objects](lesson:classes-and-objects): `String` is a class, so variables hold references, and `==` compares identity.
* [Arrays and Collections](lesson:arrays-and-collections): `split` returns an array; `Arrays.toString` prints it.
* [Input and Output](lesson:input-and-output): formatting with `String.format`.

## Concept: What a String is

A **string** is a sequence of characters. In Java it is an object of the class `String`. You create one with a **string literal** in double quotes, or by calling methods that return strings:

```text
String greeting = "Hello";
```

Characters inside are indexed from **0**. `"Hello".length()` is `5`, and `"Hello".charAt(1)` is `'e'`. Positions that do not exist throw `StringIndexOutOfBoundsException`.

A `String` has a rich set of methods. The ones you will use every day:

| Task | Methods |
|---|---|
| Size and access | `length()`, `charAt(i)`, `isEmpty()`, `isBlank()` (Java 11+) |
| Searching | `indexOf`, `lastIndexOf`, `contains`, `startsWith`, `endsWith` |
| Extracting | `substring(from)`, `substring(from, to)` (end exclusive) |
| Changing case | `toUpperCase()`, `toLowerCase()` |
| Cleaning | `trim()`, `strip()` (Java 11+, Unicode-aware), `stripLeading`, `stripTrailing` |
| Replacing | `replace(old, new)` (plain text), `replaceAll(regex, new)` |
| Splitting and joining | `split(regex)`, `String.join(sep, parts...)`, `repeat(n)` (Java 11+) |
| Comparing | `equals`, `equalsIgnoreCase`, `compareTo` |
| Converting | `String.valueOf(x)`, `toCharArray()`, `Integer.parseInt(s)`, `getBytes(charset)` |
| Formatting | `String.format(...)`, `formatted(...)` (Java 15+) |

## Concept: Immutability

A `String` is **immutable**: once created, its characters can never change. Every method that seems to modify a string, such as `toUpperCase()` or `replace(...)`, actually **returns a new string** and leaves the original untouched. If you do not store or use the return value, the call does nothing.

Immutability is deliberate. It makes strings safe to share between variables and threads without copying, lets Java cache the hash code (so strings work well as `HashMap` keys), allows the string pool (below), and prevents a security problem: a file name or class name cannot be altered after it has been checked.

## Concept: The string pool, `==` and `equals`

Because strings are immutable, Java can reuse them. The **string pool** (or *intern pool*) is a table of unique string objects. Every **string literal** in your code refers to the pooled object for that text, so two identical literals are the *same object*:

```text
String a = "hi";                 String c = new String("hi");
String b = "hi";
          stack        heap
 a ----+            "hi" (pooled)         c ---> "hi" (a separate object)
 b ----+--------------^
```

* `==` compares **references**: "are these the same object?"
* `equals` compares **contents**: "do these have the same characters?"

To compare text you almost always want `equals`. Using `==` on strings may seem to work, because of the pool, and then fail as soon as a string is built at run time, read from input or created with `new`. That unpredictability is why `==` on strings is a bug. `intern()` returns the pooled version of a string, but you should rarely need it.

## Concept: StringBuilder

Because a `String` cannot change, building a string piece by piece with `+=` in a loop creates a new string on every pass. **`StringBuilder`** is a mutable sequence of characters: `append`, `insert`, `delete`, `reverse`, `setCharAt`, then `toString()` when you are done. Use it whenever you build text in a loop. `StringBuffer` is the older, synchronized version; you will see it in legacy code, but `StringBuilder` is the default choice.

## Concept: Text blocks

A **text block** (**Java 15+**) is a multi-line string literal that starts and ends with three double quotes `"""`. The opening `"""` must be followed by a line break. The compiler removes the common leading indentation (the "incidental" whitespace), so you can indent the block to match your code. Double quotes inside need no escaping. Text blocks make JSON, SQL and HTML in code readable.

## Concept: Characters and Unicode

A `char` is a 16-bit **UTF-16 code unit**. Most characters fit in one `char`, but many emoji and rare symbols need two (a **surrogate pair**). So `length()` counts UTF-16 units, not what a person would call characters. When the difference matters, use code points: `codePointCount`, `codePoints()`. The `Character` class has helpers such as `isDigit`, `isLetter` and `toUpperCase`.

## Code examples

### The String API tour

```java title="Everyday String methods"
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        String s = "Hello, Java";
        System.out.println(s.length());                    // 11
        System.out.println(s.charAt(0) + " " + s.charAt(s.length() - 1));
        System.out.println(s.substring(7));                // from index 7
        System.out.println(s.substring(0, 5));             // end index is exclusive
        System.out.println(s.indexOf("Java") + " " + s.indexOf('z') + " " + s.lastIndexOf('a'));
        System.out.println(s.contains("lo,") + " " + s.startsWith("Hell") + " " + s.endsWith("va"));
        System.out.println(s.toUpperCase());
        System.out.println(s.replace('l', 'L'));
        System.out.println(s.replace("Java", "World"));

        System.out.println("[" + "  hi  ".trim() + "]");
        System.out.println("   ".isBlank() + " " + "".isEmpty() + " " + "   ".isEmpty());
        System.out.println("ab".repeat(3));
        System.out.println(String.join("-", "a", "b", "c"));
        System.out.println(Arrays.toString("a,b,,c".split(",")));
    }
}
```
```output
11
H a
Java
Hello
7 -1 10
true true true
HELLO, JAVA
HeLLo, Java
Hello, World
[hi]
true true false
ababab
a-b-c
[a, b, , c]
```
> indexOf returns -1 when nothing is found. substring(0, 5) takes indexes 0 to 4. An empty string is empty, while a string of spaces is blank but not empty.

### Methods return new strings

```java title="Methods return new strings"
public class Main {
    public static void main(String[] args) {
        String s = "java";
        s.toUpperCase();                    // result thrown away: s is unchanged
        System.out.println(s);

        s = s.toUpperCase();                // keep the result
        System.out.println(s);

        String a = "hi";
        String b = a;                       // both refer to the same object
        a = a + "!";                        // creates a new string; b is unaffected
        System.out.println(a + " " + b);
    }
}
```
```output
java
JAVA
hi! hi
```
> A forgotten assignment such as s.toUpperCase(); is one of the most common beginner bugs. Reassigning a changes which object a points to; it never alters the object b still points to.

### `==` versus `equals`, and the pool

```java title="Identity versus equality"
public class Main {
    public static void main(String[] args) {
        String a = "hi";
        String b = "hi";
        String c = new String("hi");
        String part = "h";
        String built = part + "i";                  // computed at run time
        final String constant = "h";
        String folded = constant + "i";             // constant expression: folded at compile time

        System.out.println(a == b);                 // same pooled object
        System.out.println(a == c);                 // new String always makes a new object
        System.out.println(a.equals(c));            // same characters
        System.out.println(a == built);             // built at run time, not pooled
        System.out.println(a == built.intern());    // intern returns the pooled one
        System.out.println(a == folded);
        System.out.println(a.equalsIgnoreCase("HI"));
    }
}
```
```output
true
false
true
false
true
true
true
```
> Never rely on == for strings. It works for literals only because of the pool, and gives false as soon as a string is created some other way. Use equals.

### Comparing and sorting

```java title="compareTo and ordering"
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        System.out.println("apple".compareTo("banana"));     // 'a' - 'b'
        System.out.println("apple".compareTo("apricot"));    // 'p' - 'r' at index 2
        System.out.println("abc".compareTo("abcd"));         // shorter is smaller: length difference
        System.out.println("Zebra".compareTo("apple"));      // uppercase sorts before lowercase
        System.out.println("same".compareTo("same"));

        String[] names = {"bob", "Alice", "carol", "Dave"};
        Arrays.sort(names);
        System.out.println(Arrays.toString(names));
        Arrays.sort(names, String.CASE_INSENSITIVE_ORDER);
        System.out.println(Arrays.toString(names));
    }
}
```
```output
-1
-2
-1
-7
0
[Alice, Dave, bob, carol]
[Alice, bob, carol, Dave]
```
> compareTo returns a negative number, zero or a positive number, comparing character codes one position at a time. The natural order is by code, so every capital letter sorts before every lower-case letter.

### Null and empty

```java title="Null-safe comparisons"
import java.util.Objects;

public class Main {
    public static void main(String[] args) {
        String input = null;
        System.out.println("yes".equals(input));                // safe: literal first
        System.out.println(input == null || input.isBlank());   // check null first
        System.out.println(Objects.equals(input, null));
        System.out.println("".isEmpty() + " " + " ".isBlank());
    }
}
```
```output
false
true
true
true true
```
> input.equals("yes") would throw NullPointerException here. Putting the literal on the left avoids it, because a literal is never null.

### Building text with StringBuilder

```java title="Building text efficiently"
public class Main {
    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder("hello");
        sb.setCharAt(0, 'H');                 // in place: Hello
        sb.append(' ').append("World").append('!');
        sb.insert(5, ",");                    // Hello, World!
        System.out.println(sb);
        sb.delete(5, 6);                      // remove the comma again
        System.out.println(sb + " " + sb.length());
        sb.reverse();
        System.out.println(sb.toString());

        String slow = "";
        for (int i = 0; i < 10; i++) {
            slow += i;                        // a new String each pass
        }
        StringBuilder fast = new StringBuilder();
        for (int i = 0; i < 10; i++) {
            fast.append(i);                   // one buffer, grown as needed
        }
        System.out.println(slow.equals(fast.toString()));
    }
}
```
```output
Hello, World!
Hello World! 12
!dlroW olleH
true
```
> Both loops build the same text, but += in a loop copies the growing string on each pass, so the work grows with the square of the length. Use StringBuilder for loops, and plain + for a handful of pieces.

### Text blocks (Java 15+)

```java title="Multi-line text"
public class Main {
    public static void main(String[] args) {
        String json = """
            {
              "name": "Ada",
              "age": 36
            }
            """;
        System.out.print(json);

        String indented = """
                indented
            """;                       // closing delimiter sets the baseline
        System.out.println("[" + indented + "]");

        String oneLine = """
            This is one \
            long line.""";
        System.out.println(oneLine);

        String template = """
            Hello, %s!
            You have %d messages.
            """.formatted("Ada", 3);
        System.out.print(template);
    }
}
```
```output
{
  "name": "Ada",
  "age": 36
}
[    indented
]
This is one long line.
Hello, Ada!
You have 3 messages.
```
> The indentation shared by all lines, including the closing delimiter if it is on its own line, is removed. A backslash at the end of a line joins it to the next, and \s keeps a trailing space. A text block ends with a line break if the closing quotes are on their own line.

### char, code points and length

```java title="char, code points and length"
public class Main {
    public static void main(String[] args) {
        String word = "Java17!";
        int letters = 0;
        int digits = 0;
        for (char c : word.toCharArray()) {
            if (Character.isLetter(c)) {
                letters++;
            } else if (Character.isDigit(c)) {
                digits++;
            }
        }
        System.out.println(letters + " letters, " + digits + " digits");
        System.out.println((int) 'A' + " " + (char) 66 + " " + Character.toUpperCase('q'));

        String cafe = "café";
        String emoji = "😀";
        System.out.println(cafe.length());
        System.out.println(emoji.length() + " " + emoji.codePointCount(0, emoji.length()));
        System.out.println("é".getBytes(java.nio.charset.StandardCharsets.UTF_8).length);
    }
}
```
```output
4 letters, 2 digits
65 B Q
4
2 1
2
```
> The emoji is one character to a reader, but two chars in a String, so length() returns 2. In UTF-8 the letter é takes two bytes. Always pass a charset when converting between strings and bytes.

### Conversions and number bases

```java title="Strings and numbers"
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        System.out.println(String.valueOf(42) + 1);              // "421"
        System.out.println(Integer.parseInt("42") + 1);          // 43
        System.out.println(Integer.toString(255, 2));            // binary text
        System.out.println(Integer.toHexString(255));
        System.out.println(Integer.parseInt("ff", 16));
        System.out.println(Double.parseDouble("3.5") * 2);

        char[] letters = "listen".toCharArray();
        Arrays.sort(letters);
        System.out.println(new String(letters));                 // sorted letters
        System.out.println(String.valueOf(letters).equals("eilnst"));
    }
}
```
```output
421
43
11111111
ff
255
7.0
eilnst
true
```
> Everything typed or read from a file starts as text. parseInt and parseDouble turn it into numbers, and throw NumberFormatException if the text is not a valid number.

### split, replaceAll and a first look at regex

```java title="Splitting and cleaning text"
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        System.out.println(Arrays.toString("a1b22c".split("\\d+")));
        System.out.println(Arrays.toString("  too   many   spaces ".trim().split("\\s+")));
        System.out.println("Programming".replaceAll("[aeiou]", "*"));
        System.out.println("2026-12-24".replace("-", "/"));
        System.out.println(Arrays.toString("a:b:c:d".split(":", 2)));    // at most 2 parts
    }
}
```
```output
[a, b, c]
[too, many, spaces]
Pr*gr*mm*ng
2026/12/24
[a, b:c:d]
```
> split and replaceAll take a regular expression, a pattern language covered in its own lesson. \\d+ means one or more digits and \\s+ means one or more whitespace characters. For plain text, replace is simpler and does no pattern matching.

### Why equal strings share a hash code

```java title="hashCode is computed from the characters"
public class Main {
    public static void main(String[] args) {
        System.out.println("hello".hashCode());
        System.out.println("Aa".hashCode() + " " + "BB".hashCode());   // a known collision
        System.out.println("Aa".equals("BB"));
    }
}
```
```output
99162322
2112 2112
false
```
> A string's hash code is computed from its characters (s[0]*31^(n-1) + ... + s[n-1]) and cached inside the object. Equal strings must have equal hash codes, but different strings can share one, so a HashMap always finishes with equals.

## Common mistakes and gotchas

**Comparing strings with `==`.** It may pass your quick test, because literals are pooled, and fail in production on input or concatenated text. Use `equals`, or `equalsIgnoreCase`.

**Ignoring the return value.** `s.trim();` and `s.replace("a", "b");` change nothing. Write `s = s.trim();`.

**`NullPointerException` from `variable.equals("x")`.** Write `"x".equals(variable)`, or use `Objects.equals`.

**Off-by-one in `substring`.** The end index is exclusive, and `substring(5, 2)` or an index beyond the length throws `StringIndexOutOfBoundsException`.

**`+=` in a loop** for large text: slow and wasteful. Use `StringBuilder`.

**Forgetting that `split` takes a regex.** `"a.b".split(".")` returns an empty array, because `.` matches any character. Escape it: `split("\\.")`, or use `Pattern.quote`. Trailing empty strings are dropped: `"a,b,,".split(",")` has length 2.

**`replace` versus `replaceAll`.** `replace` is literal text. `replaceAll("." , "x")` treats the first argument as a regex and replaces every character.

**Assuming `length()` is the number of visible characters.** Emoji and combined characters are counted in UTF-16 units.

**Case-insensitive comparisons using `toLowerCase()` without a locale.** In some locales (Turkish), `"I".toLowerCase()` is not `"i"`. Use `equalsIgnoreCase`, or `toLowerCase(Locale.ROOT)`.

**Treating `char` as text.** `'a' + 'b'` is an `int`. `"" + 'a' + 'b'` is `"ab"`.

**Concatenating inside a `printf` or SQL string with user input.** Building SQL by joining strings opens the door to SQL injection; use prepared statements (JDBC lesson).

**Using `String` for sensitive data you want to erase.** Strings cannot be wiped, because they are immutable; passwords are traditionally kept in a `char[]` that is cleared after use.

## Under the hood

**How a String is stored.** Since Java 9 ([JEP 254](https://openjdk.org/jeps/254), *compact strings*), a `String` holds a `byte[]` and a one-byte `coder` flag. If every character fits in Latin-1 (most English text), one byte per character is used; otherwise two bytes (UTF-16). This halves the memory of typical text. The class also keeps a cached `hash` field, filled in the first time `hashCode()` is called. `String` is `final` and its fields are private, which is what makes immutability a guarantee instead of a convention.

**The pool.** Literals are placed in the JVM's **string table**, a hash table on the heap. When a class is loaded, the literal `"hi"` is resolved to the pooled object the first time that code runs. `new String("hi")` makes an extra object that is not the pooled one, which is why it is almost never needed. `intern()` looks up (or adds) the pooled copy.

**Concatenation.** `"a" + b` with constants is evaluated by the compiler. With variables it compiles to an `invokedynamic` call (since Java 9, [JEP 280](https://openjdk.org/jeps/280)) that builds the result efficiently. That is good for a single expression, but a loop still creates a fresh string per pass.

**`switch` on strings.** The compiler switches on `hashCode()` and then confirms with `equals`, because different strings can collide, as `"Aa"` and `"BB"` do.

**`substring` copies.** Since Java 7u6, `substring` allocates a new array for the piece instead of sharing the original's. The old sharing was a memory leak when a tiny substring kept a huge string alive.

**`StringBuilder` internals.** It keeps a growable array, and when it is full it allocates a larger one (about double) and copies. Giving a capacity up front (`new StringBuilder(1000)`) avoids repeated growth when you know the size.

**Text blocks are normal strings.** The compiler strips the indentation and normalises line endings to `\n`, then stores an ordinary string constant, so there is no runtime cost.

## Best practices

* Compare with `equals`; put the literal on the left (`"yes".equals(x)`) or use `Objects.equals`.
* Use `isBlank()` (Java 11+) for "empty or only whitespace" checks, and `strip()` rather than `trim()` for Unicode whitespace.
* Build strings in a loop with `StringBuilder`; use `String.join` and `Collectors.joining` (later) for lists.
* Use text blocks (Java 15+) for multi-line text; use `formatted` or `String.format` for templates.
* Pass `StandardCharsets.UTF_8` whenever you convert between text and bytes.
* Use `Locale.ROOT` for case conversion of identifiers and protocol text, and `Locale.US`/`ROOT` for machine-readable number formats.
* Avoid `new String("...")`, and avoid `intern()` unless you have measured a benefit.
* Validate and trim input, and never build SQL or shell commands by concatenating user input.
* Prefer `char`-level work only for simple ASCII tasks; use code points for general text.
* Prefer `StringBuilder` over `StringBuffer` unless you need thread safety (and even then, prefer confining the builder to one thread).

## Practice

**Exercise 1.** Reverse a string using a `StringBuilder`, then again using a loop over its characters, and print both for `"stressed"`.

:::hint
`new StringBuilder(s).reverse().toString()`. For the loop, build from the last index down to 0.
:::

:::solution
```java
public class Main {
    static String reverse(String s) {
        StringBuilder sb = new StringBuilder();
        for (int i = s.length() - 1; i >= 0; i--) {
            sb.append(s.charAt(i));
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        String word = "stressed";
        System.out.println(new StringBuilder(word).reverse());
        System.out.println(reverse(word));
    }
}
```
```output
desserts
desserts
```
:::

**Exercise 2.** Write `static boolean isPalindrome(String s)` that ignores case and any character that is not a letter or digit. `"A man, a plan, a canal: Panama"` is a palindrome.

:::hint
Use two indexes that move towards each other and skip characters with `Character.isLetterOrDigit`.
:::

:::solution
```java
public class Main {
    static boolean isPalindrome(String s) {
        int left = 0;
        int right = s.length() - 1;
        while (left < right) {
            while (left < right && !Character.isLetterOrDigit(s.charAt(left))) {
                left++;
            }
            while (left < right && !Character.isLetterOrDigit(s.charAt(right))) {
                right--;
            }
            if (Character.toLowerCase(s.charAt(left)) != Character.toLowerCase(s.charAt(right))) {
                return false;
            }
            left++;
            right--;
        }
        return true;
    }

    public static void main(String[] args) {
        System.out.println(isPalindrome("A man, a plan, a canal: Panama"));
        System.out.println(isPalindrome("Java"));
        System.out.println(isPalindrome(""));
    }
}
```
```output
true
false
true
```
This runs in O(n) time with O(1) extra space, with no new strings created.
:::

**Exercise 3.** Write `static boolean isAnagram(String a, String b)` that is true when both strings contain the same letters in any order (ignore case). Give two approaches.

:::hint
Sorting both char arrays and comparing is simplest. Counting letters in an `int[26]` is faster.
:::

:::solution
```java
import java.util.Arrays;

public class Main {
    static boolean isAnagramSorted(String a, String b) {
        char[] x = a.toLowerCase().toCharArray();
        char[] y = b.toLowerCase().toCharArray();
        Arrays.sort(x);
        Arrays.sort(y);
        return Arrays.equals(x, y);                 // O(n log n)
    }

    static boolean isAnagramCounting(String a, String b) {
        if (a.length() != b.length()) {
            return false;
        }
        int[] counts = new int[26];
        for (char c : a.toLowerCase().toCharArray()) {
            counts[c - 'a']++;
        }
        for (char c : b.toLowerCase().toCharArray()) {
            if (--counts[c - 'a'] < 0) {
                return false;
            }
        }
        return true;                                 // O(n)
    }

    public static void main(String[] args) {
        System.out.println(isAnagramSorted("Listen", "Silent"));
        System.out.println(isAnagramCounting("Listen", "Silent"));
        System.out.println(isAnagramCounting("abc", "abd"));
    }
}
```
```output
true
true
false
```
The counting version assumes only the letters a to z; for general text use a `Map<Character, Integer>`.
:::

**Exercise 4.** Compress a string: `"aaabbc"` becomes `"a3b2c1"`.

:::hint
Walk through the string, counting the length of each run of equal characters, and append the character and the count to a `StringBuilder`.
:::

:::solution
```java
public class Main {
    static String compress(String s) {
        if (s.isEmpty()) {
            return s;
        }
        StringBuilder sb = new StringBuilder();
        int count = 1;
        for (int i = 1; i <= s.length(); i++) {
            if (i < s.length() && s.charAt(i) == s.charAt(i - 1)) {
                count++;
            } else {
                sb.append(s.charAt(i - 1)).append(count);
                count = 1;
            }
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        System.out.println(compress("aaabbc"));
        System.out.println(compress("a"));
        System.out.println(compress(""));
    }
}
```
```output
a3b2c1
a1

```
:::

**Exercise 5.** Capitalise the first letter of every word: `"the quick  brown fox"` becomes `"The Quick  Brown Fox"` (keep the double space).

:::hint
Walk through the characters. Remember whether the previous character was a space.
:::

:::solution
```java
public class Main {
    static String capitalizeWords(String s) {
        StringBuilder sb = new StringBuilder(s.length());
        boolean startOfWord = true;
        for (char c : s.toCharArray()) {
            if (c == ' ') {
                startOfWord = true;
                sb.append(c);
            } else if (startOfWord) {
                sb.append(Character.toUpperCase(c));
                startOfWord = false;
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        System.out.println(capitalizeWords("the quick  brown fox"));
    }
}
```
```output
The Quick  Brown Fox
```
:::

**Mini-challenge: Caesar cipher.** Write `static String shift(String text, int k)` that shifts every letter forward by `k` places in the alphabet (wrapping from `z` to `a`, preserving case) and leaves other characters unchanged. `shift("Hello, World!", 3)` is `"Khoor, Zruog!"`, and shifting by `-3` decodes it.

:::hint
For a lower-case letter: `(char) ('a' + Math.floorMod(c - 'a' + k, 26))`. Why `floorMod` and not `%`?
:::

:::solution
```java
public class Main {
    static String shift(String text, int k) {
        StringBuilder sb = new StringBuilder(text.length());
        for (char c : text.toCharArray()) {
            if (c >= 'a' && c <= 'z') {
                sb.append((char) ('a' + Math.floorMod(c - 'a' + k, 26)));
            } else if (c >= 'A' && c <= 'Z') {
                sb.append((char) ('A' + Math.floorMod(c - 'A' + k, 26)));
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        String secret = shift("Hello, World!", 3);
        System.out.println(secret);
        System.out.println(shift(secret, -3));
    }
}
```
```output
Khoor, Zruog!
Hello, World!
```
`%` would give a negative result for a negative shift, so the index could fall below `'a'`; `floorMod` always returns 0 to 25.
:::

## Quick quiz

**1.** What does this print? `String s = "abc"; s.concat("d"); System.out.println(s);`

:::answer
`abc`. Strings are immutable. `concat` returns a new string, which was discarded.
:::

**2.** How many objects are created by `String a = new String("hi");` if `"hi"` already exists in the pool?

:::answer
One new `String` object on the heap. The literal `"hi"` is already in the pool (it is created when the class is loaded if it was not there yet), and `new` creates a separate copy.
:::

**3.** Why is `"x".equals(s)` safer than `s.equals("x")`?

:::answer
If `s` is `null`, `s.equals("x")` throws `NullPointerException`, while `"x".equals(s)` simply returns `false`.
:::

**4.** When would you choose `StringBuilder` over `+`?

:::answer
When you build a string in a loop or from many pieces. `+` creates a new string each time, whereas a `StringBuilder` appends into one growable buffer.
:::

**5.** What does `"😀".length()` return, and why?

:::answer
`2`. The emoji is outside the basic multilingual plane, so it needs two UTF-16 code units (a surrogate pair). `codePointCount` returns `1`.
:::

## Interview corner

Strings are among the most common interview topics. See the [Interview Q&A](/interview) section for more.

* Why is `String` immutable? What are the advantages? (Fresher, very frequent.) *Thread safety, caching of the hash code, the string pool, security, safe use as map keys.*
* `==` versus `equals` for strings; what does `new String("a") == "a"` return? *`false`. Explain pool versus heap.*
* How many objects does `String s = new String("hello");` create? *Up to two (the literal, if not already pooled, and the copy).*
* `String` versus `StringBuilder` versus `StringBuffer`. *Immutable, mutable and fast, mutable and synchronized.*
* What is `intern()`, and when would you use it? *Rarely; you can mention memory-saving for many duplicate strings.*
* Reverse a string; check for a palindrome; check for an anagram; find the first non-repeating character; count character frequencies; compress a string. (Coding warm-ups. State time and space complexity.)
* Why can a `String` be used safely as a `HashMap` key? *Immutability gives a stable `hashCode`.*
* How does `switch` work on strings? *`hashCode`, then `equals`.*
* What is a text block, and in which version was it added? *Java 15.*
* Why is a `char[]` preferred for passwords? *A `String` stays in memory until garbage collected and cannot be wiped.*

## Summary

* A `String` is an immutable sequence of characters; its methods return new strings, so use the result.
* Literals are pooled, so `==` can look right by luck. Compare text with `equals` (literal first, or `Objects.equals`).
* Use `StringBuilder` for building text in loops; `StringBuffer` is legacy.
* Text blocks (Java 15+) hold multi-line text; `formatted` and `String.format` fill templates.
* `char` is a UTF-16 unit, so `length()` is not always the number of visible characters; pass a charset when converting to bytes.
* Compact strings (Java 9+) store Latin-1 text as one byte per character.

Next: [Debugging and Reading Stack Traces](lesson:debugging-and-stack-traces).

## References

* [Java SE 25 API: java.lang.String](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/String.html)
* [Java SE 25 API: java.lang.StringBuilder](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/StringBuilder.html)
* [JEP 378: Text Blocks](https://openjdk.org/jeps/378) (Java 15)
* [JEP 254: Compact Strings](https://openjdk.org/jeps/254) (Java 9)
* [JEP 280: Indify String Concatenation](https://openjdk.org/jeps/280) (Java 9)
* [Java Language Specification, SE 25: String literals and the string pool (section 3.10.5 and 3.10.6)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html#jls-3.10.5)
