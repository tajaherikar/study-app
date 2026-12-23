---
title: Reflection and Annotations
description: Inspect and use classes at run time with the reflection API, create dynamic proxies, define and read custom annotations, and understand how frameworks such as Spring and JUnit are built on them.
difficulty: ADVANCED
estimatedTime: 90
order: 45
---

## Why this matters

Most Java code knows its types at compile time. Frameworks cannot: JUnit finds your test methods, Spring creates and wires your beans, Jackson turns JSON into your classes, Hibernate maps your fields to columns, and none of them has seen your code when it was written. They work through **reflection** (examining and using classes, fields and methods at run time) and **annotations** (metadata you attach to code, read by tools and frameworks). Even if you rarely write reflection yourself, you read stack traces full of `java.lang.reflect.Method.invoke`, you debug `NoSuchMethodException` and `InaccessibleObjectException`, and you are asked "how does Spring's `@Autowired` work?" in interviews.

## Prerequisites

* [The JVM: Architecture, Class Loading and Memory](lesson:jvm-architecture-and-memory): `Class` objects and class loading.
* [Abstract Classes and Interfaces](lesson:abstract-classes-and-interfaces): proxies implement interfaces.
* [Exceptions](lesson:exceptions): reflection throws many checked exceptions.
* [Encapsulation and Immutability](lesson:encapsulation-and-immutability): reflection can break encapsulation, and the module system pushes back.

## Concept: The reflection API

Everything starts from a `Class<?>` object, obtained from a type (`Person.class`), an instance (`p.getClass()`) or a name (`Class.forName("com.example.Person")`). From it you get:

| Method | Returns |
|---|---|
| `getName()`, `getSimpleName()`, `getSuperclass()`, `getInterfaces()`, `getModifiers()` | metadata |
| `getFields()`, `getMethods()` | **public** members, including inherited ones |
| `getDeclaredFields()`, `getDeclaredMethods()`, `getDeclaredConstructors()` | **all** members declared by this class (any visibility), not inherited ones |
| `getConstructor(types...)`, `getMethod(name, types...)`, `getDeclaredField(name)` | one specific member (throws `NoSuchXxxException`) |
| `getRecordComponents()`, `getEnumConstants()`, `getPermittedSubclasses()` | records, enums, sealed hierarchies |

And you use them: `constructor.newInstance(args)`, `method.invoke(target, args)`, `field.get(target)` and `field.set(target, value)`. Calling a private member requires `setAccessible(true)`, which the **module system** (since Java 9) may forbid for classes of other modules (see below).

## Concept: Dynamic proxies

`java.lang.reflect.Proxy` creates, at run time, an object that implements one or more **interfaces** and forwards every call to an `InvocationHandler`. This is how frameworks add behaviour without you writing the boilerplate: logging, transactions (`@Transactional`), security checks, remote calls, test mocks (Mockito).

## Concept: Annotations

An **annotation** is metadata, written `@Name(...)`, attached to a class, field, method, parameter, local variable, package, module or even a type use. By itself an annotation does nothing; it is information that the compiler, a build-time **annotation processor** or code at **run time** can read.

Built-in annotations you use daily:

| Annotation | Purpose |
|---|---|
| `@Override` | the compiler checks that the method really overrides something |
| `@Deprecated(since, forRemoval)` | marks an API as obsolete and produces warnings |
| `@FunctionalInterface` | the compiler checks that the interface has exactly one abstract method |
| `@SuppressWarnings("unchecked")` | silences a specific compiler warning |
| `@SafeVarargs` | declares generic varargs safe |

You define your own with `@interface`, and control it with **meta-annotations**:

* `@Retention`: `SOURCE` (only in source), `CLASS` (in the class file, default, invisible at run time) or **`RUNTIME`** (readable through reflection).
* `@Target`: where it may be used (`TYPE`, `METHOD`, `FIELD`, `PARAMETER`, `CONSTRUCTOR`, ...).
* `@Documented`, `@Inherited` (subclasses inherit a class annotation), `@Repeatable` (may be applied several times).

Elements of an annotation look like methods and may have defaults; allowed types are primitives, `String`, `Class`, enums, other annotations and arrays of these. An element named `value` can be written without its name: `@Check("x")`.

## Code examples

### Inspecting a class

