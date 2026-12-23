---
title: JDBC and Relational Databases
description: Talk to a relational database from Java with JDBC, queries, PreparedStatement and SQL injection, transactions, batches, generated keys, DataSource and connection pools, and a clean repository layer.
difficulty: INTERMEDIATE
estimatedTime: 100
order: 55
---

## Why this matters

Most business applications keep their data in a relational database (PostgreSQL, MySQL, Oracle, SQL Server), and every Java framework that touches one (Hibernate, Spring Data, jOOQ, MyBatis) is built on **JDBC**, the standard Java API for SQL databases. Understanding JDBC lets you read what those frameworks do, debug slow or wrong queries, and write the small data-access code that does not need a framework. It is also where the most famous security bug of all, **SQL injection**, lives, and where **transactions** decide whether money disappears during a failed transfer. Interviewers ask about `PreparedStatement`, transactions and connection pools in nearly every backend interview.

## Prerequisites

* [Exceptions](lesson:exceptions): JDBC reports errors with checked `SQLException`s, and resources must be closed.
* [Records](lesson:records) and [Optional](lesson:optional): used in the repository classes.
* [Dates and Times](lesson:dates-and-times): mapping SQL dates to `java.time`.
* [Build Tools - Maven and Gradle](lesson:build-tools-maven-and-gradle): the JDBC driver is a dependency.
* Basic SQL: `CREATE TABLE`, `INSERT`, `SELECT ... WHERE`, `UPDATE`, `DELETE`. If you have never written SQL, the first section below is enough to follow the examples.

## Concept: SQL in two minutes

A relational database stores **tables** of rows and columns. Each row is identified by a **primary key**, and tables refer to each other through **foreign keys**.

```text
CREATE TABLE customer (id BIGINT PRIMARY KEY, name VARCHAR(50) NOT NULL);
INSERT INTO customer (id, name) VALUES (1, 'Ann');
SELECT id, name FROM customer WHERE name LIKE 'A%' ORDER BY name;
UPDATE customer SET name = 'Anna' WHERE id = 1;
DELETE FROM customer WHERE id = 1;
SELECT c.name, o.total FROM customer c JOIN orders o ON o.customer_id = c.id;   -- combine tables
```

