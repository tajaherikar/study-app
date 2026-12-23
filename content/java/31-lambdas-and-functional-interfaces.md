---
title: Lambdas and Functional Interfaces
description: Pass behaviour as data with lambda expressions and method references, learn the standard functional interfaces, capture variables correctly, and understand how the compiler and JVM implement lambdas.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 31
---

## Why this matters

Until now, every piece of behaviour in your programs lived in a named method, and to customise it you wrote a class (a `Comparator`, a `Runnable`). Since Java 8, you can pass a small piece of behaviour directly as a value: `list.sort((a, b) -> a.length() - b.length())`. **Lambdas** make code shorter and are the foundation of streams, `Optional`, `CompletableFuture`, many frameworks (Spring, JUnit, Jakarta) and the callbacks of modern libraries. Without them you cannot read most current Java. This lesson explains what a lambda really is, the interfaces it targets, and the few rules (effectively final, checked exceptions) that trip up beginners.

## Prerequisites

* [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces): interfaces with one abstract method, default methods.
* [Nested, Inner, Local and Anonymous Classes](lesson:nested-and-inner-classes): anonymous classes, captured variables, and the difference in `this`.
* [Generics](lesson:generics): the standard functional interfaces are generic.
* [Sorting with Comparable and Comparator](lesson:sorting-comparable-and-comparator): you have already used lambdas and method references there.

## Concept: Functional interfaces

A **functional interface** is an interface with exactly **one abstract method** (it may have any number of default, static and private methods). `Runnable` (`void run()`), `Comparator<T>` (`int compare(T, T)`) and `Callable<V>` (`V call()`) are functional interfaces. You can mark your own with `@FunctionalInterface`, which makes the compiler check the rule.

## Concept: Lambda expressions

A **lambda expression** is a short, unnamed function: parameters, an arrow, and a body. It can be used wherever a functional interface is expected, and the compiler makes it an object implementing that interface's one method.

```java no-run
(a, b) -> a.length() - b.length()        // two parameters, expression body
name -> name.toUpperCase()               // one parameter: parentheses optional
() -> System.out.println("hi")           // no parameters
(int x, int y) -> { return x + y; }      // explicit types and a block body
```

The types of the parameters and the return type are **inferred** from the interface the lambda is assigned to (its **target type**). A lambda by itself has no type, so `var f = x -> x;` and `Object o = () -> {};` do not compile.

## Concept: Method references

If a lambda only calls an existing method, you can name the method instead with `::`. There are four forms:

| Kind | Example | Equivalent lambda |
|---|---|---|
| Static method | `Integer::parseInt` | `s -> Integer.parseInt(s)` |
| Method of a particular object | `System.out::println`, `greeting::concat` | `x -> System.out.println(x)` |
| Method of an arbitrary object of a type | `String::length` | `s -> s.length()` |
| Constructor | `ArrayList::new`, `int[]::new` | `() -> new ArrayList<>()` |

## Concept: The standard functional interfaces

`java.util.function` supplies the shapes you need most often, so you rarely write your own:

| Interface | Method | Meaning | Example |
|---|---|---|---|
| `Function<T, R>` | `R apply(T)` | transform | `String::length` |
| `BiFunction<T, U, R>` | `R apply(T, U)` | transform two inputs | `Integer::sum` |
| `UnaryOperator<T>` | `T apply(T)` | transform, same type | `String::toUpperCase` |
| `BinaryOperator<T>` | `T apply(T, T)` | combine two of a kind | `Math::max` |
| `Predicate<T>` | `boolean test(T)` | yes or no question | `String::isEmpty` |
| `Supplier<T>` | `T get()` | produce a value | `ArrayList::new` |
| `Consumer<T>` | `void accept(T)` | use a value | `System.out::println` |
| `BiConsumer<T, U>` | `void accept(T, U)` | use two values | `map::put` |

