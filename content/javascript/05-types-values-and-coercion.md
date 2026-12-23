---
title: Types, Values and Coercion
description: The eight JavaScript types, typeof and its quirks, primitives versus objects, truthy and falsy values, and how explicit and implicit type conversion works.
difficulty: BEGINNER
estimatedTime: 60
order: 5
---

## Why this matters

JavaScript variables have no type, but **values** do, and the language converts between types constantly and quietly. That flexibility is the source of the best-known JavaScript jokes (`"5" - 2` is `3`, `"5" + 2` is `"52"`) and of real production bugs such as a price that is the text `"19.99"` instead of the number `19.99`. Once you know the small set of rules the engine follows, the surprises become predictable. This lesson gives you those rules.

## Prerequisites

* [Variables and Scope](lesson:variables-and-scope): you can declare variables with `const` and `let`.

## Concept: The eight types

Every value in JavaScript has exactly one of eight types. Seven are **primitives** and one is **object**.

| Type | Example | Notes |
|---|---|---|
| `undefined` | `undefined` | A variable that has not been given a value; a missing property; a function without a `return` |
| `null` | `null` | A deliberate "no value" that you write yourself |
| `boolean` | `true`, `false` | |
| `number` | `42`, `3.14`, `NaN`, `Infinity` | One type for integers and decimals: a 64-bit floating-point number (IEEE 754) |
| `bigint` | `9007199254740993n` | Whole numbers of any size (ES2020). The `n` suffix makes the literal |
| `string` | `"text"`, `'text'`, `` `text` `` | Immutable text, stored as UTF-16 |
| `symbol` | `Symbol("id")` | A unique value used as a property key (ES2015) |
| `object` | `{}`, `[]`, `function () {}`, `new Date()` | Everything else: objects, arrays, functions, dates, maps, regular expressions |

**Primitives** are single, immutable values: you cannot change the `5` inside a variable, you can only store a different value there. **Objects** are collections of properties that can change.

## Concept: typeof and its quirks

The `typeof` operator returns a string naming the type of a value. It never throws, not even for a name that does not exist.

| Expression | Result | Remark |
|---|---|---|
| `typeof 42` | `"number"` | |
| `typeof "hi"` | `"string"` | |
| `typeof undefined` | `"undefined"` | |
| `typeof null` | `"object"` | A historical bug that cannot be fixed without breaking the web. Test `value === null` instead |
| `typeof [1, 2]` | `"object"` | Use `Array.isArray(value)` to test for arrays |
| `typeof function () {}` | `"function"` | Functions are objects with a special report |
| `typeof 10n` | `"bigint"` | |

## Concept: Primitives by value, objects by reference

Copying a **primitive** copies the value. Copying an **object** copies the **reference**, an arrow to the same object. Two variables then point at one object, and a change made through either of them is seen through both.

```text
let a = 5;            // a holds 5
let b = a;            // b holds its own copy of 5
b = 9;                // a is still 5

const x = { n: 1 };
const y = x;          // y points at the same object
y.n = 9;              // x.n is now 9 too
```

Comparison follows the same rule. Two primitives are equal when their values are equal. Two objects are equal only when they are the very same object, even if their contents look identical.

## Concept: Truthy and falsy

Wherever a condition is expected (`if`, `while`, `!`, `&&`, a ternary), a value is converted to a boolean. Exactly **eight values are falsy** and become `false`:

`false`, `0`, `-0`, `0n`, `""` (the empty string), `null`, `undefined` and `NaN`.

Everything else is **truthy**, including the surprising ones: the text `"0"` and `"false"`, the empty array `[]`, the empty object `{}`, and every function.

## Concept: Type conversion

A **conversion** turns a value of one type into another. It is **explicit** when you ask for it and **implicit** (also called **coercion**) when the engine does it for you.

**Explicit** conversion functions: `Number(x)`, `String(x)`, `Boolean(x)`, `BigInt(x)`, and the text parsers `parseInt(text, radix)` and `parseFloat(text)`.

