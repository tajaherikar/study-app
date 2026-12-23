---
title: Arrays and Collections
description: Store many values with fixed-size arrays and with the growable List, Set and Map collections, and learn the bounds, generics and removal traps that catch beginners.
difficulty: BEGINNER
estimatedTime: 80
order: 9
---

## Why this matters

Real data comes in groups: the scores of a class, the items in a basket, the words in a document. Arrays and collections are how Java holds a group of values. They are in almost every program and in most interview warm-ups.

## Prerequisites

* [Conditions, Loops, and Methods](lesson:conditions-loops-methods): you can loop and write methods.
* [Classes and Objects](lesson:classes-and-objects): you know that variables of class type hold references.

## Concept: Arrays

An **array** is a fixed-size, numbered sequence of values that all have the same type. You choose its length when you create it, and the length can never change. The positions are called **indexes** and **start at 0**: an array of length 5 has indexes 0 to 4.

```text
int[] scores = new int[5];        // five ints, all 0
 index:   0   1   2   3   4
        +---+---+---+---+---+
 scores | 0 | 0 | 0 | 0 | 0 |
        +---+---+---+---+---+
```

Elements start with the type's default value: `0` for numbers, `false` for `boolean`, `null` for object types. `scores.length` (no parentheses) is the number of elements. Reading or writing outside `0 .. length-1` throws `ArrayIndexOutOfBoundsException`.

An array is an **object**: the variable holds a reference to it, so `int[] b = a;` makes two names for one array. A **2D array** is an array of arrays.

The `java.util.Arrays` helper class provides the common operations: `Arrays.toString`, `Arrays.sort`, `Arrays.fill`, `Arrays.copyOf`, `Arrays.equals`.

## Concept: Collections

Arrays are fast and simple but rigid. The **Java Collections Framework** (package `java.util`) offers resizable, feature-rich containers. The main **interfaces** (named sets of operations that several classes implement) are:

| Interface | Meaning | Common implementation |
|---|---|---|
| `List<E>` | ordered, allows duplicates, access by index | `ArrayList` |
| `Set<E>` | no duplicates | `HashSet` (unordered), `TreeSet` (sorted) |
| `Map<K,V>` | key to value lookup, unique keys | `HashMap`, `TreeMap` |

The `<E>`, `<K,V>` notation is a **generic type parameter**: it states what the collection holds, so `List<String>` can only contain strings and the compiler checks it. (Generics get a full lesson later.) Collections hold **objects**, not primitives, so you write `List<Integer>`, not `List<int>`. Java converts between `int` and `Integer` automatically, which is called **autoboxing**.

Declare variables with the **interface** type and construct a concrete class: `List<String> names = new ArrayList<>();`. The `<>` ("diamond") lets the compiler fill in the type. This keeps your code independent of the implementation.

* **ArrayList** is a list backed by an array that grows when full. Index access is fast; inserting or removing in the middle shifts elements.
* **HashSet** and **HashMap** use hashing for very fast lookup, but give no ordering guarantee. Never depend on the order in which a `HashMap` returns its entries.
* **TreeMap** and **TreeSet** keep entries sorted.
* `List.of(...)`, `Set.of(...)` and `Map.of(...)` (Java 9+) create **immutable** collections.

## Code examples

### Array basics

```java title="Creating and looping over an array"
public class Main {
    public static void main(String[] args) {
        int[] scores = {8, 12, 5};                 // literal: length is 3
        double[] prices = new double[3];           // defaults to 0.0
        String[] names = new String[2];            // defaults to null

        System.out.println(scores.length);
        System.out.println(prices[0]);
        System.out.println(names[0]);

        scores[2] = 20;                            // change one element
        int total = 0;
        for (int i = 0; i < scores.length; i++) {  // index loop
            total += scores[i];
        }
        System.out.println(total);

        for (int score : scores) {                 // enhanced for: no index needed
            System.out.print(score + " ");
        }
        System.out.println();
    }
}
```
```output
3
0.0
null
40
8 12 20 
```
> Use the index loop when you need the position, and the enhanced for loop when you only need the values.

### Going out of bounds

```java title="ArrayIndexOutOfBoundsException" throws
public class Main {
    public static void main(String[] args) {
        int[] data = new int[3];
        System.out.println("last valid index: " + (data.length - 1));
        System.out.println(data[3]);
    }
}
```
```output
last valid index: 2
```
> The program ends with: Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index 3 out of bounds for length 3. The valid indexes are 0 to length - 1; the classic mistake is writing i <= length in a loop.

### The Arrays helper class and copying

