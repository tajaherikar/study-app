---
title: Spring Boot and REST APIs
description: Build a REST API with Spring Boot, auto-configuration, controllers, JSON, validation and error handling, Spring Data JPA, configuration properties and tests, and learn what Boot does for you.
difficulty: ADVANCED
estimatedTime: 120
order: 58
---

## Why this matters

**Spring Boot** turns the Spring framework from "powerful but a lot of set-up" into "write a class, run `main`, and you have a web server": it picks sensible defaults, configures the beans you are likely to need and packages everything as one runnable jar. It is how most new Java back-ends are built, and **REST APIs** are what they expose: JSON over HTTP, consumed by web front-ends, mobile apps and other services. Interviews for Java back-end roles revolve around it: "what does `@SpringBootApplication` do?", "how does auto-configuration work?", "how do you validate input and handle errors?", "how do you test a controller?".

## Prerequisites

* [Spring Core and Dependency Injection](lesson:spring-core-and-dependency-injection): beans, injection, profiles, proxies. Boot is Spring with automation.
* [JPA and Hibernate](lesson:jpa-and-hibernate) and [JDBC and Relational Databases](lesson:jdbc-and-relational-databases): the data layer behind the API.
* [Networking and the HTTP Client](lesson:networking-and-http-client): HTTP requests, methods and status codes; the samples call their own server with `HttpClient`.
* [Unit Testing with JUnit 5](lesson:unit-testing-with-junit-5), [Logging in Java](lesson:logging-in-java) and [Build Tools - Maven and Gradle](lesson:build-tools-maven-and-gradle): a Boot project is a Maven or Gradle project.
* [Records](lesson:records): request and response DTOs.

## Concept: What Spring Boot adds

* **Starters**: one dependency pulls in a consistent set of libraries, for example `spring-boot-starter-webmvc` (Spring MVC, JSON, an embedded Tomcat), `spring-boot-starter-data-jpa` (Hibernate, Spring Data, a connection pool), `spring-boot-starter-validation`, `spring-boot-starter-test`. Versions are managed by Boot's **BOM**, so you declare no versions.
* **Auto-configuration**: Boot looks at the class path and your properties and creates beans accordingly: a web server when MVC is present, a `DataSource` when a database driver is present, a JSON mapper, an `EntityManagerFactory`. Your own bean definitions take priority (`@ConditionalOnMissingBean`).
* **`@SpringBootApplication`**: a combination of `@Configuration`, `@EnableAutoConfiguration` and `@ComponentScan`, placed on the main class in the root package, so that all sub-packages are scanned.
* **Externalised configuration**: `application.properties` or `application.yml`, environment variables, command-line arguments and profiles (`application-dev.yml`) in a documented order of precedence.
* **An embedded server** (Tomcat by default), so the application is a plain jar started with `java -jar app.jar`.
* **Production features**: Actuator endpoints for health, metrics and info, graceful shutdown, and container image support.

A minimal application is just this (shown, not run: it would start a server and wait):

```text
@SpringBootApplication
public class ShopApplication {
    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}
```

## Concept: REST in Spring MVC

**REST** is a style for HTTP APIs: **resources** are identified by URLs (`/books/42`), the HTTP **method** says what to do (`GET` read, `POST` create, `PUT`/`PATCH` update, `DELETE` remove), the **status code** reports the outcome (`200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401`/`403` for authentication and authorisation, `404 Not Found`, `409 Conflict`, `500 Internal Server Error`), and the representation is usually **JSON**. `GET`, `PUT` and `DELETE` are meant to be **idempotent** (repeating them has the same effect), `POST` is not.

In Spring MVC a **controller** is a bean with request-mapping methods:

* `@RestController` (a controller whose return values are written as the response body), `@RequestMapping("/books")` for the base path.
* `@GetMapping`, `@PostMapping`, `@PutMapping`, `@DeleteMapping` for methods and sub-paths.
* Parameters: `@PathVariable` (`/books/{id}`), `@RequestParam` (`?min=200`), `@RequestBody` (the JSON body is converted into an object by Jackson), `@RequestHeader`, `@Valid` (run Bean Validation on the object).
* Return a value (serialised as JSON, status 200), or a `ResponseEntity` to control status and headers.

Requests flow through the **DispatcherServlet**, a front controller that finds the handler method for the URL and method, resolves the arguments with message converters, invokes it, and converts the result back.

## Code examples

