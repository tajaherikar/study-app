---
title: Level 2 Mini-project - Library Manager
description: Pull the whole of Level 2 together by building a small library system step by step with an enum, records, sealed result types, composition, a strategy for late fees and dependency injection.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 23
---

## Why this matters

You have now met the object-oriented toolbox: classes, inheritance, interfaces, `equals`, nested classes, immutability, enums, records, sealed types and design principles. Reading about each one is not the same as using them together. In this project you build a small but realistic **library manager** that lends books to members, refuses impossible loans for explicit reasons and charges late fees. Every part uses a technique from this module, so it doubles as a revision of Level 2, and a project like this is a typical "show me your code" exercise in interviews.

## Prerequisites

All of Level 2 so far:

* [The Object Class](lesson:object-class), [Nested, Inner, Local and Anonymous Classes](lesson:nested-and-inner-classes) and [Encapsulation and Immutability](lesson:encapsulation-and-immutability)
* [Enums](lesson:enums), [Records](lesson:records) and [Sealed Types and Pattern Matching](lesson:sealed-types-and-pattern-matching)
* [Composition over Inheritance and SOLID](lesson:composition-and-solid)
* [Arrays and Collections](lesson:arrays-and-collections): `List` and `Map`

## Concept: The requirements

The library must:

1. Keep a **catalogue** of books (ISBN, title, author, genre). ISBNs are unique.
2. Let a **member** borrow a book for **14 days**. A borrow can fail: unknown book, book already on loan, or the member already has the maximum number of books. The caller must be told *which* reason.
3. Let a book be **returned**. A late return costs a **fee** that depends on a replaceable **policy** (none, or so many cents per day).
4. Report how many books are currently on loan **per genre**.

Time is simulated by a day counter, so the output is the same every run. (Real dates come with `java.time` in a later lesson.)

## Concept: The design

| Need | Technique | Lesson |
|---|---|---|
| Fixed set of genres | `enum Genre` | Enums |
| Books and members: plain, immutable values | `record Book`, `record Member` with validation | Records, immutability |
| "Why did the borrow fail?" | `sealed interface BorrowResult` with one record per outcome, consumed by a `switch` | Sealed types |
| Replaceable late-fee rule | `interface LateFeePolicy`, passed into the library | Composition, open/closed, dependency inversion |
| Internal bookkeeping of one loan | `private record Loan` nested in `Library` | Nested classes |
| Counting per genre in declaration order | `EnumMap` | Enums |
| Library hides its maps | private fields, no getters that leak | Encapsulation |

We build it in three steps. Each step is a complete program you can run.

## Code examples

### Step 1: the domain model

```java title="Step 1: Genre, Book and Member"
import java.util.Objects;

enum Genre { FICTION, SCIENCE, HISTORY }

record Book(String isbn, String title, String author, Genre genre) {
    Book {
        Objects.requireNonNull(isbn, "isbn");
        Objects.requireNonNull(genre, "genre");
        if (title.isBlank()) {
            throw new IllegalArgumentException("title must not be blank");
        }
    }
}

record Member(String name) { }

public class Main {
    public static void main(String[] args) {
        Book dune = new Book("111", "Dune", "Frank Herbert", Genre.FICTION);
        System.out.println(dune);
        System.out.println(dune.equals(new Book("111", "Dune", "Frank Herbert", Genre.FICTION)));

        try {
            new Book("222", "  ", "Nobody", Genre.SCIENCE);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
Book[isbn=111, title=Dune, author=Frank Herbert, genre=FICTION]
true
title must not be blank
```
> Records give us values with equality and a readable toString for free, and the compact constructor makes an invalid Book impossible to create. Nothing in the rest of the program needs to re-check that a title is not blank.

### Step 2: the library and its borrow results

