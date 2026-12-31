// The beta homepage (/beta/): the work and life sides, the dots, and what Lam chose to show.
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
  const cv = $("#dots");
  const g = cv.getContext("2d");
  const N = 365;
  const dots = Array.from({ length: N }, () => ({ x: 0, y: 0, r: 0, c: [0, 0, 0], light: 0.3 + Math.random() }));
  let W = 0;
  let H = 0;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Work: a layered graph for vector search. Every dot of an upper layer is also in the layer below it.
  const SIZES = [285, 64, 16];
  const near = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const spread = (count) => {
    const found = [];
    while (found.length < count) {
      let best = null;
      let far = -1;
      for (let k = 0; k < 12; k++) {
        const p = [random(), random()];
        const d = Math.min(...found.map((q) => near(p, q)), 9);
        if (d > far) [best, far] = [p, d];
      }
      found.push(best);
    }
    return found;
  };
  const points = spread(SIZES[0]); // the first ones are far apart, so they make good upper layers
  const layers = SIZES.map((count, level) => {
    const own = points.slice(0, count);
    const links = own.map((p, i) =>
      own
        .map((q, j) => [near(p, q), j])
        .filter(([, j]) => j !== i)
        .sort((a, b) => a[0] - b[0])
        .slice(0, 6)
        .map(([, j]) => j)
    );
    links.forEach((list, i) => list.forEach((j) => links[j].includes(i) || links[j].push(i)));
    return { count, links, first: SIZES.slice(0, level).reduce((a, b) => a + b, 0) };
  });
  const place = (level, [u, v]) => {
    const wide = Math.min(W * 0.92, H * 1.45);
    const slant = wide * 0.24;
    const high = H * 0.2;
    return [W / 2 + (u - 0.5) * (wide - slant) + (0.5 - v) * slant, H * [0.8, 0.47, 0.17][level] + (v - 0.5) * high * [1.35, 1, 0.75][level]];
  };
  // From the top layer down, always step to the neighbor closest to the target
  function search(target) {
    const path = [];
    let at = 0;
    for (let level = 2; level >= 0; level--) {
      path.push([level, at]);
      for (;;) {
        const next = layers[level].links[at].reduce((a, b) => (near(points[b], target) < near(points[a], target) ? b : a), at);
        if (next === at) break;
        path.push([level, (at = next)]);
      }
    }
    return path;
  }
  let path = [];
  let began = 0;

  // Life: pictures made of the same dots
  const PICTURES = [
    ["🍜", "a bowl of noodles"],
    ["⛰️", "mountains"],
    ["🎧", "headphones"],
    ["✍️", "a hand writing"],
  ];
  // While a song plays: tea and coffee for the one made of them, and headphones for the others
  const CUPS = [
    ["🍵", "a cup of tea"],
    ["☕", "a cup of coffee"],
  ];
  let playing = null; // { title, beat }, where beat is how strong the bass is, 50 times a second
  const subjects = () => (!playing ? PICTURES : /tea|coffee|trà|cà phê/i.test(playing.title) ? CUPS : [PICTURES[2]]);
  const subject = () => subjects()[turn % subjects().length];
  const drawn = new Map();
  function picture(emoji) {
    if (drawn.has(emoji)) return drawn.get(emoji);
    const S = 132;
    const q = make("canvas", { width: S, height: S }).getContext("2d", { willReadFrequently: true });
    q.font = "104px sans-serif";
    q.textAlign = "center";
    q.textBaseline = "middle";
    q.fillText(emoji, S / 2, S / 2 + 6);
    const image = q.getImageData(0, 0, S, S).data;
    const ink = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (image[(y * S + x) * 4 + 3] > 140) ink.push([x, y]);
    if (ink.length < 900) return null;
    const xs = ink.map((p) => p[0]);
    const ys = ink.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const size = Math.max(x1 - x0, y1 - y0);
    const found = [];
    while (found.length < N) {
      let best = null;
      let far = -1;
      for (let k = 0; k < 14; k++) {
        const p = ink[Math.floor(random() * ink.length)];
        const d = Math.min(...found.map((o) => near(p, o)), 1e5);
        if (d > far) [best, far] = [p, d];
      }
      found.push(best);
    }
    const shape = {
      r: (0.5 * Math.sqrt(ink.length / N)) / size,
      dots: found.map(([x, y]) => {
        const around = ink.filter((p) => near(p, [x, y]) < 9); // the average color there
        const c = [0, 1, 2].map((k) => around.reduce((sum, p) => sum + image[(p[1] * S + p[0]) * 4 + k], 0) / around.length);
        return [(x - (x0 + x1) / 2) / size, (y - (y0 + y1) / 2) / size, c];
      }),
    };
    drawn.set(emoji, shape);
    return shape;
  }

  let turn = 0;
  let timer = 0;
  let frame = 0;
  let moved = -1e9;
  let side = "";
  const MORPH = 1100;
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
      const c = color("--dot");
      return layers.flatMap(({ count }, level) =>
        points.slice(0, count).map((p) => [...place(level, p), [1.9, 2.4, 3][level] * (W < 340 ? 0.85 : 1), c])
      );
    }
    const shape = picture(subject()[0]);
    if (!shape) return null;
    const size = Math.min(W * 0.8, H * 0.8);
    return shape.dots.map(([x, y, c]) => [W / 2 + x * size, H / 2 + y * size, Math.max(1.2, shape.r * size * 0.94), c]);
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
    if (!to) return;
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
      dot.to = { x: t[0], y: t[1], r: t[2], c: t[3] };
      dot.wait = random() * 0.35;
    });
    moved = jump || calm ? -1e9 : now;
    if (side === "work") seek(points[Math.floor(random() * SIZES[0])], 700);
    else path = [];
    cv.setAttribute(
      "aria-label",
      side === "work" ? "A graph in three layers, and the path a vector search takes through it" : `Dots in the shape of ${subject()[1]}`
    );
    run();
  }
  function settle(now) {
    const t = Math.min(1, (now - moved) / MORPH);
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
  function seek(target, wait = 0) {
    path = search(target);
    began = performance.now() + (calm ? -1e6 : wait);
    run();
  }
  function draw(now) {
    const t = settle(now);
    g.clearRect(0, 0, W, H);
    const on = side === "work" && owner.length ? Math.max(0, (t - 0.75) * 4) : 0;
    const spot = ([level, i]) => owner[layers[level].first + i];
    if (on) {
      g.globalAlpha = on;
      g.strokeStyle = line;
      g.lineWidth = 1;
      g.beginPath();
      layers.forEach(({ links }, level) =>
        links.forEach((list, i) =>
          list.slice(0, 3).forEach((j) => {
            const [a, b] = [spot([level, i]), spot([level, j])];
            g.moveTo(a.x, a.y);
            g.lineTo(b.x, b.y);
          })
        )
      );
      g.stroke();
    }
    g.globalAlpha = 1;
    const bounce = !calm && side === "life" && playing ? playing.beat?.[Math.floor(audio.currentTime * 50)] ?? 0 : 0;
    for (const d of dots) {
      g.fillStyle = `rgb(${d.c.map(Math.round)})`;
      g.beginPath();
      g.arc(d.x, d.y - bounce * H * 0.05 * d.light, Math.max(0, d.r * (1 + bounce * 0.3)), 0, 7);
      g.fill();
    }
    const steps = Math.max(0, Math.min(path.length - 1, (now - began) / 130));
    if (on && now > began) {
      g.strokeStyle = g.fillStyle = `rgb(${ink})`;
      g.lineWidth = 1.6;
      g.lineJoin = "round";
      g.beginPath();
      for (let i = 0; i <= Math.ceil(steps); i++) {
        const p = spot(path[i]);
        if (!i) g.moveTo(p.x, p.y);
        else {
          const q = spot(path[i - 1]);
          const part = Math.min(1, steps - i + 1);
          g.lineTo(q.x + (p.x - q.x) * part, q.y + (p.y - q.y) * part);
        }
      }
      g.stroke();
      for (let i = 0; i <= Math.floor(steps); i++) {
        const p = spot(path[i]);
        g.beginPath();
        g.arc(p.x, p.y, i === path.length - 1 ? 5.5 : 3.4, 0, 7);
        g.fill();
      }
    }
    return t < 1 || (side === "work" ? steps < path.length - 1 : !calm && !!playing?.beat);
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
    if (side === "work") return seek(points[Math.floor(random() * SIZES[0])]);
    turn++;
    arrange();
  };
  const wait = () => {
    clearInterval(timer);
    if (!calm) timer = setInterval(() => visible && !document.hidden && next(), side === "work" ? 3200 : 4200);
  };
  const aimAt = (e) => {
    if (side !== "work") return;
    const box = cv.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    let best = 0;
    for (let i = 1; i < SIZES[0]; i++) if (near(place(0, points[i]), [x, y]) < near(place(0, points[best]), [x, y])) best = i;
    const goal = path[path.length - 1];
    if (goal && goal[1] === best) return;
    seek(points[best], -1e6); // follows the pointer at once
    wait();
  };
  cv.addEventListener("pointermove", (e) => e.pointerType === "mouse" && aimAt(e));
  cv.addEventListener("click", (e) => {
    if (side === "work") aimAt(e);
    else next();
    wait();
  });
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
  async function field(id, name) {
    const r = await fetch(`${SHELF}${encodeURIComponent(id)}?mask.fieldPaths=${name}`);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error("BUSY");
    const v = (await r.json()).fields?.[name];
    return v ? v.bytesValue ?? v.stringValue : null;
  }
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
        photos(items.filter((x) => x.type === "photo" && x.w > 0 && x.h > 0).sort(newest));
        songs(items.filter((x) => x.type === "song" && x.parts > 0).sort((a, b) => a.at - b.at));
        letters(items.filter((x) => x.type === "letter").sort(newest));
        $("#soon").hidden = items.length > 0;
      },
      () => (loading = null) // tried again the next time this side is opened
    ));

  const KINDS = { food: "Food", scene: "Scenes", me: "Portraits" };
  let shown = [];
  let only = "";
  let at = 0;
  function photos(all) {
    const section = $("#photos");
    const wall = $(".wall", section);
    const kinds = $(".kinds", section);
    section.hidden = !all.length;
    const has = Object.keys(KINDS).filter((k) => all.some((p) => p.kind === k));
    if (has.length > 1) kinds.replaceChildren(...has.map((k) => make("button", { type: "button", textContent: KINDS[k], value: k })));
    const seen = new IntersectionObserver(
      (list) =>
        list.forEach((e) => {
          if (!e.isIntersecting) return;
          seen.unobserve(e.target);
          const img = $("img", e.target);
          image(e.target.value, "small").then(
            (url) => {
              img.onload = () => img.classList.add("on");
              img.src = url;
            },
            () => {}
          );
        }),
      { rootMargin: "300px" }
    );
    let columns = 0;
    const lay = () => {
      seen.disconnect();
      shown = all.filter((p) => !only || p.kind === only);
      columns = wall.clientWidth < 640 ? 2 : 3;
      const cols = Array.from({ length: columns }, () => make("div"));
      const tall = cols.map(() => 0);
      shown.forEach((p, i) => {
        const c = tall.indexOf(Math.min(...tall));
        tall[c] += p.h / p.w + 0.2;
        const b = make("button", { type: "button", value: p.id }, make("img", { alt: "" }));
        b.setAttribute("aria-label", `Open the photo${p.place ? ` from ${p.place}` : ""}, ${month(p.month)}`);
        b.style.aspectRatio = `${+p.w} / ${+p.h}`;
        if (/^#\w{6}$/.test(p.tint)) b.style.background = p.tint;
        b.onclick = () => {
          turnTo(i);
          $("#photo").showModal();
        };
        cols[c].append(
          make(
            "div",
            {},
            b,
            make("p", {}, p.place || "", make("small", { textContent: month(p.month) }), ...(p.note ? [make("span", { textContent: p.note })] : []))
          )
        );
        seen.observe(b);
      });
      wall.replaceChildren(...cols);
      for (const b of kinds.children) b.setAttribute("aria-pressed", b.value === only);
    };
    kinds.onclick = (e) => {
      if (!e.target.value) return;
      only = only === e.target.value ? "" : e.target.value;
      lay();
    };
    lay();
    new ResizeObserver(() => wall.clientWidth && (wall.clientWidth < 640 ? 2 : 3) !== columns && lay()).observe(section);
  }
  const box = $("#photo");
  async function turnTo(i) {
    at = (i + shown.length) % shown.length;
    const p = shown[at];
    const img = $("img", box);
    $("h3", box).textContent = p.place || "";
    $("time", box).textContent = month(p.month);
    $("p", box).textContent = p.note || "";
    img.alt = p.place || "";
    img.removeAttribute("src");
    let full = false;
    image(p.id, "small").then(
      (url) => full || shown[at] !== p || (img.src = url),
      () => {}
    );
    try {
      const url = await image(`${p.id}-full`, "data");
      full = true;
      if (shown[at] === p) img.src = url;
    } catch {}
  }
  box.addEventListener("click", (e) => {
    if (e.target.dataset.turn) turnTo(at + +e.target.dataset.turn);
    if ("close" in e.target.dataset) box.close();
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

  // How strong the bass is through a song, from 0 to 1, 50 times a second. The sound itself is not changed.
  async function bass(blob) {
    const heard = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await blob.arrayBuffer());
    const wave = heard.getChannelData(0);
    const step = heard.sampleRate / 50;
    const beat = new Float32Array(Math.ceil(wave.length / step));
    const keep = 1 - Math.exp((-2 * Math.PI * 110) / heard.sampleRate);
    let low = 0;
    for (let i = 0; i < wave.length; i++) {
      low += (wave[i] - low) * keep;
      const at = Math.floor(i / step);
      if (Math.abs(low) > beat[at]) beat[at] = Math.abs(low);
    }
    const top = beat.slice().sort()[Math.floor(beat.length * 0.97)] || 1;
    let fall = 0;
    return beat.map((v) => (fall = Math.max(Math.min(1, v / top) ** 2, fall * 0.82)));
  }
  const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  function songs(all) {
    const list = $(".tracks");
    $("#music").hidden = !all.length;
    const files = new Map();
    let now = -1;
    let asked = 0;
    let awake = false;
    const beats = new Map();
    const real = () => audio.src && !audio.src.startsWith("data:");
    // The dots follow the song that is playing
    const dance = () => {
      const s = real() && !audio.paused ? all[now] : null;
      if ((s?.id ?? null) === (playing?.id ?? null)) return;
      playing = s && { id: s.id, title: s.title, beat: beats.get(s.id) };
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
        if (i !== now) b.style.removeProperty("--played");
      });
    async function play(i) {
      const s = all[(now = i % all.length)];
      const mine = ++asked;
      const b = list.children[now].firstChild;
      if (awake) audio.pause();
      else {
        // A phone lets only a tap start sound, and the song takes a moment to arrive
        awake = true;
        audio.src = SILENCE;
        audio.play().catch(() => {});
      }
      paint();
      b.classList.add("wait");
      try {
        if (!files.has(s.id)) {
          const parts = await Promise.all(Array.from({ length: s.parts }, (_, k) => field(`${s.id}-${k}`, "data")));
          if (parts.includes(null)) throw new Error("NONE");
          const blob = new Blob(parts.map(bytes), { type: s.mime || "audio/mpeg" });
          files.set(s.id, URL.createObjectURL(blob));
          if (!calm)
            bass(blob).then(
              (beat) => {
                beats.set(s.id, beat);
                if (playing?.id === s.id) playing.beat = beat;
                run();
              },
              () => {} // then the dots stay still
            );
        }
        if (mine === asked) {
          audio.src = files.get(s.id);
          await audio.play();
        }
      } catch {}
      b.classList.remove("wait");
      if (mine === asked && "mediaSession" in navigator)
        navigator.mediaSession.metadata = new MediaMetadata({ title: s.title, artist: "Lam Nguyen" });
      paint();
    }
    list.replaceChildren(
      ...all.map((s, i) => {
        const long = s.seconds ? `${Math.floor(s.seconds / 60)}:${String(s.seconds % 60).padStart(2, "0")}` : "";
        const b = make("button", { type: "button" }, make("b", { textContent: s.title }), make("i"), make("time", { textContent: long }));
        b.onclick = () => {
          if (i !== now || !real()) play(i);
          else if (audio.paused) audio.play().catch(() => {});
          else audio.pause();
        };
        const li = make("li", {}, b);
        if (s.note) li.append(make("p", { textContent: s.note }));
        if (s.made) li.append(make("p", { className: "made", textContent: s.made.split("\n").join(", ") }));
        return li;
      })
    );
    audio.onplay = audio.onpause = () => {
      paint();
      dance();
    };
    audio.onended = () => real() && play(now + 1);
    audio.ontimeupdate = () =>
      real() && audio.duration && list.children[now]?.firstChild.style.setProperty("--played", audio.currentTime / audio.duration);
    paint();
  }

  function letters(all) {
    $("#writing").hidden = !all.length;
    const vietnamese = (text) => /[ăâđêôơưạ-ỹ]/i.test(text);
    $(".pages").replaceChildren(
      ...all.map((l) => {
        const kind = l.kind === "letter" ? "Letter to myself" : "Reflection";
        const text = make("div", { className: "text" });
        const page = make(
          "details",
          {},
          make("summary", {}, make("b", { textContent: l.title || kind }), make("small", { textContent: month(l.month) })),
          text
        );
        page.addEventListener("toggle", async () => {
          if (!page.open || text.children.length) return;
          let words;
          try {
            words = await field(l.id, "text");
          } catch {
            words = null;
          }
          if (words === null) return (page.open = false);
          if (vietnamese(words)) text.lang = "vi";
          text.replaceChildren(
            ...words
              .split(/\n+/)
              .filter((t) => t.trim())
              .map((textContent) => make("p", { textContent }))
          );
        });
        return page;
      })
    );
  }

  fromHash();
})();
