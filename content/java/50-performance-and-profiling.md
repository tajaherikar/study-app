---
title: Performance, Profiling and Benchmarking
description: Find and fix performance problems the right way, measure before optimising, understand complexity, allocation and warm-up, record events with Java Flight Recorder, and learn why micro-benchmarks need JMH.
difficulty: ADVANCED
estimatedTime: 90
order: 50
---

## Why this matters

"Premature optimization is the root of all evil", but so is shipping a service that takes ten seconds to answer. Performance work is a skill with a method: **measure, find the real bottleneck, change one thing, measure again**. Developers who guess optimise the wrong code, make it unreadable and gain nothing, while developers who profile often find that one query, one loop or one allocation hot spot accounts for 90% of the time. Interviews probe this too: Big-O reasoning, "how would you find why a service is slow?", "why is this micro-benchmark wrong?". This lesson connects the JVM lessons (JIT, GC) to practical measurement.

## Prerequisites

* [The JVM: Architecture, Class Loading and Memory](lesson:jvm-architecture-and-memory): JIT compilation, warm-up, heap and stack.
* [Garbage Collection](lesson:garbage-collection): allocation pressure and pauses.
* [Collections Framework and Lists](lesson:collections-framework-and-lists) and [Sets and Maps in Depth](lesson:sets-and-maps-in-depth): the complexity of operations.
* [Concurrent Collections and Synchronizers](lesson:concurrent-collections-and-synchronizers): contention as a performance problem.

## Concept: Measure first

Performance has several dimensions: **latency** (time for one request), **throughput** (requests per second), **resource use** (CPU, memory, I/O, connections) and **scalability** (what happens when the load doubles). Averages hide the pain; use **percentiles** (p50, p95, p99): if 1% of requests take ten seconds, one user in a hundred is unhappy.

The workflow:

1. **Define a goal** ("p95 under 200 ms at 100 requests per second").
2. **Measure** in a realistic setting (production-like data and load).
3. **Find the bottleneck** with a profiler, not by guessing.
4. **Change one thing**, measure again, keep it only if it helps.
5. **Stop** when the goal is met.

**Amdahl's law** explains why step 3 matters: if a part takes 10% of the time, making it infinitely fast gains at most 10%.

## Concept: Where time usually goes

In typical Java business applications, in roughly this order of likelihood: **I/O and remote calls** (database queries, N+1 query patterns, HTTP calls, missing indexes, no connection pool), **algorithms and data structures** (an O(n²) loop, a `List.contains` inside a loop, wrong collection), **allocation and GC** (excess temporary objects, huge heaps of live data), **contention** (locks, a single-threaded bottleneck, a too-small thread pool) and, last, **micro-level code** (boxing, string building, reflection). JIT-level micro-tuning rarely matters until everything above is sorted out.

## Concept: Complexity

Big-O describes how cost grows with the input size `n`. The common classes: O(1) hash lookup, O(log n) binary search or `TreeMap` operations, O(n) scanning a list, O(n log n) sorting, O(n²) nested loops over the same data. A fast constant factor cannot rescue a bad class: at a million elements, O(n²) means a trillion steps. This is why replacing a `List.contains` inside a loop by a `HashSet` is the most common big win.

## Concept: Profiling tools

* **Sampling profilers** look at the stack traces of all threads many times per second and report where the time goes (**CPU time**, **wall-clock time**, **allocation**, **lock waits**). They have low overhead and are safe in production.
* **Java Flight Recorder (JFR)** is built into the JDK: a low-overhead event recorder for CPU samples, allocations, GC, locks, I/O and your own events. Start it with `-XX:StartFlightRecording=duration=60s,filename=app.jfr` or `jcmd <pid> JFR.start`, and open the file in **JDK Mission Control** or read it with the `jfr` tool.
* **Flame graphs** (async-profiler, JFR viewers) draw the sampled stacks: wide boxes are the hot code paths.
* **Heap analysis**: `jcmd <pid> GC.class_histogram` (counts of objects per class), heap dumps and Eclipse MAT.
* **Thread dumps** (`jstack`, `jcmd Thread.print`) show blocked or busy threads.
* **Application metrics** (Micrometer, Prometheus, APM tools) show response times and queue sizes over time.

## Concept: Micro-benchmarks lie

Timing a small piece of code with `System.nanoTime()` before and after is almost always wrong on the JVM:

