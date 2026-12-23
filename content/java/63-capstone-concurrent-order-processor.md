---
title: Capstone 3 - A Concurrent Order Processor
description: Build an order-processing pipeline that handles many orders at once, force and then fix a check-then-act race, process orders with CompletableFuture and virtual threads, compensate failed payments, and test the invariants under load.
difficulty: ADVANCED
estimatedTime: 150
order: 63
---

## Why this matters

Concurrency is where correct-looking programs fail only under load, only on some machines, only on Friday. This capstone turns the concurrency lessons into one realistic problem: many orders arrive at once, each must reserve stock, charge a payment and ship, and the shop must **never sell stock it does not have** and **never lose track of an order**, however the threads interleave. You will first *force* the classic bug so that you can see it, then fix it with the right tool, then build the full pipeline, and finally test it the only way that works for concurrent code: by checking **invariants** over many runs, not exact timings.

## Prerequisites

* [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics) and [Synchronization and the Memory Model](lesson:synchronization-and-the-memory-model): race conditions, atomicity, visibility.
* [Executors and CompletableFuture](lesson:executors-and-completablefuture): thread pools, asynchronous pipelines, virtual threads.
* [Concurrent Collections and Synchronizers](lesson:concurrent-collections-and-synchronizers): `ConcurrentHashMap`, latches, barriers.
* [Microservices and Distributed Systems Basics](lesson:microservices-and-distributed-systems): compensation (saga), timeouts.
* [Unit Testing with JUnit 5](lesson:unit-testing-with-junit-5) and [Performance and Profiling](lesson:performance-and-profiling): measuring with counts instead of clocks.

## The assignment

> **An order processor.** Orders arrive in bulk. For each order the processor must: (1) **reserve** the quantity in the inventory (refuse if there is not enough), (2) **charge** the customer's payment (which may be declined or slow), (3) **ship**. If the payment fails, the reserved stock must be **released** again. The processor must handle hundreds of orders concurrently, and report for each one a final status: `SHIPPED`, `OUT_OF_STOCK`, `PAYMENT_DECLINED` or `PAYMENT_TIMEOUT`.

Non-functional rules, the *invariants* that no interleaving may break:

1. **No overselling:** stock is never negative, and the number of units shipped never exceeds the initial stock.
2. **Conservation:** `initial stock = remaining stock + units of shipped orders`, for every SKU.
3. **Completeness:** every order ends with exactly one final status.

## Step 1: Force the race on purpose

The simplest inventory is a map and an `if`. It is correct in a single thread and wrong in many. Because races are normally timing-dependent, the sample below *forces* the unlucky interleaving with a `CyclicBarrier`, so that it fails every single time and you can study it:

```java title="A check-then-act race, forced to happen"
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.CyclicBarrier;

public class Main {
    static final Map<String, Integer> stock = new HashMap<>();
    static final CyclicBarrier bothHaveChecked = new CyclicBarrier(2);

    // Looks fine: check that enough stock exists, then take it.
    static boolean reserveUnsafe(String sku, int qty) throws Exception {
        if (stock.get(sku) >= qty) {                 // 1. check
            bothHaveChecked.await();                 // (forces both threads to finish their check before either acts)
            stock.put(sku, stock.get(sku) - qty);    // 2. act: the check may be stale by now
            return true;
        }
        return false;
    }

    public static void main(String[] args) throws Exception {
        stock.put("lamp", 1);                        // only ONE lamp left
        boolean[] accepted = new boolean[2];

        Thread[] threads = new Thread[2];
        for (int i = 0; i < 2; i++) {
            int id = i;
            threads[i] = new Thread(() -> {
                try {
                    accepted[id] = reserveUnsafe("lamp", 1);
                } catch (Exception e) {
                    throw new RuntimeException(e);
                }
            });
            threads[i].start();
        }
        for (Thread t : threads) {
            t.join();
        }

        int sold = (accepted[0] ? 1 : 0) + (accepted[1] ? 1 : 0);
        System.out.println("one lamp in stock, orders accepted: " + sold);
        System.out.println("stock afterwards: " + stock.get("lamp"));
    }
}
```
```output
one lamp in stock, orders accepted: 2
stock afterwards: -1
```
> Both threads saw 'stock is 1, enough', both decided to sell, both subtracted: two customers were promised one lamp, and the stock is negative. This is a check-then-act race: the check and the action are separate steps, and the world can change in between. In real code there is no barrier, so it happens rarely, under load, and is nearly impossible to reproduce, which is why you must recognise the pattern by reading. (A plain HashMap used by several threads is also not safe on its own: its internal structure can be corrupted.) The fix is to make check and act one atomic step.

