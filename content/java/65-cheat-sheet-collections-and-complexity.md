---
title: Cheat Sheet - Collections and Complexity
description: One-page reference for choosing a collection, with Big-O costs, ordering, null and thread-safety rules, plus verified examples of the behaviours interviewers like to ask about.
difficulty: INTERMEDIATE
estimatedTime: 45
order: 65
---

## Why this matters

"Which collection would you use, and what does it cost?" is asked in almost every Java interview and decided in almost every code review. Knowing the table below by heart lets you answer in ten seconds and justify the choice with complexity, ordering and null rules. This sheet is a *reference*: the explanations live in [Collections Framework and Lists](lesson:collections-framework-and-lists), [Sets and Maps in Depth](lesson:sets-and-maps-in-depth) and [Queues, Deques and Priority Queues](lesson:queues-deques-and-priority-queues).

## Prerequisites

* [Collections Framework and Lists](lesson:collections-framework-and-lists), [Sets and Maps in Depth](lesson:sets-and-maps-in-depth), [Sorting, Comparable and Comparator](lesson:sorting-comparable-and-comparator), [Queues, Deques and Priority Queues](lesson:queues-deques-and-priority-queues).
* Big-O notation basics ([Performance and Profiling](lesson:performance-and-profiling)).

## Concept: the sheet

**Big-O in one line each.** O(1) constant, O(log n) halving (trees, heaps, binary search), O(n) one pass, O(n log n) good sorting, O(n²) nested loops. "Amortised O(1)" means occasional expensive steps (resizing) average out.

### Lists

| Type | get(i) | add at end | insert / remove middle | contains | Notes |
|---|---|---|---|---|---|
| `ArrayList` | O(1) | amortised O(1) | O(n) | O(n) | Default choice; contiguous memory |
| `LinkedList` | O(n) | O(1) | O(1) once you hold the node, O(n) to find it | O(n) | Rarely better than `ArrayList`; use `ArrayDeque` for queues |
| `List.of(...)` | O(1) | not allowed | not allowed | O(n) | Immutable, no nulls |
| `CopyOnWriteArrayList` | O(1) | O(n) (copies) | O(n) | O(n) | Thread-safe, for read-mostly lists |

### Sets

| Type | add / contains / remove | Order | Null | Notes |
|---|---|---|---|---|
| `HashSet` | O(1) average | none | one null | Backed by `HashMap`; needs `equals`/`hashCode` |
| `LinkedHashSet` | O(1) | insertion order | one null | Slightly more memory |
| `TreeSet` | O(log n) | sorted | no null (natural order) | `first`, `floor`, `ceiling`, `subSet`; needs `Comparable` or a `Comparator` |
| `EnumSet` | O(1) | enum order | no | Bit-set; fastest set for enums |

### Maps

| Type | get / put / remove | Order | Null keys / values | Thread-safe |
|---|---|---|---|---|
| `HashMap` | O(1) average (O(log n) worst, tree bins) | none | 1 null key, null values | no |
| `LinkedHashMap` | O(1) | insertion or access order | yes | no (LRU cache via `removeEldestEntry`) |
| `TreeMap` | O(log n) | sorted by key | no null key | no |
| `ConcurrentHashMap` | O(1) | none | **no** nulls | yes, atomic `compute`/`merge` |
| `Hashtable` | O(1) | none | no nulls | yes, legacy, avoid |
| `EnumMap` | O(1) | enum order | no null key | no |

### Queues and deques

| Type | offer / poll | peek | Notes |
|---|---|---|---|
| `ArrayDeque` | O(1) at both ends | O(1) | Best stack and queue; no nulls; not thread-safe |
| `PriorityQueue` | O(log n) | O(1) | Binary heap; iteration is **not** sorted; `remove(Object)` is O(n) |
| `LinkedList` as queue | O(1) | O(1) | Allows nulls; heavier than `ArrayDeque` |
| `ArrayBlockingQueue`, `LinkedBlockingQueue` | O(1), blocking | O(1) | Producer-consumer, bounded for back pressure |
| `ConcurrentLinkedQueue` | O(1) lock-free | O(1) | Non-blocking, unbounded |

### Quick decision guide

* Need an ordered, indexable sequence → `ArrayList`.
* Need uniqueness, no order → `HashSet`; insertion order → `LinkedHashSet`; sorted/range queries → `TreeSet`.
* Key-to-value lookup → `HashMap`; sorted keys → `TreeMap`; shared between threads → `ConcurrentHashMap`.
* Stack or queue → `ArrayDeque`; "give me the smallest next" → `PriorityQueue`.
* Cache with eviction → `LinkedHashMap` (or Caffeine in production).