**Implicit** conversion happens in operators:

* `+` with a string on either side **joins text**: the other side is converted to a string.
* `-`, `*`, `/`, `%`, `**` and the comparison operators `<`, `>`, `<=`, `>=` convert their operands to **numbers**.
* Conditions convert to **boolean**.
* Template literals and `String(...)` convert to **string**.

The conversion of an object follows a fixed protocol: the engine asks the object for a primitive value, using its `valueOf` and `toString` methods (or a method named by `Symbol.toPrimitive`). An array converts through `toString`, which joins its items with commas, so `[1, 2] + ""` is `"1,2"`.

The results you must know by heart:

| Value | `Number(v)` | `String(v)` | `Boolean(v)` |
|---|---|---|---|
| `""` | `0` | `""` | `false` |
| `"42"` | `42` | `"42"` | `true` |
| `"12px"` | `NaN` | `"12px"` | `true` |
| `null` | `0` | `"null"` | `false` |
| `undefined` | `NaN` | `"undefined"` | `false` |
| `true` | `1` | `"true"` | `true` |
| `[]` | `0` | `""` | `true` |
| `[7]` | `7` | `"7"` | `true` |
| `{}` | `NaN` | `"[object Object]"` | `true` |

## Concept: NaN

`NaN` ("not a number") is the result of a numeric operation that has no sensible answer, such as `Number("abc")` or `0 / 0`. Its type is `number`. It is the only value that is **not equal to itself**, so `NaN === NaN` is `false`. Test for it with `Number.isNaN(value)`. The older global `isNaN()` converts its argument first and gives surprising answers, so avoid it.

## Code examples

### Asking for a type

```javascript title="typeof for every kind of value"
const samples = [42, "hi", true, undefined, null, 10n, Symbol("id"), {}, [], () => {}];

for (const value of samples) {
  console.log(typeof value);
}

console.log(Array.isArray([]), Array.isArray({}));
console.log(typeof notDeclaredAnywhere);
```
```output
number
string
boolean
undefined
object
bigint
symbol
object
object
function
true false
undefined
```
> The `null` result is the classic quirk: `typeof null` is `"object"`. The last line is discussed below.

### Copying by value and by reference

```javascript title="A copy of a primitive, a second arrow to an object"
let a = 5;
let b = a;
b = 9;
console.log(a, b);

const x = { n: 1 };
const y = x;
y.n = 9;
console.log(x.n, x === y);

console.log({ n: 1 } === { n: 1 });
```
```output
5 9
9 true
false
```
> Changing `b` did not touch `a`. `x` and `y` are one object, so a change through `y` shows through `x`. Two separate objects with identical contents are not equal, because objects compare by identity.

### Testing truthiness

```javascript title="The eight falsy values, and some truthy surprises"
const falsy = [false, 0, -0, 0n, "", null, undefined, NaN];
console.log(falsy.map(Boolean));

const truthy = ["0", "false", [], {}, () => {}, -1, Infinity];
console.log(truthy.map(Boolean));
```
```output
[
  false, false,
  false, false,
  false, false,
  false, false
]
[
  true, true,
  true, true,
  true, true,
  true
]
```
> `Boolean` converts each item. Text and containers are truthy even when they are empty or say "false". To test for an empty array, check `array.length === 0`.

### Explicit conversion

```javascript title="Number, parseInt, parseFloat and String"
console.log(Number("42"), Number(" 42 "), Number(""), Number("12px"));
console.log(Number(null), Number(undefined), Number(true), Number([]), Number([7]));
console.log(parseInt("12px"), parseInt("101", 2), parseFloat("3.14abc"), parseInt("abc"));
console.log(String(123), String(null), String([1, 2]), String({}));
console.log((255).toString(16), (0.5).toString(2));
```
```output
42 42 0 NaN
0 NaN 1 0 7
12 5 3.14 NaN
123 null 1,2 [object Object]
ff 0.1
```
> `Number` is strict: any non-numeric character gives `NaN`, and an empty string gives `0`. `parseInt` and `parseFloat` read as much of the start of the text as they can. Always pass the radix to `parseInt`. `toString(radix)` writes a number in another base.

