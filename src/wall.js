const SOURCE = [
  "// sodium/shell.sodium",
  "const owner = \"Saltrick Pajon\"",
  "const role = \"software engineer\"",
  "const layers = [\"wall\", \"wheel\", \"editor\", \"pane\", \"terminal\", \"status\"]",
  "",
  "function openShell(phase) {",
  "  if (phase === \"intro\") return focus(\"editor\")",
  "  return compose(layers)",
  "}",
  "",
  "// placeholders stay marked until real entries exist",
  "const work = slots(5, \"unfilled\")",
  "const stack = slots(4, \"Stack slot\")",
  "const contact = [\"Email\", \"Link\", \"Note\"]",
  "",
  "export function boot() {",
  "  wall.drift()",
  "  wheel.spin()",
  "  terminal.ready()",
  "}",
  "",
  "function slots(count, state) {",
  "  return Array.from({ length: count }, (_, i) => ({",
  "    id: String(i + 1).padStart(2, \"0\"),",
  "    state,",
  "    filled: false,",
  "  }))",
  "}",
  "",
  "const buffers = {",
  "  about: \"about.sodium\",",
  "  work: \"work.sodium\",",
  "  stack: \"stack.sodium\",",
  "  contact: \"contact.sodium\",",
  "}",
];

const DEPTH = [
  "layer.wall    z0   drift",
  "layer.wheel   z1   arc",
  "layer.editor  z2   buffer",
  "layer.pane    z2   slot",
  "layer.term    z3   shell",
  "layer.status  z4   read",
  "theme         ink",
  "motion        on",
  "slot.01       unfilled",
  "slot.02       unfilled",
  "slot.03       unfilled",
  "slot.04       unfilled",
  "slot.05       unfilled",
];

function paintLine(line) {
  if (!line) return "&nbsp;";
  const escaped = line.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  if (line.trimStart().startsWith("//")) return `<span class="c">${escaped}</span>`;
  const parts = [];
  const tokenized = escaped.replace(/("[^"]*")/g, (match) => {
    parts.push(`<span class="s">${match}</span>`);
    return `\u0000${parts.length - 1}\u0000`;
  });
  return tokenized
    .replace(/\b(const|function|return|if|export|from)\b/g, '<span class="k">$1</span>')
    .replace(/\u0000(\d+)\u0000/g, (_, index) => parts[Number(index)]);
}

function block(lines) {
  return lines
    .map((line, i) => {
      const n = String((i % lines.length) + 1).padStart(2, "0");
      return `<div class="wall-line"><span>${n}</span><code>${paintLine(line)}</code></div>`;
    })
    .join("");
}

export function mountWall(root, depthRoot) {
  const source = block(SOURCE);
  root.innerHTML = `<div class="wall-col">${source}${source}${source}</div><div class="wall-col alt">${source}${source}${source}</div>`;
  if (depthRoot) {
    const depth = DEPTH.map((line) => `<div class="wall-line"><code>${paintLine(line)}</code></div>`).join("");
    depthRoot.innerHTML = `<div class="wall-col slow">${depth}${depth}${depth}</div>`;
  }
}
