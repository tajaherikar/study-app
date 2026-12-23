---
title: Sorting with Comparable and Comparator
description: Define natural ordering with Comparable, write flexible orderings with Comparator and its combinators, avoid the classic comparator bugs, and understand stability, the sorting algorithms and binary search.
difficulty: INTERMEDIATE
estimatedTime: 80
order: 29
---

## Why this matters

Sorting is everywhere: leaderboards, search results, reports, "top 10" lists. Java sorts anything for you, but only if it knows **how to compare** two elements, and the way you tell it matters. A wrong comparator produces results that are silently out of order, or a `TreeSet` that quietly drops elements, or (rarely) an exception from the sort itself. Knowing the difference between `Comparable` and `Comparator`, how to chain comparisons, why stable sorting is useful and why `a - b` is a bug, covers a large share of the sorting questions in interviews and prevents real production mistakes.

## Prerequisites

* [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces): implementing `Comparable<T>`.
* [Generics](lesson:generics): `Comparable<T>` and `Comparator<T>` are generic interfaces.
* [The Collections Framework and Lists](lesson:collections-framework-and-lists): `List.sort`, `Collections.sort`.
* [Sets and Maps in Depth](lesson:sets-and-maps-in-depth): `TreeSet` and `TreeMap` order by comparison.
* [Records](lesson:records): used for the data in most examples.

## Concept: The comparison contract

Both interfaces boil down to one method that compares two objects and returns an `int`:

* **negative** if the first should come **before** the second,
* **zero** if they are considered equal for ordering purposes,
* **positive** if the first should come **after** the second.

The comparison must be a consistent **total order**: antisymmetric (`compare(a, b)` and `compare(b, a)` have opposite signs), transitive (`a < b` and `b < c` imply `a < c`), and consistent over time. Sorting algorithms assume this.

## Concept: Comparable: the natural order

A class implements `Comparable<T>` and defines `compareTo(T other)` to say what its **natural** ordering is. `String`, `Integer`, `LocalDate`, `BigDecimal` and enums already do (strings compare alphabetically by UTF-16 code units, enums by declaration order). Anything that implements `Comparable` can be sorted with `Collections.sort(list)`, used in a `TreeSet` or as a `TreeMap` key, and passed to methods bounded with `T extends Comparable<T>`.

Only one natural order exists per class, and you must own the class to define it. It should be **consistent with `equals`**: `a.compareTo(b) == 0` exactly when `a.equals(b)`. (`BigDecimal` is the famous exception, as you saw in the `Object` lesson.)

## Concept: Comparator: an ordering from the outside

A `Comparator<T>` is a separate object with `int compare(T a, T b)`. You can have as many as you like for one class (by name, by age, by date), you can write one for a class you did not write, and you can pass it to `list.sort(...)`, `Collections.sort(list, comparator)`, `new TreeSet<>(comparator)`, `new PriorityQueue<>(comparator)` and so on.

Writing a comparator by hand is verbose, so the `Comparator` interface provides **builders**:

| Builder | Meaning |
|---|---|
| `Comparator.comparing(keyExtractor)` | order by a key taken from each element (`Person::name`) |
| `Comparator.comparingInt(...)` / `comparingDouble` / `comparingLong` | the same, without boxing |
| `.thenComparing(...)` | tie-breaker when the first comparison says equal |
| `.reversed()` | the opposite order |
| `Comparator.naturalOrder()` / `reverseOrder()` | natural order for `Comparable` elements |
| `Comparator.nullsFirst(c)` / `nullsLast(c)` | wrap `c` so `null`s sort first or last |

`Person::name` is a **method reference**, a short way to write the function `p -> p.name()`; a **lambda** such as `(a, b) -> Integer.compare(a.age(), b.age())` is a short function written inline. Both are covered fully in the next level, and for now you can read `Person::name` as "the name of the person".

## Code examples

### Implementing natural ordering

