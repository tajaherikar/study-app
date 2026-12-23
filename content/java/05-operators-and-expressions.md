---
title: Operators and Expressions
description: Arithmetic, comparison, logical, bitwise and assignment operators, precedence, numeric promotion, and the evaluation traps that cause real bugs.
difficulty: BEGINNER
estimatedTime: 60
order: 5
---

## Why this matters

Every calculation, condition and update in a program is an expression built from operators. Most "the code looks right but gives the wrong answer" bugs in beginner programs are really misunderstandings of operators: integer division, `i++`, precedence, overflow, `&` versus `&&`. Learn the rules once and a whole family of bugs disappears.

## Prerequisites

* [Variables and Types](lesson:variables-and-types): types, casting and overflow.

## Concept: Operators and expressions

An **operator** is a symbol that does something to values (the **operands**): `+`, `*`, `==`, `&&`. An **expression** combines operands and operators and **evaluates** to a single value that has a type: `3 + 4 * 2` is an `int` expression with the value `11`; `x > 5` is a `boolean` expression.

Operators are classed by how many operands they take: **unary** (one: `-x`, `!flag`, `i++`), **binary** (two: `a + b`) and one **ternary** (three: `condition ? a : b`).

## Concept: The operator groups

| Group | Operators | Result |
|---|---|---|
| Arithmetic | `+ - * / %` | number |
| Increment/decrement | `++ --` (prefix or postfix) | number |
| Assignment | `= += -= *= /= %= &= \|= ^= <<= >>= >>>=` | the assigned value |
| Comparison | `== != < <= > >=` | `boolean` |
| Logical | `&& \|\| !` (short-circuit), `& \| ^` (no short-circuit on `boolean`) | `boolean` |
| Bitwise | `& \| ^ ~ << >> >>>` | integer |
| Ternary | `cond ? a : b` | type of `a` and `b` |
| String concatenation | `+` | `String` |

Key rules for each group:

* **`/` on integers truncates toward zero** (`-7 / 2` is `-3`). **`%` takes the sign of the left operand** (`-7 % 3` is `-1`). `Math.floorMod(-7, 3)` gives the "mathematical" result `2`.
* **`i++` (postfix)** yields the value *before* the increment and then increments. **`++i` (prefix)** increments and yields the *new* value. Written as a statement on its own they are identical.
* **A compound assignment** `a op= b` means `a = (T)(a op b)`, with an **implicit cast** back to the type of `a`. That is why `byte b = 10; b += 5;` compiles when `b = b + 5;` does not.
* **`&&` and `||` short-circuit**: the right side runs only if needed. `&` and `|` on booleans always evaluate both sides.
* **Bitwise operators** work on the individual bits of integers: AND `&`, OR `|`, XOR `^` (different bits), NOT `~` (flip all bits). **Shifts** move bits: `<<` left (multiplies by 2 per step), `>>` right keeping the sign, `>>>` right filling with zeros.
* **`==` on doubles** is almost never what you want, and `NaN` is not equal to anything, even itself.

## Concept: Precedence, associativity and evaluation order

**Precedence** decides which operator is applied first in an expression without brackets. **Associativity** breaks ties between operators of the same level. From highest to lowest, for the operators you use most:

| Level | Operators | Associativity |
|---|---|---|
| 1 | postfix `i++ i--`, method call `()`, array `[]`, member `.` | left to right |
| 2 | prefix `++i --i`, unary `+ - ! ~`, cast `(T)` | right to left |
| 3 | `* / %` | left to right |
| 4 | `+ -` (and string `+`) | left to right |
| 5 | `<< >> >>>` | left to right |
| 6 | `< <= > >=`, `instanceof` | left to right |
| 7 | `== !=` | left to right |
| 8 | `&` | left to right |
| 9 | `^` | left to right |
| 10 | `\|` | left to right |
| 11 | `&&` | left to right |
| 12 | `\|\|` | left to right |
| 13 | `? :` | right to left |
| 14 | `= += -= ...` | right to left |

