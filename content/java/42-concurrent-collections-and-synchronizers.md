---
title: Concurrent Collections and Synchronizers
description: Use thread-safe collections (ConcurrentHashMap, CopyOnWriteArrayList, BlockingQueue) and coordination tools (CountDownLatch, CyclicBarrier, Semaphore, ReadWriteLock) instead of hand-written wait and notify code.
difficulty: ADVANCED
estimatedTime: 90
order: 42
---

## Why this matters

The ordinary collections (`ArrayList`, `HashMap`) are **not thread-safe**: used from several threads they lose elements, corrupt their internals or loop forever. Wrapping every call in `synchronized` works but serialises all access. The `java.util.concurrent` package provides **ready-made, well-tested** building blocks: collections designed for concurrent access, queues that connect producers and consumers, and coordination tools such as latches, barriers and semaphores. Using them is both safer and faster than inventing your own with `wait`/`notify`, and they appear in every concurrency interview ("how does `ConcurrentHashMap` work?", "implement producer-consumer").

## Prerequisites

* [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics) and [Synchronization and the Java Memory Model](lesson:synchronization-and-the-memory-model): races, locks, atomics.
* [Executors, Futures and CompletableFuture](lesson:executors-and-completablefuture): the examples run their tasks on pools.
* [Sets and Maps in Depth](lesson:sets-and-maps-in-depth) and [Queues, Deques and Priority Queues](lesson:queues-deques-and-priority-queues): these are the concurrent relatives of those collections.

## Concept: Why plain collections fail

`HashMap.put` from two threads at once can drop entries or corrupt buckets; an `ArrayList` can lose adds or throw `ArrayIndexOutOfBoundsException`; iterating while another thread modifies throws `ConcurrentModificationException`. The old fix, `Collections.synchronizedMap(...)` / `synchronizedList(...)`, wraps each method in one lock: individual calls are safe, but **compound actions** (check-then-put, iterate) still need external locking, and the single lock is a bottleneck.

## Concept: The concurrent collections

| Collection | Use it for | Idea |
|---|---|---|
| `ConcurrentHashMap` | shared maps, caches, counters | fine-grained locking and CAS; atomic `putIfAbsent`, `compute`, `merge`; no nulls |
| `ConcurrentSkipListMap/Set` | sorted concurrent map or set | skip list, lock-free |
| `CopyOnWriteArrayList/Set` | many reads, rare writes (listeners) | every write copies the array; iterators see a snapshot |
| `ConcurrentLinkedQueue/Deque` | unbounded non-blocking queue | lock-free linked nodes |
| `BlockingQueue` (`ArrayBlockingQueue`, `LinkedBlockingQueue`, `PriorityBlockingQueue`, `SynchronousQueue`) | producer-consumer | `put` waits when full, `take` waits when empty |

Their iterators are **weakly consistent**: they never throw `ConcurrentModificationException`, and may or may not reflect changes made after the iterator was created.

## Concept: Synchronizers

* **`CountDownLatch(n)`**: a one-shot gate. Threads call `await()` until `countDown()` has been called `n` times. Use it for "wait until all workers are done" or "start everybody at once".
* **`CyclicBarrier(n)`**: `n` threads wait for each other at `await()`, then all continue; it can be reused, and may run a barrier action.
* **`Semaphore(permits)`**: a counter of permits. `acquire()` takes one (waits if none), `release()` returns one. It limits **concurrent access** to a resource.
* **`ReentrantReadWriteLock`**: many readers **or** one writer.
* **`Phaser`, `Exchanger`**: more specialised variants.

## Code examples

### A shared word count

```java title="ConcurrentHashMap.merge"
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.ArrayList;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        Map<String, Integer> counts = new ConcurrentHashMap<>();
        List<String> words = List.of("red", "green", "red", "blue", "green", "red");

        List<Thread> threads = new ArrayList<>();
        for (int t = 0; t < 4; t++) {
            Thread thread = new Thread(() -> {
                for (int round = 0; round < 1_000; round++) {
                    for (String word : words) {
                        counts.merge(word, 1, Integer::sum);       // atomic read-modify-write
                    }
                }
            });
            threads.add(thread);
            thread.start();
        }
        for (Thread thread : threads) {
            thread.join();
        }
        System.out.println(new TreeMap<>(counts));
    }
}
```
```output
{blue=4000, green=8000, red=12000}
```
> merge(key, 1, Integer::sum) is one atomic operation per key, so four threads can never lose a count. The sequence counts.put(w, counts.getOrDefault(w, 0) + 1) would be a race even on a ConcurrentHashMap, because the read and the write are two separate steps. We copy into a TreeMap only to print in a stable order.

