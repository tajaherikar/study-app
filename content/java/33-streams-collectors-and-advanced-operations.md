---
title: Streams - Collectors and Advanced Operations
description: Summarise streams with collectors such as groupingBy, partitioningBy, toMap, joining and teeing, flatten nested data, reduce, use Gatherers, and know when parallel streams help or hurt.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 33
---

## Why this matters

The first stream lesson ended with a list. Real programs need richer results: orders grouped by customer, a map from id to object, a comma-separated report line, the count and the total in one pass. That is the job of **collectors**, the toolbox behind `collect(...)`. Questions such as "group employees by department and compute the average salary" or "turn a list into a map, and what happens with duplicate keys?" are among the most common Java interview tasks, and the same patterns appear in every code base that processes data.

## Prerequisites

* [Streams: Pipelines and Basic Operations](lesson:streams-pipelines-and-basic-operations): the pipeline model, `map`, `filter` and terminal operations.
* [Sets and Maps in Depth](lesson:sets-and-maps-in-depth): collectors build maps and sets.
* [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces): collectors take functions.
* [Records](lesson:records): the examples use small records as data.

## Concept: Collectors

`stream.collect(collector)` is a terminal operation that folds all elements into a **mutable result container** such as a list, a map or a string. A `Collector` is a recipe: how to make an empty container, how to add one element, how to merge two containers (for parallel streams) and how to finish. You rarely write one. The factory class `java.util.stream.Collectors` has the ones you need:

| Collector | Result |
|---|---|
| `toList()`, `toSet()`, `toCollection(TreeSet::new)` | a collection of your choice |
| `toMap(key, value)`, `toMap(key, value, merge)`, `toMap(key, value, merge, mapSupplier)` | a `Map` |
| `joining(sep, prefix, suffix)` | one `String` |
| `counting()`, `summingInt(f)`, `averagingInt(f)`, `summarizingInt(f)` | numbers |
| `minBy(cmp)`, `maxBy(cmp)` | an `Optional` |
| `mapping(f, downstream)`, `filtering(p, downstream)`, `flatMapping(f, downstream)` | adapt elements before a downstream collector |
| `groupingBy(classifier)`, `groupingBy(classifier, downstream)`, `groupingBy(classifier, mapFactory, downstream)` | `Map<K, ...>` |
| `partitioningBy(predicate)`, `partitioningBy(predicate, downstream)` | a map with exactly the keys `false` and `true` |
| `teeing(c1, c2, merger)` | two collectors over the same pass, merged (Java 12) |

## Concept: Downstream collectors

`groupingBy(classifier)` puts the elements of each group in a list. A **downstream collector** says what to do with each group instead: count it, sum something, collect a field. `groupingBy(Person::city, Collectors.counting())` gives `Map<String, Long>`. Downstream collectors can be nested: group by city, then by age band, then count.

## Concept: Reduction

`reduce` combines elements into one value with an **associative** function. `reduce(identity, op)` returns a plain value; `reduce(op)` returns an `Optional`. Most reductions have a dedicated terminal operation (`sum`, `max`, `count`) or collector, so reach for `reduce` when none fits.

## Concept: Gatherers (Java 24)

A stream pipeline has a fixed set of intermediate operations. **Gatherers** (JEP 485, final in Java 24, so available in Java 25 without flags) let you write custom intermediate operations, and the JDK ships a few: `Gatherers.windowFixed(n)`, `windowSliding(n)`, `scan`, `fold`, `mapConcurrent`. You apply one with `stream.gather(...)`.

## Code examples

### Sample data

All the examples below use this small record. Each example repeats it so it compiles on its own.

```java title="The data used in this lesson"
import java.util.List;

public class Main {
    record Person(String name, String city, int age) {}

    static final List<Person> PEOPLE = List.of(
            new Person("Ada", "London", 36),
            new Person("Bo", "Oslo", 25),
            new Person("Cy", "London", 41),
            new Person("Dani", "Paris", 28),
            new Person("Ed", "Oslo", 27));

    public static void main(String[] args) {
        System.out.println(PEOPLE.size() + " people");
        System.out.println(PEOPLE.get(0));
    }
}
```
```output
5 people
Person[name=Ada, city=London, age=36]
```
> A record gives us a constructor, accessors such as name() and a readable toString for free, which keeps the examples short.

