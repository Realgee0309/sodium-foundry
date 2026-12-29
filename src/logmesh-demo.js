import { LOGMESH_DEMO } from "./demo-config.js";

const ROW = 22;

function levelName(level) {
  return ["", "debug", "info", "warn", "error", "fatal"][level] || "plain";
}

export function mountLogmeshDemo(root, options = {}) {
  root.replaceChildren();
  root.hidden = false;
  root.classList.add("is-open");

  const shell = document.createElement("div");
  shell.className = "demo-shell";
  shell.innerHTML = `
    <header class="demo-bar">
      <p>logmesh · local viewer</p>
      <div class="demo-actions">
        <button type="button" data-demo="full">fullscreen</button>
        <button type="button" data-demo="open">open</button>
        <button type="button" data-demo="close">close</button>
      </div>
    </header>
    <p class="demo-note">Sample log stays in this browser. A file you open is read locally and is not uploaded. This viewer follows the public logmesh design: worker indexing, virtual rows, and field search. <a href="${LOGMESH_DEMO.repo}" target="_blank" rel="noopener noreferrer">Realgee0309/logmesh</a></p>
    <div class="demo-tools">
      <label>search <input data-demo="query" spellcheck="false" placeholder="level:error timeout" /></label>
      <label><input data-demo="regex" type="checkbox" /> regex</label>
      <label class="demo-file">open file <input data-demo="file" type="file" accept=".jsonl,.log,.txt,text/plain" /></label>
      <span data-demo="status">indexing sample…</span>
    </div>
    <canvas class="demo-map" data-demo="map" aria-label="Severity minimap"></canvas>
    <div class="demo-list" data-demo="list" tabindex="0" role="log" aria-label="Log rows"></div>
  `;
  root.append(shell);

  const hosted = (LOGMESH_DEMO.hostedUrl || "").trim();
  if (hosted) {
    mountHosted(shell, hosted, options);
    return { close: () => closeDemo(root) };
  }

  const worker = new Worker(new URL("./logmesh-worker.js", import.meta.url), { type: "module" });
  const list = shell.querySelector("[data-demo=list]");
  const status = shell.querySelector("[data-demo=status]");
  const query = shell.querySelector("[data-demo=query]");
  const regex = shell.querySelector("[data-demo=regex]");
  const map = shell.querySelector("[data-demo=map]");
  let hits = [];
  let total = 0;
  let searchSeq = 1;
  let rowSeq = 1;
  let source = "sample";

  function setStatus(text) {
    status.textContent = text;
  }

  function visibleRange() {
    const top = list.scrollTop;
    const height = list.clientHeight || 240;
    const start = Math.max(0, Math.floor(top / ROW) - 4);
    const end = Math.min(hits.length, Math.ceil((top + height) / ROW) + 4);
    return { start, end };
  }

  function paintRows(lines) {
    const { start } = visibleRange();
    const frag = document.createDocumentFragment();
    const spacer = document.createElement("div");
    spacer.style.height = `${hits.length * ROW}px`;
    spacer.className = "demo-spacer";
    lines.forEach((line, i) => {
      const row = document.createElement("div");
      row.className = `demo-row level-${levelName(line.level)}`;
      row.style.top = `${(start + i) * ROW}px`;
      row.textContent = `${String(line.index + 1).padStart(5, " ")}  ${line.text}`;
      frag.append(row);
    });
    list.replaceChildren(spacer, frag);
  }

  function requestRows() {
    const { start, end } = visibleRange();
    const indexes = hits.slice(start, end);
    const id = ++rowSeq;
    worker.postMessage({ type: "rows", id, indexes });
  }

  function runSearch() {
    const id = ++searchSeq;
    setStatus("searching…");
    worker.postMessage({ type: "search", id, query: query.value, regex: regex.checked });
  }

  function drawMap(density) {
    const ctx = map.getContext("2d");
    const width = map.clientWidth || 320;
    const height = 28;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    map.width = Math.floor(width * dpr);
    map.height = Math.floor(height * dpr);
    ctx.clearRect(0, 0, map.width, map.height);
    const max = Math.max(1, ...density);
    density.forEach((value, i) => {
      const h = (value / max) * (map.height - 2);
      ctx.fillStyle = value ? "#e2b15a" : "rgba(215,221,230,0.12)";
      const w = map.width / density.length;
      ctx.fillRect(i * w, map.height - h, Math.max(1, w - 1), h);
    });
  }

  worker.onmessage = (event) => {
    const msg = event.data || {};
    if (msg.type === "progress") {
      setStatus(`indexing ${msg.lines} lines`);
      return;
    }
    if (msg.type === "ready") {
      total = msg.count;
      source = msg.source;
      hits = Array.from({ length: total }, (_, i) => i);
      list.scrollTop = 0;
      setStatus(`${source} · ${total} lines · local`);
      worker.postMessage({ type: "density", buckets: 56 });
      requestRows();
      return;
    }
    if (msg.type === "rows") {
      paintRows(msg.lines);
      return;
    }
    if (msg.type === "search-done") {
      hits = msg.hits;
      list.scrollTop = 0;
      setStatus(`${source} · ${hits.length} of ${total} lines · local`);
      requestRows();
      return;
    }
    if (msg.type === "density") drawMap(msg.density);
    if (msg.type === "error") setStatus(msg.message);
  };

  list.addEventListener("scroll", () => requestRows(), { passive: true });
  query.addEventListener("input", () => runSearch());
  regex.addEventListener("change", () => runSearch());
  shell.querySelector("[data-demo=file]").addEventListener("change", (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    setStatus(`reading ${file.name} locally`);
    worker.postMessage({ type: "open-file", file });
  });
  map.addEventListener("click", (event) => {
    const rect = map.getBoundingClientRect();
    const ratio = rect.width ? (event.clientX - rect.left) / rect.width : 0;
    const index = Math.floor(ratio * Math.max(1, hits.length));
    list.scrollTop = index * ROW;
    requestRows();
  });

  shell.querySelector("[data-demo=full]").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else root.requestFullscreen?.().catch(() => root.classList.add("is-full"));
  });
  shell.querySelector("[data-demo=open]").addEventListener("click", () => {
    root.classList.toggle("is-full");
  });
  shell.querySelector("[data-demo=close]").addEventListener("click", () => {
    worker.terminate();
    closeDemo(root);
    options.onClose?.();
  });

  worker.postMessage({ type: "open-sample", lines: 1600 });
  return {
    close() {
      worker.terminate();
      closeDemo(root);
    },
  };
}

