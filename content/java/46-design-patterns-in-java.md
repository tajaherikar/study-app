---
title: Design Patterns in Java
description: Learn the most useful creational, structural and behavioural design patterns (Singleton, Factory, Builder, Adapter, Decorator, Strategy, Observer, Template Method, Command and more) and how modern Java features such as lambdas, records and sealed types simplify them.
difficulty: ADVANCED
estimatedTime: 100
order: 46
---

## Why this matters

A **design pattern** is a named, proven solution to a problem that keeps coming back in object-oriented design. The names are a shared vocabulary: saying "use a Strategy here" or "that is a Decorator" explains in two words what would take a paragraph. The JDK and every major framework are full of them (`Collections.unmodifiableList` is a Decorator, `Comparator` is a Strategy, `Iterator` is an Iterator, `Executors` are Factories, Spring is built around Dependency Injection and Proxies). Interviews ask you to name patterns, explain them, and write a Singleton or Builder on a whiteboard. Learn them as **tools with trade-offs**, not as a checklist: a pattern used where it is not needed only adds code.

## Prerequisites

* [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces) and [Polymorphism](lesson:polymorphism): patterns rely on programming to interfaces.
* [Composition over Inheritance and SOLID](lesson:composition-and-solid): the principles that patterns apply.
* [Lambdas and Functional Interfaces](lesson:lambdas-and-functional-interfaces): many patterns collapse into a lambda.
* [Records](lesson:records), [Enums](lesson:enums) and [Sealed Types and Pattern Matching](lesson:sealed-types-and-pattern-matching): the modern building blocks used below.

## Concept: Three families

The classic catalogue (the "Gang of Four" book, 1994) has 23 patterns in three families:

| Family | Question it answers | Examples |
|---|---|---|
| **Creational** | How do I create objects flexibly? | Singleton, Factory Method, Abstract Factory, Builder, Prototype |
| **Structural** | How do I compose classes and objects into bigger structures? | Adapter, Decorator, Facade, Proxy, Composite, Bridge |
| **Behavioural** | How do objects communicate and share responsibility? | Strategy, Observer, Template Method, Command, State, Iterator, Visitor, Chain of Responsibility |

## Concept: Patterns in modern Java

Many patterns were invented to work around the lack of functions and data types in older Java. Today:

* A **Strategy**, **Command** or **Observer** callback is often just a **lambda** or a method reference.
* A **Visitor** is often a `switch` over a **sealed** hierarchy with **pattern matching** (the compiler checks exhaustiveness).
* A **Singleton** is best written as an `enum` or left to a dependency-injection container.
* A **Builder** is needed less often for simple data: **records** with compact constructors cover many cases (but not optional or many parameters).
* **Dependency Injection** replaces most hand-written Factories and Singletons in application code.

Knowing the pattern still matters: it tells you what problem is being solved.

## Code examples

### Singleton

```java title="Two safe singletons"
import java.util.ArrayList;
import java.util.List;

public class Main {
    // 1. The enum singleton: safest and shortest
    enum Registry {
        INSTANCE;

        private final List<String> items = new ArrayList<>();

        void add(String item) {
            items.add(item);
        }

        int size() {
            return items.size();
        }
    }

    // 2. The holder idiom: lazy, thread-safe, no locking
    static class Config {
        private Config() {
            System.out.println("Config created");
        }

        private static class Holder {
            static final Config INSTANCE = new Config();
        }

        static Config getInstance() {
            return Holder.INSTANCE;
        }
    }

    public static void main(String[] args) {
        Registry.INSTANCE.add("a");
        Registry.INSTANCE.add("b");
        System.out.println(Registry.INSTANCE.size());

        System.out.println("before first use of Config");
        Config first = Config.getInstance();
        Config second = Config.getInstance();
        System.out.println(first == second);
    }
}
```
```output
2
before first use of Config
Config created
true
```
> A Singleton guarantees one instance and a global access point. The enum version is serialisation-safe and immune to reflection attacks, because the JVM forbids creating enum instances by reflection. The holder idiom uses the class-initialisation rules from the JVM lesson: the inner class loads (and the instance is created) only on the first call, and the JVM makes that thread-safe. Singletons are global state, which makes testing hard; in application code prefer letting a DI container manage one instance and pass it in as a dependency.

