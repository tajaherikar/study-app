---
title: What Is JavaScript?
description: What JavaScript is, where it runs, how the language relates to ECMAScript, browsers, Node.js and the other runtimes, and what makes it different from languages such as Java.
difficulty: BEGINNER
estimatedTime: 35
order: 1
---

## Why this matters

JavaScript is the only programming language that every web browser runs natively, so anything interactive on a web page is JavaScript underneath. The same language also runs on servers, in command-line tools, in desktop apps and in mobile apps. Learning it once opens front-end, back-end and full-stack work. It is also a language with sharp edges, and most of those edges come from a handful of design decisions that are easy to understand once someone explains them. This lesson gives you the map: what the language is, who defines it, and where your code will run.

## Prerequisites

None. You do not need to have programmed before. If you have, the comparison notes with other languages will help, but nothing depends on them.

## Concept: A programming language for the web

**JavaScript** is a high-level, dynamically typed, multi-paradigm programming language. Each of those words matters.

* **High-level:** you describe what you want in readable code and the engine deals with memory and machine instructions. You never allocate or free memory by hand.
* **Dynamically typed:** variables do not have a fixed type. A variable can hold a number now and text later. Types belong to **values**, and they are checked when the code runs. This is the opposite of Java or C, where the compiler checks types before the program runs.
* **Multi-paradigm:** you can write in a procedural style (functions and statements), an object-oriented style (objects and classes) or a functional style (functions as values). Real JavaScript code mixes all three.
* **Interpreted and compiled at once:** the engine reads your source text, but modern engines compile hot code to machine code while the program runs (this is called **just-in-time**, or **JIT**, compilation). You never run a separate compile step to get started.

JavaScript was created by Brendan Eich at Netscape in 1995 so that web pages could react to the user, and it was written in a matter of days. That speed explains several oddities that survive to this day, because the web promises **backward compatibility**: a page written in 1998 should still work in a browser from this year. The language grows by adding things, almost never by removing or changing them.

> **JavaScript has nothing to do with Java.** The name was a marketing decision made when Java was fashionable. The two languages differ in typing, in how objects work and in how they run. Treat them as unrelated.

## Concept: JavaScript, ECMAScript and the host

Three names are easy to mix up.

* **ECMAScript** is the **specification** of the language itself, published as the standard **ECMA-262** by the standards body Ecma International. Its rules are written and maintained by a committee called **TC39**, which includes browser makers, companies and independent experts.
* **JavaScript** is the name everybody uses for the language that implements ECMAScript.
* The **host environment** provides everything the specification does not cover. The language itself has no way to show a page, make a network request, read a file or wait for a timer. Browsers add `document`, `window` and `fetch`. Node.js adds `fs`, `process` and `http`. Both add `console` and `setTimeout`. These are called **Web APIs** or **runtime APIs**, and they are not part of the language.

Keeping the language and the host separate is one of the most useful mental models in this course. When something fails, ask "is this a language rule or a host feature?" and you know where to look.

| Belongs to the language (ECMAScript) | Belongs to the host (browser or Node.js) |
|---|---|
| `let`, `const`, `function`, `class` | `document`, `window`, `localStorage` (browser) |
| `Array`, `Object`, `Map`, `Promise`, `JSON`, `Math` | `fs`, `path`, `process`, `http` (Node.js) |
| `async` and `await` | `setTimeout`, `fetch`, `console` (almost everywhere, but defined by the host) |

## Concept: Engines and runtimes

An **engine** is the program that reads JavaScript and executes it. A **runtime** is an engine plus the host APIs around it.

| Engine | Made by | Used in |
|---|---|---|
| V8 | Google | Chrome, Edge, Node.js, Deno |
| SpiderMonkey | Mozilla | Firefox |
| JavaScriptCore | Apple | Safari, Bun |