```java title="Step 2: borrowing with explicit outcomes"
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

enum Genre { FICTION, SCIENCE, HISTORY }

record Book(String isbn, String title, String author, Genre genre) {
    Book {
        Objects.requireNonNull(isbn, "isbn");
        Objects.requireNonNull(genre, "genre");
        if (title.isBlank()) {
            throw new IllegalArgumentException("title must not be blank");
        }
    }
}

record Member(String name) { }

sealed interface BorrowResult permits Borrowed, NotFound, AlreadyLoaned, LimitReached { }

record Borrowed(Book book, int dueDay) implements BorrowResult { }

record NotFound(String isbn) implements BorrowResult { }

record AlreadyLoaned(Book book, Member holder) implements BorrowResult { }

record LimitReached(Member member, int limit) implements BorrowResult { }

class Library {
    private static final int LOAN_DAYS = 14;

    private record Loan(Book book, Member member, int dueDay) { }

    private final Map<String, Book> catalog = new LinkedHashMap<>();
    private final Map<String, Loan> loans = new HashMap<>();
    private final int maxLoansPerMember;
    private int today = 0;

    Library(int maxLoansPerMember) {
        this.maxLoansPerMember = maxLoansPerMember;
    }

    void addBook(Book book) {
        if (catalog.putIfAbsent(book.isbn(), book) != null) {
            throw new IllegalArgumentException("duplicate isbn: " + book.isbn());
        }
    }

    BorrowResult borrow(Member member, String isbn) {
        Book book = catalog.get(isbn);
        if (book == null) {
            return new NotFound(isbn);
        }
        Loan existing = loans.get(isbn);
        if (existing != null) {
            return new AlreadyLoaned(book, existing.member());
        }
        int count = 0;
        for (Loan loan : loans.values()) {
            if (loan.member().equals(member)) {
                count++;
            }
        }
        if (count >= maxLoansPerMember) {
            return new LimitReached(member, maxLoansPerMember);
        }
        int dueDay = today + LOAN_DAYS;
        loans.put(isbn, new Loan(book, member, dueDay));
        return new Borrowed(book, dueDay);
    }

    Map<Genre, Integer> loansByGenre() {
        Map<Genre, Integer> counts = new EnumMap<>(Genre.class);
        for (Loan loan : loans.values()) {
            Genre genre = loan.book().genre();
            counts.put(genre, counts.getOrDefault(genre, 0) + 1);
        }
        return counts;
    }
}

public class Main {
    static String message(BorrowResult result) {
        return switch (result) {
            case Borrowed(Book book, int dueDay) -> "borrowed '" + book.title() + "', due day " + dueDay;
            case NotFound(String isbn) -> "no such book: " + isbn;
            case AlreadyLoaned(Book book, Member holder) -> "'" + book.title() + "' is on loan to " + holder.name();
            case LimitReached(Member member, int limit) -> member.name() + " already has " + limit + " books";
        };
    }

    public static void main(String[] args) {
        Library library = new Library(2);
        library.addBook(new Book("111", "Dune", "Frank Herbert", Genre.FICTION));
        library.addBook(new Book("222", "Cosmos", "Carl Sagan", Genre.SCIENCE));
        library.addBook(new Book("333", "SPQR", "Mary Beard", Genre.HISTORY));

        Member ada = new Member("Ada");
        Member linus = new Member("Linus");

        System.out.println(message(library.borrow(ada, "111")));
        System.out.println(message(library.borrow(linus, "111")));
        System.out.println(message(library.borrow(ada, "222")));
        System.out.println(message(library.borrow(ada, "333")));
        System.out.println(message(library.borrow(linus, "999")));
        System.out.println(library.loansByGenre());

        try {
            library.addBook(new Book("111", "Dune again", "Frank Herbert", Genre.FICTION));
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
borrowed 'Dune', due day 14
'Dune' is on loan to Ada
borrowed 'Cosmos', due day 14
Ada already has 2 books
no such book: 999
{FICTION=1, SCIENCE=1}
duplicate isbn: 111
```
> borrow never returns null and never throws for an expected failure: it returns one of four result records, and the switch in message must handle all four (delete a case and the code stops compiling). The Library keeps its maps private; callers get answers, not the internals. Loan is a private nested record: an implementation detail that no other class can see. putIfAbsent returns the previous value, which is how we detect a duplicate with a single lookup.

### Step 3: late fees through a strategy, and the full run

