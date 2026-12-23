---
title: Networking and the HTTP Client
description: Learn the basics of TCP/IP networking in Java with URI, sockets and ServerSocket, and call web services with the modern java.net.http HttpClient, including timeouts, async requests, status handling and a loopback test server.
difficulty: ADVANCED
estimatedTime: 90
order: 49
---

## Why this matters

Almost every modern program talks over a network: it calls REST APIs, reads from message brokers, serves web requests, queries a database server. Frameworks hide much of it, but production problems (timeouts, connection resets, "works locally, fails in the cloud", slow DNS, a call that hangs forever) are solved only by people who understand what happens underneath. Java's `java.net` package has offered sockets since version 1.0, and since Java 11 the **`java.net.http.HttpClient`** has replaced the clumsy `HttpURLConnection`. In interviews you will be asked what happens when you type a URL into a browser, what a socket is, and how to make a robust HTTP call.

## Prerequisites

* [Files and IO with NIO.2](lesson:files-io-and-nio2): sockets are read and written through streams.
* [Threads and Concurrency Basics](lesson:threads-and-concurrency-basics): servers handle clients concurrently.
* [Executors, Futures and CompletableFuture](lesson:executors-and-completablefuture): `sendAsync` returns a `CompletableFuture`.
* [Exceptions](lesson:exceptions): networking fails often, and in many ways.

## Concept: The network in five minutes

* An **IP address** identifies a machine (`192.168.1.20`, or IPv6 `::1`), a **host name** (`example.com`) is translated to one by **DNS**. The **loopback address** `127.0.0.1` (`localhost`) always means "this machine", which is why tests and the examples below use it.
* A **port** (0 to 65535) identifies a program on that machine. Ports below 1024 are reserved for well-known services (HTTP 80, HTTPS 443). Port `0` in a bind request means "choose a free one".
* **TCP** provides a reliable, ordered **stream of bytes** between two endpoints (a connection), **UDP** sends independent, unreliable packets (`DatagramSocket`). HTTP runs on TCP.
* A **socket** is one endpoint of a connection. A server creates a `ServerSocket` bound to a port and calls `accept()` for each client; a client creates a `Socket(host, port)`. Both then get an `InputStream` and an `OutputStream`.

## Concept: HTTP in one page

HTTP is a text-based request and response protocol:

```text
GET /hello?name=Ada HTTP/1.1          request line: method, path and query, version
Host: example.com                     headers
Accept: text/plain

(empty line, then an optional body)

HTTP/1.1 200 OK                       response: status line
Content-Type: text/plain              headers
Content-Length: 10

Hello, Ada                            body
```

* **Methods**: `GET` (read), `POST` (create/submit), `PUT` (replace), `PATCH` (partial update), `DELETE`. `GET`, `PUT` and `DELETE` are meant to be *idempotent* (repeating them has the same effect as doing them once).
* **Status codes**: `2xx` success (200 OK, 201 Created, 204 No Content), `3xx` redirect, `4xx` client error (400, 401, 403, 404, 429), `5xx` server error (500, 502, 503, 504).
* Bodies are bytes; the `Content-Type` header says how to interpret them (`application/json`, `text/plain; charset=utf-8`).

## Concept: HttpClient

`java.net.http.HttpClient` (Java 11) supports HTTP/1.1 and HTTP/2, synchronous and asynchronous calls, redirects, timeouts, cookies, proxies, TLS, and WebSockets. The pieces:

* **`HttpClient`**: build once with `HttpClient.newBuilder()...build()` and **reuse** it (it owns a connection pool and threads).
* **`HttpRequest`**: immutable, built with `HttpRequest.newBuilder(uri)`: method, headers, body publisher (`BodyPublishers.ofString`), per-request `timeout`.
* **`HttpResponse<T>`**: `statusCode()`, `headers()`, `body()`, whose type `T` is decided by a **`BodyHandler`** (`ofString()`, `ofByteArray()`, `ofFile(path)`, `ofLines()`, `ofInputStream()`).
* `client.send(request, handler)` blocks; `client.sendAsync(...)` returns a `CompletableFuture<HttpResponse<T>>`.

