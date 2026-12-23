---
title: Variables and Scope
description: Store values with const, let and var, understand block, function and module scope, hoisting and the temporal dead zone, shadowing, and the classic loop-closure trap.
difficulty: BEGINNER
estimatedTime: 55
order: 4
---

## Why this matters

Variables are how a program remembers anything, and **scope** decides where a name can be seen. Almost every confusing JavaScript bug in beginner code is a scope bug: a name that is `undefined` when you expected a value, a loop that captures the wrong number, a variable that changed where nobody expected it. Modern JavaScript has three ways to declare a variable (`const`, `let` and the older `var`), and choosing correctly takes one simple rule that this lesson explains.

## Prerequisites

* [Your First JavaScript Program](lesson:first-program): you know statements, expressions and how to read an error.

## Concept: Declaring variables

A **declaration** creates a name. An **initialization** gives it a first value. Usually you do both at once:

```text
const maxAttempts = 3;   // cannot be reassigned
let score = 0;           // can be reassigned
var legacy = "avoid";    // the old way, see below
```

* **`const`** creates a binding that **cannot be reassigned**. It must be initialized where it is declared.
* **`let`** creates a binding that **can be reassigned**. Without an initial value it holds `undefined`.
* **`var`** is the original keyword from 1995. It has confusing rules (function scope, hoisting with an initial value of `undefined`, redeclaration allowed), and modern code does not use it. You need to know `var` to read old code and to answer interview questions.

**The rule:** use `const` by default. Switch to `let` only when the value must change. Do not use `var`.

`const` does not make a **value** unchangeable, only the **binding**. A `const` that holds an object still lets you change the object's properties, because the variable keeps pointing at the same object. Making the value itself unchangeable is a separate tool (`Object.freeze`, covered later).

## Concept: Scope

**Scope** is the region of code in which a name is visible. JavaScript has these kinds:

* **Block scope:** a block is the code between `{` and `}`, for example the body of an `if` or a loop. `let` and `const` exist only inside the block in which they are declared.
* **Function scope:** a function's parameters and the variables declared inside it are visible only inside that function. `var` is scoped to the whole function and ignores blocks.
* **Module scope:** in an ES module, top-level declarations are visible in that file only. Other files see only what is exported.
* **Global scope:** names defined by the host everywhere, such as `console` and `Math`. All of them live on one object, `globalThis`.

Scopes **nest**. When code uses a name, the engine looks in the current scope first, then in the scope around it, and so on outward until it finds the name or reaches the global scope. This chain is called the **scope chain**. The inner scope can read the outer scope's variables, and the outer scope cannot see the inner scope's.

A name that is declared in an inner scope with the same name as one in an outer scope **shadows** it: inside the inner scope the outer one is hidden, and it is untouched once you leave.

## Concept: Hoisting and the temporal dead zone

Before running any scope, the engine looks through it and registers every declaration. This is called **hoisting**. The effects differ by kind:

| Declaration | Usable before its line? | What you get |
|---|---|---|
| `var` | Yes | `undefined` (the name exists, the value is not assigned yet) |
| `let`, `const` | No | A `ReferenceError`. The span from the start of the scope to the declaration is the **temporal dead zone** (TDZ) |
| `function name() {}` | Yes | The complete function |
| `class` | No | The TDZ, like `let` |

The temporal dead zone is a feature: reading a variable before it has a value is almost always a bug, and the error points straight at it. Declare variables before you use them, and none of this matters in practice.

## Concept: Loops and closures

A `let` in the header of a `for` loop creates a **new binding for every iteration**, so a function created inside the loop remembers its own value. A `var` is a single variable for the whole function, shared by every iteration. This is the famous loop trap, and it is the main reason `let` was added.

## Code examples

### Block scope and function scope

```javascript title="Compare declaration scope"
function showScope() {
  if (true) {
    var functionScoped = "visible";
    let blockScoped = "inside block";
    console.log(blockScoped);
  }

  console.log(functionScoped);
}

showScope();
```
```output
inside block
visible
```
> `blockScoped` exists only inside the `if` block. `functionScoped`, declared with `var`, is visible in the whole function, so it can be read after the block. Trying to read `blockScoped` there would throw a `ReferenceError`.

