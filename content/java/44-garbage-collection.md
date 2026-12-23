---
title: Garbage Collection
description: Learn how the JVM finds and frees unused objects, reachability and GC roots, generations, the main collectors (Serial, Parallel, G1, ZGC), reference types, memory leaks and how to read GC logs.
difficulty: ADVANCED
estimatedTime: 90
order: 44
---

## Why this matters

In C you must `free` every block of memory yourself, and forgetting (leak) or doing it twice (crash, security hole) is a classic source of bugs. Java frees memory **automatically**: the **garbage collector** (GC) finds objects that the program can no longer reach and reclaims their space. That makes Java much safer, but not magical: you can still leak memory by keeping objects reachable, a badly sized heap can make an application pause for seconds, and "how does garbage collection work?" is one of the most common Java interview questions at every level.

## Prerequisites

* [The JVM: Architecture, Class Loading and Memory](lesson:jvm-architecture-and-memory): heap, stack and metaspace.
* [Classes and Objects](lesson:classes-and-objects): objects and references.
* [Sets and Maps in Depth](lesson:sets-and-maps-in-depth): `LinkedHashMap` is used for an eviction example.
* [Exceptions](lesson:exceptions): try-with-resources for deterministic cleanup.

## Concept: Reachability, not reference counting

The JVM does not count references to an object. It asks: **can the program still reach this object?** Starting from the **GC roots**, it follows references and marks everything it finds. Everything left unmarked is garbage.

GC roots include: local variables and parameters on the stacks of live threads, static fields of loaded classes, active threads, JNI references and the objects the JVM itself holds.

```text
 roots (stack variables, statics) ──► A ──► B ──► C        reachable: kept
                                      D ◄──► E             D and E point to each other but no root reaches
                                                           them: garbage (cycles are not a problem)
```

An object becomes garbage when the last path from a root disappears: a local variable goes out of scope, a field is set to `null`, a collection removes it.

## Concept: The generational hypothesis

Measurements show that **most objects die young** (temporary strings, iterators, request objects) and the few that survive tend to live a long time. Collectors exploit this by splitting the heap:

* **Young generation**: new objects are allocated in **Eden**; survivors of a collection are copied between two **survivor** spaces and, after surviving enough rounds, **promoted**. A **minor** (young) collection is fast because it only looks at the small young area and copies the few live objects (dead ones cost nothing).
* **Old generation** (tenured): long-lived objects. Collecting it (a **major** or **mixed** collection) is more expensive.
* **Full GC**: collects the whole heap, usually with a long pause; a sign of trouble when it happens often.

## Concept: Pauses and throughput

Collectors trade off three goals: **throughput** (percentage of time spent in the application), **latency** (the length of **stop-the-world** pauses, when all application threads are halted) and **footprint** (memory use).

| Collector | Flag | Character |
|---|---|---|
| **Serial** | `-XX:+UseSerialGC` | single-threaded, tiny footprint; small heaps and containers with one CPU |
| **Parallel** | `-XX:+UseParallelGC` | multi-threaded stop-the-world, best raw throughput; batch jobs |
| **G1** | `-XX:+UseG1GC` | the **default** on machines with 2+ CPUs and about 1.8 GB+ of memory; heap split into regions, aims for a target pause time (`-XX:MaxGCPauseMillis`, default 200 ms) |
| **ZGC** | `-XX:+UseZGC` | concurrent, generational since Java 21 (the only mode since Java 23); pauses typically well under a millisecond, whatever the heap size (up to terabytes) |
| **Shenandoah** | `-XX:+UseShenandoahGC` | concurrent compaction with low pauses (available in most OpenJDK builds) |
| **Epsilon** | `-XX:+UseEpsilonGC` | allocates and never collects; for tests and ultra-short programs |

For most services the default is fine; consider ZGC for strict latency needs and Parallel for throughput-only batch work.

## Concept: Reference types

Normal ("strong") references keep an object alive. `java.lang.ref` adds weaker ones:

| Type | Cleared when | Typical use |
|---|---|---|
| `SoftReference<T>` | the JVM needs memory (before an `OutOfMemoryError`) | memory-sensitive caches |
| `WeakReference<T>` | the next GC finds no strong references | canonicalising maps (`WeakHashMap`), listeners |
| `PhantomReference<T>` | after the object is finalised, always `get() == null` | cleanup actions (use `Cleaner`) |

