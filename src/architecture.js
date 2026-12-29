const DIAGRAMS = {
  distkv: {
    title: "distkv architecture",
    nodes: [
      { id: "client", label: "client", x: 0.12, y: 0.5, detail: "TCP, HTTP, and TLS" },
      { id: "wal", label: "WAL", x: 0.34, y: 0.22, detail: "CRC32C-framed write-ahead log" },
      { id: "mem", label: "memtable", x: 0.34, y: 0.5, detail: "skip-list memtable" },
      { id: "sst", label: "SSTables", x: 0.58, y: 0.28, detail: "SSTables with Bloom filters" },
      { id: "compact", label: "compaction", x: 0.58, y: 0.68, detail: "leveled compaction" },
      { id: "raft", label: "Raft", x: 0.82, y: 0.36, detail: "seeded five-node Raft chaos test" },
      { id: "recover", label: "recovery", x: 0.82, y: 0.7, detail: "crash recovery and process-kill crash tests" },
    ],
    edges: [
      ["client", "wal"],
      ["wal", "mem"],
      ["mem", "sst"],
      ["sst", "compact"],
      ["compact", "sst"],
      ["wal", "raft"],
      ["raft", "recover"],
      ["wal", "recover"],
    ],
  },
  blastradius: {
    title: "blastradius architecture",
    nodes: [
      { id: "diff", label: "git change", x: 0.12, y: 0.5, detail: "git diff impact analysis" },
      { id: "parse", label: "tree-sitter", x: 0.34, y: 0.28, detail: "TypeScript, JavaScript, Go, and Python" },
      { id: "graph", label: "dep graph", x: 0.34, y: 0.7, detail: "maps dependencies" },
      { id: "cycles", label: "Tarjan", x: 0.58, y: 0.28, detail: "Tarjan cycle detection" },
      { id: "impact", label: "impact", x: 0.58, y: 0.7, detail: "modules and tests affected by a git change" },
      { id: "cli", label: "CLI", x: 0.82, y: 0.22, detail: "Tree-sitter CLI" },
      { id: "action", label: "Action", x: 0.82, y: 0.5, detail: "GitHub Action and CI gates" },
      { id: "html", label: "HTML graph", x: 0.82, y: 0.78, detail: "self-contained interactive HTML graph" },
    ],
    edges: [
      ["diff", "parse"],
      ["parse", "graph"],
      ["graph", "cycles"],
      ["graph", "impact"],
      ["diff", "impact"],
      ["cycles", "cli"],
      ["impact", "action"],
      ["impact", "html"],
    ],
  },
  wiretap: {
    title: "wiretap architecture",
    nodes: [
      { id: "client", label: "client", x: 0.12, y: 0.5, detail: "HTTP and gRPC" },
      { id: "proxy", label: "proxy", x: 0.34, y: 0.5, detail: "local reverse proxy" },
      { id: "capture", label: "capture", x: 0.56, y: 0.24, detail: "live traffic capture" },
      { id: "ring", label: "ring buffer", x: 0.56, y: 0.5, detail: "bounded ring buffer" },
      { id: "latency", label: "latency", x: 0.56, y: 0.76, detail: "per-route latency metrics and phase timings" },
      { id: "replay", label: "replay", x: 0.82, y: 0.28, detail: "request replay" },
      { id: "fault", label: "faults", x: 0.82, y: 0.52, detail: "fault injection" },
      { id: "export", label: "export", x: 0.82, y: 0.76, detail: "WebSocket streaming, HAR and SQLite export" },
    ],
    edges: [
      ["client", "proxy"],
      ["proxy", "capture"],
      ["capture", "ring"],
      ["ring", "latency"],
      ["ring", "replay"],
      ["proxy", "fault"],
      ["capture", "export"],
    ],
  },
  "orbital-queue": {
    title: "orbital-queue architecture",
    nodes: [
      { id: "enqueue", label: "enqueue", x: 0.12, y: 0.5, detail: "idempotent enqueuing" },
      { id: "store", label: "store", x: 0.34, y: 0.5, detail: "SQLite or PostgreSQL" },
      { id: "lease", label: "leases", x: 0.56, y: 0.24, detail: "worker leases" },
      { id: "retry", label: "retries", x: 0.56, y: 0.5, detail: "retries and explicit job state machine" },
      { id: "dead", label: "dead letter", x: 0.56, y: 0.76, detail: "dead-letter handling" },
      { id: "flow", label: "workflows", x: 0.82, y: 0.24, detail: "workflows" },
      { id: "cron", label: "cron", x: 0.82, y: 0.5, detail: "cron" },
      { id: "inspect", label: "inspector", x: 0.82, y: 0.76, detail: "live inspector and worker-kill chaos test" },
    ],
    edges: [
      ["enqueue", "store"],
      ["store", "lease"],
      ["lease", "retry"],
      ["retry", "dead"],
      ["store", "flow"],
      ["store", "cron"],
      ["lease", "inspect"],
    ],
  },
  logmesh: {
    title: "logmesh architecture",
    nodes: [
      { id: "file", label: "local file", x: 0.14, y: 0.5, detail: "large files stay in the browser" },
      { id: "worker", label: "worker", x: 0.38, y: 0.28, detail: "Web Workers and chunked indexing" },
      { id: "arrays", label: "typed arrays", x: 0.38, y: 0.72, detail: "chunked indexing into typed arrays" },
      { id: "search", label: "search", x: 0.64, y: 0.28, detail: "regex and field search, cancellable off-thread search" },
      { id: "rows", label: "virtual rows", x: 0.64, y: 0.72, detail: "virtual scrolling" },
      { id: "map", label: "minimap", x: 0.86, y: 0.5, detail: "severity minimap" },
    ],
    edges: [
      ["file", "worker"],
      ["worker", "arrays"],
      ["arrays", "search"],
      ["arrays", "rows"],
      ["search", "rows"],
      ["rows", "map"],
    ],
  },
};