```java title="Implementing Comparable"
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

record Version(int major, int minor) implements Comparable<Version> {
    @Override
    public int compareTo(Version other) {
        int byMajor = Integer.compare(major, other.major);
        if (byMajor != 0) {
            return byMajor;
        }
        return Integer.compare(minor, other.minor);
    }

    @Override
    public String toString() {
        return major + "." + minor;
    }
}

public class Main {
    public static void main(String[] args) {
        List<Version> versions = new ArrayList<>(List.of(
                new Version(2, 1), new Version(1, 10), new Version(2, 0), new Version(1, 2)));
        Collections.sort(versions);
        System.out.println(versions);
        System.out.println(Collections.max(versions));
        System.out.println(new Version(1, 2).compareTo(new Version(1, 10)));
    }
}
```
```output
[1.2, 1.10, 2.0, 2.1]
2.1
-1
```
> compareTo compares the most significant field first and falls through to the next only on a tie. Integer.compare returns -1, 0 or 1 without any overflow risk. Note that 1.10 sorts after 1.2 because the components are compared as numbers; comparing the text "1.10" with "1.2" would put it first.

### Comparator: different orders for one class

```java title="Comparators from outside"
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

record Person(String name, int age) { }

public class Main {
    public static void main(String[] args) {
        List<Person> people = new ArrayList<>(List.of(
                new Person("Bo", 30), new Person("Al", 25), new Person("Cy", 30), new Person("Di", 25)));

        people.sort(Comparator.comparingInt(Person::age));
        System.out.println(people.stream().map(Person::name).toList());

        people.sort(Comparator.comparingInt(Person::age).reversed().thenComparing(Person::name));
        System.out.println(people.stream().map(Person::name).toList());

        people.sort(Comparator.comparing(Person::name, Comparator.reverseOrder()));
        System.out.println(people.stream().map(Person::name).toList());
    }
}
```
```output
[Al, Di, Bo, Cy]
[Bo, Cy, Al, Di]
[Di, Cy, Bo, Al]
```
> The first sort is by age ascending; Al and Di tie, and because the sort is stable they keep their earlier relative order. The second reverses the age order and breaks ties by name. The third orders by name using an explicit reverse comparator for the key. (The stream().map(...).toList() part just extracts the names to print them; streams are a later lesson.)

### The same thing, the long way

```java title="Anonymous class, lambda, builder"
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = new ArrayList<>(List.of("pear", "fig", "banana", "kiwi"));

        words.sort(new Comparator<String>() {                         // Java 1.2 style
            @Override
            public int compare(String a, String b) {
                return Integer.compare(a.length(), b.length());
            }
        });
        System.out.println(words);

        words.sort((a, b) -> b.length() - a.length());                // lambda (safe here: lengths are small)
        System.out.println(words);

        words.sort(Comparator.comparing(String::length).thenComparing(Comparator.naturalOrder()));
        System.out.println(words);
    }
}
```
```output
[fig, pear, kiwi, banana]
[banana, pear, kiwi, fig]
[fig, kiwi, pear, banana]
```
> Three ways to write nearly the same comparator, in order of age and verbosity. The last one reads like a sentence: by length, then alphabetically. Prefer the builder style. Note how the third result differs from the first: kiwi now comes before pear because of the alphabetical tie-break, whereas the stable sort in the first line kept the original order of the equal-length words.

### The subtraction bug

```java title="Why a - b is not a comparator"
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> broken = new ArrayList<>(List.of(5, Integer.MIN_VALUE, 3));
        broken.sort((a, b) -> a - b);                    // overflows for large differences
        System.out.println(broken);

        List<Integer> correct = new ArrayList<>(List.of(5, Integer.MIN_VALUE, 3));
        correct.sort(Integer::compare);
        System.out.println(correct);

        System.out.println(5 - Integer.MIN_VALUE);
    }
}
```
```output
[3, 5, -2147483648]
[-2147483648, 3, 5]
-2147483643
```
> 5 minus the smallest int does not fit in an int: it wraps around to a negative number, so the comparator claims that 5 is smaller than MIN_VALUE, and the result is out of order. It works for small numbers, which is exactly why the bug survives testing. Always use Integer.compare (or Comparator.comparingInt), and the same for Long, Double and so on.

### Stability