A `ReferenceQueue` tells you when a reference was cleared.

## Concept: You do not free memory, but you do clean up resources

The GC reclaims **memory**, at an unpredictable time. It does nothing for other resources: files, sockets, database connections, locks. Close those yourself, preferably with **try-with-resources**. The old `finalize()` method is deprecated for removal (since Java 18) because it is unpredictable, slow and was a source of bugs and security problems; the replacement for last-resort cleanup is `java.lang.ref.Cleaner`. `System.gc()` is only a *hint* and should not appear in application code.

## Code examples

### Unreachable objects are collected

```java title="Weak references show collection"
import java.lang.ref.WeakReference;
import java.util.function.BooleanSupplier;

public class Main {
    static boolean gcUntil(BooleanSupplier condition) throws InterruptedException {
        for (int i = 0; i < 50 && !condition.getAsBoolean(); i++) {
            System.gc();                                  // a hint, but HotSpot honours it by default
            Thread.sleep(20);
        }
        return condition.getAsBoolean();
    }

    public static void main(String[] args) throws InterruptedException {
        Object data = new Object();
        WeakReference<Object> weak = new WeakReference<>(data);

        System.out.println("alive while referenced: " + (weak.get() != null));
        gcUntil(() -> false);                             // collect a few times: still referenced
        System.out.println("still alive after GC: " + (weak.get() != null));

        data = null;                                      // remove the last strong reference
        System.out.println("collected: " + gcUntil(() -> weak.get() == null));
    }
}
```
```output
alive while referenced: true
still alive after GC: true
collected: true
```
> A weak reference does not keep its target alive, so it makes the collector's decision visible. While the local variable data holds the object, no GC may take it. Once data is null the object is unreachable, and the next collections clear the weak reference. The helper calls System.gc a few times only so that this demonstration is reliable: real programs never need to.

### Cycles are not a problem

```java title="Isolated cycles are garbage"
import java.lang.ref.WeakReference;

public class Main {
    static class Node {
        Node other;
    }

    public static void main(String[] args) throws InterruptedException {
        Node a = new Node();
        Node b = new Node();
        a.other = b;
        b.other = a;                                      // a and b reference each other
        WeakReference<Node> watcher = new WeakReference<>(a);

        a = null;
        b = null;                                         // no root reaches the pair any more

        boolean collected = false;
        for (int i = 0; i < 50 && !collected; i++) {
            System.gc();
            Thread.sleep(20);
            collected = watcher.get() == null;
        }
        System.out.println("cycle collected: " + collected);
    }
}
```
```output
cycle collected: true
```
> Reference counting would never free these two objects, because each one is still referenced by the other. Tracing from the roots finds that neither is reachable and frees both. This is the main advantage of tracing collectors.

### Soft references and WeakHashMap

```java title="SoftReference, WeakHashMap and ReferenceQueue"
import java.lang.ref.ReferenceQueue;
import java.lang.ref.SoftReference;
import java.lang.ref.WeakReference;
import java.util.Map;
import java.util.WeakHashMap;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        SoftReference<byte[]> cache = new SoftReference<>(new byte[1_000]);
        System.gc();
        System.out.println("soft reference survives a normal GC: " + (cache.get() != null));

        Map<Object, String> map = new WeakHashMap<>();
        Object key = new Object();
        map.put(key, "value");
        System.out.println("entries while key is referenced: " + map.size());
        key = null;

        ReferenceQueue<Object> queue = new ReferenceQueue<>();
        Object tracked = new Object();
        WeakReference<Object> ref = new WeakReference<>(tracked, queue);
        tracked = null;

        for (int i = 0; i < 50 && map.size() > 0; i++) {
            System.gc();
            Thread.sleep(20);
        }
        System.out.println("entries after the key became unreachable: " + map.size());
        System.out.println("queue notified us: " + (queue.remove(1_000) == ref));
    }
}
```
```output
soft reference survives a normal GC: true
entries while key is referenced: 1
entries after the key became unreachable: 0
queue notified us: true
```
> Soft references are cleared only when memory is short, so they survive an ordinary collection. WeakHashMap removes an entry when its key is no longer strongly referenced elsewhere, which suits "extra data attached to objects" that must not keep them alive. A ReferenceQueue delivers the cleared reference so that you can run follow-up cleanup.

