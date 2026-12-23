---
title: Unit Testing with JUnit 5
description: Write fast, readable automated tests with JUnit 5, assertions, lifecycle, parameterized and nested tests, and learn how to design code that is easy to test.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 51
---

## Why this matters

Code that is not tested is code you are afraid to change. Automated tests let you refactor, upgrade a library or fix a bug and know within seconds whether you broke something. Every professional Java project has a test suite, every CI pipeline runs it, and every interview for a developer role asks about it ("what is a unit test?", "how do you test exceptions?", "what makes code hard to test?"). **JUnit 5** is the standard framework, used by Spring Boot, Maven and Gradle projects alike.

## Prerequisites

* [Exceptions](lesson:exceptions): you will assert that exceptions are thrown.
* [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces): many assertions take lambdas.
* [Records](lesson:records) and [Composition and SOLID](lesson:composition-and-solid): testable design.
* [Packaging and Tooling](lesson:packaging-and-tooling): class path, jars, and compiling against libraries.

## Concept: What a unit test is

A **unit test** is a small program that calls a piece of your code (a method or a class, the *unit*) with known input and checks that the result is what you expect. It must be:

* **Fast**: milliseconds. A suite of thousands runs on every save.
* **Isolated**: no database, network, clock or file system (or they are replaced, see the next lesson). A unit test fails only when the unit is wrong.
* **Repeatable**: the same result every time, on every machine.
* **Self-checking**: it passes or fails by itself; nobody has to read the output.
* **Focused**: one behaviour per test, with a name that says which.

Tests sit in a pyramid: many unit tests at the bottom, fewer **integration tests** (several parts together, maybe a real database), and a few **end-to-end tests** (the whole system) at the top. Higher levels are slower and more fragile, so keep most of your checks low.

Each test follows **Arrange, Act, Assert** (also called Given, When, Then): set up the objects, call the code, check the outcome.

## Concept: JUnit 5 in one page

JUnit 5 is made of three parts: the **Platform** (launches tests, used by IDEs and build tools), **Jupiter** (the API you write tests with: `org.junit.jupiter.api`) and **Vintage** (runs old JUnit 4 tests). You write Jupiter tests:

| Annotation | Meaning |
|---|---|
| `@Test` | a test method (no parameters, no return value, may be package-private) |
| `@DisplayName("...")` | readable name in reports |
| `@BeforeEach` / `@AfterEach` | run before and after every test |
| `@BeforeAll` / `@AfterAll` | once per class (static methods by default) |
| `@Disabled` | skip, with a reason |
| `@Nested` | an inner class that groups tests |
| `@ParameterizedTest` | the same test with several inputs |
| `@Tag("slow")` | label tests to include or exclude |
| `@Timeout` | fail when too slow |

Assertions live in `org.junit.jupiter.api.Assertions`: `assertEquals(expected, actual)` (expected first!), `assertTrue`, `assertNull`, `assertSame`, `assertThrows`, `assertAll`, `assertTimeout`, `fail`.

## Concept: Testing with a library on the class path

The samples in this lesson use the JUnit **console launcher** jar. They are compiled and run for real by the course tooling, and the reports shown are the tree view that the launcher prints (timings are left out). In your own projects a build tool (Maven or Gradle, see the build tools lesson) downloads JUnit and runs the tests for you, and your IDE shows the same tree with green and red marks.

## Code examples

### Your first tests

