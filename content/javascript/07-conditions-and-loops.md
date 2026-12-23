---
title: Conditions and Loops
description: Make decisions with if, switch and the ternary operator, and repeat work with for, while, do-while, for-of and for-in, including break, continue, labels and the common loop pitfalls.
difficulty: BEGINNER
estimatedTime: 55
order: 7
---

## Why this matters

Without decisions and repetition a program is only a calculator. **Conditions** let it choose what to do, and **loops** let it do something a thousand times with ten lines of code. JavaScript has more loop forms than most languages, and picking the right one (and knowing the traps of `for...in` and `forEach`) saves real debugging time. This lesson also teaches the habit that separates readable code from tangled code: handle the special cases first and return early.

## Prerequisites

* [Operators and Equality](lesson:operators-and-equality): you can write conditions with `===`, `&&`, `||` and `??`.

## Concept: Decisions with if, else and switch

```text
if (condition) {
  // runs when the condition is truthy
} else if (otherCondition) {
  // ...
} else {
  // runs when none matched
}
```

The condition can be **any expression**: JavaScript converts it to a boolean using the truthy and falsy rules. Always use braces, even for a single statement; a missing pair of braces is a classic source of bugs when someone adds a second line later.

**`switch`** compares one value against several cases using **strict equality** (`===`). Each case ends with `break`, otherwise execution **falls through** into the next case. A `default` case runs when nothing matched. `switch` suits a fixed list of discrete values. For ranges or mixed conditions, use `if` / `else if`.

The **ternary operator** `condition ? a : b` is the expression form of a decision. Use it for simple choices and avoid nesting it.

**Guard clauses** keep code flat: instead of wrapping the main logic in nested `if` blocks, check the invalid or special cases first and `return` (or `throw`) immediately.

## Concept: Loops

| Loop | Use it when |
|---|---|
| `for (init; test; update)` | You know the number of rounds, or you need the index |
| `while (test)` | You repeat until a condition changes and the number of rounds is not known |
| `do { } while (test)` | The body must run at least once |
| `for (const x of iterable)` | You want each **value** of an array, string, Map, Set or any iterable |
| `for (const key in object)` | You want the enumerable **property names** of an object (rarely an array) |

* **`break`** ends the loop immediately. **`continue`** skips to the next round.
* A **label** names a loop (`outer: for (...)`), so that `break outer` or `continue outer` can leave or continue an enclosing loop from a nested one.
* The variable of a `for` loop is best declared with `const` in `for...of` (a new binding each round, as in the scope lesson) and with `let` in a classic `for`.

`for...of` works on anything **iterable**: arrays, strings (it iterates **code points**, so an emoji is one item), `Map`, `Set`, generators and more. `for...in` visits the **enumerable property names**, including inherited ones, as **strings**, and in an order that is not what you want for arrays. For objects, prefer `Object.keys`, `Object.values` or `Object.entries` with `for...of`.

Arrays also have `forEach`, `map`, `filter` and similar methods, covered in the lessons on arrays. They are not loops in the language sense: you **cannot** `break` out of `forEach`, and `return` inside it only ends that one callback.

## Code examples

### if, else if, else

```javascript title="Choose a grade"
function grade(score) {
  if (score < 0 || score > 100) {
    return "invalid";
  }
  if (score >= 90) {
    return "A";
  } else if (score >= 75) {
    return "B";
  } else if (score >= 50) {
    return "C";
  }
  return "F";
}

console.log([95, 80, 55, 10, -5, 101].map(grade));
```
```output
[ 'A', 'B', 'C', 'F', 'invalid', 'invalid' ]
```
> The invalid input is handled first with a guard clause. The rest reads top to bottom, and the first matching branch wins.

### switch, fall-through and default

