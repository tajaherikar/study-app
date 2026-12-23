---
title: Cheat Sheet - JVM Flags and Diagnostic Tools
description: The JVM options you actually set, the command-line tools you use to inspect a running process (jcmd, jstack, jmap, JFR), and a symptom-to-tool guide, with verified examples that show flags changing behaviour.
difficulty: ADVANCED
estimatedTime: 40
order: 69
---

## Why this matters

When a service runs out of memory at 3 a.m., nobody asks you to recite the garbage collector's algorithm; they ask what to look at and what to change. Interviews for experienced roles mirror this: "the heap keeps growing, what do you do?", "how do you find a deadlock in production?", "what flags would you set for a container?". This sheet collects the options and tools in one place; the theory is in [JVM Architecture and Memory](lesson:jvm-architecture-and-memory), [Garbage Collection](lesson:garbage-collection) and [Performance, Profiling and Benchmarking](lesson:performance-and-profiling).

## Prerequisites

* The three lessons linked above.
* A shell, and a JDK on the path (the diagnostic tools ship with the JDK, not with a bare runtime).

## Concept: the sheet

Flag forms: `-Xname` (standard-ish, non-standard), `-XX:+Flag` / `-XX:-Flag` (boolean on/off), `-XX:Name=value`, `-Dkey=value` (system property), `--add-opens`, `--enable-preview` (launcher options). Verify any flag with `java -XX:+PrintFlagsFinal -version`.

### Memory

| Flag | Meaning |
|---|---|
| `-Xms512m` / `-Xmx2g` | Initial / maximum heap. Setting them equal avoids resizing |
| `-XX:MaxRAMPercentage=75` | Max heap as a share of (container) memory: the usual choice in containers |
| `-Xss1m` | Thread stack size |
| `-XX:MaxMetaspaceSize=256m` | Cap class metadata (unbounded by default) |
| `-XX:MaxDirectMemorySize=...` | Cap off-heap direct buffers |
| `-XX:+HeapDumpOnOutOfMemoryError` `-XX:HeapDumpPath=/dumps` | Write a heap dump when the heap is exhausted |
| `-XX:+ExitOnOutOfMemoryError` | Terminate so the orchestrator restarts a clean process |

### Garbage collector

| Flag | Collector | When |
|---|---|---|
| (default) | **G1**, on machines with 2+ CPUs and about 1.8 GB+ memory | General purpose, balanced pause goals |
| `-XX:+UseParallelGC` | Parallel | Batch jobs, throughput over pauses |
| `-XX:+UseZGC` | ZGC (generational by default in recent releases) | Very low pauses, large heaps |
| `-XX:+UseShenandoahGC` | Shenandoah (where included in the build) | Low pauses |
| `-XX:+UseSerialGC` | Serial | Tiny heaps, single CPU, small containers |
| `-XX:MaxGCPauseMillis=200` | G1 pause *goal* (a target, not a guarantee) | |

Tune only with evidence from GC logs.

### Logging and diagnostics flags

| Flag | Purpose |
|---|---|
| `-Xlog:gc*:file=gc.log:time,uptime:filecount=5,filesize=20m` | Unified GC logging (JDK 9+) |
| `-XX:StartFlightRecording=filename=rec.jfr,duration=60s,settings=profile` | Java Flight Recorder at startup |
| `-XX:+PrintFlagsFinal` | Show every flag with its final value |
| `-XX:NativeMemoryTracking=summary` | Track native memory (query with `jcmd VM.native_memory`) |
| `-Djava.security.egd=...`, `-Dfile.encoding=UTF-8` | Common system properties (UTF-8 is default since Java 18) |
| `--enable-preview` | Use preview language features |

### Command-line tools (all take a process id from `jps` or `jcmd`)

| Tool | Use |
|---|---|
| `jps -lv` / `jcmd` | List Java processes |
| `jcmd <pid> Thread.print` (or `jstack <pid>`) | Thread dump, with deadlock detection |
| `jcmd <pid> GC.heap_dump file.hprof` (or `jmap -dump`) | Heap dump for Eclipse MAT / VisualVM |
| `jmap -histo:live <pid>` or `jcmd <pid> GC.class_histogram` | Count of live objects per class |
| `jcmd <pid> GC.run` | Request a GC (diagnostic only) |
| `jcmd <pid> VM.flags`, `VM.system_properties`, `VM.version` | Effective configuration |
| `jcmd <pid> JFR.start name=r duration=60s filename=r.jfr` / `JFR.dump` | Flight recorder on a running process |
| `jstat -gcutil <pid> 1s` | Live GC statistics |
| `jfr print --events jdk.GCPhasePause rec.jfr` / `jfr summary` | Read a recording on the command line |
| `jconsole`, `jvisualvm` (separate download), JDK Mission Control | GUI monitoring and analysis |
| `javap -c -p Class` | Disassemble bytecode |
| `jdeps`, `jlink`, `jpackage` | Dependency analysis, custom runtime image, installers |
| `jshell` | Interactive experiments |

