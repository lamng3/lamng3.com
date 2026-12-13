---
layout: post
title: "Performance Optimization"
description: "Making correct code faster: measure where the time goes, change one thing at a time, and credit each speedup to the change that caused it."
permalink: /blog/performance/
last_updated: 2026-12-13
author: Lam Nguyen
toc:
  sidebar: right
---

Making correct code faster. The rule on this page: measure where the time goes, change one thing at a time, and credit each speedup to the change that actually caused it. A faster submission after two changes says nothing about which one helped.

<details markdown="1">
<summary>C++ template used by every implementation on this page</summary>

Each implementation below starts after this header.

```cpp
#include <bits/stdc++.h>
using namespace std;

using ll = long long;
using i64 = int64_t;
using u64 = uint64_t;
using i128 = __int128;
using u128 = unsigned __int128;

using vi = vector<int>;
using vii = vector<vector<int>>;
using pii = pair<int, int>;

#define REP(i, n) for (int i = 0; i < (n); i++)
#define FOR(i, a, b) for (int i = (a); i <= (b); i++)
#define FORD(i, a, b) for (int i = (a); i >= (b); i--)
#define RFOR(i, n) for (int i = (n) - 1; i >= 0; i--)

#define all(x) (x).begin(), (x).end()
#define sz(x) (int)((x).size())

#define fi first
#define se second
#define pb push_back

const int INF = 1e9+7;
const int MOD = 1e9+7;

mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
```

</details>

## Lambdas as Callbacks {#lambda-callbacks}

