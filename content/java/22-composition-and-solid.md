---
title: Composition over Inheritance and SOLID
description: Learn when to build classes from parts instead of extending them, and apply the five SOLID design principles with small, runnable before-and-after examples.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 22
---

## Why this matters

Knowing the syntax of classes, interfaces and inheritance is not the same as designing well with them. Most real-world pain comes from design: a change that breaks five unrelated classes, a class nobody dares to touch, a subclass that "almost" fits. This lesson gives you the small set of ideas that experienced Java developers use to avoid that: prefer **composition** to inheritance, and follow the **SOLID** principles. They are asked about in almost every mid-level and senior interview, usually as "explain it with an example", so each principle here comes with code you can run.

## Prerequisites

* [Inheritance](lesson:inheritance), [Polymorphism](lesson:polymorphism) and [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces).
* [Encapsulation and Immutability](lesson:encapsulation-and-immutability): hiding details behind an interface.
* [Records](lesson:records) and [Sealed Types and Pattern Matching](lesson:sealed-types-and-pattern-matching) (used in a few examples).

## Concept: "Is-a" versus "has-a"

**Inheritance** models *is-a*: a `Dog` is an `Animal`. **Composition** models *has-a*: a `Car` has an `Engine`. In composition, a class keeps a reference to another object in a field and **delegates** work to it.

Inheritance has real costs:

* **It is tight coupling.** A subclass depends on the implementation details of its superclass, not just its public behaviour. A change in the parent can break children (the *fragile base class* problem).
* **It breaks encapsulation.** The subclass sees `protected` internals and inherited behaviour you may not want.
* **It is fixed at compile time.** An object cannot change its parent class later.
* **It is single.** A class has only one superclass.

Composition avoids these: you depend on a small **interface**, can swap the part at run time, and can combine several parts. Hence the guideline *"favour composition over inheritance"* (it is *favour*, not *never*: use inheritance for a genuine, stable is-a relationship, where the subclass honours the whole contract of its parent).

## Concept: The SOLID principles

SOLID is five guidelines for object-oriented design, popularised by Robert C. Martin. They are rules of thumb, not laws.

| Letter | Principle | In one sentence |
|---|---|---|
| **S** | Single Responsibility | A class should have **one reason to change**. |
| **O** | Open/Closed | Open for **extension**, closed for **modification**: add behaviour by adding code, not by editing tested code. |
| **L** | Liskov Substitution | A subtype must be usable **anywhere its supertype is** without breaking the program's correctness. |
| **I** | Interface Segregation | Prefer **several small interfaces** to one large one; no class should depend on methods it does not use. |
| **D** | Dependency Inversion | Depend on **abstractions**, not concrete classes; high-level code should not construct its low-level details. |

## Code examples

### Inheritance gone wrong: a fragile base class

```java title="The inherited-counter trap"
import java.util.Collection;
import java.util.HashSet;
import java.util.List;

class InstrumentedSet extends HashSet<String> {
    private int addCount = 0;

    @Override
    public boolean add(String s) {
        addCount++;
        return super.add(s);
    }

    @Override
    public boolean addAll(Collection<? extends String> c) {
        addCount += c.size();
        return super.addAll(c);
    }

    int addCount() {
        return addCount;
    }
}

public class Main {
    public static void main(String[] args) {
        InstrumentedSet set = new InstrumentedSet();
        set.addAll(List.of("a", "b", "c"));
        System.out.println(set.addCount());
    }
}
```
```output
6
```
> We added three items and expected 3. The counter says 6. It happens that HashSet inherits addAll from AbstractCollection, which is implemented by calling add for each element, so every item was counted twice: once by our addAll override and once by our add override. The subclass depends on an undocumented implementation detail of its parent, and a different JDK version could change the result in either direction. This is the fragile base class problem.

### The fix: composition and delegation

