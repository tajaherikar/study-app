---
title: The Collections Framework and Lists
description: Learn how the Java Collections Framework is organised, how ArrayList and LinkedList really work, how iterators, views and fail-fast checks behave, and how to pick and use the right list.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 27
---

## Why this matters

Almost every program stores groups of things, and the choice of collection decides whether it is fast or slow, whether it is correct or has subtle bugs, and whether the code reads clearly. You have used `List` and `ArrayList` since the early lessons. Now you will look inside: what the framework's interfaces promise, how an `ArrayList` grows, why a `LinkedList` is rarely the right answer, why removing items in a loop throws `ConcurrentModificationException`, and what a "view" is. These are very frequent interview questions, and the answers are what make everyday code both correct and efficient.

## Prerequisites

* [Arrays and Collections](lesson:arrays-and-collections): basic `List`, `Set` and `Map` usage.
* [Generics](lesson:generics): the collections are generic classes (`List<E>`).
* [Exceptions](lesson:exceptions): `ConcurrentModificationException`, `UnsupportedOperationException`, `IndexOutOfBoundsException`.
* [The Object Class](lesson:object-class): `equals` is what `contains`, `indexOf` and `remove(Object)` use.

## Concept: The framework in one picture

The **Java Collections Framework** is a set of interfaces, implementations and algorithms in `java.util`. Learn the interfaces first; they say what you can do, and the classes say how fast.

```text
Iterable<E>
  └── Collection<E>
        ├── List<E>     ordered, indexed, duplicates allowed    ArrayList, LinkedList, (Vector, Stack: legacy)
        ├── Set<E>      no duplicates                           HashSet, LinkedHashSet, TreeSet
        └── Queue<E>    holds items for processing              ArrayDeque, PriorityQueue, LinkedList
              └── Deque<E>   double-ended queue                 ArrayDeque, LinkedList

Map<K,V>  (not a Collection)    key to value                    HashMap, LinkedHashMap, TreeMap
```

`Map` is separate because it holds pairs, not single elements. Code should declare variables with the **interface** type (`List<String> names = new ArrayList<>();`) so the implementation can be changed in one place.

## Concept: What `Collection` and `List` promise

`Collection<E>` gives you `add`, `remove(Object)`, `contains`, `size`, `isEmpty`, `clear`, `addAll`, `removeAll`, `retainAll`, `removeIf` and iteration. Methods such as `contains` and `remove(Object)` use **`equals`**, so your element class needs a correct `equals` (and `hashCode` for hash-based collections).

`List<E>` adds a **position**: `get(i)`, `set(i, x)`, `add(i, x)`, `remove(i)`, `indexOf`, `subList`, and `sort`. Indexes start at 0. A list keeps insertion order and allows duplicates and `null`s (most implementations).

## Concept: ArrayList

An `ArrayList` stores its elements in a plain array that is **bigger than needed**. `size()` counts the used slots and the **capacity** is the array length. When the array is full, `add` allocates a larger array (about **1.5 times** the old size) and copies everything across.

| Operation | Cost | Why |
|---|---|---|
| `get(i)`, `set(i, x)` | O(1) | array index |
| `add(x)` at the end | amortised O(1) | usually one store; a copy now and then |
| `add(i, x)`, `remove(i)` in the middle | O(n) | later elements must shift |
| `contains(x)`, `indexOf(x)` | O(n) | scan with `equals` |

"Amortised" means the occasional expensive copy is spread over many cheap adds, so n adds cost O(n) in total.

## Concept: LinkedList

A `LinkedList` is a chain of node objects, each holding an element and links to the previous and next node. It also implements `Deque`. Insertion and removal *at a position you already hold* is O(1) (relink two nodes), but finding that position by index is O(n), because the list must be walked from the nearer end. Each element costs a separate node object (about 24 to 40 bytes of overhead), and the nodes are scattered in memory, which is slow for the CPU cache.

