import { paint } from "./paint.js";

const SOURCE = [
  "// sodium/shell.sodium",
  'const owner = "Jerald"',
  'const role = "software engineer"',
  'const layers = ["wall", "wheel", "drawing", "editor", "terminal", "status"]',
  "",
  "function openShell(phase) {",
  '  if (phase === "intro") return focus("editor")',
  "  return compose(layers)",
  "}",
  "",
  "// public repositories on the work wheel",
  'const work = ["distkv", "blastradius", "wiretap", "orbital-queue", "logmesh"]',
  'const stack = ["Go", "TypeScript", "React", "SQLite"]',
  'const contact = ["email", "https://github.com/Realgee0309"]',
  "",
  "export function boot() {",
  "  wall.drift()",
  "  wheel.spin()",
  "  drawing.grow()",
  "  terminal.ready()",
  "}",
  "",
  "function slots(count, state) {",
  "  return Array.from({ length: count }, (_, i) => ({",
  '    id: String(i + 1).padStart(2, "0"),',
  "    state,",
  "    filled: false,",
  "  }))",
  "}",
  "",
  "const buffers = {",
  '  about: "about.sodium",',
  '  work: "work.sodium",',
  '  stack: "stack.sodium",',
  '  contact: "contact.sodium",',
  "}",
];

const DEPTH = [
  "z0  wall      drift",
  "z1  arc       wheel",
  "z2  drawing   grow",
  "z2  editor    buffer",
  "z3  terminal  shell",
  "z4  matrix    keys",
  "z5  status    hud",
  "theme         ink",
  "motion        live",
  "slot.01       distkv",
  "slot.02       blastradius",
  "slot.03       wiretap",
  "slot.04       orbital-queue",
  "slot.05       logmesh",
  "xray          off",
];

function block(lines) {
  return lines
    .map((line, i) => {
      const n = String((i % lines.length) + 1).padStart(2, "0");
      return `<div class="wall-line"><span>${n}</span><code>${paint(line)}</code></div>`;
    })
    .join("");
}

export function mountWall(root, depthRoot) {
  const source = block(SOURCE);
  root.innerHTML = `<div class="wall-col">${source}${source}${source}</div><div class="wall-col alt">${source}${source}${source}</div>`;
  if (depthRoot) {
    const depth = DEPTH.map((line) => `<div class="wall-line"><code>${paint(line)}</code></div>`).join("");
    depthRoot.innerHTML = `<div class="wall-col slow">${depth}${depth}${depth}</div>`;
  }
}
