---
title: Synchronization and the Java Memory Model
description: Make shared state safe with synchronized, volatile, atomic classes and locks, understand visibility and happens-before, and recognise and prevent deadlocks.
difficulty: ADVANCED
estimatedTime: 100
order: 40
---

## Why this matters

The previous lesson ended with a counter that loses updates. Two problems cause nearly all concurrency bugs: **atomicity** (a multi-step operation is interleaved with another thread's steps) and **visibility** (one thread does not see another thread's write at all, or sees it late). Java gives you tools for both: `synchronized`, `volatile`, atomic classes and explicit locks. Knowing when each is right, and how the **Java Memory Model** (JMM) defines what is guaranteed, is the dividing line between code that merely works on your machine and code that is correct. "Explain `volatile` versus `synchronized`" and "how do you avoid deadlock?" are asked in almost every senior Java interview.

## Prerequisites

* [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics): threads, `join`, race conditions.
* [Encapsulation and Immutability](lesson:encapsulation-and-immutability): immutable objects are the easiest thread-safe objects.
* [Exceptions](lesson:exceptions): locks must be released in `finally`.

## Concept: Atomicity and the monitor lock

Every Java object has an **intrinsic lock** (monitor). The `synchronized` keyword acquires it:

```text
synchronized (lockObject) {     // acquire lockObject's monitor, or wait (BLOCKED) until it is free
    // critical section: only one thread at a time can be here for the SAME lockObject
}                               // release, even if an exception is thrown
```

`synchronized` on an **instance method** locks `this`; on a **static method** it locks the `Class` object. Locks are **reentrant**: a thread that already holds a lock can enter another block guarded by the same lock.

Mutual exclusion alone is not the whole story: all code that touches the shared data must use **the same lock**, for reads as well as writes.

## Concept: Visibility and the memory model

Each CPU core has caches, and compilers and CPUs **reorder** instructions for speed. Without synchronisation, a write made by one thread may never be seen by another, or may be seen out of order. The JMM defines the **happens-before** relation: if action A happens-before action B, then A's effects are visible to B. The rules you will use:

* Releasing a monitor (`synchronized` exit) happens-before every later acquisition of the *same* monitor.
* A write to a `volatile` variable happens-before every later read of that variable.
* `Thread.start()` happens-before everything in the started thread; everything in a thread happens-before a successful `join()` on it.
* Writes to `final` fields in a constructor are visible to any thread that obtains the reference (when `this` does not escape during construction).
* Actions in one thread happen-before later actions in the same thread (program order).

If two threads access a variable, at least one writes, and there is **no** happens-before relation between them, you have a **data race**, and the behaviour is undefined in practice.

## Concept: volatile

`volatile` guarantees **visibility and ordering** of a single variable: every read sees the latest write. It does **not** make compound actions atomic: `volatile int n; n++` is still a race. It is right for flags (`running`, `shutdownRequested`) and for safely publishing an immutable object by reference.

## Concept: Atomic classes and compare-and-set

`java.util.concurrent.atomic` has `AtomicInteger`, `AtomicLong`, `AtomicBoolean`, `AtomicReference<T>`, `LongAdder` and more. They use the CPU's **compare-and-swap** (CAS) instruction: "set the value to new only if it is still old", retried in a loop. This is **lock-free**: threads never block each other, and it is the best choice for counters, flags and simple state. Under heavy contention `LongAdder` (for sums) scales better than `AtomicLong`.

## Concept: Explicit locks

`java.util.concurrent.locks.ReentrantLock` offers what `synchronized` cannot: `tryLock()` (do not wait, or wait with a timeout), interruptible waits (`lockInterruptibly`), fairness options, several `Condition` queues, and `ReadWriteLock`/`StampedLock` for read-mostly data. The price: you must unlock in a `finally` block yourself.

## Concept: Deadlock

