---
title: Queues, Deques and Priority Queues
description: Use Queue, Deque, ArrayDeque and PriorityQueue for first-in-first-out, stack and priority-ordered processing, understand the two method families, the binary heap inside, and how to choose the right collection.
difficulty: INTERMEDIATE
estimatedTime: 80
order: 30
---

## Why this matters

Lists, sets and maps store data. **Queues** and **stacks** manage the *order of work*: print jobs wait in line, a browser's back button pops the last page, an undo feature pops the last action, a breadth-first search visits nearer nodes first, and a scheduler always runs the most urgent task next. Java has one interface family for all of these (`Queue`, `Deque`) and one very handy implementation for most of them (`ArrayDeque`), plus `PriorityQueue` for "most important first". Getting them right also avoids the legacy `Stack` class and the surprising iteration order of a priority queue, both common interview traps. The lesson ends with a guide to choosing among all the collections you now know.

## Prerequisites

* [The Collections Framework and Lists](lesson:collections-framework-and-lists): interfaces, `LinkedList`, fail-fast.
* [Sorting with Comparable and Comparator](lesson:sorting-comparable-and-comparator): `PriorityQueue` orders its elements by comparison.
* [Sets and Maps in Depth](lesson:sets-and-maps-in-depth): used in the breadth-first search example.
* [Exceptions](lesson:exceptions): the two failure styles of queue methods.

## Concept: Queue: first in, first out

A **queue** holds elements waiting to be processed. You add at the **tail** and remove from the **head**, so the element that has waited longest is served first (FIFO). `java.util.Queue<E>` extends `Collection<E>` with two families of methods for each operation, differing in how they report failure:

| Operation | Throws an exception | Returns a special value |
|---|---|---|
| Insert | `add(e)` | `offer(e)` (returns `false` if full) |
| Remove the head | `remove()` | `poll()` (returns `null` if empty) |
| Look at the head | `element()` | `peek()` (returns `null` if empty) |

Use the "special value" family when emptiness is a normal situation (a worker polling for jobs); use the exception family when emptiness would be a bug. Because `poll()` and `peek()` return `null` for "empty", most queues refuse to store `null` elements.

## Concept: Deque: a double-ended queue

A `Deque<E>` ("deck") lets you add, remove and inspect at **both ends**: `addFirst`, `addLast`, `offerFirst`, `offerLast`, `removeFirst`, `removeLast`, `pollFirst`, `pollLast`, `peekFirst`, `peekLast`. It extends `Queue`, and also provides the **stack** operations `push` (adds at the front), `pop` (removes from the front) and `peek`. A stack is last-in-first-out (LIFO): the most recently pushed item comes out first.

So one interface covers three jobs:

| Use | Methods |
|---|---|
| Queue (FIFO) | `offer`/`add` at the tail, `poll`/`remove` at the head |
| Stack (LIFO) | `push`, `pop`, `peek` |
| Double-ended | any of the `...First` and `...Last` methods |

## Concept: ArrayDeque and LinkedList

`ArrayDeque` implements `Deque` with a **resizable circular array**, and is the standard choice: all end operations are amortised O(1), it uses little memory and it is cache-friendly. It does not allow `null`. `LinkedList` also implements `Deque` (and allows `null`), but uses node objects and is slower. The legacy `Stack` class extends `Vector`, synchronises every call and exposes list methods such as `get(i)` that break the stack discipline; do not use it.

## Concept: PriorityQueue: most important first

A `PriorityQueue<E>` always hands out the **smallest** element first according to the natural order or a `Comparator` (the head is the *least* element, so for "largest first" pass a reversed comparator). It is not FIFO: insertion order does not matter, only priority. It is implemented as a **binary heap**, so `offer` and `poll` cost O(log n), `peek` is O(1), and checking membership or removing an arbitrary element is O(n).

The iterator and `toString()` of a priority queue show the **internal heap array**, which is only *partly* ordered. Only `poll()` (repeatedly) produces the elements in priority order.

## Code examples

### A queue in action

