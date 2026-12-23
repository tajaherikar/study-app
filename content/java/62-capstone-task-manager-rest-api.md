---
title: Capstone 2 - A Task Manager REST API
description: Build and test a complete Spring Boot back-end step by step, requirements, API design, entity, repository, service with a workflow rule, controller, validation, error handling, unit, slice and integration tests, packaging and a real run.
difficulty: ADVANCED
estimatedTime: 150
order: 62
---

## Why this matters

This is the project most Java job interviews, take-home assignments and first weeks on a team look like: a REST service with a database, validation, sensible errors and tests, built with Spring Boot. The previous lessons taught the parts; here you assemble them into one coherent application and see how the layers fit. Everything shown below is **real project code that was built with Maven on JDK 25, tested (8 tests, all green) and run**; the transcripts are copied from those runs, not invented.

## Prerequisites

* [Spring Boot and REST APIs](lesson:spring-boot-and-rest-apis): controllers, `@Valid`, `@RestControllerAdvice`, `ProblemDetail`, MockMvc.
* [Spring Core and Dependency Injection](lesson:spring-core-and-dependency-injection) and [JPA and Hibernate](lesson:jpa-and-hibernate): beans, `@Transactional`, entities, dirty checking.
* [Unit Testing with JUnit 5](lesson:unit-testing-with-junit-5) and [Mocking and Test Design](lesson:mocking-and-test-design): the test layers below.
* [Build Tools - Maven and Gradle](lesson:build-tools-maven-and-gradle) and [Packaging and Tooling](lesson:packaging-and-tooling).
* [Capstone 1](lesson:capstone-library-console-app): the same design habits (records, rules separate from the shell), now behind HTTP.

## The assignment

> **A task manager API.** Users create tasks with a title (required, at most 100 characters) and an optional due date (not in the past). A task moves through a workflow **TODO → IN_PROGRESS → DONE**; skipping a step or going backwards is not allowed. Tasks can be listed (all, or by status, earliest due date first), fetched, and deleted.

### API design first

| Method and path | Purpose | Success | Errors |
|---|---|---|---|
| `POST /tasks` | create a task | `201 Created` + `Location` header + the task | `400` with a map of field errors |
| `GET /tasks?status=TODO` | list, optionally filtered, sorted by due date | `200` + JSON array | `400` for an unknown status value |
| `GET /tasks/{id}` | fetch one | `200` | `404` |
| `PUT /tasks/{id}/status` | move along the workflow | `200` + the task | `404`, `409 Conflict` for a forbidden move, `400` for a missing status |
| `DELETE /tasks/{id}` | remove | `204 No Content` | `404` |

Designing the **contract** (paths, status codes, error shapes) before writing code is what makes the code and the tests straightforward, and it is what your front-end colleagues need first.

## Step 1: Project set-up

The `pom.xml` uses Spring Boot's parent POM, which manages every version (see [Build Tools](lesson:build-tools-maven-and-gradle)); the starters bring the web layer, JPA with Hibernate, and Bean Validation, plus H2 as an in-memory database for development and tests, and the two test starters:

```text
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>

  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>4.1.4</version>
    <relativePath/>
  </parent>

  <groupId>com.example</groupId>
  <artifactId>tasks</artifactId>
  <version>1.0.0</version>

  <properties>
    <java.version>25</java.version>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-webmvc</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
      <groupId>com.h2database</groupId>
      <artifactId>h2</artifactId>
      <scope>runtime</scope>
    </dependency>

    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-webmvc-test</artifactId>
      <scope>test</scope>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-data-jpa-test</artifactId>
      <scope>test</scope>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
    </plugins>
  </build>
</project>
```

The project layout is the standard one; the package `com.example.tasks` is the **root package**, so that component scanning finds everything below it:

```text
tasks/
├── pom.xml
└── src/
    ├── main/
    │   ├── java/com/example/tasks/
    │   │   ├── TasksApplication.java         entry point
    │   │   ├── Task.java, TaskStatus.java    domain
    │   │   ├── TaskRepository.java           persistence
    │   │   ├── TaskService.java              business logic, transactions
    │   │   ├── TaskController.java           HTTP
    │   │   ├── TaskDtos.java                 request/response records
    │   │   ├── ApiExceptionHandler.java      errors to HTTP
    │   │   └── *Exception.java
    │   └── resources/application.properties
    └── test/java/com/example/tasks/          unit, slice and integration tests
```