* **Warm-up**: the first iterations run in the interpreter, later ones in compiled code (see the JIT section of the JVM lesson).
* **Dead-code elimination**: if the result is not used, the JIT may remove the computation entirely, so you measure nothing.
* **Constant folding**: inputs known at compile time may be precomputed.
* **GC, CPU frequency, other processes** add noise; results vary between runs and JVM instances.

The standard solution is **JMH** (the Java Microbenchmark Harness, from the OpenJDK project): it forks fresh JVMs, warms up, runs many iterations, and provides `Blackhole` to consume results. Use it for library code and tight loops; for application-level questions use profilers and load tests instead.

## Code examples

### Counting work instead of timing it

```java title="Complexity in numbers"
import java.util.HashSet;
import java.util.Set;

public class Main {
    static long comparisons;

    static boolean hasDuplicateQuadratic(int[] data) {
        for (int i = 0; i < data.length; i++) {
            for (int j = i + 1; j < data.length; j++) {
                comparisons++;
                if (data[i] == data[j]) {
                    return true;
                }
            }
        }
        return false;
    }

    static boolean hasDuplicateHashing(int[] data) {
        Set<Integer> seen = new HashSet<>();
        for (int value : data) {
            if (!seen.add(value)) {
                return true;
            }
        }
        return false;
    }

    public static void main(String[] args) {
        int[] data = new int[1_000];
        for (int i = 0; i < data.length; i++) {
            data[i] = i;                                  // no duplicates: the worst case
        }

        System.out.println(hasDuplicateQuadratic(data) + " after " + comparisons + " comparisons");
        System.out.println(hasDuplicateHashing(data) + " after " + data.length + " set insertions");
    }
}
```
```output
false after 499500 comparisons
false after 1000 set insertions
```
> Counting the basic steps gives exact, repeatable numbers, unlike timings. The nested loops do n(n-1)/2 = 499,500 comparisons for 1,000 elements, and it would be about five billion for 100,000 elements, while the hash-based version does one insertion per element. Each insertion costs more than one comparison, but at this size the difference is a factor of 500, and it grows with n.

### O(log n): binary search

```java title="Halving the problem"
public class Main {
    public static void main(String[] args) {
        int[] sorted = new int[1_000_000];
        for (int i = 0; i < sorted.length; i++) {
            sorted[i] = i;
        }

        int target = 999_999;
        int low = 0;
        int high = sorted.length - 1;
        int steps = 0;
        while (low <= high) {
            steps++;
            int mid = (low + high) >>> 1;
            if (sorted[mid] == target) {
                break;
            } else if (sorted[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        System.out.println("found after at most 20 steps: " + (steps <= 20));
    }
}
```
```output
found after at most 20 steps: true
```
> A million elements need at most log2(1,000,000), about 20, steps. A linear search could need a million. This is why sorted data and balanced trees (TreeMap) or hash tables are so powerful, and why "keep the data indexed" is the first rule of database performance as well.

### Doing the same work twice: memoization

```java title="Caching repeated calculations"
import java.util.HashMap;
import java.util.Map;

public class Main {
    static long calls;

    static long slowFib(int n) {
        calls++;
        return n < 2 ? n : slowFib(n - 1) + slowFib(n - 2);
    }

    static final Map<Integer, Long> MEMO = new HashMap<>();

    static long fastFib(int n) {
        calls++;
        if (n < 2) {
            return n;
        }
        if (MEMO.containsKey(n)) {
            return MEMO.get(n);
        }
        long value = fastFib(n - 1) + fastFib(n - 2);
        MEMO.put(n, value);
        return value;
    }

    public static void main(String[] args) {
        calls = 0;
        System.out.println(slowFib(25) + " with " + calls + " calls");

        calls = 0;
        System.out.println(fastFib(25) + " with " + calls + " calls");
    }
}
```
```output
75025 with 242785 calls
75025 with 49 calls
```
> The naive recursion recomputes the same values exponentially often; remembering each result turns it into a linear algorithm: 49 calls instead of 242,785. Caching is the most universal optimisation (CPU caches, HTTP caches, query caches, memoised functions), and it comes with its own problems: invalidation, memory growth (bound it!) and stale data. Note that the cached map must not be modified from inside computeIfAbsent when recursing, which is why the code uses containsKey and put.

### Allocation is measurable

