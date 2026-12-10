# Working notes

Lam Nguyen's site, hosted on Netlify. A profile, projects, a code library, and algorithm notes, in a white, minimal style modeled on ekzhang.com. There is no profile photo.

## Pages

- `_pages/about.md` is the homepage (`permalink: /`). Its "Notable work" list comes from projects with `notable: true` in `_data/projects.yml`.
- `_pages/projects.md` is /projects/, built from `_data/projects.yml` in the order listed there (research first, then tools; the page can also sort by date or stars). A project with no `links` shows no links or screenshot. Screenshots live in `assets/img/projects/` (960px JPEG). Refresh star counts with `scripts/update-stars.sh`.
- `_pages/resume.md` is /resume/: a simplified academic version of the PhD CV (`../phd_cv/phd/cv/main.tex`), in the same order: education with graduate and undergraduate technical coursework (course names from the CWRU transcript, including every technical course taken for credit; never grades, GPA or IDs), publications, talks, research and industry experience, teaching, awards, services, extracurriculars. Leave out the CV's phone number, references, and skills, and keep industry entries free of team names.
- The homepage text follows Lam's own wording and the framing of the PhD CV and statement of purpose: semantic data infrastructure for trustworthy AI agents. Keep edits to it small. Research interests are five one-line groups; keep each to one line on desktop (the vector search line nearly fills it). Vector search comes first, named broadly rather than as ANN search because it spans graph-based indexes (HNSW, DiskANN), partitioning (IVF), hardware-aware algorithms (GPUs included), and graph theory, the taxonomy of `../awesome-semantic-data-systems`. Algorithms is second: batch-dynamic graphs, tree search, and bandits (it replaced decision theory; keep tree search general rather than naming MCTS or UCT, and don't call the line parallel algorithms until there is parallel work to show). Semantic data is third, in the SoP's terms (dynamic knowledge bases, governance). The dream engine is MemCommit's offline dreaming pass. The intro applies methods from databases and algorithms to LLM reasoning. Keep the wording plain, with no metaphors (Lam, Nov 25, 2026).
- `_pages/library.md` is /library/, the code library. It is not in the nav; it is reached from its entry on /projects/ (slug `library`), and the nav highlights "projects" on library pages. `scripts/sync-library.py` generates `_data/library.yml` and `_pages/library/*.md` from `../competitive-programming` (lamng3/competitive-programming-notebook) and `../systems-notebook` (lamng3/systems-notebook), which share a layout; do not edit those by hand, rerun the script.
- `_layouts/default.liquid` holds the masthead (name, section name, lowercase nav) and the contact footer. `assets/js/pages.js` sorts projects, filters the library, and switches template tabs.
- `_pages/blog.md` is the Algorithms index, shown as "algorithms" in the nav. Its URLs stay under `/blog/` so existing links keep working: a card grid of topics with their last-updated dates, in the order of `_data/topics.yml`. Topic names stay generic, like cp-algorithms or the USACO Guide (Binary Search, Range Queries, Hashing), so each one can hold many techniques.
- `_pages/leetcode.md` is Selected LeetCode Problems. Each row's topic links into a topic page.
- Topic pages use `layout: post`. With no `date`, the layout shows "Updated" and `last_updated`.

## Topic pages (`_pages/topics/`)

The algorithm notes are grouped by technique, like cp-algorithms. One page per topic, at `/blog/<slug>/`. There are no dated posts.

Write for readers who like math: derivation-first, clearly motivated, and readable. Follow the thought process: the first instinct, why it fails, and the question that unblocks it.

```yaml
---
layout: post
title: "Topic Name"
description: "One or two sentences about the topic."
permalink: /blog/<slug>/
last_updated: YYYY-MM-DD
author: Lam Nguyen
toc:
  sidebar: right
---
```

- Each technique is one `## Title {#id}` section. Its subsections are `###`, so the table of contents lists techniques and their parts.
- The `{#id}` is a public link target. Do not rename it. `_redirects` and `_pages/leetcode.md` point at these ids.
- To add a technique: add a section to the topic page, bump `last_updated`, and add `{id, title}` under that topic in `_data/topics.yml`. A new topic needs a new page and a new entry in `_data/topics.yml`. Prepend a line to `_data/recent.yml` (date, title, topic, url) so it shows under Recent on the Algorithms index. Keep that list short; drop lines that are no longer current.
- Link between techniques with `/blog/<slug>/#<id>`, or `#<id>` within the same page.
- Quote `title` and `description`. A `: ` inside an unquoted YAML value breaks the page.
- `_redirects` maps the old dated post URLs (`/blog/2026/<slug>/`) to their sections. Keep it.

## Study notes (`_notes/`, /notes/)

