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

function lattice() {
  const pts = [];
  const edges = [];
  const n = 3;
  for (let z = 0; z < n; z += 1) {
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        pts.push([(x - 1) * 0.72, (y - 1) * 0.72, (z - 1) * 0.72]);
      }
    }
  }
  const idx = (x, y, z) => z * 9 + y * 3 + x;
  for (let z = 0; z < n; z += 1) {
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        if (x < n - 1) edges.push([idx(x, y, z), idx(x + 1, y, z)]);
        if (y < n - 1) edges.push([idx(x, y, z), idx(x, y + 1, z)]);
        if (z < n - 1) edges.push([idx(x, y, z), idx(x, y, z + 1)]);
      }
    }
  }
  return { pts, edges, label: "lattice frame", wave: "steps" };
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
  return { pts, edges, label: "node graph", wave: "pulses" };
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
  return { pts, edges, label: "packet pipeline", wave: "packets" };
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
  return { pts, edges, label: "orbital states", wave: "orbit", rings: starts };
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
  return { pts, edges, label: "signal mesh", wave: "topo", cols, rows };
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
  if (slot === 1) {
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

  function setSlot(slot) {
    const next = ((slot % PADDED.length) + PADDED.length) % PADDED.length;
    if (next === state.slot && state.morph >= 1) return;
    state.from = state.slot;
    state.slot = next;
    if (options.reduced) {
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
    const { w, h } = resize(canvas);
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

    const morph = ease(state.morph);
    const fromPts = animatePoints(source, state.from, now, options.reduced);
    const toPts = animatePoints(target, state.slot, now, options.reduced);
    const local = fromPts.map((point, i) => [
      lerp(point[0], toPts[i][0], morph),
      lerp(point[1], toPts[i][1], morph),
      lerp(point[2], toPts[i][2], morph),
    ]);
    state.shown = local;

    const ax = -0.42 + (state.pointer.y - 0.5) * 0.35;
    const ay = state.spin + (state.pointer.x - 0.5) * 0.45;
    const scale = Math.min(w, h) * 0.28;
    const projected = local.map((pt) => {
      const pulled = [
        pt[0] + (state.pointer.x - 0.5) * 0.18,
        pt[1] + (state.pointer.y - 0.5) * 0.12,
        pt[2],
      ];
      return project(rot(pulled, ax, ay), w, h, scale);
    });

    ctx.strokeStyle = colors.line;
    ctx.lineWidth = Math.max(1, w / 420);
    ctx.fillStyle = colors.accent;

    const gx = Math.max(0, Math.min(1, state.pointer.x)) * w;
    const gy = Math.max(0, Math.min(1, state.pointer.y)) * h;
    ctx.globalAlpha = 0.28;
    const fieldCount = Math.max(source.nodes, target.nodes);
    for (let i = 0; i < fieldCount; i += 2) {
      const point = projected[i];
      if (!point) continue;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(point[0], point[1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const width = Math.max(1, w / 420);
    const reveal = state.grow;
    if (state.morph < 1) {
      drawEdges(source.edges, projected, colors, (1 - morph) * reveal, width);
      drawEdges(target.edges, projected, colors, morph * reveal, width);
    } else {
      drawEdges(target.edges, projected, colors, reveal, width);
    }

    if (!options.reduced && state.slot === 1 && state.morph > 0.55) {
      const pulse = 0.35 + (Math.sin(now / 180) * 0.5 + 0.5) * 0.65;
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = width * 1.8;
      target.edges.forEach((edge, i) => {
        if (i % 3 !== Math.floor(now / 220) % 3) return;
        const pa = projected[edge[0]];
        const pb = projected[edge[1]];
        ctx.globalAlpha = pulse * state.morph;
        ctx.beginPath();
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.lineWidth = width;
    }

    if (!options.reduced && (state.slot === 2 || (state.from === 2 && state.morph < 1))) {
      const flow = state.slot === 2 ? target : source;
      const travel = (now / 700) % 1;
      ctx.fillStyle = colors.accent;
      flow.edges.forEach((edge, i) => {
        if (i % 2) return;
        const pa = projected[edge[0]];
        const pb = projected[edge[1]];
        if (!pa || !pb) return;
        const t = (travel + i * 0.07) % 1;
        const x = lerp(pa[0], pb[0], t);
        const y = lerp(pa[1], pb[1], t);
        ctx.globalAlpha = 0.85 * (state.slot === 2 ? morph : 1 - morph);
        ctx.beginPath();
        ctx.arc(x, y, 2.1 * (w / 280), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    if (!options.reduced && state.slot === 3 && state.morph > 0.6 && target.rings) {
      const hop = Math.floor(now / 640) % 3;
      const start = target.rings[hop];
      const count = hop === 0 ? 8 : hop === 1 ? 12 : 16;
      const index = start + (Math.floor(now / 640) % count);
      const point = projected[index];
      if (point) {
        ctx.strokeStyle = colors.accent;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(point[0], point[1], 5.5 * (w / 280), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    const nodeLimit = Math.round(lerp(source.nodes, target.nodes, morph));
    for (let i = 0; i < nodeLimit; i += 1) {
      if (i / Math.max(1, nodeLimit) > reveal) break;
      const point = projected[i];
      if (!point) continue;
      ctx.beginPath();
      ctx.arc(point[0], point[1], 1.4 * point[2] * (w / 280), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = colors.line;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, h * 0.5);
    ctx.lineTo(w * 0.92, h * 0.5);
    ctx.moveTo(w * 0.5, h * 0.1);
    ctx.lineTo(w * 0.5, h * 0.9);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const scan = ((now / 1800) % 1) * h;
    if (!options.reduced) {
      ctx.fillStyle = colors.accent;
      ctx.globalAlpha = 0.08;
      ctx.fillRect(0, scan, w, 10);
      ctx.globalAlpha = 1;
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
    };
  }

  return { draw, setSlot, setPointer, bump };
}
