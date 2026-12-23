---
title: Streams - Pipelines and Basic Operations
description: Process data declaratively with the Stream API, build pipelines from a source, intermediate operations and a terminal operation, understand laziness and short-circuiting, and use primitive streams.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 32
---

## Why this matters

A large share of everyday code is "take a collection, keep some items, transform them, and summarise the result". With loops, the *how* (indexes, temporary lists, mutable accumulators) buries the *what*. The **Stream API** lets you write the what: `names.stream().filter(...).map(...).toList()`. It reads like a description of the task, composes from small parts, and can switch to parallel execution when it matters. Streams dominate modern Java code and interviews ("what is the difference between `map` and `flatMap`?", "when does a stream actually run?"), so you need both the syntax and the model behind it.

## Prerequisites

* [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces): every stream operation takes a lambda or a method reference.
* [The Collections Framework and Lists](lesson:collections-framework-and-lists): streams usually start from collections.
* [Sorting with Comparable and Comparator](lesson:sorting-comparable-and-comparator): `sorted`, `min` and `max` use comparators.
* [Generics](lesson:generics): `Stream<T>` is generic, and type inference matters.

## Concept: What a stream is

A **stream** is a sequence of elements that supports aggregate operations. It is **not a data structure**: it does not store elements, it does not change its source, and it can be consumed only **once**. Think of it as a conveyor belt: elements flow from a **source** through a chain of operations to a final result.

```text
source            intermediate operations              terminal operation
names.stream() -> filter(...) -> map(...) -> sorted() -> toList()
   (a Collection)      (each returns a new Stream)          (produces the result)
```

A **pipeline** has three parts:

1. A **source**: a collection (`list.stream()`), an array (`Arrays.stream(array)`), values (`Stream.of(1, 2, 3)`), a range (`IntStream.range(0, 10)`), a generator (`Stream.iterate`, `Stream.generate`), a file's lines (`Files.lines(path)`), a string's characters (`"text".chars()`).
2. Zero or more **intermediate operations**, each returning another stream: `filter`, `map`, `flatMap`, `distinct`, `sorted`, `limit`, `skip`, `peek`, `takeWhile`, `dropWhile`.
3. Exactly one **terminal operation**, which starts the work and produces a result or a side effect: `toList`, `collect`, `forEach`, `count`, `sum`, `min`, `max`, `reduce`, `findFirst`, `anyMatch`, and others.

## Concept: Laziness

Intermediate operations are **lazy**: calling `filter` or `map` does nothing yet, it only adds a stage to the pipeline. The work starts when the terminal operation runs, and then the elements are pushed through the *whole* pipeline **one at a time**, not stage by stage. That has two consequences:

* A pipeline with no terminal operation does nothing at all.
* **Short-circuiting** operations (`limit`, `findFirst`, `anyMatch`, `takeWhile`) can stop early, so even an infinite source (`Stream.iterate(1, x -> x + 1)`) can be used.

## Concept: Stateless and stateful operations

`filter`, `map` and `peek` look at each element on its own (**stateless**). `sorted` and `distinct` must see other elements (**stateful**): `sorted` has to see the whole input before it can emit the first element, so it holds back the flow. Remember this when you put a `limit` after a `sorted`.

## Concept: Primitive streams

`Stream<Integer>` boxes every number. For numbers use `IntStream`, `LongStream` and `DoubleStream`, which have `sum()`, `average()`, `min()`, `max()`, `range`, `rangeClosed` and `summaryStatistics()`. Convert with `mapToInt`, `mapToObj`, `boxed()` and `asDoubleStream()`.

## Code examples

### A first pipeline

