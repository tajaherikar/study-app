---
category: Collections & Streams
---

## How does a `HashMap` work internally?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: sets-and-maps-in-depth

It keeps an array of buckets. For `put(key, value)` it computes `hashCode()`, spreads the bits, and uses the hash to pick a bucket index. Entries that land in the same bucket form a linked list, and when a bucket grows beyond 8 entries (and the table has at least 64 slots) it becomes a balanced tree, so the worst case is O(log n) instead of O(n). `get` uses the same hash to find the bucket, then `equals` to find the key. When the number of entries exceeds `capacity × load factor` (default 0.75), the table doubles and entries are redistributed. Average `get`/`put` is O(1). Keys must have consistent `equals`/`hashCode` and should be immutable. `HashMap` allows one null key and is not thread-safe.

### Follow-ups
What happens on a hash collision? Why is the default capacity a power of two? How would you size a map for 1000 entries?

## What is the difference between `ArrayList` and `LinkedList`?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: collections-framework-and-lists

`ArrayList` is a resizable array: O(1) random access, amortised O(1) append, O(n) insert or remove in the middle, and excellent cache locality. `LinkedList` is a doubly linked list: O(1) insert/remove at a known node or at the ends but O(n) to reach an index, and each element costs an extra node object. In practice `ArrayList` wins almost everywhere; for queue or deque behaviour use `ArrayDeque`.

## What is the difference between `HashMap`, `Hashtable` and `ConcurrentHashMap`?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: concurrent-collections-and-synchronizers

`HashMap`: not thread-safe, allows null key and values, fastest single-threaded. `Hashtable`: legacy, every method synchronised on the whole table, no nulls; avoid it. `ConcurrentHashMap`: thread-safe with fine-grained locking and lock-free reads, no null keys or values, and **atomic compound operations** (`compute`, `merge`, `putIfAbsent`). `Collections.synchronizedMap` wraps a map with one lock and still needs external locking for iteration. Note that thread-safe methods do not make *sequences* of calls atomic (check-then-act).

## How do `HashSet`, `LinkedHashSet` and `TreeSet` differ?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: sets-and-maps-in-depth

`HashSet`: no order, O(1) operations, backed by a `HashMap`. `LinkedHashSet`: keeps insertion order, slightly more memory. `TreeSet`: sorted by natural order or a `Comparator`, O(log n), supports range queries (`floor`, `ceiling`, `subSet`), requires consistent comparison. None of them allows duplicates, and duplicates are decided by `equals`/`hashCode` (or by the comparator for `TreeSet`).

## What is a fail-fast iterator and what causes `ConcurrentModificationException`?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: collections-framework-and-lists

Most `java.util` iterators detect structural modification of the collection (add or remove) outside the iterator itself, by comparing a modification counter, and throw `ConcurrentModificationException` on the next step. It is a best-effort bug detector, not a guarantee, and it can happen in a single thread (removing inside a for-each loop). Fix: `iterator.remove()`, `removeIf`, collect then remove, or use a concurrent collection (`CopyOnWriteArrayList`, `ConcurrentHashMap`) whose iterators are weakly consistent.

## What is the difference between `Comparable` and `Comparator`?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: sorting-comparable-and-comparator

`Comparable<T>` defines the **natural order** inside the class (`compareTo`), one per class. `Comparator<T>` is an external, separate ordering (`compare`), so you can have many (by name, by date, reversed) and use them for classes you cannot edit. Build comparators with `Comparator.comparing(Person::name).thenComparing(Person::age)`. Make `compareTo` consistent with `equals`, and never subtract integers to compare (overflow); use `Integer.compare`.

## What is the difference between intermediate and terminal stream operations, and what does "lazy" mean?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: streams-pipelines-and-basic-operations

Intermediate operations (`filter`, `map`, `sorted`, `limit`) return a new stream and do **nothing** until a terminal operation (`collect`, `forEach`, `count`, `reduce`, `findFirst`) starts the pipeline. Elements then flow one at a time through the whole chain (so `limit` and `findFirst` can stop early, "short-circuit"). A stream can be consumed only once. Avoid side effects inside intermediate operations, and do not modify the source while streaming.

## What is the difference between `map` and `flatMap`?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: streams-pipelines-and-basic-operations

`map` transforms each element into exactly one element. `flatMap` transforms each element into a **stream** (or `Optional`) and flattens the results into one stream, e.g. from a stream of orders to a stream of all their order lines. Think "one to many, then flatten".

## How would you group a list of objects by a property and count them?
level: INTERMEDIATE
frequency: COMMON
kind: CODING
lesson: streams-collectors-and-advanced-operations

Use a downstream collector: `people.stream().collect(Collectors.groupingBy(Person::city, Collectors.counting()))` gives a `Map<String, Long>`. Other useful collectors: `partitioningBy` (true/false), `toMap` (with a merge function to handle duplicate keys), `joining`, `summingInt`, `averagingDouble`, `mapping`. Pass `TreeMap::new` as the map factory when you need sorted keys.

## When should you use `Optional`, and when not?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: optional

Use it as a **return type** to say "there may be no result" so callers must deal with it (`map`, `orElse`, `orElseThrow`, `ifPresent`). Do not use it for fields, method parameters or collections (return an empty collection instead), do not call `get()` without checking, and never return `null` from a method that returns `Optional`. `orElse(expr)` always evaluates its argument; use `orElseGet(supplier)` for expensive defaults.

## What is type erasure?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: generics

Generics are checked by the compiler, which then **erases** the type parameters and inserts casts, so `List<String>` and `List<Integer>` are the same class at run time. Consequences: no `new T()` or `new T[n]`, no `instanceof List<String>`, no overloads that differ only in type arguments, and primitives cannot be type arguments (use wrappers). Benefits: backward compatibility with pre-generics code. `List<?>`, bounded wildcards (`? extends T` for reading, `? super T` for writing, "PECS") describe flexible APIs.

## How does a `PriorityQueue` work and what are its costs?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: queues-deques-and-priority-queues

It is a binary **min-heap** stored in an array, ordered by natural order or a comparator. `offer` and `poll` are O(log n), `peek` is O(1), and `remove(Object)` and `contains` are O(n). Iteration order is **not** sorted; only `poll` returns elements in priority order. It is not thread-safe (use `PriorityBlockingQueue`). Typical uses: top-K problems, schedulers, Dijkstra's algorithm, merging sorted lists.
