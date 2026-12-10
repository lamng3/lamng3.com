---
layout: post
title: "Vector Search"
description: "Nearest-neighbor search over embeddings, where the objects are high-dimensional vectors and the answer is approximate. The first technique is HNSW, a hierarchy of proximity graphs that search descends coarse to fine, derived from the navigable small world and the skip list, with a from-scratch C++ implementation in the systems notebook."
permalink: /blog/vector-search/
last_updated: 2026-12-10
author: Lam Nguyen
toc:
  sidebar: right
---

An embedding model turns a document, an image, or a query into a vector, placed so that near vectors mean similar things. Search then asks a geometric question: given a query vector, which of the $$N$$ stored vectors are closest, under a metric like cosine distance? Exact answers are easy to state and slow to compute; the field is about giving up a little recall to make them fast. This first note derives HNSW, the graph index most systems reach for first.

## Hierarchical Navigable Small Worlds {#hnsw}

### The exact answer, and why it is too slow

The first instinct is to compare the query $$q$$ to every stored vector and keep the $$k$$ smallest distances. With $$N$$ vectors in $$d$$ dimensions each comparison is $$O(d)$$, so one query is $$O(Nd)$$. For a few thousand vectors that is fine. For ten million embeddings at $$d = 768$$ it is billions of multiplies per query, and the index is write-once but read constantly, so we are happy to spend a lot building something that makes every later query cheap.

The quantity we want to cut is $$N$$: touch a few hundred vectors per query, not all of them. That means precomputing which vectors are near which, so that from any point we can take a step toward the query instead of scanning.

### A proximity graph, and greedy search

So link each vector to a handful of its nearest neighbors, and treat the result as a graph. To search, start at some node and repeatedly walk to whichever neighbor is closest to $$q$$, stopping when no neighbor improves. This is greedy search on a proximity graph, and on a graph where near points are linked it drifts steadily toward $$q$$.

Two problems surface. First, greedy search stops at the first local minimum — a node closer to $$q$$ than all its neighbors, but not the true nearest. The fix is to keep not one current node but a set of the $$ef$$ best candidates seen so far, expanding the closest unexpanded one until none of its neighbors beats the current worst. This beam, with width $$ef$$, is the one knob that trades recall for time at query time.

Second, and deeper: if every edge is short — each node linked only to its immediate neighbors — then crossing the dataset takes a number of hops proportional to its diameter, which grows with $$N$$. We need a few long edges to cover distance quickly, and a lot of short edges to resolve the last step. A graph with both, where any two nodes are a few hops apart, is a _navigable small world_. Building one well is the whole game.

### Stacking graphs, like a skip list

Here is the question that unblocks it: a sorted linked list has the same problem — $$O(N)$$ to reach a key — and the skip list fixes it by stacking express lanes, each holding a $$1/M$$ fraction of the one below, so a search drops through $$O(\log N)$$ levels. Can a proximity graph borrow that?

It can. Keep several graphs, one per level. The bottom level holds every vector; each level above keeps a sampled fraction, so the top is sparse and its edges span the whole space. Search starts at a single entry point on the top level and runs greedy search there — a few long hops to the right region — then drops to the next level down and repeats from where it landed, the beam narrowing onto $$q$$ as the levels get denser. Only the bottom level runs a wide beam; the levels above just steer.

