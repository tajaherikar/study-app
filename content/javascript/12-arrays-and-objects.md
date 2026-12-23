---
title: Arrays and Objects
description: The two structures that hold most JavaScript data: arrays for ordered lists and objects for named properties. Create, read, change, copy and combine them, and understand references, mutation and JSON.
difficulty: BEGINNER
estimatedTime: 65
order: 12
---

## Why this matters

Variables hold single values, but real programs deal with collections: a list of lessons, a user with a name and an email, a shopping cart that is a list of products that each have a price. In JavaScript almost all of that is built from just two structures: **arrays** (ordered lists) and **objects** (named properties). The same two structures are also the shape of **JSON**, the format of nearly every web API. Learn them well here, and the next lessons on array methods, destructuring, copying and JSON will feel like extensions of the same ideas.

## Prerequisites

* [Types, Values and Coercion](lesson:types-values-and-coercion): you know that objects are copied by reference.
* [Functions and Closures](lesson:functions-and-closures): you can write callbacks, which array methods use constantly.

## Concept: Arrays

An **array** is an ordered list of values, written between square brackets: `[10, 20, 30]`. Its items can be of any type, mixed, and it grows and shrinks as needed.

* **Index:** items are numbered from **0**. `list[0]` is the first, `list[list.length - 1]` or `list.at(-1)` is the last. Reading past the end gives `undefined`, not an error.
* **`length`** is one more than the highest index. It is also writable: setting it shorter **cuts the array**.
* **Add and remove at the end:** `push(...items)` and `pop()`. **At the start:** `unshift(...items)` and `shift()` (slower for big arrays, because everything moves).
* **Extract:** `slice(start, end)` returns a **copy** of a range and leaves the array alone. **`splice(start, deleteCount, ...items)`** changes the array in place: removes, inserts or replaces.
* **Search:** `indexOf`, `lastIndexOf`, `includes` (and `find` / `findIndex`, covered in the next lesson).
* **Combine:** `concat` and the **spread syntax** `[...a, ...b]`. `flat()` flattens nested arrays.
* **Text:** `join(separator)` turns an array into a string.
* **Create:** `Array.from(iterable)`, `Array.from({ length: n }, (_, i) => i)` for sequences, `Array.of(...)`, and `new Array(n).fill(value)` for a filled array.
* **Test:** `Array.isArray(value)`. (`typeof []` is `"object"`.)

**Mutating versus copying.** Some methods change the array they are called on (`push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`). Others return a new array and leave the original alone (`slice`, `concat`, `map`, `filter`, and from ES2023 `toSorted`, `toReversed`, `toSpliced` and `with`). Knowing which is which prevents a whole class of bugs. Prefer the copying versions when other code may be holding the same array.

## Concept: Objects

An **object** is a collection of **properties**, each a **key** (a string or a symbol) with a **value**: `{ name: "Ada", age: 36 }`.

* **Read:** `user.name` (dot notation, for names that are valid identifiers) or `user["name"]` (bracket notation, for any text, or for a name held in a variable). A missing property gives `undefined`.
* **Write and add:** `user.email = "..."` creates the property if it does not exist. **Remove:** `delete user.email`.
* **Shorthand:** `{ x, y }` is `{ x: x, y: y }`. **Computed keys:** `{ [name]: value }`. **Methods:** `{ sum() { ... } }`.
* **Test:** `"age" in user` (own or inherited), `Object.hasOwn(user, "age")` (own only, ES2022).
* **List:** `Object.keys(obj)`, `Object.values(obj)`, `Object.entries(obj)` give arrays of names, values or `[name, value]` pairs. `Object.fromEntries(pairs)` goes back.
* **Merge and copy (shallow):** `{ ...a, ...b }` or `Object.assign({}, a, b)`. Later properties win.
* **Order:** integer-like keys come first in ascending order, then other string keys in the order in which they were added.
* Objects can **nest**: values can be objects and arrays, to any depth. Access chains with `?.` when parts may be missing.

