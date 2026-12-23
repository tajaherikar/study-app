---
title: Regular Expressions
description: Match, validate, extract and replace text with java.util.regex, using Pattern, Matcher, groups, quantifiers, anchors and flags, and know the pitfalls such as escaping and catastrophic backtracking.
difficulty: INTERMEDIATE
estimatedTime: 75
order: 37
---

## Why this matters

Plenty of text work is awkward with plain `String` methods: "is this an e-mail address?", "pull every number out of a log line", "replace all runs of spaces with one space", "split on commas but ignore the whitespace around them". A **regular expression** (regex) describes a text pattern compactly, and the same syntax works in almost every language and tool, so what you learn here carries over to editors, `grep` and the command line. Regex is also a classic interview topic (validate a phone number, find duplicates) and a classic source of bugs (over-matching, escaping mistakes, performance disasters).

## Prerequisites

* [Strings and Text](lesson:strings-and-text): `matches`, `split` and `replaceAll` are `String` methods.
* [Exceptions](lesson:exceptions): an invalid pattern throws `PatternSyntaxException`.
* [Streams: Pipelines and Basic Operations](lesson:streams-pipelines-and-basic-operations): `Matcher.results()` returns a stream.

## Concept: What a pattern is

A regex is a string of **ordinary characters**, which match themselves, and **special characters** (metacharacters), which have a meaning. The pattern `cat` matches the text "cat". The pattern `c.t` matches "cat", "cot", "c9t", because `.` means "any one character".

| Syntax | Meaning |
|---|---|
| `.` | any character except a line break |
| `\d` `\D` | a digit / a non-digit |
| `\w` `\W` | a word character (letter, digit, underscore) / its opposite |
| `\s` `\S` | whitespace / non-whitespace |
| `[abc]` `[^abc]` `[a-z0-9]` | one character from the set / not from the set / a range |
| `^` `$` | start / end of the input (or of a line in MULTILINE mode) |
| `\b` | a word boundary |
| `a|b` | alternation: `a` or `b` |
| `( ... )` | a **group**: groups for quantifiers and captures what it matches |
| `(?<name> ... )` | a **named** group |
| `(?: ... )` | a non-capturing group |

**Quantifiers** say how often the thing before them may repeat:

| Quantifier | Meaning |
|---|---|
| `?` | zero or one |
| `*` | zero or more |
| `+` | one or more |
| `{n}` `{n,}` `{n,m}` | exactly n / at least n / between n and m |

Quantifiers are **greedy** by default (match as much as possible). Add `?` (`.*?`) for **lazy** (as little as possible), or `+` (`.*+`) for **possessive** (no backtracking).

## Concept: Escaping twice

In a regex a literal dot is `\.`. But in a Java **string literal** a backslash must itself be escaped, so you write `"\\."`. The pattern for "one or more digits" is `\d+` in regex notation and `"\\d+"` in Java source. Java text blocks (`"""`) reduce the doubling a little, and `Pattern.quote(text)` turns arbitrary text into a literal pattern.

## Concept: Pattern and Matcher

* **`Pattern`**: a compiled regex (immutable, thread-safe, reusable).
* **`Matcher`**: a stateful object that applies a `Pattern` to one input and tracks where it is.

The questions you can ask a `Matcher`:

| Method | Question |
|---|---|
| `matches()` | does the **whole** input match? |
| `find()` | is there a match **somewhere** (call again for the next one)? |
| `lookingAt()` | does the input **start** with a match? |
| `group()`, `group(n)`, `group("name")` | what text did it match? |
| `start()`, `end()` | where? |
| `replaceAll(...)`, `results()` | transform, or stream all matches |

The `String` shortcuts `s.matches(regex)`, `s.replaceAll(regex, repl)`, `s.split(regex)` compile the pattern on every call; for repeated use, keep a `static final Pattern`.

## Code examples

### matches versus find

```java title="Whole-input versus search"
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class Main {
    public static void main(String[] args) {
        Pattern digits = Pattern.compile("\\d+");

        System.out.println(digits.matcher("2025").matches());
        System.out.println(digits.matcher("year 2025").matches());
        System.out.println(digits.matcher("year 2025").find());
        System.out.println("2025".matches("\\d{4}"));
        System.out.println("20a5".matches("\\d{4}"));

        Matcher m = digits.matcher("a1 b22 c333");
        while (m.find()) {
            System.out.println(m.group() + " at " + m.start() + "-" + m.end());
        }
    }
}
```
```output
true
false
true
true
false
1 at 1-2
22 at 4-6
333 at 8-11
```
> matches() requires the entire input to fit the pattern (there is an implicit anchor at both ends), while find() looks for the pattern anywhere. Calling find() in a loop walks through successive matches; start() is inclusive and end() exclusive, like substring.