```java title="Looking at a class from outside"
import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.util.Arrays;
import java.util.Comparator;

public class Main {
    static class Person {
        private String name;
        public int age;

        public Person() { }

        public Person(String name, int age) {
            this.name = name;
            this.age = age;
        }

        public String greet(String other) {
            return name + " greets " + other;
        }

        private int secret() {
            return 42;
        }

        public static int twice(int x) {
            return x * 2;
        }
    }

    public static void main(String[] args) {
        Class<?> type = Person.class;
        System.out.println(type.getSimpleName() + " / " + type.getName());
        System.out.println(Modifier.toString(type.getModifiers()) + " extends " + type.getSuperclass().getSimpleName());

        Arrays.stream(type.getDeclaredFields())
                .sorted(Comparator.comparing(Field::getName))
                .forEach(f -> System.out.println(Modifier.toString(f.getModifiers()) + " "
                        + f.getType().getSimpleName() + " " + f.getName()));

        Arrays.stream(type.getDeclaredMethods())
                .sorted(Comparator.comparing(Method::getName))
                .forEach(m -> System.out.println(Modifier.toString(m.getModifiers()) + " "
                        + m.getReturnType().getSimpleName() + " " + m.getName()
                        + "(" + m.getParameterCount() + " parameter(s))"));

        System.out.println(Arrays.stream(type.getDeclaredConstructors())
                .map(Constructor::getParameterCount).sorted().toList());
    }
}
```
```output
Person / Main$Person
static extends Object
public int age
private String name
public String greet(1 parameter(s))
private int secret(0 parameter(s))
public static int twice(1 parameter(s))
[0, 2]
```
> A nested class has the binary name Main$Person. Modifier.toString prints modifiers as in source. getDeclaredFields and getDeclaredMethods return members in no guaranteed order, so we sort them to get stable output, a habit worth keeping. The constructors are sorted by parameter count for the same reason.

### Creating objects and calling methods

```java title="newInstance, get, set and invoke"
import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.lang.reflect.Method;

public class Main {
    static class Person {
        private String name;

        public Person(String name) {
            this.name = name;
        }

        public String greet(String other) {
            return name + " greets " + other;
        }

        private int secret() {
            return 42;
        }

        public static int twice(int x) {
            return x * 2;
        }
    }

    public static void main(String[] args) throws Exception {
        Constructor<Person> constructor = Person.class.getConstructor(String.class);
        Person person = constructor.newInstance("Ada");

        Method greet = Person.class.getMethod("greet", String.class);
        System.out.println(greet.invoke(person, "Bo"));

        Field name = Person.class.getDeclaredField("name");
        name.setAccessible(true);                           // needed for private members of other classes
        System.out.println(name.get(person));
        name.set(person, "Cy");
        System.out.println(greet.invoke(person, "Di"));

        Method secret = Person.class.getDeclaredMethod("secret");
        secret.setAccessible(true);
        System.out.println(secret.invoke(person));

        Method twice = Person.class.getMethod("twice", int.class);
        System.out.println(twice.invoke(null, 21));         // static method: the target is null
    }
}
```
```output
Ada greets Bo
Ada
Cy greets Di
42
42
```
> Arguments and results are passed as Object, so primitives are boxed and unboxed automatically. For a static method the target is null. setAccessible(true) bypasses private; this is how serialisation libraries and dependency-injection frameworks fill private fields. It works here because Person is in our own (unnamed) module; the module system can forbid it for JDK classes, as the later example shows.

### What can go wrong

```java title="Reflection exceptions"
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;

public class Main {
    static class Service {
        public void fail() {
            throw new IllegalStateException("business error");
        }
    }

    public static void main(String[] args) throws Exception {
        Service service = new Service();

        try {
            Service.class.getMethod("missing");
        } catch (NoSuchMethodException e) {
            System.out.println("NoSuchMethodException: " + e.getMessage());
        }

        Method fail = Service.class.getMethod("fail");
        try {
            fail.invoke(service);
        } catch (InvocationTargetException e) {
            System.out.println("wrapper: " + e.getClass().getSimpleName());
            System.out.println("real cause: " + e.getCause());
        }

        try {
            fail.invoke(service, "unexpected argument");
        } catch (IllegalArgumentException e) {
            System.out.println("IllegalArgumentException: " + e.getMessage());
        }
    }
}
```
```output
NoSuchMethodException: Main$Service.missing()
wrapper: InvocationTargetException
real cause: java.lang.IllegalStateException: business error
IllegalArgumentException: wrong number of arguments: 1 expected: 0
```
> An exception thrown by the invoked method does not propagate as itself: it is wrapped in an InvocationTargetException, and the real exception is its cause. Forgetting to unwrap it is the reason many reflection-based stack traces seem to hide the real problem. Signature mismatches are only detected at run time, which is the price of reflection: the compiler cannot help.

