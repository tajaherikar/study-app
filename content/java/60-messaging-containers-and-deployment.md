---
title: Messaging, Containers and Deployment
description: Decouple services with message queues and events (at-least-once delivery, idempotent consumers, dead letters, the outbox pattern), then package and run Java applications in containers with health checks, configuration from the environment and graceful shutdown.
difficulty: ADVANCED
estimatedTime: 110
order: 60
---

## Why this matters

Synchronous calls between services (the previous lesson) couple them in time: if the payment service is down, the order service cannot finish. **Messaging** decouples them: the order service writes "order placed" to a queue and moves on; whoever needs it processes it when they can. Kafka, RabbitMQ, SQS and similar systems carry a huge share of the world's backend traffic, and interviews ask about delivery guarantees, duplicates, ordering and the outbox pattern. The second half of the lesson covers how a Java application is **shipped and run**: as a container image, configured from the environment, with health checks and a clean shutdown, because "it works on my machine" ends at deployment.

## Prerequisites

* [Microservices and Distributed Systems Basics](lesson:microservices-and-distributed-systems): idempotency, retries, sagas, eventual consistency.
* [Concurrent Collections and Synchronizers](lesson:concurrent-collections-and-synchronizers) and [Executors and CompletableFuture](lesson:executors-and-completablefuture): `BlockingQueue`, thread pools and shutdown.
* [JDBC and Relational Databases](lesson:jdbc-and-relational-databases): the outbox sample uses transactions.
* [Packaging and Tooling](lesson:packaging-and-tooling), [Spring Boot and REST APIs](lesson:spring-boot-and-rest-apis) and [Build Tools - Maven and Gradle](lesson:build-tools-maven-and-gradle): the jar that goes into the image.

## Concept: Messaging in one page

A **message broker** sits between **producers** (who publish messages) and **consumers** (who process them):

* **Queue** (point to point): each message is processed by *one* consumer; several consumers share the work (competing consumers). Examples: RabbitMQ queues, Amazon SQS.
* **Topic / publish-subscribe**: each message is delivered to *every* subscribing group, so "order placed" can reach billing, shipping and analytics independently. Kafka topics (with **consumer groups** and **partitions**), RabbitMQ exchanges, SNS.
* **Event versus command**: an *event* states a fact ("OrderPlaced", the publisher does not care who listens); a *command* asks for something ("ChargeCard", one specific handler).

Benefits: **decoupling** (the producer need not know the consumers or whether they are up), **buffering** (spikes are absorbed by the queue), **scalability** (add consumers) and **resilience** (messages wait while a consumer is down). Costs: more infrastructure, **eventual consistency**, harder debugging and the delivery questions below.

**Delivery guarantees**: *at-most-once* (may lose messages), *at-least-once* (never lose, **may duplicate**: the usual choice) and *exactly-once* (only achievable inside special settings, such as Kafka transactions, or as "at-least-once plus idempotent consumers"). With at-least-once delivery the consumer **acknowledges** a message only after processing it; if it crashes before the ack, the broker redelivers.

**Ordering**: most brokers guarantee order only within one queue or partition. Messages for the same entity (the same order id) are therefore sent with the same **key** so that they land in the same partition and are handled in order.

**Poison messages** that always fail would be redelivered forever, so after N attempts they are moved to a **dead-letter queue** (DLQ) for inspection.

## Code examples

### A tiny broker: acknowledgements, redelivery, idempotent consumer, dead letters

