---
category: Coding - Recursion, Trees & Concurrency
---

## Compute the n-th Fibonacci number, and explain why the naive recursion is slow.
level: BEGINNER
frequency: VERY_COMMON
kind: CODING
lesson: conditions-loops-methods

**Idea.** `fib(n) = fib(n-1) + fib(n-2)` recomputes the same subproblems exponentially often (O(2ⁿ) calls). **Memoisation** caches results (O(n) time and space); the **iterative** version keeps only the last two values (O(n) time, O(1) space). Use `long` (the 93rd Fibonacci number is the last that fits) or `BigInteger` beyond that.

```java
import java.util.HashMap;
import java.util.Map;

public class Main {
    static int calls;

    static long naive(int n) {
        calls++;
        return n < 2 ? n : naive(n - 1) + naive(n - 2);
    }

    static long memo(int n, Map<Integer, Long> cache) {
        if (n < 2) {
            return n;
        }
        Long cached = cache.get(n);
        if (cached != null) {
            return cached;
        }
        long value = memo(n - 1, cache) + memo(n - 2, cache);
        cache.put(n, value);
        return value;
    }

    static long iterative(int n) {
        long previous = 0;
        long current = 1;
        for (int i = 0; i < n; i++) {
            long next = previous + current;
            previous = current;
            current = next;
        }
        return previous;
    }

    public static void main(String[] args) {
        System.out.println(naive(20) + " using " + calls + " calls");
        System.out.println(memo(50, new HashMap<>()));
        System.out.println(iterative(50));
        System.out.println(iterative(92));
    }
}
```
```output
6765 using 21891 calls
12586269025
12586269025
7540113804746346429
```

### Tips
Show the call count to prove the point. Mention stack depth: recursion to depth 100,000 risks `StackOverflowError`; the iterative form does not.

## Reverse a singly linked list.
level: BEGINNER
frequency: VERY_COMMON
kind: CODING
lesson: classes-and-objects

**Idea.** Walk the list once with three references: `previous`, `current`, `next`. For each node, save `next`, point `current.next` back to `previous`, then advance. O(n) time, O(1) space. The recursive version is shorter but uses O(n) stack.

```java
public class Main {
    static class Node {
        int value;
        Node next;

        Node(int value, Node next) {
            this.value = value;
            this.next = next;
        }
    }

    static Node reverse(Node head) {
        Node previous = null;
        Node current = head;
        while (current != null) {
            Node next = current.next;      // remember the rest
            current.next = previous;       // flip the link
            previous = current;
            current = next;
        }
        return previous;
    }

    static String show(Node head) {
        StringBuilder sb = new StringBuilder();
        for (Node n = head; n != null; n = n.next) {
            sb.append(n.value).append(n.next != null ? " -> " : "");
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        Node list = new Node(1, new Node(2, new Node(3, new Node(4, null))));
        System.out.println(show(list));
        System.out.println(show(reverse(list)));
        System.out.println("[" + show(reverse(null)) + "]");
    }
}
```
```output
1 -> 2 -> 3 -> 4
4 -> 3 -> 2 -> 1
[]
```

## Detect a cycle in a linked list.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CODING
lesson: classes-and-objects

**Idea.** Floyd's **tortoise and hare**: one pointer moves one step, the other two steps. If there is a cycle they must meet; if the fast one reaches `null` there is none. O(n) time, O(1) space, versus O(n) space for a `HashSet` of visited nodes (which also works and is easier to explain first).

```java
public class Main {
    static class Node {
        int value;
        Node next;

        Node(int value) {
            this.value = value;
        }
    }

    static boolean hasCycle(Node head) {
        Node slow = head;
        Node fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) {
                return true;
            }
        }
        return false;
    }

    public static void main(String[] args) {
        Node a = new Node(1);
        Node b = new Node(2);
        Node c = new Node(3);
        a.next = b;
        b.next = c;
        System.out.println(hasCycle(a));
        c.next = b;                                    // 3 points back to 2
        System.out.println(hasCycle(a));
        System.out.println(hasCycle(null));
    }
}
```
```output
false
true
false
```

### Follow-ups
How do you find the node where the cycle starts? (Reset one pointer to the head and move both one step at a time.)

## Find the maximum depth of a binary tree and print it level by level.
level: BEGINNER
frequency: VERY_COMMON
kind: CODING
lesson: classes-and-objects

**Idea.** Depth is naturally recursive: `1 + max(depth(left), depth(right))`, with 0 for an empty tree. Level-order traversal is **breadth-first**: use a queue, and process exactly `queue.size()` nodes per round to know where a level ends. Both are O(n) time; the queue holds up to one level (O(width)), the recursion up to the height.

