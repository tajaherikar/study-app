---
title: Generics
description: Write classes and methods that work with any type while keeping compile-time type safety, using type parameters, bounds and wildcards, and understand type erasure and the limits it imposes.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 26
---

## Why this matters

You have been using generics since the first `List<String>`. Without them, a list holds plain `Object`s, every read needs a cast, and putting a `String` where an `Integer` is expected is only discovered when the program runs (and crashes). **Generics** move that check to compile time and remove the casts. To write your own reusable classes (a cache, a result type, a repository), or to read library signatures such as `Collections.sort(List<T>)` or `Map<K, ? extends V>`, you need to understand type parameters, bounds and wildcards. Generics, and in particular "why can't I add to a `List<? extends Number>`?" and "what is type erasure?", are staple interview topics.

## Prerequisites

* [Arrays and Collections](lesson:arrays-and-collections): you have used `List<String>` and `Map<String, Integer>`.
* [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces): `Comparable` and the idea of a type bound.
* [Polymorphism](lesson:polymorphism): subtyping and why `Object[]` can hold a `String[]`.
* [Records](lesson:records): used for small generic examples.

## Concept: Type parameters

A **generic class** declares one or more **type parameters** in angle brackets. The name is a placeholder replaced by a real type when the class is used.

```java no-run
class Box<T> {                    // T is a type parameter
    private T value;
    Box(T value) { this.value = value; }
    T get() { return value; }
}

Box<String> a = new Box<>("hi"); // T is String here; <> lets the compiler infer it
String s = a.get();              // no cast needed
```

By convention the names are single capital letters: `T` (type), `E` (element), `K` and `V` (key and value), `R` (result), `N` (number). Only reference types are allowed as type arguments: `List<int>` is illegal, use `List<Integer>` (boxing is automatic).

## Concept: Generic methods

A method can have its own type parameters, written before the return type, independent of the class. The compiler normally **infers** the type from the arguments.

```java no-run
static <T> T firstOrDefault(List<T> list, T fallback) { ... }
```

## Concept: Bounded type parameters

An unbounded `T` is just an `Object` as far as the method body is concerned. To call methods you need a **bound**: `T extends Comparable<T>` means "any T that can be compared with itself", so `a.compareTo(b)` is allowed. With `extends`, the bound can be a class or an interface, and several bounds can be joined with `&` (`T extends Number & Comparable<T>`).

## Concept: Generics are invariant, and wildcards

Although `Integer` is a subtype of `Number`, `List<Integer>` is **not** a subtype of `List<Number>`. If it were, you could add a `Double` through the `List<Number>` view into what is really a list of integers. Arrays take the opposite (unsafe) choice: they are covariant, and fail at run time with `ArrayStoreException`.

To write methods that accept a family of types, use a **wildcard** `?`:

| Type | Meaning | You can... |
|---|---|---|
| `List<?>` | list of some unknown type | read as `Object`; add only `null` |
| `List<? extends Number>` | list of `Number` or any subclass (**upper bound**) | **read** as `Number`; add nothing (except `null`) |
| `List<? super Integer>` | list of `Integer` or any superclass (**lower bound**) | **add** `Integer`s; read only as `Object` |

The memory aid is **PECS**: **P**roducer **E**xtends, **C**onsumer **S**uper. If a parameter *produces* values for you to read, use `? extends T`; if it *consumes* values you write into it, use `? super T`. `Collections.copy(List<? super T> dest, List<? extends T> src)` follows it exactly.

## Concept: Type erasure

Generics exist only at compile time. The compiler checks the types, inserts casts where needed, and then **erases** the type arguments: at run time `List<String>` and `List<Integer>` are both just `List`. This kept old and new code compatible when generics arrived in Java 5, and it has consequences:

* No `new T()`, no `new T[n]`, no `new List<String>[3]` (generic arrays).
* No `instanceof List<String>` (only `instanceof List<?>`); no catching or throwing generic exceptions.
* Type parameters cannot be `static` members' types, and you cannot overload `f(List<String>)` and `f(List<Integer>)` (same erasure).
* Primitive types cannot be type arguments.
* A "raw" type (`List` with no `<>`) turns the checks off, and mixing it with generic code can cause **heap pollution**: a wrong object slips in and a `ClassCastException` appears later, at a harmless-looking line.