export function diagramFor(name) {
  return DIAGRAMS[name] || null;
}

export function renderDiagram(root, name, options = {}) {
  const diagram = diagramFor(name);
  root.replaceChildren();
  if (!diagram) return null;
  const reduced = !!options.reduced;
  const compact = !!options.compact;
  const width = compact ? 360 : 1000;
  const height = compact ? 560 : 620;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", diagram.title);
  const detail = document.createElement("p");
  detail.className = "zoom-detail";
  detail.textContent = "Select a component to read what the project already documents.";

  const edgeLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  const nodeLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  svg.append(edgeLayer, nodeLayer);

  const positions = new Map();
  diagram.nodes.forEach((node, index) => {
    const x = compact ? (index % 2 === 0 ? 92 : 268) : node.x * 1000;
    const y = compact ? 46 + Math.floor(index / 2) * 118 : 70 + node.y * 480;
    positions.set(node.id, { x, y });
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("class", "zoom-node");
    group.setAttribute("tabindex", "0");
    group.setAttribute("data-node", node.id);
    group.style.setProperty("--i", String(index));
    if (!reduced) group.classList.add("is-unfolding");
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    const boxW = compact ? 148 : 156;
    const boxH = compact ? 48 : 56;
    rect.setAttribute("x", String(x - boxW / 2));
    rect.setAttribute("y", String(y - boxH / 2));
    rect.setAttribute("width", String(boxW));
    rect.setAttribute("height", String(boxH));
    rect.setAttribute("rx", "4");
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", String(x));
    text.setAttribute("y", String(y + 5));
    text.setAttribute("text-anchor", "middle");
    text.textContent = node.label;
    group.append(rect, text);
    const show = () => {
      detail.textContent = `${node.label}: ${node.detail}`;
      nodeLayer.querySelectorAll(".zoom-node").forEach((item) => item.classList.toggle("is-active", item === group));
      edgeLayer.querySelectorAll("path").forEach((path) => {
        const on = path.dataset.from === node.id || path.dataset.to === node.id;
        path.classList.toggle("is-active", on);
      });
    };
    group.addEventListener("click", show);
    group.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        show();
      }
    });
    nodeLayer.append(group);
  });

  diagram.edges.forEach(([from, to], index) => {
    const a = positions.get(from);
    const b = positions.get(to);
    if (!a || !b) return;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const mx = (a.x + b.x) / 2;
    path.setAttribute("d", `M${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`);
    path.dataset.from = from;
    path.dataset.to = to;
    path.style.setProperty("--i", String(index));
    if (!reduced) path.classList.add("is-unfolding");
    edgeLayer.append(path);
  });

  const title = document.createElement("p");
  title.className = "zoom-title";
  title.textContent = diagram.title;
  root.classList.toggle("is-compact", compact);
  root.append(title, svg, detail);
  return diagram;
}