### Symptom to tool

| Symptom | First steps |
|---|---|
| `OutOfMemoryError: Java heap space` | Heap dump on OOM; analyse the dominator tree in MAT; look for growing caches, static collections, listeners |
| Heap fine, process killed by the container | Native memory: metaspace, direct buffers, thread stacks (`-XX:NativeMemoryTracking`), and heap smaller than the limit (`MaxRAMPercentage`) |
| High CPU | Several thread dumps a few seconds apart, or a JFR recording (hot methods); check GC time |
| Frequent or long GC pauses | GC log; `jstat -gcutil`; check allocation rate, heap size, collector choice |
| Application hangs | Thread dump: look for `BLOCKED` threads and the "Found one Java-level deadlock" section |
| Slow only after deploy | Warm-up/JIT, cold caches, connection pools; compare JFR before and after |
| `StackOverflowError` | Look at the repeating frames in the trace (accidental recursion), then `-Xss` only if depth is legitimate |
| Class not found / wrong version | `-verbose:class`, check the class path and module path |

## Code examples

### A flag changes the process

```java title="Heap limit and system property from the command line" jvm="-Xmx64m -Dmode=demo"
import java.lang.management.ManagementFactory;

public class Main {
    public static void main(String[] args) {
        long maxHeapMb = Runtime.getRuntime().maxMemory() / (1024 * 1024);
        System.out.println("max heap is at most 64 MB: " + (maxHeapMb <= 64));
        System.out.println("-Dmode=" + System.getProperty("mode"));

        System.out.println("JVM arguments include the heap flag: "
                + ManagementFactory.getRuntimeMXBean().getInputArguments().contains("-Xmx64m"));

        try {
            long[][] tooMuch = new long[1024][];
            for (int i = 0; i < tooMuch.length; i++) {
                tooMuch[i] = new long[1024 * 1024];       // 8 MB each: 8 GB in total
            }
        } catch (OutOfMemoryError e) {
            System.out.println("caught: " + e.getMessage());
        }
    }
}
```
```output
max heap is at most 64 MB: true
-Dmode=demo
JVM arguments include the heap flag: true
caught: Java heap space
```
> The heap limit really bites: allocating a few 8 MB arrays fails with 'Java heap space'. In production you would not catch an OutOfMemoryError; you would run with -XX:+HeapDumpOnOutOfMemoryError (and often -XX:+ExitOnOutOfMemoryError) and analyse the dump.

### Which collector is running?

```java title="Reading the garbage collector from inside" jvm="-XX:+UseSerialGC"
import java.lang.management.GarbageCollectorMXBean;
import java.lang.management.ManagementFactory;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<GarbageCollectorMXBean> beans = ManagementFactory.getGarbageCollectorMXBeans();
        beans.stream().map(GarbageCollectorMXBean::getName).sorted().forEach(System.out::println);

        byte[][] garbage = new byte[100][];
        for (int i = 0; i < garbage.length; i++) {
            garbage[i] = new byte[1024 * 1024];
        }
        System.gc();                                       // a request: shown only to make the counter move
        long collections = beans.stream().mapToLong(GarbageCollectorMXBean::getCollectionCount).sum();
        System.out.println("at least one collection happened: " + (collections > 0));
    }
}
```
```output
Copy
MarkSweepCompact
at least one collection happened: true
```
> With -XX:+UseSerialGC the two collector beans are called Copy (young generation) and MarkSweepCompact (old generation); with G1 they are 'G1 Young Generation' and 'G1 Old Generation'. The same beans feed monitoring dashboards, which is how you see which collector a service is really using.

### Typical production command line (not run here)

```text
java -XX:MaxRAMPercentage=75 \
     -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps \
     -XX:+ExitOnOutOfMemoryError \
     -Xlog:gc*:file=/logs/gc.log:time,uptime:filecount=5,filesize=20m \
     -XX:StartFlightRecording=filename=/dumps/start.jfr,maxage=1h,settings=default \
     -jar app.jar
```

This text block is a template, not a verified run: adapt paths and limits to your environment and check each flag against your JDK with `java -XX:+PrintFlagsFinal -version`.

## Common mistakes

* Setting `-Xmx` equal to the container limit (no room for metaspace, stacks, direct memory and the OS); use `MaxRAMPercentage` around 70 to 75.
* Copying flag lists from the internet (old `-XX:+UseConcMarkSweepGC`, `-XX:PermSize`): removed flags make the JVM refuse to start or are ignored.
* Tuning GC without a GC log or a measurement.
* Calling `System.gc()` in production code.
* Taking a heap dump without enough disk space, or analysing it on the production machine.
* Reading a single thread dump as proof: take three, a few seconds apart.
* Forgetting that `jcmd` and `jstack` must run as the same user as the target process.