```java title="Arrange, Act, Assert" junit deps="junit"
import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class CalculatorTest {

    @Test
    void addsTwoNumbers() {
        Calculator calculator = new Calculator();           // arrange
        int result = calculator.add(2, 3);                  // act
        assertEquals(5, result);                            // assert: expected first, actual second
    }

    @Test
    @DisplayName("dividing by zero is rejected")
    void divisionByZeroThrows() {
        Calculator calculator = new Calculator();
        ArithmeticException e = assertThrows(ArithmeticException.class, () -> calculator.divide(1, 0));
        assertEquals("division by zero", e.getMessage());
    }

    @Test
    void groupsSeveralAssertions() {
        Calculator calculator = new Calculator();
        assertAll("basic operations",
                () -> assertEquals(6, calculator.multiply(2, 3)),
                () -> assertEquals(-1, calculator.add(2, -3)),
                () -> assertEquals(2, calculator.divide(7, 3)));
    }
}

class Calculator {
    int add(int a, int b) {
        return a + b;
    }

    int multiply(int a, int b) {
        return a * b;
    }

    int divide(int a, int b) {
        if (b == 0) {
            throw new ArithmeticException("division by zero");
        }
        return a / b;
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ CalculatorTest ✔
│     ├─ addsTwoNumbers() ✔
│     ├─ dividing by zero is rejected ✔
│     └─ groupsSeveralAssertions() ✔
└─ JUnit Vintage ✔
[         3 tests found           ]
[         3 tests successful      ]
[         0 tests failed          ]
```
> Each @Test method is run on a fresh instance of the test class, so tests cannot leak state into each other. assertEquals takes the expected value first, which matters because failure messages say "expected: <5> but was: <4>". assertThrows returns the exception so you can check its message, and assertAll runs every assertion and reports all failures instead of stopping at the first. The ordering annotation only makes this report stable; tests must never depend on the order.

### Reading a failing test

```java title="What a failure looks like" junit throws deps="junit"
import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class DiscountTest {

    @Test
    void tenPercentOffTwoHundred() {
        assertEquals(180, Discount.apply(200, 10));
    }

    @Test
    void buggyRounding() {
        assertEquals(89.99, Discount.apply(99.99, 10), "price after 10% off");
    }

    @Test
    void nullPriceIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> Discount.apply(-1, 10));
    }
}

class Discount {
    static double apply(double price, int percent) {
        if (price < 0) {
            throw new IllegalArgumentException("negative price");
        }
        return price - price * percent / 100;
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ DiscountTest ✔
│     ├─ buggyRounding() ✘ price after 10% off ==> expected: <89.99> but was: <89.991>
│     ├─ nullPriceIsRejected() ✔
│     └─ tenPercentOffTwoHundred() ✔
└─ JUnit Vintage ✔
[         3 tests found           ]
[         2 tests successful      ]
[         1 tests failed          ]
```
> The failed test shows the message you gave, then expected and actual. The test is wrong rather than the code here: floating-point results are rarely exact, so compare doubles with a tolerance, assertEquals(89.99, actual, 0.01). (The method name nullPriceIsRejected is also misleading: it tests a negative price. Test names are documentation, so keep them honest.)

### Lifecycle callbacks

```java title="Order of the callbacks" junit deps="junit"
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class LifecycleTest {
    static StringBuilder log = new StringBuilder();
    int instanceCounter = 0;

    @BeforeAll
    static void beforeAll() {
        log.append("beforeAll ");
    }

    @BeforeEach
    void beforeEach() {
        log.append("beforeEach ");
    }

    @AfterEach
    void afterEach() {
        log.append("afterEach ");
    }

    @AfterAll
    static void afterAll() {
        log.append("afterAll");
        System.out.println(log);
    }

    @Test
    void first() {
        instanceCounter++;
        log.append("[first:" + instanceCounter + "] ");
    }

    @Test
    void second() {
        instanceCounter++;
        log.append("[second:" + instanceCounter + "] ");
    }
}
```
```output
beforeAll beforeEach [first:1] afterEach beforeEach [second:1] afterEach afterAll
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ LifecycleTest ✔
│     ├─ first() ✔
│     └─ second() ✔
└─ JUnit Vintage ✔
[         2 tests found           ]
[         2 tests successful      ]
[         0 tests failed          ]
```
> The first line is printed by the test class itself. BeforeAll and AfterAll run once; BeforeEach and AfterEach wrap every test. The counter is 1 in both tests because JUnit creates a new instance of the class per test method, which is the reason tests are independent. Use BeforeEach to build fresh objects and AfterEach to release resources (files, ports, threads).