`application.properties` keeps the first version trivial (an in-memory database that is created at start-up; a real deployment would use PostgreSQL with Flyway migrations and environment-specific settings):

```text
spring.datasource.url=jdbc:h2:mem:tasks
spring.jpa.hibernate.ddl-auto=create
spring.jpa.open-in-view=false
spring.main.banner-mode=off
```

```text
package com.example.tasks;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class TasksApplication {
    public static void main(String[] args) {
        SpringApplication.run(TasksApplication.class, args);
    }
}
```

## Step 2: The domain, where the business rule lives

The workflow rule belongs to the **domain**, not to the controller: the enum knows which moves are legal, and the entity refuses illegal ones. Then the rule is enforced no matter who calls it (a controller today, a message listener tomorrow), and it can be unit-tested without Spring.

```text
package com.example.tasks;

public enum TaskStatus {
    TODO, IN_PROGRESS, DONE;

    /** The workflow: TODO -> IN_PROGRESS -> DONE. Nothing else is allowed. */
    public boolean canMoveTo(TaskStatus next) {
        return switch (this) {
            case TODO -> next == IN_PROGRESS;
            case IN_PROGRESS -> next == DONE;
            case DONE -> false;
        };
    }
}
```

```text
package com.example.tasks;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.time.LocalDate;

@Entity
public class Task {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    private TaskStatus status = TaskStatus.TODO;

    protected Task() {                      // for JPA
    }

    public Task(String title, LocalDate dueDate) {
        this.title = title;
        this.dueDate = dueDate;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public TaskStatus getStatus() {
        return status;
    }

    public void moveTo(TaskStatus next) {
        if (!status.canMoveTo(next)) {
            throw new IllegalTransitionException(status, next);
        }
        this.status = next;
    }
}
```

Points to notice: the entity has a `protected` no-argument constructor for JPA ([JPA and Hibernate](lesson:jpa-and-hibernate)), the status is stored as text with `@Enumerated(EnumType.STRING)` (never by ordinal), there are no setters (a task changes only through `moveTo`, which protects the invariant), and the new-task default is `TODO`.

```text
package com.example.tasks;

public class IllegalTransitionException extends RuntimeException {
    public IllegalTransitionException(TaskStatus from, TaskStatus to) {
        super("cannot move a task from " + from + " to " + to);
    }
}
```

```text
package com.example.tasks;

public class TaskNotFoundException extends RuntimeException {
    public TaskNotFoundException(long id) {
        super("task " + id + " not found");
    }
}
```

## Step 3: Persistence

Spring Data generates the implementation of this interface, including the two queries from their method names:

```text
package com.example.tasks;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByStatusOrderByDueDateAsc(TaskStatus status);

    List<Task> findAllByOrderByDueDateAsc();
}
```

## Step 4: The service, the transaction boundary

The service owns the use cases and the **transactions** (`@Transactional`, which works through a proxy, see [Spring Core](lesson:spring-core-and-dependency-injection)). Queries are marked `readOnly`. In `changeStatus` there is deliberately no call to `save`: the task is a managed entity inside the transaction, so Hibernate's dirty checking writes the new status when the transaction commits.

```text
package com.example.tasks;

import com.example.tasks.TaskDtos.CreateTaskRequest;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TaskService {
    private final TaskRepository repository;

    public TaskService(TaskRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public Task create(CreateTaskRequest request) {
        return repository.save(new Task(request.title(), request.dueDate()));
    }

    @Transactional(readOnly = true)
    public List<Task> list(TaskStatus status) {
        return status == null ? repository.findAllByOrderByDueDateAsc() : repository.findByStatusOrderByDueDateAsc(status);
    }

    @Transactional(readOnly = true)
    public Task get(long id) {
        return repository.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
    }

    @Transactional
    public Task changeStatus(long id, TaskStatus next) {
        Task task = get(id);
        task.moveTo(next);                       // dirty checking saves it at commit
        return task;
    }

    @Transactional
    public void delete(long id) {
        repository.delete(get(id));
    }
}
```

## Step 5: The web layer

Requests and responses are **records** (DTOs), separate from the entity, so that the API does not expose the persistence model and validation rules live on the request:

