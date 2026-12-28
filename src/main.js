import "./styles.css";
import { mountWall } from "./wall.js";

const THEMES = ["ink", "phosphor", "vellum"];
const BUFFERS = ["about", "work", "stack", "contact"];
const COMMANDS = ["help", "whoami", "about", "work", "stack", "contact", "open", "theme", "layers", "history", "clear"];

const SLOTS = [
  { id: "01", title: "Project slot", body: "Add a project. Placeholder: name, role, and outcome are not filled in." },
  { id: "02", title: "Project slot", body: "Add a project. Placeholder, not a case study." },
  { id: "03", title: "Project slot", body: "Add a project. Placeholder for links and notes." },
  { id: "04", title: "Project slot", body: "Add a project. Placeholder for a drawing and a summary." },
  { id: "05", title: "Project slot", body: "Add a project. Placeholder until a real entry is written." },
];

const STACK = [
  { id: "01", title: "Stack slot", body: "Add a language." },
  { id: "02", title: "Stack slot", body: "Add a tool." },
  { id: "03", title: "Stack slot", body: "Add a platform." },
  { id: "04", title: "Stack slot", body: "Add a practice." },
];

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reducedMotion) document.body.classList.add("reduce-motion");

const wall = document.getElementById("wall");
const editorBody = document.getElementById("editor-body");
const editorFile = document.getElementById("editor-file");
const editorPath = document.getElementById("editor-path");
const editorPos = document.getElementById("editor-pos");
const editorMode = document.getElementById("editor-mode");
const wheelTrack = document.getElementById("wheel-track");
const paneTitle = document.getElementById("pane-title");
const paneKicker = document.getElementById("pane-kicker");
const paneHeading = document.getElementById("pane-heading");
const paneCopy = document.getElementById("pane-copy");
const termOut = document.getElementById("term-out");
const termForm = document.getElementById("term-form");
const termIn = document.getElementById("term-in");
const termMode = document.getElementById("term-mode");
const enterBtn = document.getElementById("enter-btn");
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
  history: [],
  historyIndex: 0,
  started: Date.now(),
};

mountWall(wall);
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

function bufferLines() {
  const slot = SLOTS[state.slot];
  if (state.buffer === "intro") {
    return [
      "// sodium/shell.sodium",
      "// one viewport. layers, not rooms.",
      "",
      'const owner = "Saltrick Pajon"',
      'const role = "software engineer"',
      "",
      "// about, work, stack, and contact are slots",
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
      "// Add a short introduction.",
      "// This line is a placeholder, not a biography.",
    ];
  }
  if (state.buffer === "work") {
    return [
      `// work/${slot.id}.sodium`,
      `slot ${slot.id}`,
      slot.title,
      slot.body,
      "",
      "// Stats slot",
      "// Add a count. No figures are listed yet.",
    ];
  }
  if (state.buffer === "stack") {
    return [
      "// stack.sodium",
      ...STACK.map((item) => `${item.id}  ${item.title}  ${item.body}`),
      "",
      "// Skills are not filled in.",
    ];
  }
  return [
    "// contact.sodium",
    "// Contact slot",
    "Email   Add an email.",
    "Link    Add a profile or site link.",
    "Note    Add a line about how to get in touch.",
  ];
}

function renderEditor() {
  const lines = bufferLines();
  state.cursor = Math.min(state.cursor, lines.length - 1);
  editorBody.innerHTML = lines
    .map((line, i) => {
      const caret = i === state.cursor ? '<span class="caret" aria-hidden="true"></span>' : "";
      return `<div class="ed-line${i === state.cursor ? " is-cursor" : ""}"><span class="ln">${i + 1}</span><code>${paint(line)}${caret}</code></div>`;
    })
    .join("");
  const file = state.buffer === "intro" ? "shell.sodium" : `${state.buffer}.sodium`;
  editorFile.textContent = file;
  editorPath.textContent = `~/sodium/${file}`;
  editorPos.textContent = `${state.cursor + 1}:1`;
  editorMode.textContent = state.phase === "intro" ? "VIEW" : "READ";
}

function renderWheel() {
  const mobile = window.innerWidth < 900;
  if (wheelTrack.childElementCount !== SLOTS.length) {
    wheelTrack.innerHTML = SLOTS.map(
      (slot, index) =>
        `<button class="wheel-card" type="button" data-slot="${index}"><small>Project slot ${slot.id}</small><strong>Add a project</strong><span>${slot.body}</span></button>`
    ).join("");
  }
  [...wheelTrack.children].forEach((card, index) => {
    let offset = index - state.slot;
    if (offset > 2) offset -= SLOTS.length;
    if (offset < -2) offset += SLOTS.length;
    const active = index === state.slot;
    card.classList.toggle("is-active", active);
    card.style.zIndex = String(10 - Math.abs(offset));
    card.style.opacity = mobile ? (Math.abs(offset) > 1 ? "0.2" : "1") : String(1 - Math.abs(offset) * 0.16);
    card.style.transform = mobile
      ? `translate(-50%, -50%) translateX(${offset * 124}px) scale(${active ? 1 : 0.9})`
      : `translate(-50%, -50%) translate(${Math.sin(offset * 0.55) * 36}px, ${offset * 96}px) rotate(${offset * -7}deg) scale(${active ? 1 : 0.92})`;
  });
}

