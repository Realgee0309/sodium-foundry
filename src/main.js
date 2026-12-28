import "./styles.css";
import { mountWall } from "./wall.js";

const THEMES = ["ink", "phosphor", "vellum"];
const BUFFERS = ["about", "work", "stack", "contact"];
const COMMANDS = ["help", "whoami", "about", "work", "stack", "contact", "open", "theme", "layers", "history", "clear"];

const SLOTS = [
  { id: "01", mark: "grid" },
  { id: "02", mark: "nodes" },
  { id: "03", mark: "wave" },
  { id: "04", mark: "stack" },
  { id: "05", mark: "path" },
];

const STACK = [
  { id: "01", label: "Stack slot", field: "language" },
  { id: "02", label: "Stack slot", field: "tool" },
  { id: "03", label: "Stack slot", field: "platform" },
  { id: "04", label: "Stack slot", field: "practice" },
];

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reducedMotion) document.body.classList.add("reduce-motion");

const wall = document.getElementById("wall");
const wallDepth = document.getElementById("wall-depth");
const editorBody = document.getElementById("editor-body");
const editorFile = document.getElementById("editor-file");
const editorPath = document.getElementById("editor-path");
const editorPos = document.getElementById("editor-pos");
const editorMode = document.getElementById("editor-mode");
const wheel = document.getElementById("wheel");
const wheelTrack = document.getElementById("wheel-track");
const wheelReadout = document.getElementById("wheel-readout");
const paneTitle = document.getElementById("pane-title");
const paneKicker = document.getElementById("pane-kicker");
const paneHeading = document.getElementById("pane-heading");
const paneCopy = document.getElementById("pane-copy");
const paneFields = document.getElementById("pane-fields");
const diagram = document.getElementById("diagram");
const termOut = document.getElementById("term-out");
const termForm = document.getElementById("term-form");
const termIn = document.getElementById("term-in");
const termMode = document.getElementById("term-mode");
const enterBtn = document.getElementById("enter-btn");
const enterHint = document.getElementById("enter-hint");
const themeBtn = document.getElementById("theme-btn");
const cmdline = document.getElementById("cmdline");
const cmdIn = document.getElementById("cmd-in");
const sideBody = document.getElementById("side-body");
const stMode = document.getElementById("st-mode");
const stTheme = document.getElementById("st-theme");
const stBuffer = document.getElementById("st-buffer");
const stSlot = document.getElementById("st-slot");
const stTerm = document.getElementById("st-term");
const stClock = document.getElementById("st-clock");

const state = {
  phase: "intro",
  buffer: "intro",
  slot: 0,
  theme: "ink",
  cursor: 0,
  column: 0,
  history: [],
  historyIndex: 0,
  started: Date.now(),
};

const wheelMotion = { current: 0, target: 0, dragging: false, lastY: 0, lastX: 0 };

mountWall(wall, wallDepth);
document.body.classList.add("is-booting");
window.setTimeout(() => document.body.classList.remove("is-booting"), reducedMotion ? 0 : 900);

function escapeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function paint(line) {
  if (!line) return "&nbsp;";
  if (line.trimStart().startsWith("//")) return `<span class="c">${escapeHtml(line)}</span>`;
  const parts = [];
  const tokenized = escapeHtml(line).replace(/("[^"]*")/g, (match) => {
    parts.push(`<span class="s">${match}</span>`);
    return `\u0000${parts.length - 1}\u0000`;
  });
  return tokenized
    .replace(/\b(const|function|return|if|export)\b/g, '<span class="k">$1</span>')
    .replace(/\u0000(\d+)\u0000/g, (_, index) => parts[Number(index)]);
}