Node.js (2009) put V8 outside the browser, which is what allowed JavaScript on servers. **Deno** and **Bun** are newer runtimes with the same goal and different design choices. All of them run the same language, so almost everything in this course works in every one of them. The parts that depend on the host are marked clearly.

## Concept: How the language evolves

The standard changes once a year. A new edition is named after its year, for example **ES2025** or **ES2026**. The largest change came in **ES2015** (often called **ES6**), which added `let`, `const`, classes, arrow functions, modules, promises and much more. Because of that, you will see "ES6" used loosely to mean "modern JavaScript".

A new feature starts as a **proposal** and moves through stages, tracked in the public `tc39/proposals` repository. **Stage 4** means it is finished and will be in the next edition. Engines often ship a feature before it reaches Stage 4 or just after, so what you can use depends on the engine version. This course targets **ECMAScript 2026** and the current Node.js release, and marks the edition of newer features so that you can judge whether your environment supports them. Sites such as MDN and caniuse.com list browser support for every feature.

## Concept: A single thread and an event loop

A JavaScript program runs on **one thread** by default. Only one piece of your code runs at any moment, so there are no data races on ordinary variables. Work that would otherwise block the program, such as waiting for a network response or a timer, is handed to the host and your code carries on. When the result is ready, the host puts a callback in a queue, and the **event loop** runs it when the thread is free. This design is why JavaScript code is full of callbacks, promises and `async` functions. A later stage of the course is devoted to it. For now, remember the rule: **long-running synchronous code freezes everything**, including a web page's buttons and scrolling.

## Code examples

### Same language, different hosts

```javascript title="Which host am I in?"
console.log(typeof window);
console.log(typeof document);
console.log(typeof process);
console.log(typeof globalThis);
console.log(typeof setTimeout);
```
```output
undefined
undefined
object
object
function
```
> This sample runs in Node.js. `window` and `document` do not exist here, because they belong to browsers. `process` belongs to Node.js. `globalThis` (ES2020) is the one name for the global object everywhere, and `setTimeout` is provided by both. In a browser the first four lines would print `object`, `object`, `undefined`, `object`.

### Dynamic typing

```javascript title="Types belong to values"
let thing = 42;
console.log(thing, typeof thing);

thing = "forty-two";
console.log(thing, typeof thing);

thing = [4, 2];
console.log(thing, typeof thing);

thing = null;
console.log(thing, typeof thing);
```
```output
42 number
forty-two string
[ 4, 2 ] object
null object
```
> The same variable holds a number, a string, an array and null in turn. `typeof` reports the type of the current **value**. Arrays and `null` both report `object`, which is a long-standing quirk covered in the lesson on types.

### A quirk that is worth knowing on day one

```javascript title="Default sort compares text"
const numbers = [10, 9, 1, 100];
console.log(numbers.sort());
console.log([10, 9, 1, 100].sort((a, b) => a - b));
```
```output
[ 1, 10, 100, 9 ]
[ 1, 9, 10, 100 ]
```
> Without arguments, `sort` converts items to strings and compares them as text, so `"10"` comes before `"9"`. To sort numbers, pass a comparison function. Many JavaScript surprises have this shape: a rule that makes sense from the history of the language and looks odd when you meet it unprepared.

### A feature detector

```javascript title="Check that a feature exists before using it"
const features = {
  "Array.prototype.at (ES2022)": typeof [].at,
  "Object.groupBy (ES2024)": typeof Object.groupBy,
  "Promise.try (ES2025)": typeof Promise.try,
  "Set.prototype.union (ES2025)": typeof Set.prototype.union,
  "Array.fromAsync (ES2026)": typeof Array.fromAsync,
};

for (const [name, kind] of Object.entries(features)) {
  console.log(`${name}: ${kind === "function" ? "available" : "missing"}`);
}
```
```output
Array.prototype.at (ES2022): available
Object.groupBy (ES2024): available
Promise.try (ES2025): available
Set.prototype.union (ES2025): available
Array.fromAsync (ES2026): available
```
> On a current Node.js release every line says `available`. On an older runtime some of them would say `missing`. Checking with `typeof` is the safe way to probe, because reading an undefined global name directly throws an error, while `typeof` never does.

