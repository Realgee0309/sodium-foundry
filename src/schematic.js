function rot(point, ax, ay) {
  let [x, y, z] = point;
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const y1 = y * cx - z1 * sx;
  const z2 = y * sx + z1 * cx;
  return [x1, y1, z2];
}

function project(point, w, h, scale) {
  const [x, y, z] = point;
  const p = 3.4 / (3.4 + z);
  return [w * 0.5 + x * scale * p, h * 0.52 + y * scale * p, p];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function ease(t) {
  return t * t * (3 - 2 * t);
}

const MODULES = ["app", "api", "graph", "cycles", "cli", "action", "worker", "html", "git", "test", "ui", "config"];

function lattice() {
  const pts = [];
  const edges = [];
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    pts.push([Math.cos(a) * 1.28, Math.sin(a) * 1.02, Math.sin(a * 2) * 0.1]);
  }
  for (let i = 0; i < 5; i += 1) {
    edges.push([i, (i + 1) % 5]);
    edges.push([i, (i + 2) % 5]);
  }
  return { pts, edges, label: "lattice frame", wave: "steps", names: ["n1", "n2", "n3", "n4", "n5"] };
}

function nodeGraph() {
  const pts = [
    [0, 0.05, 0],
    [-0.85, 0.42, 0.2],
    [-0.55, -0.55, -0.35],
    [0.15, 0.78, -0.25],
    [0.82, 0.38, 0.28],
    [0.7, -0.48, -0.15],
    [-0.15, -0.82, 0.32],
    [-0.95, -0.05, -0.4],
    [0.35, 0.15, 0.72],
    [-0.28, 0.22, -0.78],
    [0.95, -0.05, 0.05],
    [-0.42, 0.62, 0.48],
  ];
  const edges = [
    [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 8], [0, 9],
    [1, 3], [1, 7], [1, 11], [2, 6], [2, 7], [3, 11], [3, 9],
    [4, 5], [4, 8], [4, 10], [5, 6], [5, 10], [6, 8], [7, 9], [8, 10], [9, 11],
  ];
  const deps = [
    [1, 0], [2, 0], [3, 1], [4, 0], [5, 4], [6, 2], [7, 1], [8, 4], [9, 3], [10, 5], [11, 3], [6, 8], [10, 8],
  ];
  return { pts, edges, deps, label: "node graph", wave: "pulses", names: MODULES };
}

function pipeline() {
  const pts = [];
  const edges = [];
  const lanes = 4;
  const steps = 6;
  for (let lane = 0; lane < lanes; lane += 1) {
    const y = (lane - 1.5) * 0.38;
    const z = (lane % 2 === 0 ? -1 : 1) * 0.28;
    for (let step = 0; step < steps; step += 1) {
      const x = (step / (steps - 1) - 0.5) * 1.9;
      pts.push([x, y, z + Math.sin(step * 0.8 + lane) * 0.08]);
      const i = lane * steps + step;
      if (step > 0) edges.push([i - 1, i]);
      if (lane > 0 && step % 2 === 0) edges.push([i - steps, i]);
    }
  }
  return { pts, edges, label: "packet pipeline", wave: "packets", lanes, steps };
}

function orbital() {
  const pts = [];
  const edges = [];
  const rings = [
    { r: 0.38, n: 8, y: 0.08 },
    { r: 0.72, n: 12, y: -0.04 },
    { r: 1.05, n: 16, y: 0.02 },
  ];
  const starts = [];
  rings.forEach((ring) => {
    starts.push(pts.length);
    for (let i = 0; i < ring.n; i += 1) {
      const a = (i / ring.n) * Math.PI * 2;
      pts.push([Math.cos(a) * ring.r, ring.y, Math.sin(a) * ring.r]);
    }
    const start = starts[starts.length - 1];
    for (let i = 0; i < ring.n; i += 1) edges.push([start + i, start + ((i + 1) % ring.n)]);
  });
  for (let i = 0; i < 8; i += 1) {
    edges.push([starts[0] + i, starts[1] + i]);
    edges.push([starts[1] + i, starts[2] + i * 2]);
  }
  edges.push([starts[1] + 3, starts[2] + 9], [starts[0] + 2, starts[2] + 4]);
  return { pts, edges, label: "orbital rings", wave: "orbit", rings: starts, workers: [starts[2], starts[2] + 4, starts[2] + 8, starts[2] + 12] };
}

