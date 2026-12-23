---
title: Errors and Debugging
description: Throw, catch and create errors, use try, catch and finally correctly, read stack traces, wrap errors with a cause, and a practical method for finding bugs with the console and the debugger.
difficulty: BEGINNER
estimatedTime: 55
order: 11
---

## Why this matters

Programs fail: input is wrong, a file is missing, a network call times out, and your own code has bugs. The difference between a fragile program and a robust one is not that the robust one never fails. It is that failures are **detected early, reported clearly and handled in the right place**. Equally important, every developer spends a large share of their time finding the cause of a failure. A calm, repeatable method for debugging is worth more than any single trick, and it starts with reading the error message and the stack trace properly.

## Prerequisites

* [Functions and Closures](lesson:functions-and-closures): you can write functions and callbacks.
* [Your First JavaScript Program](lesson:first-program): you have seen the three common error types.

## Concept: The Error object

An **error** is an object created with `new Error(message)`. It has:

* `name`: the kind of error (`"Error"`, `"TypeError"`, ...);
* `message`: the human-readable description;
* `stack`: a text with the message and the **call stack** at the moment of creation (not standard, but available in every major engine);
* `cause` (ES2022): an optional underlying error, set with `new Error(message, { cause })`.

The built-in subtypes are `TypeError`, `ReferenceError`, `SyntaxError`, `RangeError`, `URIError`, `EvalError` and `AggregateError` (ES2021: several errors at once, in an `errors` array, used by `Promise.any`). You create your own types by extending `Error`, which is explained in the lessons on classes.

## Concept: throw, try, catch and finally

`throw expression` stops the current function and unwinds the call stack until a `catch` handles the error. You can throw **any value**, but you should always throw an `Error` object (or a subclass), because only errors carry a stack trace.

```text
try {
  // code that may fail
} catch (error) {
  // runs if something above threw; `error` is the thrown value
} finally {
  // always runs: after try, after catch, even after a return
}
```

* `catch` is optional if you have `finally`, and the variable is optional too (`catch { }`, ES2019) when you do not need the error.
* `finally` runs **in all cases**: after normal completion, after a `catch`, and when `try` or `catch` execute `return`, `break` or `throw`. It is the place for cleanup (closing a file, hiding a spinner). A `return` inside `finally` overrides everything else, which is why you should avoid it.
* `try`/`catch` catches only errors thrown **while the `try` block runs synchronously**. An error that happens later (inside a timer callback or a promise) is not caught by a surrounding `try`. Asynchronous errors have their own lesson.

**Uncaught errors.** When no `catch` handles an error, a browser prints it to the console and the current task ends; Node.js prints the error and the stack and **exits with code 1**.

## Concept: Errors you create

Throw errors for situations your code cannot or should not handle itself:

* use **`TypeError`** when a value has the wrong type, **`RangeError`** for a value outside the allowed range, and **`Error`** (or your own subclass) for everything else;
* write messages that say **what was wrong and what was expected**: `Invalid age "abc": expected a non-negative integer`;
* **do not catch an error you cannot handle**: let it travel up to a place that can report it or recover;
* when you do catch and rethrow, keep the original as the `cause`, so no information is lost.

A **custom error class** (`class ValidationError extends Error`) lets callers tell your error from others with `instanceof` and carries extra data such as which field failed.

## Concept: Reading a stack trace

A stack trace lists the functions that were running when the error was created, **most recent first**. Every line has a function name, a file and a line and column. Read it like this:

1. Read the **message**: it tells you what happened.
2. Find the **first line that is in your own code**, not in a library or in Node.js internals: it is where the error was created or triggered.
3. Walk down to see **who called it** and with what, until you find the wrong input or the wrong assumption.

## Concept: A method for debugging

1. **Reproduce** the problem reliably, with the smallest input that fails.
2. **Read** the error and the stack trace. Many bugs are solved at this step.
3. **Form a hypothesis** ("the list is empty here") and **test it** by printing the value, or by pausing with a breakpoint, rather than changing code at random.
4. **Narrow it down** by halving: is the data right at the start of the function, in the middle, at the end?
5. **Fix the cause**, not the symptom, and **add a test or check** so that it cannot return.