### Simple collectors

```java title="toSet, joining and counting"
import java.util.List;
import java.util.TreeSet;
import java.util.stream.Collectors;

public class Main {
    record Person(String name, String city, int age) {}

    public static void main(String[] args) {
        List<Person> people = List.of(
                new Person("Ada", "London", 36), new Person("Bo", "Oslo", 25),
                new Person("Cy", "London", 41), new Person("Dani", "Paris", 28),
                new Person("Ed", "Oslo", 27));

        System.out.println(people.stream().map(Person::name).collect(Collectors.joining(", ", "[", "]")));
        TreeSet<String> cities = people.stream().map(Person::city).collect(Collectors.toCollection(TreeSet::new));
        System.out.println(cities);
        System.out.println(people.stream().collect(Collectors.counting()));
        System.out.println(people.stream().collect(Collectors.averagingInt(Person::age)));
        System.out.println(people.stream().collect(Collectors.summarizingInt(Person::age)));
    }
}
```
```output
[Ada, Bo, Cy, Dani, Ed]
[London, Oslo, Paris]
5
31.4
IntSummaryStatistics{count=5, sum=157, min=25, average=31.400000, max=41}
```
> joining takes a separator, a prefix and a suffix. toCollection lets you choose the exact collection type, here a sorted TreeSet. For these particular jobs you could also use count() or mapToInt(...).summaryStatistics() on the stream; the collectors matter mostly as downstream collectors in the next examples.

### Grouping

```java title="groupingBy with downstream collectors"
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class Main {
    record Person(String name, String city, int age) {}

    public static void main(String[] args) {
        List<Person> people = List.of(
                new Person("Ada", "London", 36), new Person("Bo", "Oslo", 25),
                new Person("Cy", "London", 41), new Person("Dani", "Paris", 28),
                new Person("Ed", "Oslo", 27));

        Map<String, List<Person>> byCity = people.stream()
                .collect(Collectors.groupingBy(Person::city, TreeMap::new, Collectors.toList()));
        System.out.println(byCity.keySet());

        Map<String, Long> counts = people.stream()
                .collect(Collectors.groupingBy(Person::city, TreeMap::new, Collectors.counting()));
        System.out.println(counts);

        Map<String, List<String>> names = people.stream()
                .collect(Collectors.groupingBy(Person::city, TreeMap::new,
                        Collectors.mapping(Person::name, Collectors.toList())));
        System.out.println(names);

        Map<String, Double> averageAge = people.stream()
                .collect(Collectors.groupingBy(Person::city, TreeMap::new,
                        Collectors.averagingInt(Person::age)));
        System.out.println(averageAge);
    }
}
```
```output
[London, Oslo, Paris]
{London=2, Oslo=2, Paris=1}
{London=[Ada, Cy], Oslo=[Bo, Ed], Paris=[Dani]}
{London=38.5, Oslo=26.0, Paris=28.0}
```
> The default map from groupingBy is a HashMap, with no promised order. Passing TreeMap::new as the map factory makes the output sorted and the examples reproducible. The downstream collector decides what each group becomes: a list, a count, a list of names (mapping) or an average.

### Partitioning

```java title="partitioningBy splits in two"
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class Main {
    record Person(String name, String city, int age) {}

    public static void main(String[] args) {
        List<Person> people = List.of(
                new Person("Ada", "London", 36), new Person("Bo", "Oslo", 25),
                new Person("Cy", "London", 41), new Person("Dani", "Paris", 28),
                new Person("Ed", "Oslo", 27));

        Map<Boolean, Long> split = people.stream()
                .collect(Collectors.partitioningBy(p -> p.age() >= 30, Collectors.counting()));
        System.out.println(split);

        Map<Boolean, List<String>> namesSplit = people.stream()
                .collect(Collectors.partitioningBy(p -> p.age() >= 30,
                        Collectors.mapping(Person::name, Collectors.toList())));
        System.out.println(namesSplit.get(true));
        System.out.println(namesSplit.get(false));
    }
}
```
```output
{false=3, true=2}
[Ada, Cy]
[Bo, Dani, Ed]
```
> partitioningBy always has both keys, even when one side is empty, so get(true) never returns null. A groupingBy with a boolean classifier would omit a key with no elements.

