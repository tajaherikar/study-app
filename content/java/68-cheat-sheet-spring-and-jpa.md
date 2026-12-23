---
title: Cheat Sheet - Spring and JPA
description: Quick reference for the Spring, Spring Boot, Spring MVC and JPA annotations and concepts that interviews and daily work keep returning to, with the pitfalls that cause most production bugs.
difficulty: ADVANCED
estimatedTime: 40
order: 68
---

## Why this matters

Spring is the default Java application framework, and a large share of Java interviews are Spring interviews in disguise: "what does this annotation do", "why did my transaction not roll back", "what is the N+1 problem". The annotation list is long but the *ideas* are few: beans and injection, configuration, web mapping, validation, persistence and transactions. This sheet condenses [Spring Core and Dependency Injection](lesson:spring-core-and-dependency-injection), [Spring Boot and REST APIs](lesson:spring-boot-and-rest-apis), [JPA and Hibernate](lesson:jpa-and-hibernate) and [JDBC](lesson:jdbc-and-relational-databases), as used in [Capstone 2](lesson:capstone-task-manager-rest-api).

## Prerequisites

* The lessons linked above.

## Concept: the sheet

The annotation tables below are reference text (not compiled here); the real, built-and-tested application is in [Capstone 2](lesson:capstone-task-manager-rest-api).

### Beans and configuration

| Annotation | Purpose |
|---|---|
| `@Component` | Generic bean found by component scanning |
| `@Service`, `@Repository`, `@Controller` | Specialisations of `@Component` (`@Repository` also translates persistence exceptions) |
| `@Configuration` + `@Bean` | Define beans in code (third-party classes, complex setup) |
| `@Autowired` | Inject (optional on a single constructor) |
| `@Qualifier("name")`, `@Primary` | Choose between several beans of one type |
| `@Value("${key:default}")` | Inject one property |
| `@ConfigurationProperties(prefix="app")` | Bind a group of properties to a typed object (preferred) |
| `@Profile("dev")` | Bean only in a profile |
| `@Scope("prototype")` | Bean scope (default singleton) |
| `@Conditional...` (`OnProperty`, `OnClass`, `OnMissingBean`) | Conditions behind auto-configuration |
| `@PostConstruct`, `@PreDestroy` | Lifecycle callbacks |
| `@Lazy` | Create on first use |

### Spring Boot

| Item | Meaning |
|---|---|
| `@SpringBootApplication` | `@Configuration` + `@EnableAutoConfiguration` + `@ComponentScan` |
| Starters | Curated dependency sets (`spring-boot-starter-web`, `-data-jpa`, `-test`, `-validation`, `-actuator`) |
| `application.properties` / `.yml` | Configuration; environment variables and command line override files |
| Actuator | `/actuator/health`, `/info`, `/metrics` for operations |
| `@SpringBootTest`, `@WebMvcTest`, `@DataJpaTest` | Full context, web slice, persistence slice |

### Web (Spring MVC)

| Annotation | Purpose |
|---|---|
| `@RestController` | `@Controller` + `@ResponseBody`: return values become JSON |
| `@RequestMapping`, `@GetMapping`, `@PostMapping`, `@PutMapping`, `@PatchMapping`, `@DeleteMapping` | Map URLs and methods |
| `@PathVariable`, `@RequestParam`, `@RequestHeader` | Read URL parts, query parameters, headers |
| `@RequestBody` | Deserialize JSON into an object |
| `@Valid` / `@Validated` + `@NotNull`, `@NotBlank`, `@Size`, `@Min`, `@Email`, `@Future` | Bean validation (failure gives 400) |
| `@ResponseStatus`, `ResponseEntity` | Control status code and headers |
| `@RestControllerAdvice` + `@ExceptionHandler` | Central error handling (use `ProblemDetail`) |

### Persistence (JPA / Hibernate)

| Annotation / concept | Purpose |
|---|---|
| `@Entity`, `@Table`, `@Id`, `@GeneratedValue` | Map a class to a table, primary key and its generation |
| `@Column(nullable=false, length=...)` | Column details |
| `@Enumerated(EnumType.STRING)` | Store enums by name, **never** by ordinal |
| `@OneToMany(mappedBy=...)`, `@ManyToOne`, `@ManyToMany`, `@OneToOne` | Relationships; `mappedBy` marks the non-owning side |
| `fetch = LAZY / EAGER` | When to load associations (collections lazy by default; prefer lazy everywhere) |
| `cascade`, `orphanRemoval` | Propagate operations to children |
| `@Version` | Optimistic locking |
| Spring Data `JpaRepository<T, ID>` | CRUD, paging, derived queries (`findByStatusAndDueDateBefore`) |
| `@Query` (JPQL, named parameters) | Custom queries |
| `@EntityGraph`, `JOIN FETCH` | Load associations in one query |
| `@Transactional` | Transaction boundary around a service method |