Tools: `console.log` and `console.table` for quick checks, the **debugger** (breakpoints, stepping, the call stack and scope panels in DevTools or VS Code), `console.trace()` to print the stack at any point, and **assertions** (`node:assert`) to state what must be true.

## Code examples

### Properties of an error object

```javascript title="Properties of an error"
const error = new Error("Something broke");

console.log(error.name, error.message, error instanceof Error);
console.log(typeof error.stack, error.stack.split("\n")[0]);
console.log(String(error));
console.log(JSON.stringify(error), JSON.stringify({ name: error.name, message: error.message }));
console.log(Error("without new") instanceof Error);
```
```output
Error Something broke true
string Error: Something broke
Error: Something broke
{} {"name":"Error","message":"Something broke"}
true
```
> The first line of `stack` is the name and message, and the following lines are the frames. `JSON.stringify` of an error gives `{}`, because its properties are not enumerable: build the object yourself when you need to log or send an error. Calling `Error(...)` without `new` works too.

### finally always runs

```javascript title="finally and return"
function withFinally() {
  try {
    return "try";
  } finally {
    console.log("cleanup runs");
  }
}
console.log(withFinally());

function overridden() {
  try {
    throw new Error("lost");
  } catch {
    return "catch";
  } finally {
    return "finally wins";
  }
}
console.log(overridden());
```
```output
cleanup runs
try
finally wins
```
> The cleanup runs before the function returns. In the second function, the `return` inside `finally` discards the `catch` result, and would even discard a pending error. Do not return from `finally`.

### Throwing and catching with the right type

```javascript title="Validate input and throw a useful error"
function parseAge(text) {
  const age = Number(text);
  if (!Number.isInteger(age) || age < 0) {
    throw new TypeError(`Invalid age ${JSON.stringify(text)}: expected a non-negative integer`);
  }
  return age;
}

for (const input of ["42", "x", "-1", "", "3.5"]) {
  try {
    console.log(parseAge(input));
  } catch (error) {
    console.log(`${error.name}: ${error.message}`);
  }
}
```
```output
42
TypeError: Invalid age "x": expected a non-negative integer
TypeError: Invalid age "-1": expected a non-negative integer
0
TypeError: Invalid age "3.5": expected a non-negative integer
```
> The message quotes the bad value, which makes the log useful later. Note that the empty string passes, because `Number("")` is `0`: a real validator would reject blank input explicitly, a classic case of the conversion rules causing a bug.

### Custom errors and `instanceof`

```javascript title="A custom error class"
class ValidationError extends Error {
  constructor(field, message, options) {
    super(message, options);
    this.name = "ValidationError";
    this.field = field;
  }
}

try {
  throw new ValidationError("age", "Age must be positive");
} catch (error) {
  console.log(error.name, error.field, error.message);
  console.log(error instanceof ValidationError, error instanceof Error);
  console.log(String(error));
}
```
```output
ValidationError age Age must be positive
true true
ValidationError: Age must be positive
```
> The class adds a `field` property and its own name. `instanceof` lets a `catch` block react differently to different kinds of error. Classes are explained fully in a later lesson.

### Wrapping an error with a cause

```javascript title="Keep the original error"
function loadSettings(text) {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new Error("Could not load settings", { cause });
  }
}

try {
  loadSettings("{bad");
} catch (error) {
  console.log(error.message, "<-", error.cause.name);
}

const many = new AggregateError([new Error("a"), new TypeError("b")], "many failed");
console.log(many.name, many.message, many.errors.map((e) => e.message));
```
```output
Could not load settings <- SyntaxError
AggregateError many failed [ 'a', 'b' ]
```
> The new error says what the **program** was trying to do, and the `cause` keeps what actually went wrong. Tools print the whole chain. The `AggregateError` line just shows the shape that `Promise.any` produces.

### Anything can be thrown, but only errors have a stack

