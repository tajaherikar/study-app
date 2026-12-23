---
title: Your First JavaScript Program
description: Write and run a first program: statements and expressions, output, comments, semicolons, case sensitivity, strict mode and how to read the three most common error types.
difficulty: BEGINNER
estimatedTime: 45
order: 3
---

## Why this matters

Every program, however large, is built from a few very small ideas: statements that run in order, expressions that produce values, and text that the engine either accepts or rejects. If you know exactly what the engine does with one line, you can read any code and, more importantly, understand the error message when it refuses. This lesson walks through a first program line by line and teaches you to read the errors you will meet every day.

## Prerequisites

* [Setting Up: Node, an Editor and DevTools](lesson:setup-node-and-devtools): you can create a file and run it with `node`.

## Concept: Statements and expressions

A JavaScript program is a list of **statements**. The engine runs them from top to bottom, one after the other. A statement is an instruction: declare a variable, call a function, make a decision.

```javascript no-run
const price = 20;           // a declaration statement
console.log(price * 1.2);   // an expression statement: a function call
```

An **expression** is a piece of code that produces a **value**: `20`, `price * 1.2`, `"Hi"`, `console.log(...)` (which produces `undefined`). Wherever the language expects a value, you may write any expression. This is why the argument of `console.log` can be a number, a calculation or another function call. The distinction becomes important later: some places accept only expressions, and some accept only statements.

## Concept: Output with console.log

`console.log` is the function that prints to the terminal. It accepts any number of arguments and prints them separated by spaces, formatted for reading: strings without quotes, arrays and objects in a compact form.

```javascript no-run
console.log("Total:", 24, true);   // Total: 24 true
```

Text values are written in quotes, either `"double"` or `'single'`; the two are identical. Backticks create a **template literal**, which can contain expressions inside `${ }`: `` `Total: ${price * 1.2}` ``. Template literals are covered in the lesson on strings.

## Concept: Comments, semicolons and case

* **Comments** are notes for humans, ignored by the engine: `// to the end of the line` and `/* across several lines */`. Write comments that explain **why**, not what the code obviously does.
* **Semicolons** end statements. They are mostly optional, because of a rule called **automatic semicolon insertion** (ASI) that adds them where a line ends and the next line cannot continue it. ASI has three traps (see "Common mistakes"). This course uses semicolons everywhere, as most style guides and formatters do.
* JavaScript is **case sensitive**. `price`, `Price` and `PRICE` are three different names, and `Console.log` does not exist.
* **Identifiers** (the names of variables and functions) may contain letters, digits, `_` and `$`, cannot start with a digit and cannot be a **reserved word** such as `class` or `return`. The convention is `camelCase` for variables and functions and `PascalCase` for classes.

## Concept: Strict mode

JavaScript's early design let many mistakes pass silently, for example assigning to a name that was never declared, which quietly created a global variable. Modern code uses **strict mode**, a stricter variant that turns such mistakes into errors. You get it automatically inside **ES modules** and inside **classes**. In an old-style script you switch it on with the directive `"use strict";` as the first statement of a file or function. A rule of thumb for the course: every sample runs as a module, so it is always strict.

## Concept: Reading an error

When code is invalid or fails, the engine stops and shows an **error** with a **type**, a **message** and a **stack trace** (the list of functions that were running, with file and line number). Three types account for most beginner errors:

| Type | Meaning | Typical cause |
|---|---|---|
| `SyntaxError` | The text is not valid JavaScript, so nothing runs at all | A missing bracket, a stray character, a keyword in the wrong place |
| `ReferenceError` | A name is used that does not exist | A typo in a variable name, a variable used outside its scope |
| `TypeError` | A value is used in a way its type does not allow | Calling something that is not a function, reading a property of `null` or `undefined` |

Read the message first, then the **first line of the stack trace that is in your file**: it names the exact file, line and column.

## Code examples

### Hello, with values

```javascript title="Hello, JavaScript"
console.log("Hello, JavaScript!");
console.log("Lessons:", 66, "Free:", true);
console.log(1 + 2, "1" + 2, 10 / 4, 7 % 3, 2 ** 10);
```
```output
Hello, JavaScript!
Lessons: 66 Free: true
3 12 2.5 1 1024
```
> `+` adds numbers and joins text. `/` always does a decimal division, so `10 / 4` is `2.5` (there is no integer division operator). `%` is the remainder and `**` is the power operator.

### A small program: tip calculator

```javascript title="A bill with a tip" args="80 15"
const [billText, tipText] = process.argv.slice(2);

const bill = Number(billText);
const tipPercent = Number(tipText);

const tip = bill * (tipPercent / 100);
const total = bill + tip;

console.log(`Bill:  ${bill.toFixed(2)}`);
console.log(`Tip:   ${tip.toFixed(2)} (${tipPercent}%)`);
console.log(`Total: ${total.toFixed(2)}`);
```
```output
Bill:  80.00
Tip:   12.00 (15%)
Total: 92.00
```
> The program reads two command-line arguments (always text), converts them with `Number`, computes with them and prints the result. `toFixed(2)` formats a number as text with two decimals. The destructuring on the first line is explained in a later lesson; here it just gives two names to the first two arguments.