### Implicit conversion in operators

```javascript title="+ joins, the other operators calculate"
console.log("5" + 2);
console.log("5" - 2);
console.log("5" * "2");
console.log(true + 1);
console.log(1 + 2 + "3");
console.log("1" + 2 + 3);
console.log([] + []);
console.log([1, 2] + [3]);
console.log("10" > "9", 10 > "9");
```
```output
52
3
10
2
33
123
 
1,23
false true
```
> `+` switches to text as soon as one side is a string. The other operators always calculate. `[] + []` is the empty string (the line looks blank). Comparing two strings compares them as text, character by character, so `"10" > "9"` is `false`, while a string and a number are compared as numbers.

### NaN is not equal to itself

```javascript title="Testing for NaN"
const result = Number("abc");
console.log(result, typeof result);
console.log(result === NaN);
console.log(Number.isNaN(result), Object.is(result, NaN));
console.log(isNaN("abc"), Number.isNaN("abc"));
```
```output
NaN number
false
true true
true false
```
> Use `Number.isNaN` or `Object.is`. The global `isNaN("abc")` first converts the text to a number and so answers `true` for a string, which is rarely what you mean.

### null versus undefined

```javascript title="Two kinds of nothing"
let notAssigned;
const empty = null;
const user = { name: "Ada" };

console.log(notAssigned, empty, user.email);
console.log(notAssigned == empty, notAssigned === empty);
console.log(typeof notAssigned, typeof empty);

function noReturn() {}
console.log(noReturn());
```
```output
undefined null undefined
true false
undefined object
undefined
```
> `undefined` is what the language gives you when there is nothing: no value yet, a missing property, a missing argument, no `return`. `null` is what **you** write to say "intentionally empty". They are loosely equal (`==`) but not strictly equal (`===`). The next lesson covers the two kinds of equality.

## Common mistakes and gotchas

**Forgetting that input is text.** Values from `process.argv`, from a form field (`input.value`), from `localStorage` and from a query string are always strings. `"2" + "3"` is `"23"`. Convert explicitly with `Number(...)` as soon as the data enters your program.

**Testing for null with `typeof`.** `typeof null === "object"`, so use `value === null`. To catch both `null` and `undefined`, use `value == null` or `value ?? fallback`.

**Treating `0` or `""` as "missing".** `if (count)` is false when `count` is `0`, and `value || "default"` replaces a legitimate `0` or empty string with the default. Use `??` (next lesson) when only `null` and `undefined` should trigger a default.

**Comparing with `NaN`.** `x === NaN` is always `false`. Use `Number.isNaN(x)`.

**Using `parseInt` without a radix**, or on a number, for example to round: `parseInt(0.0000005)` is `5`, because it converts to text `"5e-7"` first. Use `Math.trunc` to cut decimals.

**Assuming `==` between different types behaves like `===`.** The rules of loose equality are covered in the next lesson. Use `===`.

**Believing an empty array or object is falsy.** Both are truthy.

**Expecting `typeof` to tell arrays from objects.** Use `Array.isArray`.

## Under the hood

**Numbers.** A JavaScript `number` is a 64-bit double in the IEEE 754 format: one sign bit, 11 exponent bits and 52 fraction bits. Whole numbers are exact up to `2^53 - 1` (`Number.MAX_SAFE_INTEGER`, 9007199254740991). Beyond that, neighbouring integers cannot all be represented, which is why `9007199254740992 + 1` equals `9007199254740992`. Decimals such as `0.1` have no exact binary form, so `0.1 + 0.2` is `0.30000000000000004`. The special values `Infinity`, `-Infinity` and `NaN` come from the same format. `BigInt` stores integers of arbitrary size and cannot be mixed with `number` in arithmetic.