```java title="Arrays.toString, sort, copyOf"
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] numbers = {5, 3, 9, 1};
        System.out.println(Arrays.toString(numbers));  // println(numbers) would print something like [I@1b6d3586

        Arrays.sort(numbers);
        System.out.println(Arrays.toString(numbers));

        int[] alias = numbers;                         // same array
        int[] copy = Arrays.copyOf(numbers, numbers.length);
        numbers[0] = 100;
        System.out.println(alias[0] + " " + copy[0]);

        int[] bigger = Arrays.copyOf(numbers, 6);      // pads with zeros
        System.out.println(Arrays.toString(bigger));
        System.out.println(Arrays.equals(new int[]{1, 2}, new int[]{1, 2}));
        System.out.println(new int[]{1, 2}.equals(new int[]{1, 2}));
    }
}
```
```output
[5, 3, 9, 1]
[1, 3, 5, 9]
100 1
[100, 3, 5, 9, 0, 0]
true
false
```
> Arrays are objects, so b = a shares one array, while Arrays.copyOf makes an independent copy. Arrays.equals compares contents; the array's own equals method compares identity.

### Two-dimensional arrays

```java title="A grid"
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[][] grid = new int[2][3];          // 2 rows, 3 columns
        for (int row = 0; row < grid.length; row++) {
            for (int col = 0; col < grid[row].length; col++) {
                grid[row][col] = row * 10 + col;
            }
        }
        System.out.println(Arrays.deepToString(grid));

        int[][] triangle = {{1}, {2, 3}, {4, 5, 6}};   // rows may differ in length
        System.out.println(triangle[2].length);
    }
}
```
```output
[[0, 1, 2], [10, 11, 12]]
3
```
> A 2D array is an array whose elements are arrays. Use deepToString to print nested arrays.

### Sum a list of values

```java title="Sum a list of values"
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> scores = new ArrayList<>();
        scores.add(8);
        scores.add(12);

        int total = 0;
        for (int score : scores) {
            total += score;
        }
        System.out.println(total);
    }
}
```
```output
20
```
> The enhanced for loop visits each Integer in the list, and each one is unboxed to an int automatically.

### Working with a List

```java title="Common List operations"
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> fruit = new ArrayList<>();
        fruit.add("pear");
        fruit.add("apple");
        fruit.add("fig");
        fruit.add(1, "kiwi");                       // insert at index 1

        System.out.println(fruit);
        System.out.println(fruit.size() + " " + fruit.get(0));
        System.out.println(fruit.contains("fig") + " " + fruit.indexOf("apple"));

        fruit.set(0, "plum");                       // replace
        fruit.remove("fig");                        // remove by value
        fruit.remove(0);                            // remove by index
        System.out.println(fruit);

        fruit.sort(null);                           // natural order
        System.out.println(fruit);
        System.out.println(fruit.getFirst());       // Java 21+

        List<String> fixed = List.of("a", "b");     // immutable (Java 9+)
        System.out.println(fixed);
    }
}
```
```output
[pear, kiwi, apple, fig]
4 pear
true 2
[kiwi, apple]
[apple, kiwi]
apple
[a, b]
```
> remove("fig") removes by value, while remove(0) removes by position. getFirst is new in Java 21; before that you wrote get(0).

### Set and Map: counting words

```java title="Set removes duplicates, Map counts"
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        String[] words = "to be or not to be".split(" ");

        Set<String> unique = new HashSet<>();
        Map<String, Integer> counts = new HashMap<>();
        for (String word : words) {
            unique.add(word);
            counts.put(word, counts.getOrDefault(word, 0) + 1);
        }

        System.out.println(unique.size());
        System.out.println(counts.get("be"));
        System.out.println(counts.containsKey("xyz"));
        System.out.println(counts.get("xyz"));

        // HashMap order is unspecified, so copy to a TreeMap to print sorted.
        System.out.println(new TreeMap<>(counts));
    }
}
```
```output
4
2
false
null
{be=2, not=1, or=1, to=2}
```
> A Set keeps one copy of each value. A Map looks up a value by key, and get returns null for a missing key. A TreeMap iterates in key order, which is why it is used here to get a stable printout.

### Removing while looping

```java title="ConcurrentModificationException" throws
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>(List.of(1, 2, 3, 4));
        for (Integer n : numbers) {
            if (n == 2) {
                numbers.remove(n);       // modifies the list during iteration
            }
        }
        System.out.println(numbers);
    }
}
```
```output
```
> Removing from a list while a for-each loop iterates over it throws ConcurrentModificationException. The correct tool is shown next.

