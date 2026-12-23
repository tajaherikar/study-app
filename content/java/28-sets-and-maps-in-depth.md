---
title: Sets and Maps in Depth
description: Understand HashSet, LinkedHashSet and TreeSet, and how HashMap, LinkedHashMap and TreeMap work internally, with buckets, resizing, ordering, null rules, navigation methods and the Map convenience methods.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 28
---

## Why this matters

Hash-based collections are the workhorse of everyday programming: counting words, indexing records by ID, removing duplicates, caching, grouping. They turn "search the whole list" into "jump straight to it", but only if you understand what they need from your objects (`equals` and `hashCode`), what order they iterate in (often none), and when a tree-based or linked variant is the better tool. "How does `HashMap` work internally?" is arguably the most frequently asked Java interview question, so this lesson builds a tiny hash table of your own to make the answer concrete.

## Prerequisites

* [The Object Class](lesson:object-class): the `equals` and `hashCode` contract, which everything here relies on.
* [The Collections Framework and Lists](lesson:collections-framework-and-lists): interfaces, views and fail-fast iterators.
* [Generics](lesson:generics): `Map<K, V>`, `Set<E>`.
* [Enums](lesson:enums): `EnumMap` and `EnumSet` are the right choice for enum keys.

## Concept: Sets

A `Set<E>` holds **no duplicates**: adding an element equal to one already present does nothing (and `add` returns `false`). It has no index. There are three main implementations:

| Class | Order of iteration | Lookup cost | Needs |
|---|---|---|---|
| `HashSet` | none guaranteed | O(1) average | `equals` and `hashCode` |
| `LinkedHashSet` | insertion order | O(1) average | `equals` and `hashCode` |
| `TreeSet` | sorted (natural or by a `Comparator`) | O(log n) | `Comparable` or a `Comparator` |

A `TreeSet` also offers navigation: `first`, `last`, `floor`, `ceiling`, `lower`, `higher`, `headSet`, `tailSet`, `subSet` and `descendingSet`. Set algebra comes from the bulk operations: `addAll` is union, `retainAll` is intersection and `removeAll` is difference.

## Concept: Maps

A `Map<K, V>` associates **unique keys** with values. `put` replaces the value for an existing key and returns the old one; `get` returns `null` for a missing key. The implementations parallel the sets (in fact each set is built on the matching map):

| Class | Iteration order | Cost | Null keys | Null values |
|---|---|---|---|---|
| `HashMap` | none guaranteed | O(1) average | one | yes |
| `LinkedHashMap` | insertion (or access) order | O(1) average | one | yes |
| `TreeMap` | sorted by key | O(log n) | **no** | yes |
| `Map.of(...)`, `Map.copyOf` | unspecified, varies between runs | O(1) | no | no |
| `EnumMap` | enum declaration order | O(1) | no | yes |

## Concept: How a HashMap works

A `HashMap` is an array of **buckets**. To `put(key, value)`:

1. Compute `key.hashCode()` and mix its high bits into the low bits.
2. Take the **index** `hash & (arrayLength - 1)` (the length is a power of two, so this is a fast "modulo").
3. In that bucket, compare with `equals` against the entries already there (the ones with the same hash). If one matches, replace its value; otherwise add a new entry.
4. If the number of entries exceeds `capacity * loadFactor` (default capacity 16, load factor 0.75), **resize**: double the array and redistribute the entries.

`get(key)` repeats steps 1 to 3. As long as hash codes are spread evenly, each bucket holds about one entry and lookup is O(1). Equal keys *must* have equal hash codes, or step 2 sends them to different buckets and the key is never found.

## Concept: Ordering and the tree variants

Neither `HashMap` nor `HashSet` promises any iteration order, and the order can change after a resize or between JDK versions. Never write code that depends on it. When you need an order, choose:

* **`LinkedHashMap` / `LinkedHashSet`**: remember insertion order (cheap: an extra linked list through the entries). `LinkedHashMap` can instead track **access order**, the basis of an LRU cache.
* **`TreeMap` / `TreeSet`**: keep keys **sorted** using a balanced red-black tree, so everything is O(log n), and you get range queries and nearest-key lookups. They compare keys with `compareTo` (or a `Comparator`) and never call `equals` or `hashCode`.

