---
layout: notebook
title: "Operating Systems: Three Easy Pieces"
by: "Remzi H. Arpaci-Dusseau and Andrea C. Arpaci-Dusseau"
source: https://pages.cs.wisc.edu/~remzi/OSTEP/
source_label: The book
description: "Notes on Operating Systems: Three Easy Pieces, one page per chapter."
permalink: /notes/ostep/
started: 2026-12-01
toc: false
# The chapters, numbered as in the book (version 1.10). The dialogues and summaries are left out.
parts:
  - title: Introduction
    chapters:
      - { n: 2, slug: introduction, title: "Introduction", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/intro.pdf" }
  - title: Virtualization
    chapters:
      - { n: 4, slug: processes, title: "Processes", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf" }
      - { n: 5, slug: process-api, title: "Process API", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf" }
      - { n: 6, slug: direct-execution, title: "Direct Execution", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-mechanisms.pdf" }
      - { n: 7, slug: cpu-scheduling, title: "CPU Scheduling", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf" }
      - { n: 8, slug: multi-level-feedback, title: "Multi-level Feedback", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched-mlfq.pdf" }
      - { n: 9, slug: lottery-scheduling, title: "Lottery Scheduling", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched-lottery.pdf" }
      - { n: 10, slug: multi-cpu-scheduling, title: "Multi-CPU Scheduling", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched-multi.pdf" }
      - { n: 13, slug: address-spaces, title: "Address Spaces", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-intro.pdf" }
      - { n: 14, slug: memory-api, title: "Memory API", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-api.pdf" }
      - { n: 15, slug: address-translation, title: "Address Translation", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-mechanism.pdf" }
      - { n: 16, slug: segmentation, title: "Segmentation", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-segmentation.pdf" }
      - { n: 17, slug: free-space-management, title: "Free Space Management", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-freespace.pdf" }
      - { n: 18, slug: paging, title: "Introduction to Paging", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-paging.pdf" }
      - { n: 19, slug: tlbs, title: "Translation Lookaside Buffers", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-tlbs.pdf" }
      - { n: 20, slug: advanced-page-tables, title: "Advanced Page Tables", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-smalltables.pdf" }
      - { n: 21, slug: swapping-mechanisms, title: "Swapping: Mechanisms", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys.pdf" }
      - { n: 22, slug: swapping-policies, title: "Swapping: Policies", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys-policy.pdf" }
      - { n: 23, slug: complete-vm-systems, title: "Complete VM Systems", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/vm-complete.pdf" }
  - title: Concurrency
    chapters:
      - { n: 26, slug: threads, title: "Concurrency and Threads", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-intro.pdf" }
      - { n: 27, slug: thread-api, title: "Thread API", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-api.pdf" }
      - { n: 28, slug: locks, title: "Locks", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf" }
      - { n: 29, slug: locked-data-structures, title: "Locked Data Structures", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks-usage.pdf" }
      - { n: 30, slug: condition-variables, title: "Condition Variables", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-cv.pdf" }
      - { n: 31, slug: semaphores, title: "Semaphores", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-sema.pdf" }
      - { n: 32, slug: concurrency-bugs, title: "Concurrency Bugs", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf" }
      - { n: 33, slug: event-based-concurrency, title: "Event-based Concurrency", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-events.pdf" }
  - title: Persistence
    chapters:
      - { n: 36, slug: io-devices, title: "I/O Devices", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/file-devices.pdf" }
      - { n: 37, slug: hard-disk-drives, title: "Hard Disk Drives", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/file-disks.pdf" }
      - { n: 38, slug: raid, title: "Redundant Disk Arrays (RAID)", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/file-raid.pdf" }
      - { n: 39, slug: files-and-directories, title: "Files and Directories", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/file-intro.pdf" }
      - { n: 40, slug: file-system-implementation, title: "File System Implementation", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/file-implementation.pdf" }
      - { n: 41, slug: ffs, title: "Fast File System (FFS)", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/file-ffs.pdf" }
      - { n: 42, slug: journaling, title: "FSCK and Journaling", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/file-journaling.pdf" }
      - { n: 43, slug: lfs, title: "Log-structured File System (LFS)", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/file-lfs.pdf" }
      - { n: 44, slug: flash-ssds, title: "Flash-based SSDs", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/file-ssd.pdf" }
      - { n: 45, slug: data-integrity, title: "Data Integrity and Protection", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/file-integrity.pdf" }
      - { n: 48, slug: distributed-systems, title: "Distributed Systems", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/dist-intro.pdf" }
      - { n: 49, slug: nfs, title: "Network File System (NFS)", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/dist-nfs.pdf" }
      - { n: 50, slug: afs, title: "Andrew File System (AFS)", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/dist-afs.pdf" }
  - title: Security
    chapters:
      - { n: 53, slug: security, title: "Intro Security", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/security-intro.pdf" }
      - { n: 54, slug: authentication, title: "Authentication", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/security-authentication.pdf" }
      - { n: 55, slug: access-control, title: "Access Control", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/security-access.pdf" }
      - { n: 56, slug: cryptography, title: "Cryptography", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/security-crypto.pdf" }
      - { n: 57, slug: distributed-security, title: "Distributed", link: "https://pages.cs.wisc.edu/~remzi/OSTEP/security-distributed.pdf" }
---

Notes on the book, which is free to read online, one page per chapter as I read it. Each chapter's page links to its PDF.