A **deadlock** happens when threads wait for each other forever: A holds lock 1 and waits for lock 2, while B holds lock 2 and waits for lock 1. Four conditions must all hold: mutual exclusion, hold-and-wait, no preemption and circular wait. Break one of them, typically by **always acquiring locks in the same global order**, by using `tryLock` with a timeout, or by not holding a lock while calling unknown code. Related problems: **livelock** (threads keep reacting to each other and make no progress) and **starvation** (a thread never gets the lock).

## Code examples

### Fixing the counter with synchronized

```java title="A synchronized counter"
public class Main {
    static class Counter {
        private int value;

        synchronized void increment() {
            value++;
        }

        synchronized int get() {
            return value;
        }
    }

    public static void main(String[] args) throws InterruptedException {
        Counter counter = new Counter();
        Runnable task = () -> {
            for (int i = 0; i < 100_000; i++) {
                counter.increment();
            }
        };
        Thread a = new Thread(task);
        Thread b = new Thread(task);
        a.start();
        b.start();
        a.join();
        b.join();
        System.out.println(counter.get());
    }
}
```
```output
200000
```
> Both increment() and get() lock the same object (this), so increments cannot interleave and the final read sees every write. get() is synchronized too: reading without the lock would give no visibility guarantee. The result is now the same on every run.

### Synchronized blocks and private locks

```java title="Narrow critical sections and a private lock object"
import java.util.ArrayList;
import java.util.List;

public class Main {
    static class Log {
        private final Object lock = new Object();
        private final List<String> entries = new ArrayList<>();

        void add(String entry) {
            String stamped = "[" + entry.toUpperCase() + "]";     // work outside the lock
            synchronized (lock) {
                entries.add(stamped);
            }
        }

        int size() {
            synchronized (lock) {
                return entries.size();
            }
        }
    }

    public static void main(String[] args) throws InterruptedException {
        Log log = new Log();
        Thread a = new Thread(() -> { for (int i = 0; i < 1_000; i++) log.add("a"); });
        Thread b = new Thread(() -> { for (int i = 0; i < 1_000; i++) log.add("b"); });
        a.start();
        b.start();
        a.join();
        b.join();
        System.out.println(log.size());
    }
}
```
```output
2000
```
> A private lock object cannot be locked by outside code, which would otherwise be able to interfere with a class that synchronizes on this. Keep critical sections as short as possible: only the shared access is inside the block. An unsynchronized ArrayList mutated by two threads can lose elements or throw exceptions.

### Reentrancy

```java title="A thread can re-enter its own lock"
public class Main {
    synchronized void outer() {
        System.out.println("outer, holds lock: " + Thread.holdsLock(this));
        inner();
    }

    synchronized void inner() {
        System.out.println("inner, holds lock: " + Thread.holdsLock(this));
    }

    public static void main(String[] args) {
        new Main().outer();
    }
}
```
```output
outer, holds lock: true
inner, holds lock: true
```
> If locks were not reentrant, outer() would block forever waiting for inner() to get the lock it already owns. Thread.holdsLock is handy in assertions.

### volatile for a stop flag

```java title="Visibility with volatile"
public class Main {
    static volatile boolean running = true;

    public static void main(String[] args) throws InterruptedException {
        long[] loops = new long[1];
        Thread worker = new Thread(() -> {
            long n = 0;
            while (running) {
                n++;
            }
            loops[0] = n;
        });
        worker.start();
        Thread.sleep(50);
        running = false;
        worker.join();
        System.out.println("worker saw the flag change: " + (loops[0] > 0));
    }
}
```
```output
worker saw the flag change: true
```
> Because running is volatile, the write by main is guaranteed to become visible to the worker. Without volatile the JIT compiler is allowed to read the variable once and keep it in a register, turning the loop into while (true), and the program could hang forever. Often it works on one machine and hangs on another, which is what makes visibility bugs so nasty. For this particular job interruption (previous lesson) is also a good choice.

### volatile does not make ++ atomic