```java title="FIFO with ArrayDeque"
import java.util.ArrayDeque;
import java.util.NoSuchElementException;
import java.util.Queue;

public class Main {
    public static void main(String[] args) {
        Queue<Integer> queue = new ArrayDeque<>();
        queue.offer(1);
        queue.add(2);
        queue.offer(3);
        System.out.println(queue + " head=" + queue.peek());
        System.out.println(queue.poll() + " " + queue.remove());
        System.out.println(queue);

        Queue<Integer> empty = new ArrayDeque<>();
        System.out.println(empty.poll() + " " + empty.peek());
        try {
            empty.remove();
        } catch (NoSuchElementException e) {
            System.out.println("remove() on an empty queue throws");
        }
        try {
            empty.element();
        } catch (NoSuchElementException e) {
            System.out.println("element() on an empty queue throws");
        }
    }
}
```
```output
[1, 2, 3] head=1
1 2
[3]
null null
remove() on an empty queue throws
element() on an empty queue throws
```
> The head is the element that arrived first. poll and remove both take it; they differ only when the queue is empty, where poll returns null and remove throws. Declaring the variable as Queue shows that this code only needs queue behaviour.

### A stack in action

```java title="LIFO with Deque"
import java.util.ArrayDeque;
import java.util.Deque;

public class Main {
    public static void main(String[] args) {
        Deque<String> stack = new ArrayDeque<>();
        stack.push("a");
        stack.push("b");
        stack.push("c");
        System.out.println(stack + " top=" + stack.peek());
        System.out.println(stack.pop());
        System.out.println(stack);
    }
}
```
```output
[c, b, a] top=c
c
[b, a]
```
> push adds at the front, so the most recent element is first in the printed list and is the one pop returns. Use ArrayDeque for stacks. The old java.util.Stack prints its bottom first and drags in all of Vector's methods.

### Working at both ends

```java title="Deque methods"
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Deque<Integer> deque = new ArrayDeque<>();
        deque.addFirst(2);
        deque.addFirst(1);
        deque.addLast(3);
        deque.offerLast(4);
        System.out.println(deque);
        System.out.println(deque.peekFirst() + " " + deque.peekLast());
        System.out.println(deque.pollFirst() + " " + deque.pollLast());
        System.out.println(deque);

        Deque<Integer> ring = new ArrayDeque<>(List.of(1, 2, 3, 4, 5));
        ring.addLast(ring.removeFirst());           // rotate left by one
        ring.addLast(ring.removeFirst());
        System.out.println(ring);

        try {
            deque.add(null);
        } catch (NullPointerException e) {
            System.out.println("ArrayDeque rejects null");
        }
    }
}
```
```output
[1, 2, 3, 4]
1 4
1 4
[2, 3]
[3, 4, 5, 1, 2]
ArrayDeque rejects null
```
> Both ends work in constant time. Moving the head to the tail rotates the deque, which is handy for round-robin scheduling. Null is rejected because null is the "empty" answer of poll and peek.

### PriorityQueue: smallest first

```java title="Priority order, not insertion order"
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;

public class Main {
    public static void main(String[] args) {
        PriorityQueue<Integer> queue = new PriorityQueue<>();
        for (int n : new int[] {5, 1, 4, 2, 3}) {
            queue.add(n);
        }
        System.out.println(queue + " head=" + queue.peek());

        StringBuilder order = new StringBuilder();
        while (!queue.isEmpty()) {
            order.append(queue.poll()).append(' ');
        }
        System.out.println(order.toString().trim());

        PriorityQueue<Integer> largestFirst = new PriorityQueue<>(Comparator.reverseOrder());
        largestFirst.addAll(List.of(5, 1, 4, 2, 3));
        System.out.println(largestFirst.poll() + " " + largestFirst.poll());
    }
}
```
```output
[1, 2, 4, 5, 3] head=1
1 2 3 4 5
5 4
```
> The head is always the smallest element, but the printed form [1, 2, 4, 5, 3] is the heap array, not sorted order: only repeated poll gives sorted output. For a max-priority queue, supply a reversed comparator.

### Priorities with objects

