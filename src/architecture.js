const BOX = { w: 136, h: 42 };
const COMPACT_BOX = { w: 148, h: 40 };

const DIAGRAMS = {
  distkv: {
    title: "distkv architecture",
    nodes: [
      { id: "client", label: "kvctl / client", x: 108, y: 250, cx: 180, cy: 42, detail: "CLI and client send GET, PUT, DEL, SCAN, and CAS. The client follows leader redirects." },
      { id: "leader", label: "Raft leader", x: 318, y: 168, cx: 180, cy: 118, detail: "Writes go to the Raft leader. It replicates the log and commits once a quorum has the entry." },
      { id: "followers", label: "Raft followers", x: 318, y: 392, cx: 180, cy: 194, detail: "Followers replicate the leader log. A leader crash elects a new leader that holds every committed entry." },
      { id: "wal", label: "write-ahead log", x: 548, y: 78, cx: 180, cy: 270, detail: "Each write batch is one WAL record framed with a length and a CRC32C checksum." },
      { id: "mem", label: "memtable", x: 548, y: 214, cx: 180, cy: 346, detail: "Recent writes live in a concurrent skiplist memtable with lock-free readers." },
      { id: "bloom", label: "Bloom + index", x: 548, y: 430, cx: 180, cy: 422, detail: "Reads consult an in-memory Bloom filter and sparse block index before touching an SSTable." },
      { id: "sst", label: "SSTable levels", x: 812, y: 214, cx: 180, cy: 498, detail: "A full memtable flushes to level 0. Deeper levels are sorted runs of immutable SSTables." },
      { id: "compact", label: "compactor", x: 812, y: 430, cx: 180, cy: 574, detail: "Background compaction merges level 0 into level 1 and rewrites deeper levels." },
    ],
    edges: [
      { from: "client", to: "leader", label: "write / read", fromSide: "r", toSide: "l", lane: 214 },
      { from: "leader", to: "followers", label: "replicate", both: true, fromSide: "b", toSide: "t" },
      { from: "leader", to: "wal", label: "append", fromSide: "r", toSide: "l", lane: 430 },
      { from: "wal", to: "mem", label: "apply", fromSide: "b", toSide: "t" },
      { from: "mem", to: "sst", label: "flush", fromSide: "r", toSide: "l" },
      { from: "leader", to: "bloom", label: "read", fromSide: "b", toSide: "l", lane: 318, drop: 300 },
      { from: "bloom", to: "sst", label: "lookup", fromSide: "r", toSide: "b", lane: 680 },
      { from: "sst", to: "compact", label: "merge", fromSide: "b", toSide: "t" },
      { from: "compact", to: "sst", label: "rewrite", fromSide: "r", toSide: "r", lane: 930 },
    ],
    compactEdges: [
      { from: "client", to: "leader", label: "write", fromSide: "b", toSide: "t" },
      { from: "leader", to: "followers", label: "replicate", both: true, fromSide: "b", toSide: "t" },
      { from: "leader", to: "wal", label: "append", fromSide: "r", toSide: "r", lane: 292 },
      { from: "wal", to: "mem", label: "apply", fromSide: "b", toSide: "t" },
      { from: "mem", to: "sst", label: "flush", fromSide: "r", toSide: "r", lane: 292 },
      { from: "leader", to: "bloom", label: "read", points: [[106, 118], [52, 118], [52, 422], [106, 422]] },
      { from: "bloom", to: "sst", label: "lookup", points: [[254, 422], [300, 422], [300, 498], [254, 498]] },
      { from: "sst", to: "compact", label: "merge", fromSide: "b", toSide: "t" },
      { from: "compact", to: "sst", label: "rewrite", points: [[106, 574], [52, 574], [52, 498], [106, 498]] },
    ],
  },
  blastradius: {
    title: "blastradius architecture",
    nodes: [
      { id: "walk", label: "repo walker", x: 108, y: 230, cx: 180, cy: 42, detail: "Walks the repository and respects nested .gitignore files." },
      { id: "parse", label: "Tree-sitter", x: 318, y: 230, cx: 180, cy: 118, detail: "Parses TypeScript, JavaScript, Go, and Python in parallel and extracts imports and exports." },
      { id: "graph", label: "dep graph", x: 528, y: 230, cx: 180, cy: 194, detail: "Builds forward and reverse maps of resolved file dependencies." },
      { id: "cycles", label: "Tarjan SCC", x: 748, y: 110, cx: 180, cy: 270, detail: "Finds circular dependencies with Tarjan strongly connected components." },
      { id: "diff", label: "git diff", x: 748, y: 350, cx: 180, cy: 346, detail: "Resolves a git change, then reverse-BFS finds modules, entrypoints, and tests it can affect." },
      { id: "out", label: "reports", x: 968, y: 230, cx: 180, cy: 422, detail: "Writes terminal, JSON, Markdown, HTML, SVG, and Mermaid output." },
      { id: "action", label: "GitHub Action", x: 968, y: 430, cx: 180, cy: 498, detail: "The composite action posts or updates a blast-radius comment on a pull request." },
    ],
    edges: [
      { from: "walk", to: "parse", label: "files", fromSide: "r", toSide: "l" },
      { from: "parse", to: "graph", label: "edges", fromSide: "r", toSide: "l" },
      { from: "graph", to: "cycles", label: "cycles", fromSide: "r", toSide: "l", lane: 638 },
      { from: "graph", to: "diff", label: "impact", fromSide: "r", toSide: "l", lane: 638 },
      { from: "cycles", to: "out", label: "report", fromSide: "r", toSide: "l", lane: 858 },
      { from: "diff", to: "out", label: "report", fromSide: "r", toSide: "l", lane: 858 },
      { from: "out", to: "action", label: "comment", fromSide: "b", toSide: "t" },
    ],
    compactEdges: [
      { from: "walk", to: "parse", fromSide: "b", toSide: "t" },
      { from: "parse", to: "graph", fromSide: "b", toSide: "t" },
      { from: "graph", to: "cycles", label: "cycles", fromSide: "b", toSide: "t" },
      { from: "graph", to: "diff", label: "impact", fromSide: "r", toSide: "r", lane: 292 },
      { from: "cycles", to: "out", fromSide: "r", toSide: "r", lane: 292 },
      { from: "diff", to: "out", fromSide: "b", toSide: "t" },
      { from: "out", to: "action", label: "comment", fromSide: "b", toSide: "t" },
    ],
  },
  wiretap: {
    title: "wiretap architecture",
    nodes: [
      { id: "client", label: "client", x: 100, y: 150, cx: 180, cy: 42, detail: "The client sends HTTP, HTTP/2, or gRPC to wiretap instead of directly to the API." },
      { id: "proxy", label: "proxy :8080", x: 330, y: 150, cx: 180, cy: 118, detail: "The reverse proxy listens on --listen, default 127.0.0.1:8080, and forwards each request." },
      { id: "upstream", label: "upstream API", x: 590, y: 150, cx: 180, cy: 194, detail: "wiretap forwards the request to --target, such as :3000 or an h2c gRPC address." },
      { id: "fault", label: "fault rules", x: 330, y: 330, cx: 180, cy: 270, detail: "Added latency, jitter, and drops can be set with flags or changed live, optionally for one route." },
      { id: "ring", label: "capture ring", x: 590, y: 330, cx: 180, cy: 346, detail: "The last 5,000 requests are kept in a bounded capture. Slow dashboard clients drop events instead of stalling traffic." },
      { id: "dash", label: "dashboard", x: 860, y: 330, cx: 180, cy: 422, detail: "The dashboard listens on loopback, proxy port + 1, and streams captures over WebSocket." },
      { id: "replay", label: "replay", x: 860, y: 150, cx: 180, cy: 498, detail: "A captured request can be replayed as-is or after editing. Replays always go to the configured upstream." },
      { id: "export", label: "HAR / SQLite", x: 860, y: 490, cx: 180, cy: 574, detail: "Captures export to HAR or SQLite, and a request can be copied as curl." },
    ],
    edges: [
      { from: "client", to: "proxy", label: "request", fromSide: "r", toSide: "l" },
      { from: "proxy", to: "upstream", label: "forward", fromSide: "r", toSide: "l" },
      { from: "upstream", to: "proxy", label: "response", fromSide: "t", toSide: "t", lane: 78 },
      { from: "fault", to: "proxy", label: "delay / drop", fromSide: "t", toSide: "b" },
      { from: "proxy", to: "ring", label: "capture", points: [[398, 150], [470, 150], [470, 330], [522, 330]] },
      { from: "ring", to: "dash", label: "WebSocket", fromSide: "r", toSide: "l" },
      { from: "dash", to: "replay", label: "resend", fromSide: "t", toSide: "b" },
      { from: "replay", to: "upstream", label: "replay", fromSide: "l", toSide: "r" },
      { from: "ring", to: "export", label: "export", fromSide: "b", toSide: "l", lane: 590, drop: 490 },
    ],
    compactEdges: [
      { from: "client", to: "proxy", fromSide: "b", toSide: "t" },
      { from: "proxy", to: "upstream", label: "forward", fromSide: "b", toSide: "t" },
      { from: "upstream", to: "proxy", label: "response", points: [[106, 194], [48, 194], [48, 118], [106, 118]] },
      { from: "fault", to: "proxy", label: "faults", labelAt: [34, 148], points: [[106, 270], [48, 270], [48, 118], [106, 118]] },
      { from: "proxy", to: "ring", label: "capture", points: [[254, 118], [312, 118], [312, 346], [254, 346]] },
      { from: "ring", to: "dash", fromSide: "b", toSide: "t" },
      { from: "dash", to: "replay", label: "resend", fromSide: "b", toSide: "t" },
      { from: "replay", to: "upstream", label: "replay", labelAt: [40, 430], points: [[106, 498], [36, 498], [36, 194], [106, 194]] },
      { from: "ring", to: "export", label: "export", points: [[254, 346], [324, 346], [324, 574], [254, 574]] },
    ],
  },
  "orbital-queue": {
    title: "orbital-queue architecture",
    nodes: [
      { id: "producer", label: "producer", x: 108, y: 250, cx: 180, cy: 42, detail: "Enqueue is an atomic insert. An idempotency key creates at most one job per queue and key." },
      { id: "db", label: "SQLite / Postgres", x: 360, y: 250, cx: 180, cy: 130, detail: "Jobs live in SQLite or Postgres. There is no separate broker." },
      { id: "worker", label: "worker pool", x: 640, y: 110, cx: 180, cy: 218, detail: "Workers claim jobs with time-bounded leases and renew them with heartbeats." },
      { id: "reaper", label: "reaper + cron", x: 640, y: 390, cx: 180, cy: 306, detail: "The reaper reclaims expired leases, promotes schedules, and retention prunes old jobs." },
      { id: "dlq", label: "dead letter", x: 920, y: 110, cx: 180, cy: 394, detail: "A job that runs out of attempts, or fails permanently, moves to the dead-letter queue." },
      { id: "inspect", label: "inspector", x: 920, y: 390, cx: 180, cy: 482, detail: "The inspector reads the transition log and can replay dead-lettered jobs." },
    ],
    edges: [
      { from: "producer", to: "db", label: "enqueue", fromSide: "r", toSide: "l" },
      { from: "db", to: "worker", label: "claim lease", labelAt: [548, 96], points: [[428, 236], [534, 236], [534, 110], [572, 110]] },
      { from: "worker", to: "db", label: "ack / retry", labelAt: [456, 302], points: [[572, 124], [486, 124], [486, 250], [428, 250]] },
      { from: "reaper", to: "db", label: "reclaim", labelAt: [546, 348], points: [[572, 390], [500, 390], [500, 271], [400, 271]] },
      { from: "db", to: "dlq", label: "max attempts", points: [[360, 229], [360, 52], [920, 52], [920, 89]] },
      { from: "db", to: "inspect", label: "transitions", points: [[360, 271], [360, 470], [852, 470], [852, 390]] },
      { from: "inspect", to: "dlq", label: "replay", fromSide: "t", toSide: "b" },
    ],
    compactEdges: [
      { from: "producer", to: "db", fromSide: "b", toSide: "t" },
      { from: "db", to: "worker", label: "claim", fromSide: "b", toSide: "t" },
      { from: "worker", to: "db", label: "ack", fromSide: "l", toSide: "l", lane: 68 },
      { from: "reaper", to: "db", label: "reclaim", labelAt: [78, 300], fromSide: "l", toSide: "l", lane: 68 },
      { from: "db", to: "dlq", label: "dead", fromSide: "r", toSide: "r", lane: 292 },
      { from: "db", to: "inspect", label: "log", fromSide: "r", toSide: "r", lane: 318 },
      { from: "inspect", to: "dlq", label: "replay", fromSide: "l", toSide: "l", lane: 68 },
    ],
  },
  logmesh: {
    title: "logmesh architecture",
    nodes: [
      { id: "file", label: "local file", x: 108, y: 250, cx: 180, cy: 42, detail: "Dropped files are read in the browser. Nothing is uploaded." },
      { id: "chunk", label: "4 MB chunks", x: 318, y: 250, cx: 180, cy: 118, detail: "The file is read in 4 MB chunks." },
      { id: "worker", label: "index worker", x: 548, y: 120, cx: 180, cy: 194, detail: "A Web Worker scans byte offsets, levels, and timestamps into typed arrays." },
      { id: "search", label: "search worker", x: 548, y: 390, cx: 180, cy: 270, detail: "Text, regex, and field:value search run off the main thread. A new keystroke cancels the previous search." },
      { id: "rows", label: "virtual rows", x: 778, y: 120, cx: 180, cy: 346, detail: "Only the rows on screen are rendered. Those lines are decoded on demand." },
      { id: "map", label: "minimap", x: 988, y: 120, cx: 180, cy: 422, detail: "A canvas density strip shows error and warning clusters. Click or drag it to jump." },
      { id: "detail", label: "detail panel", x: 778, y: 390, cx: 180, cy: 498, detail: "A line opens in a detail panel with expandable fields, trace jump, and click-to-filter." },
    ],
    edges: [
      { from: "file", to: "chunk", label: "read", fromSide: "r", toSide: "l" },
      { from: "chunk", to: "worker", label: "index", fromSide: "r", toSide: "l", lane: 430 },
      { from: "chunk", to: "search", label: "scan", fromSide: "r", toSide: "l", lane: 430 },
      { from: "worker", to: "rows", label: "offsets", fromSide: "r", toSide: "l" },
      { from: "rows", to: "map", label: "density", fromSide: "r", toSide: "l" },
      { from: "search", to: "rows", label: "hits", fromSide: "t", toSide: "b", lane: 663 },
      { from: "rows", to: "detail", label: "open line", fromSide: "b", toSide: "t" },
    ],
    compactEdges: [
      { from: "file", to: "chunk", fromSide: "b", toSide: "t" },
      { from: "chunk", to: "worker", label: "index", fromSide: "b", toSide: "t" },
      { from: "chunk", to: "search", label: "scan", fromSide: "r", toSide: "r", lane: 292 },
      { from: "worker", to: "rows", fromSide: "b", toSide: "t" },
      { from: "rows", to: "map", fromSide: "b", toSide: "t" },
      { from: "search", to: "rows", label: "hits", fromSide: "l", toSide: "l", lane: 68 },
      { from: "rows", to: "detail", label: "open", fromSide: "r", toSide: "r", lane: 292 },
    ],
  },
};

