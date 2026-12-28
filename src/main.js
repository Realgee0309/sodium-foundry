import "./styles.css";
import { createFoundryGL } from "./gl.js";

const SCENES = ["about", "work", "stack", "bench", "contact"];
const ROOM_LABEL = {
  about: "01 about",
  work: "02 work",
  stack: "03 stack",
  bench: "04 bench",
  contact: "05 contact",
};
const STATUS = {
  about: "section · about",
  work: "section · work",
  stack: "section · stack",
  bench: "section · bench",
  contact: "section · contact",
};
const THEMES = ["sodium", "slag", "tea"];
const COMMANDS = ["help", "about", "work", "stack", "bench", "contact", "go", "open", "theme", "heat", "lamp", "who", "history", "clear"];

const WORK_SLOTS = [
  { id: "01", title: "Project slot", body: "Add a project. Placeholder: name, role, and outcome are not filled in." },
  { id: "02", title: "Project slot", body: "Add a project. Placeholder, not a case study." },
  { id: "03", title: "Project slot", body: "Add a project. Placeholder for links and notes." },
];

const STACK_SLOTS = [
  { id: "01", title: "Stack slot", body: "Add a language." },
  { id: "02", title: "Stack slot", body: "Add a tool." },
  { id: "03", title: "Stack slot", body: "Add a platform." },
  { id: "04", title: "Stack slot", body: "Add a practice." },
];

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = matchMedia("(pointer: coarse)").matches;
const isMobile = window.innerWidth < 820 || isTouch;

if (reducedMotion) document.body.classList.add("reduce-motion");
if (isTouch) document.body.classList.add("is-touch");

const pourCanvas = document.getElementById("pour-canvas");
const cursorEl = document.getElementById("cursor");
const cursorLag = document.getElementById("cursor-lag");
const statusEl = document.getElementById("status");
const railFill = document.getElementById("rail-fill");
const heatEl = document.getElementById("meter-heat");
const heatFill = document.getElementById("heat-fill");
const castsEl = document.getElementById("meter-casts");
const letterEl = document.getElementById("meter-letter");
const workGrid = document.getElementById("work-grid");
const stackGrid = document.getElementById("stack-grid");
const workDetail = document.getElementById("work-detail");
const stackDetail = document.getElementById("stack-detail");
const castLayer = document.getElementById("cast-layer");
const logEl = document.getElementById("log");
const orbitEl = document.getElementById("orbit");
const titleEl = document.getElementById("hero-title");
const instrument = document.querySelector(".instrument");
const slate = document.getElementById("slate");
const slateToggle = document.getElementById("slate-toggle");
const slateClose = document.getElementById("slate-close");
const slateOut = document.getElementById("slate-out");
const slateForm = document.getElementById("slate-form");
const slateIn = document.getElementById("slate-in");
const footRoom = document.getElementById("foot-room");
const footHeat = document.getElementById("foot-heat");
const footTheme = document.getElementById("foot-theme");
const footSlate = document.getElementById("foot-slate");

const foundry = createFoundryGL(document.getElementById("gl"), { reducedMotion, isMobile });

const pointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.42, down: false };
const lag = { x: pointer.x, y: pointer.y };
let casts = 0;
let heat = 0.18;
let activeScene = "about";
let theme = "sodium";
let slateOpen = false;
let typeToken = 0;
let commandChain = Promise.resolve();
const trail = [];
const blooms = [];
const history = [];
let historyIndex = 0;
const pourCtx = pourCanvas.getContext("2d");

function resizePour() {
  const pr = Math.min(window.devicePixelRatio || 1, 1.75);
  pourCanvas.width = Math.floor(window.innerWidth * pr);
  pourCanvas.height = Math.floor(window.innerHeight * pr);
  pourCanvas.style.width = `${window.innerWidth}px`;
  pourCanvas.style.height = `${window.innerHeight}px`;
  pourCtx.setTransform(pr, 0, 0, pr, 0, 0);
}

function log(line) {
  const item = document.createElement("li");
  item.textContent = line;
  logEl.prepend(item);
  while (logEl.children.length > 3) logEl.lastChild.remove();
}

function walkTo(name) {
  document.getElementById(name)?.scrollIntoView({
    behavior: reducedMotion ? "auto" : "smooth",
    block: "start",
  });
}

