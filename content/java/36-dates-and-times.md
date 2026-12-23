---
title: Dates and Times with java.time
description: Work with dates, times, instants, durations, periods and time zones using the immutable java.time API, format and parse text safely, and avoid the classic daylight-saving and legacy Date traps.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 36
---

## Why this matters

Dates look simple until they are not: months have different lengths, leap years exist, clocks jump forward and back for daylight saving, and "midnight" depends on where you are. Bugs here are expensive (wrong invoices, missed deadlines, bookings that vanish for an hour twice a year). The `java.time` API (Java 8, JSR 310) fixes the design problems of the old `Date` and `Calendar` classes with clear types, immutability and thread safety. Every backend developer uses it daily, and "which class do I use for X?" is a standard interview question.

## Prerequisites

* [Classes and Objects](lesson:classes-and-objects) and [Encapsulation and Immutability](lesson:encapsulation-and-immutability): the types here are immutable value objects.
* [Exceptions](lesson:exceptions): parsing and invalid dates throw `DateTimeException`.
* [Enums](lesson:enums): `DayOfWeek`, `Month` and `ChronoUnit` are enums.

## Concept: Pick the right type

`java.time` has one class per question you might ask:

| Type | Meaning | Example `toString` |
|---|---|---|
| `LocalDate` | a calendar date, no time, no zone | `2025-03-15` |
| `LocalTime` | a time of day, no date, no zone | `09:30` |
| `LocalDateTime` | date and time, **no zone** | `2025-03-15T09:30` |
| `ZonedDateTime` | date, time **and** a time zone with its rules | `2025-07-01T12:00+02:00[Europe/Oslo]` |
| `OffsetDateTime` | date, time and a fixed offset from UTC | `2025-07-01T12:00+02:00` |
| `Instant` | one exact point on the global timeline (UTC) | `2025-07-01T10:00:00Z` |
| `Duration` | an amount of time in seconds and nanos | `PT2H15M` |
| `Period` | an amount of time in years, months and days | `P1Y2M3D` |
| `YearMonth`, `Year`, `MonthDay` | partial dates (a credit-card expiry, a birthday) | `2024-02` |

Rules of thumb: a **birthday or holiday** is a `LocalDate`. A **meeting** in a real city is a `ZonedDateTime`. A **timestamp for logs, events and databases** is an `Instant`. A **length of a video** is a `Duration`; **"three months from now"** is a `Period`.

## Concept: Immutability

Every object is immutable. `date.plusDays(1)` does not change `date`; it returns a **new** object. Forgetting to use the returned value is the most common beginner bug (just as with `String`). Because the objects are immutable they are thread-safe, so you can share them and use `DateTimeFormatter` constants freely.

## Concept: Duration versus Period

* `Duration` is **exact elapsed time**: hours, minutes, seconds. Between instants it is always the same.
* `Period` is **calendar time**: years, months, days. "One month" has no fixed length, and "one day" can be 23, 24 or 25 hours on a daylight-saving change, so adding a `Period` to a `ZonedDateTime` follows the calendar, while adding a `Duration` follows the clock.

## Concept: Never "now()" in logic you want to test

`LocalDate.now()` reads the system clock, which makes code hard to test. Pass a `Clock` (or the date itself) as a parameter, or inject it, so tests can use `Clock.fixed(...)`.

## Code examples

### Creating dates and times

```java title="Local types"
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.Month;

public class Main {
    public static void main(String[] args) {
        LocalDate date = LocalDate.of(2025, Month.MARCH, 15);
        LocalTime time = LocalTime.of(9, 30);
        LocalDateTime both = LocalDateTime.of(date, time);

        System.out.println(date);
        System.out.println(time);
        System.out.println(both);
        System.out.println(date.getDayOfWeek());
        System.out.println(date.getDayOfYear());
        System.out.println(date.isLeapYear());
        System.out.println(LocalDate.parse("2024-02-29").isLeapYear());
        System.out.println(both.toLocalDate().equals(date));
    }
}
```
```output
2025-03-15
09:30
2025-03-15T09:30
SATURDAY
74
false
true
true
```
> Months are numbered from 1 (unlike the old Calendar, where January was 0), and the Month enum avoids mistakes. toString uses the ISO-8601 format, and a time with zero seconds omits them. Dates are validated on creation.

