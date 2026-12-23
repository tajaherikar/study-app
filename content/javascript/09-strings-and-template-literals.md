---
title: Strings and Template Literals
description: Create and transform text with string methods and template literals, and understand UTF-16, Unicode normalization, comparison and sorting so that text handling works for every language.
difficulty: BEGINNER
estimatedTime: 60
order: 9
---

## Why this matters

Almost everything a program receives from the outside world is text: user input, file contents, URLs, JSON, HTML. Strings are also where programs first meet the real world's complexity, because "a character" is not as simple as it looks. Knowing the string methods saves you from writing loops by hand, and knowing how JavaScript represents text (UTF-16) saves you from bugs with emoji, accents and sorting in languages other than English.

## Prerequisites

* [Functions and Closures](lesson:functions-and-closures): you can define functions and use callbacks.

## Concept: Creating strings

A string is a sequence of characters written in `'single'` quotes, `"double"` quotes or `` `backticks` ``. Single and double quotes are identical. Use whichever avoids escaping, and use one style throughout a project.

**Escape sequences** start with a backslash: `\n` (new line), `\t` (tab), `\\` (a backslash), `\"` and `\'`, `\u00e9` (a character by its code), `\u{1F600}` (any code point).

**Template literals** (ES2015) use backticks and add three things:

* **Interpolation:** `${expression}` inserts the value of any expression, converted to text.
* **Multi-line text** is allowed directly, with the line breaks kept.
* **Tags:** a function written before the backticks receives the text pieces and the values separately, which is how libraries build safe SQL queries, styled components and translations.

`String.raw` is a built-in tag that keeps backslashes as written, which is handy for Windows paths and regular expression sources.

## Concept: Strings are immutable sequences

A string is a read-only sequence. You can **read** characters with an index (`text[0]`) or `at(index)`, where `at(-1)` counts from the end. You cannot **change** a character: `text[0] = "x"` fails (it throws in strict code and is ignored otherwise). Every method that "changes" a string returns a **new** string and leaves the original alone.

`length` is the number of **UTF-16 code units**, not always the number of visible characters (see below).

## Concept: The string methods you will use constantly

| Task | Methods |
|---|---|
| Find | `indexOf`, `lastIndexOf` (position or `-1`), `includes`, `startsWith`, `endsWith`, `search`, `match`, `matchAll` |
| Extract | `slice(start, end)` (negative counts from the end), `substring`, `at`, `charAt` |
| Change case | `toUpperCase`, `toLowerCase`, `toLocaleUpperCase` |
| Clean up | `trim`, `trimStart`, `trimEnd` |
| Pad and repeat | `padStart`, `padEnd`, `repeat` |
| Split and join | `split(separator)`, array `join(separator)` |
| Replace | `replace` (the first match), `replaceAll` (ES2021) |
| Compare | `localeCompare`, `<`, `>`, `===` |
| Unicode | `codePointAt`, `String.fromCodePoint`, `normalize`, `isWellFormed`, `toWellFormed` (ES2024) |

`replace` and `split` accept a **regular expression** as well as plain text. Regular expressions have their own lesson. `slice` is the method to prefer over `substring` and the legacy `substr`.

## Concept: Unicode, UTF-16 and what a character is

JavaScript strings are sequences of **UTF-16 code units**, 16 bits each. Characters in the first 65,536 code points (most letters of most languages) take one unit. The rest, including most emoji, take **two** units called a **surrogate pair**. That is why `"😀".length` is `2`. Iterating with `for...of` or spreading `[...text]` walks **code points**, so the emoji counts once.

Even a code point is not always what a reader calls a character. A **grapheme cluster** is what the eye sees as one character, and it can be several code points: `é` can be a single code point or `e` followed by a combining accent, and the family emoji 👨‍👩‍👧 is several people joined by invisible joiners. Two strings that look identical can therefore be **different** until you **normalize** them (`normalize("NFC")`). To count what a human sees, use `Intl.Segmenter`.

## Concept: Comparing and sorting text

