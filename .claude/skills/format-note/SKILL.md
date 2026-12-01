---
name: format-note
description: Organize a study note Lam published at lamng3.com/notes/ into sections, lists, and numbered figures redrawn in the site's figure style, without changing Lam's words. Use when Lam asks to organize, format, clean up, or tidy a note or chapter they wrote.
argument-hint: "[<book>/<chapter> | <book>]"
---

# Format a study note

Format the study notes named by `$ARGUMENTS`: one chapter (`<book>/<chapter>`), a whole `<book>`, or, with nothing, every chapter Lam has published since it was last formatted. Lam writes these notes at `/notes/write/`, and they are Lam's own words: the job is format, never rewriting. The rules for the notes are in `CLAUDE.md` under "Study notes"; read them first.

## 1. Find the chapters

1. Run `git pull --rebase`. If the working tree has changes of its own, stop and say so.
2. With `<book>/<chapter>`, the file is `_notes/<book>/<chapter>.md`. With `<book>`, it is every chapter in `_notes/<book>/` except `index.md`. With nothing, it is each chapter whose last commit says "published from the notes editor".
3. Read the book's `index.md` for the chapter's number `n`. Figures and tables are numbered `n.1`, `n.2`, and so on.

## 2. Keep every word

- Never change, add, or drop a word of Lam's sentences: no rewording, no grammar or typo fixes, no new explanations. The one exception is an instruction Lam left in the text, such as "figure (number this)", which becomes "Figure 4.1".
- Keep the words of Lam's headings. Sentence case is fine (`Process States` becomes `Process states`).
- Keep math, code, and links exactly as typed.
- Keep an empty heading Lam left at the end: it is the section Lam is writing next.

## 3. Organize

- Use `##` for the chapter's main sections and `###` for their parts, so the contents sidebar reads like the chapter's outline. Add a heading where a run of paragraphs has none, and name it with Lam's own terms or the book's section title, as "Sharing the CPU" and "Loading a program" in `_notes/ostep/processes.md`.
- A run of `**Term:** definition` paragraphs becomes a list with the term in bold. So do lines that contrast cases, such as early and modern, or one state per line.
- Within a section, put a definition before the figure that uses it, and the figure before the sentences that walk through it. Don't move text to another section unless it plainly belongs there.
- Leave one blank line between blocks, no trailing spaces, and tables with aligned pipes.
- Code goes in a fenced block with a blank line before and after it, and the fence names its language (` ```cpp `, ` ```python `, ` ```bash `, or ` ```text ` for pseudocode), so the page and the editor's preview color it. Add the language when Lam left it off and it is plain which one it is. Never edit the code itself.

## 4. Figures

Every figure becomes a numbered `<figure>` in the house style, like Figure 1.1 of `_notes/parallel-algorithms/models-and-primitives.md` and Figures 4.1 and 4.2 of `_notes/ostep/processes.md`.

- Redraw Lam's SVG with `figstyle.py` in this folder (its usage is at the top of the file): outlines in `currentColor`, nothing filled, 12px labels, 13px bold node titles, blue `#2563eb` for the path that matters, and red `#dc2626` only for a fault or a failure. Never use `var(--accent)`, which is near-black on this site, or any other CSS variable. Keep Lam's layout and every label word for word. The helper keeps marker ids unique per figure and leaves no blank lines inside the block.
- The caption is `Figure n.k.` followed by Lam's own description: the SVG's `aria-label`, an image's alt text, or the sentence that introduces it. Add no claims.
- In the text, write "Figure n.k" only where Lam's text points at a figure.
- A screenshot or a photo (`![alt](src)`) stays an image, wrapped in a `<figure>` with a numbered caption.
- Preview each redraw with `Figure.png(path)`, and look at it before writing it in.

## 5. Check, then publish

1. Lam's words are unchanged. Diff the prose before and after at the word level (for example `difflib` over whitespace-split words), ignoring headings, list markers, emphasis, table pipes, and figures. The only differences may be the instructions from step 2.
2. The page renders. Build with Jekyll if it is set up; otherwise check that no `<figure>` sits inside a paragraph, that marker ids are unique on the page, and that the math still converts (`_plugins/notes_math.rb`).
3. Commit with a message like `Notes, <book title>, <n>. <title>: organized into sections, figures redrawn; Lam's wording unchanged.` and push to `main`.
4. Tell Lam to reload `/notes/write/`. If the editor says the published chapter changed, "Use the published version" takes the formatted one, and "Keep my draft" keeps Lam's unpublished edits but drops the formatting. So format right after Lam publishes.