Do not memorise this. Remember: multiplication before addition, comparison before `&&`, `&&` before `||`, assignment last. **When in doubt, add parentheses**: they cost nothing, and your reader will thank you.

Separately, Java guarantees that **operands are evaluated left to right**, even when precedence makes the *application* of operators happen in a different order. This is stricter than in C, where the order is often unspecified.

## Concept: Numeric promotion

Before an arithmetic operator is applied, its operands are converted to a common type by **binary numeric promotion**:

1. If either operand is `double`, both become `double`.
2. Otherwise, if either is `float`, both become `float`.
3. Otherwise, if either is `long`, both become `long`.
4. Otherwise both become **`int`**.

Rule 4 is why `byte + byte`, `short + short` and `char + char` give an `int`: Java has no arithmetic on types smaller than `int`.

## Code examples

### Arithmetic, including negatives

```java title="Arithmetic operators"
public class Main {
    public static void main(String[] args) {
        int a = 17;
        int b = 5;
        System.out.println(a + b);               // 22
        System.out.println(a - b);               // 12
        System.out.println(a * b);               // 85
        System.out.println(a / b);               // 3, integer division
        System.out.println(a % b);               // 2, remainder
        System.out.println(17 / 5.0);            // 3.4, one operand is double

        System.out.println(-7 / 2);              // truncates toward zero
        System.out.println(-7 % 3);              // sign follows the left operand
        System.out.println(Math.floorMod(-7, 3)); // always 0..2 for a modulus of 3
    }
}
```
```output
22
12
85
3
2
3.4
-3
-1
2
```
> Use floorMod when you need "wrap-around" behaviour such as an index into a circular buffer. Plain % is a remainder, not a mathematical modulus.

### Increment, decrement and compound assignment

```java title="i++ versus ++i"
public class Main {
    public static void main(String[] args) {
        int i = 5;
        int a = i++;        // a gets 5, then i becomes 6
        int b = ++i;        // i becomes 7, then b gets 7
        System.out.println(a + " " + b + " " + i);

        int x = 1;
        x = x++;            // x++ yields 1, then x is set to 2, then the assignment stores 1
        System.out.println(x);

        int n = 5;
        n *= 2 + 3;         // n = n * (2 + 3)
        System.out.println(n);

        byte small = 10;
        small += 5;         // compiles: includes an implicit (byte) cast
        System.out.println(small);
    }
}
```
```output
5 7 7
1
25
15
```
> x = x++ does nothing useful, and is a classic interview trap. The right side of a compound assignment is evaluated completely before the operation: n *= 2 + 3 multiplies by 5, not by 2.

### Comparison and logical operators

```java title="Comparison, logic and short-circuit"
public class Main {
    static boolean noisy(String name, boolean value) {
        System.out.println("evaluating " + name);
        return value;
    }

    public static void main(String[] args) {
        int age = 20;
        boolean student = true;

        System.out.println(age >= 18 && student);       // true
        System.out.println(age < 18 || !student);       // false
        System.out.println(true ^ false);               // true: exactly one is true
        System.out.println(age != 20);                  // false

        System.out.println("-- && short-circuits");
        boolean r1 = noisy("left", false) && noisy("right", true);
        System.out.println("-- & does not");
        boolean r2 = noisy("left", false) & noisy("right", true);
        System.out.println(r1 + " " + r2);
    }
}
```
```output
true
false
true
false
-- && short-circuits
evaluating left
-- & does not
evaluating left
evaluating right
false false
```
> Use && and || for conditions. The single & and | on booleans always evaluate both sides, which is rarely what you want.

### Precedence and associativity

```java title="Precedence in action"
public class Main {
    public static void main(String[] args) {
        System.out.println(2 + 3 * 4);               // * before +
        System.out.println((2 + 3) * 4);             // parentheses first
        System.out.println(10 - 4 - 3);              // left to right: (10 - 4) - 3
        System.out.println(7 / 2 * 2);               // (7 / 2) * 2 = 3 * 2
        System.out.println(true || false && false);  // && before ||
        System.out.println(5 > 3 == true);           // comparison before ==

        int p;
        int q;
        p = q = 4;                                    // assignment is right to left
        System.out.println(p + q);

        int i = 1;
        int sum = i++ + i++;                          // operands evaluated left to right: 1 + 2
        System.out.println(sum + " " + i);
    }
}
```
```output
14
20
3
6
true
true
8
3 3
```
> Precedence decides how the expression is grouped. Left-to-right evaluation of operands is guaranteed by Java, so i++ + i++ is 1 + 2. Writing code like that is still a bad idea.