### Comments and case

```javascript title="Comments and case sensitivity"
// A single-line comment
/* A comment that
   spans lines */
const name = "Ada";
const Name = "Grace"; // a different variable
console.log(name, Name);
console.log(typeof Console);
```
```output
Ada Grace
undefined
```
> `name` and `Name` are two variables. `Console` (capital C) does not exist, so `typeof` reports `undefined`.

### The three common errors

```javascript title="Reading error messages"
const attempts = [
  () => missing + 1,
  () => {
    const user = null;
    return user.length;
  },
  () => {
    const count = 5;
    return count();
  },
  () => new Array(-1),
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
ReferenceError: missing is not defined
TypeError: Cannot read properties of null (reading 'length')
TypeError: count is not a function
RangeError: Invalid array length
```
> `try` runs a block and `catch` receives any error it throws. Each error is an object with a `name` and a `message`. A fourth type, `RangeError`, signals a value outside its allowed range. Error handling gets its own lesson.

### Strict mode turns a silent mistake into an error

```javascript title="Assigning to an undeclared name (module, strict)"
try {
  undeclared = 5;
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}
```
```output
ReferenceError: undeclared is not defined
```
> This file is an ES module, so it is strict. The assignment is an error, which catches typos such as `scroe = 10`.

```javascript cjs title="The same assignment in a sloppy script"
undeclared = 5;
console.log(undeclared, globalThis.undeclared);
```
```output
5 5
```
> In a CommonJS script (not strict) the engine creates a global variable. This is the old behaviour that strict mode exists to prevent. Never write code that relies on it.

### Automatic semicolon insertion bites

```javascript title="A return followed by a line break"
function broken() {
  return
  42;
}

function fixed() {
  return 42;
}

console.log(broken());
console.log(fixed());
```
```output
undefined
42
```
> A line break directly after `return` ends the statement, so the function returns `undefined` and the `42` is never reached. The same happens after `throw`, `break` and `continue`. Keep the returned value on the same line as `return`, or open a bracket on that line.

## Common mistakes and gotchas

**A line break after `return`** (see above) returns `undefined` silently.

**A line starting with `(`, `[` or a backtick, after a line without a semicolon.** ASI does not insert a semicolon when the next line can continue the previous one. This code

```text
const a = 1
[a, 2].forEach(n => console.log(n))
```

is read as `const a = 1[a, 2].forEach(...)`, and fails with `TypeError: Cannot read properties of undefined`. Using semicolons removes the whole class of problem.

**Calling a function without parentheses.** `console.log` is the function; `console.log()` calls it. Writing `Math.random` instead of `Math.random()` gives you the function itself, not a number.

**Wrong case.** `Console.log`, `math.random()` and `Json.parse` all fail. The standard names are `console`, `Math` and `JSON`.

**Quotes that do not match.** `"text'` never closes. The editor's colouring usually shows the problem immediately.

**Reading only the last line of an error.** The message and the first stack line that points to your own file carry the answer.

**Treating `undefined` as an error message.** `undefined` is a normal value that means "nothing here yet". It becomes a problem only when you use it as if it were an object or a function.

## Under the hood

When a file is loaded, the engine does two things before it runs any code. First it **parses** the whole file. If a `SyntaxError` is found, the program does not run at all, not even the lines before the mistake. That is why a missing bracket on line 80 prevents line 1 from printing. Then it runs the statements. A `ReferenceError` or `TypeError` happens only when execution reaches that line, so earlier lines have already produced their output.

ASI is a rule of the **parser**, not something that runs. It inserts a semicolon when it meets a token that is not allowed by the grammar and a line break comes before it, when it meets `}` or the end of the file, and in a few restricted places such as after `return`. The output of a program is therefore decided before it starts.

A **stack trace** is a snapshot of the **call stack** at the moment an error object was created. Each line is a function that had been called and not yet finished, with its location in the source. The topmost line is the function where the error happened.

`console.log` itself is not part of the language. It is provided by the host. In Node.js it writes text to the process's standard output stream, and in a browser it adds an entry to the DevTools console.

## Best practices

* Use `const` by default, and let the next lesson explain when to choose something else.
* End statements with semicolons, and let a formatter such as Prettier add them for you.
* Use descriptive names in `camelCase`. A name that explains itself needs no comment.
* Convert input explicitly (`Number(text)`) instead of relying on automatic conversion.
* Write modules (ES modules), so that strict mode is on without extra work.
* Read the error message and the first stack line in your own file before changing any code.
* Print the **value and its type** when you debug: `console.log(value, typeof value)`.

