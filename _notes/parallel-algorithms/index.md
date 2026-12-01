---
layout: notebook
title: "Scalable Parallel Algorithms and Data Structures"
by: "CMSC 858N, University of Maryland, Fall 2026, taught by Laxman Dhulipala"
source: https://www.cs.umd.edu/~laxman/paralg-f26.html
source_label: The course
practice: https://github.com/lamng3/competitive-programming-notebook/tree/main/notebook/parallel
description: "Study notes from following CMSC 858N at the University of Maryland, one chapter per lecture, with practice code for the parallel algorithms."
permalink: /notes/parallel-algorithms/
started: 2026-11-23
unit: lecture
toc: false
# The lectures, in course order, with their dates from the course page.
parts:
  - chapters:
      - { n: 1, slug: models-and-primitives, title: "Models and primitives", date: 2026-09-08 }
      - { n: 2, slug: programming-parallel-algorithms, title: "Programming parallel algorithms", date: 2026-09-10 }
      - { n: 3, slug: fast-parallel-code, title: "Writing fast parallel code", date: 2026-09-15 }
      - { n: 4, slug: symmetry-breaking, title: "Symmetry breaking: MIS and maximal matching", date: 2026-09-17 }
      - { n: 5, slug: low-diameter-decomposition, title: "Low-diameter decomposition and connectivity", date: 2026-09-22 }
      - { n: 6, slug: transformer-basics, title: "Transformer basics", date: 2026-09-24 }
      - { n: 7, slug: graph-anns-construction, title: "Graph-based ANNS I: index construction", date: 2026-09-29 }
      - { n: 8, slug: graph-anns-dynamic, title: "Graph-based ANNS II: dynamic indices", date: 2026-10-01 }
      - { n: 9, slug: vector-quantization, title: "Vector quantization", date: 2026-10-06 }
      - { n: 10, slug: transactional-memory, title: "Software transactional memory", date: 2026-10-08 }
      - { n: 11, slug: distributed-anns, title: "Distributed ANNS: partitioning and routing", date: 2026-10-15 }
      - { n: 12, slug: multi-vector, title: "Multi-vector approaches", date: 2026-10-20 }
      - { n: 13, slug: flashattention, title: "FlashAttention", date: 2026-10-22 }
      - { n: 14, slug: pagedattention, title: "PagedAttention", date: 2026-10-27 }
      - { n: 15, slug: semi-external-algorithms, title: "NVMe and semi-external algorithms", date: 2026-10-29 }
      - { n: 16, slug: concurrency-basics, title: "Concurrency: definitions and basics", date: 2026-11-03 }
      - { n: 17, slug: contention, title: "Concurrency and contention", date: 2026-11-05 }
      - { n: 18, slug: concurrency-control, title: "Concurrency control", date: 2026-11-10 }
      - { n: 19, slug: consensus-and-replication, title: "Consensus and replication", date: 2026-11-12 }
      - { n: 20, slug: strong-consistency, title: "Distributed consistency I: strong consistency", date: 2026-11-17 }
      - { n: 21, slug: eventual-consistency, title: "Distributed consistency II: partitioning, quorums and eventual consistency", date: 2026-11-19 }
      - { n: 22, slug: clustering, title: "Parallelizing useful P-complete problems (clustering)", date: 2026-11-24 }
      - { n: 23, slug: batch-dynamic-trees, title: "Batch-dynamic trees", date: 2026-12-01 }
      - { n: 24, slug: dataflow, title: "Dataflow (revisited)", date: 2026-12-03 }
---

These are my notes from following _Scalable Parallel Algorithms and Data Structures_ (CMSC 858N, University of Maryland, Fall 2026), taught by Laxman Dhulipala, through its public schedule and readings. Each chapter covers one lecture or reading, in my own words: what I understood, the proofs I worked through, and the questions I still have. The mistakes are mine.

Alongside the notes, I write the algorithms myself and time them on my own machine. That code, with a test and a benchmark for it, is in my [competitive programming notebook](https://github.com/lamng3/competitive-programming-notebook/tree/main/notebook/parallel).