function markShapes(kind) {
  const common = 'fill="none" stroke="currentColor" stroke-width="1.2"';
  if (kind === "nodes") {
    return `<circle cx="24" cy="32" r="7" ${common}/><circle cx="60" cy="18" r="7" ${common}/><circle cx="96" cy="40" r="7" ${common}/><path d="M31 30 L53 21 M67 22 L89 36" ${common}/>`;
  }
  if (kind === "wave") {
    return `<path d="M8 34 C 22 10, 34 54, 50 32 S 78 12, 94 34 S 112 48, 114 30" ${common}/>`;
  }
  if (kind === "stack") {
    return `<rect x="28" y="12" width="64" height="12" ${common}/><rect x="22" y="26" width="76" height="12" ${common}/><rect x="16" y="40" width="88" height="12" ${common}/>`;
  }
  if (kind === "path") {
    return `<path d="M14 46 C 34 46, 34 16, 58 16 S 86 46, 108 28" ${common}/><circle cx="14" cy="46" r="3" ${common}/><circle cx="108" cy="28" r="3" ${common}/>`;
  }
  return `<rect x="10" y="10" width="100" height="42" ${common}/><path d="M10 24 H110 M40 10 V52 M78 10 V52" ${common}/>`;
}

function markSvg(kind) {
  return `<svg viewBox="0 0 120 62" aria-hidden="true">${markShapes(kind)}</svg>`;
}

function bufferLines() {
  const slot = SLOTS[state.slot];
  if (state.buffer === "intro") {
    return [
      "// sodium/shell.sodium",
      "// one viewport. layers, not rooms.",
      "",
      'const owner = "Saltrick Pajon"',
      'const role = "software engineer"',
      'const layers = ["wall", "wheel", "editor", "pane", "terminal"]',
      "",
      "function openShell() {",
      "  wheel.align()",
      "  terminal.ready()",
      "  return compose(layers)",
      "}",
      "",
      "// about, work, stack, and contact stay unfilled",
      "// until the real entries are added.",
      "",
      "enter  opens the shell",
      ":theme switches ink, phosphor, vellum",
    ];
  }
  if (state.buffer === "about") {
    return [
      "// about.sodium",
      'const owner = "Saltrick Pajon"',
      'const role = "software engineer"',
      "",
      "// About slot",
      "// introduction: unfilled",
      "// This buffer is a placeholder, not a biography.",
    ];
  }
  if (state.buffer === "work") {
    return [
      `// work/${slot.id}.sodium`,
      `slot ${slot.id}`,
      "state     unfilled",
      "name      —",
      "role      —",
      "outcome   —",
      "",
      "// Placeholder slot. No project is listed yet.",
      "// Counts stay empty until real figures exist.",
    ];
  }
  if (state.buffer === "stack") {
    return [
      "// stack.sodium",
      ...STACK.map((item) => `${item.id}  ${item.label}  ${item.field}  —`),
      "",
      "// Skills are not filled in.",
    ];
  }
  return [
    "// contact.sodium",
    "// Contact slot",
    "email   —",
    "link    —",
    "note    —",
    "",
    "// Contact details are not on this site yet.",
  ];
}

function renderEditor() {
  const lines = bufferLines();
  state.cursor = Math.min(state.cursor, Math.max(0, lines.length - 1));
  const current = lines[state.cursor] || "";
  state.column = Math.min(state.column, current.length);
  editorBody.innerHTML = lines
    .map((line, i) => {
      let body = paint(line);
      if (i === state.cursor) {
        const left = escapeHtml(line.slice(0, state.column));
        const right = escapeHtml(line.slice(state.column));
        body = `${paint(line.slice(0, state.column))}<span class="caret" aria-hidden="true"></span>${right ? escapeHtml(line.slice(state.column)) : ""}`;
        if (!line) body = '<span class="caret" aria-hidden="true"></span>';
        void left;
      }
      return `<div class="ed-line${i === state.cursor ? " is-cursor" : ""}"><span class="ln">${String(i + 1).padStart(2, "0")}</span><code>${body}</code></div>`;
    })
    .join("");
  const file = state.buffer === "intro" ? "shell.sodium" : `${state.buffer}.sodium`;
  editorFile.textContent = file;
  editorPath.textContent = `~/sodium/${file}`;
  editorPos.textContent = `${state.cursor + 1}:${state.column + 1}`;
  editorMode.textContent = state.phase === "intro" ? "VIEW" : "READ";
}