**A non-2xx status is not an exception.** `send` returns normally for 404 or 500; you must check `statusCode()`. Exceptions mean the exchange itself failed (`IOException`, `HttpTimeoutException`, `ConnectException`, `InterruptedException`).

## Code examples

### URIs and encoding

```java title="Taking a URI apart"
import java.net.URI;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

public class Main {
    public static void main(String[] args) {
        URI uri = URI.create("https://user@example.com:8443/a/b?q=java+lang&x=1#top");
        System.out.println(uri.getScheme() + " " + uri.getHost() + " " + uri.getPort());
        System.out.println(uri.getPath() + " | " + uri.getQuery() + " | " + uri.getFragment());

        URI base = URI.create("https://example.com/a/b/");
        System.out.println(base.resolve("c"));
        System.out.println(base.resolve("../c"));
        System.out.println(base.resolve("/root"));

        String encoded = URLEncoder.encode("a b&c=é", StandardCharsets.UTF_8);
        System.out.println(encoded);
        System.out.println(URLDecoder.decode(encoded, StandardCharsets.UTF_8));
    }
}
```
```output
https example.com 8443
/a/b | q=java+lang&x=1 | top
https://example.com/a/b/c
https://example.com/a/c
https://example.com/root
a+b%26c%3D%C3%A9
a b&c=é
```
> A URI splits into scheme, host, port, path, query and fragment, and resolve works like links in a web page. getQuery() decodes %XX escapes (but not +, which only form decoding treats as a space), so use getRawQuery() when you must split on & before decoding. URLEncoder is meant for query parameters and form data: spaces become +, and reserved characters become %XX of their UTF-8 bytes. Never build URLs by concatenating unencoded user input; that is how injection bugs start.

### A TCP echo server and client

```java title="Sockets: one server, one client"
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

public class Main {
    public static void main(String[] args) throws Exception {
        try (ServerSocket server = new ServerSocket(0, 50, InetAddress.getLoopbackAddress())) {
            int port = server.getLocalPort();                  // the OS chose a free port

            Thread serverThread = new Thread(() -> {
                try (Socket client = server.accept();
                     BufferedReader in = new BufferedReader(new InputStreamReader(client.getInputStream(), StandardCharsets.UTF_8));
                     PrintWriter out = new PrintWriter(client.getOutputStream(), true, StandardCharsets.UTF_8)) {
                    String line = in.readLine();
                    out.println("echo: " + line);
                } catch (IOException e) {
                    System.out.println("server error " + e);
                }
            });
            serverThread.start();

            try (Socket socket = new Socket(InetAddress.getLoopbackAddress(), port);
                 BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
                 PrintWriter out = new PrintWriter(socket.getOutputStream(), true, StandardCharsets.UTF_8)) {
                socket.setSoTimeout(5_000);                   // never wait forever
                out.println("hello");
                System.out.println(in.readLine());
            }
            serverThread.join();
        }
    }
}
```
```output
echo: hello
```
> The server binds to the loopback address with port 0 and learns the real port from getLocalPort. accept() blocks until a client connects, and returns a Socket for that one client. Both sides wrap the socket's raw byte streams in readers and writers with an explicit charset, and the protocol here is "one line in, one line out". Autoflush (the true argument) matters: without flush the text sits in a buffer and both sides wait for each other forever. setSoTimeout makes a blocked read fail with SocketTimeoutException after the limit instead of hanging. A real server would loop on accept() and hand every client to a thread (or, with Java 21, a virtual thread).

### A local HTTP server for experiments