`<` and `>` compare **code units**, so uppercase letters come before lowercase ones (`"B" < "a"`), and accented letters come after `z`. That is not alphabetical order in any language. For text that people read, use **`localeCompare`** or `Intl.Collator`, which follow the rules of a language: `["é", "z", "a"].sort((a, b) => a.localeCompare(b))`. The result depends on the locale you pass: in German `ä` sorts next to `a`, in Swedish it sorts after `z`.

## Code examples

### Reading and slicing

```javascript title="Indexes, slice and immutability"
const s = "JavaScript";
console.log(s.length, s[0], s.at(-1), s.charAt(4));
console.log(s.indexOf("S"), s.indexOf("z"), s.lastIndexOf("a"));
console.log(s.slice(0, 4), s.slice(-6), s.slice(4, -2));

try {
  s[0] = "j";
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}
console.log(s);
```
```output
10 J t S
4 -1 3
Java Script Scri
TypeError: Cannot assign to read only property '0' of string 'JavaScript'
JavaScript
```
> `slice(start, end)` stops before `end`, and a negative number counts from the end. `indexOf` returns `-1` for "not found", never `undefined` or `false`. The assignment fails and the string is unchanged.

### Searching, cleaning and transforming

```javascript title="The everyday methods"
const s = "JavaScript";
console.log(s.toUpperCase(), s.toLowerCase());
console.log("[" + "  pad ".trim() + "]", "[" + "  pad ".trimStart() + "]", "[" + "  pad ".trimEnd() + "]");
console.log("7".padStart(3, "0"), "ab".padEnd(5, "-"), "ha".repeat(3));
console.log(s.includes("Script"), s.startsWith("Java"), s.endsWith("pt"), s.startsWith("Script", 4));
console.log("one two one".replace("one", "1"));
console.log("one two one".replaceAll("one", "1"));
console.log("a.b.c".replaceAll(".", "/"));
```
```output
JAVASCRIPT javascript
[pad] [pad ] [  pad]
007 ab--- hahaha
true true true true
1 two one
1 two 1
a/b/c
```
> `replace` with a string changes only the first match, and `replaceAll` changes every one. `padStart` is the standard way to format numbers such as `07` or `0042`.

### Splitting and joining

```javascript title="split and join"
console.log("a,b,,c".split(","));
console.log("abc".split(""));
console.log("a1b2c3".split(/\d/));
console.log("x".split(","));
console.log("2024-05-17".split("-").map(Number));
console.log("line1\r\nline2".split(/\r?\n/));

const words = "the quick brown fox".split(" ");
console.log(words.map((w) => w[0].toUpperCase() + w.slice(1)).join(" "));
console.log([..."hello"].reverse().join(""));
```
```output
[ 'a', 'b', '', 'c' ]
[ 'a', 'b', 'c' ]
[ 'a', 'b', 'c', '' ]
[ 'x' ]
[ 2024, 5, 17 ]
[ 'line1', 'line2' ]
The Quick Brown Fox
olleh
```
> Two separators in a row give an empty string in between, and splitting on a separator that is not present gives an array with the whole text. `split` and `join` are opposites, and together they implement most small text transformations. Reversing by spreading keeps code points together.

### Template literals

```javascript title="Interpolation, multiple lines and tags"
const name = "Ada";
const count = 3;

console.log(`Hi ${name}, you have ${count} new ${count === 1 ? "message" : "messages"}; ${count * 2} total`);
console.log(`line 1
line 2`);
console.log(String.raw`C:\new\table`, `\${not interpolated}`);

function tag(strings, ...values) {
  return strings.raw.join("|") + " :: " + values.join(",");
}
console.log(tag`a${1}b${2}c`);
console.log(`${[1, 2]} and ${{}} and ${null} and ${undefined}`);
```
```output
Hi Ada, you have 3 new messages; 6 total
line 1
line 2
C:\new\table ${not interpolated}
a|b|c :: 1,2
1,2 and [object Object] and null and undefined
```
> Anything inside `${ }` is a normal expression, including a function call or a ternary. A tag function gets the literal parts (`strings`) and the values separately. Values are converted with the usual string conversion, so an object becomes `[object Object]`: format objects deliberately.