In practice, an `ArrayList` is faster than a `LinkedList` for almost everything, including most inserts in the middle at realistic sizes, because shifting a contiguous array is very fast. Use `ArrayDeque` when you need a queue or a stack (next lesson), and `LinkedList` almost never.

## Concept: Iterators, fail-fast behaviour and views

Every `Iterable` provides an `Iterator<E>` with `hasNext()`, `next()` and `remove()`. The for-each loop is shorthand for an iterator. Most collections are **fail-fast**: they count their structural modifications (`modCount`), and an iterator that sees the list changed by anything other than itself throws `ConcurrentModificationException` (CME). The check is a best effort to expose bugs, not a guarantee, and it has nothing to do with threads: the classic cause is removing inside a for-each in a single thread.

A **view** is a collection that shares its data with another: `list.subList(from, to)`, `Arrays.asList(array)` and `Collections.unmodifiableList(list)` do not copy. Changes through (or to) the original show through the view.

## Code examples

### remove(int) versus remove(Object)

```java title="Two overloads of remove"
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>(List.of(10, 20, 30, 40));

        numbers.remove(1);                          // remove(int index): removes the element at index 1
        System.out.println(numbers);

        numbers.remove(Integer.valueOf(40));        // remove(Object): removes the element equal to 40
        System.out.println(numbers);
    }
}
```
```output
[10, 30, 40]
[10, 30]
```
> For a List<Integer>, remove(1) means "index 1", not "the value 1", because an int argument matches the index overload exactly. To remove by value you must pass an Integer object. This trap is a favourite interview question.

### Views: asList, subList and unmodifiable lists

```java title="Views share data"
import java.util.ArrayList;
import java.util.Arrays;
import java.util.ConcurrentModificationException;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        String[] array = {"b", "a", "c"};
        List<String> view = Arrays.asList(array);
        view.set(0, "z");
        System.out.println(Arrays.toString(array));
        try {
            view.add("x");
        } catch (UnsupportedOperationException e) {
            System.out.println("asList is fixed-size");
        }

        List<Integer> base = new ArrayList<>(List.of(1, 2, 3, 4, 5));
        List<Integer> middle = base.subList(1, 4);
        middle.set(0, 99);
        System.out.println(base);
        middle.clear();
        System.out.println(base);

        List<Integer> other = new ArrayList<>(List.of(1, 2, 3));
        List<Integer> part = other.subList(0, 2);
        other.add(4);                                   // structural change of the parent
        try {
            part.size();
        } catch (ConcurrentModificationException e) {
            System.out.println("sublist invalidated");
        }
    }
}
```
```output
[z, a, c]
asList is fixed-size
[1, 99, 3, 4, 5]
[1, 5]
sublist invalidated
```
> Arrays.asList wraps the array: writing to the list writes to the array, and adding or removing is impossible because the array cannot grow. subList is a window on the parent, so clearing it deletes that range from the parent (a neat way to remove a range). If the parent changes size, the window is invalid. Copy with new ArrayList<>(...) when you want independence.

### Removing while iterating

```java title="The safe ways to remove"
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> broken = new ArrayList<>(List.of(1, 2, 3, 4));
        try {
            for (Integer n : broken) {
                if (n == 2) {
                    broken.remove(n);               // structural change inside the loop
                }
            }
        } catch (java.util.ConcurrentModificationException e) {
            System.out.println("ConcurrentModificationException");
        }

        List<Integer> numbers = new ArrayList<>(List.of(1, 2, 3, 4, 5, 6));
        for (Iterator<Integer> it = numbers.iterator(); it.hasNext(); ) {
            if (it.next() % 2 == 0) {
                it.remove();                         // the iterator's own remove is allowed
            }
        }
        System.out.println(numbers);

        numbers.removeIf(n -> n > 3);                // the shortest way (a lambda)
        System.out.println(numbers);
    }
}
```
```output
ConcurrentModificationException
[1, 3, 5]
[1, 3]
```
> Removing 2 inside the for-each leaves the list's modification count out of step with the iterator, and the next call to next() throws. Use the iterator's remove, or removeIf (the argument is a lambda: a short function written n -> condition, covered in a later lesson). Note the oddity that removing the second-to-last element in a loop does not throw; the check is best effort.