function setScene(name) {
  if (name === activeScene) return;
  activeScene = name;
  foundry.setScene(SCENES.indexOf(name));
  foundry.setBank(name === "contact" ? 1 : 0);
  document.body.classList.toggle("is-banked", name === "contact");
  if (name === "contact") heat = Math.min(heat, 0.22);
  if (!reducedMotion) {
    document.body.classList.remove("is-crossing");
    void document.body.offsetWidth;
    document.body.classList.add("is-crossing");
    const section = document.getElementById(name);
    section.classList.remove("is-entering");
    void section.offsetWidth;
    section.classList.add("is-entering");
  }
  statusEl.textContent = STATUS[name];
  footRoom.textContent = ROOM_LABEL[name];
  document.querySelectorAll(".scenes a").forEach((a) => {
    a.classList.toggle("is-active", a.dataset.scene === name);
  });
  log(STATUS[name]);
}

function stampLetter(x, y, letter) {
  const node = document.createElement("span");
  node.className = "cast";
  node.textContent = letter;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  node.style.setProperty("--dx", `${(Math.random() - 0.5) * 40}px`);
  castLayer.appendChild(node);
  window.setTimeout(() => node.remove(), 2800);
}

function addCast(x, y, letter = "·") {
  casts += 1;
  heat = Math.min(1, heat + 0.08);
  castsEl.textContent = String(casts);
  letterEl.textContent = letter;
  stampLetter(x, y, letter);
  blooms.push({ x, y, t: performance.now() });
  foundry.burst(x / window.innerWidth, y / window.innerHeight);
  log(`mark ${letter} · still cooling`);
}

function buildName() {
  const lines = [
    ["Saltrick", document.getElementById("name-a")],
    ["Pajon", document.getElementById("name-b")],
  ];
  let index = 0;
  lines.forEach(([text, line]) => {
    [...text].forEach((letter) => {
      const span = document.createElement("span");
      span.className = "ch";
      span.style.setProperty("--i", String(index));
      span.textContent = letter;
      line.appendChild(span);
      index += 1;
    });
  });
}

function buildOrbit() {
  const letters = "SODIUMSYSTEM".split("");
  letters.forEach((letter, i) => {
    const span = document.createElement("span");
    span.textContent = letter;
    span.style.setProperty("--a", `${(360 / letters.length) * i}deg`);
    orbitEl.appendChild(span);
  });
}

function buildSlots(grid, slots, detail, kind) {
  slots.forEach((slot, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slot-card";
    btn.style.animationDelay = `${index * 40}ms`;
    btn.setAttribute("role", "listitem");
    btn.innerHTML = `<p class="slot-label">${slot.title} ${slot.id}</p><h3>Add ${kind}</h3><p>${slot.body}</p>`;
    const light = () => {
      grid.querySelectorAll(".slot-card").forEach((el) => el.classList.remove("is-lit"));
      btn.classList.add("is-lit");
      detail.textContent = `${slot.title} ${slot.id} · ${slot.body}`;
    };
    btn.addEventListener("pointerenter", light);
    btn.addEventListener("focus", light);
    btn.addEventListener("click", light);
    grid.appendChild(btn);
  });
}

function strokeTrail(points, width, color, blur) {
  if (points.length < 2) return;
  pourCtx.beginPath();
  pourCtx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const point = points[i];
    pourCtx.quadraticCurveTo(prev.x, prev.y, (prev.x + point.x) / 2, (prev.y + point.y) / 2);
  }
  const last = points[points.length - 1];
  pourCtx.lineTo(last.x, last.y);
  pourCtx.strokeStyle = color;
  pourCtx.lineWidth = width;
  pourCtx.shadowColor = color;
  pourCtx.shadowBlur = blur;
  pourCtx.stroke();
}

function drawPour() {
  pourCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (reducedMotion || activeScene !== "bench") return;
  const now = performance.now();
  while (trail.length && now - trail[0].t > 14000) trail.shift();
  while (blooms.length && now - blooms[0].t > 9000) blooms.shift();
  pourCtx.lineCap = "round";
  pourCtx.lineJoin = "round";
  if (trail.length > 1) {
    strokeTrail(trail, 28, "rgba(122, 52, 16, 0.34)", 0);
    strokeTrail(trail, 15, "rgba(255, 138, 42, 0.5)", 16);
    strokeTrail(
      trail.filter((p) => now - p.t < 800),
      6,
      "rgba(255, 236, 200, 0.92)",
      12
    );
  }
  blooms.forEach((bloom) => {
    const age = Math.min(1, (now - bloom.t) / 9000);
    pourCtx.beginPath();
    pourCtx.arc(bloom.x, bloom.y, 10 + age * 28, 0, Math.PI * 2);
    pourCtx.strokeStyle = `rgba(255, 186, 110, ${0.45 * (1 - age)})`;
    pourCtx.lineWidth = 1.5;
    pourCtx.stroke();
  });
  pourCtx.shadowBlur = 0;
}