### Escapes

```javascript title="Escape sequences"
console.log("tab\there", 'it\'s', "quote\"s", "back\\slash");
console.log("\u00e9 \u{1F600}", "a\nb");
```
```output
tab	here it's quote"s back\slash
é 😀 a
b
```
> The tab is printed as whitespace, `\u00e9` is the letter é and `\u{1F600}` is an emoji.

### Unicode and counting characters

```javascript title="Code units, code points and graphemes"
console.log("😀".length, [..."😀"].length, "😀".codePointAt(0), "😀".charCodeAt(0));
console.log(String.fromCodePoint(128512));

const composed = "\u00e9";
const decomposed = "e\u0301";
console.log(composed === decomposed, composed.length, decomposed.length);
console.log(composed === decomposed.normalize("NFC"));

const family = "👨‍👩‍👧";
console.log(family.length, [...family].length);
console.log([...new Intl.Segmenter().segment(family)].length);

console.log("ab\uD800".isWellFormed(), "ab\uD800".toWellFormed());
```
```output
2 1 128512 55357
😀
false 1 2
true
8 5
1
false ab�
```
> The emoji is one code point but two code units. `é` can be written in two ways that look the same and are not `===` until normalized. The family emoji is five code points (three people and two joiners) and eight code units, but one **grapheme**, which only `Intl.Segmenter` counts correctly. The last line shows an unpaired surrogate, which is not valid text: `toWellFormed` replaces it with the replacement character.

### Comparing and sorting

```javascript title="Code unit order versus language order"
console.log("a" < "b", "B" < "a", "apple" < "Apple", "10" < "9");
console.log(["é", "z", "a", "e"].sort());
console.log(["é", "z", "a", "e"].sort((x, y) => x.localeCompare(y)));
console.log("ä".localeCompare("z", "de"), "ä".localeCompare("z", "sv"));
console.log("abc".localeCompare("ABC"), "abc".localeCompare("ABC", undefined, { sensitivity: "base" }));
console.log("ß".toUpperCase(), "i".toLocaleUpperCase("tr"));
```
```output
true true false true
[ 'a', 'e', 'z', 'é' ]
[ 'a', 'e', 'é', 'z' ]
-1 1
-1 0
SS İ
```
> The default `sort` puts `é` after `z`. `localeCompare` fixes that, and it depends on the language: `ä` is before `z` in German and after it in Swedish. The `sensitivity: "base"` option ignores case and accents. Upper-casing is language dependent as well: `ß` becomes `SS`, and in Turkish a lower-case `i` becomes the dotted capital `İ`.

### Pattern helpers

```javascript title="match, matchAll and search"
console.log("The quick brown fox".match(/\w+/g));
console.log("x".match(/y/), "abc".search(/c/));
console.log([..."a1b22c333".matchAll(/\d+/g)].map((m) => `${m[0]}@${m.index}`));
console.log("CamelCaseString".replace(/([A-Z])/g, " $1").trim());
console.log("John Smith".replace(/(\w+) (\w+)/, "$2, $1"));
```
```output
[ 'The', 'quick', 'brown', 'fox' ]
null 2
[ '1@1', '22@3', '333@6' ]
Camel Case String
Smith, John
```
> `match` with the `g` flag returns every match, or `null` when there is none. `matchAll` gives match objects that include the position (`index`). In a replacement string, `$1` and `$2` insert the groups that the pattern captured. Regular expressions have a lesson of their own.

## Common mistakes and gotchas

**Trying to modify a string in place.** `text[0] = "X"` and `text.toUpperCase()` on its own line do nothing useful. Assign the result: `text = text.toUpperCase()` (with `let`).

**Using `+` for building output.** `"Total: " + 1 + 2` is `"Total: 12"`. Template literals are clearer.