### Building maps with toMap

```java title="toMap and duplicate keys"
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class Main {
    record Person(String name, String city, int age) {}

    public static void main(String[] args) {
        List<Person> people = List.of(
                new Person("Ada", "London", 36), new Person("Bo", "Oslo", 25),
                new Person("Cy", "London", 41), new Person("Dani", "Paris", 28),
                new Person("Ed", "Oslo", 27));

        Map<String, Integer> ageByName = people.stream()
                .collect(Collectors.toMap(Person::name, Person::age, (a, b) -> a, TreeMap::new));
        System.out.println(ageByName);

        try {
            people.stream().collect(Collectors.toMap(Person::city, Person::name));
        } catch (IllegalStateException e) {
            System.out.println(e.getMessage().startsWith("Duplicate key"));
        }

        Map<String, String> joined = people.stream()
                .collect(Collectors.toMap(Person::city, Person::name, (a, b) -> a + "+" + b, TreeMap::new));
        System.out.println(joined);

        Map<String, Integer> oldest = people.stream()
                .collect(Collectors.toMap(Person::city, Person::age, Math::max, TreeMap::new));
        System.out.println(oldest);
    }
}
```
```output
{Ada=36, Bo=25, Cy=41, Dani=28, Ed=27}
true
{London=Ada+Cy, Oslo=Bo+Ed, Paris=Dani}
{London=41, Oslo=27, Paris=28}
```
> Without a merge function, toMap throws IllegalStateException the moment two elements produce the same key; the message names the key and both values. The third argument decides what to do with a clash: keep the first, concatenate, or take the maximum. The fourth chooses the map type. Also remember that toMap throws a NullPointerException if a value is null.

### Flattening nested data

```java title="flatMap on nested collections"
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class Main {
    record Order(String customer, List<String> items) {}

    public static void main(String[] args) {
        List<Order> orders = List.of(
                new Order("Ada", List.of("pen", "ink")),
                new Order("Bo", List.of("pen")),
                new Order("Ada", List.of("paper", "pen")));

        System.out.println(orders.stream().flatMap(o -> o.items().stream()).distinct().sorted().toList());

        Map<String, Long> itemCount = orders.stream()
                .flatMap(o -> o.items().stream())
                .collect(Collectors.groupingBy(item -> item, TreeMap::new, Collectors.counting()));
        System.out.println(itemCount);

        Map<String, Integer> itemsPerCustomer = orders.stream()
                .collect(Collectors.groupingBy(Order::customer, TreeMap::new,
                        Collectors.summingInt(o -> o.items().size())));
        System.out.println(itemsPerCustomer);
    }
}
```
```output
[ink, paper, pen]
{ink=1, paper=1, pen=3}
{Ada=4, Bo=1}
```
> flatMap turns the stream of orders into one stream of all items, which is exactly what a word-count or frequency table needs. The last pipeline shows that you can also aggregate per group without flattening.

### reduce

```java title="Reducing to a single value"
import java.util.List;
import java.util.Optional;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = List.of(1, 2, 3, 4, 5);

        int sum = numbers.stream().reduce(0, Integer::sum);
        int product = numbers.stream().reduce(1, (a, b) -> a * b);
        Optional<Integer> max = numbers.stream().reduce(Integer::max);
        String sentence = List.of("streams", "are", "fun").stream().reduce("", (a, b) -> a.isEmpty() ? b : a + " " + b);

        System.out.println(sum);
        System.out.println(product);
        System.out.println(max.get());
        System.out.println(sentence);
    }
}
```
```output
15
120
5
streams are fun
```
> The identity is the neutral starting value: 0 for addition, 1 for multiplication. The function must be associative, so the stream can combine partial results in any grouping, which is what makes parallel reduction possible. For text, String.join or Collectors.joining is clearer than reduce.

### Two results in one pass with teeing