```java title="HttpServer and HttpClient on loopback"
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;

public class Main {
    static void reply(HttpExchange exchange, int status, String text) throws IOException {
        byte[] body = text.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "text/plain; charset=utf-8");
        exchange.sendResponseHeaders(status, body.length);
        try (var out = exchange.getResponseBody()) {
            out.write(body);
        }
    }

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/hello", exchange -> {
            String query = exchange.getRequestURI().getQuery();
            String name = query != null && query.startsWith("name=") ? query.substring(5) : "world";
            reply(exchange, 200, "Hello, " + name);
        });
        server.start();

        try {
            String base = "http://127.0.0.1:" + server.getAddress().getPort();
            HttpClient client = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

            HttpRequest request = HttpRequest.newBuilder(URI.create(base + "/hello?name=Ada")).GET().build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            System.out.println(response.statusCode());
            System.out.println(response.body());
            System.out.println(response.headers().firstValue("content-type").orElse("none"));

            HttpResponse<String> missing = client.send(
                    HttpRequest.newBuilder(URI.create(base + "/nothing")).build(),
                    HttpResponse.BodyHandlers.ofString());
            System.out.println("status for unknown path: " + missing.statusCode());
        } finally {
            server.stop(0);
        }
    }
}
```
```output
200
Hello, Ada
text/plain; charset=utf-8
status for unknown path: 404
```
> The JDK includes a tiny HTTP server (module jdk.httpserver) that is perfect for tests, demos and examples like this one, because it needs no internet and no framework. A context maps a path to a handler. The client sends a GET and gets a response object; the body type is chosen by the BodyHandler. A 404 comes back as a normal response, not as an exception, so you must look at statusCode(). Header names are case-insensitive. The server must be stopped in a finally block, or its thread keeps the JVM alive.

### POST with a body and custom headers

```java title="Sending data"
import com.sun.net.httpserver.HttpServer;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;

public class Main {
    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/shout", exchange -> {
            if (!exchange.getRequestMethod().equals("POST")) {
                exchange.sendResponseHeaders(405, -1);                   // -1: no body
                exchange.close();
                return;
            }
            String input = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            String token = exchange.getRequestHeaders().getFirst("X-Token");
            byte[] output = (input.toUpperCase() + " (token " + token + ")").getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(201, output.length);
            exchange.getResponseBody().write(output);
            exchange.close();
        });
        server.start();

        try {
            URI uri = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/shout");
            HttpClient client = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

            HttpRequest post = HttpRequest.newBuilder(uri)
                    .header("X-Token", "abc123")
                    .header("Content-Type", "text/plain; charset=utf-8")
                    .POST(HttpRequest.BodyPublishers.ofString("quiet please"))
                    .build();
            HttpResponse<String> response = client.send(post, HttpResponse.BodyHandlers.ofString());
            System.out.println(response.statusCode() + " " + response.body());

            HttpResponse<String> wrongMethod = client.send(HttpRequest.newBuilder(uri).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            System.out.println(wrongMethod.statusCode() + " body length " + wrongMethod.body().length());
        } finally {
            server.stop(0);
        }
    }
}
```
```output
201 QUIET PLEASE (token abc123)
405 body length 0
```
> The request is immutable and built fluently: headers, the method and a body publisher. A publisher can turn a String, a byte array, a file or an InputStream into the request body. The server reads headers and the body from the exchange. Status 201 means "created" and 405 "method not allowed". In real services the body would be JSON, produced and parsed with a library such as Jackson or Gson (the JDK has no built-in JSON parser).

### Timeouts

```java title="Never call the network without a timeout"
import com.sun.net.httpserver.HttpServer;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;

public class Main {
    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/slow", exchange -> {
            try {
                Thread.sleep(1_000);                                 // a slow back end
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            exchange.sendResponseHeaders(200, -1);
            exchange.close();
        });
        server.start();

        try {
            HttpClient client = HttpClient.newBuilder()
                    .version(HttpClient.Version.HTTP_1_1)
                    .connectTimeout(Duration.ofSeconds(2))
                    .build();
            HttpRequest request = HttpRequest.newBuilder(
                            URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/slow"))
                    .timeout(Duration.ofMillis(100))
                    .build();
            try {
                client.send(request, HttpResponse.BodyHandlers.discarding());
                System.out.println("unexpectedly fast");
            } catch (HttpTimeoutException e) {
                System.out.println("gave up after 100 ms: " + e.getClass().getSimpleName());
            }
        } finally {
            server.stop(0);
        }
    }
}
```
```output
gave up after 100 ms: HttpTimeoutException
```
> There are two timeouts: connectTimeout on the client (time to establish the TCP connection) and timeout on each request (time until the response arrives). Without them a slow or unresponsive server can block your threads forever, and a hanging dependency then brings down your whole service. Choose values from the service's expected behaviour, and combine them with retries (with backoff) only for idempotent requests.