```javascript title="switch uses strict equality"
function daysIn(month) {
  switch (month) {
    case "feb":
      return 28;
    case "apr":
    case "jun":
    case "sep":
    case "nov":
      return 30;
    default:
      return 31;
  }
}
console.log(daysIn("feb"), daysIn("jun"), daysIn("jan"));

function describe(value) {
  switch (value) {
    case 1:
      console.log("number one");
    // falls through on purpose
    case 2:
      console.log("one or two");
      break;
    case "1":
      console.log("the text one");
      break;
    default:
      console.log("something else");
  }
}
describe(1);
describe("1");
describe(3);

const temperature = 5;
switch (true) {
  case temperature < 0:
    console.log("freezing");
    break;
  case temperature < 15:
    console.log("cold");
    break;
  default:
    console.log("warm");
}
```
```output
28 30 31
number one
one or two
the text one
something else
cold
```
> Cases without a `break` share the code below them: that is the right way to group `apr`, `jun`, `sep` and `nov`. The numeric `1` does not match the text `"1"`, because `switch` uses `===`. `switch (true)` is an idiom for a list of range tests, although an `if` chain is usually clearer.

### for, while and do-while

```javascript title="Three ways to repeat"
let sum = 0;
for (let i = 1; i <= 5; i++) {
  sum += i;
}
console.log(sum);

for (let i = 3; i > 0; i--) {
  console.log(`countdown ${i}`);
}

let number = 9875;
let digitSum = 0;
while (number > 0) {
  digitSum += number % 10;
  number = Math.trunc(number / 10);
}
console.log(digitSum);

let tries = 0;
do {
  tries++;
} while (tries < 0);
console.log(tries);
```
```output
15
countdown 3
countdown 2
countdown 1
29
1
```
> The `for` loop packs the start, the test and the update into one line. The `while` loop peels digits off a number until none remain. The `do...while` body ran once although its condition was false from the start.

### for...of

```javascript title="Values, strings and index plus value"
const lessons = ["Variables", "Types", "Loops"];

for (const lesson of lessons) {
  console.log(lesson);
}

for (const [index, lesson] of lessons.entries()) {
  console.log(index + 1, lesson);
}

for (const char of "a😀b") {
  console.log(char);
}
console.log("a😀b".length, [..."a😀b"].length);
```
```output
Variables
Types
Loops
1 Variables
2 Types
3 Loops
a
😀
b
4 3
```
> `entries()` yields `[index, value]` pairs, and the destructuring in the loop head takes them apart (covered later). Iterating a string visits whole characters, so the emoji is one item, while `length` counts UTF-16 code units and says 4.

### for...in and objects

```javascript title="Property names, and the array trap"
const course = { title: "JavaScript", level: "beginner" };
for (const key in course) {
  console.log(key, course[key]);
}

for (const [key, value] of Object.entries(course)) {
  console.log(`${key}=${value}`);
}

const list = ["a", "b"];
list.note = "extra";
for (const key in list) {
  console.log(key, typeof key);
}
```
```output
title JavaScript
level beginner
title=JavaScript
level=beginner
0 string
1 string
note string
```
> `for...in` gives property names as **strings**, and on an array it also lists extra properties, such as `note`. For arrays, use `for...of`. For objects, use `Object.entries`.

### break, continue and labels

```javascript title="Controlling a loop"
for (let i = 1; i <= 10; i++) {
  if (i % 2 === 0) continue;
  if (i > 7) break;
  console.log(i);
}

outer: for (let row = 1; row <= 3; row++) {
  for (let col = 1; col <= 3; col++) {
    if (row * col === 4) break outer;
    console.log(row, col);
  }
}

let attempts = 0;
while (true) {
  attempts++;
  if (attempts === 3) break;
}
console.log(attempts);
```
```output
1
3
5
7
1 1
1 2
1 3
2 1
3
```
> `continue` skips the even numbers and `break` stops after 7. `break outer` leaves both loops at once when `row * col` reaches 4. `while (true)` with a `break` is a legitimate form when the exit condition lives in the middle of the body.

### forEach does not stop

```javascript title="return inside forEach only leaves the callback"
const numbers = [1, 2, 3, 4];

numbers.forEach((n) => {
  if (n === 2) return;
  console.log("forEach", n);
});

for (const n of numbers) {
  if (n === 3) break;
  console.log("for...of", n);
}
```
```output
forEach 1
forEach 3
forEach 4
for...of 1
for...of 2
```
> The `return` in the callback only ends that call, so `3` and `4` are still processed. A `break` in `for...of` really ends the loop. Use `for...of` (or `some` / `every` / `find`) whenever you need to stop early.