For `int`, `long` and `double` there are **primitive versions** that avoid boxing: `IntPredicate`, `IntFunction<R>`, `ToIntFunction<T>`, `IntUnaryOperator`, `IntBinaryOperator`, `IntSupplier`, and so on. Many have default methods to **compose** them: `Function.andThen/compose`, `Predicate.and/or/negate`, `Consumer.andThen`, `Comparator.thenComparing`.

## Concept: Capturing variables

A lambda body may use local variables and parameters of the enclosing method, but only if they are **final or effectively final** (never reassigned), exactly as for anonymous classes. The lambda captures the **value**. Fields (instance or static) can be read and written freely. Unlike an anonymous class, a lambda has no `this` of its own: `this` is the enclosing object.

## Code examples

### From anonymous class to lambda to method reference

```java title="Three ways to say the same thing"
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Runnable oldStyle = new Runnable() {
            @Override
            public void run() {
                System.out.println("anonymous class");
            }
        };
        Runnable lambda = () -> System.out.println("lambda");
        oldStyle.run();
        lambda.run();

        List<String> words = new ArrayList<>(List.of("pear", "fig", "banana"));

        words.sort(new Comparator<String>() {
            @Override
            public int compare(String a, String b) {
                return Integer.compare(a.length(), b.length());
            }
        });
        System.out.println(words);

        words.sort((a, b) -> b.length() - a.length());
        System.out.println(words);

        words.sort(Comparator.comparing(String::length));
        System.out.println(words);
    }
}
```
```output
anonymous class
lambda
[fig, pear, banana]
[banana, pear, fig]
[fig, pear, banana]
```
> Each step removes ceremony: the anonymous class repeats the interface name, the method name and the types; the lambda keeps only the parameters and the body; the method reference names a ready-made key extractor. All three produce an object that implements Runnable or Comparator.

### The forms of a lambda

```java title="Lambda syntax"
import java.util.function.BiFunction;
import java.util.function.IntBinaryOperator;
import java.util.function.Supplier;
import java.util.function.UnaryOperator;

public class Main {
    public static void main(String[] args) {
        Supplier<String> noParams = () -> "hello";
        UnaryOperator<String> oneParam = s -> s.toUpperCase();
        BiFunction<Integer, Integer, Integer> twoParams = (a, b) -> a + b;
        IntBinaryOperator typed = (int a, int b) -> a * b;
        BiFunction<Integer, Integer, String> block = (a, b) -> {
            int sum = a + b;
            return "sum is " + sum;
        };

        System.out.println(noParams.get());
        System.out.println(oneParam.apply("quiet"));
        System.out.println(twoParams.apply(2, 3));
        System.out.println(typed.applyAsInt(4, 5));
        System.out.println(block.apply(1, 2));
    }
}
```
```output
hello
QUIET
5
20
sum is 3
```
> An expression body (after the arrow) is the return value. A block body needs braces and an explicit return, unless the method returns void. Parameter types are optional; if you write one, write all.

### Using the standard interfaces

```java title="Function, Predicate, Supplier and Consumer"
import java.util.ArrayList;
import java.util.List;
import java.util.function.BinaryOperator;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.function.Supplier;

public class Main {
    public static void main(String[] args) {
        Function<String, Integer> length = String::length;
        Predicate<String> isEmpty = String::isEmpty;
        Supplier<List<String>> newList = ArrayList::new;
        Consumer<String> printer = System.out::println;
        BinaryOperator<Integer> larger = BinaryOperator.maxBy(java.util.Comparator.naturalOrder());

        System.out.println(length.apply("four"));
        System.out.println(isEmpty.test("") + " " + isEmpty.test("x"));
        List<String> list = newList.get();
        list.add("created by a supplier");
        printer.accept(list.get(0));
        System.out.println(larger.apply(3, 9));
    }
}
```
```output
4
true false
created by a supplier
9
```
> The five interfaces cover most needs: Function transforms, Predicate answers a yes or no question, Supplier produces, Consumer uses, and BinaryOperator combines two values of one type. Choosing among them is just a matter of what goes in and what comes out.

### Composing functions