**Trusting `length` for what the user sees.** Emoji and accented text give surprising lengths. For limits in a user interface, count graphemes with `Intl.Segmenter`.

**Comparing strings that look identical.** `"é"` can be two different sequences. Normalize both sides (`"NFC"`) before comparing or storing, especially for user names and search.

**Sorting with the default `sort()`.** It sorts by code unit. Use `localeCompare` for human-readable order.

**Forgetting that `replace` changes only the first match.** Use `replaceAll`, or a regular expression with the `g` flag.

**Confusing `slice` and `substring`.** `substring(4, 0)` swaps its arguments and `slice(4, 0)` returns an empty string. `slice` also supports negative indexes. Stick to `slice`.

**Using `new String("abc")`.** It creates an object, not a string: `typeof` is `"object"`, and `new String("a") === "a"` is `false`.

**Building HTML or SQL by joining strings with user input.** It causes injection attacks. Use escaping or parameterized APIs.

## Under the hood

The engine stores most strings in memory as arrays of 8-bit or 16-bit units (using the compact form when the text is plain Latin-1). Because strings are immutable, the engine is free to **share** storage: `slice` can point into the same memory as the original string, and repeated `+` joins are often represented as a **rope**, a tree of pieces that is flattened into one block only when needed. That is why building a long string in a loop with `+=` is usually fine in modern engines, although collecting pieces in an array and calling `join` stays the safest pattern for very large outputs.

**Comparison** with `===` first checks whether the two strings are the same stored string, then their length, then their contents. Short strings used as property names are **interned** (stored once) so that lookups are fast.

UTF-16 is a historical accident: JavaScript was designed when Unicode fit in 16 bits. When Unicode grew, the language kept 16-bit units, and added code point aware features on top (`for...of`, `codePointAt`, the `u` and `v` flags of regular expressions) instead of changing `length` and indexing, which would have broken existing programs.

`localeCompare` and `Intl.Collator` use data from the **Unicode CLDR** and the runtime's **ICU** library. That is why the result can differ between runtimes with different locale data, and why a long list should be sorted with one reusable `Intl.Collator` rather than a fresh `localeCompare` call per comparison.

## Best practices

* Use **template literals** for building text, and keep expressions inside `${}` short.
* Use **`slice`**, **`replaceAll`**, **`at`** and **`includes`** in new code.
* **Normalize** text from users (`normalize("NFC")`) before comparing, storing or searching.
* **Trim** and validate input at the boundary, and convert to the type you need.
* Use **`localeCompare`** or **`Intl.Collator`** to sort text that people will read, and pass the locale explicitly.
* Count what users see with **`Intl.Segmenter`**, not `length`.
* Build large text with an **array and `join`**, or a template literal.
* Never build HTML, SQL or shell commands by joining strings that contain user input.
* Do not use wrapper objects (`new String`).

## Practice

**Exercise 1.** Write `capitalize(text)` that upper-cases the first letter and lower-cases the rest. It must return an empty string for an empty input.

:::solution
```javascript
function capitalize(text) {
  if (text === "") return "";
  return text[0].toUpperCase() + text.slice(1).toLowerCase();
}
console.log(capitalize("jAVAsCRIPT"), capitalize("a"), capitalize("") === "");
```
```output
Javascript A true
```
:::

**Exercise 2.** Write `isPalindrome(text)` that ignores case, spaces and punctuation. `"A man, a plan, a canal: Panama"` is a palindrome.

:::hint
Remove every character that is not a letter or digit, lower-case the rest, and compare with the reversed text.
:::

:::solution
```javascript
function isPalindrome(text) {
  const cleaned = text.toLowerCase().replace(/[^a-z0-9]/g, "");
  return cleaned === [...cleaned].reverse().join("");
}
console.log(isPalindrome("A man, a plan, a canal: Panama"), isPalindrome("Hello"));
```
```output
true false
```
:::

**Exercise 3.** Write `truncate(text, max)` that shortens text to at most `max` characters, ending with `...` when it was cut. The result must never be longer than `max`.