### FizzBuzz

```javascript title="A classic exercise"
for (let i = 1; i <= 15; i++) {
  let text = "";
  if (i % 3 === 0) text += "Fizz";
  if (i % 5 === 0) text += "Buzz";
  console.log(text || i);
}
```
```output
1
2
Fizz
4
Buzz
Fizz
7
8
Fizz
Buzz
11
Fizz
13
14
FizzBuzz
```
> Building the text from two independent tests avoids a combined `i % 15` case. The expression `text || i` uses the default idiom: an empty string is falsy, so the number is printed instead.

## Common mistakes and gotchas

**Using `=` in a condition.** `if (x = 3)` assigns. Write `===`.

**Missing `break` in a `switch`.** The code of the next case runs as well. Mark intentional fall-through with a comment, and let a linter (`no-fallthrough`) check it.

**Off-by-one errors.** `i <= array.length` reads one element past the end and gives `undefined`. For an array of length `n`, the indexes are `0` to `n - 1`: use `i < array.length`.

**Modifying a collection while looping over it.** Removing items inside a `for` loop skips elements, because later items shift down. Loop backwards, or build a new array with `filter`.

**Infinite loops.** A `while` whose condition never becomes false, or a `for` that never reaches its end, freezes the program (and in a browser, the page). Check that something inside the loop moves it closer to the exit.

**Using `for...in` on arrays**, or forgetting that its keys are strings, which turns `key + 1` into text joining.

**Expecting `break` or `return` to stop a `forEach`.** They do not.

**Using `var` as the loop variable** with callbacks inside the loop (see the scope lesson).

**Wrapping the main logic in deep nesting.** Four levels of `if` are usually a sign that guard clauses would help.

## Under the hood

A `for...of` loop is built on the **iteration protocol**. The engine asks the iterable for an **iterator** by calling its `[Symbol.iterator]()` method, and then calls `next()` repeatedly. Each call returns an object `{ value, done }`. The loop stops when `done` is `true`. If you leave the loop early with `break`, `return` or an exception, the engine calls the iterator's `return()` method so that it can clean up (for example, close a file). Arrays, strings, `Map`, `Set` and generators all follow this protocol, and you can make your own objects iterable (see the lesson on iterators).

`for...in` works differently: it walks the **enumerable string keys** of an object and then of its prototype chain, which is why inherited and extra properties can show up. The order is integer-like keys in ascending order first, then the other string keys in the order in which they were created.

A `for (let i = 0; ...)` loop creates a **new environment per iteration** and copies the value of `i` into it, as described in the scope lesson. This is what makes closures inside loops work, and the engine optimises the common case where nothing captures the variable.

JavaScript's loops are **synchronous**: a loop that runs for a long time blocks the thread, and nothing else (no click handler, no timer) can run until it finishes. Splitting long work into chunks, or moving it to a worker, is covered in the asynchronous stage.

## Best practices

* **Always use braces** around the bodies of `if`, `else` and loops.
* Use **guard clauses** and early `return` instead of deep nesting.
* Use **`for...of`** for values, `Object.entries` for objects, a classic **`for`** only when you need the index or special stepping, and array methods when you transform data.
* Do not use `for...in` for arrays.
* Prefer **`const`** for the loop variable in `for...of`.
* Keep the **condition and the update** of a `for` loop simple, and never change the loop variable inside the body.
* Use `switch` only for a small set of discrete values, always with `break` or `return`, and a `default` case.
* Name boolean variables as questions (`isValid`, `hasItems`) so that conditions read like sentences.
* Do not nest ternaries more than one level.

## Practice

**Exercise 1.** Write `isLeapYear(year)`. A year is a leap year if it is divisible by 4, except for years divisible by 100, which must also be divisible by 400. Test with 1900, 2000, 2024, 2023.

:::solution
```javascript
function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

console.log([1900, 2000, 2024, 2023].map(isLeapYear));
```
```output
[ false, true, true, false ]
```
:::

**Exercise 2.** Print the multiplication table of 7 from 1 to 5 in the form `7 x 1 = 7`.

