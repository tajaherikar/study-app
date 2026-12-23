---
title: Build Tools - Maven and Gradle
description: Understand what a Java build tool does, then build, test and package a project with Maven and Gradle, manage dependencies and their conflicts, and read the build lifecycle.
difficulty: INTERMEDIATE
estimatedTime: 90
order: 54
---

## Why this matters

Real Java projects are not a pile of `.java` files compiled by hand. They have dozens or hundreds of library dependencies (and the dependencies' dependencies), tests, resources, several modules and a release process. A **build tool** describes all of that in one file so that anyone, and any CI server, can run the same command and get the same result: `mvn package` or `gradle build`. Every Spring Boot project starts with a `pom.xml` or a `build.gradle`, and "how does Maven resolve dependency conflicts?", "what is the difference between `compile` and `provided` scope?" and "Maven or Gradle?" are standard interview questions.

## Prerequisites

* [Packaging and Tooling](lesson:packaging-and-tooling): `javac`, `jar`, the class path and manifests, which a build tool automates.
* [Modules and the Java Platform Module System](lesson:modules-and-jpms): modules are one way to structure projects.
* [Unit Testing with JUnit 5](lesson:unit-testing-with-junit-5) and [Logging in Java](lesson:logging-in-java): the libraries we will declare as dependencies.

## Concept: What a build tool does

A build tool automates the steps from source code to a deliverable:

1. **Dependency management**: download libraries (and their transitive dependencies) from a repository such as **Maven Central**, with the right versions, and put them on the class path.
2. **Compilation** of main and test sources, with the right Java release.
3. **Testing**: run the tests and fail the build if one fails.
4. **Packaging**: create the `.jar` (or `.war`, or a container image), possibly with all dependencies inside ("fat jar").
5. **Verification, publishing and release**: static analysis, coverage, deploying the artifact to a repository.

Both major tools use the same conventional **project layout**:

```text
shop/
├── pom.xml  (or build.gradle.kts + settings.gradle.kts)
├── src/
│   ├── main/
│   │   ├── java/        production code
│   │   └── resources/   config files, templates, static files
│   └── test/
│       ├── java/        tests
│       └── resources/   test data
└── target/  (Maven)   or   build/  (Gradle)    generated output; never commit it
```

Every library is identified by **coordinates**: `groupId:artifactId:version`, for example `org.slf4j:slf4j-api:2.0.16`. The same coordinates work in Maven and Gradle and in the repository URL, because they map to a path: `org/slf4j/slf4j-api/2.0.16/slf4j-api-2.0.16.jar`.

## Concept: Maven

**Maven** (Apache, 2004) is *declarative* and convention-based: you describe the project in an XML file, the **POM** (Project Object Model), and Maven knows what to do.

* **Lifecycle**: a fixed sequence of **phases**; running a phase runs all earlier phases too. The default lifecycle includes `validate`, `compile`, `test`, `package`, `verify`, `install` (copy into your local repository `~/.m2`) and `deploy` (publish to a remote repository). `mvn package` therefore compiles, tests and builds the jar. A separate `clean` lifecycle deletes `target/`.
* **Plugins and goals**: the work is done by plugins bound to phases: the compiler plugin to `compile`, Surefire to `test`, the jar plugin to `package`.
* **Dependency scopes**: `compile` (default: needed everywhere), `provided` (needed to compile, supplied at run time by the container), `runtime` (not needed to compile, e.g. a JDBC driver), `test` (only for tests).
* **Inheritance and BOMs**: a parent POM or an imported *bill of materials* fixes versions for a whole family of libraries (Spring Boot uses this).
* **Multi-module builds**: a parent POM lists `<modules>`; they are built in dependency order.

## Concept: Gradle

**Gradle** (2008) describes the build as a **program** in a Groovy or Kotlin DSL (`build.gradle.kts`): plugins add tasks (`compileJava`, `test`, `jar`, `build`), and tasks form a dependency graph that Gradle executes. Its strengths are speed, through **incremental builds** (a task whose inputs and outputs are unchanged is skipped, shown as `UP-TO-DATE`), a build cache and a long-lived daemon, and flexibility for large or non-standard builds. Gradle is the default for Android and common in Kotlin and large multi-project builds; Maven is the long-standing default in many enterprises and for plain Java services. Both are fine; know one well and be able to read the other.

## Code examples

### A project built with Maven

This `pom.xml` describes a small project with a runtime dependency (SLF4J), a test dependency (JUnit 5) and a runnable jar:

```text
<project xmlns="http://maven.apache.org/POM/4.0.0" ...>
  <modelVersion>4.0.0</modelVersion>

  <groupId>com.example</groupId>
  <artifactId>shop</artifactId>
  <version>1.0.0-SNAPSHOT</version>
  <packaging>jar</packaging>

  <properties>
    <maven.compiler.release>25</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    <junit.version>5.11.4</junit.version>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.slf4j</groupId>
      <artifactId>slf4j-api</artifactId>
      <version>2.0.16</version>
    </dependency>
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <version>${junit.version}</version>
      <scope>test</scope>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-jar-plugin</artifactId>
        <version>3.4.2</version>
        <configuration>
          <archive><manifest><mainClass>com.example.shop.App</mainClass></manifest></archive>
        </configuration>
      </plugin>
    </plugins>
  </build>
</project>
```

The two classes are an ordinary `Prices` class with a `withVatCents` method and an `App` with a `main` method, plus a JUnit test for `Prices`, laid out in `src/main/java` and `src/test/java` as above. Running `mvn package` on this project (real output from Maven 3.9.9 on JDK 25; the lines about plugin downloads on the first run and the timing summary are omitted):

```text
$ mvn clean package
[INFO] Scanning for projects...
[INFO] --------------------------< com.example:shop >--------------------------
[INFO] Building shop 1.0.0-SNAPSHOT
[INFO]   from pom.xml
[INFO] --------------------------------[ jar ]---------------------------------
[INFO] --- clean:3.2.0:clean (default-clean) @ shop ---
[INFO] --- resources:3.3.1:resources (default-resources) @ shop ---
[INFO] --- compiler:3.13.0:compile (default-compile) @ shop ---
[INFO] Compiling 2 source files with javac [debug release 25] to target\classes
[INFO] --- resources:3.3.1:testResources (default-testResources) @ shop ---
[INFO] --- compiler:3.13.0:testCompile (default-testCompile) @ shop ---
[INFO] Compiling 1 source file with javac [debug release 25] to target\test-classes
[INFO] --- surefire:3.5.2:test (default-test) @ shop ---
[INFO] Using auto detected provider org.apache.maven.surefire.junitplatform.JUnitPlatformProvider
[INFO] Running com.example.shop.PricesTest
[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0
[INFO] --- jar:3.4.2:jar (default-jar) @ shop ---
[INFO] Building jar: ...\target\shop-1.0.0-SNAPSHOT.jar
[INFO] BUILD SUCCESS
```

Each `--- plugin:version:goal (execution id) ---` line is one plugin goal bound to a lifecycle phase, in lifecycle order. The result is a jar that runs with the manifest's `Main-Class`, which the plugin configuration set:

```text
$ java -jar target/shop-1.0.0-SNAPSHOT.jar
Gross for 1999 cents at 25% VAT: 2499
```

And when a test fails, the build fails (the build stops, no jar is made, and the exit code is not zero, which is what CI reacts to):

```text
$ mvn test
[ERROR] Tests run: 2, Failures: 1, Errors: 0, Skipped: 0, Time elapsed: 0.139 s <<< FAILURE! -- in com.example.shop.PricesTest
[ERROR] com.example.shop.PricesTest.addsVat -- Time elapsed: 0.018 s <<< FAILURE!
org.opentest4j.AssertionFailedError: expected: <2500> but was: <2499>
	at com.example.shop.PricesTest.addsVat(PricesTest.java:11)
[ERROR] Failures:
[ERROR]   PricesTest.addsVat:11 expected: <2500> but was: <2499>
[INFO] BUILD FAILURE
```

The transitive dependencies Maven resolved for this POM, from `mvn dependency:tree`, show how one declared dependency (`junit-jupiter`) pulls in several more:

```text
[INFO] com.example:shop:jar:1.0.0-SNAPSHOT
[INFO] +- org.slf4j:slf4j-api:jar:2.0.16:compile
[INFO] \- org.junit.jupiter:junit-jupiter:jar:5.11.4:test
[INFO]    +- org.junit.jupiter:junit-jupiter-api:jar:5.11.4:test
[INFO]    |  +- org.opentest4j:opentest4j:jar:1.3.0:test
[INFO]    |  +- org.junit.platform:junit-platform-commons:jar:1.11.4:test
[INFO]    |  \- org.apiguardian:apiguardian-api:jar:1.1.2:test
[INFO]    +- org.junit.jupiter:junit-jupiter-params:jar:5.11.4:test
[INFO]    \- org.junit.jupiter:junit-jupiter-engine:jar:5.11.4:test
[INFO]       \- org.junit.platform:junit-platform-engine:jar:1.11.4:test
```

### The same project with Gradle

This is the whole `build.gradle.kts` (Kotlin DSL), plus a one-line `settings.gradle.kts` with `rootProject.name = "shop"`:

```text
plugins {
    java
    application
}

group = "com.example"
version = "1.0.0-SNAPSHOT"

java {
    toolchain { languageVersion = JavaLanguageVersion.of(25) }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("org.slf4j:slf4j-api:2.0.16")
    testImplementation("org.junit.jupiter:junit-jupiter:5.11.4")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

application {
    mainClass = "com.example.shop.App"
}

tasks.test {
    useJUnitPlatform()
}
```

With the same sources in `src/main/java` and `src/test/java`, real output of Gradle 9.1.0 on JDK 25 (first build, then the same command again without changes, which skips everything because inputs and outputs did not change):

```text
$ gradle build
> Task :compileJava
> Task :processResources NO-SOURCE
> Task :classes
> Task :jar
> Task :startScripts
> Task :distTar
> Task :distZip
> Task :assemble
> Task :compileTestJava
> Task :processTestResources NO-SOURCE
> Task :testClasses
> Task :test
> Task :check
> Task :build

BUILD SUCCESSFUL

$ gradle build
> Task :compileJava UP-TO-DATE
> Task :compileTestJava UP-TO-DATE
> Task :test UP-TO-DATE
> Task :build UP-TO-DATE

BUILD SUCCESSFUL

$ gradle run
Gross for 1999 cents at 25% VAT: 2499
```

(The second listing is shortened: Gradle prints every task, all marked `UP-TO-DATE` or `NO-SOURCE`.) Gradle's configurations name the dependency scopes: `implementation` (needed to compile and run, but not exposed to consumers), `api` (with the `java-library` plugin: exposed), `compileOnly`, `runtimeOnly`, `testImplementation`, `testRuntimeOnly`. The **wrapper** (`gradlew`, committed to the repository) pins the Gradle version so everyone builds with the same one; Maven has the equivalent `mvnw`.

### How a dependency conflict is resolved

If library A needs `lib:1.0` and your project also depends on library B that needs `lib:2.0`, only one version can be on the class path. Maven uses **nearest definition wins** (the shortest path in the dependency tree; on a tie, the first declared). Gradle picks the **highest version** by default. This small program models both rules on a tree:

```java title="Nearest wins versus newest wins"
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class Main {
    record Node(String lib, String version, List<Node> children) {
        Node(String lib, String version, Node... children) {
            this(lib, version, List.of(children));
        }
    }

    record Found(String version, int depth, int order) {
    }

    static void walk(Node node, int depth, List<Found> found, String target) {
        if (node.lib().equals(target)) {
            found.add(new Found(node.version(), depth, found.size()));
        }
        for (Node child : node.children()) {
            walk(child, depth + 1, found, target);
        }
    }

    static int[] parts(String v) {
        return java.util.Arrays.stream(v.split("\\.")).mapToInt(Integer::parseInt).toArray();
    }

    static int compareVersions(String a, String b) {
        int[] x = parts(a);
        int[] y = parts(b);
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int xi = i < x.length ? x[i] : 0;
            int yi = i < y.length ? y[i] : 0;
            if (xi != yi) {
                return Integer.compare(xi, yi);
            }
        }
        return 0;
    }

    public static void main(String[] args) {
        // app -> A -> lib 1.0
        // app -> B -> C -> lib 2.0
        Node app = new Node("app", "1",
                new Node("A", "1", new Node("lib", "1.0")),
                new Node("B", "1", new Node("C", "1", new Node("lib", "2.0"))));

        List<Found> found = new ArrayList<>();
        walk(app, 0, found, "lib");
        System.out.println("candidates: " + found);

        Found nearest = found.stream().min(Comparator.comparingInt(Found::depth).thenComparingInt(Found::order)).orElseThrow();
        Found newest = found.stream().max((a, b) -> compareVersions(a.version(), b.version())).orElseThrow();

        System.out.println("Maven (nearest wins): lib " + nearest.version());
        System.out.println("Gradle (newest wins): lib " + newest.version());
        System.out.println("1.10 is newer than 1.9: " + (compareVersions("1.10", "1.9") > 0));
    }
}
```
```output
candidates: [Found[version=1.0, depth=2, order=0], Found[version=2.0, depth=3, order=1]]
Maven (nearest wins): lib 1.0
Gradle (newest wins): lib 2.0
1.10 is newer than 1.9: true
```
> The same dependency tree gives different versions with the two tools' default strategies, which is why unexpected NoSuchMethodError or ClassNotFoundException at run time often means a version conflict. The last line shows why versions must be compared numerically per part, never as text: as strings "1.10" sorts before "1.9". Declaring the version you want directly in your own POM makes it the nearest, and dependencyManagement (Maven) or constraints and platforms (Gradle) pin versions for the whole project.

## Dependency management in practice

**Versions.** Use fixed versions, not ranges or `LATEST`, so that a build today and next month gives the same result. Keep versions in one place: Maven `<properties>` or `dependencyManagement`, Gradle a version catalog (`gradle/libs.versions.toml`). A **SNAPSHOT** version (`1.0.0-SNAPSHOT`) means "work in progress, may change"; release versions are immutable once published.

**Inspecting.** `mvn dependency:tree` and `gradle dependencies` show what was resolved and why. `mvn dependency:analyze` finds declared-but-unused and used-but-undeclared dependencies.

**Repositories.** Maven Central is the default. Companies run an internal repository manager (Nexus, Artifactory) as a proxy cache and for private artifacts. Downloaded artifacts are cached locally (`~/.m2/repository`, `~/.gradle/caches`).

**Security.** Dependencies are code you run. Keep them updated (Dependabot or Renovate), scan for known vulnerabilities (OWASP Dependency-Check, `npm audit`-style tools for Java), and prefer well-maintained libraries.

**Bill of Materials (BOM).** A POM that only declares versions for a family of libraries, so that you can omit the version in your dependencies. Spring Boot's `spring-boot-dependencies` is the best-known one.

**Fat jars.** `java -jar` only reads the jar's own classes plus its manifest `Class-Path`. To ship an application as a single file, a plugin repackages the dependencies into it: Spring Boot's Maven/Gradle plugin, the Maven Shade plugin, or Gradle's Shadow plugin. Alternatives are a directory with `lib/*.jar` (what Gradle's `distZip` makes), a `jlink` runtime image, or a container image built with Jib or a Dockerfile.