:::solution
```javascript
function truncate(text, max) {
  if (text.length <= max) return text;
  return text.slice(0, max - 3) + "...";
}
console.log(truncate("JavaScript lessons", 10), truncate("short", 10));
```
```output
JavaScr... short
```
:::

**Exercise 4.** Count the words in a text, treating any run of spaces or line breaks as one separator, and return the most frequent word (lower-case). Use `"the cat and the hat and the bat"`.

:::solution
```javascript
function topWord(text) {
  const counts = {};
  for (const word of text.toLowerCase().split(/\s+/)) {
    counts[word] = (counts[word] ?? 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
}
console.log(topWord("the cat and the hat and the bat"));
```
```output
[ 'the', 3 ]
```
:::

**Exercise 5.** Format a list of `{ name, qty }` items as aligned lines, such as `Apples    x  3`, using `padEnd` and `padStart`.

:::solution
```javascript
const items = [
  { name: "Apples", qty: 3 },
  { name: "Bananas", qty: 12 },
  { name: "Kiwi", qty: 100 },
];
for (const { name, qty } of items) {
  console.log(`${name.padEnd(8)}x ${String(qty).padStart(3)}`);
}
```
```output
Apples  x   3
Bananas x  12
Kiwi    x 100
```
:::

## Quick quiz

**1.** Can you change a character in a string with `text[0] = "x"`?

:::answer
No. Strings are immutable. The assignment throws in strict mode (and is ignored otherwise). Methods return new strings.
:::

**2.** What is `"😀".length`, and why?

:::answer
`2`. Length counts UTF-16 code units, and this emoji is outside the first 65,536 code points, so it uses a surrogate pair of two units.
:::

**3.** What is the difference between `replace` and `replaceAll` with a string pattern?

:::answer
`replace` replaces only the first match, `replaceAll` replaces every match.
:::

**4.** Why use `localeCompare` instead of `<` to sort names?

:::answer
`<` compares code units, so uppercase letters come first and accented letters come after `z`. `localeCompare` follows the language's alphabetical rules.
:::

**5.** Why might `"é" === "é"` be `false`?

:::answer
One may be the single code point U+00E9 and the other the letter `e` followed by a combining accent. They look the same but have different code units. Normalize both (`normalize("NFC")`) before comparing.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* Are strings mutable in JavaScript? (Fresher, very common.) *No; methods return new strings; explain immutability and its benefits.*
* How do you reverse a string, and what are the pitfalls? *`[...s].reverse().join("")`; surrogate pairs and grapheme clusters.*
* What are template literals and tagged templates? *Interpolation, multi-line, tag functions; example uses.*
* What is the difference between `slice`, `substring` and `substr`? *Negative indexes, argument swapping, `substr` is legacy.*
* How would you check whether a string is a palindrome or an anagram? *Normalise, compare, or sort letters.*
* Why does `"10" < "9"` give `true`? *String comparison is by code unit, character by character.*
* What is Unicode normalization? *NFC and NFD; same text with different code points.*

## Summary

* Strings are immutable sequences of UTF-16 code units, written with quotes or backticks. Template literals add interpolation, multi-line text and tags.
* Methods such as `slice`, `includes`, `split`, `replaceAll`, `trim`, `padStart` and `at` return new strings and cover most everyday work.
* `length` counts code units. Iteration walks code points. `Intl.Segmenter` counts what a human sees. `normalize` makes visually identical text comparable.
* `<` compares code units; use `localeCompare` or `Intl.Collator` for human order.
* Convert and validate text at the edges of your program, and never build HTML or SQL by joining untrusted text.

Next: [Numbers, Math and BigInt](lesson:numbers-math-and-bigint), the rules of arithmetic and precision.

## References

* [MDN: Text formatting (guide)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Text_formatting)
* [MDN: String](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String)
* [MDN: Template literals](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals)
* [MDN: Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter)
* [MDN: String.prototype.localeCompare](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/localeCompare)
* [Unicode Standard Annex #15: Normalization Forms](https://unicode.org/reports/tr15/)