### Arithmetic returns new objects

```java title="plus, minus and with"
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

public class Main {
    public static void main(String[] args) {
        LocalDate date = LocalDate.of(2025, 1, 31);

        date.plusDays(10);                       // result ignored: date is unchanged
        System.out.println(date);

        System.out.println(date.plusDays(10));
        System.out.println(date.plusMonths(1));
        System.out.println(date.minusYears(1));
        System.out.println(date.withDayOfMonth(1));

        LocalDate feb = LocalDate.of(2025, 2, 10);
        System.out.println(feb.with(TemporalAdjusters.lastDayOfMonth()));
        System.out.println(LocalDate.of(2025, 3, 15).with(TemporalAdjusters.next(DayOfWeek.MONDAY)));
        System.out.println(DayOfWeek.MONDAY.plus(10));
    }
}
```
```output
2025-01-31
2025-02-10
2025-02-28
2024-01-31
2025-01-01
2025-02-28
2025-03-17
THURSDAY
```
> The first line shows that plusDays on its own changes nothing. Adding one month to January 31 gives February 28: when the day does not exist in the target month, java.time uses the last valid day instead of failing or overflowing into March. TemporalAdjusters cover common questions such as "last day of the month" or "next Monday".

### Differences: Period, Duration and ChronoUnit

```java title="Measuring time between two points"
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.Period;
import java.time.temporal.ChronoUnit;

public class Main {
    public static void main(String[] args) {
        LocalDate born = LocalDate.of(2000, 1, 15);
        LocalDate today = LocalDate.of(2025, 3, 20);

        Period age = Period.between(born, today);
        System.out.println(age);
        System.out.println(age.getYears() + " years, " + age.getMonths() + " months, " + age.getDays() + " days");
        System.out.println(ChronoUnit.DAYS.between(LocalDate.of(2025, 1, 1), LocalDate.of(2025, 12, 25)));

        Duration shift = Duration.between(LocalTime.of(9, 0), LocalTime.of(17, 30));
        System.out.println(shift);
        System.out.println(shift.toMinutes());

        Duration d = Duration.ofMinutes(135);
        System.out.println(d + " = " + d.toHours() + "h " + d.toMinutesPart() + "m");
    }
}
```
```output
P25Y2M5D
25 years, 2 months, 5 days
358
PT8H30M
510
PT2H15M = 2h 15m
```
> Period.between gives the calendar difference split into years, months and days; ChronoUnit.DAYS.between gives one total in a single unit. Duration prints in ISO-8601 (PT8H30M means 8 hours and 30 minutes). The xxxPart methods (Java 9) give the part within the next larger unit, which is what you need to display 2h 15m.

### Instants and time zones

```java title="Instant, ZonedDateTime and conversion"
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;

public class Main {
    public static void main(String[] args) {
        System.out.println(Instant.ofEpochSecond(0));
        System.out.println(Instant.parse("2025-07-01T10:00:00Z").toEpochMilli());

        ZonedDateTime oslo = ZonedDateTime.of(LocalDateTime.of(2025, 7, 1, 12, 0), ZoneId.of("Europe/Oslo"));
        System.out.println(oslo);
        System.out.println(oslo.toInstant());

        ZonedDateTime tokyo = oslo.withZoneSameInstant(ZoneId.of("Asia/Tokyo"));
        System.out.println(tokyo);
        System.out.println(oslo.withZoneSameLocal(ZoneId.of("Asia/Tokyo")));
        System.out.println(oslo.toInstant().equals(tokyo.toInstant()));
        System.out.println(oslo.toOffsetDateTime().getOffset().equals(ZoneOffset.ofHours(2)));
    }
}
```
```output
1970-01-01T00:00:00Z
1751364000000
2025-07-01T12:00+02:00[Europe/Oslo]
2025-07-01T10:00:00Z
2025-07-01T19:00+09:00[Asia/Tokyo]
2025-07-01T12:00+09:00[Asia/Tokyo]
true
true
```
> An Instant is the same moment everywhere. withZoneSameInstant keeps the moment and changes the wall-clock (12:00 in Oslo is 19:00 in Tokyo); withZoneSameLocal keeps the wall-clock and changes the moment, which is almost never what you want. In July Oslo is two hours ahead of UTC because of daylight saving; the zone ID (Europe/Oslo) carries those rules, a plain offset (+02:00) does not.