## Common mistakes and gotchas

**Committing `target/` or `build/`**, IDE files, or the local repository to Git. Add them to `.gitignore`.

**Version ranges and `LATEST`.** Non-reproducible builds: a new release of a library can break yesterday's working project.

**Forgetting `<scope>test</scope>`** so that JUnit ends up inside the production jar.

**Two versions of the same library** (conflicting transitive dependencies) leading to `NoSuchMethodError` at run time. Diagnose with the dependency tree, then pin the version.

**Compiling with one JDK, running with another.** `maven.compiler.release` (or the Gradle toolchain) makes the target explicit; CI and the developer machines should use the same JDK major version.

**Building with an old tool version.** Old plugin versions do not support new Java class files; keep plugins and the wrapper up to date.

**Running `mvn install` or `package` while tests are broken, with `-DskipTests` as the fix.** Skipping tests on the main branch defeats the build.

**Using `mvn` or `gradle` from your machine instead of the wrapper**, so that a colleague gets a different version.

**Putting secrets (repository passwords, signing keys) in the POM or `build.gradle`.** Use environment variables or the tool's settings or credential store.

**`clean` forgotten after refactoring or renaming**, leaving stale classes in `target/`. A clean build is the first step when something is inexplicable.

**Treating the build file as unmaintainable.** Large copy-pasted POMs and build scripts rot; use parent POMs, BOMs, convention plugins and a version catalog.