### Several requests at once

```java title="sendAsync and CompletableFuture"
import com.sun.net.httpserver.HttpServer;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CompletableFuture;

public class Main {
    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/square", exchange -> {
            int n = Integer.parseInt(exchange.getRequestURI().getQuery().substring(2));   // "n=7"
            byte[] body = String.valueOf(n * n).getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();

        try {
            String base = "http://127.0.0.1:" + server.getAddress().getPort();
            HttpClient client = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

            List<CompletableFuture<String>> futures = List.of(3, 4, 5).stream()
                    .map(n -> HttpRequest.newBuilder(URI.create(base + "/square?n=" + n)).build())
                    .map(request -> client.sendAsync(request, HttpResponse.BodyHandlers.ofString())
                            .thenApply(HttpResponse::body))
                    .toList();

            System.out.println(futures.stream().map(CompletableFuture::join).toList());
        } finally {
            server.stop(0);
        }
    }
}
```
```output
[9, 16, 25]
```
> sendAsync returns immediately with a CompletableFuture, so all three requests are in flight at the same time; the stream is collected into a list first so that no request waits for the previous one (see the executor lesson). The results are read in the original order. With virtual threads (Java 21) plain blocking send calls in many threads are equally scalable, and often simpler to read.

### Handling responses properly

```java title="Status codes are your job"
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class Main {
    static String fetch(HttpClient client, URI uri) throws IOException, InterruptedException {
        HttpResponse<String> response = client.send(HttpRequest.newBuilder(uri).build(),
                HttpResponse.BodyHandlers.ofString());
        int status = response.statusCode();
        if (status >= 200 && status < 300) {
            return response.body();
        }
        if (status == 404) {
            return "not found";
        }
        throw new IOException("unexpected status " + status + " from " + uri.getPath());
    }

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/ok", exchange -> {
            byte[] body = "fine".getBytes();
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.createContext("/boom", exchange -> {
            exchange.sendResponseHeaders(503, -1);
            exchange.close();
        });
        server.start();

        try {
            String base = "http://127.0.0.1:" + server.getAddress().getPort();
            HttpClient client = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

            System.out.println(fetch(client, URI.create(base + "/ok")));
            System.out.println(fetch(client, URI.create(base + "/unknown")));
            try {
                fetch(client, URI.create(base + "/boom"));
            } catch (IOException e) {
                System.out.println(e.getMessage());
            }
        } finally {
            server.stop(0);
        }
    }
}
```
```output
fine
not found
unexpected status 503 from /boom
```
> A single method decides what each class of status means for the caller: success returns the body, an expected 404 becomes a value, and everything else becomes an exception. Real clients usually add retries for 429 and 503 (reading the Retry-After header), authentication handling for 401, and logging of the request path and status.

## Common mistakes and gotchas

**No timeouts.** The default is "wait forever". Always set connect and request timeouts, and socket timeouts for raw sockets.

**Treating 4xx and 5xx as exceptions.** `HttpClient` does not throw for them; check the status code.

**Creating a new `HttpClient` per request.** It owns a connection pool and threads; build one and share it (it is thread-safe).

**Not closing sockets and streams.** Leaks file descriptors ("Too many open files"). Use try-with-resources.

**Forgetting to flush.** Buffered output never reaches the peer, and both sides wait. Use autoflush or call `flush()`.

