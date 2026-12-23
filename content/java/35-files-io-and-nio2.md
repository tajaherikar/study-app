---
title: Files and IO with NIO.2
description: Read and write files with java.nio.file (Path, Files), handle text with the right charset, use try-with-resources, walk directories, and understand classic streams, readers and buffering.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 35
---

## Why this matters

Almost every real program reads or writes something outside memory: configuration files, logs, CSV exports, uploaded documents. File handling is also where beginners meet the most confusing errors (`FileNotFoundException`, garbled accents, files left open, "works on my machine" path problems). Modern Java gives you a small, clear API for it, **NIO.2** (`java.nio.file`, Java 7), and a classic layer (`java.io`) that you will still meet in older code and in interviews.

## Prerequisites

* [Exceptions](lesson:exceptions): file operations throw checked `IOException`s.
* [Custom Exceptions and Error Handling](lesson:custom-exceptions-and-error-handling): try-with-resources and `AutoCloseable`.
* [Strings and Text](lesson:strings-and-text): text is encoded into bytes when it is written.
* [Streams: Pipelines and Basic Operations](lesson:streams-pipelines-and-basic-operations): `Files.lines` and `Files.walk` return streams.

## Concept: Path and Files

* A **`Path`** is an immutable description of a location (`Path.of("data", "notes.txt")`). It does not need to exist, and creating one touches no disk.
* The utility class **`Files`** does the work: read, write, copy, move, delete, list, check existence, read attributes.

```text
Path    = "where"          (pure value, like a String with path rules)
Files   = "do something"   (static methods that hit the file system)
```

A path can be **absolute** (`C:\data\a.txt`, `/home/a.txt`) or **relative** to the program's working directory. Never build paths by concatenating strings with `/` or `\`; use `Path.of("a", "b")` or `resolve`.

## Concept: Text and bytes

Computers store bytes. Text becomes bytes through a **charset** (encoding). The standard choice is **UTF-8**. Since Java 18 (JEP 400) UTF-8 is the default charset for the standard APIs on every platform, but being explicit (`StandardCharsets.UTF_8`) still documents your intent and works the same on older versions. The convenient methods are:

| Task | Method |
|---|---|
| Whole text file to a `String` | `Files.readString(path)` (Java 11) |
| Whole file to lines | `Files.readAllLines(path)` |
| Large file, one line at a time | `Files.lines(path)` or `Files.newBufferedReader(path)` |
| Write a `String` | `Files.writeString(path, text)` (Java 11) |
| Write lines | `Files.write(path, lines)` |
| Raw bytes | `Files.readAllBytes`, `Files.write(path, bytes)` |

By default `writeString` creates the file or **truncates** an existing one. Pass `StandardOpenOption.APPEND` to add to the end, or `CREATE_NEW` to fail if the file already exists.

## Concept: Closing resources

An open file holds an operating-system handle. Anything that must be closed implements `AutoCloseable`, and **try-with-resources** closes it for you, even when an exception is thrown. `Files.lines`, `Files.list` and `Files.walk` return streams that hold open handles, so use them in a try-with-resources block as well.

## Concept: The classic java.io layer

`java.io` is organised in two families:

* **Byte streams**: `InputStream` / `OutputStream` (`FileInputStream`, `FileOutputStream`, `ByteArrayInputStream`).
* **Character streams**: `Reader` / `Writer` (`FileReader`, `BufferedReader`, `PrintWriter`, `StringReader`), which add the byte-to-text step.

They are built by **wrapping** (the decorator pattern): `new BufferedReader(new InputStreamReader(in, UTF_8))`. The old `java.io.File` class is still around, but `Path` and `Files` replace it in new code, and `file.toPath()` converts between them. `System.in` and `System.out` are streams too.

## Code examples

### Paths