```java title="A stable sort keeps the order of ties"
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = new ArrayList<>(List.of("pear", "fig", "kiwi", "plum", "apple"));
        words.sort(Comparator.comparingInt(String::length));
        System.out.println(words);

        List<String> names = new ArrayList<>(List.of("banana", "Apple", "cherry", "apple", "Fig"));
        names.sort(String.CASE_INSENSITIVE_ORDER);
        System.out.println(names);
    }
}
```
```output
[fig, pear, kiwi, plum, apple]
[Apple, apple, banana, cherry, Fig]
```
> Sorting objects with List.sort, Collections.sort or Arrays.sort(T[]) is guaranteed stable: elements that compare equal stay in their original relative order. pear, kiwi and plum all have four letters and keep their input order. Stability is what lets you sort by several keys in separate passes (sort by the minor key first, then by the major key), and it makes the second example behave sensibly: "Apple" and "apple" compare equal, so the original order is kept.

### Sorting arrays

```java title="Arrays.sort"
import java.util.Arrays;
import java.util.Collections;

public class Main {
    public static void main(String[] args) {
        int[] numbers = {9, 8, 7, 6, 5};
        Arrays.sort(numbers, 1, 4);                          // sorts indexes 1 to 3 only
        System.out.println(Arrays.toString(numbers));

        Integer[] boxed = {3, 1, 2};
        Arrays.sort(boxed, Collections.reverseOrder());      // a comparator needs object elements
        System.out.println(Arrays.toString(boxed));

        String[] words = {"b", "B", "a", "A"};
        Arrays.sort(words);
        System.out.println(Arrays.toString(words));
        System.out.println("apple".compareTo("banana") + " " + "a".compareTo("abc") + " " + "b".compareToIgnoreCase("A"));
    }
}
```
```output
[9, 6, 7, 8, 5]
[3, 2, 1]
[A, B, a, b]
-1 -2 1
```
> Arrays of primitives have no comparator version: sort them ascending and reverse them yourself, or use the boxed type. Natural string order compares character codes, so every upper case letter comes before every lower case letter. String.compareTo returns the difference of the first differing characters or of the lengths (here -1 for a versus b, and -2 for "a" versus "abc"), so only its sign is meaningful. For human-friendly ordering use compareToIgnoreCase or a java.text.Collator.

### Binary search

```java title="Searching sorted data"
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        int[] sorted = {1, 3, 5, 7};
        System.out.println(Arrays.binarySearch(sorted, 5));
        System.out.println(Arrays.binarySearch(sorted, 4));
        System.out.println(Collections.binarySearch(List.of("a", "c"), "b"));

        int result = Arrays.binarySearch(sorted, 4);
        int insertionPoint = -result - 1;
        System.out.println("insert 4 at index " + insertionPoint);
    }
}
```
```output
2
-3
-2
insert 4 at index 2
```
> Binary search halves the range on each step, so it needs O(log n) comparisons, but only works on data already sorted by the same ordering. A found key gives its index. A missing key gives -(insertion point) - 1, a negative number from which you can recover the place where it would go. Searching unsorted data gives meaningless results, with no error.

### Sorted collections use the comparator for equality too

```java title="TreeSet and comparator consistency"
import java.util.Comparator;
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        Set<String> byLength = new TreeSet<>(Comparator.comparing(String::length));
        byLength.add("aa");
        byLength.add("bb");
        byLength.add("c");
        System.out.println(byLength);
        System.out.println(byLength.contains("zz"));
    }
}
```
```output
[c, aa]
true
```
> For a TreeSet, "equal" means "compares as zero". "bb" has the same length as "aa", so it was treated as a duplicate and silently dropped, and contains("zz") is true although "zz" was never added. If the comparator is only part of the identity of your objects, add a tie-breaker (thenComparing) so that distinct objects never compare as zero.

### Sorting map entries by value

