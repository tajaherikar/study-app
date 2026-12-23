---
title: Cheat Sheet - Streams and Functional Programming
description: Quick reference for the functional interfaces, stream operations and collectors you need in interviews and daily work, with a verified pipeline that uses the most common ones.
difficulty: INTERMEDIATE
estimatedTime: 40
order: 66
---

## Why this matters

Streams and lambdas appear in nearly every modern Java code base and interview: "rewrite this loop with streams", "what is the difference between `map` and `flatMap`", "group these orders by customer". The vocabulary is small. This sheet lists it in one place; the explanations are in [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces), [Streams: Pipelines and Basic Operations](lesson:streams-pipelines-and-basic-operations), [Streams: Collectors and Advanced Operations](lesson:streams-collectors-and-advanced-operations) and [Optional](lesson:optional).

## Prerequisites

* The four lessons linked above.

## Concept: the sheet

### Functional interfaces you must know

| Interface | Method | Meaning | Example |
|---|---|---|---|
| `Function<T,R>` | `R apply(T)` | transform | `String::length` |
| `BiFunction<T,U,R>` | `R apply(T,U)` | transform two inputs | `Integer::sum` |
| `UnaryOperator<T>` / `BinaryOperator<T>` | `T apply(T)` / `T apply(T,T)` | same-type transform | `String::toUpperCase`, `Math::max` |
| `Predicate<T>` | `boolean test(T)` | condition | `s -> s.isEmpty()` |
| `Consumer<T>` | `void accept(T)` | side effect | `System.out::println` |
| `Supplier<T>` | `T get()` | produce lazily | `ArrayList::new` |
| `Runnable` / `Callable<V>` | `void run()` / `V call()` | task (Callable may throw) | `() -> work()` |
| `Comparator<T>` | `int compare(T,T)` | ordering | `Comparator.comparing(Person::name)` |

Primitive variants (`IntFunction`, `ToIntFunction`, `IntPredicate`, `IntStream`) avoid boxing. Composition: `f.andThen(g)`, `f.compose(g)`, `p.and(q)`, `p.negate()`, `Comparator.thenComparing`, `reversed`.

**Method references:** `Type::staticMethod`, `instance::method`, `Type::instanceMethod` (first argument is the receiver), `Type::new`.

### Stream operations

| Kind | Operations | Notes |
|---|---|---|
| Create | `list.stream()`, `Stream.of`, `Arrays.stream`, `IntStream.range(a,b)`, `rangeClosed`, `Stream.iterate`, `Stream.generate`, `Files.lines` | `iterate`/`generate` are infinite: add `limit` or `takeWhile` |
| Intermediate (lazy) | `filter`, `map`, `flatMap`, `distinct`, `sorted`, `peek`, `limit`, `skip`, `takeWhile`, `dropWhile`, `mapToInt`, `boxed` | return a new stream; nothing runs yet |
| Terminal | `forEach`, `collect`, `toList`, `reduce`, `count`, `sum`, `min`, `max`, `average`, `anyMatch`, `allMatch`, `noneMatch`, `findFirst`, `findAny` | trigger the pipeline; a stream is single-use |

`stream.toList()` (Java 16) returns an **unmodifiable** list; `Collectors.toList()` makes no promise (currently an `ArrayList`).

### Collectors

| Goal | Collector |
|---|---|
| To a list / set | `Collectors.toList()`, `toSet()`, `toUnmodifiableList()` |
| To a map | `toMap(keyFn, valueFn)` (**throws on duplicate keys**; add a merge function as 3rd argument) |
| Group | `groupingBy(classifier)`, `groupingBy(classifier, downstream)`, `groupingBy(c, TreeMap::new, downstream)` |
| Split in two | `partitioningBy(predicate)` |
| Aggregate | `counting()`, `summingInt`, `averagingDouble`, `summarizingInt`, `minBy`, `maxBy`, `reducing` |
| Text | `joining(", ", "[", "]")` |
| Transform inside a group | `mapping(fn, downstream)`, `filtering`, `flatMapping` |
| Combine | `teeing(c1, c2, merger)` (Java 12) |

### Optional

`map`, `flatMap`, `filter`, `orElse` (always evaluated), `orElseGet` (lazy), `orElseThrow`, `ifPresent`, `ifPresentOrElse`, `or`, `stream`. Use as a return type; not for fields or parameters.