In his CppCon 2017 talk [When a Microsecond Is an Eternity: High Performance Trading Systems in C++](https://www.youtube.com/watch?v=NH1Tta7purM), Carl Cook has a slide called "Lambda functions are fast and convenient" with one rule on it: _if you know at compile time which function is to be executed, then prefer lambdas._

```cpp
template <typename T>
void SendMessage(T&& lambda) {
    Msg msg = PrepareMessage();
    lambda(msg);
    send(msg);
}

SendMessage([&](auto& msg) {
    msg.instrument = x;
    msg.price = z;
});
```

`SendMessage` owns the fixed steps, preparing and sending. The caller fills in the step in the middle. The question is what that flexibility costs.

### Why a lambda is free

Every lambda expression has its own unnamed type. Passed as `T&&`, it makes the compiler build a separate copy of `SendMessage` for that one type, and inside that copy `lambda(msg)` can only mean one function. So the compiler can inline it, and the result is the same code as writing the body there by hand.

The other two ways to pass behavior give every callable of a signature the _same_ type:

- A **function pointer** `void (*f)(Msg&)` is an address. `f(msg)` jumps to wherever it points, which may only be known at runtime.
- A **`std::function<void(Msg&)>`** hides the callable behind type erasure. The call goes through an indirection, and a large capture may live on the heap.

When the target is a constant in the same file, the compiler can sometimes see through both. The template with a lambda guarantees it.

Inlining saves more than the call. Once the body is inline, the compiler optimizes it together with the loop around it. Summing $$f(x) = 3x + 1$$ over $$2^{20}$$ ints, with the pointer and the `std::function` chosen at runtime so the compiler can't see their target:

| Callback          | ns per element |
| ----------------- | -------------- |
| template + lambda | 0.074          |
| `std::function`   | 0.890          |
| function pointer  | 0.866          |

That is a factor of about $$12$$, and most of it is not the call. The lambda loop is vectorized: it uses SIMD instructions (`movi.4s`), four ints per register. The other two loops make an indirect call (`blr`) for every element, and a loop with an opaque call in it cannot be vectorized.

### A smaller version: LeetCode 359

[LeetCode 359 — Logger Rate Limiter](https://leetcode.com/problems/logger-rate-limiter/) streams messages with non-decreasing timestamps, at most $$10^4$$ calls. A message is printed only if the same message was not printed in the last $$10$$ seconds. The same shape fits: a generic `processEvent` decides whether an event goes through, and the caller says what happens when it does.

```cpp
// if you know at compile time which function is to be executed, then prefer lambdas
template <typename Callback>
bool processEvent(int ts, int next_ts, Callback&& onAccept) {
    if (ts < next_ts) return false;
    onAccept(ts);
    return true;
}

class Logger {
private:
    unordered_map<string, int> ntime;

public:
    Logger() {}

    bool shouldPrintMessage(int ts, string msg) {
        int& next_ts = ntime[msg];
        return processEvent(ts, next_ts, [&](int ts) {
            next_ts = ts + 10;
        });
    }
};
```

`ntime[msg]` returns a reference to the message's slot and inserts $$0$$ if the message is new. Timestamps are at least $$0$$, so $$0$$ already means "never printed", with no special case. The lambda captures that reference and writes the next allowed time through it, so the map is searched once per call.

### Where the time goes

Changing `map` to `unordered_map` took this from 17 ms to 15 ms on LeetCode. Two things are in play, the lambda and the map, so measure each. Below: $$10^4$$ calls over $$1000$$ distinct messages of length $$1$$ to $$30$$, median of $$15$$ runs, Apple clang 15 at `-O2` on an M2 Pro.

| Version                                        | ns per call |
| ---------------------------------------------- | ----------- |
| `map`, lambda                                  | 105         |
| `unordered_map`, lambda                        | 45          |
| `unordered_map`, body written inline           | 43          |
| `unordered_map`, `std::function` or fn pointer | 44–49       |
| `unordered_map`, `find` then `[]`              | 52          |
| `unordered_map`, `const string&`               | 33          |

- **The map is the speedup.** `map` is a red-black tree. A lookup walks about $$\log_2 1000 \approx 10$$ nodes, and each step is a string comparison and a jump to another node in memory. `unordered_map` hashes the string once and looks in one bucket. That is $$2.3\times$$ per call, and with $$10^6$$ calls over $$10^4$$ messages it grows to $$159$$ against $$50$$ ns, as the tree gets deeper and stops fitting in cache.
- **The lambda is free, and that's all.** Lambda, inline body, `std::function` and function pointer all cost the same, within noise. The lookup costs about $$45$$ ns and the call about $$1$$, so how the call is made doesn't show. Here the lambda buys structure at no cost, not speed.
- **The next cost is the copy.** `string msg` copies the message on every call, and `const string&` saves about $$12$$ ns. LeetCode's signature takes the string by value. Changing it is worth trying, as long as the judge's code still compiles against it.
- **One lookup, not two.** `find` and then `ntime[msg] = ...` hashes the string twice. The reference from `ntime[msg]` hashes it once.

The whole run of $$10^4$$ calls takes about $$1$$ ms with `map` and $$0.45$$ ms with `unordered_map` here. Most of LeetCode's 15 ms is the judge, not the logger, and the same code can come back a few ms apart on two submissions. So the 2 ms points the right way, and the measurement says which change earned it.

### The takeaway

- When the function is known at compile time, pass it as a template parameter and hand it a lambda. It costs nothing, and inlining lets the compiler optimize the body together with its loop.
- Before tuning how a function is called, find what dominates the call. In this logger the hash lookup does, so the data structure decides the speed.
- An order to check things in: the data structure (`map` to `unordered_map`), then copies (by value to `const&`), then repeated work (two lookups to one), and only then call overhead.

## Bitsets {#bitset}

A table of yes-or-no answers needs one bit per entry, but an `int` spends 32 bits on it and a `bool` spends 8. A **bitset** packs 64 answers into each 64-bit word, so $$10^7$$ entries take 1.25 MB instead of 40 MB. The memory saving is easy to see. The speedup is the more useful part: a table that small fits in the CPU's cache, and a lookup that hits the cache is far cheaper than one that has to go out to main memory.

### The problem

[LeetCode 4141 — Longest Subsequence With Prime Differences II](https://leetcode.com/problems/longest-subsequence-with-prime-differences-ii/): a subsequence of `nums` is good if every two adjacent elements in it differ by a prime. Return the length of the longest good subsequence. There are up to $$1000$$ numbers, each up to $$10^7$$. For `[1, 4, 6, 10]` the answer is $$3$$, from `[1, 4, 6]`, whose differences are $$3$$ and $$2$$.

### The DP needs a prime table

Let $$dp[i]$$ be the length of the longest good subsequence that ends at index $$i$$. It is $$1$$ for `nums[i]` alone, or one more than a good subsequence ending at an earlier $$j$$ whose value differs from `nums[i]` by a prime:

$$
dp[i] = \max\Big(1,\ \max_{\substack{j < i \\ |nums_i - nums_j| \text{ prime}}} dp[j] + 1\Big).
$$

With $$n = 1000$$ that is about $$5 \times 10^5$$ pairs, and each pair asks one question: is this difference prime? The differences go up to $$10^7$$, so run the sieve of Eratosthenes up to $$10^7$$ once. After that, each question is a single lookup in the table.

### Why an `int` table is slow

The first instinct is `int isprime[MAX_N + 2]`. It is correct, and it timed out. The arithmetic is the same with a bitset; only the size of the table changes.

- **The lookups jump around.** The difference of two numbers up to $$10^7$$ can be anything up to $$10^7$$, so one lookup and the next land in unrelated parts of the table.
- **The CPU keeps recently used memory in caches.** On the M2 Pro measured below, each performance core has 128 KB of L1 data cache, and the performance cores share 16 MB of L2. A lookup that hits the cache takes a few nanoseconds. One that misses goes to main memory and takes on the order of a hundred.
- **40 MB doesn't fit.** An `int` table for $$10^7$$ entries is 40 MB, more than the cache can hold, so most lookups miss. A bitset is 1.25 MB, and it stays in cache.

### How a bitset stores it

Entry $$i$$ lives in word $$\lfloor i / 64 \rfloor$$, at bit $$i \bmod 64$$. Reading it is a shift and a mask, and clearing it is an AND with a mask that has a single zero:

```cpp
bool test(const uint64_t* w, int i) { return (w[i >> 6] >> (i & 63)) & 1; }
void reset(uint64_t* w, int i) { w[i >> 6] &= ~(1ULL << (i & 63)); }
```

`std::bitset<N>` does exactly this for you. `N` must be known at compile time. `set()` and `reset()` fill whole words at once, `[]` reads or writes one bit, and `count()` counts the ones. When the size is only known at runtime, `vector<bool>` packs bits the same way.

Bitsets have a second trick that this problem doesn't need: `&`, `|`, `^`, and the shifts work on 64 entries per instruction. That is how `reach |= reach << x` adds $$x$$ to every reachable subset sum at once.

<details markdown="1">
<summary>C++ implementation</summary>

```cpp
const int MAX_N = 1e7;

bitset<MAX_N+2> isprime;
bool init = []() {
    isprime.set();
    isprime[0] = isprime[1] = 0;
    for (int p = 2; p * p <= MAX_N; p++) {
        if (isprime[p]) {
            for (int pp = p * p; pp <= MAX_N; pp += p) {
                isprime[pp] = 0;
            }
        }
    }
    return true;
}();

class Solution {
public:
    int longestGoodSubsequence(vi& nums) {
        int n = sz(nums);
        int ans = 0;

        vi dp(n, 1);
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < i; j++) {
                if (isprime[abs(nums[i] - nums[j])]) {
                    dp[i] = max(dp[i], dp[j]+1);
                }
            }
            ans = max(ans, dp[i]);
        }

        return ans;
    }
};
```

</details>

`bool init = []() { ... }();` runs the sieve once, when the program starts. On LeetCode all the test cases run in one program, so the sieve is paid once and only the lookups repeat.

### Where the time goes

Measured on an M2 Pro with Apple clang 15 at `-O2`: the sieve up to $$10^7$$ once, then $$200$$ tests at the limit ($$n = 1000$$, values up to $$10^7$$), median of $$9$$ rounds.

| Table    | Memory  | Sieve, once | DP, per test |
| -------- | ------- | ----------- | ------------ |
| `int`    | 40 MB   | 25 ms       | 1.24 ms      |
| `bool`   | 10 MB   | 8 ms        | 0.63 ms      |
| `bitset` | 1.25 MB | 35 ms       | 0.65 ms      |

- **The bitset makes every test about twice as fast as the `int` table**: 0.65 ms against 1.24 ms, with the same answers.
- **`bool` is as fast here** because 10 MB still fits in this chip's large 16 MB L2. On a CPU with less cache, 10 MB may not fit, and the bitset's 1.25 MB still will.
- **The bitset's sieve is not the fastest.** Writing one bit means reading its word, changing the bit, and writing the word back. But the sieve runs once, and the lookups run in every test, so the lookups decide the time.

### The takeaway

- A table of yes-or-no answers needs one bit per entry. `std::bitset` (fixed size) and `vector<bool>` (runtime size) store 64 per word, which is 32 times less memory than `int` and 8 times less than `bool`.
- Random lookups are only as fast as the cache they hit. Shrinking the table until it fits in cache is often the cheapest speedup available.
- Time the part that repeats. Here that is the lookups, not the sieve.

## Practice {#practice}

**Lambdas as Callbacks**

- [LeetCode 359 — Logger Rate Limiter](https://leetcode.com/problems/logger-rate-limiter/)

**Bitsets**

- [LeetCode 4141 — Longest Subsequence With Prime Differences II](https://leetcode.com/problems/longest-subsequence-with-prime-differences-ii/) (the problem above)
- [LeetCode 204 — Count Primes](https://leetcode.com/problems/count-primes/) (the sieve by itself)
- [LeetCode 416 — Partition Equal Subset Sum](https://leetcode.com/problems/partition-equal-subset-sum/) (the other trick: `reach |= reach << x`)

## Further reading {#further-reading}

**Lambdas as Callbacks**

- Carl Cook, [When a Microsecond Is an Eternity: High Performance Trading Systems in C++](https://www.youtube.com/watch?v=NH1Tta7purM), CppCon 2017. The slide this section starts from.

**Bitsets**

- cppreference: [`std::bitset`](https://en.cppreference.com/w/cpp/utility/bitset) and [`std::vector<bool>`](https://en.cppreference.com/w/cpp/container/vector_bool).
- [CP-Algorithms — Sieve of Eratosthenes](https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html): its section on memory and speed compares bits with bytes, and its segmented sieve keeps the working set small enough for the cache.
- Ulrich Drepper, [What every programmer should know about memory, Part 1](https://lwn.net/Articles/250967/), LWN, 2007: why the cache decides how fast memory is.
