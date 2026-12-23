---
title: Nested, Inner, Local and Anonymous Classes
description: Put a class inside another class, and learn the four kinds (static nested, inner, local and anonymous), how they reach the outer class, what the compiler generates, and when a lambda or a top-level class is the better choice.
difficulty: INTERMEDIATE
estimatedTime: 80
order: 17
---

## Why this matters

So far every class has lived in its own place at the top level. Real code often needs a small helper class that only makes sense *inside* another: a `Node` inside a linked list, a `Builder` inside the class it builds, an `Iterator` inside a collection, a one-off `Runnable` passed to a thread. Java lets you declare a class inside a class for exactly these cases. You will read nested classes in the JDK source and in almost every framework, and interviewers love the questions about them: which kind can touch which variable, and why a captured variable must be "effectively final".

## Prerequisites

* [Classes and Objects](lesson:classes-and-objects): fields, methods, constructors and `this`.
* [Packages, Imports and Access Modifiers](lesson:packages-and-access): what `private` means.
* [Inheritance](lesson:inheritance) and [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces): anonymous classes extend or implement a type.

## Concept: Four kinds of classes inside other code

A class declared inside another class or a block is called a **nested class**. Java has four kinds:

| Kind | Declared | Has an outer *object*? | Can see the enclosing method's variables? | Typical use |
|---|---|---|---|---|
| **Static nested** | `static class N` in the class body | No | No | Helper types, `Builder`, `Node` |
| **Inner** (member) | `class I` in the class body, no `static` | **Yes**, always | No | Iterators, event handlers that need the outer object |
| **Local** | Inside a method or block | Yes if the method is an instance method | Yes (effectively final ones) | A named helper used only in one method |
| **Anonymous** | `new Type() { ... }` expression | Like local | Yes (effectively final ones) | One-off implementation of an interface or a class |

The classes that are not static nested are collectively called **inner classes**, because each instance is tied to something that exists at run time.

## Concept: Static nested classes

A static nested class is an ordinary class that happens to be placed inside another one for organisation. It has **no hidden reference** to an outer object, so it can only touch the outer class's `static` members directly. Its special privilege is that it may reach the outer class's `private` members (and vice versa), because they belong to the same top-level class. Create one with `new Outer.Nested()`.

## Concept: Inner classes

An inner class instance **belongs to an instance of the outer class**. It can read and write the outer object's fields (even `private` ones) and call its methods without any prefix. To create one you need an outer object: `outer.new Inner()`; from inside the outer class's instance methods, plain `new Inner()` works, because `this` is the outer object.

If an inner class declares a name that is also used by the outer class (a field, say), the inner one hides it. Reach the outer one with `Outer.this.name`.

## Concept: Local and anonymous classes, and captured variables

A **local class** is declared inside a method (or any block) and is visible only there. An **anonymous class** is a local class without a name, declared and instantiated in one expression: it either implements an interface or extends a class, and its body follows immediately.

Both can use the enclosing method's local variables and parameters, but only if they are **final or effectively final** (never assigned again after the first assignment). The reason: the class's object may outlive the method call, so the compiler **copies** the value into the object. If the variable could change afterwards, the copy and the original would silently disagree, so Java forbids it. Lambdas follow the same rule.

## Concept: Anonymous classes versus lambdas

Since Java 8, a **lambda** is the short form for an interface with a single abstract method. An anonymous class is still needed when you must extend a **class**, implement an interface with **several** methods, or keep **state** in fields. One difference matters: inside an anonymous class, `this` means the anonymous object; inside a lambda, `this` means the **enclosing** object. Lambdas get their own lesson later.

## Code examples

### Static nested class: a builder

