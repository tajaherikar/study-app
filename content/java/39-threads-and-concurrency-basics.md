---
title: Threads and Concurrency Basics
description: Start and manage threads with Thread and Runnable, understand join, sleep, interruption, daemon threads and thread states, meet virtual threads, and see why shared mutable state is dangerous.
difficulty: ADVANCED
estimatedTime: 90
order: 39
---

## Why this matters

A modern program rarely does one thing at a time. A web server handles thousands of requests, a desktop app keeps its window responsive while it downloads, a batch job uses all the CPU cores. All of that is **concurrency**: several tasks making progress during the same period. It is also where the hardest bugs in software live: they depend on timing, appear once in a thousand runs, and vanish when you add a `println`. Concurrency is the most heavily tested advanced topic in Java interviews, and you cannot understand frameworks such as Spring, or any server code, without it.

## Prerequisites

* [Exceptions](lesson:exceptions): `InterruptedException` is a checked exception.
* [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces): a `Runnable` is a functional interface.
* [Classes and Objects](lesson:classes-and-objects) and [Encapsulation and Immutability](lesson:encapsulation-and-immutability): the later lessons rely on shared state and immutable objects.
* [Nested and Inner Classes](lesson:nested-and-inner-classes): anonymous classes and lambdas capture variables.

## Concept: Process, thread, concurrency, parallelism

* A **process** is a running program with its own memory. A **thread** is a path of execution *inside* a process. All the threads of a process **share the same heap** (objects), but each thread has its **own stack** (local variables, call chain).
* **Concurrency** means structuring a program as tasks that can overlap in time. **Parallelism** means tasks literally running at the same moment on different cores. A single core can run concurrent tasks by switching quickly between them; the operating system's **scheduler** decides when each thread runs, and **you cannot predict or control the order**.

```text
 process (one JVM)
 ┌───────────────────────────── heap: shared objects ─────────────────────────────┐
 │  thread main     thread worker-1     thread worker-2                           │
 │  [own stack]     [own stack]         [own stack]                               │
 └─────────────────────────────────────────────────────────────────────────────────┘
```

## Concept: Creating threads

A thread needs something to run: a `Runnable` (a task with `void run()`). The ways to start one:

```text
Thread t = new Thread(() -> System.out.println("hello"));   // preferred: pass a Runnable
t.start();                                                  // starts a NEW thread that calls run()
```

Subclassing `Thread` and overriding `run()` also works, but it mixes *what to do* with *how to run it*; prefer passing a `Runnable`. And remember: **`start()` starts a new thread; `run()` is just an ordinary method call on the current thread.**

Everyday code rarely creates raw threads; it submits tasks to an executor (next lessons). But everything is built on this, so learn it first.

## Concept: The thread lifecycle

| State (`Thread.State`) | Meaning |
|---|---|
| `NEW` | created, not yet started |
| `RUNNABLE` | running, or ready to run |
| `BLOCKED` | waiting to enter a `synchronized` block |
| `WAITING` | waiting without a time limit (`join()`, `wait()`, `LockSupport.park`) |
| `TIMED_WAITING` | waiting with a limit (`sleep(ms)`, `join(ms)`) |
| `TERMINATED` | `run()` has finished |

A thread can be started only once.

## Concept: Waiting, sleeping and interrupting

* `t.join()` makes the caller wait until `t` has finished. It is the simplest way to wait for results.
* `Thread.sleep(ms)` pauses the current thread.
* `t.interrupt()` is a polite **request** to stop: it sets the thread's interrupt flag, and wakes a thread that is sleeping or waiting by throwing `InterruptedException` inside it. The target decides how to react (usually: clean up and return). Never swallow an `InterruptedException` silently; either rethrow it, or restore the flag with `Thread.currentThread().interrupt()`.
* There is no safe way to forcibly kill a thread (`stop()` was deprecated and has been removed), so **cooperative cancellation by interruption** is the standard design.

## Concept: Daemon threads

The JVM exits when all **non-daemon** threads have finished. A **daemon** thread (`setDaemon(true)` before `start()`) is a background helper (garbage collection is one) that does not keep the JVM alive.

## Concept: Virtual threads (Java 21)