### Code that talks to a browser (not run here)

```javascript no-run
// This only works in a browser, where the host provides `document`.
const button = document.querySelector("button");
button.addEventListener("click", () => {
  button.textContent = "Clicked!";
});
```

> The language gives you `const`, arrow functions and so on. The host gives you `document`, `querySelector` and `addEventListener`. The browser stage of this course covers all three host calls in detail.

## Common mistakes and gotchas

**Thinking JavaScript is a version of Java.** The two share only a few words in their syntax. Java checks types before running, has classes at its core and runs on the JVM. JavaScript checks types while running and uses objects and prototypes. Advice and idioms from one do not transfer directly to the other.

**Confusing the language with the host.** Writing `document.getElementById("x")` in a Node.js file fails with `ReferenceError: document is not defined`. The error is not a bug in your code's logic: `document` does not exist outside a browser. Likewise `require("fs")` does not exist in a browser.

**Assuming every feature is everywhere.** A new method may work in your editor's Node.js and fail in an older browser a customer uses. Check support tables, or use a tool that rewrites code for older targets (covered in the tooling stage).

**Blocking the single thread.** A loop that runs for five seconds freezes a web page, and in Node.js freezes every request the server is handling. Heavy work belongs in a worker or must be broken into chunks.

**Treating "ES6" as the latest version.** ES6 is the 2015 edition. When someone says "ES6 features", they usually mean everything modern.

## Under the hood

When an engine such as V8 receives your source, it goes through several steps. It **parses** the text into a tree that represents the program (the **abstract syntax tree**). A fast **interpreter** turns that tree into compact **bytecode** and starts running it at once, so a program starts quickly. While running, the engine watches which functions are called often, and which types of values they see. For those **hot** functions, an **optimizing compiler** produces machine code specialised to the observed types. If the program later passes a different type, the engine throws the optimised code away (**deoptimization**) and goes back to the interpreter. This is why code that is consistent in the types it handles runs faster.

Memory is managed by a **garbage collector**: values that no code can reach any more are freed automatically. You cannot free memory by hand. You can still leak memory by keeping references to things you no longer need, a topic covered in the performance lesson.

The **call stack** is a record of which functions are currently running. When a function is called its **execution context** is pushed on the stack, and popped when it returns. The **event loop** lets the host feed new work to this stack whenever it is empty. This picture is the base for the stage on asynchronous JavaScript.

## Best practices

* Keep **language** and **host** apart in your head, and in your code: put pure logic in functions that do not touch `document` or `fs`. Pure logic can be tested in any environment.
* Write for the **current standard** and let tools translate for older targets, instead of avoiding modern features out of habit.
* Check **MDN Web Docs** for how a feature behaves and which environments support it. It is the reference that professional developers use daily.
* Prefer **small, named steps** over clever one-liners. JavaScript will let you write almost anything, so clarity is your job.
* Use `"use strict"` semantics (automatic inside ES modules and classes) to turn silent mistakes into errors. The next lessons show how.

## Practice

**Exercise 1.** Without running anything, say which of these belong to the language and which to a host: `Array`, `document`, `Promise`, `fs`, `setTimeout`, `JSON`.

:::solution
Language (ECMAScript): `Array`, `Promise`, `JSON`. Host: `document` (browser), `fs` (Node.js), and `setTimeout`, which is defined by the host even though almost every host provides it.
:::

**Exercise 2.** Write a program that prints `Running in Node.js` if `process` exists and `Running in a browser` if `window` exists, and `Unknown host` otherwise. Use `typeof` so that the program never throws.

:::hint
`typeof` on an undeclared name returns `"undefined"` instead of throwing.
:::