## Code examples

### The three sets side by side

```java title="HashSet, LinkedHashSet, TreeSet"
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        List<Integer> input = List.of(3, 1, 2, 3, 1);

        Set<Integer> linked = new LinkedHashSet<>(input);
        Set<Integer> sorted = new TreeSet<>(input);
        Set<Integer> hashed = new HashSet<>(input);

        System.out.println(linked);
        System.out.println(sorted);
        System.out.println(hashed.size());

        System.out.println(linked.add(2) + " " + linked.add(9));

        Set<Integer> a = new TreeSet<>(List.of(1, 2, 3, 4));
        Set<Integer> b = new TreeSet<>(List.of(3, 4, 5));
        Set<Integer> union = new TreeSet<>(a);
        union.addAll(b);
        Set<Integer> intersection = new TreeSet<>(a);
        intersection.retainAll(b);
        Set<Integer> difference = new TreeSet<>(a);
        difference.removeAll(b);
        System.out.println(union + " " + intersection + " " + difference);
    }
}
```
```output
[3, 1, 2]
[1, 2, 3]
3
false true
[1, 2, 3, 4, 5] [3, 4] [1, 2]
```
> All three drop the duplicates. The linked set keeps the first-seen order, the tree set sorts, and the plain hash set promises neither, so the example prints only its size. add returns false when the element was already present, which makes "have I seen this before?" a one-liner. The last line shows union, intersection and difference through the bulk operations; copy first, because they modify the set they are called on.

### Navigating a TreeSet

```java title="Nearest-element queries"
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        TreeSet<Integer> numbers = new TreeSet<>(java.util.List.of(10, 20, 30, 40, 50));

        System.out.println(numbers.first() + " " + numbers.last());
        System.out.println(numbers.floor(25) + " " + numbers.ceiling(25));
        System.out.println(numbers.higher(30) + " " + numbers.lower(10));
        System.out.println(numbers.headSet(30));
        System.out.println(numbers.tailSet(30));
        System.out.println(numbers.subSet(20, 40));
        System.out.println(numbers.descendingSet());
    }
}
```
```output
10 50
20 30
40 null
[10, 20]
[30, 40, 50]
[20, 30]
[50, 40, 30, 20, 10]
```
> floor gives the greatest element less than or equal to the argument, ceiling the least element greater than or equal to it, and lower and higher are the strict versions (null when there is none). headSet excludes its bound, tailSet includes it, and subSet is half-open [from, to). These are views on the same tree, and each lookup costs O(log n).

### A hash table you can read

```java title="A miniature HashMap"
import java.util.ArrayList;
import java.util.List;

class MiniMap {
    private record Entry(String key, int value) { }

    private List<List<Entry>> buckets = new ArrayList<>();
    private int size = 0;

    MiniMap() {
        for (int i = 0; i < 4; i++) {
            buckets.add(new ArrayList<>());
        }
    }

    private static int index(String key, int length) {
        int h = key.hashCode();
        h ^= (h >>> 16);                       // mix the high bits into the low bits
        return h & (length - 1);               // length is a power of two
    }

    void put(String key, int value) {
        List<Entry> bucket = buckets.get(index(key, buckets.size()));
        for (int i = 0; i < bucket.size(); i++) {
            if (bucket.get(i).key().equals(key)) {
                bucket.set(i, new Entry(key, value));      // same key: replace
                return;
            }
        }
        bucket.add(new Entry(key, value));
        size++;
        if (size > buckets.size() * 3 / 4) {               // load factor 0.75
            resize();
        }
    }

    Integer get(String key) {
        for (Entry e : buckets.get(index(key, buckets.size()))) {
            if (e.key().equals(key)) {
                return e.value();
            }
        }
        return null;
    }

    private void resize() {
        List<List<Entry>> old = buckets;
        int newLength = old.size() * 2;
        System.out.println("resize to " + newLength);
        buckets = new ArrayList<>();
        for (int i = 0; i < newLength; i++) {
            buckets.add(new ArrayList<>());
        }
        for (List<Entry> bucket : old) {
            for (Entry e : bucket) {
                buckets.get(index(e.key(), newLength)).add(e);
            }
        }
    }

    void dump() {
        for (int i = 0; i < buckets.size(); i++) {
            StringBuilder keys = new StringBuilder();
            for (Entry e : buckets.get(i)) {
                keys.append(e.key()).append(' ');
            }
            System.out.println(i + ": " + keys.toString().trim());
        }
    }
}

public class Main {
    public static void main(String[] args) {
        MiniMap map = new MiniMap();
        for (String key : new String[] {"Aa", "BB", "cat", "dog", "emu", "fox"}) {
            map.put(key, key.length());
        }
        map.dump();
        System.out.println(map.get("Aa") + " " + map.get("BB") + " " + map.get("zebra"));
    }
}
```
```output
resize to 8
0: Aa BB
1: 
2: 
3: 
4: emu
5: dog
6: fox
7: cat
2 2 null
```
> This is the structure of the real HashMap, minus the optimisations. Four buckets at first; when the fourth entry pushes the size over 0.75 times the length, the table doubles to 8 and every entry is placed again. The strings "Aa" and "BB" are a famous coincidence: they have the same hashCode (2112), so they land in the same bucket, and the lookup tells them apart with equals, so both are found. A key that is not there (zebra) gives null. Collisions slow a bucket down but never produce wrong answers, provided equals is correct.