### Factory method

```java title="A static factory returning a sealed hierarchy"
public class Main {
    sealed interface Shape permits Circle, Rectangle { }
    record Circle(double radius) implements Shape { }
    record Rectangle(double width, double height) implements Shape { }

    static Shape create(String kind, double a, double b) {
        return switch (kind) {
            case "circle" -> new Circle(a);
            case "rectangle" -> new Rectangle(a, b);
            default -> throw new IllegalArgumentException("unknown shape: " + kind);
        };
    }

    static double area(Shape shape) {
        return switch (shape) {
            case Circle c -> Math.PI * c.radius() * c.radius();
            case Rectangle r -> r.width() * r.height();
        };
    }

    public static void main(String[] args) {
        System.out.println(String.format("%.2f", area(create("circle", 1, 0))));
        System.out.println(String.format("%.2f", area(create("rectangle", 2, 3))));
        try {
            create("hexagon", 1, 1);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
3.14
6.00
unknown shape: hexagon
```
> The caller asks for a shape by name and gets an object of the right type without knowing the concrete class, and the creation logic lives in one place. The JDK uses static factories everywhere: List.of, Optional.of, Integer.valueOf, Path.of, Executors.newFixedThreadPool. They can have descriptive names, return cached or subtype instances, and hide constructors (Effective Java, Item 1).

### Builder

```java title="Step-by-step construction of an immutable object"
import java.util.ArrayList;
import java.util.List;

public class Main {
    static final class Pizza {
        private final String size;
        private final List<String> toppings;
        private final boolean extraCheese;

        private Pizza(Builder builder) {
            this.size = builder.size;
            this.toppings = List.copyOf(builder.toppings);
            this.extraCheese = builder.extraCheese;
        }

        static Builder builder(String size) {
            return new Builder(size);
        }

        @Override
        public String toString() {
            return "Pizza[size=" + size + ", toppings=" + toppings + ", extraCheese=" + extraCheese + "]";
        }

        static final class Builder {
            private final String size;
            private final List<String> toppings = new ArrayList<>();
            private boolean extraCheese;

            private Builder(String size) {
                this.size = size;
            }

            Builder topping(String topping) {
                toppings.add(topping);
                return this;
            }

            Builder extraCheese() {
                this.extraCheese = true;
                return this;
            }

            Pizza build() {
                if (toppings.size() > 3) {
                    throw new IllegalStateException("at most 3 toppings");
                }
                return new Pizza(this);
            }
        }
    }

    public static void main(String[] args) {
        Pizza pizza = Pizza.builder("large").topping("ham").topping("olives").extraCheese().build();
        System.out.println(pizza);

        try {
            Pizza.builder("small").topping("a").topping("b").topping("c").topping("d").build();
        } catch (IllegalStateException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
Pizza[size=large, toppings=[ham, olives], extraCheese=true]
at most 3 toppings
```
> A builder makes constructions with many optional parameters readable (no confusing new Pizza("large", true, false, null, ...)) and validates everything in build() before the immutable object exists. The builder is mutable and temporary, the product is immutable. StringBuilder, HttpRequest.newBuilder() and Stream.Builder are JDK examples. Lombok's @Builder or IDE templates generate this boilerplate.

### Adapter

```java title="Making an incompatible interface fit"
public class Main {
    interface Temperature {
        double fahrenheit();
    }

    static class CelsiusSensor {                      // an existing class we cannot change
        double readCelsius() {
            return 25.0;
        }
    }

    static class SensorAdapter implements Temperature {
        private final CelsiusSensor sensor;

        SensorAdapter(CelsiusSensor sensor) {
            this.sensor = sensor;
        }

        @Override
        public double fahrenheit() {
            return sensor.readCelsius() * 9 / 5 + 32;
        }
    }

    static void show(Temperature temperature) {
        System.out.println(temperature.fahrenheit() + " F");
    }

    public static void main(String[] args) {
        show(new SensorAdapter(new CelsiusSensor()));
        show(() -> 98.6);                             // Temperature is a functional interface: a lambda adapts too
    }
}
```
```output
77.0 F
98.6 F
```
> The adapter translates one interface into the one the client expects, so that existing or third-party code can be reused unchanged. In the JDK, InputStreamReader adapts a byte stream to a character reader, and Arrays.asList adapts an array to a List.