```text
package com.example.tasks;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public final class TaskDtos {
    private TaskDtos() {
    }

    public record CreateTaskRequest(
            @NotBlank @Size(max = 100) String title,
            @FutureOrPresent LocalDate dueDate) {
    }

    public record ChangeStatusRequest(@NotNull TaskStatus status) {
    }

    public record TaskResponse(Long id, String title, LocalDate dueDate, TaskStatus status) {
        public static TaskResponse from(Task task) {
            return new TaskResponse(task.getId(), task.getTitle(), task.getDueDate(), task.getStatus());
        }
    }
}
```

The controller is thin: it translates HTTP to service calls and back, and nothing else.

```text
package com.example.tasks;

import com.example.tasks.TaskDtos.ChangeStatusRequest;
import com.example.tasks.TaskDtos.CreateTaskRequest;
import com.example.tasks.TaskDtos.TaskResponse;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/tasks")
public class TaskController {
    private final TaskService service;

    public TaskController(TaskService service) {
        this.service = service;
    }

    @PostMapping
    ResponseEntity<TaskResponse> create(@Valid @RequestBody CreateTaskRequest request) {
        TaskResponse created = TaskResponse.from(service.create(request));
        return ResponseEntity.created(URI.create("/tasks/" + created.id())).body(created);
    }

    @GetMapping
    List<TaskResponse> list(@RequestParam(required = false) TaskStatus status) {
        return service.list(status).stream().map(TaskResponse::from).toList();
    }

    @GetMapping("/{id}")
    TaskResponse get(@PathVariable long id) {
        return TaskResponse.from(service.get(id));
    }

    @PutMapping("/{id}/status")
    TaskResponse changeStatus(@PathVariable long id, @Valid @RequestBody ChangeStatusRequest request) {
        return TaskResponse.from(service.changeStatus(id, request.status()));
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> delete(@PathVariable long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
```

Errors are translated in **one** place. Domain exceptions become `ProblemDetail` responses (RFC 9457) with the right status, and validation failures become a map of field to message:

```text
package com.example.tasks;

import java.util.Map;
import java.util.TreeMap;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(TaskNotFoundException.class)
    ProblemDetail notFound(TaskNotFoundException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    }

    @ExceptionHandler(IllegalTransitionException.class)
    ProblemDetail conflict(IllegalTransitionException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String, String>> invalid(MethodArgumentNotValidException e) {
        Map<String, String> errors = new TreeMap<>();
        e.getBindingResult().getFieldErrors().forEach(f -> errors.put(f.getField(), f.getDefaultMessage()));
        return ResponseEntity.badRequest().body(errors);
    }
}
```

## Step 6: Tests at four levels

Following the test pyramid, there are many small tests and few big ones. All eight tests ran in the Maven build.

**1. Plain unit test of the domain rule**: no Spring, runs in milliseconds.

```text
package com.example.tasks;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class TaskStatusTest {
    @Test
    void followsTheWorkflow() {
        assertTrue(TaskStatus.TODO.canMoveTo(TaskStatus.IN_PROGRESS));
        assertTrue(TaskStatus.IN_PROGRESS.canMoveTo(TaskStatus.DONE));
    }

    @Test
    void forbidsSkippingAndGoingBack() {
        assertFalse(TaskStatus.TODO.canMoveTo(TaskStatus.DONE));
        assertFalse(TaskStatus.DONE.canMoveTo(TaskStatus.TODO));
        assertFalse(TaskStatus.IN_PROGRESS.canMoveTo(TaskStatus.TODO));
    }
}
```

**2. Repository slice test** (`@DataJpaTest`): starts only JPA and an embedded database and checks the derived queries with real SQL.

```text
package com.example.tasks;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

@DataJpaTest
class TaskRepositoryTest {
    @Autowired
    TaskRepository repository;

    @Test
    void findsByStatusSortedByDueDate() {
        repository.save(new Task("later", LocalDate.of(2030, 2, 1)));
        repository.save(new Task("sooner", LocalDate.of(2030, 1, 1)));
        Task started = new Task("started", LocalDate.of(2030, 1, 15));
        started.moveTo(TaskStatus.IN_PROGRESS);
        repository.save(started);

        assertThat(repository.findByStatusOrderByDueDateAsc(TaskStatus.TODO))
                .extracting(Task::getTitle)
                .containsExactly("sooner", "later");
    }
}
```