```java title="A task scheduler"
import java.util.Comparator;
import java.util.PriorityQueue;

record Task(String name, int priority) { }

public class Main {
    public static void main(String[] args) {
        PriorityQueue<Task> tasks = new PriorityQueue<>(
                Comparator.comparingInt(Task::priority).thenComparing(Task::name));

        tasks.add(new Task("write", 2));
        tasks.add(new Task("test", 1));
        tasks.add(new Task("deploy", 3));
        tasks.add(new Task("lint", 1));

        while (!tasks.isEmpty()) {
            Task next = tasks.poll();
            System.out.println(next.priority() + " " + next.name());
        }
    }
}
```
```output
1 lint
1 test
2 write
3 deploy
```
> A lower number means more urgent, and ties are broken by name. A PriorityQueue is not stable: without the thenComparing tie-breaker, tasks of equal priority would come out in an unspecified order. If elements are not Comparable and no comparator is given, the first add throws ClassCastException.

### Top K with a bounded heap

```java title="The K largest numbers"
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.PriorityQueue;

public class Main {
    static List<Integer> topK(int[] numbers, int k) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();      // a min-heap holding the best k so far
        for (int n : numbers) {
            heap.add(n);
            if (heap.size() > k) {
                heap.poll();                                       // drop the smallest of the k+1
            }
        }
        List<Integer> result = new ArrayList<>(heap);
        result.sort(Collections.reverseOrder());
        return result;
    }

    public static void main(String[] args) {
        System.out.println(topK(new int[] {7, 2, 9, 4, 11, 5, 8}, 3));
    }
}
```
```output
[11, 9, 8]
```
> Sorting everything costs O(n log n). Keeping a min-heap of size k costs O(n log k) and only O(k) memory, and it works on a stream of data that never fits in memory. The trick is that the smallest of the k best candidates is the one to throw away.

### Breadth-first search with a queue

```java title="Visiting nearer nodes first"
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class Main {
    public static void main(String[] args) {
        Map<String, List<String>> graph = Map.of(
                "A", List.of("B", "C"),
                "B", List.of("D"),
                "C", List.of("D", "E"),
                "D", List.of("F"),
                "E", List.of("F"),
                "F", List.of());

        Deque<String> toVisit = new ArrayDeque<>();
        Set<String> visited = new LinkedHashSet<>();
        toVisit.add("A");
        visited.add("A");

        while (!toVisit.isEmpty()) {
            String node = toVisit.poll();
            for (String next : graph.get(node)) {
                if (visited.add(next)) {              // add returns false if already seen
                    toVisit.add(next);
                }
            }
        }
        System.out.println(visited);
    }
}
```
```output
[A, B, C, D, E, F]
```
> A queue makes the search go level by level: all nodes one step from A, then all nodes two steps away, and so on. Replace the queue with a stack (push and pop) and the same code becomes depth-first search. The set stops the search from going around cycles, and add returning false makes the check a single call.

### Matching brackets with a stack

```java title="A classic stack problem"
import java.util.ArrayDeque;
import java.util.Deque;

public class Main {
    static boolean balanced(String text) {
        Deque<Character> open = new ArrayDeque<>();
        for (char c : text.toCharArray()) {
            if ("([{".indexOf(c) >= 0) {
                open.push(c);
            } else if (")]}".indexOf(c) >= 0) {
                if (open.isEmpty()) {
                    return false;
                }
                char last = open.pop();
                if ("([{".indexOf(last) != ")]}".indexOf(c)) {
                    return false;
                }
            }
        }
        return open.isEmpty();
    }

    public static void main(String[] args) {
        System.out.println(balanced("{[()]}"));
        System.out.println(balanced("([)]"));
        System.out.println(balanced("(("));
        System.out.println(balanced("a(b)c"));
    }
}
```
```output
true
false
false
true
```
> Each opening bracket is pushed. A closing bracket must match the most recently opened one, which is the top of the stack. At the end the stack must be empty. Whenever the most recent unfinished item is the one to resolve first (nesting, undo, call stacks, expression parsing), a stack is the right tool.

## Common mistakes and gotchas

**Using `java.util.Stack`.** It is a legacy `Vector` subclass: synchronised, and exposes `get`, `add(i, x)` and `remove(i)`. Use `Deque<E> stack = new ArrayDeque<>();`.

**Mixing up the ends.** `push` and `pop` work at the **front**, `add` and `offer` at the **tail**. Using `push` and `poll` together produces confusing behaviour (`poll` also takes from the front). Pick one discipline per object: queue (`offer`/`poll`) or stack (`push`/`pop`).

