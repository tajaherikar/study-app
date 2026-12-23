---
title: Numbers, Math and BigInt
description: How JavaScript numbers really work (IEEE 754 doubles), rounding and formatting, the Math object, safe integers, BigInt for large whole numbers, and how to handle money correctly.
difficulty: BEGINNER
estimatedTime: 55
order: 10
---

## Why this matters

Numbers look simple and cause some of the most expensive bugs in software: prices that are off by a cent, ids that change because they exceeded the safe integer range, `NaN` that spreads through a whole calculation. JavaScript has one number type for integers and decimals, based on a standard that every language shares, and a separate `BigInt` type for huge whole numbers. If you know what the type can and cannot represent, you can choose the right tool at once instead of discovering the limits in production.

## Prerequisites

* [Operators and Equality](lesson:operators-and-equality): you know the arithmetic operators and `NaN`.
* [Types, Values and Coercion](lesson:types-values-and-coercion): you know the eight types.

## Concept: The number type

Every ordinary number is a **64-bit IEEE 754 double-precision floating-point** value. There is no separate integer type. This has three consequences.

* **Integers are exact only up to 2^53 - 1**, which is `Number.MAX_SAFE_INTEGER` (9,007,199,254,740,991). Beyond that, adjacent integers cannot all be represented, so `2 ** 53 + 1 === 2 ** 53`.
* **Most decimals are approximations.** Numbers such as `0.1` have no finite binary form, so `0.1 + 0.2` is `0.30000000000000004`. This is the same in every language that uses doubles.
* **There are special values**: `Infinity`, `-Infinity` and `NaN`, and a **negative zero** `-0` that behaves like zero in almost every comparison.

**Literals:** decimal `42`, `3.14`, `1e3` (1000), `2.5e-3`; with separators `1_000_000` (ES2021); hexadecimal `0xff`, binary `0b1010`, octal `0o17`; and `BigInt` literals with `n`: `123n`.

**Checks:** `Number.isInteger(x)`, `Number.isSafeInteger(x)`, `Number.isFinite(x)` and `Number.isNaN(x)` do **not** convert their argument, which makes them reliable. The global `isFinite` and `isNaN` convert first (`isFinite("5")` is `true`), so avoid them.

## Concept: Rounding, formatting and parsing

* `Math.round(x)` rounds to the nearest integer, with halves going **toward positive infinity** (`Math.round(2.5)` is `3`, `Math.round(-2.5)` is `-2`). `Math.floor` goes down, `Math.ceil` goes up, and `Math.trunc` cuts the fraction toward zero.
* `x.toFixed(digits)` returns **text** with a fixed number of decimals. It works on the exact binary value, so `(1.005).toFixed(2)` is `"1.00"`, because 1.005 is really 1.00499999999999989.
* `x.toPrecision(n)` gives `n` significant digits, `x.toExponential(n)` gives scientific notation, and `x.toString(radix)` writes the number in another base.
* For text that people read, use **`toLocaleString`** or **`Intl.NumberFormat`**, which handle thousands separators, currency, percentages and compact notation for any locale.
* To read numbers from text use `Number(text)` (strict) or `parseFloat` and `parseInt` (read as much as possible), as described in the lesson on types.

## Concept: The Math object

`Math` is a namespace of functions and constants, not something you create. The ones you will use: `Math.abs`, `Math.sign`, `Math.min` and `Math.max` (any number of arguments, so use the spread syntax for arrays: `Math.max(...list)`), `Math.pow` or `**`, `Math.sqrt`, `Math.cbrt`, `Math.hypot`, `Math.log`, `Math.log2`, `Math.log10`, the trigonometric functions (angles in **radians**), and the constants `Math.PI` and `Math.E`.

`Math.random()` returns a number from 0 (inclusive) up to 1 (exclusive). It is **not secure**: never use it for passwords, tokens or anything an attacker could guess. For those, use the Web Crypto API (`crypto.getRandomValues`, `crypto.randomUUID()`), which is available in browsers and in Node.js.