Databases are **ACID**: a **transaction** groups statements so that they are **A**tomic (all or nothing), **C**onsistent (constraints hold), **I**solated (concurrent transactions do not see each other's half-done work) and **D**urable (committed data survives a crash).

## Concept: What JDBC is

**JDBC** (Java Database Connectivity, package `java.sql`) is a set of **interfaces**: `Connection`, `Statement`, `PreparedStatement`, `ResultSet`. Each database vendor ships a **driver**, a jar with implementations of these interfaces, so your code is written against `java.sql` and works with any database by switching the driver and the connection **URL** (`jdbc:postgresql://host:5432/shop`, `jdbc:mysql://...`, `jdbc:h2:mem:test`). The driver is found through the `ServiceLoader` mechanism (see [Modules and JPMS](lesson:modules-and-jpms)); since JDBC 4 you no longer call `Class.forName`.

The flow is always the same: **get a Connection**, **create a statement**, **execute** it, **read the ResultSet** (for queries) or the update count, and **close everything**, which is what try-with-resources is for.

The samples use **H2**, a pure-Java database that runs in the same JVM (`jdbc:h2:mem:...` keeps the data in memory), so no installation is needed; the JDBC code is identical for a server database.

## Code examples

### Connect, insert and query

```java title="The JDBC basics" deps="h2"
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public class Main {
    public static void main(String[] args) throws SQLException {
        try (Connection connection = DriverManager.getConnection("jdbc:h2:mem:shop")) {
            try (Statement statement = connection.createStatement()) {
                statement.execute("""
                        CREATE TABLE product (
                            id    BIGINT AUTO_INCREMENT PRIMARY KEY,
                            name  VARCHAR(50) NOT NULL,
                            price DECIMAL(10, 2) NOT NULL,
                            stock INT NOT NULL
                        )""");
            }

            String insert = "INSERT INTO product (name, price, stock) VALUES (?, ?, ?)";
            try (PreparedStatement ps = connection.prepareStatement(insert)) {
                ps.setString(1, "Pen");
                ps.setBigDecimal(2, new java.math.BigDecimal("1.50"));
                ps.setInt(3, 100);
                int rows = ps.executeUpdate();
                System.out.println("inserted rows: " + rows);

                ps.setString(1, "Notebook");                       // reuse with new values
                ps.setBigDecimal(2, new java.math.BigDecimal("4.20"));
                ps.setInt(3, 0);
                ps.executeUpdate();
            }

            String query = "SELECT id, name, price, stock FROM product WHERE price > ? ORDER BY id";
            try (PreparedStatement ps = connection.prepareStatement(query)) {
                ps.setBigDecimal(1, new java.math.BigDecimal("1.00"));
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {                            // cursor starts before the first row
                        long id = rs.getLong("id");
                        String name = rs.getString("name");
                        java.math.BigDecimal price = rs.getBigDecimal("price");
                        int stock = rs.getInt("stock");
                        System.out.println(id + " " + name + " " + price + " stock=" + stock);
                    }
                }
            }
        }
    }
}
```
```output
inserted rows: 1
1 Pen 1.50 stock=100
2 Notebook 4.20 stock=0
```
> The connection, statement and result set are closed by try-with-resources, in reverse order; leaking them exhausts the database's connections. The question marks are bind parameters, set by position starting at 1. Money is DECIMAL and BigDecimal, never double. A ResultSet is a cursor: next() moves to the next row and returns false at the end, and the columns are read by name or by index starting at 1.

### SQL injection and why PreparedStatement matters

```java title="Concatenation versus bind parameters" deps="h2"
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public class Main {
    static int countUnsafe(Connection c, String name) throws SQLException {
        String sql = "SELECT COUNT(*) FROM account WHERE owner = '" + name + "'";     // never do this
        try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery(sql)) {
            rs.next();
            return rs.getInt(1);
        }
    }

    static int countSafe(Connection c, String name) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM account WHERE owner = ?")) {
            ps.setString(1, name);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt(1);
            }
        }
    }

    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:h2:mem:bank")) {
            try (Statement st = c.createStatement()) {
                st.execute("CREATE TABLE account (owner VARCHAR(30), balance INT)");
                st.execute("INSERT INTO account VALUES ('ann', 100), ('bob', 50), ('cy', 75)");
            }

            String attack = "x' OR '1'='1";                      // typed by a malicious user into a text field

            System.out.println("unsafe, normal input: " + countUnsafe(c, "ann"));
            System.out.println("unsafe, attack input: " + countUnsafe(c, attack) + " rows leaked");
            System.out.println("safe, normal input:   " + countSafe(c, "ann"));
            System.out.println("safe, attack input:   " + countSafe(c, attack));
        }
    }
}
```
```output
unsafe, normal input: 1
unsafe, attack input: 3 rows leaked
safe, normal input:   1
safe, attack input:   0
```
> With string concatenation the user's text becomes part of the SQL: the quote ends the string literal and OR '1'='1' makes the condition true for every row, so the query returns everything. Real attacks append DROP TABLE or read other tables. A PreparedStatement sends the SQL with placeholders and the values separately, so the input is always treated as data, whatever characters it contains. Bind parameters work for values, not for table or column names or ORDER BY; for those, validate against a fixed list.

### Transactions: all or nothing

```java title="A money transfer with commit and rollback" deps="h2"
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public class Main {
    static void transfer(Connection c, String from, String to, int amount) throws SQLException {
        c.setAutoCommit(false);                                 // start a transaction
        try {
            update(c, "UPDATE account SET balance = balance - ? WHERE owner = ?", amount, from);
            if (balanceOf(c, from) < 0) {
                throw new IllegalStateException("insufficient funds for " + from);
            }
            update(c, "UPDATE account SET balance = balance + ? WHERE owner = ?", amount, to);
            c.commit();                                         // make both updates permanent
        } catch (Exception e) {
            c.rollback();                                       // undo everything since the start
            throw e;
        } finally {
            c.setAutoCommit(true);
        }
    }

    static void update(Connection c, String sql, int amount, String owner) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setInt(1, amount);
            ps.setString(2, owner);
            ps.executeUpdate();
        }
    }

    static int balanceOf(Connection c, String owner) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("SELECT balance FROM account WHERE owner = ?")) {
            ps.setString(1, owner);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt(1);
            }
        }
    }

    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:h2:mem:tx")) {
            try (Statement st = c.createStatement()) {
                st.execute("CREATE TABLE account (owner VARCHAR(30) PRIMARY KEY, balance INT NOT NULL)");
                st.execute("INSERT INTO account VALUES ('ann', 100), ('bob', 50)");
            }

            transfer(c, "ann", "bob", 30);
            System.out.println("after transfer 1: ann=" + balanceOf(c, "ann") + " bob=" + balanceOf(c, "bob"));

            try {
                transfer(c, "ann", "bob", 500);                  // fails after the debit has been executed
            } catch (IllegalStateException e) {
                System.out.println("transfer 2 failed: " + e.getMessage());
            }
            System.out.println("after transfer 2: ann=" + balanceOf(c, "ann") + " bob=" + balanceOf(c, "bob"));
        }
    }
}
```
```output
after transfer 1: ann=70 bob=80
transfer 2 failed: insufficient funds for ann
after transfer 2: ann=70 bob=80
```
> Both updates of a transfer belong together: with autocommit off, nothing is permanent until commit(). In the second transfer the debit was already executed when the check failed, but rollback() undid it, so the balances are unchanged. Without a transaction, a crash or an exception between the two UPDATE statements would make money vanish. In frameworks this try/commit/rollback pattern is hidden behind @Transactional (see the Spring lessons).

### Batches and generated keys

```java title="Batch insert and generated keys" deps="h2"
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Arrays;
import java.util.List;

public class Main {
    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:h2:mem:batch")) {
            try (Statement st = c.createStatement()) {
                st.execute("CREATE TABLE tag (id BIGINT AUTO_INCREMENT PRIMARY KEY, label VARCHAR(30) NOT NULL UNIQUE)");
            }

            // The database makes up the id: ask for it back
            try (PreparedStatement ps = c.prepareStatement("INSERT INTO tag (label) VALUES (?)", Statement.RETURN_GENERATED_KEYS)) {
                ps.setString(1, "java");
                ps.executeUpdate();
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    keys.next();
                    System.out.println("generated id: " + keys.getLong(1));
                }
            }

            // Many rows in one round trip
            List<String> labels = List.of("sql", "jdbc", "spring", "jpa");
            c.setAutoCommit(false);
            try (PreparedStatement ps = c.prepareStatement("INSERT INTO tag (label) VALUES (?)")) {
                for (String label : labels) {
                    ps.setString(1, label);
                    ps.addBatch();
                }
                int[] counts = ps.executeBatch();
                System.out.println("batch results: " + Arrays.toString(counts));
            }
            c.commit();

            // A constraint violation is reported as an SQLException with a standard SQLState
            try (PreparedStatement ps = c.prepareStatement("INSERT INTO tag (label) VALUES (?)")) {
                ps.setString(1, "java");
                ps.executeUpdate();
            } catch (SQLException e) {
                System.out.println("duplicate rejected, SQLState " + e.getSQLState());
            }

            try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM tag")) {
                rs.next();
                System.out.println("tags in table: " + rs.getInt(1));
            }
        }
    }
}
```
```output
generated id: 1
batch results: [1, 1, 1, 1]
duplicate rejected, SQLState 23505
tags in table: 5
```
> A batch sends many statements in one network round trip, which is often an order of magnitude faster than executing them one by one against a remote database. RETURN_GENERATED_KEYS retrieves auto-increment ids. Constraint violations surface as SQLException; the five-character SQLState is standardised (23505 means a unique constraint violation) and portable, while the vendor error code is not.

### A small repository: records, Optional and a DataSource

```java title="Repository layer over JDBC" deps="h2"
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import javax.sql.DataSource;
import org.h2.jdbcx.JdbcDataSource;

public class Main {
    record Book(long id, String title, int year) {
    }

    static class BookRepository {
        private final DataSource dataSource;

        BookRepository(DataSource dataSource) {
            this.dataSource = dataSource;
        }

        Book save(String title, int year) {
            String sql = "INSERT INTO book (title, published) VALUES (?, ?)";
            try (Connection c = dataSource.getConnection();
                 PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
                ps.setString(1, title);
                ps.setInt(2, year);
                ps.executeUpdate();
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    keys.next();
                    return new Book(keys.getLong(1), title, year);
                }
            } catch (SQLException e) {
                throw new IllegalStateException("could not save " + title, e);
            }
        }

        Optional<Book> findById(long id) {
            try (Connection c = dataSource.getConnection();
                 PreparedStatement ps = c.prepareStatement("SELECT id, title, published FROM book WHERE id = ?")) {
                ps.setLong(1, id);
                try (ResultSet rs = ps.executeQuery()) {
                    return rs.next() ? Optional.of(map(rs)) : Optional.empty();
                }
            } catch (SQLException e) {
                throw new IllegalStateException(e);
            }
        }

        List<Book> findPublishedAfter(int year) {
            try (Connection c = dataSource.getConnection();
                 PreparedStatement ps = c.prepareStatement("SELECT id, title, published FROM book WHERE published > ? ORDER BY published")) {
                ps.setInt(1, year);
                try (ResultSet rs = ps.executeQuery()) {
                    List<Book> books = new ArrayList<>();
                    while (rs.next()) {
                        books.add(map(rs));
                    }
                    return books;
                }
            } catch (SQLException e) {
                throw new IllegalStateException(e);
            }
        }

        private static Book map(ResultSet rs) throws SQLException {
            return new Book(rs.getLong("id"), rs.getString("title"), rs.getInt("published"));
        }
    }

    public static void main(String[] args) throws SQLException {
        JdbcDataSource dataSource = new JdbcDataSource();
        dataSource.setURL("jdbc:h2:mem:library;DB_CLOSE_DELAY=-1");     // keep the in-memory database between connections

        try (Connection c = dataSource.getConnection(); Statement st = c.createStatement()) {
            st.execute("CREATE TABLE book (id BIGINT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(80) NOT NULL, published INT NOT NULL)");
        }

        BookRepository repository = new BookRepository(dataSource);
        repository.save("Effective Java", 2018);
        Book clean = repository.save("Clean Code", 2008);
        repository.save("Java Concurrency in Practice", 2006);

        System.out.println(repository.findById(clean.id()));
        System.out.println(repository.findById(99));
        System.out.println(repository.findPublishedAfter(2007));
    }
}
```
```output
Optional[Book[id=2, title=Clean Code, year=2008]]
Optional.empty
[Book[id=2, title=Clean Code, year=2008], Book[id=1, title=Effective Java, year=2018]]
```
> The column is called published because YEAR is a reserved word in SQL (H2 rejects it unquoted), a typical surprise when column names come from domain terms. The rest of the application sees Book records and Optional, and never a ResultSet or an SQLException; the repository hides the SQL. It takes a DataSource, not a hard-coded URL, so the same class runs against a connection pool in production and an in-memory database in tests. Every method gets a connection, uses it and closes it; with a pool, closing simply returns the connection to the pool.

## Connection pools

Opening a connection to a database server takes milliseconds to hundreds of milliseconds (network, authentication, memory on the server), far too much to do for every request. A **connection pool** keeps a set of open connections and lends them out: `dataSource.getConnection()` returns a *proxy* from the pool, and `close()` on it returns the connection to the pool instead of closing it. **HikariCP** is the standard (and Spring Boot's default). Typical configuration:

```text
HikariConfig config = new HikariConfig();
config.setJdbcUrl("jdbc:postgresql://db.internal:5432/shop");
config.setUsername("shop_app");
config.setPassword(System.getenv("DB_PASSWORD"));      // from the environment, not from the source
config.setMaximumPoolSize(10);                         // not more than the database can handle
config.setConnectionTimeout(5_000);                    // fail fast when the pool is exhausted
DataSource dataSource = new HikariDataSource(config);
```

A bigger pool is not a faster pool: a database can only work on as many queries at once as it has CPU cores and disks, so pools of 10 to 20 connections serve most applications; more just queue inside the database.

## Common mistakes and gotchas

**String concatenation in SQL** (SQL injection). Always use `PreparedStatement` with bind parameters. This is the number one rule.

**Not closing resources.** A missing `close()` leaks connections until the pool is exhausted and the application hangs. Use try-with-resources for `Connection`, `Statement` and `ResultSet`.

**Using `double` for money.** Use `DECIMAL` and `BigDecimal` (or integer cents).

**Forgetting `next()`.** Reading a `ResultSet` before calling `next()` throws; calling `next()` once to read exactly one row but ignoring that the query can return none or several.

**`SELECT *` and column indexes.** Select the columns you need and read them by name, so adding a column does not break the code.

**Autocommit surprises.** By default each statement is its own transaction. Operations that belong together need `setAutoCommit(false)` and an explicit `commit()`; after an exception, `rollback()`.

**Leaving autocommit off on a pooled connection** or leaving a transaction open: the connection is returned to the pool in a bad state and holds locks. Reset in `finally`.

**Treating `NULL` as zero.** `rs.getInt(...)` returns 0 for SQL `NULL`; call `rs.wasNull()` or use `rs.getObject("col", Integer.class)` for nullable columns, and `ps.setNull(...)` to write them.

**The N+1 query problem.** One query for 100 orders, then a query per order for its lines: 101 round trips. Use a join or `WHERE id IN (...)`.

**Loading huge results into memory.** Use `WHERE`, pagination (`LIMIT`/`OFFSET` or keyset) and `setFetchSize` for streaming.

**Catching `SQLException` and ignoring it**, or logging only `getMessage()`. Keep the cause and the SQLState.

**Pool and timeouts left at defaults**, no query timeout (`setQueryTimeout`): one slow query can hold every connection.

**Using `java.util.Date` or `java.sql.Timestamp` in new code.** Use `java.time` types with `getObject(col, LocalDate.class)` and `setObject`.

**Credentials in source code or logs.** Read them from the environment or a secret store.

## Under the hood

**How the driver is found.** `DriverManager.getConnection(url)` asks every registered `java.sql.Driver` whether it accepts the URL. Drivers register themselves when loaded, and since JDBC 4 the JDK discovers them with the `ServiceLoader` from `META-INF/services/java.sql.Driver` files in the driver jar (the `java.sql` module `uses java.sql.Driver`, as shown in the modules lesson). The first driver that returns a connection wins, which is why the URL prefix (`jdbc:h2:`, `jdbc:postgresql:`) matters.

**What a Connection is.** A `Connection` wraps a network socket to the server (or, for H2 in memory, a session object in the same JVM) plus session state: the autocommit flag, the transaction isolation level, the current schema, prepared statements. That is why connections are expensive to create and must not be shared between threads without care: the transaction state belongs to the connection.

**What a PreparedStatement does.** The driver sends the SQL text with placeholders to the database, which **parses and plans** it once; later executions only send the parameter values. Besides blocking injection, this saves parse time for repeated statements, and many drivers and pools cache prepared statements. Parameters are transmitted in a typed binary or escaped form, never spliced into the SQL as text by your code.

**ResultSet cursors.** A `ResultSet` is a cursor over the results on the server (or in a driver buffer); `next()` fetches the next row, possibly requesting a block of rows (the fetch size) from the server. This is why a `ResultSet` must be consumed before its connection is closed or reused, and why a row-by-row loop over millions of rows can be memory-friendly while collecting them into a list is not.

**Transaction isolation.** The **isolation level** (`setTransactionIsolation`) controls what concurrent transactions see: *read uncommitted*, *read committed* (the default in PostgreSQL, Oracle, SQL Server), *repeatable read* (the MySQL InnoDB default) and *serializable*. Weaker levels permit anomalies such as **dirty reads**, **non-repeatable reads** and **phantom reads** in exchange for concurrency. Databases implement isolation with locks or with **MVCC** (multi-version concurrency control, where readers see a snapshot and do not block writers).

**The pool proxy.** A pooled `getConnection()` returns a wrapper object whose `close()` is intercepted: it resets autocommit and other state, marks the physical connection idle and hands it to the next caller. A **leak detector** can log a stack trace if a borrowed connection is not returned within some time.

## Best practices

* Use **`PreparedStatement`** for every query with variable input; never build SQL from user input.
* Use **try-with-resources** for connections, statements and result sets.
* Keep each **transaction short** and decide its boundaries in one place (the service layer); roll back on any failure.
* Put the SQL behind a **repository**/DAO that returns domain objects, and inject a `DataSource`.
* Use a **connection pool** (HikariCP) with a sensible maximum size and timeouts; never create connections per request.
* Map money with `DECIMAL`/`BigDecimal`, time with `java.time`, and handle `NULL` explicitly.
* Prefer **batches** and set-based SQL over loops of single statements; avoid N+1.
* Add **indexes** for columns you filter and join on, and look at `EXPLAIN` for slow queries.
* Manage the schema with **migrations** (Flyway or Liquibase), not manual scripts.
* Keep credentials out of the code; test the data layer against a real database engine (H2 in compatibility mode, or better, the same engine in a container).

## Practice

**Exercise 1.** What is wrong with this code, and how do you fix it?

```java no-run
String sql = "SELECT * FROM users WHERE email = '" + email + "' AND password = '" + password + "'";
ResultSet rs = connection.createStatement().executeQuery(sql);
```

:::solution
It builds SQL by concatenation, so it is vulnerable to SQL injection (an email of `' OR '1'='1' --` logs in anyone), it leaks the `Statement` and `ResultSet` because nothing is closed, and it compares a plain-text password. Fix: a `PreparedStatement` with `WHERE email = ?`, try-with-resources, and store only salted password hashes (compare the hash in Java with a password-hashing library such as BCrypt or Argon2, not in SQL).
:::

**Exercise 2.** Why does `rs.getInt("age")` returning `0` not prove that the age is zero?

:::solution
For a SQL `NULL` the primitive getters return the default (0, `false`, `null` for objects). Call `rs.wasNull()` immediately after the getter, or use `rs.getObject("age", Integer.class)`, which returns `null` for `NULL`.
:::

**Exercise 3.** Write a program that creates a table `note(id, text)`, inserts three notes with one batch, and prints the number of notes whose text contains the word `java` (case-insensitive), using a bind parameter for the search pattern.

:::hint
Use `WHERE LOWER(text) LIKE ?` and pass `"%java%"` as the value.
:::

:::solution
```java title="Searching with a bound LIKE pattern" deps="h2"
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public class Main {
    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:h2:mem:notes")) {
            try (Statement st = c.createStatement()) {
                st.execute("CREATE TABLE note (id BIGINT AUTO_INCREMENT PRIMARY KEY, text VARCHAR(100))");
            }
            try (PreparedStatement ps = c.prepareStatement("INSERT INTO note (text) VALUES (?)")) {
                for (String text : new String[] {"Learn Java", "Buy milk", "JAVA streams"}) {
                    ps.setString(1, text);
                    ps.addBatch();
                }
                ps.executeBatch();
            }
            try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM note WHERE LOWER(text) LIKE ?")) {
                ps.setString(1, "%java%");
                try (ResultSet rs = ps.executeQuery()) {
                    rs.next();
                    System.out.println("notes about java: " + rs.getInt(1));
                }
            }
        }
    }
}
```
```output
notes about java: 2
```
The wildcard characters belong to the *value*, not to the SQL text, so the statement stays safe.
:::

**Exercise 4.** A web application intermittently freezes, and the database shows all 10 pool connections as "idle in transaction". What are the likely causes?

:::solution
Code that opened a transaction (autocommit off) and did not commit or roll back on some path (an exception, an early `return`), or that holds a connection while calling a slow external service. Fix with try/finally (or `@Transactional` in a framework), keep transactions short, never call remote services inside them, and enable the pool's leak detection and an idle-in-transaction timeout in the database.
:::

**Mini-challenge: a safe transfer with an audit trail.** Create `account(owner, balance)` and `audit(id, text)`. Write `transfer(from, to, amount)` that, in one transaction, moves the money and inserts an audit row; if the debit would make the balance negative, the whole transaction (including the audit row) must roll back and a failure row must *not* be lost: write the failure audit row afterwards in a separate transaction. Print the two balances and the audit rows after one successful and one failed transfer.

:::hint
Do the money work in one `try` with `commit()`/`rollback()`; after the rollback, run a second statement with autocommit on to insert the failure row.
:::

:::solution
```java title="Transaction plus audit trail" deps="h2"
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public class Main {
    static void exec(Connection c, String sql, Object... params) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            for (int i = 0; i < params.length; i++) {
                ps.setObject(i + 1, params[i]);
            }
            ps.executeUpdate();
        }
    }

    static int balance(Connection c, String owner) throws SQLException {
        try (PreparedStatement ps = c.prepareStatement("SELECT balance FROM account WHERE owner = ?")) {
            ps.setString(1, owner);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt(1);
            }
        }
    }

    static void transfer(Connection c, String from, String to, int amount) throws SQLException {
        c.setAutoCommit(false);
        try {
            exec(c, "UPDATE account SET balance = balance - ? WHERE owner = ?", amount, from);
            if (balance(c, from) < 0) {
                throw new IllegalStateException("insufficient funds");
            }
            exec(c, "UPDATE account SET balance = balance + ? WHERE owner = ?", amount, to);
            exec(c, "INSERT INTO audit (text) VALUES (?)", "moved " + amount + " from " + from + " to " + to);
            c.commit();
        } catch (IllegalStateException e) {
            c.rollback();
            c.setAutoCommit(true);
            exec(c, "INSERT INTO audit (text) VALUES (?)", "FAILED " + amount + " from " + from + ": " + e.getMessage());
        } finally {
            c.setAutoCommit(true);
        }
    }

    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:h2:mem:audit")) {
            try (Statement st = c.createStatement()) {
                st.execute("CREATE TABLE account (owner VARCHAR(30) PRIMARY KEY, balance INT NOT NULL)");
                st.execute("CREATE TABLE audit (id BIGINT AUTO_INCREMENT PRIMARY KEY, text VARCHAR(100))");
                st.execute("INSERT INTO account VALUES ('ann', 100), ('bob', 0)");
            }

            transfer(c, "ann", "bob", 40);
            transfer(c, "ann", "bob", 400);

            System.out.println("ann=" + balance(c, "ann") + " bob=" + balance(c, "bob"));
            try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery("SELECT text FROM audit ORDER BY id")) {
                while (rs.next()) {
                    System.out.println(rs.getString(1));
                }
            }
        }
    }
}
```
```output
ann=60 bob=40
moved 40 from ann to bob
FAILED 400 from ann: insufficient funds
```
The successful transfer and its audit row commit together; for the failed one the debit and the (never reached) audit insert are rolled back, and the failure is recorded afterwards, outside the rolled-back transaction. (Frameworks express this with `REQUIRES_NEW` transaction propagation.)
:::

## Quick quiz

**1.** Why is `PreparedStatement` preferred over `Statement`?

:::answer
It prevents SQL injection by sending values separately from the SQL text, and the database can parse and plan the statement once and reuse it for repeated executions.
:::

**2.** What does `setAutoCommit(false)` do?

:::answer
It makes the connection start a transaction that spans several statements; nothing becomes permanent until `commit()`, and `rollback()` discards the changes. With autocommit on (the default) every statement commits by itself.
:::

**3.** Why does closing a connection obtained from a pool not close the database connection?

:::answer
The pool hands out a proxy; `close()` on the proxy returns the physical connection to the pool for reuse, because opening real connections is expensive.
:::

**4.** How do you read a nullable integer column correctly?

:::answer
`rs.getObject("col", Integer.class)` (returns `null` for SQL NULL), or `getInt` followed by `rs.wasNull()`.
:::

**5.** What is the N+1 problem?

:::answer
Executing one query to get N parent rows and then one more query for each parent to get its children, so N+1 round trips; fixed with a join or a single query using `IN (...)`.
:::

## Interview corner

* What is JDBC and how does a driver work? (Very common.) *Interfaces in `java.sql`, vendor drivers, URL, `DriverManager` or `DataSource`.*
* `Statement` versus `PreparedStatement` versus `CallableStatement`? (Very common.) *Injection, plan reuse, stored procedures.*
* What is SQL injection and how do you prevent it? (Very common.) *Bind parameters, whitelist identifiers, least-privilege database accounts.*
* What are ACID and the transaction isolation levels? (Very common.) *Dirty/non-repeatable/phantom reads.*
* What is a connection pool and how do you size it? (Common.) *HikariCP; not larger than the database can use; timeouts.*
* How do you do batch inserts efficiently? *`addBatch`/`executeBatch`, transactions, `rewriteBatchedStatements` on MySQL.*
* What is the N+1 problem? How do you spot it? *Query logs; join fetch or batching.*
* How do you handle `NULL`, dates, and big decimals in JDBC? 
* Optimistic versus pessimistic locking? (Senior.) *Version column versus `SELECT ... FOR UPDATE`.*

## Summary

* **JDBC** (`java.sql`) is the standard API; a **driver** per database implements it; code uses `Connection`, `PreparedStatement`, `ResultSet`.
* Always use **bind parameters** (never concatenate input into SQL), and close resources with try-with-resources.
* **Transactions** (`setAutoCommit(false)`, `commit`, `rollback`) make groups of statements atomic; keep them short.
* Use **batches** and generated keys, map money to `BigDecimal` and time to `java.time`, handle `NULL` explicitly.
* Obtain connections from a **`DataSource`** backed by a **pool** (HikariCP); wrap SQL in a **repository** returning domain objects.
* JPA, Hibernate and Spring Data (next) generate this JDBC code for you, but behave the same underneath.

Next: [JPA and Hibernate](lesson:jpa-and-hibernate).

## References

* [Java SE 25 API: `java.sql`](https://docs.oracle.com/en/java/javase/25/docs/api/java.sql/java/sql/package-summary.html) and the [JDBC tutorial](https://docs.oracle.com/javase/tutorial/jdbc/)
* [H2 Database documentation](https://h2database.com/html/main.html)
* [HikariCP: About Pool Sizing](https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing)
* [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
* Markus Winand, [Use The Index, Luke](https://use-the-index-luke.com/)