```java title="Step 3: returns and a replaceable fee policy"
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

enum Genre { FICTION, SCIENCE, HISTORY }

record Book(String isbn, String title, String author, Genre genre) {
    Book {
        Objects.requireNonNull(isbn, "isbn");
        Objects.requireNonNull(genre, "genre");
        if (title.isBlank()) {
            throw new IllegalArgumentException("title must not be blank");
        }
    }
}

record Member(String name) { }

sealed interface BorrowResult permits Borrowed, NotFound, AlreadyLoaned, LimitReached { }

record Borrowed(Book book, int dueDay) implements BorrowResult { }

record NotFound(String isbn) implements BorrowResult { }

record AlreadyLoaned(Book book, Member holder) implements BorrowResult { }

record LimitReached(Member member, int limit) implements BorrowResult { }

sealed interface ReturnResult permits Returned, NotLoaned { }

record Returned(Book book, int daysLate, long feeCents) implements ReturnResult { }

record NotLoaned(String isbn) implements ReturnResult { }

interface LateFeePolicy {
    long fee(int daysLate);
}

record NoFee() implements LateFeePolicy {
    @Override
    public long fee(int daysLate) {
        return 0;
    }
}

record PerDayFee(long centsPerDay) implements LateFeePolicy {
    @Override
    public long fee(int daysLate) {
        return daysLate * centsPerDay;
    }
}

class Library {
    private static final int LOAN_DAYS = 14;

    private record Loan(Book book, Member member, int dueDay) { }

    private final Map<String, Book> catalog = new LinkedHashMap<>();
    private final Map<String, Loan> loans = new HashMap<>();
    private final LateFeePolicy feePolicy;
    private final int maxLoansPerMember;
    private int today = 0;

    Library(LateFeePolicy feePolicy, int maxLoansPerMember) {
        this.feePolicy = Objects.requireNonNull(feePolicy);
        this.maxLoansPerMember = maxLoansPerMember;
    }

    void addBook(Book book) {
        if (catalog.putIfAbsent(book.isbn(), book) != null) {
            throw new IllegalArgumentException("duplicate isbn: " + book.isbn());
        }
    }

    void advanceDays(int days) {
        if (days < 0) {
            throw new IllegalArgumentException("time cannot go backwards");
        }
        today += days;
    }

    BorrowResult borrow(Member member, String isbn) {
        Book book = catalog.get(isbn);
        if (book == null) {
            return new NotFound(isbn);
        }
        Loan existing = loans.get(isbn);
        if (existing != null) {
            return new AlreadyLoaned(book, existing.member());
        }
        int count = 0;
        for (Loan loan : loans.values()) {
            if (loan.member().equals(member)) {
                count++;
            }
        }
        if (count >= maxLoansPerMember) {
            return new LimitReached(member, maxLoansPerMember);
        }
        int dueDay = today + LOAN_DAYS;
        loans.put(isbn, new Loan(book, member, dueDay));
        return new Borrowed(book, dueDay);
    }

    ReturnResult giveBack(String isbn) {
        Loan loan = loans.remove(isbn);
        if (loan == null) {
            return new NotLoaned(isbn);
        }
        int daysLate = Math.max(0, today - loan.dueDay());
        return new Returned(loan.book(), daysLate, feePolicy.fee(daysLate));
    }

    Map<Genre, Integer> loansByGenre() {
        Map<Genre, Integer> counts = new EnumMap<>(Genre.class);
        for (Loan loan : loans.values()) {
            Genre genre = loan.book().genre();
            counts.put(genre, counts.getOrDefault(genre, 0) + 1);
        }
        return counts;
    }
}

public class Main {
    static String money(long cents) {
        return cents / 100 + "." + String.format("%02d", cents % 100);
    }

    static String message(BorrowResult result) {
        return switch (result) {
            case Borrowed(Book book, int dueDay) -> "borrowed '" + book.title() + "', due day " + dueDay;
            case NotFound(String isbn) -> "no such book: " + isbn;
            case AlreadyLoaned(Book book, Member holder) -> "'" + book.title() + "' is on loan to " + holder.name();
            case LimitReached(Member member, int limit) -> member.name() + " already has " + limit + " books";
        };
    }

    static String message(ReturnResult result) {
        return switch (result) {
            case Returned(Book book, int daysLate, long fee) when daysLate == 0 ->
                    "returned '" + book.title() + "' on time";
            case Returned(Book book, int daysLate, long fee) ->
                    "returned '" + book.title() + "' " + daysLate + " days late, fee " + money(fee);
            case NotLoaned(String isbn) -> "not on loan: " + isbn;
        };
    }

    public static void main(String[] args) {
        Library library = new Library(new PerDayFee(25), 2);
        library.addBook(new Book("111", "Dune", "Frank Herbert", Genre.FICTION));
        library.addBook(new Book("222", "Cosmos", "Carl Sagan", Genre.SCIENCE));
        library.addBook(new Book("333", "SPQR", "Mary Beard", Genre.HISTORY));

        Member ada = new Member("Ada");

        System.out.println(message(library.borrow(ada, "111")));
        System.out.println(message(library.borrow(ada, "222")));
        System.out.println(library.loansByGenre());

        library.advanceDays(14);
        System.out.println(message(library.giveBack("111")));

        library.advanceDays(6);
        System.out.println(message(library.giveBack("222")));
        System.out.println(message(library.giveBack("222")));
        System.out.println(library.loansByGenre());

        Library lenient = new Library(new NoFee(), 1);
        lenient.addBook(new Book("444", "Emma", "Jane Austen", Genre.FICTION));
        lenient.borrow(ada, "444");
        lenient.advanceDays(100);
        System.out.println(message(lenient.giveBack("444")));
    }
}
```
```output
borrowed 'Dune', due day 14
borrowed 'Cosmos', due day 14
{FICTION=1, SCIENCE=1}
returned 'Dune' on time
returned 'Cosmos' 6 days late, fee 1.50
not on loan: 222
{}
returned 'Emma' 86 days late, fee 0.00
```
> Library never mentions how fees are computed: it asks the LateFeePolicy it was given. Swapping PerDayFee(25) for NoFee changes the behaviour without touching Library (open/closed, and dependency inversion through the constructor). The second switch uses a guard to separate the on-time case from the late one. Notice how all the earlier techniques appear in the code: enum, records with validation, sealed results, composition, nested private record, EnumMap and encapsulation.