### ListIterator

```java title="Walking and changing in both directions"
import java.util.ArrayList;
import java.util.List;
import java.util.ListIterator;

public class Main {
    public static void main(String[] args) {
        List<String> words = new ArrayList<>(List.of("a", "b", "c"));
        ListIterator<String> it = words.listIterator();
        while (it.hasNext()) {
            String word = it.next();
            it.set(word.toUpperCase());
            if (word.equals("b")) {
                it.add("b2");                        // inserted after the current element
            }
        }
        System.out.println(words);

        StringBuilder backwards = new StringBuilder();
        while (it.hasPrevious()) {
            backwards.append(it.previous());
        }
        System.out.println(backwards);
    }
}
```
```output
[A, B, b2, C]
Cb2BA
```
> A ListIterator can move in both directions and may set, add and remove at its current position, all without breaking the fail-fast check.

### How ArrayList grows

```java title="A miniature ArrayList"
import java.util.Arrays;

class IntList {
    private int[] data = new int[2];
    private int size = 0;

    void add(int value) {
        if (size == data.length) {
            int newCapacity = data.length + Math.max(1, data.length >> 1);   // grow by about 50 percent
            System.out.println("grew " + data.length + " -> " + newCapacity);
            data = Arrays.copyOf(data, newCapacity);                         // allocate and copy
        }
        data[size++] = value;
    }

    int size() {
        return size;
    }

    int capacity() {
        return data.length;
    }
}

public class Main {
    public static void main(String[] args) {
        IntList list = new IntList();
        for (int i = 1; i <= 10; i++) {
            list.add(i);
        }
        System.out.println("size " + list.size() + ", capacity " + list.capacity());
    }
}
```
```output
grew 2 -> 3
grew 3 -> 4
grew 4 -> 6
grew 6 -> 9
grew 9 -> 13
size 10, capacity 13
```
> This is the idea behind ArrayList (the real one starts with capacity 10 and grows by oldCapacity + oldCapacity / 2, the same formula). Because the capacity grows geometrically, the number of copies is small and adding n items costs O(n) overall. If you know the size in advance, new ArrayList<>(expectedSize) avoids the intermediate copies.

### Choosing list implementations in code

```java title="Interfaces on the left, implementations on the right"
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("Cy", "Al", "Bo"));
        Collections.sort(names);
        System.out.println(names);

        Collections.reverse(names);
        System.out.println(names);

        Collections.swap(names, 0, 2);
        System.out.println(names);

        System.out.println(Collections.max(List.of(3, 9, 2)) + " " + Collections.frequency(List.of(1, 2, 1, 1), 1));
        System.out.println(Collections.nCopies(3, "ab"));

        List<String> readOnly = Collections.unmodifiableList(names);
        try {
            readOnly.add("x");
        } catch (UnsupportedOperationException e) {
            System.out.println("read-only view");
        }

        List<Integer> linked = new LinkedList<>(List.of(1, 2, 3));
        linked.add(1, 9);                                  // same List interface, different engine
        System.out.println(linked);
    }
}
```
```output
[Al, Bo, Cy]
[Cy, Bo, Al]
[Al, Bo, Cy]
9 3
[ab, ab, ab]
read-only view
[1, 9, 2, 3]
```
> The Collections class holds algorithms (sort, reverse, swap, max, frequency, binarySearch, ...) and wrappers that work with any list. Because both lists are used through the List interface, swapping new ArrayList for new LinkedList changes nothing else in the code.

## Common mistakes and gotchas

**Modifying a collection while iterating over it.** `for (x : list) list.remove(x)` throws `ConcurrentModificationException` (or silently skips elements). Use `Iterator.remove`, `removeIf`, or build a new list.

**`remove(int)` versus `remove(Object)` on `List<Integer>`.** An `int` argument is an index. Use `Integer.valueOf(n)` or `(Integer) n` to remove by value.