```java title="Wrapping instead of extending"
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

class CountingList {
    private final List<String> inner = new ArrayList<>();
    private int addCount = 0;

    boolean add(String s) {
        addCount++;
        return inner.add(s);
    }

    boolean addAll(Collection<String> c) {
        addCount += c.size();
        return inner.addAll(c);
    }

    int addCount() {
        return addCount;
    }

    int size() {
        return inner.size();
    }
}

public class Main {
    public static void main(String[] args) {
        CountingList list = new CountingList();
        list.addAll(List.of("a", "b", "c"));
        list.add("d");
        System.out.println(list.addCount() + " " + list.size());
    }
}
```
```output
4 4
```
> CountingList has a list instead of being one, and forwards calls to it. What the inner list does internally can no longer affect our counter, and only the methods we chose to expose are available. (A fuller version would implement an interface, so it could be used wherever a list-like type is needed.)

### Composition with an interface: swapping behaviour

```java title="Strategy through composition"
interface Discount {
    long apply(long cents);
}

class NoDiscount implements Discount {
    @Override
    public long apply(long cents) {
        return cents;
    }
}

class PercentOff implements Discount {
    private final int percent;

    PercentOff(int percent) {
        this.percent = percent;
    }

    @Override
    public long apply(long cents) {
        return cents * (100 - percent) / 100;
    }
}

class Checkout {
    private Discount discount;                  // has-a Discount

    Checkout(Discount discount) {
        this.discount = discount;
    }

    void setDiscount(Discount discount) {       // can change at run time
        this.discount = discount;
    }

    long total(long cents) {
        return discount.apply(cents);
    }
}

public class Main {
    public static void main(String[] args) {
        Checkout checkout = new Checkout(new NoDiscount());
        System.out.println(checkout.total(2000));
        checkout.setDiscount(new PercentOff(25));
        System.out.println(checkout.total(2000));
    }
}
```
```output
2000
1500
```
> With inheritance we would need subclasses such as DiscountedCheckout, and an object could not change its discount. With composition the behaviour is a part that can be replaced, even while the program is running. This is the Strategy pattern, and it also illustrates the open/closed principle: a new discount is a new class, and Checkout is not edited.

### S: single responsibility

```java title="One reason to change"
import java.util.List;

record Order(String customer, List<Long> lineCents) { }

// Responsibility 1: pricing rules
class PriceCalculator {
    long total(Order order) {
        long sum = 0;
        for (long cents : order.lineCents()) {
            sum += cents;
        }
        return sum;
    }
}

// Responsibility 2: presentation
class ReceiptFormatter {
    String format(Order order, long total) {
        return order.customer() + ": " + total / 100 + "." + String.format("%02d", total % 100);
    }
}

public class Main {
    public static void main(String[] args) {
        Order order = new Order("Ada", List.of(1250L, 399L));
        long total = new PriceCalculator().total(order);
        System.out.println(new ReceiptFormatter().format(order, total));
    }
}
```
```output
Ada: 16.49
```
> If one Order class calculated prices, printed receipts and saved itself to a database, a change to the tax rules, the receipt layout or the database would all force edits to the same class. Splitting them means each change touches one class. Do not take it to the extreme: a class with one method is not automatically better.

### O: open/closed, with a sealed type or a polymorphic interface

```java title="Adding a shape without editing old code"
import java.util.List;
import java.util.Locale;

interface Shape {
    double area();
}

record Circle(double radius) implements Shape {
    @Override
    public double area() {
        return Math.PI * radius * radius;
    }
}

record Square(double side) implements Shape {
    @Override
    public double area() {
        return side * side;
    }
}

// Added later, with no change to AreaReport or the existing shapes:
record Triangle(double base, double height) implements Shape {
    @Override
    public double area() {
        return 0.5 * base * height;
    }
}

class AreaReport {
    double total(List<Shape> shapes) {
        double sum = 0;
        for (Shape shape : shapes) {
            sum += shape.area();
        }
        return sum;
    }
}

public class Main {
    public static void main(String[] args) {
        List<Shape> shapes = List.of(new Circle(1), new Square(2), new Triangle(3, 4));
        System.out.println(String.format(Locale.US, "%.2f", new AreaReport().total(shapes)));
    }
}
```
```output
13.14
```
> The alternative is a method with a chain of if (shape instanceof Circle) ... else if (shape instanceof Square) ..., which must be edited for every new shape. Here the report is closed for modification and open for extension. When the set of types is closed and the operations keep growing, a sealed hierarchy with a pattern-matching switch (the previous lesson) is the better fit: you trade extensibility of types for extensibility of operations.

