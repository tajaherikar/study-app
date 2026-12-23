---
title: Operators and Equality
description: Arithmetic, assignment, comparison, logical and bitwise operators, loose versus strict equality, short-circuiting, nullish coalescing, optional chaining, and operator precedence.
difficulty: BEGINNER
estimatedTime: 55
order: 6
---

## Why this matters

Operators are the verbs of the language: they add, compare, combine and test values. Most of them behave as you expect. A few, especially the two equality operators and the logical operators, behave in ways that cause real bugs when misunderstood, for example `if (value || 10)` silently replacing a legitimate `0`. The modern operators (`??`, `?.` and the logical assignments) exist precisely to fix those problems. Learn the rules once and you can read any condition with confidence.

## Prerequisites

* [Types, Values and Coercion](lesson:types-values-and-coercion): you know the eight types, truthy and falsy values and implicit conversion.

## Concept: Arithmetic and assignment

| Operator | Meaning | Example | Result |
|---|---|---|---|
| `+` `-` `*` `/` | the four basic operations | `7 / 2` | `3.5` (always decimal, there is no integer division) |
| `%` | remainder, takes the sign of the left side | `-7 % 3` | `-1` |
| `**` | power (ES2016), right-associative | `2 ** 3 ** 2` | `512` (that is `2 ** 9`) |
| `++` `--` | add or subtract one | `n++` | |
| `=` | assignment | `x = 5` | |
| `+=` `-=` `*=` `/=` `%=` `**=` | calculate and assign | `x += 2` | `x = x + 2` |

`n++` (**postfix**) returns the old value and then adds one. `++n` (**prefix**) adds one and returns the new value. As a statement on its own, they behave the same.

Division by zero is not an error: `5 / 0` is `Infinity`, `0 / 0` is `NaN`, `5 % 0` is `NaN`. `BigInt` values use the same operators but cannot be mixed with plain numbers.

## Concept: Comparison and equality

The relational operators `<`, `>`, `<=` and `>=` convert both sides to numbers, except when **both** sides are strings, which are compared as text, one UTF-16 code unit at a time.

JavaScript has two equality operators.

* **Strict equality** `===` (and `!==`): the values are equal if they have the **same type** and the same value. No conversion happens. `NaN` is not equal to itself, and `0 === -0` is `true`. Two objects are strictly equal only if they are the same object.
* **Loose equality** `==` (and `!=`): if the types differ, the engine **converts** one or both sides first, using a long list of rules, then compares.

The practical rules of loose equality:

* `null == undefined` is `true`, and neither equals anything else.
* A string compared with a number: the string becomes a number.
* A boolean compared with anything: the boolean becomes a number first (`true` is `1`, `false` is `0`).
* An object compared with a primitive: the object becomes a primitive (through `valueOf` and `toString`).

The results are hard to remember (`[] == false` is `true`), which is why the standing advice is: **use `===` always**. The one accepted use of `==` is `value == null`, a short way to test for `null` or `undefined` at once.

A third comparison, **`Object.is(a, b)`**, is like `===` except that `Object.is(NaN, NaN)` is `true` and `Object.is(0, -0)` is `false`.

## Concept: Logical operators and short-circuiting

`&&` (and), `||` (or) and `!` (not) do not return only booleans. They **return one of their operands**, and they **short-circuit**: the right side is evaluated only if it is needed.

* `a && b` returns `a` if `a` is falsy, otherwise `b`. It is the "guard": `user && user.name`.
* `a || b` returns `a` if `a` is truthy, otherwise `b`. It is the "default": `name || "Anonymous"`.
* `a ?? b` (**nullish coalescing**, ES2020) returns `a` unless it is `null` or `undefined`, otherwise `b`. Only those two count as "missing", so `0`, `""` and `false` survive.

The difference between `||` and `??` is the most important one here. `count || 10` turns a count of `0` into `10`. `count ?? 10` keeps the `0`.