### Entity states

`transient` (new) → `persist` → **managed** (changes are flushed automatically at commit: "dirty checking") → `detach`/close → **detached** → `merge` → managed; `remove` → removed.

### Transactions

* Put `@Transactional` on **service** methods, not controllers or repositories' callers' callers.
* Rolls back for `RuntimeException`/`Error` by default; checked exceptions need `rollbackFor`.
* `readOnly = true` for queries (hint to skip dirty checking).
* Propagation: `REQUIRED` (join or create, default), `REQUIRES_NEW` (suspend and start a new one), `SUPPORTS`, `MANDATORY`, `NEVER`.
* Isolation levels guard against dirty, non-repeatable and phantom reads; default is the database default.

## Pitfalls checklist

| Pitfall | Why | Fix |
|---|---|---|
| `@Transactional` ignored | Self-invocation, `private` method, or object not created by Spring | Call through another bean; public methods |
| No rollback | Checked exception, or exception caught inside | `rollbackFor`, rethrow |
| `LazyInitializationException` | Lazy association accessed after the session closed | Fetch what the use case needs (join fetch, DTO); avoid open-session-in-view as a crutch |
| N+1 selects | Lazy association touched in a loop | `JOIN FETCH`, `@EntityGraph`, batch size, projections |
| Field injection everywhere | Hidden dependencies, untestable | Constructor injection |
| Entities as API responses | Leaks structure, lazy loading, cycles | DTO records |
| `equals`/`hashCode` on generated ids | Changes after persist | Use a business key or a stable id strategy |
| Singleton bean with mutable state | Shared between requests | Make it stateless |
| Circular dependencies | Design smell | Extract a third bean; avoid setter workarounds |
| `ddl-auto=update` in production | Uncontrolled schema changes | Flyway or Liquibase migrations |
| Secrets in properties files in git | Leak | Environment variables, secret store |

## Code examples

### Dependency injection without a framework

The core idea of Spring is plain Java, and you can show it in an interview in twenty lines: classes receive their dependencies through the constructor, and one place (the "container") wires them. This verified sample is the whole concept without annotations:

```java title="Constructor injection and a hand-written container"
import java.util.HashMap;
import java.util.Map;
import java.util.function.Supplier;

public class Main {
    interface PaymentGateway {
        String charge(int cents);
    }

    static class FakeGateway implements PaymentGateway {
        public String charge(int cents) {
            return "charged " + cents;
        }
    }

    static class OrderService {
        private final PaymentGateway gateway;                  // dependency arrives through the constructor

        OrderService(PaymentGateway gateway) {
            this.gateway = gateway;
        }

        String checkout(int cents) {
            return gateway.charge(cents);
        }
    }

    // A tiny "container": singleton beans created on first request.
    static class Container {
        private final Map<Class<?>, Supplier<?>> factories = new HashMap<>();
        private final Map<Class<?>, Object> singletons = new HashMap<>();

        <T> void register(Class<T> type, Supplier<? extends T> factory) {
            factories.put(type, factory);
        }

        <T> T get(Class<T> type) {
            Object bean = singletons.get(type);
            if (bean == null) {                                // not computeIfAbsent: creating a bean may create others
                bean = factories.get(type).get();
                singletons.put(type, bean);
            }
            return type.cast(bean);
        }
    }

    public static void main(String[] args) {
        Container context = new Container();
        context.register(PaymentGateway.class, FakeGateway::new);
        context.register(OrderService.class, () -> new OrderService(context.get(PaymentGateway.class)));

        OrderService service = context.get(OrderService.class);
        System.out.println(service.checkout(250));
        System.out.println("singleton: " + (service == context.get(OrderService.class)));

        // In a test you simply pass a different implementation, with no framework at all.
        OrderService testService = new OrderService(cents -> "pretend " + cents);
        System.out.println(testService.checkout(100));
    }
}
```
```output
charged 250
singleton: true
pretend 100
```
> Spring does the same thing at scale: it scans for components, reads their constructors by reflection, creates the beans in dependency order, caches singletons and wraps some of them in proxies (for @Transactional and others). Constructor injection is what makes the third part, the plain unit test, possible.

## Common mistakes

See the pitfalls table: most real-world Spring bugs are one of *proxy not applied*, *lazy loading outside a session*, *N+1*, *mutable singleton* or *configuration in the wrong place*.

## Under the hood