### The rules behind the table

* Hash collections need consistent `equals`/`hashCode`; keys must not change after insertion.
* Sorted collections use `compareTo`/`compare` for equality, so an inconsistent comparator makes elements "disappear".
* `Arrays.asList` is fixed-size (set allowed, add/remove not); `List.of`, `Set.of`, `Map.of`, `Collectors.toUnmodifiableList` are immutable; `Collections.unmodifiableList` is only a read-only *view*.
* Fail-fast iterators throw `ConcurrentModificationException` on structural change; use `Iterator.remove` or `removeIf`.

## Code examples

### Order, nulls and views in practice

```java title="Order and null rules at a glance"
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        List<String> input = List.of("pear", "apple", "fig", "apple", "banana");

        System.out.println("LinkedHashSet: " + new LinkedHashSet<>(input));
        System.out.println("TreeSet:       " + new TreeSet<>(input));
        Set<String> hash = new HashSet<>(input);
        System.out.println("HashSet size:  " + hash.size() + " (duplicates removed, order unspecified)");

        TreeMap<String, Integer> tree = new TreeMap<>();
        try {
            tree.put(null, 1);
        } catch (NullPointerException e) {
            System.out.println("TreeMap rejects a null key");
        }
        System.out.println("TreeSet range >= 'b': " + new TreeSet<>(input).tailSet("b"));

        List<String> fixed = Arrays.asList("a", "b");
        fixed.set(0, "z");
        try {
            fixed.add("c");
        } catch (UnsupportedOperationException e) {
            System.out.println("Arrays.asList: set works " + fixed + ", add fails");
        }

        List<String> source = new ArrayList<>(List.of("x", "y"));
        List<String> view = java.util.Collections.unmodifiableList(source);
        source.add("z");
        System.out.println("unmodifiable view sees later changes: " + view);
        try {
            List.of("a").add("b");
        } catch (UnsupportedOperationException e) {
            System.out.println("List.of is truly immutable");
        }
    }
}
```
```output
LinkedHashSet: [pear, apple, fig, banana]
TreeSet:       [apple, banana, fig, pear]
HashSet size:  4 (duplicates removed, order unspecified)
TreeMap rejects a null key
TreeSet range >= 'b': [banana, fig, pear]
Arrays.asList: set works [z, b], add fails
unmodifiable view sees later changes: [x, y, z]
List.of is truly immutable
```
> Only the order of a HashSet is unspecified, so the program prints its size instead of its elements. This is the habit to copy in interviews: say 'no guaranteed order' rather than describing what you happened to see.

### Sizes and cost you can count

```java title="Counting instead of timing"
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Main {
    static int equalsCalls;

    static final class CountingKey {
        final int id;

        CountingKey(int id) {
            this.id = id;
        }

        @Override
        public boolean equals(Object o) {
            equalsCalls++;
            return o instanceof CountingKey k && k.id == id;
        }

        @Override
        public int hashCode() {
            return id % 4;                                // only 4 different hash codes
        }
    }

    public static void main(String[] args) {
        Map<CountingKey, Integer> good = new HashMap<>();
        for (int i = 0; i < 1_000; i++) {
            good.put(new CountingKey(i), i);
        }
        equalsCalls = 0;
        good.get(new CountingKey(777));
        System.out.println("lookups in a map with a bad hash call equals about "
                + (equalsCalls > 10 ? "many" : "few") + " times: " + (equalsCalls > 10));

        List<Integer> list = new ArrayList<>(List.of(10, 20, 30));
        list.remove(1);                                   // remove(int index): removes the element at index 1
        System.out.println(list);
        list.remove(Integer.valueOf(10));                 // remove(Object): removes the value 10
        System.out.println(list);
    }
}
```
```output
lookups in a map with a bad hash call equals about many times: true
[10, 30]
[30]
```
> With only four distinct hash codes, 1,000 keys pile into four buckets, so a lookup must compare against many keys (the bins become trees only when keys are Comparable, which these are not). A good hashCode is what makes get O(1). The second part shows the classic remove(int) versus remove(Object) trap on a List<Integer>.

## Common mistakes

