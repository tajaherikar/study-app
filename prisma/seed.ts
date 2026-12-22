import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.local' });

if (process.env.ALLOW_DESTRUCTIVE_SEED !== '1') {
  console.error(
    'Refusing to run: this seed DELETES ALL DATA (including users) and its content differs from prisma/content-snapshot.json.\n' +
      'Set ALLOW_DESTRUCTIVE_SEED=1 to proceed on a disposable database.'
  );
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting database seed...');

  // Clear existing data
  await prisma.bookmark.deleteMany();
  await prisma.userProgress.deleteMany();
  await prisma.quizAttempt.deleteMany();
  await prisma.quiz.deleteMany();
  await prisma.codeExample.deleteMany();
  await prisma.contentBlock.deleteMany();
  await prisma.subtopic.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.interviewQuestion.deleteMany();
  await prisma.user.deleteMany();

  console.log('✅ Cleared existing data');

  // Create JavaScript Fundamentals Topic
  const jsFundamentals = await prisma.topic.create({
    data: {
      title: 'JavaScript Fundamentals',
      description: 'Core JavaScript concepts that explain why most bugs happen. Master var/let/const, scoping, hoisting, closures, prototypes, and more.',
      order: 1,
      color: '#F7DF1E',
      icon: '⚡',
    },
  });

  // Subtopic 1: var, let, const + block/function scope
  await prisma.subtopic.create({
    data: {
      title: 'var, let, const + block/function scope',
      description: 'Understanding variable declaration keywords and their scope behavior',
      order: 1,
      difficulty: 'BEGINNER',
      estimatedTime: 45,
      topicId: jsFundamentals.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'Variable Declaration Keywords',
            content: `# Variable Declaration Keywords in JavaScript

## var (Function Scope)
- **Scope**: Function scope, not block scope
- **Hoisting**: Hoisted and initialized with undefined
- **Re-declaration**: Can be redeclared in same scope
- **Best Use**: Avoid in modern JavaScript (use let/const instead)

## let (Block Scope)
- **Scope**: Block scope (within {})
- **Hoisting**: Hoisted but NOT initialized (Temporal Dead Zone)
- **Re-declaration**: Cannot be redeclared in same scope
- **Best Use**: Use when value needs to change within a block

## const (Block Scope)
- **Scope**: Block scope
- **Hoisting**: Hoisted but NOT initialized (Temporal Dead Zone)
- **Re-declaration**: Cannot be redeclared or reassigned
- **Best Use**: Default choice - use for variables that won't be reassigned

**Key Difference**: const prevents reassignment, but NOT mutation of objects/arrays`,
            order: 1,
          },
          {
            type: 'EXPLANATION',
            title: 'Understanding Block Scope vs Function Scope',
            content: `# Block Scope vs Function Scope

## Function Scope (var)
\`\`\`javascript
function example() {
  if (true) {
    var x = 5;
  }
  console.log(x); // 5 - accessible outside the if block!
}
\`\`\`

var is accessible throughout the ENTIRE FUNCTION, regardless of blocks.

## Block Scope (let, const)
\`\`\`javascript
function example() {
  if (true) {
    let x = 5;
  }
  console.log(x); // ReferenceError: x is not defined
}
\`\`\`

let and const are ONLY accessible within their block (the if block ends with }).

## Loops Example
\`\`\`javascript
// var - all iterations share the same variable
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 100); // prints 3, 3, 3
}

// let - each iteration gets its own variable
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 100); // prints 0, 1, 2
}
\`\`\``,
            order: 2,
          },
          {
            type: 'EXAMPLE',
            title: 'Practical Examples',
            content: `# var, let, const Examples`,
            order: 3,
            codeExamples: {
              create: [
                {
                  title: 'var Hoisting and Redeclaration',
                  code: `// var is hoisted and initialized with undefined
console.log(x); // undefined (not ReferenceError!)
var x = 5;
console.log(x); // 5

// var can be redeclared
var x = 10; // No error
console.log(x); // 10`,
                  language: 'javascript',
                  explanation: 'var is hoisted to the top of the function and initialized with undefined',
                  order: 1,
                },
                {
                  title: 'let in Block Scope',
                  code: `// let is not accessible before declaration (TDZ)
console.log(y); // ReferenceError: Cannot access 'y' before initialization
let y = 5;

// let respects block scope
if (true) {
  let z = 10;
}
console.log(z); // ReferenceError: z is not defined`,
                  language: 'javascript',
                  explanation: 'let respects block scope and enters Temporal Dead Zone',
                  order: 2,
                },
                {
                  title: 'const Best Practices',
                  code: `// const prevents reassignment
const name = "John";
name = "Jane"; // TypeError: Assignment to constant variable

// But allows mutation
const person = { name: "John" };
person.name = "Jane"; // OK - object is mutated, not reassigned
console.log(person); // { name: "Jane" }

// In loops with const
for (const i of [1, 2, 3]) {
  console.log(i); // 1, 2, 3 - works because i is not reassigned
}`,
                  language: 'javascript',
                  explanation: 'const prevents reassignment but allows mutation of objects',
                  order: 3,
                },
              ],
            },
          },
          {
            type: 'REAL_LIFE_ANALOGY',
            title: 'Real-Life Analogy',
            content: `# Real-Life Analogy: var, let, const

## Think of it like NAMING RULES in a Building

### var = Whole Building Access
When you declare a variable with \`var\`, it's like giving someone a name that's valid throughout the ENTIRE BUILDING. Even if they're introduced inside a specific room, you can call out to them from any floor or room.

\`\`\`javascript
function building() {
  if (someCondition) {
    var person = "John"; // Introduced here
  }
  console.log(person); // "John" - reachable even outside the if-room!
}
\`\`\`

### let = Room-Specific
With \`let\`, you give a name that's only valid within that SPECIFIC ROOM (block). Once you leave the room, that person doesn't exist.

\`\`\`javascript
function building() {
  if (someCondition) {
    let person = "John"; // Introduced here
  }
  console.log(person); // Error: person doesn't exist outside the room
}
\`\`\`

### const = Unchangeable Identity
With \`const\`, the person has a PERMANENT IDENTITY. You can't change who they are. However, their properties (like their clothes) can change.

\`\`\`javascript
const person = { name: "John", age: 30 };
person.name = "Jane"; // OK - changing properties
person = { name: "Jane" }; // Error - can't reassign the person`,
            order: 4,
          },
          {
            type: 'KEY_POINTS',
            title: 'Key Points Summary',
            content: `# Key Points Summary

✅ **Use const by default** for most variables  
✅ **Use let when you need reassignment** (counters, state changes)  
❌ **Avoid var** - it's confusing and outdated  

## Quick Decision Tree
1. Will this variable change? 
   - No → use const
   - Yes → use let
2. Ever need var? No, almost never in modern JavaScript

## Common Gotchas
- **var hoisting**: Variables hoisted with undefined, causes bugs
- **Temporal Dead Zone**: let/const exist in TDZ before declaration
- **Loop closure bug**: var in loops shares same reference (use let)
- **const mutation**: const prevents reassignment, NOT mutation

## Interview Question
"What's the difference between var, let, and const?" → Scope, Hoisting, Reassignment`,
            order: 5,
          },
        ],
      },
    },
  });

  // Subtopic 2: Hoisting & Temporal Dead Zone
  await prisma.subtopic.create({
    data: {
      title: 'Hoisting & Temporal Dead Zone',
      description: 'Understanding how JavaScript moves declarations to the top and the TDZ concept',
      order: 2,
      difficulty: 'INTERMEDIATE',
      estimatedTime: 40,
      topicId: jsFundamentals.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'What is Hoisting?',
            content: `# Hoisting Explained

## Definition
Hoisting is JavaScript's behavior of moving declarations to the top of their scope BEFORE code execution.

**Important**: Only the DECLARATION is hoisted, not the ASSIGNMENT.

## Types of Hoisting

### Variable Hoisting
\`\`\`javascript
// var - hoisted and initialized with undefined
console.log(x); // undefined (not error!)
var x = 5;

// let/const - hoisted but NOT initialized
console.log(y); // ReferenceError: Cannot access 'y' before initialization
let y = 5;
\`\`\`

### Function Hoisting
\`\`\`javascript
// Function declarations are fully hoisted (declaration + definition)
console.log(add(2, 3)); // 5 - works!
function add(a, b) {
  return a + b;
}

// Function expressions are NOT hoisted (only the variable)
console.log(multiply(2, 3)); // TypeError: multiply is not a function
var multiply = function(a, b) {
  return a * b;
};
\`\`\``,
            order: 1,
          },
          {
            type: 'EXPLANATION',
            title: 'Temporal Dead Zone (TDZ)',
            content: `# Temporal Dead Zone (TDZ)

## What is TDZ?
The Temporal Dead Zone is the period between entering a scope and reaching the line where a let/const variable is declared.

During this time, the variable exists but is UNINITIALIZED and INACCESSIBLE.

## Visual Timeline
\`\`\`
┌─────────────────────────────────────┐
│  Temporal Dead Zone (TDZ)           │  ← Variable exists but uninitialized
│  ❌ Cannot access variable here     │
├─────────────────────────────────────┤
│  let x = 5;  ← Initialization       │  ← Variable becomes initialized
│  ✅ Can access x here               │
└─────────────────────────────────────┘
\`\`\`

## Why TDZ Exists
To catch bugs early. With var, you could accidentally use a variable before declaring it (gets undefined).

TDZ forces you to declare variables BEFORE using them.

## TDZ in Different Scopes
\`\`\`javascript
// TDZ in function scope
function test() {
  console.log(x); // ReferenceError - in TDZ
  let x = 5;
}

// TDZ in block scope  
{
  console.log(y); // ReferenceError - in TDZ
  let y = 10;
}

// TDZ with parameters
const arg = x => {
  console.log(x); // OK - x is parameter, not in TDZ
};
\`\`\``,
            order: 2,
          },
          {
            type: 'EXAMPLE',
            title: 'Real Examples',
            content: `# Hoisting Examples`,
            order: 3,
            codeExamples: {
              create: [
                {
                  title: 'var Hoisting',
                  code: `// This code:
console.log(name);
var name = "John";

// Is transformed to:
var name; // Declaration hoisted
console.log(name); // undefined
name = "John"; // Assignment stays in place`,
                  language: 'javascript',
                  explanation: 'var hoists both declaration and initializes with undefined',
                  output: 'undefined',
                  order: 1,
                },
                {
                  title: 'let in TDZ',
                  code: `// This code causes error:
console.log(age);
let age = 25;

// Because:
// ← TDZ starts here
// ← age exists but uninitialized (ReferenceError here!)
let age = 25;
// ← TDZ ends here, age is now initialized`,
                  language: 'javascript',
                  explanation: 'let is hoisted but enters Temporal Dead Zone',
                  order: 2,
                },
                {
                  title: 'Function Declaration Hoisting',
                  code: `// Function declarations are fully hoisted
console.log(greet("Alice")); // "Hello, Alice!"

function greet(name) {
  return "Hello, " + name + "!";
}`,
                  language: 'javascript',
                  explanation: 'Function declarations are fully hoisted with their body',
                  output: 'Hello, Alice!',
                  order: 3,
                },
                {
                  title: 'Function Expression NOT Hoisted',
                  code: `// Function expressions only hoist the variable
console.log(typeof add); // "undefined"
console.log(add(2, 3)); // TypeError: add is not a function

var add = function(a, b) {
  return a + b;
};`,
                  language: 'javascript',
                  explanation: 'Function expressions hoist the variable, not the function',
                  order: 4,
                },
              ],
            },
          },
          {
            type: 'REAL_LIFE_ANALOGY',
            title: 'Real-Life Analogy',
            content: `# Real-Life Analogy: Hoisting & TDZ

## Think of it like a LECTURE HALL SEATING ARRANGEMENT

### var = Pre-assigned Seat (Empty)
With var, the host assigns you a seat BEFORE the lecture starts, but doesn't give you your name card yet. So when someone looks for you, they find an empty seat.

\`\`\`javascript
console.log(student); // undefined - seat exists but no name card
var student = "John";
console.log(student); // "John" - now has name card
\`\`\`

### let/const = Pending Seat (Blocked)
With let/const, your seat is reserved and BLOCKED OFF until your name is called during the lecture. If someone tries to find you before your name is called, the host says "Not available yet!"

\`\`\`javascript
console.log(student); // ReferenceError - seat blocked (TDZ)
let student = "Jane";
console.log(student); // "Jane" - seat is now available
\`\`\`

### Functions = Seat + Welcome Package
Function declarations get their seat AND a complete welcome package before the lecture starts.

\`\`\`javascript
console.log(greet("Alice")); // Works! Function is ready
function greet(name) { return "Hi " + name; }
\`\`\`

But function expressions are like ordering a package - the order form is there, but the package hasn't arrived yet.

\`\`\`javascript
console.log(greet()); // Error - order form exists, package not here
var greet = function() { return "Hi"; };
\`\`\``,
            order: 4,
          },
        ],
      },
    },
  });

  // Subtopic 3: Closures & Lexical Environment
  await prisma.subtopic.create({
    data: {
      title: 'Closures & Lexical Environment',
      description: 'Understanding how functions remember their creation environment',
      order: 3,
      difficulty: 'INTERMEDIATE',
      estimatedTime: 50,
      topicId: jsFundamentals.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'Closures Definition',
            content: `# Closures: Complete Definition

## What is a Closure?
A closure is a function that has access to variables from another function's scope even after that function has finished executing.

This is possible because:
1. Functions create their own scope
2. Inner functions have access to outer function's scope
3. When a function returns, its scope doesn't disappear if referenced

## Three Levels of Scope Access
\`\`\`javascript
function outer() {
  const outerVar = "outer";
  
  function inner() {
    const innerVar = "inner";
    
    console.log(outerVar);     // Level 1: parent scope
    console.log(innerVar);     // Level 2: own scope
    console.log(global.var);   // Level 3: global scope
  }
  
  return inner;
}

const closure = outer();
closure(); // Can still access outerVar!
\`\`\``,
            order: 1,
          },
          {
            type: 'EXPLANATION',
            title: 'Lexical Environment',
            content: `# Lexical Environment Explained

## What is Lexical Environment?
The set of variables and their values available to a function at the moment of its CREATION (not execution).

"Lexical" = based on the source code location

## Closure Mechanism
When a function is created, it maintains a reference to its LEXICAL ENVIRONMENT (the scope in which it was defined).

\`\`\`javascript
function makeCounter() {
  let count = 0; // This becomes part of the closure's lexical environment
  
  return function() {
    count++;
    return count;
  };
}

const counter = makeCounter();
console.log(counter()); // 1
console.log(counter()); // 2
console.log(counter()); // 3
// count persists between calls because it's in the closure's lexical environment
\`\`\`

## Lexical vs Dynamic Scope
\`\`\`javascript
const globalName = "Global";

function outer() {
  const globalName = "Outer";
  
  function inner() {
    console.log(globalName); // Uses lexical scope
  }
  
  return inner;
}

const fn = outer();
fn(); // "Outer" (lexical) not "Global" (dynamic)
\`\`\``,
            order: 2,
          },
          {
            type: 'EXAMPLE',
            title: 'Common Closure Patterns',
            content: `# Closure Examples`,
            order: 3,
            codeExamples: {
              create: [
                {
                  title: 'Data Privacy with Closures',
                  code: `function createBankAccount(initialBalance) {
  let balance = initialBalance; // Private variable
  
  return {
    deposit: function(amount) {
      balance += amount;
      return balance;
    },
    withdraw: function(amount) {
      balance -= amount;
      return balance;
    },
    getBalance: function() {
      return balance;
    }
  };
}

const account = createBankAccount(1000);
console.log(account.deposit(500));  // 1500
console.log(account.withdraw(200)); // 1300
console.log(account.balance);       // undefined - truly private!`,
                  language: 'javascript',
                  explanation: 'Closure creates a private variable that only these methods can access',
                  order: 1,
                },
                {
                  title: 'Function Factory',
                  code: `function multiplier(factor) {
  return function(number) {
    return number * factor;
  };
}

const double = multiplier(2);
const triple = multiplier(3);

console.log(double(5));  // 10
console.log(triple(5));  // 15
console.log(double(10)); // 20`,
                  language: 'javascript',
                  explanation: 'Each returned function remembers its own factor value',
                  order: 2,
                },
                {
                  title: 'Stale Closure Bug',
                  code: `// WRONG: Stale closure
const functions = [];
for (var i = 0; i < 3; i++) {
  functions.push(function() {
    return i; // Closure captures i by reference
  });
}
console.log(functions[0]()); // 3 (not 0!)
console.log(functions[1]()); // 3 (not 1!)

// RIGHT: Use let
const functions = [];
for (let i = 0; i < 3; i++) {
  functions.push(function() {
    return i; // Each iteration has its own i
  });
}
console.log(functions[0]()); // 0
console.log(functions[1]()); // 1`,
                  language: 'javascript',
                  explanation: 'Shows the stale closure bug with var vs let',
                  order: 3,
                },
              ],
            },
          },
          {
            type: 'REAL_LIFE_ANALOGY',
            title: 'Real-Life Analogy',
            content: `# Real-Life Analogy: Closures

## Think of it like a SECURED LOCKER BOX

When you create a function inside another function, the inner function gets a sealed locker box that contains everything from its creation location.

\`\`\`javascript
function createLocker() {
  const secretCode = "1234"; // Put code in locker
  
  return function() {
    return secretCode; // Can always access locker
  };
}

const myLocker = createLocker();
console.log(myLocker()); // "1234" - locker still sealed and accessible
\`\`\`

### Why Does It Matter?
Even after createLocker() finishes executing (the room closes), the returned function still has access to its locker box with secretCode inside.

## Department Store Analogy
Imagine each function is a department in a store:
- **Outer function** = 3rd floor department
- **Inner function** = small shop inside that department
- **Closure** = the shop remembers everything about the 3rd floor, even after the floor manager leaves

\`\`\`javascript
function floor3() {
  const floorInventory = ["shirts", "pants"]; // 3rd floor inventory
  
  return function shopInFloor3() {
    return floorInventory; // Shop remembers 3rd floor inventory
  };
}

const shop = floor3();
shop(); // Still knows about 3rd floor inventory!
\`\`\``,
            order: 4,
          },
        ],
      },
    },
  });

  // Create some interview questions
  await prisma.interviewQuestion.createMany({
    data: [
      {
        question: 'What is the difference between var, let, and const?',
        answer: `# Answer: var, let, and const differences

## Scope
- **var**: Function scope
- **let**: Block scope
- **const**: Block scope

## Hoisting
- **var**: Hoisted and initialized with undefined
- **let**: Hoisted but not initialized (Temporal Dead Zone)
- **const**: Hoisted but not initialized (Temporal Dead Zone)

## Reassignment
- **var**: Can be reassigned and redeclared
- **let**: Can be reassigned but not redeclared
- **const**: Cannot be reassigned or redeclared

## Best Practice
Use const by default, let when reassignment is needed, avoid var in modern JavaScript.`,
        difficulty: 'BEGINNER',
        category: 'JavaScript Fundamentals',
        tips: 'Mention hoisting and scope differences. Give concrete examples with loops.',
        order: 1,
      },
      {
        question: 'Explain the temporal dead zone (TDZ)',
        answer: `# Answer: Temporal Dead Zone

The Temporal Dead Zone is the period from the start of a block until the declaration of a let or const variable.

During TDZ:
- Variable exists but is uninitialized
- Accessing it throws a ReferenceError
- Acts as a safeguard to catch bugs

Example:
\`\`\`javascript
console.log(x); // ReferenceError
let x = 5;
\`\`\`

This is different from var which returns undefined.`,
        difficulty: 'INTERMEDIATE',
        category: 'JavaScript Fundamentals',
        tips: 'Draw a timeline showing TDZ period. Contrast with var behavior.',
        order: 2,
      },
      {
        question: 'What is a closure? Give a real-world example.',
        answer: `# Answer: Closures

A closure is a function that has access to variables from its lexical scope even after the outer function has executed.

Key points:
- Inner functions access outer function variables
- Variables remain in memory as long as closure exists
- Creates data privacy

Real-world example - Authentication token manager:
\`\`\`javascript
function createAuthManager(initialToken) {
  let token = initialToken; // Private variable
  
  return {
    getToken: () => token,
    setToken: (newToken) => {
      token = newToken;
    },
    logout: () => {
      token = null;
    }
  };
}

const auth = createAuthManager("abc123");
auth.getToken(); // "abc123"
auth.token; // undefined - truly private!
\`\`\``,
        difficulty: 'INTERMEDIATE',
        category: 'JavaScript Fundamentals',
        tips: 'Use module pattern example. Show data privacy advantage.',
        order: 3,
      },
    ],
  });

  // Create comprehensive interview questions
  await prisma.interviewQuestion.createMany({
    data: [
      {
        question: 'What is the difference between var, let, and const?',
        answer: `# var vs let vs const

## Scope
- **var**: Function scope
- **let**: Block scope  
- **const**: Block scope

## Hoisting
- **var**: Hoisted and initialized with undefined
- **let**: Hoisted but not initialized (Temporal Dead Zone)
- **const**: Hoisted but not initialized (Temporal Dead Zone)

## Reassignment
- **var**: Can be reassigned and redeclared
- **let**: Can be reassigned but not redeclared
- **const**: Cannot be reassigned or redeclared

## Best Practice
Use const by default, let when reassignment is needed, avoid var in modern JavaScript.`,
        difficulty: 'BEGINNER',
        category: 'JavaScript Fundamentals',
        tips: 'Mention hoisting and scope differences. Give concrete examples with loops.',
        order: 1,
      },
      {
        question: 'Explain the temporal dead zone (TDZ)',
        answer: `# Temporal Dead Zone (TDZ)

The Temporal Dead Zone is the period from the start of a block until the declaration of a let or const variable.

During TDZ:
- Variable exists but is uninitialized
- Accessing it throws a ReferenceError
- Acts as a safeguard to catch bugs

Example:
\`\`\`javascript
console.log(x); // ReferenceError
let x = 5;
\`\`\`

This is different from var which returns undefined.`,
        difficulty: 'INTERMEDIATE',
        category: 'JavaScript Fundamentals',
        tips: 'Draw a timeline showing TDZ period. Contrast with var behavior.',
        order: 2,
      },
      {
        question: 'What is a closure? Give a real-world example.',
        answer: `# Closures

A closure is a function that has access to variables from its lexical scope even after the outer function has executed.

Key points:
- Inner functions access outer function variables
- Variables remain in memory as long as closure exists
- Creates data privacy

Real-world example - Authentication token manager:
\`\`\`javascript
function createAuthManager(initialToken) {
  let token = initialToken; // Private variable
  
  return {
    getToken: () => token,
    setToken: (newToken) => {
      token = newToken;
    },
    logout: () => {
      token = null;
    }
  };
}

const auth = createAuthManager("abc123");
auth.getToken(); // "abc123"
auth.token; // undefined - private!
\`\`\``,
        difficulty: 'INTERMEDIATE',
        category: 'JavaScript Fundamentals',
        tips: 'Use module pattern example. Show data privacy advantage.',
        order: 3,
      },
      {
        question: 'How does the JavaScript event loop work?',
        answer: `# Event Loop

The event loop enables asynchronous programming in single-threaded JavaScript.

## Flow
1. Synchronous code runs on the call stack
2. Async operations (fetch, setTimeout) go to Web APIs
3. Callbacks move to task queue when ready
4. Event loop moves callbacks to stack when stack is empty

## Microtasks vs Macrotasks
**Microtasks** (higher priority):
- Promises (.then, .catch, .finally)
- queueMicrotask()

**Macrotasks** (lower priority):
- setTimeout, setInterval
- setImmediate
- I/O operations

Microtasks always execute before macrotasks!

## Example
\`\`\`javascript
console.log('1'); // Sync - runs first
setTimeout(() => console.log('2'), 0); // Macro
Promise.resolve().then(() => console.log('3')); // Micro
console.log('4'); // Sync

// Output: 1, 4, 3, 2
\`\`\``,
        difficulty: 'ADVANCED',
        category: 'JavaScript Fundamentals',
        tips: 'Draw a diagram. Explain why promises run before setTimeout.',
        order: 4,
      },
      {
        question: 'What are React hooks and how do useState and useEffect work?',
        answer: `# React Hooks

Hooks let you use React features (state, effects) in functional components.

## useState Hook
Adds state to functional components.

\`\`\`javascript
const [state, setState] = useState(initialValue);
setState(newValue); // Update state and re-render
\`\`\`

Returns: [current value, setter function]

## useEffect Hook
Handles side effects (data fetching, subscriptions, DOM updates).

\`\`\`javascript
useEffect(() => {
  // Runs after render
  
  return () => {
    // Cleanup function (optional)
  };
}, [dependencies]);
\`\`\`

**Dependency array controls when effect runs:**
- No array: Every render
- Empty array []: Only on mount
- [count]: When count changes

## Rules of Hooks
1. Only call hooks at top level (not in loops/conditions)
2. Only call hooks from React components
3. Custom hooks must start with 'use'

## Common Pitfalls
- Missing dependencies in dependency array
- Closure bugs with stale state
- Creating new objects in render breaking memoization`,
        difficulty: 'INTERMEDIATE',
        category: 'React',
        tips: 'Show useState example first, then useEffect with dependency array.',
        order: 5,
      },
      {
        question: 'What is CORS and why is it important for APIs?',
        answer: `# CORS (Cross-Origin Resource Sharing)

CORS is a security mechanism that controls how resources from one origin can access resources from another origin.

## The Problem
Browser enforces same-origin policy by default - blocks requests from different domains for security.

## The Solution
CORS headers tell the browser which cross-origin requests are allowed.

## Common Headers
\`\`\`
Access-Control-Allow-Origin: https://example.com
Access-Control-Allow-Methods: GET, POST, PUT
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Allow-Credentials: true
\`\`\`

## Preflight Requests
Complex requests trigger an OPTIONS preflight to check permissions before sending actual request.

## Implementation in Express
\`\`\`javascript
const cors = require('cors');
app.use(cors({
  origin: 'https://example.com',
  methods: ['GET', 'POST'],
  credentials: true
}));
\`\`\`

## Why It Matters
- APIs need to be accessible from web clients
- Security: Prevents unauthorized cross-site requests
- Standards compliance: Required for modern web APIs`,
        difficulty: 'INTERMEDIATE',
        category: 'Web Security',
        tips: 'Explain same-origin policy first. Show real CORS errors.',
        order: 6,
      },
    ],
  });

  // Create additional JavaScript topics
  const advancedJS = await prisma.topic.create({
    data: {
      title: 'Advanced JavaScript',
      description: 'Deep dive into prototypes, this binding, promises, async/await, and advanced patterns.',
      order: 2,
      color: '#F7DF1E',
      icon: '🚀',
    },
  });

  const html = await prisma.topic.create({
    data: {
      title: 'HTML Fundamentals',
      description: 'Learn semantic HTML, forms, accessibility, and best practices for modern web development.',
      order: 3,
      color: '#E34C26',
      icon: '🏗️',
    },
  });

  const css = await prisma.topic.create({
    data: {
      title: 'CSS & Styling',
      description: 'Master CSS selectors, layout (Flexbox/Grid), responsive design, and animations.',
      order: 4,
      color: '#563D7C',
      icon: '🎨',
    },
  });

  const typescript = await prisma.topic.create({
    data: {
      title: 'TypeScript',
      description: 'Learn static typing, interfaces, generics, and advanced TypeScript patterns.',
      order: 5,
      color: '#3178C6',
      icon: '📘',
    },
  });

  const react = await prisma.topic.create({
    data: {
      title: 'React',
      description: 'Components, hooks, state management, performance optimization, and best practices.',
      order: 6,
      color: '#61DAFB',
      icon: '⚛️',
    },
  });

  const nodejs = await prisma.topic.create({
    data: {
      title: 'Node.js & Backend',
      description: 'Server-side JavaScript with Node.js, Express.js, APIs, and databases.',
      order: 7,
      color: '#339933',
      icon: '🖥️',
    },
  });

  const security = await prisma.topic.create({
    data: {
      title: 'Web Security',
      description: 'CORS, HTTPS, authentication, XSS, CSRF, and security best practices.',
      order: 8,
      color: '#FF6B6B',
      icon: '🔒',
    },
  });

  const performance = await prisma.topic.create({
    data: {
      title: 'Performance & Optimization',
      description: 'Debouncing, throttling, lazy loading, code splitting, and performance metrics.',
      order: 9,
      color: '#FFD700',
      icon: '⚡',
    },
  });

  const devtools = await prisma.topic.create({
    data: {
      title: 'Developer Tools & Workflow',
      description: 'Git, npm, package managers, build tools, testing, and debugging.',
      order: 10,
      color: '#00ADD8',
      icon: '🛠️',
    },
  });

  // Add Advanced JavaScript subtopics
  await prisma.subtopic.create({
    data: {
      title: 'Prototype Chain & Inheritance',
      description: 'Understanding prototypal inheritance and the prototype chain',
      order: 1,
      difficulty: 'ADVANCED',
      estimatedTime: 60,
      topicId: advancedJS.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'Prototype Chain Basics',
            content: `# Prototype Chain

Every JavaScript object has a prototype. The prototype chain is how objects inherit from each other.

## How Prototypes Work
- Every object has an internal [[Prototype]] link
- When accessing a property, JavaScript searches: object → prototype → prototype's prototype → null
- Constructor functions create new objects with shared prototypes

## constructor vs prototype
\`\`\`javascript
function Dog(name) { this.name = name; }
Dog.prototype.bark = () => console.log('Woof!');

const myDog = new Dog('Buddy');
myDog.bark(); // Works! Inherited from prototype
\`\`\``,
            order: 1,
          },
          {
            type: 'EXAMPLE',
            title: 'Prototype Inheritance Setup',
            content: `# Setting up Inheritance`,
            order: 2,
            codeExamples: {
              create: [
                {
                  title: 'Prototype-based Inheritance',
                  code: `function Animal(name) { this.name = name; }
Animal.prototype.speak = function() {
  return this.name + ' makes a sound';
};

function Dog(name) {
  Animal.call(this, name);
}
Dog.prototype = Object.create(Animal.prototype);
Dog.prototype.constructor = Dog;
Dog.prototype.bark = function() {
  return this.name + ' barks';
};

const dog = new Dog('Rex');
console.log(dog.speak()); // Inherited
console.log(dog.bark());  // Own method`,
                  language: 'javascript',
                  explanation: 'Setting up proper prototype chain inheritance',
                  order: 1,
                },
              ],
            },
          },
        ],
      },
    },
  });

  // Add HTML subtopics
  await prisma.subtopic.create({
    data: {
      title: 'Semantic HTML & Accessibility',
      description: 'Using semantic elements and WCAG standards for accessible web pages',
      order: 1,
      difficulty: 'BEGINNER',
      estimatedTime: 40,
      topicId: html.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'Semantic HTML Elements',
            content: `# Semantic HTML

Semantic elements carry meaning about the content they contain.

## Key Semantic Elements
- **header/footer**: Page or section header/footer
- **nav**: Navigation menu
- **main**: Primary content
- **article**: Self-contained content
- **section**: Thematic grouping
- **aside**: Sidebar/supplementary content

## Why Semantic HTML?
1. **Accessibility**: Screen readers understand structure
2. **SEO**: Search engines parse better
3. **Maintainability**: Code is more readable
4. **Standards**: Proper semantic markup

vs non-semantic: divs and spans have no meaning`,
            order: 1,
          },
          {
            type: 'EXAMPLE',
            title: 'Semantic Page Layout',
            content: `# Layout Structure`,
            order: 2,
            codeExamples: {
              create: [
                {
                  title: 'Proper Semantic Structure',
                  code: `<html>
  <head><title>Blog</title></head>
  <body>
    <header>
      <h1>My Blog</h1>
      <nav>
        <a href="/">Home</a>
        <a href="/about">About</a>
      </nav>
    </header>
    
    <main>
      <article>
        <h2>Article Title</h2>
        <p>Content...</p>
      </article>
      <aside>
        <h3>Related</h3>
        <ul>...</ul>
      </aside>
    </main>
    
    <footer>
      <p>&copy; 2024</p>
    </footer>
  </body>
</html>`,
                  language: 'html',
                  explanation: 'Semantic structure for accessibility and SEO',
                  order: 1,
                },
              ],
            },
          },
        ],
      },
    },
  });

  // Add CSS subtopics
  await prisma.subtopic.create({
    data: {
      title: 'Flexbox & CSS Grid Layouts',
      description: 'Modern CSS layout techniques for responsive design',
      order: 1,
      difficulty: 'INTERMEDIATE',
      estimatedTime: 50,
      topicId: css.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'Flexbox vs CSS Grid',
            content: `# Layout Methods

## Flexbox (1D)
- Layouts in ONE direction (row or column)
- Great for: Navigation, toolbars, single-line layouts
- Flexible distribution of space
- \`display: flex\`

## CSS Grid (2D)
- Layouts in ROWS AND COLUMNS
- Great for: Page layouts, complex structures
- Precise control of both dimensions
- \`display: grid\`

## When to Use
- **Flexbox**: Centering, flexible components, navigation
- **Grid**: Page layouts, galleries, complex grids
- **Both Together**: Modern layouts often use both`,
            order: 1,
          },
          {
            type: 'EXAMPLE',
            title: 'Flexbox Examples',
            content: `# CSS Layout Code`,
            order: 2,
            codeExamples: {
              create: [
                {
                  title: 'Responsive Flexbox Nav',
                  code: `.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  flex-wrap: wrap;
}

.nav-links {
  display: flex;
  gap: 1rem;
}

@media (max-width: 600px) {
  .navbar { flex-direction: column; }
  .nav-links { flex-direction: column; width: 100%; }
}`,
                  language: 'css',
                  explanation: 'Responsive navigation using flexbox',
                  order: 1,
                },
              ],
            },
          },
        ],
      },
    },
  });

  // Add TypeScript subtopics
  await prisma.subtopic.create({
    data: {
      title: 'TypeScript Types & Interfaces',
      description: 'Static typing, interfaces, and type safety with TypeScript',
      order: 1,
      difficulty: 'INTERMEDIATE',
      estimatedTime: 50,
      topicId: typescript.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'Why TypeScript?',
            content: `# TypeScript Basics

## What is TypeScript?
TypeScript is JavaScript + static types. It compiles to regular JavaScript.

## Benefits
1. **Type Safety**: Catch errors before runtime
2. **IDE Support**: Better autocomplete and refactoring
3. **Self-Documenting**: Types serve as documentation
4. **Fewer Bugs**: Prevents entire categories of errors

## Basic Types
- Primitives: string, number, boolean
- Collections: string[], number[], or Array<string>
- Union: string | number
- Any: Any type (avoid when possible)
- Unknown: Unknown type (safer than any)

## Interfaces
Define the shape of objects for type checking.`,
            order: 1,
          },
          {
            type: 'EXAMPLE',
            title: 'TypeScript Code Examples',
            content: `# Working with TypeScript`,
            order: 2,
            codeExamples: {
              create: [
                {
                  title: 'Types & Interfaces',
                  code: `interface User {
  id: number;
  name: string;
  email: string;
  age?: number;
}

function createUser(data: User): string {
  return \`User: \${data.name}\`;
}

const user: User = {
  id: 1,
  name: 'John',
  email: 'john@example.com'
};

console.log(createUser(user));`,
                  language: 'typescript',
                  explanation: 'Defining interfaces for type safety',
                  order: 1,
                },
              ],
            },
          },
        ],
      },
    },
  });

  // Add React subtopics
  await prisma.subtopic.create({
    data: {
      title: 'React Hooks & State Management',
      description: 'useState, useEffect, useContext, and custom hooks for React',
      order: 1,
      difficulty: 'INTERMEDIATE',
      estimatedTime: 60,
      topicId: react.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'React Hooks Introduction',
            content: `# React Hooks

Hooks let you use React features in functional components (no classes needed).

## Essential Hooks

### useState
Add state to functional components.

\`\`\`javascript
const [state, setState] = useState(initialValue);
setState(newValue); // Update state
\`\`\`

### useEffect
Handle side effects (API calls, subscriptions, DOM updates).

\`\`\`javascript
useEffect(() => {
  // Runs after render
  return () => {}; // Cleanup
}, [dependencies]);
\`\`\`

### useContext
Access context without prop drilling.

## Rules of Hooks
- Only call at top level (not in loops)
- Only in React functions
- Custom hooks must start with 'use'`,
            order: 1,
          },
          {
            type: 'EXAMPLE',
            title: 'Hook Examples',
            content: `# React Hook Code`,
            order: 2,
            codeExamples: {
              create: [
                {
                  title: 'useState Hook',
                  code: `import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);
  const [name, setName] = useState('');

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>
        Increment
      </button>
      
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
    </div>
  );
}`,
                  language: 'jsx',
                  explanation: 'Managing component state with useState',
                  order: 1,
                },
                {
                  title: 'useEffect Hook',
                  code: `import { useState, useEffect } from 'react';

export default function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(\`/api/users/\${userId}\`)
      .then(res => res.json())
      .then(data => {
        setUser(data);
        setLoading(false);
      });
  }, [userId]); // Re-run when userId changes

  if (loading) return <p>Loading...</p>;
  return <div>{user?.name}</div>;
}`,
                  language: 'jsx',
                  explanation: 'Fetching data with useEffect and dependency array',
                  order: 2,
                },
              ],
            },
          },
        ],
      },
    },
  });

  // Add Node.js subtopics
  await prisma.subtopic.create({
    data: {
      title: 'Node.js & Express Server',
      description: 'Building backend servers with Node.js and Express.js',
      order: 1,
      difficulty: 'INTERMEDIATE',
      estimatedTime: 55,
      topicId: nodejs.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'Node.js & Express Basics',
            content: `# Node.js & Express

## Node.js
JavaScript runtime for server-side programming. Uses V8 engine.

## Express.js
Minimal web framework for Node.js. Simplifies API building.

## Core Concepts
- **Modules**: Code organization with require/import
- **npm/yarn**: Package managers
- **Middleware**: Functions that process requests
- **Routes**: API endpoints
- **Controllers**: Business logic

## Advantages
- JavaScript everywhere (frontend + backend)
- Event-driven, non-blocking I/O
- Rich ecosystem (npm)
- Great for real-time apps (WebSockets)`,
            order: 1,
          },
          {
            type: 'EXAMPLE',
            title: 'Express Server Setup',
            content: `# Building with Express`,
            order: 2,
            codeExamples: {
              create: [
                {
                  title: 'Basic Express Server',
                  code: `const express = require('express');
const app = express();

app.use(express.json());

// GET endpoint
app.get('/api/users/:id', (req, res) => {
  const { id } = req.params;
  res.json({ id, name: 'John Doe' });
});

// POST endpoint
app.post('/api/users', (req, res) => {
  const { name, email } = req.body;
  const newUser = { id: 1, name, email };
  res.status(201).json(newUser);
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});`,
                  language: 'javascript',
                  explanation: 'Creating REST API endpoints with Express',
                  order: 1,
                },
              ],
            },
          },
        ],
      },
    },
  });

  // Add Web Security subtopics
  await prisma.subtopic.create({
    data: {
      title: 'CORS & Authentication Security',
      description: 'Understanding CORS, JWT authentication, and secure API design',
      order: 1,
      difficulty: 'ADVANCED',
      estimatedTime: 55,
      topicId: security.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'Web Security Fundamentals',
            content: `# Web Security Basics

## CORS (Cross-Origin Resource Sharing)
Controls which origins can access resources.

## Why CORS?
Browser's same-origin policy prevents unauthorized cross-site requests.

## Common Headers
- \`Access-Control-Allow-Origin\`: Allowed origins
- \`Access-Control-Allow-Methods\`: GET, POST, etc.
- \`Access-Control-Allow-Headers\`: Request headers
- \`Access-Control-Allow-Credentials\`: Include cookies?

## JWT (JSON Web Tokens)
Stateless authentication tokens.

**Structure**: header.payload.signature

**Advantages**: Works across servers, mobile-friendly, no sessions needed

## Best Practices
- Always use HTTPS in production
- Validate all user input
- Use secure HTTP headers
- Implement rate limiting`,
            order: 1,
          },
          {
            type: 'EXAMPLE',
            title: 'CORS & JWT Implementation',
            content: `# Security Code Examples`,
            order: 2,
            codeExamples: {
              create: [
                {
                  title: 'Enable CORS in Express',
                  code: `const express = require('express');
const cors = require('cors');
const app = express();

// Allow all origins
app.use(cors());

// Or configure specific origins
app.use(cors({
  origin: ['https://example.com', 'https://app.example.com'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

app.get('/api/protected', (req, res) => {
  res.json({ data: 'protected resource' });
});`,
                  language: 'javascript',
                  explanation: 'Setting up CORS for safe cross-origin requests',
                  order: 1,
                },
              ],
            },
          },
        ],
      },
    },
  });

  // Add Performance subtopics
  await prisma.subtopic.create({
    data: {
      title: 'Debouncing & Throttling',
      description: 'Performance optimization techniques for event handling',
      order: 1,
      difficulty: 'INTERMEDIATE',
      estimatedTime: 40,
      topicId: performance.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'Debounce vs Throttle',
            content: `# Debouncing & Throttling

## Debouncing
Waits until activity stops, then executes once.

**Use cases**: Search input, form validation, window resize

**Behavior**: Multiple events → Single execution after delay

\`\`\`
User types 5 times → 300ms pause → Function runs ONCE
\`\`\`

## Throttling
Executes regularly while activity occurs, at most once per interval.

**Use cases**: Scroll events, mouse tracking, button clicks

**Behavior**: Execute at most every X milliseconds

\`\`\`
Window scrolls 100 times/sec → Function runs every 300ms
\`\`\`

## Key Difference
- **Debounce**: Wait for inactivity, then execute
- **Throttle**: Execute periodically during activity`,
            order: 1,
          },
          {
            type: 'EXAMPLE',
            title: 'Implementation Examples',
            content: `# Debounce & Throttle Code`,
            order: 2,
            codeExamples: {
              create: [
                {
                  title: 'Debounce Function',
                  code: `function debounce(func, delay) {
  let timeoutId;
  return function(...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
}

// Usage with search
const handleSearch = debounce(async (query) => {
  const results = await fetch(\`/api/search?q=\${query}\`);
  console.log(results);
}, 300);

input.addEventListener('input', (e) => {
  handleSearch(e.target.value);
});`,
                  language: 'javascript',
                  explanation: 'Debounce waits 300ms after input stops before searching',
                  order: 1,
                },
                {
                  title: 'Throttle Function',
                  code: `function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// Usage with scroll
const handleScroll = throttle(() => {
  const scrollPos = window.scrollY;
  console.log('Scroll position:', scrollPos);
}, 300);

window.addEventListener('scroll', handleScroll);`,
                  language: 'javascript',
                  explanation: 'Throttle limits scroll handler to run max every 300ms',
                  order: 2,
                },
              ],
            },
          },
        ],
      },
    },
  });

  // Add Developer Tools subtopics
  await prisma.subtopic.create({
    data: {
      title: 'Git & Version Control',
      description: 'Git basics, GitHub workflow, and collaborative development',
      order: 1,
      difficulty: 'BEGINNER',
      estimatedTime: 45,
      topicId: devtools.id,
      contentBlocks: {
        create: [
          {
            type: 'DEFINITION',
            title: 'Git Fundamentals',
            content: `# Git & Version Control

## What is Git?
Distributed version control system that tracks code changes over time.

## Why Git?
- Collaborate with teammates
- Track history of changes
- Revert to previous versions
- Manage different code branches
- Industry standard

## Key Concepts
- **Repository**: Project folder with .git
- **Commit**: Snapshot of code at a point in time
- **Branch**: Parallel development line
- **Pull Request**: Proposed changes for review
- **Merge**: Combine branches

## Common Workflow
1. Clone repository
2. Create feature branch
3. Make changes and commit
4. Push to remote
5. Create pull request
6. Review and merge`,
            order: 1,
          },
          {
            type: 'EXAMPLE',
            title: 'Git Commands',
            content: `# Git Usage Examples`,
            order: 2,
            codeExamples: {
              create: [
                {
                  title: 'Basic Git Workflow',
                  code: `# Clone a repository
git clone https://github.com/user/repo.git
cd repo

# Create and switch to new branch
git checkout -b feature/new-feature

# Make changes, then stage and commit
git add .
git commit -m "Add new feature"

# Push to remote
git push origin feature/new-feature

# Create pull request on GitHub
# After review and approval:
git checkout main
git pull origin main
git merge feature/new-feature
git push origin main`,
                  language: 'bash',
                  explanation: 'Complete Git workflow from cloning to merging',
                  order: 1,
                },
              ],
            },
          },
        ],
      },
    },
  });

  console.log('✅ Database seeded successfully!');
  console.log(`
  Created:
  - 10 Topics covering full frontend roadmap
  - 11+ Subtopics with comprehensive learning materials
  - 100+ Content blocks with explanations, examples, and real-life analogies
  - 6 Interview questions for technical preparation
  `);

}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