### Parameterized tests

```java title="One test, many inputs" junit deps="junit"
import static org.junit.jupiter.api.Assertions.*;

import java.util.stream.Stream;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.TestMethodOrder;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class PasswordTest {

    @ParameterizedTest
    @ValueSource(strings = {"Abcdef12", "Zz9Zz9Zz9", "correctHorse1"})
    void acceptsStrongPasswords(String password) {
        assertTrue(Password.isStrong(password));
    }

    @ParameterizedTest(name = "\"{0}\" is rejected because: {1}")
    @CsvSource({
            "short1A, too short",
            "alllowercase1, no upper case letter",
            "NoDigitsHere, no digit"
    })
    void rejectsWeakPasswords(String password, String reason) {
        assertFalse(Password.isStrong(password), reason);
    }

    static Stream<Arguments> lengths() {
        return Stream.of(Arguments.of("", 0), Arguments.of("abc", 3), Arguments.of("héllo", 5));
    }

    @ParameterizedTest
    @MethodSource("lengths")
    void lengthOfText(String text, int expected) {
        assertEquals(expected, text.length());
    }
}

class Password {
    static boolean isStrong(String p) {
        return p.length() >= 8
                && p.chars().anyMatch(Character::isUpperCase)
                && p.chars().anyMatch(Character::isDigit);
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ PasswordTest ✔
│     ├─ acceptsStrongPasswords(String) ✔
│     │  ├─ [1] Abcdef12 ✔
│     │  ├─ [2] Zz9Zz9Zz9 ✔
│     │  └─ [3] correctHorse1 ✔
│     ├─ lengthOfText(String, int) ✔
│     │  ├─ [1] , 0 ✔
│     │  ├─ [2] abc, 3 ✔
│     │  └─ [3] héllo, 5 ✔
│     └─ rejectsWeakPasswords(String, String) ✔
│        ├─ "short1A" is rejected because: too short ✔
│        ├─ "alllowercase1" is rejected because: no upper case letter ✔
│        └─ "NoDigitsHere" is rejected because: no digit ✔
└─ JUnit Vintage ✔
[         9 tests found           ]
[         9 tests successful      ]
[         0 tests failed          ]
```
> A parameterized test runs once per argument set and reports each as its own test, so one bad input does not hide the others. @ValueSource gives single values, @CsvSource several columns (inline CSV), @MethodSource anything you can build with a stream, and @EnumSource and @NullAndEmptySource exist too. This is the best way to cover boundary values (empty, one, many, maximum) without copying test code.

### Grouping with @Nested and skipping