**Optional chaining** `?.` (ES2020) stops and gives `undefined` when the value before it is `null` or `undefined`, instead of throwing: `user.address?.city`, `list?.[0]`, `callback?.()`.

The **logical assignment** operators (ES2021) combine these with assignment: `a ||= b` (assign if `a` is falsy), `a &&= b` (assign if `a` is truthy) and `a ??= b` (assign if `a` is `null` or `undefined`).

The **conditional (ternary) operator** `condition ? valueIfTrue : valueIfFalse` is an expression that picks one of two values.

## Concept: Other operators and precedence

* **`typeof`**, **`instanceof`** (is this object made by this constructor), **`in`** (does an object have this property), **`delete`** (remove a property) and **`void`** (evaluate and give `undefined`).
* **Unary `+`** converts to a number: `+"42"` is `42`.
* **Bitwise operators** (`& | ^ ~ << >> >>>`) work on the 32-bit integer form of a number. They are rare in everyday code (flags, hashing, binary protocols). `x | 0` truncates a number to a 32-bit integer.
* **Precedence** decides what happens first. Multiplication before addition, comparison before `&&`, `&&` before `||`, assignment last. When in doubt, add parentheses: they cost nothing and they document your intent.

## Code examples

### Arithmetic and increments

```javascript title="The arithmetic operators"
console.log(7 + 3, 7 - 3, 7 * 3, 7 / 3);
console.log(7 % 3, -7 % 3, 2 ** 10, 2 ** -1);

let n = 5;
console.log(n++, n, ++n, n--, --n);

let total = 10;
total += 5;
total -= 3;
total *= 2;
total /= 4;
total **= 2;
total %= 7;
console.log(total);
```
```output
10 4 21 2.3333333333333335
1 -1 1024 0.5
5 6 7 7 5
1
```
> `n++` gives the old value (5) and then `n` becomes 6; `++n` makes it 7 and gives 7; `n--` gives 7 and leaves 6; `--n` gives 5. The compound assignments run in order: 15, 12, 24, 6, 36, and `36 % 7` is `1`.

### Loose and strict equality

```javascript title="== converts, === does not"
console.log(1 == 1, "1" == 1, 1 === "1");
console.log(0 == false, "" == 0, "0" == false);
console.log(null == undefined, null == 0, undefined == 0);
console.log([] == false, [1] == 1, [1, 2] == "1,2");
console.log(null >= 0, null > 0, null == 0);
```
```output
true true false
true true true
true false false
true true true
true false false
```
> Loose equality converts the types first, so `"1" == 1`. `null == 0` is `false`, yet `null >= 0` is `true`: relational operators convert `null` to `0`, while `==` has a special rule for `null`. Results like these are why you should reach for `===` by default.

### Identity, NaN and negative zero

```javascript title="Object.is and object identity"
console.log(NaN == NaN, NaN === NaN, Object.is(NaN, NaN));
console.log(0 === -0, Object.is(0, -0));

const a = {};
console.log(a == a, {} == {}, a === {});
```
```output
false false true
true false
true false false
```
> Only an object equal to itself (the same reference) is equal to it. Two new empty objects are different objects.

### Defaults: || versus ??

```javascript title="Which values count as missing?"
console.log("" || "default", 0 || 5, 0 ?? 5);
console.log(null ?? 5, undefined ?? "x", false ?? "x");
console.log("a" && "b", "" && "b", 1 && 2 && 3, 1 && 0 && 3);

function connect(port) {
  return port ?? 3000;
}
console.log(connect(0), connect(undefined), connect(8080));
```
```output
default 5 0
5 x false
b  3 0
0 3000 8080
```
> `||` treats every falsy value as missing, including `0` and `""`. `??` only replaces `null` and `undefined`, so `connect(0)` keeps its valid port number. `&&` and `||` return an operand, which is why `"a" && "b"` is `"b"` and `"" && "b"` is the empty string (the blank spot in the output).

### Optional chaining and logical assignment

