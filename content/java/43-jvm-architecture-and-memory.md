---
title: The JVM - Architecture, Class Loading and Memory
description: Understand what happens between javac and a running program, bytecode, class loading and initialization order, the stack, the heap and metaspace, the JIT compiler, and the errors that signal memory problems.
difficulty: ADVANCED
estimatedTime: 90
order: 43
---

## Why this matters

"Write once, run anywhere" works because Java programs do not run on the hardware directly: they run on the **Java Virtual Machine** (JVM). Knowing how the JVM loads classes, lays out memory and optimises code explains behaviour that otherwise looks like magic: why static blocks run when they do, why deep recursion crashes, why a program is slow for the first second and fast afterwards, why `OutOfMemoryError` has several different flavours. It is also the base for tuning, profiling and debugging production systems, and it is a favourite interview area ("explain JVM memory", "what is the class loader hierarchy?").

## Prerequisites

* [Your First Java Program](lesson:first-program): compiling and running.
* [Classes and Objects](lesson:classes-and-objects) and [Inheritance](lesson:inheritance): constructors, `static`, initialization.
* [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics): each thread has its own stack.
* [Exceptions](lesson:exceptions): `Error` versus `Exception`.

## Concept: From source to execution

```text
Main.java --javac--> Main.class (bytecode) --JVM--> class loader -> verify -> interpret / JIT -> machine code
```

* **`javac`** compiles source into **bytecode** stored in `.class` files. Bytecode is a compact instruction set for an imaginary stack machine, the same on every platform.
* The **JVM** (HotSpot is the standard implementation in OpenJDK and Oracle JDK) loads the classes, checks them, and executes the bytecode, first by **interpreting** it and then by **compiling the hot parts to native machine code** while the program runs (the **JIT**, just-in-time compiler).
* **JDK** = runtime + development tools (`javac`, `jar`, `javap`, `jcmd` ...). The **runtime** (JRE) = JVM + the standard library (the modules of the `java.base` family).

## Concept: Class loading

A class is not loaded when the program starts, but **on first use**. Loading has three stages:

1. **Loading**: a **class loader** finds the bytes of the class and creates a `Class` object.
2. **Linking**: *verification* (the bytecode is well formed and type-safe, which protects the JVM from corrupt or malicious classes), *preparation* (static fields get default values), *resolution* (symbolic references become direct ones, possibly lazily).
3. **Initialization**: static initializers and static field assignments run, **once**, in textual order, the first time the class is actively used (instantiated, static method called, non-constant static field read or written).

The standard loaders form a hierarchy and follow **parent delegation**: a loader first asks its parent, and tries itself only if the parent cannot find the class.

| Loader | Loads | `getName()` |
|---|---|---|
| **Bootstrap** (native, shown as `null`) | core classes: `java.lang.*`, `java.util.*` (module `java.base`) | not an object |
| **Platform** | other JDK modules, for example `java.sql` | `platform` |
| **Application** (system) | your classpath and module path | `app` |

Parent delegation guarantees that nobody can replace `java.lang.String` with their own version. Frameworks (application servers, Spring Boot, IDE plugins) add custom loaders to isolate applications from each other and to reload code.

## Concept: Runtime memory areas

| Area | Per | Holds |
|---|---|---|
| **Heap** | JVM, shared by all threads | all objects and arrays; managed by the garbage collector (next lesson) |
| **Thread stack** | thread | one **frame** per method call: local variables, operand stack, return address |
| **Metaspace** | JVM (native memory) | class metadata: methods, field layouts, the constant pool (replaced PermGen in Java 8) |
| **Code cache** | JVM | native code produced by the JIT |
| **Program counter, native stacks** | thread | position in the bytecode; native method calls |
| **Direct memory** | JVM | off-heap buffers (`ByteBuffer.allocateDirect`), used by NIO and networking libraries |

**Primitives and references in local variables live on the stack; the objects they point to live on the heap.** Fields of an object are part of the object, on the heap. `static` fields live with the class data and are reachable from the `Class` object.

