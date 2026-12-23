---
category: Low-Level Design
---

## Design a parking lot.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: composition-and-solid

**Approach.** Start by clarifying requirements: vehicle types (motorcycle, car, truck), slot sizes, multiple levels or one, pricing, entry and exit. Find the nouns: `Vehicle`, `Slot`, `Ticket`, `ParkingLot`. Keep the **allocation policy** (which slot to give) separate from the lot so it can change (nearest, cheapest, by size). Make the data model small and the rules explicit: a vehicle fits a slot of its size or larger. Money and time are inputs (a clock), never read inside the logic, so it is testable.

```java
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class Main {
    enum Size { SMALL, MEDIUM, LARGE }

    enum VehicleType {
        MOTORCYCLE(Size.SMALL), CAR(Size.MEDIUM), TRUCK(Size.LARGE);

        final Size needs;

        VehicleType(Size needs) {
            this.needs = needs;
        }
    }

    record Ticket(int id, String plate, int slotNumber, Instant entered) {
    }

    static class Slot {
        final int number;
        final Size size;
        boolean taken;

        Slot(int number, Size size) {
            this.number = number;
            this.size = size;
        }
    }

    static class ParkingLot {
        private final List<Slot> slots = new ArrayList<>();
        private int nextTicket = 1;

        ParkingLot(int small, int medium, int large) {
            int n = 1;
            for (int i = 0; i < small; i++) slots.add(new Slot(n++, Size.SMALL));
            for (int i = 0; i < medium; i++) slots.add(new Slot(n++, Size.MEDIUM));
            for (int i = 0; i < large; i++) slots.add(new Slot(n++, Size.LARGE));
        }

        // Policy: the smallest free slot that fits, lowest number first.
        Optional<Ticket> park(String plate, VehicleType type, Instant now) {
            return slots.stream()
                    .filter(s -> !s.taken && s.size.compareTo(type.needs) >= 0)
                    .min((a, b) -> a.size != b.size ? a.size.compareTo(b.size) : Integer.compare(a.number, b.number))
                    .map(s -> {
                        s.taken = true;
                        return new Ticket(nextTicket++, plate, s.number, now);
                    });
        }

        // Pay per started hour, 2 per hour.
        long leave(Ticket ticket, Instant now) {
            slots.get(ticket.slotNumber() - 1).taken = false;
            long minutes = Duration.between(ticket.entered(), now).toMinutes();
            long hours = Math.max(1, (minutes + 59) / 60);
            return hours * 2;
        }
    }

    public static void main(String[] args) {
        ParkingLot lot = new ParkingLot(1, 1, 1);
        Instant t0 = Instant.parse("2026-01-01T10:00:00Z");

        Ticket bike = lot.park("B-1", VehicleType.MOTORCYCLE, t0).orElseThrow();
        Ticket car = lot.park("C-1", VehicleType.CAR, t0).orElseThrow();
        System.out.println("bike slot " + bike.slotNumber() + ", car slot " + car.slotNumber());

        Optional<Ticket> second = lot.park("C-2", VehicleType.CAR, t0);      // medium taken: falls back to the large one
        System.out.println("second car gets slot " + second.orElseThrow().slotNumber());
        System.out.println("truck parks: " + lot.park("T-1", VehicleType.TRUCK, t0).isPresent());

        System.out.println("bike pays " + lot.leave(bike, t0.plus(Duration.ofMinutes(61))));
        System.out.println("car pays " + lot.leave(car, t0.plus(Duration.ofMinutes(10))));
    }
}
```
```output
bike slot 1, car slot 2
second car gets slot 3
truck parks: false
bike pays 4
car pays 2
```

### Tips
Say what you left out on purpose (levels, payment methods, concurrency) and how each would be added. If several entrances park cars at the same time, `park` needs to be atomic (a lock or an atomic flag per slot).

### Follow-ups
How would you add several pricing strategies? (A `PricingPolicy` interface.) How would you make it thread-safe? How would you support electric-vehicle slots?

## Design a rate limiter.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: concurrent-collections-and-synchronizers

**Approach.** Pick the algorithm and justify it. **Token bucket**: a bucket holds up to `capacity` tokens and refills at a fixed rate; each request takes one token or is rejected. It allows short bursts and a steady average rate, uses O(1) memory per client, and is what most APIs use. Alternatives: fixed window (simple, but double bursts at window edges), sliding window log (exact, more memory), leaky bucket (smooths output). Inject the clock so the behaviour is testable, and keep one bucket per client key in a `ConcurrentHashMap`.

