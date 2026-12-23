---
title: JPA and Hibernate
description: Map Java objects to relational tables with JPA and Hibernate, understand entities, the persistence context, dirty checking, relationships, lazy loading, the N+1 problem and JPQL queries.
difficulty: ADVANCED
estimatedTime: 120
order: 56
---

## Why this matters

Writing JDBC by hand for every table is repetitive: `INSERT` statements with a dozen parameters, loops that copy a `ResultSet` into objects, and code to keep object graphs and tables in step. **ORM** (object-relational mapping) tools do that translation for you. In Java the standard is **JPA** (Jakarta Persistence), the API, and **Hibernate** is its dominant implementation and the engine behind Spring Data JPA. It is also one of the most misunderstood parts of the ecosystem: hidden SQL, lazy loading surprises and the N+1 problem cause real production incidents. Every Java backend interview asks about entities, lazy versus eager loading, `@Transactional` and the N+1 problem.

## Prerequisites

* [JDBC and Relational Databases](lesson:jdbc-and-relational-databases): everything JPA does is JDBC underneath; know tables, SQL, transactions and pools.
* [Reflection and Annotations](lesson:reflection-and-annotations): entities are plain classes configured with annotations and instantiated reflectively.
* [Collections Framework and Lists](lesson:collections-framework-and-lists), [Optional](lesson:optional) and [Generics](lesson:generics).
* [Object Class](lesson:object-class): `equals` and `hashCode` matter for entities.

## Concept: ORM, JPA and Hibernate

There is an **impedance mismatch** between the two worlds: objects have references, inheritance and collections; tables have rows, foreign keys and joins. An ORM maps classes to tables, fields to columns, references to foreign keys and generates the SQL.

* **JPA** is a *specification* (package `jakarta.persistence`; it was `javax.persistence` before Jakarta EE 9): annotations such as `@Entity` and `@Id`, the `EntityManager` interface and the JPQL query language.
* **Hibernate ORM** is an implementation of JPA (with extra features of its own, the `Session` API and HQL). Others exist (EclipseLink), but Hibernate is the default in Spring Boot.
* **Spring Data JPA** (a later lesson) sits on top and generates repository implementations from interfaces.

The samples below run against Hibernate 7.4 (Jakarta Persistence 3.2) and an in-memory H2 database.

## Concept: Entities

An **entity** is a class mapped to a table:

```text
@Entity
@Table(name = "books")
class Book {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)   // primary key, assigned by the database
    Long id;
    String title;                                             // column "title"
    int pages;
    ...
}
```