:::solution
```javascript
for (let i = 1; i <= 5; i++) {
  console.log(`7 x ${i} = ${7 * i}`);
}
```
```output
7 x 1 = 7
7 x 2 = 14
7 x 3 = 21
7 x 4 = 28
7 x 5 = 35
```
:::

**Exercise 3.** Write `firstNegative(numbers)` that returns the first negative number in an array, or `undefined` when there is none. Use `for...of` and an early return.

:::solution
```javascript
function firstNegative(numbers) {
  for (const n of numbers) {
    if (n < 0) return n;
  }
  return undefined;
}

console.log(firstNegative([4, 8, -3, -9]), firstNegative([1, 2]));
```
```output
-3 undefined
```
:::

**Exercise 4.** Count how many vowels are in `"Conditions and Loops"` using a loop over the characters.

:::solution
```javascript
const text = "Conditions and Loops";
let vowels = 0;
for (const char of text.toLowerCase()) {
  if ("aeiou".includes(char)) vowels++;
}
console.log(vowels);
```
```output
7
```
:::

**Exercise 5.** Find all numbers from 2 to 30 that are prime. Use a nested loop with `continue` on the outer loop (a label) to skip a number as soon as a divisor is found.

:::hint
A number is prime if no number from 2 up to its square root divides it.
:::

:::solution
```javascript
const primes = [];
candidates: for (let n = 2; n <= 30; n++) {
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) continue candidates;
  }
  primes.push(n);
}
console.log(primes.join(" "));
```
```output
2 3 5 7 11 13 17 19 23 29
```
:::

## Quick quiz

**1.** What equality does `switch` use?

:::answer
Strict equality (`===`). `case "1"` does not match the number `1`.
:::

**2.** What happens in a `switch` case without `break`?

:::answer
Execution continues into the next case (fall-through), until a `break`, a `return`, or the end of the switch.
:::

**3.** Which loop gives you the values of an array, and which gives you property names?

:::answer
`for...of` gives the values (of any iterable). `for...in` gives enumerable property names, as strings.
:::

**4.** Does `return` inside a `forEach` callback end the surrounding function?

:::answer
No. It only ends that single callback call, and `forEach` continues with the next element.
:::

**5.** What does `break outer;` do?

:::answer
It ends the loop labelled `outer`, even when the `break` is inside a nested loop.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What is the difference between `for...in` and `for...of`? (Fresher, very common.) *Keys versus values, strings versus any iterable, inherited properties.*
* Can you `break` out of `forEach`? *No; use `for...of`, `some`, `every` or `find`.*
* How does `for...of` work internally? *The iteration protocol: `Symbol.iterator`, `next()` and `{ value, done }`.*
* What is fall-through in `switch`? *Missing `break` runs the next case; sometimes deliberate.*
* How do you avoid deeply nested `if` statements? *Guard clauses, early returns, lookup tables.*
* What does `while (true)` do and when is it acceptable? *Loops until a `break` or `return`; fine when the exit is naturally in the middle.*
* FizzBuzz, reverse a string and the sum of digits are common warm-up exercises.

## Summary

* `if` / `else if` / `else` makes decisions on truthy and falsy conditions; always use braces. `switch` compares with `===` and needs `break`. The ternary is an expression for simple choices.
* Guard clauses and early returns keep code flat and readable.
* `for` suits counted loops, `while` and `do...while` suit unknown counts, `for...of` iterates values of any iterable, and `for...in` lists enumerable property names (avoid it for arrays).
* `break` and `continue` control a loop, labels let you leave nested loops, and a `forEach` callback cannot be stopped.
* `for...of` uses the iterator protocol, and strings iterate by code point.
* Long loops block the single thread.

Next: [Functions and Closures](lesson:functions-and-closures), reusable blocks of code that can remember their surroundings.

## References

* [MDN: Control flow and error handling](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Control_flow_and_error_handling)
* [MDN: Loops and iteration](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Loops_and_iteration)
* [MDN: switch](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/switch)
* [MDN: for...of](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...of) and [for...in](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...in)
* [MDN: Iteration protocols](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols)
* [ECMA-262: Iteration statements](https://tc39.es/ecma262/#sec-iteration-statements)