**Assuming a `read` returns a whole message.** TCP is a stream of bytes with no message boundaries: `read` may return part of a message, or two. Use a framing rule (line, length prefix, HTTP `Content-Length`).

**Blocking the accept loop.** Handling a client inside the loop that calls `accept()` serves one client at a time. Hand each connection to another thread or an executor.

**Default charsets.** Always specify `StandardCharsets.UTF_8` for text on sockets and HTTP bodies.

**Building URLs and query strings by hand.** Encode parameters with `URLEncoder` (or build the URI with a library), and never put secrets in URLs (they end up in logs).

**Unvalidated user-supplied URLs.** Server-side request forgery (SSRF): the server calls internal addresses on behalf of an attacker. Validate hosts, restrict schemes and networks.

**DNS and connection caching surprises.** The JVM caches DNS results (the `networkaddress.cache.ttl` property); a service that moves IP addresses may be called at the old address.

**Retrying non-idempotent requests blindly.** A retried `POST` can create duplicates; use idempotency keys.

**Using the legacy `HttpURLConnection`** or `URL.openStream()` in new code. They are harder to use and lack timeouts by default.

**Plain HTTP in production.** Use TLS (`https://`); `HttpClient` verifies certificates by default, so do not disable that to "make an error go away".

**Testing against the real internet.** Flaky and slow. Use a local server (`HttpServer`, WireMock, MockWebServer) or a test double for the client.

## Under the hood

**What happens on `new Socket(host, port)`.** The host name is resolved to an IP address (DNS, possibly cached), the operating system opens a TCP connection with a three-way handshake (SYN, SYN-ACK, ACK), and the Java object wraps a file descriptor. Writes go to a kernel send buffer and reads come from a receive buffer; TCP retransmits lost packets and delivers bytes in order. Closing sends a FIN; the other side sees end-of-stream (`read` returns -1).

**Blocking I/O and threads.** A classic `Socket` read blocks the calling thread until data arrives. A thread-per-connection server is the simplest design and, with **virtual threads**, it scales to hundreds of thousands of connections, because a blocked virtual thread releases its carrier thread (the socket implementation was rewritten in Java 13 to make this possible). Before that, servers used **NIO**: a `Selector` (backed by `epoll`, `kqueue` or IOCP) watches many non-blocking `SocketChannel`s from one thread, the model of Netty, Vert.x and Spring WebFlux.

**What `HttpClient` does.** It keeps a selector thread and a pool of connections, per host, reuses them with HTTP/1.1 keep-alive (or multiplexes streams over one HTTP/2 connection), and negotiates HTTP/2 through TLS ALPN (or an upgrade on plain HTTP). `send` is implemented as `sendAsync(...).get()` with timeout handling. Response bodies are processed by a `BodySubscriber`, so large downloads can be streamed with `ofInputStream` or `ofFile` without loading everything into memory.

**TLS.** For `https`, the client performs a handshake with the server, validates its certificate chain against the JDK's trust store (`cacerts`), checks the host name, and agrees on keys; everything after that is encrypted. Custom trust stores and client certificates are configured through `SSLContext`.

**`HttpServer` in the JDK** is a simple thread-pool based server meant for tooling and tests (the default executor runs handlers on the thread that accepts the request unless you call `setExecutor`). Production servers are Tomcat, Jetty, Undertow or Netty, usually through a framework such as Spring Boot.

**HTTP/1.1 versus HTTP/2 versus HTTP/3.** HTTP/1.1 uses one request at a time per connection (browsers open several), HTTP/2 multiplexes many streams over one connection with header compression, HTTP/3 runs over QUIC (UDP). The Java client supports 1.1 and 2; the examples force 1.1 because the small test server speaks only that.

**Idempotency and retries.** The HTTP specification defines which methods are safe and idempotent, and proxies, load balancers and clients rely on it when they retry after a connection failure.

## Best practices

