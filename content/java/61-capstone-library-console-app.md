---
title: Capstone 1 - A Library Management Console App
description: Put the core language to work in one small but complete program, domain records, a sealed result type, business rules with dates and fines, a command interpreter on standard input, and unit tests, designed step by step.
difficulty: INTERMEDIATE
estimatedTime: 120
order: 61
---

## Why this matters

Knowing syntax is not the same as building software. A project forces you to decide where things go, what to name them, how to handle bad input and how to know that it works. This first capstone is deliberately small, one file of about 150 lines, but it uses the habits of a professional design: immutable data in **records**, business rules in one **service class** that is free of input and output, results modelled with a **sealed interface** instead of exceptions or `null`, a thin **command layer**, and **tests**. The same structure scales up to the Spring Boot project of the next capstone. A project like this is also what interviewers expect you to build in a take-home exercise.

## Prerequisites

This capstone revisits the whole Level 1 to 3 path. You should be comfortable with:

* [Classes and Objects](lesson:classes-and-objects), [Records](lesson:records), [Composition and SOLID](lesson:composition-and-solid) and the [Level 2 mini-project](lesson:level-2-mini-project).
* [Sealed Types and Pattern Matching](lesson:sealed-types-and-pattern-matching): the result type and the `switch` over it.
* [Collections Framework and Lists](lesson:collections-framework-and-lists), [Sets and Maps in Depth](lesson:sets-and-maps-in-depth) and [Streams: Pipelines and Basic Operations](lesson:streams-pipelines-and-basic-operations).
* [Dates and Times](lesson:dates-and-times) and [Input and Output](lesson:input-and-output) (`Scanner`).
* [Unit Testing with JUnit 5](lesson:unit-testing-with-junit-5).

## The assignment

> **Build a console program for a small library.** It manages books and members. A member may have at most **2** books on loan, for **14 days**. A book can be on loan to only one member. A late return costs **25 cents per day** late. A member with an overdue book cannot borrow another one until it is returned. The user types commands; the program answers each one.