```java title="andThen, compose, and, or, negate"
import java.util.function.Function;
import java.util.function.Predicate;

public class Main {
    public static void main(String[] args) {
        Function<Integer, Integer> doubleIt = x -> x * 2;
        Function<Integer, Integer> addOne = x -> x + 1;

        System.out.println(doubleIt.andThen(addOne).apply(5));
        System.out.println(doubleIt.compose(addOne).apply(5));

        Predicate<String> empty = String::isEmpty;
        Predicate<String> longWord = s -> s.length() > 3;
        System.out.println(empty.negate().test("a"));
        System.out.println(empty.or(longWord).test("abcd"));
        System.out.println(empty.negate().and(longWord).test("ab"));
    }
}
```
```output
11
12
true
true
false
```
> doubleIt.andThen(addOne) means "double, then add one": 5 becomes 11. compose runs the other function first: add one, then double, giving 12. Predicates combine with and, or and negate, so small conditions can be named and reused.

### Four kinds of method reference

```java title="Method references"
import java.util.ArrayList;
import java.util.List;
import java.util.function.BiFunction;
import java.util.function.Function;
import java.util.function.Supplier;

public class Main {
    public static void main(String[] args) {
        Function<String, Integer> parse = Integer::parseInt;              // static method
        String greeting = "Hi ";
        Function<String, String> greet = greeting::concat;                // a particular object
        Function<String, Integer> length = String::length;                // any object of a type
        BiFunction<String, Integer, Character> charAt = String::charAt;   // any object, extra argument
        Supplier<List<String>> create = ArrayList::new;                   // constructor
        Function<Integer, int[]> makeArray = int[]::new;                  // array constructor

        System.out.println(parse.apply("12") + 1);
        System.out.println(greet.apply("Bo"));
        System.out.println(length.apply("four"));
        System.out.println(charAt.apply("hello", 1));
        System.out.println(create.get());
        System.out.println(makeArray.apply(3).length);
    }
}
```
```output
13
Hi Bo
4
e
[]
3
```
> The third and fourth kinds are the subtle ones: String::length has one parameter (the string itself becomes the receiver of length()), and String::charAt has two (the string, then the index). The compiler matches the shape of the functional interface to the shape of the method.

### Capturing in practice

```java title="Effectively final and mutable state"
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    private int field = 0;

    void demo() {
        Runnable updateField = () -> field++;          // fields are fine
        updateField.run();
        updateField.run();
        System.out.println(field);
    }

    public static void main(String[] args) {
        int base = 10;                                 // effectively final
        Runnable show = () -> System.out.println("base is " + base);
        show.run();

        AtomicInteger counter = new AtomicInteger();
        Runnable count = counter::incrementAndGet;
        count.run();
        count.run();
        count.run();
        System.out.println(counter.get());

        List<String> log = new ArrayList<>();
        Runnable add = () -> log.add("entry");         // the list reference never changes
        add.run();
        System.out.println(log);

        new Main().demo();
    }
}
```
```output
base is 10
3
[entry]
2
```
> A local variable cannot be reassigned inside a lambda, but the object it refers to can change, which is how the counter and the list work. An AtomicInteger is the tidy way to keep a counter; a one-element array is the old workaround. The instance field is updated directly because it lives in the object, not on the stack.

### A custom functional interface

```java title="Define your own when no standard one fits"
@FunctionalInterface
interface Validator<T> {
    boolean validate(T value);

    default Validator<T> and(Validator<T> other) {
        return value -> validate(value) && other.validate(value);
    }

    static <T> Validator<T> not(Validator<T> v) {
        return value -> !v.validate(value);
    }
}

public class Main {
    public static void main(String[] args) {
        Validator<String> notBlank = s -> !s.isBlank();
        Validator<String> shortEnough = s -> s.length() <= 8;
        Validator<String> username = notBlank.and(shortEnough);

        System.out.println(username.validate("ada"));
        System.out.println(username.validate(""));
        System.out.println(username.validate("a-very-long-name"));
        System.out.println(Validator.not(notBlank).validate("  "));
    }
}
```
```output
true
false
false
true
```
> One abstract method makes it usable with lambdas; the default and static methods add composition. Here Validator<T> is the same shape as Predicate<T>, so in real code you would use Predicate. Define your own interface when you want a meaningful name, a checked exception, or extra methods.