### Atomic check-then-act

```java title="putIfAbsent and computeIfAbsent"
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        Map<String, String> cache = new ConcurrentHashMap<>();
        AtomicInteger loads = new AtomicInteger();

        Runnable task = () -> {
            for (int i = 0; i < 100; i++) {
                cache.computeIfAbsent("config", key -> {
                    loads.incrementAndGet();               // the expensive load
                    return "value";
                });
            }
        };
        Thread a = new Thread(task);
        Thread b = new Thread(task);
        a.start();
        b.start();
        a.join();
        b.join();

        System.out.println(cache + " loaded " + loads.get() + " time(s)");
        System.out.println(cache.putIfAbsent("config", "other") + " " + cache.putIfAbsent("new", "x"));

        try {
            cache.put("key", null);
        } catch (NullPointerException e) {
            System.out.println("ConcurrentHashMap rejects null values");
        }
    }
}
```
```output
{config=value} loaded 1 time(s)
value null
ConcurrentHashMap rejects null values
```
> computeIfAbsent runs the function at most once per key even with many racing threads, which makes it the standard way to build a cache. Keep the function short and never modify the same map from inside it. putIfAbsent returns the existing value, or null if it stored the new one. Nulls are forbidden, because get() returning null must mean "absent" without ambiguity when other threads are changing the map.

### Snapshot iteration with CopyOnWriteArrayList

```java title="CopyOnWriteArrayList"
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

public class Main {
    public static void main(String[] args) {
        List<String> listeners = new CopyOnWriteArrayList<>(List.of("a", "b", "c"));
        for (String name : listeners) {
            if (name.equals("a")) {
                listeners.add("d");                      // safe: the iterator works on a snapshot
            }
        }
        System.out.println(listeners);

        List<String> plain = new ArrayList<>(List.of("a", "b", "c"));
        try {
            for (String name : plain) {
                if (name.equals("a")) {
                    plain.add("d");
                }
            }
        } catch (java.util.ConcurrentModificationException e) {
            System.out.println("ArrayList: ConcurrentModificationException");
        }
    }
}
```
```output
[a, b, c, d]
ArrayList: ConcurrentModificationException
```
> Every write to a CopyOnWriteArrayList copies the whole underlying array, so an iterator keeps reading the old array: it never throws and never sees the new element (the loop printed no "d" while iterating, but the list has it afterwards). That makes it ideal for lists that are read and iterated often and changed rarely, such as listener lists, and a bad choice for write-heavy data, where each add costs O(n). The plain ArrayList throws as soon as it is modified during iteration, even in a single thread.

### Producer and consumer with a BlockingQueue

```java title="BlockingQueue connects threads"
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;

public class Main {
    static final int POISON_PILL = -1;

    public static void main(String[] args) throws InterruptedException {
        BlockingQueue<Integer> queue = new ArrayBlockingQueue<>(2);      // small capacity: the producer must wait
        int[] sum = new int[1];

        Thread producer = new Thread(() -> {
            try {
                for (int i = 1; i <= 5; i++) {
                    queue.put(i);                                       // blocks while the queue is full
                }
                queue.put(POISON_PILL);                                 // tells the consumer to stop
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        Thread consumer = new Thread(() -> {
            try {
                while (true) {
                    int value = queue.take();                           // blocks while the queue is empty
                    if (value == POISON_PILL) {
                        break;
                    }
                    sum[0] += value;
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        producer.start();
        consumer.start();
        producer.join();
        consumer.join();
        System.out.println(sum[0]);
    }
}
```
```output
15
```
> The bounded queue gives back-pressure: a fast producer is paused when the consumer lags, instead of filling memory. put and take do all the waiting and signalling that wait/notify code would need. A poison pill (a special value) is a simple way to say "no more work". Only the consumer thread writes sum, and join makes it visible to main. The other BlockingQueue methods are offer (returns false when full), poll (null when empty, optionally with a timeout) and add/remove (throw exceptions).