```javascript title="Throwing non-errors"
try {
  throw "a string";
} catch (value) {
  console.log(typeof value, value instanceof Error);
}

try {
  throw { code: 404 };
} catch (value) {
  console.log(value.code);
}

console.log(Error.isError(new Error("x")), Error.isError({ name: "Error" }));
```
```output
string false
404
true false
```
> A thrown string has no stack and no `name`, so it is useless when you debug. `Error.isError` (ES2026) is a reliable test that also works for errors coming from another realm (an iframe or a worker), where `instanceof` fails.

### Rethrowing

```javascript title="Handle what you can, rethrow what you cannot"
function readNumber(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null;
    }
    throw error;
  }
}

console.log(readNumber("42"), readNumber("oops"));

try {
  try {
    throw new Error("inner");
  } catch (error) {
    console.log("log and rethrow");
    throw error;
  }
} catch (error) {
  console.log("outer got", error.message);
}
```
```output
42 null
log and rethrow
outer got inner
```
> The function handles the one error it understands and lets all others continue to the caller. Swallowing every error with an empty `catch` hides bugs.

### Assertions

```javascript title="node:assert states what must be true"
import assert from "node:assert/strict";

try {
  assert.equal(1 + 1, 3);
} catch (error) {
  console.log(error.name, error.code, error.actual, error.expected);
}

try {
  assert.deepEqual({ a: 1 }, { a: 2 });
} catch (error) {
  console.log(error.name, error.code);
}

assert.ok(typeof "text" === "string");
console.log("assertions passed");
```
```output
AssertionError ERR_ASSERTION 2 3
AssertionError ERR_ASSERTION
assertions passed
```
> An assertion throws an `AssertionError` when its condition is false. The strict version compares with `===` and `deepStrictEqual`. Assertions are the foundation of the test runner covered in the Node.js stage.

### An uncaught error

```javascript throws title="An uncaught error ends the program"
console.log("before");

function fail() {
  throw new Error("boom");
}

fail();
console.log("never printed");
```
```output
before
```
> The program stops at the throw. Node.js writes the error and its stack to the error stream and exits with code 1, so nothing after the call runs.

### What a stack trace looks like

```text
file:///project/app.mjs:2
  return JSON.parse(text).items.length;
                               ^

TypeError: Cannot read properties of null (reading 'length')
    at parse (file:///project/app.mjs:2:32)
    at load (file:///project/app.mjs:6:10)
    at file:///project/app.mjs:9:13
    at #evaluateSync (node:internal/modules/esm/module_job:702:24)
    ...
```

> Real output of a small program in which `parse` reads `.length` of `null`. The message says what happened, the caret points at the exact spot, and the first lines name `parse`, then `load` (the caller), then the top level of the file. The lines that start with `node:internal` belong to Node.js, not to your code, and can be ignored.

## Common mistakes and gotchas

**An empty `catch` block.** `catch {}` hides the failure and leaves you with a program that "does nothing". At least log the error, or handle a specific case and rethrow the rest.

**Catching too much.** Wrapping fifty lines in one `try` makes it hard to know what failed. Keep the `try` block small, and handle errors close to where you can respond.

**Throwing strings or plain objects.** They have no stack trace. Throw `Error` objects.

**Losing the original error.** `throw new Error("failed")` inside a `catch` without `cause` throws away the real reason.

**Expecting `try`/`catch` to catch asynchronous errors.** A `try` around `setTimeout(...)` or a promise chain does not see errors that happen later. Use `.catch` or `await` inside the `try`.

**Using `return` in `finally`.** It silently overrides results and errors.

**Logging the error and also throwing it** at every level, which makes each failure appear many times in the logs. Log where you handle it.

**Debugging by changing code at random.** Reproduce the failure and test a hypothesis instead.

**Ignoring the message.** Read it twice: it often states the exact cause (`x is not a function`, `Cannot read properties of undefined (reading 'name')`).

**Leaving `debugger` or `console.log` calls in the code.** Remove them before committing.

## Under the hood

Creating an error object **captures the stack** at that moment: the engine records the chain of active calls, and formats it when `stack` is read. That is why `new Error()` is slightly expensive, and why you should not create errors for ordinary control flow in hot loops. The stack text is formatted by the engine, so its exact shape differs between V8, SpiderMonkey and JavaScriptCore.