* **Always set timeouts** (connect, request, socket) and decide what happens on expiry.
* **Reuse one `HttpClient`**, configure it once (version, timeouts, redirects, executor).
* **Check the status code**; translate failures into meaningful exceptions with the URL and status in the message.
* **Close everything** with try-with-resources; **specify UTF-8** explicitly.
* **Encode** query parameters and path segments; never trust user-supplied URLs.
* **Retry only idempotent calls**, with exponential backoff, jitter and a retry limit; consider a circuit breaker (Resilience4j) for dependencies that fail.
* **Use HTTPS**; leave certificate and host-name verification on.
* Prefer **virtual threads or `sendAsync`** over fixed pools of blocked threads.
* Use a **JSON library** (Jackson) for bodies, and a framework (Spring, Jakarta REST) for servers.
* **Test offline** with a local server or a mock, and log method, URL (without secrets), status and duration for every outgoing call.

## Practice

**Exercise 1.** Print the scheme, host and the decoded query value `city` of `https://api.example.com/weather?city=New%20York&unit=c` using only `URI`.

:::solution
```java
import java.net.URI;

public class Main {
    public static void main(String[] args) {
        URI uri = URI.create("https://api.example.com/weather?city=New%20York&unit=c");
        System.out.println(uri.getScheme() + " " + uri.getHost());

        for (String pair : uri.getRawQuery().split("&")) {
            String[] parts = pair.split("=", 2);
            if (parts[0].equals("city")) {
                System.out.println(java.net.URLDecoder.decode(parts[1], java.nio.charset.StandardCharsets.UTF_8));
            }
        }
    }
}
```
```output
https api.example.com
New York
```
The raw query is split on `&` first and each value is decoded afterwards; decoding first would break values that contain an encoded `&` (`%26`).
:::

**Exercise 2.** Write a loopback socket server that reads one line containing a number and replies with the number doubled, and a client that sends `21`. Print the reply.

:::solution
```java
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;

public class Main {
    public static void main(String[] args) throws Exception {
        try (ServerSocket server = new ServerSocket(0, 10, InetAddress.getLoopbackAddress())) {
            Thread serverThread = new Thread(() -> {
                try (Socket client = server.accept();
                     BufferedReader in = new BufferedReader(new InputStreamReader(client.getInputStream()));
                     PrintWriter out = new PrintWriter(client.getOutputStream(), true)) {
                    int number = Integer.parseInt(in.readLine().trim());
                    out.println(number * 2);
                } catch (IOException e) {
                    System.out.println("server error " + e);
                }
            });
            serverThread.start();

            try (Socket socket = new Socket(InetAddress.getLoopbackAddress(), server.getLocalPort());
                 BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
                 PrintWriter out = new PrintWriter(socket.getOutputStream(), true)) {
                socket.setSoTimeout(5_000);
                out.println("21");
                System.out.println(in.readLine());
            }
            serverThread.join();
        }
    }
}
```
```output
42
```
:::

**Exercise 3.** Why does this client hang forever against a server that waits for a complete line, and what is the one-line fix?

```java no-run
PrintWriter out = new PrintWriter(socket.getOutputStream());
out.println("hello");
String reply = in.readLine();
```

:::solution
`PrintWriter` without autoflush buffers the text: "hello" never leaves the client's buffer, so the server keeps waiting for the line, and the client keeps waiting for the reply. Create the writer with autoflush (`new PrintWriter(socket.getOutputStream(), true)`) or call `out.flush()` after the `println`. Setting `socket.setSoTimeout(...)` additionally turns such a deadlock into a `SocketTimeoutException` instead of an eternal hang.
:::

**Exercise 4.** Start a local `HttpServer` with a `/time-left` context that answers `42`, call it with `HttpClient` and print the status code and the body as an integer plus one.