### HashMap order is not specified

```java title="Do not rely on hash order"
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        String[] keys = {"banana", "apple", "cherry", "date"};

        Map<String, Integer> hash = new HashMap<>();
        Map<String, Integer> linked = new LinkedHashMap<>();
        Map<String, Integer> tree = new TreeMap<>();
        for (String key : keys) {
            hash.put(key, key.length());
            linked.put(key, key.length());
            tree.put(key, key.length());
        }

        System.out.println(hash);
        System.out.println(linked);
        System.out.println(tree);
    }
}
```
```output
{banana=6, date=4, apple=5, cherry=6}
{banana=6, apple=5, cherry=6, date=4}
{apple=5, banana=6, cherry=6, date=4}
```
> The first line is what this JDK happens to print: the order follows bucket positions, which depend on the hash codes and the table size, and the language does not promise it. A different JDK or a different insertion history could print a different order. The other two lines show the orderings you can depend on: insertion order and sorted order.

### An LRU cache from LinkedHashMap

```java title="Access order and removeEldestEntry"
import java.util.LinkedHashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> cache = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, Integer> eldest) {
                return size() > 3;
            }
        };

        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.get("a");               // touching "a" makes it the most recently used
        cache.put("d", 4);            // over capacity: the least recently used ("b") is removed

        System.out.println(cache);
    }
}
```
```output
{c=3, a=1, d=4}
```
> The third constructor argument true switches to access order, so get and put move an entry to the end. After every put, the map asks removeEldestEntry whether to evict the first (oldest) entry. Overriding that one method turns the map into a bounded least-recently-used cache, in a dozen lines. (This anonymous subclass is the "extend one hook method" case from the nested-classes lesson.)

### TreeMap navigation

```java title="Sorted keys and range queries"
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        TreeMap<Integer, String> scores = new TreeMap<>();
        for (int key : new int[] {10, 20, 30, 40}) {
            scores.put(key, "x" + key);
        }

        System.out.println(scores.floorKey(25) + " " + scores.ceilingKey(25) + " " + scores.lowerKey(10));
        System.out.println(scores.headMap(30));
        System.out.println(scores.tailMap(30, false));
        System.out.println(scores.firstKey() + " " + scores.lastEntry());
    }
}
```
```output
20 30 null
{10=x10, 20=x20}
{40=x40}
10 40=x40
```
> The same navigation methods as TreeSet, for keys: a grade table ("which band does 25 fall into?") is the classic use, with floorKey. headMap(30) holds the keys below 30 and tailMap(30, false) the keys strictly above 30. firstKey and lastEntry show the ends.

### Convenient Map methods

