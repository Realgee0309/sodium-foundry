import "./styles.css";
import { mountWall } from "./wall.js";
import { paint, escapeHtml } from "./paint.js";
import { mountRig } from "./rig.js";
import { createSchematic } from "./schematic.js";
import { createFx, createWheelFx, drawSpark, traceCad } from "./fx.js";
import { createSound } from "./sound.js";
import { PROJECTS, PROFILE, STACK as PROJECT_STACK, findProject } from "./projects.js";
import { createSims } from "./sims.js";
import { createMotion, createTimeline } from "./motion.js";
import { renderDiagram } from "./architecture.js";
import { mountDeskIntro } from "./desk3d.js";
import { renderSketchNotes } from "./sketch.js";

const THEMES = [
  { id: "ink", swatches: ["#07090c", "#0c1016", "#8fd0c8", "#9bb7ff", "#c6e2a8"] },
  { id: "phosphor", swatches: ["#050805", "#081008", "#9dff8a", "#b7f0b0", "#e7ffb0"] },
  { id: "amber", swatches: ["#100c07", "#18120b", "#e2b15a", "#f0c27a", "#e7d7a0"] },
  { id: "blueprint", swatches: ["#071018", "#0b1722", "#7eb6ff", "#9ec4ff", "#b7e0d2"] },
  { id: "vellum", swatches: ["#efe8dc", "#f7f1e6", "#0f6e68", "#1d4f91", "#2f6b32"] },
];
const THEME_IDS = THEMES.map((theme) => theme.id);
const BUFFERS = ["about", "work", "stack", "contact"];
const COMMANDS = ["help", "whoami", "ls", "about", "work", "stack", "contact", "open", "theme", "xray", "sound", "layers", "history", "clear", "interact", "put", "get", "del", "cluster", "kill", "restore", "send", "latency", "drop", "stats", "replay", "demo", "zoom", "back", "rewind", "sketch"];
const PROMPT = "jerald@sodium:~$";
const LAYERS = [
  ["z0", "wall"],
  ["z1", "wheel"],
  ["z2", "drawing"],
  ["z2", "editor"],
  ["z3", "terminal"],
  ["z4", "matrix"],
  ["z5", "status"],
];

const SLOTS = PROJECTS;
const STACK = PROJECT_STACK;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reducedMotion) document.body.classList.add("reduce-motion");
const lowPower = reducedMotion
  || window.innerWidth < 900
  || (navigator.hardwareConcurrency || 8) <= 2
  || (typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 2);
const motion = createMotion({ reduced: reducedMotion, light: lowPower });
const timeline = createTimeline(lowPower ? 20 : 36);
let themeOrigin = null;
let deskIntro = null;
let rewindPlay = 0;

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
const wheelTicks = document.getElementById("wheel-ticks");
const schematicPanel = document.getElementById("schematic-panel");
const schematicTitle = document.getElementById("schematic-title");
const schematicMode = document.getElementById("schematic-mode");
const plotCaption = document.getElementById("plot-caption");
const plotHint = document.getElementById("plot-hint");
const demoLaunch = document.getElementById("demo-launch");
const demoRoot = document.getElementById("demo-root");
const schematicCanvas = document.getElementById("schematic");
const telemetry = document.getElementById("telemetry");
const paneFields = document.getElementById("pane-fields");
const projectBrief = document.getElementById("project-brief");
const termOut = document.getElementById("term-out");
const termForm = document.getElementById("term-form");
const termIn = document.getElementById("term-in");
const termMode = document.getElementById("term-mode");
const enterBtn = document.getElementById("enter-btn");
const enterHint = document.getElementById("enter-hint");
const themeBtn = document.getElementById("theme-btn");
const themeBtnDock = document.getElementById("theme-btn-dock");
const xrayBtn = document.getElementById("xray-btn");
const themePicker = document.getElementById("theme-picker");
const themeList = document.getElementById("theme-list");
const cmdline = document.getElementById("cmdline");
const cmdIn = document.getElementById("cmd-in");
const sideBody = document.getElementById("side-body");
const xray = document.getElementById("xray");
const xrayLayers = document.getElementById("xray-layers");
const xrayReadout = document.getElementById("xray-readout");
const guides = document.getElementById("guides");
const cad = document.getElementById("cad");
const reticle = document.getElementById("reticle");
const stMode = document.getElementById("st-mode");
const stHud = document.getElementById("st-hud");
const stTheme = document.getElementById("st-theme");
const stBuffer = document.getElementById("st-buffer");
const stSlot = document.getElementById("st-slot");
const stTerm = document.getElementById("st-term");
const soundBtn = document.getElementById("sound-btn");
const stClock = document.getElementById("st-clock");
const spark = document.getElementById("spark");

const state = {
  phase: reducedMotion ? "intro" : "desk",
  buffer: "intro",
  slot: 0,
  theme: "ink",
  mode: "insert",
  hud: "still",
  cursor: 0,
  column: 0,
  typed: 0,
  history: [],
  historyIndex: 0,
  started: Date.now(),
  xray: false,
  zoom: false,
  rewind: false,
  sketch: false,
  sound: false,
  pointer: { x: 0.5, y: 0.5 },
  lastPointer: 0,
  frames: 0,
  fps: 0,
  frameMs: 0,
  lastFrame: performance.now(),
  spark: Array.from({ length: 48 }, () => 0.15),
  activity: 0.15,
};

const wheelMotion = { current: 0, target: 0, velocity: 0, dragging: false, coasting: false, follow: false, lastY: 0, lastX: 0, lastT: 0 };
let lastDraw = { label: "lattice frame", grow: 1, edges: 54, nodes: 27, spin: 0 };

mountWall(wall, wallDepth);
const rig = mountRig(document.getElementById("rig-svg"));
const schematic = createSchematic(document.getElementById("schematic"), document.getElementById("wave"), { reduced: reducedMotion });
const fx = createFx(document.getElementById("fx"), reducedMotion);
const wheelFx = createWheelFx(document.getElementById("wheel-fx"), reducedMotion);
const sound = createSound({ reduced: reducedMotion });
const sims = createSims();
let demoHandle = null;
let lastDetentSlot = 0;
const zoomStage = document.getElementById("zoom-stage");
const zoomDiagram = document.getElementById("zoom-diagram");
const sketchBtn = document.getElementById("sketch-btn");
const sketchNotes = document.getElementById("sketch-notes");
const zoomBtn = document.getElementById("zoom-btn");
const zoomBack = document.getElementById("zoom-back");
const rewindBar = document.getElementById("rewind-bar");
const rewindScrub = document.getElementById("rewind-scrub");
const rewindBtn = document.getElementById("rewind-btn");
const pulses = document.getElementById("pulses");
const deskRoot = document.getElementById("desk-intro");

wheelTicks.innerHTML = Array.from({ length: 11 }, (_, i) => {
  const y = 28 + i * 48;
  const x = 36 + Math.sin((i / 10) * Math.PI) * 150;
  return `<line x1="${x}" y1="${y}" x2="${x + 10}" y2="${y}" />`;
}).join("");

function markShapes(kind) {
  const common = 'fill="none" stroke="currentColor" stroke-width="1.2"';
  if (kind === "nodes") {
    return `<circle cx="24" cy="32" r="7" ${common}/><circle cx="60" cy="18" r="7" ${common}/><circle cx="96" cy="40" r="7" ${common}/><path d="M31 30 L53 21 M67 22 L89 36" ${common}/>`;
  }
  if (kind === "pipe") {
    return `<path d="M10 18 H110 M10 32 H110 M10 46 H110" ${common}/><circle cx="28" cy="18" r="3" ${common}/><circle cx="62" cy="32" r="3" ${common}/><circle cx="90" cy="46" r="3" ${common}/>`;
  }
  if (kind === "orbit") {
    return `<circle cx="60" cy="31" r="10" ${common}/><circle cx="60" cy="31" r="18" ${common}/><circle cx="60" cy="31" r="26" ${common}/><circle cx="78" cy="31" r="2.4" ${common}/>`;
  }
  if (kind === "mesh") {
    return `<path d="M12 40 L28 22 L46 36 L64 16 L82 34 L108 20 M12 48 L30 34 L50 46 L70 28 L90 42 L110 30" ${common}/>`;
  }
  return `<rect x="10" y="10" width="100" height="42" ${common}/><path d="M10 24 H110 M40 10 V52 M78 10 V52" ${common}/>`;
}