### Groups: capturing parts of a match

```java title="Capturing groups and named groups"
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class Main {
    public static void main(String[] args) {
        Pattern date = Pattern.compile("(\\d{4})-(\\d{2})-(\\d{2})");
        Matcher m = date.matcher("Released on 2025-03-15.");
        if (m.find()) {
            System.out.println(m.group(0));
            System.out.println(m.group(1) + " / " + m.group(2) + " / " + m.group(3));
            System.out.println(m.groupCount());
        }

        Pattern named = Pattern.compile("(?<user>[\\w.]+)@(?<host>[\\w.]+)");
        Matcher e = named.matcher("write to ada@example.com today");
        if (e.find()) {
            System.out.println(e.group("user"));
            System.out.println(e.group("host"));
        }
    }
}
```
```output
2025-03-15
2025 / 03 / 15
3
ada
example.com
```
> Groups are numbered by their opening parenthesis from left to right, and group(0) is the whole match. Named groups are self-documenting and survive when you add another group in front, so prefer them in anything non-trivial.

### Quantifiers: greedy versus lazy

```java title="Greedy and lazy quantifiers"
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class Main {
    public static void main(String[] args) {
        String html = "<b>bold</b> and <i>italic</i>";

        Matcher greedy = Pattern.compile("<.+>").matcher(html);
        greedy.find();
        System.out.println(greedy.group());

        Matcher lazy = Pattern.compile("<.+?>").matcher(html);
        while (lazy.find()) {
            System.out.print(lazy.group() + " ");
        }
        System.out.println();

        System.out.println("aaa".matches("a{2,3}") + " " + "a".matches("a{2,3}") + " " + "".matches("a*"));
    }
}
```
```output
<b>bold</b> and <i>italic</i>
<b> </b> <i> </i> 
true false true
```
> The greedy .+ grabs as much as it can, then backs off only as far as needed to still match the final >, so one match covers nearly everything. The lazy .+? stops at the first possible >. (For real HTML use a proper parser; regex cannot handle nested structure.)

### Replace and split

```java title="replaceAll, backreferences and split"
public class Main {
    public static void main(String[] args) {
        System.out.println("a   b \t c".replaceAll("\\s+", " "));
        System.out.println("2025-03-15".replaceAll("(\\d{4})-(\\d{2})-(\\d{2})", "$3/$2/$1"));
        System.out.println("x1y22z".replaceAll("\\d", "#"));
        System.out.println("Hello World".replaceAll("(?i)o", "0"));

        System.out.println(java.util.Arrays.toString("a, b,c ,  d".split("\\s*,\\s*")));
        System.out.println(java.util.Arrays.toString("one1two22three".split("\\d+")));
        System.out.println("price: $5".replaceAll("\\$", "USD "));
        System.out.println("1.2.3".split(".").length);
        System.out.println("1.2.3".split("\\.").length);
    }
}
```
```output
a b c
15/03/2025
x#y##z
Hell0 W0rld
[a, b, c, d]
[one, two, three]
price: USD 5
0
3
```
> In the replacement string, $1, $2 ... refer to the captured groups, and the literal dollar sign must itself be escaped (\\$ in the pattern; use Matcher.quoteReplacement when the replacement is user text). The inline flag (?i) makes the rest of the pattern case-insensitive. The last two lines show the classic bug: split(".") treats the dot as "any character", so every character is a separator and all the (empty) parts are discarded, giving an array of length 0.

### Validation with anchors