### The safe way to remove

```java title="removeIf"
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>(List.of(1, 2, 3, 4, 5, 6));
        numbers.removeIf(n -> n % 2 == 0);       // remove all even numbers
        System.out.println(numbers);
    }
}
```
```output
[1, 3, 5]
```
> removeIf takes a small function (a lambda, covered later) and removes every element for which it returns true. An explicit Iterator with iterator.remove() is the other safe way.

## Common mistakes and gotchas

**Off-by-one on arrays.** The last valid index is `length - 1`. `for (int i = 0; i <= arr.length; i++)` throws `ArrayIndexOutOfBoundsException: Index 3 out of bounds for length 3` on its last pass.

**Arrays have `length`, strings have `length()`, lists have `size()`.** Three spellings for the same idea. The compiler tells you when you pick the wrong one.

**Printing an array directly.** `System.out.println(arr)` prints something like `[I@1b6d3586`, a type code and a hash. Use `Arrays.toString(arr)`.

**Comparing arrays with `==` or `equals`.** Both compare identity. Use `Arrays.equals`.

**Assuming `int[] b = a` copies.** It does not; use `Arrays.copyOf` or `a.clone()`.

**`List<int>`.** Not allowed. The compiler says `unexpected type; required: reference, found: int`. Write `List<Integer>`.

**`remove(int)` versus `remove(Object)` on a `List<Integer>`.** `list.remove(1)` removes the element at **index** 1, not the value 1. To remove the value, write `list.remove(Integer.valueOf(1))`.

**Modifying a collection while iterating over it** throws `ConcurrentModificationException`. Use `removeIf` or an `Iterator`.

**Trying to change `List.of(...)`.** It throws `UnsupportedOperationException`: these lists are immutable by design.

**Assuming `HashMap` or `HashSet` keep insertion order or sorted order.** They do not. Use `LinkedHashMap`/`LinkedHashSet` for insertion order, `TreeMap`/`TreeSet` for sorted order.

**Unboxing `null`.** `int n = map.get("missing");` throws `NullPointerException`, because `get` returns `null` and Java tries to turn it into an `int`.

**Choosing an array when the size is not known**, or a list when the size is fixed and the data is large and primitive. Both work, but each has a better tool.

## Under the hood

**Array layout.** An array is one contiguous block of memory on the heap: a small header that includes its length, followed by the elements side by side. That is why index access is instant (start address plus index times element size) and why the size cannot change. An `int[]` stores the numbers themselves; an `Integer[]` or `String[]` stores references to objects scattered elsewhere on the heap. Every access is bounds-checked, which is the source of `ArrayIndexOutOfBoundsException`. This check is why Java cannot overwrite memory the way an out-of-range write can in C.

```text
int[] a = {7, 8, 9}
 stack            heap
 a ----------->  [ header | length=3 | 7 | 8 | 9 ]
```

**ArrayList is an array plus a size.** Internally it holds an `Object[]` and a count. When you add to a full array it allocates a larger one (roughly 1.5 times the size) and copies the elements over. Adding at the end is therefore cheap on average, but inserting or removing near the front moves every later element. The size and capacity are different things: `new ArrayList<>(1000)` reserves capacity up front when you know the size.

**Autoboxing creates objects.** `list.add(8)` is compiled to `list.add(Integer.valueOf(8))`. `Integer.valueOf` caches the values -128 to 127, so small boxed numbers are shared and large ones are new objects. This is why `Integer a = 127, b = 127; a == b` is true but with `1000` it is false, and why you must never compare boxed numbers with `==`.

**HashMap in one paragraph.** A `HashMap` keeps an array of buckets. For a key it computes `hashCode()`, picks a bucket from the hash, and then uses `equals` to find the exact key within that bucket. Lookup is on average constant time. This is why a key class must override `equals` and `hashCode` together, and why map order is unspecified. The deeper mechanics (collisions, resizing, treeification) have their own lesson.

**Fail-fast iterators.** `ArrayList` counts its structural modifications. Its iterator remembers the count when it was created and throws `ConcurrentModificationException` if the count changes underneath it. That is a best-effort bug detector, not a thread-safety feature.

## Best practices