function markSvg(kind) {
  return `<svg viewBox="0 0 120 62" aria-hidden="true">${markShapes(kind)}</svg>`;
}

function linkify(html) {
  const urls = [...PROJECTS.map((project) => project.repo), PROFILE].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(urls.map((url) => url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  return html.replace(/(<[^>]+>)|([^<]+)/g, (chunk, tag, text) => {
    if (tag || !text) return chunk;
    return text.replace(pattern, (url) => `<a class="repo-link" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
  });
}

function repoAnchor(project) {
  const link = document.createElement("a");
  link.className = "repo-link";
  link.href = project.repo || project;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = (project.repo || project).replace("https://", "");
  return link;
}

function fullBuffer() {
  const slot = SLOTS[state.slot];
  if (state.buffer === "intro") {
    return [
      "// sodium/shell.sodium",
      "// one viewport. layers, not rooms.",
      "",
      'const owner = "Jerald"',
      'const role = "software engineer"',
      'const layers = ["wall", "wheel", "drawing", "editor", "terminal"]',
      "",
      "function openShell() {",
      "  wheel.align()",
      "  drawing.grow()",
      "  terminal.ready()",
      "  return compose(layers)",
      "}",
      "",
      "// work: distkv, blastradius, wiretap,",
      "// orbital-queue, logmesh.",
      "",
      "enter  opens the shell",
      ":theme opens the colorscheme picker",
      "m      toggles sound, muted by default",
    ];
  }
  if (state.buffer === "about") {
    return [
      "// about.sodium",
      'const owner = "Jerald"',
      'const role = "software engineer"',
      "",
      "// About slot",
      "// introduction: unfilled",
      "// This buffer is a placeholder, not a biography.",
    ];
  }
  if (state.buffer === "work") {
    return [
      `// work/${slot.name}.sodium`,
      `const repo = "${slot.repo}"`,
      `const name = "${slot.name}"`,
      "",
      `// ${slot.summary}`,
      "",
      ...slot.highlights.map((item) => `// ${item}`),
      "",
      `// stack: ${slot.stack.join(", ")}`,
      "",
      ...slot.snippet,
    ];
  }
  if (state.buffer === "stack") {
    return [
      "// stack.sodium",
      ...STACK.map((item) => `${item.name}  ${item.used}`),
      "",
      "// Technologies used in the listed projects.",
    ];
  }
  return [
    "// contact.sodium",
    "email   —",
    `link    ${PROFILE}`,
    "",
    "// Biography and email are not on this site.",
  ];
}

function visibleLines() {
  const lines = fullBuffer();
  if (reducedMotion) return lines;
  const flat = lines.join("\n");
  if (state.typed >= flat.length) return lines;
  const shown = flat.slice(0, state.typed);
  const parts = shown.split("\n");
  while (parts.length < 1) parts.push("");
  return parts;
}

function renderEditor() {
  const lines = visibleLines();
  const full = fullBuffer();
  if (!reducedMotion && state.typed < full.join("\n").length) {
    state.cursor = Math.max(0, lines.length - 1);
    state.column = (lines[state.cursor] || "").length;
  } else {
    state.cursor = Math.min(state.cursor, Math.max(0, lines.length - 1));
    const current = lines[state.cursor] || "";
    state.column = Math.min(state.column, current.length);
  }
  editorBody.innerHTML = lines
    .map((line, i) => {
      let body = paint(line);
      if (i === state.cursor) {
        body = `${paint(line.slice(0, state.column))}<span class="caret" aria-hidden="true"></span>${line.slice(state.column) ? escapeHtml(line.slice(state.column)) : ""}`;
        if (!line) body = '<span class="caret" aria-hidden="true"></span>';
      }
      return `<div class="ed-line${i === state.cursor ? " is-cursor" : ""}"><span class="ln">${String(i + 1).padStart(2, "0")}</span><code>${linkify(body)}</code></div>`;
    })
    .join("");
  const file = state.buffer === "intro" ? "shell.sodium" : state.buffer === "work" ? `work/${SLOTS[state.slot].name}.sodium` : `${state.buffer}.sodium`;
  if (editorFile.dataset.full !== file) editorFile.textContent = file;
  editorPath.textContent = `~/sodium/${file}`;
  editorPos.textContent = `${state.cursor + 1}:${state.column + 1}`;
  editorMode.textContent = state.mode.toUpperCase();
  void full;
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
  if (!rect.width) return;
  if (wheelTrack.childElementCount !== SLOTS.length) {
    wheelTrack.innerHTML = SLOTS.map(
      (slot, index) =>
        `<div class="wheel-card" data-slot="${index}"><button class="wheel-pick" type="button" data-slot="${index}" aria-label="Open ${slot.name}. ${slot.summary}">${markSvg(slot.mark)}<small>${slot.id}</small><strong>${slot.name}</strong></button><a class="repo-link" href="${slot.repo}" target="_blank" rel="noopener noreferrer" aria-label="${slot.name} repository">repo</a></div>`
    ).join("");
  }
  [...wheelTrack.children].forEach((card, index) => {
    const offset = wrappedOffset(index, wheelMotion.current);
    const active = Math.abs(offset) < 0.5;
    card.classList.toggle("is-active", active);
    card.style.zIndex = String(20 - Math.round(Math.abs(offset) * 4));
    card.style.opacity = String(Math.max(0.16, 1 - Math.abs(offset) * 0.2));
    if (mobile) {
      const spread = Math.min(112, rect.width * 0.31);
      const x = rect.width / 2 + offset * spread;
      const y = rect.height * 0.6 - Math.cos(offset * 0.72) * 12;
      const rot = offset * 5;
      const tilt = offset * -8 + wheelMotion.velocity * (lowPower ? 6 : 10);
      const scale = active ? 1 : 0.86;
      card.style.visibility = Math.abs(offset) > 1.35 ? "hidden" : "visible";
      card.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) perspective(700px) rotateY(${tilt}deg) rotate(${rot}deg) scale(${scale})`;
      return;
    }
    const radius = Math.min(rect.height * 0.46, 250);
    const angle = offset * 0.86;
    const cy = rect.height * 0.5;
    const x = rect.width * 0.68 + (Math.cos(angle) - 1) * radius * 0.5;
    const y = cy + Math.sin(angle) * radius;
    const rotZ = angle * 18;
    const rotY = offset * -14 + wheelMotion.velocity * (lowPower ? 8 : 16);
    const scale = active ? 1 : Math.max(0.72, 0.9 - Math.abs(offset) * 0.06);
    card.style.visibility = Math.abs(offset) > 1.55 ? "hidden" : "visible";
    card.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) perspective(800px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale})`;
  });
  drawWheelRail(rect, mobile);
  drawGuides();
}

function drawWheelRail(rect, mobile) {
  const rail = document.querySelector(".wheel-rail");
  const arc = document.getElementById("wheel-arc");
  const soft = rail.querySelector(".wheel-arc-soft");
  if (!rail || !arc || !soft) return;
  rail.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
  if (mobile) {
    const samples = [];
    const softSamples = [];
    for (let i = 0; i <= 20; i += 1) {
      const t = i / 20;
      const x = 8 + t * (rect.width - 16);
      const y = rect.height * 0.18 + Math.sin(t * Math.PI) * 16;
      samples.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
      softSamples.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${(y + 10).toFixed(1)}`);
    }
    arc.setAttribute("d", samples.join(" "));
    soft.setAttribute("d", softSamples.join(" "));
    wheelTicks.innerHTML = Array.from({ length: 7 }, (_, i) => {
      const t = (i + 0.5) / 7;
      const x = 8 + t * (rect.width - 16);
      const y = rect.height * 0.18 + Math.sin(t * Math.PI) * 16;
      return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + 7).toFixed(1)}" />`;
    }).join("");
    return;
  }
  const radius = Math.min(rect.height * 0.46, 250);
  const cy = rect.height * 0.5;
  const point = (angle, inset) => {
    const x = rect.width * 0.68 + (Math.cos(angle) - 1) * radius * 0.5 - inset;
    const y = cy + Math.sin(angle) * radius;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  const samples = [];
  const softSamples = [];
  for (let i = 0; i <= 24; i += 1) {
    const angle = -1.45 + (i / 24) * 2.9;
    samples.push(`${i === 0 ? "M" : "L"}${point(angle, 58)}`);
    softSamples.push(`${i === 0 ? "M" : "L"}${point(angle, 42)}`);
  }
  arc.setAttribute("d", samples.join(" "));
  soft.setAttribute("d", softSamples.join(" "));
  wheelTicks.innerHTML = Array.from({ length: 9 }, (_, i) => {
    const angle = -1.25 + (i / 8) * 2.5;
    const x = rect.width * 0.68 + (Math.cos(angle) - 1) * radius * 0.5 - 58;
    const y = cy + Math.sin(angle) * radius;
    return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + 9).toFixed(1)}" y2="${y.toFixed(1)}" />`;
  }).join("");
}

function drawGuides() {
  if (state.phase !== "shell" && state.phase !== "draw") {
    guides.innerHTML = "";
    return;
  }
  const card = wheelTrack.querySelector(".is-active");
  const panel = schematicPanel.getBoundingClientRect();
  if (!card || !panel.width) {
    guides.innerHTML = "";
    return;
  }
  const box = card.getBoundingClientRect();
  const x1 = box.right;
  const y1 = box.top + box.height / 2;
  const x2 = panel.left;
  const y2 = panel.top + 28;
  const y3 = panel.top + panel.height - 18;
  guides.setAttribute("viewBox", `0 0 ${window.innerWidth} ${window.innerHeight}`);
  guides.innerHTML = `<path d="M${x1} ${y1} C ${x1 + 36} ${y1}, ${x2 - 28} ${y2}, ${x2} ${y2}" /><path d="M${x1} ${y1} C ${x1 + 48} ${y1}, ${x2 - 20} ${y3}, ${x2} ${y3}" />`;
}

function renderPane(drawInfo) {
  const slot = SLOTS[state.slot];
  const drawingTitle = `drawing · ${slot.name}`;
  if (schematicTitle.dataset.morphing !== "1" && schematicTitle.textContent !== drawingTitle) {
    schematicTitle.textContent = drawingTitle;
    schematicTitle.dataset.full = drawingTitle;
  }
  if (wheelReadout && wheelReadout.dataset.morphing !== "1" && wheelReadout.textContent !== slot.name) {
    wheelReadout.textContent = slot.name;
    wheelReadout.dataset.full = slot.name;
  }
  if (schematicMode) schematicMode.textContent = slot.name;
  const repoLink = `<a class="repo-link" href="${slot.repo}" target="_blank" rel="noopener noreferrer">${slot.repo.replace("https://", "")}</a>`;
  const fields = [
    ["name", slot.name],
    ["repo", repoLink],
    ["about", slot.summary],
    ["stack", slot.stack.join(", ")],
    ["highlights", slot.highlights.join(" · ")],
  ]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join("");
  paneFields.innerHTML = fields;
  if (projectBrief) projectBrief.innerHTML = `<dl class="fields">${fields}</dl>`;
  const info = drawInfo || lastDraw;
  plotCaption.textContent = `${info.label} · ${slot.name}`;
  if (plotHint) plotHint.textContent = info.note ? `${info.hint || schematic.hint()} · ${info.note}` : info.hint || schematic.hint();
  if (demoLaunch) demoLaunch.hidden = slot.name !== "logmesh" || state.phase === "intro";
  telemetry.innerHTML = [
    ["frame", `${state.frameMs.toFixed(1)} ms`],
    ["rate", `${state.fps} /s`],
    ["pointer", `${Math.round(state.pointer.x * 100)} ${Math.round(state.pointer.y * 100)}`],
    ["wheel", `${(wheelMotion.current * 0.4 * 57.3).toFixed(1)} deg`],
    ["grow", `${Math.round(info.grow * 100)}%`],
    ["edges", String(info.edges)],
    ["nodes", String(info.nodes)],
    ["slot", slot.name],
  ]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join("");
  stSlot.textContent = slot.name;
  if (wheelReadout.dataset.full !== slot.name) wheelReadout.textContent = slot.name;
}

function renderSide() {
  sideBody.innerHTML = `
    <p class="slot-kicker">About slot</p>
    <p>Jerald</p>
    <p>Software engineer</p>
    <p class="dim">Introduction unfilled. Placeholder, not a biography.</p>
    <p class="slot-kicker">Projects</p>
    <div class="side-list">
      ${SLOTS.map((project) => `<span><button type="button" data-slot="${SLOTS.indexOf(project)}">${project.id} ${project.name}</button> <a class="repo-link" href="${project.repo}" target="_blank" rel="noopener noreferrer">repo</a></span>`).join("")}
    </div>
    <p class="slot-kicker">Contact</p>
    <p class="dim">email —</p>
    <p><a class="repo-link" href="${PROFILE}" target="_blank" rel="noopener noreferrer">github.com/Realgee0309</a></p>
  `;
}

function setHud(name) {
  state.hud = name;
  document.body.dataset.hud = name;
  stHud.textContent = name;
}

function syncStatus() {
  document.body.dataset.phase = state.phase;
  document.body.dataset.mode = state.mode;
  stMode.textContent = state.mode.toUpperCase();
  stTheme.textContent = `theme ${state.theme}`;
  stBuffer.textContent = `buffer ${state.buffer}`;
  themeBtn.textContent = `:theme ${state.theme}`;
  enterHint.textContent = state.phase === "intro" ? "// one shell. layered." : "// wheel, drawing, terminal";
  xrayBtn.setAttribute("aria-pressed", state.xray ? "true" : "false");
  soundBtn.textContent = state.sound ? "sound on" : "sound off";
  soundBtn.setAttribute("aria-pressed", state.sound ? "true" : "false");
}

function render(drawInfo) {
  renderEditor();
  placeWheel();
  renderPane(drawInfo);
  renderSide();
  syncStatus();
}

function renderThemeList() {
  themeList.innerHTML = THEMES.map(
    (theme) => `<button class="theme-option${theme.id === state.theme ? " is-active" : ""}" type="button" data-theme="${theme.id}">
      <span>${theme.id}</span>
      <span class="swatches">${theme.swatches.map((color) => `<i style="background:${color}"></i>`).join("")}</span>
    </button>`
  ).join("");
}

function openThemePicker() {
  renderThemeList();
  themePicker.hidden = false;
  setMode("command");
}

function closeThemePicker() {
  themePicker.hidden = true;
  if (state.mode === "command") setMode(state.phase === "intro" ? "insert" : "normal");
}

function snapshot() {
  return {
    slot: state.slot,
    theme: state.theme,
    buffer: state.buffer,
    xray: state.xray,
    zoom: state.zoom,
    sketch: state.sketch,
    phase: state.phase,
    cluster: sims.clusterState(),
    wire: sims.wireState(),
  };
}

function remember(label) {
  if (state.rewind || timeline.isReplaying()) return;
  timeline.record(label, snapshot());
}

function applySnapshot(snap) {
  if (!snap) return;
  if (snap.phase === "shell" && state.phase === "intro") openShell();
  if (snap.theme !== state.theme) {
    state.theme = snap.theme;
    document.body.dataset.theme = snap.theme;
    syncStatus();
  }
  if (snap.slot !== state.slot) setSlot(snap.slot, false, true);
  if (snap.buffer && snap.buffer !== state.buffer) setBuffer(snap.buffer);
  if (!!snap.xray !== state.xray) toggleXray(!!snap.xray);
  if (!!snap.zoom !== state.zoom) {
    if (snap.zoom) openZoom();
    else closeZoom();
  }
  if (!!snap.sketch !== state.sketch) setSketch(!!snap.sketch, true);
  if (snap.cluster) {
    const live = sims.clusterState();
    live.dead.forEach((node) => {
      if (!snap.cluster.dead.includes(node)) sims.restore(node);
    });
    snap.cluster.dead.forEach((node) => {
      if (!sims.clusterState().dead.includes(node)) sims.kill(node);
    });
    schematic.syncCluster(sims.clusterState());
  }
  if (snap.wire) {
    sims.setLatency(snap.wire.latencyMs || 0);
    sims.setDrop(!!snap.wire.drop);
    schematic.syncWire(sims.wireState());
  }
  wheelMotion.current = state.slot;
  wheelMotion.target = state.slot;
  wheelMotion.velocity = 0;
  wheelMotion.coasting = false;
  placeWheel();
}

function setTheme(name, origin) {
  if (!THEME_IDS.includes(name)) return false;
  const changed = state.theme !== name;
  const point = origin || themeOrigin || { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
  const apply = () => {
    state.theme = name;
    document.body.dataset.theme = name;
    document.body.classList.remove("is-theming");
    if (reducedMotion) {
      void document.body.offsetWidth;
      document.body.classList.add("is-theming");
    }
    renderThemeList();
    syncStatus();
  };
  if (changed) {
    motion.liquidTheme(point, apply);
    sound.theme();
    sound.ripple();
    remember(`theme ${name}`);
  } else apply();
  return true;
}

function setMode(mode) {
  state.mode = mode;
  syncStatus();
  editorMode.textContent = mode.toUpperCase();
}

function pulseKey(char, kind = "user") {
  rig.press(char);
  sound.click(kind);
  document.body.classList.remove("is-keyed");
  void document.body.offsetWidth;
  document.body.classList.add("is-keyed");
  state.activity = Math.min(1, state.activity + 0.18);
  state.lastKey = performance.now();
  schematic.bump(0.2);
  setHud("keying");
}

function setSlot(index, announce, immediate = false) {
  const next = ((index % SLOTS.length) + SLOTS.length) % SLOTS.length;
  let delta = next - state.slot;
  if (delta > SLOTS.length / 2) delta -= SLOTS.length;
  if (delta < -SLOTS.length / 2) delta += SLOTS.length;
  state.slot = next;
  wheelMotion.coasting = false;
  wheelMotion.follow = false;
  wheelMotion.target += delta;
  schematic.setSlot(next, immediate || state.rewind);
  schematic.syncCluster(sims.clusterState());
  schematic.syncWire(sims.wireState());
  if (next !== lastDetentSlot) {
    lastDetentSlot = next;
    sound.detent();
  }
  if (state.phase === "shell") state.buffer = "work";
  state.cursor = 0;
  state.column = 0;
  state.typed = reducedMotion ? fullBuffer().join("\n").length : 0;
  setHud("spinning");
  render();
  if (state.rewind || immediate) {
    schematicTitle.textContent = `drawing · ${SLOTS[state.slot].name}`;
    schematicTitle.dataset.full = schematicTitle.textContent;
    wheelReadout.textContent = SLOTS[state.slot].name;
    wheelReadout.dataset.full = wheelReadout.textContent;
  } else {
    motion.morphText(schematicTitle, `drawing · ${SLOTS[state.slot].name}`);
    motion.morphText(wheelReadout, SLOTS[state.slot].name);
    motion.morphText(editorFile, state.buffer === "work" ? `work/${SLOTS[state.slot].name}.sodium` : editorFile.textContent);
  }
  remember(`slot ${SLOTS[state.slot].name}`);
  if (state.zoom) renderDiagram(zoomDiagram, SLOTS[state.slot].name, { reduced: reducedMotion, compact: window.innerWidth < 900 });
  if (state.sketch) renderSketchNotes(sketchNotes, SLOTS[state.slot].name);
  if (announce && state.phase === "shell") {
    retypeSlot();
  }
}

function retypeSlot() {
  const slot = SLOTS[state.slot];
  return enqueueTerm(async () => {
    termMode.textContent = "RUN";
    stTerm.textContent = "terminal typing";
    await typeLine(`${PROMPT} open ${slot.name}`, "is-cmd");
    printProject(slot);
    termMode.textContent = "READY";
    stTerm.textContent = "terminal ready";
  });
}

function setBuffer(name) {
  if (name === "intro" || BUFFERS.includes(name)) {
    state.buffer = name;
    state.cursor = 0;
    state.column = 0;
    state.typed = reducedMotion ? fullBuffer().join("\n").length : 0;
    if (name !== "intro" && state.phase === "intro") openShell();
    editorBody.classList.remove("is-switching");
    void editorBody.offsetWidth;
    editorBody.classList.add("is-switching");
    render();
  }
}

function revealShell() {
  state.phase = "draw";
  state.buffer = "work";
  state.typed = reducedMotion ? fullBuffer().join("\n").length : 0;
  setMode("normal");
  setHud("plotting");
  render();
  requestAnimationFrame(() => {
    traceCad(cad, [wheel, schematicPanel, document.getElementById("editor"), document.getElementById("terminal"), document.getElementById("side")].filter((node) => node && node.offsetParent));
    window.setTimeout(() => {
      cad.innerHTML = "";
      state.phase = "shell";
      render();
      bootTerminal();
      setHud("still");
    }, reducedMotion ? 0 : 980);
  });
}

function openShell() {
  if (state.phase !== "intro") return;
  closeThemePicker();
  state.phase = "burst";
  setHud("opening");
  syncStatus();
  sound.unlock();
  sound.burst();
  const box = document.getElementById("editor").getBoundingClientRect();
  fx.burst({ x: box.left, y: box.top, w: box.width, h: box.height }, revealShell);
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
  if (!reducedMotion && kind !== "is-cmd") motion.morphText(line, text);
}

function printProject(project) {
  printLine(project.name);
  printLine(project.summary, "is-dim");
  printLine(project.highlights.join(" · "), "is-dim");
  printLine(project.stack.join(", "), "is-dim");
  const line = document.createElement("p");
  line.className = "term-line";
  line.append(repoAnchor(project));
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
      pulseKey(ch, "auto");
      termOut.scrollTop = termOut.scrollHeight;
      await wait(16);
    }
    caret.remove();
  }
  termOut.scrollTop = termOut.scrollHeight;
}

