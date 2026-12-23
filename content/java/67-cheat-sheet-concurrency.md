---
title: Cheat Sheet - Concurrency
description: Quick reference for choosing between threads, locks, atomics, concurrent collections, executors and virtual threads, with the memory-model rules and the classic problems, plus a verified tour of the main tools.
difficulty: ADVANCED
estimatedTime: 45
order: 67
---

## Why this matters

Concurrency questions are the interview filter for mid and senior Java roles, and concurrency bugs are the hardest to find in production. The topic is large, but the *decisions* are few: what to share, what protects it, and who runs the work. This sheet is the checklist version of [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics), [Synchronization and the Memory Model](lesson:synchronization-and-the-memory-model), [Executors and CompletableFuture](lesson:executors-and-completablefuture) and [Concurrent Collections and Synchronizers](lesson:concurrent-collections-and-synchronizers), applied in [Capstone 3](lesson:capstone-concurrent-order-processor).

## Prerequisites

* The four lessons linked above.

## Concept: the sheet

### Decision guide

| Need | Use |
|---|---|
| Nothing shared | Immutability, thread confinement: the best "synchronisation" is none |
| One counter or flag | `AtomicInteger/Long/Boolean`, `LongAdder` for hot counters, `volatile` for a simple flag |
| A multi-step invariant on shared state | `synchronized` or `ReentrantLock` around **all** access |
| Many readers, few writers | `ReadWriteLock`, `StampedLock`, or copy-on-write |
| A shared map/queue | `ConcurrentHashMap` (`compute`, `merge`), `BlockingQueue`, `CopyOnWriteArrayList` |
| Run tasks in the background | `ExecutorService`; `CompletableFuture` for pipelines; virtual threads for blocking I/O |
| Wait for N things | `CountDownLatch` (one-shot), `CyclicBarrier` (reusable), `Phaser`, `Future.get`, `CompletableFuture.allOf` |
| Limit concurrent use | `Semaphore`, bounded pool, bounded queue |
| Schedule | `ScheduledExecutorService` |

### Tools and their key facts

| Tool | Key facts |
|---|---|
| `synchronized` | Mutual exclusion + visibility, reentrant, released automatically (even on exception); on `this`, a private lock object or `Class` |
| `ReentrantLock` | `tryLock`, timeouts, interruptible, fairness option, multiple `Condition`s; always `unlock()` in `finally` |
| `volatile` | Visibility and ordering of **one variable**; no atomicity for `count++` |
| Atomics | Lock-free compare-and-set (`incrementAndGet`, `compareAndSet`, `updateAndGet`, `accumulateAndGet`) |
| `ConcurrentHashMap` | Per-bin locking; **no nulls**; compound operations are atomic per key only |
| `BlockingQueue` | `put`/`take` block; bounded gives back pressure; poison pill to stop |
| `ExecutorService` | Fixed, cached, single, scheduled, work-stealing, virtual-thread-per-task; **always shut down** (or try-with-resources, Java 19+) |
| `Future` | `get()` blocks, throws `ExecutionException` wrapping the cause; `cancel` |
| `CompletableFuture` | `supplyAsync`, `thenApply`, `thenCompose`, `thenCombine`, `allOf`, `exceptionally`, `handle`, `orTimeout` |
| Virtual threads | `Thread.ofVirtual().start(...)`, `Executors.newVirtualThreadPerTaskExecutor()`; for blocking I/O; do not pool; beware pinning in `synchronized` |
| `ThreadLocal` | Per-thread state; clean up in pools; prefer explicit parameters |

### The rules of the memory model (one line each)

* Without a **happens-before** edge, a thread may never see another thread's write.
* Edges come from: `synchronized` unlock→lock, `volatile` write→read, `Thread.start`, thread end→`join`, `Future.get`, concurrent-collection hand-off, `CountDownLatch` and other synchronizers.
* Final fields are safely published when the constructor finishes without leaking `this`.
* `check-then-act` and `read-modify-write` need atomicity, not just visibility.

### Classic problems

| Problem | Symptom | Cure |
|---|---|---|
| Race condition | Wrong results sometimes | Atomic operation or lock around check and act |
| Deadlock | Everything stops | Lock ordering, `tryLock` with timeout, fewer locks |
| Livelock | Busy but no progress | Back-off with randomness |
| Starvation | One thread never runs | Fair locks, bounded work |
| Visibility bug | Stale value, loop never ends | `volatile`, lock, or a proper hand-off |
| Thread leak | Growing thread count | Shut down executors; bounded pools |
| Lost wake-up | `wait` never returns | Use `while` around `wait`, prefer higher-level tools |

## Code examples

### A tour of the tools, with deterministic output

