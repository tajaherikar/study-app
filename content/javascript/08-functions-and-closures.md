---
title: Functions and Closures
description: Define and call functions as declarations, expressions and arrows, use default and rest parameters, treat functions as values, and understand closures, the feature that lets a function remember its surroundings.
difficulty: BEGINNER
estimatedTime: 70
order: 8
---

## Why this matters

Functions are the main building block of JavaScript. They are how you give a name to a piece of logic, reuse it, test it and pass it around. In JavaScript they are also **values**: you can store a function in a variable, hand it to another function and return it from one. That single idea powers callbacks, event handlers, array methods, promises and most of the framework code you will read. **Closures**, the ability of a function to keep access to the variables around the place where it was created, are what make this style work, and they are among the most frequently asked interview topics.

## Prerequisites

* [Conditions and Loops](lesson:conditions-and-loops): you can write statements that decide and repeat.
* [Variables and Scope](lesson:variables-and-scope): you know block scope, function scope and the scope chain.

## Concept: Defining and calling functions

There are three common ways to write a function.

```text
function add(a, b) { return a + b; }       // function declaration
const add = function (a, b) { return a + b; };   // function expression
const add = (a, b) => a + b;               // arrow function (ES2015)
```

* A **declaration** is hoisted completely, so you can call it before the line where it is written. Use it for top-level named functions.
* A **function expression** is a value that you assign to a variable. It is not usable before its line, like any `const`.
* An **arrow function** is a short form of a function expression. With one expression after `=>` the value is returned automatically (a **concise body**), with braces you need `return`. To return an object literal from a concise body, wrap it in parentheses: `() => ({ ok: true })`. Arrow functions also differ in `this`, `arguments` and the ability to be used with `new`, which the lesson on `this` explains.

**Parameters** are the names in the definition, **arguments** are the values you pass. JavaScript does not check the count: missing arguments are `undefined`, and extra arguments are ignored (but available through the `arguments` object in non-arrow functions).

A function without a `return`, or with a bare `return;`, gives `undefined`.

**Default parameters** (ES2015) apply when an argument is `undefined`: `function greet(name = "friend")`. The default is evaluated at each call and can use earlier parameters. **Rest parameters** collect the remaining arguments into a real array: `function sum(...numbers)`. Prefer rest parameters over `arguments`.

## Concept: Functions are values

A function is an object that can be called. That means everything you can do with a value, you can do with a function:

* store it in a variable, an array or an object property (a function stored in an object is called a **method**);
* pass it as an argument to another function, which is then a **higher-order function**, and the passed function is a **callback**;
* return it from a function.

A function has properties too: `name` (its name) and `length` (the number of parameters before the first default or rest parameter).

A function that depends only on its parameters and returns a result without changing anything outside itself is **pure**: the same input always gives the same output, which makes it easy to test and reason about. A function that changes outside state (a variable, a file, the screen) or reads changing data (the time, a random number) has **side effects**.

An **immediately invoked function expression** (IIFE) is a function that is defined and called in one go, `(() => { ... })()`. It was the standard way to create a private scope before modules existed.

## Concept: Closures

A **closure** is a function **together with the variables of the scope where it was created**. The function keeps access to those variables even after the outer function has finished.

```text
function makeCounter() {
  let count = 0;          // lives in makeCounter's scope
  return () => ++count;   // the inner function remembers `count`
}
```

Every call to `makeCounter` creates a **new** `count` and a new function that remembers it. The variable is not copied: the closure holds a live link to it, so changes are seen by every function that shares the variable. Closures give you **private state** (nobody outside can touch `count`), **function factories** (functions that build specialised functions), and the memory that callbacks and event handlers need.

Every function in JavaScript is a closure. What people call "a closure" in conversation is the case where an inner function is used outside the place where it was defined.

## Code examples

### Three ways to define a function