### Decorator

```java title="Adding behaviour by wrapping"
public class Main {
    interface Coffee {
        String description();
        int cents();
    }

    static class Espresso implements Coffee {
        public String description() { return "espresso"; }
        public int cents() { return 250; }
    }

    static abstract class Extra implements Coffee {
        protected final Coffee base;
        Extra(Coffee base) { this.base = base; }
    }

    static class Milk extends Extra {
        Milk(Coffee base) { super(base); }
        public String description() { return base.description() + ", milk"; }
        public int cents() { return base.cents() + 50; }
    }

    static class Sugar extends Extra {
        Sugar(Coffee base) { super(base); }
        public String description() { return base.description() + ", sugar"; }
        public int cents() { return base.cents() + 20; }
    }

    public static void main(String[] args) {
        Coffee order = new Sugar(new Milk(new Espresso()));
        System.out.println(order.description() + " = " + order.cents() + " cents");

        Coffee plain = new Espresso();
        System.out.println(plain.description() + " = " + plain.cents() + " cents");
    }
}
```
```output
espresso, milk, sugar = 320 cents
espresso = 250 cents
```
> A decorator implements the same interface as the object it wraps and adds behaviour before or after delegating. Combinations (milk and sugar, sugar only, ...) need no new classes, unlike with inheritance, where every combination would be a subclass. java.io is built this way: new BufferedReader(new InputStreamReader(new FileInputStream(...))), and so is Collections.unmodifiableList.

### Strategy

```java title="Interchangeable algorithms as lambdas"
import java.util.Map;
import java.util.TreeMap;
import java.util.function.IntUnaryOperator;

public class Main {
    public static void main(String[] args) {
        Map<String, IntUnaryOperator> discounts = new TreeMap<>();
        discounts.put("none", price -> price);
        discounts.put("ten-percent", price -> price * 90 / 100);
        discounts.put("flat-5", price -> Math.max(0, price - 500));

        int price = 2_000;
        discounts.forEach((name, strategy) ->
                System.out.println(name + ": " + strategy.applyAsInt(price)));
    }
}
```
```output
flat-5: 1500
none: 2000
ten-percent: 1800
```
> A strategy is an interchangeable algorithm behind a common interface; the caller chooses which one to use at run time. Pre-Java-8 this needed one class per algorithm, now a lambda (or any functional interface) is enough. Comparator is the best-known Strategy: list.sort(strategy). Replacing an if/else or switch that selects behaviour with a map of strategies makes it open for extension.

### Observer

```java title="Notifying listeners"
import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;

public class Main {
    static class Subject<T> {
        private final List<Consumer<T>> observers = new ArrayList<>();

        Runnable subscribe(Consumer<T> observer) {
            observers.add(observer);
            return () -> observers.remove(observer);          // the handle to unsubscribe
        }

        void publish(T event) {
            for (Consumer<T> observer : List.copyOf(observers)) {
                observer.accept(event);
            }
        }
    }

    public static void main(String[] args) {
        Subject<String> news = new Subject<>();
        Runnable stopLogger = news.subscribe(e -> System.out.println("logger: " + e));
        news.subscribe(e -> System.out.println("mailer: " + e.toUpperCase()));

        news.publish("price changed");
        stopLogger.run();
        news.publish("stock empty");
    }
}
```
```output
logger: price changed
mailer: PRICE CHANGED
mailer: STOCK EMPTY
```
> The subject keeps a list of observers and notifies them all when something happens, without knowing what they do. Publishing iterates over a copy, so an observer can unsubscribe while being notified. Always provide a way to unsubscribe, or you create the lapsed-listener memory leak from the GC lesson. The JDK has java.util.concurrent.Flow for reactive streams; GUI toolkits, event buses and message brokers all build on this pattern.

### Template Method