```java
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Queue;

public class Main {
    record Tree(int value, Tree left, Tree right) {
    }

    static int depth(Tree node) {
        return node == null ? 0 : 1 + Math.max(depth(node.left()), depth(node.right()));
    }

    static List<List<Integer>> levels(Tree root) {
        List<List<Integer>> result = new ArrayList<>();
        if (root == null) {
            return result;
        }
        Queue<Tree> queue = new ArrayDeque<>();
        queue.add(root);
        while (!queue.isEmpty()) {
            int size = queue.size();                      // nodes of the current level
            List<Integer> level = new ArrayList<>();
            for (int i = 0; i < size; i++) {
                Tree node = queue.remove();
                level.add(node.value());
                if (node.left() != null) {
                    queue.add(node.left());
                }
                if (node.right() != null) {
                    queue.add(node.right());
                }
            }
            result.add(level);
        }
        return result;
    }

    public static void main(String[] args) {
        Tree tree = new Tree(3,
                new Tree(9, null, null),
                new Tree(20, new Tree(15, null, null), new Tree(7, null, null)));
        System.out.println(depth(tree));
        System.out.println(levels(tree));
        System.out.println(depth(null));
    }
}
```
```output
3
[[3], [9, 20], [15, 7]]
0
```

## Check whether a binary tree is a valid binary search tree.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CODING
lesson: classes-and-objects

**Idea.** The common mistake is comparing each node only with its direct children. Every node in the left subtree must be smaller than the node, and every node in the right subtree larger, so pass down the allowed **range** `(min, max)` and tighten it as you go. Alternatively an in-order traversal of a BST is strictly increasing. O(n) time, O(h) stack.

```java
public class Main {
    record Tree(int value, Tree left, Tree right) {
    }

    static boolean isValid(Tree node, long min, long max) {
        if (node == null) {
            return true;
        }
        if (node.value() <= min || node.value() >= max) {
            return false;
        }
        return isValid(node.left(), min, node.value()) && isValid(node.right(), node.value(), max);
    }

    public static void main(String[] args) {
        Tree good = new Tree(5, new Tree(3, new Tree(2, null, null), new Tree(4, null, null)),
                new Tree(8, null, null));
        // 6 is the right child of 3 but sits in the left subtree of 5, so this is NOT a BST,
        // even though every parent/child pair looks fine.
        Tree bad = new Tree(5, new Tree(3, null, new Tree(6, null, null)), new Tree(8, null, null));
        System.out.println(isValid(good, Long.MIN_VALUE, Long.MAX_VALUE));
        System.out.println(isValid(bad, Long.MIN_VALUE, Long.MAX_VALUE));
    }
}
```
```output
true
false
```

### Tips
Using `long` bounds avoids trouble when a node holds `Integer.MIN_VALUE` or `Integer.MAX_VALUE`. Ask whether duplicates are allowed.

## Implement binary search, and explain the classic overflow bug.
level: BEGINNER
frequency: VERY_COMMON
kind: CODING
lesson: arrays-and-collections

**Idea.** On a **sorted** array, compare the middle element and discard half each step: O(log n). Compute the middle as `low + (high - low) / 2`; `(low + high) / 2` can overflow `int` for huge arrays (this bug lived in the JDK for years). Keep the loop condition and the bound updates consistent so that it terminates.

```java
public class Main {
    static int search(int[] sorted, int target) {
        int low = 0;
        int high = sorted.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (sorted[mid] == target) {
                return mid;
            } else if (sorted[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return -(low + 1);                                   // like Arrays.binarySearch: -(insertion point) - 1
    }

    public static void main(String[] args) {
        int[] a = {1, 3, 5, 7, 9, 11};
        System.out.println(search(a, 7));
        System.out.println(search(a, 1));
        System.out.println(search(a, 4));
        System.out.println(search(a, 12));
        int big = Integer.MAX_VALUE - 1;
        System.out.println("naive middle overflows: " + ((big + big) / 2 < 0));
    }
}
```
```output
3
0
-3
-7
naive middle overflows: true
```

## Design an LRU (least recently used) cache.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: sets-and-maps-in-depth

**Idea.** You need O(1) lookup *and* O(1) "move to most recent" and "evict oldest". The textbook answer is a `HashMap` plus a doubly linked list. In Java the shortcut is `LinkedHashMap` with `accessOrder = true` and an overridden `removeEldestEntry`. It is not thread-safe; wrap with `Collections.synchronizedMap` or use a library such as Caffeine in production.

```java
import java.util.LinkedHashMap;
import java.util.Map;

public class Main {
    static class LruCache<K, V> extends LinkedHashMap<K, V> {
        private final int capacity;

        LruCache(int capacity) {
            super(16, 0.75f, true);                          // true = order by access, not insertion
            this.capacity = capacity;
        }

        @Override
        protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
            return size() > capacity;
        }
    }

    public static void main(String[] args) {
        LruCache<String, Integer> cache = new LruCache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.get("a");                                      // "a" is now the most recent
        cache.put("c", 3);                                   // evicts "b", the least recent
        System.out.println(cache.keySet());
        System.out.println(cache.containsKey("b"));
    }
}
```
```output
[a, c]
false
```