```javascript title="Declaration, expression and arrow"
function addDeclared(a, b) {
  return a + b;
}

const addExpression = function (a, b) {
  return a + b;
};

const addArrow = (a, b) => a + b;
const square = (n) => n * n;
const makeUser = (name) => ({ name, active: true });

console.log(addDeclared(2, 3), addExpression(2, 3), addArrow(2, 3));
console.log(square(7), makeUser("Ada"));
console.log(hoisted());

function hoisted() {
  return "callable before its line";
}
```
```output
5 5 5
49 { name: 'Ada', active: true }
callable before its line
```
> All three add two numbers. The concise arrow body returns its expression, and the object literal in `makeUser` needs parentheses so that the braces are not read as a function body. A declaration can be called above its text, an expression cannot.

### Parameters, defaults and rest

```javascript title="Flexible parameters"
function greet(name = "friend", punctuation = "!") {
  return `Hello, ${name}${punctuation}`;
}
console.log(greet(), greet("Ada"), greet("Ada", "?"), greet(undefined, "."));

function sum(...numbers) {
  return numbers.reduce((total, n) => total + n, 0);
}
console.log(sum(), sum(1), sum(1, 2, 3, 4));

function first(a, b) {
  return [a, b, arguments.length];
}
console.log(first(1), first(1, 2, 3));

console.log(greet.length, sum.length, first.length, greet.name);
```
```output
Hello, friend! Hello, Ada! Hello, Ada? Hello, friend.
0 1 10
[ 1, undefined, 1 ] [ 1, 2, 3 ]
0 0 2 greet
```
> A default applies only to `undefined`, so passing `undefined` explicitly still triggers it: `greet(undefined, ".")` uses the default name. `...numbers` becomes a real array. Missing arguments are `undefined`, and `arguments.length` counts what was actually passed. `length` ignores parameters from the first default or rest parameter onward.

### Functions as values

```javascript title="Store, pass and return functions"
const operations = {
  add: (a, b) => a + b,
  multiply: (a, b) => a * b,
};
console.log(operations.add(2, 3), operations.multiply(2, 3));

function applyTwice(fn, value) {
  return fn(fn(value));
}
console.log(applyTwice((n) => n * 3, 2));

function multiplier(factor) {
  return (n) => n * factor;
}
const double = multiplier(2);
const triple = multiplier(3);
console.log(double(10), triple(10), multiplier(5)(4));

console.log([3, 1, 2].map((n) => n * 10));
```
```output
5 6
18
20 30 20
[ 30, 10, 20 ]
```
> `applyTwice` is a higher-order function: it receives a function. `multiplier` returns a function that remembers its `factor`, so `double` and `triple` are two functions built from one definition. `map` takes a callback and applies it to every element.

### Make a counter

```javascript title="Make a counter"
function makeCounter() {
  let count = 0;
  return () => ++count;
}

const nextCount = makeCounter();
console.log(nextCount());
console.log(nextCount());
```
```output
1
2
```
> The returned function keeps using `count` after `makeCounter` has returned. Nothing outside can read or change `count` directly.

### Independent closures with private state

```javascript title="Each call creates its own variables"
function createAccount(initial) {
  let balance = initial;
  return {
    deposit(amount) {
      balance += amount;
      return balance;
    },
    withdraw(amount) {
      if (amount > balance) throw new Error("Insufficient funds");
      balance -= amount;
      return balance;
    },
    get balance() {
      return balance;
    },
  };
}

const a = createAccount(100);
const b = createAccount(10);
a.deposit(50);
b.withdraw(5);
console.log(a.balance, b.balance);

try {
  b.withdraw(1000);
} catch (error) {
  console.log(error.message);
}
try {
  a.balance = 1;
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}
console.log(a.balance);
```
```output
150 5
Insufficient funds
TypeError: Cannot set property balance of #<Object> which has only a getter
150
```
> The two accounts have separate `balance` variables, and the only way to change one is through the methods. Setting the balance from outside fails: the property has a getter and no setter, and in strict code that assignment throws. The real balance is still `150`.

### Closures capture variables, not values