### Daylight saving time

```java title="A day is not always 24 hours"
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public class Main {
    public static void main(String[] args) {
        ZoneId oslo = ZoneId.of("Europe/Oslo");
        ZonedDateTime saturday = ZonedDateTime.of(LocalDateTime.of(2025, 3, 29, 12, 0), oslo);

        System.out.println(saturday.plus(Period.ofDays(1)));
        System.out.println(saturday.plus(Duration.ofHours(24)));

        ZonedDateTime gap = ZonedDateTime.of(LocalDateTime.of(2025, 3, 30, 2, 30), oslo);
        System.out.println(gap);

        ZonedDateTime overlap = ZonedDateTime.of(LocalDateTime.of(2025, 10, 26, 2, 30), oslo);
        System.out.println(overlap);
        System.out.println(overlap.withLaterOffsetAtOverlap());
    }
}
```
```output
2025-03-30T12:00+02:00[Europe/Oslo]
2025-03-30T13:00+02:00[Europe/Oslo]
2025-03-30T03:30+02:00[Europe/Oslo]
2025-10-26T02:30+02:00[Europe/Oslo]
2025-10-26T02:30+01:00[Europe/Oslo]
```
> The clocks in Oslo jumped from 02:00 to 03:00 on 30 March 2025. Adding one calendar day keeps the wall-clock 12:00, but adding 24 exact hours lands at 13:00, because one hour of the day did not exist. A local time inside the gap (02:30) is moved forward. On 26 October the hour from 02:00 to 03:00 happens twice, and by default java.time picks the earlier offset; you can ask for the later one explicitly.

### Formatting and parsing

```java title="DateTimeFormatter"
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Locale;

public class Main {
    public static void main(String[] args) {
        LocalDate date = LocalDate.of(2025, 3, 5);
        LocalDateTime dt = LocalDateTime.of(2025, 3, 15, 9, 5, 7);

        System.out.println(date.format(DateTimeFormatter.ISO_LOCAL_DATE));
        System.out.println(date.format(DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH)));
        System.out.println(dt.format(DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy HH:mm:ss", Locale.ENGLISH)));

        DateTimeFormatter european = DateTimeFormatter.ofPattern("dd/MM/yyyy");
        LocalDate parsed = LocalDate.parse("25/12/2025", european);
        System.out.println(parsed);

        try {
            LocalDate.parse("abc");
        } catch (DateTimeParseException e) {
            System.out.println(e.getMessage());
        }
    }
}
```
```output
2025-03-05
05 Mar 2025
Saturday, 15 March 2025 09:05:07
2025-12-25
Text 'abc' could not be parsed at index 0
```
> ISO formats are the default for toString and parse. For other formats build a DateTimeFormatter from a pattern: dd is the day of month, MM the month number, MMM and MMMM the short and long month name, yyyy the year, HH the hour 0 to 23, mm minutes and ss seconds. Always pass a Locale when the pattern has names, so the output does not depend on the machine. Pitfall to remember: mm means minutes and MM means months, and YYYY (week-based year) is not the same as yyyy.

### Invalid input