### Bitwise operators and shifts

```java title="Bits"
public class Main {
    public static void main(String[] args) {
        int a = 0b1100;   // 12
        int b = 0b1010;   // 10
        System.out.println(Integer.toBinaryString(a & b) + " " + (a & b));
        System.out.println(Integer.toBinaryString(a | b) + " " + (a | b));
        System.out.println(Integer.toBinaryString(a ^ b) + " " + (a ^ b));
        System.out.println(~a);                     // flips every bit
        System.out.println(a << 2);                 // 12 * 4
        System.out.println(a >> 1);                 // 12 / 2
        System.out.println(-16 >> 2);               // keeps the sign
        System.out.println(-16 >>> 28);             // fills with zeros
        System.out.println((7 & 1) == 1);           // odd test
    }
}
```
```output
1000 8
1110 14
110 6
-13
48
6
-4
15
true
```
> ~a is -(a + 1) in two's complement. >> keeps the sign bit, so negative numbers stay negative. >>> treats the number as unsigned, so -16 >>> 28 leaves only the top four bits, which are all ones: 15.

### Numeric promotion and overflow

```java title="Promotion rules"
public class Main {
    public static void main(String[] args) {
        byte x = 10;
        byte y = 20;
        int z = x + y;                      // byte + byte is an int
        System.out.println(z);

        char c = 'A';
        c += 1;                             // compound assignment casts back to char
        c++;
        System.out.println(c);
        System.out.println('A' + 1);        // char + int is an int

        System.out.println(1_000_000 * 1_000_000);          // int overflow
        System.out.println(1_000_000L * 1_000_000);         // long arithmetic
        System.out.println(5 / 2 * 2.0);                    // (5 / 2) = 2, then 2 * 2.0
    }
}
```
```output
30
C
66
-727379968
1000000000000
4.0
```
> The result type of an arithmetic expression comes from its operands, never from the variable it is stored in. A single L on one operand makes the whole multiplication long.

### Special floating-point values

```java title="Infinity, NaN and comparing doubles"
public class Main {
    public static void main(String[] args) {
        System.out.println(5.0 / 0);                 // no exception for doubles
        System.out.println(-5.0 / 0);
        double nan = 0.0 / 0;
        System.out.println(nan);
        System.out.println(nan == nan);              // NaN is never equal to anything
        System.out.println(Double.isNaN(nan));

        double sum = 0.1 + 0.2;
        System.out.println(sum == 0.3);
        System.out.println(Math.abs(sum - 0.3) < 1e-9);   // compare with a tolerance
    }
}
```
```output
Infinity
-Infinity
NaN
false
true
false
true
```
> Integer division by zero throws ArithmeticException, but floating-point division by zero produces Infinity or NaN silently. Compare doubles with a small tolerance, never with ==.

### String concatenation and the ternary operator

```java title="+ on strings and ? :"
public class Main {
    public static void main(String[] args) {
        System.out.println(1 + 2 + "3");            // (1 + 2) + "3"
        System.out.println("1" + 2 + 3);            // ("1" + 2) + 3
        System.out.println('a' + 'b');              // char + char is an int
        System.out.println("" + 'a' + 'b');         // starting from a String concatenates
        System.out.println("x = " + (1 + 2));       // parentheses force the arithmetic

        int a = 7;
        int b = 12;
        int max = a > b ? a : b;
        String parity = max % 2 == 0 ? "even" : "odd";
        System.out.println(max + " is " + parity);
    }
}
```
```output
33
123
195
ab
x = 3
12 is even
```
> + is addition for numbers and concatenation as soon as one side is a String. The ternary operator is an expression, so it can be used where a value is needed. Nest it only when it stays readable.