:::solution
```java
import com.sun.net.httpserver.HttpServer;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class Main {
    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/time-left", exchange -> {
            byte[] body = "42".getBytes();
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
        try {
            HttpClient client = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();
            URI uri = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/time-left");
            HttpResponse<String> response = client.send(HttpRequest.newBuilder(uri).build(),
                    HttpResponse.BodyHandlers.ofString());
            System.out.println(response.statusCode() + " " + (Integer.parseInt(response.body()) + 1));
        } finally {
            server.stop(0);
        }
    }
}
```
```output
200 43
```
:::

**Exercise 5.** A service calls a partner API with `client.send(request, ...)` and sometimes freezes for minutes. List three changes that make it robust.

:::solution
(1) Add a **request timeout** (`HttpRequest.newBuilder(...).timeout(Duration.ofSeconds(5))`) and a connect timeout on the client, so a slow partner cannot hold threads. (2) **Check the status code** and handle 429/5xx explicitly: retry idempotent calls a limited number of times with exponential backoff and jitter, then fail with a clear message. (3) Protect the rest of the system: a **circuit breaker** or bulkhead (for example a `Semaphore` limiting concurrent calls), a shared `HttpClient`, and logging of duration and status so that the slowdown is visible in monitoring.
:::

**Mini-challenge: a tiny key-value service.** Build a loopback `HttpServer` with a `/kv` context. `PUT /kv?key=a` with a body stores the body under `a` (status 204), `GET /kv?key=a` returns it (200) or status 404 if missing. Store the values in a `ConcurrentHashMap`. With `HttpClient`, put `a=apple`, get `a`, and get `b`; print the three status codes and the value.

:::hint
Dispatch on `exchange.getRequestMethod()`, read the key from the query string (`key=...`), and send `-1` as the response length when there is no body.
:::

:::solution
```java
import com.sun.net.httpserver.HttpServer;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class Main {
    public static void main(String[] args) throws Exception {
        Map<String, String> store = new ConcurrentHashMap<>();

        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/kv", exchange -> {
            String key = exchange.getRequestURI().getQuery().substring("key=".length());
            switch (exchange.getRequestMethod()) {
                case "PUT" -> {
                    store.put(key, new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                    exchange.sendResponseHeaders(204, -1);
                }
                case "GET" -> {
                    String value = store.get(key);
                    if (value == null) {
                        exchange.sendResponseHeaders(404, -1);
                    } else {
                        byte[] body = value.getBytes(StandardCharsets.UTF_8);
                        exchange.sendResponseHeaders(200, body.length);
                        exchange.getResponseBody().write(body);
                    }
                }
                default -> exchange.sendResponseHeaders(405, -1);
            }
            exchange.close();
        });
        server.start();

        try {
            String base = "http://127.0.0.1:" + server.getAddress().getPort() + "/kv?key=";
            HttpClient client = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

            HttpResponse<String> put = client.send(HttpRequest.newBuilder(URI.create(base + "a"))
                    .PUT(HttpRequest.BodyPublishers.ofString("apple")).build(), HttpResponse.BodyHandlers.ofString());
            HttpResponse<String> getA = client.send(HttpRequest.newBuilder(URI.create(base + "a")).build(),
                    HttpResponse.BodyHandlers.ofString());
            HttpResponse<String> getB = client.send(HttpRequest.newBuilder(URI.create(base + "b")).build(),
                    HttpResponse.BodyHandlers.ofString());

            System.out.println(put.statusCode() + " " + getA.statusCode() + " " + getA.body() + " " + getB.statusCode());
        } finally {
            server.stop(0);
        }
    }
}
```
```output
204 200 apple 404
```
The handler runs on server threads, so the shared map must be thread-safe (`ConcurrentHashMap`). This is the same shape as a real REST controller: route by method and path, parse input, call the model, set the status. Frameworks add routing, JSON conversion and validation on top.
:::

## Quick quiz

**1.** What is the difference between TCP and UDP?

:::answer
TCP gives a reliable, ordered stream of bytes over a connection (retransmission, flow control); UDP sends independent, unreliable, unordered datagrams with less overhead. HTTP, databases and most services use TCP.
:::

**2.** What does `HttpClient.send` do when the server returns 404 or 500?