To get a random integer between `min` and `max` inclusive: `Math.floor(Math.random() * (max - min + 1)) + min`.

## Concept: BigInt

`BigInt` (ES2020) holds whole numbers of **any size**, limited only by memory. Write a literal with `n` or convert with `BigInt(value)`.

* The arithmetic operators work (`+ - * / % **`), and `/` **drops the fraction**.
* You **cannot mix** `BigInt` and `number` in arithmetic: `1n + 1` is a `TypeError`. Convert one side explicitly.
* Comparison works across the two types (`5n > 3`, `5n == 5`), but `5n === 5` is `false` because the types differ.
* `Math` functions do not accept BigInt, and `JSON.stringify` throws on it, so convert to text first.
* `Number(big)` can lose precision, and `BigInt(1.5)` is a `RangeError`.

Use `BigInt` for ids that exceed 2^53, large factorials, cryptography and exact timestamps in nanoseconds. Do not use it for everyday counting: it is slower than `number`.

## Concept: Money

Never store money as a floating-point amount of dollars. Store **whole minor units** (cents) in an integer, calculate with integers, and convert to text for display with `Intl.NumberFormat`. For currencies with different decimal places and for tax rules, use a decimal library. A decimal type for the language itself is a future proposal and not part of the standard yet.

## Code examples

### Literals and limits

```javascript title="What a number can hold"
console.log(1_000_000, 0xff, 0b1010, 0o17, 1e3, 2.5e-3, 0.5);
console.log(Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER);
console.log(Number.MAX_VALUE, Number.MIN_VALUE, Number.EPSILON);
console.log(2 ** 53 === 2 ** 53 + 1, 9007199254740993, 9007199254740993n);
console.log(Number.isInteger(5), Number.isInteger(5.5), Number.isInteger("5"));
console.log(Number.isSafeInteger(2 ** 53), Number.isFinite(1 / 0), Number.isFinite("5"), isFinite("5"));
```
```output
1000000 255 10 15 1000 0.0025 0.5
9007199254740991 -9007199254740991
1.7976931348623157e+308 5e-324 2.220446049250313e-16
true 9007199254740992 9007199254740993n
true false false
false false false true
```
> The literal `9007199254740993` silently becomes `9007199254740992`, the nearest value that a double can store, while the BigInt `9007199254740993n` is exact. `Number.isFinite("5")` is `false` (no conversion), while the old global `isFinite("5")` is `true`.

### Rounding

```javascript title="round, floor, ceil and trunc"
console.log(Math.round(2.5), Math.round(-2.5), Math.round(2.4), Math.round(-2.6));
console.log(Math.floor(-2.5), Math.ceil(-2.5), Math.trunc(-2.5), Math.trunc(2.9));

console.log((1.005).toFixed(2), (1.45).toFixed(1), (2.5).toFixed(0), (1234.5678).toFixed(1));
console.log(typeof (5).toFixed(2));
console.log((1234.5678).toPrecision(6), (0.00001234).toExponential(2));
console.log((255).toString(2), (255).toString(16).toUpperCase());
```
```output
3 -2 2 -3
-3 -2 -2 2
1.00 1.4 3 1234.6
string
1234.57 1.23e-5
11111111 FF
```
> `Math.round(-2.5)` is `-2`, because halves round toward positive infinity. `toFixed` rounds the true binary value, so 1.005 and 1.45 round "down" (they are slightly below the half), and its result is a **string**. `toString(2)` and `toString(16)` write the number in base 2 and base 16.

### Math functions in use