### Resource cleanup is not the GC's job

```java title="try-with-resources versus waiting for the GC"
public class Main {
    static class Connection implements AutoCloseable {
        private final String name;

        Connection(String name) {
            this.name = name;
            System.out.println("open " + name);
        }

        @Override
        public void close() {
            System.out.println("close " + name);
        }
    }

    public static void main(String[] args) {
        try (Connection first = new Connection("db-1");
             Connection second = new Connection("db-2")) {
            System.out.println("working");
            throw new IllegalStateException("something failed");
        } catch (IllegalStateException e) {
            System.out.println("caught " + e.getMessage());
        }
    }
}
```
```output
open db-1
open db-2
working
close db-2
close db-1
caught something failed
```
> The resources are closed in reverse order at a precisely known moment, even though an exception was thrown. If we relied on the GC (or on finalize) to close a connection, it could happen late, in an arbitrary order or never, and a program can run out of file handles or database connections long before it runs out of heap.

### Last-resort cleanup with Cleaner

```java title="java.lang.ref.Cleaner"
import java.lang.ref.Cleaner;

public class Main {
    static final Cleaner CLEANER = Cleaner.create();

    static class Resource implements AutoCloseable {
        private static class State implements Runnable {      // must not reference the Resource itself
            private final String name;
            State(String name) { this.name = name; }
            @Override public void run() { System.out.println("cleaned " + name); }
        }

        private final Cleaner.Cleanable cleanable;

        Resource(String name) {
            this.cleanable = CLEANER.register(this, new State(name));
        }

        @Override
        public void close() {
            cleanable.clean();                                // idempotent: runs the action at most once
        }
    }

    public static void main(String[] args) {
        try (Resource r = new Resource("explicit")) {
            System.out.println("using the resource");
        }
        System.out.println("done");
    }
}
```
```output
using the resource
cleaned explicit
done
```
> The cleaning action is registered for the object and runs either when you call close (shown here) or, as a safety net, after the object has become unreachable and been collected. The action must not hold a reference to the object it cleans, otherwise the object could never become unreachable, which is why State is a separate static class. The Cleaner replaces finalize, which is deprecated for removal.

### A leak, and a bounded cache as the fix

```java title="LRU cache with LinkedHashMap"
import java.util.LinkedHashMap;
import java.util.Map;

public class Main {
    static class LruCache<K, V> extends LinkedHashMap<K, V> {
        private final int capacity;

        LruCache(int capacity) {
            super(16, 0.75f, true);                           // true = order by access
            this.capacity = capacity;
        }

        @Override
        protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
            return size() > capacity;
        }
    }

    public static void main(String[] args) {
        LruCache<String, Integer> cache = new LruCache<>(3);
        cache.put("a", 1);
        cache.put("b", 2);
        cache.put("c", 3);
        cache.get("a");                                       // a becomes the most recently used
        cache.put("d", 4);                                    // evicts b, the least recently used

        System.out.println(cache.keySet());
        System.out.println(cache.size());
    }
}
```
```output
[c, a, d]
3
```
> A static HashMap that only ever grows is the typical Java memory leak: every entry stays reachable, so nothing can be collected. Bounding the cache fixes it. Here, removeEldestEntry evicts the least recently used entry once the capacity is exceeded. In production use a caching library (such as Caffeine) with size limits, expiry and statistics.

### A real OutOfMemoryError

```java title="Running out of heap" jvm="-Xmx16m"
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<byte[]> hoard = new ArrayList<>();
        try {
            while (true) {
                hoard.add(new byte[1_000_000]);               // 1 MB, stays reachable through the list
            }
        } catch (OutOfMemoryError e) {
            int held = hoard.size();
            hoard = null;                                     // make everything collectable again
            System.out.println(e.getMessage());
            System.out.println("held between 1 and 16 MB: " + (held >= 1 && held <= 16));
        }

        byte[] again = new byte[1_000_000];                   // allocation works after the garbage is gone
        System.out.println("allocated again: " + again.length);
    }
}
```
```output
Java heap space
held between 1 and 16 MB: true
allocated again: 1000000
```
> This program is run with a 16 MB heap (-Xmx16m). Because every array stays reachable through the list, the GC cannot free anything, and the JVM throws OutOfMemoryError: Java heap space when no more room can be made. Dropping the list makes the arrays unreachable, and the next allocation succeeds: the heap was full of live data, not of garbage. In production you would not catch this error; you would let the process die (or restart) and analyse the heap dump, enabled with -XX:+HeapDumpOnOutOfMemoryError.