function renderDiagram() {
  const slot = SLOTS[state.slot];
  diagram.innerHTML = `<svg viewBox="0 0 320 118" role="img" aria-label="Placeholder diagram for slot ${slot.id}">
    <rect x="6" y="6" width="308" height="106" fill="none" stroke="currentColor" stroke-opacity="0.35"/>
    <text x="16" y="22" fill="currentColor" font-size="10">slot ${slot.id} · unfilled</text>
    <g transform="translate(100 28)">${markShapes(slot.mark)}</g>
    <text x="16" y="102" fill="currentColor" font-size="10">drawing placeholder</text>
  </svg>`;
}

function wrappedOffset(index, center) {
  let offset = index - center;
  const half = SLOTS.length / 2;
  if (offset > half) offset -= SLOTS.length;
  if (offset < -half) offset += SLOTS.length;
  return offset;
}

function placeWheel() {
  const mobile = window.innerWidth < 900;
  const rect = wheelTrack.getBoundingClientRect();
  if (wheelTrack.childElementCount !== SLOTS.length) {
    wheelTrack.innerHTML = SLOTS.map(
      (slot, index) =>
        `<button class="wheel-card" type="button" data-slot="${index}">${markSvg(slot.mark)}<small>slot ${slot.id}</small><strong>unfilled</strong><span>placeholder</span></button>`
    ).join("");
  }
  [...wheelTrack.children].forEach((card, index) => {
    const offset = wrappedOffset(index, wheelMotion.current);
    const active = Math.abs(offset) < 0.5;
    card.classList.toggle("is-active", active);
    card.style.zIndex = String(20 - Math.round(Math.abs(offset) * 4));
    card.style.opacity = String(Math.max(0.18, 1 - Math.abs(offset) * 0.22));
    if (mobile) {
      const x = rect.width / 2 + offset * 108;
      const y = rect.height / 2 + Math.abs(offset) * 8;
      const rot = offset * 8;
      card.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${rot}deg) scale(${active ? 1 : 0.88})`;
      return;
    }
    const radius = Math.min(210, rect.height * 0.4);
    const angle = offset * 0.36;
    const cx = 8;
    const cy = rect.height * 0.5;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    const rot = offset * 7;
    const scale = active ? 1 : 0.88;
    card.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${rot}deg) scale(${scale})`;
  });
}

function tickWheel() {
  if (!reducedMotion && !wheelMotion.dragging) {
    wheelMotion.current += (wheelMotion.target - wheelMotion.current) * 0.16;
    if (Math.abs(wheelMotion.target - wheelMotion.current) < 0.001) wheelMotion.current = wheelMotion.target;
  } else if (reducedMotion) {
    wheelMotion.current = wheelMotion.target;
  }
  placeWheel();
  if (!reducedMotion) requestAnimationFrame(tickWheel);
}

function renderPane() {
  const slot = SLOTS[state.slot];
  paneTitle.textContent = `slot · ${slot.id}`;
  paneKicker.textContent = "Project slot";
  paneHeading.textContent = `Slot ${slot.id}`;
  paneCopy.textContent = "Placeholder slot. Name, role, and outcome are not filled in.";
  paneFields.innerHTML = [
    ["name", "—"],
    ["role", "—"],
    ["outcome", "—"],
    ["links", "—"],
    ["counts", "—"],
  ]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join("");
  renderDiagram();
  stSlot.textContent = `slot ${slot.id} · unfilled`;
  wheelReadout.textContent = `slot ${slot.id} · unfilled`;
}

function renderSide() {
  const slot = SLOTS[state.slot];
  sideBody.innerHTML = `
    <p class="slot-kicker">About slot</p>
    <p>Saltrick Pajon</p>
    <p>Software engineer</p>
    <p class="dim">Introduction unfilled. Placeholder, not a biography.</p>
    <p class="slot-kicker">Buffers</p>
    <div class="side-list">
      <span>01 about · unfilled</span>
      <span>02 work · slot ${slot.id}</span>
      <span>03 stack · unfilled</span>
      <span>04 contact · unfilled</span>
    </div>
    <p class="slot-kicker">Contact slot</p>
    <p class="dim">email — · link — · note —</p>
  `;
}