### Higher-order functions

```java title="Functions that return functions"
import java.util.function.Function;
import java.util.function.UnaryOperator;

public class Main {
    static Function<Integer, Integer> multiplier(int factor) {
        return x -> x * factor;                       // captures factor
    }

    static <T> T applyTwice(UnaryOperator<T> operation, T value) {
        return operation.apply(operation.apply(value));
    }

    public static void main(String[] args) {
        Function<Integer, Integer> triple = multiplier(3);
        System.out.println(triple.apply(7));
        System.out.println(applyTwice(triple::apply, 2));
        System.out.println(applyTwice(s -> s + "!", "hey"));

        Function<Integer, Function<Integer, Integer>> adder = x -> y -> x + y;
        System.out.println(adder.apply(3).apply(4));
    }
}
```
```output
21
18
hey!!
7
```
> A function can take a function as a parameter (applyTwice) and return one (multiplier). adder shows currying: a two-argument function written as a function that returns a function. This style is how stream operations, callbacks and many design patterns (strategy, template method, decorator) can be written with almost no classes.

### Lazy evaluation with Supplier

```java title="Compute only when needed"
import java.util.function.Supplier;

public class Main {
    static int calls = 0;

    static String expensiveReport() {
        calls++;
        return "report";
    }

    static void log(boolean enabled, Supplier<String> message) {
        if (enabled) {
            System.out.println(message.get());
        }
    }

    public static void main(String[] args) {
        log(false, () -> expensiveReport());
        System.out.println("calls after disabled log: " + calls);
        log(true, () -> expensiveReport());
        System.out.println("calls after enabled log: " + calls);
    }
}
```
```output
calls after disabled log: 0
report
calls after enabled log: 1
```
> Passing the expression expensiveReport() directly would compute it before the call, whether or not it is used. Wrapping it in a Supplier defers the work until the callee decides it is needed. Logging frameworks, Optional.orElseGet and Objects.requireNonNull with a message supplier use this idea.

### Checked exceptions and lambdas

```java title="Wrapping a checked exception"
import java.util.concurrent.Callable;
import java.util.function.Supplier;

public class Main {
    static <T> Supplier<T> unchecked(Callable<T> task) {
        return () -> {
            try {
                return task.call();
            } catch (Exception e) {
                throw new IllegalStateException("task failed: " + e.getMessage(), e);
            }
        };
    }

    static int risky() throws Exception {
        throw new Exception("disk unavailable");
    }

    public static void main(String[] args) throws Exception {
        Callable<Integer> callable = () -> 42;
        System.out.println(callable.call());

        Supplier<Integer> safe = unchecked(Main::risky);
        try {
            safe.get();
        } catch (IllegalStateException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
42
task failed: disk unavailable
```
> Callable.call is declared to throw Exception, so a lambda for it may throw checked exceptions. Supplier.get is not, so its lambda may not. The helper converts one to the other by wrapping the checked exception in an unchecked one, with the cause kept. This is the usual way to use throwing code inside streams.

### What a lambda is at run time

```java title="Lambdas are not anonymous classes"
import java.util.function.Supplier;

public class Main {
    static Supplier<String> plain() {
        return () -> "x";
    }

    static Supplier<String> capturing(String text) {
        return () -> text;
    }

    public static void main(String[] args) {
        Runnable r = () -> { };
        System.out.println(r.getClass().isAnonymousClass());
        System.out.println(r.getClass().isSynthetic() + " " + r.getClass().isHidden());

        System.out.println(plain() == plain());
        System.out.println(capturing("a") == capturing("a"));
    }
}
```
```output
false
true true
true
false
```
> The object behind a lambda is not an anonymous class: its class is created at run time and is hidden. A lambda that captures nothing is the same single object every time; one that captures a value needs a new object per capture, so those two calls give different objects. Do not rely on lambda identity in your code.

