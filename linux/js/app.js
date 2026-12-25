"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
/* Make an element: h("p", {class:"x"}, "text", child...) */
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids);
  return e;
}
const BY = Object.fromEntries(DISTROS.map(d => [d.id, d]));
const LIST = [...DISTROS].sort((a, b) => a.born - b.born);
const STATUS = { active: "Yes, still being used", quiet: "Yes, but updates are rare", retired: "No, it has retired" };
const NOW = 2026;

/* ---------- saved things ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("ezra-" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("ezra-" + k, JSON.stringify(v)); } catch {} }
};
let used = new Set(store.get("used", ["omarchy"]).filter(id => BY[id]));

/* ---------- sound ---------- */
let sound = store.get("sound", true), ac;
function beep(freq = 660, ms = 50, when = 0, vol = .04) {
  if (!sound) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === "suspended") { if (!navigator.userActivation?.hasBeenActive) return; ac.resume(); }
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when / 1000;
    o.type = "square"; o.frequency.value = freq; g.gain.value = vol;
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + ms / 1000);
  } catch {}
}
const tune = (notes, len = 90) => notes.forEach((n, i) => n && beep(n, len - 10, i * len));

/* ---------- logos ---------- */
function logo(d) {
  const file = LOGOS[d.id];
  if (file) return h("span", { class: "logo" }, h("img", { src: "logos/" + file, alt: d.name + " logo", loading: "lazy" }));
  const s = h("span", { class: "logo", title: "We couldn't find this one's original logo, so here is a floppy disk" });
  s.innerHTML = '<svg viewBox="0 0 16 16" width="100%" height="100%" shape-rendering="crispEdges" role="img" aria-label="Floppy disk (original logo not found)"><path fill="#333a56" d="M1 1h12l2 2v12H1z"/><path fill="#aab" d="M4 1h7v5H4z"/><path fill="#333a56" d="M8 2h2v3H8z"/><path fill="#fff" d="M3 8h10v7H3z"/><path fill="#c44" d="M4 10h8v1H4zM4 12h6v1H4z"/></svg>';
  return s;
}

/* ---------- pixel penguin ---------- */
const PENGUIN = ["....kkkkkk....","...kkkkkkkk...","...kwwkkwwk...","...kwkkkwkk...","...kkyyyykk...","...kkkyykkk...","..kkwwwwwwkk..",".kkwwwwwwwwkk.",".kkwwwwwwwwkk.","kkkwwwwwwwwkkk","k.kwwwwwwwwk.k","..kkwwwwwwkk..","...kkkkkkkk..."];
const FEET = [["..yyyy..yyyy.."], [".yyyy....yyyy."]];
function penguin(size, frame = 0) {
  const rows = [...PENGUIN, ...FEET[frame]], c = h("canvas", { width: 14, height: 14, class: "pix", style: `width:${size}px;height:${size}px` }), x = c.getContext("2d");
  rows.forEach((r, j) => [...r].forEach((p, i) => { if (p !== ".") { x.fillStyle = { k: "#0b0b12", w: "#fff", y: "#ffb000" }[p]; x.fillRect(i, j, 1, 1); } }));
  return c;
}
let running = 0;
function runTux() {
  if (running) return;
  const r = $("#runner"); let f = 0;
  r.replaceChildren(penguin(140)); r.classList.add("go");
  tune([523, 659, 784, 1047, 784, 1047, 1319], 110);
  running = setInterval(() => r.replaceChildren(penguin(140, f ^= 1)), 160);
  setTimeout(() => { clearInterval(running); running = 0; r.classList.remove("go"); r.replaceChildren(); }, 6000);
}

/* ---------- score ---------- */
const RANKS = [[0, "Curious Visitor"], [1, "Penguin Rookie"], [3, "Distro Hopper"], [5, "Terminal Traveller"], [10, "Penguin Pro"], [20, "Command Line Captain"], [35, "Root Wizard"], [DISTROS.length, "Kernel Master"]];
const rankAt = n => RANKS.filter(r => r[0] <= n).pop();
function showScore() {
  const n = used.size, next = RANKS.find(r => r[0] > n);
  $("#rank").textContent = "Ezra: " + rankAt(n)[1];
  $("#score").textContent = `You've used ${n} of ${DISTROS.length}`;
  $("#meter").replaceChildren(...DISTROS.map((_, i) => h("i", i < n ? { class: "on" } : {})));
  $("#next").textContent = next ? `Try ${next[0] - n} more to become a ${next[1]}.` : "You've used them all. Incredible!";
}
function setUsed(id, on) {
  const before = rankAt(used.size)[1];
  on ? used.add(id) : used.delete(id);
  store.set("used", [...used]);
  on && rankAt(used.size)[1] !== before ? tune([523, 659, 784, 1047]) : beep(on ? 880 : 330);
  syncUsed();
}
function syncUsed() {
  for (const [id, c] of Object.entries(cards)) { c.classList.toggle("used", used.has(id)); c.querySelector(".tick input").checked = used.has(id); }
  showScore(); drawTree(); if (filter === "used") refresh();
}