```java title="A fixed algorithm with replaceable steps"
public class Main {
    static abstract class Report {
        final String generate() {                              // the template: cannot be overridden
            return header() + "|" + body() + "|" + footer();
        }

        String header() { return "HEADER"; }
        abstract String body();                                // must be provided
        String footer() { return "END"; }                      // optional hook
    }

    static class SalesReport extends Report {
        @Override String body() { return "sales: 10"; }
    }

    static class UserReport extends Report {
        @Override String body() { return "users: 3"; }
        @Override String footer() { return "THE END"; }
    }

    public static void main(String[] args) {
        System.out.println(new SalesReport().generate());
        System.out.println(new UserReport().generate());
    }
}
```
```output
HEADER|sales: 10|END
HEADER|users: 3|THE END
```
> The superclass defines the skeleton of an algorithm in a final method and leaves some steps to subclasses. It is "inversion of control": the framework calls your code (the Hollywood principle). InputStream.read(byte[]) calling the abstract read(), AbstractList and HttpServlet.service are JDK examples. Prefer composition (passing steps as lambdas or strategies) when inheritance feels too rigid.

### Command

```java title="Commands with undo"
import java.util.ArrayDeque;
import java.util.Deque;

public class Main {
    interface Command {
        void execute();
        void undo();
    }

    static class Append implements Command {
        private final StringBuilder document;
        private final String text;

        Append(StringBuilder document, String text) {
            this.document = document;
            this.text = text;
        }

        @Override
        public void execute() {
            document.append(text);
        }

        @Override
        public void undo() {
            document.setLength(document.length() - text.length());
        }
    }

    public static void main(String[] args) {
        StringBuilder document = new StringBuilder();
        Deque<Command> history = new ArrayDeque<>();

        for (String word : new String[] {"Hello", ", ", "world"}) {
            Command command = new Append(document, word);
            command.execute();
            history.push(command);
        }
        System.out.println(document);

        history.pop().undo();
        System.out.println(document);
        history.pop().undo();
        System.out.println(document);
    }
}
```
```output
Hello, world
Hello, 
Hello
```
> A command turns a request into an object, so that it can be stored, queued, logged and undone. Runnable and Callable are Commands in their simplest form (the executor lesson), and the undo stack is the classic editor feature. The second line ends with a space after the comma, because only "world" was removed.

### Visitor, the modern way

```java title="Sealed types and pattern matching replace the Visitor"
public class Main {
    sealed interface Expr permits Num, Add, Mul { }
    record Num(int value) implements Expr { }
    record Add(Expr left, Expr right) implements Expr { }
    record Mul(Expr left, Expr right) implements Expr { }

    static int eval(Expr e) {
        return switch (e) {
            case Num n -> n.value();
            case Add a -> eval(a.left()) + eval(a.right());
            case Mul m -> eval(m.left()) * eval(m.right());
        };
    }

    static String show(Expr e) {
        return switch (e) {
            case Num n -> String.valueOf(n.value());
            case Add a -> "(" + show(a.left()) + " + " + show(a.right()) + ")";
            case Mul m -> "(" + show(m.left()) + " * " + show(m.right()) + ")";
        };
    }

    public static void main(String[] args) {
        Expr expression = new Mul(new Add(new Num(2), new Num(3)), new Num(4));
        System.out.println(show(expression) + " = " + eval(expression));
    }
}
```
```output
((2 + 3) * 4) = 20
```
> The classic Visitor pattern needs an accept method in every class and a visitor interface to add new operations over a fixed set of types. With a sealed hierarchy, each operation is simply a switch, and the compiler verifies that all cases are covered: if you add a Div record, both switches stop compiling until you handle it. New operations are cheap to add (a new method), new types are cheap to detect (compile errors). The same approach models State machines and abstract syntax trees.

### Dependency injection by hand