let booted = false;
let termChain = Promise.resolve();

function enqueueTerm(task) {
  termChain = termChain.then(task).catch(() => {});
  return termChain;
}

async function bootTerminal() {
  if (booted) return;
  booted = true;
  return enqueueTerm(async () => {
    termMode.textContent = "RUN";
    stTerm.textContent = "terminal typing";
    await typeLine(`${PROMPT} whoami`, "is-cmd");
    printLine("Jerald");
    printLine("Software engineer", "is-dim");
    await wait(120);
    await typeLine(`${PROMPT} ls`, "is-cmd");
    SLOTS.forEach((slot) => printLine(`${slot.id}  ${slot.name}`, "is-dim"));
    await wait(120);
    await typeLine(`${PROMPT} open work`, "is-cmd");
    printProject(SLOTS[state.slot]);
    termMode.textContent = "READY";
    stTerm.textContent = "terminal ready";
    setHud("still");
  });
}

function helpLines() {
  return [
    "help              list these commands",
    "whoami            name the owner of this shell",
    "ls                list the projects",
    "about             open the about buffer",
    "work              open selected work",
    "stack             open the stack buffer",
    "contact           open contact",
    "open <slot|name>  select a project",
    "theme <name>      ink, phosphor, amber, blueprint, vellum",
    "xray              toggle the exploded layer view",
    "sound [on|off]    toggle tactile sound",
    "layers            list the page layers",
    "interact          run the drawing interaction",
    "put/get/del       simulated distkv store",
    "cluster           simulated distkv status",
    "kill/restore      simulated distkv node",
    "send/latency/drop simulated wiretap traffic",
    "stats/replay      simulated wiretap stats",
    "demo              open the logmesh viewer",
    "zoom              fly into the project architecture",
    "back              leave the architecture view",
    "rewind            scrub recent interactions",
    "sketch            toggle the pencil sketch view",
    "history           show recent commands",
    "clear             wipe the terminal",
  ];
}