```java title="How many bytes did that allocate?"
import java.lang.management.ManagementFactory;
import java.util.ArrayList;
import java.util.List;

public class Main {
    static long allocatedBytes() {
        com.sun.management.ThreadMXBean bean =
                (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        return bean.getThreadAllocatedBytes(Thread.currentThread().threadId());
    }

    public static void main(String[] args) {
        long before = allocatedBytes();
        int[] array = new int[1_000];
        long afterArray = allocatedBytes();
        System.out.println("an int[1000] allocates at least 4000 bytes: " + (afterArray - before >= 4_000));

        before = allocatedBytes();
        long sum = 0;
        for (int i = 0; i < 1_000_000; i++) {
            sum += i;
        }
        long afterLoop = allocatedBytes();
        System.out.println("a primitive loop allocates (almost) nothing: " + (afterLoop - before < 10_000));

        before = allocatedBytes();
        List<Long> boxed = new ArrayList<>();
        for (long i = 0; i < 100_000; i++) {
            boxed.add(i);
        }
        long afterBoxing = allocatedBytes();
        System.out.println("100,000 boxed Longs allocate over 1.6 MB: " + (afterBoxing - before > 1_600_000));
        System.out.println(array.length + " " + sum + " " + boxed.size());
    }
}
```
```output
an int[1000] allocates at least 4000 bytes: true
a primitive loop allocates (almost) nothing: true
100,000 boxed Longs allocate over 1.6 MB: true
1000 499999500000 100000
```
> Allocation per thread can be read from the JVM (the com.sun.management extension of ThreadMXBean), which is a precise, repeatable measure for tests ("this method must not allocate in the hot path"). A boxed Long is an object of 16 bytes plus a reference in the list, so 100,000 of them take well over 1.6 MB, while the primitive loop needs no heap at all. The last line prints the three results so that the compiler cannot discard the work.

### String building: a 100-fold difference

```java title="Quadratic versus linear string building"
public class Main {
    public static void main(String[] args) {
        long start = System.nanoTime();
        String concatenated = "";
        for (int i = 0; i < 50_000; i++) {
            concatenated += "x";                          // copies the whole string every time
        }
        long concatTime = System.nanoTime() - start;

        start = System.nanoTime();
        StringBuilder builder = new StringBuilder();
        for (int i = 0; i < 50_000; i++) {
            builder.append("x");
        }
        long builderTime = System.nanoTime() - start;

        System.out.println(concatenated.length() + " " + builder.length());
        System.out.println("StringBuilder at least 5 times faster: " + (builderTime * 5 < concatTime));
    }
}
```
```output
50000 50000
StringBuilder at least 5 times faster: true
```
> Each += creates a new String and copies all previous characters, so 50,000 appends copy over a billion characters in total: an O(n²) algorithm. On a typical machine this loop takes a few hundred milliseconds, against a few milliseconds for the builder, about a hundredfold. Because the gap is so large, even a crude timing shows it reliably, and the program prints only a comparison with a wide safety margin, never the raw times. (The compiler turns a single concatenation expression into efficient code, but it cannot fix a concatenation inside a loop.)

### Recording your own events with Java Flight Recorder

```java title="A custom JFR event"
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import jdk.jfr.Event;
import jdk.jfr.Label;
import jdk.jfr.Name;
import jdk.jfr.Recording;
import jdk.jfr.StackTrace;
import jdk.jfr.consumer.RecordedEvent;
import jdk.jfr.consumer.RecordingFile;

public class Main {
    @Name("demo.Checkout")
    @Label("Checkout")
    @StackTrace(false)
    static class CheckoutEvent extends Event {
        @Label("Items")
        int items;
        String user;
    }

    public static void main(String[] args) throws IOException {
        Path file = Files.createTempFile("recording", ".jfr");

        try (Recording recording = new Recording()) {
            recording.enable("demo.Checkout");
            recording.start();

            for (int i = 1; i <= 3; i++) {
                CheckoutEvent event = new CheckoutEvent();
                event.items = i;
                event.user = "user" + i;
                event.commit();                           // written to the recording
            }

            recording.stop();
            recording.dump(file);
        }

        List<RecordedEvent> events = RecordingFile.readAllEvents(file);
        System.out.println(events.size() + " events of type " + events.get(0).getEventType().getName());
        events.forEach(e -> System.out.println(e.getString("user") + " bought " + e.getInt("items")));
        Files.delete(file);
    }
}
```
```output
3 events of type demo.Checkout
user1 bought 1
user2 bought 2
user3 bought 3
```
> JFR is part of the JDK and cheap enough for production (typically 1 to 2 percent overhead for the default profile). Besides the built-in events (CPU samples, GC pauses, allocations, lock contention, file and socket I/O, JIT compilations) you can define your own business events like this, with a typed payload, and analyse them with JDK Mission Control or the jfr command (jfr print --events demo.Checkout file.jfr). A recording can also be started on a running JVM with jcmd <pid> JFR.start, or at start-up with -XX:StartFlightRecording.