```java title="Validating input"
import java.util.regex.Pattern;

public class Main {
    static final Pattern POSTCODE = Pattern.compile("\\d{4}");
    static final Pattern USERNAME = Pattern.compile("[a-z][a-z0-9_]{2,11}");
    static final Pattern HEX_COLOR = Pattern.compile("#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})");

    public static void main(String[] args) {
        System.out.println(POSTCODE.matcher("0150").matches() + " " + POSTCODE.matcher("150").matches());
        System.out.println(USERNAME.matcher("ada_99").matches() + " " + USERNAME.matcher("9ada").matches()
                + " " + USERNAME.matcher("ab").matches());
        System.out.println(HEX_COLOR.matcher("#fff").matches() + " " + HEX_COLOR.matcher("#12ab9F").matches()
                + " " + HEX_COLOR.matcher("#12ab").matches());
    }
}
```
```output
true false
true false false
true true false
```
> Compile patterns once into static final fields and use matches() for validation, so there is no need for ^ and $. A validation regex is a whitelist: describe exactly what is allowed. Note that perfect e-mail validation with a regex is famously impractical; a simple structural check plus a confirmation e-mail is the real-world solution.

### Flags

```java title="Case-insensitive, multiline and dotall"
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class Main {
    public static void main(String[] args) {
        System.out.println(Pattern.compile("java", Pattern.CASE_INSENSITIVE).matcher("I like JAVA").find());

        String text = "first\nsecond\nthird";
        Matcher lines = Pattern.compile("^\\w+$", Pattern.MULTILINE).matcher(text);
        int count = 0;
        while (lines.find()) {
            count++;
        }
        System.out.println(count);

        System.out.println(Pattern.compile("a.b").matcher("a\nb").matches());
        System.out.println(Pattern.compile("a.b", Pattern.DOTALL).matcher("a\nb").matches());
    }
}
```
```output
true
3
false
true
```
> CASE_INSENSITIVE ignores case, MULTILINE makes ^ and $ match at every line, and DOTALL lets the dot match line breaks. They can be combined with | or written inline as (?i), (?m), (?s).

### Streaming all matches

```java title="Matcher.results and tokens"
import java.util.List;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;

public class Main {
    public static void main(String[] args) {
        String log = "id=7 ok; id=42 fail; id=100 ok";

        List<Integer> ids = Pattern.compile("id=(\\d+)").matcher(log).results()
                .map(r -> Integer.parseInt(r.group(1)))
                .toList();
        System.out.println(ids);

        long ok = Pattern.compile("\\bok\\b").matcher(log).results().count();
        System.out.println(ok);

        System.out.println(Pattern.compile(";\\s*").splitAsStream(log).map(String::trim).toList());
        System.out.println(Pattern.compile("\\d+").asPredicate().test("abc9"));
        MatchResult first = Pattern.compile("\\d+").matcher(log).results().findFirst().orElseThrow();
        System.out.println(first.group());
    }
}
```
```output
[7, 42, 100]
2
[id=7 ok, id=42 fail, id=100 ok]
true
7
```
> results() (Java 9) turns the matches into a Stream, which composes naturally with map, filter and count. The \b word boundary stops "ok" from matching inside longer words. asPredicate() uses find() and is handy in filter calls.

### Transforming each match

```java title="replaceAll with a function"
import java.util.regex.Pattern;

public class Main {
    public static void main(String[] args) {
        String text = "3 apples and 12 pears";

        String doubled = Pattern.compile("\\d+").matcher(text)
                .replaceAll(r -> String.valueOf(Integer.parseInt(r.group()) * 2));
        System.out.println(doubled);

        String title = Pattern.compile("\\b[a-z]").matcher("the quick fox")
                .replaceAll(r -> r.group().toUpperCase());
        System.out.println(title);
    }
}
```
```output
6 apples and 24 pears
The Quick Fox
```
> The replaceAll overload that takes a Function<MatchResult, String> (Java 9) computes each replacement from the match, which a plain replacement string cannot do.

### Catastrophic backtracking

```java title="Nested quantifiers can explode"
import java.util.regex.Pattern;

public class Main {
    public static void main(String[] args) {
        String input = "aaaaaaaaaaaaaaaaaaaaaaaa!";           // 24 a's and no match possible

        long start = System.nanoTime();
        boolean bad = Pattern.compile("(a+)+b").matcher(input).matches();
        long badMs = (System.nanoTime() - start) / 1_000_000;

        start = System.nanoTime();
        boolean good = Pattern.compile("a+b").matcher(input).matches();
        long goodMs = (System.nanoTime() - start) / 1_000_000;

        System.out.println(bad + " " + good);
        System.out.println("nested quantifier is much slower: " + (badMs > goodMs));
    }
}
```
```output
false false
nested quantifier is much slower: true
```
> The pattern (a+)+b can split the run of a's between the inner and outer plus in an exponential number of ways, and the engine tries them all before giving up. Each extra a roughly doubles the time. With a few dozen characters, one request could freeze a server (a ReDoS, regular-expression denial of service). Avoid nested quantifiers over the same characters, prefer simple patterns, limit the input length, and use possessive quantifiers or atomic groups where backtracking is not needed.

