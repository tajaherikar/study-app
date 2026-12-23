---
title: Executors, Futures and CompletableFuture
description: Run tasks on thread pools with ExecutorService, get results with Callable and Future, schedule work, size pools sensibly, and compose asynchronous steps with CompletableFuture.
difficulty: ADVANCED
estimatedTime: 100
order: 41
---

## Why this matters

Creating a thread by hand for every task is wasteful and hard to control: no limit on how many run at once, no easy way to get a result back, no central place to handle failures or shut down cleanly. The **Executor framework** (`java.util.concurrent`, Java 5) separates *what to run* (a task) from *how to run it* (a pool of threads), and **`CompletableFuture`** (Java 8) lets you chain asynchronous steps without blocking. Nearly every server-side Java application, including every Spring service, uses these. Interviewers ask about pool types, what happens when the queue fills up, and how to combine futures.

## Prerequisites

* [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics): threads, `join`, interruption, virtual threads.
* [Synchronization and the Java Memory Model](lesson:synchronization-and-the-memory-model): why shared state is dangerous.
* [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces): tasks and callbacks are lambdas.
* [Exceptions](lesson:exceptions): failures travel inside futures.

## Concept: Executor, ExecutorService and thread pools

An **`Executor`** runs tasks: `executor.execute(runnable)`. An **`ExecutorService`** adds lifecycle management and results: `submit`, `invokeAll`, `shutdown`, `awaitTermination`. A **thread pool** keeps a set of worker threads alive and feeds them tasks from a queue, so threads are reused instead of created per task.

You obtain pools from the factory class `Executors`:

| Factory | What you get |
|---|---|
| `newFixedThreadPool(n)` | exactly `n` threads, unbounded queue |
| `newCachedThreadPool()` | creates threads on demand, reuses idle ones, no upper limit |
| `newSingleThreadExecutor()` | one thread; tasks run strictly in order |
| `newScheduledThreadPool(n)` | delayed and periodic tasks |
| `newVirtualThreadPerTaskExecutor()` | a new **virtual thread** per task (Java 21), no pooling |
| `newWorkStealingPool()` | a `ForkJoinPool` sized to the CPU count |

Since Java 19 `ExecutorService` is `AutoCloseable`: `close()` waits for submitted tasks to finish, so **try-with-resources** is the tidy way to use one.

## Concept: Runnable, Callable and Future

* `Runnable.run()` returns nothing and cannot throw checked exceptions.
* **`Callable<V>.call()`** returns a value and may throw `Exception`.
* `submit(callable)` returns a **`Future<V>`**: a handle for a result that may not exist yet. `get()` **blocks** until it does, `get(timeout, unit)` waits at most that long, `isDone()` polls and `cancel(true)` tries to stop the task (by interrupting it). If the task threw, `get()` throws an **`ExecutionException`** with the original exception as its cause.

## Concept: Sizing pools

* **CPU-bound** work (computation): about as many threads as cores (`Runtime.getRuntime().availableProcessors()`), because more threads only add switching.
* **Blocking** work (I/O, remote calls): many more threads, or virtual threads. A rough rule: threads ≈ cores × (1 + wait time ÷ compute time).
* Queues: an **unbounded** queue (fixed pool default) can hide overload until memory runs out. Production code often builds a `ThreadPoolExecutor` directly with a **bounded** queue and a **rejection policy**.

## Concept: CompletableFuture

A `CompletableFuture<T>` is a future you can also **complete yourself** and, above all, **chain**:

| Method | What it does |
|---|---|
| `supplyAsync(supplier[, executor])` / `runAsync` | start an asynchronous task |
| `thenApply(fn)` | transform the result (like `map`) |
| `thenCompose(fn)` | `fn` returns another future (like `flatMap`) |
| `thenCombine(other, fn)` | combine two independent futures |
| `thenAccept(consumer)` / `thenRun` | do something with / after the result |
| `exceptionally(fn)` / `handle((r, e) -> ...)` / `whenComplete` | deal with failure |
| `allOf(...)` / `anyOf(...)` | wait for all / the first |
| `join()` / `get()` | wait for the result (`join` throws unchecked `CompletionException`) |
| `orTimeout`, `completeOnTimeout` (Java 9) | time limits |