```javascript title="Safe access and conditional assignment"
const user = { profile: { name: "Ada" }, tags: null };
console.log(user.profile?.name, user.address?.city);
console.log(user.tags?.[0], user.greet?.());

const config = { port: 0, host: "", debug: null };
config.port ||= 3000;
config.host ??= "localhost";
config.debug ??= false;

let enabled = true;
enabled &&= "yes";
console.log(config, enabled);
```
```output
Ada undefined
undefined undefined
{ port: 3000, host: '', debug: false } yes
```
> `?.` returns `undefined` for every missing link, and never throws. Reading `user.address.city` without it would throw a `TypeError`. `port ||= 3000` replaced the `0`, which may not be what you want (use `??=` for that). `host` stayed `""` because `??=` only fills `null` and `undefined`. Note also that `?.()` calls a method only if it exists.

### Precedence and the ternary operator

```javascript title="What binds tighter"
console.log(1 + 2 * 3, (1 + 2) * 3, 2 ** 3 ** 2);
console.log(!true || true, !(true || true));
console.log(10 > 9 ? "yes" : "no");
console.log(true ? (false ? 1 : 2) : 3);

try {
  new Function("return -2 ** 2");
} catch (error) {
  console.log(error.name);
}
```
```output
7 9 512
true false
yes
2
SyntaxError
```
> Multiplication happens before addition, and `**` is evaluated right to left. `-2 ** 2` is a deliberate syntax error, because the meaning would be ambiguous; write `(-2) ** 2` or `-(2 ** 2)`. Nested ternaries get hard to read quickly, so use them sparingly.

### Conversions with unary + and other operators

```javascript title="Unary plus, bitwise operators and membership tests"
console.log(2 + +"3", +"", +"abc", -"5", +true, +[]);
console.log(5 & 3, 5 | 3, 5 ^ 3, ~5, 1 << 4, -16 >> 2, -16 >>> 28);
console.log(7.9 | 0, -7.9 | 0);
console.log("a" in { a: 1 }, 1 in [5, 6], [] instanceof Array, [] instanceof Object);

const obj = { x: 1, y: 2 };
console.log(delete obj.x, obj);
console.log(typeof void 0, 1 < 2 < 3, 3 > 2 > 1);
```
```output
5 0 NaN -5 1 0
1 7 6 -6 16 -4 15
7 -7
true true true true
true { y: 2 }
undefined true false
```
> Unary `+` is the shortest way to convert to a number (`Number(...)` is clearer). The bitwise results come from the binary forms (`5` is `101`, `3` is `011`). `x | 0` cuts the fraction toward zero. `in` tests for a property or index. The last line shows a trap: `3 > 2 > 1` is `(3 > 2) > 1`, which is `true > 1`, which is `1 > 1`, which is `false`. Comparisons do not chain.

### Division by zero and BigInt

```javascript title="Special numeric results and BigInt arithmetic"
console.log(0.1 * 3, 9007199254740992 + 1);
console.log(5 / 0, -5 / 0, 0 / 0, 5 % 0);
console.log(10n ** 20n, 7n / 2n, typeof (1n + 2n));

try {
  1n + 1;
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}
```
```output
0.30000000000000004 9007199254740992
Infinity -Infinity NaN NaN
100000000000000000000n 3n bigint
TypeError: Cannot mix BigInt and other types, use explicit conversions
```
> Numbers beyond 2^53 lose precision, and `BigInt` fixes that with whole-number arithmetic (the division drops the fraction). BigInt and number cannot be mixed: convert one of them explicitly.

## Common mistakes and gotchas

**Using `=` where `===` was meant.** `if (x = 5)` assigns 5 and is always true. Linters flag it (`no-cond-assign`).

**Using `==` without knowing the conversion.** `"0" == false` is `true` and `[] == ![]` is `true`. Use `===`.

**Using `||` for defaults when `0`, `""` or `false` are valid.** Use `??`.

**Mixing `??` with `||` or `&&` without parentheses.** `a ?? b || c` is a `SyntaxError`. Add parentheses to say what you mean.