### Access to another class's private member

```java title="Private means private, unless you ask"
import java.lang.reflect.Field;

public class Main {
    public static void main(String[] args) throws Exception {
        Vault vault = new Vault();
        Field code = Vault.class.getDeclaredField("code");

        try {
            code.get(vault);
        } catch (IllegalAccessException e) {
            System.out.println("IllegalAccessException without setAccessible");
        }

        code.setAccessible(true);
        System.out.println(code.get(vault));

        try {
            Field value = String.class.getDeclaredField("value");
            value.setAccessible(true);
        } catch (RuntimeException e) {
            System.out.println(e.getClass().getSimpleName() + " for a JDK internal field");
        }
    }
}

class Vault {
    private int code = 1234;
}
```
```output
IllegalAccessException without setAccessible
1234
InaccessibleObjectException for a JDK internal field
```
> Reflection normally respects access modifiers, and setAccessible(true) lifts the check for classes in your own code. Since Java 9, the module system adds strong encapsulation: the java.base module does not open its internals, so even setAccessible fails for String.value and similar fields (older libraries that relied on this need a command-line flag such as --add-opens, which is a workaround, not a design). Since Java 16 this strong encapsulation is the default.

### Records and enums through reflection

```java title="Reading records, enums and sealed types"
import java.lang.reflect.RecordComponent;
import java.util.Arrays;

public class Main {
    record Point(int x, int y) { }

    enum Level { LOW, MEDIUM, HIGH }

    sealed interface Shape permits Circle, Square { }
    record Circle(double radius) implements Shape { }
    record Square(double side) implements Shape { }

    public static void main(String[] args) throws Exception {
        for (RecordComponent component : Point.class.getRecordComponents()) {
            System.out.println(component.getName() + ": " + component.getType() + " = "
                    + component.getAccessor().invoke(new Point(3, 4)));
        }

        System.out.println(Arrays.toString(Level.class.getEnumConstants()));
        System.out.println(Point.class.isRecord() + " " + Level.class.isEnum() + " " + Shape.class.isSealed());
        System.out.println(Arrays.stream(Shape.class.getPermittedSubclasses()).map(Class::getSimpleName).sorted().toList());
    }
}
```
```output
x: int = 3
y: int = 4
[LOW, MEDIUM, HIGH]
true true true
[Circle, Square]
```
> Modern Java types are reflectable too. This is how Jackson can serialise records, and how frameworks discover the subclasses of a sealed interface.

### A dynamic proxy

```java title="Adding behaviour without changing the class"
import java.lang.reflect.Proxy;
import java.util.Arrays;

public class Main {
    interface Greeter {
        String greet(String name);
    }

    public static void main(String[] args) {
        Greeter real = name -> "Hello, " + name;

        Greeter logged = (Greeter) Proxy.newProxyInstance(
                Greeter.class.getClassLoader(),
                new Class<?>[] {Greeter.class},
                (proxy, method, arguments) -> {
                    System.out.println("-> " + method.getName() + Arrays.toString(arguments));
                    Object result = method.invoke(real, arguments);
                    System.out.println("<- " + result);
                    return result;
                });

        System.out.println(logged.greet("Ada"));
        System.out.println(Proxy.isProxyClass(logged.getClass()));
    }
}
```
```output
-> greet[Ada]
<- Hello, Ada
Hello, Ada
true
```
> Every call to the proxy goes through the handler, which here logs, delegates to the real object, and logs the result. This is the mechanism behind @Transactional, retry and caching annotations in many frameworks: they wrap your object in a proxy that begins the transaction, calls you, and commits. Note the restriction: a JDK proxy only works for interfaces. For classes, frameworks generate subclasses at run time (with libraries such as ByteBuddy).

### Defining and reading an annotation

