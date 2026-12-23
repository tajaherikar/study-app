---
title: Mocking and Test Design with Mockito and AssertJ
description: Replace slow or unpredictable collaborators with test doubles, use Mockito for stubbing and verification, write fluent assertions with AssertJ, and avoid the classic over-mocking traps.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 52
---

## Why this matters

Real services talk to databases, payment providers, mail servers and other teams' APIs. You cannot call those in a unit test: they are slow, they cost money, they fail at random, and you cannot make them return "card declined" on demand. **Test doubles** (fakes, stubs, mocks) stand in for them, so the unit under test can be checked in isolation, quickly and deterministically. **Mockito** is the most widely used mocking library in Java, and **AssertJ** the most popular fluent assertion library. Both appear in nearly every Spring Boot project, and "stub versus mock", "when should you not mock?" and "how do you test a class with dependencies?" are standard interview questions.

## Prerequisites

* [Unit Testing with JUnit 5](lesson:unit-testing-with-junit-5): test structure, assertions, lifecycle.
* [Composition and SOLID](lesson:composition-and-solid): depending on interfaces, dependency inversion.
* [Design Patterns in Java](lesson:design-patterns-in-java): dependency injection and strategy.
* [Reflection and Annotations](lesson:reflection-and-annotations) and [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces).

## Concept: Test doubles

A **test double** replaces a real collaborator in a test (like a stunt double in a film). The common kinds, from the vocabulary popularised by Gerard Meszaros and Martin Fowler:

| Kind | What it does | Example |
|---|---|---|
| **Dummy** | passed around but never used | a `null` or empty logger to fill a parameter |
| **Stub** | returns canned answers | a price service that always returns 10.0 |
| **Fake** | a simplified but *working* implementation | an in-memory repository backed by a `HashMap` |
| **Spy** | a stub or real object that also records the calls it received | an email sender that remembers each message |
| **Mock** | pre-programmed with *expectations* about the calls it should receive, and verifies them | "`charge` must be called once with 50.00" |

In practice, Mockito mocks play the stub and the spy role, and you decide per test whether you verify interactions. The key distinction: a **stub** is about *state-based* testing ("given this input from the dependency, the result is X"), a **mock** is about *interaction-based* testing ("the unit must call that dependency in this way").

A class can only be given a double when it receives its collaborators from outside, usually as constructor arguments of an **interface type** (see the SOLID lesson). That is the seam where the real implementation is swapped.

## Concept: Mockito in five lines

Mockito creates mock objects at run time (see Under the hood), lets you program their answers and checks the calls afterwards:

* `mock(Type.class)` (or `@Mock`): a double with default answers (`null`, `0`, `false`, empty collection).
* `when(mock.method(args)).thenReturn(value)` / `.thenThrow(...)` / `.thenAnswer(...)`: **stubbing**.
* `verify(mock).method(args)`: check that a call happened (`times(n)`, `never()`, `atLeastOnce()`).
* **Argument matchers**: `any()`, `anyString()`, `eq(x)`, `argThat(...)`; once one argument uses a matcher, all must.
* `ArgumentCaptor`: grab the actual argument for further assertions; `InOrder` checks the order of calls.

## Code examples

### Doubles by hand, without a library