## A benchmark that is done properly

Here is how the string-building comparison looks in JMH. It needs the JMH library and annotation processor on the class path (usually through a Maven or Gradle project), so it is shown but not run by this course:

```text
@State(Scope.Thread)
@BenchmarkMode(Mode.AverageTime)
@OutputTimeUnit(TimeUnit.MICROSECONDS)
@Warmup(iterations = 3, time = 1)
@Measurement(iterations = 5, time = 1)
@Fork(2)
public class ConcatBenchmark {

    @Param({"100", "1000", "10000"})
    int n;

    @Benchmark
    public String concat() {
        String s = "";
        for (int i = 0; i < n; i++) s += "x";
        return s;                                  // returning the value prevents dead-code elimination
    }

    @Benchmark
    public String builder() {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) sb.append("x");
        return sb.toString();
    }
}
```

`@Fork` runs the benchmark in fresh JVMs, `@Warmup` lets the JIT settle, `@Param` shows how the cost grows with `n`, and returning the result (or passing it to a `Blackhole`) stops the JIT from removing the work. The report lists the average time per operation with an error range, which is what you compare, not a single run.

## Common mistakes and gotchas

**Optimising without measuring.** Guessing the hot spot. Profile first.

**Measuring the wrong thing.** A dev laptop with ten rows of data, no network, a debugger attached, or a cold JVM does not predict production.

**Naive micro-benchmarks.** No warm-up, unused results, one run, a single iteration. Use JMH or load-test the real application.

**Averages only.** Report percentiles; watch the tail (p99) and the maximum.

**Optimising the CPU when the time is in I/O.** A 2x faster loop does nothing for a request that waits 200 ms for the database.

**The N+1 query problem.** One query for the list and one more per item (typical of ORMs): fetch with a join or in batches.

**Wrong data structure.** `List.contains` in a loop (O(n²)), `LinkedList` indexed access, removing from the front of an `ArrayList`, a `HashMap` with a bad `hashCode`.

**String concatenation in loops, regex compilation in loops, boxing in hot paths.** Easy wins when profiling points at them.

**Over-caching.** Unbounded caches leak memory; stale caches return wrong data; caches hide a slow query instead of fixing it.

**Over-parallelising.** Parallel streams or thread pools for tiny tasks add overhead; shared locks serialise the work; blocking calls on the common pool starve everything.

**Tuning JVM flags by folklore.** Old `-XX` flags from blog posts may be obsolete. Start with defaults, measure with GC logs and JFR.

**Ignoring the garbage collector.** Allocation-heavy code causes frequent collections; a heap that is too small thrashes, a stop-the-world pause looks like a mysterious latency spike.

**Logging in hot paths** (string building even when the level is off), synchronous logging to a slow disk. Use parameterised logging (`log.debug("x={}", x)`).

**Trusting the first run.** Results of a cold JVM differ from steady state.

**Optimising readable code into unreadable code for a 1% gain.** Maintenance costs more than the CPU time.

## Under the hood

**Why warm-up exists.** HotSpot starts in the interpreter, profiles branch frequencies and receiver types, then C1 and C2 compile hot methods with optimisations based on that profile: inlining, loop unrolling, removal of bounds checks, escape analysis (objects that do not escape are not allocated), devirtualisation of calls (a call site that has only ever seen one class is turned into a direct call, protected by a cheap type check), and branch layout. If a later execution violates an assumption (a new subclass is loaded), the JVM **deoptimizes** and recompiles. This is why a method may get *slower* when you add a second implementation of an interface, and why benchmarks must exercise realistic call patterns.

**Dead-code elimination and constant folding.** The JIT can prove that a result is unused and drop the computation, or compute `Math.sqrt(16)` at compile time. A benchmark that ignores its results, or uses constant inputs, may report impossible numbers such as "0.3 nanoseconds per operation".