function mountHosted(shell, url, options) {
  const note = shell.querySelector(".demo-note");
  note.replaceChildren();
  note.append("Hosted logmesh viewer. ");
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Open it in a new tab";
  note.append(link, " if the frame stays blank.");
  const frame = document.createElement("iframe");
  frame.className = "demo-frame";
  frame.title = "logmesh viewer";
  frame.src = url;
  frame.referrerPolicy = "no-referrer";
  frame.addEventListener("error", () => {
    note.textContent = "The hosted viewer could not be framed. Use the open control, or clear hostedUrl in src/demo-config.js to use the local viewer.";
  });
  shell.querySelector(".demo-tools").hidden = true;
  shell.querySelector(".demo-map").hidden = true;
  shell.querySelector(".demo-list").replaceWith(frame);
  shell.querySelector("[data-demo=open]").addEventListener("click", () => {
    window.open(url, "_blank", "noopener,noreferrer");
  });
  shell.querySelector("[data-demo=full]").addEventListener("click", () => {
    const root = shell.parentElement;
    if (document.fullscreenElement) document.exitFullscreen();
    else root?.requestFullscreen?.().catch(() => root.classList.add("is-full"));
  });
  shell.querySelector("[data-demo=close]").addEventListener("click", () => {
    closeDemo(shell.parentElement);
    options.onClose?.();
  });
}

function closeDemo(root) {
  if (!root) return;
  root.hidden = true;
  root.classList.remove("is-open", "is-full");
  root.replaceChildren();
  if (document.fullscreenElement) document.exitFullscreen?.();
}