```java title="Stub, fake and spy written by hand"
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Main {
    interface PriceService {
        double priceOf(String product);
    }

    interface OrderRepository {
        void save(String id, double total);
        double find(String id);
    }

    interface Notifier {
        void send(String message);
    }

    // The unit under test: it only knows the interfaces.
    static class OrderService {
        private final PriceService prices;
        private final OrderRepository repository;
        private final Notifier notifier;

        OrderService(PriceService prices, OrderRepository repository, Notifier notifier) {
            this.prices = prices;
            this.repository = repository;
            this.notifier = notifier;
        }

        double place(String orderId, String product, int quantity) {
            double total = prices.priceOf(product) * quantity;
            repository.save(orderId, total);
            notifier.send("Order " + orderId + " total " + total);
            return total;
        }
    }

    // Stub: canned answer.
    static class FixedPrice implements PriceService {
        public double priceOf(String product) {
            return 2.5;
        }
    }

    // Fake: a real, simple implementation.
    static class InMemoryRepository implements OrderRepository {
        private final Map<String, Double> data = new HashMap<>();

        public void save(String id, double total) {
            data.put(id, total);
        }

        public double find(String id) {
            return data.get(id);
        }
    }

    // Spy: records what it was asked to do.
    static class RecordingNotifier implements Notifier {
        final List<String> messages = new ArrayList<>();

        public void send(String message) {
            messages.add(message);
        }
    }

    public static void main(String[] args) {
        InMemoryRepository repository = new InMemoryRepository();
        RecordingNotifier notifier = new RecordingNotifier();
        OrderService service = new OrderService(new FixedPrice(), repository, notifier);

        double total = service.place("A1", "pen", 4);

        System.out.println("total: " + total);
        System.out.println("stored: " + repository.find("A1"));
        System.out.println("messages: " + notifier.messages);
    }
}
```
```output
total: 10.0
stored: 10.0
messages: [Order A1 total 10.0]
```
> The service is exercised without a price server, a database or a mail server. The stub fixes the input, the fake holds the state we can read back, and the spy remembers the side effect. Writing doubles by hand is perfectly fine for small interfaces, and often clearer than a mock; Mockito saves the boilerplate when interfaces are large or when you want to make one method throw.

### Stubbing and verifying with Mockito

```java title="when, thenReturn, verify" junit deps="junit,mockito"
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class CheckoutTest {

    interface PaymentGateway {
        boolean charge(String card, double amount);
    }

    interface Mailer {
        void send(String to, String text);
    }

    static class Checkout {
        private final PaymentGateway gateway;
        private final Mailer mailer;

        Checkout(PaymentGateway gateway, Mailer mailer) {
            this.gateway = gateway;
            this.mailer = mailer;
        }

        void pay(String email, String card, double amount) {
            if (!gateway.charge(card, amount)) {
                throw new IllegalStateException("payment declined");
            }
            mailer.send(email, "Paid " + amount);
        }
    }

    PaymentGateway gateway = mock(PaymentGateway.class);
    Mailer mailer = mock(Mailer.class);
    Checkout checkout = new Checkout(gateway, mailer);

    @Test
    void sendsReceiptWhenPaymentSucceeds() {
        when(gateway.charge("4111", 50.0)).thenReturn(true);

        checkout.pay("ann@example.com", "4111", 50.0);

        verify(gateway).charge("4111", 50.0);                          // exactly once
        verify(mailer, times(1)).send(eq("ann@example.com"), anyString());
    }

    @Test
    void declinedPaymentSendsNoMail() {
        when(gateway.charge(anyString(), anyDouble())).thenReturn(false);

        IllegalStateException e = assertThrows(IllegalStateException.class,
                () -> checkout.pay("bob@example.com", "0000", 10.0));

        assertEquals("payment declined", e.getMessage());
        verify(mailer, never()).send(anyString(), anyString());
    }

    @Test
    void gatewayFailureIsPropagated() {
        when(gateway.charge(anyString(), anyDouble())).thenThrow(new RuntimeException("gateway down"));

        RuntimeException e = assertThrows(RuntimeException.class, () -> checkout.pay("c@example.com", "1", 1.0));

        assertEquals("gateway down", e.getMessage());
    }

    @Test
    void unstubbedCallsReturnDefaults() {
        assertEquals(false, gateway.charge("any", 1.0));              // boolean default
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ CheckoutTest ✔
│     ├─ declinedPaymentSendsNoMail() ✔
│     ├─ gatewayFailureIsPropagated() ✔
│     ├─ sendsReceiptWhenPaymentSucceeds() ✔
│     └─ unstubbedCallsReturnDefaults() ✔
└─ JUnit Vintage ✔
[         4 tests found           ]
[         4 tests successful      ]
[         0 tests failed          ]
```
> Mockito creates implementations of the interfaces at run time. When stubbing, the call inside when(...) is not a real call but a recording. When mixing raw values and matchers, wrap the raw values in eq(...), because all arguments of one call must be matchers or none. Anything you did not stub returns the default for the type, which is why the last test passes without any set-up. Verification is optional: verify only the interactions that are part of the behaviour you promise (here, "no mail on failure"), not every call.