function updateFocus() {
  document.querySelectorAll(".scene").forEach((scene) => {
    const rect = scene.getBoundingClientRect();
    const mid = rect.top + rect.height / 2;
    const dist = Math.abs(mid - window.innerHeight / 2) / window.innerHeight;
    const focus = Math.max(0, Math.min(1, 1.15 - dist));
    scene.style.setProperty("--focus", focus.toFixed(3));
  });
  if (!reducedMotion && titleEl) {
    const nx = (pointer.x / window.innerWidth - 0.5) * 14;
    const ny = (pointer.y / window.innerHeight - 0.5) * 10;
    titleEl.style.setProperty("--px", `${nx}px`);
    titleEl.style.setProperty("--py", `${ny}px`);
    titleEl.querySelectorAll(".ch.is-live").forEach((ch) => {
      const r = ch.getBoundingClientRect();
      const dx = pointer.x - (r.left + r.width / 2);
      const dy = pointer.y - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      const pull = Math.max(0, 1 - d / 260);
      ch.style.setProperty("--lx", `${(-dx / (d || 1)) * pull * 7}px`);
      ch.style.setProperty("--ly", `${(-dy / (d || 1)) * pull * 5}px`);
    });
  }
  if (instrument && !reducedMotion && !isMobile) {
    instrument.style.setProperty("--ix", `${(pointer.x / window.innerWidth - 0.5) * 16}px`);
    instrument.style.setProperty("--iy", `${(pointer.y / window.innerHeight - 0.5) * 12}px`);
  }
  if (orbitEl && !reducedMotion) {
    const letters = orbitEl.children;
    const spin = performance.now() / 46;
    for (let i = 0; i < letters.length; i++) {
      letters[i].style.setProperty("--a", `${spin + (360 / letters.length) * i}deg`);
    }
  }
}

function tick() {
  const rest = activeScene === "contact" ? 0.08 : 0.16;
  heat += (rest - heat) * 0.012;
  if (pointer.down) heat = Math.min(1, heat + 0.02);
  foundry.setHeat(heat);
  heatEl.textContent = heat.toFixed(2);
  heatFill.style.width = `${Math.round(heat * 100)}%`;
  footHeat.textContent = `heat ${heat.toFixed(2)}`;
  drawPour();
  updateFocus();
  if (!isTouch && !reducedMotion) {
    lag.x += (pointer.x - lag.x) * 0.16;
    lag.y += (pointer.y - lag.y) * 0.16;
    cursorLag.style.transform = `translate3d(${lag.x}px, ${lag.y}px, 0)`;
  }
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const progress = max > 0 ? window.scrollY / max : 0;
  railFill.style.height = `${Math.round(progress * 100)}%`;
  requestAnimationFrame(tick);
}

function onPointer(e) {
  const x = e.clientX;
  const y = e.clientY;
  const dx = x - pointer.x;
  const dy = y - pointer.y;
  pointer.x = x;
  pointer.y = y;
  const speed = Math.hypot(dx, dy);
  foundry.setPointer(x / window.innerWidth, y / window.innerHeight, speed);
  if (!isTouch) {
    cursorEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    cursorEl.style.setProperty("--stretch", Math.min(1.4, speed / 28).toFixed(2));
  }
  if (speed > 1.2) {
    heat = Math.min(1, heat + speed * 0.0015);
    if (!reducedMotion && (activeScene === "bench" || pointer.down)) {
      trail.push({ x, y, t: performance.now() });
      if (trail.length > 260) trail.shift();
    }
  }
}

function observeScenes() {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.45) setScene(entry.target.dataset.scene);
      });
    },
    { threshold: [0.45, 0.6] }
  );
  document.querySelectorAll(".scene").forEach((scene) => io.observe(scene));

  const reveal = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("is-in");
      });
    },
    { threshold: 0.2 }
  );
  document.querySelectorAll(".scene h2, .scene .body, .slot-grid, .contact-grid, .meters, .about-slot").forEach((el) => {
    el.classList.add("reveal");
    reveal.observe(el);
  });
}