The samples start a real Boot application on a random port (`server.port=0`) and call it with `java.net.http.HttpClient`, so that you see actual requests and responses. They live in a named package (`package demo;`), as a real application should, so that `@SpringBootApplication` scans only that package. Each `static` nested class is a normal Spring component.

### A REST controller with validation and error handling

```java title="A small REST API" deps="boot"
package demo;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RestControllerAdvice;

public class Main {
    record Book(long id, String title, int pages) {
    }

    record NewBook(@NotBlank String title, @Min(1) int pages) {          // request DTO with validation rules
    }

    static class BookNotFoundException extends RuntimeException {
        BookNotFoundException(long id) {
            super("no book with id " + id);
        }
    }

    @RestController
    @RequestMapping("/books")
    static class BookController {
        private final Map<Long, Book> books = new LinkedHashMap<>();

        BookController() {
            books.put(1L, new Book(1, "Effective Java", 412));
        }

        @GetMapping("/{id}")
        Book get(@PathVariable long id) {
            Book book = books.get(id);
            if (book == null) {
                throw new BookNotFoundException(id);
            }
            return book;
        }

        @GetMapping
        Collection<Book> all() {
            return books.values();
        }

        @PostMapping
        ResponseEntity<Book> create(@Valid @RequestBody NewBook request) {
            Book book = new Book(books.size() + 1L, request.title(), request.pages());
            books.put(book.id(), book);
            return ResponseEntity.created(URI.create("/books/" + book.id())).body(book);      // 201 + Location header
        }
    }

    @RestControllerAdvice                                                  // one place for error responses
    static class ApiErrors {
        @ExceptionHandler(BookNotFoundException.class)
        ProblemDetail notFound(BookNotFoundException e) {
            return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
        }

        @ExceptionHandler(MethodArgumentNotValidException.class)
        ResponseEntity<Map<String, String>> invalid(MethodArgumentNotValidException e) {
            Map<String, String> errors = new TreeMap<>();
            e.getBindingResult().getFieldErrors().forEach(f -> errors.put(f.getField(), f.getDefaultMessage()));
            return ResponseEntity.badRequest().body(errors);
        }
    }

    @SpringBootApplication
    static class App {
    }

    static String call(String port, String method, String path, String json) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        if (json == null) {
            builder.method(method, HttpRequest.BodyPublishers.noBody());
        } else {
            builder.header("Content-Type", "application/json").method(method, HttpRequest.BodyPublishers.ofString(json));
        }
        HttpResponse<String> response = HttpClient.newHttpClient().send(builder.build(), HttpResponse.BodyHandlers.ofString());
        String location = response.headers().firstValue("Location").map(l -> " Location=" + l).orElse("");
        return method + " " + path + " -> " + response.statusCode() + location + " " + response.body();
    }

    public static void main(String[] args) throws Exception {
        try (ConfigurableApplicationContext context = SpringApplication.run(App.class,
                "--server.port=0", "--spring.main.banner-mode=off", "--logging.level.root=OFF")) {
            String port = context.getEnvironment().getProperty("local.server.port");
            System.out.println(call(port, "GET", "/books/1", null));
            System.out.println(call(port, "GET", "/books/9", null));
            System.out.println(call(port, "POST", "/books", "{\"title\":\"Clean Code\",\"pages\":464}"));
            System.out.println(call(port, "POST", "/books", "{\"title\":\"\",\"pages\":0}"));
            System.out.println(call(port, "GET", "/books", null));
        }
    }
}
```
```output
GET /books/1 -> 200 {"id":1,"title":"Effective Java","pages":412}
GET /books/9 -> 404 {"detail":"no book with id 9","instance":"/books/9","status":404,"title":"Not Found"}
POST /books -> 201 Location=/books/2 {"id":2,"title":"Clean Code","pages":464}
POST /books -> 400 {"pages":"must be greater than or equal to 1","title":"must not be blank"}
GET /books -> 200 [{"id":1,"title":"Effective Java","pages":412},{"id":2,"title":"Clean Code","pages":464}]
```
> Everything is conventional: records become JSON through Jackson without any mapping code, @Valid runs the Bean Validation annotations on the request body, and the controller advice turns exceptions into consistent error responses (here a standard RFC 9457 ProblemDetail, whose JSON fields are detail, instance, status and title, for not found, and a map of field errors for invalid input). Without the advice, Boot would still produce an error JSON, but with a timestamp, and without your wording. A POST that creates a resource answers 201 with a Location header. The controller keeps its books in a map for brevity, which also shows why a singleton controller must not hold per-request state: here the shared map is the state we want, and a real application would use a repository.

