---
category: System Design Basics
---

## How do you approach a system design interview question?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: microservices-and-distributed-systems

Follow a repeatable structure and say it out loud:

1. **Clarify requirements**: functional (what must it do) and non-functional (scale, latency, availability, consistency). Ask for numbers: users, requests per second, data size, read/write ratio.
2. **Estimate**: back-of-the-envelope load and storage (for example 100 million writes a day is roughly 1,200 writes per second on average, several times that at peak).
3. **Sketch the API and data model**, then a simple end-to-end design that works for one user.
4. **Scale the bottlenecks**: cache, replicate, partition, queue; name the trade-off of each choice.
5. **Cover failure and operations**: what happens when a node, a dependency or a region fails; monitoring; security.

### Tips
Interviewers grade your reasoning and trade-offs, not a "correct" diagram. Start simple, make decisions explicit ("I choose X because reads dominate, the cost is Y") and invite their steering.

## Explain the CAP theorem and what it means in practice.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CONCEPT
lesson: microservices-and-distributed-systems

In a distributed data store, during a **network partition** you must choose between **consistency** (every read sees the latest write, or an error) and **availability** (every request gets an answer, possibly stale). Partitions cannot be ruled out in a real network, so the real choice is C or A *when a partition happens*. A refinement, **PACELC**: even without partitions there is a trade-off between latency and consistency. Practical reading: payment ledgers favour consistency (reject rather than be wrong); shopping-cart browsing, feeds and counters often favour availability with **eventual consistency**.

## How would you scale a database?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: jdbc-and-relational-databases

Climb the ladder only as far as needed: (1) **indexes and query tuning**, and bigger hardware (vertical scaling); (2) **caching** hot reads; (3) **read replicas** to spread reads (replication lag means reads can be slightly stale, so read your own writes from the primary); (4) **partitioning / sharding** by a key (user id, tenant) to spread writes and data, at the cost of cross-shard queries and transactions, and rebalancing; (5) separate stores for separate needs (search engine, analytics warehouse, object storage for files). Pick shard keys that spread load evenly and match the main access pattern; avoid hot keys.

## What are the common caching strategies and their risks?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: sets-and-maps-in-depth

**Cache-aside** (most common): the application checks the cache, on a miss reads the database and fills the cache. **Write-through**: writes go to the cache and the database together (consistent, slower writes). **Write-behind**: write to the cache and persist later (fast, risk of loss). Always set a **TTL** and decide how to **invalidate** on updates (the hard part). Risks: stale data, **cache stampede** (many requests rebuild an expired hot key at once; fix with request coalescing, locks or jittered TTLs), **cache penetration** (queries for keys that do not exist; cache the "not found" result), and treating the cache as the source of truth.

## What does a load balancer do, and what algorithms does it use?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: microservices-and-distributed-systems

A load balancer spreads requests over several servers, removes unhealthy ones using **health checks**, and lets you deploy and scale without downtime. Common algorithms: round robin, weighted round robin, **least connections**, and hashing (by client or key, for stickiness). It can work at layer 4 (TCP) or layer 7 (HTTP, with routing by path or header and TLS termination). For stateless services any server can answer; if state is kept in the server's memory ("sticky sessions") scaling and failover get harder, so keep state in a shared store. The balancer itself must not be a single point of failure (run several).

## Design a URL shortener at scale.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: microservices-and-distributed-systems

**Requirements**: create a short link, redirect fast, 100 million new links a month, reads about 100 times writes (about 40,000 redirects per second at the peak is plausible). **API**: `POST /links {url}` and `GET /{code}` answering `301/302`. **Data**: `code → url` (key-value; tiny rows). **Code generation**: Base62 of a unique id (see the code-level design question); get ids from a database sequence, or have each app server lease a block of ids so it needs no coordination per request. **Reads**: put a **cache** (most traffic hits a small set of hot links) in front of the store; use `302` if you need analytics or expiry, `301` lets browsers cache. **Scaling**: shard the key-value store by code, replicate for availability. **Extras**: expiry, custom aliases, abuse scanning, click counting through an asynchronous queue so redirects are never slowed.

### Follow-ups
How do you avoid guessable codes? What if one link goes viral? (Cache and CDN.) How would you count clicks reliably?

## How do you design a REST API well?
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: capstone-task-manager-rest-api

Model **resources** with nouns and plural names (`/tasks`, `/tasks/42`), use HTTP methods for the verbs, and return the right status codes (`201` + `Location` on create, `400` for invalid input, `404`, `409` for conflicts, `422` for semantic validation problems if you use it). Be consistent with one error format (`application/problem+json`). Make **writes idempotent** where retries are likely, **paginate** list endpoints (page or cursor, with a maximum size), allow filtering and sorting through query parameters, and **version** deliberately (a path or header) so that you can evolve. Validate at the boundary, never expose entities directly (use DTOs), authenticate and authorise every call, and rate-limit.

## What is the difference between horizontal and vertical scaling, and what makes a service easy to scale horizontally?
level: BEGINNER
frequency: COMMON
kind: CONCEPT
lesson: microservices-and-distributed-systems

**Vertical**: a bigger machine (simple, but limited and a single point of failure). **Horizontal**: more machines behind a load balancer (nearly unlimited, adds redundancy, but needs a distributed design). A service scales horizontally when it is **stateless** (session and data in shared stores, not local memory or disk), instances are interchangeable and disposable (configuration from the environment, fast start, graceful shutdown), and work is divided without a global lock (partitioned data, queues).

## How would you design a system that must not lose or duplicate payments?
level: ADVANCED
frequency: COMMON
kind: DESIGN
lesson: messaging-containers-and-deployment

Treat every step as something that can fail and be retried. Give each payment a client-generated **idempotency key** and store it with the result in the same database transaction as the state change, so a retry returns the original outcome instead of charging again. Record state transitions in a durable log or table (`CREATED → AUTHORISED → CAPTURED`), and use the **outbox pattern** to publish events atomically with the state change. For several services use a **saga** with compensating actions (refund) rather than distributed transactions. Add **reconciliation** jobs that compare your records with the payment provider's, because timeouts leave the true outcome unknown. Store money as integer minor units, and audit everything.

## What should you monitor in a production service?
level: INTERMEDIATE
frequency: COMMON
kind: CONCEPT
lesson: logging-in-java

Cover the three pillars: **metrics** (numbers over time), **logs** (events with context, structured, with a correlation id), and **traces** (one request across services). Start with the **four golden signals**: latency (watch percentiles such as p95 and p99, not just the average), traffic, errors and saturation (CPU, memory, thread pools, connection pools, queue depth). For a JVM service add heap use and GC pauses, thread counts, and connection-pool usage. Alert on symptoms users feel (error rate, latency against an SLO), not on every internal cause, and keep runbooks for each alert. Add health endpoints (liveness and readiness) for the orchestrator.