## Under the hood

**How Maven runs a phase.** The command line `mvn package` names a phase. Maven builds the **effective POM** (your POM, merged with the parent POM and the super-POM that supplies defaults), looks up which plugin goals are bound to each phase for the packaging type (`jar`), and executes the goals of every phase up to `package` in order. Each goal is a Java class in a plugin jar (a *Mojo*), which Maven downloads and loads in its own class loader. This is why the output lists `plugin:version:goal`, and why the first build on a machine is slow: it downloads the plugins.

**How dependencies are resolved.** Maven reads each dependency's own POM from the repository to learn its dependencies, builds the dependency graph, applies the conflict-resolution rule, and then downloads the chosen jars into the local repository. A **checksum** (SHA-1, SHA-256) file accompanies each artifact; a `-SNAPSHOT` version is looked up again periodically, a release version never. The resolved artifacts become the **class path** of the compiler (compile scope) and of the test runner (all scopes), that is, exactly the `-cp` of the [packaging lesson](lesson:packaging-and-tooling), generated for you.

**How Gradle runs a build.** Gradle first evaluates the settings and build scripts (the *configuration phase*), which register **tasks** and their inputs and outputs and wire them into a directed acyclic graph; then it executes (*execution phase*) only the tasks needed for the requested one, running them in dependency order, in parallel when the graph allows it. Before running a task it hashes its inputs; if they equal the previous run's and the outputs are still there, the task is `UP-TO-DATE` and skipped; with the build cache the outputs can even be taken from a previous build on another machine. The **daemon** is a background JVM that keeps the class path and JIT-compiled build logic warm between builds, which is the main reason Gradle starts faster than its first run suggests.