```java title="Ordering by value, then by key"
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> counts = Map.of("to", 2, "be", 2, "or", 1, "not", 1);

        List<Map.Entry<String, Integer>> entries = new ArrayList<>(counts.entrySet());
        entries.sort(Map.Entry.<String, Integer>comparingByValue(Comparator.reverseOrder())
                .thenComparing(Map.Entry.comparingByKey()));

        System.out.println(entries);
    }
}
```
```output
[be=2, to=2, not=1, or=1]
```
> A map has no order by value, so copy its entries into a list and sort that: highest count first, then alphabetical. The Map.Entry.<String, Integer> part is an explicit type argument that the compiler needs to infer the rest of the chain. (The input map is Map.of, whose own iteration order is unspecified, which is another reason to sort before printing.)

## Common mistakes and gotchas

**Subtracting to compare (`a - b`).** It overflows for large or opposite-signed values. Use `Integer.compare`, `Long.compare`, `Double.compare`, or `Comparator.comparingInt`.

**Comparing `double` with `<` and `>` only.** `NaN` and `-0.0` need `Double.compare`.

**Inconsistent comparators.** A comparator that is not antisymmetric or transitive can make `sort` throw `IllegalArgumentException: Comparison method violates its general contract!` or produce garbage. A random result (`Math.random()`) inside `compare` is the extreme example; shuffle with `Collections.shuffle` instead.

**`compareTo` not consistent with `equals`.** `TreeSet` and `HashSet` then disagree about duplicates (the `BigDecimal` case). Document it when you must.

**Forgetting the tie-breaker.** A sorted set or map silently drops distinct items that compare as equal. Sorting a list is safe, but the order among ties is only the input order.

**Sorting a list of `null`s or mixed types.** `null` has no natural order (`NullPointerException`); wrap with `Comparator.nullsFirst/nullsLast`. A list of different classes causes `ClassCastException`.

**Sorting an immutable list.** `List.of(...).sort(...)` throws `UnsupportedOperationException`. Copy it first.

**Comparing strings with `==` or sorting by `length()` when you mean alphabetically.** Check what the comparator really compares.

**Sorting numbers stored as strings.** `"10"` sorts before `"9"`. Convert to numbers first, or compare the numeric values.

**Case-sensitive sorting surprises.** All upper-case letters sort before lower-case ones. Use `String.CASE_INSENSITIVE_ORDER` or a `Collator` for natural-language text.

**Searching with `binarySearch` on unsorted data**, or with a different order than the data was sorted with. The result is undefined.

**Sorting inside a loop** that only needs the minimum or maximum. Use `Collections.min/max` (O(n)) or a `PriorityQueue`.

## Under the hood

**Which algorithm?** `Arrays.sort` on **primitives** uses a **dual-pivot quicksort**: very fast in practice, not stable (which cannot matter for primitives). `Arrays.sort`, `List.sort` and `Collections.sort` on **objects** use **TimSort** (Tim Peters, created for Python), a stable hybrid of merge sort and insertion sort. TimSort finds already-sorted "runs" in the data and merges them, so it is O(n log n) in the worst case and close to O(n) for data that is already (partly) sorted, which is very common in practice. It uses up to n/2 extra elements of temporary space.

**`List.sort` on an `ArrayList`** copies the elements into an array, sorts the array, and writes them back (a `LinkedList` is handled the same way, since sorting needs random access). The sort counts as a structural modification (it increments `modCount`), so sorting a list while iterating over it fails fast.

**How comparator builders work.** `Comparator.comparing(Person::name)` returns a small object whose `compare(a, b)` extracts the key from each element and compares the keys with their natural ordering. `thenComparing` creates a new comparator that calls the first, and only if the result is zero calls the second. `reversed()` swaps the arguments. Because each is a tiny object, chains cost little more than a hand-written comparator.

```text
comparingInt(age).reversed().thenComparing(name)

compare(a, b):
   r = compareInt(b.age, a.age)       // reversed
   if (r != 0) return r
   return a.name.compareTo(b.name)    // tie-breaker
```

**Why the contract matters to TimSort.** TimSort's merge logic relies on transitivity; when it detects a contradiction (for large arrays) it throws `IllegalArgumentException: Comparison method violates its general contract!`. For small arrays the contradiction goes unnoticed and you merely get a wrong order, which is why such bugs hide in tests.

