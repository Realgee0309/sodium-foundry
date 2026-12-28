const SOURCE = [
  "// sodium/shell.sodium",
  "const owner = \"Saltrick Pajon\"",
  "const role = \"software engineer\"",
  "const layers = [\"wall\", \"wheel\", \"editor\", \"pane\", \"terminal\"]",
  "",
  "function openShell(phase) {",
  "  if (phase === \"intro\") return focus(\"editor\")",
  "  return compose(layers)",
  "}",
  "",
  "// placeholders stay marked until real entries exist",
  "const work = slots(5, \"Project slot\")",
  "const stack = slots(4, \"Stack slot\")",
  "const contact = [\"Email\", \"Link\", \"Note\"]",
  "",
  "export function boot() {",
  "  wall.drift()",
  "  wheel.bind()",
  "  terminal.ready()",
  "}",
  "",
  "function slots(count, label) {",
  "  return Array.from({ length: count }, (_, i) => ({",
  "    id: String(i + 1).padStart(2, \"0\"),",
  "    label,",
  "    filled: false,",
  "  }))",
  "}",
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

export function mountWall(root) {
  const block = SOURCE.map((line, i) => {
    const n = String(i + 1).padStart(2, "0");
    return `<div class="wall-line"><span>${n}</span><code>${paintLine(line)}</code></div>`;
  }).join("");
  root.innerHTML = `<div class="wall-col">${block}${block}${block}</div><div class="wall-col alt">${block}${block}${block}</div>`;
}