**Chaining comparisons like in mathematics.** `1 < x < 10` is always `true`, because `(1 < x)` is a boolean and booleans convert to `0` or `1`. Write `1 < x && x < 10`.

**Comparing objects with `==` or `===` to compare their contents.** Both compare identity. Compare fields, or serialize both and compare the text.

**Using `+` on mixed values.** `"Total: " + 1 + 2` is `"Total: 12"`. Use a template literal or parentheses.

**Forgetting that `typeof x` returns a string.** `typeof x === undefined` is always `false`; write `typeof x === "undefined"` or `x === undefined`.

**Relying on operator precedence from memory.** If a reader has to look up precedence, add parentheses.

## Under the hood

The **Abstract Equality Comparison** of the specification is an algorithm with about a dozen steps: same type means strict equality; `null` and `undefined` are equal to each other; number and string convert the string; boolean converts to number; object and primitive convert the object with `ToPrimitive`; `BigInt` and number compare by mathematical value. Because `[] == false` ends up as `"" == 0`, then `0 == 0`, you can always derive the surprising results by following the steps. **Strict equality** has only two: types differ, so `false`; otherwise compare values (with the special case for `NaN`).

Short-circuit operators are not just a convenience: they decide whether the right side **runs at all**. `isLoggedIn && showMenu()` only calls `showMenu` when the left side is truthy. Because the right side may never execute, side effects there are conditional.

Operators group by **precedence** (which one first) and **associativity** (left-to-right for most, right-to-left for `**`, assignment and the ternary). The engine builds a syntax tree from these rules when it parses your code, so the grouping is fixed before anything runs. `a ?? b || c` is a syntax error on purpose: the designers refused to define which of the two binds tighter, to prevent exactly the confusion mentioned above.

Bitwise operators first convert both operands to 32-bit signed integers (`ToInt32`), operate on the bits, and give back a number. That is why `2 ** 32 | 0` is `0`.

## Best practices

* Use **`===`** and **`!==`** everywhere. If you want to test for `null` or `undefined` together, `value == null` is the one common exception, and is worth a short comment.
* Use **`??`** for defaults, and `||` only when every falsy value should be replaced.
* Use **`?.`** to read through data that may be missing, and decide deliberately what to do with the `undefined` that comes back.
* Do not hide bugs with `?.`: if a value must exist, let the error happen.
* Prefer **explicit conversions** (`Number(x)`) over unary `+` or `-x` tricks.
* Parenthesize mixed operators (`a && b || c`, `a ?? (b || c)`), and avoid nested ternaries.
* Write **range checks** as two comparisons joined with `&&`.
* Use `Object.is` only when you need to distinguish `NaN` or `-0`.

## Practice

**Exercise 1.** Predict, then check: `console.log(1 + "2" - 1, "3" * "3", true + true, [] + 1, null + 1, undefined + 1)`.

:::solution
```javascript
console.log(1 + "2" - 1, "3" * "3", true + true, [] + 1, null + 1, undefined + 1);
```
```output
11 9 2 1 1 NaN
```
`1 + "2"` is `"12"`, then `"12" - 1` is `11`. `[] + 1` is `"" + 1`, which is the text `"1"` (printed as `1`). `null` becomes `0`, `undefined` becomes `NaN`.
:::

**Exercise 2.** Write `function port(value)` that returns `value` if it is a number (including `0`), and `8080` when it is `null` or `undefined`.

:::solution
```javascript
function port(value) {
  return value ?? 8080;
}
console.log(port(0), port(null), port(undefined), port(3000));
```
```output
0 8080 8080 3000
```
:::

**Exercise 3.** Given `const order = { customer: { address: { city: "Oslo" } } }` and `const empty = {}`, write one expression that returns the city or `"unknown"` for both.

:::solution
```javascript
const order = { customer: { address: { city: "Oslo" } } };
const empty = {};
const city = (o) => o.customer?.address?.city ?? "unknown";
console.log(city(order), city(empty));
```
```output
Oslo unknown
```
:::