function ensureSlot(index) {
  if (state.phase === "intro") openShell();
  if (state.slot !== index) setSlot(index, false);
}

function syncDrawing() {
  schematic.syncCluster(sims.clusterState());
  schematic.syncWire(sims.wireState());
}

async function openDemo() {
  ensureSlot(4);
  const module = await import("./logmesh-demo.js");
  demoHandle = module.mountLogmeshDemo(demoRoot, {
    onClose() {
      demoHandle = null;
    },
  });
  sound.interact();
}

function closeDemo() {
  if (demoHandle) demoHandle.close();
  demoHandle = null;
  if (demoRoot) {
    demoRoot.hidden = true;
    demoRoot.replaceChildren();
  }
}

function refreshPlotHint() {
  if (!plotHint) return;
  const note = schematic.currentNote();
  plotHint.textContent = note ? `${schematic.hint()} · ${note}` : schematic.hint();
}

function runInteraction(index) {
  if (state.phase !== "shell") openShell();
  if (state.slot === 0) {
    const node = `n${(index ?? schematic.focus()) + 1}`;
    const dead = sims.clusterState().dead.includes(node);
    const result = dead ? sims.restore(node) : sims.kill(node);
    syncDrawing();
    schematic.note(result.text);
    if (result.ok) sound[dead ? "restore" : "fault"]();
    refreshPlotHint();
    return result.text;
  }
  const note = schematic.interact(index);
  if (state.slot === 2) {
    const wire = schematic.wireState();
    if (wire.drop) sims.setDrop(true);
    else if (wire.mode === "delay") sims.setLatency(wire.latencyMs || 180);
    else {
      sims.setDrop(false);
      sims.setLatency(0);
    }
  }
  if (/down|crash|drop|delay|impact|error/.test(note)) sound.fault();
  else sound.interact();
  refreshPlotHint();
  return note;
}