## Code examples

### Why generics: compile-time checks instead of run-time crashes

```java title="Raw types versus generics"
import java.util.ArrayList;
import java.util.List;

public class Main {
    @SuppressWarnings({"rawtypes", "unchecked"})
    static void rawVersion() {
        List names = new ArrayList();      // raw: a list of Object
        names.add("Ada");
        names.add(42);                     // compiles
        try {
            for (Object o : names) {
                String s = (String) o;     // crashes for the second element
                System.out.println(s.toUpperCase());
            }
        } catch (ClassCastException e) {
            System.out.println("ClassCastException at run time");
        }
    }

    public static void main(String[] args) {
        rawVersion();

        List<String> typed = new ArrayList<>();
        typed.add("Ada");
        // typed.add(42);                  // would not compile: the mistake is caught immediately
        for (String s : typed) {
            System.out.println(s.toUpperCase());
        }
    }
}
```
```output
ADA
ClassCastException at run time
ADA
```
> The raw list accepts anything, so the mistake is found only when the program reaches the bad element (and a real program might do that in production). The typed list refuses the integer at compile time, and no cast is needed when reading. Never use raw types in new code.

### A generic class and a generic record

```java title="Box and Pair"
record Pair<A, B>(A first, B second) {
    static <A, B> Pair<A, B> of(A first, B second) {
        return new Pair<>(first, second);
    }

    Pair<B, A> swap() {
        return new Pair<>(second, first);
    }
}

class Box<T> {
    private T value;

    Box(T value) {
        this.value = value;
    }

    T get() {
        return value;
    }

    void set(T value) {
        this.value = value;
    }
}

public class Main {
    public static void main(String[] args) {
        Box<String> box = new Box<>("hello");
        box.set(box.get() + " world");
        System.out.println(box.get().length());

        Pair<String, Integer> pair = Pair.of("age", 36);
        System.out.println(pair);
        System.out.println(pair.swap());
        int age = pair.second();               // unboxed automatically
        System.out.println(age + 1);
    }
}
```
```output
11
Pair[first=age, second=36]
Pair[first=36, second=age]
37
```
> One class works for every element type, and the compiler tracks which: pair.second() is known to be an Integer, so it can be assigned to an int with no cast. The static method Pair.of has its own type parameters, because static methods cannot use the class's A and B.

### A generic method with inference

```java title="Generic methods"
import java.util.List;

public class Main {
    static <T> T firstOr(List<T> items, T fallback) {
        return items.isEmpty() ? fallback : items.get(0);
    }

    static <T> void swap(T[] array, int i, int j) {
        T temp = array[i];
        array[i] = array[j];
        array[j] = temp;
    }

    public static void main(String[] args) {
        System.out.println(firstOr(List.of("x", "y"), "none"));
        System.out.println(firstOr(List.<Integer>of(), -1));      // explicit type argument

        String[] words = {"one", "two", "three"};
        swap(words, 0, 2);
        System.out.println(String.join(",", words));
    }
}
```
```output
x
-1
three,two,one
```
> The compiler infers T from the arguments, so you rarely write it. The empty List.of() gives it nothing to infer from, so the second call states T explicitly. Note that swap works on any array of objects, but not on int[]: primitives are not type arguments.

### Bounded types

```java title="T extends Comparable<T>"
import java.util.List;

public class Main {
    static <T extends Comparable<T>> T max(List<T> items) {
        T best = items.get(0);
        for (T item : items) {
            if (item.compareTo(best) > 0) {
                best = item;
            }
        }
        return best;
    }

    static <T extends Comparable<T>> boolean isSorted(List<T> items) {
        for (int i = 1; i < items.size(); i++) {
            if (items.get(i - 1).compareTo(items.get(i)) > 0) {
                return false;
            }
        }
        return true;
    }

    public static void main(String[] args) {
        System.out.println(max(List.of(3, 9, 4)));
        System.out.println(max(List.of("pear", "apple", "zebra")));
        System.out.println(isSorted(List.of(1, 2, 2, 5)));
        System.out.println(isSorted(List.of("b", "a")));
    }
}
```
```output
9
zebra
true
false
```
> Without the bound, item.compareTo would not compile, because T could be any type. With it, the method works for Integer, String, LocalDate, or your own class that implements Comparable. Trying max(List.of(new Object())) is a compile error, not a run-time failure.