**3. Web slice test** (`@WebMvcTest`): starts only the web layer; the service is replaced by a Mockito mock (`@MockitoBean`), so the test checks routing, JSON, validation and the error mapping.

```text
package com.example.tasks;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(TaskController.class)
class TaskControllerTest {
    @Autowired
    MockMvc mvc;

    @MockitoBean
    TaskService service;

    @Test
    void createReturns201AndLocation() throws Exception {
        when(service.create(any())).thenReturn(new Task("write tests", LocalDate.of(2030, 1, 1)));

        mvc.perform(post("/tasks").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"write tests\",\"dueDate\":\"2030-01-01\"}"))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.title").value("write tests"))
                .andExpect(jsonPath("$.status").value("TODO"));
    }

    @Test
    void blankTitleIsRejected() throws Exception {
        mvc.perform(post("/tasks").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\" \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("must not be blank"));
    }

    @Test
    void unknownTaskIs404() throws Exception {
        when(service.get(99)).thenThrow(new TaskNotFoundException(99));

        mvc.perform(get("/tasks/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("task 99 not found"));
    }

    @Test
    void illegalTransitionIs409() throws Exception {
        when(service.changeStatus(eq(1L), eq(TaskStatus.DONE)))
                .thenThrow(new IllegalTransitionException(TaskStatus.TODO, TaskStatus.DONE));

        mvc.perform(put("/tasks/1/status").contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"DONE\"}"))
                .andExpect(status().isConflict());
    }
}
```

**4. Integration test** (`@SpringBootTest` with MockMvc): the whole application with the real database, walking through the lifecycle including the forbidden transition.

```text
package com.example.tasks;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class TaskApiIntegrationTest {
    @Autowired
    MockMvc mvc;

    @Test
    void fullLifecycle() throws Exception {
        mvc.perform(post("/tasks").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"ship it\"}"))
                .andExpect(status().isCreated());

        mvc.perform(put("/tasks/1/status").contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"DONE\"}"))
                .andExpect(status().isConflict());                      // TODO -> DONE is not allowed

        mvc.perform(put("/tasks/1/status").contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        mvc.perform(get("/tasks").param("status", "IN_PROGRESS"))
                .andExpect(jsonPath("$.length()").value(1));

        mvc.perform(delete("/tasks/1")).andExpect(status().isNoContent());
        mvc.perform(get("/tasks/1")).andExpect(status().isNotFound());
    }
}
```

Running the build (`mvn clean package` compiles, tests and packages; real output, shortened to the test results; the Spring start-up logging of the test runs is omitted):

```text
$ mvn clean package
...
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0 -- in com.example.tasks.TaskApiIntegrationTest
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0 -- in com.example.tasks.TaskControllerTest
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0 -- in com.example.tasks.TaskRepositoryTest
[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0 -- in com.example.tasks.TaskStatusTest
[INFO] Tests run: 8, Failures: 0, Errors: 0, Skipped: 0
[INFO] --- jar:3.5.1:jar (default-jar) @ tasks ---
[INFO] --- spring-boot:4.1.4:repackage (repackage) @ tasks ---
[INFO] Replacing main artifact ...\target\tasks-1.0.0.jar with repackaged archive, adding nested dependencies in BOOT-INF/.
[INFO] BUILD SUCCESS
```

The result is one executable jar of about 52 MB (the dependencies are nested inside).

## Step 7: Run it and use it

```text
$ java -jar target/tasks-1.0.0.jar
```

A session against the running application (real output, with the port written as 8080 as it would be in a default run, and the `Date` and similar headers removed):