function setSound(on) {
  state.sound = sound.setEnabled(on);
  syncStatus();
  return state.sound;
}

function setSketch(on, silent = false) {
  state.sketch = !!on;
  document.body.classList.add("sketch-shift");
  document.body.classList.toggle("is-sketch", state.sketch);
  document.body.dataset.sketch = state.sketch ? "on" : "off";
  sketchBtn?.setAttribute("aria-pressed", state.sketch ? "true" : "false");
  if (sketchNotes) {
    sketchNotes.hidden = !state.sketch;
    if (state.sketch) renderSketchNotes(sketchNotes, SLOTS[state.slot].name);
  }
  schematic.setSketch(state.sketch);
  window.setTimeout(() => document.body.classList.remove("sketch-shift"), reducedMotion ? 0 : 520);
  if (!silent) remember(state.sketch ? "sketch on" : "sketch off");
}

function toggleXray(force) {
  state.xray = typeof force === "boolean" ? force : !state.xray;
  sound.explode();
  document.body.classList.toggle("is-xray", state.xray);
  if (!state.xray) {
    document.body.style.setProperty("--tilt-x", "0deg");
    document.body.style.setProperty("--tilt-y", "0deg");
  }
  xray.hidden = !state.xray;
  xrayLayers.innerHTML = ["wall", "wheel", "drawing", "editor", "terminal", "index", "hud"].map((name) => `<li>${name}</li>`).join("");
  setHud(state.xray ? "xray" : "still");
  syncStatus();
}

function openZoom() {
  if (state.phase === "intro" || state.phase === "desk") return;
  if (state.phase !== "shell") return;
  state.zoom = true;
  document.body.classList.add("is-zooming");
  sound.zoom();
  remember(`zoom ${SLOTS[state.slot].name}`);
  const reveal = () => {
    if (!state.zoom) return;
    zoomStage.hidden = false;
    document.body.classList.add("zoom-open");
    document.getElementById("zoom-label").textContent = `${SLOTS[state.slot].name} architecture`;
    renderDiagram(zoomDiagram, SLOTS[state.slot].name, { reduced: reducedMotion, compact: window.innerWidth < 900 });
  };
  if (reducedMotion || lowPower) reveal();
  else window.setTimeout(reveal, 280);
}

function closeZoom() {
  if (!state.zoom) return;
  state.zoom = false;
  zoomStage.hidden = true;
  zoomDiagram.replaceChildren();
  document.body.classList.remove("is-zooming", "zoom-open");
  sound.zoom();
}

function showRewindEntry(entry) {
  if (!entry) return;
  applySnapshot(entry.snapshot);
  const label = document.getElementById("rewind-label");
  if (label) label.textContent = entry.label;
}

function openRewind() {
  if (timeline.entries().length < 1) {
    printLine("No interactions to rewind yet.", "is-dim");
    return;
  }
  state.rewind = true;
  const entries = timeline.begin(snapshot());
  rewindBar.hidden = false;
  rewindScrub.max = String(Math.max(0, entries.length - 1));
  rewindScrub.value = String(entries.length - 1);
  showRewindEntry(entries[entries.length - 1]);
  sound.rewind();
}

function closeRewind() {
  if (!state.rewind) return;
  window.clearInterval(rewindPlay);
  rewindPlay = 0;
  const live = timeline.end();
  state.rewind = false;
  rewindBar.hidden = true;
  applySnapshot(live);
  sound.rewind();
}

function execute(raw) {
  const input = raw.trim();
  if (!input) return Promise.resolve();
  state.history.push(input);
  state.historyIndex = state.history.length;
  motion.pulsePanes(pulses);
  sound.pulse();
  remember(input);
  return enqueueTerm(() => runCommand(input));
}