### Tips
Given a "no library shortcuts" version of the question, draw the map of key to list node and the doubly linked list with head (most recent) and tail (least recent) sentinels; `get` and `put` both move a node to the head.

### Follow-ups
How would you make it thread-safe? How would you add expiry (TTL)? What is LFU?

## Implement a producer-consumer with a `BlockingQueue`.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CODING
lesson: concurrent-collections-and-synchronizers

**Idea.** A bounded `BlockingQueue` does the hard work: `put` blocks when full (back pressure), `take` blocks when empty. Avoid hand-written `wait`/`notify`. Tell the consumer to stop with a **poison pill**, a special element. Print only facts that always hold, not the interleaving.

```java
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;

public class Main {
    static final int POISON = -1;

    public static void main(String[] args) throws InterruptedException {
        BlockingQueue<Integer> queue = new ArrayBlockingQueue<>(3);   // small on purpose: forces blocking
        long[] consumedSum = {0};
        int[] consumedCount = {0};

        Thread producer = new Thread(() -> {
            try {
                for (int i = 1; i <= 100; i++) {
                    queue.put(i);
                }
                queue.put(POISON);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        Thread consumer = new Thread(() -> {
            try {
                while (true) {
                    int item = queue.take();
                    if (item == POISON) {
                        return;
                    }
                    consumedSum[0] += item;
                    consumedCount[0]++;
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        producer.start();
        consumer.start();
        producer.join();
        consumer.join();                                              // join makes the consumer's writes visible here

        System.out.println("consumed " + consumedCount[0] + " items, sum " + consumedSum[0]);
    }
}
```
```output
consumed 100 items, sum 5050
```

### Follow-ups
What if there are several consumers? (One poison pill per consumer.) What if the producer is faster than the consumer? (The bounded queue blocks it.)

## Print numbers 1 to 10 alternately from two threads (one prints odd, the other even).
level: INTERMEDIATE
frequency: COMMON
kind: CODING
lesson: synchronization-and-the-memory-model

**Idea.** The threads must take strict turns, so they need a hand-off. Two `Semaphore`s are the cleanest: the odd thread starts with a permit, each thread releases the *other's* semaphore after printing. No busy waiting, no `wait`/`notify` pitfalls.

```java
import java.util.concurrent.Semaphore;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        Semaphore oddTurn = new Semaphore(1);
        Semaphore evenTurn = new Semaphore(0);
        StringBuilder out = new StringBuilder();                      // only one thread runs at a time

        Thread odd = new Thread(() -> {
            try {
                for (int n = 1; n <= 10; n += 2) {
                    oddTurn.acquire();
                    out.append(n).append(' ');
                    evenTurn.release();
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        Thread even = new Thread(() -> {
            try {
                for (int n = 2; n <= 10; n += 2) {
                    evenTurn.acquire();
                    out.append(n).append(' ');
                    oddTurn.release();
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        odd.start();
        even.start();
        odd.join();
        even.join();
        System.out.println(out.toString().trim());
    }
}
```
```output
1 2 3 4 5 6 7 8 9 10
```

### Tips
Semaphore acquire/release creates a happens-before edge, which is why sharing the `StringBuilder` is safe here. Offer the `synchronized` + `wait/notifyAll` version as the "classic" alternative and mention the `while` loop around `wait`.

## Implement a thread-safe lazy singleton.
level: INTERMEDIATE
frequency: COMMON
kind: CODING
lesson: design-patterns-in-java

**Idea.** The simplest correct lazy form is the **initialization-on-demand holder**: the JVM guarantees that a class is initialised exactly once, lazily, and safely, when it is first used, so the holder class creates the instance on the first call to `getInstance()`, without locks. Double-checked locking also works but needs a `volatile` field. For a stateless-by-design singleton, a single-element `enum` is the most robust (serialisation and reflection safe). Often the best answer is to avoid hand-rolled singletons and let a DI container manage a single bean.

```java
public class Main {
    static class Registry {
        private Registry() {
            System.out.println("Registry created");
        }

        private static class Holder {
            static final Registry INSTANCE = new Registry();
        }

        static Registry getInstance() {
            return Holder.INSTANCE;                          // first call loads Holder and creates the instance
        }
    }

    public static void main(String[] args) throws InterruptedException {
        System.out.println("start");
        Thread[] threads = new Thread[4];
        Registry[] seen = new Registry[4];
        for (int i = 0; i < threads.length; i++) {
            int id = i;
            threads[i] = new Thread(() -> seen[id] = Registry.getInstance());
            threads[i].start();
        }
        for (Thread t : threads) {
            t.join();
        }
        boolean allSame = seen[0] == seen[1] && seen[1] == seen[2] && seen[2] == seen[3];
        System.out.println("all threads got the same instance: " + allSame);
    }
}
```
```output
start
Registry created
all threads got the same instance: true
```