function syncStatus() {
  document.body.dataset.phase = state.phase;
  document.body.dataset.buffer = state.buffer;
  stMode.textContent = state.phase === "intro" ? "VIEW" : "READ";
  stTheme.textContent = `theme ${state.theme}`;
  stBuffer.textContent = `buffer ${state.buffer}`;
  themeBtn.textContent = `:theme ${state.theme}`;
  enterHint.textContent = state.phase === "intro" ? "// one shell. layered." : "// wheel, editor, terminal";
}

function render() {
  renderEditor();
  placeWheel();
  renderPane();
  renderSide();
  syncStatus();
}

function setTheme(name) {
  if (!THEMES.includes(name)) return false;
  state.theme = name;
  document.body.dataset.theme = name;
  document.body.classList.remove("is-theming");
  void document.body.offsetWidth;
  document.body.classList.add("is-theming");
  syncStatus();
  return true;
}

function cycleTheme() {
  setTheme(THEMES[(THEMES.indexOf(state.theme) + 1) % THEMES.length]);
}

function setSlot(index) {
  const next = (index + SLOTS.length) % SLOTS.length;
  let delta = next - state.slot;
  if (delta > SLOTS.length / 2) delta -= SLOTS.length;
  if (delta < -SLOTS.length / 2) delta += SLOTS.length;
  state.slot = next;
  wheelMotion.target += delta;
  if (state.phase === "shell") state.buffer = "work";
  state.cursor = 0;
  state.column = 0;
  render();
}

function setBuffer(name) {
  if (name === "intro" || BUFFERS.includes(name)) {
    state.buffer = name;
    state.cursor = 0;
    state.column = 0;
    if (name !== "intro") openShell(false);
    editorBody.classList.remove("is-switching");
    void editorBody.offsetWidth;
    editorBody.classList.add("is-switching");
    render();
  }
}

function openShell(print = true) {
  state.phase = "shell";
  if (state.buffer === "intro") state.buffer = "work";
  render();
  focusLayer("terminal");
  if (print) bootTerminal();
}

function focusLayer(name) {
  document.querySelectorAll(".window").forEach((el) => el.classList.toggle("is-focus", el.dataset.layer === name));
}

function printLine(text, kind = "") {
  const line = document.createElement("p");
  line.className = `term-line ${kind}`.trim();
  line.textContent = text;
  termOut.append(line);
  termOut.scrollTop = termOut.scrollHeight;
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 0 : ms));
}

async function typeLine(text, kind = "") {
  const line = document.createElement("p");
  line.className = `term-line ${kind}`.trim();
  termOut.append(line);
  if (reducedMotion) {
    line.textContent = text;
  } else {
    const caret = document.createElement("span");
    caret.className = "term-caret";
    for (const ch of text) {
      line.textContent += ch;
      line.append(caret);
      termOut.scrollTop = termOut.scrollHeight;
      await wait(14);
    }
    caret.remove();
  }
  termOut.scrollTop = termOut.scrollHeight;
}

let booted = false;
async function bootTerminal() {
  if (booted) return;
  booted = true;
  termMode.textContent = "RUN";
  stTerm.textContent = "terminal typing";
  await typeLine("saltrick@sodium:~$ whoami", "is-cmd");
  printLine("Saltrick Pajon");
  printLine("Software engineer", "is-dim");
  await wait(160);
  await typeLine("saltrick@sodium:~$ open work", "is-cmd");
  printLine("Slots are unfilled placeholders. Type help.", "is-dim");
  termMode.textContent = "READY";
  stTerm.textContent = "terminal ready";
}

function helpLines() {
  return [
    "help              list these commands",
    "whoami            name the owner of this shell",
    "about             open the about buffer",
    "work              open selected work",
    "stack             open the stack buffer",
    "contact           open contact",
    "open <slot>       select a project slot",
    "theme <name>      ink, phosphor, or vellum",
    "layers            list the page layers",
    "history           show recent commands",
    "clear             wipe the terminal",
  ];
}