### Asking the JVM about its collectors

```java title="GarbageCollectorMXBean"
import java.lang.management.GarbageCollectorMXBean;
import java.lang.management.ManagementFactory;
import java.util.List;

public class Main {
    static long totalCollections() {
        long total = 0;
        for (GarbageCollectorMXBean bean : ManagementFactory.getGarbageCollectorMXBeans()) {
            total += bean.getCollectionCount();
        }
        return total;
    }

    public static void main(String[] args) {
        List<GarbageCollectorMXBean> beans = ManagementFactory.getGarbageCollectorMXBeans();
        System.out.println("at least one collector: " + !beans.isEmpty());

        long before = totalCollections();
        System.gc();
        long after = totalCollections();
        System.out.println("System.gc() triggered a collection: " + (after > before));
    }
}
```
```output
at least one collector: true
System.gc() triggered a collection: true
```
> The management beans expose the name, the number and the accumulated time of collections of each collector; monitoring tools read exactly these values. The names depend on the active collector (for G1 they are "G1 Young Generation" and "G1 Old Generation"), so the program prints only facts that hold for every collector.

### What a GC log looks like

Run any program with `-Xlog:gc` to see the collector at work. This is a real line from a program that allocates and discards 100 KB arrays on a 64 MB heap with G1 (JDK 25):

```text
[0.024s][info][gc] Using G1
[0.643s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 35M->6M(64M) 6.430ms
```

> Reading it: 0.643 seconds after start, collection number 0, a young-generation pause caused by a full Eden. The heap went from 35 MB used to 6 MB used (of 64 MB total), and the application was stopped for 6.4 ms. Most of the 35 MB was garbage that cost nothing to reclaim. Useful flags are -Xlog:gc* (details), -Xlog:gc+heap=debug and, for analysis, the tools GCViewer or GCeasy.

## Common mistakes and gotchas

**Thinking `obj = null` frees memory immediately.** It only removes one reference. The GC decides when to reclaim the object, if it is otherwise unreachable.

**Calling `System.gc()`.** Only a hint, can cause a long full collection, and tends to hide real problems. Some JVMs ignore it (`-XX:+DisableExplicitGC`).

**Relying on `finalize()`.** Deprecated for removal; non-deterministic, slow, can resurrect objects. Use try-with-resources and `Cleaner`.

**Static collections, caches and listeners that are never cleaned.** The standard Java memory leak: unused but still reachable objects. Bound caches, remove listeners, and clear `ThreadLocal`s.

**Inner classes and lambdas holding the outer object.** A long-living callback keeps its entire enclosing instance alive.

**Substring and view memory retention** (historical, fixed for `String`), but `subList` and similar views still keep the whole backing collection alive.

**Setting the heap too small or too large.** Too small: constant collections and `OutOfMemoryError`. Too large (without need): long full-collection pauses with some collectors, wasted memory, and container kills.

**Ignoring non-heap memory.** `-Xmx` limits the heap only. Containers are killed by the OS (OOM-killer) when heap plus metaspace plus thread stacks plus direct buffers exceed the limit.

**Allocation-heavy hot loops.** Boxing, string concatenation and temporary collections create pressure: more young collections and promotions. Often a profile shows allocation, not computation, as the cost.

**Tuning flags without measuring.** Copy-pasted `-XX` flags from old blog posts may be obsolete or harmful. Start with the defaults and measure with GC logs and JFR.

**Assuming weak or soft references are a reliable cache.** Their lifetime is up to the GC; use a real cache with explicit policies.

**Confusing the `OutOfMemoryError` types.** "Java heap space", "Metaspace", "GC overhead limit exceeded", "unable to create native thread" and "Direct buffer memory" have different causes and cures.

## Under the hood

**Mark and sweep, mark and compact, copying.** The basic algorithms: *mark* every reachable object; then either *sweep* (free the unmarked space, leaving fragmentation), *compact* (slide live objects together) or *copy* (copy live objects to a fresh area and discard the old one wholesale). Young collections are **copying** collectors, which is fast because the cost is proportional to the number of *live* objects, not to the size of the garbage. Old-generation collections mark, then compact or evacuate.