## Common mistakes and gotchas

**Returning `null` or a boolean for failures that have several causes.** `borrow` returning `false` would hide *why*. Result records keep the reason as data.

**Letting collections leak.** A method `Map<String, Loan> loans()` returning the field would let any caller delete loans. Keep fields private and expose questions (`loansByGenre`), not storage.

**Throwing exceptions for ordinary outcomes.** "Book already on loan" is expected in a library, so it is a normal result, whereas "duplicate ISBN when adding a book" is a programming or data error, so it is an exception. Choose deliberately.

**Putting the fee rules inside `Library`.** An `if (policy.equals("flat")) ...` chain would have to be edited for each new rule. The interface keeps the library closed to change.

**Forgetting that records compare by value.** `loan.member().equals(member)` works because `Member` is a record: two `Member("Ada")` objects are equal. If `Member` were a plain class without `equals`, the loan counter would always be zero and the limit would never trigger.

**Counting loans by scanning every time.** It is fine here (a handful of loans) but would be slow for a real library. A `Map<Member, Integer>` or a per-member list would be the next improvement. Optimise when you know it matters.

**Mixing `int` and `long` in money arithmetic.** `daysLate * centsPerDay` multiplies an `int` by a `long`, so the result is a `long`. Keep money in whole cents, never in `double`.

**Mutable state in a "value".** Making `Book` mutable (setters) would let a catalogue entry change while the library holds it in a map.

**Over-engineering.** There is no `Repository` interface, no `LibraryService` layer and no member database here because nothing needs them yet. Add structure when a real requirement appears.

## Under the hood