### CountDownLatch

```java title="Waiting for workers and a starting gun"
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        int workers = 4;
        CountDownLatch startGun = new CountDownLatch(1);
        CountDownLatch finished = new CountDownLatch(workers);
        AtomicInteger started = new AtomicInteger();

        for (int i = 0; i < workers; i++) {
            new Thread(() -> {
                try {
                    startGun.await();                  // all workers wait here
                    started.incrementAndGet();
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                } finally {
                    finished.countDown();
                }
            }).start();
        }

        System.out.println("started before the gun: " + started.get());
        startGun.countDown();                           // release everybody
        finished.await();                               // wait until all four are done
        System.out.println("started after the gun: " + started.get());
    }
}
```
```output
started before the gun: 0
started after the gun: 4
```
> Two latches show both classic uses: a gate that holds many threads until one event, and a counter that lets one thread wait for several others. A latch cannot be reset; once it reaches zero it stays open. Calling countDown in finally makes sure the waiting thread is released even if a worker fails.

### CyclicBarrier

```java title="Threads meeting at a barrier"
import java.util.concurrent.BrokenBarrierException;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        AtomicInteger arrived = new AtomicInteger();
        AtomicInteger barrierActionSaw = new AtomicInteger(-1);

        CyclicBarrier barrier = new CyclicBarrier(3, () -> barrierActionSaw.set(arrived.get()));

        Thread[] threads = new Thread[3];
        for (int i = 0; i < threads.length; i++) {
            threads[i] = new Thread(() -> {
                try {
                    arrived.incrementAndGet();
                    barrier.await();                    // wait for the other two
                } catch (InterruptedException | BrokenBarrierException e) {
                    Thread.currentThread().interrupt();
                }
            });
            threads[i].start();
        }
        for (Thread t : threads) {
            t.join();
        }
        System.out.println("barrier action ran after " + barrierActionSaw.get() + " arrivals");
    }
}
```
```output
barrier action ran after 3 arrivals
```
> The barrier opens only when all three parties have called await, and the optional barrier action runs once, in the last thread to arrive, before any of them continues. Unlike a CountDownLatch the barrier can be reused for the next round, which suits iterative parallel algorithms (compute, meet, compute again).

### Semaphore

```java title="Limiting concurrent access"
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Semaphore;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        Semaphore permits = new Semaphore(2);
        AtomicInteger inside = new AtomicInteger();
        AtomicInteger maxInside = new AtomicInteger();

        List<Thread> threads = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            Thread t = new Thread(() -> {
                try {
                    permits.acquire();
                    try {
                        int now = inside.incrementAndGet();
                        maxInside.accumulateAndGet(now, Math::max);
                        Thread.sleep(20);               // use the limited resource
                        inside.decrementAndGet();
                    } finally {
                        permits.release();
                    }
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            });
            threads.add(t);
            t.start();
        }
        for (Thread t : threads) {
            t.join();
        }
        System.out.println("never more than 2 at once: " + (maxInside.get() <= 2));
        System.out.println("permits available again: " + permits.availablePermits());
    }
}
```
```output
never more than 2 at once: true
permits available again: 2
```
> Eight threads compete for two permits, for example connections to a database or calls to a rate-limited API. acquire sits before the try, and release goes in finally so that a permit is never lost. With virtual threads a Semaphore is the usual way to cap concurrency, since the number of threads is no longer the limit.

### ReadWriteLock