### L: Liskov substitution

```java title="A subtype that breaks its parent's promise"
class Rectangle {
    protected int width;
    protected int height;

    void setWidth(int width) {
        this.width = width;
    }

    void setHeight(int height) {
        this.height = height;
    }

    int area() {
        return width * height;
    }
}

class Square extends Rectangle {
    @Override
    void setWidth(int width) {
        this.width = width;
        this.height = width;                  // keeps it square
    }

    @Override
    void setHeight(int height) {
        this.width = height;
        this.height = height;
    }
}

public class Main {
    static void stretch(Rectangle r) {
        r.setWidth(5);
        r.setHeight(2);
        System.out.println(r.area());         // a Rectangle user expects 10
    }

    public static void main(String[] args) {
        stretch(new Rectangle());
        stretch(new Square());
    }
}
```
```output
10
4
```
> Mathematically a square is a rectangle, but this mutable Square cannot honour Rectangle's promise that width and height change independently. Code written for Rectangle gets a wrong answer when handed a Square. The substitution fails, so the inheritance is wrong. Better designs: make both immutable and implement a common Shape interface, or drop the relationship. The rule of thumb is that a subclass may not strengthen preconditions, weaken postconditions or break invariants of the parent.

### I: interface segregation

```java title="Small, focused interfaces"
interface Printer {
    String print(String doc);
}

interface Scanner2 {
    String scan();
}

class BasicPrinter implements Printer {
    @Override
    public String print(String doc) {
        return "printed " + doc;
    }
}

class OfficeMachine implements Printer, Scanner2 {
    @Override
    public String print(String doc) {
        return "office printed " + doc;
    }

    @Override
    public String scan() {
        return "scanned page";
    }
}

public class Main {
    static void printAll(Printer printer) {
        System.out.println(printer.print("report"));
    }

    public static void main(String[] args) {
        printAll(new BasicPrinter());
        printAll(new OfficeMachine());
        System.out.println(new OfficeMachine().scan());
    }
}
```
```output
printed report
office printed report
scanned page
```
> With one fat interface MultiFunctionDevice { print(); scan(); fax(); }, BasicPrinter would be forced to implement scan and fax, usually by throwing UnsupportedOperationException, which also breaks Liskov. Small interfaces let a class declare exactly what it can do, and let a method ask for exactly what it needs: printAll only needs a Printer. (The JDK has many examples: Comparable, Runnable, Iterable, AutoCloseable.)

### D: dependency inversion and injection

```java title="Depending on an abstraction"
interface MessageSender {
    String send(String to, String text);
}

class EmailSender implements MessageSender {
    @Override
    public String send(String to, String text) {
        return "email to " + to + ": " + text;
    }
}

class FakeSender implements MessageSender {
    @Override
    public String send(String to, String text) {
        return "[test] " + to + " <- " + text;
    }
}

class Welcome {
    private final MessageSender sender;          // abstraction, handed in from outside

    Welcome(MessageSender sender) {
        this.sender = sender;
    }

    String greet(String user) {
        return sender.send(user, "welcome!");
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Welcome(new EmailSender()).greet("ada"));
        System.out.println(new Welcome(new FakeSender()).greet("ada"));
    }
}
```
```output
email to ada: welcome!
[test] ada <- welcome!
```
> Welcome does not write new EmailSender() itself. It is given something that can send, through its constructor. This is dependency injection, the practical form of dependency inversion. Production code passes the real sender; a unit test passes a fake that sends nothing. Frameworks such as Spring automate exactly this wiring, so this small pattern is the foundation of how most enterprise Java is organised.

## Common mistakes and gotchas

**Inheriting for code reuse.** `class Stack extends ArrayList` exposes methods that break a stack's rules. If it is not a true is-a relationship, use a field.

**"Square extends Rectangle".** The standard Liskov violation, shown above. Check substitutability, not only the English sentence.

**Overriding a method that the parent calls internally.** The `InstrumentedSet` bug. Design for inheritance (document the self-use) or prohibit it (`final`).