**Allocation is cheap.** Each thread gets a private chunk of Eden (a **TLAB**, thread-local allocation buffer), so creating an object is usually a pointer bump with no locking, about as fast as a stack allocation in C. This is why short-lived objects are so cheap in Java.

**Safepoints and stop-the-world.** To move or scan objects safely, the JVM must stop all application threads at a **safepoint**, a position where each thread's stack can be inspected (for example at a method return or a loop back-edge). Time to reach the safepoint adds to the pause.

**Card tables and remembered sets.** A young collection must also find references from old objects to young ones without scanning the whole old generation. A **write barrier**, a few instructions added by the JIT to every reference store, marks the affected memory "card" as dirty, and the collector scans only the dirty cards (G1 keeps per-region remembered sets).

**G1.** The heap is divided into equally sized **regions** (1 to 32 MB), each acting as Eden, survivor, old or humongous (for very large objects). It collects the young regions with a copying pause, runs **concurrent marking** of the old generation in the background, and then does **mixed collections**: young regions plus the old regions with the most garbage first (hence "garbage first"), as many as fit into the pause-time goal.

**ZGC and Shenandoah.** They also do the expensive work, including *moving* objects, **concurrently** with the application. ZGC uses **colored pointers** and **load barriers**: each reference read checks a few metadata bits in the pointer and, if the object is being relocated, fixes the reference on the spot. The cost is some throughput (a few percent) and more memory, in exchange for pauses that do not grow with the heap size.

**Humongous objects and fragmentation.** Huge arrays are costly in G1 because they need contiguous regions; allocating many of them can trigger a full collection even though total free space seems sufficient.

**Reference processing.** Soft, weak and phantom references are discovered during marking and handled in a special phase, then enqueued to their queues by a background "Reference Handler" thread. Cleaners run their actions on a separate thread.

**Escape analysis.** The JIT can prove that an object never leaves a method and avoid allocating it on the heap at all (scalar replacement), so a tidy small object is sometimes free.

**Choosing and observing.** Tools: `jcmd <pid> GC.heap_info`, `GC.class_histogram`, `GC.heap_dump`; `jstat -gcutil <pid> 1s`; Java Flight Recorder (`-XX:StartFlightRecording`) and JDK Mission Control; Eclipse MAT for heap dumps ("dominator tree" and "path to GC roots" find leaks quickly).

## Best practices

* **Do not manage memory by hand**: no `System.gc()`, no `finalize()`.
* **Close resources with try-with-resources**; use `Cleaner` only as a safety net.
* **Keep object lifetimes short** and scopes small; avoid keeping references longer than needed (clear large fields, remove listeners).
* **Bound every cache and queue**.
* Prefer **the default collector**; change it only with a measured reason (ZGC for latency, Parallel for batch throughput).
* **Size the heap** deliberately (`-Xms` = `-Xmx` for servers) and leave headroom for non-heap memory in containers (for example, set `-XX:MaxRAMPercentage`).
* **Always enable** `-XX:+HeapDumpOnOutOfMemoryError` and GC logging (`-Xlog:gc*:file=gc.log`) in production.
* **Measure first**: GC logs, JFR, heap histograms; fix allocation hot spots and leaks before tuning flags.
* Use **primitive streams and arrays** for large numeric data, to avoid boxing garbage.
* Avoid **finalizers and long-lived `ThreadLocal`s** on pooled threads.

## Practice

**Exercise 1.** An object is created in a method and only a local variable points to it. When does it become eligible for garbage collection: when the variable is set to `null`, when the method returns, or when the GC runs? Explain.

:::solution
It becomes *eligible* as soon as no root can reach it: when the variable is set to `null`, or (without any assignment) when the method returns and its stack frame disappears, or even earlier, when the JIT can see that the variable is never used again. The collector then *actually frees* it at some later GC, whose timing the program does not control.
:::

**Exercise 2.** Which of these objects are garbage after the last line, and which are not?

```java no-run
Node a = new Node();
Node b = new Node();
Node c = new Node();
a.next = b;
b.next = c;
c.next = b;
a = null;
```

:::solution
`a` was the only root-reachable path to the first node (`b` is still referenced by the variable `b`), so the first node is garbage. The variables `b` and `c` still hold the second and third nodes, so both remain reachable, even though they reference each other. If `b` and `c` were also set to `null`, all three would be garbage, including the `b`/`c` cycle.
:::