export function diagramFor(name) {
  return DIAGRAMS[name] || null;
}

function anchor(node, side, box) {
  if (side === "l") return { x: node.x - box.w / 2, y: node.y };
  if (side === "r") return { x: node.x + box.w / 2, y: node.y };
  if (side === "t") return { x: node.x, y: node.y - box.h / 2 };
  return { x: node.x, y: node.y + box.h / 2 };
}

function route(from, to, edge, box) {
  if (edge.points) return edge.points.map((point) => ({ x: point[0], y: point[1] }));
  const start = anchor(from, edge.fromSide || "r", box);
  const end = anchor(to, edge.toSide || "l", box);
  const points = [start];
  if (edge.lane != null && (edge.fromSide === "l" || edge.fromSide === "r") && (edge.toSide === "l" || edge.toSide === "r")) {
    points.push({ x: edge.lane, y: start.y }, { x: edge.lane, y: end.y });
  } else if (edge.lane != null && edge.drop != null) {
    points.push({ x: edge.lane, y: start.y }, { x: edge.lane, y: edge.drop }, { x: end.x, y: edge.drop });
  } else if (edge.lane != null) {
    points.push({ x: edge.lane, y: start.y }, { x: edge.lane, y: end.y });
  } else if (Math.abs(start.x - end.x) > 1 && Math.abs(start.y - end.y) > 1) {
    if (edge.fromSide === "b" || edge.fromSide === "t") points.push({ x: start.x, y: (start.y + end.y) / 2 }, { x: end.x, y: (start.y + end.y) / 2 });
    else points.push({ x: (start.x + end.x) / 2, y: start.y }, { x: (start.x + end.x) / 2, y: end.y });
  }
  points.push(end);
  return points;
}