### const and let

```javascript title="Reassigning, and what const protects"
let score = 0;
score = score + 10;
score += 5;
score++;
console.log(score);

const MAX = 3;
try {
  MAX = 4;
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}

const user = { name: "Ada" };
user.name = "Grace";
console.log(user);
```
```output
16
TypeError: Assignment to constant variable.
{ name: 'Grace' }
```
> `let` can be reassigned. A `const` cannot be given a different value, but an object kept in a `const` can still be changed. `+=` and `++` are shorthand for "read, change, store back".

### Freezing a value

```javascript title="Object.freeze protects the value (shallowly)"
const frozen = Object.freeze({ n: 1, inner: { m: 1 } });

try {
  frozen.n = 2;
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}

frozen.inner.m = 2;
console.log(frozen);
```
```output
TypeError: Cannot assign to read only property 'n' of object '#<Object>'
{ n: 1, inner: { m: 2 } }
```
> A frozen object cannot be changed, and in strict mode an attempt throws. Freezing is **shallow**: the nested `inner` object is a separate object and is still changeable. (Outside strict mode the failed assignment is silently ignored.)

### Reading names before their declaration

```javascript title="What you can read before the declaration"
console.log(hoisted);
var hoisted = "now set";
console.log(hoisted);

try {
  console.log(late);
  let late = 1;
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}

console.log(add(2, 3));
function add(a, b) {
  return a + b;
}

try {
  subtract(3, 1);
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}
var subtract = function (a, b) {
  return a - b;
};
```
```output
undefined
now set
ReferenceError: Cannot access 'late' before initialization
5
TypeError: subtract is not a function
```
> The `var` is hoisted with the value `undefined`, so the first line prints `undefined` instead of failing. The `let` is in its dead zone, so reading it throws. A function declaration is hoisted completely and can be called above its text. A function stored in a `var` is only a `var`: the name exists and holds `undefined`, so calling it gives a `TypeError`, not a `ReferenceError`.

### Shadowing

```javascript title="An inner name hides an outer one"
const level = "global";

function outer() {
  const level = "outer";
  {
    const level = "block";
    console.log(level);
  }
  console.log(level);
}

outer();
console.log(level);
```
```output
block
outer
global
```
> Three different variables share one name. Each line sees the nearest one. Shadowing is legal and sometimes handy, and it is also a source of confusion, so use it with care.

### The loop trap

```javascript title="var is shared, let is per iteration"
const withVar = [];
for (var i = 0; i < 3; i++) {
  withVar.push(() => i);
}

const withLet = [];
for (let j = 0; j < 3; j++) {
  withLet.push(() => j);
}

console.log(withVar.map((fn) => fn()));
console.log(withLet.map((fn) => fn()));
```
```output
[ 3, 3, 3 ]
[ 0, 1, 2 ]
```
> With `var` there is one `i`. By the time the functions are called the loop has finished and `i` is `3`, and all three functions see it. With `let`, each iteration has its own `j`, and each function remembers its own value. This is a first look at **closures**, which have their own lesson.

### Redeclaration, module scope and the global object

```javascript title="Names at the top of a module"
var topVar = 1;
let topLet = 2;
console.log(globalThis.topVar, globalThis.topLet, typeof topVar);

try {
  eval("let a = 1; let a = 2;");
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}

if (true) {
  function inBlock() {
    return 1;
  }
}
console.log(typeof inBlock);
```
```output
undefined undefined number
SyntaxError: Identifier 'a' has already been declared
undefined
```
> In a module, even a top-level `var` stays in the module and does not become a property of the global object. (In an old-style browser script, a top-level `var` does become a property of `window`.) Declaring a `let` name twice in the same scope is a `SyntaxError`, so a typo cannot silently create a second variable. A function declared inside a block is block-scoped in strict code, so it is not visible outside the block.

## Common mistakes and gotchas

**Using a variable before it is declared.** With `let` and `const` this throws `Cannot access 'x' before initialization`. With `var` it silently gives `undefined`, which hides the bug until something fails later.

**Thinking `const` means "deeply constant".** It prevents reassignment of the name only. Use `Object.freeze` (shallow) or a copy-on-change style when you need protection.