Always pass **your own executor** to the `...Async` methods for real work; by default they use the shared `ForkJoinPool.commonPool()`, which is sized for CPU-bound work and must not be filled with blocking calls.

## Code examples

### A pool and its results

```java title="submit and Future.get"
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Main {
    public static void main(String[] args) throws InterruptedException, ExecutionException {
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Callable<Integer> square = () -> 7 * 7;
            Future<Integer> result = pool.submit(square);
            Future<String> text = pool.submit(() -> "hello".toUpperCase());

            System.out.println(result.get());
            System.out.println(text.get());
            System.out.println(result.isDone());
        }
        System.out.println("pool closed");
    }
}
```
```output
49
HELLO
true
pool closed
```
> submit returns immediately with a Future; get() waits for the value. The try-with-resources block calls close(), which waits for running tasks to finish and then stops the worker threads, so the program can exit. Forgetting to shut a fixed pool down is a classic reason why a Java program never terminates: its worker threads are non-daemon.

### Many tasks at once: invokeAll

```java title="invokeAll keeps the order of the tasks"
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Main {
    public static void main(String[] args) throws InterruptedException, ExecutionException {
        List<Callable<String>> tasks = new ArrayList<>();
        for (int i = 1; i <= 5; i++) {
            final int n = i;
            tasks.add(() -> {
                Thread.sleep(50L * (6 - n));          // the first task is the slowest
                return "task " + n;
            });
        }

        try (ExecutorService pool = Executors.newFixedThreadPool(5)) {
            for (Future<String> f : pool.invokeAll(tasks)) {
                System.out.println(f.get());
            }
        }
    }
}
```
```output
task 1
task 2
task 3
task 4
task 5
```
> invokeAll blocks until every task is done and returns the futures in the same order as the input, regardless of the completion order (task 5 finishes first here). The slowest task decides the total time, about 250 ms, not the sum of all the sleeps.

### Exceptions inside tasks

```java title="ExecutionException wraps the cause"
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Main {
    public static void main(String[] args) throws InterruptedException, ExecutionException {
        try (ExecutorService pool = Executors.newSingleThreadExecutor()) {
            Future<Integer> f = pool.submit(() -> {
                if (true) {
                    throw new IllegalStateException("task failed");
                }
                return 1;
            });
            try {
                f.get();
            } catch (ExecutionException e) {
                System.out.println("cause: " + e.getCause());
            }
            System.out.println("pool still usable: " + pool.submit(() -> 2).get());
        }
    }
}
```
```output
cause: java.lang.IllegalStateException: task failed
pool still usable: 2
```
> An exception thrown by a task never reaches the submitting thread directly: it is captured in the Future and rethrown by get() wrapped in an ExecutionException, so always inspect getCause(). If you submit a task and never call get(), the failure is silently lost. A failed task does not kill the worker thread of the pool.

### Timeouts and cancellation

```java title="get with a timeout, then cancel"
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.CancellationException;
import java.util.concurrent.atomic.AtomicBoolean;

public class Main {
    public static void main(String[] args) throws InterruptedException, ExecutionException {
        AtomicBoolean sawInterrupt = new AtomicBoolean();
        try (ExecutorService pool = Executors.newSingleThreadExecutor()) {
            Future<String> slow = pool.submit(() -> {
                try {
                    Thread.sleep(60_000);
                    return "finally";
                } catch (InterruptedException e) {
                    sawInterrupt.set(true);
                    throw e;
                }
            });

            try {
                slow.get(100, TimeUnit.MILLISECONDS);
            } catch (TimeoutException e) {
                System.out.println("timed out, cancelling");
                System.out.println("cancel returned " + slow.cancel(true));
            }
            System.out.println("cancelled=" + slow.isCancelled());
            try {
                slow.get();
            } catch (CancellationException e) {
                System.out.println("get after cancel throws CancellationException");
            }
        }
        System.out.println("task saw the interruption: " + sawInterrupt.get());
    }
}
```
```output
timed out, cancelling
cancel returned true
cancelled=true
get after cancel throws CancellationException
task saw the interruption: true
```
> A timeout on get() does not stop the task; it only stops waiting. cancel(true) interrupts the worker, and the sleeping task wakes up with an InterruptedException (we record that in a flag, which we read only after close() has waited for the task to end). Tasks must be written to respond to interruption for cancellation to work, as in the previous lesson.