**Sampling versus instrumenting.** A sampling profiler pauses threads at **safepoints** (or uses `AsyncGetCallTrace` / perf events to avoid the safepoint bias) and records stack traces; the more samples a method appears in, the more time it takes. An instrumenting profiler modifies the bytecode to count calls and times, with high overhead that distorts what it measures (inlined tiny methods look expensive).

**How JFR works.** Events are written by the JVM and by your code into thread-local buffers, then flushed to a ring of disk chunks in a compact binary format, so recording does not block application threads. Many events have a threshold (for example "only lock waits longer than 10 ms"), which keeps the overhead low.

**CPU caches and memory layout.** An `int[]` is contiguous memory: iterating it is fast because the CPU prefetches whole cache lines (64 bytes). A `List<Integer>` is an array of references to scattered objects, so each element can be a cache miss, which is a large part of the boxing cost. Data layout often matters more than instruction counts.

**False sharing and contention.** Two threads updating different variables that sit on the same cache line invalidate each other's cache (the reason for `@Contended` and for `LongAdder`'s striped cells). A heavily contended lock or a single hot `AtomicLong` can make a multi-threaded program slower than a single-threaded one.

**Latency numbers every programmer should know** (order of magnitude): an L1 cache access about 1 ns, main memory about 100 ns, an SSD read about 100 microseconds, a network round trip in a data centre about 0.5 ms, a disk seek or a cross-continent round trip about 100 ms. A remote call costs a million times more than an arithmetic operation, which is why reducing round trips beats tuning loops.

**Little's law.** The number of requests in a system equals the arrival rate times the time each spends there (L = λW). With 100 requests per second and 200 ms each, about 20 requests are in flight, which tells you the size of the thread or connection pool you need.

## Best practices

* **Set a performance goal**, then measure against it; keep performance tests in CI for critical paths.
* **Profile in a realistic environment** with **JFR** or a sampling profiler; look at CPU, allocation, locks and I/O.
* Fix the **biggest bottleneck first**; usually that is **I/O, queries and algorithms**, not micro-details.
* Choose **data structures by their complexity** (HashSet/HashMap for lookup, TreeMap for order, ArrayDeque for queues, primitive arrays for numeric data).
* Avoid **needless allocation** in hot paths: no boxing, no string concatenation in loops, reuse `Pattern`, `DateTimeFormatter` and other expensive immutable objects.
* **Bound** caches, queues and thread pools; use connection pools; batch database and network calls.
* Benchmark with **JMH**, with realistic data, forks and warm-up; compare distributions, not single numbers.
* Watch **percentiles** and error rates in production with metrics, tracing and JFR.
* Keep **GC logs** on, and tune the collector only with evidence.
* **Measure again** after every change, and prefer clear code unless the profile says otherwise.

## Practice

**Exercise 1.** What are the time complexities of: `ArrayList.get(i)`, `ArrayList.contains(x)`, `HashSet.contains(x)`, `TreeSet.contains(x)`, `LinkedList.get(i)`, `ArrayDeque.addFirst(x)`?

:::solution
`ArrayList.get(i)`: O(1). `ArrayList.contains(x)`: O(n) (a scan). `HashSet.contains(x)`: O(1) on average. `TreeSet.contains(x)`: O(log n). `LinkedList.get(i)`: O(n), it walks the links. `ArrayDeque.addFirst(x)`: O(1) amortised.
:::

**Exercise 2.** This code removes all words found in a blocklist from a list of 100,000 words. Why is it slow, and how do you speed it up?

```java no-run
List<String> blocked = loadBlocklist();          // 50,000 entries
List<String> cleaned = new ArrayList<>();
for (String word : words) {
    if (!blocked.contains(word)) {
        cleaned.add(word);
    }
}
```

:::solution
`blocked.contains(word)` scans the list: up to 50,000 comparisons for each of 100,000 words, about five billion operations in the worst case. Put the blocklist into a `HashSet<String>` once (`Set<String> blocked = new HashSet<>(loadBlocklist());`): each lookup becomes O(1), and the loop does about 100,000 lookups. Measure before and after.
:::

**Exercise 3.** Count how many calls a naive recursive `power(base, exp)` (computing `base * power(base, exp - 1)`) makes for `exp = 20`, and how many a "square and halve" version makes. Print both counts.

:::hint
The fast version uses `power(base, exp / 2)` once and squares it, multiplying by `base` when `exp` is odd.
:::