```java title="Filter, map, collect"
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> names = List.of("Ada", "Bo", "Cy", "Dani", "Ed");

        List<String> result = names.stream()
                .filter(name -> name.length() > 2)
                .map(String::toUpperCase)
                .toList();

        System.out.println(result);
        System.out.println(names);
    }
}
```
```output
[ADA, DANI]
[Ada, Bo, Cy, Dani, Ed]
```
> Read it top to bottom: take the names, keep those longer than two letters, make them upper case, collect them into a list. The source list is unchanged: a stream never modifies its source. Streams usually appear one operation per line, which makes the pipeline easy to scan.

### Ways to create a stream

```java title="Sources"
import java.util.Arrays;
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        System.out.println(List.of("a", "b").stream().count());
        System.out.println(Stream.of(1, 2, 3).toList());
        System.out.println(Arrays.stream(new int[] {3, 4}).boxed().toList());
        System.out.println(IntStream.range(0, 3).boxed().toList());
        System.out.println(IntStream.rangeClosed(1, 3).boxed().toList());
        System.out.println(Stream.iterate(1, x -> x * 2).limit(6).toList());
        System.out.println(Stream.iterate(1, x -> x < 50, x -> x * 3).toList());
        System.out.println("hello".chars().filter(c -> c == 'l').count());
        System.out.println(Stream.generate(() -> "x").limit(3).toList());
    }
}
```
```output
2
[1, 2, 3]
[3, 4]
[0, 1, 2]
[1, 2, 3]
[1, 2, 4, 8, 16, 32]
[1, 3, 9, 27]
2
[x, x, x]
```
> range excludes its end and rangeClosed includes it. iterate and generate make infinite streams, so they need a limit (or, for the three-argument iterate, a stop condition, like a for loop: seed, hasNext, next). chars() gives an IntStream of the characters' numeric codes.

### Intermediate operations

```java title="A tour of intermediate operations"
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        System.out.println(Stream.of(3, 1, 2, 3, 1).distinct().toList());
        System.out.println(Stream.of(3, 1, 2).sorted().toList());
        System.out.println(Stream.of(3, 1, 2).sorted(Comparator.reverseOrder()).toList());
        System.out.println(Stream.of(1, 2, 3, 4, 5).skip(1).limit(3).toList());
        System.out.println(Stream.of(1, 2, 3, 4, 5, 1).takeWhile(n -> n < 4).toList());
        System.out.println(Stream.of(1, 2, 3, 4, 5, 1).dropWhile(n -> n < 4).toList());
        System.out.println(Stream.of("a", "bb", "ccc").map(String::length).toList());
        System.out.println(Stream.of(List.of(1, 2), List.of(3), List.<Integer>of()).flatMap(List::stream).toList());
    }
}
```
```output
[3, 1, 2]
[1, 2, 3]
[3, 2, 1]
[2, 3, 4]
[1, 2, 3]
[4, 5, 1]
[1, 2, 3]
[1, 2, 3]
```
> map turns each element into exactly one new element. flatMap turns each element into a stream of zero or more elements and joins them into one stream: here it flattens a list of lists. takeWhile stops at the first element that fails the test, whereas filter would keep checking to the end (the trailing 1 shows the difference). dropWhile is the mirror image.

### Laziness: one element at a time

```java title="The pipeline runs only at the terminal operation"
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        Stream<String> pipeline = Stream.of("a", "b", "c")
                .filter(s -> {
                    System.out.println("filter " + s);
                    return true;
                })
                .map(s -> {
                    System.out.println("map " + s);
                    return s.toUpperCase();
                });

        System.out.println("pipeline built, nothing has run yet");

        String first = pipeline.findFirst().orElse("none");
        System.out.println("result: " + first);
    }
}
```
```output
pipeline built, nothing has run yet
filter a
map a
result: A
```
> Building the pipeline printed nothing. findFirst started the flow, and as soon as the first element reached the end, the stream stopped: b and c were never examined. Each element goes through all the stages before the next one starts (filter a, map a), instead of filtering everything first. This is why streams can handle huge or infinite sources, and why lambdas with side effects such as printing behave in surprising orders.

### Terminal operations