### Spring Data JPA behind the API

```java title="Repository, service and controller" deps="boot"
package demo;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.UUID;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

public class Main {
    @Entity(name = "Book")
    static class Book {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String title;
        int pages;

        protected Book() {
        }

        Book(String title, int pages) {
            this.title = title;
            this.pages = pages;
        }

        public Long getId() {
            return id;
        }

        public String getTitle() {
            return title;
        }

        public int getPages() {
            return pages;
        }
    }

    // No implementation: Spring Data generates it. The query is derived from the method name.
    interface BookRepository extends JpaRepository<Book, Long> {
        List<Book> findByPagesGreaterThanOrderByTitle(int pages);
    }

    @Service
    static class BookService {
        private final BookRepository repository;

        BookService(BookRepository repository) {
            this.repository = repository;
        }

        @Transactional
        Book add(String title, int pages) {
            return repository.save(new Book(title, pages));
        }

        @Transactional(readOnly = true)
        List<Book> longerThan(int pages) {
            return repository.findByPagesGreaterThanOrderByTitle(pages);
        }
    }

    @RestController
    static class BookController {
        private final BookService service;

        BookController(BookService service) {
            this.service = service;
        }

        @PostMapping("/books")
        Book add(@RequestParam String title, @RequestParam int pages) {
            return service.add(title, pages);
        }

        @GetMapping("/books")
        List<Book> longerThan(@RequestParam int min) {
            return service.longerThan(min);
        }
    }

    @SpringBootApplication
    @EnableJpaRepositories(considerNestedRepositories = true)             // only needed because the sample nests the interface
    static class App {
    }

    static String call(String port, String method, String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .method(method, HttpRequest.BodyPublishers.noBody()).build();
        return HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString()).body();
    }

    public static void main(String[] args) throws Exception {
        try (ConfigurableApplicationContext context = SpringApplication.run(App.class,
                "--server.port=0", "--spring.main.banner-mode=off", "--logging.level.root=OFF",
                "--spring.datasource.url=jdbc:h2:mem:" + UUID.randomUUID(), "--spring.jpa.hibernate.ddl-auto=create",
                "--spring.jpa.open-in-view=false")) {
            String port = context.getEnvironment().getProperty("local.server.port");
            call(port, "POST", "/books?title=Algorithms&pages=100");
            call(port, "POST", "/books?title=Compilers&pages=500");
            call(port, "POST", "/books?title=Databases&pages=300");
            System.out.println(call(port, "GET", "/books?min=200"));
        }
    }
}
```
```output
[{"id":2,"pages":500,"title":"Compilers"},{"id":3,"pages":300,"title":"Databases"}]
```
> The repository is only an interface: Spring Data creates a proxy implementing it at start-up, with save, findById, findAll, delete and paging inherited from JpaRepository, and parses the name findByPagesGreaterThanOrderByTitle into a query (where pages > ? order by title). Boot configured the DataSource, Hibernate and the transaction manager from the spring.datasource and spring.jpa properties. @Transactional on the service makes a proxy open and commit a transaction around each method, exactly as in the Spring core lesson. In a real project the repository would be a top-level file, and no @EnableJpaRepositories would be needed.

### Typed configuration with @ConfigurationProperties