:::solution
```java
public class Main {
    static int calls;

    static long slowPower(long base, int exp) {
        calls++;
        return exp == 0 ? 1 : base * slowPower(base, exp - 1);
    }

    static long fastPower(long base, int exp) {
        calls++;
        if (exp == 0) {
            return 1;
        }
        long half = fastPower(base, exp / 2);
        return exp % 2 == 0 ? half * half : half * half * base;
    }

    public static void main(String[] args) {
        calls = 0;
        System.out.println(slowPower(2, 20) + " in " + calls + " calls");
        calls = 0;
        System.out.println(fastPower(2, 20) + " in " + calls + " calls");
    }
}
```
```output
1048576 in 21 calls
1048576 in 6 calls
```
The simple version is O(n) and the halving version O(log n): for an exponent of one million it would need about 20 calls instead of a million.
:::

**Exercise 4.** Use `getThreadAllocatedBytes` (as in the lesson) to show that creating one `String` with `new String("x")` allocates something, and that reading `args.length` allocates (almost) nothing. Print two booleans.

:::solution
```java
import java.lang.management.ManagementFactory;

public class Main {
    static long allocated() {
        com.sun.management.ThreadMXBean bean = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        return bean.getThreadAllocatedBytes(Thread.currentThread().threadId());
    }

    public static void main(String[] args) {
        long a = allocated();
        String s = new String("x");
        long b = allocated();
        int length = args.length;
        long c = allocated();

        System.out.println("new String allocates: " + (b - a > 0));
        System.out.println("reading a field allocates (almost) nothing: " + (c - b < 1_000));
        System.out.println(s + length);
    }
}
```
```output
new String allocates: true
reading a field allocates (almost) nothing: true
x0
```
The final `println` makes sure the values are used. The second difference is measured over a few bytes of bookkeeping at most, so a threshold of 1,000 bytes keeps the test stable.
:::

**Exercise 5.** A teammate reports that a REST endpoint became "slow after the last release". List the first five things you do, in order.

:::solution
(1) **Reproduce and quantify**: get numbers (p50/p95/p99 latency, throughput) from monitoring or a load test, and compare with the previous release. (2) **Narrow down by layer**: use distributed tracing or logs with timings to see whether the time is in the application, the database, or a downstream service. (3) **Profile** the application during the slow period (JFR or a sampling profiler; thread dumps if it hangs) to find the hot methods, lock waits or GC pauses. (4) **Check the database**: slow-query log, query count per request (N+1), missing indexes, connection-pool waits. (5) **Look at the diff of the release** for the suspicious change, then fix one thing, measure again against the baseline, and add a performance test so the regression cannot return unnoticed.
:::

**Mini-challenge: find the faster collection.** Without timing anything, show with operation counts that checking membership of 10,000 numbers against a list of 10,000 numbers takes about 50,000,000 comparisons on average for a `List` but only 10,000 lookups with a `HashSet`. Implement a counting linear search, run it for the 10,000 numbers (all present), and print the total comparisons and the total hash lookups.