**Why Surefire runs tests in a separate JVM.** The Surefire plugin forks a JVM with the test class path, loads JUnit's `JUnitPlatformProvider`, and reports results back to Maven, so test code, which may crash or call `System.exit`, cannot take the build down and class path problems appear as test errors instead of plugin errors.

**Reproducible builds.** For the same sources, dependencies and tool versions the build should produce byte-identical artifacts; pinned versions, fixed timestamps in the jar (`project.build.outputTimestamp`) and no dependence on the machine's environment achieve this, and it allows verifying that a published artifact really comes from its source.

## Best practices

* Use the **standard directory layout**, **fixed dependency versions**, and keep the versions in one place (properties, BOM or version catalog).
* Commit the **wrapper** (`mvnw` or `gradlew`) and run builds with it, locally and in CI.
* Set the **Java release or toolchain** explicitly (`maven.compiler.release`, Gradle toolchain).
* Scope dependencies correctly (`test`, `provided`/`compileOnly`, `runtime`), declare what you use directly, and remove what you do not use.
* **Run the tests in the build** and keep it green; run `clean verify` (or `gradle clean build`) in CI.
* Inspect the dependency tree when you meet a version conflict, and pin the version deliberately.
* Keep dependencies **updated and scanned** for vulnerabilities; prefer few, well-maintained libraries.
* Keep build logic simple and shared in a parent POM or convention plugin for multi-module builds; do not put secrets in build files.
* Never commit build output.