function pathD(points) {
  return points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
}

function longestMid(points) {
  let best = 0;
  let mid = points[0];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len > best) {
      best = len;
      mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, vertical: Math.abs(b.x - a.x) < 1 };
    }
  }
  return mid;
}

function place(diagram, compact) {
  return diagram.nodes.map((node) => ({
    ...node,
    x: compact ? node.cx : node.x,
    y: compact ? node.cy : node.y,
  }));
}

export function renderDiagram(root, name, options = {}) {
  const diagram = diagramFor(name);
  root.replaceChildren();
  root.classList.toggle("is-compact", !!options.compact);
  if (!diagram) return null;
  const compact = !!options.compact;
  const reduced = !!options.reduced;
  const box = compact ? COMPACT_BOX : BOX;
  const nodes = place(diagram, compact);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const edges = compact ? diagram.compactEdges : diagram.edges;
  const width = compact ? 372 : 1080;
  const height = compact ? Math.max(...nodes.map((node) => node.y)) + 48 : 540;

  const layout = document.createElement("div");
  layout.className = "zoom-layout";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", diagram.title);

  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  defs.innerHTML = `<marker id="zoom-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" /></marker>`;
  svg.append(defs);

  const edgeLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  const nodeLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  svg.append(edgeLayer, nodeLayer);

  const detail = document.createElement("aside");
  detail.className = "zoom-detail";
  detail.innerHTML = `<p class="zoom-kicker">component</p><h2>Choose a box</h2><p>This diagram follows the project README. Select a component to read what it does and where it connects.</p>`;

  edges.forEach((edge, index) => {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b) return;
    const points = route(a, b, edge, box);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathD(points));
    path.setAttribute("marker-end", "url(#zoom-arrow)");
    if (edge.both) path.setAttribute("marker-start", "url(#zoom-arrow)");
    path.dataset.from = edge.from;
    path.dataset.to = edge.to;
    path.style.setProperty("--i", String(index));
    if (!reduced) path.classList.add("is-flow");
    edgeLayer.append(path);
    if (edge.label) {
      const mid = edge.labelAt ? { x: edge.labelAt[0], y: edge.labelAt[1], vertical: false } : longestMid(points);
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("class", "zoom-edge-label");
      const leftish = mid.x < (compact ? 90 : 200);
      if (compact && mid.vertical) {
        label.setAttribute("x", String(leftish ? mid.x + 6 : mid.x - 6));
        label.setAttribute("text-anchor", leftish ? "start" : "end");
      } else {
        label.setAttribute("x", String(mid.x + (mid.vertical ? (leftish ? -8 : 8) : 0)));
        label.setAttribute("text-anchor", mid.vertical ? (leftish ? "end" : "start") : "middle");
      }
      label.setAttribute("y", String(mid.y + (mid.vertical ? 3 : -8)));
      label.textContent = edge.label;
      edgeLayer.append(label);
    }
  });

  nodes.forEach((node, index) => {
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("class", "zoom-node");
    group.setAttribute("tabindex", "0");
    group.setAttribute("role", "button");
    group.setAttribute("data-node", node.id);
    group.style.setProperty("--i", String(index));
    if (!reduced) group.classList.add("is-unfolding");
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", String(node.x - box.w / 2));
    rect.setAttribute("y", String(node.y - box.h / 2));
    rect.setAttribute("width", String(box.w));
    rect.setAttribute("height", String(box.h));
    rect.setAttribute("rx", "2");
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", String(node.x));
    text.setAttribute("y", String(node.y + 4));
    text.setAttribute("text-anchor", "middle");
    text.textContent = node.label;
    group.append(rect, text);
    const show = () => {
      const links = edges
        .filter((edge) => edge.from === node.id || edge.to === node.id)
        .map((edge) => {
          const other = edge.from === node.id ? edge.to : edge.from;
          const otherNode = byId.get(other);
          const dir = edge.from === node.id ? "to" : "from";
          return `${dir} ${otherNode?.label || other}${edge.label ? ` · ${edge.label}` : ""}`;
        });
      detail.innerHTML = `<p class="zoom-kicker">component</p><h2>${node.label}</h2><p>${node.detail}</p><ul>${links.map((item) => `<li>${item}</li>`).join("")}</ul>`;
      nodeLayer.querySelectorAll(".zoom-node").forEach((item) => item.classList.toggle("is-active", item === group));
      edgeLayer.querySelectorAll("path").forEach((path) => {
        path.classList.toggle("is-active", path.dataset.from === node.id || path.dataset.to === node.id);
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

  layout.append(svg, detail);
  root.append(layout);
  const first = nodeLayer.querySelector(".zoom-node");
  first?.dispatchEvent(new Event("click"));
  return diagram;
}