```text
$ curl -i -X POST localhost:8080/tasks -H 'Content-Type: application/json' -d '{"title":"Write the report","dueDate":"2030-03-01"}'
HTTP/1.1 201 
Location: /tasks/1
Content-Type: application/json

{"id":1,"title":"Write the report","dueDate":"2030-03-01","status":"TODO"}


$ curl -i -X POST localhost:8080/tasks -H 'Content-Type: application/json' -d '{"title":"Review pull request","dueDate":"2030-02-01"}'
HTTP/1.1 201 
Location: /tasks/2
Content-Type: application/json

{"id":2,"title":"Review pull request","dueDate":"2030-02-01","status":"TODO"}


$ curl -i -X POST localhost:8080/tasks -H 'Content-Type: application/json' -d '{"title":" "}'
HTTP/1.1 400 
Content-Type: application/json

{"title":"must not be blank"}


$ curl -i -X PUT localhost:8080/tasks/1/status -H 'Content-Type: application/json' -d '{"status":"DONE"}'
HTTP/1.1 409 
Content-Type: application/problem+json

{"detail":"cannot move a task from TODO to DONE","instance":"/tasks/1/status","status":409,"title":"Conflict"}


$ curl -i -X PUT localhost:8080/tasks/1/status -H 'Content-Type: application/json' -d '{"status":"IN_PROGRESS"}'
HTTP/1.1 200 
Content-Type: application/json

{"id":1,"title":"Write the report","dueDate":"2030-03-01","status":"IN_PROGRESS"}


$ curl -i -X GET localhost:8080/tasks?status=TODO
HTTP/1.1 200 
Content-Type: application/json

[{"id":2,"title":"Review pull request","dueDate":"2030-02-01","status":"TODO"}]


$ curl -i -X GET localhost:8080/tasks/42
HTTP/1.1 404 
Content-Type: application/problem+json

{"detail":"task 42 not found","instance":"/tasks/42","status":404,"title":"Not Found"}


$ curl -i -X DELETE localhost:8080/tasks/2
HTTP/1.1 204 
```

Read the transcript against the table at the top: the `Location` header on creation, the validation map for the blank title, the `409` with a `ProblemDetail` for the forbidden move, the sorted and filtered list (only the task that is still `TODO`), the `404`, and `204` with an empty body for the delete.

## Where this design is simple on purpose, and what production adds

| Here | In production |
|---|---|
| H2 in memory, `ddl-auto=create` | PostgreSQL (or MySQL), **Flyway** migrations, `ddl-auto=validate` |
| no authentication | **Spring Security** with OAuth2/JWT, per-user data (`owner` column and query filters) |
| unbounded list | **pagination** (`Pageable`, `Page<Task>`), maximum page size |
| ids visible as 1, 2, 3 | UUIDs or opaque ids where enumeration matters |
| no concurrency control | `@Version` for **optimistic locking** (two users moving the same task) and a `409`/`412` on conflict |
| default logging | structured logs with a correlation id, **Actuator** health and metrics ([Logging](lesson:logging-in-java)) |
| `application.properties` | profiles, environment variables, secrets from a vault ([Messaging, Containers and Deployment](lesson:messaging-containers-and-deployment)) |
| the tests run on H2 | **Testcontainers** with the same database engine as production |
| built by hand | CI pipeline, container image, deployment |

## Common mistakes and gotchas

**Business rules in the controller.** The forbidden transition would then exist only for HTTP callers. Put rules in the domain or service.

**Returning entities from controllers**, or accepting them as request bodies. Use DTOs; otherwise the API changes whenever the table does, and clients can set fields they should not (mass assignment).

**Forgetting `@Valid`.** Constraint annotations on a request record do nothing unless the controller parameter is annotated with `@Valid`.

**`@Transactional` on the controller, on private methods, or a self-call.** Put it on service methods, called from other beans.

**Calling `save` after changing a managed entity "to be safe"**, or *not* being inside a transaction and wondering why nothing is saved. Know whether the object is managed.

**Mapping the enum by ordinal.** The status column would break as soon as someone inserts a new constant.

**Catching `Exception` in controllers** and returning `500` for everything. Let the advice map specific exceptions to specific statuses, and let unexpected ones surface as `500` with a logged stack trace and no leaked details.

**One giant test with the whole application for every rule.** Test the transition rule as a unit test; use slices for the layers; keep only a few full-stack tests.