```java title="Binding properties to a record" deps="boot"
package demo;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import java.time.Duration;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.validation.annotation.Validated;

public class Main {
    @ConfigurationProperties("shop")
    @Validated
    record ShopProperties(@NotBlank String name, @Max(100) int maxItems, Duration timeout, java.util.List<String> admins) {
    }

    @SpringBootApplication
    @ConfigurationPropertiesScan
    static class App {
    }

    static void start(String... arguments) {
        String[] all = new String[arguments.length + 3];
        System.arraycopy(arguments, 0, all, 0, arguments.length);
        all[arguments.length] = "--spring.main.web-application-type=none";
        all[arguments.length + 1] = "--spring.main.banner-mode=off";
        all[arguments.length + 2] = "--logging.level.root=OFF";
        try (ConfigurableApplicationContext context = SpringApplication.run(App.class, all)) {
            System.out.println(context.getBean(ShopProperties.class));
        } catch (Exception e) {
            System.out.println("start-up failed: " + e.getClass().getSimpleName());
        }
    }

    public static void main(String[] args) {
        start("--shop.name=Book Shop", "--shop.max-items=20", "--shop.timeout=30s", "--shop.admins=ann,bob");   // relaxed binding: max-items -> maxItems
        start("--shop.name=Book Shop", "--shop.max-items=500", "--shop.timeout=1m");                             // violates @Max(100)
    }
}
```
```output
ShopProperties[name=Book Shop, maxItems=20, timeout=PT30S, admins=[ann, bob]]
start-up failed: ConfigurationPropertiesBindException
```
> The properties come from the command line here, but exactly the same binding works for application.properties, application.yml, environment variables (SHOP_MAX_ITEMS) and profile-specific files. Boot converts "30s" to a Duration and "ann,bob" to a list, matches kebab-case property names with camelCase record components, and, because of @Validated, refuses to start when a value is invalid: a configuration error appears at start-up, not at 3 a.m. in production. A type-safe record is much better than scattering @Value strings through the code.

### Testing a controller without a server

```java title="MockMvc tests" junit deps="boottest,junit"
package demo;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@TestMethodOrder(MethodOrderer.MethodName.class)
public class GreetingControllerTest {
    interface GreetingService {
        String greet(String name);
    }

    record Message(String text) {
    }

    @RestController
    @RequestMapping("/greetings")
    static class GreetingController {
        private final GreetingService service;

        GreetingController(GreetingService service) {
            this.service = service;
        }

        @GetMapping("/{name}")
        String greet(@PathVariable String name) {
            return service.greet(name);
        }

        @PostMapping
        List<String> echo(@RequestBody Message message) {
            return List.of(message.text(), message.text().toUpperCase());
        }
    }

    MockMvc mvc;

    @BeforeEach
    void setUp() {
        // The controller is created with a lambda as a fake service: no container, no server, no network
        GreetingController controller = new GreetingController(name -> "Hello, " + name + "!");
        mvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test
    void greetsByName() throws Exception {
        mvc.perform(get("/greetings/Ann"))
                .andExpect(status().isOk())
                .andExpect(content().string("Hello, Ann!"));
    }

    @Test
    void echoesJson() throws Exception {
        mvc.perform(post("/greetings").contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"hi\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0]").value("hi"))
                .andExpect(jsonPath("$[1]").value("HI"));
    }

    @Test
    void unknownPathIsNotFound() throws Exception {
        mvc.perform(get("/nothing")).andExpect(status().isNotFound());
    }
}
```
```output
╷
├─ JUnit Platform Suite ✔
├─ JUnit Jupiter ✔
│  └─ GreetingControllerTest ✔
│     ├─ echoesJson() ✔
│     ├─ greetsByName() ✔
│     └─ unknownPathIsNotFound() ✔
└─ JUnit Vintage ✔
[         3 tests found           ]
[         3 tests successful      ]
[         0 tests failed          ]
```
> MockMvc runs requests through the real Spring MVC machinery (routing, argument conversion, JSON) but without starting a server, so such tests take milliseconds. This sample builds the controller by hand with a fake service (standalone setup), which is the fastest style. In a Boot project the annotation @WebMvcTest(BookController.class) creates only the web layer of the application context and injects MockMvc, with @MockitoBean (Spring Boot 4; @MockBean in earlier versions) replacing the service with a Mockito mock; @SpringBootTest starts the whole application for integration tests, and @DataJpaTest tests the repositories against an in-memory database.

## The shape of a typical project

```text
src/main/java/com/example/shop/
├── ShopApplication.java        @SpringBootApplication (root package: everything below is scanned)
├── book/
│   ├── Book.java               @Entity
│   ├── BookRepository.java     extends JpaRepository
│   ├── BookService.java        @Service, @Transactional: the business logic
│   ├── BookController.java     @RestController: HTTP in, DTOs out
│   └── BookDto.java            record: what the API exposes
└── config/                     @Configuration, @ConfigurationProperties
src/main/resources/
├── application.yml             configuration
└── db/migration/V1__init.sql   Flyway migration
src/test/java/...               unit tests, @WebMvcTest, @DataJpaTest, @SpringBootTest
```

**Layering**: the controller deals with HTTP and DTOs only; the service holds the business rules and the transaction boundary; the repository talks to the database. Entities do not leave the service layer.

## Common mistakes and gotchas