**Assuming `Arrays.asList` is a normal list.** It cannot grow or shrink, and it writes through to the array. Wrap it in `new ArrayList<>(...)` to get an independent, growable list. Beware too that `Arrays.asList(intArray)` for a primitive array gives a `List<int[]>` with one element.

**Assuming `List.of` can be modified or contains `null`.** It is immutable and rejects `null`.

**Using `LinkedList` "because inserts are O(1)".** Reaching the position costs O(n), and the memory and cache behaviour are poor. Measure before choosing it.

**Calling `get(i)` in a loop on a `LinkedList`.** That makes the loop O(n squared). Use for-each, which uses the iterator.

**Using `contains` on a big `ArrayList` repeatedly.** Each call is O(n). If you check membership often, use a `HashSet`.

**Forgetting that `contains`, `indexOf` and `remove(Object)` use `equals`.** A class without `equals` is compared by identity.

**Keeping a `subList` after changing the parent.** It throws `ConcurrentModificationException` when used.

**Returning an internal list from a method.** Callers can change it; return a copy or an unmodifiable list (see the encapsulation lesson).

**Using the legacy classes `Vector`, `Stack` and `Hashtable`.** They synchronise every method, are slower, and `Stack` extends `Vector` (so it exposes `get(i)` and `add(i, x)`, breaking stack discipline). Use `ArrayList`, `ArrayDeque` and `HashMap`.

**Not pre-sizing a big list.** Many intermediate copies; give an expected capacity if you know it.

**Sorting with `list.sort(null)` on non-comparable elements** throws `ClassCastException`. Elements must implement `Comparable` or you must pass a `Comparator` (next lessons).

## Under the hood

**`ArrayList` in the JDK.** Its fields are `Object[] elementData`, `int size` and a `modCount` inherited from `AbstractList`. The default constructor starts with a shared empty array and allocates 10 slots on the first add. Growth computes `newCapacity = oldCapacity + max(minGrowth, oldCapacity >> 1)` and calls `Arrays.copyOf`, which uses a fast native array copy. `remove(i)` uses `System.arraycopy` to shift later elements left and sets the vacated slot to `null` so the removed object can be garbage collected. `trimToSize()` releases the spare capacity.

**`LinkedList` in the JDK.** It holds `first` and `last` references to `Node<E>` objects, each with `item`, `next` and `prev`. `get(i)` walks from the closer end. `add` at the end and `removeFirst` are O(1).

```text
ArrayList:   [ 7 | 3 | 9 | _ | _ | _ ]   one array, contiguous, size=3, capacity=6
LinkedList:  null <- [7] <-> [3] <-> [9] -> null    three node objects scattered on the heap
```

**Why arrays win on modern hardware.** CPUs read memory in cache lines (typically 64 bytes) and prefetch ahead on sequential access. Iterating a contiguous array touches few lines and the prefetcher helps; chasing node pointers misses the cache on nearly every step. That constant factor often outweighs the better big-O of linked insertion until lists are very large and the operations very specifically at the ends.

**How the iterator detects changes.** `ArrayList.Itr` remembers `expectedModCount = modCount` when created. `next()` and `remove()` call `checkForComodification()`, which throws if `modCount != expectedModCount`. `Itr.remove()` updates `expectedModCount` after its own change. Because the loop test `hasNext()` is simply `cursor != size`, removing the second-to-last element makes the loop stop before it ever calls `next()`, which is why the failure is not guaranteed.

**Views are small wrapper objects.** `Arrays.asList` returns `Arrays$ArrayList`, a tiny class over the array; `unmodifiableList` returns a wrapper that forwards reads and throws on writes; `subList` keeps the parent, an offset and a size, and checks the parent's `modCount`.

**`List.of` and friends.** The immutable lists created by `List.of(...)` and `List.copyOf(...)` are special private classes backed by an array (one or two elements have dedicated fields), which are compact and reject `null`.

