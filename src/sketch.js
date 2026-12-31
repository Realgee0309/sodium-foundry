export const SKETCH_NOTES = {
  distkv: [
    { text: "CRC32C-framed WAL", side: "tl" },
    { text: "skiplist memtable", side: "tr" },
    { text: "Raft replicates writes", side: "bl" },
  ],
  blastradius: [
    { text: "Tree-sitter parse", side: "tl" },
    { text: "Tarjan finds cycles", side: "tr" },
    { text: "git diff impact", side: "bl" },
  ],
  wiretap: [
    { text: "client to proxy to upstream", side: "tl" },
    { text: "last 5,000 requests", side: "tr" },
    { text: "replay hits the upstream", side: "bl" },
  ],
  "orbital-queue": [
    { text: "idempotent enqueue", side: "tl" },
    { text: "lease and heartbeat", side: "tr" },
    { text: "dead letter, then replay", side: "bl" },
  ],
  logmesh: [
    { text: "4 MB chunks, local only", side: "tl" },
    { text: "typed-array index", side: "tr" },
    { text: "virtual rows and minimap", side: "bl" },
  ],
};

const ARROWS = {
  tl: "M8 22 C 18 8, 28 20, 46 10",
  tr: "M46 22 C 34 8, 24 20, 8 10",
  bl: "M8 6 C 20 18, 30 8, 46 20",
};

export function renderSketchNotes(root, projectName) {
  if (!root) return;
  const notes = SKETCH_NOTES[projectName] || [];
  root.replaceChildren();
  notes.forEach((note, index) => {
    const item = document.createElement("figure");
    item.className = `sketch-note is-${note.side}`;
    item.style.setProperty("--i", String(index));
    const flip = note.side === "tr";
    item.innerHTML = `<svg viewBox="0 0 54 28" aria-hidden="true"><path d="${ARROWS[note.side]}" /><path d="${flip ? "M14 6 L8 10 L14 16" : "M40 6 L46 10 L40 16"}" /></svg><figcaption>${note.text}</figcaption>`;
    root.append(item);
  });
}