```java title="Static nested Builder"
import java.util.ArrayList;
import java.util.List;

class Pizza {
    private final String size;
    private final List<String> toppings;

    private Pizza(Builder builder) {                 // private: only the Builder calls it
        this.size = builder.size;
        this.toppings = List.copyOf(builder.toppings);
    }

    @Override
    public String toString() {
        return size + " pizza with " + toppings;
    }

    static class Builder {
        private String size = "medium";
        private final List<String> toppings = new ArrayList<>();

        Builder size(String size) {
            this.size = size;
            return this;
        }

        Builder topping(String topping) {
            toppings.add(topping);
            return this;
        }

        Pizza build() {
            return new Pizza(this);
        }
    }
}

public class Main {
    public static void main(String[] args) {
        Pizza pizza = new Pizza.Builder().size("large").topping("olives").topping("basil").build();
        System.out.println(pizza);
        System.out.println(new Pizza.Builder().build());
    }
}
```
```output
large pizza with [olives, basil]
medium pizza with []
```
> The Builder pattern: a mutable helper collects optional settings, and build() produces an immutable Pizza. Because Builder is nested, it can call the private Pizza constructor and read its own private fields, while nobody else can create a Pizza except through it. It is static because it does not need a Pizza object to exist.

### Inner class: an iterator

```java title="Inner class that uses the outer object"
import java.util.Iterator;

class Range implements Iterable<Integer> {
    private final int start;
    private final int end;

    Range(int start, int end) {
        this.start = start;
        this.end = end;
    }

    @Override
    public Iterator<Integer> iterator() {
        return new RangeIterator();               // this Range is the hidden outer object
    }

    private class RangeIterator implements Iterator<Integer> {
        private int current = start;              // reads the outer field 'start'

        @Override
        public boolean hasNext() {
            return current < end;                 // reads the outer field 'end'
        }

        @Override
        public Integer next() {
            return current++;
        }
    }
}

public class Main {
    public static void main(String[] args) {
        for (int n : new Range(1, 5)) {
            System.out.println(n);
        }
    }
}
```
```output
1
2
3
4
```
> Any class that implements Iterable<T> can be used in a for-each loop; the loop calls iterator() and then hasNext() and next(). Each iterator is an inner object holding its own position (current) and a link to its Range, which is how it can read start and end without receiving them. This is the same structure the standard collections use.

### outer.new Inner() and Outer.this

```java title="Names and the outer instance"
class Outer {
    private int x = 10;

    class Inner {
        private int x = 20;

        void show(int x) {
            System.out.println(x);               // the parameter
            System.out.println(this.x);          // Inner's field
            System.out.println(Outer.this.x);    // Outer's field
        }
    }
}

public class Main {
    public static void main(String[] args) {
        Outer outer = new Outer();
        Outer.Inner inner = outer.new Inner();
        inner.show(30);
    }
}
```
```output
30
20
10
```
> The same name x is declared three times at different levels. A simple name finds the innermost one; this.x and Outer.this.x choose explicitly. The unusual syntax outer.new Inner() names the outer object the new inner object will belong to.

### Static members in inner classes (Java 16+)

```java title="Static members inside an inner class"
class Outer {
    class Inner {
        static int created = 0;

        Inner() {
            created++;
        }
    }
}

public class Main {
    public static void main(String[] args) {
        new Outer().new Inner();
        new Outer().new Inner();
        System.out.println(Outer.Inner.created);
    }
}
```
```output
2
```
> Before Java 16 an inner class could not declare static members (except constants). Java 16 lifted that restriction (JEP 395), so this compiles on any current JDK but would not on Java 11.

### A local class

```java title="Local class that captures a variable"
public class Main {
    public static void main(String[] args) {
        int base = 100;                           // effectively final: never reassigned

        class Adder {
            int add(int n) {
                return base + n;
            }
        }

        Adder adder = new Adder();
        System.out.println(adder.add(5));
        System.out.println(adder.getClass().getName());
    }
}
```
```output
105
Main$1Adder
```
> The class exists only inside main. It uses base, which is allowed because base never changes. The compiler names it Main$1Adder (outer name, a number, then the local name).

### Anonymous classes