## Practice

**Exercise 1.** Which Maven phases run when you execute `mvn verify`? And which does `mvn test` stop before?

:::solution
`verify` runs `validate`, `compile`, `test`, `package` and `verify` (and the other phases of the default lifecycle in between, such as `process-resources`, `test-compile` and `integration-test`). `mvn test` stops after the `test` phase, so no jar is built.
:::

**Exercise 2.** You declare `junit-jupiter` without a `<scope>`. What is wrong, and what happens to your production jar?

:::solution
The default scope is `compile`, so JUnit is on the production class path and ends up as a dependency of your artifact (and in a fat jar). Test libraries need `<scope>test</scope>` in Maven (or `testImplementation` in Gradle), which keeps them out of the production class path.
:::

**Exercise 3.** Your application fails at run time with `NoSuchMethodError` in a library class, although it compiled. What do you suspect, and how do you investigate?

:::solution
A **dependency version conflict**: the code was compiled against one version of the library, but a different version, chosen by the conflict-resolution rule, is on the run-time class path. Run `mvn dependency:tree -Dverbose` (or `gradle dependencies`) to see which versions of that library appear and who pulls each one in, then pin the version you need in your own build file (`dependencyManagement` or a constraint) or exclude the unwanted transitive dependency.
:::

**Exercise 4.** Translate to Gradle (Kotlin DSL): a Maven dependency `com.google.guava:guava:33.4.0-jre` with the default scope, and `org.mockito:mockito-core:5.25.0` with scope `test`.

:::solution
```text
dependencies {
    implementation("com.google.guava:guava:33.4.0-jre")
    testImplementation("org.mockito:mockito-core:5.25.0")
}
```
`implementation` corresponds to Maven's default `compile`/`runtime` use for an application, and `testImplementation` to `test`.
:::

**Mini-challenge: version comparison.** Extend the conflict-resolution sample with a `compareVersions` that also understands a `-SNAPSHOT` suffix (a snapshot of `2.0` is *older* than the release `2.0`, but newer than `1.9`), and print the sorted order of `2.0`, `2.0-SNAPSHOT`, `1.9` and `1.10`.

:::hint
Split the version at `-`: compare the numeric part first; if equal, the one *without* a qualifier is newer.
:::