**Exercise 4.** Explain why `[] == ![]` is `true`, by following the conversion steps.

:::solution
`![]` first: an array is truthy, so `![]` is `false`. The comparison is now `[] == false`. A boolean converts to a number: `[] == 0`. An object compared with a number converts to a primitive: `[]` becomes `""`, so `"" == 0`. The string converts to a number: `0 == 0`, which is `true`.

```javascript
console.log([] == ![]);
```
```output
true
```
:::

**Exercise 5.** Write `inRange(x, low, high)` that returns `true` when `low <= x <= high`, and show that the mathematical chain `low <= x <= high` gives a wrong answer for `x = 100`, `low = 1`, `high = 10`.

:::solution
```javascript
const inRange = (x, low, high) => low <= x && x <= high;

console.log(inRange(5, 1, 10), inRange(100, 1, 10));
console.log(1 <= 100 <= 10);
```
```output
true false
true
```
The chain evaluates `(1 <= 100)` first, which is `true`, and then `true <= 10`, which is `1 <= 10`, which is `true`.
:::

## Quick quiz

**1.** What is the difference between `==` and `===`?

:::answer
`===` compares type and value with no conversion. `==` converts the operands to a common type first, using a set of rules, and then compares.
:::

**2.** What does `0 || "x"` return, and what does `0 ?? "x"` return?

:::answer
`"x"` and `0`. `||` replaces any falsy value, `??` replaces only `null` and `undefined`.
:::

**3.** What does `user?.address?.city` do when `user.address` is `undefined`?

:::answer
It evaluates to `undefined` without throwing an error.
:::

**4.** What is the value of `3 > 2 > 1`?

:::answer
`false`. It is evaluated as `(3 > 2) > 1`, that is `true > 1`, which is `1 > 1`.
:::

**5.** What is the difference between `n++` and `++n`?

:::answer
`n++` returns the old value and then increments, `++n` increments and returns the new value.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What is the difference between `==` and `===`? (Fresher, very common.) *Coercion versus none; give `"1" == 1`, and say you use `===` by default.*
* What does `&&` return, and how is it different from `&`? *An operand, short-circuiting; `&` is a bitwise operator that always evaluates both sides.*
* What is the nullish coalescing operator, and how is it different from `||`? *`??` only for `null`/`undefined`; `||` for any falsy value.*
* What is optional chaining? *Stops the chain with `undefined` at `null` or `undefined`.*
* What is the output of `console.log(0.1 + 0.2 === 0.3)`? *`false`; floating-point representation.*
* What does `Object.is` do differently from `===`? *Treats `NaN` as equal to itself and tells `0` from `-0`.*
* What is operator precedence, and why use parentheses? *Order of evaluation, grouping that the reader should not have to guess.*

## Summary

* The arithmetic operators are as expected; `/` is always a decimal division, `%` keeps the sign of the left side, and `**` is right-associative.
* `===` never converts types, and `==` does, with rules that give surprising results. Use `===`, and `== null` only to test for both `null` and `undefined`.
* `&&` and `||` return one of their operands and short-circuit. `??` replaces only `null` and `undefined`, which makes it the right tool for defaults.
* `?.` reads through missing values safely; `||=`, `&&=` and `??=` assign conditionally.
* Comparisons do not chain, and a number and a string compare as numbers while two strings compare as text.
* Parenthesize mixed operators so that nobody has to remember precedence.

Next: [Conditions and Loops](lesson:conditions-and-loops), making decisions and repeating work.

## References

* [MDN: Expressions and operators](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Expressions_and_operators)
* [MDN: Equality comparisons and sameness](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness)
* [MDN: Nullish coalescing operator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing)
* [MDN: Optional chaining](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining)
* [MDN: Operator precedence](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Operator_precedence)
* [ECMA-262: IsLooselyEqual](https://tc39.es/ecma262/#sec-islooselyequal)