### Wildcards and PECS

```java title="extends to read, super to write"
import java.util.ArrayList;
import java.util.List;

public class Main {
    static double sum(List<? extends Number> numbers) {         // producer: we only read
        double total = 0;
        for (Number n : numbers) {
            total += n.doubleValue();
        }
        return total;
    }

    static void fillWithInts(List<? super Integer> target) {    // consumer: we only write
        for (int i = 1; i <= 3; i++) {
            target.add(i);
        }
    }

    public static void main(String[] args) {
        List<Integer> ints = List.of(1, 2, 3);
        List<Double> doubles = List.of(1.5, 2.5);
        System.out.println(sum(ints));
        System.out.println(sum(doubles));

        List<Number> numbers = new ArrayList<>();
        List<Object> objects = new ArrayList<>();
        fillWithInts(numbers);
        fillWithInts(objects);
        System.out.println(numbers);
        System.out.println(objects);
    }
}
```
```output
6.0
4.0
[1, 2, 3]
[1, 2, 3]
```
> sum accepts a list of any Number subtype, which a parameter of type List<Number> would not (lists are invariant). It can read elements as Number but cannot add to the list, because the real element type is unknown. fillWithInts accepts a list of Integer, Number or Object, since all of them can hold an Integer. Producer extends, consumer super.

### Invariance, in compile errors

```java no-run
List<Integer> ints = new ArrayList<>();
List<Number> numbers = ints;                       // does not compile

List<? extends Number> readOnly = ints;            // fine
readOnly.add(1);                                   // does not compile
```

```text
error: incompatible types: List<Integer> cannot be converted to List<Number>
error: incompatible types: int cannot be converted to CAP#1
  where CAP#1 is a fresh type-variable:
    CAP#1 extends Number from capture of ? extends Number
```

The second message looks odd, but it says: "the compiler does not know what the real element type is (it is a *capture* of `? extends Number`), so it cannot let you insert an `int`".

### Erasure at run time

```java title="List<String> and List<Integer> are the same class"
import java.util.ArrayList;
import java.util.List;

class Name implements Comparable<Name> {
    private final String value;

    Name(String value) {
        this.value = value;
    }

    @Override
    public int compareTo(Name other) {
        return value.compareTo(other.value);
    }
}

public class Main {
    @SuppressWarnings({"rawtypes", "unchecked"})
    public static void main(String[] args) {
        System.out.println(new ArrayList<String>().getClass() == new ArrayList<Integer>().getClass());

        List<String> strings = new ArrayList<>();
        List raw = strings;
        raw.add(42);                               // heap pollution: no check at run time
        System.out.println(strings.size());
        try {
            String s = strings.get(0);             // the compiler's inserted cast fails here
            System.out.println(s);
        } catch (ClassCastException e) {
            System.out.println("ClassCastException at the read");
        }

        int bridges = 0;
        int total = 0;
        for (var method : Name.class.getDeclaredMethods()) {
            if (method.getName().equals("compareTo")) {
                total++;
                if (method.isBridge()) {
                    bridges++;
                }
            }
        }
        System.out.println(total + " compareTo methods, " + bridges + " bridge");
    }
}
```
```output
true
1
ClassCastException at the read
2 compareTo methods, 1 bridge
```
> The first line shows that the run-time class does not know the type argument. The raw alias let an Integer into a list of String without any check, and the error only appears when strings.get(0) is assigned to a String, in a different place from the real mistake. The last lines show a compiler trick that erasure makes necessary: Comparable<Name> erases to compareTo(Object), so javac generates a hidden bridge method with that signature which casts and calls our compareTo(Name).

### A generic stack with a nested node

