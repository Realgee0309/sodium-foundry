function fit(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = Math.floor(window.innerWidth * dpr);
  const h = Math.floor(window.innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return dpr;
}

export function createFx(canvas, reduced) {
  const ctx = canvas.getContext("2d");
  let particles = [];
  let ring = null;
  let running = false;

  function burst(origin, onDone) {
    if (reduced) {
      onDone();
      return;
    }
    const dpr = fit(canvas);
    const cx = window.innerWidth * 0.5 * dpr;
    const cy = window.innerHeight * 0.46 * dpr;
    particles = [];
    const count = window.innerWidth < 700 ? 90 : 180;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 80 * dpr;
      particles.push({
        x: (origin.x + (Math.random() - 0.5) * origin.w) * dpr,
        y: (origin.y + (Math.random() - 0.5) * origin.h) * dpr,
        vx: Math.cos(a) * (0.4 + Math.random()) * dpr,
        vy: Math.sin(a) * (0.4 + Math.random()) * dpr,
        life: 1,
      });
    }
    ring = { r: 8 * dpr, life: 1, cx, cy };
    const start = performance.now();
    running = true;

    function frame(now) {
      if (!running) return;
      const t = (now - start) / 1000;
      const dprNow = fit(canvas);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#8fd0c8";
      particles.forEach((p) => {
        const dx = cx - p.x;
        const dy = cy - p.y;
        p.vx += dx * 0.012;
        p.vy += dy * 0.012;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.012;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillRect(p.x, p.y, 1.6 * dprNow, 1.6 * dprNow);
      });
      if (ring) {
        ring.r += 18 * dprNow;
        ring.life -= 0.018;
        ctx.globalAlpha = Math.max(0, ring.life);
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 1.4 * dprNow;
        ctx.beginPath();
        ctx.arc(ring.cx, ring.cy, ring.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ring.cx, ring.cy, ring.r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (t < 1.45) requestAnimationFrame(frame);
      else {
        running = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        onDone();
      }
    }
    requestAnimationFrame(frame);
  }

  return { burst };
}

export function createWheelFx(canvas, reduced) {
  const ctx = canvas.getContext("2d");
  const sparks = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h, dpr };
  }

  function emit(speed) {
    if (reduced) return;
    const { w, h } = resize();
    const count = speed > 0.02 ? 7 : 2;
    const mobile = window.innerWidth < 900;
    for (let i = 0; i < count; i += 1) {
      const t = Math.random();
      let x;
      let y;
      if (mobile) {
        x = 8 + t * (w - 16);
        y = h * 0.18 + Math.sin(t * Math.PI) * 16;
      } else {
        const angle = (t - 0.5) * 2.6;
        const radius = Math.min(h * 0.46, 250);
        x = w * 0.68 + (Math.cos(angle) - 1) * radius * 0.5 - 58;
        y = h * 0.5 + Math.sin(angle) * radius;
      }
      sparks.push({
        x,
        y,
        vx: 0.6 + Math.random() * 1.8 + speed * 10,
        vy: (Math.random() - 0.5) * 1.6 - speed * 7,
        life: 1,
        size: 1.6 + Math.random() * 1.8,
      });
    }
    if (sparks.length > 140) sparks.splice(0, sparks.length - 140);
  }

  function draw(color) {
    const { w, h } = resize();
    ctx.clearRect(0, 0, w, h);
    if (reduced) return;
    ctx.fillStyle = color;
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life -= 0.02;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = s.life;
      ctx.fillRect(s.x, s.y, s.size || 2, s.size || 2);
    }
    ctx.globalAlpha = 1;
  }

  return { emit, draw };
}

export function drawSpark(canvas, samples, color) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  samples.forEach((sample, i) => {
    const x = (i / (samples.length - 1)) * w;
    const y = h - sample * (h - 2) - 1;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

export function traceCad(svg, nodes) {
  const rect = svg.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
  svg.innerHTML = nodes
    .map((node, index) => {
      const box = node.getBoundingClientRect();
      const x = box.left - rect.left;
      const y = box.top - rect.top;
      const w = box.width;
      const h = box.height;
      const len = Math.round(2 * (w + h));
      return `<rect class="cad-rect" x="${x}" y="${y}" width="${w}" height="${h}" style="--len:${len};animation-delay:${index * 70}ms" />`;
    })
    .join("");
}