async function runCommand(input) {
  printLine(`${PROMPT} ${input}`, "is-cmd");
  const [cmd, ...rest] = input.split(/\s+/);
  const arg = rest.join(" ");
  const name = cmd.toLowerCase();

  if (name === "help") {
    helpLines().forEach((line) => printLine(line, "is-dim"));
    return;
  }
  if (name === "whoami") {
    printLine("Jerald");
    printLine("Software engineer.", "is-dim");
    return;
  }
  if (name === "ls") {
    SLOTS.forEach((slot) => {
      printLine(`${slot.id}  ${slot.name}`);
      printLine(slot.summary, "is-dim");
      printLine(slot.highlights.join(" · "), "is-dim");
      printLine(slot.stack.join(", "), "is-dim");
      const line = document.createElement("p");
      line.className = "term-line";
      line.append(repoAnchor(slot));
      termOut.append(line);
    });
    return;
  }
  if (name === "about" || name === "work" || name === "stack" || name === "contact") {
    setBuffer(name);
    printLine(`Opening ${name}.`);
    if (name === "contact") {
      const line = document.createElement("p");
      line.className = "term-line";
      line.append(repoAnchor(PROFILE));
      termOut.append(line);
    }
    return;
  }
  if (name === "open" || findProject(name) >= 0) {
    const token = name === "open" ? arg : name;
    const index = token === "work" || token === "" ? state.slot : findProject(token);
    if (index < 0) {
      printLine("Name a project, or a slot from 1 to 5.", "is-dim");
      return;
    }
    setSlot(index, false);
    printProject(SLOTS[state.slot]);
    return;
  }
  if (name === "theme") {
    if (!arg) {
      openThemePicker();
      printLine("Colorscheme picker open.");
      return;
    }
    if (!setTheme(arg.toLowerCase())) {
      printLine("Themes are ink, phosphor, amber, blueprint, and vellum.", "is-dim");
      return;
    }
    printLine(`Theme ${state.theme}.`);
    return;
  }
  if (name === "xray") {
    toggleXray();
    printLine(state.xray ? "Layer inspector on." : "Layer inspector off.");
    return;
  }
  if (name === "sound") {
    const mode = arg.toLowerCase();
    if (mode && mode !== "on" && mode !== "off") {
      printLine("Use sound, sound on, or sound off.", "is-dim");
      return;
    }
    const next = mode === "on" ? true : mode === "off" ? false : !state.sound;
    setSound(next);
    printLine(state.sound ? "Sound on." : "Sound off.");
    return;
  }
  if (name === "layers") {
    printLine(LAYERS.map(([z, layer]) => `${z} ${layer}`).join(" · "));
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
  if (name === "interact") {
    printLine("Drawing interaction. Sample state only.", "is-dim");
    printLine(runInteraction());
    return;
  }
  if (name === "put" || name === "get" || name === "del" || name === "cluster" || name === "kill" || name === "restore") {
    ensureSlot(0);
    printLine("simulated distkv · sample data, not a measurement", "is-dim");
    if (name === "put") {
      const [key, ...value] = rest;
      if (!key || !value.length) printLine("Use put <key> <value>.", "is-dim");
      else printLine(sims.put(key, value.join(" ")).text);
    } else if (name === "get") {
      if (!arg) printLine("Use get <key>.", "is-dim");
      else printLine(sims.get(arg).text);
    } else if (name === "del") {
      if (!arg) printLine("Use del <key>.", "is-dim");
      else printLine(sims.del(arg).text);
    } else if (name === "cluster") {
      printLine(sims.status().text);
    } else if (name === "kill") {
      const result = sims.kill(arg || "n1");
      syncDrawing();
      schematic.note(result.text);
      refreshPlotHint();
      if (result.ok) sound.fault();
      printLine(result.text);
    } else {
      const result = sims.restore(arg);
      syncDrawing();
      schematic.note(result.text);
      refreshPlotHint();
      if (result.ok) sound.restore();
      printLine(result.text);
    }
    return;
  }
  if (name === "send" || name === "latency" || name === "drop" || name === "stats" || name === "replay") {
    ensureSlot(2);
    printLine("simulated wiretap · sample data, not a measurement", "is-dim");
    if (name === "latency") {
      const ms = Number(arg || 180);
      if (!Number.isFinite(ms)) printLine("Use latency <milliseconds>.", "is-dim");
      else {
        sims.setLatency(ms);
        syncDrawing();
        schematic.note(`simulated latency ${sims.wireState().latencyMs} ms`);
        sound.fault();
        refreshPlotHint();
        printLine(`simulated latency set to ${sims.wireState().latencyMs} ms`);
      }
    } else if (name === "drop") {
      const on = arg !== "off";
      sims.setDrop(on);
      syncDrawing();
      schematic.note(on ? "simulated drop on" : "simulated drop off");
      sound.fault();
      refreshPlotHint();
      printLine(on ? "simulated drop on" : "simulated drop off");
    } else if (name === "stats") {
      const stats = sims.stats();
      printLine(`simulated requests ${stats.count} · dropped ${stats.dropped} · p50 ${stats.p50} ms · p95 ${stats.p95} ms`);
    } else if (name === "replay") {
      const entry = sims.replay();
      if (!entry) printLine("No simulated request to replay.", "is-dim");
      else {
        syncDrawing();
        schematic.note(`simulated replay ${entry.route} · ${entry.totalMs} ms`);
        refreshPlotHint();
        printLine(`simulated replay ${entry.route} · ${entry.status} · ${entry.totalMs} ms`);
      }
    } else {
      const entry = sims.send(arg || "/v1/items");
      syncDrawing();
      schematic.note(`simulated ${entry.route} · ${entry.status} · ${entry.totalMs} ms`);
      refreshPlotHint();
      sound.interact();
      printLine(`simulated ${entry.route} · ${entry.status} · ${entry.totalMs} ms`);
    }
    return;
  }
  if (name === "demo") {
    printLine("Opening the logmesh viewer. Sample data and local files stay in this browser.", "is-dim");
    await openDemo();
    return;
  }
  if (name === "zoom") {
    if (arg) {
      const index = findProject(arg);
      if (index < 0) {
        printLine("Name a project, or a slot from 1 to 5.", "is-dim");
        return;
      }
      setSlot(index, false);
    }
    openZoom();
    printLine(`Zoomed into ${SLOTS[state.slot].name}. Esc or back returns.`);
    return;
  }
  if (name === "back") {
    closeZoom();
    printLine("Back to the shell.");
    return;
  }
  if (name === "rewind") {
    openRewind();
    printLine("Rewind open. Scrub the recent interactions, then return to live.");
    return;
  }
  if (name === "sketch") {
    setSketch(arg === "off" ? false : arg === "on" ? true : !state.sketch);
    printLine(state.sketch ? "Sketch mode on." : "Sketch mode off.");
    return;
  }
  printLine(`No command named ${name}. Type help.`, "is-dim");
}

function complete(input) {
  const parts = input.trimStart().split(/\s+/);
  if (parts.length <= 1) {
    const prefix = (parts[0] || "").toLowerCase();
    const hits = COMMANDS.filter((cmd) => cmd.startsWith(prefix));
    if (hits.length === 1) return `${hits[0]} `;
    const projects = SLOTS.map((slot) => slot.name).filter((name) => name.startsWith(prefix));
    if (prefix && projects.length === 1) return projects[0];
    return input;
  }
  if (parts[0] === "theme") {
    const hits = THEME_IDS.filter((theme) => theme.startsWith((parts[1] || "").toLowerCase()));
    if (hits.length === 1) return `theme ${hits[0]}`;
  }
  if (parts[0] === "open") {
    const hits = ["1", "2", "3", "4", "5", "work", ...SLOTS.map((slot) => slot.name)].filter((slot) => slot.startsWith((parts[1] || "").toLowerCase()));
    if (hits.length === 1) return `open ${hits[0]}`;
  }
  if (parts[0] === "sound") {
    const hits = ["on", "off"].filter((mode) => mode.startsWith((parts[1] || "").toLowerCase()));
    if (hits.length === 1) return `sound ${hits[0]}`;
  }
  return input;
}

function openCmdline() {
  cmdline.hidden = false;
  cmdIn.value = "";
  cmdIn.focus();
  setMode("command");
}

function closeCmdline() {
  cmdline.hidden = true;
  setMode(state.phase === "intro" ? "insert" : "normal");
}

termForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = termIn.value;
  termIn.value = "";
  execute(value);
});

termIn.addEventListener("keydown", (event) => {
  pulseKey(event.key.length === 1 ? event.key : event.key === "Backspace" ? "x" : " ");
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

termIn.addEventListener("focus", () => {
  setMode("insert");
  focusLayer("terminal");
});

cmdline.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = cmdIn.value.trim();
  closeCmdline();
  if (!value) return;
  if (value === "theme" || value.startsWith("theme ")) {
    const arg = value.slice(5).trim();
    if (!arg) openThemePicker();
    else execute(`theme ${arg}`);
    return;
  }
  if (value === "xray") {
    toggleXray();
    return;
  }
  if (value === "sound" || value.startsWith("sound ")) {
    execute(value);
    return;
  }
  execute(value);
});