```java title="Generic data structure"
import java.util.NoSuchElementException;

class LinkedStack<E> {
    private static class Node<E> {
        final E value;
        final Node<E> next;

        Node(E value, Node<E> next) {
            this.value = value;
            this.next = next;
        }
    }

    private Node<E> top;
    private int size;

    void push(E value) {
        top = new Node<>(value, top);
        size++;
    }

    E pop() {
        if (top == null) {
            throw new NoSuchElementException("stack is empty");
        }
        E value = top.value;
        top = top.next;
        size--;
        return value;
    }

    boolean isEmpty() {
        return top == null;
    }

    int size() {
        return size;
    }
}

public class Main {
    public static void main(String[] args) {
        LinkedStack<String> words = new LinkedStack<>();
        words.push("a");
        words.push("b");
        words.push("c");
        System.out.println(words.pop() + words.pop());
        System.out.println(words.size());

        LinkedStack<Integer> numbers = new LinkedStack<>();
        numbers.push(10);
        int top = numbers.pop();
        System.out.println(top * 2);
        try {
            numbers.pop();
        } catch (NoSuchElementException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
cb
1
20
stack is empty
```
> A static nested Node<E> declares its own type parameter, because a static nested class cannot use the outer class's E. The same LinkedStack source gives type-safe stacks of strings and integers. This is how the JDK's own collections are written.

## Common mistakes and gotchas

**Using raw types.** `List list = new ArrayList();` switches the type checks off, produces unchecked warnings, and invites `ClassCastException`. Always write the type argument (or `<>`).

**Expecting `List<Integer>` to be a `List<Number>`.** Generics are invariant. Use `List<? extends Number>` for read-only access to such lists.

**Trying to add to a `List<? extends T>`.** The compiler cannot know the real element type, so it allows nothing but `null`. If you must add, you want `? super T`.

**`new T()`, `new T[n]`, `instanceof List<String>`.** Not possible because of erasure. Alternatives: pass a `Supplier<T>` or a `Class<T>` token, use `ArrayList<T>` instead of an array, or compare with `List<?>`.

**Generic arrays.** `new List<String>[3]` is rejected (`generic array creation`). Use `List<List<String>>`.

**Primitive type arguments.** `List<int>` does not compile; use `List<Integer>`. Remember that boxing costs memory and time, and that `list.remove(int)` and `list.remove(Object)` differ for `List<Integer>`.

**Overloading that differs only in type arguments.**

```text
error: name clash: f(List<Integer>) and f(List<String>) have the same erasure
```

**Confusing the type parameter name with a class.** A type parameter called `String` or `Integer` (`class Box<String>`) hides the real class and causes bizarre errors. Use single capital letters.

**Suppressing `unchecked` warnings carelessly.** Each warning is a place where the compiler could not prove type safety. Suppress it only on the smallest possible scope, after convincing yourself it is safe, and say why in a comment.

**Over-using wildcards in return types.** Return `List<String>`, not `List<? extends String>`; wildcards belong in parameters, where they make methods more flexible.

**Static members and type parameters.** A static field or method cannot use the class's type parameters, because they belong to instances. Declare the method's own `<T>`.

**Bounds written the wrong way.** `<T extends Comparable>` (raw) compiles with warnings; use `Comparable<T>`, or the more flexible `Comparable<? super T>` (see below).

## Under the hood

**What erasure does.** The compiler replaces each type parameter by its **bound** (or `Object` if there is none), removes the type arguments, and inserts casts. After erasure, `Box<String>` code looks like pre-Java-5 code:

```text
source:        Box<String> b = new Box<>("hi");  String s = b.get();
after erasure: Box b = new Box("hi");            String s = (String) b.get();   // cast inserted by javac
```

A bounded `<T extends Comparable<T>>` becomes `Comparable` in the bytecode, so `max` takes a `List` and returns a `Comparable`, with a cast at the caller.

**Bridge methods.** An override that changes a parameter type through generics has a different erased signature from the method it overrides. `Name.compareTo(Name)` overrides `Comparable.compareTo(T)`, erased to `compareTo(Object)`. The compiler therefore adds a synthetic **bridge method** `compareTo(Object)` that casts its argument to `Name` and calls the real method, so polymorphism keeps working. The previous example shows it with reflection.

**What survives erasure.** Type arguments in **declarations** are stored as metadata in the class file (the `Signature` attribute), which is how reflection and IDEs can tell that a field is a `List<String>`; the **objects** do not know their type arguments. This is why a class like `class Names extends ArrayList<String>` can report its supertype `ArrayList<String>`, while `new ArrayList<String>()` cannot.

**Heap pollution and the inserted casts.** Because the casts are inserted only where generic values are *read*, a wrong object put in through a raw type is found late, at the read. A `ClassCastException` pointing at a line with no visible cast is the typical symptom.

