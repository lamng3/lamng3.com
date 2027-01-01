// The homepage: the work and life sides, the dots, and what Lam chose to show.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const make = (tag, props = {}, ...kids) => {
    const el = Object.assign(document.createElement(tag), props);
    el.append(...kids);
    return el;
  };

  // ---------- the dots: 365 of them, the same ones on both sides ----------
  const audio = new Audio();
  let music = null; // the songs of this page, for an album that has one of them
  const cv = $("#dots");
  const g = cv.getContext("2d");
  const N = 365;
  const dots = Array.from({ length: N }, () => ({ x: 0, y: 0, r: 0, c: [0, 0, 0] }));
  let W = 0;
  let H = 0;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Work: a layered graph for vector search that spells LAM on every layer, with 16, 54 and 295 dots.
  // It is upside down on purpose: the search starts at the bottom and climbs (Lam, Jan 1, 2027).
  // Every dot of a layer is also in the one above it, and the links follow the strokes of the letters.
  const SIZES = [295, 54, 16];
  const TALL = 0.27; // the height of the letters, when the whole name is 1 wide
  const near = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const between = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  // The bottom layer: the corners of the letters, with a dot in the middle of each stem
  const points = "0,0 0,.5 0,1 .185,1 .265,1 .3208,.64 .42,0 .5192,.64 .575,1 .675,1 .675,.5 .675,0 .8375,.8 1,0 1,.5 1,1"
    .split(" ")
    .map((s) => s.split(","))
    .map(([x, y]) => [+x, y * TALL]);
  const strokes = "0-1 1-2 2-3 4-5 5-6 6-7 7-8 5-7 9-10 10-11 11-12 12-13 13-14 14-15".split(" ").map((s) => s.split("-").map(Number));
  // Each layer cuts the lines of the one below it with more dots, always where the gap is widest
  const cut = (lines, count) => {
    const parts = lines.map(([a, b]) => ({ a, b, long: Math.sqrt(near(points[a], points[b])), cuts: 1 }));
    for (let k = points.length; k < count; k++) parts.reduce((a, b) => (b.long / b.cuts > a.long / a.cuts ? b : a)).cuts++;
    return parts.flatMap(({ a, b, cuts }) => {
      const chain = [a];
      for (let k = 1; k < cuts; k++) chain.push(points.push(between(points[a], points[b], k / cuts)) - 1);
      return [...chain, b].slice(1).map((next, k) => [chain[k], next]);
    });
  };
  const middle = cut(strokes, SIZES[1]);
  const LINES = [cut(middle, SIZES[0]), middle, strokes.filter(([a, b]) => a + 2 !== b)]; // no bar in the lowest A, so the path writes all of it
  const layers = SIZES.map((count, level) => {
    const lines = LINES[level];
    const links = Array.from({ length: count }, () => []);
    const link = (i, j) => links[i].push(j) && links[j].push(i);
    for (const [i, j] of lines) link(i, j);
    // The shortest link joins one letter to the next. Only the search shows it.
    for (;;) {
      const joined = new Set([0]);
      for (const i of joined) for (const j of links[i]) joined.add(j);
      if (joined.size === count) break;
      let best = [9];
      for (const i of joined)
        for (let j = 0; j < count; j++) if (!joined.has(j) && near(points[i], points[j]) < best[0]) best = [near(points[i], points[j]), i, j];
      link(best[1], best[2]);
    }
    return { count, links, lines, first: SIZES.slice(0, level).reduce((a, b) => a + b, 0) };
  });
  const wide = () => Math.min(W - 12, H * 0.86);
  const place = (level, [x, y]) => [W / 2 + (x - 0.5) * wide(), H / 2 + ((level - 1) * 0.4 + y - TALL / 2) * wide()];
  // From the bottom layer up: always look next at the dot closest to the target, until none in the layer is closer
  function search(target) {
    const path = [];
    let here = 0;
    for (let level = 2; level >= 0; level--) {
      const { count, links } = layers[level];
      const off = (i) => near(points[i], target);
      let goal = 0;
      for (let i = 1; i < count; i++) if (off(i) < off(goal)) goal = i;
      const came = new Map([[here, -1]]);
      const open = [here];
      while (!came.has(goal)) {
        const next = open.reduce((a, b) => (off(b) < off(a) ? b : a));
        open.splice(open.indexOf(next), 1);
        for (const j of links[next]) if (!came.has(j)) open.push(j) && came.set(j, next);
      }
      const steps = [];
      for (let i = goal; i >= 0; i = came.get(i)) steps.unshift([level, i]);
      path.push(...steps);
      here = goal;
    }
    return path;
  }
  // Something to search for: of two random dots, the one further along the name
  const wish = () => {
    const [a, b] = [0, 1].map(() => points[Math.floor(random() * SIZES[0])]);
    return a[0] > b[0] ? a : b;
  };
  // The searches on show: the last one is current, and the ones before it are fading out
  let trails = [];

  // Life: line drawings made of the same dots. Each line is a pen and a path, on a page about 100 wide.
  const DRAWINGS = {
    noodles: [
      "a bowl of noodles",
      `
      ink M36.5 43.9 A42 8.5 0 0 0 8 52 A42 8.5 0 0 0 92 52 A42 8.5 0 0 0 57.5 43.7
      ink M8 52 C9 73 24 88 38 91 L62 91 C76 88 91 73 92 52
      ink M38 91 L39.5 96 L60.5 96 L62 91
      red M11.3 64 C27 74.5 73 74.5 88.7 64
      amber M38.5 55 C39.5 46 37.5 37 38.5 28 C39 23.5 43 23 43.5 27 C44.3 36 42.5 46 43.5 56
      amber M46 56 C47 46 45 36 45.5 26 C46 21.5 50 21 50.5 25 C51.3 36 49.5 46 50.5 56
      amber M53 56 C54 46 52 35 52.5 24 C53 19.5 57 19 57.5 23 C58.3 34 56.5 45 57.5 55
      amber M15 52.5 C19 48.5 22 56 26 52 C29 49 31.5 50 34.5 54
      amber M22 56.5 C26 54 29 58.5 33 57
      thin M63 52.5 a9.5 4.3 0 1 0 19 0 a9.5 4.3 0 1 0 -19 0 Z
      red M68.5 52.5 a4 2 0 1 0 8 0 a4 2 0 1 0 -8 0 Z
      brown M28 30.5 L35.5 28.5
      brown M60.5 21.7 L97 11.8
      brown M29 34.7 L36 32.9
      brown M60.8 26.3 L97.5 16.7
      steam M16 40 C12.5 35 19.5 31 16 26 C13.5 22 17.5 19 16 15
      steam M24 38 C20.5 33 27.5 29 24 24 C21.5 20 25.5 17 24 13
      `,
    ],
    mountains: [
      "mountains, the sun, and water",
      `
      red M62.5 36 A11 11 0 1 1 81.5 41
      ink M2 76 L17 57 L23 62 L43 28 L51 40 L56 36 L62.6 53
      ink M50 76 L66 52 L72 58 L81 44 L98 76
      pale M43 28 C41 36 46 42 43 50 C41 56 46 61 44 67
      pale M81 44 C79 50 83 55 81 61
      thin M34 43.3 L38 48 L42 43.5 L46.5 49 L50 45 L54.5 48.5 L60.5 43
      ink M2 76 L98 76
      water M12 82 L72 82
      water M28 88 L90 88
      water M40 94 L66 94
      `,
    ],
    headphones: [
      "headphones",
      `
      ink M15 57 L15 48 A35 36 0 0 1 85 48 L85 57
      thin M21 57 L21 48 A29 30 0 0 1 79 48 L79 57
      ink M14.5 61 C7.5 62 5 67 5 74 C5 81 7.5 86 14.5 87
      ink M85.5 61 C92.5 62 95 67 95 74 C95 81 92.5 86 85.5 87
      red M19 59 h1 a4 4 0 0 1 4 4 v22 a4 4 0 0 1 -4 4 h-2 a4 4 0 0 1 -4 -4 v-22 a4 4 0 0 1 4 -4 Z
      red M80 59 h2 a4 4 0 0 1 4 4 v22 a4 4 0 0 1 -4 4 h-2 a4 4 0 0 1 -4 -4 v-22 a4 4 0 0 1 4 -4 Z
      bar M34 70 V78
      bar M38 65 V83
      bar M42 68 V80
      bar M46 61 V87
      bar M50 56 V92
      bar M54 63 V85
      bar M58 59 V89
      bar M62 67 V81
      bar M66 70 V78
      `,
    ],
    writing: [
      "a pen writing Lam",
      `
      ink M4 64 C12 62 21 48 21 36 C21 29 16 28 14.5 35 C12 46 13.5 62 10 71 C8 76 2.5 75 3.5 71.5 C5 68 11 71 16 74 C20 76 23 75 27 68
      ink M40 58 C34 55.5 27.5 61 27 67.5 C26.5 75 34 75 38.5 66 L40.5 58 C39 66 38 74 43 73 C46 72 49 66 51 59
      ink M51 59 C51 64 50 69 49 74 C51 66 55 58 59 58 C63 58 61 67 60 74 C62 66 66 58 70 58 C74 58 71 67 71 70 C71 75 75 74 79 68
      brown M84.7 53.8 C81.3 56.3 80.4 61.7 79 68 C84.3 64.4 89 61.5 90 57.4 Z
      brown M80.1 66.3 L84 60.5
      blue M84.7 53.8 L88.8 45.6 L106.7 19.1 C109.8 15.2 116.4 19.7 114 24 L96.1 50.6 L90 57.4
      blue M88.8 45.6 L96.1 50.6
      blue M95.5 35.7 L102.8 40.6
      pale M3 86 L96 86
      `,
    ],
    tea: [
      "a cup of tea",
      `
      ink M20 44 a30 6.5 0 1 0 60 0 a30 6.5 0 1 0 -60 0 Z
      green M26 45.3 a24 4 0 1 0 48 0 a24 4 0 1 0 -48 0 Z
      ink M20 44 C21 66 32 80 42 82 L58 82 C68 80 79 66 80 44
      ink M42 82 L43 86 L57 86 L58 82
      ink M40 86 L10 86 C24 95 76 95 90 86 L60 86
      green M41 69 C41 59 50 55 61 55.5 C61 66 53 72.5 41 69 Z
      green M36.5 72.5 C43 69 49 65 55 60
      steam M40 34 C36.5 29 43.5 25 40 20 C37.5 16 41.5 13 40 9
      steam M50 32 C46.5 27 53.5 23 50 18 C47.5 14 51.5 11 50 7
      steam M60 34 C56.5 29 63.5 25 60 20 C57.5 16 61.5 13 60 9
      `,
    ],
    coffee: [
      "a cup of coffee",
      `
      ink M16 42 a28 6 0 1 0 56 0 a28 6 0 1 0 -56 0 Z
      brown M22 43.2 a22 3.7 0 1 0 44 0 a22 3.7 0 1 0 -44 0 Z
      ink M16 42 C16 66 22 82 34 86 L54 86 C66 82 72 66 72 42
      ink M71.5 49 C84 45 91 52 88 60.5 C85 69 75 72 68.5 71.5
      thin M71 54 C79 51 84 55 82 60 C80 65 75 66 69.5 65.5
      ink M31 86 L4 86 C18 95 70 95 84 86 L57 86
      brown M37 69 C33 63 38 55 45 54 C51 53 54 58 51 64 C48 70 41 73 37 69 Z
      brown M37 69 C40 63 48 63 49.5 55.5
      steam M34 32 C30.5 27 37.5 23 34 18 C31.5 14 35.5 11 34 7
      steam M44 30 C40.5 25 47.5 21 44 16 C41.5 12 45.5 9 44 5
      steam M54 32 C50.5 27 57.5 23 54 18 C51.5 14 55.5 11 54 7
      `,
    ],
  };
  // A pen: its color, and how heavy its line is. Steam and water sway, and the bars follow the music.
  const PENS = {
    ink: ["ink", 1],
    thin: ["ink", 0.75],
    pale: ["pale", 0.8],
    steam: ["pale", 0.8, "sway"],
    bar: ["pale", 0.8, "bar"],
    water: [[92, 128, 158], 0.8, "sway"],
    blue: [[92, 128, 158], 0.8],
    red: [[196, 92, 66], 0.8],
    amber: [[209, 148, 52], 0.8],
    brown: [[150, 104, 66], 0.8],
    green: [[116, 142, 88], 0.8],
  };
  let playing = null; // { title, beat }, where beat is how strong the bass is, 50 times a second
  // While a song plays: tea and coffee for the one made of them, and headphones for the others
  const subjects = () =>
    !playing ? ["noodles", "mountains", "headphones", "writing"] : /tea|coffee|trà|cà phê/i.test(playing.title) ? ["tea", "coffee"] : ["headphones"];
  const subject = () => subjects()[turn % subjects().length];
  const drawn = new Map();
  // The dots of a drawing, in the order it is drawn. They are spread evenly: each new one goes where the gap is widest.
  function picture(name) {
    if (drawn.has(name)) return drawn.get(name);
    const lines = DRAWINGS[name][1]
      .trim()
      .split("\n")
      .map((text) => {
        const [, pen, d] = text.trim().match(/^(\w+) (.+)$/);
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        const [color, weight, moves] = PENS[pen];
        return { path, color, weight, moves, long: path.getTotalLength(), gaps: 1, ends: d.endsWith("Z") ? 0 : 1 }; // a closed line ends where it began
      });
    const gap = (l) => l.long / l.weight / l.gaps;
    for (let k = lines.reduce((sum, l) => sum + l.gaps + l.ends, 0); k < N; k++) lines.reduce((a, b) => (gap(b) > gap(a) ? b : a)).gaps++;
    const step = Math.max(...lines.map(gap));
    const list = lines.flatMap((l) => {
      const half = l.path.getPointAtLength(l.long / 2).y;
      return Array.from({ length: l.gaps + l.ends }, (_, i) => {
        const { x, y } = l.path.getPointAtLength((l.long * i) / l.gaps);
        return { x, y, r: step * l.weight * 0.26, color: l.color, moves: l.moves, off: y - half };
      });
    });
    const [xs, ys] = [list.map((p) => p.x), list.map((p) => p.y)];
    const box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    drawn.set(name, { list, box });
    return drawn.get(name);
  }

  let turn = 0;
  let timer = 0;
  let frame = 0;
  let moved = -1e9;
  let side = "";
  const MORPH = { work: 1100, life: 1700 };
  const FADE = 700;
  const color = (name) => {
    const probe = make("i");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const c = getComputedStyle(probe)
      .color.match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number);
    probe.remove();
    return c;
  };
  let ink = [24, 24, 27];
  let line = "rgba(24,24,27,.09)";

  function goals() {
    if (side === "work") {
      const [light, dark] = [color("--dot"), color("--text")];
      const shade = [0.47, 0.14, 0].map((k) => light.map((c, i) => c + (dark[i] - c) * k)); // darker on the way up
      return layers.flatMap(({ count }, level) =>
        points.slice(0, count).map((p) => [...place(level, p), ([1.03, 1.6, 2][level] * wide()) / 260, shade[level]])
      );
    }
    const { list, box } = picture(subject());
    const size = Math.min((W - 12) / (box[1] - box[0]), (H - 24) / (box[3] - box[2]));
    const [light, dark] = [color("--dot"), color("--text")];
    const tone = { pale: light, ink: light.map((c, i) => c + (dark[i] - c) * 0.75) };
    return list.map((p) => [
      W / 2 + (p.x - (box[0] + box[1]) / 2) * size,
      H / 2 + (p.y - (box[2] + box[3]) / 2) * size,
      Math.max(0.9, p.r * size),
      tone[p.color] || p.color,
      p.moves,
      p.off * size,
    ]);
  }
  // Send every dot to a place on the same part of the canvas, so they do not all cross
  const strips = (list, x, y) => {
    const order = list.map((_, i) => i).sort((a, b) => x(list[a]) - x(list[b]));
    const cut = Math.ceil(Math.sqrt(N));
    return Array.from({ length: cut }, (_, i) => order.slice(i * cut, (i + 1) * cut).sort((a, b) => y(list[a]) - y(list[b]))).flat();
  };
  let owner = []; // which dot stands on place i
  function arrange(jump) {
    const to = goals();
    const now = performance.now();
    settle(now);
    const from = strips(
      dots,
      (d) => d.x,
      (d) => d.y
    );
    const aim = strips(
      to,
      (t) => t[0],
      (t) => t[1]
    );
    owner = [];
    from.forEach((d, i) => {
      const dot = dots[d];
      const t = to[aim[i]];
      owner[aim[i]] = dot;
      dot.from = { x: dot.x, y: dot.y, r: dot.r, c: dot.c };
      dot.to = { x: t[0], y: t[1], r: t[2], c: t[3], moves: t[4], off: t[5] };
      dot.wait = side === "work" ? random() * 0.35 : (aim[i] / N) * 0.55; // a picture is drawn line by line
    });
    moved = jump || calm ? -1e9 : now;
    trails = [];
    if (side === "work") seek([1, 0], { wait: 700, pace: 3000 }); // the first one climbs to the top of the M
    cv.setAttribute(
      "aria-label",
      side === "work"
        ? "LAM, spelled by the dots of a graph in three layers, and the path a vector search takes through it"
        : `Dots that draw ${DRAWINGS[subject()][0]}`
    );
    run();
  }
  function settle(now) {
    const t = Math.min(1, (now - moved) / MORPH[side]);
    for (const d of dots) {
      if (!d.to) continue;
      const k = Math.max(0, Math.min(1, (t - d.wait) / (1 - d.wait)));
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
      d.x = d.from.x + (d.to.x - d.from.x) * e;
      d.y = d.from.y + (d.to.y - d.from.y) * e;
      d.r = d.from.r + (d.to.r - d.from.r) * e;
      d.c = d.from.c.map((c, i) => c + (d.to.c[i] - c) * e);
    }
    return t;
  }
  function seek(target, { wait = 0, pace = 2400 } = {}) {
    const began = performance.now() + (calm ? 0 : wait);
    if (calm) trails = [];
    const last = trails[trails.length - 1];
    if (last) last.gone = began;
    trails.push({ path: search(target), began, pace: calm ? 0 : pace, reached: [] });
    run();
  }
  function draw(now) {
    const t = settle(now);
    g.clearRect(0, 0, W, H);
    const on = side === "work" && owner.length ? Math.max(0, (t - 0.75) * 4) : 0;
    const spot = ([level, i]) => owner[layers[level].first + i];
    if (on) {
      g.globalAlpha = on;
      g.strokeStyle = `rgb(${ink})`;
      g.lineWidth = 1;
      layers.forEach(({ lines }, level) => {
        g.globalAlpha = on * [0.1, 0.16, 0.2][level];
        g.beginPath();
        for (const [i, j] of lines) {
          const [a, b] = [spot([level, i]), spot([level, j])];
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
        }
        g.stroke();
      });
    }
    g.globalAlpha = 1;
    const bounce = !calm && side === "life" && playing ? playing.beat?.[Math.floor(audio.currentTime * 50)] ?? 0 : 0;
    let alive = false; // whether a part of the picture keeps moving
    for (const d of dots) {
      let [x, y] = [d.x, d.y - bounce * H * 0.02];
      if (d.to?.moves && !calm) {
        alive = true;
        if (d.to.moves === "sway") x += Math.sin(now / 750 + d.y / 13) * t * (1.5 + 3 * bounce);
        else y += d.to.off * t * (0.9 * bounce - 0.2 + 0.2 * Math.sin(now / 420 + d.to.x / 11));
      }
      g.fillStyle = `rgb(${d.c.map(Math.round)})`;
      g.beginPath();
      g.arc(x, y, d.r * (1 + bounce * 0.35), 0, 7);
      g.fill();
    }
    trails = trails.filter((s) => !s.gone || now < s.gone + FADE);
    let busy = false;
    for (const s of trails) {
      if (s.gone || now < s.began + s.pace) busy = true;
      if (!on || now < s.began) continue;
      const at = s.path.map(spot);
      const far = [0]; // how long the path is up to each of its dots
      for (let i = 1; i < at.length; i++) far.push(far[i - 1] + Math.hypot(at[i].x - at[i - 1].x, at[i].y - at[i - 1].y));
      const k = s.pace ? Math.min(1, (now - s.began) / s.pace) : 1;
      const head = far[far.length - 1] * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
      const strong = on * (s.gone ? Math.min(1, 1 - (now - s.gone) / FADE) : 1);
      g.strokeStyle = g.fillStyle = `rgb(${ink})`;
      g.lineJoin = "round";
      // The neighbors it compares at each dot light up for a moment
      if (s.pace)
        s.path.forEach(([level, dot], i) => {
          if (far[i] > head) return;
          const glow = 1 - (now - (s.reached[i] ??= now)) / 700;
          if (glow <= 0) return;
          busy = true;
          g.globalAlpha = strong * glow * 0.45;
          g.lineWidth = 1;
          g.beginPath();
          for (const other of layers[level].links[dot]) {
            const o = spot([level, other]);
            g.moveTo(at[i].x, at[i].y);
            g.lineTo(o.x, o.y);
          }
          g.stroke();
        });
      // Lines along the letters are dark, and the climbs between layers are light
      g.lineWidth = 1;
      for (const climb of [true, false]) {
        g.globalAlpha = strong * (climb ? 0.35 : 0.9);
        g.beginPath();
        for (let i = 1; i < at.length && far[i - 1] < head; i++) {
          if ((s.path[i][0] !== s.path[i - 1][0]) !== climb) continue;
          const part = Math.min(1, (head - far[i - 1]) / (far[i] - far[i - 1] || 1));
          g.moveTo(at[i - 1].x, at[i - 1].y);
          g.lineTo(at[i - 1].x + (at[i].x - at[i - 1].x) * part, at[i - 1].y + (at[i].y - at[i - 1].y) * part);
        }
        g.stroke();
      }
      // The dots on the path keep their size and turn dark, and a thin ring marks the one it was looking for
      g.globalAlpha = strong;
      const circle = (p, size) => {
        g.beginPath();
        g.arc(p.x, p.y, size, 0, 7);
      };
      at.forEach((p, i) => {
        const grown = s.pace ? Math.max(0, Math.min(1, (head - far[i]) / 14 + (i ? 0 : 1) + (k === 1 ? 1 : 0))) : 1;
        if (!grown) return;
        if (i === at.length - 1) {
          circle(p, 4.5 * grown);
          g.globalCompositeOperation = "destination-out";
          g.fill();
          g.globalCompositeOperation = "source-over";
          g.stroke();
        }
        circle(p, (p.r + 0.25) * grown);
        g.fill();
      });
    }
    g.globalAlpha = 1;
    return t < 1 || busy || alive || (side === "life" && !calm && !!playing?.beat);
  }
  let visible = true;
  function run() {
    if (frame || !W || !visible) return;
    const tick = (now) => {
      frame = 0;
      if (draw(now) && visible) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  const next = () => {
    if (side === "work") return seek(wish());
    turn++;
    arrange();
  };
  const wait = () => {
    clearInterval(timer);
    if (!calm) timer = setInterval(() => visible && !document.hidden && next(), side === "work" ? 4600 : 6000);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    run();
  }).observe(cv);
  new ResizeObserver(() => {
    const box = cv.getBoundingClientRect();
    if (!box.width || (box.width === W && box.height === H)) return;
    const first = !W;
    [W, H] = [box.width, box.height];
    const dpr = Math.min(2, devicePixelRatio || 1);
    [cv.width, cv.height] = [W * dpr, H * dpr];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (first)
      for (const d of dots) {
        d.x = W / 2 + (random() - 0.5) * W * 1.1;
        d.y = H / 2 + (random() - 0.5) * H * 1.1;
        d.c = color("--dot");
      }
    arrange(!first);
  }).observe(cv);

  // ---------- work and life ----------
  function show(name) {
    if (name === side) return;
    side = root.dataset.side = name;
    for (const a of document.querySelectorAll(".sides a"))
      if (a.hash === `#${name}`) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    ink = color("--text");
    line = `rgba(${ink},.1)`;
    if (W) arrange();
    wait();
    if (name === "life") load();
  }
  const fromHash = () => show(location.hash === "#life" ? "life" : "work");
  $(".sides").addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    e.preventDefault(); // no jump to an anchor, only a change of side
    history.replaceState(null, "", a.hash === "#life" ? a.hash : location.pathname);
    show(a.hash.slice(1));
  });
  addEventListener("hashchange", fromHash);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    ink = color("--text");
    line = `rgba(${ink},.1)`;
    arrange(true);
  });

  // ---------- what Lam chose to show ----------
  const SHELF = $("meta[name=shelf]").content;
  const MONTHS = "January February March April May June July August September October November December".split(" ");
  const month = (m) => (/^\d{4}-\d\d$/.test(m) ? `${MONTHS[m.slice(5) - 1]}\u00a0${m.slice(0, 4)}` : "");
  async function fields(id, ...names) {
    const r = await fetch(`${SHELF}${encodeURIComponent(id)}?${names.map((n) => "mask.fieldPaths=" + n).join("&")}`);
    if (r.status === 404) return names.map(() => null);
    if (!r.ok) throw new Error("BUSY");
    const found = (await r.json()).fields || {};
    return names.map((n) => found[n]?.bytesValue ?? found[n]?.stringValue ?? null);
  }
  const field = async (id, name) => (await fields(id, name))[0];
  const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  const pictures = new Map();
  const image = (id, name) => {
    const key = `${id}/${name}`;
    if (!pictures.has(key)) {
      const got = field(id, name).then((t) => {
        if (!t) throw new Error("NONE");
        return URL.createObjectURL(new Blob([bytes(t)], { type: "image/jpeg" }));
      });
      got.catch(() => pictures.delete(key));
      pictures.set(key, got);
    }
    return pictures.get(key);
  };
  const newest = (a, b) => (b.month || "").localeCompare(a.month || "") || b.at - a.at;
  let loading = null;
  const load = () =>
    (loading ||= field("index", "items").then(
      (text) => {
        const items = text ? JSON.parse(text) : [];
        songs(items.filter((x) => x.type === "song" && x.parts > 0).sort((a, b) => a.at - b.at));
        photos(items.filter((x) => x.type === "photo" && x.w > 0 && x.h > 0).sort(newest));
        letters(items.filter((x) => x.type === "letter").sort(newest));
        $("#soon").hidden = items.length > 0;
      },
      () => (loading = null) // tried again the next time this side is opened
    ));

  // Shows a photo's small copy, and then the medium one if it is drawn larger than the small one. Done once there is something to see.
  async function fill(holder) {
    const img = $("img", holder);
    img.src = await image(holder.dataset.id, "small");
    await img.decode();
    img.classList.add("on");
    if (holder.clientWidth * devicePixelRatio > img.naturalWidth * 1.1) sharpen(img, image(holder.dataset.id, "mid")).catch(() => {}); // older photos may have none
  }
  async function sharpen(img, found) {
    const src = await found;
    await make("img", { src }).decode();
    img.src = src;
  }
  // Where the browser can do it, the photo that was pressed grows into its new place, and shrinks back when it is closed
  const inView = (el) => el && el.getBoundingClientRect().bottom > 0 && el.getBoundingClientRect().top < innerHeight;
  function grow(from, change, to) {
    if (calm || !document.startViewTransition || !inView(from)) return change();
    from.style.viewTransitionName = "photo";
    let end = null;
    const moving = document.startViewTransition(async () => {
      from.style.viewTransitionName = "";
      await Promise.race([change(), new Promise((done) => setTimeout(done, 600))]);
      end = to();
      if (inView(end)) end.style.viewTransitionName = "photo";
    });
    moving.ready.catch(() => {}); // a page that is not being looked at changes at once
    moving.finished.catch(() => {}).then(() => end && (end.style.viewTransitionName = ""));
  }

  const KINDS = { food: "Food", scene: "Scenes", me: "Portraits" };
  let shown = [];
  let only = "";
  let at = 0;
  function photos(all) {
    const section = $("#photos");
    const room = $(".albums", section);
    const back = $(".back", section);
    try {
      $(".edit", section).hidden = !localStorage.getItem("board-here"); // only where Lam has opened the board
    } catch {
      // a browser that blocks storage shows no link
    }
    section.hidden = !all.length;
    const seen = new IntersectionObserver(
      (list) =>
        list.forEach((e) => {
          if (!e.isIntersecting) return;
          seen.unobserve(e.target);
          fill(e.target).catch(() => {});
        }),
      { rootMargin: "300px" }
    );
    const albums = new Map(); // photos that share an album name, the newest album first; "" holds those without one
    for (const p of all) albums.set(p.album || "", [...(albums.get(p.album || "") || []), p]);
    const last = 1e6; // the place of what was never moved
    const row = (name) => Math.min(...albums.get(name).map((p) => p.row ?? last)); // the order of the albums themselves
    const names = [...albums.keys()].filter(Boolean).sort((a, b) => row(a) - row(b));
    const place = (p) => p.pos ?? last; // the order Lam gave an album; photos that were never moved follow, newest first
    for (const name of names) albums.get(name).sort((a, b) => place(a) - place(b));
    const when = (list) => {
      const months = list.map((p) => p.month).sort();
      const [a, b] = [months[0], months.at(-1)];
      return a === b ? month(a) : `${a.slice(0, 4) === b.slice(0, 4) ? MONTHS[a.slice(5) - 1] : month(a)} – ${month(b)}`;
    };
    const tint = (p) => (/^#\w{6}$/.test(p.tint) ? p.tint : "");
    let columns = 0;
    let open = null; // the album that is open
    let spot = 0;
    const lay = () => {
      seen.disconnect();
      section.classList.toggle("open", open !== null);
      columns = room.clientWidth < 640 ? 2 : 3;
      const list = albums.get(open ?? "") || [];
      const has = Object.keys(KINDS).filter((k) => list.some((p) => p.kind === k));
      if (open === null || has.length < 2) only = "";
      shown = list.filter((p, i) => !only || p.kind === only || (open !== null && !i)); // an album always starts with its cover
      back.hidden = open === null;
      $("h2", section).hidden = open !== null;
      const kinds = make(
        "div",
        { className: "kinds" },
        ...has.map((k) => {
          const b = make("button", { type: "button", textContent: KINDS[k] });
          b.setAttribute("aria-pressed", k === only);
          b.onclick = () => {
            only = only === k ? "" : k;
            lay();
          };
          return b;
        })
      );
      if (open !== null && room.dataset.album === open) {
        // Only the photos change, so that the album's song plays on
        room.querySelector(".kinds")?.replaceWith(kinds);
        room.querySelector(".wall").replaceWith(wall(shown.slice(1), alike(list)));
        return;
      }
      if (open === null) delete room.dataset.album;
      else room.dataset.album = open;
      room.replaceChildren(
        ...(open === null
          ? [
              ...(names.length ? [make("div", { className: "covers" }, ...names.map(cover))] : []),
              ...(names.length && list.length ? [make("h3", { textContent: "More photos" })] : []),
              ...(list.length ? [wall(shown, () => false)] : []),
            ]
          : inside(list, has.length > 1 ? [kinds] : []))
      );
    };
    // A closed album: its cover, on two sheets of paper
    const cover = (name) => {
      const list = albums.get(name);
      const sheet = make("span", {}, make("img", { alt: "" }));
      sheet.dataset.id = list[0].id;
      sheet.style.background = tint(list[0]);
      seen.observe(sheet);
      const b = make("button", { type: "button", className: "pile" }, sheet);
      b.dataset.album = name;
      b.setAttribute("aria-label", `Open the album ${name}`);
      b.onclick = () => {
        spot = scrollY;
        history.pushState({ album: name }, ""); // so that Back closes the album
        turn(name);
      };
      const count = `${list.length} photo${list.length === 1 ? "" : "s"}`;
      return make("div", {}, b, make("h3", { textContent: name }), make("small", { textContent: `${count}, ${when(list)}` }));
    };
    const coverOf = (name) => $(`.pile[data-album="${CSS.escape(name)}"] span`, room);
    const turn = (name) => {
      const was = open;
      open = albums.has(name) ? name : null;
      only = "";
      const own = ownSong(songOf(albums.get(open)));
      if (own) music.open(own); // this runs from a tap, so the browser lets it start
      else music.close();
      if (box.open) box.close();
      const end = () => (open === null ? coverOf(was) : $(".lead button", room));
      const change = async () => {
        lay();
        if (open !== null) section.scrollIntoView();
        else scrollTo(0, spot);
        await fill(end()).catch(() => {});
      };
      grow(was === null ? coverOf(open) : $(".lead button", room), change, end);
    };
    back.onclick = () => (history.state?.album ? history.back() : turn(null));
    addEventListener("popstate", (e) => (e.state?.album ?? null) !== open && turn(e.state?.album ?? null));
    // An open album: what the photos have in common is written once, under its name
    const alike = (list) => (key) => list.every((p) => p[key] === list[0][key]);
    const inside = (list, kinds) => {
      const same = alike(list);
      const song = songOf(list);
      const line = [same("place") && list[0].place, when(list)].filter(Boolean).join(", ");
      return [
        make(
          "div",
          { className: "lead" },
          figure(list[0], same),
          make(
            "div",
            {},
            make("h3", { className: "name", textContent: open }),
            make("small", { textContent: line }),
            ...(ownSong(song) ? [music.row(ownSong(song))] : song ? [tune(song)] : []),
            ...kinds
          )
        ),
        wall(shown.slice(1), same),
      ];
    };
    // The song of an album is one of this page's songs ("song:" and its id), which starts when the album is opened,
    // or a YouTube video and the second it starts at. YouTube wants its video to be seen, and nothing is asked of it before a tap.
    const songOf = (list) => list?.find((p) => /^[\w-]{11}(@\d{1,5})?$/.test(p.tune) || (p.tune?.startsWith("song:") && music.has(p.tune.slice(5))));
    const ownSong = (p) => (p?.tune.startsWith("song:") ? p.tune.slice(5) : "");
    const tune = (p) => {
      const [id, from] = p.tune.split("@");
      const row = make("div", { className: "tune" });
      const start = make("button", { type: "button", textContent: p.tuneName || "Play the song" });
      const stop = make("button", { type: "button", className: "stop", textContent: "Stop" });
      const link = make("a", {
        href: `https://www.youtube.com/watch?v=${id}`,
        target: "_blank",
        rel: "noopener noreferrer",
        textContent: "Open in YouTube",
      });
      start.onclick = () => {
        music.close();
        audio.pause();
        const film = make("iframe", {
          title: p.tuneName || "The song of this album",
          allow: "autoplay; encrypted-media; fullscreen; picture-in-picture",
          referrerPolicy: "strict-origin-when-cross-origin", // YouTube does not play without knowing which site asks
        });
        const first = from ? `&start=${from}` : "";
        film.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&loop=1&playlist=${id}${first}`;
        row.replaceChildren(film, stop, link);
        stop.focus({ preventScroll: true });
      };
      stop.onclick = () => row.replaceChildren(start);
      row.append(start);
      return row;
    };
    const figure = (p, same) => {
      const b = make("button", { type: "button" }, make("img", { alt: "" }));
      b.dataset.id = p.id;
      b.setAttribute("aria-label", `Open the photo${p.place ? ` from ${p.place}` : ""}, ${month(p.month)}`);
      b.style.aspectRatio = `${+p.w} / ${+p.h}`;
      b.style.background = tint(p);
      b.onclick = () => {
        const change = async () => {
          const ready = turnTo(shown.indexOf(p));
          box.showModal();
          await ready;
        };
        grow(b, change, () => $("img", box));
      };
      seen.observe(b);
      const words = make(
        "p",
        {},
        same("place") ? "" : p.place || "",
        ...(same("month") ? [] : [make("small", { textContent: month(p.month) })]),
        ...(p.note ? [make("span", { textContent: p.note })] : [])
      );
      const f = make("div", { className: "figure" }, b, words);
      f.style.setProperty("--ratio", p.w / p.h);
      return f;
    };
    // Rows of three photos and of two by turns (two and one on a phone), in Lam's order. The photos of a row are equally tall.
    const wall = (list, same) => {
      const sizes = columns === 3 ? [3, 2] : [2, 1];
      const rows = [];
      for (let i = 0; i < list.length; ) {
        let n = sizes[rows.length % 2];
        if (columns === 3 && list.length - i - n === 1) n = 5 - n; // so that no photo is alone in the last row
        rows.push(make("div", {}, ...list.slice(i, i + n).map((p) => figure(p, same))));
        i += n;
      }
      return make("div", { className: columns === 3 ? "wall" : "wall narrow" }, ...rows);
    };
    if (albums.has(history.state?.album)) open = history.state.album; // a reload stays in the album
    lay();
    new ResizeObserver(() => room.clientWidth && (room.clientWidth < 640 ? 2 : 3) !== columns && lay()).observe(section);
  }
  const box = $("#photo");
  // Done once the small copy is there. The large one takes its place when it has arrived.
  async function turnTo(i) {
    at = (i + shown.length) % shown.length;
    const p = shown[at];
    const img = make("img", { alt: p.place || "" }); // a new one, so that the photo before it is never stretched
    $("img", box).replaceWith(img);
    box.style.setProperty("--ratio", p.w / p.h);
    img.style.background = /^#\w{6}$/.test(p.tint) ? p.tint : "";
    $("h3", box).textContent = p.place || "";
    $("time", box).textContent = month(p.month);
    $("p", box).textContent = p.note || "";
    $("span", box).textContent = `${at + 1} / ${shown.length}`;
    try {
      img.src = await image(p.id, "small");
      await img.decode();
    } catch {}
    sharpen(img, image(`${p.id}-full`, "data")).catch(() => {});
  }
  const shut = () => {
    const end = () => $(`.albums button[data-id="${shown[at].id}"]`);
    const change = async () => {
      box.close();
      end()?.scrollIntoView({ block: "nearest" });
    };
    grow($("img", box), change, end);
  };
  box.addEventListener("click", (e) => {
    if (e.target.dataset.turn) turnTo(at + +e.target.dataset.turn);
    if ("close" in e.target.dataset || e.target === box) shut();
  });
  box.addEventListener("cancel", (e) => {
    e.preventDefault(); // Escape closes it the same way
    shut();
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") turnTo(at + 1);
    if (e.key === "ArrowLeft") turnTo(at - 1);
  });
  let touch = [0, 0];
  box.addEventListener("touchstart", (e) => (touch = [e.touches[0].clientX, e.touches[0].clientY]), { passive: true });
  box.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touch[0];
    const dy = e.changedTouches[0].clientY - touch[1];
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) turnTo(at + (dx < 0 ? 1 : -1));
  });

  // How strong the bass is through a song (from 0 to 1, 50 times a second), and how loud each part of it is.
  // The sound itself is not changed.
  async function listen(blob) {
    const heard = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await blob.arrayBuffer());
    const wave = heard.getChannelData(0);
    const step = heard.sampleRate / 50;
    const beat = new Float32Array(Math.ceil(wave.length / step));
    const keep = 1 - Math.exp((-2 * Math.PI * 110) / heard.sampleRate);
    const parts = new Float32Array(200);
    let low = 0;
    for (let i = 0; i < wave.length; i++) {
      parts[Math.floor((i / wave.length) * 200)] += wave[i] ** 2;
      low += (wave[i] - low) * keep;
      const at = Math.floor(i / step);
      if (Math.abs(low) > beat[at]) beat[at] = Math.abs(low);
    }
    const top = beat.slice().sort()[Math.floor(beat.length * 0.97)] || 1;
    let fall = 0;
    const order = parts.slice().sort();
    return {
      beat: beat.map((v) => (fall = Math.max(Math.min(1, v / top) ** 2, fall * 0.82))),
      loud: parts.map((v) => order.indexOf(v) / 200), // against the other parts of the same song
    };
  }
  const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  function songs(all) {
    const list = $(".tracks");
    $("#music").hidden = !all.length;
    const files = new Map();
    let now = -1;
    let asked = 0;
    let awake = false;
    let album = false; // an open album started the music, so it repeats, and stops when the album is closed
    const heard = new Map();
    const real = () => audio.src && !audio.src.startsWith("data:");
    // The dots follow the song that is playing
    const dance = () => {
      const s = real() && !audio.paused ? all[now] : null;
      if ((s?.id ?? null) === (playing?.id ?? null)) return;
      playing = s && { id: s.id, title: s.title, beat: heard.get(s.id)?.beat };
      turn = 0;
      if (side === "life" && W) arrange();
      wait();
    };
    const paint = () =>
      [...list.children].forEach((li, i) => {
        const b = li.firstChild;
        const on = i === now && real() && !audio.paused;
        b.classList.toggle("on", on);
        b.setAttribute("aria-label", `${on ? "Pause" : "Play"} ${all[i].title}`);
        for (const other of document.querySelectorAll(`.tune [data-song="${all[i].id}"]`)) {
          other.classList.toggle("on", on);
          other.setAttribute("aria-label", b.getAttribute("aria-label"));
        }
      });
    // Below the song that was chosen: its loudness in dots, to drag or tap, and ten seconds back or forward
    const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    const wave = make("canvas");
    const slider = make("div", { className: "wave", tabIndex: 0 }, wave);
    const spent = make("time");
    const step = (by, text, label) => {
      const b = make("button", { type: "button", textContent: text, onclick: () => go(audio.currentTime + by) });
      b.setAttribute("aria-label", label);
      return b;
    };
    const deck = make(
      "div",
      { className: "deck" },
      slider,
      make("div", {}, spent, step(-10, "← 10 s", "Back 10 seconds"), step(10, "10 s →", "Forward 10 seconds"))
    );
    slider.setAttribute("role", "slider");
    slider.setAttribute("aria-label", "Place in the song");
    slider.setAttribute("aria-valuemin", 0);
    const long = () => (real() && audio.duration) || all[now]?.seconds || 0;
    function go(t) {
      if (!real() || !audio.duration) return;
      audio.currentTime = Math.max(0, Math.min(audio.duration - 0.1, t));
      where();
    }
    function where() {
      const w = slider.clientWidth;
      const h = slider.clientHeight;
      if (now < 0 || !w) return;
      const t = real() ? audio.currentTime : 0;
      spent.textContent = clock(t);
      slider.setAttribute("aria-valuemax", Math.round(long()));
      slider.setAttribute("aria-valuenow", Math.round(t));
      slider.setAttribute("aria-valuetext", `${clock(t)} of ${clock(long())}`);
      const dpr = Math.min(2, devicePixelRatio || 1);
      if (wave.width !== Math.round(w * dpr)) [wave.width, wave.height] = [Math.round(w * dpr), Math.round(h * dpr)];
      const pen = wave.getContext("2d");
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      pen.clearRect(0, 0, w, h);
      const loud = heard.get(all[now].id)?.loud;
      const count = Math.floor(w / 7);
      const [before, after] = [color("--text"), color("--dot")];
      for (let i = 0; i < count; i++) {
        const v = loud ? loud[Math.floor((i / count) * loud.length)] : 0;
        const rows = 1 + 2 * Math.round(v ** 1.4 * 3); // 1, 3, 5, or 7 dots
        pen.fillStyle = `rgb(${long() && (i + 0.5) / count < t / long() ? before : after})`;
        for (let k = 0; k < rows; k++) {
          pen.beginPath();
          pen.arc(3.5 + i * 7, h / 2 + (k - (rows - 1) / 2) * 7, 2.3, 0, 7);
          pen.fill();
        }
      }
    }
    let held = false;
    const under = (e) => {
      const box = slider.getBoundingClientRect();
      go(((e.clientX - box.left) / box.width) * long());
    };
    slider.addEventListener("pointerdown", (e) => {
      held = true;
      slider.setPointerCapture(e.pointerId);
      under(e);
    });
    slider.addEventListener("pointermove", (e) => held && under(e));
    for (const end of ["pointerup", "pointercancel"]) slider.addEventListener(end, () => (held = false));
    slider.addEventListener("keydown", (e) => {
      const to = { ArrowLeft: audio.currentTime - 5, ArrowRight: audio.currentTime + 5, Home: 0, End: long() }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      go(to);
    });
    new ResizeObserver(where).observe(slider);

    // Some browsers can play an MP3 while the rest of it is still on its way
    const Media = window.ManagedMediaSource || window.MediaSource;
    const flows = (s) => s.mime === "audio/mpeg" && s.parts <= 12 && !!Media?.isTypeSupported(s.mime);
    const once = (el, name) =>
      new Promise((yes, no) => (el.addEventListener(name, yes, { once: true }), el.addEventListener("error", no, { once: true })));
    async function flow(s, parts, mine) {
      const media = new Media();
      audio.disableRemotePlayback = true; // Safari asks for this
      audio.src = URL.createObjectURL(media);
      audio.play().catch(() => {});
      await once(media, "sourceopen");
      URL.revokeObjectURL(audio.src);
      const buffer = media.addSourceBuffer(s.mime);
      media.duration = s.seconds;
      for (const part of parts) {
        const data = await part;
        if (mine !== asked) return;
        buffer.appendBuffer(data);
        await once(buffer, "updateend");
      }
      if (media.readyState === "open") media.endOfStream();
    }
    async function play(i) {
      const s = all[(now = i % all.length)];
      const mine = ++asked;
      const b = list.children[now].firstChild;
      for (const other of list.children) other.firstChild.classList.remove("wait");
      b.after(deck);
      b.classList.add("wait");
      audio.pause();
      try {
        if (files.has(s.id)) {
          audio.src = files.get(s.id);
          await audio.play();
        } else {
          // Two pieces at a time, the first ones first
          const parts = [];
          for (let k = 0; k < s.parts; k++) {
            const get = () => (mine === asked ? field(`${s.id}-${k}`, "data") : null);
            parts[k] = (k < 2 ? Promise.resolve() : parts[k - 2]).then(get).then((text) => {
              if (!text) throw new Error("NONE");
              return bytes(text);
            });
            parts[k].catch(() => {});
          }
          if (flows(s)) flow(s, parts, mine).catch(() => {});
          else if (!awake) {
            // A phone lets only a tap start sound, and the song takes a moment to arrive
            audio.src = SILENCE;
            audio.play().catch(() => {});
          }
          awake = true;
          paint();
          const blob = new Blob(await Promise.all(parts), { type: s.mime || "audio/mpeg" });
          files.set(s.id, URL.createObjectURL(blob));
          listen(blob).then(
            (found) => {
              heard.set(s.id, found);
              if (playing?.id === s.id) playing.beat = found.beat;
              where();
              run();
            },
            () => {} // then the dots stay still
          );
          if (mine === asked && !flows(s)) {
            audio.src = files.get(s.id);
            await audio.play();
          }
        }
      } catch {
        if (mine === asked && !files.has(s.id)) {
          audio.pause();
          audio.removeAttribute("src"); // the next tap tries again
        }
      }
      if (mine !== asked) return;
      b.classList.remove("wait");
      if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: s.title, artist: "Lam Nguyen" });
      paint();
      where();
    }
    const press = (i) => {
      if (i !== now || !real()) play(i);
      else if (audio.paused) audio.play().catch(() => {});
      else audio.pause();
    };
    const find = (id) => all.findIndex((s) => s.id === id);
    music = {
      has: (id) => find(id) >= 0,
      open(id) {
        const i = find(id);
        if (i === now && real() && !audio.paused) return; // it is on already
        album = true;
        play(i);
      },
      close() {
        if (!album) return;
        album = false;
        asked++;
        audio.pause();
        list.children[now].firstChild.classList.remove("wait");
        if (!files.has(all[now].id)) audio.removeAttribute("src"); // it had not all arrived, so the next tap starts again
        paint();
      },
      row(id) {
        const b = make("button", { type: "button", textContent: all[find(id)].title });
        b.dataset.song = id;
        b.onclick = () => {
          album = true;
          press(find(id));
        };
        requestAnimationFrame(paint);
        return make("div", { className: "tune" }, b);
      },
    };
    list.replaceChildren(
      ...all.map((s, i) => {
        const b = make(
          "button",
          { type: "button" },
          make("b", { textContent: s.title }),
          make("i"),
          make("time", { textContent: s.seconds ? clock(s.seconds) : "" })
        );
        b.onclick = () => {
          album = false;
          press(i);
        };
        const li = make("li", {}, b);
        if (s.note) li.append(make("p", { textContent: s.note }));
        if (s.made)
          li.append(
            make("p", {
              className: "made",
              textContent: s.made
                .split("\n")
                .map((x) => x.replace(/ /g, "\u00a0"))
                .join(", "),
            })
          );
        return li;
      })
    );
    audio.onplay = audio.onpause = () => {
      if (!audio.paused) document.querySelector(".tune .stop")?.click(); // one song at a time
      paint();
      dance();
    };
    audio.onplaying = () => real() && list.children[now].firstChild.classList.remove("wait");
    audio.onwaiting = () => {
      const whole = files.get(all[now]?.id);
      if (!real()) return;
      if (!whole || audio.src === whole) return list.children[now].firstChild.classList.add("wait");
      // It has all arrived by now, so go on from the whole song
      const t = audio.currentTime;
      const go = !audio.paused;
      audio.src = whole;
      audio.currentTime = t;
      if (go) audio.play().catch(() => {});
    };
    audio.onended = () => real() && (album ? play(now) : all.length > 1 && play(now + 1));
    audio.ontimeupdate = audio.onseeked = () => real() && where();
    // The same from the lock screen of a phone, or the keys of a keyboard
    if ("mediaSession" in navigator)
      for (const [name, act] of Object.entries({
        seekbackward: () => go(audio.currentTime - 10),
        seekforward: () => go(audio.currentTime + 10),
        seekto: (e) => go(e.seekTime),
      }))
        try {
          navigator.mediaSession.setActionHandler(name, act);
        } catch {}
    paint();
  }

  // A text with an English version: the original comes first, and the reader chooses
  function tongues(show) {
    const box = make("div", { className: "kinds" });
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Language");
    for (const [lang, name] of [
      ["vi", "Tiếng Việt"],
      ["en", "English"],
    ]) {
      const b = make("button", { type: "button", lang, textContent: name, ariaPressed: String(lang === "vi") });
      b.addEventListener("click", () => {
        for (const other of box.children) other.ariaPressed = String(other === b);
        show(lang === "en");
      });
      box.append(b);
    }
    return box;
  }

  function letters(all) {
    $("#writing").hidden = !all.length;
    // A reflection that closes a year is dated December 31
    const date = (l) => (l.kind === "reflection" && /-12$/.test(l.month) ? `December\u00a031, ${l.month.slice(0, 4)}` : month(l.month));
    const vietnamese = (text) => /[ăâđêôơưạ-ỹ]/i.test(text);
    $(".pages").replaceChildren(
      ...all.map((l) => {
        const kind = l.kind === "letter" ? "Letter to myself" : "Reflection";
        const text = make("div", { className: "text" });
        const page = make(
          "details",
          {},
          make("summary", {}, make("b", { textContent: l.title || kind }), make("small", { textContent: date(l) })),
          text
        );
        page.addEventListener("toggle", async () => {
          if (!page.open || text.children.length) return;
          let words, en, by;
          try {
            [words, en, by] = await fields(l.id, "text", "en", "enNote");
          } catch {
            words = null;
          }
          if (words === null) return (page.open = false);
          const body = make("div");
          const show = (english) => {
            body.lang = english || !vietnamese(words) ? "en" : "vi";
            body.replaceChildren(
              ...(english ? en : words)
                .split(/\n+/)
                .filter((t) => t.trim())
                .map((textContent) => make("p", { textContent })),
              ...(english && by ? [make("small", { textContent: by })] : [])
            );
          };
          show(false);
          text.replaceChildren(...(en ? [tongues(show)] : []), body);
        });
        return page;
      })
    );
  }

  fromHash();
})();