A classic ("platform") thread is a thin wrapper over an operating-system thread: it costs about a megabyte of stack reservation and thousands of them strain the machine. A **virtual thread** is a lightweight thread managed by the JVM: you can run **millions**, and when one blocks (on I/O, `sleep`, a lock) the JVM unmounts it from its carrier OS thread so the carrier can run another. They are final since **Java 21** (JEP 444), and the best fit is server code with a lot of blocking, "one thread per task". You create them with `Thread.ofVirtual()`, `Thread.startVirtualThread(runnable)` or `Executors.newVirtualThreadPerTaskExecutor()`; the programming model is the same as for ordinary threads. Do not pool them: create one per task.

## Code examples

### start() versus run()

```java title="start creates a thread, run does not"
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Runnable task = () -> System.out.println("running in " + Thread.currentThread().getName());

        Thread t = new Thread(task, "worker");
        t.run();                 // plain method call: executes on main
        t.start();               // new thread
        t.join();                // wait for it to finish
        System.out.println("back in " + Thread.currentThread().getName());
    }
}
```
```output
running in main
running in worker
back in main
```
> Calling run() directly is a common beginner bug: nothing concurrent happens. Naming threads (the second constructor argument) makes logs and thread dumps readable. join() makes the final line deterministic: without it, "back in main" could appear before the worker's line.

### Two threads and join

```java title="Splitting work between threads"
public class Main {
    static long sum(int from, int to) {
        long total = 0;
        for (int i = from; i < to; i++) {
            total += i;
        }
        return total;
    }

    public static void main(String[] args) throws InterruptedException {
        long[] results = new long[2];

        Thread low = new Thread(() -> results[0] = sum(0, 500_000));
        Thread high = new Thread(() -> results[1] = sum(500_000, 1_000_000));
        low.start();
        high.start();
        low.join();
        high.join();

        System.out.println(results[0] + " + " + results[1] + " = " + (results[0] + results[1]));
    }
}
```
```output
124999750000 + 374999750000 = 499999500000
```
> Each thread writes a different array slot, so no two threads touch the same variable, and join guarantees the results are visible to main afterwards. Sharing the work this way needs no locks. A lambda cannot assign to a local variable, but it can write into an array element.

### Thread states

```java title="Observing the lifecycle"
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread t = new Thread(() -> { });

        System.out.println(t.getState() + " alive=" + t.isAlive());
        t.start();
        t.join();
        System.out.println(t.getState() + " alive=" + t.isAlive());

        try {
            t.start();
        } catch (IllegalThreadStateException e) {
            System.out.println("a thread can only be started once");
        }
    }
}
```
```output
NEW alive=false
TERMINATED alive=false
a thread can only be started once
```
> The states in between (RUNNABLE, WAITING, TIMED_WAITING) change too quickly to print deterministically. For a finished task, create a new Thread or, better, submit another task to an executor.

### Interruption

```java title="Cooperative cancellation"
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            try {
                Thread.sleep(60_000);
                System.out.println("finished normally");
            } catch (InterruptedException e) {
                System.out.println("interrupted, flag now: " + Thread.currentThread().isInterrupted());
                Thread.currentThread().interrupt();        // restore the flag for callers
                System.out.println("flag restored: " + Thread.currentThread().isInterrupted());
            }
        }, "sleeper");

        worker.start();
        worker.interrupt();
        worker.join();
        System.out.println("main continues");
    }
}
```
```output
interrupted, flag now: false
flag restored: true
main continues
```
> Interrupting a sleeping thread wakes it immediately with an InterruptedException, and the exception clears the interrupt flag. Good code either stops (here we return) or re-sets the flag so that code further up the stack can still see the request. Interrupting before the thread even reaches sleep is also safe: the flag is set and sleep throws at once.

### An interruptible loop

```java title="Checking the interrupt flag in a busy loop"
public class Main {
    public static void main(String[] args) throws InterruptedException {
        long[] iterations = new long[1];
        Thread worker = new Thread(() -> {
            long count = 0;
            while (!Thread.currentThread().isInterrupted()) {
                count++;
            }
            iterations[0] = count;
        });

        worker.start();
        Thread.sleep(50);
        worker.interrupt();
        worker.join();
        System.out.println("stopped after some work: " + (iterations[0] > 0));
    }
}
```
```output
stopped after some work: true
```
> A loop that does not block never receives an InterruptedException, so it must poll isInterrupted() itself. The exact count differs on every run, which is why we print only a fact that is always true. Writing and reading iterations[0] is safe here because join() makes the worker's writes visible to main.