```java title="Building and inspecting paths"
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) {
        Path p = Path.of("data", "reports", "2025", "summary.txt");
        System.out.println(p.getFileName());
        System.out.println(p.getParent().getFileName());
        System.out.println(p.getNameCount());
        System.out.println(p.startsWith("data"));
        System.out.println(p.isAbsolute());

        Path base = Path.of("data");
        System.out.println(base.resolve("a.txt").equals(Path.of("data", "a.txt")));
        System.out.println(Path.of("data", "x", "..", "a.txt").normalize().equals(Path.of("data", "a.txt")));
        System.out.println(Path.of("data").relativize(Path.of("data", "x", "y.txt")).getNameCount());
    }
}
```
```output
summary.txt
2025
4
true
false
true
true
2
```
> resolve appends a path, normalize removes . and .. parts, and relativize gives the path from one location to another. All of this is just string-like computation: none of these files exist.

### Writing and reading a text file

```java title="writeString and readString"
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) throws IOException {
        Path dir = Files.createTempDirectory("lesson");
        Path file = dir.resolve("note.txt");

        Files.writeString(file, "Hello\nWorld", StandardCharsets.UTF_8);
        System.out.println(Files.exists(file));
        System.out.println(Files.size(file));
        System.out.println(Files.readString(file, StandardCharsets.UTF_8));

        Files.delete(file);
        Files.delete(dir);
        System.out.println(Files.exists(file));
    }
}
```
```output
true
11
Hello
World
false
```
> createTempDirectory makes a scratch folder, so the example leaves nothing behind (we delete the file, then the now-empty directory). Eleven bytes: five letters, one newline, five letters.

### Lines, append and filtering

```java title="Lines and APPEND"
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.List;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) throws IOException {
        Path file = Files.createTempFile("lines", ".txt");

        Files.write(file, List.of("alpha", "beta", "gamma"));
        Files.writeString(file, "delta\n", StandardOpenOption.APPEND);

        System.out.println(Files.readAllLines(file));

        try (Stream<String> lines = Files.lines(file)) {
            System.out.println(lines.filter(line -> line.contains("a")).count());
        }

        Files.deleteIfExists(file);
    }
}
```
```output
[alpha, beta, gamma, delta]
4
```
> Files.write with a list writes each element on its own line. APPEND adds to the end instead of replacing the content. Files.lines is lazy and holds the file open, so it sits in try-with-resources; it suits files too large to load at once. Every one of the four words contains an a.

### Streaming with a BufferedReader and BufferedWriter

```java title="Buffered reading and writing"
import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) throws IOException {
        Path file = Files.createTempFile("buffered", ".txt");

        try (BufferedWriter out = Files.newBufferedWriter(file, StandardCharsets.UTF_8)) {
            for (int i = 1; i <= 3; i++) {
                out.write("line " + i);
                out.newLine();
            }
        }

        int total = 0;
        try (BufferedReader in = Files.newBufferedReader(file, StandardCharsets.UTF_8)) {
            String line;
            while ((line = in.readLine()) != null) {
                System.out.println(line.toUpperCase());
                total += line.length();
            }
        }
        System.out.println(total);

        Files.delete(file);
    }
}
```
```output
LINE 1
LINE 2
LINE 3
18
```
> The reader returns null at the end of the file, which is the classic loop condition. Both resources are closed automatically; closing the writer also flushes its buffer to disk, which is why the file is complete before we read it back.

### Encoding matters

```java title="Characters versus bytes"
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        String text = "café";
        byte[] utf8 = text.getBytes(StandardCharsets.UTF_8);
        byte[] latin1 = text.getBytes(StandardCharsets.ISO_8859_1);

        System.out.println(text.length());
        System.out.println(utf8.length);
        System.out.println(latin1.length);
        System.out.println(Arrays.toString(utf8));

        System.out.println(new String(utf8, StandardCharsets.UTF_8));
        System.out.println(new String(utf8, StandardCharsets.ISO_8859_1).length());
    }
}
```
```output
4
5
4
[99, 97, 102, -61, -87]
café
5
```
> The accented e is one char but two bytes in UTF-8 (-61, -87 are the two bytes as signed values). Decoding with the wrong charset does not fail, it silently produces mojibake: reading the UTF-8 bytes as ISO-8859-1 yields five characters, with the two bytes of é showing up as two wrong characters. This is why the same charset must be used to write and to read.