* **Startup:** the context scans classes, builds bean definitions, applies `BeanFactoryPostProcessor`s, instantiates singletons (constructor injection, then `@PostConstruct`), and applies `BeanPostProcessor`s, which is where **proxies** for `@Transactional`, `@Async`, `@Cacheable` and AOP are created.
* **Proxies:** a bean with `@Transactional` is replaced by a proxy (JDK dynamic proxy for interfaces, CGLIB subclass otherwise); only calls that *go through the proxy* are intercepted, which is why self-invocation is not.
* **Auto-configuration:** `META-INF/spring/...AutoConfiguration.imports` lists configuration classes guarded by `@Conditional` annotations that look at the classpath and existing beans.
* **Request handling:** the `DispatcherServlet` maps the URL to a handler method, resolves arguments (path, query, body via `HttpMessageConverter`), validates, invokes, and writes the return value as JSON.
* **Hibernate:** a `Session` (persistence context) tracks managed entities in a first-level cache, compares snapshots at flush time (dirty checking) and generates SQL; lazy associations are proxies or wrapped collections that query when first touched.

## Best practices

* Constructor injection; stateless singleton beans; configuration through typed `@ConfigurationProperties`.
* DTOs at the API boundary; validation at the edge; one consistent error format.
* Transactions at the service layer, short, with no remote calls inside.
* Log and count SQL statements in tests to catch N+1; use migrations for schema changes.
* Test with slices (`@WebMvcTest`, `@DataJpaTest`) and a few full-context tests.

## Practice

**Exercise 1.** A `@Transactional` method `save()` is called from another method of the same class and nothing is rolled back. Why?

:::solution
The call does not go through the Spring proxy (self-invocation), so no transaction advice runs. Move the method to another bean, or inject the bean into itself (rarely a good idea), or restructure so that the transactional method is the entry point.
:::

**Exercise 2.** Which annotation(s) produce a 400 response for `{"title": ""}` when `title` must not be blank?

:::solution
`@NotBlank` on the field of the request DTO and `@Valid` on the `@RequestBody` parameter; the resulting `MethodArgumentNotValidException` is mapped to 400 (and customised in a `@RestControllerAdvice`).
:::

**Exercise 3.** How do you load 50 orders with their lines in a single query?

:::solution
`select o from Order o join fetch o.lines where ...` (or an `@EntityGraph(attributePaths = "lines")` on the repository method). Beware of combining collection fetch joins with paging.
:::

**Mini-challenge.** Open [Capstone 2](lesson:capstone-task-manager-rest-api), and for each class in the project name its stereotype, where the transaction boundary is, and which test slice covers it.

## Quick quiz

**1.** What does `@SpringBootApplication` combine?

:::answer
`@Configuration`, `@EnableAutoConfiguration` and `@ComponentScan`.
:::

**2.** Default bean scope?

:::answer
Singleton (one per application context).
:::

**3.** Does `@Transactional` roll back on a checked exception by default?

:::answer
No, only on `RuntimeException` and `Error`, unless `rollbackFor` is set.
:::

**4.** Why store enums with `EnumType.STRING`?

:::answer
Ordinals change when constants are reordered or inserted, silently corrupting stored data.
:::

**5.** What is the N+1 problem?

:::answer
One query for N parents plus one lazy query per parent; fixed by fetching the association in the first query.
:::

## Interview corner

* IoC/DI; constructor vs field injection; bean scopes and lifecycle. (Very common.)
* What does `@SpringBootApplication` do; how does auto-configuration work? (Very common.)
* How does `@Transactional` work; why might it not? (Very common.)
* N+1, lazy vs eager, `LazyInitializationException`. (Very common.)
* `@Component` vs `@Bean`; `@Controller` vs `@RestController`; `@RequestParam` vs `@PathVariable`. (Common.)
* How do you test a Spring app? *Slices, MockMvc, Testcontainers or H2, mocks for boundaries.*

More in [Interview Q&A](/interview), category Spring & Backend.

## Summary

* Spring is dependency injection plus proxies plus auto-configuration; understand those three and the annotations follow.
* Keep controllers thin, services transactional and stateless, entities internal and DTOs at the boundary.
* Most production bugs are proxy, lazy-loading or N+1 issues: know their symptoms and cures.

**Next:** [Cheat Sheet - JVM Flags and Diagnostic Tools](lesson:cheat-sheet-jvm-flags-and-tools).

## References

* [Spring Framework reference documentation](https://docs.spring.io/spring-framework/reference/)
* [Spring Boot reference documentation](https://docs.spring.io/spring-boot/reference/)
* [Spring Data JPA reference](https://docs.spring.io/spring-data/jpa/reference/)
* [Jakarta Persistence specification](https://jakarta.ee/specifications/persistence/)
* [Hibernate ORM documentation](https://hibernate.org/orm/documentation/)