```java title="getOrDefault, merge and computeIfAbsent"
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> counts = new TreeMap<>();
        for (String word : "to be or not to be".split(" ")) {
            counts.merge(word, 1, Integer::sum);            // insert 1, or add 1 to the existing value
        }
        System.out.println(counts);

        Map<String, List<String>> byLetter = new TreeMap<>();
        for (String word : List.of("apple", "avocado", "banana")) {
            byLetter.computeIfAbsent(word.substring(0, 1), k -> new ArrayList<>()).add(word);
        }
        System.out.println(byLetter);

        Map<String, Integer> map = new HashMap<>();
        map.put("x", 1);
        map.compute("x", (k, v) -> v == null ? 1 : v + 1);
        map.computeIfPresent("x", (k, v) -> v * 10);
        map.computeIfAbsent("y", k -> 7);
        System.out.println(new TreeMap<>(map) + " " + map.getOrDefault("q", -1));
        System.out.println(map.remove("x", 5) + " " + map.remove("y", 7));
    }
}
```
```output
{be=2, not=1, or=1, to=2}
{a=[apple, avocado], b=[banana]}
{x=20, y=7} -1
false true
```
> merge replaces the "get, check for null, put" dance for counting. computeIfAbsent creates the list the first time a key is seen and returns it, which makes grouping a one-liner. Integer::sum and k -> new ArrayList<>() are a method reference and a lambda: small functions passed as arguments, explained in the next level. remove(key, value) removes only if the current value matches, and returns whether it did.

### Null rules

```java title="Which maps accept null"
import java.util.HashMap;
import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> hash = new HashMap<>();
        hash.put(null, 1);
        System.out.println(hash.get(null));

        Map<String, Integer> values = new HashMap<>();
        values.put("k", null);
        System.out.println(values.get("k") + " " + values.containsKey("k") + " " + values.containsKey("z"));

        try {
            new TreeMap<String, Integer>().put(null, 1);
        } catch (NullPointerException e) {
            System.out.println("TreeMap rejects null keys");
        }
        try {
            Map.of("a", null);
        } catch (NullPointerException e) {
            System.out.println("Map.of rejects nulls");
        }
    }
}
```
```output
1
null true false
TreeMap rejects null keys
Map.of rejects nulls
```
> get returning null is ambiguous in a map that allows null values: it can mean "no such key" or "the key maps to null". Use containsKey to tell them apart. A TreeMap cannot compare null with other keys, and the immutable factory maps reject nulls outright. Avoid null keys and values altogether when you can.

### Changing a map through its views and entries

```java title="entrySet, keySet and values are views"
import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> scores = new TreeMap<>(Map.of("a", 1, "b", 2, "c", 3));

        for (Map.Entry<String, Integer> entry : scores.entrySet()) {
            entry.setValue(entry.getValue() * 10);          // writes through to the map
        }
        scores.keySet().removeIf(key -> key.equals("b"));   // removing from the view removes from the map

        System.out.println(scores);
    }
}
```
```output
{a=10, c=30}
```
> keySet, values and entrySet are live views, not copies. Iterating over entrySet is the efficient way to read keys and values together; a loop over keySet that calls get does an extra lookup for every key.

### The classic: two numbers that add up to a target

```java title="A HashMap turns O(n squared) into O(n)"
import java.util.HashMap;
import java.util.Map;

public class Main {
    static int[] twoSum(int[] numbers, int target) {
        Map<Integer, Integer> seen = new HashMap<>();       // value -> index
        for (int i = 0; i < numbers.length; i++) {
            Integer partner = seen.get(target - numbers[i]);
            if (partner != null) {
                return new int[] {partner, i};
            }
            seen.put(numbers[i], i);
        }
        return new int[0];
    }

    public static void main(String[] args) {
        int[] numbers = {2, 7, 11, 15};
        System.out.println(java.util.Arrays.toString(twoSum(numbers, 9)));
        System.out.println(java.util.Arrays.toString(twoSum(numbers, 26)));
        System.out.println(java.util.Arrays.toString(twoSum(numbers, 100)));
    }
}
```
```output
[0, 1]
[2, 3]
[]
```
> Two nested loops would try every pair, which is O(n squared). One pass with a map asks, for each number, "have I already seen the number I need?", which is a constant-time lookup. Replacing a search with a hash lookup is the most common optimisation in coding interviews.

## Common mistakes and gotchas

**Using a key class without `equals`/`hashCode`.** Lookups fail and sets hold duplicates (see [The Object Class](lesson:object-class)).