Property keys are always strings (or symbols): `user[1]` and `user["1"]` are the same property.

## Concept: References, mutation and equality

Arrays and objects are **reference** values. A variable holds an arrow to the structure, so assigning it to another variable copies the arrow, not the structure. That also means `const` protects only the arrow: you can still push to a `const` array or change a `const` object's properties.

Two arrays or objects are `===` only when they are the **same** one. `[1, 2] === [1, 2]` is `false`. To compare contents you compare item by item, or compare their JSON text for simple data.

Spread and `Object.assign` make **shallow copies**: the first level is new, but nested objects and arrays are still shared with the original. Deep copying and immutability have their own lesson.

## Concept: JSON preview

**JSON** (JavaScript Object Notation) is text that describes data using the same shapes: objects with double-quoted keys, arrays, strings, numbers, `true`, `false` and `null`. `JSON.stringify(value)` turns a value into text, and `JSON.parse(text)` turns it back. Functions, `undefined` and symbols are dropped from objects or become `null` inside arrays. A dedicated lesson covers JSON in detail.

## Code examples

### Transform an array of objects

```javascript title="Transform an array of objects"
const lessons = [
  { title: "Variables", minutes: 20 },
  { title: "Functions", minutes: 30 },
];

const titles = lessons.map((lesson) => lesson.title);
console.log(titles);
console.log(lessons.length);
```
```output
[ 'Variables', 'Functions' ]
2
```
> `map` builds a new array with one result for each item. The original array of objects is unchanged.

### Reading and changing an array

```javascript title="Index, length, push and pop"
const list = [10, 20, 30];
console.log(list.length, list[0], list[list.length - 1], list.at(-1), list[5]);
console.log(list.indexOf(20), list.includes(40));

list.push(40, 50);
console.log(list);
console.log(list.pop(), list.shift(), list.unshift(5));
console.log(list);

const letters = [1, 2, 3];
letters.length = 1;
console.log(letters);
letters[4] = "x";
console.log(letters, letters.length);
```
```output
3 10 30 30 undefined
1 false
[ 10, 20, 30, 40, 50 ]
50 10 4
[ 5, 20, 30, 40 ]
[ 1 ]
[ 1, <3 empty items>, 'x' ] 5
```
> `pop` returns the removed last item, `shift` the removed first item and `unshift` returns the new length. Shortening `length` cuts the array. Assigning beyond the end creates **empty slots** (a **sparse array**), which most code should avoid.

### slice versus splice

```javascript title="Copying a range and changing in place"
const numbers = [1, 2, 3, 4, 5];
console.log(numbers.slice(1, 3), numbers.slice(-2), numbers.slice());
console.log(numbers);

const removed = numbers.splice(1, 2, "a", "b", "c");
console.log(removed);
console.log(numbers);
```
```output
[ 2, 3 ] [ 4, 5 ] [ 1, 2, 3, 4, 5 ]
[ 1, 2, 3, 4, 5 ]
[ 2, 3 ]
[ 1, 'a', 'b', 'c', 4, 5 ]
```
> `slice` never changes the array, and with no arguments it makes a shallow copy. `splice(1, 2, ...)` removed two items starting at index 1 and inserted three, and returned what it removed.

### Combining, flattening and creating arrays