```java title="Validation by exceptions"
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.YearMonth;

public class Main {
    public static void main(String[] args) {
        try {
            LocalDate.of(2025, 2, 30);
        } catch (DateTimeException e) {
            System.out.println(e.getMessage());
        }
        try {
            LocalDate.of(2025, 2, 29);
        } catch (DateTimeException e) {
            System.out.println(e.getMessage());
        }
        System.out.println(YearMonth.of(2024, 2).lengthOfMonth());
        System.out.println(YearMonth.of(2025, 2).lengthOfMonth());
        System.out.println(YearMonth.of(2025, 2).atEndOfMonth());
    }
}
```
```output
Invalid date 'FEBRUARY 30'
Invalid date 'February 29' as '2025' is not a leap year
29
28
2025-02-28
```
> java.time never silently rolls an invalid date over into the next month, as the old Calendar did in lenient mode. YearMonth answers "how many days are in this month" without any manual leap-year code.

### Comparing and testing with a Clock

```java title="isBefore, isAfter and an injectable Clock"
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;

public class Main {
    static boolean isExpired(LocalDate expiry, Clock clock) {
        return LocalDate.now(clock).isAfter(expiry);
    }

    public static void main(String[] args) {
        Clock fixed = Clock.fixed(Instant.parse("2025-03-15T10:00:00Z"), ZoneOffset.UTC);

        System.out.println(LocalDate.now(fixed));
        System.out.println(isExpired(LocalDate.of(2025, 3, 14), fixed));
        System.out.println(isExpired(LocalDate.of(2025, 3, 15), fixed));
        System.out.println(isExpired(LocalDate.of(2025, 12, 31), fixed));

        LocalDate a = LocalDate.of(2025, 1, 1);
        LocalDate b = LocalDate.of(2025, 6, 1);
        System.out.println(a.isBefore(b) + " " + a.compareTo(b) + " " + a.equals(LocalDate.of(2025, 1, 1)));
    }
}
```
```output
2025-03-15
true
false
false
true -5 true
```
> Passing a Clock makes the method deterministic: the test decides what "today" is. isBefore and isAfter state the intent more clearly than compareTo, and equals works because these are value classes (compare them with equals, never with ==). The compareTo result for LocalDate is the difference of the months here (January versus June), so rely only on its sign.

### The legacy API, and converting

```java title="Date, Calendar and the bridge to java.time"
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Date;

public class Main {
    public static void main(String[] args) {
        Date legacy = Date.from(Instant.parse("2025-03-15T10:00:00Z"));
        System.out.println(legacy.getTime());

        Instant instant = legacy.toInstant();
        System.out.println(instant);
        System.out.println(instant.atZone(ZoneOffset.UTC).toLocalDate());

        java.sql.Date sql = java.sql.Date.valueOf(LocalDate.of(2025, 3, 15));
        System.out.println(sql.toLocalDate());
    }
}
```
```output
1742032800000
2025-03-15T10:00:00Z
2025-03-15
2025-03-15
```
> You will meet java.util.Date, Calendar, SimpleDateFormat and java.sql.Date in older code and libraries. Convert at the boundary (Date.from and toInstant, java.sql.Date.valueOf and toLocalDate) and use java.time everywhere inside your code. Date is mutable, not thread-safe, and its toString depends on the default time zone; Date and Calendar are the reasons java.time exists.

## Common mistakes and gotchas

**Ignoring the returned value.** `date.plusDays(1);` does nothing. Assign the result.

**Using `LocalDateTime` for a moment in time.** It has no zone, so it is ambiguous. Use `Instant` or `ZonedDateTime` for events.

**Using a fixed offset instead of a zone.** `+02:00` is wrong half the year in Oslo. Use `ZoneId.of("Europe/Oslo")`.

**Assuming a day is 24 hours.** Use `Period` for calendar days and `Duration` for exact hours.

**`mm` versus `MM`, `HH` versus `hh`, `yyyy` versus `YYYY`.** Minutes versus months, 24-hour versus 12-hour (needs `a` for AM/PM), calendar year versus week-based year (a famous bug around New Year).

