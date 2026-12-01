---
title: Processes
updated: 2026-12-01
---

## Sharing the CPU

- **Time sharing of CPU:** run one process and stop to run another, OS creates the illusion of virtualization
- **Space sharing of CPU:** resource is divided so once a block is used by a program, it cannot be used until that program gives up
- **Context switch:** stop running 1 program and start running the other
- **Policies:** given a list of programs to run, what to run first (priority)

## Process

*Process is a running program*

- **Machine state:** what a program can read/write and what components are needed to run the program

### Loading a program

To run a program, OS load static code from disk (or from flash SSDs) and place inside memory

- Early OSes load process eagerly (all at once before running program)
- Modern OSes load process lazily (load pieces of code as needed in execution) *understanding this requires swapping and paging*

### Swapping and paging (intro)

Imagine we need to read a 1000-page book, but our desk has room for 10 sheets of paper only.

The idea of **paging** is to cut the book into fixed-size sheets of paper, so instead of moving the whole book into the desk, we only move one sheet at a time.

<figure>
<svg viewBox="0 0 640 246" width="100%" style="max-width:640px" role="img" aria-label="Lazy loading demand paging loop between CPU, Page Table, OS Kernel, Disk, and RAM"><defs><marker id="ostep-4-1-plain" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="currentColor"/></marker><marker id="ostep-4-1-path" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 1L10 5L0 9z" fill="#2563eb"/></marker><marker id="ostep-4-1-fault" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 1L10 5L0 9z" fill="#dc2626"/></marker></defs><rect x="16" y="24" width="120" height="54" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.1"/><text x="76" y="46" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">CPU</text><text x="76" y="64" text-anchor="middle" font-size="11.5" fill="currentColor" fill-opacity="0.75">Reads Page 1</text><rect x="236" y="24" width="168" height="54" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.1"/><text x="320" y="46" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">Page Table</text><text x="320" y="64" text-anchor="middle" font-size="11.5" fill="currentColor" fill-opacity="0.75">Present = 0 (Missing)</text><rect x="472" y="24" width="152" height="54" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.1"/><text x="548" y="46" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">OS Kernel</text><text x="548" y="64" text-anchor="middle" font-size="11.5" fill="currentColor" fill-opacity="0.75">Page Fault Handler</text><rect x="236" y="158" width="168" height="54" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.1"/><text x="320" y="180" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">RAM (Desk)</text><text x="320" y="198" text-anchor="middle" font-size="11.5" fill="currentColor" fill-opacity="0.75">Holds active pages</text><rect x="472" y="158" width="152" height="54" rx="6" fill="none" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.1"/><text x="548" y="180" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">Disk (Bookshelf)</text><text x="548" y="198" text-anchor="middle" font-size="11.5" fill="currentColor" fill-opacity="0.75">Stores full program</text><text x="320" y="232" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="0.7">(Swaps an old page to disk if full)</text><line x1="136" y1="42" x2="234" y2="42" stroke="currentColor" stroke-width="1.1" stroke-opacity="0.75" marker-end="url(#ostep-4-1-plain)"/><text x="186" y="35" text-anchor="middle" font-size="12" fill="currentColor">1. Lookup</text><line x1="236" y1="62" x2="138" y2="62" stroke="#2563eb" stroke-width="1.8" stroke-dasharray="5 4" marker-end="url(#ostep-4-1-path)"/><text x="186" y="79" text-anchor="middle" font-size="12" fill="#2563eb">6. Retry (OK)</text><line x1="404" y1="51" x2="470" y2="51" stroke="#dc2626" stroke-width="1.8" marker-end="url(#ostep-4-1-fault)"/><text x="438" y="43" text-anchor="middle" font-size="12" fill="#dc2626">2. Fault</text><line x1="548" y1="78" x2="548" y2="156" stroke="currentColor" stroke-width="1.1" stroke-opacity="0.75" marker-end="url(#ostep-4-1-plain)"/><text x="556" y="121" text-anchor="start" font-size="12" fill="currentColor">3. Fetch</text><line x1="472" y1="185" x2="406" y2="185" stroke="currentColor" stroke-width="1.1" stroke-opacity="0.75" marker-end="url(#ostep-4-1-plain)"/><text x="438" y="177" text-anchor="middle" font-size="12" fill="currentColor">4. Load</text><line x1="320" y1="158" x2="320" y2="80" stroke="#2563eb" stroke-width="1.8" marker-end="url(#ostep-4-1-path)"/><text x="328" y="121" text-anchor="start" font-size="12" fill="#2563eb">5. Present = 1</text></svg>
<figcaption>Figure 4.1. Lazy loading demand paging loop between CPU, Page Table, OS Kernel, Disk, and RAM.</figcaption>
</figure>

In Figure 4.1, the CPU tries to read page 1, however, our page table only has page 0, so it triggers a page fault. The OS picks this up, go to the disk to get page 1, put it inside RAM and tell the CPU to retry. Next time, the CPU is able to find page 1.

The ideas of **swapping** is to move a sheet we have not looked for in a while and move back to temporary bin (*swap space*).

### Allocating resources

OS allocates memory for the program's **run-time stack** (e.g. local variables, function parameters, return addresses).