**`TreeMap` and comparators.** A `TreeMap` navigates its red-black tree only by calling `compare`; it never calls `equals` or `hashCode`. So the comparator *is* the definition of key identity.

**Binary search cost.** `Arrays.binarySearch` does about log2(n) comparisons (20 for a million elements). `Collections.binarySearch` on a `LinkedList` would still do log n comparisons but O(n) traversal, so it is only efficient on `RandomAccess` lists such as `ArrayList`.

**`String.compareTo`** walks both strings comparing UTF-16 code units and returns the difference of the first mismatching pair, or the difference in lengths. That is why it returns -2 for `"a"` versus `"abc"`, and why the exact value should never be used, only its sign.

## Best practices

* Implement **`Comparable`** when your class has one obvious natural order (versions, money, dates); keep it consistent with `equals`.
* Use a **`Comparator`** for every other ordering, and for classes you do not own.
* Build comparators with **`Comparator.comparing...`**, **`thenComparing`** and **`reversed`** rather than hand-written arithmetic.
* Use `comparingInt`, `comparingLong` and `comparingDouble` for primitive keys.
* Always provide a **tie-breaker** when ordering the elements of a sorted set or map.
* Never compare with subtraction; use `Integer.compare` and friends.
* Handle `null` explicitly with `nullsFirst`/`nullsLast`, or avoid nulls.
* Sort a copy when the original must keep its order, and never sort an immutable list.
* Exploit **stability**: sort by minor keys first, then by the major key, when it is clearer than one big comparator.
* Use `Collections.min/max` or a `PriorityQueue` when you only need the extremes.
* Do not rely on the sign magnitudes returned by `compareTo`.

## Practice

**Exercise 1.** Predict the output.

```java
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = new ArrayList<>(List.of("pear", "fig", "kiwi", "plum", "apple"));
        words.sort(Comparator.comparingInt(String::length).reversed());
        System.out.println(words);
    }
}
```

:::solution
It prints `[apple, pear, kiwi, plum, fig]`. The longest word is first. `pear`, `kiwi` and `plum` tie with four letters, and because the sort is stable they stay in their original order, even though the comparator is reversed (only the comparison result is reversed, not the treatment of ties).

```java
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = new ArrayList<>(List.of("pear", "fig", "kiwi", "plum", "apple"));
        words.sort(Comparator.comparingInt(String::length).reversed());
        System.out.println(words);
    }
}
```
```output
[apple, pear, kiwi, plum, fig]
```
:::

**Exercise 2.** Sort these students by grade **descending**, then by name **ascending**: `Ann 80`, `Bob 92`, `Cat 80`, `Dan 92`, `Eve 75`. Print `name grade` on each line.

:::hint
`Comparator.comparingInt(Student::grade).reversed().thenComparing(Student::name)`.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

record Student(String name, int grade) { }