async function execute(raw) {
  const input = raw.trim();
  if (!input) return;
  state.history.push(input);
  state.historyIndex = state.history.length;
  printLine(`saltrick@sodium:~$ ${input}`, "is-cmd");
  const [cmd, ...rest] = input.split(/\s+/);
  const arg = rest.join(" ");
  const name = cmd.toLowerCase();

  if (name === "help") {
    helpLines().forEach((line) => printLine(line, "is-dim"));
    return;
  }
  if (name === "whoami") {
    printLine("Saltrick Pajon");
    printLine("Software engineer. Portfolio entries are placeholders until they are added.", "is-dim");
    return;
  }
  if (name === "about" || name === "work" || name === "stack" || name === "contact") {
    setBuffer(name);
    printLine(`Opening ${name}.`);
    return;
  }
  if (name === "open") {
    const index = Number(arg) - 1;
    if (!Number.isInteger(index) || index < 0 || index >= SLOTS.length) {
      printLine("Name a slot from 1 to 5.", "is-dim");
      return;
    }
    setSlot(index);
    printLine(`Slot ${SLOTS[index].id} is an unfilled placeholder.`);
    return;
  }
  if (name === "theme") {
    if (!arg) {
      printLine(`Current theme ${state.theme}. Try ink, phosphor, or vellum.`);
      return;
    }
    if (!setTheme(arg.toLowerCase())) {
      printLine("Themes are ink, phosphor, and vellum.", "is-dim");
      return;
    }
    printLine(`Theme ${state.theme}.`);
    return;
  }
  if (name === "layers") {
    printLine("wall, wheel, editor, pane, terminal, status");
    return;
  }
  if (name === "history") {
    state.history.forEach((item, i) => printLine(`${i + 1}  ${item}`));
    return;
  }
  if (name === "clear") {
    termOut.replaceChildren();
    return;
  }
  printLine(`No command named ${name}. Type help.`, "is-dim");
}

function complete(input) {
  const parts = input.trimStart().split(/\s+/);
  if (parts.length <= 1) {
    const hits = COMMANDS.filter((cmd) => cmd.startsWith((parts[0] || "").toLowerCase()));
    if (hits.length === 1) return `${hits[0]} `;
    return input;
  }
  if (parts[0] === "theme") {
    const hits = THEMES.filter((theme) => theme.startsWith((parts[1] || "").toLowerCase()));
    if (hits.length === 1) return `theme ${hits[0]}`;
  }
  return input;
}

function openCmdline() {
  cmdline.hidden = false;
  cmdIn.value = "";
  cmdIn.focus();
  stMode.textContent = "CMD";
  editorMode.textContent = "CMD";
}

function closeCmdline() {
  cmdline.hidden = true;
  syncStatus();
  editorMode.textContent = state.phase === "intro" ? "VIEW" : "READ";
}

termForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = termIn.value;
  termIn.value = "";
  execute(value);
});

termIn.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    event.preventDefault();
    termIn.value = complete(termIn.value);
  }
  if (event.key === "ArrowUp") {
    event.preventDefault();
    if (!state.history.length) return;
    state.historyIndex = Math.max(0, state.historyIndex - 1);
    termIn.value = state.history[state.historyIndex] || "";
  }
  if (event.key === "ArrowDown") {
    event.preventDefault();
    state.historyIndex = Math.min(state.history.length, state.historyIndex + 1);
    termIn.value = state.history[state.historyIndex] || "";
  }
});

cmdline.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = cmdIn.value.trim();
  closeCmdline();
  if (!value) return;
  if (value === "theme") cycleTheme();
  else execute(value);
});

enterBtn.addEventListener("click", () => openShell(true));
themeBtn.addEventListener("click", cycleTheme);

wheelTrack.addEventListener("click", (event) => {
  const card = event.target.closest("[data-slot]");
  if (!card) return;
  setSlot(Number(card.dataset.slot));
  if (state.phase === "intro") openShell(true);
});