## Common mistakes and gotchas

**Assigning to a captured local variable.**

```text
error: local variables referenced from a lambda expression must be final or effectively final
```

Use a field, an `AtomicInteger`, a one-element array, or restructure (for example with a stream `reduce`).

**Throwing a checked exception inside a lambda for a standard interface.**

```text
error: unreported exception InterruptedException; must be caught or declared to be thrown
```

Catch it inside the lambda, wrap it in an unchecked exception, or use an interface whose method declares it (`Callable`, or your own).

**Lambdas with no target type.**

```text
error: cannot infer type for local variable f
error: incompatible types: Object is not a functional interface
```

A lambda needs a functional interface to turn into. Declare the interface type.

**Wrong shape.**

```text
error: incompatible types: incompatible parameter types in lambda expression
error: incompatible types: bad return type in lambda expression
```

Check how many parameters the interface method takes, and whether it returns a value.

**Long lambdas.** A lambda with ten lines is a method that lacks a name. Extract a private method and use a method reference.

**Side effects in lambdas passed to streams.** Lambdas that modify shared state are error-prone and wrong in parallel streams (see the stream lessons).

**Confusing `this`.** In a lambda, `this` is the enclosing object; in an anonymous class, it is the anonymous object.

**Overusing method references where a lambda reads better**, or ambiguous ones (`Integer::toString` is ambiguous because of the static and instance overloads).

**Boxing overhead.** `Function<Integer, Integer>` boxes on every call; prefer `IntUnaryOperator`, `ToIntFunction` and friends in hot code.

**Capturing large objects.** A lambda that captures `this` keeps the whole enclosing object alive, which matters for listeners stored in long-lived structures.

**Believing lambdas are always faster than anonymous classes.** They are usually at least as fast and use less memory to load, but the difference rarely matters; choose for clarity.

## Under the hood

**A lambda is compiled into a method plus an `invokedynamic`.** `javac` does not create a class file for a lambda. It turns the body into a **private synthetic method** of the enclosing class (named like `lambda$main$0`) and emits an `invokedynamic` instruction at the place where the lambda appears.

```text
source:      Runnable r = () -> System.out.println("hi");

class file:  private static void lambda$main$0() { System.out.println("hi"); }
             ...
             invokedynamic  run:()Ljava/lang/Runnable;   // bootstrap: LambdaMetafactory.metafactory
```

The first time that instruction runs, the JVM calls the bootstrap method `LambdaMetafactory.metafactory`, which spins up a **hidden class** implementing `Runnable` whose `run` calls the synthetic method, creates an object of it, and links the call site to it permanently. That is why the earlier example printed `true true` for `isSynthetic` and `isHidden`, and `false` for `isAnonymousClass`.

**Capturing versus non-capturing.** For a lambda that captures nothing, the call site can return the **same instance every time** (the `plain() == plain()` example). A capturing lambda needs a new object holding the captured values, which become extra parameters of the synthetic method. This is the reason captured locals must be effectively final: they are copied.

**Why not inner classes?** Compiling each lambda to a class would add one class file and one class load per lambda to every application, increase start-up time and bind the implementation to the compiler. With `invokedynamic`, the strategy is decided by the JVM at run time and can be improved in later Java releases without recompiling your code.

**Method references** compile to the same mechanism, without an intermediate synthetic method when the target can be called directly.

**Performance.** After warm-up, HotSpot inlines through the lambda object and its target method, so a lambda is usually as cheap as a direct call. Allocation of capturing lambdas is removed by escape analysis when the object does not outlive the method.

**Functional interfaces and default methods.** The rule "exactly one abstract method" ignores methods that match `public` methods of `Object` (such as `Comparator.equals`), which is why `Comparator`, with both `compare` and `equals` declared, is still functional.

## Best practices