```java title="A mini test framework"
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.Comparator;

public class Main {
    @Retention(RetentionPolicy.RUNTIME)
    @Target(ElementType.METHOD)
    @interface Check {
        String value() default "unnamed";
    }

    static class MathChecks {
        @Check("addition")
        public void additionWorks() {
            if (1 + 1 != 2) throw new AssertionError("math is broken");
        }

        @Check
        public void failing() {
            throw new IllegalStateException("something is wrong");
        }

        @Check("division")
        public void divisionByZero() {
            int zero = 0;
            System.out.println(1 / zero);
        }

        public void helper() { }               // not annotated: ignored by the runner
    }

    public static void main(String[] args) throws Exception {
        Object suite = new MathChecks();
        int passed = 0;
        int failed = 0;

        Method[] methods = suite.getClass().getDeclaredMethods();
        Arrays.sort(methods, Comparator.comparing(Method::getName));

        for (Method method : methods) {
            Check check = method.getAnnotation(Check.class);
            if (check == null) {
                continue;
            }
            try {
                method.invoke(suite);
                passed++;
                System.out.println("PASS " + method.getName() + " (" + check.value() + ")");
            } catch (InvocationTargetException e) {
                failed++;
                System.out.println("FAIL " + method.getName() + " (" + check.value() + "): " + e.getCause().getMessage());
            }
        }
        System.out.println(passed + " passed, " + failed + " failed");
    }
}
```
```output
PASS additionWorks (addition)
FAIL divisionByZero (division): / by zero
FAIL failing (unnamed): something is wrong
1 passed, 2 failed
```
> The runner finds the methods carrying the annotation, calls them, and reports. This is, in miniature, what JUnit does with @Test. The annotation has RUNTIME retention, so it is visible to reflection, and METHOD target, so the compiler rejects it anywhere else. The element value has a default, so @Check alone is legal and reports "unnamed". Unannotated methods (helper) are simply ignored: annotations on their own change nothing, a reader (here our runner) gives them meaning. We sort the methods because getDeclaredMethods has no defined order.

### Validation with annotations on fields

```java title="A tiny bean validator"
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

public class Main {
    @Retention(RetentionPolicy.RUNTIME)
    @Target(ElementType.FIELD)
    @interface NotBlank { }

    @Retention(RetentionPolicy.RUNTIME)
    @Target(ElementType.FIELD)
    @interface Min {
        int value();
    }

    static class SignUp {
        @NotBlank private final String username;
        @Min(18) private final int age;
        private final String note;                       // no constraints

        SignUp(String username, int age, String note) {
            this.username = username;
            this.age = age;
            this.note = note;
        }
    }

    static List<String> validate(Object bean) throws IllegalAccessException {
        List<String> problems = new ArrayList<>();
        Field[] fields = bean.getClass().getDeclaredFields();
        Arrays.sort(fields, Comparator.comparing(Field::getName));
        for (Field field : fields) {
            field.setAccessible(true);
            Object value = field.get(bean);
            if (field.isAnnotationPresent(NotBlank.class)
                    && (value == null || value.toString().isBlank())) {
                problems.add(field.getName() + " must not be blank");
            }
            Min min = field.getAnnotation(Min.class);
            if (min != null && ((Integer) value) < min.value()) {
                problems.add(field.getName() + " must be at least " + min.value());
            }
        }
        return problems;
    }

    public static void main(String[] args) throws Exception {
        System.out.println(validate(new SignUp("ada", 36, null)));
        System.out.println(validate(new SignUp("  ", 15, "x")));
    }
}
```
```output
[]
[age must be at least 18, username must not be blank]
```
> This is the idea behind Bean Validation (Jakarta Validation, with @NotBlank, @Min, @Size) as used in Spring: constraints are declared next to the data, and a generic validator reads them by reflection. Notice that the validator never mentions SignUp, so it works for any class.

### Repeatable annotations and retention