* Program to the **interface**: declare `List<String>`, `Set<String>`, `Map<String, Integer>`, and construct the implementation on the right.
* Default to `ArrayList` for lists, `HashMap` for maps and `HashSet` for sets. Choose `LinkedHashMap`, `TreeMap` or similar only when you need ordering.
* Use an array when the size is fixed and known, or when you need the speed and memory of primitives. Otherwise a `List` is usually more convenient.
* Prefer `List.of`, `Set.of` and `Map.of` for fixed data (Java 9+). Immutable collections cannot be changed by accident.
* Use the enhanced `for` loop when you do not need an index.
* Use `Arrays.toString`, `Arrays.sort`, `Arrays.copyOf` rather than hand-written loops.
* Use `removeIf` instead of removing inside a loop.
* Never rely on `HashMap` or `HashSet` iteration order.
* Use `getOrDefault`, `computeIfAbsent` or `merge` rather than `containsKey` followed by `get`.
* Do not use raw types (`List` without `<...>`); they bypass the compile-time checks.
* Since Java 21, `getFirst`, `getLast`, and `reversed` are available on lists.

## Practice

**Exercise 1.** Create an `int` array with the values 4, 8, 15, 16, 23, 42 and print the sum and the largest value.

:::hint
Keep a running `max`, starting from the first element.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        int[] values = {4, 8, 15, 16, 23, 42};
        int sum = 0;
        int max = values[0];
        for (int v : values) {
            sum += v;
            if (v > max) {
                max = v;
            }
        }
        System.out.println(sum);
        System.out.println(max);
    }
}
```
```output
108
42
```
:::

**Exercise 2.** Write `static void reverse(int[] a)` that reverses an array in place and print the result using `Arrays.toString`.

:::hint
Swap `a[i]` with `a[a.length - 1 - i]` for the first half of the indexes.
:::

:::solution
```java
import java.util.Arrays;

public class Main {
    static void reverse(int[] a) {
        for (int i = 0; i < a.length / 2; i++) {
            int temp = a[i];
            a[i] = a[a.length - 1 - i];
            a[a.length - 1 - i] = temp;
        }
    }

    public static void main(String[] args) {
        int[] data = {1, 2, 3, 4, 5};
        reverse(data);
        System.out.println(Arrays.toString(data));
    }
}
```
```output
[5, 4, 3, 2, 1]
```
Because the method receives a copy of the *reference*, it changes the caller's array.
:::

**Exercise 3.** Given a `List<String>` of `"apple"`, `"Banana"`, `"cherry"`, `"avocado"`, build and print a new list of only the words that start with a lower-case `a`.

:::hint
`word.startsWith("a")`.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = List.of("apple", "Banana", "cherry", "avocado");
        List<String> result = new ArrayList<>();
        for (String w : words) {
            if (w.startsWith("a")) {
                result.add(w);
            }
        }
        System.out.println(result);
    }
}
```
```output
[apple, avocado]
```
:::

**Exercise 4.** Count how many times each character appears in `"mississippi"` and print the result sorted by character.

:::hint
Use a `Map<Character, Integer>` and `merge`, or `getOrDefault`. A `TreeMap` iterates in sorted order. `s.toCharArray()` gives the characters.
:::

:::solution
```java
import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        Map<Character, Integer> counts = new TreeMap<>();
        for (char c : "mississippi".toCharArray()) {
            counts.merge(c, 1, Integer::sum);
        }
        System.out.println(counts);
    }
}
```
```output
{i=4, m=1, p=2, s=4}
```
`merge(key, 1, Integer::sum)` stores 1 for a new key, and otherwise adds 1 to the existing value. `Integer::sum` is a method reference, covered in the lambdas lesson.
:::

**Exercise 5.** Write `static boolean hasDuplicate(int[] a)` using a `Set<Integer>`. Explain its time cost compared to two nested loops.

:::hint
`Set.add` returns `false` when the element was already present.
:::

:::solution
```java
import java.util.HashSet;
import java.util.Set;

public class Main {
    static boolean hasDuplicate(int[] a) {
        Set<Integer> seen = new HashSet<>();
        for (int v : a) {
            if (!seen.add(v)) {
                return true;
            }
        }
        return false;
    }

    public static void main(String[] args) {
        System.out.println(hasDuplicate(new int[]{1, 2, 3, 2}));
        System.out.println(hasDuplicate(new int[]{1, 2, 3}));
    }
}
```
```output
true
false
```
The set version makes one pass with on average constant-time lookups, so the work is proportional to `n` (O(n)). Two nested loops compare every pair, which is O(n²).
:::

**Mini-challenge: a shopping basket.** Use a `Map<String, Integer>` (item to quantity) and a `Map<String, Integer>` of prices in cents. Add `"tea"` twice and `"cake"` once to the basket, then print each item with its quantity in sorted order, and the total price in the form `Total: 11.50`.