**Why wildcards need capture.** When you call a method on `List<?>`, the compiler gives the unknown type a fresh internal name (a "capture", shown as `CAP#1` in errors) and checks the call against it. That is why nothing can be added to `List<? extends Number>`: no value is known to be of the unknown type `CAP#1`.

**Why not "reified" generics?** Erasure was chosen to keep the migration compatible: old libraries and new code could be mixed without recompiling. The price is the limitations above. **Project Valhalla** is working on specialised generics over primitives, but that is future work and not part of Java 25.

**`@SafeVarargs`.** A varargs parameter of a generic type (`T...`) creates a generic array, which is unsafe, so the compiler warns. If a method only reads the array, mark it `@SafeVarargs` (allowed on `static`, `final` and `private` methods and constructors); `List.of(E...)` and `Arrays.asList` do.

## Best practices

* Use generics everywhere you use collections. **Never use raw types.**
* Prefer generic **methods** to wildcards when one parameter's type relates to another's or to the return type; use **wildcards** for flexible parameters (PECS).
* Use `<T extends Comparable<? super T>>` for sorting-style methods, to accept types that inherit their ordering.
* Keep type parameters meaningful and short: `T`, `E`, `K`, `V`.
* Prefer lists to arrays for generic data (`List<T>` over `T[]`).
* Do not return wildcard types.
* Eliminate every unchecked warning you can; where you cannot, suppress narrowly and document.
* Use bounded types to make requirements explicit in the signature.
* Prefer small, focused generic classes; do not make something generic "just in case".
* Use the diamond (`<>`) and `var` to avoid repeating long type arguments, but keep the declared type readable.
* When you need a type at run time, pass a `Class<T>` or a factory (`Supplier<T>`), because the type argument is not available.

## Practice

**Exercise 1.** Predict whether each statement compiles, and explain.

```java no-run
List<Integer> a = new ArrayList<Integer>();      // (1)
List<Number> b = a;                              // (2)
List<? extends Number> c = a;                    // (3)
Number n = c.get(0);                             // (4)
c.add(5);                                        // (5)
List<Object> d = new ArrayList<String>();        // (6)
```

:::solution
(1) compiles. (2) does **not**: `List<Integer>` is not a `List<Number>` (invariance). (3) compiles: a wildcard accepts any list of `Number` or its subtypes. (4) compiles: whatever the real type is, an element is a `Number`. (5) does **not**: the real element type is unknown, so nothing can be added except `null`. (6) does **not**: `List<String>` is not a `List<Object>`.
:::

**Exercise 2.** Write a generic method `static <T> void swap(T[] array, int i, int j)` and use it to reverse the array `{"a", "b", "c", "d"}` with a loop. Print the result.

:::solution
```java
import java.util.Arrays;

public class Main {
    static <T> void swap(T[] array, int i, int j) {
        T temp = array[i];
        array[i] = array[j];
        array[j] = temp;
    }

    public static void main(String[] args) {
        String[] letters = {"a", "b", "c", "d"};
        for (int i = 0; i < letters.length / 2; i++) {
            swap(letters, i, letters.length - 1 - i);
        }
        System.out.println(Arrays.toString(letters));

        Integer[] numbers = {1, 2, 3};
        swap(numbers, 0, 2);
        System.out.println(Arrays.toString(numbers));
    }
}
```
```output
[d, c, b, a]
[3, 2, 1]
```
The same method works for `String[]` and `Integer[]`. It would not work for `int[]`, because a primitive array is not a `T[]`.
:::

**Exercise 3.** Write `static <T extends Comparable<T>> int countGreater(List<T> items, T limit)` that counts the elements greater than `limit`. Call it with integers and with strings.

:::solution
```java
import java.util.List;

public class Main {
    static <T extends Comparable<T>> int countGreater(List<T> items, T limit) {
        int count = 0;
        for (T item : items) {
            if (item.compareTo(limit) > 0) {
                count++;
            }
        }
        return count;
    }

    public static void main(String[] args) {
        System.out.println(countGreater(List.of(1, 5, 8, 3, 9), 4));
        System.out.println(countGreater(List.of("pear", "apple", "zebra"), "orange"));
    }
}
```
```output
3
2
```
For the integers, 5, 8 and 9 are greater than 4. For the strings, "pear" and "zebra" come after "orange" alphabetically.
:::