## Under the hood

The launcher parses options and starts the VM, which sizes the heap from the flags, the machine and the cgroup limits (container-aware since JDK 10). The **ergonomics** layer picks default collector and thread counts from CPU count and memory. Diagnostic tools attach through the **Attach API** (a socket or file handshake in the target) and issue *diagnostic commands*; `jcmd` exposes all of them uniformly, and `jstack`, `jmap`, `jinfo` are older front ends. JFR records events into thread-local buffers and flushes them to a file with very low overhead (usually about 1 to 2%), which is why it is safe to leave on.

## Best practices

* Start with defaults (the JVM is well tuned); change one thing at a time, with measurements.
* In containers: `MaxRAMPercentage`, a heap dump path on a volume, `ExitOnOutOfMemoryError`, GC logging on.
* Keep JFR available and learn its basic views; it answers most "why is it slow" questions.
* Practise the tools on a test service **before** an incident.
* Record flags in version control with the deployment configuration.

## Practice

**Exercise 1.** Which tool shows which threads are blocked, and what do you look for?

:::solution
`jcmd <pid> Thread.print` (or `jstack`). Look for threads in `BLOCKED` state waiting on a monitor held by another thread and the "Found one Java-level deadlock" section; take several dumps to see which threads are stuck rather than briefly waiting.
:::

**Exercise 2.** A container with 2 GB runs a JVM with `-Xmx2g` and is killed by the orchestrator. Why, and what do you change?

:::solution
The JVM needs memory beyond the heap (metaspace, thread stacks, code cache, direct buffers, GC structures), so total usage exceeds the limit and the kernel kills the process. Use `-XX:MaxRAMPercentage=70` to `75`, cap metaspace and direct memory if needed, and measure with Native Memory Tracking.
:::

**Exercise 3.** How do you find the class that is leaking?

:::solution
Take a heap dump (`jcmd <pid> GC.heap_dump`), open it in Eclipse MAT, look at the leak suspects and the dominator tree, and follow the path to GC roots. Quick check without a dump: compare `jmap -histo:live` output taken minutes apart and look for classes whose instance counts only grow.
:::

**Mini-challenge.** Run any program of this course with `-Xlog:gc*` and `-XX:StartFlightRecording`, then use `jfr summary` on the recording and find the number of GC events.

## Quick quiz

**1.** Which flag writes a heap dump when memory runs out?

:::answer
`-XX:+HeapDumpOnOutOfMemoryError` (with `-XX:HeapDumpPath`).
:::

**2.** What is the default collector on a typical server-class machine?

:::answer
G1.
:::

**3.** Which tool lists Java processes and sends diagnostic commands?

:::answer
`jcmd`.
:::

**4.** Why take several thread dumps?

:::answer
A single dump is a snapshot; threads that appear in the same place in every dump are the stuck or hot ones.
:::

**5.** What does `-Xss` set?

:::answer
The stack size of each thread.
:::

## Interview corner

* Which JVM flags do you set for a container? (Common.)
* How do you diagnose `OutOfMemoryError`, high CPU, a hang? (Very common for senior roles.)
* G1 vs ZGC vs Parallel: when each? (Common.)
* Heap vs metaspace vs native memory; why can a container be killed with a small heap? (Senior.)
* What is JFR and why can it run in production? (Senior.)

More in [Interview Q&A](/interview), category Concurrency & JVM.

## Summary

* Default settings are good; set the heap relative to the container, enable heap dumps and GC logs, and change one thing at a time.
* `jcmd` is the single entry point: thread dumps, heap dumps, histograms, flags and JFR.
* Match symptoms to tools: OOM to heap dump, hang to thread dump, CPU to JFR or repeated dumps, pauses to GC logs.

This completes the cheat sheets. Continue with the [Interview Q&A](/interview) page to drill the questions, or revisit [Behavioural Interview Guide for Java Developers](lesson:behavioural-interview-guide).

## References

* [The java command (JDK 25)](https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html)
* [jcmd](https://docs.oracle.com/en/java/javase/25/docs/specs/man/jcmd.html), [jstack](https://docs.oracle.com/en/java/javase/25/docs/specs/man/jstack.html), [jmap](https://docs.oracle.com/en/java/javase/25/docs/specs/man/jmap.html)
* [Java Flight Recorder (JDK 25 troubleshooting guide)](https://docs.oracle.com/en/java/javase/25/troubleshoot/)
* [JEP 439: Generational ZGC](https://openjdk.org/jeps/439) and [JEP 474: ZGC Generational Mode by Default](https://openjdk.org/jeps/474)