```java title="volatile is not enough for compound actions"
public class Main {
    static volatile int counter = 0;

    public static void main(String[] args) throws InterruptedException {
        Runnable task = () -> {
            for (int i = 0; i < 100_000; i++) {
                counter++;
            }
        };
        Thread a = new Thread(task);
        Thread b = new Thread(task);
        a.start();
        b.start();
        a.join();
        b.join();
        System.out.println("at most 200000: " + (counter <= 200_000));
    }
}
```
```output
at most 200000: true
```
> The reads and writes are visible, but counter++ is still read, add, write; two threads can read the same value. The real result varies from run to run and is usually below 200000, so we print only the claim that always holds. Use an atomic class or a lock.

### Atomic classes

```java title="AtomicInteger, compareAndSet and LongAdder"
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import java.util.concurrent.atomic.LongAdder;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        AtomicInteger hits = new AtomicInteger();
        LongAdder total = new LongAdder();
        Runnable task = () -> {
            for (int i = 0; i < 100_000; i++) {
                hits.incrementAndGet();
                total.add(2);
            }
        };
        Thread a = new Thread(task);
        Thread b = new Thread(task);
        a.start();
        b.start();
        a.join();
        b.join();
        System.out.println(hits.get() + " " + total.sum());

        AtomicInteger value = new AtomicInteger(5);
        System.out.println(value.compareAndSet(5, 6) + " " + value.get());
        System.out.println(value.compareAndSet(5, 7) + " " + value.get());
        System.out.println(value.updateAndGet(x -> x * 10));
        System.out.println(value.getAndAdd(1) + " " + value.get());
        System.out.println(value.accumulateAndGet(5, Math::max));

        AtomicReference<String> name = new AtomicReference<>("ada");
        name.updateAndGet(String::toUpperCase);
        System.out.println(name.get());
    }
}
```
```output
200000 400000
true 6
false 6
60
60 61
61
ADA
```
> Each method is a single atomic step. incrementAndGet uses compare-and-swap in a retry loop, so two threads never lose an update and never block. compareAndSet succeeds only if the current value is the expected one, which is the building block for lock-free algorithms; the function passed to updateAndGet must be side-effect free because it can be retried. LongAdder keeps several partial counters and adds them in sum(), which is faster than one AtomicLong when many threads increment, but it only supports accumulation.

### ReentrantLock and tryLock

```java title="Explicit locks"
import java.util.concurrent.locks.ReentrantLock;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        ReentrantLock lock = new ReentrantLock();

        lock.lock();
        try {
            System.out.println("main holds the lock: " + lock.isHeldByCurrentThread());

            Thread other = new Thread(() -> {
                boolean got = lock.tryLock();
                System.out.println("other got the lock: " + got);
                if (got) {
                    lock.unlock();
                }
            });
            other.start();
            other.join();
        } finally {
            lock.unlock();
        }

        System.out.println("locked after unlock: " + lock.isLocked());
    }
}
```
```output
main holds the lock: true
other got the lock: false
locked after unlock: false
```
> tryLock returns immediately with false when another thread holds the lock, so the thread can do something else instead of waiting (tryLock(timeout, unit) waits at most that long). The lock/try/finally/unlock shape is mandatory: if you forget the finally and an exception occurs, the lock is held forever. Unlike synchronized, nothing releases an explicit lock for you.

### wait and notify: a one-slot mailbox

```java title="Guarded waiting with wait and notifyAll"
public class Main {
    static class Mailbox {
        private String message;

        synchronized void put(String text) {
            message = text;
            notifyAll();                         // wake the waiting consumers
        }

        synchronized String take() throws InterruptedException {
            while (message == null) {            // always wait in a loop
                wait();                          // releases the lock while waiting
            }
            String result = message;
            message = null;
            return result;
        }
    }

    public static void main(String[] args) throws InterruptedException {
        Mailbox box = new Mailbox();
        String[] received = new String[1];

        Thread consumer = new Thread(() -> {
            try {
                received[0] = box.take();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        consumer.start();

        Thread.sleep(50);                        // the consumer is probably already waiting
        box.put("hello");
        consumer.join();
        System.out.println(received[0]);
    }
}
```
```output
hello
```
> wait() gives up the lock and sleeps until another thread calls notify or notifyAll on the same object, then re-acquires the lock. The check must be in a while loop because of spurious wake-ups and because the condition may have changed again. The program is correct whether or not the consumer has reached wait() when put runs, because take() checks the condition first. In new code, prefer BlockingQueue (a later lesson), which hides all of this.