<figure>
<svg viewBox="0 0 680 430" width="100%" style="max-width:680px" role="img" aria-label="Three stacked proximity graphs. The top level, layer 2, holds three nodes with long edges and the entry point at the right. Layer 1 holds five nodes, layer 0 holds nine with the query at the lower left. A blue path enters at the entry point, drops between layers along dashed lines, and hops within each layer toward the query, getting finer as it descends." font-family="inherit" fill="currentColor">
  <!-- layer bands -->
  <rect x="24" y="30" width="632" height="96" rx="10" fill="currentColor" fill-opacity="0.03" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.1"/>
  <rect x="24" y="166" width="632" height="96" rx="10" fill="currentColor" fill-opacity="0.03" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.1"/>
  <rect x="24" y="302" width="632" height="112" rx="10" fill="currentColor" fill-opacity="0.03" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.1"/>
  <text x="648" y="44" text-anchor="end" font-size="13" font-style="italic" fill-opacity="0.55">layer 2</text>
  <text x="648" y="180" text-anchor="end" font-size="13" font-style="italic" fill-opacity="0.55">layer 1</text>
  <text x="648" y="316" text-anchor="end" font-size="13" font-style="italic" fill-opacity="0.55">layer 0</text>

  <!-- layer 2 edges -->
  <line x1="150" y1="84" x2="360" y2="72" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.5"/>
  <line x1="360" y1="72" x2="560" y2="90" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.5"/>
  <!-- layer 1 edges -->
  <line x1="120" y1="212" x2="250" y2="200" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.4"/>
  <line x1="250" y1="200" x2="400" y2="224" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.4"/>
  <line x1="400" y1="224" x2="490" y2="196" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.4"/>
  <line x1="490" y1="196" x2="560" y2="214" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.4"/>
  <line x1="400" y1="224" x2="560" y2="214" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.4"/>
  <!-- layer 0 edges -->
  <line x1="120" y1="348" x2="180" y2="384" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.3"/>
  <line x1="120" y1="348" x2="230" y2="340" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.3"/>
  <line x1="180" y1="384" x2="230" y2="340" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.3"/>
  <line x1="230" y1="340" x2="330" y2="376" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.3"/>
  <line x1="330" y1="376" x2="410" y2="344" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.3"/>
  <line x1="410" y1="344" x2="490" y2="380" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.3"/>
  <line x1="490" y1="380" x2="560" y2="346" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.3"/>
  <line x1="560" y1="346" x2="610" y2="378" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.3"/>

  <!-- descent path, blue: drops are dashed, hops are solid -->
  <line x1="560" y1="90" x2="560" y2="214" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 5"/>
  <line x1="560" y1="214" x2="400" y2="224" stroke="#2563eb" stroke-width="2.6"/>
  <line x1="400" y1="224" x2="250" y2="200" stroke="#2563eb" stroke-width="2.6"/>
  <line x1="250" y1="200" x2="230" y2="340" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 5"/>
  <line x1="230" y1="340" x2="120" y2="348" stroke="#2563eb" stroke-width="2.6"/>

  <!-- layer 2 nodes -->
  <circle cx="150" cy="84" r="13" style="fill:var(--bg)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.4"/>
  <circle cx="360" cy="72" r="13" style="fill:var(--bg)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.4"/>
  <circle cx="560" cy="90" r="13" style="fill:var(--bg)" stroke="#2563eb" stroke-width="2.4"/>
  <text x="560" y="58" text-anchor="middle" font-size="12" fill="#2563eb">entry</text>

  <!-- layer 1 nodes -->
  <circle cx="120" cy="212" r="13" style="fill:var(--bg)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.4"/>
  <circle cx="250" cy="200" r="13" style="fill:var(--bg)" stroke="#2563eb" stroke-width="2.4"/>
  <circle cx="400" cy="224" r="13" style="fill:var(--bg)" stroke="#2563eb" stroke-width="2.4"/>
  <circle cx="490" cy="196" r="13" style="fill:var(--bg)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.4"/>
  <circle cx="560" cy="214" r="13" style="fill:var(--bg)" stroke="#2563eb" stroke-width="2.4"/>

  <!-- layer 0 nodes -->
  <circle cx="120" cy="348" r="13" style="fill:var(--bg)" stroke="#2563eb" stroke-width="2.4"/>
  <circle cx="180" cy="384" r="13" style="fill:var(--bg)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.4"/>
  <circle cx="230" cy="340" r="13" style="fill:var(--bg)" stroke="#2563eb" stroke-width="2.4"/>
  <circle cx="330" cy="376" r="13" style="fill:var(--bg)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.4"/>
  <circle cx="410" cy="344" r="13" style="fill:var(--bg)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.4"/>
  <circle cx="490" cy="380" r="13" style="fill:var(--bg)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.4"/>
  <circle cx="560" cy="346" r="13" style="fill:var(--bg)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.4"/>
  <circle cx="610" cy="378" r="13" style="fill:var(--bg)" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.4"/>

  <!-- the query -->
  <rect x="84" y="342" width="13" height="13" transform="rotate(45 90.5 348.5)" fill="#2563eb"/>
  <text x="78" y="352" text-anchor="end" font-size="12" fill="#2563eb">q</text>