```java title="At-least-once delivery in miniature" 
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Queue;
import java.util.Set;
import java.util.function.Consumer;

public class Main {
    record Message(String id, String body, int attempt) {
    }

    // An in-memory queue with the delivery rules of a real broker
    static class Broker {
        private final Queue<Message> queue = new ArrayDeque<>();
        final List<Message> deadLetters = new ArrayList<>();
        private final int maxAttempts;

        Broker(int maxAttempts) {
            this.maxAttempts = maxAttempts;
        }

        void publish(String id, String body) {
            queue.add(new Message(id, body, 1));
        }

        // The message is only removed for good when the handler returns normally (the "ack")
        void drain(Consumer<Message> handler) {
            while (!queue.isEmpty()) {
                Message message = queue.poll();
                try {
                    handler.accept(message);
                } catch (RuntimeException e) {                       // no ack: redeliver or give up
                    if (message.attempt() >= maxAttempts) {
                        deadLetters.add(message);
                    } else {
                        queue.add(new Message(message.id(), message.body(), message.attempt() + 1));
                    }
                }
            }
        }

        void redeliver(Message duplicate) {                         // simulates a lost ack: the broker sends it again
            queue.add(duplicate);
        }
    }

    static int balance = 0;
    static final Set<String> processedIds = new HashSet<>();
    static int flakyFailures = 1;

    static void handle(Message message) {
        if (message.body().startsWith("poison")) {
            throw new IllegalStateException("cannot process " + message.id());
        }
        if (message.body().equals("flaky") && flakyFailures-- > 0) {
            System.out.println("  " + message.id() + " attempt " + message.attempt() + ": temporary failure");
            throw new IllegalStateException("temporary");
        }
        if (!processedIds.add(message.id())) {                      // idempotent consumer: remember what was done
            System.out.println("  " + message.id() + ": duplicate ignored");
            return;
        }
        if (message.body().startsWith("deposit ")) {
            balance += Integer.parseInt(message.body().substring("deposit ".length()));
        }
        System.out.println("  " + message.id() + " processed: " + message.body() + " (attempt " + message.attempt() + ")");
    }

    public static void main(String[] args) {
        Broker broker = new Broker(3);
        broker.publish("m1", "deposit 100");
        broker.publish("m2", "flaky");
        broker.publish("m3", "poison pill");
        broker.publish("m4", "deposit 50");

        System.out.println("first delivery round:");
        broker.drain(Main::handle);

        System.out.println("the broker redelivers m1 because its ack was lost:");
        broker.redeliver(new Message("m1", "deposit 100", 1));
        broker.drain(Main::handle);

        System.out.println("balance: " + balance);
        System.out.println("dead letters: " + broker.deadLetters.stream().map(Message::id).toList());
    }
}
```
```output
first delivery round:
  m1 processed: deposit 100 (attempt 1)
  m2 attempt 1: temporary failure
  m4 processed: deposit 50 (attempt 1)
  m2 processed: flaky (attempt 2)
the broker redelivers m1 because its ack was lost:
  m1: duplicate ignored
balance: 150
dead letters: [m3]
```
> The temporary failure of m2 leads to a redelivery that succeeds, and the poison message m3 fails three times and ends in the dead-letter queue without blocking the others. The duplicate of m1 would have credited the account twice had the consumer not recorded the message ids it had handled: at-least-once delivery plus an idempotent consumer gives the effect of exactly-once processing. In production the processed-id table lives in the same database transaction as the business change. Note also that m2 was processed after m4: with retries, the order of processing is not the order of publishing.

### Producer and consumer threads with a bounded queue

```java title="Back pressure with a BlockingQueue" 
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;

public class Main {
    static final String STOP = "STOP";                              // poison pill that ends the consumer

    public static void main(String[] args) throws Exception {
        BlockingQueue<String> queue = new ArrayBlockingQueue<>(2);  // small: a fast producer must wait (back pressure)
        List<String> received = new ArrayList<>();

        Thread consumer = Thread.ofPlatform().start(() -> {
            try {
                while (true) {
                    String message = queue.take();                  // blocks while the queue is empty
                    if (message.equals(STOP)) {
                        return;
                    }
                    received.add(message);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        for (int i = 1; i <= 10; i++) {
            queue.put("event-" + i);                                // blocks while the queue is full
        }
        queue.put(STOP);
        consumer.join();

        System.out.println("received " + received.size() + " messages in order: " + received.equals(
                List.of("event-1", "event-2", "event-3", "event-4", "event-5", "event-6", "event-7", "event-8", "event-9", "event-10")));
    }
}
```
```output
received 10 messages in order: true
```
> A bounded queue makes the producer wait when the consumer is slower: this is back pressure, which keeps memory bounded. Real brokers solve the same problem across processes and machines, with durable storage instead of memory, and a consumer that is too slow shows up as growing queue length or Kafka consumer lag, which is one of the most important metrics to alert on. The 'poison pill' STOP message is a simple way to shut a consumer down in order.