### A real deadlock, detected

```java title="Two locks taken in opposite order"
import java.lang.management.ManagementFactory;
import java.lang.management.ThreadMXBean;
import java.util.concurrent.CountDownLatch;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        Object first = new Object();
        Object second = new Object();
        CountDownLatch bothHoldOne = new CountDownLatch(2);

        Thread t1 = new Thread(() -> lockBoth(first, second, bothHoldOne), "t1");
        Thread t2 = new Thread(() -> lockBoth(second, first, bothHoldOne), "t2");
        t1.setDaemon(true);                      // so that the JVM can exit despite the deadlock
        t2.setDaemon(true);
        t1.start();
        t2.start();

        ThreadMXBean bean = ManagementFactory.getThreadMXBean();
        long[] ids = null;
        for (int i = 0; i < 500 && ids == null; i++) {
            Thread.sleep(10);
            ids = bean.findDeadlockedThreads();
        }
        System.out.println("deadlocked threads: " + (ids == null ? 0 : ids.length));
    }

    static void lockBoth(Object a, Object b, CountDownLatch gate) {
        synchronized (a) {
            gate.countDown();
            try {
                gate.await();                    // make sure both threads hold their first lock
            } catch (InterruptedException e) {
                return;
            }
            synchronized (b) {
                System.out.println("never reached");
            }
        }
    }
}
```
```output
deadlocked threads: 2
```
> Thread t1 holds first and waits for second; t2 holds second and waits for first. Neither can ever continue. The latch only forces the unlucky timing so that the demonstration is reliable; in real code it happens rarely and unpredictably, which is why deadlocks survive testing. The JVM can find monitor deadlocks: ThreadMXBean.findDeadlockedThreads, jstack and jcmd Thread.print all report them with the stacks involved.

### Preventing deadlock with lock ordering

```java title="Always lock in a global order"
public class Main {
    static class Account {
        final int id;
        long balance;

        Account(int id, long balance) {
            this.id = id;
            this.balance = balance;
        }
    }

    static void transfer(Account from, Account to, long amount) {
        Account firstLock = from.id < to.id ? from : to;      // the same order for every caller
        Account secondLock = from.id < to.id ? to : from;
        synchronized (firstLock) {
            synchronized (secondLock) {
                from.balance -= amount;
                to.balance += amount;
            }
        }
    }

    public static void main(String[] args) throws InterruptedException {
        Account a = new Account(1, 1_000);
        Account b = new Account(2, 1_000);

        Thread t1 = new Thread(() -> { for (int i = 0; i < 10_000; i++) transfer(a, b, 1); });
        Thread t2 = new Thread(() -> { for (int i = 0; i < 10_000; i++) transfer(b, a, 1); });
        t1.start();
        t2.start();
        t1.join();
        t2.join();

        System.out.println(a.balance + " " + b.balance + " total " + (a.balance + b.balance));
    }
}
```
```output
1000 1000 total 2000
```
> The two threads transfer in opposite directions, the classic setup for a deadlock. Because every call locks the account with the smaller id first, no cycle of waiting can form. Money is conserved, and the program always terminates. Locking the from account first and then the to account would hang this program, usually within a fraction of a second.

### Immutable objects need no locks

```java title="Sharing immutable data safely"
import java.util.List;

public class Main {
    record Config(String host, int port, List<String> tags) {
        Config {
            tags = List.copyOf(tags);            // defensive, unmodifiable copy
        }
    }

    static volatile Config current = new Config("localhost", 8080, List.of("dev"));

    public static void main(String[] args) throws InterruptedException {
        Thread reader = new Thread(() -> {
            Config c = current;                   // read the reference once
            System.out.println(c.host() + ":" + c.port());
        });
        reader.start();
        reader.join();

        current = new Config("example.org", 443, List.of("prod"));   // replace, never modify
        System.out.println(current.host() + ":" + current.port() + " " + current.tags());
    }
}
```
```output
localhost:8080
example.org:443 [prod]
```
> A record with final fields and an unmodifiable list cannot change after construction, so any thread can read it without locking. To "change" the configuration, build a new object and publish it through a volatile (or atomic) reference; readers see either the complete old object or the complete new one, never a half-built mixture. This pattern (immutable snapshot plus an atomic swap) is behind many lock-free designs.