:::solution
```javascript
if (typeof process !== "undefined" && process.versions?.node) {
  console.log("Running in Node.js");
} else if (typeof window !== "undefined") {
  console.log("Running in a browser");
} else {
  console.log("Unknown host");
}
```
```output
Running in Node.js
```
The check on `process.versions?.node` matters because some browser tools define a fake `process`. `?.` is optional chaining, covered later.
:::

**Exercise 3.** Predict the output, then check.

```javascript
console.log([5, 25, 100, 1].sort());
```

:::solution
```javascript
console.log([5, 25, 100, 1].sort());
```
```output
[ 1, 100, 25, 5 ]
```
Default sorting compares strings: `"1"`, `"100"`, `"25"`, `"5"`.
:::

**Exercise 4.** Using `typeof`, print whether the following are available in your runtime: `structuredClone`, `fetch`, `queueMicrotask`, `Temporal`.

:::solution
```javascript
for (const name of ["structuredClone", "fetch", "queueMicrotask", "Temporal"]) {
  console.log(name, typeof globalThis[name] !== "undefined");
}
```
```output
structuredClone true
fetch true
queueMicrotask true
Temporal true
```
`Temporal` is a finished proposal that is expected in the next edition of the standard. Current Node.js has it, but it may be missing in other environments.
:::

## Quick quiz

**1.** Is JavaScript compiled or interpreted?

:::answer
Both. Engines interpret bytecode first and compile frequently used code to machine code while the program runs (JIT compilation). There is no separate compile step for the developer.
:::

**2.** What is the difference between ECMAScript and JavaScript?

:::answer
ECMAScript is the standard (ECMA-262) that defines the language. JavaScript is the common name for the language implemented by engines that follow that standard, together with the host APIs of the environment.
:::

**3.** Why does `document.title` fail in a Node.js script?

:::answer
`document` belongs to the browser, not to the language. Node.js does not provide it, so the name is undefined and reading it throws a `ReferenceError`.
:::

**4.** How many threads run your JavaScript code in an ordinary program?

:::answer
One. Waiting work is handled by the host, and finished results are delivered through the event loop. Parallel work needs workers.
:::

**5.** What does Stage 4 of the TC39 process mean?

:::answer
The proposal is finished and approved to be included in the next edition of the ECMAScript standard.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What is JavaScript, and how is it different from Java? *Dynamic versus static typing, prototype-based objects, different runtimes and no relationship beyond the name.*
* What is ECMAScript? *The standard behind the language, maintained by TC39 and published yearly.*
* Is JavaScript single-threaded? *Yes for your code on one thread; the host does the waiting and the event loop delivers results. Workers give real parallelism.*
* What is the difference between a runtime and an engine? *The engine runs the language (V8); the runtime adds host APIs (Node.js, a browser).*
* Why is JavaScript called dynamically typed? *Variables have no fixed type; values carry a type that is checked at run time.*

## Summary

* JavaScript is a dynamically typed, multi-paradigm language that runs in browsers and in runtimes such as Node.js, Deno and Bun.
* ECMAScript (ECMA-262) is the standard; TC39 maintains it and publishes a new edition every year. This course targets ES2026.
* The **language** and the **host environment** are separate: `document` and `fs` are host features.
* Engines parse, interpret and just-in-time compile your code. Memory is garbage collected.
* Your code runs on one thread; the event loop delivers the results of waiting work. Long synchronous code freezes everything.
* It has nothing to do with Java except its name.

Next: [Setting Up: Node, an Editor and DevTools](lesson:setup-node-and-devtools), to get a working environment.

## References

* [MDN Web Docs: JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
* [ECMA-262: the ECMAScript language specification](https://tc39.es/ecma262/)
* [TC39 proposals and stages](https://github.com/tc39/proposals)
* [Node.js documentation](https://nodejs.org/docs/latest/api/)
* [MDN: JavaScript technologies overview](https://developer.mozilla.org/en-US/docs/Web/JavaScript/JavaScript_technologies_overview)