```java title="Repeatable annotations and retention policies"
import java.lang.annotation.Repeatable;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.util.Arrays;

public class Main {
    @Retention(RetentionPolicy.RUNTIME)
    @Repeatable(Roles.class)
    @interface Role {
        String value();
    }

    @Retention(RetentionPolicy.RUNTIME)
    @interface Roles {
        Role[] value();
    }

    @Retention(RetentionPolicy.SOURCE)
    @interface SourceOnly { }

    @Retention(RetentionPolicy.RUNTIME)
    @interface Visible { }

    @Role("admin")
    @Role("auditor")
    @SourceOnly
    @Visible
    static class Account { }

    public static void main(String[] args) {
        System.out.println(Arrays.stream(Account.class.getAnnotationsByType(Role.class))
                .map(Role::value).toList());
        System.out.println(Account.class.isAnnotationPresent(SourceOnly.class));
        System.out.println(Account.class.isAnnotationPresent(Visible.class));
        System.out.println(Account.class.getAnnotations().length);
    }
}
```
```output
[admin, auditor]
false
true
2
```
> Two @Role annotations on the same element are stored by the compiler inside the container annotation @Roles, and getAnnotationsByType hides that detail. The SOURCE annotation is discarded by the compiler, so reflection never sees it; the class has two visible annotations in the class file: the container @Roles and @Visible. Choose RUNTIME retention only when something reads the annotation at run time, because everything that is not SOURCE is stored in the class file.

### Annotations on the compiler's side

The compiler itself enforces some annotations. Using `@Override` on a method that overrides nothing is an error, which is why you should always write it:

```java title="@Override catches typos at compile time" no-run
class Animal {
    void makeSound() { }
}

class Dog extends Animal {
    @Override
    void makeSounds() { }          // typo: this is a new method, not an override
}
```

```text
Dog.java:7: error: method does not override or implement a method from a supertype
    @Override
    ^
```

> Without the annotation the typo would silently create a second method, and calls through Animal would never reach it. @FunctionalInterface works the same way for interfaces, and @SafeVarargs and @SuppressWarnings guide the compiler's warnings.

## Common mistakes and gotchas

**Using reflection where normal code works.** It is slower, unchecked at compile time, and harder to read and debug. It is for frameworks and tooling.

**Forgetting `InvocationTargetException`.** The exception thrown by the invoked method is its *cause*.

**Relying on the order of `getDeclaredMethods()`/`getDeclaredFields()`.** It is unspecified; sort when order matters.

**`getMethods()` versus `getDeclaredMethods()`.** The first gives public members including inherited ones; the second gives all members declared in this class only.

**Hard-coding names as strings.** Renaming a method silently breaks the reflective call. Prefer method references, interfaces and annotations where possible.

**Annotations with the default (CLASS) retention.** They are invisible at run time, and the reader finds `getAnnotation` returning `null`. Add `@Retention(RetentionPolicy.RUNTIME)`.

**Thinking annotations do something by themselves.** They are only data; something has to read them.

**`setAccessible(true)` and the module system.** Fails with `InaccessibleObjectException` for JDK internals; `--add-opens` is a workaround, not a design.

**Breaking encapsulation and invariants.** Reflection can change `final` fields and bypass constructors and validation; do not do it in application code.

**Proxies for classes.** `java.lang.reflect.Proxy` handles interfaces only.

**Self-invocation with proxies.** A proxy-based `@Transactional` has no effect when one method of a bean calls another on `this`: the call does not go through the proxy.

**Performance in hot paths.** A reflective call needs access checks and boxing. The JVM optimises it well after warm-up, but caching `Method` objects, or using `MethodHandle`s, matters in tight loops.

**Reflection and native-image/AOT builds.** Tools such as GraalVM native image need to know the reflective access in advance (configuration or annotations).

**Annotation processors that do too much.** Generating code at compile time is powerful (Lombok, MapStruct, Dagger), but hurts readability and debugging when overused.

## Under the hood

**`Class` objects hold the metadata.** Reflection does not parse anything at call time: when a class is loaded, the JVM stores its fields, methods and annotations in metaspace, and `getDeclaredMethods()` builds `Method` objects as *copies* of that data (each call returns new objects, so cache them).

**How `Method.invoke` runs.** In older JDKs the first calls used a native accessor and, after about 15 invocations, the JVM generated a bytecode stub. Since JDK 18 (JEP 416) reflection is implemented on top of **method handles**, which the JIT can inline, so reflective calls are much closer in speed to direct calls. The boxing of arguments and the `Object[]` allocation remain.