**Inheriting from classes not designed for it.** Prefer to extend only classes that are abstract or documented for extension, and make your own classes `final` by default.

**Exposing the composed object.** Returning the inner list from a getter breaks encapsulation. Delegate the methods you want to offer.

**Applying SOLID mechanically.** One-method classes, an interface for every class, and layers of indirection make code harder, not easier. An interface with one implementation and no foreseeable second one is often noise. Add abstractions where change actually happens.

**Confusing dependency inversion with dependency injection.** The first is a design principle (depend on abstractions); the second is one technique (pass dependencies in) to achieve it.

**`new` inside business logic.** A class that creates its own collaborators (`new EmailSender()`) cannot be tested in isolation or reconfigured.

**Fat interfaces with `UnsupportedOperationException`.** A sign that the interface is too broad.

**Using `instanceof` chains for behaviour** that belongs in the types (open/closed), unless the hierarchy is sealed and you are deliberately choosing pattern matching.

**Treating the principles as laws.** They are heuristics that trade off against simplicity; explain *why* you applied or ignored one.

## Under the hood

**Delegation costs almost nothing.** A call through a composed object is one extra method call. HotSpot's JIT inlines small methods (and, for interface calls with few implementations, uses inline caches and class-hierarchy analysis, as described in the polymorphism lesson), so a delegating wrapper normally performs like the direct call.

**Why the fragile base class problem exists.** An overriding method is invoked by the parent's code through `invokevirtual`, so the parent's *private implementation choices* (does `addAll` call `add`? For `HashSet` it does; for `ArrayList` it does not) leak into the observable behaviour of every subclass. That is a "self-use" contract, and Java's compiler cannot check it. The JDK documents self-use where it matters (the Javadoc of `AbstractCollection.addAll` describes how it uses `add`), as *Effective Java* recommends.

**`final` and sealed as design tools.** A `final` class (and, in recent Java, a `sealed` hierarchy) tells both the compiler and the reader that extension is not part of the design. The JVM can then devirtualise calls to it with certainty.

**Dependency injection frameworks** such as Spring or Jakarta CDI are, at heart, objects that read your constructors, create the required collaborators and pass them in, usually with reflection and generated proxies. Understanding constructor injection by hand, as above, is all you need to follow what they do.

**Records and sealed interfaces help SOLID.** Records make small, immutable value types cheap (Single Responsibility, no aliasing bugs), and sealed interfaces make a closed set of alternatives explicit, while keeping the compiler's exhaustiveness check as a safety net where the Open/Closed principle is traded away on purpose.

## Best practices

* **Favour composition**: hold a collaborator in a field, expose a small interface, delegate.
* Use inheritance only for a true is-a relationship where the subclass honours the entire parent contract, and where the parent was designed for it (abstract, documented). Otherwise make classes `final`.
* Program to **interfaces**: fields, parameters and return types should usually be interface types (`List`, `MessageSender`).
* Pass dependencies in through the **constructor**; keep `new` out of business logic.
* Keep classes small and cohesive: if you cannot name a class without "and", split it.
* Keep interfaces small and role-based.
* Extend behaviour by adding classes, not by adding `if` branches to old ones, **when you expect that kind of change**.
* Check Liskov: could a caller written for the parent type tell the difference?
* Prefer immutable value types (records), which sidestep many substitution and aliasing problems.
* Do not add abstractions you do not need yet. Refactor when the second variation appears.

## Practice

**Exercise 1.** Predict the output, and explain the surprise.

```java
import java.util.Collection;
import java.util.HashSet;
import java.util.List;

class CountingSet extends HashSet<String> {
    int adds = 0;

    @Override
    public boolean add(String s) {
        adds++;
        return super.add(s);
    }

    @Override
    public boolean addAll(Collection<? extends String> c) {
        adds += c.size();
        return super.addAll(c);
    }
}

public class Main {
    public static void main(String[] args) {
        CountingSet set = new CountingSet();
        set.add("x");
        set.addAll(List.of("a", "b"));
        System.out.println(set.adds);
        System.out.println(set.size());
    }
}
```