function setTheme(name) {
  if (!THEMES.includes(name)) return false;
  theme = name;
  document.body.dataset.theme = name;
  foundry.setTheme(name);
  footTheme.textContent = `theme ${name}`;
  log(`theme · ${name}`);
  return true;
}

function typeEcho(node, text, token) {
  return new Promise((resolve) => {
    const start = performance.now();
    const duration = Math.min(480, Math.max(180, text.length * 14));
    const step = (now) => {
      if (token !== typeToken) {
        node.textContent = text;
        resolve();
        return;
      }
      const t = Math.min(1, (now - start) / duration);
      node.textContent = text.slice(0, Math.ceil(text.length * t));
      slateOut.scrollTop = slateOut.scrollHeight;
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

async function printLines(lines, token) {
  for (const line of lines) {
    if (token !== typeToken) return;
    const node = document.createElement("div");
    node.className = `slate-line${line.kind ? ` ${line.kind}` : ""}`;
    slateOut.appendChild(node);
    const text = line.text;
    if (reducedMotion || line.kind !== "is-cmd") {
      node.textContent = text;
    } else {
      await typeEcho(node, text, token);
    }
    slateOut.scrollTop = slateOut.scrollHeight;
  }
}

function openSlate(prefill = "") {
  slateOpen = true;
  slate.hidden = false;
  slateToggle.setAttribute("aria-expanded", "true");
  footSlate.textContent = "slate open";
  if (prefill) slateIn.value = prefill;
  slateIn.focus();
  if (!slateOut.childElementCount) {
    printLines(
      [
        { text: "SODIUM slate. Commands open the portfolio sections.", kind: "is-dim" },
        { text: "Type help. Tab completes. Arrows walk the history.", kind: "is-dim" },
      ],
      ++typeToken
    );
  }
}

function closeSlate() {
  slateOpen = false;
  slate.hidden = true;
  slateToggle.setAttribute("aria-expanded", "false");
  footSlate.textContent = "slate closed";
  slateIn.blur();
}

function helpLines() {
  return [
    "help              list these commands",
    "about             open the introduction",
    "work              open selected work",
    "stack             open the stack",
    "bench             open the working bench",
    "contact           open contact",
    "go <section>      walk to a section",
    "open <section>    same as go",
    "theme <name>      sodium, slag, or tea",
    "heat              read the bench heat",
    "lamp              lift the lamp",
    "who               name the owner of this shell",
    "history           show recent commands",
    "clear             wipe the slate",
  ].map((text) => ({ text }));
}

function resolveRoom(value) {
  if (!value) return null;
  const key = value.toLowerCase();
  if (SCENES.includes(key)) return key;
  const index = Number(key);
  if (index >= 1 && index <= 5) return SCENES[index - 1];
  return null;
}

function runCommand(raw) {
  commandChain = commandChain.then(() => executeCommand(raw)).catch(() => {});
  return commandChain;
}

async function executeCommand(raw) {
  const input = raw.trim();
  if (!input) return;
  history.push(input);
  historyIndex = history.length;
  const token = ++typeToken;
  await printLines([{ text: `saltrick@sodium:~$ ${input}`, kind: "is-cmd" }], token);
  const [cmd, ...rest] = input.split(/\s+/);
  const arg = rest.join(" ");
  const name = cmd.toLowerCase();

  if (name === "help") {
    await printLines(helpLines(), token);
    return;
  }
  if (SCENES.includes(name) || name === "go" || name === "open") {
    const room = SCENES.includes(name) ? name : resolveRoom(arg);
    if (!room) {
      await printLines([{ text: "Name a section: about, work, stack, bench, or contact.", kind: "is-dim" }], token);
      return;
    }
    walkTo(room);
    await printLines([{ text: `Opening ${room}.` }], token);
    return;
  }
  if (name === "theme") {
    if (!arg) {
      await printLines([{ text: `Current theme ${theme}. Try sodium, slag, or tea.` }], token);
      return;
    }
    if (!setTheme(arg.toLowerCase())) {
      await printLines([{ text: "Themes are sodium, slag, and tea.", kind: "is-dim" }], token);
      return;
    }
    await printLines([{ text: `The shell takes the ${theme} theme.` }], token);
    return;
  }
  if (name === "heat") {
    await printLines([{ text: `Bench heat ${heat.toFixed(2)}.` }], token);
    return;
  }
  if (name === "lamp") {
    heat = Math.min(1, heat + 0.28);
    foundry.burst(pointer.x / window.innerWidth, pointer.y / window.innerHeight);
    await printLines([{ text: "The lamp lifts." }], token);
    return;
  }
  if (name === "who") {
    await printLines(
      [
        { text: "Saltrick Pajon. Software engineer." },
        { text: "Work, stack, and contact entries are placeholders until they are added.", kind: "is-dim" },
      ],
      token
    );
    return;
  }
  if (name === "history") {
    await printLines(history.map((item, i) => ({ text: `${i + 1}  ${item}` })), token);
    return;
  }
  if (name === "clear") {
    slateOut.replaceChildren();
    return;
  }
  await printLines([{ text: `No command named ${name}. Type help.`, kind: "is-dim" }], token);
}

function completeInput() {
  const value = slateIn.value;
  const parts = value.trimStart().split(/\s+/);
  const endsWithSpace = /\s$/.test(value);
  if (parts.length <= 1 && !endsWithSpace) {
    const prefix = (parts[0] || "").toLowerCase();
    const hits = COMMANDS.filter((cmd) => cmd.startsWith(prefix));
    if (hits.length === 1) slateIn.value = `${hits[0]} `;
    else if (hits.length > 1) printLines(hits.map((text) => ({ text, kind: "is-dim" })), ++typeToken);
    return;
  }
  const cmd = parts[0].toLowerCase();
  const prefix = (endsWithSpace ? "" : parts[parts.length - 1] || "").toLowerCase();
  let pool = [];
  if (cmd === "go" || cmd === "open") pool = [...SCENES, "1", "2", "3", "4", "5"];
  if (cmd === "theme") pool = THEMES;
  const hits = pool.filter((item) => item.toLowerCase().startsWith(prefix));
  if (hits.length === 1) slateIn.value = `${cmd} ${hits[0]}`;
  else if (hits.length > 1) printLines(hits.map((text) => ({ text, kind: "is-dim" })), ++typeToken);
}

buildName();
buildOrbit();
buildSlots(workGrid, WORK_SLOTS, workDetail, "a project");
buildSlots(stackGrid, STACK_SLOTS, stackDetail, "a skill");
resizePour();
observeScenes();
log("shell lit");
statusEl.textContent = STATUS.about;
document.querySelector('.scenes a[data-scene="about"]').classList.add("is-active");
foundry.setTheme("sodium");
window.setTimeout(() => {
  titleEl.querySelectorAll(".ch").forEach((ch) => ch.classList.add("is-live"));
}, reducedMotion ? 0 : 1600);

window.addEventListener("resize", resizePour);
window.addEventListener("pointermove", onPointer, { passive: true });
window.addEventListener("pointerdown", (e) => {
  if (e.target.closest("a, button, input, .slate")) return;
  pointer.down = true;
  document.body.classList.add("is-dragging");
  cursorEl.classList.add("is-hot");
  onPointer(e);
  if (activeScene === "bench" || activeScene === "about") addCast(e.clientX, e.clientY);
});
window.addEventListener("pointerup", () => {
  pointer.down = false;
  document.body.classList.remove("is-dragging");
  cursorEl.classList.remove("is-hot");
});

slateToggle.addEventListener("click", () => {
  if (slateOpen) closeSlate();
  else openSlate();
});
slateClose.addEventListener("click", closeSlate);
slateForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const value = slateIn.value;
  slateIn.value = "";
  runCommand(value);
});
slateIn.addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    completeInput();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (!history.length) return;
    historyIndex = Math.max(0, historyIndex - 1);
    slateIn.value = history[historyIndex] || "";
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    historyIndex = Math.min(history.length, historyIndex + 1);
    slateIn.value = history[historyIndex] || "";
  } else if (e.key === "Escape") {
    e.preventDefault();
    closeSlate();
  }
});

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (slateOpen) return;
  if (e.key === "/" || e.key === "?") {
    e.preventDefault();
    openSlate(e.key === "?" ? "help" : "");
    return;
  }
  if (e.target.closest("input, textarea")) return;
  if (e.key >= "1" && e.key <= "5") {
    walkTo(SCENES[Number(e.key) - 1]);
    return;
  }
  if (e.key === "j" || e.key === "J") {
    walkTo(SCENES[Math.min(SCENES.length - 1, SCENES.indexOf(activeScene) + 1)]);
    return;
  }
  if (e.key === "k" || e.key === "K") {
    walkTo(SCENES[Math.max(0, SCENES.indexOf(activeScene) - 1)]);
  }
});

requestAnimationFrame(tick);