```javascript title="A shared variable is seen by every closure"
let message = "first";
const show = () => message;

console.log(show());
message = "second";
console.log(show());

function makePair() {
  let value = 0;
  return { get: () => value, set: (v) => (value = v) };
}
const pair = makePair();
const { get, set } = pair;
set(42);
console.log(get(), pair.get());
```
```output
first
second
42 42
```
> `show` looks up `message` when it runs, not when it was created, so it sees the new value. `get` and `set` share the same `value` variable.

### Closures in practice: once and memoize

```javascript title="Higher-order helpers built from closures"
function once(fn) {
  let called = false;
  let result;
  return (...args) => {
    if (!called) {
      called = true;
      result = fn(...args);
    }
    return result;
  };
}

const init = once(() => {
  console.log("initialising");
  return 42;
});
console.log(init(), init());

function memoize(fn) {
  const cache = new Map();
  return (n) => {
    if (!cache.has(n)) cache.set(n, fn(n));
    return cache.get(n);
  };
}

let calls = 0;
const slowSquare = (n) => {
  calls++;
  return n * n;
};
const fastSquare = memoize(slowSquare);
console.log(fastSquare(9), fastSquare(9), fastSquare(4));
console.log("real calls:", calls);
```
```output
initialising
42 42
81 81 16
real calls: 2
```
> `once` remembers `called` and `result`. `memoize` remembers a cache of earlier answers (a `Map` stores key-value pairs, and has its own lesson), so the real function ran only twice for three calls.

### Functions are objects

```javascript title="Properties of a function"
function describe(a, b = 2, ...rest) {}

console.log(describe.name, describe.length, typeof describe);
console.log(describe instanceof Object);

describe.calls = 0;
describe.calls++;
console.log(describe.calls);

const anonymous = () => {};
console.log(anonymous.name, (function () {}).name === "");
```
```output
describe 1 function
true
1
anonymous true
```
> A function is an object, so you can give it properties. An arrow assigned to a `const` takes the variable's name, and an anonymous function expression that is not assigned has the empty name.

### An IIFE for a private scope

```javascript title="Immediately invoked function expression"
const counter = (() => {
  let hits = 0;
  return {
    hit: () => ++hits,
    total: () => hits,
  };
})();

counter.hit();
counter.hit();
console.log(counter.total(), typeof hits);
```
```output
2 undefined
```
> The function runs at once and returns an object whose methods share the private `hits`. Today, a module file gives you that privacy without the wrapper.

## Common mistakes and gotchas

**Forgetting to call the function.** `button.onclick = handle()` runs `handle` immediately and stores its result. Pass the function itself: `handle`. Likewise `console.log(add)` prints the function, not a sum.

**Forgetting `return`.** A function with braces and no `return` gives `undefined`. This is the most common cause of "my function gives undefined", especially with arrow functions and braces.

**Returning an object literal from an arrow function without parentheses.** `() => { name: "x" }` is a function body with a label, and returns `undefined`.

**A line break after `return`.** As shown in an earlier lesson, it returns `undefined`.

**Mutating the argument.** Objects and arrays are passed by sharing a reference, so `function addItem(list) { list.push(1); }` changes the caller's array. Return a new value, or document that the function modifies its input.

**Using `arguments` in an arrow function.** Arrows have no own `arguments`. Use rest parameters instead.

**Closures in loops with `var`.** All the callbacks share one variable. Use `let`.

**Expecting a closure to copy a value.** It holds the variable. If the variable changes later, the closure sees the change.

**Unintended memory retention.** A closure keeps its whole scope reachable. A long-lived callback that refers to a large object stops it from being freed until the callback itself is released.

**Declaring functions inside loops** or hot paths. Each pass creates a new function object. It is fine for clarity, but is a cost worth knowing in very hot code.

## Under the hood