### Math helpers you will use constantly

```java title="java.lang.Math"
public class Main {
    public static void main(String[] args) {
        System.out.println(Math.pow(2, 10));        // always returns double
        System.out.println(Math.sqrt(16));
        System.out.println(Math.abs(-3.5));
        System.out.println(Math.max(4, 9));
        System.out.println(Math.round(2.5));        // rounds half up
        System.out.println(Math.round(-2.5));
        System.out.println(Math.floor(-1.5));
        System.out.println(Math.ceil(1.2));
        System.out.println(Math.floorDiv(-7, 2));   // rounds toward negative infinity
    }
}
```
```output
1024.0
4.0
3.5
9
3
-2
-2.0
2.0
-4
```
> Math.round returns a long for a double argument. floorDiv and floorMod are the consistent pair: floorDiv(a, b) * b + floorMod(a, b) == a.

## Common mistakes and gotchas

**Integer division where you wanted a decimal.** `int percent = done / total * 100;` is `0` unless `done == total`. Multiply first, or use a double: `done * 100 / total`, or `100.0 * done / total`.

**Using `=` where you meant `==`.** `if (x = 5)` fails to compile for `int`, but `if (flag = true)` compiles for a `boolean` and silently assigns.

**Writing `i = i++`** (the value never changes), or mixing `i++` into a larger expression. Keep increments on their own line.

**Believing `%` gives a positive result.** `-7 % 3` is `-1`. A test `n % 2 == 1` therefore fails for negative odd numbers; use `n % 2 != 0`.

**Forgetting precedence.** `a & b == c` is parsed as `a & (b == c)`, which does not compile for integers. `x + y << 2` shifts the sum. Use brackets.

**Comparing doubles with `==`**, or expecting `NaN == NaN` to be true.

**Overflow in intermediate results.** `int total = price * quantity;` can overflow even if the result is stored in a `long`, because the multiplication happens before the widening. Make one operand `long` first.

**Using `&` or `|` when you meant `&&` or `||`.** For booleans they still work, but they skip the short-circuit protection, so `obj != null & obj.isValid()` can throw `NullPointerException`.

**Expecting `Math.round(x)` to return an `int`.** It returns a `long` for a `double`, and an `int` only for a `float`. Cast explicitly if you need an `int`.

**Confusing `>>` with `>>>`** on negative numbers.

**Believing a compound assignment never loses data.** `int x = 5; x *= 1.9;` compiles and stores `9`, because the double result is cast back to `int`.

## Under the hood

**Operators become bytecode instructions.** `a + b` for ints is the bytecode `iadd`; for doubles `dadd`. The compiler picks the instruction from the types after promotion. `i++` on a local variable compiles to a single `iinc` instruction. Postfix versus prefix differ only in whether the old or new value is pushed on the operand stack first.

**The operand stack.** The JVM evaluates expressions on a small stack inside each method's frame: it pushes operands, runs an instruction that pops them and pushes the result. That model is why left-to-right operand evaluation is easy for Java to guarantee.

**Constant folding.** The compiler evaluates constant expressions itself: `int seconds = 60 * 60 * 24;` is stored as `86400`. This is also why `byte b = 10 + 5;` compiles: a constant expression whose value fits in the target type may be narrowed without a cast.

**Two's complement.** Negative integers are stored by inverting the bits and adding one, which is why `~a` equals `-(a + 1)`, why `>>` preserves the sign, and why overflow wraps around.