enterBtn.addEventListener("click", () => openShell());
themeBtn.addEventListener("click", () => {
  if (themePicker.hidden) openThemePicker();
  else closeThemePicker();
});
themeBtnDock.addEventListener("click", () => {
  if (themePicker.hidden) openThemePicker();
  else closeThemePicker();
});
xrayBtn.addEventListener("click", () => toggleXray());
demoLaunch?.addEventListener("click", () => {
  openDemo();
});
let lastZoomTap = 0;
schematicCanvas.addEventListener("click", (event) => {
  if (performance.now() - lastZoomTap < 320) return;
  const rect = schematicCanvas.getBoundingClientRect();
  const index = schematic.hit(event.clientX - rect.left, event.clientY - rect.top);
  if (index < 0 && state.slot !== 4) return;
  if (index >= 0) schematic.focusNode(index);
  runInteraction(index >= 0 ? index : undefined);
});
schematicCanvas.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") event.preventDefault();
});
soundBtn.addEventListener("click", () => {
  sound.unlock();
  setSound(!state.sound);
});

themeList.addEventListener("click", (event) => {
  const option = event.target.closest("[data-theme]");
  if (!option) return;
  themeOrigin = { x: event.clientX, y: event.clientY };
  setTheme(option.dataset.theme, themeOrigin);
  closeThemePicker();
});

sketchBtn?.addEventListener("click", () => setSketch(!state.sketch));
zoomBtn?.addEventListener("click", () => openZoom());
zoomBack?.addEventListener("click", () => closeZoom());
rewindBtn?.addEventListener("click", () => openRewind());
document.getElementById("rewind-live")?.addEventListener("click", () => closeRewind());
document.getElementById("rewind-play")?.addEventListener("click", () => {
  if (!state.rewind) return;
  window.clearInterval(rewindPlay);
  rewindPlay = window.setInterval(() => {
    const next = timeline.index() + 1;
    if (next >= timeline.entries().length) {
      window.clearInterval(rewindPlay);
      rewindPlay = 0;
      return;
    }
    const entry = timeline.setIndex(next);
    rewindScrub.value = String(next);
    showRewindEntry(entry);
  }, reducedMotion ? 0 : 420);
});
rewindScrub?.addEventListener("input", () => {
  const entry = timeline.setIndex(Number(rewindScrub.value));
  showRewindEntry(entry);
});
schematicCanvas.addEventListener("dblclick", (event) => {
  event.preventDefault();
  lastZoomTap = performance.now();
  openZoom();
});
wheelTrack.addEventListener("dblclick", (event) => {
  if (event.target.closest("a")) return;
  const card = event.target.closest("[data-slot]");
  if (!card) return;
  setSlot(Number(card.dataset.slot), false);
  openZoom();
});

wheelTrack.addEventListener("click", (event) => {
  if (event.target.closest("a")) return;
  const card = event.target.closest("[data-slot]");
  if (!card) return;
  setSlot(Number(card.dataset.slot), state.phase === "shell");
});

sideBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-slot]");
  if (!button) return;
  setSlot(Number(button.dataset.slot), state.phase === "shell");
});

wheel.addEventListener("pointerdown", (event) => {
  if (event.target.closest("a")) return;
  wheelMotion.dragging = true;
  wheelMotion.follow = true;
  wheelMotion.coasting = false;
  wheelMotion.lastY = event.clientY;
  wheelMotion.lastX = event.clientX;
  wheelMotion.lastT = performance.now();
  wheelMotion.velocity = 0;
  wheel.setPointerCapture(event.pointerId);
  setHud("spinning");
});

wheel.addEventListener("pointermove", (event) => {
  if (!wheelMotion.dragging) return;
  const mobile = window.innerWidth < 900;
  const delta = mobile ? event.clientX - wheelMotion.lastX : event.clientY - wheelMotion.lastY;
  const now = performance.now();
  const step = delta / (mobile ? 90 : 78);
  wheelMotion.current -= step;
  wheelMotion.velocity = -step / Math.max(16, now - (wheelMotion.lastT || now)) * 16;
  wheelMotion.lastX = event.clientX;
  wheelMotion.lastY = event.clientY;
  wheelMotion.lastT = now;
  placeWheel();
});

function endDrag() {
  if (!wheelMotion.dragging) return;
  wheelMotion.dragging = false;
  const flung = wheelMotion.current + wheelMotion.velocity * (lowPower ? 4 : 8);
  const snapped = Math.round(flung);
  const slot = ((snapped % SLOTS.length) + SLOTS.length) % SLOTS.length;
  state.slot = slot;
  wheelMotion.target = snapped;
  wheelMotion.coasting = false;
  wheelMotion.follow = false;
  schematic.setSlot(slot);
  schematic.syncCluster(sims.clusterState());
  schematic.syncWire(sims.wireState());
  if (slot !== lastDetentSlot) {
    lastDetentSlot = slot;
    sound.detent();
  }
  if (reducedMotion) wheelMotion.current = snapped;
  if (state.phase === "shell") {
    state.buffer = "work";
    retypeSlot();
  }
  render();
}

wheel.addEventListener("pointerup", endDrag);
wheel.addEventListener("pointercancel", endDrag);

wheel.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    if (state.zoom || state.rewind) return;
    if (Math.abs(event.deltaY) < 4) return;
    if (reducedMotion) {
      if (event.deltaY > 8) setSlot(state.slot + 1, state.phase === "shell");
      if (event.deltaY < -8) setSlot(state.slot - 1, state.phase === "shell");
      return;
    }
    wheelMotion.coasting = true;
    wheelMotion.follow = true;
    wheelMotion.velocity += Math.sign(event.deltaY) * Math.min(0.28, Math.abs(event.deltaY) / 280);
    setHud("spinning");
  },
  { passive: false }
);

document.querySelectorAll(".window").forEach((win) => {
  win.addEventListener("pointerdown", () => focusLayer(win.dataset.layer));
});

window.addEventListener("pointerdown", () => {
  sound.unlock();
});

window.addEventListener("keydown", (event) => {
  sound.unlock();
  const typing = event.target === termIn || event.target === cmdIn;
  if (event.target !== termIn && (event.key.length === 1 || event.key === "Backspace" || event.key === "Enter")) {
    pulseKey(event.key.length === 1 ? event.key : " ");
  }
  if (event.key === "Escape") {
    if (state.phase === "desk") {
      deskIntro?.skip();
      return;
    }
    if (demoHandle || (demoRoot && !demoRoot.hidden)) {
      closeDemo();
      termIn.blur();
      return;
    }
    if (state.rewind) {
      closeRewind();
      termIn.blur();
      return;
    }
    if (state.zoom) {
      closeZoom();
      termIn.blur();
      return;
    }
    if (state.xray) {
      toggleXray(false);
      termIn.blur();
      return;
    }
    closeCmdline();
    closeThemePicker();
    termIn.blur();
    return;
  }
  if (typing) return;
  if (event.target === schematicCanvas && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    runInteraction();
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    if (state.phase === "desk") {
      deskIntro?.skip();
      return;
    }
    const wheelPick = event.target.closest?.(".wheel-pick");
    if (wheelPick && state.phase === "shell") {
      setSlot(Number(wheelPick.dataset.slot), false);
      openZoom();
      return;
    }
    if (state.phase === "intro") openShell();
    else {
      termIn.focus();
      focusLayer("terminal");
    }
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
  if (event.key === "x") {
    toggleXray();
    return;
  }
  if (event.key === "s") {
    setSketch(!state.sketch);
    return;
  }
  if (event.target === schematicCanvas) {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      schematic.focusStep(1);
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      schematic.focusStep(-1);
      return;
    }
  }
  if (event.key === "m") {
    setSound(!state.sound);
    return;
  }
  if (state.phase === "intro") return;
  if (event.key === "j" || event.key === "ArrowDown") {
    event.preventDefault();
    setSlot(state.slot + 1, true);
  }
  if (event.key === "k" || event.key === "ArrowUp") {
    event.preventDefault();
    setSlot(state.slot - 1, true);
  }
  if (event.key >= "1" && event.key <= "4") setBuffer(BUFFERS[Number(event.key) - 1]);
});