### Daemon threads and uncaught exceptions

```java title="Daemon flag and exception handlers"
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread daemon = new Thread(() -> { }, "helper");
        daemon.setDaemon(true);
        System.out.println(daemon.getName() + " daemon=" + daemon.isDaemon());
        System.out.println("main daemon=" + Thread.currentThread().isDaemon());

        Thread failing = new Thread(() -> {
            throw new IllegalStateException("boom");
        }, "failing");
        failing.setUncaughtExceptionHandler((thread, error) ->
                System.out.println(thread.getName() + " died with " + error.getMessage()));
        failing.start();
        failing.join();
        System.out.println("main is unaffected");
    }
}
```
```output
helper daemon=true
main daemon=false
failing died with boom
main is unaffected
```
> setDaemon must be called before start (afterwards it throws IllegalThreadStateException). A daemon thread is killed abruptly when the last non-daemon thread ends, so never use one for work that must finish, such as writing a file. An exception that escapes run() kills only that thread; the uncaught-exception handler is the place to log it, otherwise the stack trace goes to standard error and the rest of the program carries on without the thread.

### Virtual threads

```java title="Thousands of cheap threads"
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread v = Thread.ofVirtual().name("virtual-1").start(() -> { });
        v.join();
        System.out.println(v.getName() + " virtual=" + v.isVirtual() + " daemon=" + v.isDaemon());

        AtomicInteger finished = new AtomicInteger();
        List<Thread> threads = new ArrayList<>();
        for (int i = 0; i < 10_000; i++) {
            threads.add(Thread.startVirtualThread(() -> {
                try {
                    Thread.sleep(10);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
                finished.incrementAndGet();
            }));
        }
        for (Thread t : threads) {
            t.join();
        }
        System.out.println(finished.get() + " virtual threads finished");
    }
}
```
```output
virtual-1 virtual=true daemon=true
10000 virtual threads finished
```
> Ten thousand platform threads would be heavy and might exhaust the machine, but ten thousand virtual threads, each blocking in sleep, are routine. Virtual threads are always daemon threads. AtomicInteger is a thread-safe counter, explained in the next lesson; a plain int would lose updates here.

### Thread-confined data with ThreadLocal

```java title="ThreadLocal gives each thread its own copy"
public class Main {
    static final ThreadLocal<String> CURRENT_USER = ThreadLocal.withInitial(() -> "nobody");

    public static void main(String[] args) throws InterruptedException {
        CURRENT_USER.set("main-user");

        Thread t = new Thread(() -> {
            System.out.println("worker sees " + CURRENT_USER.get());
            CURRENT_USER.set("worker-user");
            System.out.println("worker now sees " + CURRENT_USER.get());
        });
        t.start();
        t.join();

        System.out.println("main still sees " + CURRENT_USER.get());
        CURRENT_USER.remove();
    }
}
```
```output
worker sees nobody
worker now sees worker-user
main still sees main-user
```
> A ThreadLocal is a variable with a separate value per thread, a way to avoid sharing. It is used for per-request context in frameworks. Always call remove() when finished, especially on pooled threads, or the value leaks into the next task that reuses the thread.

### The problem: shared mutable state

```java title="Lost updates"
public class Main {
    static int counter = 0;

    public static void main(String[] args) throws InterruptedException {
        Runnable task = () -> {
            for (int i = 0; i < 100_000; i++) {
                counter++;               // read, add one, write: three steps
            }
        };
        Thread a = new Thread(task);
        Thread b = new Thread(task);
        a.start();
        b.start();
        a.join();
        b.join();

        System.out.println("never more than 200000: " + (counter <= 200_000));
        System.out.println("usually less than 200000, and different on each run");
    }
}
```
```output
never more than 200000: true
usually less than 200000, and different on each run
```
> counter++ looks like one operation but is three: read the value, add one, write it back. When both threads read the same old value, one of the increments is lost. The program never prints a wrong "true" claim, but the real count is unpredictable, and that is a race condition. The next lesson shows how to fix it. (We avoid printing the actual number because it changes with every run.)

## Common mistakes and gotchas

**Calling `run()` instead of `start()`.** No new thread; the code runs synchronously.

**Starting a thread twice.** `IllegalThreadStateException`.