**`var` in loops with callbacks.** The result is the same number for every callback (see "The loop trap"). Use `let`.

**Forgetting the declaration keyword.** `count = 0;` in sloppy mode creates a global variable by accident. In modules, and in any strict code, it throws a `ReferenceError`. Always declare.

**Shadowing by accident.** Declaring `const name = ...` inside a function hides an outer `name` with the same spelling, and the outer one is never updated. Descriptive names reduce collisions.

**Using `let` when `const` would do.** It is not an error, but every `let` tells the reader "this changes", so a needless one adds noise.

**Declaring everything at the top "like in C".** Declare each variable as close as possible to where it is first used, in the smallest scope that works.

## Under the hood

When the engine runs a piece of code it first creates an **execution context** for it, which holds the scope's variables in a structure called an **environment** (a lexical environment in the specification). An environment is a table of names and values plus a link to the **outer environment**. That link is how the scope chain works: a name that is not in the current table is looked up in the outer one, and so on to the end.

In the first phase (the **creation phase**) the engine fills the table with all declarations of that scope. A `var` gets an initial value of `undefined`. A function declaration gets its function. A `let` or `const` gets a special **uninitialized** marker. Reading a name with that marker throws, which is the temporal dead zone. In the second phase the code runs line by line, and a `let` or `const` line replaces the marker with the real value.

A `for (let ...)` loop creates a fresh environment for each iteration and copies the loop variable into it, which is why a function created in an iteration keeps that iteration's value alive. An environment lives as long as something can still reach it. A function that you return from another function keeps a reference to the environment it was created in, which is the mechanism behind **closures**. The garbage collector frees an environment when nothing refers to it any more.

At the top level of a CommonJS file Node.js wraps your code in a function, so even `var` does not become global there. In a browser's classic script, a top-level `var` and function declaration are added to the global object, which is one more reason to prefer modules.

## Best practices

* Use `const` by default, `let` when the value must change, and `var` never.
* Declare a variable **where it is first used** and in the **smallest scope** that works.
* Give variables **descriptive names**. Avoid one-letter names except for short loop counters such as `i`.
* Use names that tell the type or role: `isReady`, `userList`, `MAX_RETRIES` for a true constant.
* Avoid shadowing names from an outer scope unless it is deliberate.
* Do not rely on hoisting: declare before use, and place function declarations before they are called when you can.
* Do not create globals: every top-level name in a module is private to the file by default.
* Turn on a linter rule such as `prefer-const` and `no-var` and let the tool enforce the habits above.

## Practice

**Exercise 1.** Declare a constant `course` with the value `"JavaScript"` and a variable `lessonsDone` that starts at 0 and is increased by 3. Print `JavaScript: 3 lessons done`.

:::solution
```javascript
const course = "JavaScript";
let lessonsDone = 0;
lessonsDone += 3;
console.log(`${course}: ${lessonsDone} lessons done`);
```
```output
JavaScript: 3 lessons done
```
:::

**Exercise 2.** Predict what each line prints, then check.

```javascript no-run
console.log(a);
var a = 1;
console.log(typeof b);
let b = 2;
```

:::solution
The first line prints `undefined` (hoisted `var`). The second line throws a `ReferenceError`, because even `typeof` cannot be used on a name in its temporal dead zone.

```javascript
console.log(a);
var a = 1;
try {
  console.log(typeof b);
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}
let b = 2;
```
```output
undefined
ReferenceError: Cannot access 'b' before initialization
```
`typeof` is normally safe for undeclared names, but not for names in the dead zone.
:::

**Exercise 3.** Fix the loop so that it prints 0, 1, 2 when the functions are called later.

```javascript
const callbacks = [];
for (var i = 0; i < 3; i++) {
  callbacks.push(() => i);
}
console.log(callbacks.map((fn) => fn()));
```

:::hint
Change one keyword.
:::

:::solution
```javascript
const callbacks = [];
for (let i = 0; i < 3; i++) {
  callbacks.push(() => i);
}
console.log(callbacks.map((fn) => fn()));
```
```output
[ 0, 1, 2 ]
```
:::