**Strings.** A string is a sequence of 16-bit **UTF-16 code units**. Most characters take one unit, but many emoji and rare characters take two (a **surrogate pair**), so `"😀".length` is `2`. Strings are immutable: methods such as `toUpperCase` return a new string.

**Primitives and wrapper objects.** When you write `"abc".length` or `(42).toFixed(2)`, the engine temporarily wraps the primitive in an object (`String`, `Number`) to find the method, and discards the wrapper immediately. This is called **boxing**. You almost never create wrappers yourself with `new String(...)`: `typeof new String("a")` is `"object"` and `new Boolean(false)` is truthy.

**Representation of objects.** An object variable holds a reference to a structure on the **heap**, a table of property names and values (with a link to its prototype). Passing an object to a function passes a copy of the reference, so the function can change the original object but cannot make the caller's variable point somewhere else. This is called **call by sharing**.

**The conversion protocol.** To convert an object to a primitive, the engine calls `obj[Symbol.toPrimitive](hint)` if it exists. Otherwise it calls `valueOf()` and `toString()` in an order that depends on the hint (`"number"`, `"string"` or `"default"`, where `"default"` is treated like `"number"` except for `Date`). This is why `[] + {}` is `"[object Object]"` and `{} + []` in some contexts is `0`.

## Best practices

* Convert at the **boundary**: turn text from files, forms, URLs and storage into the correct type the moment it enters your code.
* Use **`===`** and **`!==`** for comparisons (next lesson), and `Number.isNaN`, `Number.isFinite` and `Number.isInteger` for number checks.
* Use **`??`** instead of **`||`** when `0`, `""` and `false` are valid values.
* Prefer explicit conversions (`Number(x)`, `String(x)`, `Boolean(x)`) over tricks (`+x`, `x + ""`, `!!x`) when readers must understand the intent. The shortcuts are fine when they are idiomatic in your team.
* Use `Array.isArray` for arrays, `value === null` for null, and `typeof` for the rest.
* Do not use wrapper constructors (`new String`, `new Number`, `new Boolean`).
* Use `BigInt` for integers beyond 2^53, and never for money. For money use whole minor units (cents), or a decimal library.
* Never rely on object-to-string conversion for output. Format deliberately (`JSON.stringify`, template literals with specific fields).

## Practice

**Exercise 1.** Without running the code, say what each expression gives: `typeof NaN`, `typeof []`, `typeof null`, `typeof typeof 1`.

:::solution
```javascript
console.log(typeof NaN, typeof [], typeof null, typeof typeof 1);
```
```output
number object object string
```
`typeof 1` is the string `"number"`, and `typeof` of a string is `"string"`.
:::

**Exercise 2.** A form field gives you the text `"19.99"` and another gives `"3"`. Compute the total price (`19.99 * 3`) and print it with two decimals, making the conversions explicit.

:::solution
```javascript
const priceText = "19.99";
const quantityText = "3";
const total = Number(priceText) * Number(quantityText);
console.log(total.toFixed(2));
```
```output
59.97
```
:::

**Exercise 3.** Predict, then check: `console.log("3" + 4 + 5, 3 + 4 + "5", "3" - 1, "3" * "4")`.

:::solution
```javascript
console.log("3" + 4 + 5, 3 + 4 + "5", "3" - 1, "3" * "4");
```
```output
345 75 2 12
```
:::

**Exercise 4.** Write `isBlank(value)` that returns `true` for `null`, `undefined`, an empty string or a string with only spaces, and `false` for everything else, including `0` and `false`.

:::hint
Check for `null` and `undefined` first, then for strings.
:::

:::solution
```javascript
function isBlank(value) {
  if (value === null || value === undefined) return true;
  return typeof value === "string" && value.trim() === "";
}

console.log(isBlank(null), isBlank(undefined), isBlank(""), isBlank("   "));
console.log(isBlank(0), isBlank(false), isBlank("a"));
```
```output
true true true true
false false false
```
:::