```java title="Collectors.teeing"
import java.util.List;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = List.of(2, 4, 6, 8);

        double average = numbers.stream().collect(Collectors.teeing(
                Collectors.summingInt(n -> n),
                Collectors.counting(),
                (sum, count) -> (double) sum / count));
        System.out.println(average);

        record MinMax(int min, int max) {}
        MinMax range = numbers.stream().collect(Collectors.teeing(
                Collectors.minBy(Integer::compare),
                Collectors.maxBy(Integer::compare),
                (min, max) -> new MinMax(min.get(), max.get())));
        System.out.println(range);
    }
}
```
```output
5.0
MinMax[min=2, max=8]
```
> teeing sends every element to two collectors and combines their results with a function, so one traversal answers two questions. It is the answer to "I need both the count and the sum, but a stream can be consumed only once".

### A gotcha with println and collect

```java title="Assign the collected result before printing"
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<String> words = List.of("kiwi", "fig", "plum", "pear", "date");

        // System.out.println(words.stream().collect(Collectors.groupingBy(String::length, TreeMap::new, Collectors.toList())));
        // may fail to compile with "inference variable R has incompatible bounds"

        Map<Integer, List<String>> byLength = words.stream()
                .collect(Collectors.groupingBy(String::length, TreeMap::new, Collectors.toList()));
        System.out.println(byLength);
    }
}
```
```output
{3=[fig], 4=[kiwi, plum, pear, date]}
```
> When a generic collect call is passed straight into an overloaded method such as println, the compiler may be unable to infer the result type. Give the result a typed variable and the problem disappears. The commented line is deliberately left out of the program.

### Gatherers

```java title="Windows and running totals with Gatherers"
import java.util.stream.Gatherers;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        System.out.println(Stream.of(1, 2, 3, 4, 5, 6, 7).gather(Gatherers.windowFixed(3)).toList());
        System.out.println(Stream.of(1, 2, 3, 4).gather(Gatherers.windowSliding(2)).toList());
        System.out.println(Stream.of(1, 2, 3, 4).gather(Gatherers.scan(() -> 0, Integer::sum)).toList());
    }
}
```
```output
[[1, 2, 3], [4, 5, 6], [7]]
[[1, 2], [2, 3], [3, 4]]
[1, 3, 6, 10]
```
> windowFixed groups the elements into consecutive batches (the last may be smaller). windowSliding gives overlapping windows, handy for moving averages. scan emits every intermediate result of a running fold, here the running sum. Before Java 24 these needed a loop or a custom collector. Gatherers are part of the standard API in Java 25; Java 22 and 23 had them only as a preview feature.

### Parallel streams

```java title="Parallel streams keep encounter order, with a catch"
import java.util.stream.IntStream;

public class Main {
    public static void main(String[] args) {
        System.out.println(IntStream.rangeClosed(1, 8).boxed().parallel().map(n -> n * n).toList());

        long evens = IntStream.rangeClosed(1, 1_000_000).parallel().filter(n -> n % 2 == 0).count();
        System.out.println(evens);
    }
}
```
```output
[1, 4, 9, 16, 25, 36, 49, 64]
500000
```
> parallel() splits the work across the threads of the common ForkJoinPool, and toList still returns the elements in encounter order. The results are the same as sequentially; only the speed (and the order of any side effects) differs. Use parallel only for large, CPU-bound, stateless and side-effect-free work, and measure first. A parallel stream used for blocking I/O can starve the common pool, which other code shares.

## Common mistakes and gotchas

**`toMap` with duplicate keys.** `IllegalStateException: Duplicate key ...`. Supply a merge function, or use `groupingBy` if several values per key are legitimate.

**`toMap` with null values.** `NullPointerException`. `HashMap.merge` underlies it and rejects null.

**Assuming `groupingBy` returns a sorted or ordered map.** It returns a `HashMap` unless you pass a map factory.

**Using `groupingBy` when you need two groups.** `partitioningBy` is clearer and always has both keys.

**Forgetting the downstream collector.** `groupingBy(f)` gives lists, and you may have wanted counts.

**Assuming `counting()` returns `int`.** It returns a `Long`; `summingInt` returns an `Integer`; `averagingInt` returns a `Double`.

**`reduce` with a non-associative function or a non-neutral identity.** Subtraction, or an identity of `5` for a sum, gives wrong results, and different ones in parallel.

**Mutating shared state inside a parallel stream.** Lost updates and `ConcurrentModificationException`. Use collectors, or thread-safe accumulators if you must.

