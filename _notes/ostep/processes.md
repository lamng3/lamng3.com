---
title: Processes
updated: 2026-12-01
---

**Time sharing of CPU:** run one process and stop to run another, OS creates the illusion of virtualization

**Space sharing of CPU:** resource is divided so once a block is used by a program, it cannot be used until that program gives up

**Context switch:** stop running 1 program and start running the other

**Policies:** given a list of programs to run, what to run first (priority) 

## Process

*Process is a running program*
- **Machine state:** what a program can read/write and what components are needed to run the program

To run a program, OS load static code from disk (or from flash SSDs) and place inside memory

Early OSes load process eagerly (all at once before running program)

Modern OSes load process lazily (load pieces of code as needed in execution) *understanding this requires swapping and paging*

## Swapping and Paging (intro)
Imagine we need to read a 1000-page book, but our desk has room for 10 sheets of paper only. 

The idea of **paging** is to cut the book into fixed-size sheets of paper, so instead of moving the whole book into the desk, we only move one sheet at a time.

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 245" width="100%" role="img" aria-label="Lazy loading demand paging loop between CPU, Page Table, OS Kernel, Disk, and RAM">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" />
    </marker>
    <marker id="arrow-danger" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--danger, #dc2626)" />
    </marker>
    <marker id="arrow-success" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--success, #16a34a)" />
    </marker>
  </defs>

  
  <rect x="20" y="30" width="120" height="56" rx="8" fill="var(--accent, #2563eb)" fill-opacity="0.12" stroke="currentColor" stroke-width="1.5" />
  <text x="80" y="53" text-anchor="middle" font-size="14" font-weight="bold" fill="currentColor">CPU</text>
  <text x="80" y="72" text-anchor="middle" font-size="12" fill="currentColor">Reads Page 1</text>

  
  <rect x="220" y="30" width="160" height="56" rx="8" fill="var(--warning, #d97706)" fill-opacity="0.12" stroke="currentColor" stroke-width="1.5" />
  <text x="300" y="53" text-anchor="middle" font-size="14" font-weight="bold" fill="currentColor">Page Table</text>
  <text x="300" y="72" text-anchor="middle" font-size="12" fill="currentColor">Present = 0 (Missing)</text>

  
  <rect x="460" y="30" width="160" height="56" rx="8" fill="var(--danger, #dc2626)" fill-opacity="0.12" stroke="currentColor" stroke-width="1.5" />
  <text x="540" y="53" text-anchor="middle" font-size="14" font-weight="bold" fill="currentColor">OS Kernel</text>
  <text x="540" y="72" text-anchor="middle" font-size="12" fill="currentColor">Page Fault Handler</text>

  
  <rect x="460" y="155" width="160" height="56" rx="8" fill="currentColor" fill-opacity="0.06" stroke="currentColor" stroke-width="1.5" />
  <text x="540" y="178" text-anchor="middle" font-size="14" font-weight="bold" fill="currentColor">Disk (Bookshelf)</text>
  <text x="540" y="197" text-anchor="middle" font-size="12" fill="currentColor">Stores full program</text>

  
  <rect x="220" y="155" width="160" height="56" rx="8" fill="var(--success, #16a34a)" fill-opacity="0.12" stroke="currentColor" stroke-width="1.5" />
  <text x="300" y="178" text-anchor="middle" font-size="14" font-weight="bold" fill="currentColor">RAM (Desk)</text>
  <text x="300" y="197" text-anchor="middle" font-size="12" fill="currentColor">Holds active pages</text>
  <text x="300" y="232" text-anchor="middle" font-size="11" fill="currentColor" opacity="0.8">(Swaps an old page to disk if full)</text>

  
  <line x1="140" y1="48" x2="215" y2="48" stroke="currentColor" stroke-width="1.5" marker-end="url(#arrow)" />
  <text x="178" y="40" text-anchor="middle" font-size="12" fill="currentColor">1. Lookup</text>

  
  <line x1="220" y1="70" x2="145" y2="70" stroke="var(--success, #16a34a)" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#arrow-success)" />
  <text x="180" y="86" text-anchor="middle" font-size="12" fill="var(--success, #16a34a)">6. Retry (OK)</text>

  
  <line x1="380" y1="58" x2="455" y2="58" stroke="var(--danger, #dc2626)" stroke-width="1.5" marker-end="url(#arrow-danger)" />
  <text x="418" y="48" text-anchor="middle" font-size="12" fill="var(--danger, #dc2626)">2. Fault</text>

  
  <line x1="540" y1="86" x2="540" y2="150" stroke="currentColor" stroke-width="1.5" marker-end="url(#arrow)" />
  <text x="548" y="122" text-anchor="start" font-size="12" fill="currentColor">3. Fetch</text>

  
  <line x1="460" y1="183" x2="385" y2="183" stroke="currentColor" stroke-width="1.5" marker-end="url(#arrow)" />
  <text x="422" y="173" text-anchor="middle" font-size="12" fill="currentColor">4. Load</text>

  
  <line x1="300" y1="155" x2="300" y2="91" stroke="var(--success, #16a34a)" stroke-width="1.5" marker-end="url(#arrow-success)" />
  <text x="308" y="125" text-anchor="start" font-size="12" fill="var(--success, #16a34a)">5. Present = 1</text>