## Common mistakes and gotchas

**Forgetting to double the backslash.** `"\d+"` does not compile (illegal escape); write `"\\d+"`.

**Unescaped metacharacters.** `.`, `$`, `|`, `(`, `?`, `*`, `+`, `[` , `{` and `^` need a backslash, or `Pattern.quote(...)` for user-supplied text. `"a.b".split(".")` is the classic.

**Confusing `matches()` and `find()`.** `matches` needs the whole input; `find` searches.

**Calling `group()` without a successful `find()` or `matches()`.** `IllegalStateException: No match found`.

**Recompiling the pattern in a loop.** `String.matches` and `replaceAll` compile each time. Use a `static final Pattern`.

**Greedy over-matching.** `<.+>` swallows too much; use a lazy quantifier or a negated class (`<[^>]+>`).

**Locale and Unicode.** `\w` and `\d` match only ASCII letters and digits by default. Use `\p{L}` for any letter or the `UNICODE_CHARACTER_CLASS` flag for international text.

**Using regex for nested or recursive formats** (HTML, JSON, programming languages, balanced parentheses). Use a parser.

**Over-engineering e-mail, URL or phone validation.** Use a library or a simple check plus confirmation.

**Catastrophic backtracking.** Nested quantifiers such as `(a+)+`, `(a|aa)+`, `(.*)*` on untrusted input.

**Sharing a `Matcher` between threads.** `Pattern` is thread-safe; `Matcher` is not.

**Special characters in the replacement string.** `$` and `\` have meaning; use `Matcher.quoteReplacement`.

**Write-only patterns.** A 200-character regex nobody can read. Use named groups, split the pattern into parts, add comments (flag `COMMENTS` / `(?x)`), and test it.

## Under the hood

**Compilation.** `Pattern.compile` parses the regex into a graph of nodes (character, class, group, loop, branch). `Matcher` walks that graph over the input.

**Backtracking engine.** Java uses a **backtracking** matcher, not a finite automaton. At each choice (an alternation, or a quantifier that can match more or less) it picks one option and remembers the others; if the rest of the pattern fails, it **backtracks** to the last choice and tries the next one. This makes the engine flexible (backreferences, lookaround) but means that the running time can be **exponential** for ambiguous patterns.

```text
(a+)+b on "aaa!":   tries  (aaa)  fail
                           (aa)(a)  fail
                           (a)(aa)  fail
                           (a)(a)(a)  fail   ... 2^(n-1) splits
