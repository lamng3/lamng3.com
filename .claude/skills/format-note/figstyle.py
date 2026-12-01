"""The house style for figures in the study notes (lamng3.com/notes/), as in Figure 1.1 of
_notes/parallel-algorithms/models-and-primitives.md and Figures 4.1 and 4.2 of
_notes/ostep/processes.md: outlines in currentColor, 12px labels, blue for the path that matters,
red for a fault or a failure, and nothing filled.

    import sys; sys.path.insert(0, ".claude/skills/format-note")
    from figstyle import Figure

    f = Figure("ostep-4-1", 640, 246, "What the figure shows, for screen readers")
    f.box(16, 24, 120, 54, "CPU", "Reads Page 1")
    f.box(236, 24, 168, 54, "Page Table", "Present = 0 (Missing)")
    f.arrow(136, 42, 234, 42, label="1. Lookup", at=(186, 35))
    f.arrow(404, 51, 470, 51, kind="fault", label="2. Fault", at=(438, 43))
    print(f.figure("Figure 4.1. The caption, in Lam's words."))

Every color is currentColor or one of the two accents, so a figure works in dark mode. Marker ids
start with the figure id, so two figures on one page never share one. The output has no blank
lines, because kramdown ends an HTML block at a blank line.
"""
import math

BLUE = "#2563eb"  # the path that matters
RED = "#dc2626"  # a fault or a failure
COLORS = {"plain": "currentColor", "path": BLUE, "fault": RED}


def _num(v):
    return f"{v:g}" if isinstance(v, float) else str(v)


class Figure:
    def __init__(self, fid, width, height, label):
        self.fid, self.width, self.height, self.label = fid, width, height, label
        self.parts = []

    # ---------- shapes ----------

    def text(self, x, y, s, size=12, anchor="middle", weight=None, color="currentColor", opacity=None):
        w = f' font-weight="{weight}"' if weight else ""
        o = f' fill-opacity="{opacity}"' if opacity else ""
        self.parts.append(f'<text x="{_num(x)}" y="{_num(y)}" text-anchor="{anchor}" font-size="{size}"{w} fill="{color}"{o}>{s}</text>')

    def box(self, x, y, w, h, title, sub=None, hot=False):
        """A node: a rounded box with a bold title and, below it, an optional grey subtitle."""
        self.parts.append(f'<rect x="{_num(x)}" y="{_num(y)}" width="{_num(w)}" height="{_num(h)}" rx="6" fill="none" {self._stroke(hot)}/>')
        if sub:
            self.text(x + w / 2, y + h / 2 - 5, title, 13, weight="600")
            self.text(x + w / 2, y + h / 2 + 13, sub, 11.5, opacity="0.75")
        else:
            self.text(x + w / 2, y + h / 2 + 4, title, 12)

    def circle(self, cx, cy, r, label, hot=False):
        """A state: a circle with a bold name."""
        self.parts.append(f'<circle cx="{_num(cx)}" cy="{_num(cy)}" r="{_num(r)}" fill="none" {self._stroke(hot)}/>')
        self.text(cx, cy + 4.5, label, 13, weight="600")

    def arrow(self, x1, y1, x2, y2, kind="plain", dashed=False, label=None, at=None, anchor="middle"):
        """An arrow from (x1, y1) to (x2, y2). kind is "plain", "path" (blue), or "fault" (red);
        a label goes at `at`, in the arrow's color."""
        color = COLORS[kind]
        width = "1.1" if kind == "plain" else "1.8"
        opacity = ' stroke-opacity="0.75"' if kind == "plain" else ""
        dash = ' stroke-dasharray="5 4"' if dashed else ""
        self.parts.append(
            f'<line x1="{_num(x1)}" y1="{_num(y1)}" x2="{_num(x2)}" y2="{_num(y2)}" stroke="{color}" stroke-width="{width}"'
            f'{opacity}{dash} marker-end="url(#{self.fid}-{kind})"/>'
        )
        if label:
            self.text(at[0], at[1], label, 12, anchor=anchor, color=color)

    def edge(self, a, b, r, kind="plain", **kw):
        """An arrow between two circles of radius r centered at a and b, edge to edge."""
        dx, dy = b[0] - a[0], b[1] - a[1]
        d = math.hypot(dx, dy)
        ux, uy = dx / d, dy / d
        self.arrow(round(a[0] + r * ux, 1), round(a[1] + r * uy, 1), round(b[0] - (r + 2) * ux, 1), round(b[1] - (r + 2) * uy, 1), kind, **kw)

    # ---------- output ----------

    def svg(self):
        defs = "".join(
            f'<marker id="{self.fid}-{k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="{6 if k == "plain" else 4.5}" '
            f'markerHeight="{6 if k == "plain" else 4.5}" orient="auto"><path d="M0 1L10 5L0 9z" fill="{c}"/></marker>'
            for k, c in COLORS.items()
        )
        return (
            f'<svg viewBox="0 0 {self.width} {self.height}" width="100%" style="max-width:{self.width}px" role="img" '
            f'aria-label="{self.label}"><defs>{defs}</defs>' + "".join(self.parts) + "</svg>"
        )

    def figure(self, caption):
        """The <figure> block to paste into a note: the SVG and its numbered caption."""
        return "<figure>\n" + self.svg() + "\n<figcaption>" + caption + "</figcaption>\n</figure>"

    def png(self, path):
        """A PNG preview through macOS Quick Look, to look at before publishing."""
        import os, subprocess, tempfile

        d = tempfile.mkdtemp()
        src = os.path.join(d, "fig.svg")
        with open(src, "w") as f:
            f.write(self.svg().replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" font-family="Helvetica" ', 1))
        subprocess.run(["qlmanage", "-t", "-s", "1400", "-o", d, src], capture_output=True)
        os.replace(src + ".png", path)
        return path

    def _stroke(self, hot):
        return f'stroke="{BLUE}" stroke-width="1.8"' if hot else 'stroke="currentColor" stroke-opacity="0.55" stroke-width="1.1"'
