---
category: Spring & Backend
---

## What are inversion of control and dependency injection?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: spring-core-and-dependency-injection

**Inversion of control**: the framework, not your code, creates objects and decides when to call you. **Dependency injection** is its main form: a class declares what it needs (usually through constructor parameters) and the container (the Spring `ApplicationContext`) creates the beans and supplies them. The result is loose coupling (depend on interfaces), easy testing (pass a fake), and central configuration.

## Why is constructor injection preferred over field injection?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: spring-core-and-dependency-injection

Constructor injection makes dependencies **explicit and required**, allows `final` fields (immutability), lets you create the object in a plain unit test without Spring or reflection, and fails at startup if something is missing. Field injection (`@Autowired` on a field) hides dependencies, cannot be final, and makes testing harder. A constructor with many parameters is a useful smell that the class does too much. With a single constructor `@Autowired` is not even needed.

## What are Spring bean scopes?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: spring-core-and-dependency-injection

**singleton** (default): one instance per container, so beans must be stateless or thread-safe. **prototype**: a new instance for every injection or lookup. Web scopes: **request**, **session**, **application**. Injecting a shorter-lived bean into a singleton needs a scoped proxy or a provider. "Singleton" here means one per application context, not the singleton design pattern.

## What does `@SpringBootApplication` do?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: spring-boot-and-rest-apis

It combines `@Configuration` (the class can define beans), `@EnableAutoConfiguration` (configure beans automatically from the classes on the classpath and properties, such as a web server when the web starter is present, a `DataSource` when a database driver is present) and `@ComponentScan` (find `@Component`, `@Service`, `@Repository`, `@RestController` in the package of this class and below, which is why it belongs in the root package). Auto-configuration backs off when you define your own bean.

## What is the difference between `PUT`, `POST` and `PATCH`, and which are idempotent?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: capstone-task-manager-rest-api

`POST` creates a resource (or triggers processing) and is **not** idempotent: repeating it can create duplicates. `PUT` replaces a resource at a known URL and is idempotent. `PATCH` applies a partial change and is idempotent only if designed so. `GET`, `HEAD`, `DELETE` are idempotent too (and `GET` is safe, with no side effects). Idempotency matters because clients and gateways retry; for a non-idempotent `POST` add an **idempotency key**. Return `201 Created` with a `Location` header on creation, `400` for validation errors, `404` for a missing resource, `409` for conflicts.

## How does `@Transactional` work, and what are its common pitfalls?
level: ADVANCED
frequency: VERY_COMMON
kind: CONCEPT
lesson: jpa-and-hibernate

Spring wraps the bean in a **proxy** that begins a transaction before the method, commits on return and rolls back on a `RuntimeException` or `Error` (checked exceptions do not roll back by default, unless `rollbackFor` is set). Pitfalls: **self-invocation** (calling a `@Transactional` method from another method of the same class bypasses the proxy), annotating `private` methods or non-Spring-managed objects, long transactions holding connections while calling remote services, catching the exception inside so no rollback happens, and expecting lazy associations to load after the transaction ended (`LazyInitializationException`).

## What is the N+1 select problem and how do you fix it?
level: ADVANCED
frequency: VERY_COMMON
kind: CONCEPT
lesson: jpa-and-hibernate

You load N parents with one query, then touching a lazy association on each parent triggers one extra query per parent: N+1 queries. It looks fine with test data and collapses in production. Fixes: `JOIN FETCH` in the query, an `@EntityGraph`, batch fetching (`@BatchSize`, `default_batch_fetch_size`), or a DTO projection that selects exactly the columns needed. Detect it by logging SQL and counting statements in a test. Do not "fix" it by making every association `EAGER`.

## What is the difference between lazy and eager fetching?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: jpa-and-hibernate

**Lazy** loads an association only when it is first accessed (a proxy or collection wrapper fires the query); **eager** loads it together with the owner. JPA defaults: `@ManyToOne`/`@OneToOne` eager, `@OneToMany`/`@ManyToMany` lazy. Prefer lazy everywhere and fetch what a use case needs explicitly (join fetch, entity graph). Lazy access outside a session or transaction throws `LazyInitializationException`.

## How do you prevent SQL injection in Java?
level: BEGINNER
frequency: VERY_COMMON
kind: CONCEPT
lesson: jdbc-and-relational-databases

Never build SQL by concatenating user input. Use **parameterised queries** (`PreparedStatement` with `?`, named parameters in JPA/Spring Data, `@Query` with parameters) so the driver sends data separately from the SQL text and the input can never change the statement's structure. Add least-privilege database accounts and input validation as defence in depth. Identifiers (table or column names) cannot be parameters: map them from a fixed whitelist.

## What is the difference between a monolith and microservices, and when would you not use microservices?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: microservices-and-distributed-systems

A monolith deploys as one unit; microservices split a system into independently deployable services around business capabilities, each owning its data. Gains: independent scaling and deployment, team autonomy, fault isolation. Costs: network failures and latency, distributed data consistency (sagas, eventual consistency), operational complexity (deployment, monitoring, tracing), harder testing. A well-structured **modular monolith** is the right start for most teams and products; split when team size, scaling or release independence demands it.

## How do you make calls between services reliable?
level: ADVANCED
frequency: COMMON
kind: DESIGN
lesson: microservices-and-distributed-systems

Assume the network fails. Set **timeouts** on every call, **retry** only idempotent operations with exponential backoff and jitter (and a retry budget), make writes idempotent with **idempotency keys**, use a **circuit breaker** to stop hammering a failing dependency and fail fast or fall back, limit concurrency with **bulkheads**, and propagate correlation ids for tracing. For multi-service business operations use a **saga** with compensating actions, and the **outbox pattern** to publish events atomically with the database write.

## How does a message queue help, and what does "at-least-once" delivery mean for consumers?
level: ADVANCED
frequency: COMMON
kind: DESIGN
lesson: messaging-containers-and-deployment

A queue decouples producer and consumer in time and load: producers keep working when a consumer is slow or down, and consumers pull at their own pace (back pressure). With **at-least-once** delivery a message is redelivered if it is not acknowledged, so the same message can arrive twice; consumers must be **idempotent** (deduplicate by message id, or make the operation naturally repeatable). Poison messages go to a **dead-letter queue** after a retry limit. "Exactly-once" in practice means at-least-once plus idempotent processing.

## What is the difference between a unit test and an integration test, and when do you mock?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: mocking-and-test-design

A unit test checks one class in isolation, fast and without I/O, replacing collaborators with fakes or mocks. An integration test wires real components (Spring context, database, HTTP) to catch configuration and mapping errors. Mock **boundaries you do not own or that are slow** (HTTP clients, clocks, message brokers); prefer real objects or fakes for your own simple collaborators, and do not verify implementation details such as call counts unless the interaction *is* the behaviour. A healthy suite has many unit tests, fewer integration tests and a few end-to-end checks.