```java title="Constructor injection and a test double"
public class Main {
    interface PaymentGateway {
        boolean charge(int cents);
    }

    static class OrderService {
        private final PaymentGateway gateway;

        OrderService(PaymentGateway gateway) {                // the dependency is passed in
            this.gateway = gateway;
        }

        String checkout(int cents) {
            return gateway.charge(cents) ? "paid " + cents : "payment failed";
        }
    }

    public static void main(String[] args) {
        OrderService approvesSmall = new OrderService(cents -> cents < 10_000);
        OrderService alwaysDown = new OrderService(cents -> false);

        System.out.println(approvesSmall.checkout(2_500));
        System.out.println(approvesSmall.checkout(25_000));
        System.out.println(alwaysDown.checkout(100));
    }
}
```
```output
paid 2500
payment failed
payment failed
```
> OrderService depends on an interface and receives its collaborator from outside, instead of creating it with new (or reaching for a Singleton). In production you pass the real gateway, in tests a fake lambda. Spring, Jakarta CDI and Guice automate the wiring ("inversion of control container"), but the pattern is just this constructor. It is the most important pattern for testable code.

## Common mistakes and gotchas

**Pattern-first design.** Starting from "which pattern can I use?" instead of from the problem. A pattern earns its place only when it removes real duplication or coupling.

**Over-engineering with factories, builders and strategies for trivial code.** A constructor or an `if` is fine when there is one case.

**A global Singleton for everything.** Hidden dependencies, hard to test, trouble with several class loaders and with concurrency. Prefer dependency injection.

**Non-thread-safe lazy Singleton.** The naive `if (instance == null) instance = new X();` creates two instances under concurrency; double-checked locking without `volatile` is broken. Use an enum or the holder idiom.

**Mutable builders shared between threads, or builders that produce mutable objects.** Build once, copy the collections (`List.copyOf`).

**Inheritance where decoration or composition fits.** Subclass explosions (`MilkSugarEspresso`) and fragile base classes.

**Observers that are never removed.** Memory leaks, and surprises when the subject calls observers that were supposed to be dead; also notification order and exceptions thrown by one observer breaking the others.

**Calling overridable methods from a Template Method constructor.** Subclass state is not yet initialised.

**Visitor in modern Java.** Writing the full double-dispatch machinery when a sealed type and a `switch` suffice.

**Confusing Proxy, Decorator and Adapter.** All wrap an object. *Adapter* changes the interface, *Decorator* keeps the interface and adds behaviour, *Proxy* keeps the interface and controls access (laziness, security, remote, caching).

**Naming classes after patterns without the intent** (`UserFactoryManagerImpl`). Names should describe the domain.

**Forgetting that language features changed.** Strategy, Command and Observer are now one-line lambdas; do not write three classes where a lambda is enough.

## Under the hood

**Where the patterns sit in the JDK.**

| Pattern | JDK example |
|---|---|
| Singleton | `Runtime.getRuntime()`, enum constants |
| Static factory | `List.of`, `Integer.valueOf`, `LocalDate.of`, `Executors.newFixedThreadPool` |
| Builder | `StringBuilder`, `HttpRequest.newBuilder()`, `Stream.Builder`, `Locale.Builder` |
| Adapter | `InputStreamReader`, `Arrays.asList`, `Collections.enumeration` |
| Decorator | `BufferedInputStream`, `Collections.synchronizedList`, `Collections.unmodifiableList` |
| Proxy | `java.lang.reflect.Proxy`, RMI stubs |
| Strategy | `Comparator`, `ThreadFactory`, `RejectedExecutionHandler` |
| Observer | `Flow.Subscriber`, `PropertyChangeListener`, Swing listeners |
| Template Method | `AbstractList`, `AbstractMap`, `InputStream` |
| Iterator | `Iterator`, `Iterable`, the enhanced `for` loop |
| Command | `Runnable`, `Callable` |
| Composite | `java.awt` component trees, `Path`/`File` hierarchies |
| Chain of Responsibility | servlet filters, logging handlers, Spring Security filters |
| Flyweight | `Integer.valueOf` cache, string pool |
| Prototype | `Object.clone()` (problematic; prefer copy constructors) |

**Why the enum singleton is safe.** The JVM instantiates enum constants exactly once during class initialisation (which is thread-safe), refuses to create enum instances through reflection (`Constructor.newInstance` throws), and serialisation of enums writes only the name, so deserialising returns the existing constant.

