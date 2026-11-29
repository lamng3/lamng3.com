---
layout: post
title: "Range Queries"
description: "Answering questions about a range of an array while the array changes. A segment tree stores a summary per node, lazy propagation updates a whole range with one tag, a walk descends the tree to find a position, a Fenwick tree does prefix sums in less code once the values are compressed to ranks, a difference array counts interval coverage in one pass, and two Fenwick trees answer sums whose weights depend on the query."
permalink: /blog/range-queries/
last_updated: 2026-11-29
author: Lam Nguyen
toc:
  sidebar: right
---

Answering questions about a range of an array while the array changes. A segment tree stores a summary per node, [lazy propagation](#lazy-segment-tree) updates a whole range with one tag, a walk descends the tree to find a position, a Fenwick tree does prefix sums in less code once the values are compressed to ranks, a difference array counts interval coverage in one pass, and [two Fenwick trees](#two-fenwick-trees) answer sums whose weights depend on the query.

<details markdown="1">
<summary>C++ template used by every implementation on this page</summary>

Each implementation below starts after this header. A snippet that needs a different modulus defines its own `MOD` in place of this one.

```cpp
#include <bits/stdc++.h>
using namespace std;

using ll = long long;
using ull = unsigned long long;
using u32 = uint32_t;
using u64 = uint64_t;
using i64 = int64_t;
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

## Segment Tree {#segment-tree}

The segment tree is usually introduced as an array of size `4 * n` with `2*v+1` / `2*v+2` index arithmetic. A more useful view is a **tree of nodes**, where each node owns an interval and stores a small _summary_ of it. Everything else — storing richer data per node, or spanning a billion indices — is a variation on what a node holds and when it is created.

### The core idea: a node is a summary of its range

A segment tree over an array is a binary tree. The root covers the whole range $$[0, n)$$; each internal node splits its range in half and hands each half to a child; leaves cover a single index. A node stores whatever summary of its range you need — a sum, a min, a max — computed from its two children by a **merge** function.

Two operations, both $$O(\log n)$$:

- **Query** a range: walk down from the root, stopping at nodes whose range is fully inside the query, and merge their summaries.
- **Update** a position: change the leaf, then re-merge on the way back up so every ancestor's summary stays correct.

The whole design reduces to answering one question: **what does a node store, and how do two children merge into their parent?** Get that right and the tree writes itself.

### When a node stores more than a number

The merge function doesn't have to combine numbers. It can combine _structured_ summaries, which is where segment trees become more powerful.

Take [LeetCode 2213 — Longest Substring of One Repeating Character](https://leetcode.com/problems/longest-substring-of-one-repeating-character/). You have a string, you repeatedly overwrite one character, and after each update you must report the length of the longest run of a single repeated character. The runs can straddle any boundary, so a plain "max over a range" node isn't enough — merging two halves might _create_ a longer run across the seam.

The fix is to store three things per node, over its range:

- `mx` — the longest repeating run fully inside this range,
- `pref` — the length of the run starting at the left end,
- `suff` — the length of the run ending at the right end.

Now the merge is local and exact. The parent's best run is the better of its two children's best runs, _or_ — if the character at the seam matches — the left child's suffix joined to the right child's prefix. The prefix and suffix extend across the seam only when a child is entirely one repeated character:

<details markdown="1">
<summary>C++ implementation</summary>

```cpp
class SegmentTree {
private:
    struct Node {
        int pref = 1, suff = 1, mx = 1;
    };

    vector<Node> st;
    string S;
    int N;

public:
    SegmentTree(const string& s) : S(s), N(s.size()) {
        st.resize(4 * N);
        build(0, 0, N-1);
    }
    void combine(int v, int tl, int tr) {
        st[v].mx = max(st[v*2+1].mx, st[v*2+2].mx);
        st[v].pref = st[v*2+1].pref;
        st[v].suff = st[v*2+2].suff;
        int tm = tl + (tr - tl) / 2;
        if (S[tm] == S[tm+1]) {
            st[v].mx = max(st[v].mx, st[v*2+1].suff + st[v*2+2].pref);
            if (st[v*2+1].pref == tm - tl + 1) st[v].pref = st[v*2+1].pref + st[v*2+2].pref;
            if (st[v*2+2].suff == tr - tm) st[v].suff = st[v*2+2].suff + st[v*2+1].suff;
        }
    }
    void build(int v, int tl, int tr) {
        if (tl == tr) return;
        int tm = tl + (tr - tl) / 2;
        build(v*2+1, tl, tm);
        build(v*2+2, tm+1, tr);
        combine(v, tl, tr);
    }
    void update(int v, int tl, int tr, int i, char c) {
        if (tl == tr) {
            S[i] = c;
            return;
        }
        int tm = tl + (tr - tl) / 2;
        if (i <= tm) update(v*2+1, tl, tm, i, c);
        else update(v*2+2, tm+1, tr, i, c);
        combine(v, tl, tr);
    }
    int find_max() {
        return st[0].mx;
    }
};

class Solution {
public:
    vi longestRepeating(string s, string qc, vi& qid) {
        SegmentTree segtree(s);
        vi ans(qid.size());
        REP(i, qid.size()) {
            segtree.update(0, 0, s.size()-1, qid[i], qc[i]);
            ans[i] = segtree.find_max();
        }
        return ans;
    }
};
```

</details>

Notice we never even query a range here — the answer is always the root's `mx`, the whole-string summary. The segment tree is doing exactly one job: keeping that summary correct in $$O(\log n)$$ per update instead of rescanning the string in $$O(n)$$. This "store a small structured summary and merge it" pattern is the reusable idea; the same shape solves maximum-subarray-sum queries, counting bracket matches, and longest-alternating-run problems.

### When the range is a billion wide

The other axis you can push is the _range_. So far the tree has a leaf per index, which is fine for $$n = 10^5$$ but hopeless when indices run up to $$10^9$$ — allocating $$4 \times 10^9$$ nodes is out of the question.

Most of that range is empty, though. If you only ever touch a few thousand positions, you only need the handful of nodes on the paths to them. That's the **dynamic** (a.k.a. **sparse**) segment tree: don't pre-build anything; create a child node only the first time you descend into it.

Instead of `2*v+1` index arithmetic, each node stores explicit `left` and `right` child pointers (indices into a pool), initialized to `-1` for "doesn't exist yet." When a traversal needs a child that isn't there, we allocate it on the spot. The tree conceptually spans $$[0, 10^9]$$ but only ever materializes $$O(q \log C)$$ nodes for $$q$$ operations over a coordinate range of size $$C$$.

[LeetCode 732 — My Calendar III](https://leetcode.com/problems/my-calendar-iii/) is the perfect showcase. You book half-open intervals `[start, end)` one at a time, and after each booking you report the maximum number of events that overlap at any single point (the "$$k$$-booking"). Model each booking as **+1 over the range** `[start, end-1]`, and the answer is the **global maximum** over the whole line. That's a range-add / range-max structure — which needs [lazy propagation](#lazy-segment-tree) — over a range far too wide to build eagerly. Dynamic segment tree it is.

<details markdown="1">
<summary>C++ implementation</summary>

```cpp
const int MAX_N = 1e9+7;

struct SparseST {
    struct Node {
        int mx = 0, lazy = 0, left = -1, right = -1;
    };

    int N;
    vector<Node> tree;

    SparseST() {
        N = MAX_N;
        tree.pb(Node());
    }

    void apply(int v, int tl, int tr, int val) {
        tree[v].mx += val;
        tree[v].lazy += val;
    }

    void push(int v, int tl, int tr) {
        if (tree[v].left == -1) {
            tree[v].left = tree.size();
            tree.pb(Node());
        }
        if (tree[v].right == -1) {
            tree[v].right = tree.size();
            tree.pb(Node());
        }
        if (tree[v].lazy == 0) return;
        int tm = tl + (tr - tl) / 2;
        apply(tree[v].left, tl, tm, tree[v].lazy);
        apply(tree[v].right, tm+1, tr, tree[v].lazy);
        tree[v].lazy = 0;
    }

    void update(int v, int tl, int tr, int ql, int qr, int val) {
        if (ql > qr) return;
        if (ql == tl && tr == qr) {
            apply(v, tl, tr, val);
            return;
        }
        push(v, tl, tr);
        int tm = tl + (tr - tl) / 2;
        update(tree[v].left, tl, tm, ql, min(qr, tm), val);
        update(tree[v].right, tm+1, tr, max(ql, tm+1), qr, val);
        tree[v].mx = max(tree[tree[v].left].mx, tree[tree[v].right].mx);
    }

    int query(int v, int tl, int tr, int ql, int qr) {
        if (ql > qr) return 0;
        if (ql == tl && tr == qr) return tree[v].mx;
        push(v, tl, tr);
        int tm = tl + (tr - tl) / 2;
        int left = query(tree[v].left, tl, tm, ql, min(qr, tm));
        int right = query(tree[v].right, tm+1, tr, max(ql, tm+1), qr);
        return max(left, right);
    }

    void update(int ql, int qr, int val) {
        update(0, 0, N, ql, qr, val);
    }

    int query(int ql, int qr) {
        return query(0, 0, N, ql, qr);
    }

    int max_booking() {
        return tree[0].mx;
    }
};

class MyCalendarThree {
private:
    SparseST* segtree;

public:
    MyCalendarThree() {
        segtree = new SparseST();
    }

    int book(int startTime, int endTime) {
        segtree->update(startTime, endTime-1, 1);
        return segtree->max_booking();
    }
};

/**
 * Your MyCalendarThree object will be instantiated and called as such:
 * MyCalendarThree* obj = new MyCalendarThree();
 * int param_1 = obj->book(startTime,endTime);
 */
```

</details>

Two details make this work:

- **Lazy creation in `push`.** Before we descend, we make sure both children exist, allocating them if their pointer is still `-1`. Nodes come into being exactly when a traversal first needs them, and never sooner.
- **Lazy propagation** carries a pending range-add. When an update covers a node's whole range, we stamp the value into the node's `mx` and stash it in `lazy` rather than recursing to every leaf; `push` later flushes it down one level at a time. This is what keeps range-add at $$O(\log C)$$ instead of $$O(\text{range width})$$.

The answer to each `book` is just `tree[0].mx` — the root summary again, exactly like the previous problem. Same tree, same $$O(\log)$$ merge discipline; only _what a node stores_ and _when it exists_ changed.

> Heads up: `tm = tl + (tr - tl) / 2` (not `(tl + tr) / 2`) matters here — with `tr` near $$10^9$$, the naive midpoint overflows `int`. The half-open vs. closed interval bookkeeping is also where most bugs live; keep your convention consistent across `update`, `query`, and `push`.

### Coordinate compression: the usual alternative

Before reaching for a dynamic segment tree, it's worth knowing the common shortcut. If you can see all the queries up front (an _offline_ setting), you can **coordinate-compress**: collect every endpoint that ever appears, sort and dedupe them, and map the few thousand distinct coordinates down to a small dense range. Then an ordinary array-backed segment tree over that compressed range does the job.

The dynamic segment tree earns its keep when you _can't_ see everything in advance — an **online** problem like My Calendar III, where each answer must be produced before the next booking arrives — or when you want persistence (each update forking a new version by copying only the $$O(\log C)$$ nodes on its path, which is exactly how a persistent segment tree is built).

### Takeaways

- A segment tree is a tree of nodes; each node is a **summary** of its range, built by a **merge** of its children.
- To solve a new problem, decide **what a node stores** and **how children merge** — often that's the entire solution (the longest-repeating-run node).
- When the index space is huge, go **dynamic/sparse**: replace index arithmetic with child pointers and create nodes lazily, so you pay only for the paths you actually touch.
- **Lazy propagation** lets a range update stay $$O(\log n)$$. The array version, and why the tag has to be pushed before you descend, is [Lazy Propagation](#lazy-segment-tree). Coordinate compression is the offline alternative when you can see all queries ahead of time.

## Lazy Propagation {#lazy-segment-tree}

A point update walks one root-to-leaf path and fixes $$O(\log n)$$ summaries on the way back up. A range update of $$[q_l, q_r]$$ can cover millions of leaves. The first instinct is to visit each of them. At $$n = 10^5$$ and $$10^5$$ such updates, that is the whole array, over and over.

You also do not always need a tree. If every update is a range add and every query is a point, a difference array does it. If every update happens before every query, do the updates into the difference array and build one prefix sum. Lazy propagation is the tool for the remaining case: range updates and range queries **interleaved**, each answered before the next one arrives. [CSES — Range Updates and Sums](https://cses.fi/problemset/task/1735) is that case. [USACO Guide's range-update chapter](https://usaco.guide/plat/RURQ) is the longer treatment, and the code below is the add-and-sum core of it.

### A node can absorb an update that covers it

Recall the [segment tree](#segment-tree): node $$v$$ owns $$[t_l, t_r]$$ and stores a summary of it. Here the summary is the sum, in `st[v]`.

Suppose the update adds $$x$$ to every index of $$[t_l, t_r]$$, the node's whole range. The new sum is the old sum plus $$x \cdot (t_r - t_l + 1)$$. That number is knowable **without looking at a single child**. Write it into `st[v]` and stop. The children are now stale, and that is allowed, as long as nobody reads them before they are told.

The note you leave for them is the tag, `lazy[v] = x`. Its meaning is specific:

> `st[v]` already includes this add. The children do not. Before anyone descends into a child, hand them the tag.

`lazy[v] == 0` means there is nothing to hand down. Tags add: a second full-cover update of $$+y$$ does `st[v] += y * length` and `lazy[v] += y`. You still do not touch the children.

### Push is the only way a child learns

`push(v)` runs when an update or a query needs to look inside $$v$$, because the operation covers only part of $$[t_l, t_r]$$.

For each child, add `lazy[v]` into the child's tag, and add `lazy[v]` times the child's length into the child's sum. Then clear `lazy[v]`. The child's sum is correct for everything pushed so far. Its own children may still be stale, and they will hear about it the next time someone pushes the child.

The length is the part people drop. The tag means "add $$x$$ to **each** index." A node that stores a sum must scale by how many indexes it owns. A node that stores a minimum or a maximum adds $$x$$ once: the min of a range shifts by $$x$$, it does not scale. The tag is the same. The summary decides what `apply` does to `st`.

Both `update` and `query` push before they split. Skipping it in `query` is the bug that survives samples. The tag is sitting on an ancestor, the query reads a child that never received it, and the child still holds the old sum.

### One array, two updates, one query

Take `a = [0, 0, 0, 0]` on indexes $$0..3$$. The root owns $$[0, 3]$$, its children own $$[0, 1]$$ and $$[2, 3]$$, and the four leaves own one index each. Every `st` and `lazy` starts at $$0$$.

**Add $$3$$ on $$[0, 3]$$.** The root owns the whole update. `st[root] = 3 \cdot 4 = 12`, `lazy[root] = 3`. The children still store $$0$$. The real array is $$[3, 3, 3, 3]$$, and only the root knows it.

**Add $$5$$ on $$[0, 1]$$.** The root does not own this update, so it pushes before splitting. Each child has length $$2$$, so each child's sum becomes $$3 \cdot 2 = 6$$ and each child's tag becomes $$3$$. The root's tag clears. Its sum is still $$12$$, now equal to $$6 + 6$$.

The left child owns $$[0, 1]$$ completely, so it absorbs $$+5$$ itself: sum $$6 + 5 \cdot 2 = 16$$, tag $$3 + 5 = 8$$. The right child stays at sum $$6$$, tag $$3$$. The root recomputes $$16 + 6 = 22$$. The real array is $$[8, 8, 3, 3]$$.

**Query the sum of $$[1, 2]$$.** The root's tag is already $$0$$. The left child owns $$[0, 1]$$, which is only partly inside the query, so push it. Its two leaves each receive $$+8$$ and become $$8$$ and $$8$$; the left tag clears. The query takes leaf $$1$$, which is $$8$$. The right child is partly inside too; after its push, leaf $$2$$ is $$3$$. The answer is $$8 + 3 = 11$$.

Nothing in the algorithm is more complicated than this picture. Larger trees are the same three moves: absorb when the node is covered, push when you have to look inside, recompute the parent from the children on the way back.

### Range assign is a second tag, and it wins

Adding $$x$$ composes with itself by addition. Assigning every index in a range to a value $$s$$ does not. An assignment forgets the old values, so it also forgets any add that was waiting on those values.

Keep two tags. The composition rules are short:

- An add arrives while a set is pending. The indexes are already going to become the set value, so fold the add into it (`set += add`) and do not keep a separate add.
- A set arrives while an add is pending. The set replaces the values, so write the set and clear the add.

[CSES — Range Updates and Sums](https://cses.fi/problemset/task/1735) is exactly these two tags plus a range sum. The [USACO Guide chapter](https://usaco.guide/plat/RURQ) implements both. The code here is only the add, which is the one to have in your hands before the set tag is worth the extra state.

The dynamic tree in [My Calendar III](#segment-tree) is this push, with one change: children are pointers allocated the first time `push` needs them, because the index space is $$10^9$$. The tag means the same thing there. It is applied to a maximum instead of a sum, so `apply` adds $$x$$ and does not multiply by the length.

### Implementation

Range add, range sum, inclusive bounds, $$0$$-indexed. `st` and `lazy` are 64-bit because a sum of $$10^5$$ updates of size $$10^9$$ does not fit in 32 bits. `push` refuses to run on a leaf: a leaf has no child to tell, and its `st` is already the value.

<details markdown="1">
<summary>C++ implementation</summary>

```cpp
struct LazySegmentTree {
    int N;
    vector<ll> st, lazy;

    LazySegmentTree(const vector<ll>& a) {
        N = sz(a);
        st.assign(4 * max(N, 1), 0);
        lazy.assign(4 * max(N, 1), 0);
        if (N) build(a, 0, 0, N - 1);
    }

    void build(const vector<ll>& a, int v, int tl, int tr) {
        if (tl == tr) { st[v] = a[tl]; return; }
        int tm = tl + (tr - tl) / 2;
        build(a, v * 2 + 1, tl, tm);
        build(a, v * 2 + 2, tm + 1, tr);
        st[v] = st[v * 2 + 1] + st[v * 2 + 2];
    }

    // st holds sums, so a pending add counts once per index of the child.
    void push(int v, int tl, int tm, int tr) {
        if (tl == tr || lazy[v] == 0) return;
        apply(v * 2 + 1, tl, tm, lazy[v]);
        apply(v * 2 + 2, tm + 1, tr, lazy[v]);
        lazy[v] = 0;
    }

    void apply(int v, int tl, int tr, ll add) {
        st[v] += add * (tr - tl + 1);
        lazy[v] += add;
    }

    void update(int v, int tl, int tr, int ql, int qr, ll add) {
        if (ql > qr) return;
        if (ql == tl && tr == qr) { apply(v, tl, tr, add); return; }
        int tm = tl + (tr - tl) / 2;
        push(v, tl, tm, tr);
        update(v * 2 + 1, tl, tm, ql, min(qr, tm), add);
        update(v * 2 + 2, tm + 1, tr, max(ql, tm + 1), qr, add);
        st[v] = st[v * 2 + 1] + st[v * 2 + 2];
    }

    ll query(int v, int tl, int tr, int ql, int qr) {
        if (ql > qr) return 0;
        if (ql == tl && tr == qr) return st[v];
        int tm = tl + (tr - tl) / 2;
        push(v, tl, tm, tr);
        return query(v * 2 + 1, tl, tm, ql, min(qr, tm))
             + query(v * 2 + 2, tm + 1, tr, max(ql, tm + 1), qr);
    }

    void update(int ql, int qr, ll add) { update(0, 0, N - 1, ql, qr, add); }
    ll query(int ql, int qr) { return query(0, 0, N - 1, ql, qr); }
};
```

</details>

The walk above is this struct on `{0, 0, 0, 0}`: `update(0, 3, 3)`, `update(0, 1, 5)`, `query(1, 2) == 11`. [`LazySegmentTree.py`](https://github.com/lamng3/competitive-programming-notebook/blob/main/python/data_structures/rurq/LazySegmentTree.py) is the same add-and-sum tree in Python.

### Complexity

- Build: $$O(n)$$.
- A range add or a range sum touches $$O(\log n)$$ nodes. Each node is either absorbed, pushed once, or recomputed from two children.
- Memory: two arrays of $$4n$$ integers.
- Over a coordinate range of size $$C$$ with only $$q$$ touched paths, the [dynamic tree](#segment-tree) stores $$O(q \log C)$$ nodes and the same bounds hold with $$n$$ replaced by $$C$$.

> **The pattern worth naming.** A lazy tag is a postponed `apply` on a whole node. The summary at that node is already updated, and `push` is the promise that a child will be updated before it is read. Get `apply` right for the summary you store — scale a sum, shift a min — and the rest of the tree is the ordinary segment tree.

## Segment Tree Walk {#segment-tree-walk}

The node view says what a segment tree stores. The next question is how to use it to _find_ something: the first position where a condition holds, in one descent instead of a binary search wrapped around range queries.

Range queries mixed with a stateful greedy are a recurring olympiad motif. A naive scan handles each operation in $$O(n)$$, and the reflexive fix — a binary search wrapped around a logarithmic range query — only reaches $$O(\log^2 n)$$. We can do better on both fronts. Pairing a **segment tree walk** (a single descent that locates a boundary in one pass) with an **amortized potential argument** brings one operation to $$O(\log n)$$ worst case and the other to $$O(\log n)$$ amortized.

Our example is [LeetCode 2286 — Booking Concert Tickets in Groups](https://leetcode.com/problems/booking-concert-tickets-in-groups/), an unusually instructive problem. If you think of segment trees as _nodes that hold summaries_, my earlier post [Segment Tree: One Node at a Time](#segment-tree) builds the mental model this one relies on.

### Formal problem statement

We are given a hall of $$n$$ rows and $$m$$ seats per row, rows indexed $$R \in [0, n-1]$$ and seats $$C \in [0, m-1]$$. Seats in a row fill strictly left to right, so the state of row $$i$$ is captured by a single number $$r_i \in [0, m]$$ — the count of **remaining (free) seats**:

- allocated prefix: $$[0,\; m - r_i - 1]$$,
- free suffix: $$[m - r_i,\; m - 1]$$.

We maintain the vector $$R = (r_0, r_1, \dots, r_{n-1})$$ under two online operations:

1. **`gather(k, maxRow)`** — find the minimum index $$i \in [0, \text{maxRow}]$$ with $$r_i \ge k$$. If it exists, seat the group together: return $$(i,\; m - r_i)$$ and set $$r_i \leftarrow r_i - k$$. Otherwise return $$\varnothing$$ with no state change.
2. **`scatter(k, maxRow)`** — if $$\sum_{i=0}^{\text{maxRow}} r_i \ge k$$, greedily fill rows from the smallest index upward until $$k$$ seats are placed, then return `true`; otherwise return `false` with no state change.

Up to $$5 \cdot 10^4$$ calls are made, with $$n \le 5 \cdot 10^4$$ and $$m, k \le 10^9$$.

### The monoid on the tree

Build a segment tree over the row domain $$[0, n-1]$$. Each segment $$[l, r]$$ stores a pair

$$\mathcal{N}_{[l,r]} = \bigl(S_{[l,r]},\; M_{[l,r]}\bigr), \qquad S_{[l,r]} = \sum_{i=l}^{r} r_i, \quad M_{[l,r]} = \max_{i=l}^{r} r_i.$$

The sum $$S$$ answers "are there enough seats in total?" for `scatter`, and the max $$M$$ answers "does any single row fit the whole group?" for `gather`. The two merge componentwise, forming a monoid on $$\mathcal{U} = \mathbb{Z}_{\ge 0} \times \mathbb{Z}_{\ge 0}$$:

$$(S_L, M_L) \oplus (S_R, M_R) = \bigl(S_L + S_R,\; \max(M_L, M_R)\bigr),$$

with identity $$e = (0, 0)$$. Associativity carries over from $$+$$ and $$\max$$, so $$(\mathcal{U}, \oplus)$$ is a monoid and the tree supports point updates and range queries in $$O(\log n)$$. Every change here touches a single row, so all updates are **point** updates — no lazy propagation is needed.

### `gather`: the segment tree walk

The obvious route to the smallest valid row is to binary search the answer $$i^{*}$$, testing each candidate prefix with a range-max query — $$O(\log n)$$ tests of $$O(\log n)$$ each, so $$O(\log^2 n)$$. We can fold that search directly _into_ the tree descent instead. The technique goes by several names: the **segment tree walk**, **descent**, or **binary search on the segment tree**.

The insight is that the max stored at each node already tells us which half could contain a feasible row, so no separate search is needed. Starting from the root, at a node $$v$$ over $$[tl, tr]$$ with midpoint $$tm = tl + \lfloor (tr - tl)/2 \rfloor$$:

1. **Prune.** If $$tl > \text{maxRow}$$ or $$M_{[tl,tr]} < k$$, no leaf in this subtree qualifies — return $$-1$$.
2. **Base.** If $$tl = tr$$, this leaf is the answer — return $$tl$$.
3. **Branch.** If the _left_ child has $$M \ge k$$, the smallest valid index lies there; recurse left. Otherwise recurse right.

The branch rule is what makes it correct: because we want the **minimum** index, we always prefer the left child whenever it contains any feasible row, and only fall through to the right when the left cannot help.

```
                    [0, n-1]        M ≥ k ?
                    /       \
        M_left ≥ k /         \  else
                [0, tm]     [tm+1, n-1]
                /   \
              ...   ...        →  descend to a single leaf
```

Each step drops one level, so the walk touches exactly one node per level: $$O(\log n)$$.

#### On the `maxRow` bound

One subtlety deserves care. The prune `tl > maxRow` rejects a subtree only when its _entire_ range starts past `maxRow`, so a node straddling the boundary is still entered, and the descent can slip into its right child and return a leaf index $$> \text{maxRow}$$. Here that never yields a wrong answer: the branch rule turns right only when the left child holds no row with $$r_i \ge k$$, so if a valid row $$\le \text{maxRow}$$ existed, the walk would have committed left before ever reaching the boundary. The mental model to keep: _the walk finds the global smallest row with $$r_i \ge k$$, and `maxRow` only gates the final answer_ — if the returned leaf exceeds it, treat that as failure. (For a stricter version, carry `maxRow` into the recursion and clamp the right-child call.)

### `scatter`: greedy consumption, amortized

`scatter` has a cheap feasibility gate and a greedy body.

**Feasibility.** Query $$S_{[0, \text{maxRow}]}$$. If it is $$< k$$, reject in $$O(\log n)$$ — no state touched.

**Greedy fill.** Otherwise seat the group from the lowest rows up. The danger is re-scanning rows that are already full ($$r_i = 0$$) on every call, which would be $$O(n)$$ per operation. The fix is a single **monotone pointer**

$$\text{head} = \min\{\, i \in [0, n-1] \mid r_i > 0 \,\}$$

that never moves backward. Each call resumes from `head`, consumes whole rows as it goes, and stops mid-row when the group is exhausted:

```cpp
while (k > 0) {
    ll rem = query_sum(head, head);   // free seats in row `head`
    if (rem == 0) { head++; continue; }
    ll take = min((ll)k, rem);
    update(head, take);               // r_head -= take
    k -= take;
    if (take == rem) head++;          // row saturated, advance
}
```

#### Why this is $$O(\log n)$$ amortized

Define the potential $$\Phi$$ as the number of non-empty rows,

$$\Phi = \sum_{i=0}^{n-1} [\, r_i > 0 \,], \qquad \Phi_0 = n, \qquad \Phi \ge 0.$$

Take one `scatter` that spreads across $$t$$ rows. Exactly $$t - 1$$ of them are drained to $$r_i = 0$$ — each saturated row advances `head` by one and drops $$\Phi$$ by one — while at most one row is left partially full. Because `head` never moves backward and is bounded above by $$n$$, the saturating steps summed over the _entire_ run of queries telescope:

$$\sum_{\text{all calls}} (t - 1) \;\le\; \Phi_0 \;=\; n.$$

Each saturating step costs one $$O(\log n)$$ point update, and each call independently pays $$O(\log n)$$ for its feasibility query plus its final partial update. Over $$Q$$ queries:

$$\mathcal{T}_{\text{total}} = O\!\Bigl(Q \log n + \textstyle\sum (t-1)\,\log n\Bigr) = O\bigl((Q + n)\log n\bigr),$$

so `scatter` runs in $$O(\log n)$$ **amortized**. The `head` pointer does exactly the work a potential function is meant to bill: an expensive multi-row call is paid for by the rows it retires for good.

### Complexity summary

| Resource     | Complexity               | Justification                                        |
| ------------ | ------------------------ | ---------------------------------------------------- |
| Construction | $$O(n)$$                 | linear build over $$4n$$ nodes                       |
| `gather`     | $$O(\log n)$$ worst case | one root-to-leaf walk                                |
| `scatter`    | $$O(\log n)$$ amortized  | $$O(\log n)$$ query + $$O(1)$$ amortized saturations |
| Space        | $$O(n)$$                 | $$4n$$ nodes, two aggregates each                    |

#### A 64-bit warning

The largest possible range sum is $$n \cdot m = 5\cdot10^4 \times 10^9 = 5 \cdot 10^{13}$$, far beyond $$2^{31} - 1$$. Every sum aggregate, feasibility total, and `take`/`rem` counter must therefore be 64-bit (`long long`). The per-row maximum never exceeds $$m \le 10^9$$, but storing the whole node in `long long` avoids overflow bugs entirely.

### Implementation

<details markdown="1">
<summary>C++ implementation</summary>

```cpp
class SegmentTree {
private:
    struct Node {
        ll sum = 0, mx = 0;
    };
    vector<Node> st;
    int N, M;

    void pull(int v) {
        st[v].sum = st[v*2+1].sum + st[v*2+2].sum;
        st[v].mx  = max(st[v*2+1].mx, st[v*2+2].mx);
    }
    void build(int v, int tl, int tr) {
        if (tl == tr) { st[v] = {M, M}; return; }
        int tm = tl + (tr - tl) / 2;
        build(v*2+1, tl, tm);
        build(v*2+2, tm+1, tr);
        pull(v);
    }

public:
    SegmentTree(int n, int m) : N(n), M(m) {
        st.resize(4*N);
        build(0, 0, N-1);
    }

    void update(int v, int tl, int tr, int idx, int x) {
        if (tl == tr) { st[v].sum -= x; st[v].mx -= x; return; }
        int tm = tl + (tr - tl) / 2;
        if (idx <= tm) update(v*2+1, tl, tm, idx, x);
        else           update(v*2+2, tm+1, tr, idx, x);
        pull(v);
    }

    ll query(int v, int tl, int tr, int ql, int qr) {
        if (ql > qr) return 0;
        if (ql <= tl && tr <= qr) return st[v].sum;
        int tm = tl + (tr - tl) / 2;
        return query(v*2+1, tl, tm, ql, min(tm, qr)) +
               query(v*2+2, tm+1, tr, max(tm+1, ql), qr);
    }

    // segment tree walk: smallest leaf with mx >= k, gated by maxRow
    int walk(int v, int tl, int tr, int k, int mxr) {
        if (st[v].mx < k || tl > mxr) return -1;
        if (tl == tr) return tl;
        int tm = tl + (tr - tl) / 2;
        if (st[v*2+1].mx >= k) return walk(v*2+1, tl, tm, k, mxr);
        return walk(v*2+2, tm+1, tr, k, mxr);
    }
};

class BookMyShow {
private:
    SegmentTree* segtree;
    int N, M, head;

public:
    BookMyShow(int n, int m) : N(n), M(m), head(0) {
        segtree = new SegmentTree(n, m);
    }

    vi gather(int k, int maxRow) {
        int r = segtree->walk(0, 0, N-1, k, maxRow);
        if (r == -1) return {};
        int c = M - (int)segtree->query(0, 0, N-1, r, r);
        segtree->update(0, 0, N-1, r, k);
        return {r, c};
    }

    bool scatter(int k, int maxRow) {
        ll rem = segtree->query(0, 0, N-1, 0, maxRow);
        if (rem < k) return false;
        while (k > 0) {
            ll remi = segtree->query(0, 0, N-1, head, head);
            if (remi == 0) { head++; continue; }
            ll take = min((ll)k, remi);
            segtree->update(0, 0, N-1, head, (int)take);
            k -= take;
            if (take == remi) head++;
        }
        return true;
    }
};

/**
 * Your BookMyShow object will be instantiated and called as such:
 * BookMyShow* obj = new BookMyShow(n, m);
 * vector<int> param_1 = obj->gather(k, maxRow);
 * bool param_2 = obj->scatter(k, maxRow);
 */
```

</details>

### Takeaways

- Model each row by its free-seat count $$r_i$$; the tree stores a $$(\text{sum}, \max)$$ monoid — sum gates `scatter`, max gates `gather`.
- A **segment tree walk** turns "smallest index whose max $$\ge k$$" from $$O(\log^2 n)$$ into a single $$O(\log n)$$ descent by branching on the child aggregates.
- A **monotone `head` pointer** plus a potential $$\Phi = \#\{r_i > 0\}$$ proves the greedy `scatter` is $$O(\log n)$$ amortized: each expensive multi-row call is paid for by the rows it retires forever.
- Sums reach $$5 \cdot 10^{13}$$ — use 64-bit integers throughout.

## Fenwick Tree with Coordinate Compression {#fenwick-tree}

Not every range query needs a full segment tree. When the question is a prefix count and values are only ever added, a Fenwick tree does the same job in a few lines, as long as its indices are small. That last condition is where coordinate compression comes in.

A Fenwick tree counts along indices $$1 \dots m$$, so to count how many earlier prefix sums fall in some range, you would index it by the prefix-sum _value_. But prefix sums can be up to $$10^{14}$$ or negative, so you cannot use them as array indices directly. **Coordinate compression** fixes this: replace each value by its **rank** in the sorted set of all values that ever appear, giving a dense $$1 \dots m$$ index the Fenwick tree can use.

The one subtlety that trips people up: the candidate set must include **every value you will insert _and_ every value you will query** — the query boundaries too, not just the points. Miss a boundary and its `lower_bound` lands between ranks, silently off by one.

### The problem

[LeetCode — Count Subarrays with Distant Sums](https://leetcode.com/problems/count-subarrays-with-distant-sums/): count subarrays whose sum is _far_ from `goal`, i.e. $$\vert \text{sum} - \text{goal}\vert \ge k$$. With prefix sums $$P$$, a subarray $$(L, R]$$ has sum $$P_R - P_L$$, so we want

$$
\vert P_R - P_L - \text{goal} \vert \ge k.
$$

Fix $$R$$ and count valid $$L < R$$. It is easier to count the **complement** (the "close" ones) and subtract: $$L$$ is close when

$$
P_R - \text{goal} - k < P_L < P_R - \text{goal} + k,
$$

so of the $$R$$ subarrays ending at $$R$$, subtract those whose $$P_L$$ lands in that open window. Sweep $$R$$ left to right, keeping every earlier $$P_L$$ in a Fenwick tree keyed by value, and range-query the window.

### Flatten the candidates

Every value the Fenwick tree touches must have a rank. Those are the points we insert (each $$P_i$$) **and** the two window edges we query for each $$R$$ ($$P_i - \text{goal} - k$$ and $$P_i - \text{goal} + k$$). Collect them all, sort, dedupe, and `lower_bound` gives each value its 1-based rank:

```cpp
vector<ll> A;
auto addCandidate = [&](ll x) {
    A.pb(x);                 // a prefix sum we may insert
    A.pb(x - goal - k);      // a window edge we may query
    A.pb(x - goal + k);
};
REP(i, n + 1) addCandidate(pref[i]);

sort(all(A));
A.erase(unique(all(A)), A.end());          // dense ranks 1..m
auto position = [&](ll x) {                 // value -> Fenwick index
    return lower_bound(all(A), x) - A.begin() + 1;
};
```

Because the edges are in `A`, `position(P_R - goal - k)` and `position(P_R - goal + k)` land on real ranks, and the open window is the rank range between them.

<details markdown="1">
<summary>C++ implementation</summary>

```cpp
class FenwickTree {
private:
    int n;
    vi ft;
public:
    FenwickTree(int n) : n(n) { ft.assign(n+1, 0); }
    void add(int i, int x) {
        for (; i <= n; i+=i&-i) ft[i] += x;
    }
    int query(int i) {
        if (i < 0) return 0;
        int res = 0;
        for (; i > 0; i-=i&-i) res += ft[i];
        return res;
    }
    int query(int L, int R) {
        if (L > R) return 0;
        return query(R) - query(L-1);
    }
};

class Solution {
public:
    ll distantSubarrays(vi& nums, int goal, int k) {
        // |A[R] - A[L] - goal| >= k
        // A[R] <= A[L] + goal - k
        // A[R] >= A[L] + goal + k
        int n = sz(nums);

        vector<ll> pref(n+1, 0);
        REP(i, n) pref[i+1] = pref[i] + nums[i];

        vector<ll> A;
        auto addCandidate = [&](ll x) {
            A.pb(x);
            A.pb(x - goal - k);
            A.pb(x - goal + k);
        };
        REP(i, n+1) addCandidate(pref[i]);

        // coordinate compress
        sort(all(A));
        A.erase(unique(all(A)), A.end());
        int m = sz(A);
        auto position = [&](ll x) {
            return lower_bound(all(A), x) - A.begin() + 1;
        };

        FenwickTree ft(m);
        ft.add(position(pref[0]), 1);

        ll ans = 0;

        FOR(R, 1, n) {
            // A[L] >= A[R] - goal + k
            int lo = position(pref[R] - goal - k);

            // A[L] <= A[R] - goal - k
            int hi = position(pref[R] - goal + k);

            ans += R;
            ans -= ft.query(lo+1, hi-1); // minus middle part

            ft.add(position(pref[R]), 1);
        }

        return ans;
    }
};
```

</details>

Each step is one range query and one point update, so the whole sweep is $$O(n \log n)$$.

### The takeaway

Whenever a Fenwick (or segment) tree needs to be keyed by a value that is large, sparse, or negative, compress: gather **all** values it will ever see — inserts and query bounds alike — into one sorted, deduped array, and use each value's rank as the index. The "and query bounds" half is the easy thing to forget.

## Difference Arrays and Inversion Counts {#difference-array}

Two cheap tools often show up together. A **difference array** answers "how many intervals cover position $$i$$?" for every $$i$$ in one pass. A **Fenwick tree over values** counts inversions, which is the exact number of adjacent swaps needed to sort. Neither is hard on its own. What makes this problem nice is seeing that it splits into those two questions and nothing more.

### The problem

[LeetCode 4099 — Minimum Operations to Sort With Locked Indices](https://leetcode.com/problems/minimum-operations-to-sort-with-locked-indices/): `nums` is a permutation of $$1 \dots n$$, and some indices are locked. One operation either swaps `nums[i]` and `nums[i+1]` when **both** $$i$$ and $$i+1$$ are unlocked, or permanently unlocks one index. At most $$k$$ unlocks are allowed. Return the fewest total operations that sort `nums`, or $$-1$$.

### The first instinct, and why it stalls

The obvious approach treats the locks as walls. They split the array into free segments, so you sort inside each segment and decide which walls to knock down. That leads to questions about which locks are worth spending an unlock on, and whether unlocking early saves swaps later. It looks like an optimization over subsets of locks.

The question that gets unstuck is simpler: **where does each element have to go?** Value $$v$$ at index $$i$$ belongs at index $$t = v - 1$$. Adjacent swaps move it one step at a time, so it has to cross every pair $$(j, j+1)$$ between $$i$$ and $$t$$, and each of those swaps needs both endpoints unlocked. So every index in

$$
I_i = [\min(i, t),\ \max(i, t)]
$$

has to be unlocked at some point. That is **necessary**, and it leaves no choice: the set of indices to unlock is the union $$U = \bigcup_i I_i$$, fixed by the permutation.

### The two costs separate

$$U$$ is also **sufficient**. Take a maximal run of covered indices. No element inside the run belongs outside it, because getting out would mean crossing an uncovered index, and that index would then be in its interval. So each run holds exactly the values it needs, and bubble sort inside the run only swaps unlocked pairs.

That gives two lower bounds, and both can be met at the same time:

- **Unlocks.** Every locked index in $$U$$ has to be unlocked. If there are more than $$k$$ of them, the answer is $$-1$$.
- **Swaps.** One adjacent swap fixes at most one inverted pair, so you need at least $$\operatorname{inv}(\text{nums})$$ swaps. Bubble sort uses exactly that many, and with $$U$$ unlocked it never touches a lock.

When you unlock doesn't matter, so do every unlock first:

$$
\text{answer} = \bigl|\{\, i \in U : \text{locked}[i] \,\}\bigr| + \operatorname{inv}(\text{nums}).
$$

What looked like one optimization over subsets of locks is really a coverage question plus an inversion count.

### Coverage with a difference array

To test $$i \in U$$, count the intervals that cover $$i$$. Adding $$+1$$ to a whole interval is a range update, but every update comes before any query, so there's no need for a [lazy segment tree](#lazy-segment-tree). Write the interval's endpoints into a difference array and take one prefix sum:

$$
D[l] \mathrel{+}= 1, \qquad D[r+1] \mathrel{-}= 1, \qquad \text{cover}(i) = \sum_{j \le i} D[j].
$$

Then $$i \in U$$ exactly when $$\text{cover}(i) > 0$$. That is $$O(n)$$ total, whatever the interval lengths. Fixed points ($$i = t$$) add no interval. They still get unlocked if some other element passes over them, and that is correct.

### Inversions with a Fenwick tree

Scan from right to left. Before inserting `nums[i]`, ask how many values already seen (all to its right) are smaller than it. Each one is an inversion with $$i$$ on the left. The values are already $$1 \dots n$$, so they can index the tree directly. The [compression step](#fenwick-tree) only matters when they can't.

$$
\operatorname{inv} = \sum_{i} \#\{\, j > i : \text{nums}[j] < \text{nums}[i] \,\} = \sum_i \texttt{query}(\text{nums}[i] - 1).
$$

That is $$O(n \log n)$$, which answers the problem's follow-up. With $$n \le 2000$$ the count is at most about $$2 \times 10^6$$, so `int` is enough.

<details markdown="1">
<summary>C++ implementation</summary>

```cpp
class FenwickTree {
private:
    int n;
    vi tree;
public:
    FenwickTree(int n) : n(n), tree(n+1, 0) {}
    void add(int i, int u) {
        for (; i <= n; i += i & -i) tree[i] += u;
    }
    int query(int i) {
        int r = 0;
        for (; i > 0; i -= i & -i) r += tree[i];
        return r;
    }
};

class Solution {
public:
    int minOperations(vi& nums, vi& locked, int k) {
        int n = sz(nums);

        // difference array
        vi diff(n+1, 0);
        REP(i, n) {
            int target = nums[i] - 1;
            if (i != target) {
                int l = min(i, target);
                int r = max(i, target);
                diff[l]++;
                diff[r+1]--;
            }
        }

        int active = 0;
        int unlock_ops = 0;
        REP(i, n) {
            active += diff[i];
            // active > 0 means at least 1 misplaced number must pass through i to swap
            // so i must be unlocked
            if (active > 0 && locked[i]) {
                unlock_ops++;
            }
        }

        if (unlock_ops > k) return -1;

        // number of swaps = inversions count
        int swap_ops = 0;
        FenwickTree ft(n);
        RFOR(i, n) {
            swap_ops += ft.query(nums[i]-1);
            ft.add(nums[i], 1);
        }

        return unlock_ops + swap_ops;
    }
};
```

</details>

Example 3 shows the $$-1$$ case. In `nums = [2,3,1]`, value 1 has to travel from index 2 to index 0, so $$U = \{0,1,2\}$$. Index 0 is locked and $$k = 0$$.

### The takeaway

When an operation moves things one step at a time, ask **which positions each item has to pass through**. That turns a search over choices into a fixed set, a union of intervals, which a difference array counts in one pass. Once the forced part is paid for, the rest is often a classic count. Here it is the number of inversions, the exact cost of sorting by adjacent swaps.

## Two Fenwick Trees for Weighted Sums {#two-fenwick-trees}

A Fenwick tree answers range sums over one fixed array. Some queries weight each element by its position _inside the query_, so the array you would want to sum is different for every query. The way out is a line of algebra: split the weight into a part that belongs to the index and a part that belongs to the query. The index part becomes a second array, the query part becomes a multiplier applied after the sum, and each array gets its own Fenwick tree.

### The problem

[LeetCode 4128 — Weighted Range Sum Queries](https://leetcode.com/problems/weighted-range-sum-queries/): write $$a_i$$ for `nums[i]`, $$0$$-indexed. Process queries in order. `[1, idx, val]` sets $$a_{\text{idx}} = \text{val}$$, and `[2, l, r]` asks for the weighted sum

$$
W(l, r) = \sum_{i=l}^{r} (i - l + 1)\, a_i = a_l + 2a_{l+1} + \dots + (r - l + 1)\, a_r.
$$

There are up to $$10^5$$ elements and $$10^5$$ queries, and every value is between $$1$$ and $$10^5$$. In the first example, `nums = [1,2,3,4,5]` and the query `[2,0,2]` asks for $$1 \cdot 1 + 2 \cdot 2 + 3 \cdot 3 = 14$$.

### The first instinct, and why it stalls

Without the weights this is [LeetCode 307](https://leetcode.com/problems/range-sum-query-mutable/). One Fenwick tree over `nums` answers each range sum in $$O(\log n)$$ and absorbs each point update in $$O(\log n)$$. So the instinct is to store the weighted values in the tree instead.

But which weights? The weight of $$a_i$$ is $$i - l + 1$$, and $$l$$ comes from the query. The same element $$a_2$$ has weight $$3$$ in the query $$(0, 2)$$ and weight $$2$$ in the query $$(1, 3)$$. No single weighted array serves every query. Keeping one tree per left endpoint means $$n$$ trees, and every update would touch all of them. Summing each query directly costs $$O(n)$$, which is $$10^{10}$$ steps in the worst case.

### What changes when the left end moves

The question that unblocks it: **how does the answer change when $$l$$ moves?** Compare $$W(l-1, r)$$ with $$W(l, r)$$. Every element of $$[l, r]$$ gains exactly one unit of weight, and $$a_{l-1}$$ joins with weight $$1$$. Writing $$S(l, r) = \sum_{i=l}^{r} a_i$$ for the plain sum,

$$
W(l - 1, r) = W(l, r) + S(l - 1, r).
$$

Moving the start by one step adds one plain sum. Push the same idea all the way. If the weights started counting at index $$0$$ instead of at $$l$$, element $$a_i$$ would weigh $$i + 1$$ instead of $$i - l + 1$$. The difference is exactly $$l$$, the same for every element in the range:

$$
(i - l + 1)\, a_i = (i + 1)\, a_i - l \cdot a_i.
$$

### Split the weight

Sum that identity over $$[l, r]$$:

$$
W(l, r) = \sum_{i=l}^{r} (i + 1)\, a_i \;-\; l \sum_{i=l}^{r} a_i.
$$

Neither sum mentions the query anymore, except through its endpoints. The first is a range sum of the array $$b_i = (i + 1)\, a_i$$, which is fixed up to point updates, just like $$a$$. The query's $$l$$ appears only outside, as a multiplier. So keep **two Fenwick trees**, one over $$a$$ and one over $$b$$, and answer each query with two range sums.

Check it on the last query of the first example, `[2,3,4]` on `nums = [1,2,6,4,5]`, so $$l = 3$$:

| $$i$$ | $$a_i$$ | $$(i+1)\, a_i$$ | $$(i - l + 1)\, a_i$$ |
| ----- | ------- | --------------- | --------------------- |
| 3     | 4       | 16              | 4                     |
| 4     | 5       | 25              | 10                    |
| sum   | 9       | 41              | 14                    |

The split gives $$41 - 3 \cdot 9 = 14$$, the same as summing the last column directly.

### Updates are deltas

A Fenwick tree adds, it does not assign. To set $$a_{\text{idx}} = \text{val}$$, keep a copy of the current array and add the change $$d = \text{val} - a_{\text{idx}}$$. The plain tree gets $$d$$ at position $$\text{idx}$$, and the weighted tree gets $$(\text{idx} + 1)\, d$$. Both trees must see the same change, or they drift apart and every later answer is wrong.

There is a small gift in the indexing. A Fenwick tree is $$1$$-indexed, so $$a_i$$ lives at position $$p = i + 1$$, and the weight $$i + 1$$ is just $$p$$. The weighted tree multiplies every addition by its own position. That is why one class with a `weighted` flag covers both trees: `add(i, u)` stores `i * u` when the flag is set.

<details markdown="1">
<summary>C++ implementation</summary>

```cpp
class FenwickTree {
private:
    int n;
    bool weighted;
    vi nums;
    vector<ll> ft;
public:
    FenwickTree(int n, vi nums, bool weighted = false) : n(n), weighted(weighted), nums(nums) {
        ft.assign(n+1, 0);
        REP(i, n) add(i+1, nums[i]);
    }
    void update(int i, int u) {           // set position i (1-indexed) to u
        add(i, u - nums[i-1]);
        nums[i-1] = u;
    }
    void add(int i, int u) {              // the weighted tree stores i * u
        ll coeff = weighted ? i : 1;
        for (; i <= n; i += i&-i) ft[i] += coeff * u;
    }
    ll sum(int i) {
        ll r = 0;
        for (; i > 0; i -= i&-i) r += ft[i];
        return r;
    }
    ll sum(int l, int r) { return sum(r) - sum(l-1); }
};

class Solution {
public:
    vector<ll> rangeWeightedSum(vi& nums, vii& queries) {
        // (i - l + 1) * nums[i] = (i + 1) * nums[i] - l * nums[i]
        int n = sz(nums);
        FenwickTree ft_normal(n, nums, false);   // nums[i]
        FenwickTree ft_weight(n, nums, true);    // (i + 1) * nums[i]

        vector<ll> ans;
        for (auto& q : queries) {
            int t = q[0];
            if (t == 1) {
                int i = q[1], val = q[2];
                ft_normal.update(i+1, val);
                ft_weight.update(i+1, val);
            }
            else if (t == 2) {
                int l = q[1], r = q[2];
                ll res = ft_weight.sum(l+1, r+1) - (ll)l * ft_normal.sum(l+1, r+1);
                ans.pb(res);
            }
        }
        return ans;
    }
};
```

</details>

Building the trees costs $$O(n \log n)$$, each query or update costs $$O(\log n)$$, and memory is $$O(n)$$. The largest answer comes from the whole array with every value at $$10^5$$: $$10^5 \cdot \frac{n(n+1)}{2} \approx 5 \cdot 10^{14}$$. That overflows 32 bits, so both trees and every sum are 64-bit. The change $$\text{val} - a_{\text{idx}}$$ stays within $$\pm 10^5$$, so it can stay an `int`.

### The same split on the update side

The classic use of two Fenwick trees is range add with range sum, and it is the same algebra. Add $$x$$ to $$a[l..r]$$ by writing it into a difference array: $$d_l \mathrel{+}= x$$ and $$d_{r+1} \mathrel{-}= x$$, so that $$a_j = \sum_{i \le j} d_i$$. A prefix sum of $$a$$ then counts each $$d_i$$ once for every $$j$$ between $$i$$ and $$k$$:

$$
\sum_{j=1}^{k} a_j = \sum_{i=1}^{k} (k - i + 1)\, d_i = (k + 1) \sum_{i \le k} d_i \;-\; \sum_{i \le k} i \cdot d_i.
$$

The weight $$k - i + 1$$ mixes the query ($$k$$) with the index ($$i$$), and it splits the same way: one tree over $$d_i$$, one over $$i \cdot d_i$$, with the query's $$k + 1$$ applied outside.

```cpp
struct BIT {
    int n; vector<ll> t;
    BIT(int n) : n(n), t(n+1, 0) {}
    void add(int i, ll x) { for (; i <= n; i += i&-i) t[i] += x; }
    ll sum(int i) { ll r = 0; for (; i > 0; i -= i&-i) r += t[i]; return r; }
};
struct RangeAddRangeSum {
    int n; BIT d, id;          // d_i and i * d_i, 1-indexed
    RangeAddRangeSum(int n) : n(n), d(n), id(n) {}
    void point(int i, ll x) { if (i > n) return; d.add(i, x); id.add(i, i * x); }
    void range_add(int l, int r, ll x) { point(l, x); point(r+1, -x); }
    ll prefix(int k) { return (ll)(k + 1) * d.sum(k) - id.sum(k); }
    ll sum(int l, int r) { return prefix(r) - prefix(l-1); }
};
```

In the query problem the weight counts up from the query's left end. Here it counts down to the prefix's right end. The split is the same, and so is the pair of trees.

### More terms, more trees

Nothing limits this to linear weights. Square the weight and expand:

$$
(i - l + 1)^2 a_i = (i+1)^2 a_i \;-\; 2l\,(i+1)\, a_i \;+\; l^2 a_i,
$$

so three trees, over $$(i+1)^2 a_i$$, $$(i+1)\, a_i$$, and $$a_i$$, answer $$\sum (i - l + 1)^2 a_i$$. A weight that is a polynomial of degree $$k$$ in $$i - l$$ needs $$k + 1$$ trees. More generally, any weight that can be written as a sum of products $$f(i) \cdot g(\text{query})$$ works, with one tree per product. Geometric weights are a single product, $$x^{i-l} = x^i \cdot x^{-l}$$, which is why a [polynomial hash](/blog/hashing/#rolling-hash) of any substring can be read off prefix sums.

A segment tree solves the original problem too. Each node stores its plain sum $$S$$ and its weighted sum $$W$$, counted from the node's own left end. When two children merge, the right child's weights all shift by the length of the left child, so $$W = W_L + W_R + \lvert L \rvert \cdot S_R$$. That is the moving-left-end identity again. Reach for the segment tree when the updates are ranges as well. Otherwise the two Fenwick trees are less code.

### The takeaway

When a weight depends on both the element and the query, expand it until every term is a product of an index-only factor and a query-only factor. Each index-only factor becomes its own array in its own Fenwick tree. Each query-only factor multiplies that tree's range sum after the query. You need one tree per term.

## From the Notebook {#notebook}

Implementations from my [competitive programming notebook](https://github.com/lamng3/competitive-programming-notebook), tagged with their [USACO Guide](https://usaco.guide/) level where they have one.

- **Coordinate compression** (silver). [`CoordinateCompression.h`](https://github.com/lamng3/competitive-programming-notebook/blob/main/notebook/utils/CoordinateCompression.h): Sort unique values and map them back to ranks. [`CoordinateCompression.py`](https://github.com/lamng3/competitive-programming-notebook/blob/main/python/utils/CoordinateCompression.py): The same compressor in Python.
- **Fenwick tree** (gold). [`FenwickTree.h`](https://github.com/lamng3/competitive-programming-notebook/blob/main/notebook/data_structures/1d_range_query/FenwickTree.h): Prefix sums with point updates. [`FenwickTree.py`](https://github.com/lamng3/competitive-programming-notebook/blob/main/python/data_structures/1d_range_query/FenwickTree.py): The same tree in Python.
- **Segment tree** (gold). [`SegmentTree.h`](https://github.com/lamng3/competitive-programming-notebook/blob/main/notebook/data_structures/1d_range_query/SegmentTree.h): Recursive segment tree. [`IterativeSegmentTree.h`](https://github.com/lamng3/competitive-programming-notebook/blob/main/notebook/data_structures/1d_range_query/IterativeSegmentTree.h): Iterative segment tree. [`SegmentTree.py`](https://github.com/lamng3/competitive-programming-notebook/blob/main/python/data_structures/1d_range_query/SegmentTree.py), [`IterativeSegmentTree.py`](https://github.com/lamng3/competitive-programming-notebook/blob/main/python/data_structures/1d_range_query/IterativeSegmentTree.py): Both in Python.
- **Lazy segment tree** (platinum). [`LazySegmentTree.h`](https://github.com/lamng3/competitive-programming-notebook/blob/main/notebook/data_structures/rurq/LazySegmentTree.h): Segment tree with lazy range updates. [`LazySegmentTree.py`](https://github.com/lamng3/competitive-programming-notebook/blob/main/python/data_structures/rurq/LazySegmentTree.py): Range add and range sum in Python.
- **Sparse segment tree** (platinum). [`SparseSegmentTree.h`](https://github.com/lamng3/competitive-programming-notebook/blob/main/notebook/data_structures/rurq/SparseSegmentTree.h): A segment tree that allocates only visited nodes. [`SparseSegmentTree.py`](https://github.com/lamng3/competitive-programming-notebook/blob/main/python/data_structures/rurq/SparseSegmentTree.py): The same tree in Python.
- **Mo's algorithm** (platinum). [`Mo.h`](https://github.com/lamng3/competitive-programming-notebook/blob/main/notebook/data_structures/1d_range_query/Mo.h): Offline range queries in blocks. [`Mo.py`](https://github.com/lamng3/competitive-programming-notebook/blob/main/python/data_structures/1d_range_query/Mo.py): Mo's algorithm in Python, with `add`, `remove`, and `answer` passed in. [`mo_algorithm/`](https://github.com/lamng3/competitive-programming-notebook/blob/main/contests/leetcode/solve/mo_algorithm): A solved Mo problem.
- **Square root decomposition** (platinum). [`SRD.h`](https://github.com/lamng3/competitive-programming-notebook/blob/main/notebook/data_structures/1d_range_query/SRD.h): Blocks over a one-dimensional array. [`SRD.py`](https://github.com/lamng3/competitive-programming-notebook/blob/main/python/data_structures/1d_range_query/SRD.py): The same blocks in Python.

## Practice {#practice}

**Segment Tree**

- [LeetCode 2213 — Longest Substring of One Repeating Character](https://leetcode.com/problems/longest-substring-of-one-repeating-character/)
- [LeetCode 732 — My Calendar III](https://leetcode.com/problems/my-calendar-iii/)
- [LeetCode 715 — Range Module](https://leetcode.com/problems/range-module/)
- [CSES — Range Updates and Sums](https://cses.fi/problemset/task/1735)

**Lazy Propagation**

- [CSES — Range Updates and Sums](https://cses.fi/problemset/task/1735) (range add, range assign, range sum)
- [CSES — Range Update Queries](https://cses.fi/problemset/task/1651) (range add, point query: a difference array also solves it, which is why it is the warm-up)
- [LeetCode 732 — My Calendar III](https://leetcode.com/problems/my-calendar-iii/) (the same tag on a dynamic tree, summarized by a maximum)
- [Codeforces EDU — Segment Tree, Part 2](https://codeforces.com/edu/course/2/lesson/5) (range updates)

**Segment Tree Walk**

- [LeetCode 2286 — Booking Concert Tickets in Groups](https://leetcode.com/problems/booking-concert-tickets-in-groups/)
- [CSES — Prefix Sum Queries](https://cses.fi/problemset/task/2166) (segment tree walk / max-prefix descent)
- [LeetCode 715 — Range Module](https://leetcode.com/problems/range-module/)
- [Codeforces EDU — Segment Tree, Part 1 & 2](https://codeforces.com/edu/course/2/lesson/4) (descent exercises)

**Fenwick Tree with Coordinate Compression**

- [LeetCode — Count Subarrays with Distant Sums](https://leetcode.com/problems/count-subarrays-with-distant-sums/)
- [LeetCode 327 — Count of Range Sum](https://leetcode.com/problems/count-of-range-sum/)
- [LeetCode 493 — Reverse Pairs](https://leetcode.com/problems/reverse-pairs/)
- [LeetCode 315 — Count of Smaller Numbers After Self](https://leetcode.com/problems/count-of-smaller-numbers-after-self/)

**Difference Arrays and Inversion Counts**

- [LeetCode 4099 — Minimum Operations to Sort With Locked Indices](https://leetcode.com/problems/minimum-operations-to-sort-with-locked-indices/)
- [LeetCode 1094 — Car Pooling](https://leetcode.com/problems/car-pooling/) (difference array)
- [LeetCode 1109 — Corporate Flight Bookings](https://leetcode.com/problems/corporate-flight-bookings/) (difference array)
- [CSES — Inversion Probability](https://cses.fi/problemset/task/1728) and [SPOJ — INVCNT](https://www.spoj.com/problems/INVCNT/) (inversion counting)

**Two Fenwick Trees for Weighted Sums**

- [LeetCode 4128 — Weighted Range Sum Queries](https://leetcode.com/problems/weighted-range-sum-queries/)
- [LeetCode 307 — Range Sum Query - Mutable](https://leetcode.com/problems/range-sum-query-mutable/) (one tree, no weights: the warm-up)
- [CSES — Polynomial Queries](https://cses.fi/problemset/task/1736) (add $$1, 2, 3, \dots$$ across a range, then range sums: the weight moves into the update)

## Further reading {#further-reading}

**Segment Tree**

- [CP-Algorithms — Segment Tree](https://cp-algorithms.com/data_structures/segment_tree.html): the definitive reference. Start here for the recursive formulation, then read the sections on storing more per node and on dynamic/implicit trees.
- [USACO Guide — Segment Trees](https://usaco.guide/gold/segtree-ext?lang=cpp) and its [sparse segment tree](https://usaco.guide/plat/sparse-segtree?lang=cpp) page.
- [Codeforces — Efficient and easy segment trees](https://codeforces.com/blog/entry/18051) (al.cash) for the iterative bottom-up variant once the recursive one clicks.

**Lazy Propagation**

- [USACO Guide — Range Update Range Query](https://usaco.guide/plat/RURQ): range add, range assign, and why a tag has to be pushed before the walk descends.
- [CP-Algorithms — Segment Tree](https://cp-algorithms.com/data_structures/segment_tree.html): the sections on addition on segments and on assignment.
- [Codeforces EDU — Segment Tree, Part 2](https://codeforces.com/edu/course/2/lesson/5).

**Segment Tree Walk**

- [CP-Algorithms — Segment Tree](https://cp-algorithms.com/data_structures/segment_tree.html) — see "Searching for the first element greater than a given amount."
- [USACO Guide — More Applications of Segment Tree](https://usaco.guide/plat/segtree-ext?lang=cpp) — the "Walking on a Segment Tree" section.
- [Potential method (Wikipedia)](https://en.wikipedia.org/wiki/Potential_method) — the amortized-analysis framing behind the `head` pointer.

**Two Fenwick Trees for Weighted Sums**

- [CP-Algorithms — Fenwick Tree](https://cp-algorithms.com/data_structures/fenwick.html): the section "Range Update and Range Query" builds range add with range sum from two trees, writing the same identity with the factors arranged differently.