**What the compiler produces.** This single file becomes many class files: `Genre.class`, `Book.class`, `Member.class`, one for each result record, `LateFeePolicy.class`, `Library.class`, `Library$Loan.class` for the nested record, and `Main.class`. Each record has generated `equals`, `hashCode` and `toString` through `invokedynamic`, and each `switch` over a sealed type becomes a `typeSwitch` call plus a jump table, as explained in the lesson on pattern matching.

**Why a `HashMap` of loans works.** The keys are `String` ISBNs: immutable, with a cached hash code and a correct `equals`, exactly the kind of key the Object lesson recommends. `LinkedHashMap` for the catalogue remembers insertion order, which would keep a listing stable.

**Why `EnumMap` prints in genre order.** It stores values in an array indexed by `ordinal()`, so iteration is always `FICTION`, `SCIENCE`, `HISTORY` regardless of the order of insertion.

**Where the memory goes.** Every `Book`, `Member` and result is a small heap object. Results such as `Borrowed` live for one call; the JIT's escape analysis can often avoid allocating them at all when `message` is inlined into the caller.

## Best practices

* **Model outcomes as data** (sealed results) when the caller must react to each reason.
* **Validate at the edge** of each value type (record compact constructors) and trust it afterwards.
* **Inject policies** (`LateFeePolicy`) rather than hard-coding rules.
* **Keep state private** and expose behaviour.
* **Prefer immutable values** (records) for everything that is not a service with changing state.
* Choose exceptions for bugs and invalid input, results for expected business outcomes.
* Make the simulation deterministic (an injected day counter instead of the system clock) so output can be tested.
* Grow the design only when a requirement demands it, and keep each class small enough to describe in a sentence.
* Run and read the program after every step. Small increments find mistakes early.

## Practice

**Exercise 1.** Add a policy `CappedFee(long centsPerDay, long capCents)` that charges per day but never more than the cap. Test it with `PerDayFee`-like rates of 25 cents and a cap of 500, for 3 days and for 100 days.

:::hint
`record CappedFee(long centsPerDay, long capCents) implements LateFeePolicy`, with `Math.min(daysLate * centsPerDay, capCents)`.
:::

:::solution
```java
interface LateFeePolicy {
    long fee(int daysLate);
}

record CappedFee(long centsPerDay, long capCents) implements LateFeePolicy {
    @Override
    public long fee(int daysLate) {
        return Math.min(daysLate * centsPerDay, capCents);
    }
}

public class Main {
    public static void main(String[] args) {
        LateFeePolicy policy = new CappedFee(25, 500);
        System.out.println(policy.fee(3));
        System.out.println(policy.fee(100));
    }
}
```
```output
75
500
```
No change to `Library` is needed: a new rule is a new class. This is the open/closed principle at work.
:::

**Exercise 2.** Write a method `countByGenre(List<Book> books)` that returns an `EnumMap<Genre, Integer>` with the number of books per genre (genres with no books absent). Test it with three books, two of them fiction.

:::solution
```java
import java.util.EnumMap;
import java.util.List;

enum Genre { FICTION, SCIENCE, HISTORY }

record Book(String title, Genre genre) { }

public class Main {
    static EnumMap<Genre, Integer> countByGenre(List<Book> books) {
        EnumMap<Genre, Integer> counts = new EnumMap<>(Genre.class);
        for (Book book : books) {
            counts.put(book.genre(), counts.getOrDefault(book.genre(), 0) + 1);
        }
        return counts;
    }

    public static void main(String[] args) {
        List<Book> books = List.of(
                new Book("Dune", Genre.FICTION),
                new Book("Cosmos", Genre.SCIENCE),
                new Book("Emma", Genre.FICTION));
        System.out.println(countByGenre(books));
    }
}
```
```output
{FICTION=2, SCIENCE=1}
```
`getOrDefault` supplies 0 for a genre not yet counted, avoiding a null check.
:::

**Exercise 3.** Write `search(List<Book> books, String text)` that returns the titles of the books whose title **or** author contains `text`, ignoring case, in the original order. Search for `"sa"` in a list of the three books `Dune` by `Frank Herbert`, `Cosmos` by `Carl Sagan` and `SPQR` by `Mary Beard`.