**Generic arrays inside.** `elementData` is an `Object[]`, not `E[]`, because of type erasure; the class casts on read (`(E) elementData[i]`), a safe use of an unchecked cast, since only `E` instances are ever stored.

## Best practices

* Declare variables, parameters and return types with the **interface** (`List`, `Collection`), and choose the class at creation.
* Default to **`ArrayList`**. Use `ArrayDeque` for queues and stacks. Rarely use `LinkedList`.
* Give an initial capacity when you know the size.
* Use **`removeIf`** or an **iterator** to delete during traversal; otherwise build a new list.
* Use **immutable** lists (`List.of`, `List.copyOf`, `stream.toList()`) for fixed data and for returning from methods.
* Prefer the for-each loop to index loops unless you need the index.
* Use a **`Set`** instead of a `List` when you test membership often or need uniqueness.
* Make sure element classes implement `equals` (and `hashCode`) properly.
* Avoid `Vector`, `Stack` and `Hashtable` in new code.
* Pass `Collection<? extends T>` or `Iterable<? extends T>` when a method only needs to read.
* Copy defensively when storing or returning mutable collections.

## Practice

**Exercise 1.** Predict the output.

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> list = new ArrayList<>(List.of(5, 6, 7, 8));
        list.remove(1);
        list.remove(Integer.valueOf(8));
        System.out.println(list);
        System.out.println(list.indexOf(7));
        System.out.println(list.contains(6));
    }
}
```

:::solution
It prints `[5, 7]`, `1` and `false`. `remove(1)` removes the element at index 1 (the 6), giving `[5, 7, 8]`. `remove(Integer.valueOf(8))` removes the value 8. The 7 is now at index 1, and 6 is gone.

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> list = new ArrayList<>(List.of(5, 6, 7, 8));
        list.remove(1);
        list.remove(Integer.valueOf(8));
        System.out.println(list);
        System.out.println(list.indexOf(7));
        System.out.println(list.contains(6));
    }
}
```
```output
[5, 7]
1
false
```
:::

**Exercise 2.** Predict the output and say which operations would throw.

```java
import java.util.Arrays;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Integer[] data = {3, 1, 2};
        List<Integer> view = Arrays.asList(data);
        view.set(0, 30);
        data[1] = 10;
        System.out.println(view);
        java.util.Collections.sort(view);
        System.out.println(Arrays.toString(data));
    }
}
```

:::solution
It prints `[30, 10, 2]` and then `[2, 10, 30]`. The list and the array share the same storage, so each write is visible through the other. Sorting is allowed because it only replaces elements (it does not change the size), and it sorts the underlying array. `view.add(...)` or `view.remove(...)` would throw `UnsupportedOperationException`.

```java
import java.util.Arrays;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Integer[] data = {3, 1, 2};
        List<Integer> view = Arrays.asList(data);
        view.set(0, 30);
        data[1] = 10;
        System.out.println(view);
        java.util.Collections.sort(view);
        System.out.println(Arrays.toString(data));
    }
}
```
```output
[30, 10, 2]
[2, 10, 30]
```
:::

**Exercise 3.** Remove all negative numbers from `[4, -1, 7, -3, 0, -8, 2]` in place, using an iterator, and print the result.

:::solution
```java
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>(List.of(4, -1, 7, -3, 0, -8, 2));
        Iterator<Integer> it = numbers.iterator();
        while (it.hasNext()) {
            if (it.next() < 0) {
                it.remove();
            }
        }
        System.out.println(numbers);
    }
}
```
```output
[4, 7, 0, 2]
```
`removeIf(n -> n < 0)` does the same in one line. The loop with `numbers.remove(...)` inside a for-each would throw `ConcurrentModificationException` or skip elements.
:::