## Common mistakes and gotchas

**Synchronizing writes but not reads.** All accesses to the shared data need the same lock, otherwise there is no visibility guarantee.

**Different locks for the same data.** Two `synchronized` methods on different objects do not exclude each other. `synchronized` on a non-static method locks the *instance*, so two instances do not exclude each other either.

**Locking on the wrong object.** A `String` literal or boxed `Integer` (shared and cached across the program), `this` when outsiders can lock it, or a field that is reassigned (the lock changes). Use a `private final Object lock`.

**Thinking `volatile` makes `++` or check-then-act atomic.** It does not.

**Check-then-act races.** `if (!map.containsKey(k)) map.put(k, v)` is two steps even on a synchronized map. Use `putIfAbsent`, `computeIfAbsent`, or hold one lock across both.

**Forgetting `unlock()` in `finally`.** The lock is never released after an exception.

**Calling unknown code while holding a lock.** Callbacks and listeners may take other locks, which leads to deadlock. Release the lock before calling out.

**Locks in inconsistent order.** The classic deadlock. Define a global lock order.

**`wait()` without a loop**, or `wait`/`notify` outside `synchronized` (`IllegalMonitorStateException`). Prefer higher-level utilities.

**Too much synchronization.** A whole-method lock on a hot path serialises the program. Keep critical sections small, or use atomics and concurrent collections.

**Double-checked locking without `volatile`.** It can publish a half-constructed object. Use a holder class, an enum singleton, or `volatile`.

**Letting `this` escape in a constructor** (starting a thread or registering a listener there). Other threads can see a partly built object.

**Relying on timing** (`sleep`) to make threads "take turns".

**Assuming that a library class is thread-safe.** `ArrayList`, `HashMap`, `SimpleDateFormat` (the old class) and `StringBuilder` are not.

## Under the hood

**The monitor.** In HotSpot each object's header contains a **mark word** that records its lock state. An uncontended lock is a cheap compare-and-swap on the mark word (a thin lock). When there is contention the JVM inflates the lock into a full monitor object with a queue of waiting threads, and blocked threads are parked by the OS. Biased locking, which used to optimise the single-threaded case, was disabled by default in Java 15 and later removed.

**What `synchronized` guarantees to the CPU.** Entering a monitor acts as an *acquire* and leaving as a *release*: the JIT and the CPU may not move memory accesses out of the block in the wrong direction, and cached values are made visible. That is the machine-level meaning of happens-before.

**Why `volatile` works.** A volatile write is followed by a store barrier (on x86, effectively a `lock`-prefixed instruction) and a volatile read prevents the compiler from caching the value. It also forbids reordering of the surrounding accesses in the ways the JMM lists. Plain variables get no such treatment, so the JIT may hoist a read out of a loop.

**Compare-and-swap.** `AtomicInteger.incrementAndGet()` is implemented with the `Unsafe`/`VarHandle` intrinsic that compiles to one CPU instruction (`lock cmpxchg` on x86). If the value changed in between, the instruction fails and the loop retries. This can suffer from the **ABA problem** (value changed from A to B and back to A, which CAS cannot tell from "unchanged"); `AtomicStampedReference` adds a version stamp to detect it.

**Memory model in one sentence.** The JMM allows a thread to see the writes of another thread only if a happens-before chain connects them; in between, reads may return stale values and operations may be reordered, as long as the result is unchanged for a single thread (as-if-serial).

**Final fields.** The JMM gives `final` fields a special guarantee: once the constructor finishes, every thread sees the final field values (and the objects reachable through them as they were at that time), even if the reference was published through a data race. This is part of why immutable classes are inherently thread-safe.