### Capturing arguments and checking order

```java title="ArgumentCaptor and InOrder" junit deps="junit,mockito"
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;

public class AuditTest {

    interface AuditLog {
        void write(String event);
    }

    interface Store {
        void save(String key);
    }

    static class Importer {
        private final Store store;
        private final AuditLog log;

        Importer(Store store, AuditLog log) {
            this.store = store;
            this.log = log;
        }

        void importAll(List<String> keys) {
            log.write("start");
            for (String key : keys) {
                store.save(key.trim().toLowerCase());
            }
            log.write("done " + keys.size());
        }
    }

    @Test
    void normalisesKeysAndLogsAroundTheWork() {
        Store store = mock(Store.class);
        AuditLog log = mock(AuditLog.class);

        new Importer(store, log).importAll(List.of("  Alpha ", "BETA"));

        ArgumentCaptor<String> saved = ArgumentCaptor.forClass(String.class);
        verify(store, org.mockito.Mockito.times(2)).save(saved.capture());
        assertEquals(List.of("alpha", "beta"), saved.getAllValues());

        InOrder order = inOrder(log, store);
        order.verify(log).write("start");
        order.verify(store).save("alpha");
        order.verify(store).save("beta");
        order.verify(log).write("done 2");

        verifyNoMoreInteractions(store, log);                         // nothing unexpected happened
        assertTrue(true);
        System.out.println("captured " + saved.getAllValues());
    }
}
```
```output
captured [alpha, beta]
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ AuditTest ✔
│     └─ normalisesKeysAndLogsAroundTheWork() ✔
└─ JUnit Vintage ✔
[         1 tests found           ]
[         1 tests successful      ]
[         0 tests failed          ]
```
> An ArgumentCaptor gives you the actual arguments of a call for further assertions, which is the right tool when the argument is computed inside the unit (here, trimmed and lower-cased). InOrder verifies the sequence of calls across several mocks. verifyNoMoreInteractions fails if any call was not verified; use it sparingly, because it ties the test to every detail of the implementation.

### Mockito with JUnit extension annotations

```java title="@Mock, @InjectMocks and strict stubs" junit deps="junit,mockito"
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
@TestMethodOrder(MethodOrderer.MethodName.class)
public class UserServiceTest {

    interface UserRepository {
        Optional<String> findNameById(long id);
        void touch(long id);
    }

    static class UserService {
        private final UserRepository repository;

        UserService(UserRepository repository) {
            this.repository = repository;
        }

        String greet(long id) {
            String name = repository.findNameById(id).orElse("stranger");
            repository.touch(id);
            return "Hello, " + name;
        }
    }

    @Mock
    UserRepository repository;

    @InjectMocks
    UserService service;                                              // built with the mock in its constructor

    @Test
    void greetsKnownUser() {
        when(repository.findNameById(7)).thenReturn(Optional.of("Maya"));

        assertEquals("Hello, Maya", service.greet(7));
        verify(repository).touch(7);
    }

    @Test
    void greetsUnknownUserAsStranger() {
        when(repository.findNameById(8)).thenReturn(Optional.empty());

        assertEquals("Hello, stranger", service.greet(8));
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ UserServiceTest ✔
│     ├─ greetsKnownUser() ✔
│     └─ greetsUnknownUserAsStranger() ✔
└─ JUnit Vintage ✔
[         2 tests found           ]
[         2 tests successful      ]
[         0 tests failed          ]
```
> With MockitoExtension, annotated fields are created before each test and @InjectMocks builds the object under test using constructor injection. The extension also turns on strict stubs: a stubbing that is never used makes the test fail with UnnecessaryStubbingException, which keeps tests free of dead set-up.

### AssertJ: assertions that read like sentences