`throw` performs **stack unwinding**: the engine pops frames off the call stack one by one, looking at each frame's enclosing `try` blocks, until it finds a `catch` (or `finally`). Anything between is abandoned. Local variables of the abandoned frames are discarded, but values they referenced stay alive if something else still refers to them, and a `finally` block still runs on the way.

When an error reaches the top, the **host** decides what happens. A browser reports it to the console and the `window.onerror` handler, and the page keeps running. Node.js emits an `uncaughtException` event, and if nobody handles it, prints the error and terminates the process with exit code 1. Errors inside promises that nobody handles produce an **unhandled rejection**, which also terminates a Node.js process by default.

Debuggers work by asking the engine to **pause at a location** (a breakpoint or a `debugger` statement). Execution stops with the stack and every scope intact, so you can inspect variables, evaluate expressions in that scope and **step** through the code. **Source maps** let a debugger show your original files when the running code was compiled or minified.

## Best practices

* **Fail fast:** validate input at the edges and throw a clear error early, instead of letting wrong data travel deep into the program.
* Always **throw `Error` objects** (or subclasses), with a message that states the problem and the offending value.
* **Catch only what you can handle.** Otherwise let the error propagate, and have one place near the top that logs it and shows the user a friendly message.
* **Keep the cause** when you wrap an error: `new Error("...", { cause })`.
* Use **custom error classes** for errors that callers must distinguish.
* Use **`finally`** for cleanup, and keep it free of `return`.
* Log errors with the **stack** (`console.error(error)`), and never show raw stack traces to end users.
* Learn the **debugger**: set a breakpoint, step, inspect the scope and the call stack.
* Reproduce first, **change one thing at a time**, and add a test for the bug you fixed.
* Do not use exceptions for normal control flow, such as "item not found" in a loop; return a value instead.

## Practice

**Exercise 1.** Predict the output, then check.

```javascript
function test() {
  try {
    console.log("a");
    throw new Error("x");
  } catch (error) {
    console.log("b");
    return "c";
  } finally {
    console.log("d");
  }
}
console.log(test());
```

:::solution
```javascript
function test() {
  try {
    console.log("a");
    throw new Error("x");
  } catch (error) {
    console.log("b");
    return "c";
  } finally {
    console.log("d");
  }
}
console.log(test());
```
```output
a
b
d
c
```
The `finally` runs after the `catch` has chosen its return value, and before the function actually returns.
:::

**Exercise 2.** Write `safeJsonParse(text, fallback)` that returns the parsed value, or `fallback` when the text is not valid JSON, and rethrows any other kind of error.

:::solution
```javascript
function safeJsonParse(text, fallback) {
  try {
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) return fallback;
    throw error;
  }
}

console.log(safeJsonParse('{"a":1}', {}), safeJsonParse("not json", {}), safeJsonParse("", null));
```
```output
{ a: 1 } {} null
```
:::

**Exercise 3.** Create a `NotFoundError` class with a `resource` property. Write `findUser(id)` over a small array that throws it when the id does not exist, and a caller that handles `NotFoundError` but rethrows other errors.

:::solution
```javascript
class NotFoundError extends Error {
  constructor(resource, id) {
    super(`${resource} ${id} was not found`);
    this.name = "NotFoundError";
    this.resource = resource;
  }
}

const users = [{ id: 1, name: "Ada" }, { id: 2, name: "Grace" }];

function findUser(id) {
  const user = users.find((u) => u.id === id);
  if (!user) throw new NotFoundError("User", id);
  return user;
}

for (const id of [2, 9]) {
  try {
    console.log(findUser(id).name);
  } catch (error) {
    if (!(error instanceof NotFoundError)) throw error;
    console.log(`${error.name}: ${error.message} (${error.resource})`);
  }
}
```
```output
Grace
NotFoundError: User 9 was not found (User)
```
:::

**Exercise 4.** Use `cause` to wrap a failure while reading configuration, and print the full chain of messages from the outer to the inner error using a loop.

:::solution
```javascript
function readConfig(text) {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new Error("Cannot read configuration", { cause });
  }
}

try {
  readConfig("{oops");
} catch (error) {
  for (let e = error; e; e = e.cause) {
    console.log(`${e.name}: ${e.message.split("\n")[0].slice(0, 30)}`);
  }
}
```
```output
Error: Cannot read configuration
SyntaxError: Expected property name or '}'
```
The loop follows `cause` until it is `undefined`. The second message is cut for display, because the wording of engine messages varies.
:::