### Directories

```java title="Creating, listing and walking"
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) throws IOException {
        Path root = Files.createTempDirectory("tree");
        Files.createDirectories(root.resolve("a").resolve("b"));
        Files.writeString(root.resolve("one.txt"), "1");
        Files.writeString(root.resolve("a").resolve("two.txt"), "22");
        Files.writeString(root.resolve("a").resolve("b").resolve("three.txt"), "333");

        try (Stream<Path> top = Files.list(root)) {
            List<String> names = top.map(p -> p.getFileName().toString()).sorted().toList();
            System.out.println(names);
        }

        try (Stream<Path> all = Files.walk(root)) {
            List<String> files = all.filter(Files::isRegularFile)
                    .map(p -> root.relativize(p).toString().replace('\\', '/'))
                    .sorted()
                    .toList();
            System.out.println(files);
        }

        try (Stream<Path> all = Files.walk(root)) {
            all.sorted(Comparator.reverseOrder()).forEach(p -> p.toFile().delete());
        }
        System.out.println(Files.exists(root));
    }
}
```
```output
[a, one.txt]
[a/b/three.txt, a/two.txt, one.txt]
false
```
> list shows one level, and walk goes through the whole tree (depth-first). Sorting in reverse order deletes children before their parents, because a non-empty directory cannot be deleted. The replace call makes the output the same on Windows and Linux. The sorted() calls make the output deterministic: the order from the file system is not specified.

### Copy, move and missing files

```java title="Copy, move and NoSuchFileException"
import java.io.IOException;
import java.nio.file.FileAlreadyExistsException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

public class Main {
    public static void main(String[] args) throws IOException {
        Path dir = Files.createTempDirectory("cp");
        Path a = dir.resolve("a.txt");
        Path b = dir.resolve("b.txt");
        Files.writeString(a, "data");

        Files.copy(a, b);
        try {
            Files.copy(a, b);
        } catch (FileAlreadyExistsException e) {
            System.out.println("already exists: " + e.getFile().endsWith("b.txt"));
        }
        Files.copy(a, b, StandardCopyOption.REPLACE_EXISTING);

        Path c = dir.resolve("c.txt");
        Files.move(b, c);
        System.out.println(Files.exists(b) + " " + Files.exists(c));

        try {
            Files.readString(dir.resolve("missing.txt"));
        } catch (NoSuchFileException e) {
            System.out.println("missing: " + e.getMessage().endsWith("missing.txt"));
        }

        Files.delete(a);
        Files.delete(c);
        Files.delete(dir);
    }
}
```
```output
already exists: true
false true
missing: true
```
> Files.copy refuses to overwrite unless you pass REPLACE_EXISTING. The exceptions are specific subclasses of IOException (NoSuchFileException, FileAlreadyExistsException, DirectoryNotEmptyException, AccessDeniedException), so you can react to each case. Their messages contain the path, which is invaluable when debugging.

### Byte streams and in-memory streams

```java title="Copying bytes with try-with-resources"
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

public class Main {
    public static void main(String[] args) throws IOException {
        byte[] source = {10, 20, 30, 40, 50};
        try (ByteArrayInputStream in = new ByteArrayInputStream(source);
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            int b;
            int count = 0;
            while ((b = in.read()) != -1) {
                out.write(b * 2);
                count++;
            }
            System.out.println(count);
            System.out.println(java.util.Arrays.toString(out.toByteArray()));
        }
    }
}
```
```output
5
[20, 40, 60, 80, 100]
```
> read() returns an int from 0 to 255, or -1 at the end of the stream, which is why it is an int and not a byte. In-memory streams behave exactly like file streams, so they are useful in tests and for the same code to work on files, sockets or arrays.