**Exercise 3.** Make this method safe against leaking the file handle if an exception occurs while reading, using try-with-resources, and explain why waiting for the GC is not enough.

```java no-run
static String firstLine(Path path) throws IOException {
    BufferedReader reader = Files.newBufferedReader(path);
    String line = reader.readLine();
    reader.close();
    return line;
}
```

:::solution
```java no-run
static String firstLine(Path path) throws IOException {
    try (BufferedReader reader = Files.newBufferedReader(path)) {
        return reader.readLine();
    }
}
```
If `readLine` throws, the original code never reaches `close()`. The GC may free the *memory* of the reader much later (or never, if the heap is large and quiet), but it does not promptly release the operating-system file handle; a server can run out of handles long before it runs out of heap.
:::

**Exercise 4.** Write a small `LruCache<K, V>` based on `LinkedHashMap` with a capacity of 2. Put `x`, `y`, read `x`, put `z`, and print the keys left.

:::solution
```java
import java.util.LinkedHashMap;
import java.util.Map;

public class Main {
    static class LruCache<K, V> extends LinkedHashMap<K, V> {
        private final int capacity;

        LruCache(int capacity) {
            super(16, 0.75f, true);
            this.capacity = capacity;
        }

        @Override
        protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
            return size() > capacity;
        }
    }

    public static void main(String[] args) {
        LruCache<String, String> cache = new LruCache<>(2);
        cache.put("x", "1");
        cache.put("y", "2");
        cache.get("x");
        cache.put("z", "3");
        System.out.println(cache.keySet());
    }
}
```
```output
[x, z]
```
Reading `x` made `y` the least recently used entry, so adding `z` evicted `y`.
:::

**Exercise 5.** Show with a `WeakReference` that an object referenced only by a weak reference is collected after `System.gc()`. Print `true` when the reference has been cleared. (Retry a few times, as in the lesson, to make the demonstration reliable.)

:::solution
```java
import java.lang.ref.WeakReference;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        WeakReference<StringBuilder> ref = new WeakReference<>(new StringBuilder("temporary"));

        boolean cleared = false;
        for (int i = 0; i < 50 && !cleared; i++) {
            System.gc();
            Thread.sleep(20);
            cleared = ref.get() == null;
        }
        System.out.println(cleared);
    }
}
```
```output
true
```
The `StringBuilder` is never stored in a variable with a strong reference, so the only reference to it is weak.
:::

**Mini-challenge: find the leak.** The following event bus keeps every subscriber forever. Explain the leak, then fix it so that unsubscribed listeners are really removed, and show with a test that after `unsubscribe` the bus has zero listeners.

```java no-run
class EventBus {
    private final List<Runnable> listeners = new ArrayList<>();
    void subscribe(Runnable r) { listeners.add(r); }
    void publish() { listeners.forEach(Runnable::run); }
}
```

:::hint
Return a handle (or take the same `Runnable` again) in an `unsubscribe` method that removes it. For lambdas, remember to keep the same instance. Use `CopyOnWriteArrayList` if listeners may be removed during `publish`.
:::

:::solution
Without an `unsubscribe` method, a listener (often a lambda that captures a large object such as a UI screen or a request context) stays reachable through the bus's list as long as the bus lives, so it can never be collected: the "lapsed listener" leak. Fix: give subscribers a way to remove themselves, and make `publish` safe against removals while iterating.

```java
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

public class Main {
    static class EventBus {
        private final List<Runnable> listeners = new CopyOnWriteArrayList<>();

        Runnable subscribe(Runnable listener) {
            listeners.add(listener);
            return () -> listeners.remove(listener);          // the returned handle unsubscribes
        }

        void publish() {
            listeners.forEach(Runnable::run);
        }

        int listenerCount() {
            return listeners.size();
        }
    }

    public static void main(String[] args) {
        EventBus bus = new EventBus();
        Runnable unsubscribe = bus.subscribe(() -> System.out.println("event received"));

        bus.publish();
        System.out.println("listeners: " + bus.listenerCount());

        unsubscribe.run();
        bus.publish();
        System.out.println("listeners: " + bus.listenerCount());
    }
}
```
```output
event received
listeners: 1
listeners: 0
```
The subscription returns a handle that removes the exact listener instance. Other designs use `WeakReference`s to listeners (so that forgotten ones disappear on their own), but explicit unsubscription is more predictable.
:::

