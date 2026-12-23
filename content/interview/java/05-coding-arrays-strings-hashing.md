---
category: Coding - Arrays, Strings & Hashing
---

## Two Sum: given an array and a target, return the indices of the two numbers that add up to the target.
level: BEGINNER
frequency: VERY_COMMON
kind: CODING
lesson: sets-and-maps-in-depth

**Idea.** The brute force tries all pairs, O(n²). Instead, walk the array once and remember, in a `HashMap`, every number seen so far with its index. For each `x`, the partner you need is `target - x`; if it is already in the map you are done. Time O(n), space O(n).

```java
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

public class Main {
    static int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();      // value -> index
        for (int i = 0; i < nums.length; i++) {
            Integer partner = seen.get(target - nums[i]);
            if (partner != null) {
                return new int[] {partner, i};
            }
            seen.put(nums[i], i);
        }
        return new int[0];                                  // no pair
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(twoSum(new int[] {2, 7, 11, 15}, 9)));
        System.out.println(Arrays.toString(twoSum(new int[] {3, 2, 4}, 6)));
        System.out.println(Arrays.toString(twoSum(new int[] {3, 3}, 6)));
        System.out.println(Arrays.toString(twoSum(new int[] {1, 2}, 10)));
    }
}
```
```output
[0, 1]
[1, 2]
[0, 1]
[]
```

### Tips
Say the brute force first, then improve it. Ask: can the same element be used twice (no), is there always exactly one answer, can numbers be negative (the map handles it). Checking for the partner *before* inserting the current number is what prevents using one element twice.

### Follow-ups
What if the array is sorted? (Two pointers, O(1) space.) What if you must return all pairs?

## Check whether two strings are anagrams, then group a list of words into anagram groups.
level: BEGINNER
frequency: VERY_COMMON
kind: CODING
lesson: strings-and-text

**Idea.** Two words are anagrams if they have the same letters with the same counts. Sorting the letters gives a canonical key: all anagrams share the same sorted key, so `groupingBy(key)` groups them. For a single comparison a count array of 26 ints is O(n) with no sorting. Grouping costs O(n · k log k) for n words of length k.

```java
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class Main {
    static boolean isAnagram(String a, String b) {
        if (a.length() != b.length()) {
            return false;
        }
        int[] counts = new int[26];
        for (int i = 0; i < a.length(); i++) {
            counts[a.charAt(i) - 'a']++;
            counts[b.charAt(i) - 'a']--;
        }
        for (int c : counts) {
            if (c != 0) {
                return false;
            }
        }
        return true;
    }

    static String key(String word) {
        char[] letters = word.toCharArray();
        Arrays.sort(letters);
        return new String(letters);
    }

    public static void main(String[] args) {
        System.out.println(isAnagram("listen", "silent"));
        System.out.println(isAnagram("rat", "car"));

        List<String> words = List.of("eat", "tea", "tan", "ate", "nat", "bat");
        Map<String, List<String>> groups =
                words.stream().collect(Collectors.groupingBy(Main::key, TreeMap::new, Collectors.toList()));
        groups.values().forEach(System.out::println);
    }
}
```
```output
true
false
[bat]
[eat, tea, ate]
[tan, nat]
```

### Tips
Clarify the alphabet: lowercase ASCII allows the 26-slot array, Unicode needs a `HashMap<Character,Integer>` or sorting. The `TreeMap` is only there to make the printed order deterministic (it sorts the groups by their sorted-letters key).

## Check whether a string is a palindrome, ignoring case and non-alphanumeric characters.
level: BEGINNER
frequency: VERY_COMMON
kind: CODING
lesson: strings-and-text

**Idea.** Two pointers from both ends moving inward, skipping characters that are not letters or digits and comparing the rest case-insensitively. O(n) time, O(1) extra space (no reversed copy).

```java
public class Main {
    static boolean isPalindrome(String s) {
        int left = 0;
        int right = s.length() - 1;
        while (left < right) {
            while (left < right && !Character.isLetterOrDigit(s.charAt(left))) {
                left++;
            }
            while (left < right && !Character.isLetterOrDigit(s.charAt(right))) {
                right--;
            }
            if (Character.toLowerCase(s.charAt(left)) != Character.toLowerCase(s.charAt(right))) {
                return false;
            }
            left++;
            right--;
        }
        return true;
    }

    public static void main(String[] args) {
        System.out.println(isPalindrome("A man, a plan, a canal: Panama"));
        System.out.println(isPalindrome("race a car"));
        System.out.println(isPalindrome(""));
        System.out.println(isPalindrome("0P"));
    }
}
```
```output
true
false
true
false
```