:::hint
The element `k` of a list `0..9999` is found after `k + 1` comparisons. The sum of `1..10000` is 50,005,000.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class Main {
    static long comparisons;

    static boolean linearContains(List<Integer> list, int value) {
        for (int element : list) {
            comparisons++;
            if (element == value) {
                return true;
            }
        }
        return false;
    }

    public static void main(String[] args) {
        List<Integer> list = new ArrayList<>();
        for (int i = 0; i < 10_000; i++) {
            list.add(i);
        }
        Set<Integer> set = new HashSet<>(list);

        int foundInList = 0;
        for (int i = 0; i < 10_000; i++) {
            if (linearContains(list, i)) {
                foundInList++;
            }
        }

        long lookups = 0;
        int foundInSet = 0;
        for (int i = 0; i < 10_000; i++) {
            lookups++;
            if (set.contains(i)) {
                foundInSet++;
            }
        }

        System.out.println(foundInList + " found with " + comparisons + " comparisons");
        System.out.println(foundInSet + " found with " + lookups + " hash lookups");
    }
}
```
```output
10000 found with 50005000 comparisons
10000 found with 10000 hash lookups
```
The list needs `1 + 2 + ... + 10,000 = 50,005,000` comparisons, the set one lookup per number. Counting operations rather than timing them makes the result exact and independent of the machine.
:::

## Quick quiz

**1.** Why is it a bad idea to optimise code before profiling?

:::answer
Most of the time is usually spent in a small part of the program, often in I/O or an inefficient algorithm. Guessing optimises the wrong code, wastes effort, hurts readability and may gain nothing (Amdahl's law). Measure first, then fix the real bottleneck.
:::

**2.** Why are simple `System.nanoTime()` benchmarks unreliable in Java?

:::answer
Because of JIT warm-up (interpreted, then compiled code), dead-code elimination and constant folding (the measured work may be removed), garbage collection and other noise. JMH addresses these with forks, warm-up iterations and result consumption.
:::

**3.** What is Java Flight Recorder?

:::answer
A low-overhead profiling and event-recording facility built into the JVM. It records CPU samples, allocations, GC, locks, I/O and custom events to a file, which is analysed with JDK Mission Control or the `jfr` tool; it is safe to use in production.
:::

**4.** What is the N+1 query problem?

:::answer
Loading a list with one query and then executing one more query for each element (for example to fetch related entities), giving N+1 database round trips. It is fixed by fetching with a join or batching.
:::

**5.** Why are percentiles better than averages for latency?

:::answer
Averages hide the slow tail: a few very slow requests barely move the mean, but they are what some users experience all the time. p95 and p99 show how bad the slow requests are.
:::

## Interview corner

* How do you find out why a Java application is slow? (Very common.) *Metrics, tracing, profiler (JFR, async-profiler), thread dumps, GC logs, database analysis.*
* What is Big-O of the common collection operations? (Extremely common.) *Table of `ArrayList`, `LinkedList`, `HashMap`, `TreeMap`, `ArrayDeque`.*
* Why is `s += x` in a loop slow? *Quadratic copying; `StringBuilder`.*
* What is JMH and why do we need it? (Common.) *Warm-up, forks, dead-code elimination.*
* What is JIT compilation, and what are inlining and escape analysis? (Mid to senior.) *Tiered compilation, optimisations, deoptimization.*
* How would you reduce GC pauses? (Senior.) *Fewer allocations, right-sized heap, G1 or ZGC settings, avoiding huge live sets.*
* What is false sharing? Contention? (Senior.) *Cache-line effects, lock contention, striping.*
* What is the N+1 problem; how do you diagnose slow database access? (Very common for backend roles.) *Query logs, `EXPLAIN`, indexes, batch fetching.*
* What would you do if p99 latency doubled after a deployment? *Compare with baseline, bisect, profile, check GC, dependencies, rollback if needed.*
* Explain Amdahl's law. *Speed-up limited by the serial fraction.*

## Summary

* **Measure, profile, change one thing, measure again**; optimise the bottleneck (usually I/O, queries and algorithms), not the code you suspect.
* Think in **complexity**: counting operations is exact; the wrong data structure (`List.contains` in a loop, string `+=` in a loop) costs orders of magnitude.
* **Allocation** and the **GC** matter; boxing and temporary objects create pressure; `getThreadAllocatedBytes` and JFR make it visible.
* **Java Flight Recorder** is the built-in production-safe profiler and event recorder; sampling profilers and flame graphs show hot paths; thread dumps and heap histograms diagnose hangs and leaks.
* **Micro-benchmarks need JMH** because of warm-up, JIT optimisations and noise; use percentiles, realistic data, and keep performance tests in CI.
* Cache and parallelise deliberately, bound everything, and prefer readable code unless the profile says otherwise.

Next: [Unit Testing with JUnit 5](lesson:unit-testing-with-junit-5), the first lesson of the professional toolkit.

## References

* [Java Flight Recorder (JDK 25)](https://docs.oracle.com/en/java/javase/25/jfapi/) and [JDK Mission Control](https://www.oracle.com/java/technologies/jdk-mission-control.html)
* [OpenJDK JMH (Java Microbenchmark Harness)](https://github.com/openjdk/jmh) and its [samples](https://github.com/openjdk/jmh/tree/master/jmh-samples/src/main/java/org/openjdk/jmh/samples)
* [Java SE 25 API: `jdk.jfr`](https://docs.oracle.com/en/java/javase/25/docs/api/jdk.jfr/jdk/jfr/package-summary.html) and [`java.lang.management`](https://docs.oracle.com/en/java/javase/25/docs/api/java.management/java/lang/management/package-summary.html)
* Brian Goetz et al., *Java Concurrency in Practice*, chapter 11 (performance and scalability) (book)
* Scott Oaks, *Java Performance: In-Depth Advice for Tuning and Programming Java 8, 11, and Beyond* (book)