function waveMesh() {
  const pts = [];
  const edges = [];
  const cols = 7;
  const rows = 6;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = (col / (cols - 1) - 0.5) * 1.9;
      const z = (row / (rows - 1) - 0.5) * 1.5;
      const y = Math.sin(col * 0.7) * 0.18 + Math.cos(row * 0.9) * 0.16;
      pts.push([x, y, z]);
      const i = row * cols + col;
      if (col > 0) edges.push([i - 1, i]);
      if (row > 0) edges.push([i - cols, i]);
    }
  }
  const errors = [];
  for (let row = 3; row < 6; row += 1) {
    for (let col = 4; col < 7; col += 1) errors.push(row * cols + col);
  }
  return { pts, edges, label: "signal mesh", wave: "topo", cols, rows, errors };
}

const BUILDERS = [lattice, nodeGraph, pipeline, orbital, waveMesh];
const SHAPES = BUILDERS.map((build) => build());
const POINT_COUNT = Math.max(...SHAPES.map((shape) => shape.pts.length));

function padShape(shape) {
  const pts = shape.pts.map((point) => point.slice());
  let cursor = 0;
  while (pts.length < POINT_COUNT) {
    if (!shape.edges.length) {
      pts.push([0, 0, 0]);
      continue;
    }
    const [a, b] = shape.edges[cursor % shape.edges.length];
    const t = 0.28 + ((cursor * 0.19) % 0.5);
    const pa = shape.pts[a];
    const pb = shape.pts[b];
    pts.push([lerp(pa[0], pb[0], t), lerp(pa[1], pb[1], t), lerp(pa[2], pb[2], t)]);
    cursor += 1;
  }
  return { ...shape, pts, nodes: shape.pts.length, edgeCount: shape.edges.length };
}

const PADDED = SHAPES.map(padShape);

function animatePoints(shape, slot, now, reduced) {
  const pts = shape.pts.map((point) => point.slice());
  if (reduced) return pts;
  const t = now / 1000;
  if (slot === 0) {
    for (let i = 0; i < shape.nodes; i += 1) pts[i][1] += Math.sin(t * 1.3 + i) * 0.03;
  } else if (slot === 1) {
    for (let i = 0; i < shape.nodes; i += 1) {
      pts[i][1] += Math.sin(t * 1.6 + i) * 0.035;
      pts[i][0] += Math.cos(t * 1.1 + i * 0.7) * 0.02;
    }
  } else if (slot === 3) {
    const speeds = [0.55, -0.32, 0.18];
    (shape.rings || []).forEach((start, ring) => {
      const count = ring === 0 ? 8 : ring === 1 ? 12 : 16;
      const angle = t * speeds[ring];
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      for (let i = 0; i < count; i += 1) {
        const p = pts[start + i];
        const x = p[0] * ca + p[2] * sa;
        const z = -p[0] * sa + p[2] * ca;
        p[0] = x;
        p[2] = z;
      }
    });
  } else if (slot === 4) {
    const cols = shape.cols || 7;
    for (let i = 0; i < shape.nodes; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      pts[i][1] = Math.sin(col * 0.7 + t * 1.4) * 0.22 + Math.cos(row * 0.9 - t * 1.1) * 0.18;
    }
  }
  return pts;
}

function waveSample(kind, now, activity, pointerX) {
  const t = now / 1000;
  if (kind === "steps") {
    const step = Math.floor(t * 3) % 4;
    return 0.32 + step * 0.12 + Math.sin(t * 8) * 0.03;
  }
  if (kind === "pulses") {
    const beat = Math.pow(Math.max(0, Math.sin(t * 3.2)), 8);
    return 0.42 + beat * 0.38 + (pointerX - 0.5) * 0.08;
  }
  if (kind === "packets") {
    const phase = (t * 1.8) % 1;
    return 0.28 + (phase < 0.18 ? 0.5 : 0.08) + Math.sin(t * 14) * 0.04;
  }
  if (kind === "orbit") {
    return 0.5 + Math.sin(t * 2.2) * 0.22 + Math.sin(t * 4.4) * 0.08;
  }
  return 0.5 + Math.sin(t * 1.7) * 0.16 * (0.5 + activity) + Math.sin(t * 3.3) * 0.1 + Math.cos(t * 0.7) * 0.06;
}