## Practice

**Exercise 1.** Print your name and the number of lessons in this course (66) on one line, separated by a space, using a single `console.log` call.

:::solution
```javascript
console.log("Ada", 66);
```
```output
Ada 66
```
:::

**Exercise 2.** The program below has three mistakes. Find and fix them, then run it.

```text
const Price = 20
console.log("Total:", price * 1.2
```

:::hint
Look at the case of the name, and count the brackets.
:::

:::solution
```javascript
const price = 20;
console.log("Total:", price * 1.2);
```
```output
Total: 24
```
`Price` and `price` are different names, and the call was missing its closing parenthesis. The missing semicolon is not an error, but is good style.
:::

**Exercise 3.** Write a program that takes a temperature in Celsius from the command line and prints it in Fahrenheit with one decimal, for example `37` gives `98.6`.

:::hint
Fahrenheit is Celsius times 9 / 5 plus 32. Convert the argument with `Number`.
:::

:::solution
```javascript args="37"
const celsius = Number(process.argv[2]);
const fahrenheit = (celsius * 9) / 5 + 32;
console.log(`${celsius} C = ${fahrenheit.toFixed(1)} F`);
```
```output
37 C = 98.6 F
```
:::

**Exercise 4.** Predict what this prints, then check.

```javascript
function total() {
  return
    1 + 2;
}
console.log(total());
```

:::solution
```javascript
function total() {
  return
    1 + 2;
}
console.log(total());
```
```output
undefined
```
The line break after `return` ends the statement, so the addition is never executed.
:::

**Exercise 5.** Make each of these produce the error type named in brackets and print `name: message` for each one: `[ReferenceError]`, `[TypeError]`, `[RangeError]`. Use `try` and `catch`.

:::solution
```javascript
const attempts = [
  () => notDeclared,
  () => undefined.property,
  () => (1.5).toFixed(101),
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
ReferenceError: notDeclared is not defined
TypeError: Cannot read properties of undefined (reading 'property')
RangeError: toFixed() digits argument must be between 0 and 100
```
:::

## Quick quiz

**1.** What is the difference between a statement and an expression?

:::answer
An expression produces a value (`2 + 3`, a function call). A statement performs an action (a declaration, a loop, an `if`). An expression can also stand on its own as a statement.
:::

**2.** What is the result of `typeof Console` if only `console` exists?

:::answer
`"undefined"`. Names are case sensitive, and `typeof` does not throw for names that do not exist.
:::

**3.** Why does a `SyntaxError` on line 50 stop line 1 from running?

:::answer
The file is parsed completely before any of it runs. A syntax error means the program is invalid, so none of it is executed.
:::

**4.** What does `1 + 2 + "3"` give, and what does `"1" + 2 + 3` give?

:::answer
`"33"` and `"123"`. Evaluation is left to right. `1 + 2` is `3`, then `3 + "3"` joins to text. In the second case the first operand is text, so everything after it joins.
:::

**5.** Which type of error is `undefined.name`?

:::answer
A `TypeError`: `Cannot read properties of undefined (reading 'name')`.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* What is strict mode and why use it? *It turns silent mistakes (undeclared assignments, duplicate parameter names, assigning to read-only properties) into errors, and ES modules and classes use it automatically.*
* What is automatic semicolon insertion? *A parser rule that inserts semicolons at certain line breaks; know the `return` trap and the line-starting-with-bracket trap.*
* What is the difference between `ReferenceError` and `TypeError`? *Missing name versus a value used in a way its type does not allow.*
* What is the difference between `undefined` and `null`? *Covered in detail in the types lesson: `undefined` is the absence of a value by default, `null` is a deliberate empty value.*
* How do you read a stack trace? *From the message and the first frame in your own code; later frames show who called it.*

## Summary

* A program is a list of statements run in order. Expressions produce values.
* `console.log(...)` prints any number of values. Template literals (`${...}`) build text with values.
* JavaScript is case sensitive. Use `camelCase` names, and avoid reserved words.
* Semicolons are optional because of ASI, which has traps. Use them, and keep `return` values on the `return` line.
* ES modules and classes are strict by default. Strict mode turns silent mistakes into errors.
* `SyntaxError` means the file is invalid and nothing runs. `ReferenceError` means an unknown name. `TypeError` means a value was used wrongly.

Next: [Variables and Scope](lesson:variables-and-scope), how to store values and where they are visible.

## References

* [MDN: Grammar and types](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Grammar_and_types)
* [MDN: Lexical grammar, automatic semicolon insertion](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Lexical_grammar#automatic_semicolon_insertion)
* [MDN: Strict mode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode)
* [MDN: Control flow and error handling](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Control_flow_and_error_handling)
* [ECMA-262: Automatic Semicolon Insertion](https://tc39.es/ecma262/#sec-automatic-semicolon-insertion)