**Exercise 4.** This method cannot be called with a `List<Integer>`. Fix the signature, and write a second method `addDefaults` that accepts a `List<Integer>`, a `List<Number>` and a `List<Object>`, and adds `0` and `1` to it.

```java no-run
static double average(List<Number> numbers) {
    double sum = 0;
    for (Number n : numbers) {
        sum += n.doubleValue();
    }
    return numbers.isEmpty() ? 0 : sum / numbers.size();
}
```

:::solution
```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    static double average(List<? extends Number> numbers) {
        double sum = 0;
        for (Number n : numbers) {
            sum += n.doubleValue();
        }
        return numbers.isEmpty() ? 0 : sum / numbers.size();
    }

    static void addDefaults(List<? super Integer> target) {
        target.add(0);
        target.add(1);
    }

    public static void main(String[] args) {
        System.out.println(average(List.of(1, 2, 3, 4)));
        System.out.println(average(List.of(1.5, 2.5)));

        List<Number> numbers = new ArrayList<>();
        List<Object> objects = new ArrayList<>();
        addDefaults(numbers);
        addDefaults(objects);
        System.out.println(numbers + " " + objects);
    }
}
```
```output
2.5
2.0
[0, 1] [0, 1]
```
`average` only *reads* (producer, so `extends`), and `addDefaults` only *writes* (consumer, so `super`): PECS.
:::

**Exercise 5.** Predict the output. At which line does the problem show up, and why not earlier?

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    @SuppressWarnings({"rawtypes", "unchecked"})
    public static void main(String[] args) {
        List<String> strings = new ArrayList<>();
        List raw = strings;
        raw.add(42);
        System.out.println(strings.size());
        try {
            String s = strings.get(0);
            System.out.println("got " + s);
        } catch (ClassCastException e) {
            System.out.println("ClassCastException");
        }
    }
}
```

:::solution
It prints `1` and then `ClassCastException`. The add through the raw type is not checked, because at run time a `List` only knows it holds `Object`s, so the list now contains an `Integer`. The failure appears at `strings.get(0)` assigned to a `String`: that is where the compiler inserted a cast. The mistake and the crash are in different places, which is why raw types and unchecked warnings are dangerous.

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    @SuppressWarnings({"rawtypes", "unchecked"})
    public static void main(String[] args) {
        List<String> strings = new ArrayList<>();
        List raw = strings;
        raw.add(42);
        System.out.println(strings.size());
        try {
            String s = strings.get(0);
            System.out.println("got " + s);
        } catch (ClassCastException e) {
            System.out.println("ClassCastException");
        }
    }
}
```
```output
1
ClassCastException
```
:::

**Mini-challenge: min and max in one pass.** Using the generic record `Pair<A, B>` from this lesson, write `static <T extends Comparable<? super T>> Pair<T, T> minMax(List<T> items)` that returns the smallest and largest element with a single loop (throw `IllegalArgumentException("empty list")` for an empty list). Test it with `[3, 1, 4, 1, 5]` and `["pear", "apple", "fig"]`.

:::hint
Start with `min = max = items.get(0)` and compare each element with both. `Comparable<? super T>` lets the method accept types whose ordering is declared in a superclass, but a plain `T extends Comparable<T>` would also pass these tests.
:::

:::solution
```java
import java.util.List;

record Pair<A, B>(A first, B second) { }

public class Main {
    static <T extends Comparable<? super T>> Pair<T, T> minMax(List<T> items) {
        if (items.isEmpty()) {
            throw new IllegalArgumentException("empty list");
        }
        T min = items.get(0);
        T max = items.get(0);
        for (T item : items) {
            if (item.compareTo(min) < 0) {
                min = item;
            }
            if (item.compareTo(max) > 0) {
                max = item;
            }
        }
        return new Pair<>(min, max);
    }

    public static void main(String[] args) {
        System.out.println(minMax(List.of(3, 1, 4, 1, 5)));
        System.out.println(minMax(List.of("pear", "apple", "fig")));
        try {
            minMax(List.<Integer>of());
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
Pair[first=1, second=5]
Pair[first=apple, second=pear]
empty list
```
One loop, one generic method, one generic record: the compiler knows the result of the first call is a `Pair<Integer, Integer>`, and of the second a `Pair<String, String>`, with no casts anywhere. `Comparable<? super T>` is the more general bound used by the JDK itself (for example in `Collections.max`): it also accepts a subclass whose parent defines the ordering.
:::

