---
category: Concurrency & JVM
---

## What is the difference between `start()` and `run()` on a thread?
level: BEGINNER
frequency: VERY_COMMON
kind: TRICK
lesson: threads-and-concurrency-basics

`start()` asks the JVM to create a new thread of execution, which then calls `run()`. Calling `run()` directly is an ordinary method call on the current thread: no concurrency. A thread can be started only once (a second `start()` throws `IllegalThreadStateException`). Prefer passing a `Runnable` or `Callable` to an executor over extending `Thread`.

## What is the difference between `synchronized` and `volatile`?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: synchronization-and-the-memory-model

`synchronized` gives **mutual exclusion** (one thread at a time per monitor) *and* **visibility** (changes made inside are visible to the next thread that locks the same monitor). `volatile` gives **visibility and ordering** for a single variable (a write is seen by later reads) but **no atomicity** for compound actions: `count++` on a volatile is still a race. Use `volatile` for flags and safe publication, atomics (`AtomicInteger`) for single counters, and locks or `synchronized` for multi-step invariants.

### Follow-ups
Why does double-checked locking need `volatile`? What is a happens-before relationship?

## What does "happens-before" mean in the Java Memory Model?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: synchronization-and-the-memory-model

It is the JMM's guarantee that if action A happens-before action B, then the effects of A are visible to B and A is ordered before B. It is created by: program order within a thread, unlock then lock of the same monitor, a volatile write then a read of that variable, `Thread.start` (before the new thread's actions), a thread's actions then `join` returning, and `Future.get`, latches and concurrent-collection hand-offs. Without such an edge, a thread may see stale values or reordered writes.

## What is a deadlock and how do you prevent it?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: synchronization-and-the-memory-model

Two or more threads each hold a lock the other needs and wait forever (typical: thread 1 locks A then B, thread 2 locks B then A). Four conditions must all hold: mutual exclusion, hold and wait, no pre-emption, circular wait. Prevent it by always acquiring locks in a **global order**, holding fewer locks for less time, using `tryLock` with a timeout, avoiding calls to unknown code while holding a lock, or using higher-level constructs. Diagnose with a thread dump (`jstack`, `jcmd Thread.print`), which reports detected deadlocks.

## Why use an `ExecutorService` instead of creating threads yourself?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: executors-and-completablefuture

Threads are expensive to create and unlimited threads exhaust memory and CPU. An executor **reuses** a bounded pool, **queues** work, separates *what* to run from *how*, returns `Future`s for results and exceptions, and has a lifecycle (`shutdown`, `awaitTermination`, or try-with-resources since Java 19). Size CPU-bound pools near the core count; I/O-bound work needs more threads or virtual threads. Always shut pools down, and use bounded queues so overload shows up as back pressure.

## What is `CompletableFuture` and how do you handle errors in a chain?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: executors-and-completablefuture

It represents a result that will be available later, and lets you compose asynchronous steps without blocking: `supplyAsync`, `thenApply` (transform), `thenCompose` (chain another async step), `thenCombine` (join two), `allOf`/`anyOf`. Handle failure with `exceptionally` (recover), `handle` (result or error) or `whenComplete`, and add `orTimeout`/`completeOnTimeout`. Pass your own executor for blocking work instead of using the common pool, and avoid `join` inside stages of the same pool.

## What are virtual threads and when should you use them?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: executors-and-completablefuture

Virtual threads (final in Java 21) are lightweight threads scheduled by the JVM onto a few carrier (platform) threads. When a virtual thread blocks on I/O, sleep or a `java.util.concurrent` lock, it is unmounted and the carrier runs another one, so you can have hundreds of thousands. Use them for **blocking, I/O-heavy** request-per-thread code (`Executors.newVirtualThreadPerTaskExecutor()`). They do not speed up CPU-bound work, should not be pooled, and downstream resources still need limits (semaphore). Avoid long blocking inside `synchronized` (pinning) and be careful with thread-locals.

## What are the JVM memory areas?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: jvm-architecture-and-memory

**Heap**: all objects and arrays, shared by threads, managed by the garbage collector (split into young and old generations in most collectors). **Thread stacks**: one per thread, holding frames with local variables and operand stacks; `StackOverflowError` when too deep. **Metaspace**: class metadata (native memory, replaced PermGen in Java 8). Also the code cache (JIT-compiled code), the program counter per thread and direct/native buffers. Typical errors: `OutOfMemoryError: Java heap space`, `Metaspace`, and `StackOverflowError`.

## How does garbage collection work, and what is the generational hypothesis?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: garbage-collection

The GC finds objects that are no longer **reachable** from GC roots (thread stacks, static fields, JNI references) and reclaims their memory. The generational hypothesis says most objects die young, so the heap is split: new objects go to the young generation, collected frequently and cheaply, and survivors are promoted to the old generation, collected less often. Modern collectors: G1 (default, region-based, pause goals), ZGC and Shenandoah (very short pauses, concurrent), Parallel (throughput), Serial (tiny heaps). Tune last, measure first (GC logs, JFR).

## How can you get a memory leak in a garbage-collected language?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: garbage-collection

A leak in Java means objects that are **still reachable but no longer needed**, so the GC cannot free them. Classic causes: static collections or caches that only grow, listeners and callbacks never unregistered, `ThreadLocal` values in pooled threads, inner classes holding an implicit reference to the outer instance, unclosed resources, and mutable keys in maps. Diagnose with a heap dump (`jcmd GC.heap_dump`) in a tool such as Eclipse MAT, look at the dominator tree and the path to GC roots; fix with bounded caches (`WeakHashMap`, Caffeine with size limits) and explicit cleanup.

## What is a race condition, and what is a check-then-act race?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: capstone-concurrent-order-processor

A race condition is when the result depends on the unlucky timing of threads. A check-then-act race is the most common form: read a state, decide, then act on it, while another thread changes the state in between (`if (stock > 0) stock--`, or "if the key is absent, put it"). The fix is to make check and act **one atomic operation** (`ConcurrentHashMap.compute/merge/putIfAbsent`, atomics with compare-and-set, or a lock around both steps), or to avoid sharing the state. Test with stress tests asserting invariants, not timing.

## How does class loading work in the JVM?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: jvm-architecture-and-memory

Classes are loaded lazily by class loaders: **loading** (find the bytes), **linking** (verify the bytecode, prepare static fields, resolve references) and **initialisation** (run static initialisers, on first use). Loaders form a hierarchy (bootstrap, platform, application) and use **parent delegation**: ask the parent first, so core classes cannot be replaced by application classes. Two classes with the same name from different loaders are different types, which explains many `ClassCastException`s and the isolation in application servers and plugin systems.