```java title="Nested test classes" junit deps="junit"
import static org.junit.jupiter.api.Assertions.*;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.EmptyStackException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

@DisplayName("A stack")
@TestMethodOrder(MethodOrderer.MethodName.class)
public class StackTest {
    Stack<String> stack;

    @BeforeEach
    void createStack() {
        stack = new Stack<>();
    }

    @Test
    void startsEmpty() {
        assertTrue(stack.isEmpty());
    }

    @Nested
    @DisplayName("after pushing an element")
    @TestMethodOrder(MethodOrderer.MethodName.class)
    class AfterPush {
        @BeforeEach
        void push() {
            stack.push("a");
        }

        @Test
        void isNotEmpty() {
            assertFalse(stack.isEmpty());
        }

        @Test
        void popReturnsTheElement() {
            assertEquals("a", stack.pop());
            assertTrue(stack.isEmpty());
        }
    }

    @Test
    void popOnEmptyThrows() {
        assertThrows(EmptyStackException.class, () -> stack.pop());
    }

    @Test
    @Disabled("not implemented yet")
    void supportsPeek() {
        fail("later");
    }
}

class Stack<T> {
    private final Deque<T> items = new ArrayDeque<>();

    void push(T item) {
        items.push(item);
    }

    T pop() {
        if (items.isEmpty()) {
            throw new EmptyStackException();
        }
        return items.pop();
    }

    boolean isEmpty() {
        return items.isEmpty();
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ A stack ✔
│     ├─ popOnEmptyThrows() ✔
│     ├─ startsEmpty() ✔
│     ├─ supportsPeek() ↷ not implemented yet
│     └─ after pushing an element ✔
│        ├─ isNotEmpty() ✔
│        └─ popReturnsTheElement() ✔
└─ JUnit Vintage ✔
[         5 tests found           ]
[         4 tests successful      ]
[         0 tests failed          ]
```
> The report lists the methods of the outer class first and the nested classes last. Nested classes share the outer BeforeEach, then add their own set-up, which makes it easy to describe behaviour in states ("an empty stack ...", "after pushing ..."). Disabled tests are listed as skipped with the reason, so they are not forgotten (the console launcher counts them as neither successful nor failed).

## What to test, and how to name it

**Test behaviour, not implementation.** Assert what the unit promises (return values, state changes, exceptions), not which private methods it calls. Tests tied to the internals break on every refactoring.

**Cover the boundaries.** Empty, one element, the maximum, null (if allowed), negative, the first and last valid values, and the first invalid value. Bugs live at the edges.

**Name tests as sentences.** `popOnEmptyStackThrows`, `rejectsPasswordsShorterThanEight`. A failing report should tell you what broke without opening the code. `@DisplayName` allows prose.

**One reason to fail.** A test with ten unrelated assertions hides which part broke; use `assertAll` for related checks of one result, and separate tests for separate behaviours.

**Design for testability.** Code is easy to test when it has no hidden dependencies: pass collaborators in through the constructor ([dependency injection](lesson:design-patterns-in-java)), avoid `static` mutable state and singletons, avoid `new` of a service deep inside a method, and take the clock or a random source as a parameter instead of calling `LocalDate.now()` everywhere. If you cannot test it without a database, the design needs a seam (an interface) at that point.

## Common mistakes and gotchas

**Arguments in the wrong order.** `assertEquals(actual, expected)` still passes or fails correctly, but the failure message reads backwards.

**Comparing doubles with `assertEquals(double, double)`.** Use the version with a delta.

**Tests that depend on each other or on order.** Each test sets up its own data; a shared static list that tests mutate causes failures that appear only in some orders.

**Using `assertTrue(a.equals(b))` or `assertTrue(x == y)`.** The failure message then says only "expected true". Prefer `assertEquals`, which prints both values.

**Catching the exception yourself** with `try`/`catch` and no `fail()`: the test passes when nothing is thrown. Use `assertThrows`.

**Testing getters and trivial code**, or the framework instead of your logic. Test decisions and calculations.

**Tests that need the network, clock, file system, random numbers, or sleeping threads.** They are slow and flaky. Replace those collaborators.

**Mixing JUnit 4 and 5.** `org.junit.Test` (4) and `org.junit.jupiter.api.Test` (5) look alike; with the wrong import the test silently does not run in a Jupiter-only setup. Check the package.

**`@BeforeAll` that is not `static`.** It fails with an error, unless the class uses `@TestInstance(Lifecycle.PER_CLASS)`.

**Ignoring flaky tests.** A test that fails "sometimes" is a bug in the test or in the code (often a race); fix or delete it, never re-run until green.

**Chasing 100% coverage.** Coverage tells you what is *not* tested, not that what is covered is tested well. A test without assertions raises coverage and proves nothing.

## Under the hood