**Method handles and VarHandles.** `java.lang.invoke.MethodHandle` is a typed, directly executable reference to a method, resolved once and checked at lookup time, with performance close to normal calls. `VarHandle` does the same for fields and arrays, with the memory-ordering modes (`volatile`, `acquire`/`release`) used in `java.util.concurrent`. `invokedynamic`, behind lambdas, uses them.

**Annotations are interfaces.** At run time `method.getAnnotation(Check.class)` returns a dynamic **proxy** that implements the annotation interface, backed by the values stored in the class file (that is why annotation elements look like methods). The class-file attributes are `RuntimeVisibleAnnotations` and `RuntimeInvisibleAnnotations`.

**JDK proxies.** `Proxy.newProxyInstance` generates (and caches) a class, for example `jdk.proxy1.$Proxy0`, that implements your interfaces; each method calls `handler.invoke(this, method, args)`. For classes, frameworks use bytecode generation (ByteBuddy, in older versions CGLIB) to create subclasses.

**Annotation processing.** Annotation processors (`javax.annotation.processing`) run **inside the compiler**, see the declarations (not the method bodies), and can generate new source files in the same compilation round. Because everything happens at build time, there is no run-time reflection cost, which is why Dagger, MapStruct and Micronaut prefer it to reflection.

**Strong encapsulation.** With the module system, a package is accessible by reflection only if its module `exports` it (public members) or `opens` it (also private members). That is why the JDK internals are sealed off and why frameworks ask you to write `opens com.example.model to com.fasterxml.jackson.databind;` in `module-info.java` (see the lesson on modules).

**Cost summary.** Reflection can be 10 to 100 times slower than a direct call in cold code and typically a few times slower when warmed up, but it is rarely the bottleneck compared to I/O and database calls.

## Best practices

* **Do not use reflection when a normal interface, lambda or enum will do.**
* **Cache** the `Class`, `Method` and `Field` objects you look up; do the lookup once.
* **Unwrap** `InvocationTargetException` and report the cause.
* **Sort** reflective results when output order matters.
* **Mark custom annotations** with `@Retention`, `@Target` and `@Documented`; give elements sensible defaults.
* Let **frameworks** do the reflection; write annotations, not reflection code, in business logic.
* **Never rely on `setAccessible`** for JDK classes; design with proper APIs.
* Always write **`@Override`**, `@FunctionalInterface` and `@Deprecated(since = "...", forRemoval = ...)` where they apply.
* Prefer **compile-time** processing (annotation processors, records, sealed types) to run-time reflection when startup time or native images matter.
* Keep reflective code **small, isolated and well tested**, as it fails at run time, not compile time.

## Practice

**Exercise 1.** Print the names of all public methods of `java.util.List` whose name starts with `"add"`, sorted and without duplicates.

:::solution
```java
import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        System.out.println(Arrays.stream(List.class.getMethods())
                .map(Method::getName)
                .filter(name -> name.startsWith("add"))
                .distinct()
                .sorted()
                .toList());
    }
}
```
```output
[add, addAll, addFirst, addLast]
```
`getMethods()` returns every public method including the overloads, so `distinct()` is needed. `addFirst` and `addLast` are the Java 21 methods of `SequencedCollection`-based lists.
:::

**Exercise 2.** Use reflection to create a `StringBuilder` from its constructor taking a `String`, append `"!"` with `Method.invoke`, and print the result.

:::solution
```java
import java.lang.reflect.Constructor;
import java.lang.reflect.Method;

public class Main {
    public static void main(String[] args) throws Exception {
        Constructor<StringBuilder> constructor = StringBuilder.class.getConstructor(String.class);
        StringBuilder sb = constructor.newInstance("hello");

        Method append = StringBuilder.class.getMethod("append", String.class);
        append.invoke(sb, "!");

        System.out.println(sb);
    }
}
```
```output
hello!
```
`append` is heavily overloaded, so the parameter types in `getMethod` select the right one.
:::

**Exercise 3.** Why does this print `null`, and how do you fix it?

```java
import java.lang.annotation.ElementType;
import java.lang.annotation.Target;

public class Main {
    @Target(ElementType.TYPE)
    @interface Info {
        String value();
    }

    @Info("demo")
    static class Demo { }

    public static void main(String[] args) {
        System.out.println(Demo.class.getAnnotation(Info.class));
    }
}
```