**Not joining.** The main thread continues, or the program exits, before the results exist; the output order changes from run to run.

**Swallowing `InterruptedException`.** An empty `catch` makes the thread impossible to cancel. Rethrow, or call `Thread.currentThread().interrupt()`.

**Sharing mutable data without synchronisation.** Lost updates, stale reads and corrupted structures (see the next lesson).

**Assuming an order.** The scheduler may run threads in any order; "thread A started first" proves nothing.

**Using `Thread.sleep` to wait for another thread.** It is a guess and makes tests slow and flaky. Use `join`, latches, futures.

**Creating a thread per small task with platform threads.** It costs memory and time. Use an executor, or virtual threads for blocking tasks.

**Daemon threads for important work.** They are killed mid-task when the program ends.

**Exceptions disappearing in threads.** An uncaught exception terminates only that thread; set a handler or use executors that capture it in a `Future`.

**Using `Thread.stop()`.** Removed; use interruption.

**Forgetting `ThreadLocal.remove()`.** Leaks and cross-request data bleed on pooled threads.

**Printing from many threads and expecting tidy output.** Lines may interleave; log with a thread-safe logger.

**Depending on timing in tests.** Tests that use `sleep(100)` pass on your laptop and fail in CI.

## Under the hood

**Platform threads map to OS threads.** `Thread.start()` asks the operating system for a native thread with its own stack (default size around 1 MB of reserved virtual memory on 64-bit Linux and Windows, set by `-Xss`). The OS scheduler preempts threads, usually after a few milliseconds or when they block, so interleaving is decided outside Java.

**Each thread has its own stack, all share the heap.** Local variables and method parameters live in the stack, so they are private to the thread; objects and static fields live in the heap, so they are shared. A lambda that captures a local variable copies its value, which is why captured locals must be effectively final.

**Why `counter++` is not atomic.** It compiles to bytecode of roughly `getstatic`, `iconst_1`, `iadd`, `putstatic`. The scheduler can switch threads between any two instructions. The CPU also has per-core caches and reorders instructions, so one thread's write may not be visible to another without a synchronisation action; that is the topic of the next lesson (the Java Memory Model).

**`join` and visibility.** The Java Memory Model guarantees that everything a thread did before it finished is visible to a thread that returns from `join()` on it. That is why the examples can read the worker's results without extra locking. `Thread.start()` has the mirror guarantee: the new thread sees everything the starter did before `start()`.

**Interruption is a flag plus wake-ups.** Each thread has a boolean interrupted status. Blocking methods such as `sleep`, `wait`, `join` and many `java.util.concurrent` waits check it, throw `InterruptedException`, and clear it. Blocking socket and classic file reads are not interruptible, but closing the channel or stream wakes them.

**Virtual threads.** A virtual thread is a Java object holding a **continuation**: its stack is copied between the heap and a **carrier thread** (a platform thread from a `ForkJoinPool` sized to the number of cores). When the virtual thread calls a blocking operation that is virtual-thread aware, the continuation **yields**, its stack is parked on the heap, and the carrier runs another virtual thread. It works best for I/O-bound tasks, and gives no benefit for CPU-bound ones (cores are the limit). Historically a virtual thread was *pinned* to its carrier inside a `synchronized` block, which could limit scalability; since Java 24 (JEP 491) `synchronized` no longer pins in most cases. Use `jcmd <pid> Thread.dump_to_file -format=json` to inspect many virtual threads, because ordinary thread dumps do not list them.

**Cost.** Creating a platform thread takes on the order of tens of microseconds and about a megabyte of stack address space; a virtual thread takes about a microsecond and a few hundred bytes up to a few kilobytes of heap, growing with its stack depth.

**Thread dumps.** `jstack <pid>` or `jcmd <pid> Thread.print` lists every thread with its state and stack: the first tool to reach for when a program hangs.

## Best practices

* Prefer **tasks plus executors** over raw threads (next lesson); use raw `Thread` for learning and special cases.
* Pass a `Runnable` or lambda to `Thread`; do not subclass it.
* **Name your threads**.
* Use **`join`**, latches or futures to wait, never `sleep` guesses.
* Handle **interruption** deliberately: stop cleanly, or restore the flag.
* Prefer **sharing nothing**: confine data to one thread, or pass immutable objects.
* Use **virtual threads** for many blocking tasks (servers, I/O); do not pool them.
* Set an **uncaught-exception handler**, or capture failures through futures.
* Do not rely on thread priorities or on ordering.
* Keep tasks small and independent, and design for cancellation from the start.