**Exercise 5.** The function below should return the average, but sometimes prints `NaN`. Debug it by reasoning: add a guard that throws a clear error for an empty list.

```javascript
const average = (numbers) => numbers.reduce((s, n) => s + n, 0) / numbers.length;
console.log(average([]));
```

:::solution
`0 / 0` is `NaN`: the sum of nothing is `0` and the length is `0`. A guard makes the problem visible at its source.

```javascript
function average(numbers) {
  if (numbers.length === 0) {
    throw new RangeError("average() needs at least one number");
  }
  return numbers.reduce((s, n) => s + n, 0) / numbers.length;
}

for (const list of [[2, 4], []]) {
  try {
    console.log(average(list));
  } catch (error) {
    console.log(`${error.name}: ${error.message}`);
  }
}
```
```output
3
RangeError: average() needs at least one number
```
:::

## Quick quiz

**1.** What happens to a `finally` block when `try` contains `return`?

:::answer
It still runs, before the function returns. A `return` inside `finally` would override the original return value or error.
:::

**2.** Why should you throw `Error` objects rather than strings?

:::answer
Error objects carry a stack trace, a name and a message, and can have a `cause`. A string carries none of these.
:::

**3.** Does `try { setTimeout(() => { throw new Error("late"); }, 0); } catch {}` catch the error?

:::answer
No. The callback runs later, after the `try` block has already finished, so the error is not seen by that `catch`.
:::

**4.** What is `error.cause` for?

:::answer
It links to the underlying error when you wrap a failure in a higher-level one, so the original reason is not lost.
:::

**5.** How do you find where an error came from?

:::answer
Read the message, then the first frame of the stack trace that is in your own code, then follow the frames below it to see who called that function and with what.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What are the types of errors in JavaScript? (Fresher, very common.) *`SyntaxError`, `ReferenceError`, `TypeError`, `RangeError`, plus custom errors; give a cause for each.*
* How does `try`/`catch`/`finally` work, and does `finally` run after `return`? *Yes, always; the `return`-in-`finally` override.*
* How do you create a custom error? *Extend `Error`, set `name`, add fields, and pass `cause`.*
* How do you handle errors in asynchronous code? *`try`/`catch` with `await`, `.catch` on promises; unhandled rejections (async lesson).*
* What is a stack trace and how do you read it? *Most recent call first; find the first frame in your own code.*
* How do you debug a JavaScript problem? *Reproduce, read the error, hypothesis, breakpoints, narrow down, test.*
* What does `throw` do to the call stack? *Unwinds until a matching `catch`.*

## Summary

* An error is an object with a `name`, a `message`, a `stack` and an optional `cause`. Always throw `Error` objects, never strings.
* `try` runs code, `catch` handles a thrown value, and `finally` always runs (do not `return` inside it). `try`/`catch` sees only errors thrown synchronously while it runs.
* Validate early and fail with a precise message. Catch only what you can handle, rethrow the rest, and keep the original error as the `cause` when you wrap.
* Custom error classes let callers distinguish errors with `instanceof`.
* Read a stack trace from the message to the first frame in your own code. Debug with a method: reproduce, hypothesise, test, narrow down, fix the cause, add a test.
* The debugger and assertions are stronger tools than scattered `console.log` calls.

Next: [Arrays and Objects](lesson:arrays-and-objects), the two structures that hold most of your data.

## References

* [MDN: Control flow and error handling](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Control_flow_and_error_handling)
* [MDN: Error](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error) and [Error: cause](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause)
* [MDN: try...catch](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch)
* [Node.js: Errors](https://nodejs.org/docs/latest/api/errors.html) and [assert](https://nodejs.org/docs/latest/api/assert.html)
* [Chrome DevTools: JavaScript debugging reference](https://developer.chrome.com/docs/devtools/javascript/reference)
* [ECMA-262: Error Objects](https://tc39.es/ecma262/#sec-error-objects)
