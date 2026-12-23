---
title: Microservices and Distributed Systems Basics
description: Understand when microservices help and when they hurt, and build the core resilience tools yourself, timeouts, retries with idempotency, a circuit breaker and a saga, on small services that call each other over HTTP.
difficulty: ADVANCED
estimatedTime: 120
order: 59
---

## Why this matters

Almost every large company runs its backend as many cooperating services instead of one big program, and almost every Java job description mentions microservices. The idea is easy to state and hard to do well: the moment two parts of a system talk over a network, **things that never happened inside one JVM happen all the time**: calls are slow, fail halfway, arrive twice or never. This lesson explains the trade-offs, then builds the standard defences (timeouts, retries, idempotency, circuit breakers, sagas) from plain Java, so you understand what libraries such as Resilience4j or Spring Cloud do for you, and can answer the typical interview questions with substance.

## Prerequisites

* [Networking and the HTTP Client](lesson:networking-and-http-client): the samples use `HttpServer` and `HttpClient` on loopback.
* [Executors and CompletableFuture](lesson:executors-and-completablefuture) and [Synchronization and the Memory Model](lesson:synchronization-and-the-memory-model): thread-safe state.
* [Spring Boot and REST APIs](lesson:spring-boot-and-rest-apis): how a service is normally built.
* [Exceptions](lesson:exceptions) and [Dates and Times](lesson:dates-and-times).

## Concept: Monolith versus microservices

A **monolith** is one deployable application containing all features. A **microservice architecture** splits the system into small services, each owning one business capability (orders, payments, inventory), running as its own process, with its **own database**, deployed independently and talking over the network (HTTP/JSON, gRPC, or messages).

| | Monolith | Microservices |
|---|---|---|
| Deployment | one unit: simple, but every change redeploys everything | many units: independent, frequent releases per team |
| Scaling | scale the whole thing | scale only the busy service |
| Failure | one bug can take everything down, but calls are in-process | failures are isolated, but there are many more of them (network) |
| Data | one database, ACID transactions | database per service, no cross-service transactions |
| Complexity | in the code | in the operations: networking, deployment, monitoring, versioning |
| Team size | works well for small teams | pays off for many teams working in parallel |

The honest rule: **start with a well-structured (modular) monolith**, and split out services when a clear need appears (independent scaling, independent teams, different technology). Microservices solve organisational problems at the price of distributed-systems problems; many teams that adopt them too early end up with a "distributed monolith", all the coupling and none of the benefits.