```java title="Anonymous subclass"
class Greeter {
    private final String greeting;

    Greeter(String greeting) {
        this.greeting = greeting;
    }

    String greet(String name) {
        return greeting + ", " + name;
    }
}

public class Main {
    public static void main(String[] args) {
        Greeter shout = new Greeter("hello") {            // constructor argument passes to Greeter
            @Override
            String greet(String name) {
                return super.greet(name).toUpperCase() + "!";
            }
        };

        System.out.println(shout.greet("ada"));
        System.out.println(new Greeter("hi").greet("bob"));
    }
}
```
```output
HELLO, ADA!
hi, bob
```
> new Greeter("hello") { ... } creates an unnamed subclass of Greeter, overrides one method and creates one instance of it, all in one expression. The arguments in the parentheses go to the superclass constructor.

### this in an anonymous class and in a lambda

```java title="Anonymous this versus lambda this"
public class Main {
    String name = "Main";

    void demo() {
        Runnable anonymous = new Runnable() {
            String name = "anonymous";

            @Override
            public void run() {
                System.out.println(this.name + " / " + Main.this.name);
            }
        };

        Runnable lambda = () -> System.out.println(this.name);

        anonymous.run();
        lambda.run();
        System.out.println(anonymous.getClass().getName());
        System.out.println(lambda.getClass().isAnonymousClass());
    }

    public static void main(String[] args) {
        new Main().demo();
    }
}
```
```output
anonymous / Main
Main
Main$1
false
```
> Inside the anonymous class, this is the anonymous object, so it has its own name field and needs Main.this to reach the outer one. Inside the lambda, this is simply the enclosing Main object. An anonymous class is a real class file (Main$1); a lambda is not an anonymous class.

### What the compiler generates

```java title="Generated names and the hidden field"
class Outer {
    static class Nested { }

    int v = 1;

    class Inner {
        int get() {
            return v;
        }
    }

    Object local() {
        class Local { }
        return new Local();
    }

    Object anonymous() {
        return new Object() { };
    }
}

public class Main {
    public static void main(String[] args) {
        Outer outer = new Outer();
        System.out.println(Outer.Nested.class.getName());
        System.out.println(Outer.Inner.class.getName());
        System.out.println(outer.local().getClass().getName());
        System.out.println(outer.anonymous().getClass().getName());

        for (var field : Outer.Inner.class.getDeclaredFields()) {
            System.out.println(field.getName() + " synthetic=" + field.isSynthetic());
        }
        System.out.println(Outer.Nested.class.getDeclaredFields().length);
    }
}
```
```output
Outer$Nested
Outer$Inner
Outer$1Local
Outer$1
this$0 synthetic=true
0
```
> The JVM has no concept of "a class inside a class": every nested class is compiled to its own file named Outer$Something.class. Because Inner uses the outer field v, the compiler gave it a hidden, synthetic field this$0 holding the outer object; the static nested class has no fields at all. (An inner class that never uses its outer object may have the field omitted by javac since JDK 18, which is why this example reads v.)

## Common mistakes and gotchas

**Creating an inner class from `static` code without an outer object.** The most common compile error:

```java no-run
class Outer {
    class Inner { }
}

public class Main {
    public static void main(String[] args) {
        Outer.Inner i = new Outer.Inner();
    }
}
```

```text
error: an enclosing instance that contains Outer.Inner is required
```

Create an outer object first (`new Outer().new Inner()`), or make the class `static` if it does not need the outer object, which is usually the better fix.

**Changing a captured variable.**

```java no-run
public class Main {
    public static void main(String[] args) {
        int count = 0;
        Runnable r = new Runnable() {
            public void run() { System.out.println(count); }
        };
        count++;
    }
}
```

```text
error: local variables referenced from an inner class must be final or effectively final
```

A lambda gives the same error with "from a lambda expression". If you need a mutable counter, keep it in a field of an object (an `AtomicInteger`, or an array of one element as a quick hack).

**Using an outer instance field from a local class in a `static` method.** There is no outer object there:

```text
error: non-static variable v cannot be referenced from a static context
```