public class Main {
    public static void main(String[] args) {
        List<Student> students = new ArrayList<>(List.of(
                new Student("Ann", 80), new Student("Bob", 92), new Student("Cat", 80),
                new Student("Dan", 92), new Student("Eve", 75)));

        students.sort(Comparator.comparingInt(Student::grade).reversed().thenComparing(Student::name));

        for (Student student : students) {
            System.out.println(student.name() + " " + student.grade());
        }
    }
}
```
```output
Bob 92
Dan 92
Ann 80
Cat 80
Eve 75
```
The first key decides, and the second only breaks ties.
:::

**Exercise 3.** This comparator is buggy. Show an input where it gives the wrong order, then fix it.

```java no-run
list.sort((a, b) -> a - b);
```

:::solution
Subtraction overflows when the numbers are far apart or have opposite signs and large magnitude, for example `5 - Integer.MIN_VALUE`, which wraps to a negative number, so `5` is wrongly considered smaller than `MIN_VALUE`. The fix is `Integer::compare` (or `Comparator.naturalOrder()`).

```java
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> list = new ArrayList<>(List.of(5, Integer.MIN_VALUE, 3));
        list.sort(Integer::compare);
        System.out.println(list);
    }
}
```
```output
[-2147483648, 3, 5]
```
For `int` keys of objects, `Comparator.comparingInt(Person::age)` does the same safely.
:::

**Exercise 4.** Predict the output and explain the size.

```java
import java.util.Comparator;
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        Set<String> set = new TreeSet<>(Comparator.comparing(s -> s.charAt(0)));
        set.add("apple");
        set.add("avocado");
        set.add("banana");
        set.add("blueberry");
        set.add("cherry");
        System.out.println(set);
        System.out.println(set.size());
    }
}
```

:::solution
It prints `[apple, banana, cherry]` and `3`. The comparator looks only at the first letter, so `avocado` compares as equal to `apple` and `blueberry` to `banana`, and a `TreeSet` keeps only the first of the elements that compare as zero. To keep all five, add a tie-breaker: `Comparator.comparing((String s) -> s.charAt(0)).thenComparing(Comparator.naturalOrder())`.

```java
import java.util.Comparator;
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        Set<String> set = new TreeSet<>(Comparator.comparing(s -> s.charAt(0)));
        set.add("apple");
        set.add("avocado");
        set.add("banana");
        set.add("blueberry");
        set.add("cherry");
        System.out.println(set);
        System.out.println(set.size());
    }
}
```
```output
[apple, banana, cherry]
3
```
:::

**Exercise 5.** Implement `Comparable<Card>` for a record `Card(String suit, int rank)` so that cards sort by rank first and then by suit alphabetically. Sort `(hearts 5)`, `(spades 2)`, `(clubs 5)`, `(diamonds 2)` and print them.

:::solution
```java
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

record Card(String suit, int rank) implements Comparable<Card> {
    @Override
    public int compareTo(Card other) {
        int byRank = Integer.compare(rank, other.rank);
        return byRank != 0 ? byRank : suit.compareTo(other.suit);
    }

    @Override
    public String toString() {
        return rank + " of " + suit;
    }
}

public class Main {
    public static void main(String[] args) {
        List<Card> cards = new ArrayList<>(List.of(
                new Card("hearts", 5), new Card("spades", 2), new Card("clubs", 5), new Card("diamonds", 2)));
        Collections.sort(cards);
        System.out.println(cards);
    }
}
```
```output
[2 of diamonds, 2 of spades, 5 of clubs, 5 of hearts]
```
The natural order is defined once in the class, so `Collections.sort`, `TreeSet<Card>` and `Collections.max(cards)` all just work. This ordering is consistent with the record's generated `equals`: two cards compare as zero only if both rank and suit match.
:::

**Mini-challenge: a leaderboard with ranks.** Players: `Ada 90`, `Bo 85`, `Cy 90`, `Di 70`, `Ed 85`. Sort them by score descending, then name ascending, and print each line as `rank. name score`, where tied scores share a rank and the next rank skips accordingly (competition ranking: 1, 1, 3, 3, 5).

:::hint
After sorting, keep a `rank` that is updated only when the score differs from the previous player's: `rank = position + 1`.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

record Player(String name, int score) { }

public class Main {
    public static void main(String[] args) {
        List<Player> players = new ArrayList<>(List.of(
                new Player("Ada", 90), new Player("Bo", 85), new Player("Cy", 90),
                new Player("Di", 70), new Player("Ed", 85)));

        players.sort(Comparator.comparingInt(Player::score).reversed().thenComparing(Player::name));

        int rank = 0;
        for (int i = 0; i < players.size(); i++) {
            Player player = players.get(i);
            if (i == 0 || player.score() != players.get(i - 1).score()) {
                rank = i + 1;                       // a new score starts a new rank
            }
            System.out.println(rank + ". " + player.name() + " " + player.score());
        }
    }
}
```
```output
1. Ada 90
1. Cy 90
3. Bo 85
3. Ed 85
5. Di 70
```
Sorting makes the ranking a single pass over the list. The name tie-break makes the output deterministic, which is important for tests and for fairness.
:::

## Quick quiz

**1.** What is the difference between `Comparable` and `Comparator`?

