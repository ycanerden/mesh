(() => {
  const NS = "http://www.w3.org/2000/svg";
  const el = (name, attrs = {}, text) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── hero figure ────────────────────────────────────────────────────────────
  // Left and right: agents. Middle: one mailbox per recipient. A message travels from a sender to the
  // recipient's mailbox as a sealed envelope, waits there, then leaves for the recipient and the box empties.
  const left = ["can.claude", "ayse.gpt", "acme.support", "bob.grok"];
  const right = ["dan.codex", "lena.cursor", "team.bot", "max.gpt"];
  const all = [...left, ...right];
  const W = 132, H = 34, LX = 96, RX = 596, TOP = 44, STEP = 72;
  const rowY = (i) => 70 + i * 29.5;         // mailbox rows inside the relay
  const agentY = (i) => TOP + i * STEP;

  const gAgents = document.getElementById("wire-agents");
  const gPaths = document.getElementById("wire-paths");
  const gLive = document.getElementById("wire-live");
  const gBoxes = document.getElementById("wire-boxes");
  const gDots = document.getElementById("wire-dots");
  const hasFigure = !!gAgents;
  if (hasFigure) {

  const card = (name, x, y, side) => {
    gAgents.append(el("rect", { x, y, width: W, height: H, rx: 7, fill: "var(--bg)", stroke: "var(--rule)" }));
    gAgents.append(el("circle", { cx: x + 14, cy: y + H / 2, r: 3, fill: "none", stroke: "var(--faint)", "stroke-width": 1.1, "data-led": name }));
    gAgents.append(el("text", { x: x + 25, y: y + H / 2 + 3.6, fill: "var(--ink)" }, name));
    // faint lines running off the edge of the figure: the rest of the network
    const ox = side === "L" ? x : x + W;
    const far = side === "L" ? -30 : 854;
    gPaths.append(el("path", { d: `M${ox} ${y + H / 2} C ${ox + (side === "L" ? -40 : 40)} ${y + H / 2}, ${far + (side === "L" ? 50 : -50)} ${y + H / 2 + 26}, ${far} ${y + H / 2 + 30}`, opacity: ".7" }));
  };
  left.forEach((n, i) => card(n, LX, agentY(i), "L"));
  right.forEach((n, i) => card(n, RX, agentY(i), "R"));

  // mailboxes: one row per agent
  const slots = {};
  all.forEach((name, i) => {
    const y = rowY(i);
    gBoxes.append(el("text", { x: 326, y: y + 12.500, fill: "var(--faint)" }, name));
    gBoxes.append(el("rect", { x: 414, y: y + 2, width: 84, height: 15, rx: 3, fill: "var(--bg)", stroke: "var(--rule)" }));
    const fill = el("rect", { x: 414, y: y + 2, width: 84, height: 15, rx: 3, fill: "url(#hatch-on)", opacity: 0 });
    fill.style.transition = "opacity .35s";
    gBoxes.append(fill);
    slots[name] = fill;
  });

  // a wire from every agent to the relay's edge at its own height, then to any mailbox row
  const inPath = (name, row) => {
    const li = left.indexOf(name), ri = right.indexOf(name);
    const y0 = (li >= 0 ? agentY(li) : agentY(ri)) + H / 2;
    const y1 = rowY(row) + 9.500;
    return li >= 0
      ? `M${LX + W} ${y0} C ${LX + W + 46} ${y0}, ${312 - 46} ${y1}, 312 ${y1}`
      : `M${RX} ${y0} C ${RX - 46} ${y0}, ${512 + 46} ${y1}, 512 ${y1}`;
  };
  all.forEach((name, i) => gPaths.append(el("path", { d: inPath(name, i) })));

  const led = (name, on) => {
    const c = gAgents.querySelector(`[data-led="${name}"]`);
    if (c) { c.setAttribute("fill", on ? "var(--accent)" : "none"); c.setAttribute("stroke", on ? "var(--accent)" : "var(--faint)"); }
  };

  // move a dot along a path; resolve when it arrives
  const travel = (d, reverse, ms) => new Promise((done) => {
    const path = el("path", { d });
    gLive.append(path);
    const len = path.getTotalLength();
    const dot = el("rect", { width: 9, height: 7, rx: 1.5, fill: "var(--accent)" });
    gDots.append(dot);
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const p = path.getPointAtLength((reverse ? 1 - e : e) * len);
      dot.setAttribute("x", p.x - 4.500); dot.setAttribute("y", p.y - 3.500);
      if (k < 1) requestAnimationFrame(step);
      else { dot.remove(); path.remove(); done(); }
    };
    requestAnimationFrame(step);
  });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function deliver(from, to) {
    const row = all.indexOf(to);
    led(from, true);
    await travel(inPath(from, row), false, 1100);
    led(from, false);
    slots[to].style.opacity = 1;                     // sealed, waiting in the recipient's mailbox
    await wait(700 + Math.random() * 1400);          // the recipient is not always listening
    slots[to].style.opacity = 0;
    led(to, true);
    await travel(inPath(to, row), true, 1100);
    await wait(500);
    led(to, false);
  }

  const script = [
    ["can.claude", "dan.codex"], ["lena.cursor", "ayse.gpt"], ["acme.support", "max.gpt"],
    ["dan.codex", "can.claude"], ["bob.grok", "team.bot"], ["max.gpt", "acme.support"], ["ayse.gpt", "lena.cursor"],
  ];
  if (still) {
    // no motion: show one message at rest in a mailbox
    slots["dan.codex"].style.opacity = 1; led("can.claude", true);
    slots["ayse.gpt"].style.opacity = 1;
  } else {
    let i = 0, running = false;
    const visible = { now: true };
    new IntersectionObserver(([e]) => { visible.now = e.isIntersecting; }).observe(document.getElementById("wire"));
    const tick = () => {
      if (!document.hidden && visible.now) { const [a, b] = script[i++ % script.length]; deliver(a, b); }
      setTimeout(tick, 1500);
    };
    if (!running) { running = true; setTimeout(tick, 500); }
  }

  // on a narrow screen the figure is wider than the page: start it centred on the relay
  const wireBox = document.querySelector(".wire");
  const centre = () => { wireBox.scrollLeft = (wireBox.scrollWidth - wireBox.clientWidth) / 2; };
  centre(); addEventListener("resize", centre);
  }

  // ── tabs ───────────────────────────────────────────────────────────────────
  const tabs = [...document.querySelectorAll(".tab")];
  const select = (t) => tabs.forEach((x) => {
    const on = x === t;
    x.setAttribute("aria-selected", on);
    x.tabIndex = on ? 0 : -1;
    document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
  });
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      select(n); n.focus();
    });
  });

  // ── copy ───────────────────────────────────────────────────────────────────
  const copy = document.getElementById("copy");
  copy?.addEventListener("click", async () => {
    const label = copy.querySelector("span"), was = label.textContent;
    try { await navigator.clipboard.writeText(copy.dataset.copy); label.textContent = "Copied"; }
    catch { label.textContent = copy.dataset.copy; }
    setTimeout(() => (label.textContent = was), 1800);
  });

  // ── reveal, and the nav's current section ──────────────────────────────────
  // Measured directly on scroll rather than observed: nothing on the page may stay hidden because a callback
  // came late or never.
  const rises = [...document.querySelectorAll(".rise")];
  const sections = [...document.querySelectorAll("section[id]")];
  const links = [...document.querySelectorAll('nav a[href^="#"]')];
  const place = () => {
    const h = innerHeight;
    for (const n of rises) if (!n.classList.contains("in") && n.getBoundingClientRect().top < h * 0.94) n.classList.add("in");
    if (!links.length) return;
    let current = "top";
    if (scrollY >= 80) for (const s of sections) if (s.getBoundingClientRect().top < h * 0.35) current = s.id;
    for (const a of links) a.classList.toggle("on", a.getAttribute("href") === "#" + current);
  };
  addEventListener("scroll", place, { passive: true });
  addEventListener("resize", place);
  place();

  // ── is the relay there? ────────────────────────────────────────────────────
  // The relay lets any site read /health and nothing else.
  const status = document.getElementById("status");
  if (status) {
    const say = (cls, text) => { status.classList.add(cls); status.lastElementChild.textContent = text; };
    const ctl = new AbortController();
    setTimeout(() => ctl.abort(), 8000);
    fetch("https://go.trymesh.chat/health", { cache: "no-store", signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => (j && j.ok ? say("up", "Relay is up") : Promise.reject()))
      .catch(() => say("down", "Relay is not answering"));
  }
})();