**The holder idiom and the JMM.** Class initialisation takes an internal lock and gives a happens-before edge to every thread that uses the class afterwards, so the instance is safely published without `volatile` or `synchronized` in the accessor.

**Proxies and frameworks.** Spring's `@Transactional`, `@Cacheable` and Spring Data repositories are Decorators/Proxies created at start-up (JDK proxies for interfaces, generated subclasses for classes). That is why they do not apply on self-invocation and on `private` or `final` methods.

**Dispatch.** The Visitor exists because Java has only *single dispatch* (the method chosen depends on the run-time type of the receiver, not of the arguments). Pattern-matching `switch` adds a form of dispatch on the run-time type of the argument, which makes the double-dispatch trick unnecessary.

**Cost.** Patterns that add indirection (decorators, proxies, strategies) cost a virtual call; the JIT usually inlines monomorphic and bimorphic call sites, so the overhead is normally negligible compared to readability benefits.

## Best practices

* Start with the **problem and the simplest code**; introduce a pattern when the pain (duplication, coupling, untestable code) is real.
* **Program to interfaces**, favour **composition** over inheritance, keep classes small and immutable where possible.
* Use **dependency injection** (even by hand, through constructors) rather than Singletons and `new` inside business logic.
* Use **lambdas** for single-method strategies, commands and callbacks; use **sealed types and records** for variants and visitors.
* Write Singletons as **enums**, or use the holder idiom; make builders produce **immutable** objects.
* Give observers an **unsubscribe** path and decide how to handle observer exceptions.
* **Name things by the domain**, mention the pattern in a comment or Javadoc if it helps readers.
* Learn the **JDK's** own use of the patterns, since they show idiomatic implementations.
* Keep the **trade-offs** in mind: every pattern adds indirection.

## Practice

**Exercise 1.** Which pattern is each of these, and why? (a) `new BufferedReader(new FileReader(file))` (b) `list.sort(Comparator.comparing(String::length))` (c) `Executors.newFixedThreadPool(4)` (d) `Collections.unmodifiableList(list)`

:::solution
(a) **Decorator**: the BufferedReader wraps another Reader with the same interface and adds buffering. (b) **Strategy**: the comparator is an interchangeable algorithm passed to the sort. (c) **Factory** (static factory method): it creates a configured executor without exposing the concrete class. (d) **Decorator** (also described as a read-only Proxy/view): it wraps the list, keeps the `List` interface and changes the behaviour of the mutators.
:::

**Exercise 2.** Write a `Logger` interface with `log(String)` and a decorator `TimestampLogger` that prefixes every message with a fixed text `"[t]"` (to keep the output stable), wrapping any other `Logger`. Log `"started"` through the decorated console logger.

:::solution
```java
public class Main {
    interface Logger {
        void log(String message);
    }

    static class ConsoleLogger implements Logger {
        @Override
        public void log(String message) {
            System.out.println(message);
        }
    }

    static class TimestampLogger implements Logger {
        private final Logger next;

        TimestampLogger(Logger next) {
            this.next = next;
        }

        @Override
        public void log(String message) {
            next.log("[t] " + message);
        }
    }

    public static void main(String[] args) {
        Logger logger = new TimestampLogger(new ConsoleLogger());
        logger.log("started");
    }
}
```
```output
[t] started
```
A real decorator would insert the current time from an injected `Clock`. Because the decorator implements the same interface, it can be stacked with others (for example a `FilteringLogger`) in any order.
:::

**Exercise 3.** Replace this `switch`-based selection with the Strategy pattern using a `Map<String, IntBinaryOperator>`, and print the result of `calculate("mul", 6, 7)`.

```java no-run
static int calculate(String op, int a, int b) {
    switch (op) {
        case "add": return a + b;
        case "sub": return a - b;
        case "mul": return a * b;
        default: throw new IllegalArgumentException(op);
    }
}
```