**Mutating a key after inserting it.** The entry is filed under the old hash and becomes unreachable. Use immutable keys: `String`, `Integer`, records, enums.

**Depending on `HashMap` or `HashSet` order.** It is unspecified and can change between runs, versions and resizes. Use `LinkedHashMap` or `TreeMap` when order matters, and sort before printing in tests.

**`TreeMap` and `TreeSet` use `compareTo`, not `equals`.** Two "different" objects that compare as 0 are treated as the same key. `new TreeSet<>(String.CASE_INSENSITIVE_ORDER)` holds only one of `"b"` and `"B"`.

**Null keys and values.** `TreeMap` throws on a null key; `Map.of` and `ConcurrentHashMap` reject nulls; `HashMap.get` returning `null` is ambiguous.

**Modifying a map while iterating over it.** Same fail-fast rule as lists: use `iterator.remove`, `removeIf` on a view, or collect first and change later.

**Looping over `keySet()` and calling `get` for each.** Use `entrySet()` (or the `forEach` methods).

**Using a `Map<String, Integer>` where an object is better.** Parallel maps with the same keys (`names`, `ages`, `emails`) are a sign you need a record.

**Assuming `Map.of` keeps an order.** Its iteration order is unspecified and is deliberately randomised between runs, to stop code from depending on it. Wrap it in a `TreeMap` or `LinkedHashMap` if you need an order.

**Expecting O(1) from `TreeMap`.** It is O(log n). Choose it for order and range queries, not for speed.

**Choosing a huge initial capacity "to be safe".** It wastes memory and slows iteration, since iteration visits every bucket. Size the table for the number of entries you expect (about `n / 0.75`).

**`HashSet.contains` on a custom class with a poor `hashCode`.** `return 1;` is legal and correct but turns the set into a slow list.

## Under the hood

**The real `HashMap`.** Its table is a `Node<K,V>[]` whose length is always a power of two, starting at 16 (allocated on the first `put`). Each node holds `hash`, `key`, `value` and `next`. The hash is `h ^ (h >>> 16)`, which lets the high bits influence the low bits that the small index mask keeps; otherwise hash codes that differ only in the upper bits would all collide in a small table. The index is `(n - 1) & hash`. When `size` exceeds `threshold = capacity * 0.75`, the table is doubled, and each bucket is split into a "low" and a "high" list that keep their relative order, so resizing is a single linear pass.

**Treeification.** If one bucket accumulates 8 or more nodes and the table has at least 64 slots, the bucket's linked list is converted into a **red-black tree** ordered by hash (and by `compareTo` when keys are `Comparable`), so the worst case is O(log n) instead of O(n); this protects against hash-flooding attacks and bad hash functions. If the table is smaller than 64, the map resizes instead. A tree shrinks back to a list at 6 nodes.

```text
table[0] -> Node(Aa) -> Node(BB)         short bucket: linked list
table[9] -> TreeNode ... (8+ colliding keys, table >= 64): red-black tree
```

**`HashSet` is a `HashMap`.** A `HashSet<E>` holds a `HashMap<E, Object>` and stores a shared dummy object as every value; `add` is `map.put(e, PRESENT) == null`. `LinkedHashSet` and `TreeSet` wrap `LinkedHashMap` and `TreeMap` the same way.

**`LinkedHashMap`.** It extends `HashMap`, and each entry carries `before` and `after` links forming a doubly linked list. In access-order mode, `get` and `put` unlink the entry and move it to the tail, and after each insert `afterNodeInsertion` calls `removeEldestEntry`.

**`TreeMap`.** A red-black tree: a self-balancing binary search tree whose height stays at most about `2 log2(n)`. Each `put` descends comparing keys, inserts a leaf, and rebalances with at most a few rotations. Navigation methods are just tree searches for the nearest node.

**Immutable maps.** `Map.of` and `Set.of` store entries in a compact open-addressing table and start iteration at a position derived from a random salt chosen when the JVM starts, so that the order differs from run to run. That is deliberate (it exposes order dependence early).

**Memory.** Each `HashMap` entry costs a node object (about 32 bytes with compressed pointers) plus boxed keys and values, so a `Map<Integer, Integer>` of a million entries uses far more memory than two `int[]` arrays. That is the price of generality; specialised primitive collections exist in third-party libraries.