:::solution
The annotation has the default retention `CLASS`: it is stored in the class file, but not available at run time. Add `@Retention(RetentionPolicy.RUNTIME)`:

```java
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

public class Main {
    @Retention(RetentionPolicy.RUNTIME)
    @Target(ElementType.TYPE)
    @interface Info {
        String value();
    }

    @Info("demo")
    static class Demo { }

    public static void main(String[] args) {
        System.out.println(Demo.class.getAnnotation(Info.class).value());
    }
}
```
```output
demo
```
:::

**Exercise 4.** Write a dynamic proxy that counts how many times each method of a `List<String>` is called, then call `add` twice and `size` once and print the counts in alphabetical order.

:::hint
Use a `TreeMap<String, Integer>` and `merge`. Delegate with `method.invoke(real, args)`.
:::

:::solution
```java
import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public class Main {
    @SuppressWarnings("unchecked")
    public static void main(String[] args) {
        List<String> real = new ArrayList<>();
        Map<String, Integer> counts = new TreeMap<>();

        List<String> counting = (List<String>) Proxy.newProxyInstance(
                List.class.getClassLoader(),
                new Class<?>[] {List.class},
                (proxy, method, arguments) -> {
                    counts.merge(method.getName(), 1, Integer::sum);
                    return method.invoke(real, arguments);
                });

        counting.add("a");
        counting.add("b");
        System.out.println(counting.size());
        System.out.println(counts);
    }
}
```
```output
2
{add=2, size=1}
```
The handler runs for every call, records it, and forwards it to the real list.
:::

**Exercise 5.** Write a `@Column(name)` annotation for fields (RUNTIME retention) and a method `columns(Class<?>)` that returns the column names of all annotated fields, in alphabetical order of the field names. Test it with a class `User` that has the annotated fields `id` (column `user_id`) and `email` (column `mail`), and one unannotated field.

:::solution
```java
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.lang.reflect.Field;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

public class Main {
    @Retention(RetentionPolicy.RUNTIME)
    @Target(ElementType.FIELD)
    @interface Column {
        String value();
    }

    static class User {
        @Column("user_id") long id;
        @Column("mail") String email;
        String transientInfo;
    }

    static List<String> columns(Class<?> type) {
        return Arrays.stream(type.getDeclaredFields())
                .sorted(Comparator.comparing(Field::getName))
                .filter(f -> f.isAnnotationPresent(Column.class))
                .map(f -> f.getAnnotation(Column.class).value())
                .toList();
    }

    public static void main(String[] args) {
        System.out.println(columns(User.class));
    }
}
```
```output
[mail, user_id]
```
The fields are sorted by name (`email`, then `id`), so the columns come out as `mail`, `user_id`. This is the core of an ORM mapping: JPA's `@Column` works in the same way.
:::

**Mini-challenge: a reflective toString.** Write `static String describe(Object o)` that returns `ClassName{field=value, ...}` for all declared fields (any visibility), sorted by field name, using reflection. Test it with `new Point(1, 2)` where `Point` is a class with private `int x` and `int y`, so the result is `Point{x=1, y=2}`.

:::hint
`setAccessible(true)`, `field.get(o)`, and `String.join(", ", parts)`. Skip synthetic fields (`field.isSynthetic()`).
:::

:::solution
```java
import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

public class Main {
    static class Point {
        private final int x;
        private final int y;

        Point(int x, int y) {
            this.x = x;
            this.y = y;
        }
    }

    static String describe(Object o) throws IllegalAccessException {
        Field[] fields = o.getClass().getDeclaredFields();
        Arrays.sort(fields, Comparator.comparing(Field::getName));

        List<String> parts = new ArrayList<>();
        for (Field field : fields) {
            if (field.isSynthetic()) {
                continue;
            }
            field.setAccessible(true);
            parts.add(field.getName() + "=" + field.get(o));
        }
        return o.getClass().getSimpleName() + "{" + String.join(", ", parts) + "}";
    }

    public static void main(String[] args) throws Exception {
        System.out.println(describe(new Point(1, 2)));
    }
}
```
```output
Point{x=1, y=2}
```
Libraries such as Apache Commons `ToStringBuilder` work this way. In your own classes a record (which generates `toString` at compile time) or an IDE-generated `toString` is better: it is faster, checked by the compiler and survives renaming.
:::