### Thread factories and shutdown

```java title="Naming threads and shutting down"
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException, ExecutionException {
        AtomicInteger counter = new AtomicInteger(1);
        ExecutorService pool = Executors.newFixedThreadPool(1,
                runnable -> new Thread(runnable, "worker-" + counter.getAndIncrement()));

        Future<String> name = pool.submit(() -> Thread.currentThread().getName());
        System.out.println("running on " + name.get());

        pool.shutdown();                                     // no new tasks, finish the queued ones
        System.out.println("shutdown requested: " + pool.isShutdown());
        System.out.println("terminated in time: " + pool.awaitTermination(5, TimeUnit.SECONDS));

        try {
            pool.execute(() -> { });
        } catch (RejectedExecutionException e) {
            System.out.println("rejected after shutdown");
        }
    }
}
```
```output
running on worker-1
shutdown requested: true
terminated in time: true
rejected after shutdown
```
> shutdown() lets queued tasks finish but accepts no new ones; shutdownNow() additionally interrupts running tasks and returns the tasks that never started. awaitTermination waits for the pool to finish. Naming the threads with a ThreadFactory is the single most useful thing for debugging thread dumps.

### Scheduled tasks

```java title="ScheduledExecutorService"
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(1);

        ScheduledFuture<String> once = scheduler.schedule(() -> "delayed hello", 50, TimeUnit.MILLISECONDS);
        try {
            System.out.println(once.get());
        } catch (Exception e) {
            System.out.println("unexpected " + e);
        }

        AtomicInteger ticks = new AtomicInteger();
        CountDownLatch threeTicks = new CountDownLatch(3);
        scheduler.scheduleAtFixedRate(() -> {
            ticks.incrementAndGet();
            threeTicks.countDown();
        }, 0, 20, TimeUnit.MILLISECONDS);

        threeTicks.await();
        scheduler.shutdownNow();
        System.out.println("at least three ticks: " + (ticks.get() >= 3));
    }
}
```
```output
delayed hello
at least three ticks: true
```
> schedule runs a task once after a delay, scheduleAtFixedRate repeats it at a constant rate (scheduleWithFixedDelay waits a fixed time between the end of one run and the start of the next). A periodic task that throws an exception is silently cancelled, so catch exceptions inside it. A CountDownLatch is a one-shot gate: await() blocks until countDown() has been called three times (it gets its own section in the next lesson). The tick count is at least three, but not exactly, since more runs can happen before shutdown.

### One virtual thread per task

```java title="newVirtualThreadPerTaskExecutor"
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Main {
    public static void main(String[] args) throws InterruptedException, ExecutionException {
        List<Future<Integer>> futures = new ArrayList<>();
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 1; i <= 1_000; i++) {
                final int n = i;
                futures.add(executor.submit(() -> {
                    Thread.sleep(20);                // pretend to wait for a remote service
                    return n;
                }));
            }
        }
        long sum = 0;
        for (Future<Integer> f : futures) {
            sum += f.get();
        }
        System.out.println(sum);
    }
}
```
```output
500500
```
> A thousand tasks that each block for 20 ms finish in roughly 20 ms in total, because a virtual thread costs almost nothing while blocked. The same code with a fixed pool of 10 threads would take about two seconds. Do not put virtual threads in a pool: the executor simply starts a fresh one for every task.

### CompletableFuture basics