The **notes** tab (`_pages/notes.md`) shows the books and courses Lam is studying as cards, like the Algorithms index: chapters with notes out of the total, and the date of the newest. Each is a folder of the `notes` collection. The nav's 0.95rem type and 1rem gaps keep its five tabs on one line beside every section name.

- **A book** is `_notes/<book>/index.md` (layout `notebook`, its own `permalink: /notes/<book>/`): quoted `title`, `by`, `source` and `source_label`, optional `practice`, `started` (orders the cards, newest first), `unit` (`chapter`, or `lecture` for a course), `toc: false`, and `parts`, each an optional `title` and `chapters` of `{ n, slug, title, link, date }` (`link` is the chapter's reading, `date` a lecture's date). The body is a short intro. The page lists every chapter, links the ones that have notes, and greys the rest. OSTEP lists the book's numbered chapters without the dialogues and summaries; CMSC 858N lists its 24 lectures from the course page.
- **A chapter** is `_notes/<book>/<slug>.md` (layout `note`, at `/notes/<book>/<slug>/`), with front matter `title` and `updated`. Its number and title come from the book's list. It has the topic pages' right-hand contents, and arrows to the nearest chapters that have notes.
- **Lam writes at `/notes/write/`** (`_pages/notes-write.html`, `assets/js/notes.js`): pick a book and a chapter, write Markdown, and read the preview beside it (one pane and a toggle on a phone). Every keystroke is saved in localStorage (`notes.draft.<book>/<slug>`). Publish commits the chapter straight to `main` through the GitHub API, with the paper desk's token (`papernotes.token`, shared because both pages are on lamng3.com), and sets `title` and `updated`. If the file changed on GitHub since the draft started, the editor asks whether to keep the draft or take the published version. Fenced code with a language (` ```cpp `) is colored in the preview as on the page: highlight.js finds the tokens and `highlightCode` in `notes.js` gives each the class Rouge would (`k`, `kt`, `s`, `c1`, …), so the `.highlight` rules in `site.css` color both. The lists come from `/notes/index.json` (`_pages/notes-index.json`). The page is `noindex` and disallowed in `robots.txt`; the write and edit links on note pages appear only in a browser that holds the token.
- **Math is written as in LaTeX**: `$x$` inline, `$$` on lines of their own around a display. kramdown only knows `$$`, so `_plugins/notes_math.rb` rewrites each note before it renders: `$x$` becomes `$$x$$` (with the first dollar escaped where kramdown would otherwise make a display), a `|` inside math becomes `\vert`, and a `|` in prose is escaped unless its paragraph is a GFM table, because kramdown makes a table of any block whose first line has a pipe. Code, `$$ ... $$`, and dollar amounts like `$5` stay as written. `assets/js/notesmd.js` does the same rewrite (`normalize`) and renders the preview (`render`, with marked and KaTeX); the two are written line for line, so change both. Notes skip Liquid (`render_with_liquid: false`), so `{{` in LaTeX is safe, and the plugin marks their pages so that KaTeX drops its single-`$` delimiter there. Math inside raw HTML (a `<figcaption>`, say) is not rendered; keep it to Markdown.
- `_notes/` and `_pages/notes-index.json` are in `.prettierignore`, because the editor commits notes as typed.
- **A new book** needs only its `index.md` with the chapter list; Claude can write it from the book's or course's table of contents. The editor can't add chapters that aren't in the list.
- **Lam writes the notes, in Lam's words.** When Lam asks to organize or format a published note, use the `format-note` skill (`.claude/skills/format-note/`, or `/format-note <book>/<chapter>`): divide it into sections, turn definitions into lists, and number the figures and redraw them in the house style, without changing, adding, or dropping a word of Lam's text. Write prose only when Lam asks for it; don't copy the source's material in, and don't write chapters ahead of Lam's notes.
- **Chapters read on their own and look alike**: a short list first (the lecture and its date, the reading, Lam's code), then the sections. Figures are inline SVG in a `<figure>` with a `<figcaption>`, drawn in `currentColor` so they work in dark mode, with `.claude/skills/format-note/figstyle.py`; tables, figures, and pseudocode (in ` ```text ` blocks) are numbered by chapter, as Table 1.2 and Algorithm 1.3; theorems are bold lead-ins (**Theorem 1.1 (Brent).**) followed by _Proof._ … ∎. Keep one notation per book (for CMSC 858N: work $W$, span $S$, processors $P$).
- **Practice code** lives in the systems notebook (`../systems-notebook`, lamng3/systems-notebook), in `notebook/parallel/<problem>/<algorithm>.cpp` (examples from the reading in `notebook/parallel/book/`, one file each, named for what it computes): one small program per algorithm that times it against a sequential version with `parbench::run` (`tools/parbench.h`), which checks every answer against the first. `cppar <algorithm>` times it on several thread counts, `cppar <algorithm> --check` checks it with sanitizers, and `cppar <problem>` runs the whole folder. Write it as production C++ (specific includes, `std::` names, no aliases like `ll`), with short comments. Add problems only as Lam reaches them, leave the `TODO`s for Lam, and review Lam's code when asked. A chapter links each file on GitHub and shows the code in a fenced block.
- The CMSC 858N notes were a LaTeX PDF until December 2026; `_redirects` sends the old PDF to `/notes/parallel-algorithms/`.

## Paper notes (`_papers/`, /papers/)

Notes on papers Lam reads, one file per paper at `_papers/<slug>.md`, published at `/papers/<slug>/` (layout `paper-note`, set by the `papers` collection in `_config.yml`). They are not in the public nav (it has five tabs, and a sixth would wrap the masthead onto two lines on section pages), and nothing on the site links to the desk: Lam opens `/papers/desk/` directly, so visitors see only the main work.

- **Writing happens at `/papers/desk/`**, a page that talks to the GitHub API from the browser with a fine-grained token Lam pastes in (Contents and Pull requests, read and write, this repository only; kept in localStorage). It is `noindex` and disallowed in `robots.txt`, but the token is what keeps it private: without push access the page can do nothing. Anyone else can only open a PR from a fork, and the desk ignores those.
- **Each draft is a branch `paper-notes/<slug>` with an open PR.** The desk saves every keystroke to localStorage first, and pushes to the branch on Save (⌘S), a minute after the last edit, and when the tab is hidden. If the branch moved (Claude pushed a write-up), it merges three ways (`mergeNotes` in `assets/js/papernotes.js`) and retries. Publish squash-merges the PR and deletes the branch; Discard closes it. Editing a published note opens a new PR.
- **Front matter**: quoted `title`, optional `description`, `authors`, `year`, `venue`, `link`, `status` (`reading`, `read`, `written`), `started`, `updated`, `ideas` (free text; they become the map's idea nodes and the index filters), `related` (other paper slugs), `bibtex` (the entry as pasted; the page shows it in a Cite box), and `stickies`: a list of `{text, kind, where, at}` with `kind` one of idea, question, quote, critique, todo. The body is the write-up.
- **BibTeX**: pasting an entry at the desk (when starting a paper, or in the details panel) fills title, authors as "First Last", year, venue, and link (`parseBibtex` in `assets/js/papernotes.js`). A Scholar or arXiv style key such as `dao2022flashattention` becomes the slug; otherwise the slug comes from the title, cut at a word boundary within 60 characters.
- **Stickies are Lam's own words.** Never edit, reorder, or delete them. `[[Name]]` in a sticky or the body links to the paper with that slug, or else to the idea; the desk adds such names to `related` or `ideas` when it saves.
- **Write-ups**: `/paper-note <slug or PR#>` (`.claude/commands/paper-note.md`) checks out the PR branch, writes the body from the stickies (Summary, Key ideas, Questions, Connections), and pushes to the same PR. Lam reviews and publishes from the desk.
- **The desk home** shows each open draft as a card with its status, latest sticky notes, and ideas (read from the PR branch, or from the browser when it has unsaved edits), then **To read**: the reading queue in `_data/reading.yml` (title, link, optional topic, added, bibtex), committed straight to `main` by the desk. Read later adds to it; Start notes turns an item into a draft and removes it. To add papers for Lam, append items there in the same shape. Every queue change rebuilds the site; the page never shows the queue publicly, but the file is readable on GitHub.
- `/papers/` is the index (filter by text and idea, `?idea=` preselects one), `/papers/map/` is the force-directed map (d3, from `/papers/graph.json`; open drafts join it, dashed, when the browser is signed in at the desk).
- `_papers/` and `_data/reading.yml` are in `.prettierignore` because the desk writes them; `netlify.toml` skips deploy previews for `paper-notes/*` branches, which get a commit a minute while Lam writes.
- Code: `assets/js/papernotes.js` (format, GitHub client, merge; also loads in Node for tests), `assets/js/desk.js`, `assets/js/papermap.js`, `assets/js/papers.js` (index filter and `[[links]]` on a note page).

## OntoDB

The OntoDB book, manual, and code are kept in step with this site. `SYNC.md` lists what to update, where, and in what order.

## Before committing

CI runs `npx prettier . --check` on every push, so a file Prettier would reformat fails the build. Run `npx prettier --write <changed files>` (or `npx prettier . --check` to see what fails) before every commit, and commit the formatted files. Markdown tables are the usual cause: Prettier realigns every row when one cell grows.