**Exercise 5.** Show that `0.1 + 0.2` is not `0.3`, then compare the two numbers correctly using a tolerance.

:::hint
`Number.EPSILON` is the gap between 1 and the next representable number. Compare the absolute difference with a small tolerance.
:::

:::solution
```javascript
const sum = 0.1 + 0.2;
console.log(sum, sum === 0.3);
console.log(Math.abs(sum - 0.3) < Number.EPSILON);
```
```output
0.30000000000000004 false
true
```
For money, avoid the problem by working in whole cents.
:::

## Quick quiz

**1.** What are the seven primitive types?

:::answer
`undefined`, `null`, `boolean`, `number`, `bigint`, `string` and `symbol`. Everything else is an object.
:::

**2.** Why is `typeof null` equal to `"object"`?

:::answer
It is a bug from the first version of JavaScript that was never fixed, because changing it would break existing websites. Test for `null` with `value === null`.
:::

**3.** Which values are falsy?

:::answer
`false`, `0`, `-0`, `0n`, `""`, `null`, `undefined` and `NaN`. Everything else is truthy.
:::

**4.** What does `[] + {}` produce, and why?

:::answer
`"[object Object]"`. Both operands are converted to strings: the empty array becomes `""` and the object becomes `"[object Object]"`, and `+` joins them.
:::

**5.** How do you check whether a value is `NaN`?

:::answer
`Number.isNaN(value)` or `Object.is(value, NaN)`. `value === NaN` is always `false`.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What are the data types in JavaScript? (Fresher, very common.) *Seven primitives and object; mention `bigint` and `symbol`, and that `typeof null` is `"object"`.*
* What is the difference between `null` and `undefined`? *`undefined` is the engine's "no value yet"; `null` is an intentional empty value; `null == undefined` but `null !== undefined`.*
* What is type coercion? Give examples. *Implicit conversion by operators; `"5" + 2`, `"5" - 2`, `[] + {}`.*
* What are truthy and falsy values? *List the eight falsy values; `[]` and `{}` are truthy.*
* What is the difference between primitives and objects regarding copying? *Value versus reference.*
* Why is `0.1 + 0.2 !== 0.3`? *IEEE 754 binary floating point; use a tolerance or integers.*
* What is `NaN` and how do you detect it? *Not equal to itself; `Number.isNaN`.*

## Summary

* There are eight types: seven immutable primitives (`undefined`, `null`, `boolean`, `number`, `bigint`, `string`, `symbol`) and `object`.
* `typeof` reports the type, with the quirks `typeof null === "object"` and `typeof function === "function"`. Use `Array.isArray` for arrays.
* Primitives are copied by value, objects by reference, and objects are equal only when they are the same object.
* Eight values are falsy; everything else, including `[]`, `{}` and `"0"`, is truthy.
* Operators convert implicitly: `+` joins text if either side is a string, the others calculate. Convert explicitly with `Number`, `String` and `Boolean` at the boundaries of your program.
* `NaN` is a number that is not equal to itself. Use `Number.isNaN`.

Next: [Operators and Equality](lesson:operators-and-equality), the rules for combining and comparing values.

## References

* [MDN: JavaScript data types and data structures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Data_structures)
* [MDN: typeof](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof)
* [MDN: Truthy](https://developer.mozilla.org/en-US/docs/Glossary/Truthy) and [Falsy](https://developer.mozilla.org/en-US/docs/Glossary/Falsy)
* [MDN: Type coercion](https://developer.mozilla.org/en-US/docs/Glossary/Type_coercion)
* [ECMA-262: ECMAScript Data Types and Values](https://tc39.es/ecma262/#sec-ecmascript-data-types-and-values)
* [ECMA-262: Type Conversion](https://tc39.es/ecma262/#sec-type-conversion)