### Follow-ups
How do you handle characters outside the basic plane (surrogate pairs)? Use code points.

## Find the first non-repeating character in a string.
level: BEGINNER
frequency: COMMON
kind: CODING
lesson: sets-and-maps-in-depth

**Idea.** Count occurrences in a `LinkedHashMap` (it keeps insertion order), then return the first entry whose count is 1. Two passes, O(n) time, O(k) space for k distinct characters.

```java
import java.util.LinkedHashMap;
import java.util.Map;

public class Main {
    static int firstUnique(String s) {
        Map<Character, Integer> counts = new LinkedHashMap<>();
        for (char c : s.toCharArray()) {
            counts.merge(c, 1, Integer::sum);
        }
        for (int i = 0; i < s.length(); i++) {
            if (counts.get(s.charAt(i)) == 1) {
                return i;                                   // index of the first unique character
            }
        }
        return -1;
    }

    public static void main(String[] args) {
        System.out.println(firstUnique("leetcode"));
        System.out.println(firstUnique("loveleetcode"));
        System.out.println(firstUnique("aabb"));
    }
}
```
```output
0
2
-1
```

## Find the length of the longest substring without repeating characters.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CODING
lesson: sets-and-maps-in-depth

**Idea.** A **sliding window** `[start, i]` that never contains a duplicate. Keep a map from character to its last index. When the current character was last seen inside the window, move `start` just past that earlier occurrence. Each character is visited once: O(n) time, O(k) space.

```java
import java.util.HashMap;
import java.util.Map;

public class Main {
    static int longestUnique(String s) {
        Map<Character, Integer> lastSeen = new HashMap<>();
        int best = 0;
        int start = 0;
        for (int i = 0; i < s.length(); i++) {
            Integer previous = lastSeen.put(s.charAt(i), i);
            if (previous != null && previous >= start) {
                start = previous + 1;                        // drop everything up to the duplicate
            }
            best = Math.max(best, i - start + 1);
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(longestUnique("abcabcbb"));
        System.out.println(longestUnique("bbbbb"));
        System.out.println(longestUnique("pwwkew"));
        System.out.println(longestUnique(""));
    }
}
```
```output
3
1
3
0
```

### Tips
Name the pattern ("sliding window with a last-seen map"). The `previous >= start` check is the classic bug: an old occurrence outside the window must be ignored.

## Merge overlapping intervals.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CODING
lesson: sorting-comparable-and-comparator

**Idea.** Sort by start. Then sweep: if the next interval starts at or before the end of the current one, extend the current end with `max`; otherwise the current one is finished. Sorting dominates: O(n log n) time, O(n) for the output.

```java
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

public class Main {
    static List<int[]> merge(int[][] intervals) {
        int[][] sorted = intervals.clone();
        Arrays.sort(sorted, Comparator.comparingInt(a -> a[0]));
        List<int[]> merged = new ArrayList<>();
        for (int[] next : sorted) {
            if (merged.isEmpty() || merged.get(merged.size() - 1)[1] < next[0]) {
                merged.add(new int[] {next[0], next[1]});    // gap: start a new interval
            } else {
                int[] last = merged.get(merged.size() - 1);
                last[1] = Math.max(last[1], next[1]);        // overlap: extend
            }
        }
        return merged;
    }

    public static void main(String[] args) {
        int[][] input = {{8, 10}, {1, 3}, {2, 6}, {15, 18}, {17, 20}};
        for (int[] interval : merge(input)) {
            System.out.println(Arrays.toString(interval));
        }
        System.out.println(merge(new int[][] {{1, 4}, {4, 5}}).size());
    }
}
```
```output
[1, 6]
[8, 10]
[15, 20]
1
```

### Tips
Decide and say whether touching intervals (`[1,4]` and `[4,5]`) merge. Copying each interval into the output avoids mutating the caller's data.

## Move all zeroes to the end of an array in place, keeping the order of the other elements.
level: BEGINNER
frequency: COMMON
kind: CODING
lesson: arrays-and-collections

**Idea.** Two pointers: `write` marks where the next non-zero value belongs. Copy every non-zero value forward, then fill the rest with zeroes. One pass for copying, O(n) time, O(1) extra space, and stable.

