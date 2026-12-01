/* Study notes: the Markdown that the notes editor previews and the site publishes.
   Math is written as in LaTeX: $x$ inline, and $$ ... $$ on lines of its own for a display.
   kramdown, which builds the site, only knows $$ ... $$, so _plugins/notes_math.rb rewrites a
   note before the build (see normalize below), and render() turns a note into the HTML the
   preview shows. normalize() here is the same rewrite as the plugin, line for line, and the
   tests check that the two agree. Works in the browser (window.NotesMD) and in Node (tests). */
(function (root) {
  "use strict";

  /* ---------- fenced code is never touched ---------- */

  // A line that opens a fence, at any indent (a fence inside a list item is indented),
  // and a line that is nothing but a fence, which can close one.
  var FENCE = /^[ \t]*(`{3,}|~{3,})/;
  var FENCE_ONLY = /^[ \t]*(`{3,}|~{3,})[ \t]*\n?$/;

  // Split text into fenced code and the prose between. Joining the pieces gives the text back.
  function pieces(text) {
    var out = [];
    var lines = text.match(/[^\n]*\n|[^\n]+$/g) || [];
    var buf = "";
    var code = false;
    var open = "";
    lines.forEach(function (line) {
      if (code) {
        buf += line;
        var c = FENCE_ONLY.exec(line);
        if (c && c[1][0] === open[0] && c[1].length >= open.length) {
          out.push({ code: true, text: buf });
          buf = "";
          code = false;
        }
      } else {
        var m = FENCE.exec(line);
        if (m) {
          if (buf) out.push({ code: false, text: buf });
          buf = line;
          code = true;
          open = m[1];
        } else buf += line;
      }
    });
    if (buf) out.push({ code: code, text: buf });
    return out;
  }

  /* ---------- code spans and math in a piece of prose ---------- */

  function isSpace(c) {
    return c === " " || c === "\t" || c === "\n" || c === "\r";
  }
  function isDigit(c) {
    return !!c && c >= "0" && c <= "9";
  }

  // Is s[k] a newline that starts a blank line (or the end of the text)?
  function blankAt(s, k) {
    if (s[k] !== "\n") return false;
    var j = k + 1;
    while (j < s.length && (s[j] === " " || s[j] === "\t")) j++;
    return j >= s.length || s[j] === "\n";
  }

  // The index just past the code span opened by the backticks at i, or -1 if it never closes.
  function codeEnd(s, i) {
    var j = i;
    while (s[j] === "`") j++;
    var run = j - i;
    var k = j;
    while (k < s.length) {
      if (s[k] === "`") {
        var e = k;
        while (s[e] === "`") e++;
        if (e - k === run) return e;
        k = e;
      } else if (blankAt(s, k)) return -1;
      else k++;
    }
    return -1;
  }

  // The closing $ of inline math opened by the $ at i, or -1. As in Pandoc, the opening $ has a
  // non-space after it, and the closing one a non-space before it and no digit after it. The
  // first $ after the opening one must close it, so "costs $5 and $10" stays text, and so does
  // the $5 in "$5 for $x$". Inline math never crosses a blank line.
  function singleEnd(s, i) {
    if (i + 1 >= s.length || isSpace(s[i + 1]) || s[i + 1] === "$") return -1;
    for (var k = i + 1; k < s.length; k++) {
      var c = s[k];
      if (c === "\\") {
        k++;
        continue;
      }
      if (blankAt(s, k)) return -1;
      if (c === "$") return s[k + 1] !== "$" && !isSpace(s[k - 1]) && !isDigit(s[k + 1]) ? k : -1;
    }
    return -1;
  }

  // The index of the $$ that closes the $$ at i, or -1.
  function doubleEnd(s, i) {
    for (var k = i + 2; k < s.length - 1; k++) {
      if (s[k] === "\\") {
        k++;
        continue;
      }
      if (s[k] === "$" && s[k + 1] === "$") return k;
    }
    return -1;
  }

  // Code spans and math in s, in order, skipping escaped characters:
  // {start, end, code: true} for a code span, {start, end, tex, double} for math.
  function spans(s) {
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === "\\") {
        i++;
        continue;
      }
      if (c === "`") {
        var e = codeEnd(s, i);
        if (e > 0) {
          out.push({ start: i, end: e, code: true });
          i = e - 1;
        } else while (s[i + 1] === "`") i++;
        continue;
      }
      if (c !== "$") continue;
      if (s[i + 1] === "$") {
        var d = doubleEnd(s, i);
        if (d < 0) {
          i++;
          continue;
        }
        out.push({ start: i, end: d + 2, tex: s.slice(i + 2, d), double: true });
        i = d + 1;
        continue;
      }
      var k = singleEnd(s, i);
      if (k < 0) continue;
      out.push({ start: i, end: k + 1, tex: s.slice(i + 1, k), double: false });
      i = k;
    }
    return out;
  }

  function mathIn(s) {
    return spans(s).filter(function (x) {
      return !x.code;
    });
  }

  /* ---------- where kramdown sees a math block ---------- */

  // What may come before a block on its line: indent, quote markers, and a list marker.
  var LEAD = /^[ \t]*(?:>[ \t]?)*(?:(?:[-+*]|\d{1,9}[.)])[ \t]+)?$/;
  var ITEM = /(?:[-+*]|\d{1,9}[.)])[ \t]+$/;

  function lineStartOf(s, i) {
    return i === 0 ? 0 : s.lastIndexOf("\n", i - 1) + 1;
  }
  function lineEndOf(s, i) {
    var n = s.indexOf("\n", i);
    return n < 0 ? s.length : n;
  }

  // Does a block start at s[i], as kramdown sees it? Only when s[i] is first on its line and the
  // line starts a list item, follows a blank line, or is the first line of the note (first is
  // true for the piece that opens the note). A line that continues a paragraph or a list item,
  // or comes straight after a heading or a code fence, is not a block start.
  function blockStart(s, i, first) {
    var a = lineStartOf(s, i);
    var lead = s.slice(a, i);
    if (!LEAD.test(lead)) return false;
    if (ITEM.test(lead)) return true;
    if (a === 0) return !!first;
    return /^[ \t>]*$/.test(s.slice(lineStartOf(s, a - 1), a - 1));
  }

  // Is the rest of the line after s[e] blank?
  function endsLine(s, e) {
    return /^[ \t]*$/.test(s.slice(e, lineEndOf(s, e)));
  }

  // Does a block end after s[e]: the rest of the line is blank and so is the next line?
  function endsBlock(s, e) {
    if (!endsLine(s, e)) return false;
    var n = lineEndOf(s, e);
    return n + 1 >= s.length || blankAt(s, n);
  }

  /* ---------- pipes: kramdown makes a table of any block whose first line has a | ---------- */

  // A GFM table needs a delimiter row such as |---|:--:|. Without one, a | is just a character.
  var DELIM_ROW = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

  // For every position of s, whether its paragraph (lines between blank lines) is a GFM table.
  function tableLines(s) {
    var lines = s.split("\n");
    var flags = [];
    var start = 0;
    function close(end) {
      var table = false;
      for (var j = start; j < end; j++) if (lines[j].indexOf("|") >= 0 && DELIM_ROW.test(lines[j])) table = true;
      for (var k = start; k < end; k++) flags[k] = table;
    }
    lines.forEach(function (line, j) {
      if (/^[ \t]*$/.test(line)) {
        close(j);
        flags[j] = false;
        start = j + 1;
      }
    });
    close(lines.length);
    var at = [];
    var line = 0;
    for (var i = 0; i <= s.length; i++) {
      at[i] = flags[line];
      if (s[i] === "\n") line++;
    }
    return at;
  }

  // Prose s[a..b): escape each | that is not in a table, or on a line of HTML.
  function escapePipes(s, a, b, inTable) {
    var out = "";
    for (var i = a; i < b; i++) {
      var c = s[i];
      if (c === "\\") {
        out += s.slice(i, i + 2);
        i++;
        continue;
      }
      if (c === "|" && !inTable[i] && !/^[ \t]*</.test(s.slice(lineStartOf(s, i), i))) out += "\\|";
      else out += c;
    }
    return out;
  }

  // Inside math, | becomes \vert, which looks the same and is never read as a table cell.
  function vert(tex) {
    var out = "";
    for (var i = 0; i < tex.length; i++) {
      var c = tex[i];
      if (c === "\\") {
        out += tex.slice(i, i + 2);
        i++;
        continue;
      }
      out += c === "|" ? "\\vert " : c;
    }
    return out;
  }

  /* ---------- the rewrite for kramdown ---------- */

  // Rewrite each $x$ as $$x$$, leaving code alone. A $$x$$ that would start a block and end its
  // line would be read as a display, so its first dollar is escaped: kramdown then drops the
  // backslash and keeps the math inline. Pipes are made safe as above.
  function normalize(text) {
    return pieces(text)
      .map(function (p, n) {
        if (p.code) return p.text;
        var s = p.text;
        var inTable = tableLines(s);
        var out = "";
        var last = 0;
        spans(s).forEach(function (m) {
          out += escapePipes(s, last, m.start, inTable);
          if (m.code) out += s.slice(m.start, m.end);
          else if (m.double) out += "$$" + vert(m.tex) + "$$";
          else out += (blockStart(s, m.start, n === 0) && endsLine(s, m.end) ? "\\$$" : "$$") + vert(m.tex) + "$$";
          last = m.end;
        });
        return out + escapePipes(s, last, s.length, inTable);
      })
      .join("");
  }

  /* ---------- the preview ---------- */

  var OPEN = "";
  var CLOSE = "";
  var HEADING_ID = /^(#{1,6}[ \t].*?)[ \t]+\{#[A-Za-z][\w-]*\}[ \t]*$/gm;
  var IAL_LINE = /^\{:[^}\n]*\}[ \t]*\n?/gm;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // HTML for a note, as the site will show it. Math becomes KaTeX: a $$ ... $$ that has its
  // paragraph to itself is a display, everything else is inline. kramdown's {#id} after a
  // heading and its {: ...} attribute lines are dropped.
  function render(text, libs) {
    var marked = (libs && libs.marked) || root.marked;
    var katex = (libs && libs.katex) || root.katex;
    var math = [];
    var src = pieces(text)
      .map(function (p, n) {
        if (p.code) return p.text;
        var s = p.text;
        var out = "";
        var last = 0;
        mathIn(s).forEach(function (m) {
          math.push({ tex: m.tex, display: m.double && blockStart(s, m.start, n === 0) && endsBlock(s, m.end) });
          out += s.slice(last, m.start) + OPEN + (math.length - 1) + CLOSE;
          last = m.end;
        });
        return (out + s.slice(last)).replace(HEADING_ID, "$1").replace(IAL_LINE, "");
      })
      .join("");
    var html = marked ? marked.parse(src, { gfm: true, breaks: false }) : "<pre>" + escapeHtml(src) + "</pre>";
    function tex(m) {
      if (!katex) return escapeHtml(m.display ? "$$" + m.tex + "$$" : "$" + m.tex + "$");
      return katex.renderToString(m.tex, { displayMode: m.display, throwOnError: false });
    }
    return html
      .replace(new RegExp("<p>" + OPEN + "(\\d+)" + CLOSE + "</p>", "g"), function (all, i) {
        var m = math[+i];
        return m.display ? tex(m) : "<p>" + tex(m) + "</p>";
      })
      .replace(new RegExp(OPEN + "(\\d+)" + CLOSE, "g"), function (all, i) {
        return tex(math[+i]);
      });
  }

  /* ---------- a note's file: front matter and body ---------- */

  // "---\n<yaml>---\n\n<body>" -> {front: "<yaml>", body: "<body>"}; no front matter -> front "".
  function splitFile(text) {
    var m = /^---[ \t]*\n([\s\S]*?\n)?---[ \t]*(?:\n|$)/.exec(text);
    if (!m) return { front: "", body: text };
    return { front: m[1] || "", body: text.slice(m[0].length).replace(/^\n/, "") };
  }

  function joinFile(front, body) {
    var b = String(body).replace(/\s+$/, "");
    return "---\n" + front + (front && !/\n$/.test(front) ? "\n" : "") + "---\n\n" + (b ? b + "\n" : "");
  }

  var api = {
    pieces: pieces,
    spans: spans,
    mathIn: mathIn,
    normalize: normalize,
    render: render,
    splitFile: splitFile,
    joinFile: joinFile,
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NotesMD = api;
})(typeof window !== "undefined" ? window : globalThis);