:::answer
`Comparable` is implemented by the class itself and defines its single natural ordering (`compareTo`). A `Comparator` is a separate object that defines an ordering from outside (`compare`), so a class can have many, and you can order classes you do not own.
:::

**2.** What does `compare(a, b)` return when `a` should come before `b`?

:::answer
A negative number. Zero means equal for ordering purposes, positive means `a` comes after `b`.
:::

**3.** Why is `(a, b) -> a - b` a bad comparator for integers?

:::answer
The subtraction can overflow and wrap around, giving the wrong sign for values far apart (for example `5 - Integer.MIN_VALUE`). Use `Integer.compare(a, b)`.
:::

**4.** What does it mean that the object sort is stable?

:::answer
Elements that compare as equal keep their original relative order after sorting. This allows sorting by several keys in successive passes and gives predictable output for ties.
:::

**5.** Why might a `TreeSet` with a custom comparator lose elements?

:::answer
A `TreeSet` treats elements that compare as zero as duplicates, using the comparator instead of `equals`. If the comparator looks at only part of the data, different objects can collide and only the first is kept. Add a tie-breaker.
:::

## Interview corner

* Difference between `Comparable` and `Comparator`. When would you use each? (Fresher to mid, extremely common.) *Natural versus external ordering; single versus many.*
* How do you sort a list of objects by several fields? *`comparing(...).thenComparing(...)`; `reversed()`.*
* What is wrong with `return a - b;` in `compareTo`? *Overflow; `Integer.compare`.*
* Which sorting algorithm does Java use? Is it stable? (Common.) *TimSort for objects (stable), dual-pivot quicksort for primitives.*
* What is the time complexity of `Collections.sort`? Best case? *O(n log n), O(n) for sorted input.*
* What does `compareTo` consistent with `equals` mean, and why does it matter? *Sorted collections versus hash collections; `BigDecimal`.*
* How do you sort a `Map` by its values? *Copy the entries to a list and sort with `Map.Entry.comparingByValue`; or a stream.*
* How does binary search work, and what does `Arrays.binarySearch` return when the key is missing? *Halving; `-(insertion point) - 1`.*
* What happens when you sort a list containing `null`? *`NullPointerException`; use `nullsFirst`/`nullsLast`.*
* How would you get the top K elements of a big stream of numbers? (Mid to senior.) *A `PriorityQueue` of size K (next lesson), not a full sort.*
* What happens if a comparator violates its contract? *Wrong order, or `IllegalArgumentException` from TimSort.*

## Summary

* Sorting needs a comparison: negative (before), zero (equal), positive (after), forming a consistent total order.
* **`Comparable<T>.compareTo`** defines the one **natural order** of a class (strings, numbers, dates, enums, your own types); keep it consistent with `equals`.
* **`Comparator<T>.compare`** defines any ordering from outside. Build them with `comparing`, `comparingInt`, `thenComparing`, `reversed`, `naturalOrder` and `nullsFirst`.
* Never compare numbers by subtraction; use `Integer.compare` and its relatives.
* Object sorts are **stable** (TimSort, O(n log n), near O(n) for nearly sorted data); primitive sorts use dual-pivot quicksort.
* `TreeSet` and `TreeMap` use the comparator as their definition of equality, so make sure it separates objects that must stay distinct.
* `binarySearch` needs sorted data and returns `-(insertion point) - 1` for a missing key.

Next: [Queues, Deques and Priority Queues](lesson:queues-deques-and-priority-queues).

## References

* [Java SE 25 API: `java.lang.Comparable`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Comparable.html) and [`java.util.Comparator`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Comparator.html)
* [Java SE 25 API: `Arrays.sort` and `Arrays.binarySearch`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Arrays.html), [`Collections.sort`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collections.html)
* [Oracle Java tutorial: Object Ordering](https://docs.oracle.com/javase/tutorial/collections/interfaces/order.html)
* [Java SE 25 API: `java.text.Collator`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/text/Collator.html)
* [Java SE 25 API: `Map.Entry.comparingByValue`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Map.Entry.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Item 14 (Consider implementing `Comparable`) (book)