When a function is **created**, the engine attaches to it a hidden link to the **environment** that is active at that moment, the specification's `[[Environment]]` slot. When the function is **called**, the engine creates a new environment for the call, containing the parameters and local variables, and sets its outer link to that saved environment. Name lookups walk this chain outward. That is all a closure is: a function object carrying a reference to the environment it was born in. Because the environment is referenced, the garbage collector cannot free it as long as the function is reachable. Modern engines optimise this: they only keep the variables that inner functions actually use, so a closure does not necessarily retain every variable of the outer scope, although you should not depend on that for correctness.

A **function declaration** is processed during the creation phase of its scope, which is why it can be called before its line. A function **expression** or arrow is created when execution reaches it.

Arguments are passed by **sharing**: the parameter receives a copy of the value for primitives and a copy of the **reference** for objects. Reassigning a parameter changes only the local name. Mutating the object it points to is visible to the caller.

Each call pushes a **frame** on the **call stack** holding the parameters, locals and return address, and pops it on return. Deep recursion can exhaust the stack and throws `RangeError: Maximum call stack size exceeded`, which the lesson on recursion examines.

## Best practices

* Give functions **one clear job** and a verb name: `calculateTotal`, `isValid`, `fetchUser`.
* Prefer **pure functions**: pass data in, return data out, and keep side effects at the edges of the program.
* Use **arrow functions** for short callbacks and **declarations** for named top-level functions. Use **default parameters** instead of `x = x || default`.
* Use **rest parameters** rather than `arguments`.
* Keep the **number of parameters small** (three or fewer). For more, accept a single options object: `createUser({ name, role })`.
* Return early on invalid input (guard clauses).
* Do not mutate arguments unless that is the explicit purpose of the function.
* Use closures for private state and factories, and release long-lived closures (event listeners, timers) when they are no longer needed.
* Name callbacks when it helps stack traces: a named function shows up by name in an error trace.

## Practice

**Exercise 1.** Write three versions of `isEven(n)`: a declaration, an expression and an arrow function. Print `isEven(4)` and `isEven(7)` for one of them.

:::solution
```javascript
function isEvenDeclared(n) {
  return n % 2 === 0;
}
const isEvenExpression = function (n) {
  return n % 2 === 0;
};
const isEven = (n) => n % 2 === 0;

console.log(isEven(4), isEven(7), isEvenDeclared(10), isEvenExpression(3));
```
```output
true false true false
```
:::

**Exercise 2.** Write `average(...numbers)` that returns the average of any number of arguments, or `0` when there are none.

:::solution
```javascript
function average(...numbers) {
  if (numbers.length === 0) return 0;
  return numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
}
console.log(average(), average(4), average(1, 2, 3, 4));
```
```output
0 4 2.5
```
:::

**Exercise 3.** Write `makeGreeter(greeting)` that returns a function taking a name. Use it to build `hello` and `goodbye`.

:::solution
```javascript
function makeGreeter(greeting) {
  return (name) => `${greeting}, ${name}!`;
}
const hello = makeGreeter("Hello");
const goodbye = makeGreeter("Goodbye");
console.log(hello("Ada"), goodbye("Grace"));
```
```output
Hello, Ada! Goodbye, Grace!
```
:::

**Exercise 4.** Create `makeCounter(start = 0, step = 1)` that returns an object with `next()` and `reset()`. Show that two counters are independent.

:::solution
```javascript
function makeCounter(start = 0, step = 1) {
  let value = start;
  return {
    next() {
      value += step;
      return value;
    },
    reset() {
      value = start;
    },
  };
}

const evens = makeCounter(0, 2);
const tens = makeCounter(10, 10);
console.log(evens.next(), evens.next(), tens.next());
evens.reset();
console.log(evens.next(), tens.next());
```
```output
2 4 20
2 30
```
:::

**Exercise 5.** What does this print, and why?

```javascript
const funcs = [];
for (var i = 0; i < 3; i++) {
  funcs.push(function () {
    return i * 10;
  });
}
console.log(funcs.map((f) => f()));
```

Then change it so that it prints `[ 0, 10, 20 ]` in two different ways.