```java title="Many readers or one writer"
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.locks.ReadWriteLock;
import java.util.concurrent.locks.ReentrantReadWriteLock;

public class Main {
    static class PriceList {
        private final Map<String, Integer> prices = new HashMap<>();
        private final ReadWriteLock lock = new ReentrantReadWriteLock();

        Integer get(String item) {
            lock.readLock().lock();                    // many readers may hold this at once
            try {
                return prices.get(item);
            } finally {
                lock.readLock().unlock();
            }
        }

        void set(String item, int price) {
            lock.writeLock().lock();                   // exclusive
            try {
                prices.put(item, price);
            } finally {
                lock.writeLock().unlock();
            }
        }
    }

    public static void main(String[] args) throws InterruptedException {
        PriceList list = new PriceList();
        list.set("pen", 3);

        Thread writer = new Thread(() -> list.set("ink", 7));
        writer.start();
        writer.join();

        System.out.println(list.get("pen") + " " + list.get("ink") + " " + list.get("paper"));
    }
}
```
```output
3 7 null
```
> The read lock allows any number of simultaneous readers but excludes writers; the write lock excludes everybody. It pays off when reads greatly outnumber writes and take real time. For a simple map, ConcurrentHashMap is usually the better choice; a ReadWriteLock suits guarding several fields or a non-concurrent structure together.

### Sorted concurrent map and why synchronizedList is not enough

```java title="ConcurrentSkipListMap and synchronized wrappers"
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentSkipListMap;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        Map<String, Integer> sorted = new ConcurrentSkipListMap<>();
        sorted.put("pear", 3);
        sorted.put("apple", 1);
        sorted.put("fig", 2);
        System.out.println(sorted);

        List<Integer> list = Collections.synchronizedList(new ArrayList<>());
        Thread a = new Thread(() -> { for (int i = 0; i < 1_000; i++) list.add(i); });
        Thread b = new Thread(() -> { for (int i = 0; i < 1_000; i++) list.add(i); });
        a.start();
        b.start();
        a.join();
        b.join();
        System.out.println(list.size());

        long evens;
        synchronized (list) {                           // iteration needs the wrapper's lock held by us
            evens = list.stream().filter(n -> n % 2 == 0).count();
        }
        System.out.println(evens);
    }
}
```
```output
{apple=1, fig=2, pear=3}
2000
1000
```
> The skip list keeps keys sorted like a TreeMap, and is safe for concurrent use. A synchronized wrapper makes each single call safe (so no add is lost), but iterating, streaming or doing check-then-act must be done while holding the wrapper's own lock, as the documentation requires. That extra rule is why the concurrent collections are usually the better choice.

## Common mistakes and gotchas

**Using `HashMap` or `ArrayList` from several threads.** Lost updates and corrupted state; sometimes an infinite loop.

**Treating `ConcurrentHashMap` as if compound actions were atomic.** `get` then `put` is a race; use `merge`, `compute`, `computeIfAbsent`, `putIfAbsent`.

**Doing slow work or modifying the map inside `compute*` lambdas.** It blocks other threads on that bin and recursive updates can deadlock.

**Expecting `size()` to be exact on a busy `ConcurrentHashMap`.** It is an estimate under concurrent updates; use `mappingCount()` for large maps.

**Putting `null` into a concurrent map.** NullPointerException by design.

**Using `CopyOnWriteArrayList` for frequently modified data.** Each write copies the whole array.

**Iterating a `synchronizedList` without holding its lock.** Can fail with `ConcurrentModificationException`.

**Unbounded `LinkedBlockingQueue` between a fast producer and a slow consumer.** Memory grows without limit; bound it.

**Forgetting what to do on shutdown.** Consumers blocked in `take()` never stop unless you send a poison pill or interrupt them.

**Reusing a `CountDownLatch`.** It cannot be reset; use a `CyclicBarrier` or `Phaser`, or create a new latch.

**Not releasing in `finally`.** A `Semaphore` permit or lock that leaks after an exception silently reduces capacity.

**`CyclicBarrier` with a failed party.** If one thread dies or times out, the others get a `BrokenBarrierException`.

**Using `wait`/`notify` where a blocking queue would do.** More code, more bugs.

**Relying on weakly consistent iterators for exact results.** They may miss concurrent changes.

## Under the hood

**`ConcurrentHashMap` (Java 8 and later).** The table is an array of bins. An empty bin is filled with a **compare-and-swap**, with no lock. For a non-empty bin the thread locks only **that bin's first node** (`synchronized`) while it modifies the chain or tree, so writers to different bins proceed in parallel. Reads are lock-free (the node fields are `volatile`). Bins with many collisions become red-black trees (as in `HashMap`). Resizing is cooperative: threads that notice a resize in progress help to transfer bins. The size is kept in striped counters, like `LongAdder`, which is why it is only an estimate under contention. Before Java 8 it used 16 fixed segments with a lock each.