## Practice

**Exercise 1.** Predict the output (the order of the last two lines is fixed by `join`).

```java
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread t = new Thread(() -> System.out.println("A: " + Thread.currentThread().getName()), "T1");
        t.run();
        t.start();
        t.join();
        System.out.println("B");
    }
}
```

:::solution
`A: main`, then `A: T1`, then `B`. The `run()` call is an ordinary method call and executes in `main`; `start()` creates `T1`, and `join()` makes `main` wait before printing `B`.

```java
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread t = new Thread(() -> System.out.println("A: " + Thread.currentThread().getName()), "T1");
        t.run();
        t.start();
        t.join();
        System.out.println("B");
    }
}
```
```output
A: main
A: T1
B
```
:::

**Exercise 2.** Start three threads named `t1`, `t2`, `t3`, each writing its own name in upper case into its own slot of a `String[]`. After joining all of them, print the array contents with `Arrays.toString`.

:::hint
Use a loop to create the threads, keep them in a list, start them all, then join them all. Capture the loop index in a `final int` copy.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        String[] names = new String[3];
        List<Thread> threads = new ArrayList<>();

        for (int i = 0; i < 3; i++) {
            final int slot = i;
            Thread t = new Thread(() -> names[slot] = Thread.currentThread().getName().toUpperCase(), "t" + (i + 1));
            threads.add(t);
            t.start();
        }
        for (Thread t : threads) {
            t.join();
        }
        System.out.println(Arrays.toString(names));
    }
}
```
```output
[T1, T2, T3]
```
Every thread writes a different slot, so there is no race, and the output is the same on every run even though the threads may run in any order.
:::

**Exercise 3.** The worker below never stops when interrupted, so the program hangs (do not run it as is). Fix it so that `main` finishes and prints `worker stopped`.

```java no-run
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            while (true) {
                try {
                    Thread.sleep(100);
                } catch (InterruptedException e) {
                    // ignored
                }
            }
        });
        worker.start();
        worker.interrupt();
        worker.join();
        System.out.println("worker stopped");
    }
}
```

:::hint
The `catch` block swallows the interruption and the loop continues. Return from the loop (or restore the flag and test it in the loop condition).
:::

:::solution
```java
public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            while (!Thread.currentThread().isInterrupted()) {
                try {
                    Thread.sleep(100);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();     // restore, the loop condition then ends the loop
                }
            }
        });
        worker.start();
        worker.interrupt();
        worker.join();
        System.out.println("worker stopped");
    }
}
```
```output
worker stopped
```
Restoring the flag after catching the exception lets the loop condition see the request and stop. Even if `interrupt()` arrives before the worker reaches `sleep`, the flag is already set and `sleep` throws at once.
:::

**Exercise 4.** Use 1,000 virtual threads that each add `1` to a shared `AtomicInteger`, wait for all of them, and print the total.

:::solution
```java
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        AtomicInteger total = new AtomicInteger();
        List<Thread> threads = new ArrayList<>();
        for (int i = 0; i < 1_000; i++) {
            threads.add(Thread.startVirtualThread(total::incrementAndGet));
        }
        for (Thread t : threads) {
            t.join();
        }
        System.out.println(total.get());
    }
}
```
```output
1000
```
`incrementAndGet` is atomic, so no update is lost. With a plain `int total` and `total++` the result could be less than 1000.
:::

**Exercise 5.** Why does this program print a count that is sometimes below 20, and which two threads' steps interleave to cause it? Describe the three steps of `count++`. (No code to run.)

```java no-run
public class Main {
    static int count = 0;