```javascript title="Math functions"
console.log(Math.abs(-5), Math.sign(-3), Math.sign(0), Math.max(1, 5, 3), Math.max(...[4, 9, 2]));
console.log(Math.min(), Math.max(), Math.max([1, 2]));
console.log(Math.pow(2, 8), Math.sqrt(144), Math.cbrt(27), Math.hypot(3, 4));
console.log(Math.log2(8), Math.log10(1000), Math.log(Math.E));
console.log(Math.sin(Math.PI / 2), Math.cos(0), (Math.atan2(1, 1) * 180) / Math.PI);

const clamp = (x, low, high) => Math.min(Math.max(x, low), high);
console.log(clamp(15, 0, 10), clamp(-3, 0, 10), clamp(7, 0, 10));
```
```output
5 -1 0 5 9
Infinity -Infinity NaN
256 12 3 5
3 3 1
1 1 45
10 0 7
```
> `Math.max()` with no arguments is `-Infinity`, and `Math.min()` is `Infinity`, so that they work as starting values. `Math.max([1, 2])` converts the array to text and then to `NaN`: spread the array instead. Trigonometric functions use radians, and `atan2(1, 1)` is 45 degrees.

### Random numbers

```javascript title="A random integer in a range"
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

let inRange = true;
const seen = new Set();
for (let i = 0; i < 2000; i++) {
  const roll = randomInt(1, 6);
  seen.add(roll);
  if (roll < 1 || roll > 6 || !Number.isInteger(roll)) inRange = false;
}
console.log(inRange, [...seen].sort().join(""));
```
```output
true 123456
```
> Random output cannot be shown, so this sample checks the properties instead: every roll is a whole number from 1 to 6, and over 2000 rolls each of the six values appeared. For anything that must be unguessable use `crypto.randomUUID()` or `crypto.getRandomValues`.

### Precision and money

```javascript title="Floating-point traps and how to avoid them"
console.log(0.1 + 0.2, 0.7 + 0.1, 0.57 * 100, 1.1 * 1.1);
console.log(0.1 + 0.2 === 0.3, Math.abs(0.1 + 0.2 - 0.3) < Number.EPSILON);

const priceInCents = 1999;
const totalInCents = priceInCents * 3;
console.log(totalInCents, `$${(totalInCents / 100).toFixed(2)}`);

console.log(1 / 3, 10 / 3, 2 ** 0.5);
console.log(Infinity - Infinity, 0 * Infinity, NaN ** 0);
```
```output
0.30000000000000004 0.7999999999999999 56.99999999999999 1.2100000000000002
false true
5997 $59.97
0.3333333333333333 3.3333333333333335 1.4142135623730951
NaN NaN 1
```
> Calculating in whole cents is exact: integers below 2^53 have no rounding error. The decimal point is applied only when showing the result. Comparing with a tolerance replaces `===` for computed decimals.

### Formatting for people

