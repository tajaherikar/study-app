---
title: Setting Up: Node, an Editor and DevTools
description: Install Node.js and a code editor, run JavaScript from files and the REPL, and use the browser developer tools and console methods to inspect and debug code.
difficulty: BEGINNER
estimatedTime: 40
order: 2
---

## Why this matters

A good setup removes friction. If running a file takes one command and you know how to look inside a running program, you spend your time on learning instead of fighting your tools. JavaScript gives you two places to run code, a browser and Node.js, and professional developers use both every day. This lesson gets both ready and teaches the five inspection habits you will use in every later lesson.

## Prerequisites

* [What Is JavaScript?](lesson:what-is-javascript): you know that the language and the host are separate things.

## Concept: Two ways to run JavaScript

| | Browser | Node.js |
|---|---|---|
| Install | Already on your computer | Download once |
| Where code goes | A `<script>` tag in an HTML page, or the DevTools console | A `.js` or `.mjs` file run from a terminal |
| Host features | `document`, `window`, `fetch`, `localStorage` | `fs`, `path`, `process`, `http` |
| Best for | Pages, interfaces, anything visual | Learning the language, tools, servers, tests |

This course teaches the **language** with Node.js, because a file and a terminal are the simplest possible setup and the output is easy to compare. The browser stage then adds the page-related host features.

## Concept: Install Node.js

1. Go to **nodejs.org** and download the installer for the **LTS** (long-term support) version, or the newest release. LTS releases receive fixes for years and are the right choice for real projects. Node.js numbers its versions from the front: the course samples need **Node 22 or newer**, and are verified on the current release.
2. Open a new terminal (PowerShell or Windows Terminal on Windows, Terminal on macOS, any shell on Linux) and check the installation:

```text
node --version
npm --version
```

Each command prints a version number. `npm` is the package manager that comes with Node.js and is covered in a later lesson.

Many professionals use a **version manager** (for example `fnm`, `nvm` or Volta) so that they can switch Node.js versions per project. You do not need one yet.

## Concept: Editor and project folder

Any text editor works, but a code editor gives you syntax colouring, error underlines and a built-in terminal. **Visual Studio Code** is the most widely used one for JavaScript and is free. Create a folder for the course, open it in the editor, and create a file named `hello.js`.

Run it from the terminal opened in that folder:

```text
node hello.js
```

Useful variations, all built into Node.js:

* `node` alone starts the **REPL** (read-eval-print loop), an interactive prompt where each line you type is evaluated at once. It is perfect for trying out a single expression. Type `.exit` or press Ctrl+D to leave.
* `node --watch hello.js` runs the file again every time you save it.
* `node --inspect-brk hello.js` starts the script paused and waits for a debugger, for example the one in VS Code or Chrome.

## Concept: File extensions and module type

Node.js can read a file in two **module systems**. **ES modules** (the standard) use `import` and `export`. **CommonJS** (the older Node.js way) uses `require` and `module.exports`. Node.js decides which one to use for a `.js` file by looking at the nearest `package.json`: with `"type": "module"` the file is an ES module, otherwise it is CommonJS. The extension `.mjs` always means ES module and `.cjs` always means CommonJS.

This course writes ES modules everywhere. Modules are always in **strict mode** and allow `await` at the top level. A later lesson explains the difference in depth.

## Concept: Browser developer tools

Every major browser ships **developer tools** (DevTools). Open them with **F12**, or **Ctrl+Shift+I** (on a Mac, **Cmd+Option+I**), or right-click a page and choose **Inspect**. The panels you need first:

* **Console:** type JavaScript and see results, and read what `console.log` printed and every error.
* **Elements:** the live HTML and CSS of the page, which you can edit.
* **Sources:** the files of the page. Click a line number to set a **breakpoint**, and the program pauses there so that you can inspect every variable.
* **Network:** every request the page made, with timing, headers and responses.
* **Application:** storage such as `localStorage` and cookies.
* **Performance:** a recording of what the page did, for finding slow code.