:::solution
It prints `5` and `3`. The set holds 3 elements, but the counter says 5: `add("x")` counted 1, then `addAll` counted its 2 elements, and the inherited `addAll` calls our overridden `add` for each of them, counting 2 more. The subclass depends on how the parent is implemented internally, which is the argument for composition.

```java
import java.util.Collection;
import java.util.HashSet;
import java.util.List;

class CountingSet extends HashSet<String> {
    int adds = 0;

    @Override
    public boolean add(String s) {
        adds++;
        return super.add(s);
    }

    @Override
    public boolean addAll(Collection<? extends String> c) {
        adds += c.size();
        return super.addAll(c);
    }
}

public class Main {
    public static void main(String[] args) {
        CountingSet set = new CountingSet();
        set.add("x");
        set.addAll(List.of("a", "b"));
        System.out.println(set.adds);
        System.out.println(set.size());
    }
}
```
```output
5
3
```
:::

**Exercise 2.** Rewrite `Stack extends ArrayList<String>` using composition so that only `push`, `pop` and `size` are available. Push `a` and `b`, pop once and print the result and the size.

```java no-run
import java.util.ArrayList;

class Stack extends ArrayList<String> {
    void push(String s) { add(s); }
    String pop() { return remove(size() - 1); }
}
```

:::solution
```java
import java.util.ArrayList;
import java.util.List;

class Stack {
    private final List<String> items = new ArrayList<>();

    void push(String s) {
        items.add(s);
    }

    String pop() {
        return items.remove(items.size() - 1);
    }

    int size() {
        return items.size();
    }
}

public class Main {
    public static void main(String[] args) {
        Stack stack = new Stack();
        stack.push("a");
        stack.push("b");
        System.out.println(stack.pop());
        System.out.println(stack.size());
    }
}
```
```output
b
1
```
With the inherited version, callers could also call `add(0, x)`, `remove(0)` or `clear()` and break the last-in-first-out discipline. With composition, nothing but the three methods exists, and the storage can be replaced later without changing a single caller.
:::

**Exercise 3.** Which SOLID principle does this violate, and how would you fix it?

```java no-run
class ReportService {
    String render(Report r, String format) {
        if (format.equals("html")) { return "<h1>" + r.title() + "</h1>"; }
        else if (format.equals("text")) { return r.title().toUpperCase(); }
        else { throw new IllegalArgumentException(format); }
    }
}
```

:::solution
It violates **open/closed** (every new format means editing `render`) and mixes the choice of format with the rendering. Introduce an interface, one class per format, and pass the chosen one in:

```java
interface Renderer {
    String render(String title);
}

class HtmlRenderer implements Renderer {
    @Override
    public String render(String title) {
        return "<h1>" + title + "</h1>";
    }
}

class TextRenderer implements Renderer {
    @Override
    public String render(String title) {
        return title.toUpperCase();
    }
}

class ReportService {
    private final Renderer renderer;

    ReportService(Renderer renderer) {
        this.renderer = renderer;
    }

    String render(String title) {
        return renderer.render(title);
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new ReportService(new HtmlRenderer()).render("Sales"));
        System.out.println(new ReportService(new TextRenderer()).render("Sales"));
    }
}
```
```output
<h1>Sales</h1>
SALES
```
A new format is now a new class. It also applies dependency inversion: `ReportService` depends on the `Renderer` abstraction.
:::

**Exercise 4.** A `Bird` class has `fly()`. A new `Penguin extends Bird` overrides `fly()` to throw `UnsupportedOperationException`. Which principle does this break, and what is a better design? Write the better design and print what each can do.

:::hint
Not every bird flies. Split the capability out: a `Bird` has a name, and a separate `Flyer` interface has `fly()`.
:::

:::solution
It breaks **Liskov substitution**: code written for `Bird` that calls `fly()` fails for `Penguin`. (It also hints at interface segregation: `Bird` promises too much.) Separate the capability:

