---
category: What Does This Print?
---

## What does this print: string pool and `==`?
level: BEGINNER
frequency: VERY_COMMON
kind: TRICK
lesson: strings-and-text

String literals are interned in the **string pool**, so equal literals are the same object; `new String(...)` always creates a new object; `intern()` returns the pooled one; compile-time constant concatenation is folded into a literal, but concatenation with a non-constant happens at run time.

```java
public class Main {
    public static void main(String[] args) {
        String a = "java";
        String b = "java";
        String c = new String("java");
        String part = "ja";
        String d = part + "va";
        String e = "ja" + "va";

        System.out.println(a == b);
        System.out.println(a == c);
        System.out.println(a.equals(c));
        System.out.println(a == c.intern());
        System.out.println(a == d);
        System.out.println(a == e);
    }
}
```
```output
true
false
true
true
false
true
```

### Tips
The takeaway to say: compare strings with `equals`; `==` only tells you about identity, and the pool is an optimisation, not something to rely on.

## What does this print: `finally` and `return`?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: TRICK
lesson: exceptions

The `try` block computes its return value first, `finally` then runs, and a `return` inside `finally` overrides everything (a `finally` that merely modifies a local variable does not change the already computed primitive return value).

```java
public class Main {
    @SuppressWarnings("finally")
    static int overrides() {
        try {
            return 1;
        } finally {
            return 2;                    // replaces the value from try (never do this)
        }
    }

    static int keepsValue() {
        int x = 1;
        try {
            return x;                    // the value 1 is already copied for the return
        } finally {
            x = 99;
        }
    }

    @SuppressWarnings("finally")
    static String swallows() {
        try {
            throw new IllegalStateException("lost");
        } finally {
            return "exception swallowed";
        }
    }

    public static void main(String[] args) {
        System.out.println(overrides());
        System.out.println(keepsValue());
        System.out.println(swallows());
    }
}
```
```output
2
1
exception swallowed
```

## What does this print: `Integer` caching and unboxing?
level: INTERMEDIATE
frequency: COMMON
kind: TRICK
lesson: wrapper-classes-and-autoboxing

`Integer.valueOf` caches -128 to 127, so `==` on boxed values is true only inside that range. Comparing a boxed value with a primitive unboxes it and compares numbers.

```java
public class Main {
    public static void main(String[] args) {
        Integer a = 127;
        Integer b = 127;
        Integer c = 128;
        Integer d = 128;
        System.out.println(a == b);
        System.out.println(c == d);
        System.out.println(c.equals(d));
        System.out.println(c == 128);                      // unboxed: compares values
        Long big = 128L;
        System.out.println(big.equals(128));               // Long.equals(Integer) is false
        System.out.println(big.equals(128L));
    }
}
```
```output
true
false
true
true
false
true
```

## What does this print: the order of static blocks, instance blocks and constructors?
level: INTERMEDIATE
frequency: COMMON
kind: TRICK
lesson: inheritance

Class initialisation (static fields and blocks) happens once, the first time the class is used, parent before child. For each `new`, the parent's instance initialisers and constructor run before the child's. Calling an overridable method from a constructor is dangerous: it can run before the subclass fields are initialised.

```java
public class Main {
    static class Parent {
        static {
            System.out.println("Parent static");
        }

        {
            System.out.println("Parent instance block");
        }

        Parent() {
            System.out.println("Parent constructor");
            show();                                         // virtual call from a constructor
        }

        void show() {
            System.out.println("Parent show");
        }
    }

    static class Child extends Parent {
        private String name = "child";

        static {
            System.out.println("Child static");
        }

        {
            System.out.println("Child instance block");
        }

        Child() {
            System.out.println("Child constructor");
        }

        @Override
        void show() {
            System.out.println("Child show, name = " + name);
        }
    }

    public static void main(String[] args) {
        System.out.println("start");
        new Child();
        System.out.println("---");
        new Child();
    }
}
```
```output
start
Parent static
Child static
Parent instance block
Parent constructor
Child show, name = null
Child instance block
Child constructor
---
Parent instance block
Parent constructor
Child show, name = null
Child instance block
Child constructor
```

### Follow-ups
Why is `name` null in `Child show`? (The subclass field initialiser has not run yet when the parent constructor calls the overridden method.)

## What does this print: overloading versus overriding?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: TRICK
lesson: polymorphism