### Parallel streams

`parallelStream()` splits work over the common fork-join pool. Use only for **large, CPU-bound, stateless, associative** operations over cheap-to-split sources (arrays, `ArrayList`), after measuring. Never for I/O or with shared mutable state.

## Code examples

### One pipeline, the common vocabulary

```java title="The most common stream operations"
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class Main {
    record Employee(String name, String department, int salary) {
    }

    public static void main(String[] args) {
        List<Employee> staff = List.of(
                new Employee("Ana", "Dev", 5200),
                new Employee("Ben", "Dev", 4800),
                new Employee("Cleo", "Ops", 4100),
                new Employee("Dan", "Ops", 3900),
                new Employee("Eva", "HR", 3700));

        // filter + map + collect
        System.out.println(staff.stream().filter(e -> e.salary() > 4000).map(Employee::name).toList());

        // groupingBy with a downstream collector, sorted keys
        Map<String, Long> perDepartment = staff.stream()
                .collect(Collectors.groupingBy(Employee::department, TreeMap::new, Collectors.counting()));
        System.out.println(perDepartment);

        // average per group
        Map<String, Double> average = staff.stream()
                .collect(Collectors.groupingBy(Employee::department, TreeMap::new, Collectors.averagingInt(Employee::salary)));
        System.out.println(average);

        // partitioningBy
        System.out.println(staff.stream().collect(Collectors.partitioningBy(e -> e.salary() >= 4500,
                Collectors.mapping(Employee::name, Collectors.joining("+")))));

        // max with a comparator, returns Optional
        Optional<Employee> top = staff.stream().max((a, b) -> Integer.compare(a.salary(), b.salary()));
        System.out.println(top.map(Employee::name).orElse("nobody"));

        // toMap needs a merge function when keys can repeat
        Map<String, Integer> payroll = staff.stream()
                .collect(Collectors.toMap(Employee::department, Employee::salary, Integer::sum, TreeMap::new));
        System.out.println(payroll);

        // primitive streams
        System.out.println(IntStream.rangeClosed(1, 5).map(n -> n * n).sum());
        System.out.println(staff.stream().mapToInt(Employee::salary).summaryStatistics());
    }
}
```
```output
[Ana, Ben, Cleo]
{Dev=2, HR=1, Ops=2}
{Dev=5000.0, HR=3700.0, Ops=4000.0}
{false=Cleo+Dan+Eva, true=Ana+Ben}
Ana
{Dev=10000, HR=3700, Ops=8000}
55
IntSummaryStatistics{count=5, sum=21700, min=3700, average=4340.000000, max=5200}
```
> Each line uses one idea from the tables above. Note how TreeMap::new as the map factory makes the output order deterministic, and how toMap with a merge function sums salaries of the same department instead of throwing.

### The classic traps, demonstrated

```java title="Laziness, single use and duplicate keys"
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        Stream<String> lazy = Stream.of("a", "b", "c").peek(s -> System.out.println("visited " + s));
        System.out.println("nothing printed yet");
        System.out.println(lazy.filter(s -> !s.equals("a")).findFirst().orElse("?"));   // short-circuits after "b"

        Stream<Integer> once = Stream.of(1, 2, 3);
        once.count();
        try {
            once.count();
        } catch (IllegalStateException e) {
            System.out.println("a stream can be consumed only once");
        }

        try {
            List.of("x", "xx", "yy").stream().collect(Collectors.toMap(String::length, s -> s));
        } catch (IllegalStateException e) {
            System.out.println("toMap rejects duplicate keys: " + e.getMessage());
        }

        List<Integer> unmodifiable = Stream.of(3, 1, 2).sorted().toList();
        try {
            unmodifiable.add(4);
        } catch (UnsupportedOperationException e) {
            System.out.println("toList() is unmodifiable: " + unmodifiable);
        }
    }
}
```
```output
nothing printed yet
visited a
visited b
b
a stream can be consumed only once
toMap rejects duplicate keys: Duplicate key 2 (attempted merging values xx and yy)
toList() is unmodifiable: [1, 2, 3]
```
> The pipeline did nothing until findFirst ran (laziness), and it stopped after b without visiting c (short-circuiting).

