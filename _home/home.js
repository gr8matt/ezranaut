"use strict";
const $ = s => document.querySelector(s);
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* Planet colours: deep, low, high, top. Any new folder gets a random set, always the same for that name. */
const LOOKS = {
  linux: ["#23304f", "#3d5f8f", "#e9eef7", "#ffb000"],
  windows: ["#0b4fa8", "#2f8fe0", "#7fba3c", "#ffd23f"],
  minecraft: ["#2d5fb0", "#8a5a36", "#5fa03a", "#8fd05a"]
};
const RANDOM = [
  ["#7a1f3d", "#c8452f", "#f08a3c", "#ffd98a"], ["#0f5c63", "#1fa08f", "#7fe0b0", "#f2ffd0"],
  ["#5a2a8a", "#a044c0", "#f07ac0", "#ffd0ea"], ["#8a4a1a", "#c98035", "#eec06a", "#fff0c0"],
  ["#1f3f8f", "#3f7fd8", "#8fd0ff", "#ffffff"], ["#6a1a1a", "#a83232", "#e06050", "#ffc0a0"]
];
const hash = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- spinning pixel planets ---------- */
const S = 64, TW = 128, TH = 64;
function texture(seed) {                       // bumpy map that wraps around left to right
  const t = new Float32Array(TW * TH);
  for (const [cells, amount] of [[4, .55], [8, .3], [16, .15]]) {
    const r = rng(seed + cells), rows = cells + 1, g = Array.from({ length: cells * 2 * rows }, r);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const u = x / TW * cells * 2, v = y / TH * cells, i = u | 0, j = v | 0, w = cells * 2;
      const f = (u - i) ** 2 * (3 - 2 * (u - i)), k = (v - j) ** 2 * (3 - 2 * (v - j)), at = (a, b) => g[b * w + a % w];
      t[y * TW + x] += amount * ((at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - k) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * k);
    }
  }
  const sorted = [...t].sort((a, b) => a - b), cut = [.45, .68, .9].map(q => sorted[q * t.length | 0]);
  return t.map(v => cut.filter(c => v > c).length);
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function planet(canvas, seed, look, ring) {
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d"), map = texture(seed), cols = look.map(rgb), R = ring ? 22 : 29, c = (S - 1) / 2;
  const light = rgb("#fff2d0");
  return turn => {
    const img = ctx.createImageData(S, S), d = img.data;
    const put = (x, y, p, k) => { const i = (y * S + x) * 4; for (let n = 0; n < 3; n++) d[i + n] = p[n] * k; d[i + 3] = 255; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const nx = (x - c) / R, ny = (y - c) / R, q = nx * nx + ny * ny;
      if (q <= 1) {
        const nz = Math.sqrt(1 - q), lon = Math.atan2(nx, nz) / (2 * Math.PI) + 1 + turn, lat = Math.asin(ny) / Math.PI + .5;
        const p = cols[map[Math.min(TH - 1, lat * TH | 0) * TW + (lon * TW | 0) % TW]];
        const lit = -.55 * nx - .55 * ny + .63 * nz + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - .5) * .22;
        put(x, y, p, lit > .72 ? 1.1 : lit > .35 ? .88 : lit > .05 ? .58 : .3);
      }
      if (ring) {
        const a = nx * .95 + ny * .3, b = (ny * .95 - nx * .3) / .28, r = Math.hypot(a, b);
        if (r > 1.12 && r < 1.42 && (r < 1.24 || r > 1.29) && (q > 1 || b > 0)) put(x, y, light, r < 1.24 ? .85 : .6);
      }
    }
    ctx.putImageData(img, 0, 0);
  };
}