```java title="Chaining asynchronous steps"
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class Main {
    public static void main(String[] args) {
        try (ExecutorService pool = Executors.newFixedThreadPool(3)) {
            CompletableFuture<Integer> price = CompletableFuture.supplyAsync(() -> 100, pool);
            CompletableFuture<Double> rate = CompletableFuture.supplyAsync(() -> 0.25, pool);

            CompletableFuture<String> message = price
                    .thenCombine(rate, (p, r) -> p * (1 + r))
                    .thenApply(total -> "total = " + total);

            System.out.println(message.join());

            CompletableFuture<Integer> composed = CompletableFuture
                    .supplyAsync(() -> "42", pool)
                    .thenCompose(text -> CompletableFuture.supplyAsync(() -> Integer.parseInt(text) + 1, pool));
            System.out.println(composed.join());

            CompletableFuture<Void> done = CompletableFuture
                    .supplyAsync(() -> "ready", pool)
                    .thenAccept(value -> System.out.println("consumed " + value));
            done.join();
        }
    }
}
```
```output
total = 125.0
43
consumed ready
```
> thenApply transforms a result, thenCompose flattens a step that itself returns a future (like flatMap), and thenCombine merges two independent futures, which here run in parallel. Nothing blocks until join(), which waits for the final result. The dependent steps run when their inputs complete, on whichever thread finishes the previous stage.

### Error handling in a pipeline

```java title="exceptionally, handle and join"
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;

public class Main {
    public static void main(String[] args) {
        CompletableFuture<Integer> failing = CompletableFuture.supplyAsync(() -> 10 / (args.length));

        System.out.println(failing.exceptionally(ex -> -1).join());

        System.out.println(failing.handle((value, ex) ->
                ex == null ? "ok " + value : "failed with " + ex.getCause().getMessage()).join());

        try {
            failing.join();
        } catch (CompletionException e) {
            System.out.println("join threw CompletionException caused by " + e.getCause().getClass().getSimpleName());
        }

        CompletableFuture<Integer> recovered = failing
                .thenApply(v -> v * 2)                 // skipped, the stage already failed
                .exceptionally(ex -> 0);
        System.out.println(recovered.join());
    }
}
```
```output
-1
failed with / by zero
join threw CompletionException caused by ArithmeticException
0
```
> If a stage fails, every dependent stage is skipped and the exception flows downstream until something handles it. exceptionally gives a replacement value; handle sees both the result and the exception (exactly one is non-null) and whenComplete observes without changing the outcome. The exception reaching a callback is wrapped in a CompletionException, so look at getCause(). join() throws it unchecked while get() throws the checked ExecutionException.

### Waiting for several futures

```java title="allOf and a timeout"
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

public class Main {
    static CompletableFuture<String> fetch(String name, long delayMs) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                Thread.sleep(delayMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return name;
        });
    }

    public static void main(String[] args) {
        List<CompletableFuture<String>> futures = List.of(fetch("users", 60), fetch("orders", 30), fetch("stock", 10));

        CompletableFuture.allOf(futures.toArray(new CompletableFuture[0])).join();
        List<String> results = futures.stream().map(CompletableFuture::join).toList();
        System.out.println(results);

        System.out.println(CompletableFuture.anyOf(fetch("slow", 500), fetch("fast", 5)).join());

        String fallback = fetch("very slow", 2_000)
                .completeOnTimeout("default", 50, TimeUnit.MILLISECONDS)
                .join();
        System.out.println(fallback);
    }
}
```
```output
[users, orders, stock]
fast
default
```
> allOf finishes when every future has finished, and the results are then read with join (instant now), in the order of the list. anyOf returns the first to complete. completeOnTimeout supplies a default value if the future is not done in time (orTimeout would fail it with a TimeoutException instead). The default executor threads are daemon threads, so the abandoned two-second task does not keep the JVM alive.

### Sequential versus parallel timing