:::hint
Use `TreeMap` for both maps, so that printing is sorted. Compute the total in cents as an `int`, then format as `cents / 100` and `cents % 100` using `String.format("%02d", ...)`.
:::

:::solution
```java
import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> prices = new TreeMap<>();
        prices.put("tea", 250);
        prices.put("cake", 650);

        Map<String, Integer> basket = new TreeMap<>();
        basket.merge("tea", 1, Integer::sum);
        basket.merge("tea", 1, Integer::sum);
        basket.merge("cake", 1, Integer::sum);

        int totalCents = 0;
        for (Map.Entry<String, Integer> entry : basket.entrySet()) {
            System.out.println(entry.getKey() + " x" + entry.getValue());
            totalCents += prices.get(entry.getKey()) * entry.getValue();
        }
        System.out.println("Total: " + totalCents / 100 + "." + String.format("%02d", totalCents % 100));
    }
}
```
```output
cake x1
tea x2
Total: 11.50
```
:::

## Quick quiz

**1.** What is the valid index range of `int[] a = new int[4]`?

:::answer
0 to 3. Index 4 throws `ArrayIndexOutOfBoundsException`.
:::

**2.** What does `List<Integer> list = new ArrayList<>(List.of(10, 20, 30)); list.remove(1);` leave in the list?

:::answer
`[10, 30]`. With an `int` argument, `remove` removes by **index**. To remove the value 1 you must write `list.remove(Integer.valueOf(1))`.
:::

**3.** Which collection would you use to store each word only once, and why?

:::answer
A `Set` (usually `HashSet`). A set rejects duplicates, and `add` tells you whether the element was new.
:::

**4.** Why does `for (Integer n : list) { list.remove(n); }` fail, and what is the fix?

:::answer
Modifying the list during iteration invalidates the iterator, which throws `ConcurrentModificationException`. Use `list.removeIf(...)` or an explicit `Iterator` and `iterator.remove()`.
:::

**5.** Why can you not rely on the order in which a `HashMap` returns its entries?

:::answer
Entries are placed in buckets according to their hash codes, and the order of iteration depends on the table layout and size, which can change when the map grows. The `Map` contract promises no order. Use `LinkedHashMap` for insertion order or `TreeMap` for sorted order.
:::

## Interview corner

Typical questions (more in [Interview Q&A](/interview)):

* Array versus `ArrayList`: differences and when to use each? (Fresher, very common.) *Fixed versus resizable, primitives versus objects, API richness.*
* How does `ArrayList` grow, and what is the cost of `add`, `get` and `remove(0)`? *Amortised O(1) add, O(1) get, O(n) removal at the front.*
* `List` versus `Set` versus `Map`; when would you use each? *Ordering, uniqueness, lookup by key.*
* What happens if you modify a list while iterating over it, and how do you avoid it? *Fail-fast iterators; `removeIf` or `Iterator.remove`.*
* Why does `list.remove(1)` on a `List<Integer>` surprise people? *Overload resolution picks `remove(int)`.*
* Find the duplicate / the two numbers that sum to a target / reverse an array in place. *Core array and hashing exercises; expect to state time and space cost.*
* Why must keys of a `HashMap` be effectively immutable and override `equals` and `hashCode`? *A foretaste of the collections internals lesson.*

## Summary

* An array is a fixed-size, zero-indexed sequence of one type. Use `length`, `Arrays.toString`, `Arrays.sort` and `Arrays.copyOf`; index errors throw `ArrayIndexOutOfBoundsException`.
* Collections (`List`, `Set`, `Map`) hold objects, resize themselves and offer many operations. Declare the interface type and construct the implementation.
* `ArrayList` is an array that grows, `HashMap` and `HashSet` give fast lookup without order, `TreeMap`/`TreeSet` keep sorted order.
* Beware of `remove(int)` versus `remove(Object)`, of changing a collection during iteration, and of assuming map order.
* `List.of`, `Set.of` and `Map.of` (Java 9+) create immutable collections; Java 21 adds `getFirst`, `getLast`, `reversed` on lists.

Next: [Strings and Text](lesson:strings-and-text), then [Debugging and Reading Stack Traces](lesson:debugging-and-stack-traces).

## References

* [Java SE 25 API: java.util.Arrays](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Arrays.html)
* [Java SE 25 API: java.util.List](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/List.html)
* [Java SE 25 API: java.util.HashMap](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html)
* [JEP 431: Sequenced Collections](https://openjdk.org/jeps/431) (Java 21)
* [Oracle Java tutorial: Collections](https://docs.oracle.com/javase/tutorial/collections/index.html)