```java
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;

public class Main {
    static class TokenBucket {
        private final long capacity;
        private final double refillPerSecond;
        private final LongSupplier nanoClock;
        private double tokens;
        private long lastRefill;

        TokenBucket(long capacity, double refillPerSecond, LongSupplier nanoClock) {
            this.capacity = capacity;
            this.refillPerSecond = refillPerSecond;
            this.nanoClock = nanoClock;
            this.tokens = capacity;
            this.lastRefill = nanoClock.getAsLong();
        }

        synchronized boolean tryAcquire() {
            long now = nanoClock.getAsLong();
            tokens = Math.min(capacity, tokens + (now - lastRefill) / 1e9 * refillPerSecond);
            lastRefill = now;
            if (tokens >= 1) {
                tokens -= 1;
                return true;
            }
            return false;
        }
    }

    static class RateLimiter {
        private final Map<String, TokenBucket> buckets = new ConcurrentHashMap<>();
        private final long capacity;
        private final double perSecond;
        private final LongSupplier clock;

        RateLimiter(long capacity, double perSecond, LongSupplier clock) {
            this.capacity = capacity;
            this.perSecond = perSecond;
            this.clock = clock;
        }

        boolean allow(String client) {
            return buckets.computeIfAbsent(client, k -> new TokenBucket(capacity, perSecond, clock)).tryAcquire();
        }
    }

    public static void main(String[] args) {
        long[] now = {0};                                              // fake time in nanoseconds
        RateLimiter limiter = new RateLimiter(3, 1.0, () -> now[0]);   // burst of 3, then 1 request per second

        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 5; i++) {
            sb.append(limiter.allow("alice") ? 'Y' : 'N');
        }
        System.out.println("burst of 5:        " + sb);

        System.out.println("bob is separate:   " + limiter.allow("bob"));

        now[0] += 2_000_000_000L;                                      // two seconds later
        sb.setLength(0);
        for (int i = 0; i < 4; i++) {
            sb.append(limiter.allow("alice") ? 'Y' : 'N');
        }
        System.out.println("after 2 seconds:   " + sb);
    }
}
```
```output
burst of 5:        YYYNN
bob is separate:   true
after 2 seconds:   YYNN
```

### Tips
Mention where the limiter runs (API gateway, per instance, or shared in Redis for a cluster) and what you return (HTTP 429 with a `Retry-After` header). `System.nanoTime()` is the right production clock (monotonic), never wall-clock time.

### Follow-ups
How do you rate-limit across many servers? (A shared store with atomic operations, or approximate local limits.) How do you stop buckets from leaking memory? (Evict idle ones.)

## Design a vending machine.
level: INTERMEDIATE
frequency: COMMON
kind: DESIGN
lesson: design-patterns-in-java

**Approach.** The classic **State pattern** question. The machine behaves differently depending on its state (idle, has money, dispensing), so model states explicitly and make illegal actions impossible or rejected. A modern, compact Java version uses an `enum` for the state and a `switch`, with inventory and cash kept in separate small classes. Tell the interviewer about the invariants: you never dispense without enough money, and you always return the right change.

```java
import java.util.HashMap;
import java.util.Map;

public class Main {
    enum State { IDLE, HAS_MONEY }

    static class VendingMachine {
        private final Map<String, Integer> prices = new HashMap<>();
        private final Map<String, Integer> stock = new HashMap<>();
        private State state = State.IDLE;
        private int credit;

        void load(String item, int price, int quantity) {
            prices.put(item, price);
            stock.merge(item, quantity, Integer::sum);
        }

        void insert(int coins) {
            credit += coins;
            state = State.HAS_MONEY;
        }

        String select(String item) {
            if (state == State.IDLE) {
                return "insert money first";
            }
            if (!prices.containsKey(item) || stock.get(item) == 0) {
                return item + " is sold out";
            }
            int price = prices.get(item);
            if (credit < price) {
                return "need " + (price - credit) + " more";
            }
            stock.merge(item, -1, Integer::sum);
            int change = credit - price;
            credit = 0;
            state = State.IDLE;
            return "dispensed " + item + ", change " + change;
        }

        int cancel() {
            int refund = credit;
            credit = 0;
            state = State.IDLE;
            return refund;
        }
    }

    public static void main(String[] args) {
        VendingMachine machine = new VendingMachine();
        machine.load("cola", 3, 1);
        System.out.println(machine.select("cola"));
        machine.insert(2);
        System.out.println(machine.select("cola"));
        machine.insert(2);
        System.out.println(machine.select("cola"));
        machine.insert(5);
        System.out.println(machine.select("cola"));
        System.out.println("refund " + machine.cancel());
    }
}
```
```output
insert money first
need 1 more
dispensed cola, change 1
cola is sold out
refund 5
```