wheel.addEventListener("pointerdown", (event) => {
  wheelMotion.dragging = true;
  wheelMotion.lastY = event.clientY;
  wheelMotion.lastX = event.clientX;
  wheel.setPointerCapture(event.pointerId);
});

wheel.addEventListener("pointermove", (event) => {
  if (!wheelMotion.dragging) return;
  const mobile = window.innerWidth < 900;
  const delta = mobile ? event.clientX - wheelMotion.lastX : event.clientY - wheelMotion.lastY;
  wheelMotion.current -= delta / (mobile ? 90 : 78);
  wheelMotion.lastX = event.clientX;
  wheelMotion.lastY = event.clientY;
  placeWheel();
});

function endDrag() {
  if (!wheelMotion.dragging) return;
  wheelMotion.dragging = false;
  const snapped = Math.round(wheelMotion.current);
  const slot = ((snapped % SLOTS.length) + SLOTS.length) % SLOTS.length;
  const delta = snapped - wheelMotion.target;
  state.slot = slot;
  wheelMotion.target = snapped;
  if (reducedMotion) wheelMotion.current = snapped;
  if (state.phase === "shell") state.buffer = "work";
  render();
  void delta;
}

wheel.addEventListener("pointerup", endDrag);
wheel.addEventListener("pointercancel", endDrag);

wheel.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    if (event.deltaY > 8) setSlot(state.slot + 1);
    if (event.deltaY < -8) setSlot(state.slot - 1);
  },
  { passive: false }
);

document.querySelectorAll(".window").forEach((win) => {
  win.addEventListener("pointerdown", () => focusLayer(win.dataset.layer));
});

window.addEventListener("keydown", (event) => {
  const typing = event.target === termIn || event.target === cmdIn;
  if (event.key === "Escape") {
    closeCmdline();
    termIn.blur();
    return;
  }
  if (typing) return;
  if (event.key === "Enter") {
    event.preventDefault();
    openShell(true);
    return;
  }
  if (event.key === ":") {
    event.preventDefault();
    openCmdline();
    return;
  }
  if (event.key === "/") {
    event.preventDefault();
    termIn.focus();
    focusLayer("terminal");
    return;
  }
  if (event.key === "j" || event.key === "ArrowDown") {
    event.preventDefault();
    setSlot(state.slot + 1);
  }
  if (event.key === "k" || event.key === "ArrowUp") {
    event.preventDefault();
    setSlot(state.slot - 1);
  }
  if (event.key >= "1" && event.key <= "4") setBuffer(BUFFERS[Number(event.key) - 1]);
});

window.addEventListener("pointermove", (event) => {
  const x = event.clientX / window.innerWidth;
  const y = event.clientY / window.innerHeight;
  document.body.style.setProperty("--gx", `${event.clientX}px`);
  document.body.style.setProperty("--gy", `${event.clientY}px`);
  if (reducedMotion) return;
  document.body.style.setProperty("--wall-x", `${(x - 0.5) * -22}px`);
  document.body.style.setProperty("--wall-y", `${(y - 0.5) * -14}px`);
});

window.addEventListener("resize", placeWheel);

window.setInterval(() => {
  const elapsed = Math.floor((Date.now() - state.started) / 1000);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  stClock.textContent = `${mm}:${ss}`;
}, 1000);

if (!reducedMotion) {
  window.setInterval(() => {
    if (document.activeElement === termIn || document.activeElement === cmdIn) return;
    const lines = bufferLines();
    const line = lines[state.cursor] || "";
    if (state.column < line.length) state.column += 1;
    else {
      state.cursor = (state.cursor + 1) % lines.length;
      state.column = 0;
    }
    renderEditor();
  }, 70);
  requestAnimationFrame(tickWheel);
}

printLine("SODIUM shell. Layers share one page.", "is-dim");
printLine("Press enter, or type help.", "is-dim");
render();
focusLayer("editor");
if (reducedMotion) placeWheel();