```java title="Fluent assertions" junit deps="junit,assertj"
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import java.util.List;
import org.junit.jupiter.api.Test;

public class AssertJTest {

    record Person(String name, int age) {
    }

    @Test
    void readsLikeEnglish() {
        List<Person> people = List.of(new Person("Ann", 31), new Person("Bob", 17), new Person("Cy", 45));

        assertThat("Hello, World").startsWith("Hello").contains("World").hasSize(12);
        assertThat(people)
                .hasSize(3)
                .extracting(Person::name)
                .containsExactly("Ann", "Bob", "Cy");
        assertThat(people)
                .filteredOn(p -> p.age() >= 18)
                .extracting(Person::name, Person::age)
                .containsExactly(tuple("Ann", 31), tuple("Cy", 45));
        assertThat(3.14159).isBetween(3.14, 3.15);
        assertThatThrownBy(() -> Integer.parseInt("abc"))
                .isInstanceOf(NumberFormatException.class)
                .hasMessageContaining("abc");
    }

    @Test
    void failureMessagesAreDetailed() {
        try {
            assertThat(List.of("a", "b")).containsExactly("a", "c");
        } catch (AssertionError e) {
            System.out.println(e.getMessage().lines().map(String::strip).filter(l -> !l.isEmpty()).toList());
        }
    }
}
```
```output
[Expecting actual:, ["a", "b"], to contain exactly (and in same order):, ["a", "c"], but some elements were not found:, ["c"], and others were not expected:, ["b"]]
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ AssertJTest ✔
│     ├─ failureMessagesAreDetailed() ✔
│     └─ readsLikeEnglish() ✔
└─ JUnit Vintage ✔
[         2 tests found           ]
[         2 tests successful      ]
[         0 tests failed          ]
```
> Everything starts with assertThat(actual), and your IDE's code completion then offers the assertions that make sense for the type: strings, collections, numbers, dates, optionals, exceptions. Chained calls read like English, and the failure messages tell you exactly which elements were missing and which were unexpected, far more than assertTrue(list.equals(...)).

## Designing for testability

**Inject dependencies, depend on interfaces.** The unit receives its collaborators in the constructor; the real wiring happens in `main` or a framework (Spring does this for you). No `new PaymentGateway()` inside business methods.

**Separate the logic from the I/O.** Put the decisions (calculate the discount, validate the order) into plain classes and functions with inputs and outputs, and keep the thin classes that touch the network or database small. Plain logic needs no mocks at all.

**Prefer fakes for stateful collaborators.** An in-memory repository is easier to reason about than a mock with ten `when` calls, and it keeps working when the implementation changes how many times it calls `save`.

**Mock what you own, at the boundary.** Mock your own interfaces (`PaymentGateway`), not third-party types you do not control (a JDBC `Connection`, an HTTP client): wrap those in a small adapter of your own and test the adapter with an integration test against the real thing.

**Do not mock value objects or collections.** Use the real `List`, `String`, `LocalDate`, records and your own immutable domain objects.

## Common mistakes and gotchas

**Over-mocking.** A test with six mocks and thirty lines of `when` mostly tests the mocks. If the set-up is longer than the assertions, simplify the design or use a fake.

**Verifying implementation details.** `verify(repository).save(...)` for every call, plus `verifyNoMoreInteractions`, breaks whenever you refactor, even though the behaviour is unchanged. Verify only observable, meaningful interactions.

**Mixing matchers and raw values.** `verify(mailer).send(eq("a@b.c"), anyString())` is right; `send("a@b.c", anyString())` throws `InvalidUseOfMatchersException`.

**Stubbing void methods with `when`.** For `void` methods use `doThrow(...).when(mock).method()` or `doNothing()`.

**Stubbing a spy with `when`.** `when(spy.method())` calls the *real* method first; use `doReturn(x).when(spy).method()`.

**Mocking the class under test** (or using a spy to "avoid" a dependency) instead of the dependencies.

**Returning `null` from an unstubbed mock and getting an NPE far from the cause.** Mockito returns empty `Optional`s, collections and streams by default, but `null` for your own types; stub what the code needs.