**Making every nested class inner by default.** If it does not use the outer object, declare it `static`. An inner class keeps its outer object alive and adds a hidden field.

**Memory leaks through inner and anonymous classes.** An inner or anonymous object holds a reference to the whole outer object. If it is stored somewhere long-lived (a cache, a listener list, a running thread), the outer object cannot be garbage collected either. This is a classic leak in GUI and Android code.

**Confusing `this`.** In an anonymous class `this` is the anonymous object; in a lambda it is the enclosing object.

**Anonymous classes where a lambda reads better.** For a one-method interface, the lambda is shorter and has no hidden class.

**Deep nesting.** Classes nested three levels deep are hard to read. If the nested class grows beyond a screenful, move it to its own file.

**Serialization of inner classes.** Serializing an inner or anonymous class also tries to serialize the outer object. Avoid it.

## Under the hood

**There are no nested classes in the JVM.** The compiler (`javac`) turns each one into a normal top-level class file: `Outer.class`, `Outer$Nested.class`, `Outer$Inner.class`, `Outer$1Local.class`, `Outer$1.class`. The "nested" relationship survives only as metadata in the `InnerClasses` and `NestHost` attributes of the class files.

**How an inner class holds its outer object.** The compiler adds a final field `this$0` and an extra first constructor parameter for the outer object. The bytecode of `Outer$Inner`, as shown by `javap -p -c`, begins:

```text
class Outer$Inner {
  final Outer this$0;

  Outer$Inner(Outer);                     // the outer instance is passed in silently
    ...
    putfield   Outer$Inner.this$0:LOuter; // and stored
}
```

`outer.new Inner()` therefore compiles to `new Outer$Inner(outer)`. Reading an outer field from the inner class compiles to `this.this$0.field`. Since JDK 18 `javac` can omit `this$0` when the inner class never uses it, but you cannot count on that, so assume the link exists.

**How private access works.** Source code says an outer class can read the private fields of its nested classes, and the reverse. Before Java 11 `javac` generated hidden accessor methods (`access$000`) to make this legal for the JVM. Since Java 11, **nest-based access control** (JEP 181) lets the JVM allow it directly between members of one *nest* (an outer class and all its nested classes), so no accessors are generated.

**How captured variables work.** For a local or anonymous class, each captured variable becomes a synthetic field (`val$base`) that is filled through the constructor when the object is created. The class never sees the original variable, only its copy, which is why the original must not change.

```text
Main$1Adder:
  final int val$base;          <- copy of 'base', set at construction
  Main$1Adder(int base)
```

**Lambdas are different.** A lambda is not compiled into a class file at compile time. `javac` compiles its body into a private method and emits an `invokedynamic` instruction; at run time the JVM creates the implementing object on demand. That is why `lambda.getClass().isAnonymousClass()` is `false`, and why `this` is the enclosing object.

## Best practices

* **Default to `static`** for a nested class. Make it inner only when it really needs the outer instance.
* Use a **static nested `Builder`** for classes with many optional parameters.
* Keep nested classes `private` when only the outer class uses them.
* Use inner classes for things that are conceptually owned by one outer object, such as iterators.
* Prefer **lambdas** over anonymous classes for single-method interfaces; keep anonymous classes for abstract classes, multi-method interfaces or objects with state.
* Do not store inner or anonymous objects in long-lived structures unless you intend to keep the outer object alive too.
* Name things well: a local class is a good tool for a helper that one method uses repeatedly, but a long local class belongs elsewhere.
* Avoid nesting more than one level deep.
* If a nested class is useful to other classes, promote it to a top-level class.

## Practice

**Exercise 1.** Predict the four lines printed by this program (the class names the compiler assigns).

```java
public class Main {
    static class A { }
    class B { }

    public static void main(String[] args) {
        class C { }
        Object d = new Object() { };
        System.out.println(A.class.getName());
        System.out.println(B.class.getName());
        System.out.println(C.class.getName());
        System.out.println(d.getClass().getName());
    }
}
```

