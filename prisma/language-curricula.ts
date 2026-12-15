export interface LanguageExample {
  title: string;
  code: string;
  output: string;
  explanation: string;
  language: string;
}

export interface LanguageContentBlock {
  title: string;
  type: 'EXPLANATION' | 'KEY_POINTS';
  content: string;
  examples?: LanguageExample[];
}

export interface LanguageLesson {
  title: string;
  description: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE';
  estimatedTime: number;
  blocks: LanguageContentBlock[];
}

export interface LanguageInterviewQuestion {
  question: string;
  answer: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE';
  tips: string;
  followUps: string;
}

export interface LanguageTrack {
  title: string;
  description: string;
  order: number;
  lessons: LanguageLesson[];
  questions: LanguageInterviewQuestion[];
}

export const languageCurricula: LanguageTrack[] = [
  {
    title: 'JavaScript Fundamentals',
    description:
      'Learn JavaScript variables, functions, collections, and asynchronous execution.',
    order: 11,
    lessons: [
      {
        title: 'Variables and Scope',
        description: 'Choose declarations and understand where their names are available.',
        difficulty: 'BEGINNER',
        estimatedTime: 25,
        blocks: [
          {
            title: 'Block and Function Scope',
            type: 'EXPLANATION',
            content:
              'Use const when a binding should not be reassigned and let when it should. Both are block-scoped. var is function-scoped, so a declaration inside a block can still be visible outside that block.',
            examples: [
              {
                title: 'Compare declaration scope',
                language: 'javascript',
                code: `function showScope() {
    if (true) {
        var functionScoped = "visible";
        let blockScoped = "inside block";
        console.log(blockScoped);
    }

    console.log(functionScoped);
}

showScope();`,
                output: 'inside block\nvisible',
                explanation:
                  'The let binding is limited to the if block; the var binding belongs to the function.',
              },
            ],
          },
        ],
      },
      {
        title: 'Functions and Closures',
        description: 'Create reusable functions and preserve values in a lexical scope.',
        difficulty: 'BEGINNER',
        estimatedTime: 30,
        blocks: [
          {
            title: 'Functions Remember Their Scope',
            type: 'EXPLANATION',
            content:
              'A closure is a function together with access to variables from the scope where it was created. This lets a function keep private state between calls without exposing the variable directly.',
            examples: [
              {
                title: 'Make a counter',
                language: 'javascript',
                code: `function makeCounter() {
    let count = 0;
    return () => ++count;
}

const nextCount = makeCounter();
console.log(nextCount());
console.log(nextCount());`,
                output: '1\n2',
                explanation:
                  'The returned function keeps access to count after makeCounter has returned.',
              },
            ],
          },
        ],
      },
      {
        title: 'Arrays and Objects',
        description: 'Represent ordered values and named properties in JavaScript.',
        difficulty: 'BEGINNER',
        estimatedTime: 30,
        blocks: [
          {
            title: 'Working with Collections',
            type: 'EXPLANATION',
            content:
              'Arrays store ordered elements; objects group values under property names. Array methods such as map can derive a new array without changing the original.',
            examples: [
              {
                title: 'Transform an array of objects',
                language: 'javascript',
                code: `const lessons = [
    { title: "Variables", minutes: 20 },
    { title: "Functions", minutes: 30 },
];

const titles = lessons.map((lesson) => lesson.title);
console.log(titles);
console.log(lessons.length);`,
                output: '["Variables","Functions"]\n2',
                explanation:
                  'map returns a new array of titles, while the original array still contains two lesson objects.',
              },
            ],
          },
        ],
      },
      {
        title: 'Promises and Async Functions',
        description: 'Represent asynchronous results and write sequential async code.',
        difficulty: 'INTERMEDIATE',
        estimatedTime: 35,
        blocks: [
          {
            title: 'Asynchronous Results',
            type: 'EXPLANATION',
            content:
              'A Promise represents a result that may be available later. then attaches a callback to its fulfillment, while async functions and await provide syntax for composing promise-based work.',
            examples: [
              {
                title: 'Handle a promise',
                language: 'javascript',
                code: `function getLessonCount() {
    return Promise.resolve(4);
}

async function showCount() {
    const count = await getLessonCount();
    console.log("Lessons:", count);
}

showCount();`,
                output: 'Lessons: 4',
                explanation:
                  'await pauses showCount until the returned promise is fulfilled; it does not block the browser.',
              },
            ],
          },
        ],
      },
    ],
    questions: [
      {
        question: 'What is a closure in JavaScript?',
        answer:
          'A closure is a function that retains access to the lexical environment where it was created. It can read or update those bindings later, even after the outer function has returned.',
        difficulty: 'BEGINNER',
        tips: 'Use a counter or a function factory to show state that remains available between calls.',
        followUps: 'How can closures help keep implementation details private?',
      },
      {
        question: 'How do let and var differ?',
        answer:
          'let is block-scoped and cannot be redeclared in the same lexical scope. var is function-scoped (or global-scoped at the top level) and allows redeclaration. Both can be reassigned; const prevents reassignment of the binding.',
        difficulty: 'BEGINNER',
        tips: 'Draw the enclosing block and function, then show where each variable can be read.',
        followUps: 'What is the temporal dead zone for let and const?',
      },
      {
        question: 'How do Promises help with asynchronous JavaScript?',
        answer:
          'A Promise represents an operation that may fulfill with a value or reject with a reason later. Callers can attach handlers with then and catch, or use await inside an async function to write promise-based code in a sequential style.',
        difficulty: 'INTERMEDIATE',
        tips: 'Explain fulfillment and rejection, and distinguish awaiting a promise from blocking the browser thread.',
        followUps: 'How does Promise.all behave if one input rejects?',
      },
    ],
  },
  {
    title: 'Java Fundamentals',
    description:
      'Build a foundation in Java programs, types, control flow, classes, and collections.',
    order: 12,
    lessons: [
      {
        title: 'Your First Java Program',
        description: 'Understand the class and entry point used by a small Java program.',
        difficulty: 'BEGINNER',
        estimatedTime: 20,
        blocks: [
          {
            title: 'Program Structure',
            type: 'EXPLANATION',
            content:
              'Java source is compiled before it runs. A small application starts at the main method. In this Playground, use a class named Main so the compiler can find that entry point.',
            examples: [
              {
                title: 'Print a greeting',
                language: 'java',
                code: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, Java!");
    }
}`,
                output: 'Hello, Java!',
                explanation:
                  'System.out.println writes a line to the program output.',
              },
            ],
          },
          {
            title: 'Key Points',
            type: 'KEY_POINTS',
            content:
              'The class contains the program entry point. The main method is static, returns no value, and receives command-line arguments as a String array.',
          },
        ],
      },
      {
        title: 'Variables and Types',
        description: 'Declare values with Java’s static type system.',
        difficulty: 'BEGINNER',
        estimatedTime: 25,
        blocks: [
          {
            title: 'Static Types',
            type: 'EXPLANATION',
            content:
              'Every Java variable has a declared type. Primitive types such as int, double, boolean, and char store simple values. String is a class, not a primitive type. Use final when a local value should not be reassigned.',
            examples: [
              {
                title: 'Declare typed values',
                language: 'java',
                code: `public class Main {
    public static void main(String[] args) {
        int attempts = 3;
        double price = 12.5;
        boolean available = true;
        String topic = "Java";
        final int maxAttempts = 5;

        System.out.println(topic + ": " + attempts + "/" + maxAttempts);
        System.out.println(available);
        System.out.println(price);
    }
}`,
                output: 'Java: 3/5\ntrue\n12.5',
                explanation:
                  'The declared type constrains which values can be assigned to each variable.',
              },
            ],
          },
        ],
      },
      {
        title: 'Conditions, Loops, and Methods',
        description: 'Choose branches, repeat work, and extract reusable behavior.',
        difficulty: 'BEGINNER',
        estimatedTime: 30,
        blocks: [
          {
            title: 'Control Flow and Methods',
            type: 'EXPLANATION',
            content:
              'Use if and else to choose a branch, and loops to repeat work. A method declares its return type and parameters. A void method performs work without returning a value.',
            examples: [
              {
                title: 'Find the larger value',
                language: 'java',
                code: `public class Main {
    static int larger(int left, int right) {
        if (left > right) {
            return left;
        }
        return right;
    }

    public static void main(String[] args) {
        for (int value = 1; value <= 3; value++) {
            System.out.println(larger(value, 2));
        }
    }
}`,
                output: '2\n2\n3',
                explanation:
                  'The method returns an int, and the for loop calls it once per iteration.',
              },
            ],
          },
        ],
      },
      {
        title: 'Classes and Objects',
        description: 'Group state and behavior in a class and create instances of it.',
        difficulty: 'BEGINNER',
        estimatedTime: 30,
        blocks: [
          {
            title: 'Encapsulating State',
            type: 'EXPLANATION',
            content:
              'A class defines fields and methods; an object is an instance of that class. A constructor initializes an instance. Keeping fields private lets a class control how its state is changed.',
            examples: [
              {
                title: 'Create a counter object',
                language: 'java',
                code: `class Counter {
    private int value;

    Counter(int start) {
        value = start;
    }

    int increment() {
        return ++value;
    }
}

public class Main {
    public static void main(String[] args) {
        Counter counter = new Counter(4);
        System.out.println(counter.increment());
    }
}`,
                output: '5',
                explanation:
                  'The constructor sets the starting value, and increment changes the private field.',
              },
            ],
          },
        ],
      },
      {
        title: 'Arrays and Collections',
        description: 'Store multiple values in arrays and growable lists.',
        difficulty: 'INTERMEDIATE',
        estimatedTime: 30,
        blocks: [
          {
            title: 'Choosing a Collection',
            type: 'EXPLANATION',
            content:
              'An array has a fixed length. ArrayList grows as elements are added and uses a generic type to describe the element type. Use the List interface when code needs list behavior without depending on one implementation.',
            examples: [
              {
                title: 'Sum a list of values',
                language: 'java',
                code: `import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> scores = new ArrayList<>();
        scores.add(8);
        scores.add(12);

        int total = 0;
        for (int score : scores) {
            total += score;
        }
        System.out.println(total);
    }
}`,
                output: '20',
                explanation:
                  'The enhanced for loop visits each Integer in the list.',
              },
            ],
          },
        ],
      },
    ],
    questions: [
      {
        question: 'What are the JVM, JRE, and JDK?',
        answer:
          'The JVM executes Java bytecode. A Java runtime includes the JVM and libraries needed to run programs. The JDK adds development tools such as the compiler. Modern Java distributions may package runtime components differently, but the roles remain useful to distinguish.',
        difficulty: 'BEGINNER',
        tips: 'Explain what each component does, then describe how source becomes bytecode and runs.',
        followUps: 'What is Java bytecode? Why can the same bytecode run on different operating systems?',
      },
      {
        question: 'What does static mean on a Java method?',
        answer:
          'A static method belongs to the class rather than a particular object. It can be called through the class name and cannot directly access instance fields or methods without an object reference.',
        difficulty: 'BEGINNER',
        tips: 'Contrast a class-level utility method with a method that reads or changes object state.',
        followUps: 'Why is the main method static? Can a static method be overridden?',
      },
      {
        question: 'Why are Java Strings immutable?',
        answer:
          'A String’s contents cannot be changed after it is created. Operations that appear to modify a string produce a new String. Immutability makes strings safer to share and supports predictable hashing and use as map keys.',
        difficulty: 'INTERMEDIATE',
        tips: 'Give an example where concatenation creates a new value rather than changing the original.',
        followUps: 'When would StringBuilder be a better choice?',
      },
    ],
  },
  {
    title: 'C Fundamentals',
    description:
      'Learn C program structure, functions, arrays, pointers, and explicit memory management.',
    order: 13,
    lessons: [
      {
        title: 'Your First C Program',
        description: 'Write a small program with main and standard output.',
        difficulty: 'BEGINNER',
        estimatedTime: 20,
        blocks: [
          {
            title: 'Program Entry Point',
            type: 'EXPLANATION',
            content:
              'A C program starts from main. Include a standard library header before calling its functions. Returning zero from main conventionally reports successful completion.',
            examples: [
              {
                title: 'Print a greeting',
                language: 'c',
                code: `#include <stdio.h>

int main(void) {
    printf("Hello, C!\\n");
    return 0;
}`,
                output: 'Hello, C!',
                explanation:
                  'stdio.h declares printf, which writes formatted text to standard output.',
              },
            ],
          },
        ],
      },
      {
        title: 'C Types and Variables',
        description: 'Declare values and understand C’s core scalar types.',
        difficulty: 'BEGINNER',
        estimatedTime: 25,
        blocks: [
          {
            title: 'Values and Storage',
            type: 'EXPLANATION',
            content:
              'C is statically typed: a declaration specifies the kind of value a variable stores. Common types include int, double, and char. A C string is a sequence of char values terminated by a null character; it is not a built-in string type.',
            examples: [
              {
                title: 'Use numeric and character values',
                language: 'c',
                code: `#include <stdio.h>

int main(void) {
    int count = 3;
    double ratio = 1.5;
    char initial = 'C';

    printf("%c: %d at %.1f\\n", initial, count, ratio);
    return 0;
}`,
                output: 'C: 3 at 1.5',
                explanation:
                  'The format specifiers tell printf how to display each value.',
              },
            ],
          },
        ],
      },
      {
        title: 'Conditions, Loops, and Functions',
        description: 'Control execution and organize code into functions.',
        difficulty: 'BEGINNER',
        estimatedTime: 30,
        blocks: [
          {
            title: 'Functions and Control Flow',
            type: 'EXPLANATION',
            content:
              'An if statement selects a branch; loops repeat statements. A function declaration gives its return type and parameter types. When a function is called before its definition, declare its prototype first.',
            examples: [
              {
                title: 'Sum values with a function',
                language: 'c',
                code: `#include <stdio.h>

int sum_to(int limit);

int main(void) {
    printf("%d\\n", sum_to(4));
    return 0;
}

int sum_to(int limit) {
    int total = 0;
    for (int value = 1; value <= limit; value++) {
        total += value;
    }
    return total;
}`,
                output: '10',
                explanation:
                  'The prototype lets the compiler check the call in main before it reaches the definition.',
              },
            ],
          },
        ],
      },
      {
        title: 'Arrays and Pointers',
        description: 'Relate array elements to addresses and use pointers deliberately.',
        difficulty: 'INTERMEDIATE',
        estimatedTime: 35,
        blocks: [
          {
            title: 'Addresses and Indirection',
            type: 'EXPLANATION',
            content:
              'A pointer stores an address. The address-of operator (&) obtains an object’s address, and dereferencing (*) accesses the pointed-to value. Arrays have a fixed number of elements; when passed to a function, an array expression is commonly converted to a pointer, so pass its length separately.',
            examples: [
              {
                title: 'Pass an array and its length',
                language: 'c',
                code: `#include <stdio.h>

int sum(const int values[], int length) {
    int total = 0;
    for (int i = 0; i < length; i++) {
        total += values[i];
    }
    return total;
}

int main(void) {
    int values[] = {2, 4, 6};
    printf("%d\\n", sum(values, 3));
    return 0;
}`,
                output: '12',
                explanation:
                  'The function receives access to the first element and uses the explicit length to stay within the array.',
              },
            ],
          },
        ],
      },
      {
        title: 'Dynamic Memory',
        description: 'Allocate and release memory with the C standard library.',
        difficulty: 'INTERMEDIATE',
        estimatedTime: 35,
        blocks: [
          {
            title: 'Allocation and Ownership',
            type: 'EXPLANATION',
            content:
              'Use malloc or calloc to request dynamic storage, check whether allocation succeeded, and release it with free when it is no longer needed. Each successful allocation should have a clear owner responsible for freeing it exactly once.',
            examples: [
              {
                title: 'Allocate and release an integer array',
                language: 'c',
                code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *values = malloc(3 * sizeof *values);
    if (values == NULL) {
        return 1;
    }

    values[0] = 4;
    values[1] = 5;
    values[2] = 6;
    printf("%d\\n", values[0] + values[1] + values[2]);
    free(values);
    return 0;
}`,
                output: '15',
                explanation:
                  'The program checks the allocation result and releases the storage before returning.',
              },
            ],
          },
        ],
      },
    ],
    questions: [
      {
        question: 'What is a pointer in C?',
        answer:
          'A pointer is an object that stores an address. The address-of operator obtains an address, and dereferencing a valid pointer accesses the object there. A pointer must refer to a live object of the expected type before it is dereferenced.',
        difficulty: 'BEGINNER',
        tips: 'Use a small example with an int, its address, and a dereference; explain validity and lifetime.',
        followUps: 'What is a null pointer? What can make a pointer dangling?',
      },
      {
        question: 'How do malloc and free work together?',
        answer:
          'malloc requests a block of dynamic storage and returns a pointer to it, or NULL if the request fails. The program must check the result and call free once the block is no longer needed. Accessing freed storage or freeing the same block twice is invalid.',
        difficulty: 'INTERMEDIATE',
        tips: 'Describe ownership and the full lifecycle, including the allocation-failure path.',
        followUps: 'How does calloc differ from malloc? What is a memory leak?',
      },
      {
        question: 'Why should a function receive an array length separately in C?',
        answer:
          'A function parameter written as an array is adjusted to a pointer parameter. The pointer does not carry the original array length, so the caller normally passes the number of elements separately.',
        difficulty: 'INTERMEDIATE',
        tips: 'Distinguish an array object in its scope from a pointer parameter in a function.',
        followUps: 'What does sizeof return for an array in its declaration scope versus a pointer parameter?',
      },
    ],
  },
  {
    title: 'C++ Fundamentals',
    description:
      'Practice C++ types, functions, standard containers, classes, and resource ownership.',
    order: 14,
    lessons: [
      {
        title: 'Your First C++ Program',
        description: 'Use main and the iostream library to write program output.',
        difficulty: 'BEGINNER',
        estimatedTime: 20,
        blocks: [
          {
            title: 'Program Structure',
            type: 'EXPLANATION',
            content:
              'A C++ program starts from main. Include the standard library headers a program uses. The iostream library provides cout for output, and a zero return value conventionally indicates success.',
            examples: [
              {
                title: 'Print a greeting',
                language: 'cpp',
                code: `#include <iostream>

int main() {
    std::cout << "Hello, C++!" << '\\n';
    return 0;
}`,
                output: 'Hello, C++!',
                explanation:
                  'The insertion operator sends text to std::cout; the newline starts a new line.',
              },
            ],
          },
        ],
      },
      {
        title: 'Types, const, and References',
        description: 'Declare values and pass objects without unnecessary copies.',
        difficulty: 'BEGINNER',
        estimatedTime: 25,
        blocks: [
          {
            title: 'Values and References',
            type: 'EXPLANATION',
            content:
              'C++ is statically typed. Use const to express that a value should not be modified through a name. A reference is an alias for an existing object; a const reference can read a larger object without copying it.',
            examples: [
              {
                title: 'Pass a value by const reference',
                language: 'cpp',
                code: `#include <iostream>
#include <string>

void greet(const std::string& name) {
    std::cout << "Hello, " << name << '\\n';
}

int main() {
    const std::string learner = "Ada";
    greet(learner);
}`,
                output: 'Hello, Ada',
                explanation:
                  'The reference avoids copying the string, and const prevents the function from changing it.',
              },
            ],
          },
        ],
      },
      {
        title: 'Functions and Overloads',
        description: 'Define reusable behavior and let overloads support distinct types.',
        difficulty: 'BEGINNER',
        estimatedTime: 30,
        blocks: [
          {
            title: 'Reusable Functions',
            type: 'EXPLANATION',
            content:
              'A function groups work behind a name and a typed parameter list. C++ allows multiple functions to share a name when their parameter lists differ; the compiler selects the matching overload from the call.',
            examples: [
              {
                title: 'Overload a formatter',
                language: 'cpp',
                code: `#include <iostream>

int larger(int left, int right) {
    return left > right ? left : right;
}

double larger(double left, double right) {
    return left > right ? left : right;
}

int main() {
    std::cout << larger(3, 7) << '\\n';
    std::cout << larger(2.5, 1.5) << '\\n';
}`,
                output: '7\n2.5',
                explanation:
                  'The argument types determine which larger overload is called.',
              },
            ],
          },
        ],
      },
      {
        title: 'Vectors and Iteration',
        description: 'Use std::vector for a sequence whose size can change.',
        difficulty: 'BEGINNER',
        estimatedTime: 30,
        blocks: [
          {
            title: 'Standard Containers',
            type: 'EXPLANATION',
            content:
              'std::vector is a standard container that manages a contiguous sequence of elements and can grow as values are added. Prefer standard containers for ordinary collection tasks instead of manually allocating an array.',
            examples: [
              {
                title: 'Find a vector total',
                language: 'cpp',
                code: `#include <iostream>
#include <vector>

int main() {
    const std::vector<int> scores{8, 12, 5};
    int total = 0;
    for (int score : scores) {
        total += score;
    }
    std::cout << total << '\\n';
}`,
                output: '25',
                explanation:
                  'The range-based for loop visits each element managed by the vector.',
              },
            ],
          },
        ],
      },
      {
        title: 'Classes and Resource Lifetime',
        description: 'Model objects and let their lifetime manage owned resources.',
        difficulty: 'INTERMEDIATE',
        estimatedTime: 35,
        blocks: [
          {
            title: 'RAII and Ownership',
            type: 'EXPLANATION',
            content:
              'A class groups data and operations. Resource Acquisition Is Initialization (RAII) ties a resource’s lifetime to an object’s lifetime, so cleanup happens when the object leaves scope. Standard smart pointers express ownership; use unique_ptr for one clear owner.',
            examples: [
              {
                title: 'Transfer unique ownership',
                language: 'cpp',
                code: `#include <iostream>
#include <memory>

int main() {
    auto value = std::make_unique<int>(42);
    std::cout << *value << '\\n';
}`,
                output: '42',
                explanation:
                  'The unique_ptr owns the integer and releases it automatically when it leaves scope.',
              },
            ],
          },
        ],
      },
    ],
    questions: [
      {
        question: 'What is RAII in C++?',
        answer:
          'RAII ties a resource’s lifetime to an object’s lifetime. The object acquires or takes ownership of a resource and releases it during destruction. This gives scope-based cleanup for resources such as memory, files, and locks.',
        difficulty: 'INTERMEDIATE',
        tips: 'Connect the idea to a concrete type such as std::vector, std::unique_ptr, or a file handle wrapper.',
        followUps: 'How does RAII help when an exception is thrown?',
      },
      {
        question: 'How does a reference differ from a pointer in C++?',
        answer:
          'A reference is an alias that must be initialized to refer to an object and cannot later be reseated. A pointer is an object that stores an address; it can be null or changed to point elsewhere. Both can provide indirect access, but their contracts differ.',
        difficulty: 'BEGINNER',
        tips: 'Mention nullability, initialization, and whether the name can be redirected to another object.',
        followUps: 'When is a const reference useful? When is an optional pointer appropriate?',
      },
      {
        question: 'When would you use std::vector instead of a raw array?',
        answer:
          'Use std::vector for a dynamically sized sequence that should manage its storage and expose its length. It handles allocation and cleanup automatically and works with standard algorithms. A raw array can still be appropriate for fixed-size low-level representations, but it does not provide the same ownership interface.',
        difficulty: 'INTERMEDIATE',
        tips: 'Compare lifetime management, size information, and compatibility with standard algorithms.',
        followUps: 'What happens to vector iterators when the vector reallocates?',
      },
    ],
  },
];