* Choosing `LinkedList` "because insertion is O(1)": finding the position is O(n) and each node is a separate object.
* Using `contains` on a `List` in a loop (O(n²)); convert to a `HashSet` first.
* Mutating a key (or a `TreeSet` element's compared field) after insertion.
* Assuming `HashMap` iteration order is stable between runs or Java versions.
* Forgetting that `PriorityQueue.toString()` and iteration are not sorted.
* Modifying a list inside a for-each loop.
* Returning the internal list instead of a copy or unmodifiable view.

## Under the hood

* **`HashMap`:** array of buckets, default capacity 16, load factor 0.75, doubling on resize; a bucket becomes a red-black tree at 8 entries when the table has at least 64 slots. The hash is spread with `h ^ (h >>> 16)`.
* **`ArrayList`:** an `Object[]` that grows by about 50%; `add` is amortised O(1), `remove(0)` shifts all elements.
* **`PriorityQueue`:** array-based binary heap; parent of index `i` is `(i-1)/2`.
* **`TreeMap`:** red-black tree; `TreeSet`, `ConcurrentSkipListSet` and `HashSet` are backed by maps.
* **`ArrayDeque`:** circular array with head and tail indexes.

## Best practices

* Program to interfaces (`List`, `Map`) and pick the implementation at the construction site.
* Pre-size large collections when the size is known (`new ArrayList<>(n)`, `HashMap.newHashMap(n)` in Java 19+).
* Prefer immutable collections (`List.of`, `copyOf`) for values you share.
* State complexity and ordering when you explain a choice.

## Practice

**Exercise 1.** You must remove duplicates from a list but keep the first occurrence order. Which class?

:::solution
`new ArrayList<>(new LinkedHashSet<>(list))`: the set removes duplicates and keeps insertion order. (`HashSet` loses the order; `TreeSet` sorts.)
:::

**Exercise 2.** Find the three smallest values among a stream of a million numbers without sorting all of them.

:::solution
Keep a max-heap of size 3 (`PriorityQueue` with a reversed comparator): add each number and poll the largest when the size exceeds 3. O(n log 3), O(1) space.
:::

**Exercise 3.** Why is `Set<Point>` in a `HashSet` risky if `Point` has mutable `x` and `y` used by `hashCode`?

:::solution
After mutation the object sits in the bucket of its *old* hash, so `contains` computes a different bucket and fails to find it, and the entry can never be removed. Make such keys immutable (a record).
:::

**Mini-challenge.** From memory, fill in a table of the eight collections you use most with their `get`, `add` and order. Compare it with the tables above and repeat tomorrow.

## Quick quiz

**1.** Which map allows a null key, `HashMap` or `TreeMap`?

:::answer
`HashMap` (one null key). `TreeMap` throws a `NullPointerException` for a null key with natural ordering.
:::

**2.** What is the cost of `PriorityQueue.poll()`?

:::answer
O(log n).
:::

**3.** What does `Arrays.asList` return?

:::answer
A fixed-size list backed by the array: `set` works, `add` and `remove` throw `UnsupportedOperationException`.
:::

**4.** Which is the best general-purpose stack?

:::answer
`ArrayDeque` (`push`, `pop`, `peek`); `Stack` is legacy and synchronised.
:::

**5.** When does a `HashMap` bin turn into a tree?

:::answer
When a bin holds at least 8 entries and the table has at least 64 buckets (otherwise the table is resized first).
:::

## Interview corner

* ArrayList vs LinkedList; HashMap vs TreeMap vs LinkedHashMap; HashSet vs TreeSet. (Very common.)
* How does HashMap work, and what is the cost of `get`? (Very common.)
* Which collection for an LRU cache, a top-K problem, a task scheduler by priority? *LinkedHashMap, PriorityQueue, PriorityQueue or `ScheduledThreadPoolExecutor`.*
* What is the difference between `List.of`, `Collections.unmodifiableList` and `Arrays.asList`?
* Why can `ConcurrentHashMap` not hold nulls? *A `null` result from `get` must mean "absent", never "present with a null value", which cannot be told apart safely under concurrency.*

See the Collections & Streams questions in [Interview Q&A](/interview).

## Summary

* Default to `ArrayList`, `HashMap`, `HashSet`, `ArrayDeque`; reach for the sorted or linked variants for ordering needs, and `ConcurrentHashMap` for sharing.
* Know the Big-O of the basic operations and the null, order and thread-safety rules.
* Good `hashCode`/`equals` (or `Comparator`) and immutable keys are what make collections behave.

**Next:** [Cheat Sheet - Streams and Functional Programming](lesson:cheat-sheet-streams-and-functional).

## References

* [Java SE 25 API: java.util collections overview](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/doc-files/coll-overview.html)
* [Java Collections Framework Overview (Oracle)](https://docs.oracle.com/en/java/javase/25/core/java-collections-framework.html)
* Joshua Bloch, *Effective Java*, items on `equals`, `hashCode` and collections