/* ---------- cards ---------- */
const cards = {};
const life = d => d.born === d.end ? `${d.born}` : `${d.born} to ${d.end ?? "now"}`;
function makeCard(d) {
  const btn = h("button", { class: "toggle", type: "button", "aria-expanded": "false", onclick: () => toggle(d.id) }, logo(d), h("b", {}, d.name));
  const box = h("input", { type: "checkbox", "aria-label": `Ezra has used ${d.name}`, onchange: e => setUsed(d.id, e.target.checked) });
  return cards[d.id] = h("article", { class: "card", id: "d-" + d.id }, h("div", { class: "head" }, btn, h("label", { class: "tick", title: "I've used this one" }, box)));
}
function toggle(id, force) {
  const c = cards[id], open = force ?? !c.classList.contains("open");
  if (open && !c.querySelector(".body")) c.append(makeBody(BY[id]));
  c.classList.toggle("open", open);
  c.querySelector(".toggle").setAttribute("aria-expanded", open);
  if (c.querySelector(".body")) c.querySelector(".body").hidden = !open;
  open ? tune([440, 660], 60) : beep(300);
}
function goTo(id) {
  filter = "all"; $("#search").value = ""; setYear(NOW); view("museum"); refresh(); toggle(id, true);
  cards[id].scrollIntoView({ block: "start" }); cards[id].querySelector(".toggle").focus({ preventScroll: true });
}
const linkTo = d => h("button", { class: "link", type: "button", onclick: () => goTo(d.id) }, d.name);
const commas = list => list.flatMap((x, i) => i ? [", ", x] : [x]);
function makeBody(d) {
  const kids = LIST.filter(k => k.parent === d.id), dl = h("dl");
  const row = (a, ...b) => dl.append(h("dt", {}, a), h("dd", {}, ...b));
  row("Years", life(d)); row("From", d.from); row("Made by", d.maker);
  row("Grew from", d.parent ? linkTo(BY[d.parent]) : "Nothing. It started fresh!");
  if (kids.length) row("Led to", ...commas(kids.map(linkTo)));
  return h("div", { class: "body" },
    h("div", {}, h("h3", {}, "Is it still being used?"), h("p", {}, h("span", { class: "status" }, STATUS[d.status] + ". "), d.today),
      h("h3", {}, "History"), h("p", {}, d.history), h("h3", {}, "Fun fact"), h("p", {}, d.fact), dl),
    terminal(d));
}