:::solution
```java
import java.util.Map;
import java.util.function.IntBinaryOperator;

public class Main {
    private static final Map<String, IntBinaryOperator> OPERATIONS = Map.of(
            "add", (a, b) -> a + b,
            "sub", (a, b) -> a - b,
            "mul", (a, b) -> a * b);

    static int calculate(String op, int a, int b) {
        IntBinaryOperator strategy = OPERATIONS.get(op);
        if (strategy == null) {
            throw new IllegalArgumentException(op);
        }
        return strategy.applyAsInt(a, b);
    }

    public static void main(String[] args) {
        System.out.println(calculate("mul", 6, 7));
    }
}
```
```output
42
```
New operations are added by registering one more lambda; the dispatch code does not change.
:::

**Exercise 4.** Add a new record `Neg(Expr operand)` (unary minus) to the sealed expression hierarchy of the lesson. What happens to the two `switch` expressions, and what do you have to do?

:::solution
The sealed interface must list the new subtype (`permits Num, Add, Mul, Neg`). Both `switch` expressions then fail to compile with "the switch expression does not cover all possible input values", which is exactly the benefit: the compiler shows every place to update. Each one needs a case:

```java
public class Main {
    sealed interface Expr permits Num, Add, Neg { }
    record Num(int value) implements Expr { }
    record Add(Expr left, Expr right) implements Expr { }
    record Neg(Expr operand) implements Expr { }

    static int eval(Expr e) {
        return switch (e) {
            case Num n -> n.value();
            case Add a -> eval(a.left()) + eval(a.right());
            case Neg n -> -eval(n.operand());
        };
    }

    public static void main(String[] args) {
        System.out.println(eval(new Add(new Num(10), new Neg(new Num(4)))));
    }
}
```
```output
6
```
:::

**Exercise 5.** Implement a thread-safe lazy singleton `Clock` class with the holder idiom, and print whether two calls to `getInstance()` return the same object.

:::solution
```java
public class Main {
    static class AppClock {
        private AppClock() { }

        private static class Holder {
            static final AppClock INSTANCE = new AppClock();
        }

        static AppClock getInstance() {
            return Holder.INSTANCE;
        }
    }

    public static void main(String[] args) {
        System.out.println(AppClock.getInstance() == AppClock.getInstance());
    }
}
```
```output
true
```
The `Holder` class is initialised the first time `getInstance()` runs, once and in a thread-safe way, without any explicit synchronisation.
:::

**Mini-challenge: a notification system.** Combine patterns: define a `Notifier` interface (`void send(String message)`), an `EmailNotifier` and an `SmsNotifier` that "send" by printing `email: <message>` and `sms: <message>`, and a `Decorator` `UpperCaseNotifier` that upper-cases messages. Then build a `NotificationService` (constructor injection) that sends one message to a list of notifiers. Send `"build finished"` to an email notifier and a decorated SMS notifier.

:::hint
`NotificationService(List<Notifier> notifiers)`; the decorator wraps a `Notifier` and passes `message.toUpperCase()` on.
:::

:::solution
```java
import java.util.List;

public class Main {
    interface Notifier {
        void send(String message);
    }

    static class EmailNotifier implements Notifier {
        public void send(String message) {
            System.out.println("email: " + message);
        }
    }

    static class SmsNotifier implements Notifier {
        public void send(String message) {
            System.out.println("sms: " + message);
        }
    }

    static class UpperCaseNotifier implements Notifier {
        private final Notifier wrapped;

        UpperCaseNotifier(Notifier wrapped) {
            this.wrapped = wrapped;
        }

        public void send(String message) {
            wrapped.send(message.toUpperCase());
        }
    }

    static class NotificationService {
        private final List<Notifier> notifiers;

        NotificationService(List<Notifier> notifiers) {
            this.notifiers = List.copyOf(notifiers);
        }

        void broadcast(String message) {
            notifiers.forEach(n -> n.send(message));
        }
    }

    public static void main(String[] args) {
        NotificationService service = new NotificationService(
                List.of(new EmailNotifier(), new UpperCaseNotifier(new SmsNotifier())));
        service.broadcast("build finished");
    }
}
```
```output
email: build finished
sms: BUILD FINISHED
```
The service depends only on the `Notifier` interface (dependency injection), each channel is interchangeable (strategy), and the upper-casing is added by wrapping (decorator) without touching the SMS class. Adding a Slack notifier means adding one class and one entry in the list.
:::

## Quick quiz

**1.** What is the difference between the Strategy and the Template Method patterns?

