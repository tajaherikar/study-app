// The Java path, in order. Ranges are lesson numbers (the `order` of each Java lesson).
export const JAVA_STAGES: { title: string; goal: string; from: number; to: number }[] = [
  { title: 'Start here', goal: 'Understand programming, install the tools, write and run your first programs.', from: 1, to: 6 },
  { title: 'Core language', goal: 'Control flow, methods, classes, arrays, strings and debugging.', from: 7, to: 12 },
  { title: 'Object-oriented Java', goal: 'Inheritance, interfaces, records, enums, sealed types and design principles.', from: 13, to: 23 },
  { title: 'Robust code and collections', goal: 'Exceptions, generics, the collections framework and sorting.', from: 24, to: 30 },
  { title: 'Modern Java APIs', goal: 'Lambdas, streams, Optional, files, dates, regex and wrappers.', from: 31, to: 38 },
  { title: 'Concurrency', goal: 'Threads, the memory model, executors, CompletableFuture and concurrent collections.', from: 39, to: 42 },
  { title: 'The JVM and beyond', goal: 'Memory, garbage collection, reflection, patterns, modules, networking and performance.', from: 43, to: 50 },
  { title: 'Testing and tooling', goal: 'JUnit, Mockito, logging and build tools.', from: 51, to: 54 },
  { title: 'Data and Spring', goal: 'JDBC, JPA, Spring core and Spring Boot REST APIs.', from: 55, to: 58 },
  { title: 'Systems and projects', goal: 'Microservices, messaging, deployment and three capstone projects.', from: 59, to: 63 },
  { title: 'Interview preparation', goal: 'Behavioural answers and cheat sheets, then drill the interview questions.', from: 64, to: 69 },
];