OS also allocates memory for the program's **heap**. In C programs, the heap is used for dynamically-allocated data (e.g. `malloc()`). This is needed for data structures like linked lists, hash tables, trees.

## Process states

Process can be in one of three states:

- **Running:** process is running in processor, executing its instructions
- **Ready:** process is ready to run, but OS has not chosen to run it yet
- **Blocked:** process is not ready to run until another event happens

<figure>
<svg viewBox="0 0 520 244" width="100%" style="max-width:520px" role="img" aria-label="Process state transitions between Running, Ready, and Blocked"><defs><marker id="ostep-4-2-plain" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="currentColor"/></marker><marker id="ostep-4-2-path" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 1L10 5L0 9z" fill="#2563eb"/></marker><marker id="ostep-4-2-fault" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 1L10 5L0 9z" fill="#dc2626"/></marker></defs><circle cx="110" cy="72" r="40" fill="none" stroke="#2563eb" stroke-width="1.8"/><text x="110" y="76.5" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">Running</text><circle cx="410" cy="72" r="40" fill="none" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.1"/><text x="410" y="76.5" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">Ready</text><circle cx="260" cy="190" r="40" fill="none" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.1"/><text x="260" y="194.5" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">Blocked</text><line x1="148.7" y1="62" x2="369.3" y2="62" stroke="currentColor" stroke-width="1.1" stroke-opacity="0.75" marker-end="url(#ostep-4-2-plain)"/><text x="260" y="53" text-anchor="middle" font-size="12" fill="currentColor">Descheduled</text><line x1="371.3" y1="82" x2="150.7" y2="82" stroke="#2563eb" stroke-width="1.8" marker-end="url(#ostep-4-2-path)"/><text x="260" y="99" text-anchor="middle" font-size="12" fill="#2563eb">Scheduled</text><line x1="141.4" y1="96.7" x2="227" y2="164" stroke="currentColor" stroke-width="1.1" stroke-opacity="0.75" marker-end="url(#ostep-4-2-plain)"/><text x="176" y="146" text-anchor="end" font-size="12" fill="currentColor">I/O: initiate</text><line x1="291.4" y1="165.3" x2="377" y2="98" stroke="currentColor" stroke-width="1.1" stroke-opacity="0.75" marker-end="url(#ostep-4-2-plain)"/><text x="344" y="146" text-anchor="start" font-size="12" fill="currentColor">I/O: done</text></svg>
<figcaption>Figure 4.2. Process state transitions between Running, Ready, and Blocked.</figcaption>
</figure>

A process can move between running and ready as it is being scheduled or descheduled by the scheduling policy. Once a process is blocked, OS will keep it until an event occurs.

| Time | Process₀ | Process₁ | Notes                  |
| :--: | :------: | :------: | :--------------------- |
|  1   | Running  |  Ready   |                        |
|  2   | Running  |  Ready   |                        |
|  3   | Running  |  Ready   | Process₀ initiates I/O |
|  4   | Blocked  | Running  | Process₀ is blocked,   |
|  5   | Blocked  | Running  | so Process₁ runs       |
|  6   | Blocked  | Running  |                        |
|  7   |  Ready   | Running  | I/O done               |
|  8   |  Ready   | Running  | Process₁ now done      |
|  9   | Running  |    –     |                        |
|  10  | Running  |    –     | Process₀ now done      |

## Data structures

OS needs data structures to track state of each processes, so it knows when to wake up a process and ready it to run again. Lifecycle states of a process is demonstrated below.

| State      | Meaning                                              |
| :--------- | :--------------------------------------------------- |
| `UNUSED`   | Empty slot in the OS process table                   |
| `EMBRYO`   | Process is being initialized (`fork()`)              |
| `SLEEPING` | Waiting for I/O or an event (`chan`)                 |
| `RUNNABLE` | Ready to run, waiting in queue for the CPU           |
| `RUNNING`  | Currently executing instructions on a CPU            |
| `ZOMBIE`   | Exited, waiting for parent (`wait()`) to clean it up |

Example code in C++

```cpp
// save CPU state needed to pause and resume a process
struct context {
    uintptr_t eip = 0;          // next instruction to run (instruction pointer)
    uintptr_t esp = 0;          // top of call stack (stack pointer)
    int registers[6] = {0};     // general-purpose registers
};

// lifecycle states of a process
enum proc_state { UNUSED, EMBRYO, SLEEPING, RUNNABLE, RUNNING, ZOMBIE };

// dummy placeholder for user-mode state saved during a syscall/interrupt
struct trapframe { int syscall_num = 0; };

// process control block (PCB)
struct proc {
    int pid = 0;
    proc_state state = UNUSED;
    proc* parent = nullptr;

    // memory
    vector<uint8_t> mem;        // process memory
    vector<uint8_t> kstack;     // kernel stack for this process

    // execution and scheduling
    context ctx;                // saved registers for context switching
    trapframe tg;               // saved state for current interrupt/syscall
    string chan;                // event it's sleeping on
    bool killed = false;

    // filesystem
    vector<string> ofile;       // open files
    string cwd = "/";           // current working directory
};
```

When a process is stopped, its registers will be saved to the register context, so the OS can restores these registers to resume running. More about this will be available in **Context Switch** section.