<text x="340" y="424" text-anchor="middle" font-size="13" fill-opacity="0.75">search enters at the top entry point, descends each layer to the local nearest (blue), and only widens the beam on layer 0</text>
</svg>

</figure>

### How many layers, and how tall

Each inserted vector is given a maximum level once, at random, from a distribution that thins by a fixed ratio per level. The implementation builds the per-level probabilities directly:

```cpp
double proba = exp(-level / level_mult) * (1 - exp(-1 / level_mult));
```

with `level_mult` $$= m_L = 1/\ln M$$. Since $$1/m_L = \ln M$$, the factor $$e^{-1/m_L} = e^{-\ln M} = 1/M$$, so the level of a new node is geometric:

$$
\Pr[\text{level} = \ell] = \left(1 - \tfrac{1}{M}\right) M^{-\ell},
\qquad
\Pr[\text{level} \ge \ell] = M^{-\ell}.
$$

So each level up keeps a $$1/M$$ fraction of the one below — exactly the skip list's thinning, now controlled by the same $$M$$ that bounds the degree. The expected number of levels is $$\log_M N$$, and because greedy search spends $$O(1)$$ expected hops per level on a well-built graph, a query touches $$O(M \log N)$$ nodes. The $$N$$ we set out to remove is gone, replaced by its logarithm.

The choice $$m_L = 1/\ln M$$ is not arbitrary: it is the value that minimizes the expected overlap between a node's neighborhoods on adjacent levels, which is what keeps the hops per level from piling up.

### Inserting a vector

Insertion is a search that leaves links behind. Draw the new node's level $$\ell$$. Starting from the entry point on the top level, greedy-descend with a beam of width one down to level $$\ell + 1$$, so the node arrives at the right region. Then, from level $$\min(\ell, L)$$ down to 0, run the full beam search with width $$ef_{\text{construction}}$$, select up to $$M$$ neighbors from what it finds, and add links in both directions. A new link can push a neighbor past its budget — $$M$$ links per node above level 0, and $$2M$$ at level 0, where all the data lives and the graph must be densest — so its list is pruned back to the budget. If $$\ell$$ exceeds the current top, the new node becomes the entry point.

<figure>
<svg viewBox="0 0 680 150" width="100%" style="max-width:680px" role="img" aria-label="A horizontal bar showing the two phases of insertion: from the top level down to the new node's level plus one, greedy descent with a beam of width one; from the new node's level down to zero, beam search of width ef_construction with linking and pruning." font-family="inherit" fill="currentColor">
  <line x1="40" y1="60" x2="640" y2="60" stroke="currentColor" stroke-opacity="0.4" stroke-width="1.4"/>
  <rect x="40" y="44" width="300" height="32" rx="6" fill="currentColor" fill-opacity="0.04" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.1"/>
  <rect x="340" y="44" width="300" height="32" rx="6" fill="#2563eb" fill-opacity="0.08" stroke="#2563eb" stroke-opacity="0.5" stroke-width="1.2"/>
  <text x="190" y="36" text-anchor="middle" font-size="13">top level &#8594; level+1</text>
  <text x="190" y="98" text-anchor="middle" font-size="12.5" fill-opacity="0.75">greedy descent, beam = 1</text>
  <text x="490" y="36" text-anchor="middle" font-size="13" fill="#2563eb">level &#8594; 0</text>
  <text x="490" y="98" text-anchor="middle" font-size="12.5" fill-opacity="0.75">beam = ef, link both ways, prune to budget</text>
  <circle cx="40" cy="60" r="5" fill="currentColor"/>
  <circle cx="340" cy="60" r="5" fill="#2563eb"/>
  <circle cx="640" cy="60" r="5" fill="#2563eb"/>
  <text x="40" y="128" text-anchor="middle" font-size="12" fill-opacity="0.6">entry</text>
  <text x="640" y="128" text-anchor="middle" font-size="12" fill-opacity="0.6">layer 0</text>