To try JavaScript with an HTML page, create `index.html` next to your folder:

```html
<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>Hello</title></head>
  <body>
    <h1>Hello</h1>
    <script type="module" src="app.js"></script>
  </body>
</html>
```

Open it in the browser and look at the Console tab. `type="module"` makes the script an ES module, so it behaves the same way as the files you run in Node.js. A module script is deferred automatically, so the page is already parsed when it runs. Browsers block some features for pages opened from the file system. For anything beyond a first try, serve the folder with a local server, for example `npx serve` or the Live Server extension of VS Code.

## Concept: Five inspection habits

1. **`console.log` with several values** prints them on one line, in order: `console.log("count:", count)`. Objects and arrays are printed in a readable form.
2. **`console.table`** prints an array of objects as a table.
3. **`console.group` and `console.groupEnd`** indent related lines.
4. **`console.error`, `console.warn`, `console.assert`** write to the error stream or only when a condition is false, and show up differently in DevTools.
5. **The debugger.** A line containing only `debugger;` pauses the program when a debugger is attached (DevTools open, or `node --inspect-brk`), exactly like a breakpoint. When paused you see the call stack, every variable in scope, and can step line by line.

## Code examples

### Running a file with arguments

```javascript title="Command-line arguments" args="Ada Lovelace"
const names = process.argv.slice(2);
console.log(names);
console.log(`Hello, ${names.join(" ")}!`);
```
```output
[ 'Ada', 'Lovelace' ]
Hello, Ada Lovelace!
```
> `process.argv` is an array with the path of Node.js, the path of your script, and then the arguments you typed after the file name. `slice(2)` keeps only your arguments.

### Reading from standard input

```javascript title="Reading standard input" stdin="Ada"
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
console.log(`Hello, ${Buffer.concat(chunks).toString().trim()}!`);
```
```output
Hello, Ada!
```
> Standard input is a stream. `for await` reads it chunk by chunk, which is explained in the lessons on async iteration. Top-level `await` works because this file is an ES module. You can try it with `echo Ada | node hello.mjs`.

### What a module knows about itself

```javascript title="Module facts"
import path from "node:path";

console.log(path.basename(import.meta.filename));
console.log(typeof import.meta.url, import.meta.url.startsWith("file:///"));
console.log(typeof require, typeof module, typeof __filename);
```
```output
main.mjs
string true
undefined undefined undefined
```
> `import.meta` holds information about the current ES module. In ES modules the CommonJS names `require`, `module` and `__filename` do not exist, so `typeof` reports `undefined`. The file is called `main.mjs` here only because of the way these lessons are verified.

### The same names in CommonJS

```javascript cjs title="A CommonJS script"
console.log(typeof require, typeof module, typeof exports);
console.log(this === module.exports);
```
```output
function object object
true
```
> A `.cjs` file is a classic Node.js script, and `require`, `module` and `exports` exist. Node.js wraps every CommonJS file in a function, and at the top level `this` is the same object as `module.exports`. In an ES module, top-level `this` is `undefined`.

### Checking the Node.js version in code

```javascript title="Fail early on an old runtime"
const major = Number(process.versions.node.split(".")[0]);

if (major < 22) {
  throw new Error(`Node 22 or newer is required, found ${process.versions.node}`);
}
console.log("Node.js is new enough");
```
```output
Node.js is new enough
```
> A guard like this at the start of a script gives a clear message instead of a confusing failure later.

### Console methods for inspection