```java
interface Bird {
    String name();
}

interface Flyer {
    String fly();
}

class Sparrow implements Bird, Flyer {
    @Override
    public String name() {
        return "sparrow";
    }

    @Override
    public String fly() {
        return "flaps away";
    }
}

class Penguin implements Bird {
    @Override
    public String name() {
        return "penguin";
    }
}

public class Main {
    public static void main(String[] args) {
        Bird[] birds = {new Sparrow(), new Penguin()};
        for (Bird bird : birds) {
            if (bird instanceof Flyer flyer) {
                System.out.println(bird.name() + " " + flyer.fly());
            } else {
                System.out.println(bird.name() + " cannot fly");
            }
        }
    }
}
```
```output
sparrow flaps away
penguin cannot fly
```
Now a method that needs a flying thing asks for a `Flyer`, and the compiler guarantees that every `Flyer` can fly.
:::

**Exercise 5.** `Notifier` creates its own `EmailSender`, so it cannot be tested without sending real email. Apply dependency inversion so that a test can pass a recording fake, and show it.

```java no-run
class EmailSender {
    void send(String to, String msg) { /* connects to a mail server */ }
}

class Notifier {
    private final EmailSender sender = new EmailSender();
    void alert(String user) { sender.send(user, "alert!"); }
}
```

:::solution
```java
import java.util.ArrayList;
import java.util.List;

interface Sender {
    void send(String to, String msg);
}

class EmailSender implements Sender {
    @Override
    public void send(String to, String msg) {
        // would connect to a mail server
    }
}

class RecordingSender implements Sender {
    final List<String> sent = new ArrayList<>();

    @Override
    public void send(String to, String msg) {
        sent.add(to + ": " + msg);
    }
}

class Notifier {
    private final Sender sender;

    Notifier(Sender sender) {
        this.sender = sender;
    }

    void alert(String user) {
        sender.send(user, "alert!");
    }
}

public class Main {
    public static void main(String[] args) {
        RecordingSender fake = new RecordingSender();
        new Notifier(fake).alert("ada");
        System.out.println(fake.sent);
    }
}
```
```output
[ada: alert!]
```
`Notifier` depends on the `Sender` interface and receives it through the constructor. The test inspects what the fake recorded, and production code passes an `EmailSender`.
:::

**Mini-challenge: a text pipeline.** Build a small text-processing pipeline using composition. Define `interface Step { String apply(String text); }` and implementations `Trim`, `Upper` and `Replace(String from, String to)`. Write a class `Pipeline` that holds a list of steps (copied defensively), is itself a `Step`, and applies them in order. Run `"  hello world  "` through trim, upper, and replace `WORLD` with `JAVA`. Then nest: put that pipeline as one step of another pipeline that also appends `!`.

:::hint
`Pipeline` implements `Step`, so a pipeline can be a step inside another pipeline. `Pipeline.apply` loops over its steps, feeding each result to the next. An `Append` step is one more small class.
:::

:::solution
```java
import java.util.List;

interface Step {
    String apply(String text);
}

class Trim implements Step {
    @Override
    public String apply(String text) {
        return text.trim();
    }
}

class Upper implements Step {
    @Override
    public String apply(String text) {
        return text.toUpperCase();
    }
}

class Replace implements Step {
    private final String from;
    private final String to;

    Replace(String from, String to) {
        this.from = from;
        this.to = to;
    }

    @Override
    public String apply(String text) {
        return text.replace(from, to);
    }
}

class Append implements Step {
    private final String suffix;

    Append(String suffix) {
        this.suffix = suffix;
    }

    @Override
    public String apply(String text) {
        return text + suffix;
    }
}

class Pipeline implements Step {
    private final List<Step> steps;

    Pipeline(List<Step> steps) {
        this.steps = List.copyOf(steps);
    }

    @Override
    public String apply(String text) {
        String result = text;
        for (Step step : steps) {
            result = step.apply(result);
        }
        return result;
    }
}

public class Main {
    public static void main(String[] args) {
        Pipeline clean = new Pipeline(List.of(new Trim(), new Upper(), new Replace("WORLD", "JAVA")));
        System.out.println(clean.apply("  hello world  "));

        Pipeline loud = new Pipeline(List.of(clean, new Append("!")));
        System.out.println(loud.apply("  hello world  "));
    }
}
```
```output
HELLO JAVA
HELLO JAVA!
```
Small classes with one responsibility each, a common interface, and composition at every level. Adding a step is a new class (open/closed), each step depends only on text (no coupling) and a `Pipeline` is substitutable for a `Step` (Liskov). This is the Composite and Chain patterns, which you will meet again in the design patterns lessons.
:::