**Hash flooding.** An attacker who can choose keys (HTTP parameters, JSON fields) might send many keys with the same hash. Treeification limits the damage in Java 8 and later, and `String` keys that implement `Comparable` benefit most.

## Best practices

* Declare variables as `Map` and `Set`, not `HashMap` and `HashSet`.
* Use **immutable keys** with correct `equals` and `hashCode` (strings, numbers, records, enums).
* **Default to `HashMap`/`HashSet`**; use `LinkedHashMap` for insertion order, `TreeMap` for sorted keys and range queries, `EnumMap` for enum keys.
* Do not depend on hash iteration order, in code or in tests.
* Use `getOrDefault`, `merge`, `computeIfAbsent` and `putIfAbsent` instead of manual `get`/`null`-check/`put`.
* Iterate with `entrySet()` when you need both key and value.
* Avoid null keys and values; use `containsKey` when a null value is possible.
* Pre-size large maps with `HashMap.newHashMap(expected)` (Java 19+), which accounts for the load factor.
* Use a `Set` when you test membership often or need uniqueness; never `list.contains` in a hot loop.
* Return `Map.copyOf` or `Collections.unmodifiableMap` from methods, not your internal map.
* Create a record instead of a map when the keys are a fixed set of field names.

## Practice

**Exercise 1.** Given `a = {1, 2, 3, 4}` and `b = {3, 4, 5}` (as `TreeSet`s), print the symmetric difference: the elements that are in exactly one of the two sets.

:::hint
Union minus intersection: `union.removeAll(intersection)`.
:::

:::solution
```java
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        Set<Integer> a = new TreeSet<>(List.of(1, 2, 3, 4));
        Set<Integer> b = new TreeSet<>(List.of(3, 4, 5));

        Set<Integer> union = new TreeSet<>(a);
        union.addAll(b);
        Set<Integer> both = new TreeSet<>(a);
        both.retainAll(b);

        union.removeAll(both);
        System.out.println(union);
    }
}
```
```output
[1, 2, 5]
```
The union is `[1, 2, 3, 4, 5]`, the intersection `[3, 4]`, and removing one from the other leaves the elements that appear in only one set.
:::

**Exercise 2.** Count the words in `"the cat and the hat and the bat"` with a `HashMap`, then print the counts sorted by word using a `TreeMap`.

:::solution
```java
import java.util.HashMap;
import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> counts = new HashMap<>();
        for (String word : "the cat and the hat and the bat".split(" ")) {
            counts.put(word, counts.getOrDefault(word, 0) + 1);
        }
        System.out.println(new TreeMap<>(counts));
    }
}
```
```output
{and=2, bat=1, cat=1, hat=1, the=3}
```
`getOrDefault` supplies 0 for a word seen for the first time. Copying the `HashMap` into a `TreeMap` gives a deterministic, sorted display. `counts.merge(word, 1, Integer::sum)` is the shorter equivalent.
:::

**Exercise 3.** Write `static char firstUnique(String text)` that returns the first character that appears exactly once (or `'?'` if none). Test with `"teeter"`, `"swiss"` and `"aabb"`.

:::hint
A `LinkedHashMap<Character, Integer>` keeps the order in which characters were first seen. Count them, then return the first with a count of 1.
:::

:::solution
```java
import java.util.LinkedHashMap;
import java.util.Map;

public class Main {
    static char firstUnique(String text) {
        Map<Character, Integer> counts = new LinkedHashMap<>();
        for (char c : text.toCharArray()) {
            counts.put(c, counts.getOrDefault(c, 0) + 1);
        }
        for (Map.Entry<Character, Integer> entry : counts.entrySet()) {
            if (entry.getValue() == 1) {
                return entry.getKey();
            }
        }
        return '?';
    }

    public static void main(String[] args) {
        System.out.println(firstUnique("teeter"));
        System.out.println(firstUnique("swiss"));
        System.out.println(firstUnique("aabb"));
    }
}
```
```output
r
w
?
```
In `teeter` the counts are t=2, e=3, r=1, so `r` is the first with one occurrence; in `swiss` it is `w`. A `HashMap` would give the right counts but not the right order, which is why the linked variant is used here.
:::