```javascript title="table, group, dir and format strings"
console.table([
  { id: 1, title: "Variables" },
  { id: 2, title: "Functions" },
]);

console.group("Lesson");
console.log("inside");
console.groupEnd();
console.log("outside");

console.dir({ a: { b: { c: 1 } } }, { depth: 0 });
console.log("%s has %d lessons", "JS", 66);
```
```output
┌─────────┬────┬─────────────┐
│ (index) │ id │ title       │
├─────────┼────┼─────────────┤
│ 0       │ 1  │ 'Variables' │
│ 1       │ 2  │ 'Functions' │
└─────────┴────┴─────────────┘
Lesson
  inside
outside
{ a: [Object] }
JS has 66 lessons
```
> `console.table` draws the table, `group` indents what follows until `groupEnd`, `dir` with `depth: 0` collapses nested objects, and `%s` and `%d` in the first argument are replaced by the following values.

## Common mistakes and gotchas

**Forgetting to save the file** before running it. The terminal runs what is on disk, and an editor shows unsaved changes with a dot on the tab. `node --watch` removes the habit.

**Running the command in the wrong folder.** `Cannot find module '.../hello.js'` almost always means the terminal is not in the folder that contains the file. Use `cd` to move, or give the full path.

**Mixing module systems.** Using `import` in a `.js` file that Node.js treats as CommonJS fails with `SyntaxError: Cannot use import statement outside a module`. Use the `.mjs` extension, or add `"type": "module"` to `package.json`. The reverse, using `require` in an ES module, fails with `ReferenceError: require is not defined in ES module scope`.

**Opening an HTML file from disk and getting blocked requests.** Module scripts and `fetch` are restricted for `file://` pages. Serve the folder with a local server.

**Leaving `debugger;` statements in code.** They do nothing when no debugger is attached, but they should not be committed. A linter rule (`no-debugger`) catches them.

**Trusting only `console.log`.** It is the right first tool, and a slow one for a hard bug. A breakpoint shows every variable at once without having to guess which ones to print.

## Under the hood

**What `node file.js` does.** Node.js starts the V8 engine, loads your file (deciding the module system as described above), runs it from top to bottom and then keeps the process alive as long as something is waiting, such as a timer or an open server. When nothing is left to wait for, the process exits by itself. That is why a script with only `console.log` ends at once and a script with `setInterval` never does.

**`process.argv` and exit codes.** The operating system passes the command line to Node.js, which exposes it as `process.argv`. When the process ends it returns an **exit code** to the shell: `0` for success, and any other number for failure. An uncaught exception ends the process with code `1`. Build tools and CI systems rely on this code to know whether a command worked.

**Console output is a stream.** `console.log` writes to standard output and `console.error` writes to standard error. They are two separate streams that a terminal shows together and a shell can separate (`node app.js > out.txt` keeps errors on screen).

**DevTools and the engine.** The DevTools debugger talks to the engine through the **Chrome DevTools Protocol**. Node.js speaks the same protocol with `--inspect`, which is why one debugger interface works for both, and why VS Code can debug a Node.js program with breakpoints in the editor.

## Best practices

* Install an **LTS** version of Node.js for projects, and keep your tools up to date.
* Keep each project in its own folder, and run commands from the project root.
* Use `"type": "module"` in `package.json` for new projects, so that `.js` files are ES modules.
* Learn the **debugger** early. Setting a breakpoint is faster than adding and removing log lines.
* Use `console.table`, `console.group` and `console.dir` for readable output, and remove temporary logging before committing.
* Use `node --watch` while learning.
* Format and lint automatically in the editor (covered in the tooling stage), so that style never takes up your attention.

## Practice

**Exercise 1.** Install Node.js and run `node --version`. Then create `hello.js` containing `console.log("Hello, JavaScript!")` and run it.

:::solution
```text
node hello.js
```
Expected output: `Hello, JavaScript!`.
:::

**Exercise 2.** Write a script that prints the sum of all numbers passed on the command line, for example `node sum.js 1 2 3` prints `6`. Test it with `args`.

:::hint
Everything in `process.argv` is a string. Convert each item with `Number`.
:::

:::solution
```javascript args="1 2 3"
const total = process.argv.slice(2).map(Number).reduce((sum, n) => sum + n, 0);
console.log(total);
```
```output
6
```
:::

