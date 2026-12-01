# frozen_string_literal: true

# Study notes (the notes collection, _notes/) write math as in LaTeX: $x$ inline, and $$ ... $$
# on lines of its own for a display. kramdown only knows $$ ... $$, so before a note is rendered
# it is rewritten:
#
# - Each $x$ becomes $$x$$. Code fences, code spans, and escaped dollars stay as they are, and
#   "costs $5 and $10" stays text. A $$x$$ that would start a block and end its line would be
#   read as a display, so its first dollar is escaped: kramdown drops the backslash and keeps the
#   math inline.
# - kramdown makes a table of any block whose first line has a |, so a | inside math becomes
#   \vert (which looks the same), and a | in prose is escaped unless its paragraph is a GFM table
#   (one with a delimiter row such as |---|).
#
# assets/js/notesmd.js does the same rewrite (normalize) for the notes editor. Keep the two in
# step; they are written to match line for line, and the tests compare them on random notes.
module NotesMath
  FENCE = /\A[ \t]*(`{3,}|~{3,})/
  FENCE_ONLY = /\A[ \t]*(`{3,}|~{3,})[ \t]*\n?\z/
  LEAD = /\A[ \t]*(?:>[ \t]?)*(?:(?:[-+*]|\d{1,9}[.)])[ \t]+)?\z/
  ITEM = /(?:[-+*]|\d{1,9}[.)])[ \t]+\z/
  BLANK_OR_QUOTE = /\A[ \t>]*\z/
  BLANK = /\A[ \t]*\z/
  DELIM_ROW = /\A[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*\z/
  HTML_LEAD = /\A[ \t]*</

  module_function

  # Split text into fenced code and the prose between: [[code?, text], ...].
  def pieces(text)
    out = []
    buf = +""
    code = false
    open = ""
    text.each_line do |line|
      if code
        buf << line
        c = FENCE_ONLY.match(line)
        if c && c[1][0] == open[0] && c[1].length >= open.length
          out << [true, buf]
          buf = +""
          code = false
        end
      else
        m = FENCE.match(line)
        if m
          out << [false, buf] unless buf.empty?
          buf = line.dup
          code = true
          open = m[1]
        else
          buf << line
        end
      end
    end
    out << [code, buf] unless buf.empty?
    out
  end

  def space?(c)
    c == " " || c == "\t" || c == "\n" || c == "\r"
  end

  def digit?(c)
    !c.nil? && c >= "0" && c <= "9"
  end

  def blank_at?(s, k)
    return false unless s[k] == "\n"

    j = k + 1
    j += 1 while j < s.length && (s[j] == " " || s[j] == "\t")
    j >= s.length || s[j] == "\n"
  end

  def code_end(s, i)
    j = i
    j += 1 while s[j] == "`"
    run = j - i
    k = j
    while k < s.length
      if s[k] == "`"
        e = k
        e += 1 while s[e] == "`"
        return e if e - k == run

        k = e
      elsif blank_at?(s, k)
        return -1
      else
        k += 1
      end
    end
    -1
  end

  def single_end(s, i)
    return -1 if i + 1 >= s.length || space?(s[i + 1]) || s[i + 1] == "$"

    k = i + 1
    while k < s.length
      c = s[k]
      if c == "\\"
        k += 2
        next
      end
      return -1 if blank_at?(s, k)
      return s[k + 1] != "$" && !space?(s[k - 1]) && !digit?(s[k + 1]) ? k : -1 if c == "$"

      k += 1
    end
    -1
  end

  def double_end(s, i)
    k = i + 2
    while k < s.length - 1
      if s[k] == "\\"
        k += 2
        next
      end
      return k if s[k] == "$" && s[k + 1] == "$"

      k += 1
    end
    -1
  end

  def spans(s)
    out = []
    i = 0
    while i < s.length
      c = s[i]
      if c == "\\"
        i += 2
      elsif c == "`"
        e = code_end(s, i)
        if e.positive?
          out << { start: i, end: e, code: true }
          i = e
        else
          i += 1 while s[i + 1] == "`"
          i += 1
        end
      elsif c != "$"
        i += 1
      elsif s[i + 1] == "$"
        d = double_end(s, i)
        if d.negative?
          i += 2
        else
          out << { start: i, end: d + 2, tex: s[(i + 2)...d], double: true }
          i = d + 2
        end
      else
        k = single_end(s, i)
        if k.negative?
          i += 1
        else
          out << { start: i, end: k + 1, tex: s[(i + 1)...k], double: false }
          i = k + 1
        end
      end
    end
    out
  end

  def line_start(s, i)
    return 0 if i.zero?

    idx = s.rindex("\n", i - 1)
    idx.nil? ? 0 : idx + 1
  end

  def line_end(s, i)
    s.index("\n", i) || s.length
  end

  def block_start?(s, i, first)
    a = line_start(s, i)
    lead = s[a...i]
    return false unless LEAD.match?(lead)
    return true if ITEM.match?(lead)
    return first if a.zero?

    BLANK_OR_QUOTE.match?(s[line_start(s, a - 1)...(a - 1)])
  end

  def ends_line?(s, e)
    BLANK.match?(s[e...line_end(s, e)])
  end

  # For every position of s, whether its paragraph (lines between blank lines) is a GFM table.
  def table_lines(s)
    lines = s.split("\n", -1)
    flags = []
    start = 0
    close = lambda do |finish|
      table = (start...finish).any? { |j| lines[j].include?("|") && DELIM_ROW.match?(lines[j]) }
      (start...finish).each { |k| flags[k] = table }
    end
    lines.each_with_index do |line, j|
      next unless BLANK.match?(line)

      close.call(j)
      flags[j] = false
      start = j + 1
    end
    close.call(lines.length)
    at = []
    line = 0
    (0..s.length).each do |i|
      at[i] = flags[line]
      line += 1 if s[i] == "\n"
    end
    at
  end

  def escape_pipes(s, a, b, in_table)
    out = +""
    i = a
    while i < b
      c = s[i]
      if c == "\\"
        out << s[i, 2]
        i += 2
        next
      end
      out << (c == "|" && !in_table[i] && !HTML_LEAD.match?(s[line_start(s, i)...i]) ? "\\|" : c)
      i += 1
    end
    out
  end

  def vert(tex)
    out = +""
    i = 0
    while i < tex.length
      c = tex[i]
      if c == "\\"
        out << tex[i, 2]
        i += 2
        next
      end
      out << (c == "|" ? "\\vert " : c)
      i += 1
    end
    out
  end

  def normalize(text)
    pieces(text).each_with_index.map do |(code, s), n|
      next s if code

      in_table = table_lines(s)
      out = +""
      last = 0
      spans(s).each do |m|
        out << escape_pipes(s, last, m[:start], in_table)
        if m[:code]
          out << s[m[:start]...m[:end]]
        elsif m[:double]
          out << "$$" << vert(m[:tex]) << "$$"
        else
          out << (block_start?(s, m[:start], n.zero?) && ends_line?(s, m[:end]) ? "\\$$" : "$$") << vert(m[:tex]) << "$$"
        end
        last = m[:end]
      end
      out << escape_pipes(s, last, s.length, in_table)
    end.join
  end
end

if defined?(Jekyll::Hooks)
  Jekyll::Hooks.register :documents, :pre_render do |doc|
    next unless doc.collection.label == "notes"

    doc.content = NotesMath.normalize(doc.content)
    # Tells _layouts/default.liquid that this page's math is already in \( \) and \[ \], so KaTeX
    # can drop its single-$ delimiter there. A build without plugins keeps the delimiter.
    doc.data["math_rewritten"] = true
  end
end