```text
 stack of thread main               heap
 ┌────────────────────┐            ┌───────────────────────────┐
 │ main(): args ──────┼──────────► │ String[]                  │
 │         list ──────┼──────────► │ ArrayList ──► Object[] ──►│ "a" "b"
 │         count = 3  │            └───────────────────────────┘
 └────────────────────┘
```

## Concept: The JIT compiler

The interpreter starts the program immediately, and counts how often methods and loops run. HotSpot's **tiered compilation** then compiles busy ("hot") code with **C1** (fast compilation, light optimisation, with profiling), and the hottest code with **C2** (slow compilation, aggressive optimisation: inlining, loop unrolling, escape analysis, removing bounds checks). If an assumption behind an optimisation turns out wrong (a class is loaded that overrides an inlined method), the JVM **deoptimizes** back to the interpreter. The result: Java programs are slower in the first moments (**warm-up**) and then often as fast as native code, which is why micro-benchmarks need a harness (JMH) and not a stopwatch around one loop.

## Code examples

### Bytecode, as the JVM sees it

The tool `javap -c` disassembles a class. For this program:

```java title="The class we disassemble"
public class Main {
    static int counter;

    static int add(int a, int b) {
        int sum = a + b;
        return sum * 2;
    }

    static void bump() {
        counter++;
    }

    public static void main(String[] args) {
        bump();
        System.out.println(add(3, 4) + " " + counter);
    }
}
```
```output
14 1
```
> add(3, 4) is (3 + 4) * 2 = 14 and bump() was called once.

`javap -c -p Main.class` prints, for the two small methods (real output of the JDK 25 tool, abridged):

```text
static int add(int, int);
  Code:
     0: iload_0        // push local variable 0 (a) on the operand stack
     1: iload_1        // push local variable 1 (b)
     2: iadd           // pop two ints, push their sum
     3: istore_2       // pop into local variable 2 (sum)
     4: iload_2        // push sum
     5: iconst_2       // push the constant 2
     6: imul           // multiply
     7: ireturn        // return the int on top of the stack

static void bump();
  Code:
     0: getstatic  #7  // Field counter:I
     3: iconst_1
     4: iadd
     5: putstatic  #7  // Field counter:I
     8: return
```

The JVM is a stack machine: instructions push and pop values on an operand stack. The three steps getstatic, iadd, putstatic are exactly why `counter++` is not atomic (see the concurrency lessons): a thread switch can happen between any two instructions.

### Class loaders

```java title="The loader hierarchy"
public class Main {
    public static void main(String[] args) {
        ClassLoader platform = ClassLoader.getPlatformClassLoader();
        ClassLoader app = ClassLoader.getSystemClassLoader();

        System.out.println(platform.getName() + " / " + app.getName());
        System.out.println(app.getParent() == platform);
        System.out.println(platform.getParent());

        System.out.println(String.class.getClassLoader());
        System.out.println(java.sql.Driver.class.getClassLoader().getName());
    }
}
```
```output
platform / app
true
null
null
platform
```
> The application loader's parent is the platform loader, and the platform loader's parent is the bootstrap loader, which is not a Java object and therefore shows as null. Core classes such as String report null as their loader. Classes from other JDK modules, here java.sql, come from the platform loader. A class from your own program is loaded by the application loader (with the quick single-file launcher it is a special in-memory loader, so we do not print it).

### Lazy initialization of classes

```java title="Static initializers run on first use"
public class Main {
    static class Config {
        static final int LIMIT = 5;                     // compile-time constant
        static int value = init();

        static {
            System.out.println("Config static block");
        }

        static int init() {
            System.out.println("Config initialised");
            return 1;
        }
    }

    public static void main(String[] args) {
        System.out.println("main starts");
        System.out.println(Config.LIMIT);               // constant is inlined: does not initialise Config
        System.out.println("before first real use");
        System.out.println(Config.value);               // first active use: initialisation runs now
        System.out.println(Config.value);               // already initialised
    }
}
```
```output
main starts
5
before first real use
Config initialised
Config static block
1
1
```
> The class Config is not initialised until it is really needed. A static final constant of a primitive or String type is a compile-time constant, copied into the caller by javac, so reading it does not touch the class at all. Static initialisers run once, in the order they appear in the source (the field initialiser first, then the block). The JVM guarantees that class initialisation is thread-safe, which is why a holder class is a safe lazy singleton.