```java title="Producing results"
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = List.of(4, 8, 15, 16, 23, 42);

        System.out.println(numbers.stream().count());
        System.out.println(numbers.stream().reduce(0, Integer::sum));
        System.out.println(numbers.stream().reduce(Integer::max));
        System.out.println(numbers.stream().min(Comparator.naturalOrder()).get());
        System.out.println(numbers.stream().filter(n -> n > 20).findFirst());
        System.out.println(numbers.stream().filter(n -> n > 100).findFirst());

        System.out.println(numbers.stream().anyMatch(n -> n % 2 == 1));
        System.out.println(numbers.stream().allMatch(n -> n > 0));
        System.out.println(numbers.stream().noneMatch(n -> n > 50));

        System.out.println(Stream.<String>empty().allMatch(s -> false));
        System.out.println(Stream.<String>empty().anyMatch(s -> true));

        Optional<Integer> missing = numbers.stream().filter(n -> n < 0).findAny();
        System.out.println(missing.isPresent());
    }
}
```
```output
6
108
Optional[42]
4
Optional[23]
Optional.empty
true
true
true
true
false
false
```
> Operations that might have no answer (an empty stream has no maximum and no first element) return an Optional instead of null; the next lesson covers it fully. reduce combines elements with an associative function: with an identity value it always returns a result, without one it returns an Optional. On an empty stream allMatch is true (nothing violates the rule) and anyMatch is false; this vacuous truth surprises many people.

### IntStream and friends in action

```java title="IntStream and friends"
import java.util.stream.IntStream;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        System.out.println(IntStream.rangeClosed(1, 5).sum());
        System.out.println(IntStream.range(0, 5).average().getAsDouble());
        System.out.println(IntStream.of().max().isPresent());
        System.out.println(IntStream.of(3, 9, 4).summaryStatistics());

        int total = Stream.of("a", "bb", "ccc").mapToInt(String::length).sum();
        System.out.println(total);

        System.out.println(IntStream.rangeClosed(1, 4).mapToObj(Integer::toString).toList());
    }
}
```
```output
15
2.0
false
IntSummaryStatistics{count=3, sum=16, min=3, average=5.333333, max=9}
6
[1, 2, 3, 4]
```
> sum on an IntStream has no boxing and returns a plain int. average returns an OptionalDouble because an empty stream has no average. summaryStatistics gives count, sum, min, max and average in a single pass. mapToInt converts an object stream to numbers, and mapToObj converts back.

### A stream can be used only once

```java title="Reuse fails"
import java.util.List;
import java.util.function.Supplier;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        Stream<Integer> stream = Stream.of(1, 2, 3);
        System.out.println(stream.count());
        try {
            System.out.println(stream.count());
        } catch (IllegalStateException e) {
            System.out.println(e.getMessage());
        }

        List<Integer> data = List.of(1, 2, 3);
        Supplier<Stream<Integer>> fresh = data::stream;           // a new stream each time
        System.out.println(fresh.get().count() + " " + fresh.get().mapToInt(Integer::intValue).sum());
    }
}
```
```output
3
stream has already been operated upon or closed
3 6
```
> After a terminal operation the stream is spent. If you need to traverse the data again, create a new stream from the source.

### Results that are lists

```java title="toList() versus Collectors.toList()"
import java.util.stream.Collectors;
import java.util.stream.Stream;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> immutable = Stream.of(1, 2).toList();
        try {
            immutable.add(3);
        } catch (UnsupportedOperationException e) {
            System.out.println("toList() returns an unmodifiable list");
        }

        List<Integer> modifiable = Stream.of(1, 2).collect(Collectors.toList());
        modifiable.add(3);
        System.out.println(modifiable);
    }
}
```
```output
toList() returns an unmodifiable list
[1, 2, 3]
```
> Stream.toList() (Java 16) is the shortest way and gives an unmodifiable list that tolerates null elements. Collectors.toList() gives an ArrayList in practice, but the specification promises nothing about mutability. When you need a list you will change, say so explicitly with collect(Collectors.toCollection(ArrayList::new)) or wrap the result in new ArrayList<>(...).