**Exercise 4.** Predict the output (views and a range delete).

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> letters = new ArrayList<>(List.of("a", "b", "c", "d", "e", "f"));
        letters.subList(1, 3).clear();
        System.out.println(letters);
        List<String> head = letters.subList(0, 2);
        head.set(1, "X");
        System.out.println(letters);
        System.out.println(head.size());
    }
}
```

:::solution
It prints `[a, d, e, f]`, `[a, X, e, f]` and `2`. `subList(1, 3)` is the window `[b, c]`, and clearing it deletes those two from the parent. `head` is a window on the first two elements; setting its second element writes through to `letters`.

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> letters = new ArrayList<>(List.of("a", "b", "c", "d", "e", "f"));
        letters.subList(1, 3).clear();
        System.out.println(letters);
        List<String> head = letters.subList(0, 2);
        head.set(1, "X");
        System.out.println(letters);
        System.out.println(head.size());
    }
}
```
```output
[a, d, e, f]
[a, X, e, f]
2
```
:::

**Exercise 5.** Write `static <T> List<T> dedupe(List<T> items)` that returns a new list without duplicates, keeping the first occurrence of each element in the original order. Test with `[3, 1, 3, 2, 1]` and with `["b", "a", "b"]`.

:::hint
A `LinkedHashSet` removes duplicates and remembers insertion order: `new ArrayList<>(new LinkedHashSet<>(items))`.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

public class Main {
    static <T> List<T> dedupe(List<T> items) {
        return new ArrayList<>(new LinkedHashSet<>(items));
    }

    public static void main(String[] args) {
        System.out.println(dedupe(List.of(3, 1, 3, 2, 1)));
        System.out.println(dedupe(List.of("b", "a", "b")));
    }
}
```
```output
[3, 1, 2]
[b, a]
```
A plain `HashSet` would also remove duplicates but would not keep the order. Because the set uses `equals` and `hashCode`, this works for any element class that implements both correctly.
:::

**Mini-challenge: the last N.** Write a class `Recent` with a constructor `Recent(int capacity)`, a method `add(String item)` that keeps only the latest `capacity` items (dropping the oldest), and `List<String> items()` returning an unmodifiable snapshot from oldest to newest. If the same item is added again, move it to the newest position instead of keeping a duplicate. Add `a`, `b`, `c`, `a`, `d`, `e` with capacity 3 and print `items()` after each add.

:::hint
Keep an `ArrayList<String>`. On `add`: `items.remove(item)` (by value), `items.add(item)`, and if `size() > capacity` then `items.remove(0)`. Return `List.copyOf(items)` from `items()`.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.List;

class Recent {
    private final int capacity;
    private final List<String> items = new ArrayList<>();

    Recent(int capacity) {
        if (capacity < 1) {
            throw new IllegalArgumentException("capacity must be at least 1");
        }
        this.capacity = capacity;
    }

    void add(String item) {
        items.remove(item);                  // remove(Object): drop an earlier occurrence
        items.add(item);
        if (items.size() > capacity) {
            items.remove(0);                 // remove(int): drop the oldest
        }
    }

    List<String> items() {
        return List.copyOf(items);
    }
}

public class Main {
    public static void main(String[] args) {
        Recent recent = new Recent(3);
        for (String item : new String[] {"a", "b", "c", "a", "d", "e"}) {
            recent.add(item);
            System.out.println(recent.items());
        }
    }
}
```
```output
[a]
[a, b]
[a, b, c]
[b, c, a]
[c, a, d]
[a, d, e]
```
Both overloads of `remove` are used: by value to move a repeated item, and by index to drop the oldest. For very large capacities `remove(0)` shifts the whole array each time, and a `LinkedHashSet` (which keeps order and removes in O(1)) would be a better fit.
:::

## Quick quiz

**1.** Why is `ArrayList.add` described as "amortised O(1)"?

:::answer
Most adds store into spare capacity in O(1). Occasionally the array is full and must be reallocated and copied (O(n)), but because the capacity grows geometrically these copies are rare, so the average cost per add over many adds is constant.
:::

**2.** What does `list.remove(2)` do on a `List<Integer>`? How do you remove the value 2?