**Using `parallel()` for small data or I/O.** The splitting overhead can dominate, and blocking tasks occupy the shared common pool.

**Collecting into an `ArrayList` and then calling `.stream()` again just to count.** Use `Collectors.counting()` or `teeing` in the first pass.

**Writing a long chain of nested collectors that nobody can read.** Split it into steps, name the intermediate results, or use a loop.

**Passing a generic `collect` straight to `println`.** It can fail type inference; assign it to a variable first.

**Trying `Gatherers` with Java 21.** They are final only from Java 24 (preview in 22 and 23).

## Under the hood

**Anatomy of a `Collector`.** A collector is built from four functions (plus a set of characteristics):

```text
supplier()     : () -> A          create an empty mutable container
accumulator()  : (A, T) -> void   add one element to the container
combiner()     : (A, A) -> A      merge two containers (parallel)
finisher()     : A -> R           turn the container into the final result
```

For `toList()` the container is an `ArrayList`, the accumulator is `add`, and the combiner is `addAll`. This is a **mutable reduction**: instead of creating a new value for every element (as `reduce` does), it updates one container, which is why `collect` is efficient for building collections and strings.

**`groupingBy` internally.** It creates a map; for each element it calls the classifier to get a key, uses `computeIfAbsent` to get that key's downstream container (made by the downstream collector's supplier), and calls the downstream accumulator. The finisher then applies the downstream finishers to every value.

**`partitioningBy`** uses a special two-slot structure, not a `HashMap`, which is why it always contains both keys.

**Parallel execution.** A parallel stream splits the source with its `Spliterator`, processes the parts in the common `ForkJoinPool` using the **fork/join** framework, and merges partial results with the combiner (or for `reduce`, the associative function). This is why combiners and reductions must be associative, and why a shared `ArrayList` mutated in `forEach` breaks. `forEachOrdered` and encounter-ordered collectors preserve order, at a cost.

**When parallel pays off.** Roughly: many elements (tens of thousands or more), cheap splitting (arrays, `ArrayList`, ranges, not `LinkedList`), CPU-bound per-element work, and idle cores. Otherwise sequential is as fast or faster.

**Gatherers.** A `Gatherer` has an optional *initializer* (per-stream state), an *integrator* (receives each element and the state, and can push zero or more outputs downstream, or stop), an optional *combiner* for parallel runs and an optional *finisher* that can emit remaining elements at the end (this is how the last, smaller window of `windowFixed` appears). Unlike a collector, which ends a pipeline, a gatherer is an **intermediate** operation, so more operations can follow it. Gatherers can be stateful and can short-circuit, which the fixed intermediate operations could not express.

## Best practices

* Pick the **narrowest** collector or terminal operation: `toList()`, `count()`, `joining`, `groupingBy` with a downstream collector.
* Always decide the **map type** when order matters (`TreeMap::new`, `LinkedHashMap::new`).
* Give `toMap` a **merge function** unless duplicate keys are a bug you want to hear about.
* Use `partitioningBy` for yes/no splits and `groupingBy` for many categories.
* Compute several statistics in one pass with `teeing` or `summarizingInt`.
* Keep collector chains readable: extract a variable or a helper method when they nest more than two levels.
* Prefer collectors to mutating external collections in `forEach`.
* Keep functions pure and associative so the code is safe if someone later makes it parallel.
* Add `parallel()` only after a measurement, and never for blocking I/O.
* Use a Gatherer from the JDK (`windowFixed`, `windowSliding`, `scan`) before writing your own; write your own only when no combination of existing operations fits.

## Practice

**Exercise 1.** Given the list `["apple", "avocado", "banana", "blueberry", "cherry"]`, build a `TreeMap<Character, List<String>>` that groups the words by first letter. Print it.

:::hint
`Collectors.groupingBy(word -> word.charAt(0), TreeMap::new, Collectors.toList())`.
:::

:::solution
```java
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<String> words = List.of("apple", "avocado", "banana", "blueberry", "cherry");

        Map<Character, List<String>> byLetter = words.stream()
                .collect(Collectors.groupingBy(word -> word.charAt(0), TreeMap::new, Collectors.toList()));

        System.out.println(byLetter);
    }
}
```
```output
{a=[apple, avocado], b=[banana, blueberry], c=[cherry]}
```
The lambda returns a `char`, which is boxed to `Character` and used as the key.
:::