**Expecting a `PriorityQueue` to iterate in order.** Its `toString`, iterator and `forEach` expose the heap array. Poll repeatedly, or copy and sort.

**Expecting stable ordering from a `PriorityQueue`.** Equal priorities come out in no particular order. Add a tie-breaker, such as a sequence number.

**Putting non-comparable elements in a `PriorityQueue` without a comparator.** `ClassCastException` on the first add.

**Changing an element's priority after adding it.** The heap is not updated, so the order breaks. Remove and re-add it.

**Adding `null`.** `ArrayDeque` and `PriorityQueue` throw `NullPointerException`; `LinkedList` allows it, which makes `poll() == null` ambiguous.

**Calling `remove()` or `element()` on a possibly empty queue.** They throw. Use `poll` and `peek` and check for `null`.

**Using `queue.contains` or `queue.remove(object)` in a hot path.** Both are O(n).

**Using a list as a queue.** `list.remove(0)` shifts every element: O(n). Use `ArrayDeque`.

**Using `LinkedList` "because it is a queue".** `ArrayDeque` is faster and smaller, unless you need `null` elements or the `List` methods.

**Sharing a non-thread-safe queue between threads.** `ArrayDeque` and `PriorityQueue` are not thread-safe. Use the `BlockingQueue` implementations (`LinkedBlockingQueue`, `ArrayBlockingQueue`, `PriorityBlockingQueue`) from `java.util.concurrent`, covered in the concurrency lessons.

## Under the hood

**`ArrayDeque`: a circular buffer.** It keeps an array plus two indexes, `head` and `tail`. Adding at the front decrements `head` (wrapping to the end of the array), adding at the back increments `tail`, and nothing is shifted. When the array is full it doubles (or grows by about 50 percent for small sizes) and copies the elements back into order.

```text
array (capacity 8):  [ 4 | 5 | _ | _ | _ | 1 | 2 | 3 ]
                           ^tail             ^head
elements in order: 1 2 3 4 5     (the sequence wraps around the end of the array)
```

**`PriorityQueue`: a binary min-heap.** The elements are stored in an array as a complete binary tree: the children of index `i` are at `2i + 1` and `2i + 2`, and every parent is less than or equal to its children. `offer` places the new element at the end and **sifts it up** while it is smaller than its parent. `poll` takes the root, moves the last element to the root and **sifts it down**, swapping with the smaller child. Each step is O(log n) because the tree has about log2(n) levels. Building a heap from n elements in one go (the constructor taking a collection) is O(n).

```text
added 5, 1, 4, 2, 3  ->  array [1, 2, 4, 5, 3]

            1
          /   \
         2     4        parent <= children, but 5 and 3 are
        / \             in no particular order relative to 4
       5   3
```

That is why the printed array is not sorted, but the root is always the minimum.

**Why not a sorted list?** Keeping a list sorted costs O(n) per insert. A heap gives O(log n) insert and removal of the minimum, and that is all a priority queue needs. If you need sorted iteration or range queries, use a `TreeSet`/`TreeMap` instead (O(log n) too, but with more memory and stronger ordering).

**`LinkedList` as a queue.** `add`, `poll` and the deque methods are O(1), but each element is a separate node object, so a large queue creates a lot of garbage.

**Fail-fast iterators.** `ArrayDeque` and `PriorityQueue` iterators are fail-fast like the list ones.

**Concurrency.** The `java.util.concurrent` package builds on the same interfaces: `BlockingQueue` adds `put` and `take`, which wait for space or an element, and `ConcurrentLinkedDeque` is a lock-free deque.

## Best practices

* Use **`ArrayDeque`** for queues, stacks and deques.
* Declare variables as `Queue`, `Deque` or `PriorityQueue` to say which behaviour you need.
* Use **`offer`/`poll`/`peek`** when emptiness is normal; `add`/`remove`/`element` when it is a bug.
* Pick one discipline per object: queue or stack.
* Use a **`PriorityQueue`** when you repeatedly need the smallest or largest item; use a bounded heap for "top K".
* Give priority queue elements a **total order with a tie-breaker** so the output is deterministic.
* Never rely on the iteration order of a `PriorityQueue`.
* Do not mutate an element's priority while it is in the queue.
* Do not use `Stack`, `Vector` or a list's `remove(0)` as a queue.
* For multi-threaded producers and consumers, use a `BlockingQueue`.