function dependentsOf(shape, source) {
  const incoming = new Map();
  (shape.deps || []).forEach(([from, to]) => {
    if (!incoming.has(to)) incoming.set(to, []);
    incoming.get(to).push(from);
  });
  const seen = new Set([source]);
  const order = [source];
  for (let i = 0; i < order.length; i += 1) {
    (incoming.get(order[i]) || []).forEach((next) => {
      if (seen.has(next)) return;
      seen.add(next);
      order.push(next);
    });
  }
  return order;
}

export function createSchematic(canvas, wave, options) {
  const ctx = canvas.getContext("2d");
  const waveCtx = wave.getContext("2d");
  const state = {
    slot: 0,
    from: 0,
    grow: 1,
    morph: 1,
    spin: 0.4,
    pointer: { x: 0.5, y: 0.5 },
    activity: 0.2,
    samples: Array.from({ length: 64 }, () => 0.5),
    shown: PADDED[0].pts.map((point) => point.slice()),
    projected: [],
    hitCount: 0,
    dpr: 1,
    focus: 0,
    now: 0,
    cluster: { dead: new Set(), leader: 0, electUntil: 0 },
    blast: { source: -1, order: [], started: 0 },
    wire: { hop: -1, mode: "flow", latencyMs: 0, drop: false },
    queue: { crashed: -1, job: 0, movedAt: 0 },
    mesh: { filter: false },
  };

  function resize(target) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = target.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (target.width !== w || target.height !== h) {
      target.width = w;
      target.height = h;
    }
    return { w, h, dpr, cssW: rect.width, cssH: rect.height };
  }

  function setSlot(slot, immediate = false) {
    const next = ((slot % PADDED.length) + PADDED.length) % PADDED.length;
    if (next === state.slot && state.morph >= 1) return;
    state.from = state.slot;
    state.slot = next;
    state.focus = next === 3 ? PADDED[next].workers?.[0] ?? 0 : 0;
    state.note = "";
    if (options.reduced || immediate) {
      state.morph = 1;
      state.grow = 1;
      state.shown = PADDED[next].pts.map((point) => point.slice());
      return;
    }
    state.morph = 0;
  }

  function setPointer(x, y) {
    state.pointer.x = x;
    state.pointer.y = y;
  }

  function bump(amount) {
    state.activity = Math.min(1, state.activity + amount);
  }

  function aliveLeader() {
    if (!state.cluster.dead.has(state.cluster.leader)) return state.cluster.leader;
    for (let i = 0; i < 5; i += 1) {
      if (!state.cluster.dead.has(i)) return i;
    }
    return -1;
  }

  function syncCluster(cluster) {
    const nextDead = new Set((cluster.dead || []).map((name) => Number(String(name).replace("n", "")) - 1));
    const nextLeader = Number(String(cluster.leader || "n1").replace("n", "")) - 1;
    const leaderChanged = nextLeader !== state.cluster.leader;
    state.cluster.dead = nextDead;
    if (leaderChanged && nextDead.size && !options.reduced) {
      state.cluster.leader = -1;
      state.cluster.electUntil = state.now + 900;
    } else {
      state.cluster.leader = nextLeader;
      state.cluster.electUntil = 0;
    }
  }

  function syncWire(wire) {
    state.wire.latencyMs = wire.latencyMs || 0;
    state.wire.drop = !!wire.drop;
    if (wire.drop) state.wire.mode = "drop";
    else if (wire.latencyMs) state.wire.mode = "delay";
    else state.wire.mode = "flow";
    if ((wire.drop || wire.latencyMs) && state.wire.hop < 0) state.wire.hop = 8;
    if (!wire.drop && !wire.latencyMs) state.wire.hop = -1;
  }

  function note(text) {
    state.note = text;
    return text;
  }

  function interact(index = state.focus) {
    const shape = PADDED[state.slot];
    const node = Math.max(0, Math.min(shape.nodes - 1, index));
    state.focus = node;
    if (state.slot === 0) {
      if (state.cluster.dead.has(node)) {
        state.cluster.dead.delete(node);
        state.cluster.electUntil = 0;
        return note(`restored n${node + 1}`);
      }
      if (state.cluster.dead.size >= 4) return note("one node stays up");
      const wasLeader = state.cluster.leader === node;
      state.cluster.dead.add(node);
      if (wasLeader) {
        state.cluster.electUntil = options.reduced ? 0 : state.now + 900;
        state.cluster.leader = aliveLeader();
        return note(options.reduced ? `n${node + 1} down · leader n${state.cluster.leader + 1}` : `n${node + 1} down · election`);
      }
      return note(`n${node + 1} down`);
    }
    if (state.slot === 1) {
      state.blast = { source: node, order: dependentsOf(shape, node), started: state.now };
      return note(`${shape.names[node]} impact · ${state.blast.order.length} modules`);
    }
    if (state.slot === 2) {
      if (state.wire.hop === node && state.wire.mode === "delay") {
        state.wire.mode = "drop";
        state.wire.drop = true;
        return note("packet drop at this hop");
      }
      if (state.wire.hop === node && state.wire.mode === "drop") {
        state.wire.mode = "flow";
        state.wire.drop = false;
        state.wire.latencyMs = 0;
        state.wire.hop = -1;
        return note("packet flow restored");
      }
      state.wire.hop = node;
      state.wire.mode = "delay";
      state.wire.latencyMs = Math.max(state.wire.latencyMs, 180);
      state.wire.drop = false;
      return note("delay injected at this hop");
    }
    if (state.slot === 3) {
      const workers = shape.workers || [];
      let worker = workers.includes(node) ? node : -1;
      if (worker < 0) {
        const origin = state.projected[node];
        let best = workers[state.queue.job % workers.length] ?? workers[0];
        let bestD = Infinity;
        workers.forEach((candidate) => {
          const point = state.projected[candidate];
          if (!origin || !point) return;
          const dist = Math.hypot(point[0] - origin[0], point[1] - origin[1]);
          if (dist < bestD) {
            bestD = dist;
            best = candidate;
          }
        });
        worker = best;
      }
      state.focus = worker;
      if (state.queue.crashed === worker) {
        state.queue.crashed = -1;
        return note("worker restored");
      }
      state.queue.crashed = worker;
      state.queue.job = (workers.indexOf(worker) + 1) % workers.length;
      state.queue.movedAt = state.now;
      return note("worker crashed · job reassigned");
    }
    state.mesh.filter = !state.mesh.filter;
    return note(state.mesh.filter ? "error cluster highlighted" : "mesh filter cleared");
  }

  function focusables() {
    const shape = PADDED[state.slot];
    if (state.slot === 0) return [0, 1, 2, 3, 4];
    if (state.slot === 3) return shape.workers || [];
    return Array.from({ length: shape.nodes }, (_, i) => i);
  }

  function focusStep(delta) {
    const nodes = focusables();
    const current = Math.max(0, nodes.indexOf(state.focus));
    state.focus = nodes[(current + delta + nodes.length) % nodes.length];
    return state.focus;
  }

  function hit(cssX, cssY) {
    const x = cssX * state.dpr;
    const y = cssY * state.dpr;
    let best = -1;
    let bestD = 34 * state.dpr;
    for (let i = 0; i < state.hitCount; i += 1) {
      const point = state.projected[i];
      if (!point) continue;
      const dist = Math.hypot(point[0] - x, point[1] - y);
      if (dist < bestD) {
        bestD = dist;
        best = i;
      }
    }
    return best;
  }

  function hint() {
    return [
      "click a node to knock it out, click again to restore",
      "click a module to spread its impact",
      "click a hop to delay, click again to drop",
      "click a worker to crash it and reassign the job",
      "click the mesh to highlight the error cluster",
    ][state.slot];
  }

  function drawEdges(edges, projected, colors, alpha, width) {
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = width;
    for (let i = 0; i < edges.length; i += 1) {
      const [a, b] = edges[i];
      const pa = projected[a];
      const pb = projected[b];
      if (!pa || !pb) continue;
      ctx.globalAlpha = alpha * (0.35 + ((pa[2] + pb[2]) / 2) * 0.5);
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function draw(now, colors) {
    state.now = now;
    const sized = resize(canvas);
    const { w, h } = sized;
    state.dpr = sized.dpr;
    ctx.clearRect(0, 0, w, h);
    const target = PADDED[state.slot];
    const source = PADDED[state.from];
    if (!options.reduced) {
      state.spin += 0.008;
      state.grow = Math.min(1, state.grow + 0.018);
      state.morph = Math.min(1, state.morph + 0.028);
      state.activity += (0.18 - state.activity) * 0.02;
    } else {
      state.grow = 1;
      state.morph = 1;
    }

    if (state.cluster.electUntil && now >= state.cluster.electUntil) {
      state.cluster.leader = aliveLeader();
      state.cluster.electUntil = 0;
      state.note = `leader n${state.cluster.leader + 1}`;
    }

    const morph = ease(state.morph);
    const fromPts = animatePoints(source, state.from, now, options.reduced);
    const toPts = animatePoints(target, state.slot, now, options.reduced);
    const local = fromPts.map((point, i) => [
      lerp(point[0], toPts[i][0], morph),
      lerp(point[1], toPts[i][1], morph),
      lerp(point[2], toPts[i][2], morph),
    ]);
    state.shown = local;

    const ax = (state.slot === 0 ? -0.18 : -0.42) + (state.pointer.y - 0.5) * (state.slot === 0 ? 0.12 : 0.35);
    const ay = (state.slot === 0 ? 0.22 : state.spin) + (state.pointer.x - 0.5) * (state.slot === 0 ? 0.16 : 0.45);
    const scale = Math.min(w, h) * (state.slot === 0 ? 0.32 : 0.42);
    const projected = local.map((pt) => {
      const pulled = [
        pt[0] + (state.pointer.x - 0.5) * 0.18,
        pt[1] + (state.pointer.y - 0.5) * 0.12,
        pt[2],
      ];
      return project(rot(pulled, ax, ay), w, h, scale);
    });
    state.projected = projected;
    state.hitCount = state.morph > 0.92 ? target.nodes : 0;

    const sketch = !!options.sketch?.();
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = Math.max(1, w / 420);
    ctx.fillStyle = colors.accent;
    if (sketch) {
      ctx.save();
      ctx.strokeStyle = colors.accent;
      ctx.globalAlpha = 0.18;
      for (let hx = 8; hx < w; hx += 14) {
        ctx.beginPath();
        ctx.moveTo(hx, h);
        ctx.lineTo(hx + h * 0.35, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    const width = Math.max(1, w / 420);
    const reveal = state.grow;
    if (state.morph < 1) {
      drawEdges(source.edges, projected, colors, (1 - morph) * reveal, width);
      drawEdges(target.edges, projected, colors, morph * reveal, width);
    } else {
      drawEdges(target.edges, projected, colors, reveal, width);
    }

    if (state.slot === 1 && state.blast.source >= 0 && state.morph > 0.7) {
      const age = options.reduced ? 99 : (now - state.blast.started) / 180;
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = width * 1.8;
      (target.deps || []).forEach(([from, to]) => {
        const fi = state.blast.order.indexOf(from);
        const ti = state.blast.order.indexOf(to);
        if (fi < 0 && ti < 0) return;
        if (Math.max(fi, ti) > age) return;
        const pa = projected[from];
        const pb = projected[to];
        if (!pa || !pb) return;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }

    if (!options.reduced && (state.slot === 2 || (state.from === 2 && state.morph < 1))) {
      const flow = state.slot === 2 ? target : source;
      const slow = state.wire.mode === "delay" ? 1600 : 700;
      const travel = (now / slow) % 1;
      ctx.fillStyle = colors.accent;
      flow.edges.forEach((edge, i) => {
        if (i % 2) return;
        if (state.slot === 2 && state.wire.mode === "drop" && (edge[0] === state.wire.hop || edge[1] === state.wire.hop)) return;
        const pa = projected[edge[0]];
        const pb = projected[edge[1]];
        if (!pa || !pb) return;
        const t = (travel + i * 0.07) % 1;
        ctx.globalAlpha = 0.85 * (state.slot === 2 ? morph : 1 - morph);
        ctx.beginPath();
        ctx.arc(lerp(pa[0], pb[0], t), lerp(pa[1], pb[1], t), 2.1 * (w / 280), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    const nodeLimit = Math.round(lerp(source.nodes, target.nodes, morph));
    const clusterLabels = [];
    for (let i = 0; i < nodeLimit; i += 1) {
      if (i / Math.max(1, nodeLimit) > reveal) break;
      const point = projected[i];
      if (!point) continue;
      const dead = state.slot === 0 && state.morph > 0.8 && state.cluster.dead.has(i);
      const error = state.slot === 4 && (target.errors || []).includes(i);
      const dim = state.slot === 4 && state.mesh.filter && !error;
      const hot = (state.slot === 1 && state.blast.order.includes(i)) || (state.slot === 0 && state.cluster.leader === i && !dead);
      ctx.globalAlpha = dim ? 0.35 : dead ? 0.9 : 1;
      ctx.fillStyle = dead ? colors.accent : colors.accent;
      ctx.beginPath();
      ctx.arc(point[0], point[1], (hot || error ? 3.2 : 2.2) * point[2] * (w / 280), 0, Math.PI * 2);
      ctx.fill();
      if ((state.slot === 0 && i < 5) || i === state.focus) {
        ctx.strokeStyle = colors.accent;
        ctx.globalAlpha = dead ? 0.95 : i === state.focus || hot ? 0.95 : 0.7;
        const ringScale = Math.min(1, Math.min(w, h) / 220);
        const ring = (hot ? 10 : dead ? 9 : i === state.focus ? 8 : 6) * ringScale;
        ctx.lineWidth = dead ? Math.max(1.6, width * 1.4) : width;
        ctx.beginPath();
        ctx.arc(point[0], point[1], ring, 0, Math.PI * 2);
        ctx.stroke();
        if (hot && !dead) {
          ctx.beginPath();
          ctx.arc(point[0], point[1], ring + 3.5 * ringScale, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (dead) {
          const r = Math.max(8, 11 * ringScale);
          ctx.lineWidth = Math.max(2.2, width * 2.2);
          ctx.beginPath();
          ctx.moveTo(point[0] - r, point[1] - r);
          ctx.lineTo(point[0] + r, point[1] + r);
          ctx.moveTo(point[0] + r, point[1] - r);
          ctx.lineTo(point[0] - r, point[1] + r);
          ctx.stroke();
          ctx.lineWidth = width;
        }
      }
      if (state.slot === 0 && i < 5) {
        ctx.globalAlpha = 0.96;
        ctx.fillStyle = colors.accent;
        const fontSize = Math.max(10, Math.min(14, Math.min(w, h) / 16));
        ctx.font = `${dead ? "600 " : ""}${fontSize}px sans-serif`;
        const electing = state.cluster.electUntil && now < state.cluster.electUntil;
        const tag = dead ? "down" : !electing && state.cluster.leader === i ? "lead" : "";
        const label = `n${i + 1}${tag ? ` ${tag}` : ""}`;
        const tw = ctx.measureText(label).width;
        const dx = point[0] - w * 0.5;
        const dy = point[1] - h * 0.52;
        const len = Math.hypot(dx, dy) || 1;
        const reach = Math.max(18, Math.min(30, Math.min(w, h) * 0.13));
        let lx = point[0] + (dx / len) * reach - (dx < 0 ? tw : 0);
        let ly = point[1] + (dy / len) * (reach * 0.78) + (dy < 0 ? -6 : 14);
        clusterLabels.push({ label, lx, ly, tw, fontSize, dead });
      }
      if (state.slot === 1 && state.morph > 0.85 && target.names?.[i] && (i === state.focus || state.blast.order.includes(i) || i < 4)) {
        ctx.globalAlpha = state.blast.order.includes(i) || i === state.focus ? 0.95 : 0.55;
        ctx.fillStyle = colors.accent;
        ctx.font = `${Math.max(9, w / 56)}px sans-serif`;
        ctx.fillText(target.names[i], point[0] + 8, point[1] - 8);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.accent;
    }

    clusterLabels.forEach((item, index) => {
      for (let pass = 0; pass < 4; pass += 1) {
        clusterLabels.forEach((other, otherIndex) => {
          if (otherIndex === index) return;
          const overlapX = item.lx < other.lx + other.tw + 4 && item.lx + item.tw + 4 > other.lx;
          const overlapY = Math.abs(item.ly - other.ly) < item.fontSize + 2;
          if (overlapX && overlapY) item.ly += item.ly <= other.ly ? -(item.fontSize + 3) : item.fontSize + 3;
        });
      }
      item.lx = Math.max(4, Math.min(w - item.tw - 4, item.lx));
      item.ly = Math.max(item.fontSize + 2, Math.min(h - 4, item.ly));
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = colors.accent;
      ctx.font = `${item.dead ? "600 " : ""}${item.fontSize}px sans-serif`;
      ctx.fillText(item.label, item.lx, item.ly);
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.accent;

    if (state.slot === 3 && state.morph > 0.7 && target.workers) {
      const worker = target.workers[state.queue.job % target.workers.length];
      const point = projected[worker];
      if (point) {
        ctx.strokeStyle = colors.accent;
        ctx.beginPath();
        ctx.arc(point[0], point[1], 7 * (w / 280), 0, Math.PI * 2);
        ctx.stroke();
      }
      if (state.queue.crashed >= 0) {
        const crashed = projected[state.queue.crashed];
        if (crashed) {
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.moveTo(crashed[0] - 6, crashed[1] - 6);
          ctx.lineTo(crashed[0] + 6, crashed[1] + 6);
          ctx.moveTo(crashed[0] + 6, crashed[1] - 6);
          ctx.lineTo(crashed[0] - 6, crashed[1] + 6);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }

    if (state.slot === 2 && state.wire.hop >= 0) {
      const point = projected[state.wire.hop];
      if (point) {
        ctx.strokeStyle = colors.accent;
        ctx.strokeRect(point[0] - 7, point[1] - 7, 14, 14);
      }
    }

    const waveSize = resize(wave);
    waveCtx.clearRect(0, 0, waveSize.w, waveSize.h);
    const kind = morph < 0.5 ? source.wave : target.wave;
    const next = waveSample(kind, now, state.activity, state.pointer.x);
    state.samples.push(Math.max(0.08, Math.min(0.92, next)));
    state.samples.shift();
    waveCtx.strokeStyle = colors.accent;
    waveCtx.lineWidth = Math.max(1, waveSize.w / 180);
    waveCtx.beginPath();
    state.samples.forEach((sample, i) => {
      const x = (i / (state.samples.length - 1)) * waveSize.w;
      const y = (1 - sample) * waveSize.h;
      if (i === 0) waveCtx.moveTo(x, y);
      else waveCtx.lineTo(x, y);
    });
    waveCtx.stroke();

    const edges = Math.round(lerp(source.edgeCount, target.edgeCount, morph) * reveal);
    const nodes = Math.round(lerp(source.nodes, target.nodes, morph));
    return {
      label: morph < 0.5 ? source.label : target.label,
      grow: state.morph < 1 ? state.morph : state.grow,
      edges,
      nodes,
      spin: state.spin,
      morph: state.morph,
      note: state.note || "",
      hint: hint(),
    };
  }

  return {
    draw,
    setSlot,
    setSketch(on) {
      options.sketch = () => !!on;
    },
    setPointer,
    bump,
    hit,
    interact,
    focusStep,
    hint,
    syncCluster,
    syncWire,
    wireState() {
      return { hop: state.wire.hop, mode: state.wire.mode, latencyMs: state.wire.latencyMs, drop: state.wire.drop };
    },
    currentNote() {
      return state.note || "";
    },
    focusNode(index) {
      state.focus = index;
    },
    focus() {
      return state.focus;
    },
    note(text) {
      state.note = text;
    },
  };
}