Overloads are chosen at **compile time** by the declared types of the arguments; overrides are chosen at **run time** by the receiver's actual class.

```java
public class Main {
    static class Animal {
        String sound() {
            return "...";
        }
    }

    static class Dog extends Animal {
        @Override
        String sound() {
            return "woof";
        }
    }

    static String describe(Animal a) {
        return "an animal";
    }

    static String describe(Dog d) {
        return "a dog";
    }

    public static void main(String[] args) {
        Animal pet = new Dog();
        System.out.println(pet.sound());                    // run time: Dog.sound
        System.out.println(describe(pet));                  // compile time: the declared type is Animal
        System.out.println(describe((Dog) pet));
        Object o = "text";
        System.out.println(String.valueOf((Object) null) + " " + o.getClass().getSimpleName());
    }
}
```
```output
woof
an animal
a dog
null String
```

## What does this print: arithmetic traps?
level: BEGINNER
frequency: COMMON
kind: TRICK
lesson: operators-and-expressions

Integer division truncates; `int` overflow wraps around silently; `char` arithmetic promotes to `int`; floating point cannot represent most decimals exactly; the ternary operator applies numeric promotion to both branches.

```java
public class Main {
    public static void main(String[] args) {
        System.out.println(7 / 2);
        System.out.println(-7 / 2);
        System.out.println(-7 % 3);
        System.out.println(Integer.MAX_VALUE + 1);
        System.out.println(0.1 + 0.2);
        System.out.println(0.1 + 0.2 == 0.3);
        System.out.println('a' + 1);
        System.out.println((char) ('a' + 1));
        System.out.println("x" + 1 + 2);
        System.out.println(1 + 2 + "x");
        System.out.println(true ? 1 : 2.0);                 // both branches are promoted to double
        System.out.println(5 / 2.0);
        System.out.println(Math.abs(Integer.MIN_VALUE));    // there is no positive counterpart
    }
}
```
```output
3
-3
-1
-2147483648
0.30000000000000004
false
98
b
x12
3x
1.0
2.5
-2147483648
```

## What does this print: modifying a collection while iterating?
level: INTERMEDIATE
frequency: COMMON
kind: TRICK
lesson: collections-framework-and-lists

Structural modification inside a for-each loop makes the iterator fail fast. There is one famous exception: removing the second-to-last element happens to end the loop without an exception, which is why you must not rely on the behaviour. Use `removeIf` or `Iterator.remove`.

```java
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>(List.of(1, 2, 3, 4, 5));
        try {
            for (Integer n : numbers) {
                if (n == 2) {
                    numbers.remove(n);
                }
            }
        } catch (java.util.ConcurrentModificationException e) {
            System.out.println("ConcurrentModificationException");
        }
        System.out.println(numbers);

        Iterator<Integer> it = numbers.iterator();
        while (it.hasNext()) {
            if (it.next() % 2 == 1) {
                it.remove();                                // the safe way
            }
        }
        System.out.println(numbers);

        List<Integer> more = new ArrayList<>(List.of(1, 2, 3, 4, 5, 6));
        more.removeIf(n -> n % 3 == 0);
        System.out.println(more);
    }
}
```
```output
ConcurrentModificationException
[1, 3, 4, 5]
[4]
[1, 2, 4, 5]
```

## What does this print: lambdas, effectively final variables and streams?
level: INTERMEDIATE
frequency: COMMON
kind: TRICK
lesson: lambdas-and-functional-interfaces

A lambda can capture only **effectively final** locals (so you cannot change a counter from inside it; use an `AtomicInteger` or a collector). Streams are lazy: nothing runs until a terminal operation, and each element goes through the whole pipeline before the next.

```java
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        AtomicInteger counter = new AtomicInteger();
        List.of("a", "b", "c").forEach(s -> counter.incrementAndGet());
        System.out.println(counter.get());

        Stream<String> pipeline = Stream.of("one", "two", "three", "four")
                .filter(s -> {
                    System.out.println("filter " + s);
                    return s.length() == 3;
                })
                .map(s -> {
                    System.out.println("map " + s);
                    return s.toUpperCase();
                });
        System.out.println("pipeline built");
        System.out.println(pipeline.findFirst().orElse("none"));
    }
}
```
```output
3
pipeline built
filter one
map one
ONE
```