**Forgetting that mocks are not reset between tests** when stored in static fields; create them per test (`@Mock` fields or in `@BeforeEach`).

**Mocking `final` classes and static methods in older setups.** Mockito 5 uses the *inline* mock maker by default and can mock final classes, and `mockStatic` exists, but needing it is usually a sign of a design that is hard to test.

**Using mocks instead of a real integration test.** A mocked repository does not prove that your SQL or JPA mapping works; cover that with a test against a real (often in-memory or containerised) database.

**Asserting on `toString()` or on long strings** instead of using AssertJ's `extracting` and `containsExactly` for structured checks.

## Under the hood

**How Mockito creates a mock.** `mock(PaymentGateway.class)` generates a subclass (or, for an interface, an implementing class) at run time with the **ByteBuddy** library, loads it through a class loader, and instantiates it without calling a constructor (using **Objenesis**). Every method of the generated class forwards to Mockito's interceptor, which looks up stubbings registered for that method and arguments (in the order registered, the last matching one wins) and returns the stubbed answer, or the default value. Because mock creation uses [dynamic class generation](lesson:jvm-architecture-and-memory), it is a little slower than ordinary object creation, so do not create thousands of them in a loop.

**What `when(...)` actually does.** The call `gateway.charge("4111", 50.0)` inside `when` is a real call on the mock; the interceptor records "this call happened" in a thread-local *ongoing stubbing* state and returns the default (`false`). Then `.thenReturn(true)` attaches the answer to that recorded call. This is also why matchers are registered in a hidden stack before the call, and why mixing them with raw values corrupts the state. For void methods there is no return value to wrap, so the `doX().when(mock).method()` form exists.

**Inline mock maker.** Since Mockito 5 the default is an agent based on `java.lang.instrument` (see [Reflection and Annotations](lesson:reflection-and-annotations) for a related facility) that retransforms the class bytecode, which allows mocking of `final` classes and static methods. On modern JDKs, which restrict loading agents dynamically, build tools configure Mockito as a `-javaagent` on the test JVM, or you may see a warning about the dynamic agent loading.

**Strictness.** The Mockito extension runs in *strict stubs* mode: it tracks which stubbings were used and reports the unused ones, and it also reports calls made with different arguments than those stubbed ("PotentialStubbingProblem"), which catches typos in test set-up.

**AssertJ.** `assertThat(x)` is an overloaded factory: depending on the static type of `x` it returns a `StringAssert`, `ListAssert`, `AbstractIntegerAssert` and so on, each with its own methods. The generic self-type trick (`SELF extends AbstractAssert<SELF, ACTUAL>`) makes chained calls return the specific assert type, so completion keeps working down the chain.

## Best practices

* **Inject** collaborators through constructors and depend on **interfaces** you own.
* Use plain objects and **fakes** wherever they are simple; use Mockito to stub the outside world and to verify the few interactions that matter.
* **Stub only what the test needs**; keep set-up short, and prefer `@ExtendWith(MockitoExtension.class)` with strict stubs.
* **Verify outcomes first** (return values, state), interactions second; avoid `verifyNoMoreInteractions` unless the absence of calls is the point.
* **Do not mock** what you do not own, value objects or collections: wrap third-party APIs in an adapter and integration-test the adapter.
* Use **ArgumentCaptor** for computed arguments, and `eq(...)` with matchers consistently.
* Prefer **AssertJ** for readable, precise assertions and informative failures.
* Complement unit tests with a few **integration tests** against the real database or service to prove the wiring.
* If a class needs many mocks, it probably has too many responsibilities: split it.

## Practice

**Exercise 1.** Classify each as a dummy, stub, fake, spy or mock: (a) an `EmailSender` that stores messages in a list you assert on; (b) a `Clock` that always returns 2025-01-01; (c) a `HashMap`-backed `UserRepository`; (d) `Mockito.verify(gateway).charge("1", 5.0)`.

:::solution
(a) a spy (it records calls). (b) a stub (canned answer). (c) a fake (a working, simplified implementation). (d) a mock-style interaction verification (the expectation is about how the unit called its collaborator).
:::