**Exercise 3.** Print an array of three objects with `name` and `minutes` fields as a table, with a heading line produced by `console.group`.

:::solution
```javascript
console.group("Plan");
console.table([
  { name: "Variables", minutes: 30 },
  { name: "Functions", minutes: 45 },
  { name: "Arrays", minutes: 40 },
]);
console.groupEnd();
```
```output
Plan
  ┌─────────┬─────────────┬─────────┐
  │ (index) │ name        │ minutes │
  ├─────────┼─────────────┼─────────┤
  │ 0       │ 'Variables' │ 30      │
  │ 1       │ 'Functions' │ 45      │
  │ 2       │ 'Arrays'    │ 40      │
  └─────────┴─────────────┴─────────┘
```
The table is indented because it is printed inside the group.
:::

**Exercise 4.** In the browser: create the `index.html` from this lesson and an `app.js` containing `console.log("loaded")`. Open the page, then open the Console and the Network panels. Find where the script appears, and set a breakpoint on its only line in the Sources panel.

:::solution
Reload the page after setting the breakpoint. The page pauses before `console.log` runs, and the right-hand panel shows the call stack and the scope. Press the resume button to continue.
:::

## Quick quiz

**1.** What does `node` with no arguments start?

:::answer
The REPL, an interactive prompt that evaluates each line.
:::

**2.** What is the difference between `.mjs`, `.cjs` and `.js`?

:::answer
`.mjs` is always an ES module, `.cjs` is always CommonJS. A `.js` file follows the `"type"` field of the nearest `package.json` (CommonJS if it is absent).
:::

**3.** Which function call should you use to print an array of objects as a table?

:::answer
`console.table(array)`.
:::

**4.** What does a `debugger;` statement do when no debugger is attached?

:::answer
Nothing. It only pauses the program when a debugger (DevTools or an attached inspector) is attached.
:::

**5.** Why does `import` fail in a `.js` file in a project without `package.json`?

:::answer
Node.js treats the file as CommonJS, and `import` statements are valid only in ES modules. Rename the file to `.mjs` or set `"type": "module"`.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What is Node.js, and how is it different from a browser? *A runtime built on V8 with file, network and process APIs instead of DOM APIs.*
* What is the difference between CommonJS and ES modules? *`require` and `module.exports` versus `import` and `export`; static versus dynamic loading; ES modules are strict and support top-level `await`.*
* How do you debug JavaScript? *Console methods for quick checks; breakpoints and the call stack in DevTools or an IDE for real problems; mention the Network panel for requests.*
* What is `npm`? *The package manager and registry that comes with Node.js.*
* What does `process.exit(1)` signal? *A non-zero exit code means failure to the shell and to CI.*

## Summary

* You can run JavaScript in a browser or in Node.js. This course uses Node.js for the language and the browser for page-related features.
* Install the LTS version of Node.js and check it with `node --version`. Use a code editor such as VS Code.
* Run a file with `node file.js`, try expressions in the REPL, and use `--watch` while learning.
* `.mjs` files are ES modules, `.cjs` files are CommonJS, and `.js` follows `package.json`.
* DevTools (F12) has Console, Elements, Sources, Network, Application and Performance panels. Breakpoints and `debugger;` pause the program.
* Learn `console.table`, `console.group` and `console.dir`, and stop guessing with logs once a breakpoint is faster.

Next: [Your First JavaScript Program](lesson:first-program).

## References

* [Node.js: Download and installation](https://nodejs.org/en/download)
* [Node.js: Command-line options](https://nodejs.org/docs/latest/api/cli.html)
* [Node.js: Modules, ECMAScript modules](https://nodejs.org/docs/latest/api/esm.html)
* [Node.js: Console](https://nodejs.org/docs/latest/api/console.html)
* [Chrome DevTools documentation](https://developer.chrome.com/docs/devtools)
* [MDN: Console API](https://developer.mozilla.org/en-US/docs/Web/API/console)