**Exercise 4.** Predict the output.

```java
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        TreeMap<Integer, String> grades = new TreeMap<>();
        grades.put(0, "F");
        grades.put(50, "D");
        grades.put(70, "C");
        grades.put(80, "B");
        grades.put(90, "A");
        for (int score : new int[] {95, 80, 79, 5, 100}) {
            System.out.println(score + " -> " + grades.floorEntry(score).getValue());
        }
    }
}
```

:::solution
It prints `95 -> A`, `80 -> B`, `79 -> C`, `5 -> F` and `100 -> A`. `floorEntry(score)` finds the entry with the greatest key less than or equal to the score, which is exactly "the band this score falls in". A series of `if` statements with the same thresholds would work, but the table is data you can change without touching the code.

```java
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        TreeMap<Integer, String> grades = new TreeMap<>();
        grades.put(0, "F");
        grades.put(50, "D");
        grades.put(70, "C");
        grades.put(80, "B");
        grades.put(90, "A");
        for (int score : new int[] {95, 80, 79, 5, 100}) {
            System.out.println(score + " -> " + grades.floorEntry(score).getValue());
        }
    }
}
```
```output
95 -> A
80 -> B
79 -> C
5 -> F
100 -> A
```
:::

**Exercise 5.** What does this print, and why? Then change one line so that both `"b"` and `"B"` are kept.

```java
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        Set<String> set = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        set.add("b");
        set.add("B");
        set.add("a");
        System.out.println(set);
        System.out.println(set.contains("A"));
    }
}
```

:::solution
It prints `[a, b]` and `true`. A `TreeSet` decides equality with its comparator, and the case-insensitive comparator says `"B"` equals `"b"` (compare result 0), so the second add is ignored. `contains("A")` is true for the same reason. To keep both, use the natural ordering (`new TreeSet<>()`), which treats `"B"` and `"b"` as different (and sorts upper case first).

```java
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        Set<String> set = new TreeSet<>();
        set.add("b");
        set.add("B");
        set.add("a");
        System.out.println(set);
        System.out.println(set.contains("A"));
    }
}
```
```output
[B, a, b]
false
```
:::

**Mini-challenge: an LRU cache class.** Write `LruCache<K, V>` using a `LinkedHashMap` in access order, with a constructor taking the capacity, `V get(K key)` (returns `null` if absent) and `void put(K key, V value)`, plus `toString()` listing the keys from least to most recently used. With capacity 2: put `a`, put `b`, get `a`, put `c`, then get `b` (it was evicted) and print the keys.

:::hint
Wrap the map as a field (composition) and make an anonymous subclass of `LinkedHashMap` that overrides `removeEldestEntry` using the capacity. `map.keySet().toString()` gives the keys in order.
:::

:::solution
```java
import java.util.LinkedHashMap;
import java.util.Map;

class LruCache<K, V> {
    private final Map<K, V> map;

    LruCache(int capacity) {
        this.map = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                return size() > capacity;
            }
        };
    }

    V get(K key) {
        return map.get(key);
    }

    void put(K key, V value) {
        map.put(key, value);
    }

    @Override
    public String toString() {
        return map.keySet().toString();
    }
}

public class Main {
    public static void main(String[] args) {
        LruCache<String, Integer> cache = new LruCache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.get("a");
        cache.put("c", 3);
        System.out.println(cache.get("b"));
        System.out.println(cache);
    }
}
```
```output
null
[a, c]
```
`b` was the least recently used when `c` arrived, so it was evicted; reading `a` had made it "recent". The `capacity` parameter is captured by the anonymous class, which is allowed because it is effectively final. The cache hides the `LinkedHashMap` (composition and encapsulation), exposing only `get` and `put`. This class is **not** thread-safe.
:::

## Quick quiz

**1.** Walk through what happens when you call `map.put(key, value)` on a `HashMap`.

:::answer
It computes the key's hash code and mixes the high bits in, picks the bucket `hash & (length - 1)`, searches that bucket for an entry whose key `equals` the given key, replaces the value if found, otherwise appends a new entry, and resizes (doubles the table) if the size now exceeds the load-factor threshold.
:::