:::solution
It prints `[ 30, 30, 30 ]`: there is one `i` shared by all closures, and it is `3` after the loop. Fix 1: use `let`. Fix 2: keep `var` and create a new scope per round with a function that takes `i` as a parameter.

```javascript
const withLet = [];
for (let i = 0; i < 3; i++) {
  withLet.push(() => i * 10);
}

const withFactory = [];
for (var j = 0; j < 3; j++) {
  withFactory.push(((k) => () => k * 10)(j));
}

console.log(withLet.map((f) => f()), withFactory.map((f) => f()));
```
```output
[ 0, 10, 20 ] [ 0, 10, 20 ]
```
:::

**Exercise 6.** Write `debounceLike(fn)` that returns a function which only passes through the **last** call of a series made in the same synchronous run. (Use `setTimeout` with 0 ms and a variable in the closure.) Show that three quick calls run `fn` once.

:::hint
Keep the timer id in a closure variable and clear it on every call.
:::

:::solution
```javascript
function lastOnly(fn) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), 0);
  };
}

const log = lastOnly((value) => console.log("ran with", value));
log(1);
log(2);
log(3);
```
```output
ran with 3
```
This is the idea behind real debouncing, with a longer delay. Timers are covered in the asynchronous stage.
:::

## Quick quiz

**1.** What is the difference between a function declaration and a function expression?

:::answer
A declaration is hoisted completely and can be called before its line. An expression is a value assigned to a variable and is available only after the line that creates it.
:::

**2.** What does `(a, b = 5) => a + b` return for `f(1)` and `f(1, undefined)`?

:::answer
`6` in both cases. A default parameter applies when the argument is missing or `undefined`.
:::

**3.** What is a closure?

:::answer
A function that keeps access to the variables of the scope in which it was created, even after that scope has finished running.
:::

**4.** Why does `() => { value: 1 }` return `undefined`?

:::answer
The braces are read as a function body, and `value: 1` is a label followed by an expression. Wrap an object literal in parentheses: `() => ({ value: 1 })`.
:::

**5.** Are arguments passed by value or by reference?

:::answer
By sharing: primitives behave like copies, and for objects a copy of the reference is passed, so the function can mutate the object but cannot change which object the caller's variable holds.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What is a closure? Give an example and a use case. (Fresher, very common.) *Function plus lexical environment; counter, private state, factories, callbacks.*
* What is the difference between function declarations, expressions and arrow functions? *Hoisting, naming, and `this`, `arguments` and `new` behaviour for arrows.*
* What is a higher-order function? *Takes or returns a function; `map`, `filter`, `reduce`, decorators.*
* What is a pure function and why does it matter? *No side effects, same input gives the same output; testable and cacheable.*
* What are default and rest parameters? *Defaults apply to `undefined`; rest collects the remaining arguments in an array.*
* What is an IIFE and why was it used? *Immediate scope creation before modules.*
* What are the memory implications of closures? *They keep their environment alive while reachable.*
* Implement `once`, `memoize` or `debounce`. *Common coding questions built on closures.*

## Summary

* Functions can be declared, written as expressions or as arrows. Declarations are fully hoisted.
* Parameters can have defaults and a rest parameter collects the remaining arguments. JavaScript does not check argument counts.
* Functions are values: store them, pass them as callbacks, return them. Functions that take or return functions are higher-order.
* A closure is a function with a live link to the variables where it was created. It gives you private state and function factories.
* Closures hold variables, not copies of values, and keep their environment alive while they are reachable.
* Prefer small, pure functions, early returns and few parameters.

Next: [Strings and Template Literals](lesson:strings-and-template-literals), working with text.

## References

* [MDN: Functions (guide)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions)
* [MDN: Closures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures)
* [MDN: Arrow function expressions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions)
* [MDN: Default parameters](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Default_parameters) and [Rest parameters](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/rest_parameters)
* [ECMA-262: ECMAScript Function Objects](https://tc39.es/ecma262/#sec-ecmascript-function-objects)