```javascript title="toLocaleString and Intl.NumberFormat"
console.log((1234567.891).toLocaleString("en-US"));
console.log((1234.5).toLocaleString("en-US", { style: "currency", currency: "USD" }));
console.log((1234567.891).toLocaleString("en-IN"));
console.log((0.256).toLocaleString("en-US", { style: "percent", maximumFractionDigits: 1 }));
console.log(new Intl.NumberFormat("en-US", { notation: "compact" }).format(1234567));
console.log(new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).format(5));
```
```output
1,234,567.891
$1,234.50
12,34,567.891
25.6%
1.2M
5.00
```
> The same number is grouped as `1,234,567` in the US and `12,34,567` in India. Always pass the locale (or take it from the user's settings) rather than relying on the machine's default.

### Special values and conversions

```javascript title="-0, NaN, parsing and 32-bit conversions"
console.log(-0, [-0], Object.is(-0, 0), 0 === -0, 1 / -0);
console.log(Number("1e3"), Number("0x1f"), Number("  12  "), Number("1,5"), parseFloat("1,5"));
console.log(2 ** 31, (2 ** 31) | 0, 2 ** 32 | 0, ~~7.9, -1 >>> 0);
```
```output
-0 [ -0 ] false true -Infinity
1000 31 12 NaN 1
2147483648 -2147483648 0 7 4294967295
```
> `-0` equals `0` with `===` but is distinguished by `Object.is` and by `1 / -0`. The comma is not a decimal separator for `Number`, and `parseFloat` stops at it. The bitwise operators convert to a 32-bit signed integer, so `2 ** 31 | 0` wraps around to a negative number.

### BigInt arithmetic

```javascript title="Whole numbers of any size"
console.log(7n * 6n, 2n ** 100n, 10n / 3n, -7n % 3n);
console.log(5n > 3, 5n == 5, 5n === 5, typeof 5n);
console.log(BigInt(10), BigInt("123456789012345678901234567890"));
console.log(Number(2n ** 64n), BigInt(Number.MAX_SAFE_INTEGER) + 2n);

function factorial(n) {
  let result = 1n;
  for (let i = 2n; i <= n; i++) result *= i;
  return result;
}
console.log(factorial(25n));
console.log(factorial(25n).toString().length, BigInt.asUintN(8, 257n));
console.log((2n ** 64n).toLocaleString("en-US"));
```
```output
42n 1267650600228229401496703205376n 3n -1n
true true false bigint
10n 123456789012345678901234567890n
18446744073709552000 9007199254740993n
15511210043330985984000000n
26 1n
18,446,744,073,709,551,616
```
> `10n / 3n` is `3n` (the fraction is dropped), and `-7n % 3n` is `-1n`. Converting `2n ** 64n` to a `number` rounds it. The factorial of 25 has 26 digits and is exact. `BigInt.asUintN(8, 257n)` keeps the lowest 8 bits.

### What BigInt refuses

```javascript title="Errors with BigInt"
const attempts = [
  () => 1n + 1,
  () => BigInt(1.5),
  () => Math.sqrt(4n),
  () => JSON.stringify({ n: 1n }),
];

for (const attempt of attempts) {
  try {
    attempt();
  } catch (error) {
    console.log(`${error.name}: ${error.message}`);
  }
}
```
```output
TypeError: Cannot mix BigInt and other types, use explicit conversions
RangeError: The number 1.5 cannot be converted to a BigInt because it is not an integer
TypeError: Cannot convert a BigInt value to a number
TypeError: Do not know how to serialize a BigInt
```
> The engine refuses every silent conversion, so a mixed calculation cannot go wrong quietly. To send a BigInt in JSON, convert it to a string first.

## Common mistakes and gotchas

**Comparing decimals with `===`.** `0.1 + 0.2 === 0.3` is `false`. Compare with a tolerance, or compute with integers.

**Using `toFixed` and expecting a number.** It returns a string, and `"1.50" + 1` is `"1.501"`. Wrap with `Number(...)` if you need a number again.

**Trusting `toFixed` for rounding money.** Its results follow the binary value (`1.005` gives `1.00`). Round integers in cents, or use `Intl.NumberFormat`.

**Storing 64-bit ids as numbers.** Ids above 2^53 silently lose their low digits when parsed from JSON. Ask the API for them as strings, or parse with a BigInt-aware reviver.

**Using `Math.max(array)`.** Spread the array: `Math.max(...array)`. For very large arrays use `reduce`, since spreading millions of items can exceed the stack.

**Using `Math.random()` for secrets.** It is predictable. Use `crypto.randomUUID()`.

**Mixing BigInt and number.** It throws. Convert deliberately, and watch for lost precision.

**Using `parseInt` on numbers or without a radix.** `parseInt(0.0000005)` is `5`. Use `Math.trunc` to remove decimals and `Number` to convert text.

**Dividing integers and expecting integer division.** `7 / 2` is `3.5`. Use `Math.trunc(7 / 2)` or `Math.floor` for the whole part.

**Trigonometry in degrees.** `Math.sin` expects radians: multiply degrees by `Math.PI / 180`.

## Under the hood

A double has 1 sign bit, 11 bits of exponent and 52 bits of fraction, with an implicit leading 1, which gives 53 bits of precision. A value equals `(-1)^sign x 1.fraction x 2^(exponent - 1023)`. A fraction is exact only if it is a sum of powers of two: `0.5` and `0.25` are exact, `0.1` is not, because it repeats forever in binary (`0.000110011...`), so the stored number is the nearest representable one, about `0.1000000000000000055511151231257827`. The gap between neighbouring doubles grows with the size of the number, which is why integers above 2^53 start to be skipped. `Number.EPSILON` (2^-52) is the gap just above 1.

An engine such as V8 does not always use a full double. For numbers that fit in 31 bits it uses a small integer representation (a **Smi**) and switches to a heap-allocated double when a value needs it, which makes loop counters and array indexes fast. You never see the difference, except in performance.

Bitwise operators first apply `ToInt32`, which takes the value modulo 2^32 and reinterprets it as signed. That is why they are used for tricks such as `x | 0` and why they cannot be used for numbers above 2^32.

`BigInt` values are stored as a sign and an array of 32 or 64-bit digits. Operations take time proportional to the number of digits, so they are much slower than doubles, and the engine cannot use the same fast paths.

`toFixed`, `toPrecision` and `toString` use algorithms defined in the specification that work from the exact binary value, which explains the behaviour of `(1.005).toFixed(2)`. The shortest text that reads back to the same double is what `console.log(0.1)` shows. `Math.sumPrecise` (an ES2026 addition) sums a list of numbers without accumulating rounding errors, and not every runtime has it yet.

## Best practices

* **Money:** keep integers in the smallest unit, format only for display, and use a decimal library for complex financial rules.
* Compare computed decimals with a **tolerance**, or round deliberately to a fixed number of places.
* Validate **user input** with `Number.isFinite(Number(text))` and decide what to do with empty text, which becomes `0`.
* Use `Number.isInteger`, `Number.isFinite` and `Number.isNaN` rather than the global versions.
* Use `Intl.NumberFormat` or `toLocaleString` with an explicit locale for **display**, and never parse that output back.
* Use **`BigInt`** for ids and values above 2^53, and keep them as **strings** in JSON.
* Use `crypto.randomUUID()` and `crypto.getRandomValues()` for **anything security related**, and `Math.random()` only for games and sampling.
* Use `_` separators in large literals (`1_000_000`) and named constants instead of magic numbers.
* Avoid bit tricks unless you are writing low-level code, and comment them when you do.

## Practice

**Exercise 1.** Round `3.14159` to two decimals as a **number** (not text), then show it as `3.14`.

:::solution
```javascript
const rounded = Math.round(3.14159 * 100) / 100;
console.log(rounded, typeof rounded);
console.log(Number((3.14159).toFixed(2)));
```
```output
3.14 number
3.14
```
:::

**Exercise 2.** A cart has item prices `19.99`, `5.49` and `0.99` (as decimal text). Compute the total correctly and print it as `$26.47`, working in cents.

:::hint
Convert each price to cents with `Math.round(Number(price) * 100)`, add the integers, then divide for display.
:::

:::solution
```javascript
const prices = ["19.99", "5.49", "0.99"];
const cents = prices.map((p) => Math.round(Number(p) * 100));
const total = cents.reduce((sum, c) => sum + c, 0);
console.log(`$${(total / 100).toFixed(2)}`);
console.log(19.99 + 5.49 + 0.99);
```
```output
$26.47
26.469999999999995
```
The last line shows what summing the decimals directly would have risked.
:::

**Exercise 3.** Write `average(numbers)` that returns `NaN` for an empty array rather than throwing, and `isEven(n)` / `isOdd(n)` that work for negative numbers too.

:::solution
```javascript
const average = (numbers) => numbers.reduce((s, n) => s + n, 0) / numbers.length;
const isEven = (n) => n % 2 === 0;
const isOdd = (n) => Math.abs(n % 2) === 1;

console.log(average([2, 4, 9]), average([]));
console.log(isEven(-4), isOdd(-3), isOdd(-4));
```
```output
5 NaN
true true false
```
`-3 % 2` is `-1`, so `n % 2 === 1` would wrongly say that `-3` is not odd.
:::

**Exercise 4.** Compute `2n ** 200n` and print how many digits it has. Then compute the sum of its digits.

:::solution
```javascript
const big = 2n ** 200n;
const text = big.toString();
const digitSum = [...text].reduce((sum, d) => sum + Number(d), 0);
console.log(text.length, digitSum);
```
```output
61 256
```
:::

**Exercise 5.** Write `formatBytes(n)` that turns `1536` into `"1.5 KB"`, `5242880` into `"5 MB"` and `0` into `"0 B"`.

:::hint
Find the unit with `Math.floor(Math.log(n) / Math.log(1024))`.
:::

:::solution
```javascript
function formatBytes(n) {
  if (n === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), units.length - 1);
  const value = n / 1024 ** i;
  return `${Number(value.toFixed(1))} ${units[i]}`;
}
console.log(formatBytes(0), formatBytes(1536), formatBytes(5242880), formatBytes(999));
```
```output
0 B 1.5 KB 5 MB 999 B
```
Wrapping `toFixed` in `Number` removes a trailing `.0`.
:::

## Quick quiz

**1.** What type is `42` in JavaScript, and how is `42.5` different?

:::answer
Both are `number`. There is a single numeric type, a 64-bit double, for integers and decimals.
:::

**2.** What is `Number.MAX_SAFE_INTEGER`, and why does it matter?

:::answer
`2 ** 53 - 1`. Integers above it cannot all be represented exactly, so arithmetic and ids can silently become wrong.
:::

**3.** What does `Math.round(-2.5)` return?

:::answer
`-2`. Halves are rounded toward positive infinity.
:::

**4.** Why does `1n + 1` throw?

:::answer
BigInt and number cannot be mixed in arithmetic. The language requires an explicit conversion so that no precision is lost silently.
:::

**5.** Why should you not use `Math.random()` for tokens?

:::answer
It is a predictable pseudo-random generator that is not designed to be secure. Use `crypto.getRandomValues` or `crypto.randomUUID`.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* Why is `0.1 + 0.2` not `0.3`? (Fresher, very common.) *IEEE 754 binary floating point; fixes: integers (cents), tolerance, decimal libraries.*
* What is `Number.MAX_SAFE_INTEGER`, and what is `BigInt` for? *Exact integer range; arbitrary-size integers; cannot mix with number.*
* What is the difference between `Number.isNaN` and `isNaN`? *The global converts first.*
* How do you round to two decimals? *`Math.round(x * 100) / 100`, `toFixed` (a string, with caveats), `Intl.NumberFormat` for display.*
* What is the difference between `parseInt` and `Number`? *Partial parsing versus strict conversion; radix.*
* How would you generate a random integer in a range, and a secure token? *The formula, and `crypto`.*
* How do you handle money in JavaScript? *Integer cents, formatting for display, decimal library.*

## Summary

* All ordinary numbers are 64-bit doubles. Integers are exact up to 2^53 - 1, decimals are approximations, and `Infinity`, `NaN` and `-0` exist.
* Never compare computed decimals with `===`, and never keep money as fractional amounts: use integers in the smallest unit.
* `Math.round` rounds halves toward positive infinity; `toFixed` returns text and works on the binary value; `Intl.NumberFormat` is the right tool for display.
* The `Math` object has the standard functions, in radians. `Math.random()` is not secure; use `crypto` for secrets.
* `BigInt` holds whole numbers of any size, cannot be mixed with numbers, and does not work with `Math` or `JSON.stringify` directly.

Next: [Errors and Debugging](lesson:errors-and-debugging), what to do when things go wrong.

## References

* [MDN: Number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number)
* [MDN: Math](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math)
* [MDN: BigInt](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt)
* [MDN: Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat)
* [IEEE 754 (Wikipedia overview)](https://en.wikipedia.org/wiki/IEEE_754)
* [ECMA-262: The Number Type](https://tc39.es/ecma262/#sec-ecmascript-language-types-number-type)