### Scanner and StringReader for parsing text

```java title="Reading from any text source"
import java.io.BufferedReader;
import java.io.IOException;
import java.io.StringReader;

public class Main {
    public static void main(String[] args) throws IOException {
        String csv = "name,score\nAda,90\nBo,75\n";
        int sum = 0;
        try (BufferedReader reader = new BufferedReader(new StringReader(csv))) {
            reader.readLine();                       // skip the header
            String line;
            while ((line = reader.readLine()) != null) {
                String[] parts = line.split(",");
                sum += Integer.parseInt(parts[1]);
            }
        }
        System.out.println(sum);
    }
}
```
```output
165
```
> A reader does not care where the text comes from. Code written against Reader or BufferedReader works unchanged on a file, a network connection, or a String in a unit test. For real CSV files with quoted fields, use a CSV library rather than split.

### Properties for simple configuration

```java title="Writing structured data as text"
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Properties;
import java.io.StringReader;
import java.io.StringWriter;

public class Main {
    public static void main(String[] args) throws IOException {
        Properties config = new Properties();
        config.setProperty("port", "8080");
        config.setProperty("name", "demo");

        StringWriter text = new StringWriter();
        config.store(text, null);
        List<String> lines = text.toString().lines().filter(l -> !l.startsWith("#")).sorted().toList();
        System.out.println(lines);

        Properties loaded = new Properties();
        loaded.load(new StringReader("host=localhost\nport = 9090\n"));
        System.out.println(loaded.getProperty("port") + " " + loaded.getProperty("timeout", "30"));
    }
}
```
```output
[name=demo, port=8080]
9090 30
```
> Properties is the classic format for simple configuration (key=value, comments with #). store adds a timestamp comment line, which we filter out so the output is stable. getProperty accepts a default for missing keys. For nested or typed configuration prefer JSON or YAML with a library; avoid Java's built-in object serialization (ObjectOutputStream) for new designs, because it is fragile and a known source of security problems.

## Common mistakes and gotchas

**Not closing resources.** Leaks file handles; on Windows the file stays locked. Use try-with-resources, including for `Files.lines`, `Files.list` and `Files.walk`.

**Reading a huge file with `readString` or `readAllLines`.** It loads everything into memory. Stream line by line instead.

**Relying on the default charset or on the platform.** Pass `StandardCharsets.UTF_8`, and use the same charset to write and read. (Java 18+ defaults to UTF-8, but older runtimes and `System.out` on some consoles differ.)

**Concatenating paths with `"/"` or `"\\"`.** Use `Path.of(a, b)` or `resolve`.

**Assuming the working directory.** Relative paths depend on where the program was started, which differs between IDE, build tool and server. Print `Path.of("").toAbsolutePath()` when debugging.

**Forgetting that `writeString` and `Files.write` truncate.** Use `APPEND` when you mean it, `CREATE_NEW` to avoid overwriting.

**Not flushing or closing a writer.** Buffered data may never reach the disk. Closing flushes.

**Deleting a non-empty directory.** `DirectoryNotEmptyException`; delete children first (reverse-order walk).

**Depending on the order of `Files.list`/`Files.walk` or `File.listFiles()`.** It is unspecified; sort.

**Catching `IOException` and ignoring it.** Silent data loss. Log it or rethrow it (see the exception lessons).

**Checking `Files.exists` and then acting.** The file can change between the check and the use (a race). Just try the operation and handle the exception.

**Mixing old `File` and new `Path` code.** Prefer `Path`/`Files` everywhere; convert with `toPath()` and `toFile()` at the edges of old APIs.

**Using `Scanner(System.in)` for large inputs.** It is slow; use a `BufferedReader`.

**Using Java serialization (`ObjectInputStream`) on untrusted data.** A classic remote-code-execution vector; avoid it.

## Under the hood

**Streams are layers.** A `FileInputStream` makes one operating-system call per `read()`. A `BufferedInputStream` or `BufferedReader` reads a block (typically 8 KB) at once and serves later reads from memory, which is why buffering makes I/O orders of magnitude faster. `Files.newBufferedReader` and `Files.readString` do this for you.

```text
your code -> BufferedReader -> InputStreamReader (bytes -> chars, charset) -> FileInputStream -> OS
```

**Characters versus bytes.** A `Reader` uses a `CharsetDecoder` to turn bytes into `char`s; a `Writer` uses a `CharsetEncoder`. Malformed input is *replaced* by the default constructors and by `new String(bytes, charset)` (you get the replacement character), but the NIO.2 methods `Files.readString` and `Files.readAllLines` **throw** `MalformedInputException` on invalid data.

**The file system provider.** `Path` is an interface, and `FileSystems.getDefault()` returns the provider for your OS. Other providers exist, for example a ZIP file system (`FileSystems.newFileSystem(zipPath)`), and the same `Files` methods then work inside the archive.

**Channels and memory mapping.** NIO also has `FileChannel` and `ByteBuffer` for high-performance and random-access work, including memory-mapped files, where the OS maps a file into the process memory. Most business code never needs them; `Files` uses them internally for large copies.

**Atomicity and durability.** `Files.move` with `ATOMIC_MOVE` renames atomically on the same file system, which is the standard way to publish a fully written file (write to a temporary name, then move). A successful `close()` does not guarantee the bytes have reached the physical disk; `FileChannel.force(true)` does.

**Platform differences.** Separators (`\` versus `/`), case sensitivity, reserved names (`CON` on Windows), maximum path length and file locking differ. That is why you use `Path` and not strings, and why the examples normalise separators before printing.

**Why `Files.lines` needs closing.** The stream wraps a `BufferedReader`; closing the stream closes the file. `Files.walk` and `Files.list` likewise keep a directory handle open until the stream is closed.

## Best practices

* Use **`Path` and `Files`** for new code; keep `java.io.File` only for legacy APIs.
* Always **specify the charset** for text (`StandardCharsets.UTF_8`).
* Use **try-with-resources** for everything closeable, including stream-returning `Files` methods.
* **Stream** large files line by line; read small files with `readString`.
* Build paths with `Path.of` and `resolve`, never string concatenation.
* Let **exceptions propagate** with context, or wrap them in an unchecked exception at an API boundary; never swallow them.
* Write important files **to a temp name, then `move` them** into place.
* Do not depend on directory listing order; sort.
* Use temporary files and directories in tests, and clean them up.
* Validate paths that come from users (reject `..` segments, check that the normalised path stays inside the allowed base directory) to prevent path traversal.
* Prefer standard formats (JSON, CSV, properties) with libraries over custom binary formats, and avoid Java object serialization.

## Practice

**Exercise 1.** Write the three lines `red`, `green`, `blue` into a temporary file, read the file back, and print the lines in upper case, one per line. Delete the file at the end.

:::hint
`Files.createTempFile`, `Files.write(path, List.of(...))`, `Files.readAllLines`.
:::

:::solution
```java
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

public class Main {
    public static void main(String[] args) throws IOException {
        Path file = Files.createTempFile("colors", ".txt");
        Files.write(file, List.of("red", "green", "blue"));

        for (String line : Files.readAllLines(file)) {
            System.out.println(line.toUpperCase());
        }

        Files.delete(file);
    }
}
```
```output
RED
GREEN
BLUE
```
:::

**Exercise 2.** Count the words in a text file whose content is `to be or not to be` and print the number of lines and words.

:::solution
```java
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

public class Main {
    public static void main(String[] args) throws IOException {
        Path file = Files.createTempFile("words", ".txt");
        Files.writeString(file, "to be or not\nto be\n");

        List<String> lines = Files.readAllLines(file);
        long words = lines.stream()
                .flatMap(line -> java.util.Arrays.stream(line.split(" ")))
                .count();

        System.out.println(lines.size() + " lines, " + words + " words");
        Files.delete(file);
    }
}
```
```output
2 lines, 6 words
```
The content is written with `\n` between the lines, so there are two lines. `flatMap` joins the word arrays of all lines into one stream before counting.
:::

**Exercise 3.** This code fails at run time. Say why, and fix it.

```java throws
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) throws IOException {
        Path file = Path.of("does-not-exist-12345.txt");
        System.out.println(Files.readString(file));
    }
}
```

:::hint
The file does not exist, which gives a `NoSuchFileException`. Decide what the program should do in that case.
:::

:::solution
`Files.readString` throws `NoSuchFileException` (a subclass of `IOException`) because the file is missing, and the program has no handler. Catch it and decide on a fallback:

```java
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) throws IOException {
        Path file = Path.of("does-not-exist-12345.txt");
        try {
            System.out.println(Files.readString(file));
        } catch (NoSuchFileException e) {
            System.out.println("no such file, using defaults");
        }
    }
}
```
```output
no such file, using defaults
```
:::

**Exercise 4.** Create a temporary directory with three files `a.txt`, `b.log`, `c.txt`. Print the names of the `.txt` files in alphabetical order, then delete everything.

:::solution
```java
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) throws IOException {
        Path dir = Files.createTempDirectory("ex4");
        for (String name : List.of("a.txt", "b.log", "c.txt")) {
            Files.writeString(dir.resolve(name), name);
        }

        try (Stream<Path> files = Files.list(dir)) {
            files.map(p -> p.getFileName().toString())
                    .filter(name -> name.endsWith(".txt"))
                    .sorted()
                    .forEach(System.out::println);
        }

        try (Stream<Path> files = Files.list(dir)) {
            for (Path p : files.toList()) {
                Files.delete(p);
            }
        }
        Files.delete(dir);
    }
}
```
```output
a.txt
c.txt
```
The listing is sorted because the file system gives no order guarantee. The second stream is collected into a list before deleting, so that we do not modify the directory while a directory stream is still open.
:::

**Exercise 5.** Write the text `naïve café` as UTF-8 and print how many characters and how many bytes it has.

:::solution
```java
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) throws IOException {
        Path file = Files.createTempFile("utf8", ".txt");
        String text = "naïve café";
        Files.writeString(file, text, StandardCharsets.UTF_8);

        System.out.println(Files.readString(file, StandardCharsets.UTF_8).length());
        System.out.println(Files.size(file));

        Files.delete(file);
    }
}
```
```output
10
12
```
There are 10 characters; `ï` and `é` take two bytes each in UTF-8, so the file is 12 bytes.
:::

**Mini-challenge: a safe log appender and reader.** Write `append(Path file, String message)` that appends one line per call, and `lastLines(Path file, int n)` that returns the last `n` lines. Append `one`, `two`, `three`, `four` to a temporary file and print the last 2 lines.

:::hint
Use `Files.writeString(path, text + System.lineSeparator(), CREATE, APPEND)` and `Files.readAllLines`. `subList(Math.max(0, size - n), size)` gives the tail.
:::

:::solution
```java
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.List;