**Exercise 2.** Count the words by length for `["to", "be", "or", "not", "to", "be"]` and print the map sorted by length.

:::solution
```java
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<String> words = List.of("to", "be", "or", "not", "to", "be");

        Map<Integer, Long> byLength = words.stream()
                .collect(Collectors.groupingBy(String::length, TreeMap::new, Collectors.counting()));

        System.out.println(byLength);
    }
}
```
```output
{2=5, 3=1}
```
Five of the six words have two letters, and only `not` has three.
:::

**Exercise 3.** This code throws an exception. Find out why and fix it so that it counts the occurrences and prints `{a=2, b=1}`. Use a `TreeMap` so the order is fixed.

```java throws
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<String> keys = List.of("a", "b", "a");
        Map<String, Integer> map = keys.stream()
                .collect(Collectors.toMap(k -> k, k -> 1));
        System.out.println(map);
    }
}
```

:::hint
The key `a` occurs twice. Count the occurrences: either merge with `Integer::sum` or use `groupingBy` with `counting`.
:::

:::solution
```java
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class Main {
    public static void main(String[] args) {
        List<String> keys = List.of("a", "b", "a");
        Map<String, Integer> map = keys.stream()
                .collect(Collectors.toMap(k -> k, k -> 1, Integer::sum, TreeMap::new));
        System.out.println(map);
    }
}
```
```output
{a=2, b=1}
```
The key `a` occurs twice, so without a merge function `toMap` throws `IllegalStateException`. The merge function `Integer::sum` adds the ones, which turns the map into a counter.
:::

**Exercise 4.** Using `teeing`, compute in one pass the **sum** and the **count** of the even numbers in `1..10` and print `sum=30 count=5`.

:::solution
```java
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class Main {
    public static void main(String[] args) {
        String result = IntStream.rangeClosed(1, 10).boxed()
                .filter(n -> n % 2 == 0)
                .collect(Collectors.teeing(
                        Collectors.summingInt(n -> n),
                        Collectors.counting(),
                        (sum, count) -> "sum=" + sum + " count=" + count));
        System.out.println(result);
    }
}
```
```output
sum=30 count=5
```
:::

**Exercise 5.** Using a Gatherer, print the moving sums of every 3 neighbouring numbers of `[1, 2, 3, 4, 5]`, giving `[6, 9, 12]`.

:::hint
`windowSliding(3)` gives lists. Then `map` each list to its sum with `mapToInt(Integer::intValue).sum()`.
:::

:::solution
```java
import java.util.stream.Gatherers;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        System.out.println(Stream.of(1, 2, 3, 4, 5)
                .gather(Gatherers.windowSliding(3))
                .map(window -> window.stream().mapToInt(Integer::intValue).sum())
                .toList());
    }
}
```
```output
[6, 9, 12]
```
:::

**Mini-challenge: sales report.** For these sales (region, product, amount): `("North","pen",10)`, `("South","pen",20)`, `("North","ink",5)`, `("South","ink",15)`, `("North","pen",30)`, print for each region (sorted) the total amount, and then print the product with the highest overall total.

:::hint
Group by region with `summingInt`, in a `TreeMap`. For the best product, group by product with `summingInt`, then `max(Map.Entry.comparingByValue())` over `entrySet().stream()`.
:::

:::solution
```java
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class Main {
    record Sale(String region, String product, int amount) {}

    public static void main(String[] args) {
        List<Sale> sales = List.of(
                new Sale("North", "pen", 10), new Sale("South", "pen", 20),
                new Sale("North", "ink", 5), new Sale("South", "ink", 15),
                new Sale("North", "pen", 30));

        Map<String, Integer> byRegion = sales.stream()
                .collect(Collectors.groupingBy(Sale::region, TreeMap::new, Collectors.summingInt(Sale::amount)));
        byRegion.forEach((region, total) -> System.out.println(region + ": " + total));

        Map<String, Integer> byProduct = sales.stream()
                .collect(Collectors.groupingBy(Sale::product, TreeMap::new, Collectors.summingInt(Sale::amount)));
        String best = byProduct.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse("none");
        System.out.println("best product: " + best);
    }
}
```
```output
North: 45
South: 35
best product: pen
```
North sells 10 + 5 + 30 = 45 and South 20 + 15 = 35. The pen totals 60 and the ink 20. The intermediate maps are assigned to typed variables, which also keeps type inference simple.
:::