## Quick quiz

**1.** Give two reasons to favour composition over inheritance.

:::answer
Inheritance couples the subclass to the parent's implementation (fragile base class) and breaks encapsulation; it is fixed at compile time and limited to one parent. Composition depends only on an interface, can be changed at run time and can combine several parts.
:::

**2.** What does the Liskov substitution principle say?

:::answer
Objects of a subtype must be usable wherever the supertype is expected without changing the correctness of the program: a subclass must keep the parent's contract (not strengthen preconditions, weaken postconditions or break invariants).
:::

**3.** What is the open/closed principle, in one example?

:::answer
Code should be extendable without editing it. For example, an `AreaReport` that calls `shape.area()` on a `List<Shape>` works for a new `Triangle` class without being changed, whereas an `instanceof` chain must be edited for every new shape.
:::

**4.** What is the difference between dependency inversion and dependency injection?

:::answer
Dependency inversion is the principle: depend on abstractions rather than concrete classes. Dependency injection is a technique to achieve it: a class receives its collaborators from outside (usually through the constructor) instead of creating them.
:::

**5.** A class has a method that throws `UnsupportedOperationException` because it cannot support it. Which principles suggest a redesign?

:::answer
Interface segregation (the interface is too big) and Liskov substitution (the class cannot be used as its supertype promises). Split the interface so each class implements only what it supports.
:::

## Interview corner

* Composition versus inheritance: when would you use each? (Mid, extremely common.) *Is-a versus has-a, fragile base class, run-time flexibility; give the `InstrumentedSet` or `Stack extends ArrayList` example.*
* Explain the SOLID principles with examples. (Mid, extremely common.) *One example per letter, and the trade-offs.*
* Give an example that violates Liskov substitution. *`Square extends Rectangle`, `Penguin.fly()`.*
* What is dependency injection, and what are its benefits? *Testing, configuration, loose coupling; constructor injection.*
* How does the open/closed principle relate to polymorphism and to the Strategy pattern? *Abstractions as extension points.*
* What is the fragile base class problem? (Senior.) *Parent's self-use leaks into subclasses; document or prevent extension.*
* Why make a class `final`? *Design for extension or prohibit it; Effective Java Item 19.*
* What is the difference between an abstract class and an interface in design terms? *Shared state and code versus a capability or role; compare with the previous lesson.*
* When is following SOLID overkill? *Single implementation, no expected variation; premature abstraction.*
* How do Java frameworks use these principles? *Spring injects interfaces by constructor; `Comparator` as a strategy.*

## Summary

* Inheritance is *is-a* and couples subclass to parent; composition is *has-a* and couples only to an interface. **Favour composition**, and use inheritance only for true, stable is-a relationships designed for it.
* **S**ingle responsibility: one reason to change.
* **O**pen/closed: extend by adding code (new implementations), not by editing tested code.
* **L**iskov substitution: subtypes must honour the parent's whole contract.
* **I**nterface segregation: small, role-based interfaces.
* **D**ependency inversion: depend on abstractions, and inject collaborators through constructors.
* Principles are heuristics: apply them where change really happens, and keep things simple elsewhere.

Next: [Level 2 Mini-project: Library Manager](lesson:level-2-mini-project).

## References

* [Oracle Java tutorial: Inheritance](https://docs.oracle.com/javase/tutorial/java/IandI/subclasses.html) and [Interfaces](https://docs.oracle.com/javase/tutorial/java/IandI/createinterface.html)
* [Java SE 25 API: `java.util.AbstractCollection.addAll` (documented self-use)](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/AbstractCollection.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Item 18 (Favor composition over inheritance), Item 19 (Design and document for inheritance or else prohibit it), Item 20 (Prefer interfaces to abstract classes) (book)
* Barbara Liskov and Jeannette Wing, "A behavioral notion of subtyping", ACM TOPLAS 1994 (paper)
* Robert C. Martin, "Design Principles and Design Patterns" (2000) and *Clean Architecture* (2017) (the origin of the SOLID acronym)