```javascript title="concat, spread, flat and Array.from"
console.log([1, 2].concat([3], 4), [...[1, 2], ...[3]]);
console.log([1, [2, [3, [4]]]].flat(), [1, [2, [3, [4]]]].flat(Infinity));
console.log(Array.from("abc"), Array.from({ length: 3 }, (_, i) => i * i));
console.log(Array.of(7), new Array(3), new Array(3).fill(0), Array(2, 3));
console.log([1, 2, 3].join("-"), [null, undefined, 1].join(","), String([]));
```
```output
[ 1, 2, 3, 4 ] [ 1, 2, 3 ]
[ 1, 2, [ 3, [ 4 ] ] ] [ 1, 2, 3, 4 ]
[ 'a', 'b', 'c' ] [ 0, 1, 4 ]
[ 7 ] [ <3 empty items> ] [ 0, 0, 0 ] [ 2, 3 ]
1-2-3 ,,1 
```
> `new Array(3)` makes three empty slots, not three `undefined` values, while `new Array(2, 3)` with two arguments makes the array `[2, 3]`: a confusing constructor, so prefer the literal and `Array.from`. `join` turns `null` and `undefined` into empty text, and an empty array into an empty string (the blank at the end of the last line).

### Mutating versus copying methods

```javascript title="sort changes the array, toSorted does not"
const original = [3, 1, 2];
const sortedInPlace = original.sort();
console.log(original === sortedInPlace, original);

console.log([3, 1, 2].toSorted((a, b) => b - a));
console.log([1, 2, 3].toReversed(), [1, 2, 3].with(1, 9), [1, 2, 3, 4].toSpliced(1, 2));
console.log([5, 1, 10].sort(), [5, 1, 10].toSorted((a, b) => a - b));
```
```output
true [ 1, 2, 3 ]
[ 3, 2, 1 ]
[ 3, 2, 1 ] [ 1, 9, 3 ] [ 1, 4 ]
[ 1, 10, 5 ] [ 1, 5, 10 ]
```
> `sort` sorts **in place** and returns the same array. The newer `toSorted`, `toReversed`, `with` and `toSpliced` (ES2023) return a new array. The default `sort` compares items as text, so `10` comes before `5`: always pass a comparison function for numbers.

### Reading and changing an object

```javascript title="Properties: dot, bracket, add and delete"
const user = { name: "Ada", age: 36, "favorite-color": "blue", 1: "one" };
console.log(user.name, user["age"], user["favorite-color"], user[1], user.missing);

const key = "age";
console.log(user[key]);

user.email = "ada@example.com";
user.age = 37;
delete user.name;
console.log(user);
```
```output
Ada 36 blue one undefined
36
{
  '1': 'one',
  age: 37,
  'favorite-color': 'blue',
  email: 'ada@example.com'
}
```
> Bracket notation is needed for names that are not valid identifiers (`"favorite-color"`) and for names held in variables. The integer-like key `1` is listed first, whatever the order of writing.

### Shorthand, computed keys and methods

```javascript title="Modern object literals"
const x = 1;
const y = 2;
const point = {
  x,
  y,
  sum() {
    return this.x + this.y;
  },
  ["dyn" + 1]: true,
};
console.log(point, point.sum());
```
```output
{ x: 1, y: 2, sum: [Function: sum], dyn1: true } 3
```
> `{ x, y }` copies variable names into property names. A function in an object is a method, and `this` in it refers to the object (the lesson on `this` explains the rules). The key `dyn1` was computed from an expression.

### Testing, listing and converting

```javascript title="in, hasOwn, keys, values and entries"
const user = { age: 37, email: "ada@example.com" };

console.log("age" in user, Object.hasOwn(user, "age"));
console.log("toString" in user, Object.hasOwn(user, "toString"));
console.log(Object.keys(user), Object.values(user));
console.log(Object.entries({ a: 1, b: 2 }), Object.fromEntries([["a", 1], ["b", 2]]));
console.log(Object.keys({ b: 1, a: 2, 2: "x", 1: "y" }));
```
```output
true true
true false
[ 'age', 'email' ] [ 37, 'ada@example.com' ]
[ [ 'a', 1 ], [ 'b', 2 ] ] { a: 1, b: 2 }
[ '1', '2', 'b', 'a' ]
```
> `"toString" in user` is `true` because every object inherits `toString`. `Object.hasOwn` checks only the object's own properties. `entries` and `fromEntries` convert in both directions and are the basis for many transformations. Keys come back in the order described above: integer-like first, then insertion order.