### Tips
Mention that with many states and behaviours you would switch to the full State pattern (a `State` interface with one class per state) to avoid giant `switch` statements, and that money should be stored as integer cents, never `double`.

## Design an elevator system (single elevator).
level: ADVANCED
frequency: COMMON
kind: DESIGN
lesson: design-patterns-in-java

**Approach.** Clarify first: one or many elevators, how requests are made (floor buttons with direction, cabin buttons), and what "good" means (low waiting time, no starvation). A simple correct policy for one elevator is the **SCAN** ("elevator algorithm"): keep moving in the current direction serving stops on the way, reverse only when nothing is left ahead. Keep stops in a `TreeSet`, which makes "next stop above/below" an O(log n) lookup. Separate the controller (policy) from the cabin (state).

```java
import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;

public class Main {
    enum Direction { UP, DOWN, IDLE }

    static class Elevator {
        private int floor;
        private Direction direction = Direction.IDLE;
        private final TreeSet<Integer> stops = new TreeSet<>();

        Elevator(int startFloor) {
            this.floor = startFloor;
        }

        void request(int target) {
            if (target != floor) {
                stops.add(target);
            }
        }

        // Moves one floor; returns the floor if a stop was served, or -1.
        int step() {
            if (stops.isEmpty()) {
                direction = Direction.IDLE;
                return -1;
            }
            if (direction == Direction.IDLE) {
                Integer above = stops.ceiling(floor);                  // nearest stop above (or here)
                Integer below = stops.floor(floor);                    // nearest stop below
                boolean goUp = below == null || (above != null && above - floor <= floor - below);
                direction = goUp ? Direction.UP : Direction.DOWN;      // start towards the nearest stop
            }
            // Reverse when nothing is left in the current direction.
            if (direction == Direction.UP && stops.higher(floor) == null) {
                direction = Direction.DOWN;
            } else if (direction == Direction.DOWN && stops.lower(floor) == null) {
                direction = Direction.UP;
            }
            floor += direction == Direction.UP ? 1 : -1;
            return stops.remove(floor) ? floor : -1;
        }
    }

    public static void main(String[] args) {
        Elevator elevator = new Elevator(5);
        elevator.request(8);
        elevator.request(2);
        elevator.request(6);
        elevator.request(3);

        List<Integer> served = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            int stop = elevator.step();
            if (stop >= 0) {
                served.add(stop);
            }
        }
        System.out.println("served in order: " + served);
        System.out.println("ends " + elevator.direction + " at floor " + elevator.floor);
    }
}
```
```output
served in order: [6, 8, 3, 2]
ends IDLE at floor 2
```

### Tips
The elevator sweeps up serving 6 and 8, reverses, then serves 3 and 2, instead of the wasteful first-come-first-served order 8, 2, 6, 3. For several elevators add a dispatcher that assigns each request to the elevator with the lowest cost (distance and direction), and protect the request queues with a lock or a single-threaded event loop.

### Follow-ups
How would you handle several elevators? How do you prevent starvation? How would you test it? (Drive it with a fake clock or step function like above.)

## Design a notification system with several channels.
level: INTERMEDIATE
frequency: COMMON
kind: DESIGN
lesson: design-patterns-in-java

**Approach.** Separate *what happened* (an event) from *how users hear about it* (channels). Use the **Strategy** pattern for channels (`Channel` interface: email, SMS, push), the **Observer** pattern or a registry for subscribers, and keep user preferences as data. One failing channel must not stop the others. In a real system sending is asynchronous through a queue, with retries and idempotency, so delivery survives crashes.

