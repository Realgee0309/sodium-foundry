const GLYPHS = "SODIUM01<>/{}[]";

export function createMotion(options = {}) {
  const reduced = !!options.reduced;
  const light = !!options.light;
  const ripple = document.getElementById("theme-ripple");
  const spotlight = document.getElementById("spotlight");
  let rippleFrame = 0;

  function liquidTheme(origin, apply) {
    if (reduced || !ripple) {
      apply();
      return;
    }
    const ctx = ripple.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    ripple.width = Math.floor(w * dpr);
    ripple.height = Math.floor(h * dpr);
    ripple.hidden = false;
    const style = getComputedStyle(document.body);
    const oldBg = style.getPropertyValue("--bg").trim() || "#07090c";
    const oldAccent = style.getPropertyValue("--accent").trim() || "#8fd0c8";
    apply();
    const x = origin?.x ?? w * 0.5;
    const y = origin?.y ?? h * 0.5;
    const maxR = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 40;
    const start = performance.now();
    const dur = light ? 520 : 860;
    cancelAnimationFrame(rippleFrame);

    function frame(now) {
      const t = Math.min(1, (now - start) / dur);
      const ease = 1 - (1 - t) ** 3;
      const radius = ease * maxR;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = oldBg;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      const blobs = light ? 1 : 7;
      for (let i = 0; i < blobs; i += 1) {
        const a = (i / blobs) * Math.PI * 2 + t * 1.4;
        const wobble = light ? 0 : Math.sin(t * 10 + i) * 18;
        const bx = x + Math.cos(a) * radius * 0.08;
        const by = y + Math.sin(a) * radius * 0.08;
        ctx.moveTo(bx + radius + wobble, by);
        ctx.arc(bx, by, Math.max(0, radius + wobble), 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = oldAccent;
      ctx.globalAlpha = 0.95 * (1 - t * 0.35);
      ctx.lineWidth = light ? 4 : 7;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.35 * (1 - t);
      ctx.lineWidth = light ? 10 : 18;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0, radius - 8), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (t < 1) rippleFrame = requestAnimationFrame(frame);
      else {
        ctx.clearRect(0, 0, w, h);
        ripple.hidden = true;
      }
    }
    frame(start);
  }

  function morphText(node, text) {
    if (!node) return;
    node.dataset.full = text;
    if (reduced) {
      node.dataset.morphing = "0";
      node.textContent = text;
      return;
    }
    const token = String((Number(node.dataset.morph || 0) + 1));
    node.dataset.morph = token;
    node.dataset.morphing = "1";
    const start = performance.now();
    const dur = light ? 160 : 280;
    function tick(now) {
      if (node.dataset.morph !== token) return;
      const t = Math.min(1, (now - start) / dur);
      const settled = Math.floor(text.length * t);
      let out = "";
      for (let i = 0; i < text.length; i += 1) {
        out += i < settled || text[i] === " " ? text[i] : GLYPHS[(i + Math.floor(now / 30)) % GLYPHS.length];
      }
      node.textContent = out;
      if (t < 1) requestAnimationFrame(tick);
      else {
        node.textContent = text;
        node.dataset.morphing = "0";
      }
    }
    requestAnimationFrame(tick);
  }

  function bendWall(x, y) {
    if (reduced) return;
    const nx = x / Math.max(1, window.innerWidth) - 0.5;
    const ny = y / Math.max(1, window.innerHeight) - 0.5;
    const amount = light ? 18 : 42;
    document.body.style.setProperty("--bend-x", `${(-nx * amount).toFixed(2)}px`);
    document.body.style.setProperty("--bend-y", `${(-ny * amount * 0.45).toFixed(2)}px`);
    document.body.style.setProperty("--bend-skew", `${(-nx * (light ? 2.2 : 4.5)).toFixed(2)}deg`);
  }

  function placeSpotlight(x, y) {
    if (!spotlight) return;
    spotlight.style.setProperty("--sx", `${x}px`);
    spotlight.style.setProperty("--sy", `${y}px`);
    document.querySelectorAll(".window, .wheel").forEach((pane) => {
      const box = pane.getBoundingClientRect();
      const inside = x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
      const edge = Math.min(Math.abs(x - box.left), Math.abs(x - box.right), Math.abs(y - box.top), Math.abs(y - box.bottom));
      pane.classList.toggle("is-lit", inside || edge < 28);
    });
  }

  function pulsePanes(svg) {
    if (!svg || reduced) return;
    const terminal = document.getElementById("terminal")?.getBoundingClientRect();
    const drawing = document.getElementById("schematic-panel")?.getBoundingClientRect();
    const editor = document.getElementById("editor")?.getBoundingClientRect();
    if (!terminal || !drawing || !editor || !drawing.width) return;
    svg.setAttribute("viewBox", `0 0 ${window.innerWidth} ${window.innerHeight}`);
    const paths = [
      `M${terminal.left + terminal.width * 0.5} ${terminal.top} C ${terminal.left + terminal.width * 0.5} ${drawing.bottom}, ${drawing.left + drawing.width * 0.5} ${drawing.bottom}, ${drawing.left + drawing.width * 0.5} ${drawing.top + drawing.height * 0.5}`,
      `M${terminal.right} ${terminal.top + 20} C ${editor.left} ${terminal.top}, ${editor.left} ${editor.bottom}, ${editor.left + 24} ${editor.top + editor.height * 0.5}`,
    ];
    svg.innerHTML = paths
      .map(
        (d, index) => `<path class="pulse-path" d="${d}" /><circle class="pulse-dot" r="${light ? 5 : 7}"><animateMotion dur="${light ? "0.55s" : "0.85s"}" begin="${index * 0.1}s" fill="freeze" path="${d}" /></circle>`
      )
      .join("");
    window.setTimeout(() => {
      if (svg.dataset.hold !== "1") svg.innerHTML = "";
    }, light ? 700 : 1000);
  }

  return { liquidTheme, morphText, bendWall, placeSpotlight, pulsePanes };
}

export function createTimeline(limit = 36) {
  const entries = [];
  let live = null;
  let index = 0;
  let replaying = false;

  function record(label, snapshot) {
    if (replaying) return;
    entries.push({ label, snapshot, at: Date.now() });
    if (entries.length > limit) entries.shift();
  }

  function begin(current) {
    live = current || (entries.length ? entries[entries.length - 1].snapshot : null);
    index = Math.max(0, entries.length - 1);
    replaying = true;
    return entries;
  }

  function end() {
    replaying = false;
    const restore = live;
    live = null;
    return restore;
  }

  return {
    record,
    begin,
    end,
    entries: () => entries.slice(),
    isReplaying: () => replaying,
    setIndex(next) {
      index = Math.max(0, Math.min(entries.length - 1, next));
      return entries[index] || null;
    },
    index: () => index,
  };
}