### The same task as a loop and as a stream

```java title="Sum of the squares of the odd numbers"
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = List.of(1, 2, 3, 4, 5, 6, 7, 8, 9);

        int loopTotal = 0;
        for (int n : numbers) {
            if (n % 2 != 0) {
                loopTotal += n * n;
            }
        }
        System.out.println(loopTotal);

        int streamTotal = numbers.stream()
                .filter(n -> n % 2 != 0)
                .mapToInt(n -> n * n)
                .sum();
        System.out.println(streamTotal);
    }
}
```
```output
165
165
```
> The loop says how: keep a running total, test each number, add. The stream says what: the odd numbers, squared, summed. Neither is always better. For simple loops with early exits or index arithmetic a loop may be clearer; for filter, transform and summarise tasks, a stream usually is.

### Side effects: collect, do not append

```java title="Do not mutate outside state from a stream"
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        List<Integer> squares = new ArrayList<>();
        Stream.of(1, 2, 3).forEach(n -> squares.add(n * n));      // works sequentially, but is fragile
        System.out.println(squares);

        List<Integer> better = Stream.of(1, 2, 3).map(n -> n * n).toList();
        System.out.println(better);
    }
}
```
```output
[1, 4, 9]
[1, 4, 9]
```
> Appending to an outside list from forEach works in a sequential stream, but it is wrong in a parallel stream (concurrent modification of an ArrayList) and obscures the intent. Let the terminal operation produce the result: map and toList say the same thing safely.

## Common mistakes and gotchas

**Forgetting the terminal operation.** `list.stream().filter(...).map(...);` compiles and does nothing.

**Reusing a stream.** `IllegalStateException: stream has already been operated upon or closed`. Create a new stream per traversal.

**Modifying the source during the pipeline.** Adding to or removing from the list being streamed gives `ConcurrentModificationException` or undefined behaviour.

**Side effects in `map`/`filter`/`peek`.** Printing, counting or adding to outside collections depends on evaluation order, laziness and parallelism. Use `peek` only for debugging.

**Expecting stage-by-stage execution.** Elements flow one at a time through all stages, so log output interleaves.

**`sorted()` before `limit()` on a huge stream.** `sorted` must read everything first. If you only need the top few, a `PriorityQueue` is cheaper.

**Boxing overhead.** `Stream<Integer>` with arithmetic allocates; use `mapToInt` and `IntStream` for numeric work.

**Using `get()` on an `Optional` without checking.** `NoSuchElementException`. Use `orElse`, `orElseThrow` or `ifPresent`.

**Using `forEach` where a better terminal operation exists.** If you build a result in `forEach`, you want `collect`, `toList`, `reduce` or `sum`.

**Assuming `Stream.toList()` is mutable**, or that `Collectors.toList()` is.

**Infinite streams without a limit.** `Stream.iterate(1, x -> x + 1).forEach(...)` never ends; add `limit`, `takeWhile`, or a short-circuiting terminal operation.

**Making every loop a stream.** A stream with nested lambdas, `flatMap` and multiple collectors can be harder to read than a loop. Keep pipelines short; name the steps with helper methods.

**Checked exceptions in lambdas.** Streams of I/O operations need wrapping (see the lambda lesson).

**Parallel streams by default.** `parallel()` helps only for large, CPU-bound, stateless work; it can make small or I/O-bound jobs slower and breaks code with side effects.

## Under the hood