## Common mistakes

* Reusing a stream; forgetting the terminal operation (nothing happens).
* `toMap` without a merge function on non-unique keys.
* Side effects in `map`/`filter`/`peek` (use `forEach` at the end, or collect).
* `orElse(expensive())`, which always runs; use `orElseGet`.
* Boxing in hot paths (`Stream<Integer>`); use `IntStream`.
* Using `parallelStream()` for I/O or small collections.
* Putting too much logic in one lambda: extract a named method.
* Modifying the source collection while streaming it.

## Under the hood

A stream pipeline is a chain of *stages* around a **spliterator** (the source). The terminal operation pulls elements through all stages one element at a time (so a `limit` can stop the source early); stateful stages such as `sorted` and `distinct` must buffer. Lambdas compile to `invokedynamic` call sites, so no anonymous class is generated per lambda. Parallel execution splits the spliterator recursively and runs the pieces in the fork-join common pool, which is why the operation must be associative and free of shared state.

## Best practices

* Prefer simple loops when they are clearer; use streams for transformation pipelines.
* Keep lambdas short; use method references.
* Return `List`, not `Stream`, from public APIs; return `Optional` for "maybe one".
* Use primitive streams and `Collectors` instead of manual accumulation.
* Measure before using parallel streams.

## Practice

**Exercise 1.** Turn a list of words into a map from first letter to the longest word starting with it.

:::hint
`groupingBy(w -> w.charAt(0), collectingAndThen(maxBy(comparingInt(String::length)), Optional::get))`.
:::

:::solution
```java no-run
Map<Character, String> longest = words.stream().collect(Collectors.groupingBy(
        w -> w.charAt(0),
        Collectors.collectingAndThen(
                Collectors.maxBy(Comparator.comparingInt(String::length)),
                Optional::get)));
```
`maxBy` returns an `Optional`; inside a group it is never empty, so `Optional::get` is safe here.
:::

**Exercise 2.** What does `Stream.of(1,2,3,4).filter(n -> n % 2 == 0).map(n -> n * n).reduce(0, Integer::sum)` return?

:::solution
`20`: the even numbers are 2 and 4, squared 4 and 16, summed 20.
:::

**Exercise 3.** Flatten `List<List<Integer>>` into a sorted list of distinct numbers.

:::solution
`lists.stream().flatMap(List::stream).distinct().sorted().toList()`
:::

**Mini-challenge.** Write the word-frequency program ("count how often each word appears, print the top three") with one pipeline, then again with a loop and a `HashMap`. Which is easier to read?

## Quick quiz

**1.** Which operations are lazy?

:::answer
Intermediate operations (`filter`, `map`, ...). Nothing runs until a terminal operation.
:::

**2.** `map` or `flatMap` for "each order has a list of lines, I want all lines"?

:::answer
`flatMap(order -> order.lines().stream())`.
:::

**3.** What happens with `toMap` and duplicate keys?

:::answer
`IllegalStateException`, unless you pass a merge function.
:::

**4.** `orElse` or `orElseGet` for an expensive default?

:::answer
`orElseGet`, which is evaluated only when the optional is empty.
:::

**5.** When is a parallel stream appropriate?

:::answer
Large, CPU-bound, stateless, associative work on a splittable source, after measuring.
:::

## Interview corner

* `map` vs `flatMap`; intermediate vs terminal; why streams are lazy. (Very common.)
* Group a list by a property and count; find the second-highest salary; join strings. (Very common coding tasks.)
* `Optional` dos and don'ts. (Common.)
* `Collectors.toList()` vs `Stream.toList()`. (Common trick.)
* Why is a stream not a data structure? *It does not store elements; it describes a computation over a source.*

## Summary

* Learn the eight functional interfaces and the dozen stream operations and collectors above; almost every task is a combination of them.
* Streams are lazy, single-use and should be free of side effects.
* Use primitive streams to avoid boxing and measure before going parallel.

**Next:** [Cheat Sheet - Concurrency](lesson:cheat-sheet-concurrency).

## References

* [Java SE 25 API: java.util.stream](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/package-summary.html)
* [Collectors](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Collectors.html)
* Venkat Subramaniam, *Functional Programming in Java* (book)