## Step 2: Make "check and take" atomic

`ConcurrentHashMap.compute` runs a function on one entry **atomically**: no other thread can change that key while the function runs. Reserving stock is exactly "look at the value, and, only if it is enough, replace it by the smaller value":

```java title="An atomic inventory"
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static class Inventory {
        private final Map<String, Integer> stock = new ConcurrentHashMap<>();

        Inventory(Map<String, Integer> initial) {
            stock.putAll(initial);
        }

        boolean tryReserve(String sku, int qty) {
            boolean[] reserved = {false};
            stock.compute(sku, (key, available) -> {          // atomic per key
                if (available != null && available >= qty) {
                    reserved[0] = true;
                    return available - qty;
                }
                return available;                              // unchanged
            });
            return reserved[0];
        }

        void release(String sku, int qty) {
            stock.merge(sku, qty, Integer::sum);               // atomic add
        }

        int available(String sku) {
            return stock.getOrDefault(sku, 0);
        }
    }

    public static void main(String[] args) throws Exception {
        Inventory inventory = new Inventory(Map.of("lamp", 100));
        AtomicInteger accepted = new AtomicInteger();
        AtomicInteger rejected = new AtomicInteger();

        ExecutorService pool = Executors.newFixedThreadPool(16);
        for (int i = 0; i < 1_000; i++) {                      // ten times more orders than stock
            pool.submit(() -> {
                if (inventory.tryReserve("lamp", 1)) {
                    accepted.incrementAndGet();
                } else {
                    rejected.incrementAndGet();
                }
            });
        }
        pool.shutdown();
        pool.awaitTermination(30, TimeUnit.SECONDS);

        System.out.println("accepted: " + accepted.get() + ", rejected: " + rejected.get());
        System.out.println("stock left: " + inventory.available("lamp"));
    }
}
```
```output
accepted: 100, rejected: 900
stock left: 0
```
> Whatever the interleaving, exactly 100 of the 1,000 concurrent orders are accepted: the numbers are deterministic even though *which* orders win is not. This is the right kind of statement to put in a test. Two more tools are used here: AtomicInteger for the counters (a plain int++ from many threads loses updates), and shutdown plus awaitTermination to wait for the pool to finish (which also guarantees that the workers' writes are visible to the main thread). For a single counter, an AtomicInteger with compareAndSet in a loop would also work; compute is simpler when the value is a map entry.

## Step 3: The pipeline, with compensation and timeouts

Now the whole use case. Each order is an asynchronous pipeline of steps on a **virtual-thread executor** (blocking calls such as payments are cheap there, see [Executors and CompletableFuture](lesson:executors-and-completablefuture)). The domain pieces are small and immutable; the processor chains `CompletableFuture`s; the **payment is simulated**: orders whose id is a multiple of 10 are declined, order 7 is slow and exceeds the timeout.

```java title="The order pipeline"
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

public class Main {
    enum Status { SHIPPED, OUT_OF_STOCK, PAYMENT_DECLINED, PAYMENT_TIMEOUT }

    record Order(int id, String sku, int qty) {
    }

    record Result(Order order, Status status) {
    }

    static class PaymentDeclinedException extends RuntimeException {
    }

    static class Inventory {
        private final Map<String, Integer> stock = new ConcurrentHashMap<>();

        Inventory(Map<String, Integer> initial) {
            stock.putAll(initial);
        }

        boolean tryReserve(String sku, int qty) {
            boolean[] ok = {false};
            stock.compute(sku, (k, v) -> {
                if (v != null && v >= qty) {
                    ok[0] = true;
                    return v - qty;
                }
                return v;
            });
            return ok[0];
        }

        void release(String sku, int qty) {
            stock.merge(sku, qty, Integer::sum);
        }

        int available(String sku) {
            return stock.getOrDefault(sku, 0);
        }
    }

    // The slow, unreliable outside world (simulated)
    static void charge(Order order) {
        try {
            if (order.id() == 7) {
                Thread.sleep(400);                                    // a very slow payment provider
            } else {
                Thread.sleep(5);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        if (order.id() % 10 == 0) {
            throw new PaymentDeclinedException();
        }
    }

    static class OrderProcessor {
        private final Inventory inventory;
        private final ExecutorService executor;

        OrderProcessor(Inventory inventory, ExecutorService executor) {
            this.inventory = inventory;
            this.executor = executor;
        }

        CompletableFuture<Result> process(Order order) {
            return CompletableFuture
                    .supplyAsync(() -> inventory.tryReserve(order.sku(), order.qty()), executor)      // step 1
                    .thenCompose(reserved -> {
                        if (!reserved) {
                            return CompletableFuture.completedFuture(new Result(order, Status.OUT_OF_STOCK));
                        }
                        return CompletableFuture.runAsync(() -> charge(order), executor)               // step 2
                                .orTimeout(100, TimeUnit.MILLISECONDS)
                                .handle((ignored, failure) -> {
                                    if (failure == null) {
                                        return new Result(order, Status.SHIPPED);                      // step 3 (shipping is trivial here)
                                    }
                                    inventory.release(order.sku(), order.qty());                       // compensation
                                    boolean timeout = failure instanceof TimeoutException;
                                    return new Result(order, timeout ? Status.PAYMENT_TIMEOUT : Status.PAYMENT_DECLINED);
                                });
                    });
        }
    }

    public static void main(String[] args) throws Exception {
        Inventory inventory = new Inventory(Map.of("A", 200, "B", 200));
        List<Order> orders = new ArrayList<>();
        for (int id = 1; id <= 200; id++) {
            orders.add(new Order(id, id % 2 == 0 ? "A" : "B", 1));        // 100 orders per SKU
        }

        List<Result> results;
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            OrderProcessor processor = new OrderProcessor(inventory, executor);
            List<CompletableFuture<Result>> futures = orders.stream().map(processor::process).toList();
            results = futures.stream().map(CompletableFuture::join).toList();
        }                                                                  // close() waits for the slow payment thread

        Map<Status, Integer> summary = new EnumMap<>(Status.class);
        for (Result r : results) {
            summary.merge(r.status(), 1, Integer::sum);
        }
        System.out.println("results: " + results.size() + " " + summary);

        int shippedA = (int) results.stream().filter(r -> r.status() == Status.SHIPPED && r.order().sku().equals("A")).count();
        int shippedB = (int) results.stream().filter(r -> r.status() == Status.SHIPPED && r.order().sku().equals("B")).count();
        System.out.println("A: shipped " + shippedA + ", stock left " + inventory.available("A") + ", sum " + (shippedA + inventory.available("A")));
        System.out.println("B: shipped " + shippedB + ", stock left " + inventory.available("B") + ", sum " + (shippedB + inventory.available("B")));
    }
}
```
```output
results: 200 {SHIPPED=179, PAYMENT_DECLINED=20, PAYMENT_TIMEOUT=1}
A: shipped 80, stock left 120, sum 200
B: shipped 99, stock left 101, sum 200
```
> Every order produced exactly one result (completeness), and for each SKU shipped plus remaining equals the initial stock of 200 (conservation): the compensation returned the stock of the 20 declined orders and of the one that timed out. Reading the pipeline: supplyAsync reserves, thenCompose continues with another asynchronous step (or ends early), orTimeout fails the payment future after 100 ms, and handle receives either the result or the failure, which is where the compensation lives. The order of the results list follows the order of the orders, because we joined the futures in sequence, while the work itself ran in parallel and in any order. A timeout does not stop the slow payment: the thread keeps sleeping until it ends, and in a real system the provider might even complete the charge, which is why the payment call needs an idempotency key and a reconciliation job ([Microservices](lesson:microservices-and-distributed-systems)).

## Step 4: Why virtual threads, and what limits concurrency

Each order spends most of its time *waiting* on the payment provider. A platform thread blocked in `sleep` or in an HTTP call wastes a scarce operating-system thread; a **virtual thread** is cheap to block, so you can have thousands in flight. The program below measures the concurrency level reached, with counters instead of clocks, for a pool of four platform threads and for virtual threads:

```java title="How many orders are in flight at once?"
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static int maxInFlight(ExecutorService executor, int orders) throws Exception {
        AtomicInteger inFlight = new AtomicInteger();
        AtomicInteger maxSeen = new AtomicInteger();
        try (executor) {
            for (int i = 0; i < orders; i++) {
                executor.submit(() -> {
                    int now = inFlight.incrementAndGet();
                    maxSeen.accumulateAndGet(now, Math::max);        // atomic "max so far"
                    try {
                        Thread.sleep(50);                             // waiting for the payment provider
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    }
                    inFlight.decrementAndGet();
                });
            }
        }                                                             // close(): waits for all tasks
        return maxSeen.get();
    }

    public static void main(String[] args) throws Exception {
        int withFourThreads = maxInFlight(Executors.newFixedThreadPool(4), 400);
        int withVirtualThreads = maxInFlight(Executors.newVirtualThreadPerTaskExecutor(), 400);

        System.out.println("pool of 4 threads: never more than 4 in flight: " + (withFourThreads <= 4));
        System.out.println("virtual threads: more than 50 in flight at once: " + (withVirtualThreads > 50));
    }
}
```
```output
pool of 4 threads: never more than 4 in flight: true
virtual threads: more than 50 in flight at once: true
```
> With four threads, 400 orders of 50 ms need about 5 seconds, because only four can wait at a time; with virtual threads they all wait together and the batch takes a little over 50 ms. (The program prints only what is guaranteed, never the elapsed times: the first statement is a hard limit of the pool, the second a very safe lower bound for the second pool.) The flip side: unlimited concurrency can overwhelm the thing you are waiting for. The payment provider and the database have limits too, so production code adds a **semaphore** or rate limiter in front of each dependency (a *bulkhead*), which is a one-line change with `java.util.concurrent.Semaphore`.

## Step 5: Test the invariants, not the timing

Concurrent code cannot be tested by comparing an exact output: the interleaving changes from run to run. Instead, run **many** operations from **many** threads and assert the invariants that must hold in *every* interleaving. The test below hammers an inventory from 16 threads with a mix of reservations and releases, and checks conservation and non-negativity:

```java title="A stress test for the invariants" junit deps="junit"
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class InventoryStressTest {
    static class Inventory {
        private final Map<String, Integer> stock = new ConcurrentHashMap<>();

        Inventory(String sku, int initial) {
            stock.put(sku, initial);
        }

        boolean tryReserve(String sku, int qty) {
            boolean[] ok = {false};
            stock.compute(sku, (k, v) -> {
                if (v != null && v >= qty) {
                    ok[0] = true;
                    return v - qty;
                }
                return v;
            });
            return ok[0];
        }

        void release(String sku, int qty) {
            stock.merge(sku, qty, Integer::sum);
        }

        int available(String sku) {
            return stock.get(sku);
        }
    }

    @RepeatedTest(5)
    void conservationHoldsUnderContention() throws Exception {
        Inventory inventory = new Inventory("x", 500);
        AtomicInteger netTaken = new AtomicInteger();                  // reservations minus releases that succeeded
        AtomicInteger negativeObservations = new AtomicInteger();
        int threads = 16;
        CountDownLatch startTogether = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(threads);

        for (int t = 0; t < threads; t++) {
            int seed = t;
            pool.submit(() -> {
                try {
                    startTogether.await();                             // release all threads at the same moment
                } catch (InterruptedException e) {
                    return;
                }
                for (int i = 0; i < 2_000; i++) {
                    if ((i + seed) % 3 == 0 && netTaken.get() > 0) {
                        // give one unit back, but only if we really hold one (reservations counted first)
                        if (netTaken.getAndUpdate(n -> n > 0 ? n - 1 : n) > 0) {
                            inventory.release("x", 1);
                        }
                    } else if (inventory.tryReserve("x", 1)) {
                        netTaken.incrementAndGet();
                    }
                    if (inventory.available("x") < 0) {
                        negativeObservations.incrementAndGet();
                    }
                }
            });
        }
        startTogether.countDown();
        pool.shutdown();
        assertTrue(pool.awaitTermination(30, TimeUnit.SECONDS));

        assertEquals(0, negativeObservations.get(), "stock must never be negative");
        assertEquals(500, inventory.available("x") + netTaken.get(), "units are conserved");
    }

    @Test
    void exactlyTheStockIsSoldWhenDemandIsHigher() throws Exception {
        Inventory inventory = new Inventory("x", 300);
        AtomicInteger sold = new AtomicInteger();
        ExecutorService pool = Executors.newFixedThreadPool(8);
        for (int i = 0; i < 5_000; i++) {
            pool.submit(() -> {
                if (inventory.tryReserve("x", 1)) {
                    sold.incrementAndGet();
                }
            });
        }
        pool.shutdown();
        assertTrue(pool.awaitTermination(30, TimeUnit.SECONDS));

        assertEquals(300, sold.get());
        assertEquals(0, inventory.available("x"));
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ InventoryStressTest ✔
│     ├─ conservationHoldsUnderContention() ✔
│     │  ├─ repetition 1 of 5 ✔
│     │  ├─ repetition 2 of 5 ✔
│     │  ├─ repetition 3 of 5 ✔
│     │  ├─ repetition 4 of 5 ✔
│     │  └─ repetition 5 of 5 ✔
│     └─ exactlyTheStockIsSoldWhenDemandIsHigher() ✔
└─ JUnit Vintage ✔
[         6 tests found           ]
[         6 tests successful      ]
[         0 tests failed          ]
```
> The test starts all threads at the same moment with a latch (to maximise contention), repeats the scenario five times, and asserts two invariants that must hold in every interleaving. If you replace compute by the get-then-put version from step 1, the conservation test fails quickly, which is the proof that it can detect the bug. A stress test cannot prove the absence of races, only increase the chance of finding them; the proof comes from the design (atomic operations, immutability, confinement). Tools such as the JDK's jcstress harness, and thread sanitizers in other ecosystems, explore interleavings systematically.

## Design review: what makes this safe

| Technique | Where it is used here |
|---|---|
| **Atomic compound operation** | `ConcurrentHashMap.compute`/`merge` for reserve and release: check and act in one step |
| **Immutability** | `Order`, `Result`: records shared freely between threads |
| **Confinement** | each order's pipeline touches only its own data, except for the inventory |
| **No shared mutable state except one well-guarded structure** | the inventory is the only contended object |
| **Compensation** | release of stock when the payment fails or times out |
| **Timeouts** | `orTimeout` on the slow dependency; the pipeline always completes |
| **Back pressure / limits** | virtual threads remove the thread limit, so a semaphore must protect the dependencies |
| **Invariant-based tests** | conservation, non-negativity, completeness |

## Common mistakes and gotchas

**Check-then-act on shared state** (`if (map.get(k) > 0) map.put(k, ...)`; `if (!map.containsKey(k)) map.put(k, v)`). Use `compute`, `merge`, `putIfAbsent`, or a lock around both steps. Thread-safe *collections* do not make *sequences of calls* atomic.

**Using `int`, `long` or `HashMap` from several threads** without synchronisation: lost updates, stale reads, corrupted structures. Use atomics, concurrent collections or locks.

**Holding a lock while calling slow code** (payments, HTTP). It serialises everything. Keep critical sections tiny, and never call out to unknown code under a lock.

**Assuming a timeout cancels the work.** `orTimeout` completes the future exceptionally; the underlying call usually keeps running and may succeed. Design for it: idempotency keys, reconciliation, cancellation where supported (interrupt, request cancellation).

**Forgetting compensation on every failure path.** Stock reserved, payment failed, stock not released: the shop slowly "sells out" without selling anything. Test each failure path.

**`CompletableFuture.get`/`join` inside the pipeline stages** on the same limited pool: threads block waiting for tasks that cannot start (a thread-pool deadlock). Chain with `thenCompose`/`thenCombine` instead.

**Swallowed exceptions in tasks.** `executor.submit(runnable)` hides exceptions inside the returned `Future`; if nobody calls `get`, they vanish. Handle failures in the pipeline (`handle`, `exceptionally`) and log them.

**Shared `SimpleDateFormat`, `Random`-based test data and other non-thread-safe helpers.** Check the thread-safety note in the Javadoc of anything shared.

**Unbounded queues and unbounded concurrency.** A fixed pool with an unbounded queue hides overload until memory runs out; virtual threads make it easy to start a million tasks that all hit the same database. Add limits.

**Testing with `Thread.sleep` to "wait until it is done".** Use latches, `awaitTermination`, `join` and futures; sleeping makes tests slow and still flaky.

**Printing from many threads and comparing the output.** Ordering is not deterministic; collect results and assert on aggregates.

**Visibility.** A plain field written by one thread may never be seen by another. Join, futures, `volatile`, atomics and locks create the needed *happens-before* edges ([Synchronization and the Memory Model](lesson:synchronization-and-the-memory-model)).

## Under the hood

**What `compute` guarantees.** `ConcurrentHashMap` locks the **bin** (the bucket's first node) that holds the key while the remapping function runs, so no other thread can modify that key's mapping in between: the read of the old value, the decision and the write form one atomic step relative to other operations on the same key. Different keys in different bins proceed in parallel, which is why the map scales. The consequence for you: the remapping function must be short, must not touch the same map, and must be free of side effects other than the result, because it may be waiting inside a lock (and, in older versions, could be retried).

**The `CompletableFuture` chain.** `supplyAsync(...).thenCompose(...).handle(...)` builds a graph of *stages*; each stage registers itself as a dependent of the previous one. When a stage completes, the completing thread (a pool or virtual thread) runs the dependents it can run directly or hands them to the executor (for the `Async` variants). Nothing blocks while waiting for the payment: the future is simply completed later by whichever thread finishes `charge`. `orTimeout` schedules a task on a tiny shared daemon scheduler thread that completes the future with a `TimeoutException` after the delay unless it completed earlier; it does not interrupt the worker.

**Virtual threads.** A virtual thread is a Java object holding a stack that lives on the heap; it is *mounted* on one of a few **carrier** platform threads while it runs, and when it blocks in `sleep`, I/O or a `java.util.concurrent` lock, its stack is copied off the carrier and the carrier is free to run another virtual thread. This is why 400 sleeping orders need almost no operating-system threads. A virtual thread blocked inside `synchronized` code or a native call can *pin* its carrier; for locks prefer `ReentrantLock` in code on hot virtual-thread paths ([Threads and Concurrency Basics](lesson:threads-and-concurrency-basics)).

**Why `try (executor)` waits.** Since Java 19, `ExecutorService` is `AutoCloseable`: `close()` calls `shutdown()` and then waits until all submitted tasks have finished, which also gives the happens-before edge that makes the tasks' writes visible to the thread that continues after the `try` block.

**Why the stress test needs a start latch.** Threads that start one after another often finish their work before the next one starts, hiding any race. Releasing them together through a `CountDownLatch` maximises the overlap, and the repetition runs the scenario again under different schedules.

## Best practices

* **Prefer no shared mutable state**: immutable records, confinement to one thread, message passing.
* Where state must be shared, give it **one owner** and **atomic operations** (`compute`, `merge`, atomics, a lock held briefly); remember that compound check-then-act steps need atomicity too.
* Use **`CompletableFuture`** or structured task scopes to compose asynchronous steps; handle failure in the chain; apply **timeouts** to every external call and **compensate** every failure path.
* Use **virtual threads** for blocking I/O-heavy work, and **limit** concurrency towards each dependency (semaphore, rate limiter, bulkhead).
* **Test invariants** under many threads and many repetitions; start threads together; never assert on timing or on a specific interleaving.
* **Measure** (counters, metrics, JFR) rather than guess where time or contention is ([Performance and Profiling](lesson:performance-and-profiling)); keep critical sections short.
* Document the **thread-safety** of every class (immutable, thread-safe, not thread-safe), as the JDK does.

## Practice

**Exercise 1.** Why is this "thread-safe" counter still wrong, and how do you fix it?

```java no-run
private final Map<String, Integer> counts = new ConcurrentHashMap<>();

void hit(String key) {
    counts.put(key, counts.getOrDefault(key, 0) + 1);
}
```

:::solution
Each call is atomic, but the *sequence* get-then-put is not: two threads read the same old value and both write old + 1, losing an update. Use one atomic operation: `counts.merge(key, 1, Integer::sum)` (or a `ConcurrentHashMap<String, LongAdder>` with `computeIfAbsent(key, k -> new LongAdder()).increment()` for very hot keys).
:::

**Exercise 2.** In the pipeline, what happens to the stock if the payment *succeeds* but the program crashes before shipping? What would you add?

:::solution
The units stay reserved and the customer is charged, but nothing ships and nothing remembers the order, because all state is in memory. A production system persists the order's state (`RESERVED`, `PAID`, `SHIPPED`) in a database in each step (a durable saga), so that after a restart a recovery job continues unfinished orders, and uses idempotency keys so that repeating a step is harmless ([Microservices](lesson:microservices-and-distributed-systems)).
:::

**Exercise 3.** Write a program that processes 1,000 `increment` tasks on a shared `int[] counter = {0}` with 8 threads, once **without** synchronisation and once with `AtomicInteger`, and prints whether the unsafe version *can* lose updates. Why is it wrong to print the unsafe final value in a lesson or a test?

:::hint
Print `safe == 1000` (always true), and for the unsafe counter only `unsafe <= 1000` (always true); never the exact number.
:::

:::solution
```java title="Lost updates"
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws Exception {
        int[] unsafe = {0};
        AtomicInteger safe = new AtomicInteger();

        ExecutorService pool = Executors.newFixedThreadPool(8);
        for (int i = 0; i < 1_000; i++) {
            pool.submit(() -> {
                unsafe[0]++;                          // read, add, write: three steps, not atomic
                safe.incrementAndGet();               // one atomic step
            });
        }
        pool.shutdown();
        pool.awaitTermination(30, TimeUnit.SECONDS);

        System.out.println("safe counter is exact: " + (safe.get() == 1_000));
        System.out.println("unsafe counter never above the true value: " + (unsafe[0] <= 1_000));
    }
}
```
```output
safe counter is exact: true
unsafe counter never above the true value: true
```
The unsafe result depends on the machine, the load and the JIT, so its exact value (often 1,000 with this little work, sometimes less) must never appear in expected output: a test would pass today and fail next week. Only properties that hold for every interleaving are worth asserting.
:::

**Exercise 4.** The pipeline releases stock in `handle`. Where could a *double release* happen if you were to add a retry of the whole order after a timeout, and how do you prevent it?

:::solution
If a timed-out order is retried while the first attempt is still in flight, both attempts could fail and each release the same units (or the first could release and the second succeed and ship, leaving the stock inflated). Prevent it by giving each order a unique id and an explicit **state** that is changed atomically (`RESERVED` → `RELEASED` only once, e.g. with `ConcurrentHashMap.replace(id, RESERVED, RELEASED)` or a database `UPDATE ... WHERE state = 'RESERVED'`); release only if the transition succeeds.
:::

**Mini-challenge: limit the payment concurrency.** Add a `Semaphore` with 10 permits around the payment call so that at most 10 payments are in progress at any moment, process 100 orders on virtual threads where each payment takes 20 ms, and print whether the maximum observed concurrency was at most 10 and at least 2.

:::hint
`semaphore.acquire()` before the call and `release()` in a `finally`; track the maximum with an `AtomicInteger` and `accumulateAndGet`.
:::

:::solution
```java title="A bulkhead for the payment provider"
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static final Semaphore permits = new Semaphore(10);
    static final AtomicInteger inFlight = new AtomicInteger();
    static final AtomicInteger maxSeen = new AtomicInteger();

    static void chargeLimited() throws InterruptedException {
        permits.acquire();                                       // wait for one of the 10 permits
        try {
            int now = inFlight.incrementAndGet();
            maxSeen.accumulateAndGet(now, Math::max);
            Thread.sleep(20);                                    // the payment call
            inFlight.decrementAndGet();
        } finally {
            permits.release();
        }
    }

    public static void main(String[] args) throws Exception {
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 100; i++) {
                executor.submit(() -> {
                    try {
                        chargeLimited();
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    }
                });
            }
        }
        System.out.println("never more than 10 payments at once: " + (maxSeen.get() <= 10));
        System.out.println("but more than one at a time: " + (maxSeen.get() >= 2));
    }
}
```
```output
never more than 10 payments at once: true
but more than one at a time: true
```
Virtual threads make it cheap to wait for a permit, so the semaphore is the *only* limit. The counter is decremented before the permit is released, so the measured maximum can never exceed the permits.
:::

## Quick quiz

**1.** What is a check-then-act race?

:::answer
A sequence where a decision is based on a read (the check) and then acted upon (the write) as two separate steps, so that another thread can change the state in between and invalidate the decision.
:::

**2.** Why does `ConcurrentHashMap.compute` fix the overselling bug, while `ConcurrentHashMap.get` followed by `put` does not?

:::answer
`compute` performs the read, the decision and the write atomically for that key, whereas get-then-put are two separate atomic operations with a gap between them in which other threads can interleave.
:::

**3.** How do you test concurrent code reliably?

:::answer
Run many operations from many threads (started together, repeated) and assert invariants that must hold for every interleaving, such as conservation and non-negativity, instead of exact outputs or timings.
:::

**4.** Does `orTimeout` stop the running task?

:::answer
No. It completes the future exceptionally after the delay; the task usually keeps running unless it supports cancellation, so the design must tolerate late completion (idempotency, reconciliation).
:::

**5.** Why might you still need a semaphore when using virtual threads?

:::answer
Because virtual threads remove the limit on concurrent threads, but the resources they call (database, payment provider) still have capacity limits; a semaphore (bulkhead) bounds the number of concurrent calls to each.
:::

## Interview corner

* What is a race condition? Give an example and a fix. (Extremely common.) *Check-then-act, lost update; atomics, locks, `compute`.*
* `synchronized` versus `ReentrantLock` versus atomics versus concurrent collections: when each? (Very common.)
* How would you design an inventory/booking system so it never oversells? (Very common LLD question.) *Atomic reserve; database row lock or conditional update `UPDATE ... SET stock = stock - ? WHERE stock >= ?`; compensation.*
* What is `CompletableFuture` and how do you handle errors and timeouts? (Common.)
* What are virtual threads and when would you not use them? (Common in modern interviews.) *Blocking I/O scale; pinning, CPU-bound work, thread-locals, limits on dependencies.*
* How do you test multi-threaded code? (Senior.) *Invariants, stress tests, latches, jcstress, avoiding sleeps.*
* What is a deadlock and how do you avoid it? *Lock ordering, timeouts (`tryLock`), fewer locks.*
* What does happens-before mean? *The Java Memory Model's visibility guarantee.*
* How do you make this system survive a crash? (Senior.) *Persist state, idempotency, outbox, saga recovery.*

## Summary

* The classic bug is the **check-then-act race**; forcing it with a barrier makes the failure visible and deterministic. The fix is to make check and act **one atomic operation** (`compute`, `merge`, atomics, or a lock around both).
* Compose the work as an **asynchronous pipeline** with `CompletableFuture`: reserve, charge with a **timeout**, ship, and **compensate** on every failure path.
* **Virtual threads** make blocking waits cheap and concurrency high; limit calls to each dependency with a semaphore.
* Test **invariants** (no overselling, conservation, completeness) under contention and repetition, never exact interleavings or timings; stress tests find bugs but only good design proves safety.
* In a real system the state would be durable and steps idempotent, so that crashes and retries are harmless.

This is the end of the Phase C curriculum. The Interview Prep Track follows: start with the [Behavioural Interview Guide](lesson:behavioural-interview-guide) and the cheat sheets.

## References

* Brian Goetz et al., *Java Concurrency in Practice* (book), chapters 2 to 5, 15
* [Java SE 25 API: `java.util.concurrent`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html) and [`CompletableFuture`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CompletableFuture.html)
* [JEP 444: Virtual Threads](https://openjdk.org/jeps/444)
* [OpenJDK jcstress: Java Concurrency Stress tests](https://github.com/openjdk/jcstress)
* Martin Fowler, [Patterns of Distributed Systems](https://martinfowler.com/articles/patterns-of-distributed-systems/): idempotent receiver, retry, reservation