```java title="Atomics, a latch, a semaphore and a concurrent map"
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.LongAdder;
import java.util.concurrent.locks.ReentrantLock;

public class Main {
    static int unsafeCounter;                         // plain field, shown only to contrast
    static int lockedCounter;
    static final ReentrantLock lock = new ReentrantLock();

    public static void main(String[] args) throws Exception {
        AtomicInteger atomic = new AtomicInteger();
        LongAdder adder = new LongAdder();
        Map<String, Integer> words = new ConcurrentHashMap<>();
        Semaphore permits = new Semaphore(3);
        AtomicInteger inside = new AtomicInteger();
        AtomicInteger maxInside = new AtomicInteger();
        CountDownLatch done = new CountDownLatch(8);

        try (ExecutorService pool = Executors.newFixedThreadPool(8)) {
            for (int t = 0; t < 8; t++) {
                pool.submit(() -> {
                    for (int i = 0; i < 1_000; i++) {
                        atomic.incrementAndGet();
                        adder.increment();
                        words.merge(i % 2 == 0 ? "even" : "odd", 1, Integer::sum);
                        lock.lock();
                        try {
                            lockedCounter++;
                        } finally {
                            lock.unlock();
                        }
                    }
                    try {
                        permits.acquire();                 // at most 3 threads in this section
                        try {
                            maxInside.accumulateAndGet(inside.incrementAndGet(), Math::max);
                            Thread.sleep(10);
                            inside.decrementAndGet();
                        } finally {
                            permits.release();
                        }
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    }
                    done.countDown();
                });
            }
            done.await();                                  // wait for all 8 workers
        }

        System.out.println("atomic:    " + atomic.get());
        System.out.println("adder:     " + adder.sum());
        System.out.println("locked:    " + lockedCounter);
        System.out.println("map:       " + new java.util.TreeMap<>(words));
        System.out.println("semaphore: never more than 3 inside: " + (maxInside.get() <= 3));
        System.out.println("plain int is never printed: " + unsafeCounter);
    }
}
```
```output
atomic:    8000
adder:     8000
locked:    8000
map:       {even=4000, odd=4000}
semaphore: never more than 3 inside: true
plain int is never printed: 0
```
> All four safe counters are exactly 8000 however the threads interleave. The unsafe counter is declared but never incremented here, because its final value would differ from run to run and must never appear in expected output. The latch lets main wait without sleeping, and closing the executor also waits for the tasks and makes their writes visible.

### A forced deadlock, detected and avoided

```java title="Lock ordering prevents the deadlock"
import java.util.concurrent.locks.ReentrantLock;

public class Main {
    static final ReentrantLock a = new ReentrantLock();
    static final ReentrantLock b = new ReentrantLock();

    // Dangerous when two threads call it with the arguments swapped: each holds one lock and wants the other.
    static boolean transferNaive(ReentrantLock first, ReentrantLock second, java.util.concurrent.CyclicBarrier barrier) throws Exception {
        first.lock();
        try {
            barrier.await();                                // both threads now hold their first lock
            if (second.tryLock(100, java.util.concurrent.TimeUnit.MILLISECONDS)) {
                try {
                    return true;
                } finally {
                    second.unlock();
                }
            }
            return false;                                   // gave up instead of waiting forever
        } finally {
            first.unlock();
        }
    }

    public static void main(String[] args) throws Exception {
        java.util.concurrent.CyclicBarrier barrier = new java.util.concurrent.CyclicBarrier(2);
        boolean[] result = new boolean[2];
        Thread t1 = new Thread(() -> {
            try { result[0] = transferNaive(a, b, barrier); } catch (Exception e) { throw new RuntimeException(e); }
        });
        Thread t2 = new Thread(() -> {
            try { result[1] = transferNaive(b, a, barrier); } catch (Exception e) { throw new RuntimeException(e); }
        });
        t1.start();
        t2.start();
        t1.join();
        t2.join();
        System.out.println("opposite lock order, nobody hangs, at least one thread gave up: " + !(result[0] && result[1]));

        // Fix: always take the locks in one global order (here: a before b), whatever the arguments.
        a.lock();
        try {
            b.lock();
            try {
                System.out.println("same order everywhere: both locks acquired");
            } finally {
                b.unlock();
            }
        } finally {
            a.unlock();
        }
    }
}
```
```output
opposite lock order, nobody hangs, at least one thread gave up: true
same order everywhere: both locks acquired
```
> The barrier forces the bad interleaving: each thread holds one lock and wants the other. With plain lock() both would wait forever; tryLock with a timeout turns the deadlock into a failure you can handle: at least one thread gives up (after it releases its first lock the other may even succeed, so the program prints only what always holds). The real fix is a global lock order, so the cycle can never form.