```java
import java.util.Arrays;

public class Main {
    static void moveZeroes(int[] a) {
        int write = 0;
        for (int value : a) {
            if (value != 0) {
                a[write++] = value;
            }
        }
        while (write < a.length) {
            a[write++] = 0;
        }
    }

    public static void main(String[] args) {
        int[] a = {0, 1, 0, 3, 12};
        moveZeroes(a);
        System.out.println(Arrays.toString(a));
        int[] b = {0, 0};
        moveZeroes(b);
        System.out.println(Arrays.toString(b));
    }
}
```
```output
[1, 3, 12, 0, 0]
[0, 0]
```

## Return the k most frequent elements of an array.
level: INTERMEDIATE
frequency: VERY_COMMON
kind: CODING
lesson: queues-deques-and-priority-queues

**Idea.** Count with a `HashMap` (O(n)), then keep the best k in a **min-heap** of size k ordered by count: add each entry and evict the smallest when the heap grows past k. O(n log k) time, which beats sorting everything (O(n log n)) when k is small. A bucket sort by frequency gives O(n).

```java
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;

public class Main {
    static List<Integer> topK(int[] nums, int k) {
        Map<Integer, Integer> counts = new HashMap<>();
        for (int n : nums) {
            counts.merge(n, 1, Integer::sum);
        }
        PriorityQueue<Map.Entry<Integer, Integer>> heap =
                new PriorityQueue<>((a, b) -> Integer.compare(a.getValue(), b.getValue()));
        for (Map.Entry<Integer, Integer> entry : counts.entrySet()) {
            heap.offer(entry);
            if (heap.size() > k) {
                heap.poll();                                 // drop the least frequent of the k+1
            }
        }
        List<Integer> result = new ArrayList<>();
        for (Map.Entry<Integer, Integer> entry : heap) {
            result.add(entry.getKey());
        }
        Collections.sort(result);                            // only to print a stable order
        return result;
    }

    public static void main(String[] args) {
        System.out.println(topK(new int[] {1, 1, 1, 2, 2, 3}, 2));
        System.out.println(topK(new int[] {7}, 1));
    }
}
```
```output
[1, 2]
[7]
```

### Tips
Note that a heap's iteration order is not sorted; the final sort here is only for display. Ask what to do about ties.

## Check whether a string of brackets is valid.
level: BEGINNER
frequency: VERY_COMMON
kind: CODING
lesson: queues-deques-and-priority-queues

**Idea.** A **stack**: push every opening bracket; for a closing bracket the top of the stack must be its matching opener. The string is valid if nothing mismatches and the stack is empty at the end. O(n) time and space. Use `ArrayDeque` as the stack (`java.util.Stack` is legacy).

```java
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;

public class Main {
    static boolean isValid(String s) {
        Map<Character, Character> pairs = Map.of(')', '(', ']', '[', '}', '{');
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (pairs.containsValue(c)) {
                stack.push(c);
            } else if (pairs.containsKey(c)) {
                if (stack.isEmpty() || stack.pop() != pairs.get(c)) {
                    return false;
                }
            }
        }
        return stack.isEmpty();
    }

    public static void main(String[] args) {
        System.out.println(isValid("()[]{}"));
        System.out.println(isValid("([{}])"));
        System.out.println(isValid("(]"));
        System.out.println(isValid("(("));
        System.out.println(isValid(")"));
    }
}
```
```output
true
true
false
false
false
```

### Tips
The two edge cases interviewers look for: a closing bracket on an empty stack, and leftover openers at the end.

## Find the missing number in an array containing n distinct numbers from 0 to n.
level: BEGINNER
frequency: COMMON
kind: CODING
lesson: operators-and-expressions

**Idea.** The sum 0..n is `n(n+1)/2`; subtract the actual sum and what remains is the missing number. O(n) time, O(1) space. XOR works too (indices XOR values) and cannot overflow. With `int` and a large n, compute the sum in `long`.

```java
public class Main {
    static int missing(int[] nums) {
        long n = nums.length;
        long expected = n * (n + 1) / 2;
        long actual = 0;
        for (int v : nums) {
            actual += v;
        }
        return (int) (expected - actual);
    }

    static int missingXor(int[] nums) {
        int x = nums.length;
        for (int i = 0; i < nums.length; i++) {
            x ^= i ^ nums[i];
        }
        return x;
    }

    public static void main(String[] args) {
        int[] nums = {3, 0, 1};
        System.out.println(missing(nums));
        System.out.println(missingXor(new int[] {9, 6, 4, 2, 3, 5, 7, 0, 1}));
    }
}
```
```output
2
8
```