**`CopyOnWriteArrayList`.** It holds a `volatile Object[]`. A write takes a lock, copies the array, modifies the copy and swaps the reference. Iterators capture the array reference that existed when they were created.

**`ArrayBlockingQueue` and `LinkedBlockingQueue`.** `ArrayBlockingQueue` is a circular array guarded by a single `ReentrantLock` with two `Condition` objects (`notEmpty`, `notFull`). `LinkedBlockingQueue` uses two locks, one at the head and one at the tail, so producers and consumers do not block each other. `SynchronousQueue` has no capacity at all: each `put` hands the item directly to a waiting `take` (it is what `newCachedThreadPool` uses).

**Synchronizers share one base.** `CountDownLatch`, `Semaphore`, `ReentrantLock` and `ReentrantReadWriteLock` are all built on **`AbstractQueuedSynchronizer`** (AQS): an `int` state updated with CAS plus a queue of waiting threads that are parked and unparked with `LockSupport`. A latch is "state = count, `await` waits until it is zero"; a semaphore is "state = permits".

**Lock-free queues.** `ConcurrentLinkedQueue` follows the Michael-Scott algorithm: `head` and `tail` pointers advanced by CAS, so no thread ever blocks another; a stalled thread cannot stop the rest from making progress.

**Memory effects.** The package guarantees happens-before edges: actions before putting an object into a concurrent collection happen-before actions after another thread retrieves it; actions before `countDown()` happen-before the return of `await()`. That is why you can hand over a fully built (even mutable) object through a queue safely, as long as only one thread uses it afterwards.

**Structured concurrency.** Newer APIs aim to make the lifetime of subtasks follow the code structure (`StructuredTaskScope`). It was still a preview API at the time of Java 25, so check the current JEP before relying on it in production.

## Best practices

* **Pick the collection by the access pattern**: map with updates: `ConcurrentHashMap`; read-mostly list: `CopyOnWriteArrayList`; hand-over between threads: `BlockingQueue`; sorted: `ConcurrentSkipListMap`.
* Express compound actions with the **atomic methods** (`merge`, `compute`, `putIfAbsent`).
* **Bound your queues** and decide what happens when they are full.
* Prefer **`BlockingQueue`, latches and semaphores** to `wait`/`notify`.
* **Release** permits and locks in `finally`.
* Handle **`InterruptedException`** to allow shutdown; plan how consumers stop (poison pill, interrupt).
* Do not hold a lock while calling `put`/`take` or other blocking operations.
* Hand over **immutable** objects (or objects that only one thread touches afterwards).
* When wrapping with `Collections.synchronizedXxx`, **lock the wrapper** while iterating.
* Measure before choosing exotic structures; correctness first.

## Practice

**Exercise 1.** Three threads each add the numbers `1` to `1000` into a shared `ConcurrentHashMap<String, Long>` under the key `"total"` using `merge`. Print the final total.

:::solution
```java
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        Map<String, Long> map = new ConcurrentHashMap<>();
        List<Thread> threads = new ArrayList<>();
        for (int t = 0; t < 3; t++) {
            Thread thread = new Thread(() -> {
                for (long i = 1; i <= 1_000; i++) {
                    map.merge("total", i, Long::sum);
                }
            });
            threads.add(thread);
            thread.start();
        }
        for (Thread thread : threads) {
            thread.join();
        }
        System.out.println(map.get("total"));
    }
}
```
```output
1501500
```
Each thread adds 500,500, and three of them add 1,501,500 in total. `merge` makes the update atomic.
:::

**Exercise 2.** What is wrong with this "thread-safe" counter on a `ConcurrentHashMap`, and how do you fix it?

```java no-run
Integer old = counts.get(word);
counts.put(word, old == null ? 1 : old + 1);
```

:::solution
Each call is thread-safe, but the sequence is not atomic: two threads can read the same `old` and both write `old + 1`, losing one increment. Use one atomic operation: `counts.merge(word, 1, Integer::sum)`.
:::