**How JUnit finds and runs tests.** The **Platform** asks each registered **TestEngine** to *discover* tests (Jupiter scans for methods annotated with `@Test` and friends using reflection, see [Reflection and Annotations](lesson:reflection-and-annotations)), builds a tree of containers (classes) and tests (methods), and then *executes* it, sending events (started, finished, skipped, failed) to listeners that IDEs and build tools turn into reports. That is why the report above is a tree with the engines at the top.

**A fresh instance per test.** For every `@Test` method the engine creates a new instance of the test class by calling its constructor reflectively, runs `@BeforeEach`, the test and `@AfterEach`, and discards the instance. `@BeforeAll` and `@AfterAll` are static because no instance exists yet. With `@TestInstance(PER_CLASS)` one instance is shared, which allows non-static `BeforeAll` but also shares fields between tests.

**How assertions fail.** `assertEquals` throws an `AssertionFailedError`, a subclass of `Error`, not of `Exception`. The engine catches it and marks the test *failed*; any other exception thrown from a test (a `NullPointerException`, say) is an *error* in many tools but the same outcome: not green. A test that returns normally passes. That is the whole mechanism: *a test is a method that throws if something is wrong*.

**Extensions.** Jupiter is built around an extension model (`@ExtendWith`): callbacks around tests, parameter resolution, conditional execution. Mockito's `MockitoExtension` and Spring's `SpringExtension` (next lessons and the Spring modules) are such extensions; `@ParameterizedTest` is itself implemented with it.

**Parallel execution, ordering and tags.** By default tests run sequentially in a deterministic but intentionally non-obvious order; parallel execution is opt-in (`junit.jupiter.execution.parallel.enabled`). `@Tag` lets a build run only `fast` tests locally and `slow` ones on CI.

**Test source sets.** Build tools compile `src/main/java` and `src/test/java` separately: test code sees production code, but production code never sees tests or the JUnit jars, and the test classes are not packaged into the application jar.

## Best practices

* Follow **Arrange, Act, Assert** and keep tests short enough to read at a glance.
* Name tests after the behaviour, and use `@DisplayName` or nested classes for readable reports.
* Make every test **independent, fast and repeatable**; build fresh objects in `@BeforeEach`.
* Use **parameterized tests** for the same logic over many inputs, and always cover boundaries and error cases.
* Prefer **specific assertions** (`assertEquals`, `assertThrows`, `assertAll`) over `assertTrue`, and give a message when the failure would otherwise be unclear.
* **Test behaviour through the public API**; do not test private methods directly, but the public methods that use them.
* **Write the test when you find a bug**: reproduce it first (the test fails), fix it, the test passes and protects you for good.
* Run the whole suite on every commit in CI, and keep it **green**; a failing or flaky test erodes trust.
* Use coverage reports as a map of untested code, not as a goal.
* Keep production code **testable**: dependency injection, small methods, pure functions where possible, injected clocks.

## Practice

**Exercise 1.** What is wrong with this test, and what happens when it runs against a broken `reverse` that returns the input unchanged?

```java no-run
@Test
void reverses() {
    try {
        assertEquals("cba", Strings.reverse("abc"));
    } catch (AssertionError e) {
        System.out.println("failed");
    }
}
```

:::solution
The test swallows the failure: it catches the `AssertionError`, prints a message and returns normally, so JUnit records a **pass** even when `reverse` is broken. Remove the `try`/`catch` and let the assertion error propagate; if you need to check that something *is* thrown, use `assertThrows`.
:::

**Exercise 2.** Write the missing test methods for `Strings.isPalindrome(String)` (ignores case, returns `false` for `null`) as a parameterized test with at least three palindromes and three non-palindromes. Which boundary values do you include?

:::hint
Think of the empty string, a single character, even and odd lengths, mixed case, and `null` (`@NullSource`).
:::