## Quick quiz

**1.** What is the difference between `getMethods()` and `getDeclaredMethods()`?

:::answer
`getMethods()` returns the public methods of the class including those inherited from superclasses and interfaces. `getDeclaredMethods()` returns all methods (any visibility) declared by that class itself, excluding inherited ones.
:::

**2.** What does `setAccessible(true)` do, and what limits it?

:::answer
It switches off the Java access checks for that reflected member, so private members can be read, written or invoked. The module system limits it: for packages of other modules that do not `open` them (such as JDK internals), it throws `InaccessibleObjectException`.
:::

**3.** Which retention policy do you need for an annotation read via reflection?

:::answer
`RetentionPolicy.RUNTIME`. With `SOURCE` the compiler discards it, and with the default `CLASS` it is stored in the class file but not visible at run time.
:::

**4.** How does a dynamic proxy work, and what is its main restriction?

:::answer
`Proxy.newProxyInstance` creates a class at run time that implements the given interfaces and forwards each call to an `InvocationHandler`, which can add behaviour and delegate to the real object. It only works for interfaces, not for classes.
:::

**5.** Why is the exception from a method invoked via reflection wrapped?

:::answer
`Method.invoke` throws `InvocationTargetException` to distinguish an exception thrown *by the invoked method* (available as the cause) from reflection's own failures such as `IllegalAccessException`.
:::

## Interview corner

* What is reflection? What are its uses and drawbacks? (Very common.) *Inspect and invoke at run time; frameworks; slower, unsafe, breaks encapsulation.*
* How does Spring's dependency injection (`@Autowired`, `@Component`) work? (Very common, mid.) *Classpath scanning, reading annotations, creating beans by constructor reflection, injecting through constructors and fields, proxies.*
* What are annotations, and how do you create one? Retention and target? (Common.) *`@interface`, meta-annotations.*
* `@Override`, `@FunctionalInterface`, `@Deprecated`: what do they do? *Compiler checks and warnings.*
* What is a dynamic proxy? JDK proxy versus CGLIB/ByteBuddy. *Interfaces versus subclass generation.*
* How can you break a singleton with reflection, and how do you protect against it? (Common.) *Call the private constructor with `setAccessible`; use an `enum` singleton.*
* What is `InaccessibleObjectException` and the `--add-opens` flag? (Senior.) *Strong encapsulation of modules.*
* Reflection versus `MethodHandle`s; annotation processing versus reflection. (Senior.) *Performance, compile-time versus run-time.*
* How does JUnit find your tests? *Annotation scanning and reflection.*

## Summary

* **Reflection** (`Class`, `Field`, `Method`, `Constructor`, `RecordComponent`) lets code inspect and use types it did not know at compile time; `getDeclaredXxx` returns a class's own members of any visibility, `getXxx` the public ones including inherited.
* `invoke` wraps the target's exceptions in `InvocationTargetException`; `setAccessible(true)` lifts access checks, but modules can block it.
* **Dynamic proxies** implement interfaces at run time and route calls through an `InvocationHandler`, the basis of declarative transactions, mocks and AOP.
* **Annotations** are metadata defined with `@interface` and controlled by `@Retention`, `@Target`, `@Repeatable`; **runtime-retained** annotations are read by frameworks through reflection, others by the compiler or annotation processors.
* Use reflection sparingly, cache lookups, and prefer compile-time techniques where you can.

Next: [Design Patterns in Java](lesson:design-patterns-in-java).

## References

* [Oracle Java tutorial: The Reflection API](https://docs.oracle.com/javase/tutorial/reflect/index.html) and [Annotations](https://docs.oracle.com/javase/tutorial/java/annotations/index.html)
* [Java SE 25 API: `java.lang.reflect`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/package-summary.html) and [`java.lang.annotation`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/annotation/package-summary.html)
* [JEP 416: Reimplement Core Reflection with Method Handles](https://openjdk.org/jeps/416)
* [JEP 396](https://openjdk.org/jeps/396) and [JEP 403](https://openjdk.org/jeps/403): strong encapsulation of JDK internals
* Joshua Bloch, *Effective Java*, 3rd edition, Items 39 to 41 (prefer annotations to naming patterns; use `@Override`; use marker interfaces to define types) and Item 65 (prefer interfaces to reflection) (book)