**Exposing entities from controllers.** Lazy-loading errors, recursion in bidirectional relationships, and the database schema leaks into the public API. Return DTOs (records).

**Putting business logic in controllers**, or HTTP types (`HttpServletRequest`) in services. Keep layers separate.

**No input validation.** Add `@Valid` and constraint annotations on request DTOs, and handle `MethodArgumentNotValidException` once, in a `@RestControllerAdvice`.

**Wrong status codes.** `200` with an error message in the body, `500` for client mistakes. Use 400/404/409/422 for client errors and let unexpected exceptions become 500 without leaking stack traces.

**Main class in the wrong package.** A main class in the default package, or beside (not above) the other packages, means scanning misses your beans: `NoSuchBeanDefinitionException`. Put it in the root package.

**Business logic that relies on `@Transactional` from the same class** (self-invocation), on private methods, or without the transaction covering the lazy loading you need. See the Spring core lesson.

**Open-session-in-view left on without thinking.** Boot enables `spring.jpa.open-in-view` by default and warns about it; it keeps a database connection open for the whole request. Many teams disable it and fetch what they need in the service.

**`spring.jpa.hibernate.ddl-auto=update` in production.** Use Flyway or Liquibase migrations.

**Secrets in `application.properties` in Git.** Use environment variables, a secret manager or Spring Cloud Config/Vault, and profile-specific files without secrets.

**Blocking the event loop or the thread pool.** Spring MVC uses one thread per request; a slow downstream call without timeouts ties up threads. Set timeouts, and consider virtual threads (`spring.threads.virtual.enabled=true`, see the concurrency lessons).

**Ignoring security.** Add Spring Security: authentication, authorisation, CSRF rules for browsers, CORS settings, HTTPS. Never trust client input, and do not expose Actuator endpoints publicly.

**Starting the whole application for every test.** Prefer plain unit tests, then slice tests (`@WebMvcTest`, `@DataJpaTest`), and only a few `@SpringBootTest`s.

**Skipping `-parameters` or a Boot parent/BOM.** Parameter names are needed for `@PathVariable`/`@RequestParam` without explicit names; Boot's Maven and Gradle plugins configure it, a hand-made build must too.

## Under the hood

**What `SpringApplication.run` does.** It creates the application context (a *web* context if servlet classes are present), prepares the `Environment` from properties and arguments, runs the context refresh (the bean creation of the previous lesson), starts the embedded server as part of refresh and publishes events (`ApplicationStartedEvent`, `ApplicationReadyEvent`) so that your code can react. The web server's port is published as `local.server.port`, which the samples read.

**How auto-configuration works.** The Boot jars contain a list of **auto-configuration classes** (in `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`). `@EnableAutoConfiguration` imports them, and each one is an ordinary `@Configuration` guarded by **conditions**: `@ConditionalOnClass` (a class is on the class path), `@ConditionalOnMissingBean` (you have not defined your own), `@ConditionalOnProperty` and others. So adding `h2` to the class path and a `spring.datasource.url` property leads to a `DataSource` bean being created, and defining your own `DataSource` bean makes Boot back off. Start the application with `--debug` to print a **conditions report** that lists what was and was not configured, and why.

**From request to method.** The embedded Tomcat accepts the connection and parses the HTTP request into a servlet request, and its worker thread calls the **DispatcherServlet**. The `HandlerMapping` finds the controller method for the path and HTTP method; `HandlerMethodArgumentResolver`s build the arguments (`@PathVariable`, the JSON body through an `HttpMessageConverter` using Jackson, then validation); the method is invoked by reflection; the return value is written by another message converter (an object becomes JSON, a `String` stays text) and the status and headers are set. Exceptions are caught by `HandlerExceptionResolver`s, among them the ones created from your `@ExceptionHandler` methods.

**Jackson and records.** Jackson reads the record's components as properties, so no annotations are needed; unknown JSON fields are ignored by default in Boot, a missing primitive becomes `0`, and dates should be `java.time` types (serialised as ISO text by default).

**The executable jar.** The Boot Maven/Gradle plugin repackages the application into a "fat" jar with the dependencies nested inside, plus a launcher class that builds a class loader over the nested jars, so `java -jar app.jar` works, as discussed in the packaging lesson. For containers the layered jar and buildpacks or Jib split dependencies from your code to speed up image builds. GraalVM native images and Project CRaC are two options for faster start-up.