**Exercise 2.** The following test fails with `InvalidUseOfMatchersException`. Why, and how do you fix it?

```java no-run
verify(mailer).send("ann@example.com", anyString());
```

:::solution
When one argument uses a matcher (`anyString()`), all arguments must use matchers. Wrap the raw value: `verify(mailer).send(eq("ann@example.com"), anyString());`.
:::

**Exercise 3.** Write a Mockito test for `Greeter` that uses a `Clock` interface (a `LocalTime now()` method you define) mocked to return 09:00 and then 15:00, and asserts the two greetings.

:::solution
```java title="Mocking the time" junit deps="junit,mockito"
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.LocalTime;
import org.junit.jupiter.api.Test;

public class GreeterTest {

    interface TimeSource {
        LocalTime now();
    }

    static class Greeter {
        private final TimeSource time;

        Greeter(TimeSource time) {
            this.time = time;
        }

        String greeting() {
            return time.now().getHour() < 12 ? "Good morning" : "Good afternoon";
        }
    }

    @Test
    void greetsAccordingToTheTime() {
        TimeSource time = mock(TimeSource.class);
        Greeter greeter = new Greeter(time);

        when(time.now()).thenReturn(LocalTime.of(9, 0));
        assertEquals("Good morning", greeter.greeting());

        when(time.now()).thenReturn(LocalTime.of(15, 0));
        assertEquals("Good afternoon", greeter.greeting());
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ GreeterTest ✔
│     └─ greetsAccordingToTheTime() ✔
└─ JUnit Vintage ✔
[         1 tests found           ]
[         1 tests successful      ]
[         0 tests failed          ]
```
The stubbing can be changed in the middle of a test; the latest matching `when` wins. In real code, `java.time.Clock` with `Clock.fixed(...)` works without any library.
:::

**Exercise 4.** A teammate's test has eleven `when(...)` lines, three mocks that return other mocks, and ends with `verifyNoMoreInteractions` on all of them. Give three concrete suggestions to improve it.

:::solution
(1) Replace the stateful mocks with a **fake** (an in-memory repository) so the test describes data, not calls. (2) **Split the class under test** or extract the pure calculation into a separate class that needs no mocks; mocks returning mocks signal a Law of Demeter violation. (3) **Verify outcomes** (return value, saved state) instead of every interaction, and drop `verifyNoMoreInteractions` so that harmless refactorings do not break the test.
:::

**Mini-challenge: a retrying client.** Write `RetryingFetcher` that calls an injected `Source.fetch()` up to three times when it throws `IOException`, and returns the first success (or rethrows the last failure). Test with Mockito that (a) a source failing twice and then succeeding is called exactly three times and returns the value, and (b) a source that always fails is called three times and the exception is thrown.

:::hint
`when(source.fetch()).thenThrow(new IOException("1")).thenThrow(new IOException("2")).thenReturn("data")` stubs consecutive calls.
:::

:::solution
```java title="Testing retries" junit deps="junit,mockito"
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.IOException;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class RetryingFetcherTest {

    interface Source {
        String fetch() throws IOException;
    }

    static class RetryingFetcher {
        private final Source source;

        RetryingFetcher(Source source) {
            this.source = source;
        }

        String fetch() throws IOException {
            IOException last = null;
            for (int attempt = 1; attempt <= 3; attempt++) {
                try {
                    return source.fetch();
                } catch (IOException e) {
                    last = e;
                }
            }
            throw last;
        }
    }

    @Test
    void succeedsAfterTwoFailures() throws IOException {
        Source source = mock(Source.class);
        when(source.fetch()).thenThrow(new IOException("1")).thenThrow(new IOException("2")).thenReturn("data");

        assertEquals("data", new RetryingFetcher(source).fetch());
        verify(source, times(3)).fetch();
    }

    @Test
    void givesUpAfterThreeAttempts() throws IOException {
        Source source = mock(Source.class);
        when(source.fetch()).thenThrow(new IOException("down"));

        IOException e = assertThrows(IOException.class, () -> new RetryingFetcher(source).fetch());

        assertEquals("down", e.getMessage());
        verify(source, times(3)).fetch();
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ RetryingFetcherTest ✔
│     ├─ givesUpAfterThreeAttempts() ✔
│     └─ succeedsAfterTwoFailures() ✔
└─ JUnit Vintage ✔
[         2 tests found           ]
[         2 tests successful      ]
[         0 tests failed          ]
```
Here the number of calls *is* the behaviour, so verifying it is legitimate. A production version would also wait between attempts (inject a sleeper, so the test does not sleep).
:::