:::hint
Compare with `toLowerCase()` on both sides and use `contains`.
:::

:::solution
```java
import java.util.ArrayList;
import java.util.List;

record Book(String title, String author) { }

public class Main {
    static List<String> search(List<Book> books, String text) {
        String needle = text.toLowerCase();
        List<String> found = new ArrayList<>();
        for (Book book : books) {
            if (book.title().toLowerCase().contains(needle)
                    || book.author().toLowerCase().contains(needle)) {
                found.add(book.title());
            }
        }
        return found;
    }

    public static void main(String[] args) {
        List<Book> books = List.of(
                new Book("Dune", "Frank Herbert"),
                new Book("Cosmos", "Carl Sagan"),
                new Book("SPQR", "Mary Beard"));
        System.out.println(search(books, "sa"));
    }
}
```
```output
[Cosmos]
```
Only "Carl **Sa**gan" contains `sa`. "Frank Herbert" and "Mary Beard" do not, and neither do the titles.
:::

**Exercise 4.** Predict the output, and say how it helps in `Library.addBook`.

```java
import java.util.LinkedHashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, String> map = new LinkedHashMap<>();
        System.out.println(map.putIfAbsent("a", "1"));
        System.out.println(map.putIfAbsent("a", "2"));
        System.out.println(map);
    }
}
```

:::solution
It prints `null`, `1` and `{a=1}`. `putIfAbsent` stores the value only if the key is absent, and returns the *previous* value (`null` if there was none). A non-null result therefore means "this key was already present", which is exactly how `addBook` detects a duplicate ISBN in one lookup, without a separate `containsKey` call.

```java
import java.util.LinkedHashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, String> map = new LinkedHashMap<>();
        System.out.println(map.putIfAbsent("a", "1"));
        System.out.println(map.putIfAbsent("a", "2"));
        System.out.println(map);
    }
}
```
```output
null
1
{a=1}
```
:::

**Exercise 5.** For each of these requirements, name the Level 2 technique the project uses and why: (a) a book can only be one of three genres; (b) the late fee rule must be changeable without editing `Library`; (c) `borrow` must say why it failed; (d) nobody outside `Library` may change a loan.

:::solution
(a) An **enum**, `Genre`: a closed set of named values the compiler can check. (b) **Composition with an interface** (`LateFeePolicy` strategy) injected through the constructor: the open/closed and dependency inversion principles. (c) A **sealed interface of records** (`BorrowResult`), consumed by an exhaustive pattern-matching `switch`, so every reason is data and none can be forgotten. (d) **Encapsulation**: the `loans` map and the `Loan` record are `private`, and the public methods return results or counts rather than handing out the storage.
:::

**Mini-challenge: a wait list.** A popular book may have several members waiting for it. Write a standalone class `WaitList` with `join(String isbn, String member)`, `String next(String isbn)` (removes and returns the member who has waited longest, or `null` if nobody waits) and `int size(String isbn)`. Make three members join for one book, take the first, and print the order and the sizes. Then explain in a sentence where it would plug into `Library.giveBack`.

:::hint
Keep a `Map<String, Deque<String>>`. A `Deque` (here `ArrayDeque`) used with `add` and `poll` is a first-in-first-out queue. Create a missing queue the first time a book is used.
:::

:::solution
```java
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

class WaitList {
    private final Map<String, Deque<String>> queues = new HashMap<>();

    void join(String isbn, String member) {
        Deque<String> queue = queues.get(isbn);
        if (queue == null) {
            queue = new ArrayDeque<>();
            queues.put(isbn, queue);
        }
        queue.add(member);
    }

    String next(String isbn) {
        Deque<String> queue = queues.get(isbn);
        return queue == null ? null : queue.poll();
    }

    int size(String isbn) {
        Deque<String> queue = queues.get(isbn);
        return queue == null ? 0 : queue.size();
    }
}

public class Main {
    public static void main(String[] args) {
        WaitList waitList = new WaitList();
        waitList.join("111", "Ada");
        waitList.join("111", "Linus");
        waitList.join("111", "Grace");
        System.out.println(waitList.size("111"));
        System.out.println(waitList.next("111"));
        System.out.println(waitList.next("111"));
        System.out.println(waitList.size("111"));
        System.out.println(waitList.next("999"));
    }
}
```
```output
3
Ada
Linus
1
null
```
`Library` would own a `WaitList` (composition). In `giveBack`, after a successful return, it would call `waitList.next(isbn)` and, if a member comes back, either notify them or lend the book to them automatically. If notification could happen in several ways (email, text), a `Notifier` interface injected through the constructor would keep `Library` unchanged, as with the fee policy.
:::