**A pipeline is a linked list of stages.** Each intermediate call creates a new `ReferencePipeline` stage that remembers its upstream stage and its operation. Nothing runs until the terminal operation. Then the terminal operation wraps the stages into a chain of **sinks** (each stage's "what to do with one element, then pass it on") and starts pushing elements from the source through the chain.

```text
source ──push──> [filter sink] ──> [map sink] ──> [terminal sink]
element a:  filter a, map a, collect a         then element b ...
```

This **single-pass fusion** is why the earlier laziness example printed `filter a` then `map a` and why no intermediate lists are created.

**Spliterators.** The source supplies a `Spliterator`, an iterator that can also **split** off part of its data. A sequential stream calls `tryAdvance`/`forEachRemaining`; a parallel stream splits the source and processes the pieces in the common `ForkJoinPool`. An `ArrayList` or an array splits well; a `LinkedList` or an `Iterator`-based source does not.

**Short-circuiting.** The sink chain can signal "cancellation requested" after each element (`limit` has taken enough, `findFirst` found one), and the driver loop stops asking for more.

**Stateful operations are barriers.** `sorted` collects all elements into a buffer and only emits them when the upstream is exhausted. In a parallel stream `distinct` and `sorted` also need extra coordination.

**Characteristics.** Streams carry flags such as `SIZED`, `ORDERED`, `DISTINCT` and `SORTED`. Operations use them to skip work: `count()` on a `SIZED` stream without filters can return the size without traversing, and `sorted()` on an already `SORTED` stream is free.

**Ordering.** A stream from a `List` or an array is *ordered*, and operations such as `limit`, `findFirst` and `toList` respect the encounter order, even in parallel (at some cost). From a `HashSet` it is unordered in practice.

**Performance.** For simple operations on small collections a plain loop is usually a little faster. For typical application work the difference is irrelevant, and with primitive streams HotSpot can optimise the fused pipeline well. Measure (with JMH) before choosing a stream over a loop, or the reverse, for performance reasons.

**Streams are `AutoCloseable`.** Streams over files (`Files.lines`) hold an open file and should be used in try-with-resources.

## Best practices

* Think in **source, intermediate operations, terminal operation**, one operation per line.
* Keep each lambda **short, pure and side-effect free**.
* Prefer **method references** when they are clearer (`String::trim`, `Person::name`).
* Use **primitive streams** (`mapToInt`, `IntStream.range`) for numeric work.
* Finish with the most specific terminal operation: `toList`, `count`, `sum`, `anyMatch`, `findFirst`, rather than `forEach` plus mutation.
* Put **cheap filters before expensive operations**, and `limit` as early as it is correct.
* Use `peek` only to debug.
* Use `Stream.toList()` for read-only results.
* Do not reuse streams; do not modify the source.
* Use a loop when it is clearer, for example with index arithmetic, multiple accumulators or early `return`.
* Do not use `parallel()` without a measurement showing a gain.

## Practice

**Exercise 1.** Predict the output.

```java
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        System.out.println(Stream.of(5, 3, 8, 1, 9, 2)
                .filter(n -> n > 2)
                .map(n -> n * 10)
                .sorted()
                .limit(3)
                .toList());
    }
}
```

:::solution
It prints `[30, 50, 80]`. The filter keeps 5, 3, 8, 9; mapping gives 50, 30, 80, 90; sorting gives 30, 50, 80, 90; and `limit(3)` keeps the first three.

```java
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        System.out.println(Stream.of(5, 3, 8, 1, 9, 2)
                .filter(n -> n > 2)
                .map(n -> n * 10)
                .sorted()
                .limit(3)
                .toList());
    }
}
```
```output
[30, 50, 80]
```
:::

**Exercise 2.** From `["java", "is", "fun", "and", "fast"]`, build the text `JAVA, FAST`: the words longer than 3 letters, upper-cased, joined with a comma and a space.

:::hint
After `toList()`, use `String.join(", ", list)`. (The next lesson shows `Collectors.joining`.)
:::

:::solution
```java
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = List.of("java", "is", "fun", "and", "fast");

        List<String> selected = words.stream()
                .filter(word -> word.length() > 3)
                .map(String::toUpperCase)
                .toList();

        System.out.println(String.join(", ", selected));
    }
}
```
```output
JAVA, FAST
```
:::

**Exercise 3.** Predict the output, including the order of the lines.

```java
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        System.out.println(Stream.of(1, 2, 3, 4)
                .peek(n -> System.out.println("peek " + n))
                .filter(n -> n % 2 == 0)
                .findFirst());
    }
}
```

:::solution
It prints `peek 1`, `peek 2` and then `Optional[2]`. `findFirst` stops the pipeline as soon as 2 passes the filter, so 3 and 4 are never processed. The `peek` lines come before the result because the whole pipeline finishes before `println` prints its argument.

```java
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        System.out.println(Stream.of(1, 2, 3, 4)
                .peek(n -> System.out.println("peek " + n))
                .filter(n -> n % 2 == 0)
                .findFirst());
    }
}
```
```output
peek 1
peek 2
Optional[2]
```
:::

**Exercise 4.** Rewrite this loop as a stream pipeline that prints the same total.

```java
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = List.of("stream", "is", "a", "pipeline", "of", "operations");
        int total = 0;
        for (String word : words) {
            if (word.length() > 2) {
                total += word.length();
            }
        }
        System.out.println(total);
    }
}
```

:::solution
```java
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = List.of("stream", "is", "a", "pipeline", "of", "operations");
        int total = words.stream()
                .filter(word -> word.length() > 2)
                .mapToInt(String::length)
                .sum();
        System.out.println(total);
    }
}
```
```output
24
```
The words longer than two letters are `stream` (6), `pipeline` (8) and `operations` (10), which add up to 24. `mapToInt` switches to an `IntStream`, so there is no boxing and `sum()` is available.
:::

**Exercise 5.** This code throws an exception. Explain why and fix it so that it prints `3` and `6`.

```java throws
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        Stream<Integer> numbers = Stream.of(1, 2, 3);
        System.out.println(numbers.count());
        System.out.println(numbers.mapToInt(Integer::intValue).sum());
    }
}
```

:::solution
`count()` is a terminal operation, so the stream is used up and the second pipeline throws `IllegalStateException`. Keep the data in a collection and create a stream for each traversal.

```java
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = List.of(1, 2, 3);
        System.out.println(numbers.stream().count());
        System.out.println(numbers.stream().mapToInt(Integer::intValue).sum());
    }
}
```
```output
3
6
```
:::

**Mini-challenge: text statistics.** For the text `"the quick brown fox jumps over the lazy dog the end"`, use streams to print: the number of words, the number of distinct words, the first of the longest words, and the average word length with two decimals.

:::hint
`text.split(" ")` gives an array; `Arrays.stream` turns it into a stream. For the longest word use `max(Comparator.comparingInt(String::length))`: on ties it keeps the first. For the average use `mapToInt(String::length).average().orElse(0)` and `String.format(Locale.US, "%.2f", value)`.
:::

:::solution
```java
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

public class Main {
    public static void main(String[] args) {
        String text = "the quick brown fox jumps over the lazy dog the end";
        List<String> words = Arrays.stream(text.split(" ")).toList();

        System.out.println("words: " + words.size());
        System.out.println("distinct: " + words.stream().distinct().count());
        System.out.println("longest: " + words.stream()
                .max(Comparator.comparingInt(String::length))
                .orElse(""));
        double average = words.stream().mapToInt(String::length).average().orElse(0);
        System.out.println("average length: " + String.format(Locale.US, "%.2f", average));
    }
}
```
```output
words: 11
distinct: 9
longest: quick
average length: 3.73
```
There are 11 words in total and 9 different ones (`the` occurs three times). `quick`, `brown` and `jumps` all have five letters, and `max` returns the first of equal elements. The letters add up to 41, and 41 divided by 11 is about 3.73. Each statistic is its own short pipeline over the same list, which is why the data was stored in a list first and not in a stream.
:::

## Quick quiz

**1.** What are the three parts of a stream pipeline?

:::answer
A source (collection, array, range, generator), zero or more intermediate operations that each return a stream (`filter`, `map`, `sorted`, ...), and exactly one terminal operation that produces a result or side effect (`toList`, `count`, `forEach`, ...).
:::

**2.** What does it mean that intermediate operations are lazy?

:::answer
Calling them only adds stages to the pipeline. Nothing is processed until a terminal operation runs, and then elements flow through all the stages one at a time. Without a terminal operation, nothing happens.
:::

**3.** What is the difference between `map` and `flatMap`?

:::answer
`map` replaces each element with exactly one other element. `flatMap` replaces each element with a stream of zero or more elements and flattens them all into one stream (for example, a stream of lists into a stream of their items).
:::

**4.** Why use `IntStream` instead of `Stream<Integer>` for arithmetic?

:::answer
`IntStream` avoids boxing every number into an `Integer` object, is faster and uses less memory, and has numeric terminal operations such as `sum`, `average`, `min`, `max` and `summaryStatistics`.
:::

**5.** What happens if you call a terminal operation twice on the same stream?

:::answer
The second call throws `IllegalStateException` ("stream has already been operated upon or closed"). Create a fresh stream from the source for each pipeline.
:::

## Interview corner

* What is a stream? How is it different from a collection? (Fresher to mid, extremely common.) *No storage, lazy, single-use, does not modify the source, internal iteration.*
* Intermediate versus terminal operations. Give examples. *Return a stream versus produce a result; laziness.*
* `map` versus `flatMap`. (Very common.) *One-to-one versus one-to-many and flatten.*
* When does a stream pipeline actually execute? *At the terminal operation, element by element.*
* What does `peek` do and when would you use it? *Debugging; not for side effects in production.*
* `findFirst` versus `findAny`; `anyMatch`, `allMatch`, `noneMatch` on empty streams. *Ordering in parallel; vacuous truth.*
* `Stream.toList()` versus `Collectors.toList()`. *Unmodifiable (Java 16) versus unspecified.*
* Why use `IntStream`? *Boxing.*
* Streams versus loops: pros and cons. (Mid.) *Readability, composability, parallelism, debugging, performance.*
* What are stateful operations? *`sorted`, `distinct`; barriers.*
* Can a stream be reused? *No.*
* How do parallel streams work? When would you avoid them? (Senior.) *Spliterators, fork-join common pool, overhead, ordering, side effects, blocking I/O.*

## Summary

* A **stream** is a lazy, single-use sequence of elements from a source, processed by a **pipeline**: intermediate operations (`filter`, `map`, `flatMap`, `sorted`, `distinct`, `limit`, `skip`, `takeWhile`, `dropWhile`, `peek`) and one terminal operation (`toList`, `collect`, `count`, `sum`, `reduce`, `min`, `max`, `findFirst`, `anyMatch`, `forEach`, ...).
* Nothing runs until the terminal operation, then each element flows through all the stages one at a time. Short-circuiting operations can stop early, even on infinite sources.
* Streams do not store data and never change their source; they cannot be reused.
* Use `IntStream`, `LongStream` and `DoubleStream` for numbers to avoid boxing.
* Keep lambdas pure; produce results with the terminal operation instead of mutating outside state.
* Operations that may have no answer return an `Optional`, covered in the lesson after next.

Next: [Streams: Collectors and Advanced Operations](lesson:streams-collectors-and-advanced-operations).

## References

* [Java SE 25 API: package `java.util.stream`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/package-summary.html) (the authoritative description of pipelines, laziness, side effects and reduction)
* [Java SE 25 API: `Stream`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Stream.html), [`IntStream`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/IntStream.html)
* [Oracle Java tutorial: Aggregate Operations](https://docs.oracle.com/javase/tutorial/collections/streams/index.html)
* [Java SE 25 API: `java.util.Spliterator`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Spliterator.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 45 to 48 (book)