**Exercise 3.** Write a producer that puts the words `"a"`, `"b"`, `"c"` into a `BlockingQueue<String>` followed by `"END"`, and a consumer that collects them (without `"END"`) into a list. Print the list.

:::solution
```java
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        BlockingQueue<String> queue = new LinkedBlockingQueue<>();
        List<String> received = new ArrayList<>();

        Thread consumer = new Thread(() -> {
            try {
                String item;
                while (!(item = queue.take()).equals("END")) {
                    received.add(item);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        consumer.start();

        for (String word : List.of("a", "b", "c", "END")) {
            queue.put(word);
        }
        consumer.join();
        System.out.println(received);
    }
}
```
```output
[a, b, c]
```
Only the consumer thread touches `received`, and `join` publishes the list to `main`.
:::

**Exercise 4.** Use a `CountDownLatch` so that `main` waits for three worker threads, each of which adds `10` to an `AtomicInteger`. Print the total.

:::solution
```java
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        AtomicInteger total = new AtomicInteger();
        CountDownLatch done = new CountDownLatch(3);

        for (int i = 0; i < 3; i++) {
            new Thread(() -> {
                try {
                    total.addAndGet(10);
                } finally {
                    done.countDown();
                }
            }).start();
        }
        done.await();
        System.out.println(total.get());
    }
}
```
```output
30
```
:::

**Exercise 5.** Limit a section to at most 3 concurrent threads with a `Semaphore` and verify with 10 threads that the maximum number inside never exceeds 3. Print `ok` if so.

:::solution
```java
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Semaphore;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        Semaphore semaphore = new Semaphore(3);
        AtomicInteger inside = new AtomicInteger();
        AtomicInteger max = new AtomicInteger();
        List<Thread> threads = new ArrayList<>();

        for (int i = 0; i < 10; i++) {
            Thread t = new Thread(() -> {
                try {
                    semaphore.acquire();
                    try {
                        max.accumulateAndGet(inside.incrementAndGet(), Math::max);
                        Thread.sleep(10);
                        inside.decrementAndGet();
                    } finally {
                        semaphore.release();
                    }
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            });
            threads.add(t);
            t.start();
        }
        for (Thread t : threads) {
            t.join();
        }
        System.out.println(max.get() <= 3 ? "ok" : "violated");
    }
}
```
```output
ok
```
:::

**Mini-challenge: a tiny thread pool.** Build `MiniPool` with a fixed number of worker threads that take `Runnable`s from a `BlockingQueue`, a method `submit(Runnable)` and a method `shutdownAndWait()` that lets all queued tasks finish and then stops the workers. Run 20 tasks that each increment an `AtomicInteger` on 3 workers, and print the final count.