## Quick quiz

**1.** What is the difference between a stub and a mock?

:::answer
A stub returns canned answers so the unit under test can run (state-based testing). A mock also carries expectations about how it must be called and verifies them (interaction-based testing). In Mockito the same object can do both.
:::

**2.** Why must a class receive its dependencies from outside to be mockable?

:::answer
Because the test must be able to substitute a double. Dependencies created with `new` inside the method cannot be replaced; dependencies passed in as interface-typed constructor parameters can.
:::

**3.** What does an unstubbed Mockito mock return from a method that returns `int`, `String`, `List`, `Optional`?

:::answer
`0`, `null`, an empty list and an empty `Optional`: Mockito returns sensible "empty" defaults for primitives, collections, `Optional` and streams, and `null` for other object types.
:::

**4.** Name two things you should generally not mock.

:::answer
Types you do not own (third-party APIs; wrap them in your own adapter first) and simple value objects or collections (use the real ones). Also not the class under test itself.
:::

**5.** Why prefer `assertThat(list).containsExactly(...)` over `assertTrue(list.equals(...))`?

:::answer
It states the intent, works with order-sensitive and order-insensitive variants, and on failure prints which elements were missing or unexpected, while `assertTrue` only says "expected true".
:::

## Interview corner

* Mock versus stub versus fake versus spy? (Very common.) *The five kinds of doubles and when to choose each.*
* How does Mockito work internally? (Mid to senior.) *Runtime-generated subclasses or inline instrumentation with ByteBuddy, interceptor, stubbing recorded by the `when` call.*
* `@Mock` versus `@InjectMocks` versus `@Spy`? *Create doubles, inject them into the unit, wrap a real object.*
* When would you *not* use a mock? *Value objects, collections, simple collaborators better served by fakes, types you do not own, or when an integration test is more meaningful.*
* How do you test a method that returns `void`? *Verify its effects: state changes, interactions with collaborators, thrown exceptions.*
* How do you test code that uses the current time or random numbers? *Inject `Clock` / a `Random` or a supplier.*
* What is the difference between `thenReturn` and `thenAnswer`? *Fixed value versus a computation from the invocation arguments.*
* What does strict stubbing do? *Fails tests with unused stubbings and detects mismatching arguments.*

## Summary

* **Test doubles** (dummy, stub, fake, spy, mock) replace slow or unpredictable collaborators so units are tested in isolation.
* Design for it: constructor injection of **interfaces**, logic separated from I/O, clocks and randomness injected.
* **Mockito**: `mock`/`@Mock`, `when(...).thenReturn/thenThrow`, `verify`, matchers (all or none), `ArgumentCaptor`, `InOrder`, `MockitoExtension` with strict stubs.
* **AssertJ** gives fluent, discoverable assertions with detailed failure messages.
* Avoid over-mocking and verifying implementation details; use fakes, mock only what you own, and back up unit tests with a few integration tests.

Next: [Logging in Java](lesson:logging-in-java).

## References

* [Mockito documentation and Javadoc](https://javadoc.io/doc/org.mockito/mockito-core/latest/org/mockito/Mockito.html)
* [AssertJ documentation](https://assertj.github.io/doc/)
* Martin Fowler, [Mocks Aren't Stubs](https://martinfowler.com/articles/mocksArentStubs.html)
* Gerard Meszaros, *xUnit Test Patterns* (book), the test double chapter
* Steve Freeman and Nat Pryce, *Growing Object-Oriented Software, Guided by Tests* (book)