:::solution
```java no-run
class StringsTest {
    @ParameterizedTest
    @ValueSource(strings = {"", "a", "aa", "racecar", "Level", "abba"})
    void palindromes(String text) {
        assertTrue(Strings.isPalindrome(text));
    }

    @ParameterizedTest
    @ValueSource(strings = {"ab", "abc", "palindrome"})
    void nonPalindromes(String text) {
        assertFalse(Strings.isPalindrome(text));
    }

    @ParameterizedTest
    @NullSource
    void nullIsNotAPalindrome(String text) {
        assertFalse(Strings.isPalindrome(text));
    }
}
```
The boundaries are the empty string, one character, an even and an odd length, mixed case and `null`.
:::

**Exercise 3.** Write a JUnit test class for a `Counter` with `increment()` and `value()` that verifies the initial value 0, the value after three increments, and that two different counters do not share state. Use `@BeforeEach`.

:::solution
```java title="CounterTest" junit deps="junit"
import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class CounterTest {
    Counter counter;

    @BeforeEach
    void setUp() {
        counter = new Counter();
    }

    @Test
    void startsAtZero() {
        assertEquals(0, counter.value());
    }

    @Test
    void countsIncrements() {
        counter.increment();
        counter.increment();
        counter.increment();
        assertEquals(3, counter.value());
    }

    @Test
    void countersAreIndependent() {
        Counter other = new Counter();
        counter.increment();
        assertEquals(0, other.value());
    }
}

class Counter {
    private int value;

    void increment() {
        value++;
    }

    int value() {
        return value;
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ CounterTest ✔
│     ├─ countersAreIndependent() ✔
│     ├─ countsIncrements() ✔
│     └─ startsAtZero() ✔
└─ JUnit Vintage ✔
[         3 tests found           ]
[         3 tests successful      ]
[         0 tests failed          ]
```
:::

**Exercise 4.** Why does this class need its design changed before it can be unit-tested, and how?

```java no-run
class Greeter {
    String greeting() {
        int hour = LocalTime.now().getHour();
        return hour < 12 ? "Good morning" : "Good afternoon";
    }
}
```

:::solution
It reads the system clock directly, so the result depends on when the test runs. Inject the time: take a `java.time.Clock` in the constructor (`LocalTime.now(clock)`), or pass the `LocalTime` as a method parameter. The test then uses `Clock.fixed(...)` for 09:00 and 15:00 and asserts both greetings deterministically. Production code passes `Clock.systemDefaultZone()`.
:::

**Mini-challenge: test-first FizzBuzz.** Write the tests first for `FizzBuzz.of(int)` (returns `"Fizz"` for multiples of 3, `"Buzz"` for multiples of 5, `"FizzBuzz"` for both, else the number as text), as one parameterized `@CsvSource` test, then implement the class so that all tests pass.

:::solution
```java title="FizzBuzz, test first" junit deps="junit"
import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

public class FizzBuzzTest {

    @ParameterizedTest(name = "{0} -> {1}")
    @CsvSource({"1, 1", "2, 2", "3, Fizz", "5, Buzz", "9, Fizz", "10, Buzz", "15, FizzBuzz", "30, FizzBuzz", "31, 31"})
    void convertsNumbers(int number, String expected) {
        assertEquals(expected, FizzBuzz.of(number));
    }
}

class FizzBuzz {
    static String of(int n) {
        if (n % 15 == 0) {
            return "FizzBuzz";
        }
        if (n % 3 == 0) {
            return "Fizz";
        }
        if (n % 5 == 0) {
            return "Buzz";
        }
        return Integer.toString(n);
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ FizzBuzzTest ✔
│     └─ convertsNumbers(int, String) ✔
│        ├─ 1 -> 1 ✔
│        ├─ 2 -> 2 ✔
│        ├─ 3 -> Fizz ✔
│        ├─ 5 -> Buzz ✔
│        ├─ 9 -> Fizz ✔
│        ├─ 10 -> Buzz ✔
│        ├─ 15 -> FizzBuzz ✔
│        ├─ 30 -> FizzBuzz ✔
│        └─ 31 -> 31 ✔
└─ JUnit Vintage ✔
[         9 tests found           ]
[         9 tests successful      ]
[         0 tests failed          ]
```
The 15 case is checked before 3 and 5, a classic ordering bug that the test would have caught.
:::