:::solution
The output is `Main$A`, `Main$B`, `Main$1C` and `Main$1`. Member classes are named `Outer$Name`. A local class gets a number before its name (`1C`), and an anonymous class gets just a number.

```java
public class Main {
    static class A { }
    class B { }

    public static void main(String[] args) {
        class C { }
        Object d = new Object() { };
        System.out.println(A.class.getName());
        System.out.println(B.class.getName());
        System.out.println(C.class.getName());
        System.out.println(d.getClass().getName());
    }
}
```
```output
Main$A
Main$B
Main$1C
Main$1
```
:::

**Exercise 2.** This code does not compile. Explain the error and fix it in **two** different ways.

```java no-run
public class Main {
    class Counter {
        int count;
    }

    public static void main(String[] args) {
        Counter counter = new Counter();
        counter.count++;
        System.out.println(counter.count);
    }
}
```

:::solution
`Counter` is an inner class, so it needs a `Main` object, but `main` is static and has none: `non-static variable this cannot be referenced from a static context`. Fix 1: make the class `static` (best, because it never uses `Main`). Fix 2: keep `Counter` inner and create the outer object first, `new Main().new Counter()`.

Fix 2, shown first:

```java
public class Main {
    class Counter {
        int count;
    }

    public static void main(String[] args) {
        Counter counter = new Main().new Counter();
        counter.count++;
        System.out.println(counter.count);
    }
}
```
```output
1
```

Fix 1 (preferred):

```java
public class Main {
    static class Counter {
        int count;
    }

    public static void main(String[] args) {
        Counter counter = new Counter();
        counter.count++;
        System.out.println(counter.count);
    }
}
```
```output
1
```
:::

**Exercise 3.** What does this print? Then explain why the commented line would not compile.

```java
public class Main {
    public static void main(String[] args) {
        int total = 0;
        int[] box = {0};
        Runnable add = new Runnable() {
            @Override
            public void run() {
                box[0] += 5;
                // total += 5;
            }
        };
        add.run();
        add.run();
        System.out.println(box[0]);
        System.out.println(total);
    }
}
```

:::solution
It prints `10` and `0`. The anonymous class may not assign to the captured local `total`, because the class works on a **copy**. The array reference `box` is effectively final (it is never reassigned), and the array object it points to may be changed freely, so `box[0] += 5` is allowed. This is the quick trick; a field in a real object or an `AtomicInteger` is cleaner.

```java
public class Main {
    public static void main(String[] args) {
        int total = 0;
        int[] box = {0};
        Runnable add = new Runnable() {
            @Override
            public void run() {
                box[0] += 5;
            }
        };
        add.run();
        add.run();
        System.out.println(box[0]);
        System.out.println(total);
    }
}
```
```output
10
0
```
:::

**Exercise 4.** Write a `Stack` class of `String`s using a **private static nested** `Node` class (`value` and `next`). Support `push`, `pop` (returns `null` when empty) and `size`. Push `a`, `b`, `c`, pop twice, and print the results and the size.

:::hint
Keep a `top` node. `push` creates a node whose `next` is the old top. `pop` returns `top.value` and moves `top` to `top.next`.
:::

:::solution
```java
class Stack {
    private static class Node {
        final String value;
        final Node next;

        Node(String value, Node next) {
            this.value = value;
            this.next = next;
        }
    }

    private Node top;
    private int size;

    void push(String value) {
        top = new Node(value, top);
        size++;
    }

    String pop() {
        if (top == null) {
            return null;
        }
        String value = top.value;
        top = top.next;
        size--;
        return value;
    }

    int size() {
        return size;
    }
}

public class Main {
    public static void main(String[] args) {
        Stack stack = new Stack();
        stack.push("a");
        stack.push("b");
        stack.push("c");
        System.out.println(stack.pop());
        System.out.println(stack.pop());
        System.out.println(stack.size());
    }
}
```
```output
c
b
1
```
`Node` is `static` because a node does not need the stack object, and `private` because it is an implementation detail. If it were an inner class, every node would carry an unnecessary reference to the stack.
:::