### Initialization order with inheritance

```java title="Static, instance and constructor order"
public class Main {
    static class Parent {
        static { System.out.println("1 Parent static"); }
        { System.out.println("3 Parent instance block"); }
        Parent() { System.out.println("4 Parent constructor"); }
    }

    static class Child extends Parent {
        static { System.out.println("2 Child static"); }
        { System.out.println("5 Child instance block"); }
        Child() { System.out.println("6 Child constructor"); }
    }

    public static void main(String[] args) {
        new Child();
        System.out.println("--- second object");
        new Child();
    }
}
```
```output
1 Parent static
2 Child static
3 Parent instance block
4 Parent constructor
5 Child instance block
6 Child constructor
--- second object
3 Parent instance block
4 Parent constructor
5 Child instance block
6 Child constructor
```
> Class initialisation happens once, superclass first. Each object creation then runs the superclass constructor (preceded by its instance initialiser block) before the subclass's. This is a very frequent interview question. Calling an overridable method from a constructor is dangerous for the same reason: the subclass part is not initialised yet.

### Stack and heap

```java title="Arguments are copies of references"
public class Main {
    static void change(StringBuilder sb, int number, String text) {
        sb.append("!");                    // modifies the shared heap object
        number++;                          // modifies a local copy on the stack
        text = text + "?";                 // creates a new String; the local reference now points to it
        sb = new StringBuilder("new");     // the local reference now points elsewhere
    }

    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder("hi");
        int number = 1;
        String text = "a";

        change(sb, number, text);

        System.out.println(sb + " " + number + " " + text);
    }
}
```
```output
hi! 1 a
```
> Java always passes by value: the method receives a copy of the primitive, or a copy of the reference. Through the copied reference the method could change the shared StringBuilder (the heap object), but re-pointing its own copy of the reference has no effect on the caller. Strings are immutable, so text + "?" can only create a new object.

### Stack overflow and out of memory

```java title="Two kinds of memory exhaustion"
public class Main {
    static int depth = 0;

    static void recurse() {
        depth++;
        recurse();
    }

    public static void main(String[] args) {
        try {
            recurse();
        } catch (StackOverflowError e) {
            System.out.println("StackOverflowError, deeper than 1000 frames: " + (depth > 1000));
        }

        try {
            long[] huge = new long[Integer.MAX_VALUE];
            System.out.println(huge.length);
        } catch (OutOfMemoryError e) {
            System.out.println("OutOfMemoryError: " + e.getMessage());
        }
    }
}
```
```output
StackOverflowError, deeper than 1000 frames: true
OutOfMemoryError: Requested array size exceeds VM limit
```
> Every call needs a stack frame, and a thread's stack has a fixed size (default about 512 KB to 1 MB, set with -Xss), so unbounded recursion ends in StackOverflowError after some thousands of calls. Both are Errors, not Exceptions: catching them here is for demonstration only. The other OutOfMemoryError messages tell you which area ran out: "Java heap space" (too many live objects), "Metaspace" (too many classes, typical of class-loader leaks), "GC overhead limit exceeded" (the GC is running constantly but freeing almost nothing) and "unable to create native thread". Requesting an array of Integer.MAX_VALUE elements exceeds a VM limit regardless of the heap size.

### Class objects and names