public class Main {
    static void append(Path file, String message) throws IOException {
        Files.writeString(file, message + System.lineSeparator(),
                StandardOpenOption.CREATE, StandardOpenOption.APPEND);
    }

    static List<String> lastLines(Path file, int n) throws IOException {
        List<String> lines = Files.readAllLines(file);
        return lines.subList(Math.max(0, lines.size() - n), lines.size());
    }

    public static void main(String[] args) throws IOException {
        Path file = Files.createTempFile("log", ".txt");
        for (String message : List.of("one", "two", "three", "four")) {
            append(file, message);
        }
        System.out.println(lastLines(file, 2));
        Files.delete(file);
    }
}
```
```output
[three, four]
```
`CREATE` together with `APPEND` creates the file if it is missing and otherwise adds to the end. For a very large log you would not load all lines; you would read from the end of the file with a `RandomAccessFile` or `FileChannel`.
:::

## Quick quiz

**1.** What is the difference between `Path` and `Files`?

:::answer
`Path` is an immutable value describing a location; creating it does not touch the disk. `Files` is a utility class with static methods that actually read, write, copy, move, delete and inspect files.
:::

**2.** Why use try-with-resources with `Files.lines`?

:::answer
The returned stream keeps the file open. try-with-resources closes the stream, and with it the file, even if an exception occurs.
:::

**3.** What happens if you write a file in UTF-8 and read it as ISO-8859-1?

:::answer
Nothing fails, but characters outside ASCII come out wrong (mojibake), because the multi-byte UTF-8 sequences are read as several single-byte characters. Always use the same charset for writing and reading.
:::

**4.** Does `Files.writeString(path, text)` append?

:::answer
No. By default it creates the file or truncates an existing one. Pass `StandardOpenOption.APPEND` to add to the end.
:::

**5.** Why is a `BufferedReader` faster than a bare `FileReader`?

:::answer
It reads a large block from the operating system at once and serves subsequent reads from memory, so it makes far fewer expensive system calls.
:::

## Interview corner

* `Path`/`Files` (NIO.2) versus `java.io.File`. (Common.) *Better API, exceptions with detail, symbolic links, attributes, file-system providers.*
* Byte streams versus character streams; what are `InputStreamReader` and `BufferedReader` for? *Charset bridge and buffering.*
* How do you read a very large file? *Stream lines with `Files.lines` or `BufferedReader`, in try-with-resources.*
* What is try-with-resources and what does it do with suppressed exceptions? (Very common.) *Closes in reverse order; `addSuppressed`.*
* What is the decorator pattern in `java.io`? *Wrapping streams to add buffering, decoding, etc.*
* What is Java serialization and why is it discouraged? (Senior.) *Fragile, security risks, use JSON or similar.*
* How would you avoid a corrupted file if the program crashes while writing? *Write to a temp file and atomically move it.*
* What are the risks of building a file path from user input? *Path traversal; normalise and check the base directory.*
* What is the difference between blocking I/O, NIO channels and asynchronous I/O? (Senior.) *Threads per connection versus selectors and buffers versus callbacks and futures.*

## Summary

* Use **`Path`** to describe locations and **`Files`** to do the work: `readString`, `writeString`, `readAllLines`, `write`, `lines`, `list`, `walk`, `copy`, `move`, `delete`, `createTempFile`, `createTempDirectory`.
* Text needs a **charset**; use UTF-8 explicitly and consistently.
* **try-with-resources** closes files, including streams from `Files.lines`, `list` and `walk`.
* `java.io` has byte streams and character streams, combined by wrapping; buffering makes them fast.
* File exceptions are specific subclasses of `IOException`; handle the ones you can act on.
* Sort directory listings, never concatenate paths by hand, and validate user-supplied paths.

Next: [Dates and Times with java.time](lesson:dates-and-times).

## References

* [Java SE 25 API: `java.nio.file` package](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/file/package-summary.html), [`Files`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/file/Files.html) and [`Path`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/file/Path.html)
* [Oracle Java tutorial: Basic I/O](https://docs.oracle.com/javase/tutorial/essential/io/index.html)
* [JEP 400: UTF-8 by Default](https://openjdk.org/jeps/400)
* [Java SE 25 API: `java.io` package](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/io/package-summary.html)
* Joshua Bloch, *Effective Java*, 3rd edition, Item 9 (prefer try-with-resources) and Item 85 (prefer alternatives to Java serialization) (book)