## Quick quiz

**1.** What does `Collectors.groupingBy(f)` return, and how do you change what is stored per group?

:::answer
A `Map<K, List<T>>` (a `HashMap` by default). Pass a downstream collector as the second argument, for example `Collectors.counting()`, `mapping(...)` or `summingInt(...)`, to change what each group holds.
:::

**2.** How does `partitioningBy` differ from `groupingBy` with a boolean?

:::answer
`partitioningBy` always has both the `false` and the `true` key (an empty list or zero when nothing matches), while a grouping contains only the keys that occurred.
:::

**3.** What happens when `toMap` meets two elements with the same key?

:::answer
Without a merge function it throws an `IllegalStateException` ("Duplicate key ..."). With the three-argument overload the merge function combines the two values.
:::

**4.** Why must the function passed to `reduce` be associative?

:::answer
So that partial results can be combined in any grouping, which is what a parallel stream does. A non-associative function (such as subtraction) gives different results depending on how the work is split.
:::

**5.** When is a parallel stream a good idea?

:::answer
For large amounts of data with CPU-heavy, independent, side-effect-free work and a source that splits well (arrays, `ArrayList`, ranges), after measuring. It is a poor choice for small data, blocking I/O, or code that mutates shared state.
:::

## Interview corner

* Group a list of employees by department and compute the average salary. (Extremely common, mid.) *`groupingBy` with `averagingDouble`, `TreeMap` for order.*
* `groupingBy` versus `partitioningBy`. *Many keys versus exactly two; both keys always present.*
* Convert a `List<Person>` to a `Map<id, Person>`. What if ids repeat? (Very common.) *`toMap`, merge function, `IllegalStateException`.*
* `map` versus `flatMap`, with an example on nested lists. *Flatten.*
* `reduce` versus `collect`. *Immutable versus mutable reduction; `collect` for containers and strings.*
* What does `Collectors.teeing` do? *Two collectors, one pass, merge.*
* Find the second highest number, or the most frequent word, using streams. *`sorted`, `skip`; `groupingBy` plus `counting`, `max` over entries.*
* What are the risks of parallel streams? (Senior.) *Shared common pool, ordering, non-associative operations, shared mutable state, overhead, blocking I/O.*
* What is a `Gatherer`? (Newer.) *Custom intermediate operation, final in Java 24, `windowFixed`, `windowSliding`, `scan`.*
* How do you collect to an unmodifiable list or map? *`toList()`, `Collectors.toUnmodifiableList()`, `toUnmodifiableMap`.*

## Summary

* `collect` folds a stream into a container using a **collector**; `Collectors` offers `toList`, `toSet`, `toCollection`, `toMap`, `joining`, `counting`, `summingInt`, `averagingInt`, `summarizingInt`, `minBy`/`maxBy`, `groupingBy`, `partitioningBy`, `mapping`, `filtering`, `flatMapping` and `teeing`.
* `groupingBy` takes a **downstream collector** and an optional **map factory**; `partitioningBy` always has two keys.
* `toMap` fails on duplicate keys unless you pass a merge function, and rejects null values.
* `flatMap` flattens nested collections; `reduce` combines elements with an associative function.
* **Gatherers** (final in Java 24) add custom intermediate operations such as windows and running folds.
* Parallel streams are for large, CPU-bound, stateless work and need measurement.
* Assign a generic `collect` result to a typed variable before printing it.

Next: [Optional](lesson:optional).

## References

* [Java SE 25 API: `Collectors`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Collectors.html)
* [Java SE 25 API: `Collector`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Collector.html) and [package summary, "Reduction" and "Parallelism"](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/package-summary.html)
* [Java SE 25 API: `Gatherers`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Gatherers.html)
* [JEP 485: Stream Gatherers](https://openjdk.org/jeps/485)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 45 to 48 (book)