**Formatting names without a `Locale`.** `MMMM` gives month names in the machine's language.

**Comparing with `==`.** Use `equals`, `isBefore`, `isAfter`.

**Calling `now()` everywhere.** The code cannot be tested. Inject a `Clock` or pass the date in.

**Storing dates as strings or local times in a database.** Store UTC `Instant`s (or `TIMESTAMP WITH TIME ZONE`) and convert to a zone for display.

**Counting months with a day count.** "Add 30 days" is not "add one month".

**Mixing in `java.util.Date` and `SimpleDateFormat` in new code.** `SimpleDateFormat` is also not thread-safe.

**Assuming `compareTo` returns -1, 0, 1.** Only the sign is specified.

**Trusting user-entered dates.** Parse with an explicit formatter and handle `DateTimeParseException`.

**Using `ZoneId.systemDefault()` on a server.** Behaviour then depends on the machine configuration; be explicit.

## Under the hood

**Value-based and immutable.** The `java.time` classes are final, immutable and value-based. `plusDays` copies the fields into a new object. `LocalDate` stores just three values (year as an `int`, month and day as `short`s), so it is tiny.

**Epoch and nanoseconds.** An `Instant` holds `long seconds` since 1970-01-01T00:00:00Z plus `int nanos`. `toEpochMilli()` returns milliseconds. Unlike `Date`, it has nanosecond resolution (the clock's real precision depends on the operating system).

**Time zone rules.** A `ZoneId` like `Europe/Oslo` refers to a rule set from the **IANA time zone database** that ships with the JDK (and is updated with JDK updates, because governments change daylight-saving rules). `ZonedDateTime` stores a `LocalDateTime`, a `ZoneOffset` and the `ZoneId`. When you do arithmetic the rules decide the new offset; in a gap the local time is moved forward by the gap length, and in an overlap the earlier offset is preferred.

**ISO calendar.** `LocalDate` uses the ISO-8601 proleptic calendar: the Gregorian rules extended backwards forever, with year 0 and negative years. Historic dates before 1582 therefore differ from the old `GregorianCalendar`. For other calendars there are `ThaiBuddhistDate`, `JapaneseDate` and others in `java.time.chrono`.

**The `TemporalAccessor` hierarchy.** Types implement `Temporal` and `TemporalAdjuster` interfaces, so `with(adjuster)` and `plus(amount, unit)` work uniformly. `ChronoUnit` and `ChronoField` are the enums behind `between`, `get` and `with`.

**Formatter.** `DateTimeFormatter` is immutable and thread-safe: create it once as a `static final` constant.

**Why `Date` was replaced.** `Date` was mutable, represented a point in time but printed in the default zone, had years starting from 1900 and months from 0 in its deprecated constructors; `Calendar` was heavy, mutable and lenient; `SimpleDateFormat` was not thread-safe. The Joda-Time library proved a better design, and its author led `java.time`.

## Best practices

* Choose the **narrowest type** that fits: `LocalDate` for a date, `Instant` for a moment, `ZonedDateTime` for a human-scheduled event.
* **Store and transmit UTC** (`Instant` or ISO strings with `Z`); convert to a time zone at the edges, for display.
* Use **region zone IDs** (`Europe/Oslo`), never raw offsets, for future events.
* Use **`Duration`** for exact time and **`Period`** for calendar amounts.
* Define `DateTimeFormatter` constants, and pass a `Locale` when text is involved.
* Inject a **`Clock`** to make time-dependent code testable.
* Treat every `plus`/`minus`/`with` as returning a new value.
* Convert legacy `Date`/`Calendar` at the boundary and keep `java.time` inside.
* Keep your JDK updated so the time zone data stays current.
* Validate and parse input with explicit patterns and handle the exceptions.

## Practice

**Exercise 1.** Print the date that is exactly 100 days after 2025-01-01 and the weekday it falls on.

:::hint
`LocalDate.of(2025, 1, 1).plusDays(100)` and `getDayOfWeek()`.
:::

:::solution
```java
import java.time.LocalDate;

public class Main {
    public static void main(String[] args) {
        LocalDate date = LocalDate.of(2025, 1, 1).plusDays(100);
        System.out.println(date);
        System.out.println(date.getDayOfWeek());
    }
}
```
```output
2025-04-11
FRIDAY
```
January has 31 days, February 28 and March 31, which makes 90 days to 1 April, plus another 10 gives 11 April.
:::

**Exercise 2.** Write `static int age(LocalDate birthday, LocalDate today)` that returns the full years. Print the age for a birthday of 2000-06-15 on 2025-06-14 and on 2025-06-15.

:::solution
```java
import java.time.LocalDate;
import java.time.Period;

public class Main {
    static int age(LocalDate birthday, LocalDate today) {
        return Period.between(birthday, today).getYears();
    }

    public static void main(String[] args) {
        LocalDate birthday = LocalDate.of(2000, 6, 15);
        System.out.println(age(birthday, LocalDate.of(2025, 6, 14)));
        System.out.println(age(birthday, LocalDate.of(2025, 6, 15)));
    }
}
```
```output
24
25
```
`Period.between` counts complete years, so the day before the birthday it is still 24.
:::

**Exercise 3.** A meeting is at 15:00 in Oslo on 2025-07-01. Print the time in New York (zone `America/New_York`).

:::solution
```java
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;

public class Main {
    public static void main(String[] args) {
        ZonedDateTime oslo = ZonedDateTime.of(LocalDateTime.of(2025, 7, 1, 15, 0), ZoneId.of("Europe/Oslo"));
        ZonedDateTime newYork = oslo.withZoneSameInstant(ZoneId.of("America/New_York"));
        System.out.println(newYork.toLocalTime());
    }
}
```
```output
09:00
```
In July Oslo is at UTC+2 and New York at UTC-4, a difference of six hours. `withZoneSameInstant` keeps the moment.
:::

**Exercise 4.** This code is meant to print the first day of next month but prints the original date. Fix it.

```java
import java.time.LocalDate;

public class Main {
    public static void main(String[] args) {
        LocalDate date = LocalDate.of(2025, 3, 15);
        date.plusMonths(1).withDayOfMonth(1);
        System.out.println(date);
    }
}
```

:::solution
The result of the chain is thrown away, and `date` is immutable. Assign it:

```java
import java.time.LocalDate;

public class Main {
    public static void main(String[] args) {
        LocalDate date = LocalDate.of(2025, 3, 15);
        LocalDate firstOfNext = date.plusMonths(1).withDayOfMonth(1);
        System.out.println(firstOfNext);
    }
}
```
```output
2025-04-01
```
:::

**Exercise 5.** Parse `"15.03.2025 14:45"` (day.month.year hour:minute) and print it in the form `2025-03-15T14:45` and as `Saturday`.

:::solution
```java
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

public class Main {
    public static void main(String[] args) {
        DateTimeFormatter format = DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm");
        LocalDateTime dt = LocalDateTime.parse("15.03.2025 14:45", format);
        System.out.println(dt);
        System.out.println(dt.getDayOfWeek());
    }
}
```
```output
2025-03-15T14:45
SATURDAY
```
`getDayOfWeek` returns the enum constant; `toString` of the `LocalDateTime` is already in ISO format.
:::

**Mini-challenge: working days.** Write `static int workingDays(LocalDate from, LocalDate toExclusive)` that counts the days from `from` up to but not including `toExclusive` that are neither Saturday nor Sunday. Print the result for 2025-03-03 (a Monday) to 2025-03-17 (a Monday).

:::hint
`from.datesUntil(toExclusive)` (Java 9) gives a `Stream<LocalDate>`; filter on `getDayOfWeek()`.
:::

:::solution
```java
import java.time.DayOfWeek;
import java.time.LocalDate;

public class Main {
    static int workingDays(LocalDate from, LocalDate toExclusive) {
        return (int) from.datesUntil(toExclusive)
                .filter(d -> d.getDayOfWeek() != DayOfWeek.SATURDAY && d.getDayOfWeek() != DayOfWeek.SUNDAY)
                .count();
    }

    public static void main(String[] args) {
        System.out.println(workingDays(LocalDate.of(2025, 3, 3), LocalDate.of(2025, 3, 17)));
    }
}
```
```output
10
```
Two whole weeks contain ten weekdays. A real calendar would also exclude public holidays, which you would model as a `Set<LocalDate>` and test with `contains`.
:::

## Quick quiz

**1.** Which type represents a single moment on the global timeline?

:::answer
`Instant` (seconds and nanoseconds since 1970-01-01T00:00:00Z). `ZonedDateTime` and `OffsetDateTime` also identify a moment because they include an offset.
:::

**2.** What is the difference between `Period` and `Duration`?

:::answer
`Period` is a calendar amount (years, months, days) and follows the calendar, so its length in hours varies. `Duration` is an exact amount of seconds and nanoseconds.
:::

**3.** What does `LocalDate.of(2025, 1, 31).plusMonths(1)` return?

:::answer
`2025-02-28`. If the day does not exist in the resulting month, the last valid day of that month is used.
:::

**4.** Why prefer a zone ID such as `Europe/Oslo` over an offset like `+01:00`?

:::answer
The zone ID carries the daylight-saving rules, so the correct offset is applied for every date. A fixed offset is correct only for part of the year.
:::

**5.** Why is `java.time` thread-safe?

:::answer
All its core classes are immutable, and every operation returns a new object. `DateTimeFormatter` is immutable too, unlike the old `SimpleDateFormat`.
:::

## Interview corner

* What is wrong with `java.util.Date` and `Calendar`? What replaced them? (Common.) *Mutable, thread-unsafe, confusing months and years, `SimpleDateFormat`; `java.time`.*
* `LocalDateTime` versus `ZonedDateTime` versus `Instant`. (Very common.) *No zone / zone with rules / UTC point in time.*
* `Period` versus `Duration`. *Calendar versus exact.*
* How do you store timestamps in a database and APIs? *UTC `Instant` or ISO-8601 with offset; convert for display.*
* How do you make date-dependent code testable? *Inject a `Clock`.*
* What happens with daylight saving in `ZonedDateTime` arithmetic? (Senior.) *Gaps and overlaps, `plusDays` versus `plus(Duration)`.*
* Is `DateTimeFormatter` thread-safe? What about `SimpleDateFormat`? *Yes; no.*
* How do you compute someone's age or the days between two dates? *`Period.between`, `ChronoUnit.DAYS.between`.*
* What is the Year 2038 problem? *32-bit seconds overflow in C `time_t`; Java uses 64-bit values.*

## Summary

* `java.time` types are **immutable**; every operation returns a new object.
* Use `LocalDate`, `LocalTime` and `LocalDateTime` for zone-less values, `Instant` for a moment, `ZonedDateTime` for an event in a place, `Duration` and `Period` for amounts, `YearMonth` for partial dates.
* `Period` follows the calendar, and `Duration` follows the clock, and they differ around daylight saving changes.
* Format and parse with `DateTimeFormatter` (give it a `Locale` when names appear); invalid input throws `DateTimeException` or `DateTimeParseException`.
* Store UTC, display in the user's zone, use region zone IDs, and inject a `Clock` for testing.
* Convert legacy `Date` and `java.sql` types at the boundaries.

Next: [Regular Expressions](lesson:regular-expressions).

## References

* [Oracle Java tutorial: Date Time](https://docs.oracle.com/javase/tutorial/datetime/index.html)
* [Java SE 25 API: `java.time` package](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/package-summary.html)
* [Java SE 25 API: `DateTimeFormatter`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/format/DateTimeFormatter.html) (the pattern letters table)
* [JSR 310](https://jcp.org/en/jsr/detail?id=310) and the [IANA Time Zone Database](https://www.iana.org/time-zones)