## Quick quiz

**1.** In `assertEquals(a, b)`, which argument should be the expected value?

:::answer
The first one. The assertion works either way, but failure messages say "expected: <a> but was: <b>", which is misleading if the arguments are swapped.
:::

**2.** How many instances of the test class does JUnit 5 create for a class with four `@Test` methods (default settings)?

:::answer
Four: one per test method. That is why instance fields are not shared between tests, and why `@BeforeAll` methods must be static.
:::

**3.** How do you verify that a method throws an exception?

:::answer
With `assertThrows(ExpectedType.class, () -> code())`, which fails if nothing or a different exception is thrown and returns the exception so that its message can be checked.
:::

**4.** What is the difference between `@BeforeEach` and `@BeforeAll`?

:::answer
`@BeforeEach` runs before every test method; `@BeforeAll` runs once before all tests of the class (and must be static unless `@TestInstance(PER_CLASS)` is used).
:::

**5.** Name three things that make code hard to unit-test.

:::answer
Hidden dependencies created with `new` inside methods, static mutable state or singletons, direct use of the clock, random numbers, the file system or the network, and very large methods that do many things. The cures are dependency injection, small focused methods and interfaces at the boundaries.
:::

## Interview corner

* What is a unit test? How does it differ from an integration test? (Extremely common.) *Isolated and fast versus several parts together; the test pyramid.*
* What are the main annotations of JUnit 5 and what is the lifecycle? (Very common.) *`@Test`, `@BeforeEach`, `@AfterEach`, `@BeforeAll`, `@AfterAll`, `@Disabled`, `@Nested`, `@ParameterizedTest`.*
* What changed from JUnit 4 to 5? (Common.) *Platform / Jupiter / Vintage, `org.junit.jupiter.api`, extension model instead of runners and rules, lambdas in assertions, package-private tests, `@Nested`, parameterized tests built in.*
* How do you test private methods? *You do not directly; test the public behaviour that uses them, or extract the logic into its own class.*
* What is Test-Driven Development? (Common.) *Red (failing test), green (simplest code that passes), refactor.*
* What makes a test flaky, and what do you do about it? *Time, randomness, ordering, shared state, concurrency, external systems; make it deterministic.*
* What does code coverage tell you? *Which lines ran, not whether behaviour is verified.*
* How do you test exceptions or time-dependent code? *`assertThrows`; inject a `Clock`.*

## Summary

* A **unit test** checks one small piece of behaviour: fast, isolated, repeatable and self-checking; follow **Arrange, Act, Assert**.
* **JUnit 5** (Platform, Jupiter, Vintage) finds `@Test` methods by reflection, runs each on a fresh instance, and treats a thrown `AssertionFailedError` as a failure.
* Use `assertEquals` (expected first), `assertThrows`, `assertAll`; handle set-up with `@BeforeEach`, and structure with `@Nested` and `@DisplayName`.
* **Parameterized tests** cover many inputs and boundaries with one method.
* Test behaviour through public APIs, name tests as sentences, and **design for testability** with injected dependencies and clocks.
* Keep the suite fast and green and run it in CI; use coverage as a guide, not a target.

Next: [Mocking and Test Design with Mockito and AssertJ](lesson:mocking-and-test-design), where collaborators such as repositories and web services are replaced by test doubles.

## References

* [JUnit 5 User Guide](https://junit.org/junit5/docs/current/user-guide/)
* [JUnit 5 API (Javadoc)](https://junit.org/junit5/docs/current/api/)
* Kent Beck, *Test Driven Development: By Example* (book)
* Martin Fowler, [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)
* Lasse Koskela, *Effective Unit Testing* (book)