function renderPane() {
  const slot = SLOTS[state.slot];
  paneTitle.textContent = `slot · ${slot.id}`;
  paneKicker.textContent = slot.title;
  paneHeading.textContent = "Add a project";
  paneCopy.textContent = slot.body;
  stSlot.textContent = `slot ${slot.id} · placeholder`;
}

function renderSide() {
  if (state.buffer === "stack") {
    sideBody.innerHTML = `<p class="slot-kicker">Stack slot</p>${STACK.map((item) => `<p>${item.title} · ${item.body}</p>`).join("")}`;
    return;
  }
  if (state.buffer === "contact") {
    sideBody.innerHTML = `<p class="slot-kicker">Contact slot</p><p class="dim">Add an email.</p><p class="dim">Add a profile or site link.</p><p class="dim">Add a line about how to get in touch.</p>`;
    return;
  }
  sideBody.innerHTML = `<p class="slot-kicker">About slot</p><p>Saltrick Pajon</p><p>Software engineer</p><p class="dim">Add a short introduction. This line is a placeholder, not a biography.</p><p class="slot-kicker">Contact slot</p><p class="dim">Add an email.</p><p class="dim">Add a profile or site link.</p>`;
}

function syncStatus() {
  document.body.dataset.phase = state.phase;
  document.body.dataset.buffer = state.buffer;
  stMode.textContent = state.phase === "intro" ? "VIEW" : "READ";
  stTheme.textContent = `theme ${state.theme}`;
  stBuffer.textContent = `buffer ${state.buffer}`;
  themeBtn.textContent = `:theme ${state.theme}`;
}

function render() {
  renderEditor();
  renderWheel();
  renderPane();
  renderSide();
  syncStatus();
}

function setTheme(name) {
  if (!THEMES.includes(name)) return false;
  state.theme = name;
  document.body.dataset.theme = name;
  syncStatus();
  return true;
}

function cycleTheme() {
  const next = THEMES[(THEMES.indexOf(state.theme) + 1) % THEMES.length];
  setTheme(next);
}

function setSlot(index) {
  state.slot = (index + SLOTS.length) % SLOTS.length;
  if (state.phase === "shell") state.buffer = "work";
  state.cursor = 0;
  render();
}

function setBuffer(name) {
  if (name === "intro" || BUFFERS.includes(name)) {
    state.buffer = name;
    state.cursor = 0;
    if (name !== "intro") openShell(false);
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
    for (const ch of text) {
      line.textContent += ch;
      termOut.scrollTop = termOut.scrollHeight;
      await wait(16);
    }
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
  await wait(180);
  await typeLine("saltrick@sodium:~$ open work", "is-cmd");
  printLine("Project slots are placeholders. Type help.", "is-dim");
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
    printLine(`Project slot ${SLOTS[index].id} is a placeholder.`);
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
  else execute(value.startsWith("theme ") || COMMANDS.includes(value.split(/\s+/)[0]) ? value : value);
});

enterBtn.addEventListener("click", () => openShell(true));
themeBtn.addEventListener("click", cycleTheme);

wheelTrack.addEventListener("click", (event) => {
  const card = event.target.closest("[data-slot]");
  if (!card) return;
  setSlot(Number(card.dataset.slot));
  if (state.phase === "intro") openShell(true);
});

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
  if (event.key >= "1" && event.key <= "4") {
    setBuffer(BUFFERS[Number(event.key) - 1]);
  }
});

window.addEventListener("pointermove", (event) => {
  const x = event.clientX / window.innerWidth;
  const y = event.clientY / window.innerHeight;
  document.body.style.setProperty("--gx", `${event.clientX}px`);
  document.body.style.setProperty("--gy", `${event.clientY}px`);
  if (reducedMotion) return;
  document.body.style.setProperty("--wall-x", `${(x - 0.5) * -16}px`);
  document.body.style.setProperty("--wall-y", `${(y - 0.5) * -10}px`);
});

window.addEventListener("resize", renderWheel);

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
    state.cursor = (state.cursor + 1) % lines.length;
    renderEditor();
  }, 1400);
}

printLine("SODIUM shell. Layers share one page.", "is-dim");
printLine("Press enter, or type help.", "is-dim");
render();
focusLayer("editor");