## Quick quiz

**1.** Why does `List<Integer> l = new ArrayList<Integer>(); List<Number> n = l;` not compile?

:::answer
Generics are invariant: `List<Integer>` is not a subtype of `List<Number>`. If it were allowed, you could add a `Double` through `n` into what is really a list of integers. Use `List<? extends Number>` to read from it.
:::

**2.** What does PECS stand for?

:::answer
Producer Extends, Consumer Super. Use `? extends T` for a parameter you only read from (it produces values), and `? super T` for one you only write to (it consumes values).
:::

**3.** What is type erasure?

:::answer
The compiler checks generic types, inserts casts, and then removes the type arguments, so at run time `List<String>` and `List<Integer>` are the same `List` class. That is why `new T()`, `instanceof List<String>` and generic arrays are not allowed.
:::

**4.** What does `<T extends Comparable<T>>` allow that a plain `<T>` does not?

:::answer
Calling `compareTo` on values of type `T`, since the bound guarantees they are comparable to each other. A plain `T` is only known to be an `Object`.
:::

**5.** What is a raw type, and why avoid it?

:::answer
A generic class used without type arguments (`List` instead of `List<String>`). It disables compile-time type checking for that code, so wrong objects can enter a collection and cause `ClassCastException` later, far from the real mistake.
:::

## Interview corner

* What are generics, and why were they introduced? (Fresher to mid, extremely common.) *Compile-time type safety, no casts, reusable code; Java 5.*
* What is type erasure? What are its consequences? (Very common.) *Casts inserted, no run-time type arguments, no `new T()`, generic arrays or `instanceof List<String>`; bridge methods.*
* Difference between `List<?>`, `List<? extends T>` and `List<? super T>`. *Unknown, upper bound, lower bound; read/write rules.*
* What is PECS? *Producer extends, consumer super; `Collections.copy`.*
* Why is `List<Object>` not a supertype of `List<String>`? *Invariance and the `Double`-into-`Integer`-list argument.*
* Can you create a generic array? Why or why not? *No; arrays are reified and covariant, generics are erased; use `List<T>`.*
* What is a bounded type parameter? Give an example. *`<T extends Comparable<T>>`.*
* What is a raw type, and why should you avoid it? *Disables checks; heap pollution.*
* What is a bridge method? (Senior.) *Synthetic method that makes erased overrides work.*
* What is heap pollution? *A variable of a parameterised type refers to an object that is not of that type.*
* How can you get the type argument at run time? (Senior.) *Not from the object; pass `Class<T>`, use a super type token (an anonymous subclass), or read declaration metadata through reflection.*
* What is the difference between a generic method and a method of a generic class? *Own type parameters; static methods.*

## Summary

* Generics add **compile-time type safety** and remove casts: `List<String>`, `Map<K, V>`, `Box<T>`.
* A class or method declares **type parameters**; the compiler infers them from the arguments, or from the diamond `<>`.
* **Bounds** (`T extends Comparable<T>`) let a generic method use the bound's methods.
* Generics are **invariant**; use wildcards for flexible parameters: `? extends T` to read (producer), `? super T` to write (consumer): PECS.
* **Erasure** removes type arguments at compile time: no `new T()`, no generic arrays, no `instanceof List<String>`, and heap pollution is possible with raw types. Bridge methods keep overriding working.
* Never use raw types, keep unchecked warnings to a minimum, and prefer lists to arrays for generic data.

Next in this module (coming up): the Collections Framework in depth (`ArrayList`, `LinkedList`, `HashMap` internals, `TreeMap`), `Comparable` and `Comparator`, and queues.

## References

* [Oracle Java tutorial: Generics](https://docs.oracle.com/javase/tutorial/java/generics/index.html), including Type Erasure and Wildcards
* [Java Language Specification, SE 25: Chapter 4.5 Parameterized Types, 4.8 Raw Types, 4.6 Type Erasure, 8.4.5 Bridge methods context in 15.12](https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html#jls-4.6)
* [Java SE 25 API: `java.util.Collections.copy` (PECS in practice)](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collections.html)
* [Java SE 25 API: `java.lang.Comparable`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Comparable.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 26 to 33 (book)