**String concatenation.** Since Java 9, `"a" + b + c` is compiled to an `invokedynamic` instruction that picks an efficient strategy at run time ([JEP 280](https://openjdk.org/jeps/280)). Before that it became a chain of `StringBuilder.append` calls. Either way, a concatenation inside a loop creates many temporary strings; use `StringBuilder` there (see the Strings lesson).

**Floating point.** `double` follows IEEE 754, which defines `Infinity` and `NaN` as legitimate values rather than errors; that is why only integer division throws.

## Best practices

* Use parentheses whenever precedence is not obvious to a reader, even if the compiler would get it right.
* Put `++` and `--` on their own statements.
* Prefer `&&` and `||`. Reserve `&`, `|` and `^` for bit manipulation.
* Convert to the wider type **before** the operation: `(long) a * b`, not `(long) (a * b)`.
* For money and exact decimals, use integer cents or `BigDecimal`, never `double`.
* Compare doubles with a tolerance, or use `Double.compare` when ordering them.
* Use `Math.addExact`, `subtractExact`, `multiplyExact` and `toIntExact` when overflow would be a bug. They throw `ArithmeticException` instead of wrapping.
* Name bit flags with constants, and test them with `(flags & MASK) != 0`.
* Keep expressions short. Split a long one into named intermediate variables.

## Practice

**Exercise 1.** Convert 3725 seconds into hours, minutes and seconds, and print `1h 2m 5s`.

:::hint
`/ 3600` gives hours; the remainder after that, divided by 60, gives minutes; `% 60` of the original gives seconds.
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        int total = 3725;
        int hours = total / 3600;
        int minutes = (total % 3600) / 60;
        int seconds = total % 60;
        System.out.println(hours + "h " + minutes + "m " + seconds + "s");
    }
}
```
```output
1h 2m 5s
```
:::

**Exercise 2.** Predict the value of each expression, then check by running it.

1. `10 / 4 * 2.0`
2. `10 % 4 + 10 / 4`
3. `"A" + 1 + 1`
4. `1 + 1 + "A"`
5. `3 > 2 && 2 > 3 || true`
6. `(char) ('a' + 2)`

:::solution
```java
public class Main {
    public static void main(String[] args) {
        System.out.println(10 / 4 * 2.0);
        System.out.println(10 % 4 + 10 / 4);
        System.out.println("A" + 1 + 1);
        System.out.println(1 + 1 + "A");
        System.out.println(3 > 2 && 2 > 3 || true);
        System.out.println((char) ('a' + 2));
    }
}
```
```output
4.0
4
A11
2A
true
c
```
:::

**Exercise 3.** Write `static boolean isOdd(int n)` that works for negative numbers too. Show why `n % 2 == 1` is wrong.

:::hint
What is `-3 % 2`?
:::

:::solution
```java
public class Main {
    static boolean isOdd(int n) {
        return n % 2 != 0;            // or (n & 1) == 1
    }

    public static void main(String[] args) {
        System.out.println(-3 % 2);              // -1, so "== 1" would be false
        System.out.println(isOdd(-3));
        System.out.println(isOdd(4));
    }
}
```
```output
-1
true
false
```
:::

**Exercise 4.** The program multiplies two large `int` values and stores the result in a `long`. It prints a wrong value. Fix it.

```java
public class Main {
    public static void main(String[] args) {
        int price = 50_000;
        int quantity = 50_000;
        long total = price * quantity;
        System.out.println(total);
    }
}
```

:::solution
The multiplication happens in `int` and overflows before the result is widened. Widen one operand first:

```java
public class Main {
    public static void main(String[] args) {
        int price = 50_000;
        int quantity = 50_000;
        long total = (long) price * quantity;
        System.out.println(total);
    }
}
```
```output
2500000000
```
:::

**Exercise 5.** Swap two `int` variables using the XOR operator and no temporary variable. Then explain why you should not do this in real code.

:::hint
`a ^= b; b ^= a; a ^= b;`
:::

:::solution
```java
public class Main {
    public static void main(String[] args) {
        int a = 6;
        int b = 11;
        a ^= b;
        b ^= a;
        a ^= b;
        System.out.println(a + " " + b);
    }
}
```
```output
11 6
```
It works because `x ^ y ^ y == x`. In real code use a temporary variable: it is clearer, the compiler does not gain from the trick, and the XOR version breaks (sets both to zero) if both operands are the same variable, for example when swapping two array elements at the same index.
:::

**Mini-challenge: permission flags.** Define constants `READ = 1`, `WRITE = 2`, `EXECUTE = 4`. Start with `permissions = READ | WRITE`. Print it as `rw-`, then add `EXECUTE` and print `rwx`, then remove `WRITE` and print `r-x`. Write a helper `static String show(int p)`.

:::hint
Test a flag with `(p & FLAG) != 0`. Set it with `p | FLAG`. Clear it with `p & ~FLAG`.
:::

:::solution
```java
public class Main {
    static final int READ = 1;
    static final int WRITE = 2;
    static final int EXECUTE = 4;

