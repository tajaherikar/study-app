---
title: Spring Core and Dependency Injection
description: Understand inversion of control and dependency injection, the Spring container, beans and their scopes and lifecycle, configuration with annotations and Java code, profiles, events and how Spring uses proxies for AOP.
difficulty: ADVANCED
estimatedTime: 110
order: 57
---

## Why this matters

**Spring** is the most widely used Java application framework, and **dependency injection** (DI) is its foundation. Spring Boot, Spring Data, Spring Security and Spring Cloud all sit on top of the same container. Knowing what happens when you write `@Service`, `@Autowired` or `@Transactional`, and why a bean is a singleton by default, is the difference between using the framework and being surprised by it. "What is dependency injection?", "what is a bean?", "what are the bean scopes?" and "how does `@Transactional` work?" are among the most common Java interview questions.

## Prerequisites

* [Composition and SOLID](lesson:composition-and-solid): depend on abstractions, constructor injection by hand.
* [Design Patterns in Java](lesson:design-patterns-in-java): factory, singleton, strategy, proxy and observer, all used by Spring.
* [Reflection and Annotations](lesson:reflection-and-annotations): the container discovers and wires classes reflectively.
* [Mocking and Test Design with Mockito and AssertJ](lesson:mocking-and-test-design): why injected dependencies make testing easy.
* [Build Tools - Maven and Gradle](lesson:build-tools-maven-and-gradle): Spring is a set of dependencies.

## Concept: Inversion of control and dependency injection

Normally a class creates the objects it needs: `new PostgresOrderRepository()` inside `OrderService`. That *hard-wires* the choice, which makes the class hard to test and to change. With **inversion of control** (IoC) the class only declares what it needs, and something else supplies it. **Dependency injection** is the technique: the dependencies are *passed in*, usually through the constructor. You can do this by hand (`new OrderService(new PostgresRepository())` in `main`), and for a small program you should. In a large application, with hundreds of classes and many configurations, you let a **container** do the wiring.

The **Spring container** (the `ApplicationContext`) is told which classes to manage (**beans**), finds out from their constructors and annotations what each needs, creates them in the right order, injects the dependencies, calls lifecycle callbacks, and hands out the finished beans.

## Concept: Beans and how to declare them

A **bean** is an object managed by the container. Two ways to declare beans:

* **Stereotype annotations** on your own classes: `@Component` (generic), `@Service` (business logic), `@Repository` (data access, adds exception translation), `@Controller`/`@RestController` (web). The container finds them by **component scanning** (`@ComponentScan`, enabled by `@SpringBootApplication` for the application's package and sub-packages).
* **`@Configuration` classes with `@Bean` methods**, where *you* create the object: for third-party classes you cannot annotate, or when construction needs logic.

**Injection styles**: **constructor injection** (recommended: the dependencies are `final`, the object is never half-built, and it is trivial to create in a test; with a single constructor, `@Autowired` is not even needed), setter injection (for optional dependencies) and field injection (`@Autowired` on a field: short but hides dependencies and cannot be used without the container; avoid it).

When several beans have the same type, the container needs help: `@Primary` marks the default, `@Qualifier("name")` selects one, and injecting a `List<Type>` or `Map<String, Type>` receives *all* of them.

## Concept: Scopes and lifecycle

* **singleton** (default): one instance per container, shared by all threads, so it must be thread-safe and stateless (or carefully synchronised). "Singleton" here means one per container, not the classic pattern.
* **prototype**: a new instance every time the bean is requested.
* In web applications also **request**, **session** and **application** scopes.

**Lifecycle**: instantiate (constructor) → inject dependencies → `BeanPostProcessor`s (this is where proxies are created) → initialisation callback (`@PostConstruct`, `InitializingBean`, `@Bean(initMethod=...)`) → the bean is in use → on context close, the destruction callback (`@PreDestroy`, `DisposableBean`, `destroyMethod`). Singletons are created eagerly at start-up, so wiring errors fail fast.

## Code examples

### From manual wiring to the container

```java title="Dependency injection by hand and with Spring" deps="spring"
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

public class Main {
    interface PaymentGateway {
        String charge(double amount);
    }

    static class CardGateway implements PaymentGateway {
        public String charge(double amount) {
            return "charged " + amount + " to a card";
        }
    }

    static class OrderRepository {
        String save(String order) {
            return "saved " + order;
        }
    }

    static class OrderService {
        private final PaymentGateway gateway;                  // depends on the interface
        private final OrderRepository repository;

        OrderService(PaymentGateway gateway, OrderRepository repository) {
            this.gateway = gateway;
            this.repository = repository;
        }

        String placeOrder(String order, double amount) {
            return gateway.charge(amount) + ", " + repository.save(order);
        }
    }

    // The same wiring, described to the container
    @Configuration
    static class AppConfig {
        @Bean
        PaymentGateway paymentGateway() {
            return new CardGateway();
        }

        @Bean
        OrderRepository orderRepository() {
            return new OrderRepository();
        }

        @Bean
        OrderService orderService(PaymentGateway gateway, OrderRepository repository) {   // parameters are injected
            return new OrderService(gateway, repository);
        }
    }

    public static void main(String[] args) {
        // 1. By hand: you create the object graph in one place
        OrderService manual = new OrderService(new CardGateway(), new OrderRepository());
        System.out.println(manual.placeOrder("book", 12.5));

        // 2. With the container
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(AppConfig.class)) {
            OrderService service = context.getBean(OrderService.class);
            System.out.println(service.placeOrder("pen", 1.5));
            System.out.println("bean names: " + java.util.Arrays.stream(context.getBeanDefinitionNames())
                    .filter(n -> !n.contains(".") && !n.startsWith("org")).sorted().toList());
        }
    }
}
```
```output
charged 12.5 to a card, saved book
charged 1.5 to a card, saved pen
bean names: [orderRepository, orderService, paymentGateway]
```
> The classes know nothing about Spring: OrderService just has a constructor. The configuration class tells the container which objects exist and how to build them; the method parameters of a @Bean method are themselves injected, which is how the graph is wired. In a test you would call new OrderService(fakeGateway, fakeRepository) without any container. The container also registers the configuration class itself and internal infrastructure beans, which the sample filters out of the printed list.

### Stereotypes and constructor injection

```java title="@Component, @Service and @Repository" deps="spring"
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Repository;
import org.springframework.stereotype.Service;

public class Main {
    @Repository
    static class UserRepository {
        String nameOf(int id) {
            return id == 1 ? "Ann" : "unknown";
        }
    }

    @Component
    static class Clock {
        String now() {
            return "12:00";
        }
    }

    @Service
    static class GreetingService {
        private final UserRepository users;
        private final Clock clock;

        // A single constructor: Spring injects the arguments, no @Autowired needed
        GreetingService(UserRepository users, Clock clock) {
            this.users = users;
            this.clock = clock;
        }

        String greet(int id) {
            return "Hello, " + users.nameOf(id) + " (" + clock.now() + ")";
        }
    }

    public static void main(String[] args) {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext()) {
            // In an application, @ComponentScan or @SpringBootApplication finds these classes; here we register them explicitly.
            context.register(UserRepository.class, Clock.class, GreetingService.class);
            context.refresh();

            GreetingService service = context.getBean(GreetingService.class);
            System.out.println(service.greet(1));
            System.out.println(service.greet(2));
            System.out.println("one instance per type: " + (context.getBean(Clock.class) == context.getBean(Clock.class)));
        }
    }
}
```
```output
Hello, Ann (12:00)
Hello, unknown (12:00)
one instance per type: true
```
> The names of the stereotype annotations are documentation (and @Repository adds persistence exception translation), but they all make the class a bean. Spring finds the constructor, sees the two parameter types, looks for beans of those types and passes them. With real component scanning the three classes would be found automatically in the application's packages. The last line shows the default singleton scope.

### Scopes and lifecycle callbacks

```java title="Singleton, prototype, init and destroy" deps="spring"
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Scope;

public class Main {
    static class Connection {
        private static int created = 0;
        final int number = ++created;

        void open() {
            System.out.println("connection " + number + " opened");
        }

        void close() {
            System.out.println("connection " + number + " closed");
        }
    }

    static class Report {
        private static int created = 0;
        final int number = ++created;
    }

    @Configuration
    static class Config {
        @Bean(initMethod = "open", destroyMethod = "close")
        Connection connection() {
            System.out.println("creating the connection bean");
            return new Connection();
        }

        @Bean
        @Scope("prototype")
        Report report() {
            return new Report();
        }
    }

    public static void main(String[] args) {
        System.out.println("starting the container");
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(Config.class)) {
            System.out.println("container started");

            Connection a = context.getBean(Connection.class);
            Connection b = context.getBean(Connection.class);
            System.out.println("singleton, same object: " + (a == b));

            Report r1 = context.getBean(Report.class);
            Report r2 = context.getBean(Report.class);
            System.out.println("prototype, same object: " + (r1 == r2) + " (reports " + r1.number + " and " + r2.number + ")");

            System.out.println("closing the container");
        }
        System.out.println("done");
    }
}
```
```output
starting the container
creating the connection bean
connection 1 opened
container started
singleton, same object: true
prototype, same object: false (reports 1 and 2)
closing the container
connection 1 closed
done
```
> Singletons are created while the container starts (note that the connection is opened before 'container started'), so a misconfiguration stops the application at start-up rather than at the first request. Prototype beans are created on demand, and Spring does not manage their destruction. Closing the context calls the destroy callbacks of the singletons.

### Choosing between several implementations

```java title="@Primary, @Qualifier and injecting all beans" deps="spring"
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;

public class Main {
    interface DiscountPolicy {
        double apply(double price);
    }

    @Component("none")
    @Primary                                                      // the default when several beans match
    static class NoDiscount implements DiscountPolicy {
        public double apply(double price) {
            return price;
        }
    }

    @Component("student")
    static class StudentDiscount implements DiscountPolicy {
        public double apply(double price) {
            return price * 0.8;
        }
    }

    @Component("seasonal")
    static class SeasonalDiscount implements DiscountPolicy {
        public double apply(double price) {
            return price - 5;
        }
    }

    @Service
    static class Checkout {
        private final DiscountPolicy defaultPolicy;
        private final DiscountPolicy studentPolicy;
        private final Map<String, DiscountPolicy> allPolicies;     // every bean of the type, keyed by bean name

        Checkout(DiscountPolicy defaultPolicy, @Qualifier("student") DiscountPolicy studentPolicy, Map<String, DiscountPolicy> allPolicies) {
            this.defaultPolicy = defaultPolicy;
            this.studentPolicy = studentPolicy;
            this.allPolicies = allPolicies;
        }

        void show(double price) {
            System.out.println("default: " + defaultPolicy.apply(price));
            System.out.println("student: " + studentPolicy.apply(price));
            allPolicies.keySet().stream().sorted().forEach(name -> System.out.println("  " + name + " -> " + allPolicies.get(name).apply(price)));
        }
    }

    public static void main(String[] args) {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext()) {
            context.register(NoDiscount.class, StudentDiscount.class, SeasonalDiscount.class, Checkout.class);
            context.refresh();
            context.getBean(Checkout.class).show(50.0);

            List<DiscountPolicy> list = List.copyOf(context.getBeansOfType(DiscountPolicy.class).values());
            System.out.println("policies available: " + list.size());
        }
    }
}
```
```output
default: 50.0
student: 40.0
  none -> 50.0
  seasonal -> 45.0
  student -> 40.0
policies available: 3
```
> Three beans implement DiscountPolicy. Without help the injection of a plain DiscountPolicy parameter would be ambiguous (NoUniqueBeanDefinitionException); @Primary resolves it to the default, and @Qualifier picks a specific one by name. Injecting a Map or List gives the strategy pattern for free: add one more @Component and it appears in the map, without changing the Checkout class.

### Profiles, properties and events

```java title="Environment, @Profile, @Value and application events" deps="spring"
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Profile;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.MapPropertySource;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;

public class Main {
    interface Mailer {
        String send(String to);
    }

    @Component
    @Profile("dev")
    static class ConsoleMailer implements Mailer {
        public String send(String to) {
            return "[dev] would send mail to " + to;
        }
    }

    @Component
    @Profile("prod")
    static class SmtpMailer implements Mailer {
        public String send(String to) {
            return "[prod] sent mail to " + to;
        }
    }

    record OrderPlaced(String order) {
    }

    @Service
    static class OrderService {
        private final Mailer mailer;
        private final ApplicationEventPublisher events;
        private final String shopName;
        private final int maxItems;

        OrderService(Mailer mailer, ApplicationEventPublisher events,
                     @Value("${shop.name}") String shopName,
                     @Value("${shop.max-items:10}") int maxItems) {       // 10 is the default value
            this.mailer = mailer;
            this.events = events;
            this.shopName = shopName;
            this.maxItems = maxItems;
        }

        void place(String order) {
            System.out.println(shopName + " (max " + maxItems + " items): " + mailer.send("customer@example.com"));
            events.publishEvent(new OrderPlaced(order));                 // decoupled notification
        }
    }

    @Component
    static class AuditListener {
        @EventListener
        void on(OrderPlaced event) {
            System.out.println("audit: order '" + event.order() + "' placed");
        }
    }

    static void run(String profile) {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext()) {
            context.getEnvironment().setActiveProfiles(profile);
            context.getEnvironment().getPropertySources().addFirst(new MapPropertySource("demo", Map.of("shop.name", "Book Shop")));
            context.register(ConsoleMailer.class, SmtpMailer.class, OrderService.class, AuditListener.class);
            context.refresh();
            context.getBean(OrderService.class).place("order-" + profile);
        }
    }

    public static void main(String[] args) {
        run("dev");
        run("prod");
    }
}
```
```output
Book Shop (max 10 items): [dev] would send mail to customer@example.com
audit: order 'order-dev' placed
Book Shop (max 10 items): [prod] sent mail to customer@example.com
audit: order 'order-prod' placed
```
> The same code runs with different beans depending on the active profile, which is how applications switch between a fake mail sender in development and the real one in production (in Spring Boot you set spring.profiles.active). Values come from the Environment (properties files, environment variables, command-line arguments, here an in-memory map); ${shop.max-items:10} supplies a default. The event publisher lets OrderService announce what happened without knowing who listens, an observer pattern built into the container.

### Proxies: how Spring adds behaviour around your beans

```java title="A proxy that adds logging and timing" deps="spring"
import org.aopalliance.intercept.MethodInterceptor;
import org.springframework.aop.framework.ProxyFactory;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Configuration;

public class Main {
    interface Calculator {
        int add(int a, int b);
    }

    static class SimpleCalculator implements Calculator {
        public int add(int a, int b) {
            return a + b;
        }
    }

    @Configuration
    static class Config {
        @org.springframework.context.annotation.Bean
        String greeting() {
            return "hi";
        }
    }

    public static void main(String[] args) {
        // This is what @Transactional, @Cacheable, @Async and friends do: wrap the bean in a proxy
        ProxyFactory factory = new ProxyFactory(new SimpleCalculator());
        factory.addInterface(Calculator.class);
        factory.addAdvice((MethodInterceptor) invocation -> {
            System.out.println("before " + invocation.getMethod().getName() + java.util.Arrays.toString(invocation.getArguments()));
            Object result = invocation.proceed();                                // call the real method
            System.out.println("after, result " + result);
            return result;
        });

        Calculator calculator = (Calculator) factory.getProxy();
        System.out.println(calculator.add(2, 3));
        System.out.println("is a JDK proxy: " + java.lang.reflect.Proxy.isProxyClass(calculator.getClass()));
        System.out.println("is a SimpleCalculator: " + (calculator instanceof SimpleCalculator));

        // @Configuration classes are subclassed by Spring so that @Bean methods return singletons
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(Config.class)) {
            System.out.println("config class is enhanced: " + context.getBean(Config.class).getClass().getName().contains("$$SpringCGLIB$$"));
        }
    }
}
```
```output
before add[2, 3]
after, result 5
5
is a JDK proxy: true
is a SimpleCalculator: false
config class is enhanced: true
```
> Spring's AOP (aspect-oriented programming) is built on proxy objects: a generated class that implements the same interface (a JDK dynamic proxy) or subclasses the bean (CGLIB) and runs advice before and after delegating to the real object. That is how @Transactional opens and commits a transaction around your method without your code containing any transaction code. Because the caller receives the proxy, not your class, a cast to the implementation class fails, and a call from one method of a bean to another method of the same bean (self-invocation) bypasses the proxy and its advice.

## Common mistakes and gotchas

**Field injection (`@Autowired` on fields).** Hides dependencies, prevents `final`, and makes unit tests need reflection or the container. Use constructor injection.

**Stateful singletons.** A singleton bean is shared between all requests and threads; keeping a per-request value in a field (the current user, a counter) is a race condition. Keep beans stateless, or use a narrower scope.

**Circular dependencies.** A needs B and B needs A: the container cannot construct either with constructors (and Spring Boot forbids it by default). Redesign (extract a third bean, or use events).

**`NoSuchBeanDefinitionException` or `NoUniqueBeanDefinitionException`.** The class is not scanned (wrong package, missing annotation), or several candidates exist: use `@Primary` or `@Qualifier`.

**`@Transactional` (or `@Async`, `@Cacheable`) not working.** Causes: calling the method from within the same class (self-invocation bypasses the proxy), the method is `private` or `final`, the object was created with `new` instead of being a bean, or the class is not a Spring bean at all.

**Creating objects with `new` inside beans** that should be beans. They are not injected and not proxied.

**Prototype bean injected into a singleton.** The singleton gets *one* prototype instance at creation; inject an `ObjectProvider<T>` (or `Provider`) to get a fresh one each time.

**Doing slow work in constructors or `@PostConstruct`.** It delays or fails start-up; keep initialisation light.

**Using the `ApplicationContext` directly (`getBean`) in business code** (the "service locator" anti-pattern). Let the container inject; calling `getBean` belongs at the edge (`main`, tests).

**Component scan too broad or too narrow.** Put the main class in the root package so that scanning covers all sub-packages; do not scan the world.

**Mixing up Spring's singleton with the singleton pattern.** It is one instance per container, not per JVM.

**Config values hard-coded or secrets in properties files committed to Git.** Use externalised configuration and a secret store.

## Under the hood

**Bean definitions first, objects later.** At start-up the container reads the configuration (annotated classes, `@Bean` methods, scanned components) and builds a registry of **bean definitions**: the type, scope, dependencies, init and destroy methods. Only then does it instantiate singletons, in dependency order. This two-phase design allows `BeanFactoryPostProcessor`s to modify definitions (for example to resolve `${...}` placeholders) before any bean exists.

**How injection finds the constructor arguments.** The container uses reflection ([the reflection lesson](lesson:reflection-and-annotations)) to read the constructor's parameter types and annotations, resolves each against the bean registry (by type, narrowed by qualifier, parameter name or `@Primary`), obtains or creates those beans recursively (detecting cycles), then invokes the constructor reflectively. Spring Boot's build can also generate this wiring ahead of time (AOT processing) for native images, which avoids runtime reflection.

**BeanPostProcessors do the magic.** After each bean is created and injected, every registered `BeanPostProcessor` gets a chance to inspect and *replace* it. `@Autowired` handling, `@PostConstruct`, `@Value`, `@EventListener` and the AOP auto-proxy creator are all post-processors. The auto-proxy creator checks whether any advice applies to the bean (for example whether a method has `@Transactional`) and, if so, returns a proxy instead of the bean; everyone who then injects that bean receives the proxy.

**JDK proxies versus CGLIB.** If the bean implements interfaces, Spring can use a **JDK dynamic proxy** (`java.lang.reflect.Proxy`, implementing those interfaces). Otherwise (and by default in Spring Boot) it generates a **subclass** of your bean's class at run time with bytecode generation, which is why proxied classes and methods must not be `final`. `@Configuration` classes are subclassed the same way, so that calling one `@Bean` method from another returns the container's singleton instead of creating a second instance.

**What `@Transactional` does.** The transaction interceptor wraps the method: it obtains a connection (or an `EntityManager`) from the transaction manager, starts a transaction and binds the resource to the current thread (a `ThreadLocal`), calls your method, then commits, or rolls back if a `RuntimeException` or `Error` escapes (checked exceptions do not roll back by default), and finally unbinds the resource. The JDBC or JPA code in the method finds the thread-bound connection through the same transaction manager. It is exactly the try/commit/rollback code of the JDBC lesson, applied around your method by a proxy.

**Events and the context.** `ApplicationEventPublisher` is implemented by the context itself; `@EventListener` methods are registered as listeners by a post-processor, and `publishEvent` calls them synchronously on the publishing thread, inside its transaction, unless you make them asynchronous or transactional-event listeners.

## Best practices

* Use **constructor injection**, make dependencies `final`, and depend on **interfaces** where there are real alternatives.
* Keep beans **stateless** singletons; put request-specific state in method parameters or narrower scopes.
* Prefer **component scanning with stereotypes** for your classes, and `@Configuration` with `@Bean` for third-party objects and conditional wiring.
* Externalise configuration (properties, environment variables), use **profiles** for environment differences, and keep secrets out of the repository.
* Use `@Qualifier`/`@Primary` or injected collections deliberately; avoid `getBean` in business code.
* Keep the layers clean: controllers call services, services call repositories; put transaction boundaries on the service layer.
* Remember that **annotations like `@Transactional` work through proxies**: public methods, called from outside the bean.
* Unit-test classes without the container (plain constructors and mocks), and use the container only in integration tests.
* Avoid circular dependencies; if you meet one, it is a design smell.

## Practice

**Exercise 1.** What is wrong with this class from a testing point of view, and how do you fix it?

```java no-run
@Service
class InvoiceService {
    @Autowired
    private InvoiceRepository repository;
    @Autowired
    private TaxCalculator tax;
}
```

:::solution
Field injection with private fields: a unit test cannot create the object with its dependencies without reflection or starting Spring, and the dependencies are hidden. Use constructor injection with `final` fields: `InvoiceService(InvoiceRepository repository, TaxCalculator tax)`. Tests then call `new InvoiceService(fakeRepository, fakeTax)`.
:::

**Exercise 2.** A singleton `ReportService` has a field `private List<String> lines = new ArrayList<>()` which `generate()` fills and returns. Under load, reports contain lines from other users. Why, and what are two fixes?

:::solution
The singleton is shared by all request threads, so they all append to the same list: shared mutable state. Fix by keeping the state local (create the list inside `generate()` and return it), or, if per-request state is truly needed, by a request-scoped bean or an explicit object passed around. Synchronisation would only hide the design problem.
:::

**Exercise 3.** Your `@Transactional` method `process()` calls another method `saveAll()` of the same class that is also annotated `@Transactional(propagation = REQUIRES_NEW)`. The second transaction never starts. Why?

:::solution
Self-invocation: `this.saveAll()` is called on the real object, not on the proxy, so the transaction advice is skipped. Move `saveAll()` into another bean (injected into this one), so the call goes through that bean's proxy.
:::

**Exercise 4.** Write a program with a `Notifier` interface and two implementations `EmailNotifier` and `SmsNotifier`, both beans, and a `NotificationService` that receives *all* notifiers as a `List<Notifier>` and sends a message through each. Print the results sorted by notifier name.

:::solution
```java title="Injecting all implementations" deps="spring"
import java.util.List;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;

public class Main {
    interface Notifier {
        String name();

        String send(String text);
    }

    @Component
    static class EmailNotifier implements Notifier {
        public String name() {
            return "email";
        }

        public String send(String text) {
            return "email: " + text;
        }
    }

    @Component
    static class SmsNotifier implements Notifier {
        public String name() {
            return "sms";
        }

        public String send(String text) {
            return "sms: " + text;
        }
    }

    @Service
    static class NotificationService {
        private final List<Notifier> notifiers;

        NotificationService(List<Notifier> notifiers) {
            this.notifiers = notifiers;
        }

        List<String> broadcast(String text) {
            return notifiers.stream()
                    .sorted(java.util.Comparator.comparing(Notifier::name))
                    .map(n -> n.send(text))
                    .toList();
        }
    }

    public static void main(String[] args) {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext()) {
            context.register(EmailNotifier.class, SmsNotifier.class, NotificationService.class);
            context.refresh();
            context.getBean(NotificationService.class).broadcast("hello").forEach(System.out::println);
        }
    }
}
```
```output
email: hello
sms: hello
```
Adding a push notifier later only needs a new `@Component`; `NotificationService` does not change (open/closed principle).
:::

**Mini-challenge: a timing proxy.** Using `ProxyFactory` as in the lesson, wrap a `SlowService` (interface with `String fetch(String key)`; implementation sleeps 50 ms) in a proxy that measures the call time and prints `fetch took at least 50 ms: true`. Print the returned value, too.

:::hint
Take `System.nanoTime()` before and after `invocation.proceed()` in the interceptor, and compare the elapsed milliseconds with 50; never print the raw time.
:::

:::solution
```java title="Timing every call with a proxy" deps="spring"
import org.aopalliance.intercept.MethodInterceptor;
import org.springframework.aop.framework.ProxyFactory;

public class Main {
    interface SlowService {
        String fetch(String key);
    }

    static class RealService implements SlowService {
        public String fetch(String key) {
            try {
                Thread.sleep(50);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return "value of " + key;
        }
    }

    public static void main(String[] args) {
        ProxyFactory factory = new ProxyFactory(new RealService());
        factory.addInterface(SlowService.class);
        factory.addAdvice((MethodInterceptor) invocation -> {
            long start = System.nanoTime();
            try {
                return invocation.proceed();
            } finally {
                long millis = (System.nanoTime() - start) / 1_000_000;
                System.out.println(invocation.getMethod().getName() + " took at least 50 ms: " + (millis >= 50));
            }
        });

        SlowService service = (SlowService) factory.getProxy();
        System.out.println(service.fetch("answer"));
    }
}
```
```output
fetch took at least 50 ms: true
value of answer
```
The timing code lives in one place and applies to every method of the interface, which is the point of AOP: cross-cutting concerns (timing, security, transactions, caching) are kept out of the business classes.
:::

## Quick quiz

**1.** What is dependency injection, and why is constructor injection preferred?

:::answer
Objects receive their dependencies from outside instead of creating them. Constructor injection makes dependencies explicit and `final`, guarantees a fully initialised object and allows creating it in tests with plain `new`.
:::

**2.** What is the default scope of a Spring bean?

:::answer
Singleton: one shared instance per application context, so beans must be thread-safe (normally stateless).
:::

**3.** What does `@Primary` do?

:::answer
It marks one of several beans of the same type as the default candidate for injection, resolving what would otherwise be a `NoUniqueBeanDefinitionException`; `@Qualifier` selects a specific bean by name.
:::

**4.** Why does `@Transactional` not apply when a method calls another method of the same class?

:::answer
Because the annotation works through a proxy around the bean; a call within the same object is a normal Java call on `this`, which bypasses the proxy and its transaction advice.
:::

**5.** What is the difference between `@Component` and `@Bean`?

:::answer
`@Component` (and its stereotypes) annotates your own class, which the container discovers by scanning and instantiates. `@Bean` annotates a method in a `@Configuration` class that creates and returns the object, which is used for third-party classes or custom construction logic.
:::

## Interview corner

* What are IoC and DI? Benefits? (Extremely common.)
* Types of injection and which do you prefer? (Very common.)
* What are the bean scopes? What is the bean lifecycle? (Very common.)
* `@Component` versus `@Service` versus `@Repository` versus `@Controller`; `@Bean` versus `@Component`. (Very common.)
* How does Spring resolve ambiguity between beans? *`@Primary`, `@Qualifier`, names, `List` injection.*
* How does `@Transactional` work and what are its pitfalls? (Very common.) *Proxies, self-invocation, rollback rules, propagation.*
* What is a `BeanPostProcessor`? What is AOP and how does Spring implement it? *Proxies (JDK/CGLIB), advice.*
* How do you handle circular dependencies? *Redesign; setter injection or `@Lazy` as a last resort.*
* What are profiles and how do you externalise configuration? *`@Profile`, properties, environment variables.*
* Difference between `BeanFactory` and `ApplicationContext`? *Lazy basic container versus full-featured eager one.*

## Summary

* **IoC/DI**: a class declares its dependencies (preferably as constructor parameters) and the **Spring container** creates and wires the **beans**.
* Declare beans with **stereotypes** (`@Component`, `@Service`, `@Repository`, found by scanning) or **`@Bean`** methods in `@Configuration` classes; resolve ambiguity with `@Primary`, `@Qualifier` or by injecting collections.
* Beans are **singletons** by default (keep them stateless); prototype and web scopes exist; the lifecycle includes init and destroy callbacks.
* **Profiles**, `@Value` and the `Environment` externalise configuration; **events** decouple publishers from listeners.
* **Proxies** (JDK or CGLIB, created by `BeanPostProcessor`s) implement AOP features such as `@Transactional`; they explain the self-invocation and `final` pitfalls.
* Classes that only use constructor injection can be tested without Spring at all.

Next: [Spring Boot and REST APIs](lesson:spring-boot-and-rest-apis).

## References

* [Spring Framework reference: The IoC Container](https://docs.spring.io/spring-framework/reference/core/beans.html)
* [Spring Framework reference: Aspect Oriented Programming with Spring](https://docs.spring.io/spring-framework/reference/core/aop.html)
* [Spring Framework reference: Transaction Management](https://docs.spring.io/spring-framework/reference/data-access/transaction.html)
* Martin Fowler, [Inversion of Control Containers and the Dependency Injection pattern](https://martinfowler.com/articles/injection.html)
* Craig Walls, *Spring in Action* (book)