## Choosing a collection

| You need... | Use |
|---|---|
| An ordered list with fast indexed access | `ArrayList` |
| Unique elements, fastest | `HashSet` |
| Unique elements in insertion order | `LinkedHashSet` |
| Unique elements, sorted, nearest-element queries | `TreeSet` |
| Key to value lookup | `HashMap` |
| Key to value, insertion order or an LRU cache | `LinkedHashMap` |
| Key to value, sorted keys, range queries | `TreeMap` |
| Enum keys or sets | `EnumMap`, `EnumSet` |
| First in, first out | `ArrayDeque` as a `Queue` |
| Last in, first out (stack) | `ArrayDeque` as a `Deque` |
| Most urgent first | `PriorityQueue` |
| A fixed, read-only collection | `List.of`, `Set.of`, `Map.of` |
| Thread-safe map or queue | `ConcurrentHashMap`, `BlockingQueue` (later lessons) |

## Practice

**Exercise 1.** Predict the output.

```java
import java.util.ArrayDeque;
import java.util.Deque;

public class Main {
    public static void main(String[] args) {
        Deque<Integer> deque = new ArrayDeque<>();
        deque.push(1);
        deque.push(2);
        deque.addLast(3);
        System.out.println(deque);
        System.out.println(deque.pop());
        System.out.println(deque.pollLast());
        System.out.println(deque.peek());
    }
}
```

:::solution
It prints `[2, 1, 3]`, `2`, `3` and `1`. `push` adds at the front, so after two pushes the deque is `[2, 1]`; `addLast(3)` appends, giving `[2, 1, 3]`. `pop` removes the front (2). `pollLast` removes the last element (3). `peek` looks at the front, which is now 1.

```java
import java.util.ArrayDeque;
import java.util.Deque;

public class Main {
    public static void main(String[] args) {
        Deque<Integer> deque = new ArrayDeque<>();
        deque.push(1);
        deque.push(2);
        deque.addLast(3);
        System.out.println(deque);
        System.out.println(deque.pop());
        System.out.println(deque.pollLast());
        System.out.println(deque.peek());
    }
}
```
```output
[2, 1, 3]
2
3
1
```
:::

**Exercise 2.** Reverse a string using a stack. Reverse `"stack"` and print the result.

:::solution
```java
import java.util.ArrayDeque;
import java.util.Deque;

public class Main {
    static String reverse(String text) {
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : text.toCharArray()) {
            stack.push(c);
        }
        StringBuilder result = new StringBuilder();
        while (!stack.isEmpty()) {
            result.append(stack.pop());
        }
        return result.toString();
    }

    public static void main(String[] args) {
        System.out.println(reverse("stack"));
    }
}
```
```output
kcats
```
Pushing everything and popping everything reverses the order, because the last item pushed is the first popped. (`new StringBuilder(text).reverse()` does it directly in real code.)
:::

**Exercise 3.** Predict the output, and explain why the first line is not sorted.

```java
import java.util.PriorityQueue;

public class Main {
    public static void main(String[] args) {
        PriorityQueue<Integer> queue = new PriorityQueue<>();
        queue.add(30);
        queue.add(10);
        queue.add(20);
        queue.add(5);
        System.out.println(queue);
        System.out.println(queue.poll() + " " + queue.poll());
        System.out.println(queue);
    }
}
```

:::solution
It prints `[5, 10, 20, 30]`, then `5 10`, then `[20, 30]`. Here the heap array happens to look sorted, but that is luck: for other insertion orders (such as 5, 1, 4, 2, 3 in the lesson) the printed array is not sorted. The guarantee is only that the head is the smallest, and repeated `poll()` returns ascending order.

```java
import java.util.PriorityQueue;

public class Main {
    public static void main(String[] args) {
        PriorityQueue<Integer> queue = new PriorityQueue<>();
        queue.add(30);
        queue.add(10);
        queue.add(20);
        queue.add(5);
        System.out.println(queue);
        System.out.println(queue.poll() + " " + queue.poll());
        System.out.println(queue);
    }
}
```
```output
[5, 10, 20, 30]
5 10
[20, 30]
```
:::