## Quick quiz

**1.** Why does `borrow` return a sealed result instead of throwing exceptions?

:::answer
A refused loan is an expected business outcome with several distinct reasons. A sealed result makes each reason a typed value, and the compiler forces callers to handle all of them in a `switch`. Exceptions are for unexpected errors.
:::

**2.** What makes `Library` easy to change when the fee rule changes?

:::answer
It depends on the `LateFeePolicy` interface, received through its constructor, not on a concrete rule. A new rule is a new implementing class and `Library` is not edited.
:::

**3.** Why is `Loan` a private nested record?

:::answer
It is only an implementation detail of `Library`. Nesting it and making it private hides it from the rest of the program, and a record gives it equality and accessors without boilerplate.
:::

**4.** Why does the member-limit check in `borrow` rely on `Member` being a record?

:::answer
It compares members with `equals`. A record's generated `equals` compares the components, so two separate `Member("Ada")` objects count as the same person. A plain class without `equals` would compare identities and never match.
:::

**5.** Why is money stored as `long` cents?

:::answer
Whole-number cents avoid the rounding errors of binary floating point (`0.1 + 0.2` is not `0.3`), and `long` is large enough for any realistic amount.
:::

## Interview corner

* Walk me through the design of a small library, parking lot or booking system. (Mid, extremely common as a design exercise.) *Entities as records or classes, result types, policies as interfaces, state kept private; explain the trade-offs aloud.*
* How would you represent the different outcomes of an operation without exceptions? *Sealed interface of records.*
* How would you make the fee rules configurable at run time? *Strategy interface injected through the constructor; later, configuration plus a factory.*
* How would you make the library thread-safe? (Senior.) *Synchronise `borrow` and `giveBack`, or use concurrent collections and atomic updates; covered in the concurrency lessons.*
* How would you test `Library`? *Pass a fake policy, drive the day counter, assert on the result records. Unit-testing lessons come later.*
* What would you change if the library had a million books and members? *Index loans per member, persist to a database, paginate.*
* Why use `LinkedHashMap` for the catalogue? *Stable iteration order.*

## Summary

* You built a working library manager that uses an enum, records with validation, sealed result types, an interface-based fee policy, a nested private record, `EnumMap` and encapsulation.
* Outcomes of business operations are returned as sealed records, and consumed by exhaustive `switch` expressions that the compiler checks.
* Replaceable rules are interfaces passed into the class through the constructor (composition and dependency inversion).
* Records provide value equality, which makes member comparison, map keys and tests simple.
* A realistic next step would be persistence (a database), real dates (`java.time`), exceptions for I/O failures, tests, and a user interface: all of which are coming in the following levels.

**That completes Level 2 (Object-Oriented Programming).** Next level: exceptions, collections in depth and generics.

## References

* [Oracle Java tutorial: Learning the Java Language (Classes and Objects, Interfaces and Inheritance)](https://docs.oracle.com/javase/tutorial/java/TOC.html)
* [Java SE 25 API: `java.util.Map.putIfAbsent`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Map.html#putIfAbsent(K,V))
* [Java SE 25 API: `java.util.EnumMap`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/EnumMap.html) and [`java.util.ArrayDeque`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ArrayDeque.html)
* [JEP 409: Sealed Classes](https://openjdk.org/jeps/409), [JEP 395: Records](https://openjdk.org/jeps/395), [JEP 441: Pattern Matching for switch](https://openjdk.org/jeps/441)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 17, 34, 42 and 69 (book)