### The outbox pattern

```java title="Publishing events reliably" deps="h2"
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

public class Main {
    static final List<String> broker = new ArrayList<>();          // stands in for Kafka or RabbitMQ

    static void placeOrder(Connection c, String item, boolean crash) throws SQLException {
        c.setAutoCommit(false);
        try {
            try (PreparedStatement ps = c.prepareStatement("INSERT INTO orders (item) VALUES (?)")) {
                ps.setString(1, item);
                ps.executeUpdate();
            }
            // The event is written to a table in the SAME transaction as the business data
            try (PreparedStatement ps = c.prepareStatement("INSERT INTO outbox (payload) VALUES (?)")) {
                ps.setString(1, "OrderPlaced:" + item);
                ps.executeUpdate();
            }
            if (crash) {
                throw new IllegalStateException("crash before commit");
            }
            c.commit();
        } catch (RuntimeException e) {
            c.rollback();                                          // both rows disappear together
            System.out.println("order " + item + " rolled back: " + e.getMessage());
        } finally {
            c.setAutoCommit(true);
        }
    }

    // A separate relay reads the outbox and publishes; if it crashes after publishing but before marking, it republishes (at-least-once)
    static void relay(Connection c) throws SQLException {
        List<Long> sent = new ArrayList<>();
        try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery("SELECT id, payload FROM outbox WHERE sent = FALSE ORDER BY id")) {
            while (rs.next()) {
                broker.add(rs.getString("payload"));
                sent.add(rs.getLong("id"));
            }
        }
        for (long id : sent) {
            try (PreparedStatement ps = c.prepareStatement("UPDATE outbox SET sent = TRUE WHERE id = ?")) {
                ps.setLong(1, id);
                ps.executeUpdate();
            }
        }
    }

    static int count(Connection c, String table) throws SQLException {
        try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM " + table)) {
            rs.next();
            return rs.getInt(1);
        }
    }

    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:h2:mem:outbox")) {
            try (Statement st = c.createStatement()) {
                st.execute("CREATE TABLE orders (id BIGINT AUTO_INCREMENT PRIMARY KEY, item VARCHAR(30))");
                st.execute("CREATE TABLE outbox (id BIGINT AUTO_INCREMENT PRIMARY KEY, payload VARCHAR(100), sent BOOLEAN DEFAULT FALSE)");
            }

            placeOrder(c, "book", false);
            placeOrder(c, "lamp", true);                           // fails: neither the order nor the event may exist
            placeOrder(c, "pen", false);

            System.out.println("orders: " + count(c, "orders") + ", outbox rows: " + count(c, "outbox"));
            relay(c);
            relay(c);                                              // a second run finds nothing new
            System.out.println("published: " + broker);
        }
    }
}
```
```output
order lamp rolled back: crash before commit
orders: 2, outbox rows: 2
published: [OrderPlaced:book, OrderPlaced:pen]
```
> The dual-write problem: if the service saved the order and then published to the broker, a crash between the two steps loses the event (or, the other way round, announces an order that was never saved), because a database and a broker cannot share a transaction. The outbox makes the database the single source of truth: the event row is committed atomically with the order, and a relay (a scheduled job, or change-data-capture with Debezium) publishes it afterwards, at least once, so consumers must be idempotent. Orders and events are always consistent: lamp left no trace in either.

## Concept: From a jar to a running container

A **container** packages an application with everything it needs except the kernel: the runtime (a JRE), libraries and files, as an **image** built from layers, started as an isolated process by a container runtime (Docker, containerd, Podman). A container is not a virtual machine: it shares the host's kernel, starts in seconds and uses little memory. An **orchestrator** (Kubernetes, ECS, Nomad) runs many containers across machines, restarts failed ones, scales them and routes traffic.