**Exercise 4.** Write a method `static List<Integer> kSmallest(int[] numbers, int k)` that returns the `k` smallest numbers in ascending order using a `PriorityQueue` of size `k` (a max-heap, so the largest of the kept ones can be dropped). Test with `{7, 2, 9, 4, 11, 5, 8}` and `k = 3`.

:::hint
Use `new PriorityQueue<>(Comparator.reverseOrder())`, add each number, and poll when the size exceeds `k`. Sort the result before returning.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;

public class Main {
    static List<Integer> kSmallest(int[] numbers, int k) {
        PriorityQueue<Integer> heap = new PriorityQueue<>(Comparator.reverseOrder());
        for (int n : numbers) {
            heap.add(n);
            if (heap.size() > k) {
                heap.poll();                       // remove the largest of the k+1
            }
        }
        List<Integer> result = new ArrayList<>(heap);
        Collections.sort(result);
        return result;
    }

    public static void main(String[] args) {
        System.out.println(kSmallest(new int[] {7, 2, 9, 4, 11, 5, 8}, 3));
    }
}
```
```output
[2, 4, 5]
```
This mirrors the "top K largest" example with the comparator flipped: for the k smallest you keep a max-heap and discard its head.
:::

**Exercise 5.** Process these tasks in priority order, where a task with the same priority is served in the order it arrived. Use a sequence number as the tie-breaker: `("a", 2)`, `("b", 1)`, `("c", 2)`, `("d", 1)`.

:::hint
Store a counter in each element: `record Job(String name, int priority, int seq)` and compare by `priority` then `seq`.
:::

:::solution
```java
import java.util.Comparator;
import java.util.PriorityQueue;

record Job(String name, int priority, int seq) { }