:::answer
Both vary part of an algorithm. Template Method uses inheritance: the superclass fixes the skeleton and subclasses override steps. Strategy uses composition: the algorithm is an object (or lambda) passed in, so it can be swapped at run time.
:::

**2.** Why is an `enum` a good way to implement a Singleton?

:::answer
The JVM guarantees a single instance per constant, creates it thread-safely, prevents reflective instantiation and keeps it unique across serialisation, with almost no code.
:::

**3.** What is the difference between Decorator, Adapter and Proxy?

:::answer
Adapter changes an object's interface to the one a client expects. Decorator keeps the interface and adds behaviour. Proxy keeps the interface and controls access to the real object (lazy loading, security, caching, remoting).
:::

**4.** When would you use the Builder pattern?

:::answer
When an object has many parameters, several of them optional, or needs validation before it is created, and you want it to end up immutable. The builder avoids telescoping constructors and unreadable argument lists.
:::

**5.** How do sealed types and pattern-matching `switch` relate to the Visitor pattern?

:::answer
They solve the same problem, adding operations over a fixed family of types, more simply: each operation is one `switch` over the sealed hierarchy and the compiler checks exhaustiveness, so no `accept` methods or visitor interfaces are needed.
:::

## Interview corner

* Name the patterns you have used and where. (Very common.) *Pick real examples: Strategy with `Comparator`, Builder, Factory, Observer, Decorator in `java.io`.*
* Implement a thread-safe Singleton. Why is double-checked locking tricky? (Very common.) *Enum or holder idiom; `volatile` for DCL.*
* Factory method versus Abstract Factory; Builder versus Factory. (Common.) *One product versus families of products; step-by-step construction versus choosing a type.*
* Decorator versus Inheritance; Decorator versus Proxy versus Adapter. (Common.) *Dynamic composition versus subclass explosion; intent.*
* Strategy versus State. *Client chooses versus the object changes its own behaviour.*
* Explain Observer and where it appears in Java. *Listeners, `Flow`, event buses.*
* What are the SOLID principles and how do patterns relate? (Common.) *Patterns apply Open/Closed, Dependency Inversion and others.*
* What is dependency injection and what is an IoC container? (Very common for Spring jobs.) *Constructor injection; the container creates and wires beans.*
* How do lambdas and sealed types change the classic patterns? (Senior.) *Strategy, Command, Observer as lambdas; Visitor as a switch.*
* Design a parking lot, elevator, or notification system (low-level design). (Common.) *Identify the entities and use Strategy, State, Observer where behaviour varies; see the Interview Prep track.*

## Summary

* **Design patterns** are named solutions to recurring design problems: **creational** (Singleton, Factory, Builder), **structural** (Adapter, Decorator, Proxy, Composite) and **behavioural** (Strategy, Observer, Template Method, Command, State, Visitor).
* Modern Java simplifies many of them: **lambdas** for Strategy, Command and Observer callbacks, **enum** Singletons, **records** for data, **sealed types with pattern matching** instead of Visitor.
* **Constructor-based dependency injection** keeps code testable and replaces most Singletons and hand-written factories.
* Recognise patterns in the JDK (`java.io` decorators, `Comparator` strategy, `Executors` factories) and use them when they solve a real problem, not by default.
* Every pattern costs some indirection; prefer the simplest design that works.

Next: Modules (JPMS), covered in the following batch, together with more architecture topics.

## References

* Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides, *Design Patterns: Elements of Reusable Object-Oriented Software* (book, 1994)
* Joshua Bloch, *Effective Java*, 3rd edition, Items 1 to 5 (static factories, builders, singletons, dependency injection) (book)
* [Java SE 25 API: `java.util.concurrent.Flow`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Flow.html), [`Comparator`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Comparator.html) and [`java.io`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/io/package-summary.html) (patterns in the standard library)
* [JEP 409: Sealed Classes](https://openjdk.org/jeps/409) and [JEP 441: Pattern Matching for switch](https://openjdk.org/jeps/441)
* Martin Fowler, [Inversion of Control Containers and the Dependency Injection pattern](https://martinfowler.com/articles/injection.html)