/* ---------- the list ---------- */
const spins = [];
function el(tag, text) { const e = document.createElement(tag); if (text) e.textContent = text; return e; }
function addPlanet(p, i) {
  const known = !!p.slug, seed = hash(p.slug || "unknown"), li = el("li"), box = el(known ? "a" : "div"), canvas = el("canvas");
  const look = known ? (LOOKS[Object.keys(LOOKS).find(k => p.slug.includes(k))] ?? RANDOM[seed % RANDOM.length]) : ["#33286e", "#3b2f7c", "#43368a", "#4b3e98"];
  canvas.style.setProperty("--size", known ? (PLANETS.length < 3 ? "270px" : "210px") : "130px");
  const draw = planet(canvas, seed, look, known && seed % 3 === 0);
  draw(0); if (known) spins.push([draw, i * .13]);
  box.append(canvas, el("h2", p.title));
  if (p.about) box.append(el("p", p.about));
  if (known) {
    box.href = p.slug + "/" + (location.protocol === "file:" ? "index.html" : "");
    box.addEventListener("click", e => launch(e, box, canvas));
  } else li.className = "unknown";
  li.append(box); $("#planets").append(li);
}
PLANETS.forEach(addPlanet);
addPlanet({ title: "Undiscovered planet", about: "Something new is on its way." });
$("#count").textContent = PLANETS.length === 1 ? "1 planet discovered so far" : `${PLANETS.length} planets discovered so far`;
if (!still) { let t = 0; setInterval(() => { if (!document.hidden) { t += .004; for (const [draw, o] of spins) draw((t + o) % 1); } }, 110); }

/* ---------- the Ezranaut ---------- */
const NAUT = [
  "....wwwwww....", "...wwwwwwww...", "..wwooooooww..", "..woohhooooo..", "..woohooooow..", "..wwooooooww..", "...wwwwwwww...",
  ".gg.wwwwww.w..", ".ggwwwwwwwwww.", ".ggwwrbwwww.w.", ".ggwwwwwwww.w.", ".gg.wwwwww.gg.", "....wwwwww....", "....ww..ww....", "....ww..ww....", "...ggg..ggg..."];
const INK = { w: "#f4f2ff", o: "#e8542f", h: "#ffd9a0", g: "#8d84c4", r: "#e8542f", b: "#2f8fe0" };
const naut = $("#naut"); naut.width = 14; naut.height = 16;
{ const x = naut.getContext("2d"); NAUT.forEach((r, j) => [...r].forEach((p, i) => { if (INK[p]) { x.fillStyle = INK[p]; x.fillRect(i, j, 1, 1); } })); }
function launch(e, link, canvas) {
  if (still || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // normal click only
  e.preventDefault();
  const a = naut.getBoundingClientRect(), b = canvas.getBoundingClientRect();
  naut.classList.add("fly");
  naut.style.transform = `translate(${b.x + b.width / 2 - a.x - a.width / 2}px,${b.y + b.height / 2 - a.y - a.height / 2}px) rotate(360deg) scale(.4)`;
  setTimeout(() => { location.href = link.href; }, 800);
}
addEventListener("pageshow", () => { naut.classList.remove("fly"); naut.style.transform = ""; });

/* ---------- stars and moon ---------- */
function scenery() {
  const s = $("#stars"), g = $("#ground"), P = 3, r = rng(7);
  s.width = Math.ceil(innerWidth / P); s.height = Math.ceil(innerHeight / P);
  const x = s.getContext("2d");
  for (let i = s.width * s.height / 420; i > 0; i--) { x.fillStyle = ["#fff", "#a99cf0", "#7c70da", "#ffd9a0"][r() * 4 | 0]; x.fillRect(r() * s.width | 0, r() * s.height | 0, 1, 1); }
  g.width = Math.ceil(document.documentElement.clientWidth / P); g.height = 50;
  const m = g.getContext("2d");
  for (let i = 0; i < g.width; i++) {
    const top = 14 + Math.round(4 * Math.sin(i / 37) + 2 * Math.sin(i / 13));
    m.fillStyle = "#f0ebff"; m.fillRect(i, top, 1, 2);
    m.fillStyle = "#b9aee8"; m.fillRect(i, top + 2, 1, 50);
  }
  for (let i = 0; i < g.width / 26; i++) {
    const cx = r() * g.width | 0, cy = 27 + r() * 18 | 0, w = 4 + r() * 9 | 0;
    m.fillStyle = "#9488cf"; m.fillRect(cx, cy, w, 2); m.fillRect(cx + 1, cy - 1, w - 2, 1);
    m.fillStyle = "#e0d8ff"; m.fillRect(cx + 1, cy + 2, w - 2, 1);
  }
}
scenery(); addEventListener("resize", scenery);
