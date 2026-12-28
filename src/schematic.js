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
  return { pts, edges, label: "lattice frame" };
}

function cage() {
  const pts = [];
  const edges = [];
  const rings = 5;
  const segs = 8;
  for (let r = 0; r < rings; r += 1) {
    const y = (r - 2) * 0.42;
    const rad = 0.55 + Math.sin((r / (rings - 1)) * Math.PI) * 0.55;
    for (let s = 0; s < segs; s += 1) {
      const a = (s / segs) * Math.PI * 2;
      pts.push([Math.cos(a) * rad, y, Math.sin(a) * rad]);
    }
  }
  for (let r = 0; r < rings; r += 1) {
    for (let s = 0; s < segs; s += 1) {
      const i = r * segs + s;
      edges.push([i, r * segs + ((s + 1) % segs)]);
      if (r < rings - 1) edges.push([i, i + segs]);
    }
  }
  return { pts, edges, label: "node cage" };
}

function helix() {
  const pts = [];
  const edges = [];
  const steps = 28;
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1);
    const a = t * Math.PI * 4;
    const y = (t - 0.5) * 1.8;
    pts.push([Math.cos(a) * 0.7, y, Math.sin(a) * 0.7]);
    pts.push([Math.cos(a + Math.PI) * 0.7, y, Math.sin(a + Math.PI) * 0.7]);
    if (i > 0) {
      edges.push([(i - 1) * 2, i * 2]);
      edges.push([(i - 1) * 2 + 1, i * 2 + 1]);
    }
    edges.push([i * 2, i * 2 + 1]);
  }
  return { pts, edges, label: "helix coil" };
}

function plates() {
  const pts = [];
  const edges = [];
  for (let p = 0; p < 4; p += 1) {
    const y = (p - 1.5) * 0.42;
    const w = 0.7 + p * 0.12;
    const base = pts.length;
    pts.push([-w, y, -0.55], [w, y, -0.55], [w, y, 0.55], [-w, y, 0.55]);
    edges.push([base, base + 1], [base + 1, base + 2], [base + 2, base + 3], [base + 3, base]);
    if (p > 0) {
      const prev = base - 4;
      edges.push([prev, base], [prev + 1, base + 1], [prev + 2, base + 2], [prev + 3, base + 3]);
    }
  }
  return { pts, edges, label: "stacked plates" };
}

function spline() {
  const pts = [];
  const edges = [];
  const steps = 18;
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1);
    const x = (t - 0.5) * 1.9;
    const y = Math.sin(t * Math.PI * 2) * 0.55;
    const z = Math.cos(t * Math.PI * 1.4) * 0.45;
    pts.push([x, y, z]);
    pts.push([x, y - 0.28, z]);
    if (i > 0) {
      edges.push([(i - 1) * 2, i * 2]);
      edges.push([(i - 1) * 2 + 1, i * 2 + 1]);
    }
    edges.push([i * 2, i * 2 + 1]);
  }
  return { pts, edges, label: "path spline" };
}

const SHAPES = [lattice, cage, helix, plates, spline];

export function createSchematic(canvas, wave, options) {
  const ctx = canvas.getContext("2d");
  const waveCtx = wave.getContext("2d");
  const state = {
    slot: 0,
    grow: 1,
    spin: 0.4,
    pointer: { x: 0.5, y: 0.5 },
    activity: 0.2,
    samples: Array.from({ length: 64 }, () => 0.5),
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
    state.slot = slot;
    state.grow = options.reduced ? 1 : 0;
  }

  function setPointer(x, y) {
    state.pointer.x = x;
    state.pointer.y = y;
  }

  function bump(amount) {
    state.activity = Math.min(1, state.activity + amount);
  }

  function draw(now, colors) {
    const { w, h } = resize(canvas);
    ctx.clearRect(0, 0, w, h);
    const shape = SHAPES[state.slot % SHAPES.length]();
    if (!options.reduced) {
      state.spin += 0.008;
      state.grow = Math.min(1, state.grow + 0.018);
      state.activity += (0.18 - state.activity) * 0.02;
    } else {
      state.grow = 1;
    }

    const ax = -0.42 + (state.pointer.y - 0.5) * 0.35;
    const ay = state.spin + (state.pointer.x - 0.5) * 0.45;
    const scale = Math.min(w, h) * 0.28;
    const projected = shape.pts.map((pt) => {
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
    for (let i = 0; i < projected.length; i += 3) {
      const [x, y] = projected[i];
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const visible = Math.floor(shape.edges.length * state.grow);
    ctx.strokeStyle = colors.accent;
    for (let i = 0; i < visible; i += 1) {
      const [a, b] = shape.edges[i];
      const pa = projected[a];
      const pb = projected[b];
      ctx.globalAlpha = 0.35 + ((pa[2] + pb[2]) / 2) * 0.5;
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < projected.length; i += 1) {
      if (i / projected.length > state.grow) break;
      const [x, y, p] = projected[i];
      ctx.beginPath();
      ctx.arc(x, y, 1.4 * p * (w / 280), 0, Math.PI * 2);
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
    const next =
      0.5 +
      Math.sin(now / 240) * 0.18 * (0.4 + state.activity) +
      Math.sin(now / 90) * 0.08 +
      (state.pointer.x - 0.5) * 0.12;
    state.samples.push(next);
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

    return {
      label: shape.label,
      grow: state.grow,
      edges: visible,
      nodes: shape.pts.length,
      spin: state.spin,
    };
  }

  return { draw, setSlot, setPointer, bump };
}