:::solution
```java title="Sorting versions with snapshots"
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Main {
    static int compareVersions(String a, String b) {
        boolean aSnapshot = a.endsWith("-SNAPSHOT");
        boolean bSnapshot = b.endsWith("-SNAPSHOT");
        int[] x = Arrays.stream(a.replace("-SNAPSHOT", "").split("\\.")).mapToInt(Integer::parseInt).toArray();
        int[] y = Arrays.stream(b.replace("-SNAPSHOT", "").split("\\.")).mapToInt(Integer::parseInt).toArray();
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int xi = i < x.length ? x[i] : 0;
            int yi = i < y.length ? y[i] : 0;
            if (xi != yi) {
                return Integer.compare(xi, yi);
            }
        }
        return Boolean.compare(bSnapshot, aSnapshot);          // the release is newer than its snapshot
    }

    public static void main(String[] args) {
        List<String> versions = new ArrayList<>(List.of("2.0", "2.0-SNAPSHOT", "1.9", "1.10"));
        versions.sort(Main::compareVersions);
        System.out.println(versions);
    }
}
```
```output
[1.9, 1.10, 2.0-SNAPSHOT, 2.0]
```
Numeric comparison puts 1.10 after 1.9; the snapshot sorts before its release because the snapshot flag breaks the tie.
:::

## Quick quiz

**1.** What does `mvn package` do, in terms of phases?

:::answer
It runs every phase of the default lifecycle up to and including `package`: validate, compile, test (running the unit tests) and package (building the jar). It does not install or deploy.
:::

**2.** What are Maven coordinates?

:::answer
`groupId:artifactId:version` (and optionally packaging and classifier), the unique identifier of an artifact in a repository; it determines the path of the jar in the repository.
:::

**3.** Which version does Maven pick when two dependencies bring in different versions of the same library?

:::answer
The one nearest to your project in the dependency tree ("nearest definition wins"); on a tie, the first one declared. Gradle by default picks the highest version.
:::

**4.** What does `UP-TO-DATE` mean in Gradle output?

:::answer
The task's inputs and outputs have not changed since the last run, so Gradle skipped executing it (incremental build).
:::

**5.** Why commit the Maven or Gradle wrapper?

:::answer
So everyone (and CI) builds with the same tool version without installing it; the wrapper downloads the pinned version on first use.
:::

## Interview corner

* Maven versus Gradle? (Very common.) *XML and fixed lifecycle versus a scripted task graph; convention versus flexibility; incremental builds and the daemon; both resolve from Maven repositories.*
* Explain the Maven lifecycle and what a phase, goal and plugin are. (Very common.)
* What are dependency scopes? What is a transitive dependency? (Very common.) *compile, provided, runtime, test; Gradle's implementation, api, compileOnly, runtimeOnly.*
* How are version conflicts resolved? How do you find and fix one? (Common.) *Nearest wins in Maven, newest in Gradle; dependency tree; pin or exclude.*
* What is a SNAPSHOT version? *A mutable development version; not for releases.*
* What is a BOM / `dependencyManagement`? *Central version management.*
* How do you build an executable jar? *Manifest `Main-Class`, fat-jar plugins, Spring Boot repackage.*
* What is a multi-module project? *Parent POM or Gradle settings including several subprojects built together.*
* What happens when you run `mvn install` versus `mvn deploy`? *Copy into the local repository versus upload to a remote one.*

## Summary

* A **build tool** automates dependency management, compilation, testing, packaging and publishing, from a single declarative file.
* **Maven**: `pom.xml`, coordinates, a fixed lifecycle of phases run by plugin goals, scopes, `target/`. **Gradle**: a Kotlin or Groovy script, a task graph, configurations such as `implementation`, incremental and cached builds, `build/`.
* Both use the standard layout `src/main/java`, `src/test/java`, resolve libraries from **Maven Central** and cache them locally; transitive dependencies come along and can conflict.
* Pin versions, use the wrapper, set the Java release, scope test libraries as test, keep dependencies updated and scanned, and never commit build output.
* A failing test fails the build, which is what makes CI useful.

Next level: the data layer, starting with JDBC and relational databases.

## References

* [Apache Maven: Introduction to the Build Lifecycle](https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html)
* [Apache Maven: Introduction to the Dependency Mechanism](https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html)
* [Gradle User Manual](https://docs.gradle.org/current/userguide/userguide.html) and [Building Java Applications](https://docs.gradle.org/current/userguide/building_java_projects.html)
* [Maven Central](https://central.sonatype.com/) (searching for coordinates)
* Tim O'Brien et al., *Maven: The Complete Reference* (free online)