```java
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class Main {
    interface Channel {
        String name();

        void send(String user, String message);
    }

    record Preferences(boolean email, boolean sms) {
    }

    static class NotificationService {
        private final Channel email;
        private final Channel sms;
        private final Map<String, Preferences> prefs;
        private final List<String> failures = new ArrayList<>();

        NotificationService(Channel email, Channel sms, Map<String, Preferences> prefs) {
            this.email = email;
            this.sms = sms;
            this.prefs = prefs;
        }

        void notifyUser(String user, String message) {
            Preferences p = prefs.getOrDefault(user, new Preferences(true, false));
            List<Channel> chosen = new ArrayList<>();
            if (p.email()) chosen.add(email);
            if (p.sms()) chosen.add(sms);
            for (Channel channel : chosen) {
                try {
                    channel.send(user, message);
                } catch (RuntimeException e) {                      // one broken channel must not block the rest
                    failures.add(channel.name() + " failed for " + user + ": " + e.getMessage());
                }
            }
        }
    }

    public static void main(String[] args) {
        List<String> log = new ArrayList<>();
        Channel email = new Channel() {
            public String name() { return "email"; }
            public void send(String user, String message) { log.add("email to " + user + ": " + message); }
        };
        Channel brokenSms = new Channel() {
            public String name() { return "sms"; }
            public void send(String user, String message) { throw new IllegalStateException("gateway down"); }
        };

        NotificationService service = new NotificationService(email, brokenSms,
                Map.of("ann", new Preferences(true, true), "bo", new Preferences(false, true)));
        service.notifyUser("ann", "Your order shipped");
        service.notifyUser("bo", "Your order shipped");
        service.notifyUser("cy", "Welcome");

        log.forEach(System.out::println);
        service.failures.forEach(System.out::println);
    }
}
```
```output
email to ann: Your order shipped
email to cy: Welcome
sms failed for ann: gateway down
sms failed for bo: gateway down
```

### Follow-ups
How do you avoid sending a notification twice after a retry? (Idempotency key per notification and channel.) How do you throttle or batch? How do you add a new channel without touching the service? (Register channels in a map by type.)

## Design a URL shortener (the code level).
level: INTERMEDIATE
frequency: VERY_COMMON
kind: DESIGN
lesson: sets-and-maps-in-depth

**Approach.** The core is a bijection between a number and a short string. Give every new URL an increasing id (from a database sequence), and encode the id in **Base62** (`0-9a-zA-Z`); 7 characters already cover 62⁷ ≈ 3.5 trillion URLs. Look up the long URL by decoding the short code back to the id. No collisions and no randomness to check, which is why it beats hashing the URL and truncating it. Store both directions (`id → url`, and optionally `url → id` to reuse codes). The system-design side (database, cache, redirects) is in the system design questions.

```java
import java.util.HashMap;
import java.util.Map;

public class Main {
    static final String ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

    static String encode(long id) {
        if (id == 0) {
            return "0";
        }
        StringBuilder sb = new StringBuilder();
        while (id > 0) {
            sb.append(ALPHABET.charAt((int) (id % 62)));
            id /= 62;
        }
        return sb.reverse().toString();
    }

    static long decode(String code) {
        long id = 0;
        for (char c : code.toCharArray()) {
            id = id * 62 + ALPHABET.indexOf(c);
        }
        return id;
    }

    static class Shortener {
        private final Map<Long, String> urls = new HashMap<>();
        private long nextId = 125;                 // pretend the database sequence has reached 125

        String shorten(String url) {
            long id = nextId++;
            urls.put(id, url);
            return encode(id);
        }

        String resolve(String code) {
            return urls.get(decode(code));
        }
    }

    public static void main(String[] args) {
        Shortener s = new Shortener();
        String code = s.shorten("https://example.com/a/very/long/path?x=1");
        System.out.println(code + " -> " + s.resolve(code));
        System.out.println(encode(61) + " " + encode(62) + " " + encode(3_521_614_606_207L));
        System.out.println(decode(encode(987_654_321L)));
    }
}
```
```output
21 -> https://example.com/a/very/long/path?x=1
Z 10 ZZZZZZZ
987654321
```

### Tips
Be ready for: custom aliases, expiry, analytics, abuse (malicious URLs), and why sequential ids leak how many links exist (add a shuffle or use a random id range if that matters).