```java title="Parallel tasks overlap their waiting"
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class Main {
    static String slowCall(String name) {
        try {
            Thread.sleep(200);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return name;
    }

    public static void main(String[] args) {
        long start = System.nanoTime();
        for (String name : List.of("a", "b", "c", "d")) {
            slowCall(name);
        }
        long sequentialMs = (System.nanoTime() - start) / 1_000_000;

        start = System.nanoTime();
        try (ExecutorService pool = Executors.newFixedThreadPool(4)) {
            List<CompletableFuture<String>> all = List.of("a", "b", "c", "d").stream()
                    .map(n -> CompletableFuture.supplyAsync(() -> slowCall(n), pool))
                    .toList();
            all.forEach(CompletableFuture::join);
        }
        long parallelMs = (System.nanoTime() - start) / 1_000_000;

        System.out.println("sequential >= 800 ms: " + (sequentialMs >= 800));
        System.out.println("parallel well under 800 ms: " + (parallelMs < 600));
    }
}
```
```output
sequential >= 800 ms: true
parallel well under 800 ms: true
```
> Four calls of 200 ms each take about 800 ms one after another but about 200 ms when they wait at the same time. The exact numbers vary by machine, so the program prints only comparisons that are always true. Note the stream is collected into a list first, which starts all the tasks; joining inside the same lazy stream pipeline would wait for each task before starting the next and make it sequential again.

### ThreadPoolExecutor and rejection

```java title="A bounded queue and a rejection policy"
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        ThreadPoolExecutor pool = new ThreadPoolExecutor(
                1, 1, 0, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(1),                     // room for one waiting task
                new ThreadPoolExecutor.AbortPolicy());           // the default: throw when full

        CountDownLatch release = new CountDownLatch(1);
        Runnable blocked = () -> {
            try {
                release.await();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        };

        pool.execute(blocked);                                   // runs on the single worker
        pool.execute(blocked);                                   // waits in the queue
        try {
            pool.execute(blocked);                               // no worker, queue full
        } catch (RejectedExecutionException e) {
            System.out.println("third task rejected");
        }

        release.countDown();
        pool.shutdown();
        System.out.println(pool.awaitTermination(5, TimeUnit.SECONDS));
        System.out.println("completed tasks: " + pool.getCompletedTaskCount());
    }
}
```
```output
third task rejected
true
completed tasks: 2
```
> The pool grows to its core size first, then fills the queue, and only then adds threads up to the maximum size (here the same, 1); beyond that the rejection policy applies. AbortPolicy throws, CallerRunsPolicy makes the submitting thread run the task itself (a natural back-pressure), DiscardPolicy drops silently and DiscardOldestPolicy drops the oldest queued one. Executors.newFixedThreadPool hides this behind an unbounded queue, which never rejects but can exhaust memory under overload.

## Common mistakes and gotchas

**Not shutting down a pool.** Non-daemon workers keep the JVM running. Use try-with-resources or `shutdown()` in a `finally`.

**Ignoring the `Future`.** A failure inside a submitted task is lost unless someone calls `get()`. Log inside the task, or handle failures in the `CompletableFuture` chain.

**Blocking with `get()` immediately after every `submit`.** It makes the code sequential. Submit all tasks first, then collect.

**Using `execute` and expecting results or exceptions.** Use `submit`/`Future` or `CompletableFuture`.

**Unbounded queues and unbounded pools.** `newFixedThreadPool` has an unbounded queue; `newCachedThreadPool` may create thousands of threads. Size and bound them deliberately.

**Wrong pool size.** Too many threads for CPU work wastes time in context switches; too few for blocking calls leaves cores idle.

**Deadlocks from tasks waiting for other tasks in the same pool.** A pool of one thread running a task that submits and `get()`s another task hangs forever.

**Blocking the common pool.** `supplyAsync(blockingCall)` without an executor fills `ForkJoinPool.commonPool()`, which parallel streams share.

**Calling `join()` on a stream-created future inside the same pipeline.** It serialises the work.

**Swallowed `InterruptedException`.** Restore the flag or rethrow.

**Mutating shared state from tasks.** Pools do not make code thread-safe.

**`ThreadLocal` values leaking across tasks on pooled threads.** Always `remove()`.

**Periodic tasks that throw.** The schedule silently stops; catch exceptions inside the task.

**Assuming `shutdown()` waits.** It only stops accepting tasks. Call `awaitTermination` (or `close()`).

## Under the hood