```

**Greedy, lazy, possessive.** A greedy quantifier first takes the maximum and gives characters back one by one. A lazy one starts with the minimum and takes more only when the rest fails. A **possessive** quantifier (`a++`) takes the maximum and never gives back, which removes the backtracking, and an **atomic group** `(?>...)` does the same for a sub-pattern. They both make failing matches fast.

**Lookaround.** `(?=...)` and `(?!...)` (lookahead) and `(?<=...)` and `(?<!...)` (lookbehind) test the surroundings **without consuming** characters: `\d+(?= EUR)` matches the digits only if " EUR" follows, and does not include it.

**Unicode.** Patterns work on UTF-16 code units, with code points handled correctly for supplementary characters. `\p{L}` (letter), `\p{Lu}` (upper case) and `\p{IsGreek}` use Unicode properties.

**Cost model.** Compiling is relatively expensive; matching a compiled pattern is cheap for simple patterns. `String.split` has a fast path for single-character, non-special separators that avoids regex entirely, which is why `"a,b".split(",")` is fast but `split("\\s*,\\s*")` goes through the engine.

**Timeouts.** The JDK has no built-in timeout, so a defence against ReDoS is to bound the input length, or to wrap the input in a `CharSequence` that checks the elapsed time in `charAt`.

## Best practices

* Compile once: `private static final Pattern P = Pattern.compile(...)`.
* Use `matches()` for validation and `find()` for extraction.
* Prefer **named groups** and a short comment above any non-trivial pattern.
* Use **text blocks** or constants to keep patterns readable, and `Pattern.quote` for literal user input.
* Make patterns **specific**: negated classes (`[^,]*`) instead of `.*`, and lazy quantifiers only where needed.
* Never run complicated patterns on **untrusted, unbounded input**; limit the length and avoid nested quantifiers.
* For structured formats use the right parser, and for simple jobs use `String` methods (`contains`, `startsWith`, `split(",")`) instead of regex.
* Test patterns with positive and negative examples (the examples in a unit test are the best documentation).
* Remember `\w`, `\d` and `\b` are ASCII-only unless you ask for Unicode.

## Practice

**Exercise 1.** Which of `"cat"`, `"cart"`, `"ct"`, `"caat"` does the pattern `ca?t` match entirely? Print the four results.

:::solution
```java
public class Main {
    public static void main(String[] args) {
        for (String s : new String[] {"cat", "cart", "ct", "caat"}) {
            System.out.println(s + " " + s.matches("ca?t"));
        }
    }
}
```
```output
cat true
cart false
ct true
caat false
```
`a?` means zero or one `a`, so `cat` and `ct` match, but `cart` has another letter and `caat` has two `a`s.
:::

**Exercise 2.** Extract all the words that start with a capital letter from `"Ada met Bo in Oslo on Monday"` and print them.

:::hint
`\\b[A-Z]\\w*` and `Matcher.results()`.
:::

:::solution
```java
import java.util.List;
import java.util.regex.Pattern;

public class Main {
    public static void main(String[] args) {
        List<String> words = Pattern.compile("\\b[A-Z]\\w*")
                .matcher("Ada met Bo in Oslo on Monday")
                .results()
                .map(r -> r.group())
                .toList();
        System.out.println(words);
    }
}
```
```output
[Ada, Bo, Oslo, Monday]
```
:::

**Exercise 3.** Swap the first and last name in `"Lovelace, Ada"` to give `"Ada Lovelace"` using one `replaceAll`.

:::solution
```java
public class Main {
    public static void main(String[] args) {
        String name = "Lovelace, Ada";
        System.out.println(name.replaceAll("(\\w+),\\s*(\\w+)", "$2 $1"));
    }
}
```
```output
Ada Lovelace
```
Group 1 captures the surname and group 2 the first name; `$2 $1` writes them back in the opposite order.
:::

**Exercise 4.** Fix the bug: the program should print `3`, but it prints `0`.

```java
public class Main {
    public static void main(String[] args) {
        System.out.println("a.b.c".split(".").length);
    }
}
```

:::solution
`split` takes a regex, and an unescaped `.` matches every character, so everything is a separator and the empty strings are dropped. Escape the dot (or use `Pattern.quote(".")`):

```java
public class Main {
    public static void main(String[] args) {
        System.out.println("a.b.c".split("\\.").length);
    }
}
```
```output
3
```
:::

**Exercise 5.** Write a pattern for a simple Norwegian-style phone number: an optional `+47`, an optional space, and then exactly eight digits. Test it on `+47 12345678`, `12345678`, `1234567` and `+4712345678`.

:::solution
```java
import java.util.regex.Pattern;

public class Main {
    static final Pattern PHONE = Pattern.compile("(\\+47 ?)?\\d{8}");