* Use the **standard functional interfaces** from `java.util.function` instead of inventing new ones, unless a name or a checked exception adds clarity.
* Prefer **method references** when they are as clear as the lambda, and a lambda when the reference would be cryptic.
* Keep lambdas **short** (one expression). Extract longer logic into a named method.
* Keep lambdas **free of side effects**, especially in streams.
* Use **primitive specialisations** (`IntPredicate`, `ToIntFunction`) in performance-sensitive code.
* Pass a `Supplier` when computing the value is expensive and might not be needed.
* Annotate your own functional interfaces with `@FunctionalInterface`.
* Do not use lambdas for things that need a name, state or several methods; write a class.
* Be careful what a lambda captures, especially `this`, in long-lived callbacks.
* Handle checked exceptions deliberately: wrap them, or define an interface that allows them.

## Practice

**Exercise 1.** Predict the output.

```java
import java.util.function.Function;

public class Main {
    public static void main(String[] args) {
        Function<Integer, Integer> square = x -> x * x;
        Function<Integer, Integer> negate = x -> -x;
        System.out.println(square.andThen(negate).apply(3));
        System.out.println(square.compose(negate).apply(3));
        System.out.println(negate.andThen(square).andThen(negate).apply(2));
    }
}
```

:::solution
It prints `-9`, `9` and `-4`. `square.andThen(negate)` squares first (9) then negates (-9). `square.compose(negate)` negates first (-3) then squares (9). The third chain negates 2 (-2), squares it (4) and negates it (-4).

```java
import java.util.function.Function;

public class Main {
    public static void main(String[] args) {
        Function<Integer, Integer> square = x -> x * x;
        Function<Integer, Integer> negate = x -> -x;
        System.out.println(square.andThen(negate).apply(3));
        System.out.println(square.compose(negate).apply(3));
        System.out.println(negate.andThen(square).andThen(negate).apply(2));
    }
}
```
```output
-9
9
-4
```
:::

**Exercise 2.** Rewrite this anonymous class as a lambda, and then as a method reference, keeping the behaviour.

```java
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("Zoe", "adam", "Bob"));
        names.sort(new Comparator<String>() {
            @Override
            public int compare(String a, String b) {
                return a.compareToIgnoreCase(b);
            }
        });
        System.out.println(names);
    }
}
```

:::solution
The lambda is `(a, b) -> a.compareToIgnoreCase(b)`. Because the lambda just calls an instance method of its first argument with the second, it can be written as the method reference `String::compareToIgnoreCase`.

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("Zoe", "adam", "Bob"));
        names.sort((a, b) -> a.compareToIgnoreCase(b));
        System.out.println(names);

        List<String> again = new ArrayList<>(List.of("Zoe", "adam", "Bob"));
        again.sort(String::compareToIgnoreCase);
        System.out.println(again);
    }
}
```
```output
[adam, Bob, Zoe]
[adam, Bob, Zoe]
```
:::

**Exercise 3.** Write a method `static <T> List<T> filter(List<T> items, Predicate<T> condition)` and use it to keep the even numbers of `[1, 2, 3, 4, 5, 6]` and the strings longer than 3 characters of `["a", "abcd", "xyz", "hello"]`.

:::solution
```java
import java.util.ArrayList;
import java.util.List;
import java.util.function.Predicate;

public class Main {
    static <T> List<T> filter(List<T> items, Predicate<T> condition) {
        List<T> result = new ArrayList<>();
        for (T item : items) {
            if (condition.test(item)) {
                result.add(item);
            }
        }
        return result;
    }