:::hint
Shutdown can be done with one poison-pill task per worker (a `Runnable` constant that you compare by identity), then `join` each worker.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static class MiniPool {
        private static final Runnable STOP = () -> { };
        private final BlockingQueue<Runnable> queue = new LinkedBlockingQueue<>();
        private final List<Thread> workers = new ArrayList<>();

        MiniPool(int size) {
            for (int i = 0; i < size; i++) {
                Thread worker = new Thread(this::runLoop, "mini-" + i);
                workers.add(worker);
                worker.start();
            }
        }

        private void runLoop() {
            try {
                while (true) {
                    Runnable task = queue.take();
                    if (task == STOP) {
                        return;
                    }
                    task.run();
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }

        void submit(Runnable task) {
            queue.add(task);
        }

        void shutdownAndWait() throws InterruptedException {
            for (int i = 0; i < workers.size(); i++) {
                queue.add(STOP);                        // queued after all real tasks
            }
            for (Thread worker : workers) {
                worker.join();
            }
        }
    }

    public static void main(String[] args) throws InterruptedException {
        MiniPool pool = new MiniPool(3);
        AtomicInteger count = new AtomicInteger();
        for (int i = 0; i < 20; i++) {
            pool.submit(count::incrementAndGet);
        }
        pool.shutdownAndWait();
        System.out.println(count.get());
    }
}
```
```output
20
```
The stop markers go into the queue after all real tasks, so each worker stops only when it reaches one, and every task is run first. This is, in miniature, what `ThreadPoolExecutor` does: workers looping over `queue.take()`. The real class adds a thread factory, growth up to a maximum, rejection policies, `Future` results and exception handling, so in real code use `ExecutorService`.
:::

## Quick quiz

**1.** Why is `map.get(k)` followed by `map.put(k, v)` unsafe on a `ConcurrentHashMap`?

:::answer
Each call is atomic but the pair is not, so another thread can change the key in between (a check-then-act race). Use `putIfAbsent`, `computeIfAbsent`, `compute` or `merge`.
:::

**2.** When is `CopyOnWriteArrayList` a good choice?

:::answer
When reads and iterations are frequent and writes are rare (for example a list of listeners). Each write copies the whole array, and iterators work on a snapshot and never throw `ConcurrentModificationException`.
:::

**3.** What do `put` and `take` do on a full or empty `BlockingQueue`?

:::answer
`put` blocks until there is room, `take` blocks until an element is available. This gives producers and consumers thread-safe hand-over and natural back-pressure with a bounded queue.
:::

**4.** What is the difference between `CountDownLatch` and `CyclicBarrier`?

:::answer
A latch is one-shot: threads wait until the count reaches zero, and it cannot be reset; the counting and waiting threads can be different. A barrier makes a fixed group of threads wait for each other, then releases them all, and can be reused.
:::

**5.** What does a `Semaphore` do?

:::answer
It holds a number of permits: `acquire()` takes one (blocking if none are left) and `release()` returns it. It limits how many threads use a resource at the same time.
:::

## Interview corner

* How does `ConcurrentHashMap` work, and how is it different from `Hashtable` and `synchronizedMap`? (Very common.) *CAS on empty bins, per-bin locks, lock-free reads, no global lock; no nulls.*
* `HashMap` in a multithreaded environment: what can go wrong? *Lost updates, corrupted buckets, infinite loops (Java 7 resize), visibility.*
* `CopyOnWriteArrayList`: how, and when to use it? *Snapshot iterators, read-mostly data.*
* Implement producer-consumer. (Very common.) *`BlockingQueue` with `put`/`take`; or `wait`/`notifyAll` with a loop.*
* `CountDownLatch` versus `CyclicBarrier` versus `Semaphore` versus `Phaser`. (Common.) *One-shot gate, reusable meeting point, permits, dynamic phases.*
* What is a fail-fast versus a weakly consistent iterator? *`ConcurrentModificationException` versus no exception.*
* What is AQS? (Senior.) *`AbstractQueuedSynchronizer`: state plus wait queue behind locks and synchronizers.*
* How would you cache values safely and compute each only once? *`computeIfAbsent`, or a map of `CompletableFuture`/`FutureTask`.*
* What is back-pressure and how do bounded queues give it? *Slowing producers when consumers lag.*

## Summary

* Ordinary collections are not thread-safe; use **`ConcurrentHashMap`** (atomic `merge`, `compute`, `putIfAbsent`; no nulls), **`CopyOnWriteArrayList`** (read-mostly), **`ConcurrentSkipListMap`** (sorted) and **`BlockingQueue`** (hand-over, back-pressure).
* Synchronized wrappers make single calls safe but need external locking for iteration and compound actions.
* **`CountDownLatch`** waits for events, **`CyclicBarrier`** makes a group meet, **`Semaphore`** limits concurrency, **`ReadWriteLock`** allows many readers or one writer.
* Prefer these utilities to `wait`/`notify`, bound your queues, release in `finally`, and plan shutdown.
* Under the hood: CAS and fine-grained locks, copy-on-write arrays, and `AbstractQueuedSynchronizer` for most locks and synchronizers.

Next: [The JVM: Architecture, Class Loading and Memory](lesson:jvm-architecture-and-memory), then garbage collection, reflection and annotations, and design patterns.

## References

* [Java SE 25 API: `java.util.concurrent`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html) (the package overview describes the memory consistency effects)
* [Oracle Java tutorial: Concurrent Collections](https://docs.oracle.com/javase/tutorial/essential/concurrency/collections.html)
* [Java SE 25 API: `ConcurrentHashMap`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html) and [`BlockingQueue`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/BlockingQueue.html)
* Brian Goetz et al., *Java Concurrency in Practice*, chapters 5 and 12 (book)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 81 and 82 (book)