</svg>
</figure>

### Choosing neighbors: closest is not best

When a node has found more candidates than its budget allows, which does it keep? The obvious answer — the $$M$$ closest — is a trap, and it is worth seeing why, because it is the difference between a good index and a slow one.

Picture two tight clusters of vectors with a wide gap between them. A node on the near edge of cluster A has, among its closest neighbors, many other points of cluster A and maybe one point of cluster B across the gap. Keep only the closest $$M$$ and that lone bridge to B is dropped — it is farther than the A points that crowd it out. Do this everywhere and the two clusters end up with almost no links between them. Then a search that descends into A looking for a point in B has no edge to cross on, and widening the beam does not help: there is nothing to expand into. Recall collapses on exactly the queries that need a long jump.

The fix, from the HNSW paper, is a diversity heuristic: consider candidates nearest-first, and keep one only if it is closer to the new node than to any already-kept neighbor. A candidate that merely duplicates a direction you already cover is skipped; a far candidate that opens a new direction is kept. That is what preserves the long edges between clusters, and the navigability the hierarchy depends on.

The implementation in the notebook uses the simple closest-$$M$$ rule, which is enough to see the structure work and to feel its cost: on moderately separated data it reaches recall@10 around 0.97, but on far-apart, tight clusters recall falls and raising $$ef_{\text{search}}$$ does not lift it — the signature of missing bridges. Swapping in the heuristic is the natural next step.

### Searching

Search is insertion without the links: greedy-descend the upper levels with a beam of one to the query's region, then run a wide beam on level 0 and return the $$k$$ closest.

```cpp
Node* cur = entry_point;
float cur_d = cosine_distance(query, cur->vec);

for (int l = curr_mx_lvl; l >= 1; l--) {        // steer through the upper levels
    auto res = search_layer(query, cur, cur_d, 1, l);
    cur_d = res.top().first;
    cur = res.top().second;
}

auto res = search_layer(query, cur, cur_d, max(ef_search, k), 0);  // widen on layer 0
```

`search_layer` is the beam: a min-heap of candidates to expand and a max-heap of the best $$ef$$ results, stopping once the closest unexpanded candidate is farther than the current worst result. The width $$ef_{\text{search}}$$ is the recall–latency dial, and unlike $$M$$ it can be changed per query without touching the graph.

### The parameters, and what each costs

Three numbers govern an HNSW index.

- $$M$$, the degree budget, is fixed at build time. Larger $$M$$ means more links, higher recall, and a larger graph — memory grows as $$O(NM)$$ — with diminishing returns past the data's intrinsic dimension. Typical values are 8 to 48.
- $$ef_{\text{construction}}$$ is the beam width while building. Larger means a better graph, found at higher build cost, with no query-time penalty once built. It is worth spending here because building is one-time.
- $$ef_{\text{search}}$$ is the beam width at query time, and the only one you can turn per query. Raise it for recall, lower it for latency. It must be at least $$k$$.

The reason to separate construction from search is that they are paid at different times: a large $$ef_{\text{construction}}$$ buys graph quality once, while $$ef_{\text{search}}$$ is paid on every query, so the two are tuned independently.

### Trying it

The notebook has a from-scratch implementation in [`hnsw.h`](https://github.com/lamng3/systems-notebook/blob/main/notebook/vector_search/hnsw/hnsw.h), with a test that builds the index over Gaussian-cluster embeddings and checks self-retrieval and recall@10 against brute force, and a small program that emits the stacked-layers picture of an insertion. Run `sysunit hnsw`; it reports, among other things:

```
layers: L0=1500  L1=74  L2=4  L3=1
self-retrieval: 207/215
recall@10 over 100 queries: 0.971
avg query: HNSW 1330 us vs brute force 2196 us
```

The layer counts falling by roughly $$1/M$$ each step, the near-perfect self-retrieval, and a query that beats brute force while reading a small fraction of the data are the three things the derivation above promised.