**`ThreadPoolExecutor` is the engine.** The factory methods are thin wrappers around it: `newFixedThreadPool(n)` is `new ThreadPoolExecutor(n, n, 0L, MILLISECONDS, new LinkedBlockingQueue<>())`. Its algorithm on `execute(task)`: (1) if fewer than `corePoolSize` workers are running, start a new worker with this task; (2) else try to put the task in the queue; (3) if the queue is full, start a new worker up to `maximumPoolSize`; (4) else call the rejection handler. Idle workers above the core size die after `keepAliveTime`.

**Workers loop on the queue.** Each worker thread runs `while ((task = queue.take()) != null) task.run()`. A `submit` wraps the callable in a `FutureTask`, which stores the outcome (value or exception) in a field and wakes the threads waiting in `get()`. That is why exceptions arrive wrapped at `get()` time and the worker survives.

**`FutureTask` states.** NEW, COMPLETING, NORMAL, EXCEPTIONAL, CANCELLED, INTERRUPTING, INTERRUPTED. `cancel(true)` interrupts the runner thread; `cancel(false)` only prevents a not-yet-started task from running.

**`CompletableFuture` is a linked stack of callbacks.** Each stage is a node holding a dependent action. When a future completes, it runs (or hands to an executor) the stack of dependents. A stage without the `Async` suffix runs on the thread that completed the previous stage (or on the caller, if it was already complete); with `Async` it is submitted to an executor each time.

**The common pool.** `ForkJoinPool.commonPool()` has `availableProcessors() - 1` workers (at least 1) by default, uses work stealing, and its threads are daemon threads. It is shared by `CompletableFuture`'s default async methods and parallel streams.

**Virtual-thread executors** have no queue and no pool size: `newVirtualThreadPerTaskExecutor()` creates a virtual thread for each task and `close()` waits for all of them. Limit concurrency to protect downstream resources with a `Semaphore`, not with the pool size.

**Fork/join and work stealing.** `ForkJoinPool` gives each worker its own deque; a worker takes its own newest tasks, and an idle worker steals the oldest task of another worker. It suits recursive divide and conquer tasks (`RecursiveTask`), which is what parallel streams and `Arrays.parallelSort` use.

**Back-pressure.** A bounded queue plus `CallerRunsPolicy` slows producers down when consumers fall behind. An unbounded queue turns overload into out-of-memory errors.

## Best practices

* Use an **`ExecutorService` in try-with-resources**, or always `shutdown()` it.
* Choose the pool for the work: **cores** for CPU-bound, **more threads or virtual threads** for blocking.
* Prefer a **bounded queue and an explicit rejection policy** in production services.
* **Name your threads** with a `ThreadFactory`.
* Always **handle failures**: call `get()`, use `handle`/`exceptionally`, or log inside the task.
* Give `CompletableFuture`'s `...Async` methods **your own executor** for blocking work.
* Add **timeouts** (`get(timeout)`, `orTimeout`, `completeOnTimeout`) to every remote call.
* Never have tasks **wait for other tasks of the same pool**.
* Keep tasks **short, independent and interruptible**.
* Make cancellation work: check `Thread.interrupted()` or use interruptible blocking calls.
* Prefer **immutable inputs and results** passed between tasks.

## Practice

**Exercise 1.** Use a fixed pool of 3 threads to compute `n * n` for `n` from 1 to 6, collect the futures, and print the results in order.

:::solution
```java
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Main {
    public static void main(String[] args) throws InterruptedException, ExecutionException {
        List<Future<Integer>> futures = new ArrayList<>();
        try (ExecutorService pool = Executors.newFixedThreadPool(3)) {
            for (int i = 1; i <= 6; i++) {
                final int n = i;
                futures.add(pool.submit(() -> n * n));
            }
        }
        List<Integer> squares = new ArrayList<>();
        for (Future<Integer> f : futures) {
            squares.add(f.get());
        }
        System.out.println(squares);
    }
}
```
```output
[1, 4, 9, 16, 25, 36]
```
All six tasks are submitted before the first `get()`, so they run concurrently, and reading the futures in submission order gives the results in order.
:::