    public static void main(String[] args) {
        System.out.println(filter(List.of(1, 2, 3, 4, 5, 6), n -> n % 2 == 0));
        System.out.println(filter(List.of("a", "abcd", "xyz", "hello"), s -> s.length() > 3));
    }
}
```
```output
[2, 4, 6]
[abcd, hello]
```
The method does not know what the condition is: the caller passes the behaviour in. That is exactly what `Stream.filter` does for you.
:::

**Exercise 4.** This code does not compile. Fix it in two different ways so that it prints `3`.

```java no-run
int count = 0;
List<String> items = List.of("a", "b", "c");
items.forEach(item -> count++);
System.out.println(count);
```

:::solution
A lambda cannot modify a captured local variable. Fix 1 uses an `AtomicInteger`; fix 2 avoids the mutation altogether with the size of the list (or a stream `count`).

```java
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) {
        List<String> items = List.of("a", "b", "c");

        AtomicInteger count = new AtomicInteger();
        items.forEach(item -> count.incrementAndGet());
        System.out.println(count.get());

        System.out.println(items.size());
    }
}
```
```output
3
3
```
The best fix is usually the second kind: do not mutate shared state from a lambda; ask for the result you want (`size`, `count`, `reduce`).
:::

**Exercise 5.** Write `static Function<Integer, Integer> repeat(Function<Integer, Integer> f, int times)` that returns a function applying `f` `times` times in a row. Use it to build "add 3, four times" and apply it to `10`.

:::hint
Start from the identity function `x -> x` and use `andThen` in a loop. A loop variable cannot be captured, but a variable you reassign can be copied to an effectively final one, or you can simply reassign the result variable: `result = result.andThen(f)` is fine because the lambda is not capturing `result`.
:::

:::solution
```java
import java.util.function.Function;

public class Main {
    static Function<Integer, Integer> repeat(Function<Integer, Integer> f, int times) {
        Function<Integer, Integer> result = x -> x;
        for (int i = 0; i < times; i++) {
            result = result.andThen(f);
        }
        return result;
    }

    public static void main(String[] args) {
        Function<Integer, Integer> addThree = x -> x + 3;
        System.out.println(repeat(addThree, 4).apply(10));
        System.out.println(repeat(addThree, 0).apply(10));
    }
}
```
```output
22
10
```
Each `andThen` returns a new function that runs the previous one and then `f`. With zero repetitions the result is the identity function, so `10` comes back unchanged.
:::

**Mini-challenge: a tiny event system.** Write a class `EventBus` that lets callers `subscribe(String topic, Consumer<String> handler)` and `publish(String topic, String message)`, which calls every handler subscribed to that topic in subscription order. Subscribe two handlers to `"news"` (one prints the message in upper case, one prints its length) and one handler to `"sport"`. Publish to `"news"`, to `"sport"` and to a topic with no subscribers.

:::hint
Keep a `Map<String, List<Consumer<String>>>`. Create the list for a topic the first time with `computeIfAbsent`. On publish, use `getOrDefault(topic, List.of())` and call each handler.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

class EventBus {
    private final Map<String, List<Consumer<String>>> handlers = new HashMap<>();

    void subscribe(String topic, Consumer<String> handler) {
        handlers.computeIfAbsent(topic, key -> new ArrayList<>()).add(handler);
    }

    void publish(String topic, String message) {
        for (Consumer<String> handler : handlers.getOrDefault(topic, List.of())) {
            handler.accept(message);
        }
    }
}

public class Main {
    public static void main(String[] args) {
        EventBus bus = new EventBus();
        bus.subscribe("news", message -> System.out.println("NEWS: " + message.toUpperCase()));
        bus.subscribe("news", message -> System.out.println("length " + message.length()));
        bus.subscribe("sport", message -> System.out.println("SPORT: " + message));

        bus.publish("news", "rain tomorrow");
        bus.publish("sport", "final tonight");
        bus.publish("weather", "nobody listens");
        System.out.println("done");
    }
}
```
```output
NEWS: RAIN TOMORROW
length 13
SPORT: final tonight
done
```
The bus does not know what handlers do: they are behaviour passed in as data. This is the observer pattern, which needed an interface and a class per listener before lambdas. Publishing to a topic with no subscribers is harmless because of `getOrDefault`.
:::

## Quick quiz

**1.** What is a functional interface?

:::answer
An interface with exactly one abstract method (it may also have default, static and private methods). A lambda or method reference can be used wherever one is expected.
:::

**2.** What is the difference between `Function<T, R>` and `Predicate<T>`?