### References and shallow copies

```javascript title="Two names, one array"
const list1 = [1, 2];
const list2 = list1;
list2.push(3);
console.log(list1, list1 === list2, [1, 2] === [1, 2]);

const frozen = Object.freeze([1, 2]);
try {
  frozen.push(3);
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
}

const original = { a: 1, nested: { n: 1 } };
const copy = { ...original, b: 2 };
copy.nested.n = 99;
console.log(original, copy);
```
```output
[ 1, 2, 3 ] true false
TypeError: Cannot add property 2, object is not extensible
{ a: 1, nested: { n: 99 } } { a: 1, nested: { n: 99 }, b: 2 }
```
> `list2` is not a copy: pushing to it changed `list1`. The shallow copy made a new top-level object, but `nested` is shared, so changing it through `copy` changed `original` too. Copying in depth is covered in a later lesson.

### Nested data and JSON

```javascript title="Nested structures and JSON.stringify"
const course = {
  title: "JavaScript",
  tags: ["web", "node"],
  author: { name: "Ada", links: [] },
};
console.log(course.tags[1], course.author.name, course?.publisher?.name);
console.log(JSON.stringify(course));
console.log(JSON.stringify([undefined, () => 1, NaN]));
console.log(JSON.stringify({ missing: undefined, when: new Date(0) }));

const matrix = [[1, 2, 3], [4, 5, 6]];
console.log(matrix[1][2]);
console.log(matrix.map((row) => row.join(" ")).join("\n"));
```
```output
node Ada undefined
{"title":"JavaScript","tags":["web","node"],"author":{"name":"Ada","links":[]}}
[null,null,null]
{"when":"1970-01-01T00:00:00.000Z"}
6
1 2 3
4 5 6
```
> A path such as `course.author.name` reads through the nesting, and `?.` stops safely when a link is missing. `JSON.stringify` writes text: `undefined` and functions become `null` inside arrays and are skipped inside objects, and a `Date` becomes an ISO string.

## Common mistakes and gotchas

**Modifying an array while another variable shares it.** `const b = a; b.push(1)` changes `a`. Copy first (`[...a]`, `a.slice()`).

**Expecting `sort()` to sort numbers.** The default converts to text. Use `(a, b) => a - b`. Also remember that it changes the array in place.

**Treating `const` as "cannot change".** It only stops reassignment.

**Using `==` or `===` to compare arrays or objects.** They compare identity. Compare the contents.

**Using `for...in` for arrays**, or the `delete` operator on an array item (it leaves a hole): use `splice` or `filter`.

**Creating arrays with `new Array(n)`** and then calling `map`: the empty slots are skipped. Use `Array.from({ length: n }, ...)` or `new Array(n).fill(...)`.

**Reading deep properties without checking.** `user.address.city` throws when `address` is missing. Use `?.`.

**Using an object as a dictionary with user-supplied keys.** Keys such as `__proto__` and `constructor` cause surprises and security problems. Use a `Map` (covered in the lesson on collections) for arbitrary keys.

**Assuming key order for numeric-looking keys.** Integer-like keys are always sorted first.

**Shallow copies sharing nested data.** A change to a nested object shows up in both copies.

**Forgetting that `typeof []` is `"object"`.** Use `Array.isArray`.

## Under the hood

An object is, conceptually, a table from keys to values with a link to its **prototype** (the lesson on prototypes explains the link). Engines do not use a slow hash table for every object: V8 groups objects that were created with the same properties in the same order under one shared **hidden class** (also called a **shape**), and stores the values in a compact array. Reading `user.name` then becomes a check of the hidden class plus a fixed offset, which the JIT compiler turns into a couple of machine instructions. That is why creating objects with the same properties in the same order, and not adding or deleting properties later, makes code faster. When an object is used as a general dictionary (many keys added and deleted), the engine switches it to a slower hash table form.