    public static void main(String[] args) throws InterruptedException {
        Runnable r = () -> { for (int i = 0; i < 10; i++) count++; };
        Thread a = new Thread(r), b = new Thread(r);
        a.start(); b.start(); a.join(); b.join();
        System.out.println(count);
    }
}
```

:::solution
`count++` is read, add one, write back. If thread A reads `5`, then B reads `5`, both compute `6` and both write `6`, so two increments produced only one. With a small loop such as 10 iterations the threads often run one after the other without overlapping, so the bug is rare and hides in tests; with a big loop it shows up almost every time. The fix (next lesson) is an `AtomicInteger`, a `synchronized` block or a lock.
:::

**Mini-challenge: parallel word counter.** Split the list `["a b c", "d e", "f", "g h i j"]` among one thread per line; each thread stores the number of words of its line in its own slot of an `int[]`. After joining, print the per-line counts and the total.

:::hint
`line.split(" ").length`, an `int[]` with one slot per line, and join them all before printing.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        List<String> lines = List.of("a b c", "d e", "f", "g h i j");
        int[] counts = new int[lines.size()];
        List<Thread> threads = new ArrayList<>();

        for (int i = 0; i < lines.size(); i++) {
            final int index = i;
            Thread t = new Thread(() -> counts[index] = lines.get(index).split(" ").length);
            threads.add(t);
            t.start();
        }
        for (Thread t : threads) {
            t.join();
        }

        System.out.println(Arrays.toString(counts));
        System.out.println(Arrays.stream(counts).sum());
    }
}
```
```output
[3, 2, 1, 4]
10
```
Each thread owns exactly one array slot, so nothing is shared between writers, and `join` makes the writes visible to `main`. The structure "split, compute independently, join, combine" is the pattern behind the fork/join framework and parallel streams.
:::

## Quick quiz

**1.** What is the difference between `start()` and `run()`?

:::answer
`start()` creates a new thread that then calls `run()`. Calling `run()` directly just executes the method on the current thread, with no concurrency.
:::

**2.** What do threads of one process share, and what is private to each?

:::answer
They share the heap (objects and static fields). Each has its own stack with local variables and method call frames.
:::

**3.** What does `interrupt()` do?

:::answer
It sets the target thread's interrupt flag and wakes it from blocking calls like `sleep`, `wait` or `join` with an `InterruptedException`. It is a request, and the target must cooperate by stopping.
:::

**4.** Why is `counter++` unsafe on a shared variable?

:::answer
It is three steps (read, add, write), so two threads can read the same value and one update is lost. It is also subject to visibility problems.
:::

**5.** When are virtual threads a good choice?

:::answer
For many concurrent tasks that spend most of their time blocked on I/O (servers, calling remote services). They are cheap, so you create one per task. They do not make CPU-bound work faster.
:::

## Interview corner

* `Thread` versus `Runnable`; why prefer `Runnable`? (Very common, fresher.) *Separate the task from the execution; single inheritance.*
* `start()` versus `run()`. *New thread versus method call.*
* Thread lifecycle and states. *NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED.*
* How do you stop a thread? (Common.) *Interruption and cooperative cancellation; `stop` is removed.*
* What is a daemon thread? *Does not keep the JVM alive.*
* What is a race condition? Give an example. (Very common.) *`counter++`.*
* Concurrency versus parallelism. *Structure versus simultaneous execution.*
* What are virtual threads and how do they differ from platform threads? (Common now, mid to senior.) *JVM-scheduled, cheap, one per task, I/O-bound.*
* What is `ThreadLocal` and what is its danger? *Per-thread values; leaks on pooled threads.*
* How does `join` guarantee visibility? (Senior.) *Happens-before.*

## Summary

* A **thread** is a path of execution; all threads of a process share the heap and each has its own stack.
* `start()` launches a thread, `run()` does not; `join()` waits for completion and makes results visible.
* Cancel with **interruption**: handle `InterruptedException` by stopping or restoring the flag.
* **Daemon** threads do not keep the JVM alive; uncaught exceptions kill only their thread.
* **Virtual threads** (Java 21) are cheap JVM-managed threads for large numbers of blocking tasks.
* Shared mutable state without protection causes **race conditions** such as lost updates; the next lesson fixes them.

Next: [Synchronization and the Java Memory Model](lesson:synchronization-and-the-memory-model).

## References

* [Oracle Java tutorial: Concurrency](https://docs.oracle.com/javase/tutorial/essential/concurrency/index.html)
* [Java SE 25 API: `Thread`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html)
* [JEP 444: Virtual Threads](https://openjdk.org/jeps/444) and [JEP 491: Synchronize Virtual Threads without Pinning](https://openjdk.org/jeps/491)
* Brian Goetz et al., *Java Concurrency in Practice* (book)
* Joshua Bloch, *Effective Java*, 3rd edition, Chapter 11: Concurrency (book)