**Exercise 4.** What does this print? Explain which variable each `console.log` sees.

```javascript
const x = "outer";
function show() {
  const x = "inner";
  if (true) {
    const x = "block";
  }
  console.log(x);
}
show();
console.log(x);
```

:::solution
```javascript
const x = "outer";
function show() {
  const x = "inner";
  if (true) {
    const x = "block";
  }
  console.log(x);
}
show();
console.log(x);
```
```output
inner
outer
```
The `block` variable exists only inside the `if` and is never printed. Inside `show` the nearest `x` is the function's own.
:::

**Exercise 5.** Create a frozen configuration object `{ retries: 3, labels: ["a", "b"] }`. Show that you cannot change `retries`, but that `labels.push("c")` still works. Then explain how to make the array safe too.

:::solution
```javascript
const config = Object.freeze({ retries: 3, labels: ["a", "b"] });

try {
  config.retries = 5;
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}

config.labels.push("c");
console.log(config);

const deep = Object.freeze({ retries: 3, labels: Object.freeze(["a", "b"]) });
try {
  deep.labels.push("c");
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}
```
```output
TypeError: Cannot assign to read only property 'retries' of object '#<Object>'
{ retries: 3, labels: [ 'a', 'b', 'c' ] }
TypeError: Cannot add property 2, object is not extensible
```
Freezing is shallow, so freeze nested objects and arrays too, or use a helper that freezes recursively.
:::

## Quick quiz

**1.** Which of `const`, `let` and `var` is function scoped?

:::answer
`var`. `let` and `const` are block scoped.
:::

**2.** Can you change a property of an object stored in a `const`?

:::answer
Yes. `const` prevents reassigning the variable, not mutating the object it points to.
:::

**3.** What is printed by `console.log(x); var x = 5;`?

:::answer
`undefined`. The declaration is hoisted and initialized with `undefined`, and the assignment `5` happens on the next line.
:::

**4.** What is the temporal dead zone?

:::answer
The part of a scope between its start and the line that declares a `let`, `const` or `class` name. Reading the name in that span throws a `ReferenceError`.
:::

**5.** Why do closures in a `for (var ...)` loop all see the same value?

:::answer
`var` creates a single variable for the whole function, so every closure shares it and sees its final value after the loop. `let` makes a new variable per iteration.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What is the difference between `var`, `let` and `const`? (Fresher, very common.) *Scope (function versus block), hoisting behaviour, reassignment, redeclaration; end with "use `const` by default".*
* What is hoisting? *Declarations are registered before code runs; `var` gets `undefined`, function declarations get the whole function, `let` and `const` are in the temporal dead zone.*
* What is the temporal dead zone? *The span before a `let`/`const` is initialised, where access throws.*
* What is a closure, and what is the classic `var` loop problem? *A function with access to its outer variables; with `var` all closures share one variable.*
* Does `const` make an object immutable? *No. Only the binding; use `Object.freeze` for shallow immutability.*
* What is lexical scope? *Scope is decided by where code is written, not where it is called from.*

## Summary

* Use `const` by default, `let` when a value must change, and avoid `var`.
* `let` and `const` are block scoped; `var` is function scoped; module-level names are private to the file.
* Scopes nest, and a name is looked up from the inner scope outward. An inner name can shadow an outer one.
* Hoisting registers declarations first: `var` starts as `undefined`, `let` and `const` are unusable until their line (the temporal dead zone), function declarations are fully available.
* `const` stops reassignment, not mutation. `Object.freeze` is shallow.
* `let` in a loop header gives every iteration its own variable, which fixes the old `var` closure trap.

Next: [Types, Values and Coercion](lesson:types-values-and-coercion), covering what the values you store actually are.

## References

* [MDN: Variables (guide)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Variables)
* [MDN: let](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let), [const](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const), [var](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/var)
* [MDN: Hoisting](https://developer.mozilla.org/en-US/docs/Glossary/Hoisting)
* [MDN: Scope](https://developer.mozilla.org/en-US/docs/Glossary/Scope)
* [ECMA-262: Executable Code and Execution Contexts](https://tc39.es/ecma262/#sec-executable-code-and-execution-contexts)