## Quick quiz

**1.** How does the JVM decide that an object is garbage?

:::answer
By reachability: the object cannot be reached by following references from any GC root (local variables on thread stacks, static fields, active threads and so on). It does not use reference counting, so cycles of unreachable objects are collected.
:::

**2.** What is the generational hypothesis and how is the heap organised because of it?

:::answer
Most objects die young. So the heap is split into a young generation (Eden and survivor spaces) that is collected often and cheaply, by copying the few survivors, and an old generation for long-lived objects, collected less often.
:::

**3.** Name three collectors and what each is best at.

:::answer
G1 (the default: balanced, pause-time goals), Parallel (maximum throughput for batch jobs), ZGC (very low pauses with huge heaps); also Serial for tiny heaps and Shenandoah for low pauses.
:::

**4.** Why is `finalize()` discouraged?

:::answer
It is unpredictable (it may run late or never), slows the GC, can resurrect objects and has security issues. It is deprecated for removal. Use try-with-resources and `Cleaner` instead.
:::

**5.** How can a Java program leak memory?

:::answer
By keeping objects reachable although they are no longer needed: static collections and caches without eviction, forgotten listeners, `ThreadLocal`s on pooled threads, and class-loader leaks.
:::

## Interview corner

* How does garbage collection work in Java? (Extremely common.) *Reachability from GC roots, mark and compact or copy, generations.*
* What are GC roots? *Stack locals, statics, active threads, JNI references.*
* Young versus old generation; minor versus major versus full GC. (Very common.) *Eden/survivor/promotion; pause characteristics.*
* Differences between Serial, Parallel, G1 and ZGC. (Common, senior.) *Throughput versus latency; regions; concurrent compaction.*
* What is a memory leak in Java and how do you find one? (Very common.) *Reachable but unused objects; heap dump with MAT, `jcmd`, JFR.*
* Strong, soft, weak and phantom references: when to use each? *Caches, `WeakHashMap`, `Cleaner`.*
* What does `System.gc()` do? Why avoid it? *A hint; may trigger a full collection.*
* What is `finalize()` and why is it deprecated? *Unpredictable; use try-with-resources and `Cleaner`.*
* What causes `OutOfMemoryError: Java heap space` versus `Metaspace` versus `GC overhead limit exceeded`? *Live data exceeds heap; too many classes; almost no memory reclaimed.*
* What is a stop-the-world pause? How would you reduce pauses? (Senior.) *Safepoints; a concurrent collector, smaller heap or fewer allocations, tuning.*
* How would you tune the JVM for a latency-sensitive service in a container? (Senior.) *Heap sizing relative to the container limit, ZGC or G1 with a pause goal, GC logs, measure.*

## Summary

* The GC frees objects that are **unreachable from the GC roots**, not those with no references counted, so cycles are fine.
* The heap is **generational**: new objects in Eden, a cheap copying **young collection**, promotion to the **old generation**.
* Collectors differ in the trade-off between throughput, latency and footprint: **Serial**, **Parallel**, **G1** (default), **ZGC** and **Shenandoah**.
* **Weak, soft and phantom references** and `Cleaner` give controlled interaction with the GC; **try-with-resources** handles non-memory resources.
* Leaks in Java are objects that stay reachable: bound caches, remove listeners, clear `ThreadLocal`s.
* Observe with **GC logs, JFR, `jcmd` and heap dumps**, and tune only after measuring.

Next: [Reflection and Annotations](lesson:reflection-and-annotations).

## References

* [HotSpot Virtual Machine Garbage Collection Tuning Guide, JDK 25](https://docs.oracle.com/en/java/javase/25/gctuning/)
* [Java SE 25 API: `java.lang.ref`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/package-summary.html) and [`Cleaner`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/Cleaner.html)
* [JEP 439: Generational ZGC](https://openjdk.org/jeps/439) and [JEP 474: ZGC: Generational Mode by Default](https://openjdk.org/jeps/474)
* [JEP 421: Deprecate Finalization for Removal](https://openjdk.org/jeps/421)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 7 and 8 (eliminate obsolete object references; avoid finalizers and cleaners) (book)