    public static void main(String[] args) {
        for (String s : new String[] {"+47 12345678", "12345678", "1234567", "+4712345678"}) {
            System.out.println(s + " -> " + PHONE.matcher(s).matches());
        }
    }
}
```
```output
+47 12345678 -> true
12345678 -> true
1234567 -> false
+4712345678 -> true
```
The optional group `(\+47 ?)?` contains an optional space, and `matches()` anchors the pattern at both ends, so seven digits are rejected.
:::

**Mini-challenge: log parser.** Parse these lines of the form `2025-03-15 ERROR [db] Connection lost`, `2025-03-15 INFO [web] Started`, `2025-03-16 ERROR [web] Timeout`. Using named groups, print for each `ERROR` line `component: message`. Then print how many lines are errors.

:::hint
`(?<date>\\d{4}-\\d{2}-\\d{2}) (?<level>[A-Z]+) \\[(?<component>\\w+)\\] (?<message>.+)`.
:::

:::solution
```java
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class Main {
    static final Pattern LINE = Pattern.compile(
            "(?<date>\\d{4}-\\d{2}-\\d{2}) (?<level>[A-Z]+) \\[(?<component>\\w+)\\] (?<message>.+)");

    public static void main(String[] args) {
        List<String> lines = List.of(
                "2025-03-15 ERROR [db] Connection lost",
                "2025-03-15 INFO [web] Started",
                "2025-03-16 ERROR [web] Timeout");

        int errors = 0;
        for (String line : lines) {
            Matcher m = LINE.matcher(line);
            if (m.matches() && m.group("level").equals("ERROR")) {
                System.out.println(m.group("component") + ": " + m.group("message"));
                errors++;
            }
        }
        System.out.println(errors + " errors");
    }
}
```
```output
db: Connection lost
web: Timeout
2 errors
```
Named groups make the extraction code self-explanatory. In a real application a lines that does not match would be logged or counted instead of silently skipped.
:::

## Quick quiz

**1.** What is the difference between `matches()` and `find()`?

:::answer
`matches()` is true only if the entire input matches the pattern. `find()` looks for the pattern anywhere in the input and can be called repeatedly to get successive matches.
:::

**2.** Why do you write `"\\d+"` in Java?

:::answer
The regex is `\d+`, but a backslash in a Java string literal must itself be escaped, so each regex backslash is written as two.
:::

**3.** What is the difference between `.*` and `.*?`?

:::answer
`.*` is greedy and matches as many characters as possible; `.*?` is lazy and matches as few as possible while still allowing the overall match.
:::

**4.** What is a capturing group and how do you read it?

:::answer
A part of the pattern in parentheses whose matched text is remembered. Read it from the `Matcher` with `group(n)` by number or `group("name")` for a named group `(?<name>...)`; `group(0)` is the whole match.
:::

**5.** What is catastrophic backtracking?

:::answer
When an ambiguous pattern with nested quantifiers (for example `(a+)+b`) fails on a long input, the engine tries exponentially many ways to split it, so the match takes enormous time. It can be exploited as a denial of service.
:::

## Interview corner

* `Pattern` versus `Matcher`; `matches` versus `find` versus `lookingAt`. (Common.) *Compiled and thread-safe versus stateful; whole, anywhere, prefix.*
* Write a regex to validate X (an IP address, a date, a password rule, a hex colour). (Very common.) *Be careful about anchors, ranges and escaping; mention that e-mail validation is a poor fit.*
* What are greedy, lazy and possessive quantifiers? *Maximum with backtracking, minimum, maximum without backtracking.*
* What is catastrophic backtracking and how do you prevent it? (Senior.) *Backtracking engine; avoid nested quantifiers, limit input, possessive/atomic.*
* Why is `String.matches` in a loop slow? *Recompiles the pattern each time.*
* What are lookahead and lookbehind? *Zero-width assertions.*
* How do you replace using the matched text? *`$1` and `replaceAll(Function)`.*
* When should you not use regex? *Nested formats, simple searches, complex validation; use parsers or plain `String` methods.*

## Summary

* A regex describes a text pattern; Java compiles it into a **`Pattern`** and applies it with a **`Matcher`** (`matches`, `find`, `group`, `start`, `end`, `results`, `replaceAll`).
* Core syntax: character classes (`\d`, `\w`, `\s`, `[a-z]`), anchors (`^`, `$`, `\b`), quantifiers (`?`, `*`, `+`, `{n,m}`, greedy, lazy, possessive), groups (numbered, named, non-capturing) and alternation.
* In Java source every regex backslash is doubled; use `Pattern.quote` for literal text.
* `String.matches`, `replaceAll` and `split` are convenient; compile a `static final Pattern` for repeated use.
* Beware over-matching, ASCII-only `\w`, and catastrophic backtracking on untrusted input.
* Choose a parser for nested formats and plain `String` methods for simple tasks.

Next: [Wrapper Classes and Autoboxing](lesson:wrapper-classes-and-autoboxing).

## References

* [Java SE 25 API: `Pattern`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/regex/Pattern.html) (the full syntax summary and flags) and [`Matcher`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/regex/Matcher.html)
* [Oracle Java tutorial: Regular Expressions](https://docs.oracle.com/javase/tutorial/essential/regex/index.html)
* [OWASP: Regular expression Denial of Service (ReDoS)](https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS)
