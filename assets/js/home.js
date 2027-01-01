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
  const dots = Array.from({ length: N }, () => ({ x: 0, y: 0, r: 0, c: [0, 0, 0], join: 0 }));
  let W = 0;
  let H = 0;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Drawings of a few calm lines, in the Japanese minimalist style Lam likes, each with one red dot (Jan 1, 2027).
  // A line is a pen and a path, on a page about 100 wide. Steam and water move slowly, and the wave follows the music.
  // `red` has the places of the red dot, and its size in pixels.
  const DRAWINGS = {
    name: {
      label: "LAM, like mountains over water, and a red sun",
      red: [
        [75.2, 9, 5],
        [34.5, -7.5, 5],
        [9, 22.5, 5],
      ],
      lines: `
      ink M0 0 L0 30 L17 30
      ink M20 30 L34.5 0 L49 30
      ink M59 30 L59 0 L75.2 22 L91.4 0 L91.4 30
      horizon M0 38 L91.4 38
      `,
    },
    noodles: {
      label: "a bowl of noodles and chopsticks",
      red: [[71, 45.5, 4.2]],
      lines: `
      ink M10 50 L90 50
      ink M10 50 C11 73 29 88 50 88 C71 88 89 73 90 50
      ink M38 93 L62 93
      ink M40 50 C43 42 38 34 40.5 21
      ink M46 50 C49 41 44 33 46.5 19.5
      ink M52 50 C55 40 50 32 52.5 18
      ink M26 24.5 L95 8
      ink M27.5 30 L95.5 15
      steam M22 42 C17 36 27 31 22 24 C19 19 24 16 22 11
      `,
    },
    mountains: {
      label: "a mountain, the sun, and water",
      red: [[74, 24, 8]],
      lines: `
      ink M3 74 C24 69 36 42 43.5 31 C46 29 54 29 56.5 31 C64 42 76 69 97 74
      ink M37.5 41 C40 46 42 40 45 43 C47 47 50 41 52.5 44 C55 47 58 40 62.5 41
      water M14 82 L70 82
      water M36 89 L88 89
      `,
    },
    headphones: {
      label: "headphones and a sound wave",
      red: [[68.5, 74, 4.2]],
      lines: `
      ink M17 60 L17 50 A33 33 0 0 1 83 50 L83 60
      ink M17 60 C11 60 9 64 9 74 C9 84 11 88 17 88 C22 88 23 84 23 74 C23 64 22 60 17 60 Z
      ink M83 60 C89 60 91 64 91 74 C91 84 89 88 83 88 C78 88 77 84 77 74 C77 64 78 60 83 60 Z
      wave M32 74 C35 74 36 67 39 67 C42.5 67 43 83 47 83 C51 83 51 61 55 61 C59 61 59 78 62 78 C64.5 78 65 74 68.5 74
      `,
    },
    writing: {
      label: "Lam, written by hand",
      red: [[89, 72.5, 4.2]],
      lines: `
      ink M4 64 C12 62 21 48 21 36 C21 29 16 28 14.5 35 C12 46 13.5 62 10 71 C8 76 2.5 75 3.5 71.5 C5 68 11 71 16 74 C20 76 23 75 27 68 C30 61 35 57 40 58 C34 55.5 27.5 61 27 67.5 C26.5 75 34 75 38.5 66 L40.5 58 C39 66 38 74 43 73 C46 72 49 66 51 59 C51 64 50 69 49 74 C51 66 55 58 59 58 C63 58 61 67 60 74 C62 66 66 58 70 58 C74 58 71 67 71 70 C71 75 75 74 79 68
      `,
    },
    tea: {
      label: "a cup of tea",
      red: [[50, 64, 6]],
      lines: `
      ink M26 44 C26 41 36 39.5 50 39.5 C64 39.5 74 41 74 44 C74 47 64 48.5 50 48.5 C36 48.5 26 47 26 44 Z
      ink M26 44 C25.5 62 27 76 33 86 L67 86 C73 76 74.5 62 74 44
      ink M37 90 L63 90
      steam M44 33 C39 27 49 22 44 15 C41 10 46 7 44 2
      steam M56 33 C51 27 61 22 56 15 C53 10 58 7 56 2
      `,
    },
    coffee: {
      label: "a cup of coffee",
      red: [[43, 65, 6]],
      lines: `
      ink M18 46 C18 43 28 41.5 43 41.5 C58 41.5 68 43 68 46 C68 49 58 50.5 43 50.5 C28 50.5 18 49 18 46 Z
      ink M18 46 C18 66 24 80 34 84 L52 84 C62 80 68 66 68 46
      ink M67.5 53 C80 49 86 55 83.5 62 C80.5 70 71 72 65 71
      ink M12 90 L74 90
      steam M37 35 C32 29 42 24 37 17 C34 12 39 9 37 4
      steam M49 35 C44 29 54 24 49 17 C46 12 51 9 49 4
      `,
    },
  };
  let playing = null; // { title, beat }, where beat is how strong the bass is, 50 times a second
  // While a song plays: tea and coffee for the one made of them, and headphones for the others
  function subjects() {
    if (side === "work") return ["name"];
    if (!playing) return ["noodles", "mountains", "headphones", "writing"];
    return /tea|coffee|trà|cà phê/i.test(playing.title) ? ["tea", "coffee"] : ["headphones"];
  }
  const subject = () => subjects()[turn % subjects().length];
  const drawn = new Map();
  // The dots of a drawing, in the order it is drawn
  function picture(name) {
    if (drawn.has(name)) return drawn.get(name);
    const lines = DRAWINGS[name].lines
      .trim()
      .split("\n")
      .map((text) => {
        const [, pen, d] = text.trim().match(/^(\w+) (.+)$/);
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        return { pen, path, long: path.getTotalLength(), gaps: 1 };
      });
    for (const l of lines) if (l.pen === "horizon") l.gaps = 69; // 70 dots, which leaves 295 for the letters, as Lam chose
    // The other dots go one by one where the gap is widest, so that they are spread evenly
    const free = lines.filter((l) => l.pen !== "horizon");
    for (let k = lines.reduce((sum, l) => sum + l.gaps + 1, 0); k < N; k++) free.reduce((a, b) => (b.long / b.gaps > a.long / a.gaps ? b : a)).gaps++;
    const list = lines.flatMap(({ pen, path, long, gaps }) => {
      const half = path.getPointAtLength(long / 2).y;
      return Array.from({ length: gaps + 1 }, (_, i) => {
        const { x, y } = path.getPointAtLength((long * i) / gaps);
        return { x, y, pen, off: y - half, joined: i > 0 };
      });
    });
    const [x, y, r] = DRAWINGS[name].red[0];
    const xs = [...list.map((p) => p.x), x - r / SIZE, x + r / SIZE];
    const ys = [...list.map((p) => p.y), y - r / SIZE, y + r / SIZE];
    drawn.set(name, { list, box: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] });
    return drawn.get(name);
  }

  let turn = 0;
  let timer = 0;
  let frame = 0;
  let moved = -1e9;
  let side = "";
  const MORPH = 2200; // from one picture to the next
  const SIZE = 1.85; // how many pixels one step is on the page of a drawing
  const LINE = 1.25; // how wide its lines are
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

  const ease = (k) => 0.5 - Math.cos(Math.PI * Math.max(0, Math.min(1, k))) / 2;
  // A drawing stands at the page's right edge, and in the middle of a phone
  const place = (x, y) => {
    const [x0, x1, y0, y1] = picture(subject()).box;
    const width = (x1 - x0) * SIZE;
    return { x: (W > 300 ? (W - width) / 2 : W - 2 - width) + (x - x0) * SIZE, y: H / 2 + (y - (y0 + y1) / 2) * SIZE };
  };
  function goals() {
    const pale = color("--dot");
    const dark = pale.map((c, i) => c + (ink[i] - c) * 0.85);
    return picture(subject()).list.map((p) => ({
      ...place(p.x, p.y),
      r: LINE / 2,
      c: p.pen === "ink" ? dark : pale,
      join: p.joined ? 1 : 0,
      pen: p.pen,
      off: p.off * SIZE,
    }));
  }
  // There is one red dot. It rises the first time, and then glides from place to place.
  const red = { x: 0, y: 0, r: 0 };
  function glide() {
    const places = DRAWINGS[subject()].red;
    const [x, y, r] = places[turn % places.length];
    red.to = { ...place(x, y), r };
    red.from = red.r ? { x: red.x, y: red.y, r: red.r } : { x: red.to.x, y: red.to.y + 40, r: 0 };
    red.c = `rgb(${color("--sun")})`;
    red.began = calm ? -1e9 : performance.now();
    run();
  }
  let spots = []; // where each dot was last drawn
  function arrange(jump) {
    const now = performance.now();
    // The dots keep their order along the lines, so one picture flows into the next like a thread
    goals().forEach((to, i) => {
      const d = dots[i];
      const [x, y] = spots[i] || [d.x, d.y];
      d.from = { x, y, r: d.r, c: d.c, join: d.join };
      d.to = to;
    });
    moved = jump || calm ? -1e9 : now;
    glide();
    if (jump) red.began = -1e9;
    cv.setAttribute("aria-label", `A line drawing: ${DRAWINGS[subject()].label}`);
    run();
  }
  function settle(now) {
    const t = Math.min(1, (now - moved) / MORPH);
    dots.forEach((d, i) => {
      if (!d.to) return;
      const k = t * 1.35 - (i / N) * 0.35; // the first ones leave first
      const e = ease(k);
      const mix = (a, b) => a + (b - a) * e;
      d.x = mix(d.from.x, d.to.x);
      d.y = mix(d.from.y, d.to.y);
      d.r = mix(d.from.r, d.to.r) + 0.45 * Math.sin(Math.PI * e); // a little larger on the way
      d.c = d.from.c.map((c, n) => mix(c, d.to.c[n]));
      d.join = mix(d.from.join, d.to.join);
    });
    return t;
  }
  function draw(now) {
    const t = settle(now);
    g.clearRect(0, 0, W, H);
    const bounce = !calm && side === "life" && playing ? playing.beat?.[Math.floor(audio.currentTime * 50)] ?? 0 : 0;
    let alive = false; // whether a part of the picture keeps moving
    const calmly = ease(t); // the movement begins slowly
    spots = dots.map((d) => {
      let [x, y] = [d.x, d.y - bounce * H * 0.015];
      const pen = calm ? "" : d.to?.pen;
      if (pen === "water" || pen === "horizon") y += Math.sin(now / 1100 + d.x / 15) * calmly * 1.1;
      if (pen === "steam") x += Math.sin(now / 900 + d.y / 13) * calmly * (1.5 + 3 * bounce);
      if (pen === "wave") y += d.to.off * calmly * (0.9 * bounce - 0.2 + 0.2 * Math.sin(now / 600 + d.to.x / 11));
      alive ||= pen && pen !== "ink";
      return [x, y];
    });
    const paint = (d) => `rgb(${d.c.map(Math.round)})`;
    for (const [i, d] of dots.entries()) {
      g.fillStyle = paint(d);
      g.beginPath();
      g.arc(...spots[i], d.r, 0, 7);
      g.fill();
    }
    // Neighbors that are close form a line. On the way from one picture to the next it loosens into dots.
    g.lineJoin = g.lineCap = "round";
    g.lineWidth = LINE * (1 + bounce * 0.5);
    let pen = "";
    for (let i = 1; i < N; i++) {
      const far = Math.hypot(spots[i][0] - spots[i - 1][0], spots[i][1] - spots[i - 1][1]);
      const strong = dots[i].join * Math.max(0, Math.min(1, (7 - far) / 3));
      const next = strong > 0.05 ? `${paint(dots[i])} ${strong.toFixed(1)}` : "";
      if (next !== pen) {
        if (pen) g.stroke();
        g.beginPath();
        g.moveTo(...spots[i - 1]);
        g.strokeStyle = paint(dots[i]);
        g.globalAlpha = strong;
        pen = next;
      }
      if (next) g.lineTo(...spots[i]);
    }
    if (pen) g.stroke();
    g.globalAlpha = 1;
    const k = (now - red.began) / 2000;
    if (red.to) for (const key of ["x", "y", "r"]) red[key] = red.from[key] + (red.to[key] - red.from[key]) * ease(k);
    g.fillStyle = red.c;
    g.beginPath();
    g.arc(red.x, red.y - bounce * H * 0.015, red.r * (1 + bounce * 0.4), 0, 7);
    g.fill();
    return t < 1 || k < 1 || alive || (side === "life" && !calm && !!playing?.beat);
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
    turn++;
    if (side === "work") glide(); // only the red dot moves
    else arrange();
  };
  const wait = () => {
    clearInterval(timer);
    if (!calm) timer = setInterval(() => visible && !document.hidden && next(), 7500);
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
    turn = 0;
    for (const a of document.querySelectorAll(".sides a"))
      if (a.hash === `#${name}`) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    ink = color("--text");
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
    const back = make("button", { type: "button", className: "back", textContent: "← All albums" });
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
    // A closed album: its cover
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
      return make("div", {}, b, make("h3", { textContent: name }), make("small", {}, make("span", { textContent: `${count}, ` }), when(list)));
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
      const end = () => (open === null ? coverOf(was) : $(".book button", room));
      const change = async () => {
        lay();
        if (open !== null) section.scrollIntoView();
        else scrollTo(0, spot);
        await fill(end()).catch(() => {});
      };
      grow(was === null ? coverOf(open) : $(".book button", room), change, end);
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
          { className: "label" },
          back,
          make("h3", { textContent: open }),
          make("small", { textContent: line }),
          ...(ownSong(song) ? [music.row(ownSong(song))] : song ? [tune(song)] : []),
          ...kinds
        ),
        make("div", { className: "book" }, figure(list[0], same), wall(shown.slice(1), same)),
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
    const soft = parts.map((_, i) => parts.slice(Math.max(0, i - 2), i + 3).reduce((a, b) => a + b) / 5);
    const order = soft.slice().sort();
    return {
      beat: beat.map((v) => (fall = Math.max(Math.min(1, v / top) ** 2, fall * 0.82))),
      loud: soft.map((v) => (order.indexOf(v) / 200) ** 1.6), // against the other parts of the same song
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
    // Below the song that was chosen: a line that waves where it is loud, to drag or tap, and ten seconds back or forward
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
      const at = long() ? Math.max(5, Math.min(w - 5, (t / long()) * w)) : 5;
      const line = new Path2D();
      line.moveTo(0, h / 2);
      for (let x = 1; x <= w; x++) {
        const [k, part] = [Math.floor((x / w) * 198), ((x / w) * 198) % 1];
        const high = loud ? loud[k] + (loud[k + 1] - loud[k]) * part : 0;
        line.lineTo(x, h / 2 + Math.sin(x / 2.3) * high * risen * (h / 2 - 4));
      }
      pen.lineWidth = LINE;
      pen.lineJoin = "round";
      // What has been played is dark, and the red dot is at its end
      for (const [name, from, to] of [
        ["--text", 0, at],
        ["--dot", at, w],
      ]) {
        pen.save();
        pen.beginPath();
        pen.rect(from, 0, to - from, h);
        pen.clip();
        pen.strokeStyle = `rgb(${color(name)})`;
        pen.stroke(line);
        pen.restore();
      }
      pen.fillStyle = `rgb(${color("--sun")})`;
      pen.beginPath();
      pen.arc(at, h / 2, 5, 0, 7);
      pen.fill();
    }
    let risen = 0; // the line is still at first, and its waves rise once the song has been heard
    function rise() {
      risen = calm ? 1 : Math.min(1, risen + 0.02);
      where();
      if (risen < 1) requestAnimationFrame(rise);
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
              risen = 0;
              rise();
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