window.addEventListener("pointermove", (event) => {
  const x = event.clientX / window.innerWidth;
  const y = event.clientY / window.innerHeight;
  state.pointer.x = x;
  state.pointer.y = y;
  state.lastPointer = performance.now();
  document.body.style.setProperty("--gx", `${event.clientX}px`);
  document.body.style.setProperty("--gy", `${event.clientY}px`);
  document.body.style.setProperty("--px", `${(x - 0.5) * 28}px`);
  document.body.style.setProperty("--py", `${(y - 0.5) * 18}px`);
  reticle.style.left = `${event.clientX}px`;
  reticle.style.top = `${event.clientY}px`;
  const plot = document.getElementById("schematic").getBoundingClientRect();
  const localX = plot.width ? (event.clientX - plot.left) / plot.width : x;
  const localY = plot.height ? (event.clientY - plot.top) / plot.height : y;
  schematic.setPointer(localX, localY);
  motion.bendWall(event.clientX, event.clientY);
  motion.placeSpotlight(event.clientX, event.clientY);
  if (state.xray && !reducedMotion && window.innerWidth > 900) {
    document.body.style.setProperty("--tilt-x", `${((0.5 - y) * 10).toFixed(2)}deg`);
    document.body.style.setProperty("--tilt-y", `${((x - 0.5) * 12).toFixed(2)}deg`);
  }
  rig.point(event.clientX, event.clientY);
  if (state.hud !== "keying" && state.hud !== "spinning" && state.hud !== "opening") setHud("tracking");
  state.activity = Math.min(1, state.activity + 0.04);
});

window.addEventListener("resize", () => {
  placeWheel();
  drawGuides();
});

window.setInterval(() => {
  const elapsed = Math.floor((Date.now() - state.started) / 1000);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  stClock.textContent = `${mm}:${ss}`;
}, 1000);

let introClock = 0;
function tickIntro(now) {
  if (reducedMotion) return;
  if (now - introClock < 16) return;
  introClock = now;
  const flat = fullBuffer().join("\n");
  if (state.typed < flat.length) {
    const ch = flat[state.typed];
    state.typed += 1;
    if (ch && ch !== "\n") pulseKey(ch, "auto");
    setMode("insert");
    renderEditor();
    return;
  }
  if (state.phase !== "intro") {
    if (state.mode === "insert") setMode("normal");
    return;
  }
  if (state.introPause && now - state.introPause > 1400) {
    state.introPause = 0;
    const order = ["intro", "about", "work", "stack", "contact"];
    const next = order[(order.indexOf(state.buffer) + 1) % order.length];
    state.buffer = next;
    state.typed = 0;
    setMode("insert");
    renderEditor();
  } else if (!state.introPause) {
    state.introPause = now;
    setMode("normal");
  }
}

function colors() {
  const style = getComputedStyle(document.body);
  return {
    accent: style.getPropertyValue("--accent").trim(),
    line: style.getPropertyValue("--line").trim(),
  };
}

function loop(now) {
  const dt = now - state.lastFrame;
  state.lastFrame = now;
  state.frameMs = dt;
  state.frames += 1;
  if (state.frames % 20 === 0) state.fps = Math.round(1000 / Math.max(dt, 1));

  if (!reducedMotion && !wheelMotion.dragging && !state.zoom && !state.rewind) {
    if (wheelMotion.coasting) {
      wheelMotion.current += wheelMotion.velocity;
      wheelMotion.velocity *= 0.9;
      if (Math.abs(wheelMotion.velocity) < 0.012) {
        wheelMotion.coasting = false;
        wheelMotion.target = Math.round(wheelMotion.current);
        wheelMotion.follow = false;
        const snapped = ((Math.round(wheelMotion.target) % SLOTS.length) + SLOTS.length) % SLOTS.length;
        if (snapped !== state.slot && (state.phase === "shell" || state.phase === "draw")) {
          state.slot = snapped;
          schematic.setSlot(snapped);
          schematic.syncCluster(sims.clusterState());
          schematic.syncWire(sims.wireState());
          if (state.phase === "shell") state.buffer = "work";
          render();
          remember(`slot ${SLOTS[state.slot].name}`);
          retypeSlot();
        }
      }
    } else {
      const spring = (wheelMotion.target - wheelMotion.current) * 0.16;
      wheelMotion.velocity = (wheelMotion.velocity + spring) * 0.76;
      wheelMotion.current += wheelMotion.velocity;
      if (Math.abs(wheelMotion.target - wheelMotion.current) < 0.001 && Math.abs(wheelMotion.velocity) < 0.001) {
        wheelMotion.current = wheelMotion.target;
        wheelMotion.velocity = 0;
      }
    }
    const settled = ((Math.round(wheelMotion.current) % SLOTS.length) + SLOTS.length) % SLOTS.length;
    if (wheelMotion.follow && settled !== state.slot && (state.phase === "shell" || state.phase === "draw")) {
      state.slot = settled;
      schematic.setSlot(settled);
      schematic.syncCluster(sims.clusterState());
      schematic.syncWire(sims.wireState());
      if (state.phase === "shell") state.buffer = "work";
      render();
      if (!wheelMotion.coasting && Math.abs(wheelMotion.velocity) < 0.02) {
        remember(`slot ${SLOTS[state.slot].name}`);
        retypeSlot();
      }
    }
  } else if (reducedMotion) {
    wheelMotion.current = wheelMotion.target;
  }

  if (state.phase === "shell" || state.phase === "draw") {
    placeWheel();
    wheelFx.emit(Math.abs(wheelMotion.velocity));
    wheelFx.draw(colors().accent);
    const info = schematic.draw(now, colors());
    lastDraw = info;
    if (state.frames % 8 === 0) renderPane(info);
  }

  tickIntro(now);

  state.activity += (0.12 - state.activity) * 0.03;
  state.spark.push(state.activity);
  state.spark.shift();
  drawSpark(spark, state.spark, colors().accent);

  if (performance.now() - state.lastPointer > 1600 && state.hud === "tracking") setHud("still");
  if (state.hud === "keying" && performance.now() - (state.lastKey || 0) > 520) {
    setHud(performance.now() - state.lastPointer < 1600 ? "tracking" : "still");
  }
  if (state.xray) {
    xrayReadout.textContent = [
      `phase   ${state.phase}`,
      `frame   ${state.frameMs.toFixed(1)} ms`,
      `parallax ${Number.parseFloat(document.body.style.getPropertyValue("--px") || "0").toFixed(1)}px`,
      `wheel   ${wheelMotion.current.toFixed(2)}`,
      `slot    ${SLOTS[state.slot].id}`,
      `theme   ${state.theme}`,
      `sound   ${state.sound ? "on" : "off"}`,
    ].join("\n");
  }

  requestAnimationFrame(loop);
}

function finishDesk() {
  if (state.phase !== "desk") return;
  state.phase = "intro";
  document.body.dataset.phase = "intro";
  if (deskRoot) deskRoot.hidden = true;
  render();
  focusLayer("editor");
}

printLine("SODIUM shell. Layers share one page.", "is-dim");
printLine("Press enter, or type help.", "is-dim");
if (reducedMotion) state.typed = fullBuffer().join("\n").length;
renderThemeList();
if (reducedMotion || !deskRoot) finishDesk();
else {
  deskIntro = mountDeskIntro(deskRoot, {
    reduced: reducedMotion,
    light: lowPower,
    onDone: finishDesk,
  });
  sound.desk();
}
render();
requestAnimationFrame(loop);