```java title="Class literals and Class.forName"
import java.util.ArrayList;

public class Main {
    public static void main(String[] args) throws Exception {
        System.out.println(int[].class.getName() + " " + String[].class.getName() + " " + int.class);

        Class<?> type = Class.forName("java.util.ArrayList");
        Object list = type.getDeclaredConstructor().newInstance();
        System.out.println(list.getClass().getSimpleName() + " " + (list instanceof ArrayList<?>));

        try {
            Class.forName("com.example.DoesNotExist");
        } catch (ClassNotFoundException e) {
            System.out.println("ClassNotFoundException: " + e.getMessage());
        }
    }
}
```
```output
[I [Ljava.lang.String; int
ArrayList true
ClassNotFoundException: com.example.DoesNotExist
```
> Every loaded class is represented by one Class object. Array classes have JVM-internal names such as [I (array of int) and [Ljava.lang.String;. Class.forName loads (and initialises) a class by name at run time: this is how JDBC drivers and plug-in systems find classes. It is the doorway to reflection, the topic of the lesson after next.

### Runtime information and shutdown hooks

```java title="Asking the Runtime"
public class Main {
    public static void main(String[] args) {
        Runtime runtime = Runtime.getRuntime();

        System.out.println("processors > 0: " + (runtime.availableProcessors() > 0));
        System.out.println("max heap >= total heap: " + (runtime.maxMemory() >= runtime.totalMemory()));
        System.out.println("free <= total: " + (runtime.freeMemory() <= runtime.totalMemory()));
        System.out.println("Java feature version >= 25: " + (Runtime.version().feature() >= 25));

        runtime.addShutdownHook(new Thread(() -> System.out.println("shutdown hook ran")));
        System.out.println("main ends");
    }
}
```
```output
processors > 0: true
max heap >= total heap: true
free <= total: true
Java feature version >= 25: true
main ends
shutdown hook ran
```
> maxMemory is the limit (-Xmx), totalMemory is what the JVM has reserved so far, freeMemory is the unused part of that. The numbers differ on every machine, so we print only comparisons. A shutdown hook runs when the JVM exits normally (or on Ctrl+C and SIGTERM), which is a place for flushing and closing resources; it does not run after a hard kill (SIGKILL) or a crash.

## Common mistakes and gotchas

**Believing Java passes objects by reference.** It passes references *by value*; reassigning a parameter never changes the caller's variable.

**Expecting static initialisers to run at program start.** They run on first active use of the class, so their output and side effects appear later.

**Calling overridable methods in constructors.** The subclass fields are still at default values.

**Deep recursion without a limit.** `StackOverflowError`. Use iteration or an explicit stack for deep structures.

**Catching `Error`s as if they were recoverable.** After `OutOfMemoryError` the program state may be inconsistent; log and let the process die and restart.

**Static collections that only grow.** A `static List` or cache without eviction is the classic Java memory leak: the objects stay reachable forever.

**Class-loader leaks.** A redeployed web application leaves its old class loader reachable (through a thread, a `ThreadLocal`, a JDBC driver registration), and metaspace fills.

**Measuring performance with one cold run.** The first iterations include interpretation and compilation. Use JMH, warm-up and many iterations.

**Setting `-Xmx` equal to the machine's RAM.** The JVM also needs metaspace, thread stacks, the code cache and direct memory.

**Confusing the heap size with the process size.** The operating system sees the sum of all memory areas.

**Assuming `==` on strings works because of the "string pool".** Only compile-time constants and `intern()` results are pooled. Use `equals`.

**Forgetting to close native resources** (files, sockets, direct buffers). They live outside the GC's reach.

**Different `java` and `javac` versions.** `UnsupportedClassVersionError`: the runtime is older than the class file's target version.

## Under the hood

**The class file.** A `.class` file starts with the magic number `0xCAFEBABE`, a version number (major 69 for Java 25), the **constant pool** (strings, names, numbers and symbolic references), access flags, the fields, the methods with their bytecode, and attributes (line numbers, annotations, record and sealed information, debug names if compiled with `-g`). `javap -v` shows all of it.

**Verification.** Before running a class, the verifier checks stack-map frames that the compiler recorded, to prove that every instruction gets operands of the right types, that jumps land on instruction boundaries and that access rules hold. That is what makes bytecode safe to load from untrusted sources and lets the JIT compile without runtime type checks.

**Method call instructions.** `invokestatic` (static), `invokespecial` (constructors, private methods, `super`), `invokevirtual` (instance methods chosen at run time by the receiver's class through its **vtable**), `invokeinterface` and `invokedynamic`. The last one is used for lambdas, string concatenation and records: the first execution calls a bootstrap method that links the call site, which is why lambdas do not create an inner class file.

**Object layout.** On a typical 64-bit HotSpot an object has a header (the **mark word** for locking, hashing and GC age, plus a compressed class pointer; 12 bytes for most configurations), then its fields, then padding to a multiple of 8 bytes. Compressed object pointers (**compressed oops**) keep references at 4 bytes for heaps up to about 32 GB, which is why crossing that size can suddenly increase memory use.

**Frames and the operand stack.** A frame has an array of local variable slots (`long` and `double` take two), an operand stack and a reference to the constant pool of the method's class. The interpreter pushes and pops; the JIT maps all that onto CPU registers, and values that never escape a method can be kept out of the heap entirely (**scalar replacement** after escape analysis).

**Tiered compilation.** A method is queued for C1 after a couple of hundred invocations (or loop iterations) and for C2 after thousands; the thresholds adapt. `-XX:+PrintCompilation` shows the events, and `-Xint` forces pure interpretation for experiments.

**Metaspace** lives in native memory and grows on demand up to `-XX:MaxMetaspaceSize` (unlimited by default). Classes are freed only when their class loader becomes unreachable and is collected, which is why leaking a loader leaks every class it loaded.

**Class Data Sharing.** The JDK ships an archive of pre-parsed core classes mapped into memory at startup (CDS), and application class-data archives (AppCDS) cut start-up time further.

**Native memory.** Beyond the heap, the JVM uses memory for thread stacks, the code cache, GC data structures, metaspace and direct buffers. Native Memory Tracking (`-XX:NativeMemoryTracking=summary` and `jcmd <pid> VM.native_memory`) shows the breakdown.

## Best practices

* **Do not rely on class-initialisation timing**; keep static initialisers cheap and free of side effects.
* **Never call overridable methods** from constructors.
* Prefer **iteration** to deep recursion for unbounded depth.
* **Bound caches** (size or time limits, `LinkedHashMap` eviction, a caching library) and remove entries from long-lived static collections.
* Set `-Xmx` (and often `-Xms` the same) **deliberately**, and leave room for non-heap memory, especially in containers.
* Add **`-XX:+HeapDumpOnOutOfMemoryError`** to production JVMs, so that a heap dump exists after a failure.
* **Benchmark with JMH**, after warm-up; look at percentiles, not single runs.
* Know your diagnostic tools: **`jcmd`**, `jstack`, `jmap`, **Java Flight Recorder**, VisualVM or JDK Mission Control.
* Keep **runtime and compile target versions** aligned (`--release`).
* Close **native resources** explicitly (try-with-resources).

## Practice

**Exercise 1.** Predict the output of the following program (think about when each static block runs).

```java
public class Main {
    static class A {
        static { System.out.println("A loaded"); }
        static void hello() { System.out.println("hello from A"); }
    }

    static class B {
        static { System.out.println("B loaded"); }
    }

    public static void main(String[] args) {
        System.out.println("start");
        A.hello();
        B b = null;
        System.out.println("declared b");
        new B();
        new B();
    }
}
```

:::solution
`start`, `A loaded`, `hello from A`, `declared b`, `B loaded`. Declaring a variable of type `B` (or assigning `null`) does not initialise the class; the first `new B()` does, and the second creation finds the class already initialised.

```java
public class Main {
    static class A {
        static { System.out.println("A loaded"); }
        static void hello() { System.out.println("hello from A"); }
    }

    static class B {
        static { System.out.println("B loaded"); }
    }

    public static void main(String[] args) {
        System.out.println("start");
        A.hello();
        B b = null;
        System.out.println("declared b");
        new B();
        new B();
    }
}
```
```output
start
A loaded
hello from A
declared b
B loaded
```
:::

**Exercise 2.** What does this print, and why? (Name the memory areas involved.)

```java
public class Main {
    static void reset(int[] data) {
        data[0] = 99;
        data = new int[] {7, 7, 7};
    }

    public static void main(String[] args) {
        int[] numbers = {1, 2, 3};
        reset(numbers);
        System.out.println(numbers[0] + " " + numbers.length);
    }
}
```

:::solution
```java
public class Main {
    static void reset(int[] data) {
        data[0] = 99;
        data = new int[] {7, 7, 7};
    }

    public static void main(String[] args) {
        int[] numbers = {1, 2, 3};
        reset(numbers);
        System.out.println(numbers[0] + " " + numbers.length);
    }
}
```
```output
99 3
```
The array lives on the heap. `main` and `reset` each have a stack slot holding a reference; `reset` receives a copy of the reference, so writing `data[0]` changes the shared array, but pointing its own `data` at a new array leaves `numbers` untouched.
:::

**Exercise 3.** Write a recursive method `sumTo(n)` that returns `1 + 2 + ... + n`, and show that it throws `StackOverflowError` for a huge `n` (for example 10 million) but that an iterative version works.

:::solution
```java
public class Main {
    static long sumTo(long n) {
        return n == 0 ? 0 : n + sumTo(n - 1);
    }

    static long sumToIterative(long n) {
        long sum = 0;
        for (long i = 1; i <= n; i++) {
            sum += i;
        }
        return sum;
    }

    public static void main(String[] args) {
        System.out.println(sumTo(1_000));
        try {
            System.out.println(sumTo(10_000_000));
        } catch (StackOverflowError e) {
            System.out.println("recursion too deep");
        }
        System.out.println(sumToIterative(10_000_000));
    }
}
```
```output
500500
recursion too deep
50000005000000
```
Java does not do tail-call elimination, so a recursion needs one stack frame per call. A loop needs one frame in total.
:::

**Exercise 4.** Which of the following causes the class `Holder` to be initialised: (a) `Holder h = null;` (b) `Holder.CONSTANT` where `CONSTANT` is `static final int CONSTANT = 3;` (c) `Holder.counter` where `counter` is `static int counter = 0;` (d) `Holder.class`? Verify your answer with a program that prints a line in a static block.

:::solution
Only (c) initialises the class. (a) is just a declaration, (b) is a compile-time constant that javac inlines, and (d) a class literal does not initialise the class.

```java
public class Main {
    static class Holder {
        static final int CONSTANT = 3;
        static int counter = 0;
        static { System.out.println("Holder initialised"); }
    }

    public static void main(String[] args) {
        Holder h = null;
        System.out.println("a done");
        System.out.println(Holder.CONSTANT);
        System.out.println("b done");
        Class<?> c = Holder.class;
        System.out.println("d done " + c.getSimpleName());
        System.out.println(Holder.counter);
    }
}
```
```output
a done
3
b done
d done Holder
Holder initialised
0
```
:::

**Exercise 5.** Why can this code leak memory, and how would you fix it?

```java no-run
public class Registry {
    private static final java.util.List<byte[]> CACHE = new java.util.ArrayList<>();

    public static void remember(byte[] data) {
        CACHE.add(data);
    }
}
```

:::solution
The static list is reachable from the class (a GC root) for as long as the class is loaded, so every array added stays alive forever, and nothing ever removes entries: the heap fills until an `OutOfMemoryError: Java heap space`. Fix it by bounding the cache (a maximum size with eviction of the oldest or least recently used entries, for example a `LinkedHashMap` with `removeEldestEntry`, or a caching library), by using time-based expiry, or by holding values through `SoftReference`/`WeakReference` when the data can be recomputed.
:::

**Mini-challenge: see the initialization order.** Write a program with a class `Base` and a subclass `Derived`. `Base`'s constructor calls an overridable method `describe()`; `Derived` overrides it to print the value of its own field `label`, initialised to `"ready"`. Show that the first call prints `null` and then print `label` after construction.

:::hint
The `Derived` field initialiser runs *after* the `Base` constructor has finished.
:::

:::solution
```java
public class Main {
    static class Base {
        Base() {
            describe();                      // calls the overridden method before Derived is initialised
        }

        void describe() {
            System.out.println("Base.describe");
        }
    }

    static class Derived extends Base {
        private String label = "ready";

        @Override
        void describe() {
            System.out.println("Derived.describe, label = " + label);
        }
    }

    public static void main(String[] args) {
        Derived d = new Derived();
        d.describe();
    }
}
```
```output
Derived.describe, label = null
Derived.describe, label = ready
```
The superclass constructor runs first and, through dynamic dispatch, calls the subclass method while the subclass field still has its default value `null`; only afterwards does the field initialiser assign `"ready"`. This is why constructors should only call `private`, `final` or `static` methods.
:::

## Quick quiz

**1.** What is bytecode and who runs it?

:::answer
Bytecode is the platform-independent instruction set produced by `javac` and stored in `.class` files. The JVM runs it, interpreting it at first and compiling hot code to machine code with the JIT compiler.
:::

**2.** What is parent delegation in class loading?

:::answer
A class loader first asks its parent loader to load a class, and only loads it itself if the parent cannot. It keeps the core classes from being replaced and avoids loading the same class twice.
:::

**3.** What lives on the stack and what on the heap?

:::answer
Each thread's stack holds frames with local variables (primitives and references) and the operand stack. All objects and arrays live on the heap, shared by all threads; class metadata is in metaspace.
:::

**4.** When does a class's static initializer run?

:::answer
Once, on the first active use of the class: creating an instance, calling a static method, or reading or writing a non-constant static field (and its superclass is initialised first).
:::

**5.** What is the difference between `StackOverflowError` and `OutOfMemoryError`?

:::answer
`StackOverflowError` means a thread's call stack is exhausted (typically unbounded recursion). `OutOfMemoryError` means the JVM could not allocate memory in some area, most often the heap ("Java heap space"), but also metaspace or native memory.
:::

## Interview corner

* Explain the JVM architecture: class loader, runtime data areas, execution engine. (Very common.) *Loader subsystem, heap/stack/metaspace, interpreter/JIT/GC.*
* JDK versus JRE versus JVM. (Fresher.) *Tools plus runtime plus the virtual machine.*
* What are the class loaders and what is parent delegation? (Common.) *Bootstrap, platform, application; security and uniqueness.*
* Heap versus stack. What is stored where? (Very common.) *Objects versus frames and locals.*
* What is metaspace and how does it differ from PermGen? *Native memory, class metadata, no fixed default limit.*
* What is the JIT compiler? What is tiered compilation and warm-up? (Mid to senior.) *C1/C2, hot code, deoptimization.*
* What is the order of initialization for static blocks, instance blocks and constructors in an inheritance chain? (Very common.) *Parent static, child static, parent instance and constructor, child instance and constructor.*
* Is Java pass by value or pass by reference? (Extremely common.) *By value; references are copied.*
* What causes `StackOverflowError` and `OutOfMemoryError`; how do you investigate them? (Common.) *Recursion; heap dump, `jcmd`, `jmap`, JFR.*
* How can a memory leak happen in a garbage-collected language? *Reachable but unused objects: static collections, listeners, `ThreadLocal`s, class-loader leaks.*
* What does `invokedynamic` do? (Senior.) *Late-bound call sites for lambdas and string concatenation.*

## Summary

* `javac` produces **bytecode**; the **JVM** loads, verifies and runs it, interpreting first and then JIT-compiling hot code (**tiered C1/C2**, with warm-up and deoptimization).
* Classes are loaded **lazily** by the **bootstrap, platform and application loaders** (parent delegation) and initialised **once**, on first active use, superclass first.
* Memory areas: a shared **heap** for objects, a **stack per thread** for frames, **metaspace** for class metadata, the code cache and native memory.
* Java passes **copies**: primitives and references by value.
* `StackOverflowError`, `OutOfMemoryError` and its variants point to the exhausted area; leaks come from objects that stay reachable.
* Measure with proper tools (JMH, JFR, `jcmd`) and bound caches and recursion.

Next: [Garbage Collection](lesson:garbage-collection).

## References

* [The Java Virtual Machine Specification, Java SE 25](https://docs.oracle.com/javase/specs/jvms/se25/html/index.html) (class file format, loading, linking, initialization, instruction set)
* [Java SE 25 API: `ClassLoader`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ClassLoader.html) and [`Runtime`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Runtime.html)
* [JDK 25 Documentation](https://docs.oracle.com/en/java/javase/25/) (Java Virtual Machine Guide and troubleshooting)
* [OpenJDK: HotSpot Runtime](https://openjdk.org/groups/hotspot/)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 6 and 7 (avoid unnecessary objects, eliminate obsolete references) (book)