Commands: `add-book <isbn> <title...>`, `add-member <id> <name...>`, `checkout <member> <isbn>`, `return <member> <isbn>`, `advance <days>` (move the library's calendar forward, so that we can test late returns), `report`, `quit`.

## Step 1: Design before code

Write down the nouns and the verbs. **Nouns** (data): `Book`, `Member`, `Loan`. **Verbs** (behaviour): add a book, add a member, check out, return, report. **Rules** (the interesting part): loan limit, loan period, one borrower per book, overdue block, fine per late day.

Decisions that keep the program simple and testable:

1. **Data are records**: immutable, with `equals`, `hashCode` and `toString` for free.
2. **One `Library` class holds the rules.** It knows nothing about the console, so tests can call it directly. Everything it needs from the outside, the current date, is passed in as a `Supplier<LocalDate>` (an injected clock), never read from `LocalDate.now()`.
3. **Every operation returns an `Outcome`**, a sealed interface with two cases, `Done(message)` and `Refused(reason)`. Business refusals ("limit reached") are *expected*, not exceptional, so they are values, and the compiler forces the caller to handle both cases.
4. **The console is a thin shell**: read a line, split it, call the library, print the outcome. Bad input never crashes the program.
5. **Money is an integer number of cents**, never a `double` (see [Operators and Expressions](lesson:operators-and-expressions)).

```text
 stdin  ->  command parser  ->  Library (rules)  ->  Outcome  ->  printed line
            (Main.main)         add/checkout/return    Done | Refused
                                    |
                      books, members, loans (maps)
```

## Step 2: The complete program

```java title="The library console app" stdin="add-book 111 Effective Java\nadd-book 222 Clean Code\nadd-book 333 Refactoring\nadd-member m1 Ann\ncheckout m1 111\ncheckout m1 222\ncheckout m1 333\ncheckout m2 333\nadvance 20\ncheckout m1 333\nreturn m1 111\nreturn m1 111\nreturn m1 222\ncheckout m1 333\nfrobnicate\ncheckout m1\nreport\nquit\n"
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Scanner;
import java.util.function.Supplier;

public class Main {
    // --- data -------------------------------------------------------------
    record Book(String isbn, String title) {
    }

    record Member(String id, String name) {
    }

    record Loan(String isbn, String memberId, LocalDate dueDate) {
    }

    // --- results: refusals are values, not exceptions ------------------------
    sealed interface Outcome permits Done, Refused {
    }

    record Done(String message) implements Outcome {
    }

    record Refused(String reason) implements Outcome {
    }

    // --- the rules, free of any input or output --------------------------------
    static class Library {
        static final int MAX_LOANS = 2;
        static final int LOAN_DAYS = 14;
        static final int FINE_CENTS_PER_DAY = 25;

        private final Map<String, Book> books = new LinkedHashMap<>();
        private final Map<String, Member> members = new LinkedHashMap<>();
        private final Map<String, Loan> loansByIsbn = new LinkedHashMap<>();
        private final Supplier<LocalDate> today;

        Library(Supplier<LocalDate> today) {
            this.today = today;
        }

        Outcome addBook(String isbn, String title) {
            if (books.containsKey(isbn)) {
                return new Refused("book " + isbn + " already exists");
            }
            books.put(isbn, new Book(isbn, title));
            return new Done("added book " + title);
        }

        Outcome addMember(String id, String name) {
            if (members.putIfAbsent(id, new Member(id, name)) != null) {
                return new Refused("member " + id + " already exists");
            }
            return new Done("added member " + name);
        }

        Outcome checkout(String memberId, String isbn) {
            Member member = members.get(memberId);
            Book book = books.get(isbn);
            if (member == null) {
                return new Refused("unknown member " + memberId);
            }
            if (book == null) {
                return new Refused("unknown book " + isbn);
            }
            if (loansByIsbn.containsKey(isbn)) {
                return new Refused(book.title() + " is already on loan");
            }
            List<Loan> current = loansOf(memberId);
            if (current.size() >= MAX_LOANS) {
                return new Refused(member.name() + " already has " + MAX_LOANS + " books");
            }
            if (current.stream().anyMatch(loan -> loan.dueDate().isBefore(today.get()))) {
                return new Refused(member.name() + " has an overdue book");
            }
            LocalDate due = today.get().plusDays(LOAN_DAYS);
            loansByIsbn.put(isbn, new Loan(isbn, memberId, due));
            return new Done(member.name() + " borrowed " + book.title() + ", due " + due);
        }

        Outcome giveBack(String memberId, String isbn) {
            Loan loan = loansByIsbn.get(isbn);
            if (loan == null || !loan.memberId().equals(memberId)) {
                return new Refused("no such loan: " + memberId + " / " + isbn);
            }
            loansByIsbn.remove(isbn);
            long daysLate = Math.max(0, ChronoUnit.DAYS.between(loan.dueDate(), today.get()));
            long fine = daysLate * FINE_CENTS_PER_DAY;
            String title = books.get(isbn).title();
            return new Done(fine == 0 ? "returned " + title : "returned " + title + ", " + daysLate + " days late, fine " + money(fine));
        }

        List<String> report() {
            List<String> lines = new ArrayList<>();
            for (Book book : books.values()) {
                Loan loan = loansByIsbn.get(book.isbn());
                if (loan == null) {
                    lines.add(book.title() + ": available");
                } else {
                    String overdue = loan.dueDate().isBefore(today.get()) ? " (overdue)" : "";
                    lines.add(book.title() + ": on loan to " + members.get(loan.memberId()).name() + ", due " + loan.dueDate() + overdue);
                }
            }
            return lines;
        }

        private List<Loan> loansOf(String memberId) {
            return loansByIsbn.values().stream().filter(loan -> loan.memberId().equals(memberId)).toList();
        }

        static String money(long cents) {
            return String.format("%d.%02d", cents / 100, cents % 100);
        }
    }

    // --- the thin console shell -------------------------------------------------
    static LocalDate today = LocalDate.of(2025, 1, 1);

    static Outcome execute(Library library, String line) {
        String[] part = line.trim().split("\\s+", 3);
        try {
            return switch (part[0]) {
                case "add-book" -> library.addBook(part[1], part[2]);
                case "add-member" -> library.addMember(part[1], part[2]);
                case "checkout" -> library.checkout(part[1], part[2]);
                case "return" -> library.giveBack(part[1], part[2]);
                case "advance" -> {
                    today = today.plusDays(Integer.parseInt(part[1]));
                    yield new Done("today is " + today);
                }
                default -> new Refused("unknown command '" + part[0] + "'");
            };
        } catch (ArrayIndexOutOfBoundsException e) {
            return new Refused("missing arguments for '" + part[0] + "'");
        } catch (NumberFormatException e) {
            return new Refused("not a number: " + part[1]);
        }
    }

    public static void main(String[] args) {
        Library library = new Library(() -> today);
        try (Scanner in = new Scanner(System.in)) {
            while (in.hasNextLine()) {
                String line = in.nextLine();
                if (line.isBlank()) {
                    continue;
                }
                if (line.trim().equals("quit")) {
                    System.out.println("bye");
                    break;
                }
                if (line.trim().equals("report")) {
                    library.report().forEach(l -> System.out.println("  " + l));
                    continue;
                }
                Outcome outcome = execute(library, line);
                System.out.println(switch (outcome) {
                    case Done d -> "OK       " + d.message();
                    case Refused r -> "REFUSED  " + r.reason();
                });
            }
        }
    }
}
```
```output
OK       added book Effective Java
OK       added book Clean Code
OK       added book Refactoring
OK       added member Ann
OK       Ann borrowed Effective Java, due 2025-01-15
OK       Ann borrowed Clean Code, due 2025-01-15
REFUSED  Ann already has 2 books
REFUSED  unknown member m2
OK       today is 2025-01-21
REFUSED  Ann already has 2 books
OK       returned Effective Java, 6 days late, fine 1.50
REFUSED  no such loan: m1 / 111
OK       returned Clean Code, 6 days late, fine 1.50
OK       Ann borrowed Refactoring, due 2025-02-04
REFUSED  unknown command 'frobnicate'
REFUSED  missing arguments for 'checkout'
  Effective Java: available
  Clean Code: available
  Refactoring: on loan to Ann, due 2025-02-04
bye
```
> Read the transcript against the rules. Ann may borrow two books but not a third. After 20 days both books are overdue; she cannot borrow while she holds them (here the limit message appears first, because it is checked first, which is a design decision worth noticing). Returning a book computes the fine from the due date: 6 days late at 25 cents is 1.50. Only after both books are returned can she borrow again. Typing nonsense does not crash the program: each failure is reported as a refusal. The program has no exceptions in the business logic at all; the only try/catch is in the parser, where bad input is a normal occurrence.

## Step 3: How the pieces fit

**Why records.** `Book`, `Member` and `Loan` have no behaviour of their own; they carry data. A record gives immutability (so a `Loan` can never change under your feet) and a readable `toString` for debugging.

**Why a sealed `Outcome`.** The alternative designs all have a flaw: returning `boolean` loses the reason; returning `null` invites `NullPointerException`; throwing an exception for "limit reached" makes normal business flow look like an error and costs a stack trace each time. With a sealed interface the `switch` in `main` is *exhaustive*: if you add a third case, say `Warning`, the compiler marks every `switch` that forgot to handle it.

**Why the clock is a `Supplier<LocalDate>`.** The rules depend on today's date. If `Library` called `LocalDate.now()` itself, you could only test late fines by waiting two weeks. Injecting the date source makes time a parameter: the console shell advances a variable, tests use a fixed date, production would pass `LocalDate::now`. This is dependency injection in its simplest form ([Composition and SOLID](lesson:composition-and-solid)).

**Why the `Library` class does not print.** Anything that prints or reads is hard to test and hard to reuse. Because `Library` only returns values, the same class could serve a web API (next capstone) without a change.

**Data structure choices.** `LinkedHashMap` keeps insertion order (so the report is in the order books were added) and gives O(1) lookup by ISBN. Loans are indexed by ISBN because the main question is "is this book on loan?"; finding a member's loans is a stream over the values, which is fine at this size (an index by member would be the first thing to add for a large library; see [Performance and Profiling](lesson:performance-and-profiling) for how to decide with measurements).

## Step 4: Tests

A rule that is not tested is a rule that will break. Because the rules live in `Library`, the tests need no console. Each test arranges a library with a controllable date, acts, and asserts. (The test file below contains the same classes as the program so that it is a self-contained sample; in a project they would be in their own files and the tests in `src/test/java`, see [Build Tools](lesson:build-tools-maven-and-gradle).)

```java title="Tests for the library rules" junit deps="junit"
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Supplier;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class LibraryTest {
    sealed interface Outcome permits Done, Refused {
    }

    record Done(String message) implements Outcome {
    }

    record Refused(String reason) implements Outcome {
    }

    record Loan(String memberId, LocalDate dueDate) {
    }

    // The rules under test, condensed to the parts the tests need
    static class Library {
        private final Map<String, Loan> loans = new HashMap<>();
        private final Supplier<LocalDate> today;

        Library(Supplier<LocalDate> today) {
            this.today = today;
        }

        Outcome checkout(String member, String isbn) {
            if (loans.containsKey(isbn)) {
                return new Refused("already on loan");
            }
            long count = loans.values().stream().filter(l -> l.memberId().equals(member)).count();
            if (count >= 2) {
                return new Refused("limit reached");
            }
            loans.put(isbn, new Loan(member, today.get().plusDays(14)));
            return new Done("borrowed");
        }

        Outcome giveBack(String member, String isbn) {
            Loan loan = loans.remove(isbn);
            if (loan == null) {
                return new Refused("no such loan");
            }
            long late = Math.max(0, ChronoUnit.DAYS.between(loan.dueDate(), today.get()));
            return new Done("fine " + late * 25);
        }
    }

    LocalDate today;
    Library library;

    @BeforeEach
    void setUp() {
        today = LocalDate.of(2025, 1, 1);
        library = new Library(() -> today);                       // time is a variable we control
    }

    @Test
    void aBookCanOnlyBeBorrowedOnce() {
        library.checkout("ann", "111");
        assertEquals(new Refused("already on loan"), library.checkout("bob", "111"));
    }

    @Test
    void lateReturnCostsTwentyFiveCentsPerDay() {
        library.checkout("ann", "111");
        today = today.plusDays(14 + 6);                           // six days after the due date
        assertEquals(new Done("fine 150"), library.giveBack("ann", "111"));
    }

    @Test
    void memberLimitIsTwo() {
        library.checkout("ann", "111");
        library.checkout("ann", "222");
        assertEquals(new Refused("limit reached"), library.checkout("ann", "333"));
    }

    @Test
    void returningOnTheDueDateIsFree() {
        library.checkout("ann", "111");
        today = today.plusDays(14);
        assertEquals(new Done("fine 0"), library.giveBack("ann", "111"));
    }

    @Test
    void returningUnknownLoanIsRefused() {
        assertInstanceOf(Refused.class, library.giveBack("ann", "999"));
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ LibraryTest ✔
│     ├─ aBookCanOnlyBeBorrowedOnce() ✔
│     ├─ lateReturnCostsTwentyFiveCentsPerDay() ✔
│     ├─ memberLimitIsTwo() ✔
│     ├─ returningOnTheDueDateIsFree() ✔
│     └─ returningUnknownLoanIsRefused() ✔
└─ JUnit Vintage ✔
[         5 tests found           ]
[         5 tests successful      ]
[         0 tests failed          ]
```
> Records implement equals, so a test can compare a whole Outcome with assertEquals instead of checking strings with contains. The boundary test (returning exactly on the due date is free) is the kind of test that catches off-by-one errors in date arithmetic. Notice that no test needed a console, a file or a real clock.

## Step 5: Where to take it next

Pick one at a time, and write the test first.

1. **Persistence**: save and load the library as JSON or CSV with [NIO.2](lesson:files-io-and-nio2), or in a database with [JDBC](lesson:jdbc-and-relational-databases). Introduce a `LibraryRepository` interface so that `Library` does not change.
2. **Search**: find books by title fragment with a [stream and a regular expression](lesson:regular-expressions); a `Comparator` for sorting reports ([Sorting](lesson:sorting-comparable-and-comparator)).
3. **Reservations**: a queue of waiting members per book ([Queues and Deques](lesson:queues-deques-and-priority-queues)); when a book is returned, the first in the queue gets it.
4. **A web API**: the same `Library` behind REST controllers, as in the next capstone.
5. **Concurrency**: two librarians use the program at once. What breaks in `checkout`? (Hint: check-then-act on a `HashMap`; see [Synchronization](lesson:synchronization-and-the-memory-model) and the third capstone.)
6. **Logging and configuration**: loan period and fine as configuration, events written with SLF4J ([Logging](lesson:logging-in-java)).

## Common mistakes and gotchas

**Putting everything in `main`.** A 300-line `main` mixes parsing, rules and printing and cannot be tested. Separate them early.

**Reading `LocalDate.now()` (or `new Random()`, or `System.currentTimeMillis()`) inside business logic.** The result cannot be tested deterministically. Inject it.

**Using `double` for money.** `0.1 + 0.2 != 0.3`. Use integer cents or `BigDecimal`.

**Exceptions for expected outcomes.** "Limit reached" is not an error; modelling it as a value keeps the happy path and the business rules explicit.

**Trusting input.** Every `part[1]` can be missing and every number can be garbage; the shell converts those failures into refusals instead of stack traces.

**Mutable shared state exposed to callers.** `Library` never returns its internal maps; it returns copies (`toList()`) or strings.

**Scattering magic numbers.** `14`, `2` and `25` appear once, as named constants.

**Testing only the happy path.** The valuable tests are the boundaries: exactly on the due date, exactly at the limit, the unknown id.

**Forgetting the order of checks.** In `checkout` the limit is tested before the overdue rule, which changes which message the user sees. Decide the order on purpose and write a test for it.

## Under the hood

**Records and `switch`.** A record compiles to a final class with private final fields, accessors, and `equals`/`hashCode`/`toString` generated through an `invokedynamic` call to `ObjectMethods`. The pattern `switch (outcome)` over a sealed interface compiles to a type switch (`invokedynamic` to `SwitchBootstraps.typeSwitch`); because the interface is sealed, the compiler knows the full list of subtypes and checks exhaustiveness, and the compiler inserts a `MatchException` default that can only occur when the hierarchy was changed after compiling (see [Sealed Types and Pattern Matching](lesson:sealed-types-and-pattern-matching)).

**`LinkedHashMap`.** A hash table whose entries are additionally linked in a doubly linked list in insertion order. Lookup is O(1) like `HashMap`; iteration follows the list, which is why the report is stable ([Collections internals](lesson:sets-and-maps-in-depth)).

**`ChronoUnit.DAYS.between`.** Counts whole days between two `LocalDate`s using epoch-day arithmetic, so month lengths and leap years need no special handling ([Dates and Times](lesson:dates-and-times)).

**The `Supplier<LocalDate>` lambda.** `() -> today` captures the *static field*, not a copy, so each call sees the current value; a lambda cannot capture a local variable that changes, which is why the shell keeps `today` in a field ([Lambdas](lesson:lambdas-and-functional-interfaces)).

## Best practices

* **Separate concerns**: data (records), rules (service), interface (shell). Each can change and be tested alone.
* **Make illegal states unrepresentable**: immutable records, sealed result types, no `null` returns.
* **Inject what you cannot control**: time, randomness, files, network.
* **Test the rules, especially the boundaries**, and name tests after the behaviour.
* **Keep functions small and names honest**; write the commit that adds a feature together with its test.
* **Grow in small steps**: get the smallest version working, then add one rule at a time.

## Practice

**Exercise 1.** Add a **renew** command that extends a loan by 14 days, but only if the loan is not overdue and was not renewed before. Describe what data and which checks you need before writing code.

:::solution
`Loan` needs a `renewed` flag (a boolean component; records are immutable, so renewing replaces the loan by a new one with the new due date and `renewed = true`). Checks, in order: the loan exists and belongs to the member; it is not overdue (`dueDate` not before today); it has not been renewed yet. Return `Done` with the new date, or `Refused` with the matching reason. Write one test per refusal and one for the success.
:::

**Exercise 2.** Why does `execute` catch `NumberFormatException` for `advance abc` but `Library` itself never throws it? Where should input validation live?

:::solution
Converting text to numbers is the job of the **input layer**, which is the only place that deals with raw strings; the rules layer receives typed values. Validating at the boundary keeps the business class simple and reusable (a REST controller would validate its JSON the same way, with Bean Validation).
:::

**Exercise 3.** Write the missing JUnit test: a member with an overdue book cannot borrow, but can borrow again after returning it. (Use the condensed `Library` of the test sample extended with the overdue rule, or write the test against your own version.)

:::hint
Check out a book, advance the clock by 15 days, expect `Refused`; give the book back (a fine is due), then check out another book and expect `Done`.
:::

:::solution
```java title="The overdue rule under test" junit deps="junit"
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;

public class OverdueRuleTest {
    record Loan(String memberId, LocalDate due) {
    }

    static class Library {
        private final Map<String, Loan> loans = new HashMap<>();
        private final Supplier<LocalDate> today;

        Library(Supplier<LocalDate> today) {
            this.today = today;
        }

        String checkout(String member, String isbn) {
            boolean overdue = loans.values().stream()
                    .anyMatch(l -> l.memberId().equals(member) && l.due().isBefore(today.get()));
            if (overdue) {
                return "refused: overdue";
            }
            loans.put(isbn, new Loan(member, today.get().plusDays(14)));
            return "ok";
        }

        void giveBack(String isbn) {
            loans.remove(isbn);
        }
    }

    @Test
    void overdueBlocksBorrowingUntilReturned() {
        LocalDate[] today = {LocalDate.of(2025, 1, 1)};
        Library library = new Library(() -> today[0]);

        assertEquals("ok", library.checkout("ann", "111"));
        today[0] = today[0].plusDays(15);                          // one day overdue
        assertEquals("refused: overdue", library.checkout("ann", "222"));

        library.giveBack("111");
        assertEquals("ok", library.checkout("ann", "222"));
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ OverdueRuleTest ✔
│     └─ overdueBlocksBorrowingUntilReturned() ✔
└─ JUnit Vintage ✔
[         1 tests found           ]
[         1 tests successful      ]
[         0 tests failed          ]
```
A one-element array is the usual trick for a mutable variable that a lambda must capture.
:::

**Exercise 4.** The report is built with a `for` loop. Rewrite `report()` so that books are sorted by title, using a stream and a `Comparator`. What changes in the output of the transcript?

:::solution
```text
List<String> report() {
    return books.values().stream()
            .sorted(java.util.Comparator.comparing(Book::title))
            .map(this::describe)       // describe(Book) holds the if/else of the loop body
            .toList();
}
```
The lines would appear alphabetically: Clean Code, Effective Java, Refactoring. Before, they were in insertion order (Effective Java, Clean Code, Refactoring). Moving the per-book text into a `describe` method keeps both versions readable.
:::

**Mini-challenge: a reservation queue.** Add a `reserve <member> <isbn>` command: if the book is available it is refused ("just borrow it"), otherwise the member is added to a FIFO queue for that book (a member can be in the queue only once). When the book is returned, the report shows `reserved by <name>` for it, and the next `checkout` of that book is only allowed for the first member in the queue. Write the design in a few sentences first (which data, which rules), then implement `reserve` and the extra check as a small program or an extension of the capstone, with at least three tests: queue order, duplicate reservation, and a non-first member being refused.

:::solution
Design: a `Map<String, Deque<String>> waiting` from ISBN to member ids (`ArrayDeque`, FIFO). `reserve`: unknown member/book → `Refused`; book not on loan → `Refused("available, just borrow it")`; member already in the deque (or already the borrower) → `Refused`; otherwise `addLast`, `Done("position n")`. `checkout`: if the book has a non-empty waiting list and the head is not the member → `Refused("reserved by <name>")`; if the head *is* the member, `pollFirst()` it and continue with the normal rules. The data structure is the whole idea: the deque preserves arrival order, and `peekFirst` answers "whose turn is it?" in O(1). A compact runnable core of the rule:

```java title="The reservation queue rule" junit deps="junit"
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class ReservationTest {
    static class Reservations {
        private final Map<String, Deque<String>> waiting = new HashMap<>();

        String reserve(String member, String isbn) {
            Deque<String> queue = waiting.computeIfAbsent(isbn, k -> new ArrayDeque<>());
            if (queue.contains(member)) {
                return "refused: already waiting";
            }
            queue.addLast(member);
            return "position " + queue.size();
        }

        String mayBorrow(String member, String isbn) {
            Deque<String> queue = waiting.getOrDefault(isbn, new ArrayDeque<>());
            if (queue.isEmpty()) {
                return "ok";
            }
            if (!queue.peekFirst().equals(member)) {
                return "refused: reserved by " + queue.peekFirst();
            }
            queue.pollFirst();
            return "ok";
        }
    }

    @Test
    void duplicateReservationIsRefused() {
        Reservations r = new Reservations();
        r.reserve("ann", "111");
        assertEquals("refused: already waiting", r.reserve("ann", "111"));
    }

    @Test
    void firstInQueueMayBorrowOthersMayNot() {
        Reservations r = new Reservations();
        r.reserve("ann", "111");
        r.reserve("bob", "111");
        assertEquals("refused: reserved by ann", r.mayBorrow("bob", "111"));
        assertEquals("ok", r.mayBorrow("ann", "111"));
        assertEquals("ok", r.mayBorrow("bob", "111"));            // bob is first now
    }

    @Test
    void queueKeepsArrivalOrder() {
        Reservations r = new Reservations();
        assertEquals("position 1", r.reserve("ann", "111"));
        assertEquals("position 2", r.reserve("bob", "111"));
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ ReservationTest ✔
│     ├─ duplicateReservationIsRefused() ✔
│     ├─ firstInQueueMayBorrowOthersMayNot() ✔
│     └─ queueKeepsArrivalOrder() ✔
└─ JUnit Vintage ✔
[         3 tests found           ]
[         3 tests successful      ]
[         0 tests failed          ]
```
:::

## Quick quiz

**1.** Why does the `Library` class receive a `Supplier<LocalDate>` instead of calling `LocalDate.now()`?

:::answer
So that time becomes a parameter: tests and the demo shell can control the date, which makes rules about due dates and fines testable without waiting.
:::

**2.** Why is `Outcome` a sealed interface with records instead of throwing exceptions for refusals?

:::answer
Refusals are expected business results; values keep the control flow explicit, avoid stack-trace costs, and the compiler checks that every `switch` handles all cases.
:::

**3.** Why is money stored as integer cents?

:::answer
Binary floating point cannot represent most decimal fractions exactly, so sums accumulate errors; integers (or `BigDecimal`) are exact.
:::

**4.** Which part of the program should contain input validation, and why?

:::answer
The outer shell (parser/controller): it converts raw text into typed values and reports bad input as refusals, so that the rule classes only handle valid, typed data and can be reused behind other interfaces.
:::

**5.** What kind of test finds off-by-one errors in date rules?

:::answer
Boundary tests: for example returning exactly on the due date (no fine) and one day after (one day's fine).
:::

## Interview corner

* Walk me through how you would design a library system. (Classic take-home and LLD question.) *Nouns and verbs, entities, rules in a service, interfaces for storage, tests; then concurrency and persistence as extensions.*
* How do you make code that depends on the current time testable? *Inject a `Clock` or `Supplier`.*
* Exceptions versus result types for business errors? *Expected outcomes as values, exceptional conditions as exceptions.*
* Why immutable records for domain data? *Safety, thread safety, simple equality.*
* How would you make this thread-safe? *Synchronize or lock the library as a unit, or use a database transaction; check-then-act must be atomic.*
* What would you change to support a million books? *Indexes, a database, pagination, caching.*
* What tests would you write first? *The rules' boundaries.*

## Summary

* A good small project separates **data** (records), **rules** (a service with no I/O) and the **shell** (parsing and printing).
* A **sealed result type** makes expected refusals explicit and the `switch` over them exhaustive.
* **Inject** what you cannot control (the clock), keep money in **integers**, and validate input at the boundary.
* **Tests** on the rules' boundaries are what let you change the code later.
* The same core class can later sit behind a database, a web API or several threads; the next capstone does the first two.

Next: [Capstone 2 - A Task Manager REST API](lesson:capstone-task-manager-rest-api).

## References

* [Java SE 25 API: `java.time`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/package-summary.html) and [`java.util.Scanner`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Scanner.html)
* [JEP 409: Sealed Classes](https://openjdk.org/jeps/409), [JEP 395: Records](https://openjdk.org/jeps/395), [JEP 441: Pattern Matching for switch](https://openjdk.org/jeps/441)
* Robert C. Martin, *Clean Code* (book), chapters on functions and error handling
* Gerard Meszaros, *xUnit Test Patterns* (book)
