---
category: Advanced Deep Dives
---

## Why does double-checked locking need `volatile`?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: synchronization-and-the-memory-model

In `if (instance == null) { synchronized (...) { if (instance == null) instance = new Holder(); } }`, creating an object is several steps: allocate, run the constructor, publish the reference. Without a happens-before edge, the compiler or CPU may reorder the publish before the constructor finishes, so another thread passing the *unsynchronised* first check can see a non-null reference to a **partially constructed object**. Declaring the field `volatile` forbids that reordering and makes the write visible. The simpler alternatives are the initialization-on-demand holder class or an `enum`.

## How does the JIT compiler make Java fast, and what are warm-up and deoptimisation?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: jvm-architecture-and-memory

The JVM starts by **interpreting** bytecode and profiles it. Hot methods are compiled by **tiered compilation**: quickly with C1 (light optimisation, with profiling), then with C2 (aggressive optimisation) based on the collected profile. Optimisations include inlining, **escape analysis** (an object that never escapes a method may be allocated on the stack or eliminated entirely), loop unrolling and removal of dead branches. Because many optimisations are speculative ("this branch was never taken", "this call site only saw one class"), the JVM **deoptimises** back to the interpreter when an assumption breaks. Consequences: code is slow at first (warm-up), benchmarks must warm up and use JMH, and performance can change when a new subclass is loaded.

## What is the difference between G1, ZGC and Parallel GC, and how do you choose?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: garbage-collection

**Parallel** maximises throughput with stop-the-world young and old collections: batch jobs. **G1** (default) splits the heap into regions, collects the regions with most garbage first, does much marking concurrently, and tries to meet a pause-time goal: a balanced default for most services. **ZGC** (generational by default in recent JDKs) does almost all work concurrently using coloured pointers and load barriers, giving sub-millisecond pauses even on very large heaps, at some throughput and memory cost: latency-sensitive services. Choose with measurements: GC logs, pause histograms against your latency target, and allocation rate. Many problems are fixed by reducing allocation, not by changing collector.

## How does `ConcurrentHashMap` achieve thread safety without a single lock?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: concurrent-collections-and-synchronizers

Since Java 8 it uses an array of bins. Reads (`get`) are lock-free thanks to volatile reads of table slots and node fields. Inserting into an **empty** bin uses a compare-and-set; otherwise it `synchronized`-locks only the **first node of that bin**, so threads touching different bins do not block each other. Resizing is cooperative: several threads help to transfer bins. Bins can become red-black trees when long. `size()` is computed from striped counters, so it is an estimate under concurrent updates. Compound operations (`compute`, `merge`) are atomic per key, which is why they are the tools for check-then-act.

## What is optimistic versus pessimistic locking, and how does JPA support both?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: jpa-and-hibernate

**Pessimistic**: lock the data when you read it (`SELECT ... FOR UPDATE`, `LockModeType.PESSIMISTIC_WRITE`), so others wait; safe under high contention but holds locks and risks deadlocks. **Optimistic**: assume conflicts are rare; read freely and detect a conflict at write time. In JPA add a `@Version` field: Hibernate adds `WHERE id = ? AND version = ?` to the update and increments the version; if no row matched, it throws `OptimisticLockException` and the caller retries or reports the conflict. Optimistic locking scales better and works across user think time (web forms); choose pessimistic for short, highly contended critical updates such as stock decrements.

## How do Java dynamic proxies and CGLIB-style subclass proxies work, and where does Spring use them?
level: ADVANCED
frequency: COMMON
kind: CONCEPT
lesson: reflection-and-annotations

A **JDK dynamic proxy** (`Proxy.newProxyInstance`) creates, at run time, a class that implements given interfaces and routes every call to an `InvocationHandler`, where you can add behaviour (transactions, logging, security) before and after delegating. Class-based proxies (CGLIB, ByteBuddy in Spring and Hibernate) generate a **subclass** and override methods, so they work without interfaces but cannot proxy `final` classes or methods. Spring wraps beans in proxies for `@Transactional`, `@Async`, `@Cacheable` and method security, and Hibernate uses them for lazy entities. Limits that follow: self-invocation bypasses the proxy, and `private` or `final` methods are not intercepted.

## How would you find and fix a memory leak caused by a class loader?
level: EXPERT
frequency: RARE
kind: CONCEPT
lesson: jvm-architecture-and-memory

A class loader can be collected only when nothing references it, its classes or their instances. In application servers and plugin systems, a redeployed application leaves the old loader alive if any long-lived object points into it: a static field of a shared library holding an application class, a `ThreadLocal` value in a pooled thread, a JDBC driver registered with `DriverManager`, a thread started by the application and not stopped, or a shutdown hook. Symptoms: `OutOfMemoryError: Metaspace` after repeated redeploys. Diagnose with a heap dump: find duplicate instances of `ClassLoader` and the shortest path to GC roots from the old one (Eclipse MAT "Duplicate classes" and "Path to GC Roots"). Fix by cleaning up in shutdown callbacks (deregister drivers, stop threads, remove thread-locals), and restarting the process instead of hot redeploying where possible.

## What are scoped values, structured concurrency and why were they introduced next to virtual threads?
level: EXPERT
frequency: RARE
kind: CONCEPT
lesson: executors-and-completablefuture

With millions of cheap virtual threads, the old tools show strain. **`ThreadLocal`** is mutable, can leak, and is copied expensively to child threads. **Scoped values** (final in Java 25) bind an immutable value to a bounded scope, readable by code and child tasks inside it, and automatically unbound afterwards: safe context passing (a user, a request id) without leaks. **Structured concurrency** treats a group of related tasks as one unit of work with a clear lifetime: subtasks are forked inside a scope that waits for them, errors and cancellation propagate, and no task outlives its parent, which avoids orphaned threads and makes failures easier to reason about. Check the current JEP status for the exact API, because structured concurrency has been evolving across releases.

## How would you design a safe, retryable, distributed job scheduler (only one node runs a job)?
level: EXPERT
frequency: RARE
kind: DESIGN
lesson: microservices-and-distributed-systems

Do not rely on clocks or in-memory flags. Use a shared store as the arbiter: a `jobs` table with a status and a **lease** (`locked_until`), and claim a job with one atomic statement (`UPDATE jobs SET owner=?, locked_until=now()+interval WHERE id=? AND (owner IS NULL OR locked_until < now())`; claimed if one row changed), or `SELECT ... FOR UPDATE SKIP LOCKED`. The owner **renews** the lease while working; if a node dies the lease expires and another claims the job, so jobs must be **idempotent** (at-least-once). Add a fencing token or version so a slow, expired owner cannot write results after losing the lease. Libraries (ShedLock, Quartz clustering) implement the pattern; a coordinator such as ZooKeeper or etcd is the alternative for leader election.