**Exercise 2.** What is wrong with this loop, and how do you fix it so that the three one-second tasks run concurrently?

```java no-run
for (int i = 0; i < 3; i++) {
    Future<String> f = pool.submit(() -> slowCall());
    System.out.println(f.get());
}
```

:::solution
`get()` blocks immediately after each `submit`, so the next task is not submitted until the previous one is finished: the total time is three seconds. Submit all tasks first, and collect the results afterwards:

```java no-run
List<Future<String>> futures = new ArrayList<>();
for (int i = 0; i < 3; i++) {
    futures.add(pool.submit(() -> slowCall()));
}
for (Future<String> f : futures) {
    System.out.println(f.get());
}
```
Now all three run at the same time (given at least three worker threads) and the total time is about one second. `invokeAll` does the same in one call.
:::

**Exercise 3.** Make `supplyAsync(() -> 1 / 0)` produce `-1` instead of an exception, and print the value.

:::solution
```java
import java.util.concurrent.CompletableFuture;

public class Main {
    static int zero() {
        return 0;
    }

    public static void main(String[] args) {
        int result = CompletableFuture
                .supplyAsync(() -> 1 / zero())
                .exceptionally(ex -> -1)
                .join();
        System.out.println(result);
    }
}
```
```output
-1
```
The division is hidden behind a method call so that the compiler does not complain about a constant `1 / 0`; the exception is captured in the future, and `exceptionally` replaces it with a default.
:::

**Exercise 4.** Combine two futures: the first returns `"Hello"` and the second `"World"`. Print `Hello World` using `thenCombine`.

:::solution
```java
import java.util.concurrent.CompletableFuture;

public class Main {
    public static void main(String[] args) {
        CompletableFuture<String> hello = CompletableFuture.supplyAsync(() -> "Hello");
        CompletableFuture<String> world = CompletableFuture.supplyAsync(() -> "World");
        System.out.println(hello.thenCombine(world, (a, b) -> a + " " + b).join());
    }
}
```
```output
Hello World
```
:::

**Exercise 5.** A service must return the result of a remote call within 100 ms, or the text `unavailable`. Simulate the call with a task that sleeps 500 ms and show that you get `unavailable`.

:::hint
`completeOnTimeout("unavailable", 100, TimeUnit.MILLISECONDS)`.
:::

:::solution
```java
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

public class Main {
    public static void main(String[] args) {
        String answer = CompletableFuture.supplyAsync(() -> {
                    try {
                        Thread.sleep(500);
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    }
                    return "data";
                })
                .completeOnTimeout("unavailable", 100, TimeUnit.MILLISECONDS)
                .join();
        System.out.println(answer);
    }
}
```
```output
unavailable
```
The future completes with the default after 100 ms. The slow task still runs to the end in the background; for real cancellation the task itself must be interruptible and you must cancel it.
:::

**Mini-challenge: parallel word lengths.** Given the words `["java", "concurrency", "is", "fun", "executors"]`, use an executor to compute the length of each word as a separate task and print the **total** of all lengths, plus the word of the longest length.