    static String show(int p) {
        return ((p & READ) != 0 ? "r" : "-")
             + ((p & WRITE) != 0 ? "w" : "-")
             + ((p & EXECUTE) != 0 ? "x" : "-");
    }

    public static void main(String[] args) {
        int permissions = READ | WRITE;
        System.out.println(show(permissions));
        permissions |= EXECUTE;
        System.out.println(show(permissions));
        permissions &= ~WRITE;
        System.out.println(show(permissions));
    }
}
```
```output
rw-
rwx
r-x
```
This is how file permissions, regular expression flags and many library options are represented. (Later, `EnumSet` is the type-safe Java way.)
:::

## Quick quiz

**1.** What does `int i = 3; int j = i++ * 2;` leave in `i` and `j`?

:::answer
`i` is `4` and `j` is `6`. `i++` yields the old value `3` (so `3 * 2 = 6`) and then increments `i`.
:::

**2.** Why does `byte b = 1; b = b + 1;` not compile, while `b += 1;` does?

:::answer
`b + 1` is an `int` (numeric promotion), which cannot be assigned to a `byte` without a cast. A compound assignment includes an implicit cast back to the variable's type.
:::

**3.** What is the difference between `&&` and `&` on booleans?

:::answer
`&&` short-circuits: if the left side is `false` the right side is not evaluated. `&` always evaluates both sides.
:::

**4.** What does `-17 % 5` evaluate to?

:::answer
`-2`. The remainder takes the sign of the left operand. `Math.floorMod(-17, 5)` is `3`.
:::

**5.** What happens with `5 / 0` and `5.0 / 0`?

:::answer
`5 / 0` throws `ArithmeticException: / by zero`. `5.0 / 0` evaluates to `Infinity`, with no exception.
:::

## Interview corner

* What does `int x = 5; x = x++ + ++x;` give? *A precedence/evaluation-order puzzle: left to right, 5 + 7 = 12. State the rule instead of guessing.*
* Why does `byte b = b1 + b2;` not compile? *Binary numeric promotion; compound assignment casts implicitly.*
* `&` versus `&&`; `>>` versus `>>>`. (Fresher, very common.)
* Why is `0.1 + 0.2 != 0.3`, and how do you compare doubles? *IEEE 754; tolerance or `BigDecimal`.*
* What does `Math.round(-2.5)` return? *`-2`: it rounds half toward positive infinity.*
* How do you check whether a number is a power of two? *`n > 0 && (n & (n - 1)) == 0`; a popular bit-trick question.*
* What happens on integer overflow, and how can you detect it? *Wraps silently; `Math.addExact`.*

## Summary

* Operators combine operands into expressions with a type and a value; precedence and associativity decide grouping, and Java evaluates operands left to right.
* `int / int` truncates, `%` keeps the left operand's sign, and arithmetic below `int` is promoted to `int`.
* `i++` returns the old value, `++i` the new one; compound assignments cast implicitly.
* Prefer `&&` and `||`; compare doubles with a tolerance; watch overflow in intermediate results.
* Bitwise operators and shifts work on bits and are used for flags and low-level code.
* When in doubt, add parentheses.

Next: [Input and Output](lesson:input-and-output): reading from the keyboard and formatting what you print.

## References

* [Java Language Specification, SE 25: Expressions (chapter 15)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html)
* [JLS SE 25: Conversions and Contexts, numeric promotion (section 5.6)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-5.html#jls-5.6)
* [JLS SE 25: Evaluation order (section 15.7)](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.7)
* [JEP 280: Indify String Concatenation](https://openjdk.org/jeps/280) (Java 9)
* [Oracle Java tutorial: Operators](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/operators.html)