/* ---------- terminal ---------- */
function promptFor(d) {
  const host = d.id;
  return { deb: `ezra@${host}:~$`, rh: `[ezra@${host} ~]$`, arch: `ezra@${host}:~>`, kali: `┌─(ezra㉿${host})─[~]$`, gentoo: `ezra@${host} ~ $`, plain: `${host}:~$`, arrow: "❯" }[d.id === "arch" || d.id === "steamos" || d.id === "manjaro" ? "rh" : d.prompt];
}
function artFor(d) {
  const pre = h("div", { class: "art", role: "img", "aria-label": d.name + " text art" });
  (ART[d.id] || ART.tux).forEach(line => { line.forEach(([t, c]) => pre.append(c ? h("span", { style: "color:" + c }, t) : t)); pre.append("\n"); });
  return pre;
}
function terminal(d) {
  const out = h("div", { class: "out", role: "log", tabindex: "0", "aria-label": d.name + " terminal output" }), past = []; let at = 0;
  const say = (...x) => { out.append(...x, "\n"); out.scrollTop = out.scrollHeight; };
  const A = t => h("span", { class: "a" }, t), B = t => h("span", { class: "b" }, t);
  const fetch = () => {
    say(artFor(d)); say(A("ezra"), "@", A(d.id)); say("-------------------");
    [["OS", d.name], ["Born", d.born], ["Status", d.status], ["Family", d.parent ? BY[d.parent].name : "independent"], ["From", d.from], ["Install", d.pkg ? d.pkg.replace(/ #$/, "") : "floppy disks"]].forEach(([k, v]) => say(A(k + ": "), String(v)));
  };
  const jokes = ["Why did the penguin cross the internet? To get to the other site.", "There are 10 kinds of people: those who understand binary and those who don't.", "Why was the computer cold? It left its Windows open.", "What is a penguin's favourite relative? Aunt Arctica."];
  const swatches = () => [["Background", 0], ["Text", 1], ["Main colour", 2], ["Second colour", 3]].forEach(([n, i]) => say(h("span", { class: "sw", style: "background:" + d.term[i] }), `${n}  ${d.term[i]}`));
  const pkgWord = (d.pkg.match(/(slackpkg|apt-get|apt|dnf|yum|pacman|zypper|emerge|apk|xbps-install|urpmi|eopkg|guix|flatpak|yast|rpm|prt-get|petget|tce-load|apx|pm|nix-shell)/) || [])[0];
  const cmds = {
    help() { say("Commands you can type:"); [["history", "the story of " + d.name], ["neofetch", "logo and computer facts"], ["colors", "this machine's colours"], ["family", "its parents and children"], ["fact", "a fun fact"], ["ls", "look at the files"], ["cat readme.txt", "read a file"], ["install <thing>", "install a program"], ["cowsay <words>", "a talking cow"], ["joke", "a joke"], ["sl", "choo choo"], ["date, whoami, uname, echo, clear", ""]].forEach(([a, b]) => say(A("  " + a.padEnd(18)), b)); say("There are some secret ones too..."); },
    history() { say(d.history); say(d.today); }, neofetch: fetch, fastfetch: fetch, logo: () => say(artFor(d)),
    colors: swatches, colours: swatches, fact: () => say(d.fact), joke: () => say(jokes[Math.floor(Math.random() * jokes.length)]),
    family() { const line = []; for (let p = d; p; p = BY[p.parent]) line.unshift(p); line.forEach((p, i) => say("   ".repeat(i) + (i ? "└─ " : ""), p === d ? A(p.name) : p.name)); LIST.filter(k => k.parent === d.id).forEach(k => say("   ".repeat(line.length) + "└─ ", B(k.name))); },
    ls: () => say(B("games  music  penguins"), "  readme.txt  secret.txt"),
    cat(a) { a[0] === "readme.txt" ? say(`Welcome to ${d.name}, Ezra! Type help to see what you can do.`) : a[0] === "secret.txt" ? say("up up down down left right left right b a") : say(a[0] ? `cat: ${a[0]}: No such file or directory` : "Meow! Try: cat readme.txt"); },
    install(a) { const p = a.filter(x => !x.startsWith("-")).join(" ") || "penguin"; if (d.pkg) say(B("$ " + d.pkg.replace(/ #$/, "") + " " + p)); else say("Please insert floppy disk 2..."); say("Reading package lists... Done"); say(A("[####################] 100%")); say(`${p} is installed! (Just pretend. Nothing on your computer changed.)`); },
    sudo(a) { const s = a.join(" "); if (/^make me a sandwich/.test(s)) say("Okay. Here is your sandwich: 🥪"); else if (a.length) run(s, true); else say("sudo gives you superpowers. Try: sudo make me a sandwich"); },
    make: a => say(a.join(" ").startsWith("me a sandwich") ? "What? Make it yourself. (Try asking with sudo.)" : "make: *** No targets specified. Stop."),
    cowsay(a) { const t = a.join(" ") || "Moo! I like " + d.name, l = "-".repeat(t.length + 2); say(h("div", { class: "art" }, ` ${l}\n< ${t} >\n ${l}\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||`)); },
    sl: () => { say(h("div", { class: "art" }, "      ====        ________\n  _D _|  |_______/        \\__I_I_____===__|\n   |(_)---  |   H\\________/ |   |        =|\n   /     |  |   H  |  |     |   |         |\n  |      |  |   H  |__--------------------|\n  | ________|___H__/__|_____/[][]~\\_______|\n  |/ |   |-----------I_____I [][] []  D   |\n__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___|\n |/-=|___|=    ||    ||    ||    |_____/~\\\n  \\_/      \\O=====O=====O=====O_/      \\_/")); say("Choo choo! You typed sl instead of ls."); tune([392, 392, 0, 392], 120); },
    date: () => say(new Date().toString()), whoami: () => say("ezra, " + rankAt(used.size)[1]), pwd: () => say("/home/ezra"),
    uname: () => say(`Linux ${d.id} (the kernel started by Linus Torvalds in 1991)`), echo: a => say(a.join(" ")), clear: () => out.replaceChildren(), hello: () => say("Hello, Ezra!"),
    tux: () => { say("Here he comes!"); runTux(); }, penguin: () => cmds.tux(), rm: () => say("Nice try! Nothing was deleted."), cd: () => say("You're already in the best folder."),
    vi: () => say("You opened vi! To escape, type :q!"), ":q!": () => say("Phew, you escaped from vi."), exit: () => toggle(d.id, false), reboot: () => boot()
  };
  function run(line, quiet) {
    const [name, ...args] = line.trim().split(/\s+/); if (!name) return;
    const key = name.toLowerCase();
    if (Object.hasOwn(cmds, key)) cmds[key](args);
    else if (pkgWord && key === pkgWord || key === d.pkg.replace("sudo ", "").split(" ")[0] && d.pkg) cmds.install(args.filter(a => !["install", "add", "-S", "-i"].includes(a)));
    else say(`${name}: command not found. Type help to see the list.`);
    if (!quiet) out.scrollTop = out.scrollHeight;
  }
  const submit = line => { say(A(promptFor(d) + " "), line); if (line.trim()) { past.push(line); at = past.length; } beep(520, 30); run(line); };
  const input = h("input", { id: "in-" + d.id, type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", onkeydown(e) {
    if (e.key === "Enter") { submit(input.value); input.value = ""; }
    else if (e.key === "ArrowUp" && past.length) { e.preventDefault(); input.value = past[at = Math.max(0, at - 1)]; }
    else if (e.key === "ArrowDown") { e.preventDefault(); at = Math.min(past.length, at + 1); input.value = past[at] ?? ""; }
    else if (e.key.length === 1) beep(180 + Math.random() * 60, 12, 0, .02);
  } });
  say(`Welcome to ${d.name}! Type `, A("help"), " and press Enter."); fetch();
  requestAnimationFrame(() => out.scrollTop = 0);
  const [tb, tf, ta, t2] = d.term;
  return h("div", { class: "term", style: `--tb:${tb};--tf:${tf};--ta:${ta};--t2:${t2}` },
    h("div", { class: "term-bar" }, h("span", {}, `${d.name} terminal`), h("span", {}, d.born)), out,
    h("div", { class: "cmd" }, h("label", { for: "in-" + d.id }, A(promptFor(d))), input),
    h("div", { class: "keys" }, ...["help", "history", "colors", "family", "joke"].map(c => h("button", { type: "button", onclick: () => submit(c) }, c))));
}

/* ---------- filters and time machine ---------- */
const FILTERS = { all: ["All", () => 1], active: ["Still used", d => d.status !== "retired"], retired: ["Retired", d => d.status === "retired"], beginner: ["Good for beginners"], gaming: ["Good for gaming"], oldpc: ["Good for old computers"], security: ["Security"], server: ["Servers"], device: ["Phones and gadgets"], tinker: ["For tinkerers"], used: ["I've used it", d => used.has(d.id)] };
let filter = "all", year = NOW, playing = 0;
const hay = Object.fromEntries(DISTROS.map(d => [d.id, [d.name, d.from, d.maker, d.history, d.today, d.fact, d.born, ...d.tags.map(t => FILTERS[t][0])].join(" ").toLowerCase()]));
function refresh() {
  const q = $("#search").value.trim().toLowerCase(), test = FILTERS[filter][1] || (d => d.tags.includes(filter));
  let shown = 0, alive = 0;
  for (const d of LIST) {
    const yes = d.born <= year && test(d) && hay[d.id].includes(q), gone = d.end && d.end < year;
    cards[d.id].hidden = !yes; cards[d.id].classList.toggle("gone", !!gone);
    if (yes) { shown++; if (!gone) alive++; }
  }
  $("#count").textContent = shown ? `Showing ${shown}. ${alive} still going in ${year}${shown - alive ? `, ${shown - alive} already retired (grey logos)` : ""}.` : year === 1991 && !q ? "No distros yet! In 1991 you had to put Linux together yourself. Drag the slider forward." : "Nothing matches. Try another word, filter or year.";
  $$("#chips button").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === filter));
}
function setYear(y) { year = y; $("#slider").value = y; $("#year").textContent = y; $("#event").textContent = YEARS[y]; refresh(); }
function stop() { clearInterval(playing); playing = 0; $("#play").textContent = "Play"; }
$("#slider").addEventListener("input", e => { stop(); setYear(+e.target.value); beep(200 + (year - 1990) * 20, 25); });
$("#play").addEventListener("click", () => {
  if (playing) return stop();
  if (year >= NOW) setYear(1991);
  $("#play").textContent = "Stop";
  playing = setInterval(() => { if (year >= NOW) return stop(); setYear(year + 1); beep(200 + (year - 1990) * 20, 40); }, 1800);
});
$("#search").addEventListener("input", refresh);

/* ---------- family tree ---------- */
function drawTree() {
  const branch = d => { const kids = LIST.filter(k => k.parent === d.id); return h("li", {}, h("button", { type: "button", onclick: () => goTo(d.id) }, logo(d), h("span", {}, d.name + " ", h("small", {}, life(d) + (used.has(d.id) ? " ✓" : "")))), ...(kids.length ? [h("ul", {}, ...kids.map(branch))] : [])); };
  $("#tree-body").replaceChildren(h("ul", {}, h("li", {}, h("span", { class: "root" }, "The Linux kernel, 1991"), h("ul", {}, ...LIST.filter(d => !d.parent).map(branch)))));
}

/* ---------- quiz ---------- */
const QUIZ = [
  ["It's Saturday morning. What do you do on the computer?", [["Play games", { bazzite: 3, steamos: 2, cachyos: 1 }], ["Make it look awesome", { omarchy: 3, garuda: 2, kubuntu: 1 }], ["Take things apart to see how they work", { arch: 3, gentoo: 2, lfs: 1 }], ["Watch videos and draw", { mint: 3, zorin: 2, ubuntu: 1 }]]],
  ["Pick a super power.", [["Super speed", { cachyos: 3, omarchy: 1, puppy: 1 }], ["Invisibility", { tails: 4, qubes: 1 }], ["Time travel", { nixos: 4, slackware: 1 }], ["Being friends with everyone", { ubuntu: 3, mint: 2 }]]],
  ["Something breaks. What now?", [["Fix it myself!", { arch: 2, omarchy: 2, gentoo: 2 }], ["Ask a friend", { ubuntu: 2, mint: 2, zorin: 1 }], ["Investigate like a detective", { kali: 4, parrot: 1 }], ["Go back to when it worked", { nixos: 2, bazzite: 2 }]]],
  ["Which computer would you choose?", [["A glowing gaming machine", { bazzite: 2, garuda: 3, cachyos: 1 }], ["A tiny one I can put in a robot", { raspberry: 5 }], ["A dusty old one from the attic", { puppy: 4, slackware: 2 }], ["A laptop with lots of keyboard shortcuts", { omarchy: 3, arch: 1 }]]],
  ["Pick an animal.", [["Dragon", { garuda: 2, kali: 2 }], ["Puppy", { puppy: 3, mint: 1 }], ["Penguin", { gentoo: 2, slackware: 2, raspberry: 1 }], ["Eagle, zooming about", { omarchy: 2, cachyos: 2 }]]]
];
function quiz(i = 0, pts = {}) {
  const el = $("#quiz-body");
  if (i < QUIZ.length) {
    const [q, as] = QUIZ[i];
    return el.replaceChildren(h("p", {}, `Question ${i + 1} of ${QUIZ.length}`), h("p", { class: "q", tabindex: "-1" }, q), h("div", { class: "answers" }, ...as.map(([t, p]) => h("button", { type: "button", onclick() { beep(500 + i * 90); const n = { ...pts }; for (const k in p) n[k] = (n[k] || 0) + p[k]; quiz(i + 1, n); el.querySelector("[tabindex]").focus(); } }, t))));
  }
  const d = BY[Object.entries(pts).sort((a, b) => b[1] - a[1])[0][0]];
  tune([523, 659, 784, 1047]);
  el.replaceChildren(h("div", { class: "result" }, logo(d), h("p", { class: "q", tabindex: "-1" }, `Ezra, you are ${d.name}!`)), h("p", {}, d.history), h("div", { class: "row" }, h("button", { type: "button", onclick: () => goTo(d.id) }, "Open " + d.name), h("button", { type: "button", onclick: () => quiz() }, "Try again")));
}

/* ---------- views, theme, buttons ---------- */
function view(v) { for (const s of ["museum", "tree", "quiz"]) $("#" + s).hidden = s !== v; $$("nav button").forEach(b => b.setAttribute("aria-current", b.dataset.view === v)); if (v !== "museum") stop(); }
$$("nav button").forEach(b => b.addEventListener("click", () => { view(b.dataset.view); beep(); }));
function theme(t) { document.documentElement.dataset.theme = t; store.set("theme", t); $$(".themes button").forEach(b => b.setAttribute("aria-pressed", b.dataset.set === t)); }
$$(".themes button").forEach(b => b.addEventListener("click", () => { theme(b.dataset.set); beep(); }));
function scan(on) { document.body.classList.toggle("scan", on); $("#scan").setAttribute("aria-pressed", on); store.set("scan", on); }
$("#scan").addEventListener("click", () => { scan(!document.body.classList.contains("scan")); beep(); });
$("#sound").addEventListener("click", () => { sound = !sound; store.set("sound", sound); $("#sound").setAttribute("aria-pressed", sound); beep(880); });

/* ---------- moving check marks ---------- */
$("#backup").addEventListener("click", () => { $("#code").value = "EZRA:" + [...used].join(","); $("#dlg-msg").textContent = ""; $("#dlg").showModal(); });
$("#copy").addEventListener("click", async () => {
  $("#code").select();
  let ok = false; try { await navigator.clipboard.writeText($("#code").value); ok = true; } catch { ok = document.execCommand("copy"); }
  $("#dlg-msg").textContent = ok ? "Copied!" : "Press Ctrl+C to copy the code.";
});
$("#load").addEventListener("click", () => {
  const m = $("#code").value.trim().match(/^EZRA:([a-z0-9,\s]*)$/i);
  if (!m) return $("#dlg-msg").textContent = "That isn't a museum code. It should start with EZRA:";
  used = new Set(m[1].toLowerCase().split(/[\s,]+/).filter(id => BY[id])); store.set("used", [...used]); syncUsed();
  $("#dlg-msg").textContent = `Loaded ${used.size} check mark${used.size === 1 ? "" : "s"}!`;
});

/* ---------- secret code ---------- */
const CODE = "ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a".split(" "); let keys = [];
addEventListener("keydown", e => { keys = [...keys, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-CODE.length); if (keys.join() === CODE.join()) { keys = []; runTux(); } });
let taps = 0; $("#tux").append(penguin(64));
$("#tux").addEventListener("click", () => { beep(400 + taps * 120); if (++taps >= 5) { taps = 0; runTux(); } });

/* ---------- boot screen ---------- */
let bootTimer;
function boot() {
  const pre = $("#boot-text"), lines = ["EZRA-BIOS v1.0  (C) 1986 Pretend Computers", ""], mem = [64, 128, 256, 384, 512, 640];
  const after = ["", "Floppy drive A: ... OK", "Keyboard ......... OK", "Penguin .......... OK", `Loading ${DISTROS.length} operating systems ... OK`, "", "Welcome, Ezra.", "READY."];
  let i = 0; clearInterval(bootTimer); $("#boot").hidden = false; $("#boot-skip").focus({ preventScroll: true });
  const tick = () => {
    if (i < mem.length) pre.textContent = [...lines, `Memory test: ${mem[i]} KB`].join("\n");
    else if (i < mem.length + after.length) pre.textContent = [...lines, "Memory test: 640 KB OK", ...after.slice(0, i - mem.length + 1)].join("\n");
    else if (i > mem.length + after.length + 4) return endBoot();
    i++;
  };
  tick(); bootTimer = setInterval(tick, matchMedia("(prefers-reduced-motion:reduce)").matches ? 20 : 190);
}
function endBoot() { clearInterval(bootTimer); if ($("#boot").hidden) return; $("#boot").hidden = true; try { sessionStorage.setItem("booted", "1"); } catch {} tune([523, 784, 1047]); }
addEventListener("keydown", e => { if (!$("#boot").hidden && !["Shift", "Control", "Alt", "Meta"].includes(e.key)) { e.preventDefault(); endBoot(); } });
$("#boot").addEventListener("click", endBoot);
$("#reboot").addEventListener("click", boot);

/* ---------- go! ---------- */
$("#chips").append(...Object.entries(FILTERS).map(([k, [t]]) => h("button", { type: "button", "data-f": k, onclick() { filter = k; refresh(); beep(); } }, t)));
$("#grid").append(...LIST.map(makeCard));
theme(store.get("theme", "c64")); scan(store.get("scan", true)); $("#sound").setAttribute("aria-pressed", sound);
view("museum"); setYear(NOW); syncUsed(); quiz();
let booted; try { booted = sessionStorage.getItem("booted"); } catch {}
booted ? $("#boot").hidden = true : boot();
