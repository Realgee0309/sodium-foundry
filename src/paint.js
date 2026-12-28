export function escapeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function paint(line) {
  if (!line) return "&nbsp;";
  if (line.trimStart().startsWith("//")) return `<span class="c">${escapeHtml(line)}</span>`;
  const parts = [];
  const tokenized = escapeHtml(line).replace(/("[^"]*")/g, (match) => {
    parts.push(`<span class="s">${match}</span>`);
    return `\u0000${parts.length - 1}\u0000`;
  });
  return tokenized
    .replace(/\b(const|function|return|if|export|from|let)\b/g, '<span class="k">$1</span>')
    .replace(/\u0000(\d+)\u0000/g, (_, index) => parts[Number(index)]);
}