:::hint
Submit one `Callable<Integer>` per word, keep the futures in the same order as the words, then loop over both lists together.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Main {
    public static void main(String[] args) throws InterruptedException, ExecutionException {
        List<String> words = List.of("java", "concurrency", "is", "fun", "executors");
        List<Future<Integer>> lengths = new ArrayList<>();

        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            for (String word : words) {
                lengths.add(pool.submit(word::length));
            }
        }

        int total = 0;
        String longest = "";
        int best = -1;
        for (int i = 0; i < words.size(); i++) {
            int length = lengths.get(i).get();
            total += length;
            if (length > best) {
                best = length;
                longest = words.get(i);
            }
        }
        System.out.println("total " + total + ", longest " + longest);
    }
}
```
```output
total 29, longest concurrency
```
Four + eleven + two + three + nine letters make 29. Because the futures are kept in the same order as the words, the result of each task can be matched with its word, however the pool schedules them. For so little work an executor is overkill, but the structure (submit all, collect all) is the same for expensive tasks.
:::

## Quick quiz

**1.** What is the difference between `Runnable` and `Callable`?

:::answer
`Runnable.run()` returns nothing and cannot throw checked exceptions. `Callable<V>.call()` returns a value and may throw `Exception`.
:::

**2.** What does `Future.get()` do when the task failed?

:::answer
It throws an `ExecutionException` whose cause is the exception thrown by the task.
:::

**3.** What is the difference between `shutdown()` and `shutdownNow()`?

:::answer
`shutdown()` stops accepting new tasks but lets queued and running tasks finish. `shutdownNow()` also tries to stop running tasks by interrupting them and returns the list of tasks that never started.
:::

**4.** What is the difference between `thenApply` and `thenCompose`?

:::answer
`thenApply` maps the result with a function that returns a plain value. `thenCompose` is for a function that itself returns a `CompletableFuture` and flattens it, like `map` versus `flatMap`.
:::

**5.** Why shouldn't you run blocking calls on `ForkJoinPool.commonPool()`?

:::answer
It has few threads (about the number of cores) and is shared with parallel streams and other `CompletableFuture` code, so blocked threads starve all of them. Use your own executor, or virtual threads, for blocking work.
:::

## Interview corner

* Why use thread pools instead of creating threads? (Very common.) *Reuse, bounded resources, queueing, lifecycle management.*
* Explain the parameters of `ThreadPoolExecutor` and the order in which it uses core threads, the queue and extra threads. (Very common, senior.) *Core, queue, max, then rejection.*
* `submit` versus `execute`; `Runnable` versus `Callable`; `Future` limitations. *Results and exceptions; blocking `get`, no composition.*
* How would you choose the pool size? *CPU-bound versus I/O-bound formula; measure.*
* What is `CompletableFuture` and how does it improve on `Future`? (Common.) *Non-blocking composition, callbacks, combination, error handling.*
* `thenApply` versus `thenCompose` versus `thenCombine`. *map, flatMap, zip.*
* How do you handle exceptions in `CompletableFuture`? *`exceptionally`, `handle`, `CompletionException`.*
* What are virtual threads and when would you use `newVirtualThreadPerTaskExecutor`? (Mid to senior.) *Blocking I/O tasks, no pooling.*
* What happens on shutdown and why might a Java program never exit? *Non-daemon workers.*
* What is the fork/join framework and work stealing? (Senior.) *Recursive decomposition, deques.*
* How do you apply back-pressure? *Bounded queue and `CallerRunsPolicy`, semaphores.*

## Summary

* An **`ExecutorService`** runs tasks on pooled threads: `submit` gives a `Future`; `invokeAll`, `shutdown`, `awaitTermination` and `close()` manage the lifecycle (use try-with-resources).
* **`Callable`** returns a value; failures come back wrapped in `ExecutionException`; `get(timeout)` and `cancel(true)` limit waiting.
* Size pools by workload (cores for CPU work, more threads or **virtual threads** for blocking), prefer bounded queues and clear rejection policies, and name your threads.
* **`CompletableFuture`** chains asynchronous steps (`thenApply`, `thenCompose`, `thenCombine`, `allOf`, `anyOf`), handles errors (`exceptionally`, `handle`) and timeouts; give it your own executor for blocking work.
* Never forget to shut pools down, never ignore futures, and never wait on tasks of the same pool from inside a task.

Next: [Concurrent Collections and Synchronizers](lesson:concurrent-collections-and-synchronizers).

## References

* [Java SE 25 API: `java.util.concurrent`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html), [`ExecutorService`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ExecutorService.html), [`ThreadPoolExecutor`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html) and [`CompletableFuture`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CompletableFuture.html)
* [Oracle Java tutorial: Executors](https://docs.oracle.com/javase/tutorial/essential/concurrency/executors.html)
* [JEP 444: Virtual Threads](https://openjdk.org/jeps/444)
* Brian Goetz et al., *Java Concurrency in Practice*, chapters 6 to 8 (book)
* Joshua Bloch, *Effective Java*, 3rd edition, Item 80: Prefer executors, tasks and streams to threads (book)