</svg>

In figure (number this), the CPU tries to read page 1, however, our page table only has page 0, so it triggers a page fault. The OS picks this up, go to the disk to get page 1, put it inside RAM and tell the CPU to retry. Next time, the CPU is able to find page 1.

The ideas of **swapping** is to move a sheet we have not looked for in a while and move back to temporary bin (*swap space*). 

## Allocating resources
OS allocates memory for the program's **run-time stack** (e.g. local variables, function parameters, return addresses).

OS also allocates memory for the program's **heap**. In C programs, the heap is used for dynamically-allocated data (e.g. `malloc()`). This is needed for data structures like linked lists, hash tables, trees. 

## Process States

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 260" width="100%" role="img" aria-label="Process state transitions between Running, Ready, and Blocked">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" />
    </marker>
    <marker id="arrow-danger" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--danger, #dc2626)" />
    </marker>
    <marker id="arrow-success" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--success, #16a34a)" />
    </marker>
  </defs>

  
  <circle cx="115" cy="70" r="46" fill="var(--success, #16a34a)" fill-opacity="0.12" stroke="currentColor" stroke-width="1.5" />
  <text x="115" y="75" text-anchor="middle" font-size="14" font-weight="bold" fill="currentColor">Running</text>

  
  <circle cx="385" cy="70" r="46" fill="var(--accent, #2563eb)" fill-opacity="0.12" stroke="currentColor" stroke-width="1.5" />
  <text x="385" y="75" text-anchor="middle" font-size="14" font-weight="bold" fill="currentColor">Ready</text>

  
  <circle cx="250" cy="195" r="46" fill="var(--danger, #dc2626)" fill-opacity="0.12" stroke="currentColor" stroke-width="1.5" />
  <text x="250" y="200" text-anchor="middle" font-size="14" font-weight="bold" fill="currentColor">Blocked</text>

  
  <line x1="168" y1="60" x2="330" y2="60" stroke="currentColor" stroke-width="1.5" marker-end="url(#arrow)" />
  <text x="250" y="48" text-anchor="middle" font-size="13" fill="currentColor">Descheduled</text>

  
  <line x1="332" y1="80" x2="170" y2="80" stroke="var(--success, #16a34a)" stroke-width="1.5" marker-end="url(#arrow-success)" />
  <text x="250" y="100" text-anchor="middle" font-size="13" fill="var(--success, #16a34a)">Scheduled</text>

  
  <line x1="155" y1="107" x2="210" y2="158" stroke="var(--danger, #dc2626)" stroke-width="1.5" marker-end="url(#arrow-danger)" />
  <text x="160" y="148" text-anchor="end" font-size="13" fill="var(--danger, #dc2626)">I/O: initiate</text>

  
  <line x1="290" y1="158" x2="345" y2="107" stroke="var(--success, #16a34a)" stroke-width="1.5" marker-end="url(#arrow-success)" />
  <text x="340" y="148" text-anchor="start" font-size="13" fill="var(--success, #16a34a)">I/O: done</text>
</svg>

Process can be in one of three states:
- Running: process is running in processor, executing its instructions
- Ready: process is ready to run, but OS has not chosen to run it yet
- Blocked: process is not ready to run until another event happens

A process can move between running and ready as it is being scheduled or descheduled by the scheduling policy. Once a process is blocked, OS will keep it until an event occurs.

| Time | Process₀ | Process₁ | Notes |
| :---: | :---: | :---: | :--- |
| 1 | Running | Ready | |
| 2 | Running | Ready | |
| 3 | Running | Ready | Process₀ initiates I/O |
| 4 | Blocked | Running | Process₀ is blocked, |
| 5 | Blocked | Running | so Process₁ runs |
| 6 | Blocked | Running | |
| 7 | Ready | Running | I/O done |
| 8 | Ready | Running | Process₁ now done |
| 9 | Running | – | |
| 10 | Running | – | Process₀ now done |

## Data Structures