Good service boundaries follow **business capabilities** (domain-driven design's *bounded contexts*), not technical layers: an `OrderService` that owns orders, not a `DatabaseService`. A service exposes a stable **API** (a contract) and hides its data; other services never read its tables.

## Concept: The fallacies of distributed computing

Peter Deutsch's famous list says what developers wrongly assume: *the network is reliable, latency is zero, bandwidth is infinite, the network is secure, topology does not change, there is one administrator, transport cost is zero, the network is homogeneous.* Every remote call can: **fail** (connection refused), **hang** (no answer), **be slow**, **succeed but the answer be lost** (so you do not know whether it happened), **be duplicated** (a retry), or arrive **out of order**. The patterns in this lesson exist because of these facts.

## Concept: Resilience patterns

* **Timeouts**: never wait forever. Every network call needs a connect and a read/request timeout; without them a slow service ties up your threads and the slowness spreads (a *cascading failure*).
* **Retries** with **exponential backoff and jitter**: retry only *transient* failures (timeouts, 503), only *idempotent* operations (or with an idempotency key), a few times, with growing random delays so that thousands of clients do not retry at the same instant.
* **Idempotency**: performing an operation twice has the same effect as once. `GET`, `PUT` and `DELETE` are idempotent by definition; for `POST` (a payment!) the client sends a unique **idempotency key**, and the server remembers the keys it has processed.
* **Circuit breaker**: after too many failures, *stop calling* the broken service for a while and fail immediately (state **OPEN**), then let a trial request through (**HALF-OPEN**) and close the circuit again if it works. This protects both the caller (no wasted threads) and the struggling service (no pile-on).
* **Fallbacks and graceful degradation**: return a cached or default value, or a reduced feature ("recommendations unavailable"), rather than an error page.
* **Bulkheads**: separate thread pools or connection limits per dependency, so that one slow dependency cannot use up all threads.
* **Sagas** instead of distributed transactions: a business transaction across services is a sequence of local transactions, each with a **compensating action** that undoes it (cancel the payment, release the stock) if a later step fails. The system is **eventually consistent**.

## Code examples

All samples run real HTTP servers on loopback with a random port, in one program, so you can see the behaviour without any infrastructure.

### Two services, a timeout and a fallback

```java title="An order service calling an inventory service" 
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;

public class Main {
    static final Map<String, Integer> STOCK = Map.of("pen", 12, "lamp", 0);

    static HttpServer inventoryService() throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/stock/", exchange -> {
            String sku = exchange.getRequestURI().getPath().substring("/stock/".length());
            try {
                if (sku.equals("slow")) {
                    Thread.sleep(1_000);                              // a struggling dependency
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            Integer quantity = STOCK.get(sku);
            byte[] body = String.valueOf(quantity == null ? -1 : quantity).getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(quantity == null ? 404 : 200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
        return server;
    }

    // The "order service" side: calls the inventory service remotely
    static class OrderService {
        private final HttpClient client = HttpClient.newHttpClient();
        private final String inventoryUrl;

        OrderService(String inventoryUrl) {
            this.inventoryUrl = inventoryUrl;
        }

        String order(String sku) {
            HttpRequest request = HttpRequest.newBuilder(URI.create(inventoryUrl + "/stock/" + sku))
                    .timeout(Duration.ofMillis(200))                  // never wait forever
                    .build();
            try {
                HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() == 404) {
                    return sku + ": rejected, unknown product";
                }
                return Integer.parseInt(response.body()) > 0 ? sku + ": accepted" : sku + ": rejected, out of stock";
            } catch (HttpTimeoutException e) {
                return sku + ": accepted tentatively, stock check unavailable (fallback)";
            } catch (IOException e) {
                return sku + ": failed, " + e.getClass().getSimpleName();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return sku + ": interrupted";
            }
        }
    }

    public static void main(String[] args) throws Exception {
        HttpServer inventory = inventoryService();
        String url = "http://localhost:" + inventory.getAddress().getPort();
        OrderService orders = new OrderService(url);

        for (String sku : new String[] {"pen", "lamp", "ghost", "slow"}) {
            System.out.println(orders.order(sku));
        }

        inventory.stop(0);
        System.out.println(orders.order("pen"));                      // the dependency is gone entirely
    }
}
```
```output
pen: accepted
lamp: rejected, out of stock
ghost: rejected, unknown product
slow: accepted tentatively, stock check unavailable (fallback)
pen: failed, ConnectException
```
> The order service decides what a remote failure means for the business: here a timeout leads to a tentative acceptance (a fallback), while a refused connection is reported as failure. The timeout turns a one-second stall into a 200 ms decision. Which fallback is acceptable is a business question (accepting orders without a stock check is fine for some shops and a disaster for others), and the code should make that decision explicit.

### Retries, backoff and idempotency keys

```java title="Safe retries of a payment" 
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
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static final AtomicInteger requests = new AtomicInteger();
    static final AtomicInteger chargesMade = new AtomicInteger();
    static final Map<String, String> processed = new ConcurrentHashMap<>();        // idempotency key -> response

    static HttpServer paymentService(boolean useIdempotencyKeys) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/charge", exchange -> {
            int number = requests.incrementAndGet();
            String key = exchange.getRequestHeaders().getFirst("Idempotency-Key");

            // The charge is carried out ...
            String response;
            if (useIdempotencyKeys && key != null && processed.containsKey(key)) {
                response = processed.get(key) + " (replayed)";                   // already done: do not charge again
            } else {
                int chargeId = chargesMade.incrementAndGet();
                response = "charge #" + chargeId;
                if (key != null) {
                    processed.put(key, response);
                }
            }

            // ... but the first two responses are "lost": the client sees a server error although the work was done
            int status = number <= 2 ? 503 : 200;
            byte[] body = response.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
        return server;
    }

    static String chargeWithRetry(String url, String idempotencyKey) throws Exception {
        HttpClient client = HttpClient.newHttpClient();
        long delay = 10;
        for (int attempt = 1; attempt <= 4; attempt++) {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url + "/charge"))
                    .header("Idempotency-Key", idempotencyKey)
                    .POST(HttpRequest.BodyPublishers.noBody()).build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                return response.body();
            }
            Thread.sleep(delay + (long) (Math.random() * delay));              // exponential backoff with jitter
            delay *= 2;
        }
        return "gave up";
    }

    static void run(boolean useKeys) throws Exception {
        requests.set(0);
        chargesMade.set(0);
        processed.clear();
        HttpServer server = paymentService(useKeys);
        try {
            String url = "http://localhost:" + server.getAddress().getPort();
            String result = chargeWithRetry(url, UUID.randomUUID().toString());
            System.out.println("keys " + (useKeys ? "on " : "off") + ": client got '" + result + "' after "
                    + requests.get() + " requests; real charges made: " + chargesMade.get());
        } finally {
            server.stop(0);
        }
    }

    public static void main(String[] args) throws Exception {
        run(false);
        run(true);
    }
}
```
```output
keys off: client got 'charge #3' after 3 requests; real charges made: 3
keys on : client got 'charge #1 (replayed)' after 3 requests; real charges made: 1
```
> The simulated server performed the charge but failed to deliver the answer twice, which is exactly the situation a retry has to survive. Without idempotency keys the customer is charged three times. With a key (the same one for all attempts of one logical payment) the server recognises the repeats and replays the first result. Payment APIs such as Stripe's work this way. Backoff with random jitter spreads the retries of many clients over time; adding a maximum number of attempts keeps retries from becoming a self-inflicted overload.

### A circuit breaker

```java title="Closed, open and half-open" 
import java.util.function.LongSupplier;
import java.util.function.Supplier;

public class Main {
    enum State { CLOSED, OPEN, HALF_OPEN }

    static class CircuitBreaker {
        private final int failureThreshold;
        private final long openMillis;
        private final LongSupplier clock;                    // injected, so tests need no sleeping
        private State state = State.CLOSED;
        private int failures;
        private long openedAt;

        CircuitBreaker(int failureThreshold, long openMillis, LongSupplier clock) {
            this.failureThreshold = failureThreshold;
            this.openMillis = openMillis;
            this.clock = clock;
        }

        synchronized <T> T call(Supplier<T> action, Supplier<T> fallback) {
            if (state == State.OPEN) {
                if (clock.getAsLong() - openedAt >= openMillis) {
                    state = State.HALF_OPEN;                 // let one trial call through
                } else {
                    return fallback.get();                   // fail fast, do not even try
                }
            }
            try {
                T result = action.get();
                state = State.CLOSED;
                failures = 0;
                return result;
            } catch (RuntimeException e) {
                failures++;
                if (state == State.HALF_OPEN || failures >= failureThreshold) {
                    state = State.OPEN;
                    openedAt = clock.getAsLong();
                }
                return fallback.get();
            }
        }

        synchronized State state() {
            return state;
        }
    }

    static long now = 0;
    static boolean serviceUp = false;
    static int realCalls = 0;

    static String remoteCall() {
        realCalls++;
        if (!serviceUp) {
            throw new IllegalStateException("service down");
        }
        return "answer";
    }

    public static void main(String[] args) {
        CircuitBreaker breaker = new CircuitBreaker(3, 1_000, () -> now);

        for (int i = 1; i <= 6; i++) {
            String result = breaker.call(Main::remoteCall, () -> "fallback");
            System.out.println("call " + i + ": " + result + ", state " + breaker.state() + ", real calls " + realCalls);
        }

        now += 1_000;                                        // the cool-down passes
        serviceUp = true;                                    // and the service has recovered
        System.out.println("after cool-down: " + breaker.call(Main::remoteCall, () -> "fallback") + ", state " + breaker.state());
        System.out.println("next call: " + breaker.call(Main::remoteCall, () -> "fallback") + ", real calls " + realCalls);
    }
}
```
```output
call 1: fallback, state CLOSED, real calls 1
call 2: fallback, state CLOSED, real calls 2
call 3: fallback, state OPEN, real calls 3
call 4: fallback, state OPEN, real calls 3
call 5: fallback, state OPEN, real calls 3
call 6: fallback, state OPEN, real calls 3
after cool-down: answer, state CLOSED
next call: answer, real calls 5
```
> After three failures the breaker opens, and calls 4 to 6 are answered by the fallback without touching the dead service (the counter of real calls stays at 3). When the cool-down has passed, one trial call goes through in the half-open state; because it succeeds, the breaker closes again. Libraries such as Resilience4j add sliding windows, failure-rate thresholds, slow-call detection, metrics and thread safety refinements, but the state machine is exactly this. The clock is injected so that the behaviour can be tested without waiting.

### A saga with compensation

```java title="Orchestrated saga" 
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

public class Main {
    interface Step {
        String name();

        void execute(List<String> log);

        void compensate(List<String> log);
    }

    record SimpleStep(String name, boolean fails) implements Step {
        public void execute(List<String> log) {
            if (fails) {
                throw new IllegalStateException(name + " failed");
            }
            log.add("did " + name);
        }

        public void compensate(List<String> log) {
            log.add("undid " + name);
        }
    }

    static boolean runSaga(List<Step> steps, List<String> log) {
        Deque<Step> completed = new ArrayDeque<>();
        for (Step step : steps) {
            try {
                step.execute(log);
                completed.push(step);
            } catch (IllegalStateException e) {
                log.add("FAILED: " + e.getMessage() + ", compensating");
                while (!completed.isEmpty()) {
                    completed.pop().compensate(log);          // newest first
                }
                return false;
            }
        }
        return true;
    }

    public static void main(String[] args) {
        List<String> happy = new ArrayList<>();
        boolean ok = runSaga(List.of(new SimpleStep("reserve stock", false), new SimpleStep("charge payment", false),
                new SimpleStep("ship order", false)), happy);
        System.out.println("saga 1 " + (ok ? "completed" : "rolled back") + ": " + happy);

        List<String> unhappy = new ArrayList<>();
        ok = runSaga(List.of(new SimpleStep("reserve stock", false), new SimpleStep("charge payment", false),
                new SimpleStep("ship order", true)), unhappy);
        System.out.println("saga 2 " + (ok ? "completed" : "rolled back") + ": " + unhappy);
    }
}
```
```output
saga 1 completed: [did reserve stock, did charge payment, did ship order]
saga 2 rolled back: [did reserve stock, did charge payment, FAILED: ship order failed, compensating, undid charge payment, undid reserve stock]
```
> There is no distributed ACID transaction across the three services, so each step is a local transaction, and a failure triggers the compensating actions of the completed steps, in reverse order. The data is temporarily inconsistent (stock reserved, payment taken, order not shipped) and becomes consistent again: eventual consistency. Real sagas must also make the compensations idempotent and retryable, persist their progress so that a crash in the middle can be resumed, and can be run by a central orchestrator (as here) or by services reacting to each other's events (choreography).

## Other building blocks of a microservice system

* **API gateway**: a single entry point that routes requests, authenticates, rate-limits and aggregates (Spring Cloud Gateway, Kong, cloud load balancers).
* **Service discovery and load balancing**: services find each other by name instead of fixed addresses (Kubernetes DNS, Consul, Eureka) and spread calls across instances.
* **Configuration and secrets**: externalised and per environment (Kubernetes ConfigMaps and Secrets, Spring Cloud Config, Vault).
* **Communication styles**: *synchronous* request/response (REST, gRPC) is simple but couples availability: if B is down, A is affected. *Asynchronous messaging* (Kafka, RabbitMQ) decouples services in time, see the next lesson.
* **Data**: database per service; share data through APIs or events, never through a shared database; use the **outbox pattern** to publish events reliably together with a local transaction; **CQRS** and event sourcing for special cases.
* **Observability**: *logs* (structured, with a correlation id), *metrics* (latency, error rate, saturation, in Prometheus/Micrometer) and *distributed tracing* (OpenTelemetry: one trace id follows a request through all services).
* **Security**: authenticate at the edge, propagate identity with tokens (OAuth2/JWT), encrypt traffic, authorise in each service, never trust "internal" traffic blindly.
* **Versioning and contracts**: change APIs compatibly (add fields, do not remove or rename), version breaking changes (`/v2`), test the contract between consumer and provider (consumer-driven contracts, Pact).

## Common mistakes and gotchas

**Starting with microservices.** Splitting before you know the domain creates wrong boundaries that are expensive to move. Modular monolith first.

**A shared database between services.** Then they are not independent: a schema change breaks several teams, and you have a distributed monolith.

**Chatty synchronous chains.** A request that needs A → B → C → D has the *product* of the availabilities and the *sum* of the latencies. Redesign with fewer hops, caching, or events.

**No timeouts** (or the library default of "infinite"). One slow service then freezes the callers' thread pools.

**Retrying everything.** Retrying non-idempotent operations duplicates side effects; retrying without backoff and limits turns a small outage into a large one (a *retry storm*). Retry only transient errors, a few times, with jitter.

**Retries at every layer.** If each of four layers retries three times, one failure becomes 81 requests. Retry at one level, usually the outermost caller.

**Distributed transactions with two-phase commit** across services: slow, fragile and mostly unsupported by modern stores. Use sagas.

**Ignoring partial failure** in the design: "what if the payment succeeds and the response is lost?" must have an answer for every remote call that changes state.

**Breaking API changes without versioning**, so that deploying one service breaks its consumers.

**Treating the network as reliable in tests.** Test failures deliberately (stop a dependency, add latency), a practice called **chaos engineering**.

**No observability.** Without correlation ids, metrics and traces, debugging a problem across eight services is guesswork.

**Too many tiny services.** Each service has a fixed cost (pipeline, monitoring, on-call, versioning). "Nanoservices" cost more than they bring.

**Clock assumptions.** Different machines have different clocks; order events by logical ids or sequence numbers, not by timestamps from different hosts.

## Under the hood

**What really happens in a remote call.** `client.send` resolves the host name (DNS), opens a TCP connection (a handshake, plus TLS negotiation for HTTPS, each adding round trips), writes the request, and waits for bytes. Each step can fail or stall independently: that is why the HTTP client offers separate **connect** and **request** timeouts, and why connection **pooling** and **keep-alive** matter. The server side has a bounded thread pool or event loop; when it is saturated, requests queue up and latency explodes long before CPU is exhausted (*Little's law*: concurrency = throughput × latency).

**Two generals and "exactly once".** If a client sends a request and the connection breaks before the answer arrives, it cannot know whether the server acted. Therefore networks can provide *at-most-once* (do not retry) or *at-least-once* (retry, possible duplicates) delivery, never exactly-once on their own; "exactly-once processing" is achieved by **at-least-once delivery plus idempotent processing**, which is what the idempotency key implements. The server must store the key and the result durably (and atomically with the change it protects), usually in the same database transaction, with an expiry.

**The CAP theorem.** In the presence of a network **P**artition a distributed data store must choose between **C**onsistency (every read sees the latest write) and **A**vailability (every request gets an answer). Most microservice data stores choose availability with eventual consistency; systems needing strict consistency (money in a ledger) keep that data in one service and one transactional store. (When there is no partition, the trade-off is latency versus consistency, the PACELC refinement.)

**Why a circuit breaker needs state and a clock.** The breaker is a small state machine guarded by a lock or atomics; real implementations count outcomes in a sliding window and are written to avoid contention, since every call passes through them. Open circuits are reported through metrics, so that operators see them.

**Backoff mathematics.** With exponential backoff and a cap, the delay before attempt *n* is about `min(cap, base * 2^n)`; "full jitter" picks a random value between 0 and that bound. Without jitter, clients that failed at the same moment retry at the same moments and hit the server in synchronised waves.

**Virtual threads and blocking calls.** In a thread-per-request server, a blocking remote call occupies a platform thread; with Java 21+ virtual threads (see [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics)) blocking is cheap, so the simple synchronous style scales to many concurrent calls, but timeouts and bulkheads (limits on concurrent calls per dependency) are still needed to protect the dependency and your memory.

## Best practices

* **Begin with a modular monolith**; extract a service for a reason (scaling, ownership, release cadence), along **business capabilities**, each with its own data.
* Put a **timeout on every remote call**, and decide the business meaning of failure for each one (fallback, error, queue for later).
* **Retry** only transient errors of **idempotent** operations (or use idempotency keys), with a limit, exponential backoff and jitter, at one layer.
* Use **circuit breakers and bulkheads** (Resilience4j) to contain failures; degrade gracefully.
* Use **sagas and events** for multi-service business transactions, and make every handler idempotent.
* Make APIs **backward compatible**, document them (OpenAPI), and test the contracts.
* Build in **observability** from the start: structured logs with correlation ids, metrics, traces, health checks.
* Automate everything: CI/CD, infrastructure as code, one command to run the system locally.
* Test failure: kill dependencies, slow them down, drop messages, and see what your system does.

## Practice

**Exercise 1.** A service calls another with a library default of "no timeout" and the other service stops answering. What happens to the caller, and what is the fix?

:::solution
Every call blocks a thread forever; the caller's thread pool fills up, new requests queue and time out, and the failure spreads upstream (a cascading failure). Fix: connect and request timeouts on all calls, a bulkhead (limit of concurrent calls per dependency), a circuit breaker and a sensible fallback.
:::

**Exercise 2.** Which of these operations may be retried automatically without any extra measures: `GET /orders/7`, `PUT /orders/7` (replace), `DELETE /orders/7`, `POST /orders` (create), `POST /payments`? How do you make the others safe?

:::solution
`GET`, `PUT` and `DELETE` are idempotent by definition and can be retried. `POST /orders` and `POST /payments` create new things on every call: make them safe with a client-generated **idempotency key** (header) that the server stores with the result, or by using a client-chosen id in a `PUT /orders/{uuid}`.
:::

**Exercise 3.** Extend the circuit-breaker sample: after the cool-down, if the trial call in the half-open state *fails*, the breaker must reopen immediately and restart the cool-down. Show it in a program with the service still down at the trial.

:::hint
The existing code already reopens when `state == HALF_OPEN` and the call fails; you only need to demonstrate it, printing the state and the number of real calls before and after the trial.
:::

:::solution
```java title="A failed trial reopens the circuit" 
import java.util.function.LongSupplier;
import java.util.function.Supplier;

public class Main {
    enum State { CLOSED, OPEN, HALF_OPEN }

    static class CircuitBreaker {
        private State state = State.CLOSED;
        private int failures;
        private long openedAt;
        private final LongSupplier clock;

        CircuitBreaker(LongSupplier clock) {
            this.clock = clock;
        }

        <T> T call(Supplier<T> action, Supplier<T> fallback) {
            if (state == State.OPEN) {
                if (clock.getAsLong() - openedAt >= 1_000) {
                    state = State.HALF_OPEN;
                } else {
                    return fallback.get();
                }
            }
            try {
                T result = action.get();
                state = State.CLOSED;
                failures = 0;
                return result;
            } catch (RuntimeException e) {
                failures++;
                if (state == State.HALF_OPEN || failures >= 2) {
                    state = State.OPEN;
                    openedAt = clock.getAsLong();
                }
                return fallback.get();
            }
        }
    }

    static long now = 0;
    static int realCalls = 0;

    static String failing() {
        realCalls++;
        throw new IllegalStateException("down");
    }

    public static void main(String[] args) {
        CircuitBreaker breaker = new CircuitBreaker(() -> now);
        breaker.call(Main::failing, () -> "fallback");
        breaker.call(Main::failing, () -> "fallback");                    // opens
        System.out.println("opened, real calls " + realCalls + ", state " + breaker.state);

        now = 1_000;
        breaker.call(Main::failing, () -> "fallback");                    // the trial call fails
        System.out.println("after failed trial: real calls " + realCalls + ", state " + breaker.state);

        now = 1_500;
        breaker.call(Main::failing, () -> "fallback");                    // only 500 ms since the reopening
        System.out.println("500 ms later: real calls " + realCalls + " (no new call), state " + breaker.state);
    }
}
```
```output
opened, real calls 2, state OPEN
after failed trial: real calls 3, state OPEN
500 ms later: real calls 3 (no new call), state OPEN
```
The cool-down restarts at the time of the failed trial, so the dead service is probed once per cool-down period instead of being hammered.
:::

**Exercise 4.** A "place order" use case touches three services (orders, payments, inventory), each with its own database. A colleague proposes a single transaction across all three databases. Give two reasons against it and the alternative.

:::solution
Two-phase commit across services needs all participants to be available and hold locks while coordinating, which couples their availability and hurts latency and scalability; many modern stores and message brokers do not support it. Instead, use a **saga**: local transactions with compensating actions (orchestrated or event-driven), accept eventual consistency, make steps idempotent, and design the business states (`PENDING`, `CONFIRMED`, `CANCELLED`) so users see a sensible intermediate state.
:::

**Mini-challenge: retry with a budget.** Write a `retry(Supplier<T>, maxAttempts, baseDelayMillis)` helper that retries on `IllegalStateException` with exponential delays (without jitter, so it is testable), records the delays it chose in a list instead of sleeping, and rethrows the last exception when the attempts are used up. Demonstrate success on the third attempt and failure after three attempts, printing the recorded delays.

:::solution
```java title="Retry with exponential delays" 
import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

public class Main {
    static <T> T retry(Supplier<T> action, int maxAttempts, long baseDelayMillis, List<Long> delays) {
        long delay = baseDelayMillis;
        for (int attempt = 1; ; attempt++) {
            try {
                return action.get();
            } catch (IllegalStateException e) {
                if (attempt == maxAttempts) {
                    throw e;
                }
                delays.add(delay);                    // a real implementation would sleep here
                delay *= 2;
            }
        }
    }

    static int calls;

    static String flaky(int succeedOnCall) {
        calls++;
        if (calls < succeedOnCall) {
            throw new IllegalStateException("attempt " + calls + " failed");
        }
        return "ok on attempt " + calls;
    }

    public static void main(String[] args) {
        List<Long> delays = new ArrayList<>();
        calls = 0;
        System.out.println(retry(() -> flaky(3), 4, 100, delays) + ", delays " + delays);

        delays.clear();
        calls = 0;
        try {
            retry(() -> flaky(99), 3, 100, delays);
        } catch (IllegalStateException e) {
            System.out.println("gave up: " + e.getMessage() + ", delays " + delays);
        }
    }
}
```
```output
ok on attempt 3, delays [100, 200]
gave up: attempt 3 failed, delays [100, 200]
```
With three attempts there are only two waits. The caller sees the *last* failure, which usually carries the most recent information about the problem.
:::

## Quick quiz

**1.** Why should a system usually start as a monolith?

:::answer
Because service boundaries are hard to get right before you understand the domain, and microservices add operational and distributed-systems complexity; a modular monolith can be split later along proven boundaries.
:::

**2.** What does an idempotency key protect against?

:::answer
Duplicate side effects when a request is retried (or delivered twice): the server stores the key and the result, and replays the stored result instead of executing the operation again.
:::

**3.** Describe the three states of a circuit breaker.

:::answer
Closed: calls pass through and failures are counted. Open: calls fail immediately (fallback) for a cool-down period. Half-open: a trial call is allowed; success closes the circuit, failure opens it again.
:::

**4.** Why is a database shared between services an anti-pattern?

:::answer
It couples the services at the schema level (changes break others, nobody owns the data), removes the freedom to change storage independently and defeats independent deployment.
:::

**5.** What is a saga?

:::answer
A sequence of local transactions across services where each step has a compensating action to undo it if a later step fails, giving eventual consistency without a distributed transaction.
:::

## Interview corner

* Monolith versus microservices: when and why? What are the downsides? (Extremely common.)
* How do services communicate? Synchronous versus asynchronous? REST versus gRPC versus messaging? (Very common.)
* How do you handle failures in service calls? (Very common.) *Timeouts, retries with backoff, circuit breaker, bulkhead, fallback.*
* What is idempotency and how do you implement it? (Very common.)
* How do you handle transactions across services? (Very common.) *Saga, outbox, eventual consistency; why not 2PC.*
* What is the CAP theorem? Explain eventual consistency. (Common.)
* What is an API gateway, service discovery, and a config server? (Common.)
* How do you monitor and debug a microservice system? *Correlation ids, tracing, metrics, centralised logs.*
* How do you version APIs and deploy without downtime? *Backward-compatible changes, blue-green/canary/rolling deployments.*
* What is the outbox pattern? CQRS? Event sourcing? (Senior.)

## Summary

* **Microservices** split a system into independently deployable services with their own data, trading in-process simplicity for organisational independence; start modular and extract on need.
* Every network call can fail, stall, duplicate or lose its answer; design each remote interaction for that.
* Core defences: **timeouts**, **retries with backoff and jitter**, **idempotency keys**, **circuit breakers**, **fallbacks**, **bulkheads**.
* Business transactions across services are **sagas** with compensations and **eventual consistency**, not distributed ACID transactions.
* Keep service data private, APIs compatible and observable (logs, metrics, traces), and test failures on purpose.

Next: [Messaging, Containers and Deployment](lesson:messaging-containers-and-deployment).

## References

* Sam Newman, *Building Microservices*, 2nd edition (book) and *Monolith to Microservices* (book)
* Martin Fowler and James Lewis, [Microservices](https://martinfowler.com/articles/microservices.html)
* Chris Richardson, [microservices.io: patterns (saga, outbox, circuit breaker, ...)](https://microservices.io/patterns/index.html)
* Michael Nygard, *Release It!*, 2nd edition (book): the origin of the circuit breaker and bulkhead patterns in practice
* [Resilience4j documentation](https://resilience4j.readme.io/docs/getting-started)
* [Fallacies of distributed computing](https://en.wikipedia.org/wiki/Fallacies_of_distributed_computing)
* Martin Kleppmann, *Designing Data-Intensive Applications* (book)