**Hard-coding the port in tests**, or sharing mutable state between tests. Use random ports and independent data (the integration test above relies on the application context's database being fresh: with several `@SpringBootTest` classes, reset data in `@BeforeEach`).

**Dates in the past accepted silently.** `@FutureOrPresent` on the request enforces it; time-dependent validation is also a reason to inject a `Clock` in more complex cases.

## Under the hood

**A request's path through the layers.** Tomcat hands the HTTP request to the `DispatcherServlet`, which finds `TaskController.create`, reads the JSON body into a `CreateTaskRequest` with Jackson, validates it (a violation throws `MethodArgumentNotValidException`, mapped by the advice), and calls the controller method. The controller calls `TaskService.create` through its **transactional proxy**: the proxy obtains a JDBC connection, starts a transaction, calls the real method, which saves the entity (Hibernate issues the `INSERT` on flush, using the identity column to get the id), and commits when the method returns; if a `RuntimeException` escapes, it rolls back. The controller builds the response and Jackson writes it.

**Why `changeStatus` needs no `save`.** `get(id)` runs inside the same transaction and returns a *managed* `Task`; Hibernate keeps a snapshot of its loaded state. `moveTo` changes the field in memory; at commit the flush compares the entity with the snapshot, notices the difference and issues `UPDATE task SET ... WHERE id=?`. If the transition is illegal, the exception leaves the method before any change happens, the transaction rolls back and the database is untouched.

**What the slice tests actually start.** `@DataJpaTest` includes only JPA-related auto-configuration (an embedded database replaces the configured one), and wraps each test in a transaction that is rolled back afterwards; `@WebMvcTest(TaskController.class)` includes only the MVC infrastructure and the named controller plus `@ControllerAdvice` classes (so the error mapping is tested), and anything the controller needs must be provided as a mock. This is why they start in about a second where `@SpringBootTest` needs more.

**The repackaged jar.** The Spring Boot Maven plugin turns the ordinary jar into an executable one with the dependency jars nested under `BOOT-INF/lib` and a launcher class as the `Main-Class`, which sets up a class loader that can read the nested jars ([Packaging and Tooling](lesson:packaging-and-tooling)); the plain jar is kept as `tasks-1.0.0.jar.original`.

## Best practices

* **Design the API contract first** (paths, status codes, error format); write it down in a table or an OpenAPI document.
* Keep **layers thin and separate**: controller (HTTP), service (use cases, transactions), domain (rules), repository (data); DTOs at the boundary.
* Put **invariants in the domain** so that every entry point is protected.
* Return **meaningful status codes** and a consistent error body; never leak stack traces.
* Test at the **right level**: unit for rules, slices for layers, a few integration tests; make them fast and independent.
* Treat **configuration, migrations and security** as part of the project from the start, not as an afterthought.
* Keep the project **buildable with one command** (`mvn verify`) and run it in CI on every push.

## Practice

**Exercise 1.** Which status code and which layer should be responsible for each: (a) title longer than 100 characters, (b) moving a task from DONE back to TODO, (c) deleting an unknown task, (d) the database being down?

:::solution
(a) `400`, produced by Bean Validation on the request DTO and the exception handler. (b) `409 Conflict` from the domain rule (`TaskStatus.canMoveTo`/`Task.moveTo`), mapped by the advice. (c) `404` from the service (`TaskNotFoundException`), mapped by the advice. (d) `503`/`500`: an infrastructure failure, not handled by business code; it surfaces as an exception that a generic handler turns into a `500` (or `503`) without details, and the readiness probe reports the application as not ready.
:::

**Exercise 2.** Add the field `description` (optional, at most 500 characters) end to end. List every file that changes and the test you would add first.

:::solution
`CreateTaskRequest` (new component with `@Size(max = 500)`), `Task` (field, constructor parameter, getter), `TaskResponse` (new component and `from`), `TaskService.create` (pass it on), and a database migration if a real database is used (with `ddl-auto=create` the column appears automatically). First test: a `@WebMvcTest` case posting a 501-character description and expecting `400` with `$.description`; then the success path in the integration test.
:::

**Exercise 3.** Two users move the same task from `TODO` to `IN_PROGRESS` at the same moment. What happens now, and how do you detect the conflict?

:::solution
Both transactions load the task as `TODO` and both succeed: the second `UPDATE` simply overwrites the first (last write wins), with the same value here, but for other fields data could be lost silently. Add a `@Version` field to `Task`: Hibernate then appends `AND version = ?` to the update and throws an `OptimisticLockingFailureException` for the loser, which the advice maps to `409 Conflict` (the client re-reads and decides).
:::

**Exercise 4.** The list endpoint returns every task. Describe the change for paging (`GET /tasks?page=0&size=20`) and what the repository method and response look like.

:::solution
Accept `Pageable` in the controller (Spring MVC resolves `page`, `size` and `sort` request parameters), change the repository to `Page<Task> findByStatus(TaskStatus status, Pageable pageable)` and `findAll(Pageable)`, and return a page DTO (`content`, `page`, `size`, `totalElements`). Cap `size` (for example at 100) so that clients cannot request the whole table, and keep a stable sort order (`dueDate`, then `id`) so that pages do not overlap.
:::

**Mini-challenge: add `GET /tasks/overdue`.** Add an endpoint that returns the tasks whose due date is before today and whose status is not `DONE`. Decide where the logic belongs, how the "today" is obtained so that the test is deterministic, and write (a) a repository slice test and (b) a MockMvc test for it, before implementing.

:::solution
Logic: a query in the repository, `List<Task> findByDueDateBeforeAndStatusNotOrderByDueDateAsc(LocalDate date, TaskStatus status)`; the **service** supplies today's date from an injected `java.time.Clock` bean (`LocalDate.now(clock)`), so a test can define `Clock.fixed(...)`. Tests first: (a) `@DataJpaTest` saving tasks with due dates before and after a given date and one `DONE`, asserting that only the open overdue one is returned and in order; (b) `@WebMvcTest` with the service mocked, `GET /tasks/overdue` returns `200` and the JSON array from the mock. Implementation: repository method, service method `overdue()` using the clock, controller method mapped to `/overdue` (declared so it does not clash with `/{id}`: Spring prefers the more specific literal path).
:::

## Quick quiz

**1.** Why does `changeStatus` not call `repository.save`?

:::answer
The task is a managed entity inside a transaction, so Hibernate's dirty checking detects the change and writes it at commit.
:::

**2.** What is the difference between `@DataJpaTest`, `@WebMvcTest` and `@SpringBootTest`?

:::answer
`@DataJpaTest` starts only the persistence layer with an embedded database, `@WebMvcTest` only the web layer for given controllers (collaborators mocked), `@SpringBootTest` the whole application context.
:::

**3.** Why should the workflow rule live in `TaskStatus`/`Task` rather than in the controller?

:::answer
So that every caller is protected by it, and so that it can be tested as a plain unit without Spring or HTTP.
:::

**4.** Which HTTP status expresses "the request is valid but conflicts with the current state of the resource"?

:::answer
`409 Conflict`.
:::

**5.** Why return DTO records instead of the `Task` entity?

:::answer
To keep the API independent of the persistence model, avoid lazy-loading and serialisation problems, and control exactly which fields can be read or written.
:::

## Interview corner

* Walk me through the design of a REST API for X (tasks, bookings, orders). (Very common take-home and LLD question.) *Resources, endpoints, status codes, validation, errors, layers, persistence, tests, then security/pagination/concurrency as extensions.*
* Where do you put validation and business rules? *Syntax and format on DTOs at the boundary; invariants in the domain.*
* How do you test a Spring Boot application? *Pyramid with unit, slice and a few integration tests; Testcontainers.*
* How do you handle concurrent updates? *Optimistic locking with `@Version`.*
* How do you design error responses? *Consistent, machine-readable (`ProblemDetail`), no internals.*
* How would you add pagination, filtering, sorting? *`Pageable`, specifications or query methods, stable sort, caps.*
* How would you secure it and deploy it? *Spring Security, JWT, HTTPS, container image, config from the environment, CI/CD.*

## Summary

* You built a complete Spring Boot service: **contract first**, a **domain** that protects its own rules, a **repository** generated by Spring Data, a **transactional service**, a **thin controller** with DTO records, centralised **error mapping**, and **tests at four levels**.
* The build (`mvn clean package`) compiles, tests and produces one executable jar, which was started and exercised with real HTTP calls.
* The same structure carries over to any CRUD-with-rules service; production adds migrations, security, paging, optimistic locking, observability and a pipeline.

Next: [Capstone 3 - A Concurrent Order Processor](lesson:capstone-concurrent-order-processor).

## References

* [Spring Boot reference documentation](https://docs.spring.io/spring-boot/reference/) (testing, data, web)
* [Spring Data JPA reference: query methods](https://docs.spring.io/spring-data/jpa/reference/jpa/query-methods.html)
* [RFC 9457: Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457)
* Microsoft REST API guidelines and the [Google API Design Guide](https://cloud.google.com/apis/design) for naming and error conventions
* Vlad Mihalcea, [Optimistic locking with JPA and Hibernate](https://vladmihalcea.com/jpa-entity-version-property-hibernate/)