An array is also an object, with a special `length` property and integer keys. Engines store arrays of numbers or objects in contiguous memory (and use even more compact forms when all items are small integers or all doubles), so indexing is fast. Making an array sparse (large gaps), or storing items of mixed types, can force a slower representation.

`push` and `pop` work at the end and are O(1), on average. `shift` and `unshift` must move every item, so they are O(n) (engines have some tricks, but do not rely on them). Searching with `indexOf`, `includes` and `find` is O(n): for many lookups, use a `Set` or a `Map`.

Spread and `Object.assign` copy the **own enumerable** properties, one level deep: values that are objects are copied as references. `JSON.parse(JSON.stringify(x))` makes a deep copy of plain data, with limits (it loses functions, `undefined`, dates as objects and more), and `structuredClone` is the modern replacement.

## Best practices

* Use **array literals** and **object literals**. Avoid `new Array(...)` and `new Object()`.
* **Prefer non-mutating methods** (`map`, `filter`, `toSorted`, spread) when the data is shared, and mutate only local data that you own.
* Use **`Array.isArray`** for arrays, **`Object.hasOwn`** for own properties, and **`?.`** for optional paths.
* **Name arrays in the plural** (`lessons`) and their items in the singular (`lesson`).
* Keep **objects the same shape**: create them with all their properties up front, with `null` for unknown values, instead of adding properties later.
* Use **`Object.entries`**, **`Object.fromEntries`** and the array methods to transform data rather than hand-written loops with counters.
* Use a **`Map`** when keys are not known in advance, and a **`Set`** for unique values.
* Treat data from outside (JSON, forms) as **untrusted**: check that arrays are arrays and that fields exist before using them.
* Do not rely on the order of keys other than for display.

## Practice

**Exercise 1.** Create an array `scores` with `70, 85, 92`. Add `60` at the end and `100` at the start. Remove the second item. Print the final array and its length.

:::solution
```javascript
const scores = [70, 85, 92];
scores.push(60);
scores.unshift(100);
scores.splice(1, 1);
console.log(scores, scores.length);
```
```output
[ 100, 85, 92, 60 ] 4
```
`splice(1, 1)` removed the item at index 1, which was `70` after the `unshift`.
:::

**Exercise 2.** Given `const product = { name: "Pen", price: 2.5 }`, add `stock: 100`, change the price to `3`, remove `name`, and print the keys and the values.

:::solution
```javascript
const product = { name: "Pen", price: 2.5 };
product.stock = 100;
product.price = 3;
delete product.name;
console.log(Object.keys(product), Object.values(product));
```
```output
[ 'price', 'stock' ] [ 3, 100 ]
```
:::

**Exercise 3.** Given `const people = [{ name: "Ada", age: 36 }, { name: "Linus", age: 28 }, { name: "Grace", age: 45 }]`, produce an array of the names of people over 30, in alphabetical order, without changing `people`.

:::hint
`filter` selects, `map` extracts, and `toSorted` (or a copy followed by `sort`) orders without touching the original.
:::

:::solution
```javascript
const people = [
  { name: "Ada", age: 36 },
  { name: "Linus", age: 28 },
  { name: "Grace", age: 45 },
];
const names = people
  .filter((p) => p.age > 30)
  .map((p) => p.name)
  .toSorted();
console.log(names, people.length);
```
```output
[ 'Ada', 'Grace' ] 3
```
:::

**Exercise 4.** Show that `const copy = { ...original }` is only a shallow copy, then fix it so that changing `copy.address.city` does not change the original. (`structuredClone` makes a deep copy.)

:::solution
```javascript
const original = { name: "Ada", address: { city: "London" } };

const shallow = { ...original };
shallow.address.city = "Paris";
console.log(original.address.city);

const deep = structuredClone(original);
deep.address.city = "Rome";
console.log(original.address.city, deep.address.city);
```
```output
Paris
Paris Rome
```
:::