**Exercise 5.** Predict the output (shadowing, `this` and `Outer.this`).

```java
class Outer {
    String name = "outer";

    class Inner {
        String name = "inner";

        String describe() {
            return name + " " + this.name + " " + Outer.this.name;
        }
    }

    Runnable makeTask() {
        return new Runnable() {
            String name = "task";

            @Override
            public void run() {
                System.out.println(name + " " + Outer.this.name);
            }
        };
    }
}

public class Main {
    public static void main(String[] args) {
        Outer outer = new Outer();
        System.out.println(outer.new Inner().describe());
        outer.makeTask().run();
    }
}
```

:::solution
It prints `inner inner outer` and then `task outer`. A plain `name` finds the innermost declaration, the one in the class you are writing in. `Outer.this.name` always names the outer object's field.

```java
class Outer {
    String name = "outer";

    class Inner {
        String name = "inner";

        String describe() {
            return name + " " + this.name + " " + Outer.this.name;
        }
    }

    Runnable makeTask() {
        return new Runnable() {
            String name = "task";

            @Override
            public void run() {
                System.out.println(name + " " + Outer.this.name);
            }
        };
    }
}

public class Main {
    public static void main(String[] args) {
        Outer outer = new Outer();
        System.out.println(outer.new Inner().describe());
        outer.makeTask().run();
    }
}
```
```output
inner inner outer
task outer
```
:::

**Mini-challenge: a playlist.** Write a class `Playlist` that contains a **static nested** class `Track` (title and seconds, with a `toString` like `Intro (95s)`) and implements `Iterable<Playlist.Track>` using a **private inner** iterator class. `add(String title, int seconds)` appends a track. In `main`, add three tracks, loop over them with for-each, and print the total length in seconds, which `Playlist` should compute with `totalSeconds()`.

:::hint
Store the tracks in an `ArrayList<Track>`. The inner iterator can keep an `int index` and read the outer list. Or return `tracks.iterator()` from `iterator()`, which is simpler: try writing the inner class first, to practise.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

class Playlist implements Iterable<Playlist.Track> {
    static class Track {
        private final String title;
        private final int seconds;

        Track(String title, int seconds) {
            this.title = title;
            this.seconds = seconds;
        }

        @Override
        public String toString() {
            return title + " (" + seconds + "s)";
        }
    }

    private final List<Track> tracks = new ArrayList<>();

    void add(String title, int seconds) {
        tracks.add(new Track(title, seconds));
    }

    int totalSeconds() {
        int total = 0;
        for (Track track : tracks) {
            total += track.seconds;           // outer class may read the nested class's private field
        }
        return total;
    }

    @Override
    public Iterator<Track> iterator() {
        return new TrackIterator();
    }

    private class TrackIterator implements Iterator<Track> {
        private int index = 0;

        @Override
        public boolean hasNext() {
            return index < tracks.size();
        }

        @Override
        public Track next() {
            return tracks.get(index++);
        }
    }
}