**2.** What happens if two different keys have the same hash code?

:::answer
They go into the same bucket and are told apart by `equals`. Both remain retrievable; lookups in that bucket are just slower. With many collisions a bucket becomes a balanced tree (Java 8+).
:::

**3.** When would you choose `TreeMap` over `HashMap`?

:::answer
When you need the keys in sorted order or want range and nearest-key queries (`floorKey`, `headMap`, `subMap`). It costs O(log n) per operation instead of O(1) on average.
:::

**4.** How do you make a `LinkedHashMap` evict the least recently used entry?

:::answer
Create it in access-order mode (`new LinkedHashMap<>(16, 0.75f, true)`) and override `removeEldestEntry` to return `true` when the size exceeds the capacity.
:::

**5.** Why can `map.get(key)` returning `null` be ambiguous?

:::answer
If the map permits null values, `null` can mean either that the key is absent or that it is present and mapped to `null`. Use `containsKey` to distinguish, or avoid null values.
:::

## Interview corner

* How does `HashMap` work internally? (Mid, the most common Java interview question.) *Buckets, hash spreading, index, `equals`, load factor and resize, treeification at 8 and 64.*
* What happens with hash collisions? *Same bucket, `equals`, list then tree.*
* What are the `equals`/`hashCode` requirements for keys? *Consistency, immutability.*
* `HashMap` versus `Hashtable` versus `ConcurrentHashMap` versus `TreeMap` versus `LinkedHashMap`. (Common.) *Ordering, nulls, thread-safety, complexity.*
* What is the load factor? What is the default capacity? *0.75, 16; time-space trade-off.*
* Why is the capacity a power of two? *Fast index with a mask, and the cheap split on resize.*
* How is `HashSet` implemented? *Backed by a `HashMap` with a dummy value.*
* How would you implement an LRU cache in Java? (Very common.) *`LinkedHashMap` access order plus `removeEldestEntry`; or a map plus a doubly linked list.*
* `HashMap` versus `TreeMap` complexity and when to choose each. *O(1) versus O(log n), ordering and navigation.*
* Is `HashMap` thread-safe? What happens if multiple threads modify it? (Mid.) *No; lost updates, corrupted structure; use `ConcurrentHashMap`.*
* What is fail-fast in a map? *`modCount` and `ConcurrentModificationException`.*
* Solve two-sum or "first non-repeating character" efficiently. *A `HashMap` or `LinkedHashMap` pass.*

## Summary

* A **Set** holds unique elements; **HashSet** (unordered), **LinkedHashSet** (insertion order) and **TreeSet** (sorted, with navigation) trade ordering for speed.
* A **Map** associates unique keys with values; the same three families exist, plus `EnumMap` and the immutable `Map.of`.
* A `HashMap` is an array of buckets; the key's hash chooses the bucket, `equals` picks the entry, and the table doubles at 75 percent full. Equal keys must have equal hash codes. Long buckets become red-black trees.
* Iteration order of hash collections is **not specified**; use linked or tree variants when order matters.
* `TreeMap`/`TreeSet` use `compareTo` or a `Comparator` instead of `equals`, are O(log n), and reject null keys.
* `LinkedHashMap` in access order plus `removeEldestEntry` makes an LRU cache.
* Use `merge`, `computeIfAbsent`, `getOrDefault` and `entrySet` for concise, efficient map code.

Next: [Sorting: Comparable and Comparator](lesson:sorting-comparable-and-comparator).

## References

* [Java SE 25 API: `java.util.HashMap`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html) (capacity, load factor, treeification notes)
* [Java SE 25 API: `LinkedHashMap`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/LinkedHashMap.html), [`TreeMap`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/TreeMap.html), [`TreeSet`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/TreeSet.html), [`NavigableMap`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/NavigableMap.html)
* [Java SE 25 API: `Map` (`merge`, `compute*`, `of`, `copyOf`)](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Map.html)
* [Oracle Java tutorial: The Set and Map interfaces](https://docs.oracle.com/javase/tutorial/collections/interfaces/index.html)
* [Java Collections Framework overview (Java SE 25)](https://docs.oracle.com/en/java/javase/25/core/java-collections-framework.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 11, 13 and 64 (book)