:::answer
`Function<T, R>` transforms a `T` into an `R` (`apply`). `Predicate<T>` answers a yes or no question about a `T` (`test`, returning `boolean`).
:::

**3.** Why can't a lambda change a local variable of the enclosing method?

:::answer
The lambda captures a copy of the variable's value, and its object may outlive the method. To avoid two versions of the variable, Java requires captured locals to be final or effectively final. Use a field, an `AtomicInteger`, or restructure.
:::

**4.** What do `Integer::parseInt` and `String::length` correspond to as lambdas?

:::answer
`Integer::parseInt` is a static method reference: `s -> Integer.parseInt(s)`. `String::length` is a reference to an instance method of an arbitrary object of the type: `s -> s.length()`.
:::

**5.** How does `this` differ in a lambda and in an anonymous class?

:::answer
In a lambda, `this` is the enclosing object, since the lambda has no identity of its own. In an anonymous class, `this` is the anonymous object, and the enclosing object is `Outer.this`.
:::

## Interview corner

* What is a lambda expression? What is a functional interface? (Fresher to mid, extremely common.) *Short anonymous function; single abstract method; target typing.*
* Lambda versus anonymous class. (Very common.) *Syntax, `this`, class file, `invokedynamic`, performance.*
* What are the main functional interfaces in `java.util.function`? *`Function`, `Predicate`, `Supplier`, `Consumer`, `BiFunction`, operators, primitive variants.*
* What is a method reference? Name the four kinds. *Static, bound, unbound, constructor.*
* Why must captured variables be effectively final? *Copy semantics, lifetime, thread-safety.*
* How are lambdas implemented? (Senior.) *Synthetic method, `invokedynamic`, `LambdaMetafactory`, hidden classes.*
* Can a lambda throw a checked exception? *Only if the functional interface method declares it; otherwise wrap.*
* What is `@FunctionalInterface` for? *Compiler check, documentation.*
* What is currying? Closure? Higher-order function? *Function returning functions; lambda capturing variables; functions as arguments or results.*
* Why might you prefer `IntPredicate` over `Predicate<Integer>`? *Avoids boxing.*
* How does `Optional.orElseGet` differ from `orElse`? *Lazy `Supplier` versus eager argument (next lessons).*

## Summary

* A **functional interface** has exactly one abstract method. A **lambda** (`(a, b) -> expression`) or a **method reference** (`Type::method`) provides its implementation, with types inferred from the target.
* The `java.util.function` package has the standard shapes: `Function`, `Predicate`, `Supplier`, `Consumer`, `UnaryOperator`, `BinaryOperator` and their `Bi` and primitive versions, with composition methods (`andThen`, `compose`, `and`, `or`, `negate`).
* Lambdas capture **effectively final** locals and may use fields freely; `this` is the enclosing object.
* Lambdas cannot throw checked exceptions unless the interface allows it; wrap them otherwise.
* Behaviour passed as data enables lazy evaluation (`Supplier`), strategy, callbacks and the stream API.
* Under the hood a lambda is a synthetic method plus `invokedynamic`, producing a hidden class at run time, not an anonymous class.

Next: [Streams: Pipelines and Basic Operations](lesson:streams-pipelines-and-basic-operations).

## References

* [Oracle Java tutorial: Lambda Expressions](https://docs.oracle.com/javase/tutorial/java/javaOO/lambdaexpressions.html) and [Method References](https://docs.oracle.com/javase/tutorial/java/javaOO/methodreferences.html)
* [Java SE 25 API: package `java.util.function`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/function/package-summary.html)
* [Java Language Specification, SE 25: 15.27 Lambda Expressions and 15.13 Method Reference Expressions](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.27)
* [Java SE 25 API: `java.lang.invoke.LambdaMetafactory`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/invoke/LambdaMetafactory.html)
* [JSR 335 (Java 8): Lambda Expressions for the Java Programming Language](https://jcp.org/en/jsr/detail?id=335)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 42 to 45 (book)