Rules: the class must be non-`final` with a **no-argument constructor** (it may be `protected`), because Hibernate creates instances reflectively and sometimes subclasses them as **proxies**; it needs an `@Id`; **records cannot be entities** (they are final and immutable), though they work well for query results. Common annotations: `@Column` (name, length, nullable), `@Enumerated(EnumType.STRING)` (store enums as text, never by ordinal), `@Embeddable`/`@Embedded` (a value object stored in the owner's columns), `@Version` (optimistic locking), `@Transient` (not persisted).

## Concept: The persistence context

The `EntityManager` is the central object (Hibernate's `Session`). It owns a **persistence context**, a first-level cache of the entities it has loaded or been given, each identified by type and id. This explains most of JPA's behaviour:

* **Entity states**: *new/transient* (just created, unknown to JPA), *managed* (attached to a persistence context), *detached* (was managed, the context is closed) and *removed*.
* `persist(x)` makes a new entity managed; `find(Type.class, id)` loads one (or `null`) and returns the *same instance* every time within one context; `remove(x)` schedules a delete; `merge(x)` copies the state of a detached object onto a managed one.
* **Dirty checking**: Hibernate remembers a snapshot of each managed entity. When the transaction commits (or the context is **flushed**), changed entities are detected and `UPDATE` statements are generated automatically. There is no `save()` call needed for changes to a managed entity.
* **Write-behind**: SQL is not executed at `persist` time but at **flush** (before a query that might be affected, and at commit).

The `EntityManager` is not thread-safe and short-lived: one per unit of work (typically one transaction or one web request), created from the thread-safe, expensive `EntityManagerFactory`.

## Code examples

### Persist, find, update and remove, with the SQL shown

```java title="The lifecycle of an entity" deps="hibernate"
import jakarta.persistence.Entity;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PersistenceConfiguration;
import jakarta.persistence.Table;
import java.util.UUID;

public class Main {
    @Entity(name = "Book")
    @Table(name = "books")
    static class Book {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String title;
        int pages;

        protected Book() {                       // required by JPA
        }

        Book(String title, int pages) {
            this.title = title;
            this.pages = pages;
        }
    }

    public static void main(String[] args) {
        PersistenceConfiguration configuration = new PersistenceConfiguration("demo")
                .managedClass(Book.class)
                .property("jakarta.persistence.jdbc.url", "jdbc:h2:mem:" + UUID.randomUUID())
                .property("hibernate.hbm2ddl.auto", "create")           // generate the schema (for demos and tests)
                .property("hibernate.show_sql", "true");

        try (EntityManagerFactory factory = configuration.createEntityManagerFactory()) {
            System.out.println("--- persist");
            factory.runInTransaction(em -> {
                Book book = new Book("Effective Java", 412);
                em.persist(book);
                System.out.println("id after persist: " + book.id);
            });

            System.out.println("--- update");
            factory.runInTransaction(em -> {
                Book book = em.find(Book.class, 1L);
                book.pages = 416;                                       // no save() call
            });

            System.out.println("--- remove");
            factory.runInTransaction(em -> {
                Book book = em.find(Book.class, 1L);
                em.remove(book);
            });

            System.out.println("--- find after remove");
            factory.runInTransaction(em -> System.out.println(em.find(Book.class, 1L)));
        }
    }
}
```
```output
Hibernate: drop table if exists books cascade
Hibernate: create table books (pages integer not null, id bigint generated by default as identity, title varchar(255), primary key (id))
--- persist
Hibernate: insert into books (pages,title,id) values (?,?,default)
id after persist: 1
--- update
Hibernate: select b1_0.id,b1_0.pages,b1_0.title from books b1_0 where b1_0.id=?
Hibernate: update books set pages=?,title=? where id=?
--- remove
Hibernate: select b1_0.id,b1_0.pages,b1_0.title from books b1_0 where b1_0.id=?
Hibernate: delete from books where id=?
--- find after remove
Hibernate: select b1_0.id,b1_0.pages,b1_0.title from books b1_0 where b1_0.id=?
null
```
> persist makes the object managed and, because the id is generated by an identity column, executes the INSERT at once to get the id. The update is the surprise: the code only changes a field of a managed entity, and Hibernate notices at commit that it differs from the loaded snapshot and issues the UPDATE; the whole update statement lists all columns by default. runInTransaction (JPA 3.2) opens an EntityManager, runs the lambda in a transaction, commits or rolls back, and closes it. hbm2ddl.auto=create builds the schema from the entities for demos; real systems use migrations (Flyway or Liquibase).

### Identity, dirty checking and detached objects

```java title="Persistence context in action" deps="hibernate"
import jakarta.persistence.Entity;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PersistenceConfiguration;
import java.util.UUID;

public class Main {
    @Entity(name = "Customer")
    static class Customer {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String name;

        protected Customer() {
        }

        Customer(String name) {
            this.name = name;
        }
    }

    public static void main(String[] args) {
        PersistenceConfiguration configuration = new PersistenceConfiguration("demo")
                .managedClass(Customer.class)
                .property("jakarta.persistence.jdbc.url", "jdbc:h2:mem:" + UUID.randomUUID())
                .property("hibernate.hbm2ddl.auto", "create");

        try (EntityManagerFactory factory = configuration.createEntityManagerFactory()) {
            factory.runInTransaction(em -> em.persist(new Customer("Ann")));

            // 1. Inside one persistence context, find returns the very same object
            factory.runInTransaction(em -> {
                Customer a = em.find(Customer.class, 1L);
                Customer b = em.find(Customer.class, 1L);
                System.out.println("same instance in one context: " + (a == b));
            });

            // 2. Different contexts give different objects with equal data
            Customer first;
            try (EntityManager em = factory.createEntityManager()) {
                first = em.find(Customer.class, 1L);
            }
            Customer second;
            try (EntityManager em = factory.createEntityManager()) {
                second = em.find(Customer.class, 1L);
            }
            System.out.println("same instance across contexts: " + (first == second));

            // 3. A detached object is no longer tracked: changes are lost until merged
            first.name = "Anna";
            factory.runInTransaction(em -> System.out.println("database after detached change: " + em.find(Customer.class, 1L).name));

            factory.runInTransaction(em -> {
                Customer managed = em.merge(first);                    // copies the state onto a managed instance
                System.out.println("merge returns another instance: " + (managed != first));
            });
            factory.runInTransaction(em -> System.out.println("database after merge: " + em.find(Customer.class, 1L).name));

            // 4. Managed entities are tracked; a rollback discards the changes
            try {
                factory.runInTransaction(em -> {
                    em.find(Customer.class, 1L).name = "Changed then rolled back";
                    throw new IllegalStateException("something went wrong");
                });
            } catch (IllegalStateException e) {
                System.out.println("failed: " + e.getMessage());
            }
            factory.runInTransaction(em -> System.out.println("database after rollback: " + em.find(Customer.class, 1L).name));
        }
    }
}
```
```output
same instance in one context: true
same instance across contexts: false
database after detached change: Ann
merge returns another instance: true
database after merge: Anna
failed: something went wrong
database after rollback: Anna
```
> The persistence context is an identity map: one row, one object, per context, which is what makes dirty checking and cycles in the object graph possible. Once the context is closed, the objects are detached and Hibernate no longer watches them. merge copies a detached object's state onto a managed instance (it returns that managed one, not the object you passed). An exception inside the transaction rolls it back and nothing reaches the database.

### Relationships, lazy loading and the N+1 problem

```java title="One-to-many and the N+1 problem" deps="hibernate"
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PersistenceConfiguration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.hibernate.SessionFactory;

public class Main {
    @Entity(name = "Author")
    static class Author {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String name;

        @OneToMany(mappedBy = "author", cascade = CascadeType.ALL)      // lazy by default
        List<Book> books = new ArrayList<>();

        protected Author() {
        }

        Author(String name) {
            this.name = name;
        }

        void add(Book book) {
            books.add(book);
            book.author = this;                                         // keep both sides in sync
        }
    }

    @Entity(name = "Book")
    static class Book {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String title;

        @ManyToOne(fetch = FetchType.LAZY)                              // the owning side holds the foreign key
        Author author;

        protected Book() {
        }

        Book(String title) {
            this.title = title;
        }
    }

    public static void main(String[] args) {
        PersistenceConfiguration configuration = new PersistenceConfiguration("demo")
                .managedClass(Author.class)
                .managedClass(Book.class)
                .property("jakarta.persistence.jdbc.url", "jdbc:h2:mem:" + UUID.randomUUID())
                .property("hibernate.hbm2ddl.auto", "create")
                .property("hibernate.generate_statistics", "true");

        try (EntityManagerFactory factory = configuration.createEntityManagerFactory()) {
            SessionFactory sessionFactory = factory.unwrap(SessionFactory.class);

            factory.runInTransaction(em -> {
                for (String name : List.of("Ann", "Bob", "Cy")) {
                    Author author = new Author(name);
                    author.add(new Book(name + " 1"));
                    author.add(new Book(name + " 2"));
                    em.persist(author);                                 // cascades to the books
                }
            });

            // Naive: one query for the authors, then one more per author to load the books
            sessionFactory.getStatistics().clear();
            factory.runInTransaction(em -> {
                int books = 0;
                for (Author author : em.createQuery("select a from Author a", Author.class).getResultList()) {
                    books += author.books.size();                       // triggers a lazy load
                }
                System.out.println("naive: " + books + " books, "
                        + sessionFactory.getStatistics().getPrepareStatementCount() + " statements");
            });

            // Fixed: load the association in the same query with a join
            sessionFactory.getStatistics().clear();
            factory.runInTransaction(em -> {
                int books = 0;
                List<Author> authors = em.createQuery("select distinct a from Author a join fetch a.books", Author.class).getResultList();
                for (Author author : authors) {
                    books += author.books.size();
                }
                System.out.println("join fetch: " + books + " books, "
                        + sessionFactory.getStatistics().getPrepareStatementCount() + " statement");
            });
        }
    }
}
```
```output
naive: 6 books, 4 statements
join fetch: 6 books, 1 statement
```
> Collections are loaded lazily by default: the books field is a special collection that fetches its rows the first time it is touched. Looping over N authors and touching each one's books gives 1 query for the authors plus N for the books, the N+1 problem; here 1 + 3 = 4, with 10,000 authors it is 10,001 round trips. A join fetch loads authors and books together in one SQL join. Other cures are an entity graph, batch fetching (hibernate.default_batch_fetch_size) and DTO projections that select only the needed columns. Statistics make such problems visible in tests, and many teams assert a maximum number of statements.

### JPQL queries

```java title="Queries over entities" deps="hibernate"
import jakarta.persistence.Entity;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PersistenceConfiguration;
import java.util.List;
import java.util.UUID;

public class Main {
    @Entity(name = "Employee")
    static class Employee {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String name;
        String department;
        int salary;

        protected Employee() {
        }

        Employee(String name, String department, int salary) {
            this.name = name;
            this.department = department;
            this.salary = salary;
        }
    }

    record DepartmentTotal(String department, long headcount, long payroll) {
    }

    public static void main(String[] args) {
        PersistenceConfiguration configuration = new PersistenceConfiguration("demo")
                .managedClass(Employee.class)
                .property("jakarta.persistence.jdbc.url", "jdbc:h2:mem:" + UUID.randomUUID())
                .property("hibernate.hbm2ddl.auto", "create");

        try (EntityManagerFactory factory = configuration.createEntityManagerFactory()) {
            factory.runInTransaction(em -> {
                em.persist(new Employee("Ann", "dev", 5000));
                em.persist(new Employee("Bob", "dev", 4000));
                em.persist(new Employee("Cy", "ops", 3500));
                em.persist(new Employee("Di", "ops", 4500));
                em.persist(new Employee("Ed", "hr", 3000));
            });

            factory.runInTransaction(em -> {
                // Named parameters: the same protection against injection as bind parameters in JDBC
                List<Employee> rich = em.createQuery(
                        "select e from Employee e where e.salary >= :min order by e.salary desc", Employee.class)
                        .setParameter("min", 4500)
                        .getResultList();
                rich.forEach(e -> System.out.println(e.name + " " + e.salary));

                // Projection into a record with a constructor expression, plus aggregation
                List<DepartmentTotal> totals = em.createQuery("""
                        select new Main$DepartmentTotal(e.department, count(e), sum(e.salary))
                        from Employee e group by e.department order by e.department""", DepartmentTotal.class)
                        .getResultList();
                totals.forEach(System.out::println);

                // Paging
                List<String> page = em.createQuery("select e.name from Employee e order by e.name", String.class)
                        .setFirstResult(1)
                        .setMaxResults(2)
                        .getResultList();
                System.out.println("page: " + page);

                // A single value
                Double average = em.createQuery("select avg(e.salary) from Employee e", Double.class).getSingleResult();
                System.out.println("average: " + average);
            });
        }
    }
}
```
```output
Ann 5000
Di 4500
DepartmentTotal[department=dev, headcount=2, payroll=9000]
DepartmentTotal[department=hr, headcount=1, payroll=3000]
DepartmentTotal[department=ops, headcount=2, payroll=8000]
page: [Bob, Cy]
average: 4000.0
```
> JPQL (and Hibernate's HQL) queries entities and their fields, not tables and columns: from Employee e where e.salary ... The query is translated to SQL for the database's dialect. The constructor expression builds a record per row, which is the efficient way to return a few columns instead of whole entities, and getSingleResult throws if there is no or more than one result. For dynamic queries there is the Criteria API, and for database-specific SQL, native queries (createNativeQuery).

### Lazy loading outside a transaction

```java title="LazyInitializationException" deps="hibernate"
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PersistenceConfiguration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.hibernate.LazyInitializationException;

public class Main {
    @Entity(name = "Team")
    static class Team {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String name;

        @OneToMany(cascade = CascadeType.ALL)
        @jakarta.persistence.JoinColumn(name = "team_id")
        List<Member> members = new ArrayList<>();

        protected Team() {
        }

        Team(String name) {
            this.name = name;
        }
    }

    @Entity(name = "Member")
    static class Member {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String name;

        protected Member() {
        }

        Member(String name) {
            this.name = name;
        }
    }

    public static void main(String[] args) {
        PersistenceConfiguration configuration = new PersistenceConfiguration("demo")
                .managedClass(Team.class)
                .managedClass(Member.class)
                .property("jakarta.persistence.jdbc.url", "jdbc:h2:mem:" + UUID.randomUUID())
                .property("hibernate.hbm2ddl.auto", "create");

        try (EntityManagerFactory factory = configuration.createEntityManagerFactory()) {
            factory.runInTransaction(em -> {
                Team team = new Team("Platform");
                team.members.add(new Member("Ann"));
                team.members.add(new Member("Bob"));
                em.persist(team);
            });

            Team detached;
            try (EntityManager em = factory.createEntityManager()) {
                detached = em.find(Team.class, 1L);
                System.out.println("inside the context: " + detached.members.size() + " members");
            }

            Team loadedLater;
            try (EntityManager em = factory.createEntityManager()) {
                loadedLater = em.find(Team.class, 1L);
            }
            try {
                System.out.println(loadedLater.members.size());          // the context is closed
            } catch (LazyInitializationException e) {
                System.out.println("outside the context: " + e.getClass().getSimpleName());
            }

            System.out.println("the plain field is fine: " + loadedLater.name);
        }
    }
}
```
```output
inside the context: 2 members
outside the context: LazyInitializationException
the plain field is fine: Platform
```
> A lazy association is a placeholder that needs an open persistence context to fetch its data. After the EntityManager is closed, touching it throws LazyInitializationException, one of the most common JPA errors, usually seen when a web layer reads data that the service layer left unloaded. The cures are to load what the use case needs inside the transaction (join fetch, entity graph, or a DTO projection), not to switch everything to EAGER and not to keep the session open for the whole request ("open session in view", which Spring Boot enables by default and many teams switch off).

## Mapping reference

| Need | Annotation or approach |
|---|---|
| table and column names | `@Table(name = ...)`, `@Column(name = ..., length = ..., nullable = false, unique = true)` |
| primary key | `@Id`; generation `IDENTITY` (database auto-increment), `SEQUENCE` (preferred with PostgreSQL and Oracle; allows batching), `UUID` |
| enum | `@Enumerated(EnumType.STRING)` |
| dates | `LocalDate`, `LocalDateTime`, `Instant` are supported directly |
| value object | `@Embeddable` class with `@Embedded` field |
| many-to-one | `@ManyToOne(fetch = LAZY)` with `@JoinColumn(name = "author_id")` on the owning side |
| one-to-many | `@OneToMany(mappedBy = "author")` on the inverse side |
| many-to-many | `@ManyToMany` with `@JoinTable` (often better modelled as an entity for the link table) |
| inheritance | `@Inheritance` strategies `SINGLE_TABLE`, `JOINED`, `TABLE_PER_CLASS` |
| optimistic locking | `@Version` field, incremented on each update; a concurrent update throws `OptimisticLockException` |
| schema changes | migrations with Flyway or Liquibase, not `hbm2ddl.auto=update` |

## Common mistakes and gotchas

**The N+1 query problem.** Touching a lazy association in a loop. Look at the SQL log or Hibernate statistics, and use `join fetch`, entity graphs or batching.

**`FetchType.EAGER` everywhere "to fix" lazy errors.** It loads graphs you do not need, on every query, and can still produce N+1. Default `@ManyToOne` is eager, so set `LAZY` explicitly; keep collections lazy.

**`LazyInitializationException`.** Touching a lazy association after the context closed. Fetch what the use case needs inside the transaction, return DTOs from the service layer.

**Not keeping both sides of a bidirectional relationship in sync.** Only the owning side (`@ManyToOne`, the side with the foreign key) is written to the database; add helper methods like `author.add(book)`.

**Wrong or missing `equals`/`hashCode`.** Do not use all fields (or generated ids that are `null` before persist) carelessly; a stable business key or a carefully written id-based implementation is needed, especially for entities in a `Set`.

**Entities as API/JSON responses or in `toString`.** Serialising an entity with a bidirectional association recurses forever and triggers lazy loads; use DTOs (records are ideal).

**`CascadeType.ALL` and `REMOVE` on `@ManyToMany`** or on a reference to a shared entity: deleting one parent deletes data other rows still need.

**`@Enumerated(ORDINAL)` (the default!).** Reordering the enum corrupts existing data. Use `STRING`.

**Using `hbm2ddl.auto=update` or `create` in production.** Use migrations.

**Mixing up `merge` and `persist`**, or calling `save`-style methods on managed objects needlessly. Managed entities are saved at commit automatically.

**Reading a field of a lazy proxy directly.** `book.author.name` can be `null` when `author` is an uninitialised proxy, because field access bypasses the proxy; call a getter (the call is intercepted and loads the row). This is one reason JPA entities are usually written with getters.

**Final classes, missing no-arg constructors, records as entities.** The framework cannot proxy or instantiate them.

**Long transactions or loading huge tables into memory.** The persistence context keeps every entity it loads; page or stream large reads and `clear()` in batch jobs.

**Ignoring the generated SQL.** Turn on SQL logging in development; ORMs make bad queries easy to write.

## Under the hood

**Bootstrapping.** `createEntityManagerFactory` scans the managed classes' annotations (reflection), builds a **metamodel** of entities, columns and relationships, builds the SQL for each entity operation, creates the connection pool (here Hibernate's simple built-in pool, in real applications HikariCP) and optionally the schema. This is slow and done once; the factory is shared by all threads.

**Proxies and bytecode enhancement.** For a lazy `@ManyToOne`, Hibernate does not put the real `Author` into `book.author`, but an instance of a generated *subclass* (a proxy, built with ByteBuddy, see the [Mockito discussion](lesson:mocking-and-test-design) of the same technique) that loads the row on the first method call. That is why entities may not be `final`, and why `getClass()` on an entity can return the proxy class rather than your class, which breaks naive `equals`. Lazy collections are Hibernate's own `PersistentBag`/`PersistentSet` implementations of `List`/`Set`.

**Flush and dirty checking.** For each managed entity the persistence context keeps the **loaded state** (an array of the column values). At flush time it compares each entity's current values with that snapshot and creates action objects (`EntityUpdateAction`, `EntityInsertAction`, `EntityDeleteAction`, collection actions), orders them (all inserts, then updates, then deletes, parents before children) and executes them through JDBC, using batching when configured. Flush happens at commit, before a JPQL query touching affected tables (auto flush mode), or when you call `em.flush()`. The cost is proportional to the number of managed entities, another reason to keep contexts small.

**Identity generation and batching.** With `IDENTITY` the database creates the id, so Hibernate must execute each `INSERT` immediately and cannot batch inserts; with `SEQUENCE` Hibernate fetches ids from the database in blocks (`allocationSize`) and can batch the inserts (`hibernate.jdbc.batch_size`). This is why sequences are preferred for write-heavy PostgreSQL and Oracle systems.

**Transactions.** `runInTransaction` (or `@Transactional` in Spring) obtains a JDBC connection, turns autocommit off, runs the code, commits or rolls back and releases the connection to the pool, exactly the pattern of the previous lesson. The persistence context normally lives as long as the transaction.

**Caches.** The first-level cache is the persistence context (always on). An optional **second-level cache** shares entity data between contexts and needs a cache provider and careful invalidation; a **query cache** caches query results. Most applications do well without them.

## Best practices

* Keep **associations lazy**; fetch exactly what each use case needs with `join fetch`, entity graphs or **DTO projections** (records), and watch the SQL log for N+1.
* Use **`@Enumerated(STRING)`**, explicit `@Table`/`@Column` names, `@Version` for concurrent updates, and `SEQUENCE` ids where inserts must be fast.
* Keep **transactions short** and at the service layer; do not hold a persistence context across user think time.
* Never expose entities directly in APIs; map to DTOs. Keep entities small, with behaviour that protects their invariants.
* Maintain **both sides** of bidirectional associations with helper methods, and think about `equals`/`hashCode`.
* Manage the schema with **migrations**; test the persistence layer against a real database engine.
* Use **JPA for the domain model and writes**, and plain SQL, `jOOQ` or JDBC for reporting or bulk operations where an ORM is a poor fit.
* Learn the SQL the ORM generates; an ORM is not a replacement for knowing SQL and indexes.

## Practice

**Exercise 1.** What does this code print and which SQL statement(s) run at commit?

```java no-run
factory.runInTransaction(em -> {
    Book book = em.find(Book.class, 1L);
    book.setTitle("New title");
    book.setTitle("Another title");
});
```

:::solution
Nothing is printed. At commit Hibernate compares the managed `book` with its snapshot, finds the title changed, and executes **one** `UPDATE books SET ... title='Another title' ... WHERE id=1`; the intermediate title never reaches the database. A `SELECT` ran earlier for the `find`.
:::

**Exercise 2.** A REST controller returns a `Team` entity as JSON and fails with `LazyInitializationException` on `members`. List three ways to fix it and say which you prefer.

:::solution
(1) Fetch the members in the service transaction (`join fetch` or an entity graph); (2) make the service return a **DTO** (a record with the fields the endpoint needs) built inside the transaction; (3) keep the session open during view rendering (open-session-in-view). The preferred one is (2): it fixes the lazy loading, avoids serialising internal entity structure and recursion, and decouples the API from the schema. Changing the association to `EAGER` is the tempting but worst choice.
:::

**Exercise 3.** What is the difference between the owning side and the inverse side of a bidirectional `@OneToMany`/`@ManyToOne`, and what happens if you only add the book to `author.books` without setting `book.author`?

:::solution
The owning side is the one with the foreign key column (`@ManyToOne Book.author`); the inverse side has `mappedBy` and is ignored when writing. If you only add to the collection, the `author_id` column of the book is written as `null`, since the owning side was never set, so after reloading the author has no books. Always update both sides (helper method `author.add(book)`).
:::

**Exercise 4.** Write a JPA program with an `Employee` entity that stores 6 employees across 2 departments and prints, with one JPQL query, the department with the highest average salary.

:::hint
`select e.department from Employee e group by e.department order by avg(e.salary) desc` with `setMaxResults(1)`.
:::

:::solution
```java title="Highest average salary" deps="hibernate"
import jakarta.persistence.Entity;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PersistenceConfiguration;
import java.util.UUID;

public class Main {
    @Entity(name = "Employee")
    static class Employee {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String name;
        String department;
        int salary;

        protected Employee() {
        }

        Employee(String name, String department, int salary) {
            this.name = name;
            this.department = department;
            this.salary = salary;
        }
    }

    public static void main(String[] args) {
        PersistenceConfiguration configuration = new PersistenceConfiguration("demo")
                .managedClass(Employee.class)
                .property("jakarta.persistence.jdbc.url", "jdbc:h2:mem:" + UUID.randomUUID())
                .property("hibernate.hbm2ddl.auto", "create");

        try (EntityManagerFactory factory = configuration.createEntityManagerFactory()) {
            factory.runInTransaction(em -> {
                em.persist(new Employee("Ann", "dev", 5000));
                em.persist(new Employee("Bob", "dev", 4000));
                em.persist(new Employee("Cy", "dev", 4500));
                em.persist(new Employee("Di", "ops", 3500));
                em.persist(new Employee("Ed", "ops", 3000));
                em.persist(new Employee("Flo", "ops", 4000));
            });
            factory.runInTransaction(em -> {
                String best = em.createQuery(
                        "select e.department from Employee e group by e.department order by avg(e.salary) desc", String.class)
                        .setMaxResults(1)
                        .getSingleResult();
                System.out.println("best paid department: " + best);
            });
        }
    }
}
```
```output
best paid department: dev
```
The averages are 4500 for dev and 3500 for ops. The database does the grouping; the application never loads the six entities.
:::

**Mini-challenge: find the N+1.** Extend the relationships sample: add a third entity-level statistic by printing the statement count for `select b from Book b` followed by touching `b.author.name` for each of the 6 books, then rewrite the query with `join fetch b.author` and print both counts.

:::hint
Many-to-one is lazy here, so `b.author.name` loads each distinct author once per persistence context: with 3 authors the naive version needs 1 + 3 statements, and the join fetch version 1.
:::

:::solution
```java title="N+1 on a many-to-one" deps="hibernate"
import jakarta.persistence.Entity;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PersistenceConfiguration;
import java.util.List;
import java.util.UUID;
import org.hibernate.SessionFactory;

public class Main {
    @Entity(name = "Author")
    static class Author {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String name;

        protected Author() {
        }

        Author(String name) {
            this.name = name;
        }

        String getName() {
            return name;
        }
    }

    @Entity(name = "Book")
    static class Book {
        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        Long id;
        String title;

        @ManyToOne(fetch = FetchType.LAZY)
        Author author;

        protected Book() {
        }

        Book(String title, Author author) {
            this.title = title;
            this.author = author;
        }
    }

    static int count(EntityManagerFactory factory, SessionFactory sf, String jpql) {
        sf.getStatistics().clear();
        factory.runInTransaction(em -> {
            for (Book book : em.createQuery(jpql, Book.class).getResultList()) {
                book.author.getName();                                  // a method call on the proxy loads the author
            }
        });
        return (int) sf.getStatistics().getPrepareStatementCount();
    }

    public static void main(String[] args) {
        PersistenceConfiguration configuration = new PersistenceConfiguration("demo")
                .managedClass(Author.class)
                .managedClass(Book.class)
                .property("jakarta.persistence.jdbc.url", "jdbc:h2:mem:" + UUID.randomUUID())
                .property("hibernate.hbm2ddl.auto", "create")
                .property("hibernate.generate_statistics", "true");

        try (EntityManagerFactory factory = configuration.createEntityManagerFactory()) {
            SessionFactory sf = factory.unwrap(SessionFactory.class);
            factory.runInTransaction(em -> {
                for (String name : List.of("Ann", "Bob", "Cy")) {
                    Author author = new Author(name);
                    em.persist(author);
                    em.persist(new Book(name + " 1", author));
                    em.persist(new Book(name + " 2", author));
                }
            });

            System.out.println("naive:      " + count(factory, sf, "select b from Book b"));
            System.out.println("join fetch: " + count(factory, sf, "select b from Book b join fetch b.author"));
        }
    }
}
```
```output
naive:      4
join fetch: 1
```
Six books but only three distinct authors: Hibernate loads each author once per persistence context, so the count is 1 + 3. With thousands of distinct authors the difference becomes thousands of statements.
:::

## Quick quiz

**1.** What is the difference between JPA and Hibernate?

:::answer
JPA is the specification (annotations, `EntityManager`, JPQL); Hibernate is the most widely used implementation of it, with additional features of its own.
:::

**2.** Why does changing a field of a managed entity update the database without calling save?

:::answer
Because of dirty checking: the persistence context keeps a snapshot of each managed entity's loaded state and, at flush/commit, issues an `UPDATE` for every entity whose current state differs.
:::

**3.** What is the N+1 problem and how do you fix it?

:::answer
One query loads N parents and then each lazy association access triggers another query (N more). Fix it with `join fetch`, entity graphs, batch fetching or a DTO projection.
:::

**4.** What causes `LazyInitializationException`?

:::answer
Accessing a lazily loaded association or proxy after the `EntityManager`/session that loaded the entity was closed. Load the data inside the transaction or return DTOs.
:::

**5.** Why must JPA entities have a no-argument constructor and not be final?

:::answer
Hibernate instantiates entities reflectively and creates subclass proxies for lazy loading; a final class cannot be subclassed and a missing no-arg constructor cannot be called.
:::

## Interview corner

* What is JPA? How does it differ from Hibernate and from JDBC? (Very common.)
* Explain the entity lifecycle and the persistence context. (Very common.) *Transient, managed, detached, removed; first-level cache; dirty checking.*
* What are lazy and eager loading? What is the default for each association type? (Very common.) *`@ManyToOne`/`@OneToOne` eager, collections lazy.*
* What is the N+1 problem? (Extremely common.)
* `persist` versus `merge` versus `save`? `get` versus `getReference`? *New versus detached; immediate load versus proxy.*
* What does `@Transactional` do and what are its pitfalls? *Proxy-based, self-invocation, propagation, rollback rules (next lessons).*
* Optimistic versus pessimistic locking? (Common.) *`@Version`; `LockModeType.PESSIMISTIC_WRITE`.*
* What are the entity inheritance mapping strategies? *Single table, joined, table per class.*
* How do you avoid exposing entities from the API? *DTOs, records, mappers.*
* How do you manage schema changes? *Flyway/Liquibase.*

## Summary

* **JPA** is the standard ORM API (`jakarta.persistence`); **Hibernate** implements it and generates the SQL and the JDBC code.
* An **entity** is a non-final class with a no-arg constructor, an `@Id` and mapped fields; relationships are mapped with `@ManyToOne`, `@OneToMany(mappedBy)` and friends, and only the owning side is written.
* The **persistence context** is an identity map and first-level cache; managed entities are **dirty-checked** and written at flush/commit; detached ones are not tracked.
* Associations are **lazy**; touching them outside the context throws `LazyInitializationException`, and touching them in a loop causes **N+1** queries. Fetch what you need with `join fetch`, entity graphs or DTO projections.
* Use **JPQL** with named parameters, `@Enumerated(STRING)`, `@Version`, migrations, DTOs at the API boundary, and look at the generated SQL.

Next: [Spring Core and Dependency Injection](lesson:spring-core-and-dependency-injection).

## References

* [Jakarta Persistence 3.2 specification and API](https://jakarta.ee/specifications/persistence/3.2/)
* [Hibernate ORM 7 documentation (User Guide)](https://docs.jboss.org/hibernate/orm/7.0/userguide/html_single/Hibernate_User_Guide.html)
* Vlad Mihalcea, [High-Performance Java Persistence](https://vladmihalcea.com/books/high-performance-java-persistence/) (book) and his blog on fetching strategies
* Christian Bauer, Gavin King, Gary Gregory, *Java Persistence with Hibernate* (book)
