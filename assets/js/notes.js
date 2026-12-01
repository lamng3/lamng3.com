/* The notes editor at /notes/write/: Markdown with LaTeX math and a live preview. Every keystroke
   is saved in this browser (localStorage), and Publish commits the chapter to
   _notes/<book>/<chapter>.md on main, with the GitHub token the paper desk uses. The books and
   their chapter lists come from /notes/index.json; NotesMD (notesmd.js) renders the preview. */
(function () {
  "use strict";

  var PN = window.PaperNotes;
  var MD = window.NotesMD;
  var store = PN.store;
  var DRAFT = "notes.draft."; // + "<book>/<chapter>": {text, base, sha, front, at}
  var BACKUP = "notes.backup."; // + "<book>/<chapter>": the text a discard or a reload replaced
  var LAST = "notes.last"; // the chapter open last, and "notes.last.<book>" per book

  var ui = {};
  var books = [];
  var written = {}; // url -> true for chapters that had a page when the site was built
  var st = { book: null, ch: null, key: null, entry: null, d: null, busy: "", armed: false, saveTimer: 0, renderTimer: 0, mark: null };

  function $(id) {
    return document.getElementById(id);
  }

  /* ---------- books, chapters, and drafts ---------- */

  function bookBy(slug) {
    for (var i = 0; i < books.length; i++) if (books[i].slug === slug) return books[i];
    return null;
  }
  function chaptersOf(book) {
    var out = [];
    (book.parts || []).forEach(function (p) {
      (p.chapters || []).forEach(function (c) {
        out.push({ part: p.title || "", n: c.n, slug: c.slug, title: c.title, link: c.link || "" });
      });
    });
    return out;
  }
  function label(c) {
    return (c.n != null ? c.n + ". " : "") + c.title;
  }
  function pathOf(key) {
    return "_notes/" + key + ".md";
  }
  function urlOf(key) {
    return "/notes/" + key + "/";
  }

  // A draft is {text, base, sha, front}: text is what the editor holds, base the published body it
  // started from ("" if the chapter was never published), sha the published file's blob, and front
  // its front matter. A published chapter opened here is cached the same way, with text == base.
  function getDraft(key) {
    return store.get(DRAFT + key);
  }
  function putDraft(key, d) {
    d.at = Date.now();
    store.set(DRAFT + key, d);
  }
  function dirty(d) {
    return !!d && d.text !== d.base;
  }
  function published(key) {
    var d = key === st.key ? st.d : getDraft(key);
    return !!((d && d.sha) || written[urlOf(key)]);
  }

  /* ---------- the bar ---------- */

  function fillBooks() {
    ui.book.innerHTML = "";
    books.forEach(function (b) {
      ui.book.appendChild(new Option(b.title, b.slug));
    });
  }

  function fillChapters() {
    var b = bookBy(st.book);
    ui.chapter.innerHTML = "";
    var group = null;
    var part = null;
    chaptersOf(b).forEach(function (c) {
      var key = b.slug + "/" + c.slug;
      var d = key === st.key ? st.d : getDraft(key);
      var mark = dirty(d) ? "  ·  draft" : published(key) ? "  ✓" : "";
      var o = new Option(label(c) + mark, c.slug);
      if (c.part) {
        if (c.part !== part) {
          group = document.createElement("optgroup");
          group.label = c.part;
          ui.chapter.appendChild(group);
          part = c.part;
        }
        group.appendChild(o);
      } else ui.chapter.appendChild(o);
    });
    ui.chapter.value = st.ch;
    st.mark = markOf();
  }

  function markOf() {
    return dirty(st.d) ? "draft" : published(st.key) ? "published" : "";
  }

  function status() {
    var d = st.d;
    if (!d) return;
    var text;
    if (st.busy) text = st.busy;
    else if (dirty(d)) text = d.sha ? "Changes saved in this browser, not published" : "Draft saved in this browser, not published";
    else if (published(st.key)) text = "Published";
    else text = "Not written yet";
    ui.status.textContent = text;
    ui.publish.disabled = !!st.busy || !dirty(d);
    ui.discard.hidden = !dirty(d) || !!st.busy;
    ui.view.hidden = !published(st.key);
    ui.view.href = urlOf(st.key);
    ui.read.hidden = !st.entry.link;
    ui.read.href = st.entry.link || "#";
    ui.text.readOnly = !!st.busy && st.busy.indexOf("Loading") === 0;
    if (markOf() !== st.mark) fillChapters();
  }

  function setBusy(text) {
    st.busy = text || "";
    status();
  }

  function banner(msg, actions) {
    ui.banner.textContent = msg;
    (actions || []).forEach(function (a) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.textContent = a[0];
      b.addEventListener("click", a[1]);
      ui.banner.appendChild(b);
    });
    ui.banner.hidden = false;
  }
  function hideBanner() {
    ui.banner.hidden = true;
    ui.banner.textContent = "";
  }

  function disarm() {
    st.armed = false;
    ui.discard.removeAttribute("data-armed");
    ui.discard.textContent = "Discard changes";
  }

  /* ---------- the editor and the preview ---------- */

  function show() {
    if (ui.text.value !== st.d.text) ui.text.value = st.d.text;
    renderPreview();
    status();
  }

  function renderPreview() {
    clearTimeout(st.renderTimer);
    st.renderTimer = 0;
    var head = '<h1 class="nd-title">' + escapeHtml(label(st.entry)) + "</h1>";
    var text = st.d.text;
    try {
      ui.preview.innerHTML = head + (text.trim() ? MD.render(text) : '<p class="desk-empty">Nothing written yet.</p>');
      highlightCode(ui.preview);
    } catch (e) {
      ui.preview.textContent = "The preview failed: " + e.message;
    }
  }

  // Color fenced code the way the published page does. The site uses Rouge, which tags each
  // token with a short class (k, kt, s, c1, ...) that site.css colors; here highlight.js finds the
  // tokens, and each gets the class Rouge would give it, inside the same .highlight wrapper.
  var ROUGE = {
    keyword: "k",
    type: "kt",
    built_in: "nb",
    literal: "nb",
    string: "s",
    char: "se",
    "char.escape_": "se",
    comment: "c1",
    doctag: "c1",
    meta: "cp",
    number: "mi",
    title: "nf",
    "title.function_": "nf",
    "title.class_": "nc",
    operator: "o",
    punctuation: "p",
    variable: "n",
  };

  function highlightCode(root) {
    var hljs = window.hljs;
    root.querySelectorAll("pre > code").forEach(function (code) {
      var pre = code.parentNode;
      var lang = /language-([\w+#-]+)/.exec(code.className);
      if (hljs && lang && hljs.getLanguage(lang[1])) {
        code.innerHTML = hljs.highlight(code.textContent, { language: lang[1], ignoreIllegals: true }).value;
        // Document order visits a span before the spans inside it, so a preprocessor line is
        // already "cp" when its own keyword and file name come up.
        code.querySelectorAll("span[class]").forEach(function (span) {
          var key = span.className.replace(/hljs-/g, "").trim().split(/\s+/).join(".");
          var inMeta = span.parentNode.closest && span.parentNode.closest(".cp");
          var cls = inMeta ? { keyword: "cp", string: "cpf" }[key] || "" : ROUGE[key] || ROUGE[key.split(".")[0]] || "";
          span.className = cls;
        });
      }
      var wrap = document.createElement("div");
      wrap.className = "highlight";
      pre.className = "highlight";
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function onInput() {
    st.d.text = ui.text.value;
    clearTimeout(st.saveTimer);
    st.saveTimer = setTimeout(save, 250);
    if (!st.renderTimer) st.renderTimer = setTimeout(renderPreview, 120);
    disarm();
    status();
  }

  // Keep the draft. A chapter that was never published and holds nothing isn't kept.
  function save() {
    clearTimeout(st.saveTimer);
    st.saveTimer = 0;
    if (!st.key || !st.d) return;
    if (dirty(st.d) || st.d.sha) putDraft(st.key, st.d);
    else store.del(DRAFT + st.key);
  }

  function flush() {
    if (st.saveTimer) save();
  }

  // Tab indents by four spaces (a selection line by line), and Shift-Tab takes them back.
  function indent(out) {
    var ta = ui.text;
    var s = ta.selectionStart;
    var e = ta.selectionEnd;
    var v = ta.value;
    if (s === e && !out) {
      if (!document.execCommand || !document.execCommand("insertText", false, "    ")) ta.setRangeText("    ", s, e, "end");
    } else {
      var a = v.lastIndexOf("\n", s - 1) + 1;
      var lines = v.slice(a, e).split("\n");
      var res = lines
        .map(function (l) {
          return out ? l.replace(/^( {1,4}|\t)/, "") : "    " + l;
        })
        .join("\n");
      ta.setSelectionRange(a, e);
      if (!document.execCommand || !document.execCommand("insertText", false, res)) ta.setRangeText(res, a, e, "end");
      ta.setSelectionRange(a, a + res.length);
    }
    onInput();
  }

  /* ---------- opening a chapter ---------- */

  function open(bookSlug, chSlug) {
    flush();
    var b = bookBy(bookSlug) || books[0];
    if (!b) return;
    var chs = chaptersOf(b);
    if (!chs.length) return;
    var c =
      chs.filter(function (x) {
        return x.slug === chSlug;
      })[0] ||
      chs.filter(function (x) {
        return x.slug === store.get(LAST + "." + b.slug);
      })[0] ||
      chs[0];
    st.book = b.slug;
    st.ch = c.slug;
    st.key = b.slug + "/" + c.slug;
    st.entry = c;
    store.set(LAST, st.key);
    store.set(LAST + "." + b.slug, c.slug);
    if (decodeURIComponent(location.hash.slice(1)) !== st.key) history.replaceState(null, "", "#" + st.key);
    document.title = label(c) + " · Notes editor";
    ui.book.value = st.book;
    hideBanner();
    disarm();
    st.busy = "";
    var d = getDraft(st.key);
    st.d = d || { text: "", base: "", sha: null, front: "" };
    fillChapters();
    show();
    if (d) refresh(st.key);
    else if (written[urlOf(st.key)]) load(st.key);
  }

  // The published chapter, for a chapter this browser has no copy of.
  function load(key) {
    setBusy("Loading the published chapter…");
    PN.github
      .getFile(pathOf(key), "main")
      .then(function (r) {
        if (st.key !== key) return;
        setBusy("");
        if (!r) return;
        var f = MD.splitFile(r.text);
        st.d = { text: f.body, base: f.body, sha: r.sha, front: f.front };
        putDraft(key, st.d);
        show();
      })
      .catch(function (e) {
        if (st.key !== key) return;
        setBusy("");
        banner("Could not load the published chapter (" + e.message + "). Reload to try again.");
      });
  }

  // Has the published chapter moved on since this draft started (published from another browser,
  // or edited in the repository)? An unchanged draft follows it; a changed one asks.
  function refresh(key) {
    var d = st.d;
    if (!d.sha && !written[urlOf(key)]) return;
    PN.github
      .getFile(pathOf(key), "main")
      .then(function (r) {
        if (st.key !== key || st.d !== d || !r || r.sha === d.sha) return;
        var f = MD.splitFile(r.text);
        if (!dirty(d) || f.body === d.text) {
          d.text = d.base = f.body;
        } else if (f.body !== d.base) {
          conflict(key, f, r.sha);
          return;
        }
        d.sha = r.sha;
        d.front = f.front;
        putDraft(key, d);
        show();
      })
      .catch(function () {
        // Offline, or GitHub is down: the draft in this browser is all there is.
      });
  }

  function conflict(key, f, sha) {
    banner("The published chapter has changed since this draft started.", [
      [
        "Use the published version",
        function () {
          if (st.key !== key) return;
          store.set(BACKUP + key, { text: st.d.text, at: Date.now() });
          st.d.text = st.d.base = f.body;
          st.d.sha = sha;
          st.d.front = f.front;
          putDraft(key, st.d);
          hideBanner();
          show();
        },
      ],
      [
        "Keep my draft",
        function () {
          if (st.key !== key) return;
          st.d.base = f.body;
          st.d.sha = sha;
          st.d.front = f.front;
          putDraft(key, st.d);
          hideBanner();
          status();
        },
      ],
    ]);
  }

  /* ---------- publishing ---------- */

  // The chapter's front matter: its title from the chapter list and today's date, plus whatever
  // else the published file had.
  function frontFor(front, entry) {
    var old = {};
    if (front && window.jsyaml) {
      try {
        old = window.jsyaml.load(front, { schema: window.jsyaml.CORE_SCHEMA }) || {};
      } catch (e) {
        old = {};
      }
    }
    var fm = { title: entry.title, updated: PN.today() };
    Object.keys(old).forEach(function (k) {
      if (!(k in fm)) fm[k] = old[k];
    });
    if (window.jsyaml) return window.jsyaml.dump(fm, { schema: window.jsyaml.CORE_SCHEMA, lineWidth: -1 });
    return "title: " + JSON.stringify(fm.title) + "\nupdated: " + fm.updated + "\n";
  }

  function publish(retried) {
    var key = st.key;
    var d = st.d;
    if (st.busy || !dirty(d)) return;
    if (!PN.getToken()) {
      showSignin();
      return;
    }
    save();
    var book = bookBy(st.book);
    var front = frontFor(d.front, st.entry);
    var body = d.text;
    var message = "Notes, " + book.title + ", " + label(st.entry) + ": published from the notes editor.";
    setBusy("Publishing…");
    PN.github
      .putFile(pathOf(key), MD.joinFile(front, body), message, "main", d.sha || undefined)
      .then(function (r) {
        d.base = body;
        d.sha = r.sha;
        d.front = front;
        putDraft(key, d);
        written[urlOf(key)] = true;
        if (st.key !== key) return;
        setBusy("");
        banner("Published. The page updates once the site rebuilds, in a minute or two.");
      })
      .catch(function (e) {
        if (st.key === key) setBusy("");
        if (e.status === 401 || e.status === 403) {
          PN.setToken(null);
          who();
          showSignin("GitHub refused the token (" + e.message + "). Sign in again.");
          return;
        }
        if ((e.status === 409 || e.status === 422) && !retried) {
          // The file changed on GitHub, or exists already: publish over it only if its body is the
          // one this draft started from.
          return PN.github.getFile(pathOf(key), "main").then(function (r) {
            if (!r) return banner("Publishing failed: " + e.message + ". The draft is still saved in this browser.");
            var f = MD.splitFile(r.text);
            if (f.body === d.base) {
              d.sha = r.sha;
              d.front = f.front;
              putDraft(key, d);
              if (st.key === key) publish(true);
            } else if (st.key === key) conflict(key, f, r.sha);
          });
        }
        banner("Publishing failed: " + e.message + ". The draft is still saved in this browser.");
      });
  }

  function showSignin(msg) {
    ui.signin.hidden = false;
    ui.signinError.hidden = !msg;
    ui.signinError.textContent = msg || "";
    ui.token.focus();
  }

  function who() {
    ui.who.innerHTML = "";
    if (!PN.getToken()) return;
    ui.who.appendChild(document.createTextNode("Signed in to GitHub. "));
    var out = document.createElement("button");
    out.type = "button";
    out.className = "linklike";
    out.textContent = "Sign out";
    out.addEventListener("click", function () {
      PN.setToken(null);
      who();
    });
    ui.who.appendChild(out);
  }

  /* ---------- start ---------- */

  function route() {
    var h = decodeURIComponent(location.hash.slice(1)).split("/");
    if (h.length === 2 && bookBy(h[0])) open(h[0], h[1]);
    else {
      var last = String(store.get(LAST) || "").split("/");
      open(last[0], last[1]);
    }
  }

  function start() {
    [
      ["main", "nd-main"],
      ["loading", "nd-loading"],
      ["book", "nd-book"],
      ["chapter", "nd-chapter"],
      ["status", "nd-status"],
      ["read", "nd-read"],
      ["view", "nd-view"],
      ["toggle", "nd-toggle"],
      ["discard", "nd-discard"],
      ["publish", "nd-publish"],
      ["banner", "nd-banner"],
      ["signin", "nd-signin"],
      ["token", "nd-token"],
      ["signinError", "nd-signin-error"],
      ["panes", "nd-panes"],
      ["text", "nd-text"],
      ["preview", "nd-preview"],
      ["who", "nd-who"],
    ].forEach(function (p) {
      ui[p[0]] = $(p[1]);
    });

    ui.text.addEventListener("input", onInput);
    ui.text.addEventListener("keydown", function (ev) {
      if (ev.key === "Tab" && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
        ev.preventDefault();
        indent(ev.shiftKey);
      } else if (ev.key === "Escape") ui.text.blur();
    });
    ui.book.addEventListener("change", function () {
      open(ui.book.value, null);
    });
    ui.chapter.addEventListener("change", function () {
      open(st.book, ui.chapter.value);
    });
    ui.publish.addEventListener("click", function () {
      publish(false);
    });
    ui.discard.addEventListener("click", function () {
      if (!st.armed) {
        st.armed = true;
        ui.discard.setAttribute("data-armed", "");
        ui.discard.textContent = "Discard? Click again";
        return;
      }
      disarm();
      store.set(BACKUP + st.key, { text: st.d.text, at: Date.now() });
      st.d.text = st.d.base;
      save();
      show();
    });
    ui.toggle.addEventListener("click", function () {
      var on = ui.panes.classList.toggle("show-preview");
      ui.toggle.textContent = on ? "Write" : "Preview";
    });
    ui.signin.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var t = ui.token.value.trim();
      if (!t) return;
      PN.setToken(t);
      PN.github
        .whoami()
        .then(function (me) {
          if (!me.canPush) throw new Error("this token can't push to lamng3/lamng3.com");
          ui.token.value = "";
          ui.signin.hidden = true;
          who();
          publish(false);
        })
        .catch(function (e) {
          PN.setToken(null);
          showSignin("Sign-in failed: " + e.message + ".");
        });
    });
    document.addEventListener("keydown", function (ev) {
      if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && ev.key.toLowerCase() === "s") {
        ev.preventDefault();
        save();
        ui.status.textContent = "Saved in this browser";
        setTimeout(status, 1200);
      }
    });
    window.addEventListener("hashchange", route);
    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") flush();
    });

    fetch("/notes/index.json", { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status + " " + r.statusText);
        return r.json();
      })
      .then(function (j) {
        books = j.books || [];
        (j.written || []).forEach(function (u) {
          written[u] = true;
        });
        if (!books.length) throw new Error("no books yet");
        fillBooks();
        ui.loading.hidden = true;
        ui.main.hidden = false;
        who();
        route();
      })
      .catch(function (e) {
        ui.loading.textContent = "Could not load the list of notes: " + e.message + ".";
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