public class Main {
    public static void main(String[] args) {
        Playlist playlist = new Playlist();
        playlist.add("Intro", 95);
        playlist.add("Theme", 210);
        playlist.add("Outro", 60);

        for (Playlist.Track track : playlist) {
            System.out.println(track);
        }
        System.out.println(playlist.totalSeconds() + " seconds");
    }
}
```
```output
Intro (95s)
Theme (210s)
Outro (60s)
365 seconds
```
`Track` is static because a track does not need a playlist; the iterator is inner because it needs the playlist's list. Note that `totalSeconds` reads `track.seconds` even though it is `private`: nested classes and their outer class share private access.
:::

## Quick quiz

**1.** What is the difference between a static nested class and an inner class?

:::answer
An inner (non-static) class instance is bound to an instance of the outer class and can use its fields and methods directly, through a hidden reference. A static nested class has no outer instance and can only use the outer class's static members directly.
:::

**2.** How do you create an instance of `Inner`, declared inside `Outer`, from `static void main`?

:::answer
`Outer.Inner i = new Outer().new Inner();` (or `outer.new Inner()` with an existing `outer`). You must have an outer object. If the class does not need one, declare it `static` and write `new Outer.Inner()`.
:::

**3.** Why must local variables used by an anonymous class or lambda be effectively final?

:::answer
The class (or lambda) works with a copy of the variable's value, because its object can outlive the method call. If the variable could change, the copy and the original would disagree. Java prevents the confusion by requiring that the variable never changes after it is assigned.
:::

**4.** What does `this` refer to inside a lambda, compared with inside an anonymous class?

:::answer
In a lambda, `this` is the enclosing object, because a lambda is not a class of its own. In an anonymous class, `this` is the anonymous object itself; the enclosing object is `Outer.this`.
:::

**5.** How can an inner class cause a memory leak?

:::answer
Every inner or anonymous object holds a hidden reference to its outer object. If the inner object is kept alive (in a static collection, a listener registry or a running thread), the entire outer object, and everything it refers to, cannot be garbage collected.
:::

## Interview corner

* What are the types of nested classes in Java? (Fresher, very common.) *Static nested, inner, local, anonymous, with one use for each.*
* Static nested versus inner class. *Outer instance, access to members, creation syntax.*
* What is an anonymous class? How does it differ from a lambda? (Common.) *`this`, extending classes, state, generated class file.*
* Why must captured variables be final or effectively final? (Very common.) *Copy semantics and lifetime.*
* Can a nested class access private members of the outer class? And the reverse? *Yes, both ways; nest-based access since Java 11.*
* Can an inner class have static members? *Yes since Java 16; before only constants.*
* How can you create an inner class object from outside the outer class? *`outer.new Inner()`.*
* How does `Outer.this` work? *The synthetic `this$0` field.*
* Where have you seen a nested class in the JDK? *`Map.Entry`, `AbstractMap.SimpleEntry`, `HashMap.Node`, iterators in collections, `Character.UnicodeBlock`.*
* How can inner classes leak memory, and how do you avoid it? (Mid to senior.) *Make them static, or avoid holding them in long-lived structures.*
* What class files does the compiler produce for one outer class with a static nested, an inner and an anonymous class? *`Outer.class`, `Outer$Nested.class`, `Outer$Inner.class`, `Outer$1.class`.*

## Summary

* A class can be declared inside another class or a block. The four kinds are static nested, inner, local and anonymous.
* A **static nested** class has no outer instance. Use it by default for helpers such as `Node` and `Builder`.
* An **inner** class has a hidden reference to an outer object (`this$0`), so it can use the outer object's members, and is created with `outer.new Inner()`.
* **Local** and **anonymous** classes can use the enclosing method's variables if they are effectively final, because the compiler copies them.
* `Outer.this` names the outer instance; an anonymous class's own `this` is the anonymous object, whereas in a lambda `this` is the enclosing object.
* The JVM knows nothing about nesting: each class becomes its own `Outer$Name.class` file, with nest-based access control for private members since Java 11.
* Prefer `static`, prefer lambdas for single-method interfaces, and watch for leaks.

Next: [Encapsulation and Immutability](lesson:encapsulation-and-immutability).

## References

* [Java Language Specification, SE 25: Classes, section 8.1.3 (inner classes) and 8.5 (member classes)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html#jls-8.1.3)
* [JLS SE 25: Local class declarations (14.3) and anonymous classes (15.9.5)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.9.5)
* [Oracle Java tutorial: Nested Classes](https://docs.oracle.com/javase/tutorial/java/javaOO/nested.html)
* [JEP 181: Nest-Based Access Control](https://openjdk.org/jeps/181) (Java 11)
* [JEP 395: Records](https://openjdk.org/jeps/395), which also finalised static members in inner classes (Java 16)
* [Java Virtual Machine Specification, SE 25: `InnerClasses` and `NestHost` attributes](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-4.html#jvms-4.7.6)