**Lock costs.** Uncontended locking costs a few nanoseconds. The real costs appear under contention: threads blocked and woken by the operating system, cache lines bouncing between cores, and lost parallelism (Amdahl's law: the serial part limits the speedup).

**Virtual threads and locks.** A virtual thread that blocks on a `ReentrantLock` yields its carrier thread. Since Java 24 (JEP 491) one that waits for a `synchronized` monitor does too, so the old advice to replace `synchronized` with `ReentrantLock` for virtual threads is no longer needed on current JDKs.

## Best practices

* **Prefer not sharing**: confine data to a thread, or share only **immutable** objects.
* If you must share mutable state, **guard all access with the same lock**, or use an atomic class or a concurrent collection.
* Use **`private final` lock objects** and keep critical sections **small**.
* Use **`volatile`** only for independent flags and safe publication of immutable objects.
* Use **atomics** for counters and simple state; `LongAdder` for hot counters.
* Always **`unlock()` in `finally`**.
* Define a **global lock order** and never call unknown code while holding a lock.
* Prefer **higher-level utilities** (executors, `BlockingQueue`, latches, concurrent collections) to `wait`/`notify`.
* Document which class is **thread-safe**, which is not, and which lock guards which field (`@GuardedBy` annotations help tools).
* Test with stress tests and tools (jcstress, thread sanitizers, code review); do not trust "it ran fine".

## Practice

**Exercise 1.** Predict whether the program can print something less than `20000` and why, then fix it with `synchronized` in the smallest possible way.

```java no-run
public class Main {
    static int count = 0;

    static void inc() {
        count++;
    }

    public static void main(String[] args) throws InterruptedException {
        Thread a = new Thread(() -> { for (int i = 0; i < 10_000; i++) inc(); });
        Thread b = new Thread(() -> { for (int i = 0; i < 10_000; i++) inc(); });
        a.start(); b.start(); a.join(); b.join();
        System.out.println(count);
    }
}
```

:::solution
Yes: `count++` is read, add, write, so interleaved threads can lose updates. Making the static method `synchronized` locks the `Main.class` object, which both threads share, and `join` makes the final value visible to `main`.

```java
public class Main {
    static int count = 0;

    static synchronized void inc() {
        count++;
    }

    public static void main(String[] args) throws InterruptedException {
        Thread a = new Thread(() -> { for (int i = 0; i < 10_000; i++) inc(); });
        Thread b = new Thread(() -> { for (int i = 0; i < 10_000; i++) inc(); });
        a.start(); b.start(); a.join(); b.join();
        System.out.println(count);
    }
}
```
```output
20000
```
:::

**Exercise 2.** Replace the lock in the previous exercise with an `AtomicInteger`. What do you gain?

:::solution
```java
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static final AtomicInteger count = new AtomicInteger();

    public static void main(String[] args) throws InterruptedException {
        Thread a = new Thread(() -> { for (int i = 0; i < 10_000; i++) count.incrementAndGet(); });
        Thread b = new Thread(() -> { for (int i = 0; i < 10_000; i++) count.incrementAndGet(); });
        a.start(); b.start(); a.join(); b.join();
        System.out.println(count.get());
    }
}
```
```output
20000
```
The atomic version needs no lock: threads never block each other and cannot deadlock, and `incrementAndGet` combines the read, the add and the write into one atomic operation. It only works for a single variable; when several fields must change together you still need a lock.
:::

**Exercise 3.** Two threads each print the same flag. Which keyword is missing so that the worker is guaranteed to stop, and what could go wrong without it?

```java no-run
public class Main {
    static boolean done = false;

    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            while (!done) { }
            System.out.println("worker finished");
        });
        worker.start();
        Thread.sleep(100);
        done = true;
        worker.join();
    }
}
```

:::solution
The flag must be `volatile`. Without it nothing forces the worker to re-read `done` from memory: the JIT compiler may hoist the read out of the loop, so the worker spins forever (or until the compiler decides otherwise), and `join()` never returns. With `static volatile boolean done` the write in `main` happens-before the worker's next read.

```java
public class Main {
    static volatile boolean done = false;

    public static void main(String[] args) throws InterruptedException {
        Thread worker = new Thread(() -> {
            while (!done) { }
            System.out.println("worker finished");
        });
        worker.start();
        Thread.sleep(100);
        done = true;
        worker.join();
    }
}
```
```output
worker finished
```
:::

**Exercise 4.** A `BankAccount` has `deposit` and `withdraw` and a method `transferTo(other, amount)`. Why is making `deposit` and `withdraw` `synchronized` not enough to make transfers safe against deadlock, and what is the fix?

:::solution
Transfers lock two accounts, and when one thread transfers A to B while another transfers B to A, and each takes its source lock first, they can wait for each other forever. Individually synchronized methods also do not make the *pair* of operations atomic: another thread could observe the money missing from both accounts in between. The fix is to lock both accounts in a consistent global order (for example by account id), as in the lesson's `transfer`, and to perform both changes inside the two nested locks.
:::

**Exercise 5.** Write a thread-safe `RateLimiter` with `boolean tryAcquire()` that allows at most 3 calls in total, using an `AtomicInteger` and `compareAndSet` in a loop (no locks). Call it five times and print the results.

:::hint
Loop: read the current value; if it is 3 or more return `false`; if `compareAndSet(current, current + 1)` succeeds return `true`; otherwise retry.
:::

:::solution
```java
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static class RateLimiter {
        private final AtomicInteger used = new AtomicInteger();
        private final int limit;

        RateLimiter(int limit) {
            this.limit = limit;
        }

        boolean tryAcquire() {
            while (true) {
                int current = used.get();
                if (current >= limit) {
                    return false;
                }
                if (used.compareAndSet(current, current + 1)) {
                    return true;
                }
            }
        }
    }

    public static void main(String[] args) {
        RateLimiter limiter = new RateLimiter(3);
        for (int i = 0; i < 5; i++) {
            System.out.print(limiter.tryAcquire() + " ");
        }
        System.out.println();
    }
}
```
```output
true true true false false 
```
The check and the update must be one atomic step; a plain `get` followed by `incrementAndGet` would let two threads both pass the check with the counter at 2. The compare-and-set loop retries when another thread changed the counter in between.
:::

**Mini-challenge: thread-safe bounded stack.** Implement `BoundedStack` with capacity 3, `synchronized` methods `boolean push(int)` (false if full) and `OptionalInt pop()`. Have two threads each push the numbers `1` to `5`, wait for both, and print how many pushes succeeded in total and the size of what is left after popping everything.

:::hint
Count successes in an `AtomicInteger`. With capacity 3 the successes are always exactly 3, whichever thread wins.
:::

:::solution
```java
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.OptionalInt;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static class BoundedStack {
        private final Deque<Integer> items = new ArrayDeque<>();
        private final int capacity;

        BoundedStack(int capacity) {
            this.capacity = capacity;
        }

        synchronized boolean push(int value) {
            if (items.size() >= capacity) {
                return false;
            }
            items.push(value);
            return true;
        }

        synchronized OptionalInt pop() {
            return items.isEmpty() ? OptionalInt.empty() : OptionalInt.of(items.pop());
        }
    }

    public static void main(String[] args) throws InterruptedException {
        BoundedStack stack = new BoundedStack(3);
        AtomicInteger successes = new AtomicInteger();

        Runnable pusher = () -> {
            for (int i = 1; i <= 5; i++) {
                if (stack.push(i)) {
                    successes.incrementAndGet();
                }
            }
        };
        Thread a = new Thread(pusher);
        Thread b = new Thread(pusher);
        a.start();
        b.start();
        a.join();
        b.join();

        int popped = 0;
        while (stack.pop().isPresent()) {
            popped++;
        }
        System.out.println(successes.get() + " pushes succeeded, " + popped + " popped");
    }
}
```
```output
3 pushes succeeded, 3 popped
```
Because `push` checks and modifies the size under one lock, the capacity is never exceeded, and exactly three of the ten attempts succeed even though the order of the threads is unpredictable. The values on the stack differ from run to run, which is why only the counts are printed.
:::

## Quick quiz

**1.** What is the difference between `synchronized` and `volatile`?

:::answer
`synchronized` gives mutual exclusion (atomicity of the whole block) plus visibility. `volatile` gives only visibility and ordering for one variable; it does not make compound operations like `count++` atomic and it never blocks.
:::

**2.** What does "happens-before" mean?

:::answer
If action A happens-before action B, then everything A did (writes) is guaranteed visible to B and cannot be reordered after it. Examples: unlock then lock of the same monitor, a volatile write then a read of it, `start()`, and a thread's end then `join()`.
:::

**3.** Name two ways to prevent deadlock.

:::answer
Always acquire multiple locks in the same global order; use `tryLock` with a timeout and back off; do not hold a lock while calling unknown code; or avoid shared locks by using immutable data and concurrent utilities.
:::

**4.** Why must `wait()` be called in a loop?

:::answer
Because of spurious wake-ups and because another thread may have changed the condition again before this one re-acquires the lock. The thread must re-check the condition every time it wakes.
:::

**5.** How does `AtomicInteger.incrementAndGet()` work without a lock?

:::answer
It reads the value, computes the new one and uses a hardware compare-and-swap instruction to store it only if the value has not changed in the meantime; otherwise it retries.
:::

## Interview corner

* `synchronized` method versus block; what is locked? (Very common.) *`this`, the `Class` object for static methods, or the given object; prefer small blocks and private locks.*
* `volatile`: what does it do and what does it not do? (Very common.) *Visibility and ordering, no atomicity.*
* What is the Java Memory Model and happens-before? (Senior.) *Rules that define visibility and ordering across threads.*
* What is a deadlock? How do you detect and prevent it? (Very common.) *Circular wait; lock ordering, `tryLock`; thread dumps.*
* `ReentrantLock` versus `synchronized`. (Common.) *`tryLock`, interruptible, fairness, conditions, `finally` required; `synchronized` is simpler and never leaks a lock.*
* What is CAS and the ABA problem? (Senior.) *Compare-and-swap, versioned references.*
* `AtomicInteger` versus `LongAdder`. *Single variable CAS versus striped counters for contention.*
* Why is double-checked locking broken without `volatile`? *Reordering can publish a partly constructed object.*
* `wait`/`notify` versus `sleep`; why must they be in `synchronized`? *Releases the monitor; condition protocol.*
* What makes an object thread-safe? How do immutable objects help? *Safe publication and `final` fields.*
* What is livelock and starvation? *Active but no progress; a thread never gets the resource.*

## Summary

* Concurrency bugs come from missing **atomicity** or **visibility**; the **Java Memory Model** defines what is guaranteed through **happens-before**.
* `synchronized` (monitor lock, reentrant) gives mutual exclusion and visibility; every access to shared data must use the same lock, held for as short a time as possible.
* `volatile` gives visibility for a single variable, not atomic compound actions.
* **Atomic classes** (`AtomicInteger`, `AtomicReference`, `LongAdder`) use compare-and-swap for lock-free updates.
* `ReentrantLock` adds `tryLock`, timeouts and conditions, and requires `unlock()` in `finally`.
* **Deadlock** needs circular waiting; prevent it with a global lock order or timeouts, and diagnose it with thread dumps.
* The best protection is to **share nothing mutable**: use immutable objects and swap them atomically.

Next: [Executors, Futures and CompletableFuture](lesson:executors-and-completablefuture).

## References

* [Java Language Specification, chapter 17: Threads and Locks](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html) (the memory model)
* [Java SE 25 API: `java.util.concurrent.atomic`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/package-summary.html) and [`java.util.concurrent.locks`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/package-summary.html)
* [Oracle Java tutorial: Synchronization and Liveness](https://docs.oracle.com/javase/tutorial/essential/concurrency/sync.html)
* [JEP 491: Synchronize Virtual Threads without Pinning](https://openjdk.org/jeps/491)
* Brian Goetz et al., *Java Concurrency in Practice*, chapters 2 to 3 and 10 (book)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 78 to 84 (book)