For a Spring Boot application the build produces `shop.jar`; the image build copies it into a base image with a JRE. This is a typical **multi-stage Dockerfile** (not run in this course's environment, which has no Docker installed; it is a standard pattern that you should try on your own machine):

```text
# --- build stage: JDK + Maven, produces the jar
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -B dependency:go-offline            # cached layer: only re-run when pom.xml changes
COPY src ./src
RUN mvn -B -DskipTests package

# --- runtime stage: only a JRE and the jar
FROM eclipse-temurin:25-jre
RUN useradd --system --uid 10001 app        # do not run as root
USER app
WORKDIR /app
COPY --from=build /src/target/shop-1.0.0.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
```

```text
docker build -t shop:1.0.0 .
docker run -p 8080:8080 -e SPRING_PROFILES_ACTIVE=prod -e DB_URL=jdbc:postgresql://db/shop shop:1.0.0
```

Points that matter:

* **Multi-stage builds** keep the compiler and Maven cache out of the final image (hundreds of megabytes smaller, smaller attack surface).
* **Layer order**: things that change rarely (dependencies) first, the application code last, so rebuilds reuse cached layers. Spring Boot's *layered jar* (`java -Djarmode=tools extract`) and tools such as **Jib** or **Cloud Native Buildpacks** (`mvn spring-boot:build-image`) do this without a Dockerfile.
* **Memory**: the JVM reads the container's memory limit and sizes the heap from it (`-XX:MaxRAMPercentage`); setting the limit too low causes `OutOfMemoryError`s or the container being killed by the kernel ("OOMKilled"), see [Garbage Collection](lesson:garbage-collection). Similarly the number of CPUs seen by the JVM follows the container's CPU limit.
* **Run as non-root**, use a small trusted base image, pin versions, and scan images for vulnerabilities.
* **Smaller runtimes**: a `jlink` image with only the needed modules (see [Modules and JPMS](lesson:modules-and-jpms)), or a **GraalVM native image** with millisecond start-up and low memory, at the cost of a longer build and restrictions on reflection.

For local development, **Docker Compose** describes several containers together:

```text
services:
  app:
    build: .
    ports: ["8080:8080"]
    environment:
      DB_URL: jdbc:postgresql://db:5432/shop
      DB_USER: shop
      DB_PASSWORD: ${DB_PASSWORD}
    depends_on:
      db: { condition: service_healthy }
  db:
    image: postgres:17
    environment: { POSTGRES_DB: shop, POSTGRES_USER: shop, POSTGRES_PASSWORD: ${DB_PASSWORD} }
    healthcheck: { test: ["CMD", "pg_isready", "-U", "shop"], interval: 5s, retries: 10 }
```

On Kubernetes, the same application is a **Deployment** (several replicas of the pod), a **Service** (a stable name and load balancing), a **ConfigMap** and **Secret** (configuration), with **probes** that ask the application whether it is alive and ready, which is the next topic.

## Code examples (continued)

### Configuration from the environment, readiness and graceful shutdown

```java title="A service that behaves well in a container" 
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    // Twelve-factor style: configuration comes from the environment, with safe defaults for development
    record Config(int port, String greeting) {
        static Config from(Map<String, String> env) {
            return new Config(Integer.parseInt(env.getOrDefault("PORT", "0")), env.getOrDefault("GREETING", "hello"));
        }
    }

    static final AtomicBoolean ready = new AtomicBoolean(false);
    static final AtomicInteger finishedJobs = new AtomicInteger();

    static String get(HttpClient client, String url) throws Exception {
        HttpResponse<String> response = client.send(HttpRequest.newBuilder(URI.create(url)).build(), HttpResponse.BodyHandlers.ofString());
        return response.statusCode() + " " + response.body();
    }

    public static void main(String[] args) throws Exception {
        Config config = Config.from(Map.of("GREETING", "hola"));         // in a container: System.getenv()
        System.out.println("config: " + config);

        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), config.port()), 0);
        server.createContext("/hello", exchange -> {
            byte[] body = config.greeting().getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.createContext("/health/live", exchange -> {                // liveness: the process is not stuck
            byte[] body = "UP".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.createContext("/health/ready", exchange -> {               // readiness: may it receive traffic now?
            boolean isReady = ready.get();
            byte[] body = (isReady ? "READY" : "NOT READY").getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(isReady ? 200 : 503, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();

        String base = "http://localhost:" + server.getAddress().getPort();
        HttpClient client = HttpClient.newHttpClient();
        System.out.println("while starting:  " + get(client, base + "/health/live") + " / " + get(client, base + "/health/ready"));
        ready.set(true);                                                  // warm-up finished (caches loaded, DB connected)
        System.out.println("after start-up:  " + get(client, base + "/health/ready") + ", " + get(client, base + "/hello"));

        // Graceful shutdown (SIGTERM): stop being ready, finish the work in progress, then exit
        ExecutorService workers = Executors.newFixedThreadPool(2);
        for (int i = 0; i < 4; i++) {
            workers.submit(() -> {
                try {
                    Thread.sleep(50);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
                finishedJobs.incrementAndGet();
            });
        }

        ready.set(false);                                                 // the load balancer stops sending new requests
        System.out.println("during shutdown: " + get(client, base + "/health/ready"));
        workers.shutdown();                                               // no new jobs, running and queued ones continue
        boolean drained = workers.awaitTermination(5, TimeUnit.SECONDS);
        server.stop(0);
        System.out.println("drained: " + drained + ", jobs finished: " + finishedJobs.get());
    }
}
```
```output
config: Config[port=0, greeting=hola]
while starting:  200 UP / 503 NOT READY
after start-up:  200 READY, 200 hola
during shutdown: 503 NOT READY
drained: true, jobs finished: 4
```
> Three habits of a container-friendly service are visible here. Configuration comes from the environment (a map here, System.getenv() in reality), so the same image runs unchanged in every environment. A liveness endpoint tells the orchestrator when to restart the process, and a readiness endpoint tells it when to send traffic, which differ: a service that is starting, or that has lost its database, is alive but not ready. On SIGTERM (Kubernetes sends it before killing a pod) the service stops being ready, finishes the work in progress and exits; in Spring Boot this is server.shutdown=graceful, and in plain Java a Runtime.addShutdownHook does it. Spring Boot's Actuator provides the /actuator/health/liveness and /actuator/health/readiness endpoints.

## Deployment strategies and CI/CD

A **pipeline** (GitHub Actions, GitLab CI, Jenkins) runs on every push: build, unit tests, static analysis and dependency scan, build the image, integration tests, push the image to a registry, deploy. **Continuous delivery** keeps the main branch always releasable; **continuous deployment** releases every green commit automatically.

How a new version replaces the old one:

* **Rolling update** (Kubernetes default): replace instances one by one; needs backward-compatible changes, since old and new run together.
* **Blue-green**: run the new version beside the old one, switch the traffic at once, switch back if it fails.
* **Canary**: send a small percentage of traffic to the new version, watch error rates and latency, then increase.
* **Feature flags**: deploy code switched off, enable it gradually, decoupling deployment from release.

**Database changes** are the hard part: use **migrations** (Flyway, Liquibase) and the *expand and contract* approach (add the new column, deploy code that writes both, backfill, switch reads, remove the old column later), so that every step works with both the old and the new application version.

## Common mistakes and gotchas

**Assuming messages arrive exactly once.** Duplicates happen (redelivery, producer retries). Make consumers idempotent.

**Assuming global ordering.** Order is only per partition or queue, and retries reorder processing. Use a key per entity and design handlers to tolerate disorder.

**Publishing to the broker and writing to the database separately** (the dual-write problem). Use the outbox pattern or transactional messaging.

**Acknowledging before processing** ("auto-ack"). A crash then loses the message. Acknowledge after the work is committed.

**No dead-letter queue or retry limit.** A poison message blocks or loops forever.

**Unbounded queues and consumers that cannot keep up.** Memory grows or lag explodes; use bounded queues, back pressure, and alert on lag.

**Large messages and schema changes without a plan.** Put big payloads in object storage and send a reference; evolve message schemas compatibly (Avro/Protobuf with a schema registry, or tolerant JSON readers).

**Baking configuration and secrets into the image.** An image must be the same everywhere; inject settings through environment variables, mounted files or a secret manager, and never commit secrets.

**Running as root, using `latest` tags, huge images.** Use a non-root user, pinned base image versions and multi-stage builds.

**Ignoring memory limits.** An old JDK (or a missing flag) sizing the heap from the host's memory leads to OOM kills; use a current JDK and set `-XX:MaxRAMPercentage` (and leave room for metaspace, threads and buffers outside the heap).

**A single "health" endpoint** that checks the database and is used for liveness: a database outage then makes the orchestrator restart every healthy instance. Keep liveness trivial; put dependency checks in readiness.

**Ignoring SIGTERM.** The process gets killed in the middle of requests and jobs, every deployment produces errors; handle shutdown gracefully and give the platform a sufficient termination grace period.

**Logging to files inside the container.** Write logs to standard output; the platform collects them.

**Deploying breaking database or API changes in one step.** Make changes backward compatible across at least one release.

## Under the hood

**How a broker stores messages.** Kafka keeps each partition as an append-only **log** on disk, split into segments; consumers keep an **offset** (their position), and messages are retained for a configured time, so many consumer groups can read the same data independently and replay it. Queue brokers such as RabbitMQ or SQS keep a message until it is acknowledged, then delete it, and track in-flight messages with a *visibility timeout*: if no ack arrives in time, the message becomes visible again for redelivery. Both approaches deliver at least once, which is why idempotency matters.

**Why the outbox works.** A single database transaction is atomic and durable, so "order saved" and "event recorded" happen together or not at all. The relay then turns the recorded events into broker messages; between reading a row and marking it as sent, a crash can cause a repeat, which downstream idempotency absorbs. The alternative, **change data capture**, reads the database's transaction log (Debezium) and publishes the outbox rows without polling.

**What a container really is.** On Linux, a container is an ordinary process started with *namespaces* (its own view of processes, network, file system, hostnames, users) and limited by *cgroups* (CPU and memory quotas), with a root file system assembled from the image's read-only layers plus a writable layer (a union file system). The JVM detects cgroup limits at start-up (the *container support* in HotSpot) and derives the default heap size (a quarter of the limit by default, adjustable with `MaxRAMPercentage`) and the number of available processors from them.

**What Kubernetes does with probes and signals.** The kubelet calls the liveness and readiness endpoints periodically; a failing liveness probe restarts the container, a failing readiness probe removes the pod from the Service's endpoints, so no traffic is routed to it. To stop a pod it removes it from the endpoints and sends `SIGTERM`, waits for the termination grace period (30 seconds by default) and then sends `SIGKILL`. The JVM runs its shutdown hooks on SIGTERM, which is where Spring's graceful shutdown hooks in.

**JVM start-up and warm-up in containers.** A freshly started JVM runs interpreted code until the JIT has compiled the hot methods (see [Performance and Profiling](lesson:performance-and-profiling)), so new instances are slow for the first seconds, and CPU limits slow compilation further. Readiness probes and gradual traffic shifting (canary) account for this; **CDS/AppCDS archives**, **CRaC** checkpoints and **GraalVM native images** shorten the start-up.

## Best practices

* Use messaging where decoupling and buffering help; choose **at-least-once** delivery with **idempotent consumers**, **retry limits**, **dead-letter queues**, and monitor **lag**.
* Publish events with the **outbox pattern** (or transactional messaging) instead of dual writes; key messages by entity for ordering.
* Version and evolve message schemas compatibly; keep messages small.
* Build images with **multi-stage** builds or Jib/buildpacks, **non-root** users, pinned base images, layered dependencies; scan them.
* Configure through the **environment** (12-factor), keep secrets in a secret store, log to **stdout**, and keep the image identical across environments.
* Provide **liveness and readiness** endpoints (Actuator), handle **SIGTERM** gracefully, and set memory and CPU requests and limits knowingly.
* Automate build, test, scan and deploy in a **pipeline**; deploy with rolling, blue-green or canary strategies; make database migrations backward compatible.
* Run **at least two replicas** of anything important, and test failure and rollback regularly.

## Practice

**Exercise 1.** A consumer reads a message, charges a card and then acknowledges it. The process crashes between charge and ack. What happens next, and how do you keep the customer from being charged twice?

:::solution
The broker never saw the ack, so it redelivers the message to a consumer, which charges again. Make the consumer idempotent: record the message id (or use the order id as an idempotency key towards the payment provider) in the same transaction as the business change, and skip messages whose id was already processed.
:::

**Exercise 2.** Why does the outbox pattern need the consumers to be idempotent even though it is "reliable"?

:::solution
The relay publishes first and marks the row as sent afterwards; if it crashes in between, the row is still unsent and will be published again after the restart. The guarantee is therefore at-least-once, not exactly-once: duplicates are possible, and consumers must tolerate them.
:::

**Exercise 3.** A Kubernetes liveness probe calls an endpoint that queries the database. During a short database outage all pods restart repeatedly. Explain and fix.

:::solution
Liveness answers "is this process stuck?", but the endpoint reports a dependency failure, so the platform kills healthy pods, which then start up, fail again and prolong the outage. Make the liveness check trivial (the process responds), and move the dependency checks into the readiness probe, so that pods are only taken out of rotation until the database returns.
:::

**Exercise 4.** Write a program with a bounded `BlockingQueue<Integer>` of capacity 3, a producer thread that puts the numbers 1 to 20 and a consumer thread that sums them. Print the sum (210) and whether the queue size ever exceeded its capacity (never).

:::hint
Track the maximum of `queue.size()` observed by the consumer; the capacity is enforced by the queue, so the maximum cannot exceed 3.
:::

:::solution
```java title="Bounded queue sum" 
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;

public class Main {
    public static void main(String[] args) throws Exception {
        BlockingQueue<Integer> queue = new ArrayBlockingQueue<>(3);
        int[] sum = {0};
        int[] maxSize = {0};

        Thread consumer = Thread.ofPlatform().start(() -> {
            try {
                while (true) {
                    int value = queue.take();
                    if (value < 0) {
                        return;                                   // end marker
                    }
                    maxSize[0] = Math.max(maxSize[0], queue.size());
                    sum[0] += value;
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });

        for (int i = 1; i <= 20; i++) {
            queue.put(i);
        }
        queue.put(-1);
        consumer.join();

        System.out.println("sum: " + sum[0]);
        System.out.println("queue never above capacity: " + (maxSize[0] <= 3));
    }
}
```
```output
sum: 210
queue never above capacity: true
```
The producer blocks in `put` whenever three elements are waiting, which is the back pressure a real broker applies through its limits and flow control. Joining the consumer thread also makes its writes to the arrays visible to the main thread.
:::

**Exercise 5.** Your image is 900 MB and every code change re-downloads all dependencies in CI. Name three changes to the Dockerfile or build that reduce both problems.

:::solution
(1) Use a **multi-stage** build so that the JDK, Maven and sources stay in the build stage and the final image holds only a JRE and the jar. (2) Order the layers by change frequency: copy `pom.xml` and download dependencies first (cached layer), copy the source afterwards; or use Spring Boot's **layered jar** / Jib so that dependencies are a separate, rarely changing layer. (3) Choose a slimmer base image (a JRE, or a `jlink` runtime), and use a build cache for the Maven repository in CI.
:::

**Mini-challenge: a consumer with a retry budget and a dead-letter list.** Using the broker sample as a starting point, write a handler that fails for messages whose body contains `bad`, retries each at most 3 times (use the attempt counter), and moves it to a dead-letter list. Publish `ok-1`, `bad-1`, `ok-2` and print what was processed (in order) and what was dead-lettered, together with the number of handler calls.

:::solution
```java title="Retry budget and dead letters" 
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Queue;

public class Main {
    record Message(String body, int attempt) {
    }

    public static void main(String[] args) {
        Queue<Message> queue = new ArrayDeque<>(List.of(new Message("ok-1", 1), new Message("bad-1", 1), new Message("ok-2", 1)));
        List<String> processed = new ArrayList<>();
        List<String> deadLetters = new ArrayList<>();
        int handlerCalls = 0;

        while (!queue.isEmpty()) {
            Message message = queue.poll();
            handlerCalls++;
            if (message.body().contains("bad")) {                          // the handler fails
                if (message.attempt() >= 3) {
                    deadLetters.add(message.body());
                } else {
                    queue.add(new Message(message.body(), message.attempt() + 1));
                }
            } else {
                processed.add(message.body());
            }
        }

        System.out.println("processed: " + processed);
        System.out.println("dead letters: " + deadLetters);
        System.out.println("handler calls: " + handlerCalls);
    }
}
```
```output
processed: [ok-1, ok-2]
dead letters: [bad-1]
handler calls: 5
```
Two good messages and three attempts of the bad one make five calls. The bad message is re-queued at the back, so it does not block the messages behind it; a real broker would add a delay (backoff) before each redelivery.
:::

## Quick quiz

**1.** What is the difference between a queue and a topic?

:::answer
In a queue each message is processed by exactly one of the competing consumers; in a topic (publish-subscribe) each message is delivered to every subscribing consumer group.
:::

**2.** Why can message processing not be "exactly once" by delivery alone, and what do systems do instead?

:::answer
Because an acknowledgement can be lost, the broker must choose between possible loss and possible duplicates. Systems deliver at least once and make the processing idempotent (deduplicate by message id), which yields exactly-once effects.
:::

**3.** What problem does the outbox pattern solve?

:::answer
The dual write: updating the database and publishing a message are two separate systems, so one can succeed while the other fails. The outbox stores the event in the same database transaction as the data, and a relay publishes it afterwards.
:::

**4.** What is the difference between a liveness and a readiness probe?

:::answer
Liveness asks whether the process is healthy enough to keep running (otherwise it is restarted); readiness asks whether it can currently serve traffic (otherwise it is temporarily removed from load balancing).
:::

**5.** Why use a multi-stage Docker build for a Java application?

:::answer
To keep the JDK, build tool and sources out of the runtime image, which makes it smaller and safer, and to reuse cached layers (for example, dependencies) between builds.
:::

## Interview corner

* Queue versus topic; Kafka versus RabbitMQ? (Very common.) *Log with offsets and replay versus broker-managed queues with acks.*
* What delivery guarantees exist, and how do you get exactly-once effects? (Very common.)
* How do you handle duplicate or out-of-order messages, and poison messages? (Very common.)
* What is the outbox pattern, and what is CDC? (Common in senior interviews.)
* What are consumer groups and partitions in Kafka? How do you keep ordering? (Common.)
* What is a dead-letter queue? Back pressure? Consumer lag? (Common.)
* How do you containerise a Spring Boot application? What belongs in the image? (Very common.) *Multi-stage Dockerfile, JRE, non-root, config via environment.*
* How does the JVM behave in a container? *Cgroup-aware heap and CPU detection; `MaxRAMPercentage`.*
* Explain liveness, readiness and graceful shutdown in Kubernetes. (Common.)
* What deployment strategies do you know? How do you change a database schema without downtime? (Senior.)

## Summary

* **Messaging** decouples producers and consumers in time and load: queues for work sharing, topics for events; delivery is **at-least-once**, so consumers must be **idempotent**; failing messages go to a **dead-letter queue** after a retry limit; ordering holds per partition only.
* The **outbox pattern** publishes events reliably together with the local transaction; bounded queues give **back pressure**; watch consumer **lag**.
* A Java service ships as a **container image**: multi-stage build, non-root, layered dependencies, memory settings tied to the container limit, configuration from the **environment**, logs to stdout.
* Provide **liveness** and **readiness** endpoints and shut down gracefully on SIGTERM.
* A CI/CD **pipeline** builds, tests, scans and deploys with **rolling, blue-green or canary** strategies, and database migrations are made backward compatible.

Next, the capstone projects start with [Capstone 1 - A Library Management Console App](lesson:capstone-library-console-app).

## References

* [Apache Kafka documentation: design](https://kafka.apache.org/documentation/#design) and [RabbitMQ tutorials](https://www.rabbitmq.com/tutorials)
* Gregor Hohpe and Bobby Woolf, *Enterprise Integration Patterns* (book) and [the pattern catalogue](https://www.enterpriseintegrationpatterns.com/)
* Chris Richardson, [Transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html)
* [The Twelve-Factor App](https://12factor.net/)
* [Docker: Dockerfile best practices](https://docs.docker.com/build/building/best-practices/) and [Spring Boot: Efficient container images](https://docs.spring.io/spring-boot/reference/packaging/container-images/index.html)
* [Kubernetes: liveness, readiness and startup probes](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)
* [JDK 25 container awareness (`-XX:MaxRAMPercentage`)](https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html)