:::answer
It removes the element at index 2, because an `int` argument selects `remove(int index)`. To remove the value 2, call `list.remove(Integer.valueOf(2))`.
:::

**3.** Why does removing inside a for-each loop throw `ConcurrentModificationException`?

:::answer
The loop uses an iterator that remembers the list's modification count. A change made through the list itself changes the count, and the iterator detects the mismatch on its next call. Use the iterator's own `remove`, or `removeIf`.
:::

**4.** What is special about `Arrays.asList(array)`?

:::answer
It returns a fixed-size list view backed by the array: you can read and `set`, writes go through to the array, but `add` and `remove` throw `UnsupportedOperationException`.
:::

**5.** Why is `ArrayList` usually faster than `LinkedList` even for inserts?

:::answer
Array elements are contiguous, so shifting and scanning are cache-friendly and use fast native copies, while a linked list needs a separate node per element and pointer chasing, and still has to walk to the insertion point. The O(1) relinking advantage rarely compensates.
:::

## Interview corner

* Explain the Java Collections Framework hierarchy. (Fresher to mid, extremely common.) *`Collection`, `List`, `Set`, `Queue`, `Map` (separate); common implementations.*
* `ArrayList` versus `LinkedList`: differences and when to use each. (Extremely common.) *Array versus nodes, complexity table, cache behaviour, `Deque`; "almost always `ArrayList`".*
* How does `ArrayList` grow? What is its default capacity? *1.5x, 10 on first add, `Arrays.copyOf`.*
* What is fail-fast? What is `ConcurrentModificationException` and how do you avoid it? *`modCount`; iterator `remove`, `removeIf`; not only a thread issue.*
* `Iterator` versus `ListIterator`. *Bidirectional, add/set.*
* What does `Arrays.asList` return? How does it differ from `List.of` and `new ArrayList<>(...)`? *Fixed-size view; immutable no nulls; independent copy.*
* What is a view? Give examples. *`subList`, `asList`, `unmodifiableList`, `keySet`.*
* `remove(int)` versus `remove(Object)` for `List<Integer>`. *Overload resolution.*
* Why avoid `Vector` and `Stack`? *Synchronisation overhead, `Stack` exposes list methods; use `ArrayDeque`.*
* How would you make a list thread-safe? *`Collections.synchronizedList`, `CopyOnWriteArrayList`, or better design; concurrency lessons.* (Mid to senior.)
* What is the time complexity of `get`, `add`, `contains`, `remove` on `ArrayList` and `LinkedList`? *The table.*

## Summary

* The Collections Framework is built around interfaces: `Collection` with `List`, `Set`, `Queue` and `Deque`, and the separate `Map`. Program to the interface.
* `ArrayList` is an array that grows by about 1.5 times: O(1) indexing, amortised O(1) append, O(n) insert, remove-in-the-middle and search.
* `LinkedList` is a chain of nodes: O(1) at the ends, O(n) by index, with high memory overhead. Prefer `ArrayList` (and `ArrayDeque` for queues).
* Iterators are fail-fast: structural changes during iteration throw `ConcurrentModificationException`. Remove with the iterator or `removeIf`.
* `subList`, `Arrays.asList` and `unmodifiableList` are views that share storage; `List.of` and `copyOf` are immutable.
* `contains`, `indexOf` and `remove(Object)` use `equals`. Beware `remove(int)` versus `remove(Object)` on `List<Integer>`.

Next: [Sets and Maps in Depth](lesson:sets-and-maps-in-depth).

## References

* [Oracle Java tutorial: Collections](https://docs.oracle.com/javase/tutorial/collections/index.html)
* [Java SE 25 API: `java.util.List`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/List.html), [`ArrayList`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ArrayList.html), [`LinkedList`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/LinkedList.html)
* [Java SE 25 API: `java.util.Collections`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collections.html) and [`Arrays`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Arrays.html)
* [Java Collections Framework overview (Java SE 25)](https://docs.oracle.com/en/java/javase/25/core/java-collections-framework.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 52 and 64 (book)