:::answer
It returns a normal `HttpResponse` with that status code; it does not throw. Code must check `statusCode()`. Exceptions are for failures of the exchange itself, such as timeouts or connection errors.
:::

**3.** Why should an `HttpClient` be reused?

:::answer
It owns a connection pool and background threads (and can reuse HTTP/1.1 keep-alive or HTTP/2 connections), and is thread-safe. Creating one per request wastes resources and loses connection reuse.
:::

**4.** Why can a single `read` on a socket return half a message?

:::answer
TCP delivers a stream of bytes without message boundaries, so `read` returns whatever has arrived. Protocols add framing (delimiters such as newlines, length prefixes, or HTTP's `Content-Length`).
:::

**5.** Which two timeouts should every HTTP call have?

:::answer
A connect timeout (how long to wait to establish the connection) and a request/read timeout (how long to wait for the response), so that a slow or dead server cannot block the caller forever.
:::

## Interview corner

* What happens when you type a URL into a browser? (Extremely common.) *DNS, TCP and TLS handshakes, HTTP request, server processing, response, rendering, caching.*
* TCP versus UDP; what is a socket and a port? (Common.) *Reliable stream versus datagrams; endpoints.*
* GET versus POST versus PUT versus PATCH; what does idempotent mean? Status code families. (Very common.) *Semantics and safety; 2xx/3xx/4xx/5xx.*
* How do you call a REST API from Java? (Common.) *`HttpClient` (or Spring `RestClient`/`WebClient`), timeouts, status handling, JSON.*
* `HttpClient` versus `HttpURLConnection` versus Apache HttpClient or OkHttp. *Modern JDK API with HTTP/2 and async; legacy; richer third-party features.*
* How would you build a server that handles 10,000 simultaneous connections? (Senior.) *Thread per connection with virtual threads, or NIO selectors (Netty); backpressure, timeouts.*
* How do you make remote calls resilient? (Senior.) *Timeouts, retries with backoff, circuit breakers, bulkheads, idempotency.*
* What is blocking versus non-blocking I/O, and what is NIO's `Selector`? *One thread per connection versus readiness notification.*
* What is HTTPS/TLS and how does certificate validation work? *Handshake, certificate chain, trust store, host-name verification.*
* What is SSRF? *Server tricked into requesting internal resources.*

## Summary

* Networking rests on **IP addresses and ports**, **DNS** and **TCP** streams; a **socket** is an endpoint, and `ServerSocket.accept()` produces one socket per client.
* Raw sockets need **framing**, **flushing**, **charsets** and **timeouts**; handle each client concurrently (threads, virtual threads, or NIO).
* `java.net.URI` parses and resolves addresses; `URLEncoder` and `URLDecoder` handle query encoding.
* **`HttpClient`** (Java 11) sends immutable `HttpRequest`s and returns `HttpResponse<T>`: reuse one client, set **timeouts**, check **status codes** (4xx and 5xx are not exceptions), use `sendAsync` for concurrency.
* Test network code against a **local `HttpServer`**; use HTTPS and a JSON library in real systems, and treat retries, idempotency and circuit breakers as part of the design.

Next: [Performance, Profiling and Benchmarking](lesson:performance-and-profiling).

## References

* [Java SE 25 API: `java.net.http`](https://docs.oracle.com/en/java/javase/25/docs/api/java.net.http/java/net/http/package-summary.html) and [`java.net`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/net/package-summary.html)
* [Oracle Java tutorial: Custom Networking](https://docs.oracle.com/javase/tutorial/networking/index.html)
* [Java SE 25 API: `com.sun.net.httpserver`](https://docs.oracle.com/en/java/javase/25/docs/api/jdk.httpserver/com/sun/net/httpserver/package-summary.html)
* [JEP 321: HTTP Client](https://openjdk.org/jeps/321) and [JEP 353: Reimplement the Legacy Socket API](https://openjdk.org/jeps/353)
* [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110) (methods, status codes, idempotency)