public class Main {
    public static void main(String[] args) {
        PriorityQueue<Job> queue = new PriorityQueue<>(
                Comparator.comparingInt(Job::priority).thenComparingInt(Job::seq));

        String[] names = {"a", "b", "c", "d"};
        int[] priorities = {2, 1, 2, 1};
        for (int i = 0; i < names.length; i++) {
            queue.add(new Job(names[i], priorities[i], i));
        }

        StringBuilder order = new StringBuilder();
        while (!queue.isEmpty()) {
            order.append(queue.poll().name()).append(' ');
        }
        System.out.println(order.toString().trim());
    }
}
```
```output
b d a c
```
The priority-1 jobs come first (`b`, then `d`, by arrival), then the priority-2 jobs (`a`, then `c`). The sequence number makes the otherwise unspecified order among equals match first-come-first-served.
:::

**Mini-challenge: a round-robin scheduler.** Three tasks need work: `A` needs 3 time units, `B` needs 1, `C` needs 2. A scheduler gives each task **one unit at a time** in turn; a task that still needs time goes to the back of the line. Print the order in which units are executed, for example `A B C A C A`.

:::hint
Keep a `Deque<String>` of the names and a `Map<String, Integer>` of remaining units. Poll the head, run one unit, decrease the remaining time, and re-add the name at the tail if time remains.
:::

:::solution
```java
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> remaining = new HashMap<>();
        remaining.put("A", 3);
        remaining.put("B", 1);
        remaining.put("C", 2);

        Deque<String> line = new ArrayDeque<>();
        line.add("A");
        line.add("B");
        line.add("C");

        StringBuilder order = new StringBuilder();
        while (!line.isEmpty()) {
            String task = line.poll();
            order.append(task).append(' ');
            int left = remaining.get(task) - 1;
            remaining.put(task, left);
            if (left > 0) {
                line.add(task);                     // back of the line
            }
        }
        System.out.println(order.toString().trim());
    }
}
```
```output
A B C A C A
```
Round one runs A, B (finished) and C. Round two runs A and C (finished). Round three runs A alone. This "take from the front, put unfinished work at the back" pattern is how simple operating-system schedulers and request handlers share time fairly.
:::

## Quick quiz

**1.** What is the difference between `poll()` and `remove()` on a `Queue`?

:::answer
Both take the head element. On an empty queue `poll()` returns `null`, while `remove()` throws `NoSuchElementException`. The same pattern holds for `peek()` versus `element()` and `offer()` versus `add()`.
:::

**2.** Which class should you use for a stack, and why not `java.util.Stack`?

:::answer
`ArrayDeque` through the `Deque` interface (`push`, `pop`, `peek`). `Stack` is a legacy `Vector` subclass with synchronised methods and list operations that break the stack discipline.
:::

**3.** Is iterating a `PriorityQueue` in sorted order?

:::answer
No. The iterator and `toString` show the internal heap array, which is only partly ordered. Only repeated `poll()` returns elements in priority order.
:::

**4.** What are the costs of `offer`, `poll` and `peek` in a `PriorityQueue`?

:::answer
`offer` and `poll` are O(log n) (sifting up or down a binary heap), and `peek` is O(1). `contains` and arbitrary `remove(Object)` are O(n).
:::

**5.** How do you make a `PriorityQueue` return the largest element first?

:::answer
Pass a reversed comparator, for example `new PriorityQueue<>(Comparator.reverseOrder())`, because the head is always the least element according to the comparator.
:::

## Interview corner

* What is the difference between `Queue` and `Deque`? `Stack` and `Deque`? (Fresher to mid, very common.) *FIFO versus both ends; why `ArrayDeque` replaces `Stack`.*
* `poll` versus `remove`, `peek` versus `element`, `offer` versus `add`. *Special value versus exception.*
* How does `PriorityQueue` work? What are its complexities? (Very common.) *Binary min-heap in an array; sift up and down; O(log n).*
* How do you implement a max-heap with `PriorityQueue`? *Reversed comparator.*
* Is `PriorityQueue` sorted when iterated? Is it stable? *No, and no.*
* How would you find the K largest elements in a large stream? (Mid, common.) *Bounded min-heap, O(n log k).*
* `ArrayDeque` versus `LinkedList`. *Array, no nulls, faster; nodes, nulls, list methods.*
* How would you implement a queue with two stacks (or a stack with two queues)? (Classic interview coding question.) *Amortised O(1) with an in/out stack.*
* How would you implement a thread-safe producer-consumer? (Mid to senior.) *`BlockingQueue` with `put` and `take`; concurrency lessons.*
* How does breadth-first search differ from depth-first search in data structures? *Queue versus stack.*
* Which collection would you use for an LRU cache, a leaderboard, a task scheduler, a browser history? *`LinkedHashMap`, `TreeSet` or sorted list, `PriorityQueue`, two `Deque`s or a `Deque` with a cursor.*

## Summary

* A **`Queue`** is first in, first out; a **`Deque`** works at both ends and doubles as a stack (`push`, `pop`, `peek`).
* Queue methods come in two families: ones that **throw** (`add`, `remove`, `element`) and ones that return a **special value** (`offer`, `poll`, `peek`).
* Use **`ArrayDeque`** (a circular array) for queues, stacks and deques; avoid `Stack`, `Vector`, and `LinkedList` for this.
* A **`PriorityQueue`** is a binary heap: O(log n) offer and poll, O(1) peek, smallest first. Its iteration order is the heap array, not sorted. Add a tie-breaker, and pass a reversed comparator for largest first.
* Typical uses: BFS (queue), DFS and bracket matching (stack), scheduling and top-K (priority queue), round-robin (deque).
* Choose collections by the guarantees you need: order, uniqueness, lookup speed, sortedness, and who may modify them.

That completes Level 3 (Core Java Depth: exceptions, generics, collections). Next: [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces), then streams and `Optional`, followed by I/O, dates and regular expressions.

## References

* [Java SE 25 API: `java.util.Queue`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Queue.html), [`Deque`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Deque.html), [`ArrayDeque`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ArrayDeque.html), [`PriorityQueue`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/PriorityQueue.html)
* [Oracle Java tutorial: The Queue and Deque interfaces](https://docs.oracle.com/javase/tutorial/collections/interfaces/queue.html)
* [Java SE 25 API: `java.util.concurrent.BlockingQueue`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/BlockingQueue.html)
* [Java Collections Framework overview (Java SE 25)](https://docs.oracle.com/en/java/javase/25/core/java-collections-framework.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Item 64 (Refer to objects by their interfaces) (book)