**Thread model.** By default Spring MVC handles each request on one of Tomcat's worker threads (200 by default), and your controller, service and JDBC code block that thread. With virtual threads enabled, each request runs on a cheap virtual thread, which keeps this simple blocking style scalable.

## Best practices

* Start from [start.spring.io](https://start.spring.io) or the build tool's Boot plugin; let Boot's **BOM** manage versions; keep `@SpringBootApplication` in the root package.
* Use **layers**: controller (HTTP, DTOs) → service (business rules, `@Transactional`) → repository; return **DTOs**, not entities.
* **Validate input** with Bean Validation, handle errors centrally with `@RestControllerAdvice` and standard `ProblemDetail` responses, and use correct status codes.
* Use typed **`@ConfigurationProperties`** (records), profiles, and environment variables for config; keep secrets out of Git.
* Manage the schema with **Flyway or Liquibase**; test with `@WebMvcTest`/`@DataJpaTest` slices and a few full `@SpringBootTest`s, using the same database engine as production (for example with Testcontainers).
* Secure the API with **Spring Security**, set timeouts on all outgoing calls, and expose health and metrics through **Actuator** (secured).
* Log with SLF4J, add a correlation id, and version the API (`/v1/...`) before clients depend on it.
* Package with the Boot plugin, build container images in CI, and run with a health check and graceful shutdown.

## Practice

**Exercise 1.** Which HTTP method and status code would you use for: (a) creating an order, (b) fetching an order that does not exist, (c) replacing an order completely, (d) deleting an order that was deleted already, (e) sending a malformed JSON body?

:::solution
(a) `POST /orders` → `201 Created` with a `Location` header. (b) `GET /orders/42` → `404 Not Found`. (c) `PUT /orders/42` → `200 OK` or `204 No Content`. (d) `DELETE /orders/42` → `204 No Content` or `404`; the operation is idempotent, so both are defended: the end state is the same. (e) `400 Bad Request` (or `422` when the JSON is well-formed but semantically invalid).
:::

**Exercise 2.** What does this controller do wrong?

```java no-run
@RestController
class UserController {
    @Autowired UserRepository repository;

    @GetMapping("/users/{id}")
    User get(@PathVariable Long id) {
        return repository.findById(id).get();
    }
}
```

:::solution
(1) It returns the **entity** (maybe with a password hash and lazy relations) instead of a DTO. (2) `Optional.get()` throws `NoSuchElementException` for an unknown id, so the client gets a `500` instead of a `404`: use `orElseThrow(() -> new UserNotFoundException(id))` and a `@RestControllerAdvice`. (3) Field injection; use a constructor. (4) The controller talks to the repository directly; a service layer should own the transaction and the business rules.
:::

**Exercise 3.** Your application starts but `GET /books` returns 404 for everything. The main class is `com.example.App` and the controller is in `com.acme.web`. Why?

:::solution
Component scanning starts at the package of the `@SpringBootApplication` class and goes down; `com.acme.web` is not below `com.example`, so the controller is never discovered. Move the classes under one root package (or add `scanBasePackages` explicitly).
:::

**Exercise 4.** Write a Boot application with a controller `GET /sum?a=2&b=3` that returns `{"sum":5}` using a record `Sum(int sum)`, and call it from the program, printing status and body. Also print the status for `/sum?a=x&b=3`.

:::hint
A non-numeric `int` parameter makes Spring answer with `400`; you do not need to write any handler for it.
:::

:::solution
```java title="A calculator endpoint" deps="boot"
package demo;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

public class Main {
    record Sum(int sum) {
    }

    @RestController
    static class SumController {
        @GetMapping("/sum")
        Sum sum(@RequestParam int a, @RequestParam int b) {
            return new Sum(a + b);
        }
    }

    @SpringBootApplication
    static class App {
    }

    public static void main(String[] args) throws Exception {
        try (ConfigurableApplicationContext context = SpringApplication.run(App.class,
                "--server.port=0", "--spring.main.banner-mode=off", "--logging.level.root=OFF")) {
            String port = context.getEnvironment().getProperty("local.server.port");
            HttpClient client = HttpClient.newHttpClient();
            for (String query : new String[] {"a=2&b=3", "a=x&b=3"}) {
                HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/sum?" + query)).build();
                HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
                String body = response.statusCode() == 200 ? " " + response.body() : "";
                System.out.println(query + " -> " + response.statusCode() + body);
            }
        }
    }
}
```
```output
a=2&b=3 -> 200 {"sum":5}
a=x&b=3 -> 400
```
Type conversion failures become `400 Bad Request` automatically. The error body of such a response contains a timestamp, so the program prints only the status.
:::

**Exercise 5.** A teammate adds `@Transactional` to a private helper in the service, and data is not rolled back when it throws. Explain, and give the fix.

:::solution
`@Transactional` works through a proxy around the bean, which intercepts calls that arrive from *outside* through the public interface; a private method is never intercepted, and a call from another method of the same class bypasses the proxy. Put the annotation on the public entry point (the method the controller calls), or move the helper into a separate bean.
:::

**Mini-challenge: a to-do API.** Build a Boot application with a `Todo` record (`id`, `text`, `done`), an in-memory `TodoService`, and a controller with `POST /todos` (validated, `text` not blank, returns 201), `GET /todos`, and `PUT /todos/{id}/done` (404 for an unknown id). Call each endpoint from `main` and print the results.

:::hint
Reuse the structure of the first sample: a `@RestControllerAdvice` with handlers for your not-found exception and for validation errors, and the `call` helper.
:::

:::solution
```java title="A to-do API" deps="boot"
package demo;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RestControllerAdvice;

public class Main {
    record Todo(int id, String text, boolean done) {
    }

    record NewTodo(@NotBlank String text) {
    }

    static class TodoNotFoundException extends RuntimeException {
        TodoNotFoundException(int id) {
            super("no todo " + id);
        }
    }

    @Service
    static class TodoService {
        private final List<Todo> todos = new ArrayList<>();

        synchronized Todo add(String text) {
            Todo todo = new Todo(todos.size() + 1, text, false);
            todos.add(todo);
            return todo;
        }

        synchronized List<Todo> all() {
            return List.copyOf(todos);
        }

        synchronized Todo markDone(int id) {
            if (id < 1 || id > todos.size()) {
                throw new TodoNotFoundException(id);
            }
            Todo done = new Todo(id, todos.get(id - 1).text(), true);
            todos.set(id - 1, done);
            return done;
        }
    }

    @RestController
    static class TodoController {
        private final TodoService service;

        TodoController(TodoService service) {
            this.service = service;
        }

        @PostMapping("/todos")
        ResponseEntity<Todo> add(@Valid @RequestBody NewTodo request) {
            Todo todo = service.add(request.text());
            return ResponseEntity.created(URI.create("/todos/" + todo.id())).body(todo);
        }

        @GetMapping("/todos")
        List<Todo> all() {
            return service.all();
        }

        @PutMapping("/todos/{id}/done")
        Todo done(@PathVariable int id) {
            return service.markDone(id);
        }
    }

    @RestControllerAdvice
    static class Errors {
        @ExceptionHandler(TodoNotFoundException.class)
        ProblemDetail notFound(TodoNotFoundException e) {
            return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
        }

        @ExceptionHandler(MethodArgumentNotValidException.class)
        ResponseEntity<Map<String, String>> invalid(MethodArgumentNotValidException e) {
            Map<String, String> errors = new TreeMap<>();
            e.getBindingResult().getFieldErrors().forEach(f -> errors.put(f.getField(), f.getDefaultMessage()));
            return ResponseEntity.badRequest().body(errors);
        }
    }

    @SpringBootApplication
    static class App {
    }

    static void call(String port, String method, String path, String json) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        if (json == null) {
            builder.method(method, HttpRequest.BodyPublishers.noBody());
        } else {
            builder.header("Content-Type", "application/json").method(method, HttpRequest.BodyPublishers.ofString(json));
        }
        HttpResponse<String> response = HttpClient.newHttpClient().send(builder.build(), HttpResponse.BodyHandlers.ofString());
        System.out.println(method + " " + path + " -> " + response.statusCode() + " " + response.body());
    }

    public static void main(String[] args) throws Exception {
        try (ConfigurableApplicationContext context = SpringApplication.run(App.class,
                "--server.port=0", "--spring.main.banner-mode=off", "--logging.level.root=OFF")) {
            String port = context.getEnvironment().getProperty("local.server.port");
            call(port, "POST", "/todos", "{\"text\":\"write the lesson\"}");
            call(port, "POST", "/todos", "{\"text\":\" \"}");
            call(port, "PUT", "/todos/1/done", null);
            call(port, "PUT", "/todos/7/done", null);
            call(port, "GET", "/todos", null);
        }
    }
}
```
```output
POST /todos -> 201 {"id":1,"text":"write the lesson","done":false}
POST /todos -> 400 {"text":"must not be blank"}
PUT /todos/1/done -> 200 {"id":1,"text":"write the lesson","done":true}
PUT /todos/7/done -> 404 {"detail":"no todo 7","instance":"/todos/7/done","status":404,"title":"Not Found"}
GET /todos -> 200 [{"id":1,"text":"write the lesson","done":true}]
```
The service methods are synchronised because the singleton is shared by all request threads; a real application would use a database.
:::

## Quick quiz

**1.** What does `@SpringBootApplication` consist of?

:::answer
`@SpringBootConfiguration` (a `@Configuration`), `@EnableAutoConfiguration` (condition-based automatic configuration from the class path and properties) and `@ComponentScan` (scanning the package of the class and its sub-packages).
:::

**2.** What is a starter?

:::answer
A dependency descriptor that pulls in a curated, version-managed set of libraries for one purpose, such as `spring-boot-starter-data-jpa` or `spring-boot-starter-validation`.
:::

**3.** How does Boot decide to create a `DataSource` bean, and how can you override it?

:::answer
An auto-configuration class creates it when a database driver and the properties are present (`@ConditionalOnClass`, properties); defining your own `DataSource` bean makes it back off (`@ConditionalOnMissingBean`).
:::

**4.** Which status code should `POST /orders` return on success, and what header goes with it?

:::answer
`201 Created` with a `Location` header pointing at the new resource.
:::

**5.** Why return DTOs instead of entities from a controller?

:::answer
To avoid exposing the persistence model (and sensitive fields), prevent lazy-loading errors and infinite recursion, and let the API evolve independently of the database schema.
:::

## Interview corner

* What is Spring Boot and how does it differ from Spring? (Extremely common.) *Opinionated defaults, starters, auto-configuration, embedded server, production features.*
* How does auto-configuration work? (Very common.) *Imports file, conditional annotations, `--debug` report.*
* Explain `@RestController`, `@RequestMapping`, `@PathVariable`, `@RequestParam`, `@RequestBody`. (Very common.)
* How do you handle exceptions and validate input in a REST API? (Very common.) *`@Valid`, `@ExceptionHandler`/`@RestControllerAdvice`, `ProblemDetail`.*
* What is the difference between `@Component`, `@Service`, `@Repository`, `@Controller`? (Very common.)
* How do you configure different environments? *Profiles, `application-{profile}.yml`, environment variables.*
* How do you test Spring Boot applications? (Very common.) *Unit tests, `@WebMvcTest`, `@DataJpaTest`, `@SpringBootTest`, MockMvc, Testcontainers.*
* What is the difference between `PUT` and `PATCH`, and what does idempotent mean? 
* How do you secure an API? *Spring Security, JWT/OAuth2, HTTPS, CORS, CSRF.*
* How does a Spring Data repository work without an implementation? *Dynamic proxy, query derivation, `@Query`.*
* What is Actuator? *Health, metrics, info and other operational endpoints.*

## Summary

* **Spring Boot** = Spring + **starters** (managed dependencies) + **auto-configuration** (conditional beans from the class path and properties) + an **embedded server** + externalised configuration and production features.
* A **REST controller** maps HTTP methods and paths to methods; records are converted to and from JSON; `@Valid` validates; a `@RestControllerAdvice` produces consistent errors; status codes matter.
* **Spring Data JPA** generates repository implementations from interfaces; services own the `@Transactional` boundaries; controllers return DTOs.
* Typed **`@ConfigurationProperties`**, profiles and environment variables configure the application; invalid configuration fails at start-up.
* Test with plain unit tests, **MockMvc**/`@WebMvcTest` and `@DataJpaTest` slices, and a few `@SpringBootTest`s.
* The result is one executable jar that runs anywhere with a JVM or in a container.

Next: microservices and the capstone projects.

## References

* [Spring Boot reference documentation](https://docs.spring.io/spring-boot/reference/)
* [Spring Framework: Web MVC](https://docs.spring.io/spring-framework/reference/web/webmvc.html) and [Testing](https://docs.spring.io/spring-framework/reference/testing.html)
* [Spring Data JPA reference](https://docs.spring.io/spring-data/jpa/reference/)
* [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110) and [RFC 9457: Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457)
* [Spring Initializr](https://start.spring.io)