## Common mistakes

* `count++` on a `volatile` or on a plain field shared by threads.
* Check-then-act on a thread-safe collection (`if (!map.containsKey(k)) map.put(k, v)`).
* Locking on a different object in different methods, or on a public/string/boxed object.
* Starting threads and never shutting the executor down.
* Calling `Future.get()` or `join()` inside tasks of the same bounded pool (self-deadlock).
* Swallowing `InterruptedException` instead of restoring the flag or exiting.
* Holding a lock while calling unknown or slow code.
* Using `wait` without a `while` loop.
* Printing from many threads and asserting on the order.

## Under the hood

`synchronized` uses an object's monitor (header bits in the object; the JVM inflates to a heavyweight monitor under contention). `ReentrantLock` and the other synchronizers are built on `AbstractQueuedSynchronizer`: a volatile `state` integer, CAS to change it, and a queue of parked threads. Atomics use the CPU's compare-and-swap instruction through `VarHandle`. `ConcurrentHashMap` uses CAS to insert into empty bins and locks the head node of a bin otherwise. A virtual thread is a heap object whose stack is copied on and off a carrier thread when it blocks.

## Best practices

* Share less; prefer immutable data and message passing (queues).
* One lock per invariant; document which lock guards which field.
* Use high-level classes (`ExecutorService`, `BlockingQueue`, `CompletableFuture`) before low-level ones (`wait`/`notify`).
* Set timeouts; make operations idempotent; propagate cancellation (interrupt).
* Test invariants with stress tests (many threads, start together, repeat), and review with the checklist above.

## Practice

**Exercise 1.** Which tool fits: "stop a worker when the user presses cancel"?

:::solution
Interruption: call `future.cancel(true)` or `thread.interrupt()`, and make the worker check `Thread.currentThread().isInterrupted()` and react to `InterruptedException`. A `volatile boolean` flag also works for simple loops.
:::

**Exercise 2.** Spot the bug: `if (cache.get(k) == null) cache.put(k, load(k));` on a `ConcurrentHashMap`.

:::solution
Check-then-act: two threads both see null and both load. Use `cache.computeIfAbsent(k, this::load)`, keeping the loader short and free of calls back into the same map.
:::

**Exercise 3.** Why prefer `LongAdder` to `AtomicLong` for a request counter?

:::solution
Under heavy contention many threads CAS-retry on one cell. `LongAdder` spreads updates over several cells and sums them on read, trading a slower, non-atomic-snapshot `sum()` for much better write throughput.
:::

**Mini-challenge.** Make [Capstone 3](lesson:capstone-concurrent-order-processor)'s check-then-act race fail on purpose, then fix it, and explain the fix using only the vocabulary of this sheet.

## Quick quiz

**1.** Which keyword gives visibility but not atomicity?

:::answer
`volatile`.
:::

**2.** What are the four conditions for a deadlock?

:::answer
Mutual exclusion, hold and wait, no pre-emption, circular wait. Breaking any one (usually circular wait, via lock ordering) prevents it.
:::

**3.** Which class waits for N events once, and which is reusable?

:::answer
`CountDownLatch` is one-shot; `CyclicBarrier` (and `Phaser`) are reusable.
:::

**4.** Should you pool virtual threads?

:::answer
No. Create one per task; pooling defeats their purpose. Limit concurrency with a semaphore instead.
:::

**5.** What does `ConcurrentHashMap.compute` guarantee?

:::answer
The remapping of one key runs atomically with respect to other updates of that key.
:::

## Interview corner

* `synchronized` vs `ReentrantLock` vs `volatile` vs atomics. (Very common.)
* What is a race condition / deadlock, and how do you prevent them? (Very common.)
* Thread pool types and sizing; `Callable` vs `Runnable`; `Future` limits. (Common.)
* `CompletableFuture` composition and error handling. (Common.)
* What are virtual threads? (Increasingly common.)
* Explain happens-before. (Senior.)

More in [Interview Q&A](/interview), category Concurrency & JVM.

## Summary

* Decide first what is shared; remove sharing if possible; otherwise guard it consistently with the lightest correct tool.
* Visibility needs a happens-before edge; compound actions need atomicity.
* Use executors, queues and futures instead of raw threads, and limit and time-box everything.

**Next:** [Cheat Sheet - Spring and JPA](lesson:cheat-sheet-spring-and-jpa).

## References

* Brian Goetz et al., *Java Concurrency in Practice* (book)
* [Java SE 25 API: java.util.concurrent](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html)
* [JLS chapter 17: Threads and Locks](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html)
* [JEP 444: Virtual Threads](https://openjdk.org/jeps/444)