**Exercise 5.** Count how often each word appears in `["a", "b", "a", "c", "b", "a"]`, storing the result in an object, and print it sorted by count (highest first) as `a: 3`, `b: 2`, `c: 1`.

:::solution
```javascript
const words = ["a", "b", "a", "c", "b", "a"];
const counts = {};
for (const word of words) {
  counts[word] = (counts[word] ?? 0) + 1;
}
for (const [word, count] of Object.entries(counts).sort((x, y) => y[1] - x[1])) {
  console.log(`${word}: ${count}`);
}
```
```output
a: 3
b: 2
c: 1
```
:::

**Exercise 6.** Write `chunk(array, size)` that splits an array into groups of `size`, for example `chunk([1, 2, 3, 4, 5], 2)` gives `[[1, 2], [3, 4], [5]]`.

:::solution
```javascript
function chunk(array, size) {
  const groups = [];
  for (let i = 0; i < array.length; i += size) {
    groups.push(array.slice(i, i + size));
  }
  return groups;
}
console.log(chunk([1, 2, 3, 4, 5], 2));
```
```output
[ [ 1, 2 ], [ 3, 4 ], [ 5 ] ]
```
:::

## Quick quiz

**1.** What is `[1, 2, 3].at(-1)`?

:::answer
`3`. `at` accepts negative indexes that count from the end.
:::

**2.** Which of `slice` and `splice` changes the original array?

:::answer
`splice`. `slice` returns a copy of a range and leaves the original alone.
:::

**3.** Why is `[1, 2] === [1, 2]` false?

:::answer
Arrays are compared by reference. Each literal creates a different array, so they are not the same object.
:::

**4.** What does `{ ...a, ...b }` do when both have a property `x`?

:::answer
The value from `b` wins, because later properties overwrite earlier ones.
:::

**5.** Can you add an item to a `const` array?

:::answer
Yes. `const` only prevents reassigning the variable. The array itself is still mutable.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* How do you check whether a value is an array? (Fresher, very common.) *`Array.isArray`; `typeof` says `"object"`.*
* What is the difference between `slice` and `splice`? *Copy versus in-place change; arguments.*
* How do you copy an array or an object, and what is a shallow copy? *Spread, `slice`, `Object.assign`; nested values are shared; `structuredClone` for deep.*
* What is the difference between `Object.keys`, `values` and `entries`? *Names, values, pairs; own enumerable only.*
* How do you check whether a property exists? *`in` versus `Object.hasOwn`, and `undefined` comparison pitfalls.*
* Why does `[10, 9, 1].sort()` give `[1, 10, 9]`? *Default text comparison; pass a compare function.*
* What happens when you mutate an object that was passed to a function? *Shared reference.*
* Remove duplicates from an array. *`[...new Set(array)]`.*

## Summary

* Arrays are ordered lists with indexes from 0; objects hold named properties. Both can nest and can contain any values.
* Learn which array methods **mutate** (`push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`) and which **copy** (`slice`, `concat`, `map`, `filter`, `toSorted`, `toReversed`, `with`).
* `Object.keys`, `values`, `entries` and `fromEntries`, `in` and `Object.hasOwn`, and the spread syntax cover most object work.
* Arrays and objects are references: assigning copies the arrow, `const` stops reassignment only, and `===` compares identity. Spread and `Object.assign` make shallow copies.
* JSON uses the same shapes and drops functions and `undefined`.
* Keep object shapes stable and use `Map` and `Set` when you need real dictionaries and unique values.

Next: Array Methods, the toolbox for transforming lists.

## References

* [MDN: Indexed collections (guide)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Indexed_collections) and [Array](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array)
* [MDN: Working with objects (guide)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Working_with_objects) and [Object](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object)
* [MDN: Spread syntax](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax)
* [MDN: structuredClone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone)
* [MDN: JSON](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON)
* [V8 blog: Fast properties in V8](https://v8.dev/blog/fast-properties)
