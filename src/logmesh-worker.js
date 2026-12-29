const LEVELS = { debug: 1, info: 2, warn: 3, error: 4, fatal: 5 };
const CHUNK = 1024 * 1024;

let blob = null;
let offsets = new Uint32Array(0);
let levels = new Uint8Array(0);
let count = 0;
let generation = 0;

function levelOf(line) {
  const json = /"level"\s*:\s*"([a-z]+)"/i.exec(line);
  if (json) return LEVELS[json[1].toLowerCase()] || 0;
  if (/\b(fatal|error)\b/i.test(line)) return 4;
  if (/\bwarn(ing)?\b/i.test(line)) return 3;
  if (/\binfo\b/i.test(line)) return 2;
  if (/\bdebug\b/i.test(line)) return 1;
  return 0;
}

function sampleBlob(lines = 1600) {
  const services = ["gateway", "checkout", "payments", "inventory", "search"];
  const routes = ["/v1/products", "/v1/cart", "/v1/pay", "/v1/search"];
  const rows = [];
  let ts = Date.parse("2026-11-14T08:00:00.000Z");
  for (let i = 0; i < lines; i += 1) {
    ts += 12 + (i % 5);
    const burst = i > 420 && i < 470;
    const level = burst ? (i % 3 === 0 ? "error" : "warn") : i % 17 === 0 ? "warn" : i % 11 === 0 ? "debug" : "info";
    const service = services[i % services.length];
    const msg = burst ? "upstream timeout" : level === "warn" ? "retry scheduled" : "request completed";
    rows.push(JSON.stringify({
      ts: new Date(ts).toISOString(),
      level,
      service,
      msg,
      trace_id: (0x7da2849d + Math.floor(i / 4)).toString(16),
      http: { method: i % 4 === 0 ? "POST" : "GET", route: routes[i % routes.length], status: burst ? 504 : 200 },
      duration_ms: burst ? 800 + (i % 40) : 40 + (i % 50),
    }));
  }
  return new Blob([`${rows.join("\n")}\n`], { type: "application/x-ndjson" });
}

function concat(a, b) {
  if (!a.length) return b;
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

async function indexBlob(source, token) {
  const size = source.size;
  const decoder = new TextDecoder();
  const nextOffsets = [0];
  const nextLevels = [];
  let carry = new Uint8Array(0);
  let lineStart = 0;

  const takeLine = (bytes, endOffset) => {
    const line = decoder.decode(bytes).replace(/\r$/, "");
    nextLevels.push(levelOf(line));
    nextOffsets.push(endOffset);
  };

  for (let base = 0; base < size; base += CHUNK) {
    if (token !== generation) return null;
    const buf = new Uint8Array(await source.slice(base, Math.min(size, base + CHUNK)).arrayBuffer());
    let pos = 0;
    if (carry.length) {
      const nl = buf.indexOf(10);
      if (nl < 0) {
        carry = concat(carry, buf);
        self.postMessage({ type: "progress", bytes: Math.min(size, base + buf.length), lines: nextLevels.length, size });
        continue;
      }
      takeLine(concat(carry, buf.subarray(0, nl)), base + nl + 1);
      carry = new Uint8Array(0);
      pos = nl + 1;
      lineStart = base + pos;
    }
    while (pos < buf.length) {
      const nl = buf.indexOf(10, pos);
      if (nl < 0) break;
      takeLine(buf.subarray(pos, nl), base + nl + 1);
      pos = nl + 1;
      lineStart = base + pos;
    }
    if (pos < buf.length) carry = buf.subarray(pos);
    else if (!carry.length) lineStart = base + buf.length;
    self.postMessage({ type: "progress", bytes: Math.min(size, base + buf.length), lines: nextLevels.length, size });
  }
  if (carry.length || (size > 0 && lineStart < size)) takeLine(carry, size);
  if (nextOffsets[nextOffsets.length - 1] !== size) nextOffsets.push(size);

  offsets = Uint32Array.from(nextOffsets);
  levels = Uint8Array.from(nextLevels);
  count = nextLevels.length;
  blob = source;
  return { count, size };
}

async function readLine(index) {
  if (!blob || index < 0 || index >= count) return "";
  const text = await blob.slice(offsets[index], offsets[index + 1]).text();
  return text.replace(/\n$/, "").replace(/\r$/, "");
}

function parseQuery(query, regex) {
  const tokens = [];
  const parts = String(query || "").trim().match(/(?:[^\s"]+|"[^"]*")+/g) || [];
  parts.forEach((part) => {
    const field = /^([A-Za-z0-9_.-]+):(.*)$/.exec(part);
    if (field) tokens.push({ kind: "field", key: field[1], value: field[2].replace(/^"|"$/g, "").toLowerCase() });
    else if (regex) {
      try {
        tokens.push({ kind: "regex", value: new RegExp(part, "i") });
      } catch {
        tokens.push({ kind: "text", value: part.toLowerCase() });
      }
    } else tokens.push({ kind: "text", value: part.toLowerCase() });
  });
  return tokens;
}

function matches(line, tokens) {
  const lower = line.toLowerCase();
  return tokens.every((token) => {
    if (token.kind === "text") return lower.includes(token.value);
    if (token.kind === "regex") return token.value.test(line);
    if (token.key === "level") {
      const level = levelOf(line);
      return token.value.split(",").map((item) => LEVELS[item] || 0).includes(level);
    }
    const field = new RegExp(`"${token.key}"\\s*:\\s*"([^"]*)"`, "i").exec(line);
    if (field) return field[1].toLowerCase().includes(token.value);
    return lower.includes(token.key) && lower.includes(token.value);
  });
}

self.onmessage = async (event) => {
  const msg = event.data || {};
  try {
    if (msg.type === "open-sample" || msg.type === "open-file") {
      generation += 1;
      const token = generation;
      const source = msg.type === "open-file" ? msg.file : sampleBlob(msg.lines || 1600);
      const indexed = await indexBlob(source, token);
      if (!indexed || token !== generation) return;
      self.postMessage({
        type: "ready",
        count: indexed.count,
        size: indexed.size,
        source: msg.type === "open-file" ? (msg.file.name || "local file") : "sample",
      });
      return;
    }
    if (msg.type === "rows") {
      const lines = [];
      for (let i = 0; i < msg.indexes.length; i += 1) {
        const index = msg.indexes[i];
        lines.push({ index, level: levels[index] || 0, text: await readLine(index) });
      }
      self.postMessage({ type: "rows", id: msg.id, lines });
      return;
    }
    if (msg.type === "search") {
      const id = msg.id;
      generation = Math.max(generation, id);
      const token = id;
      const tokens = parseQuery(msg.query, msg.regex);
      const hits = [];
      for (let i = 0; i < count; i += 1) {
        if (token !== msg.id) return;
        if (!tokens.length) hits.push(i);
        else if (matches(await readLine(i), tokens)) hits.push(i);
        if (i % 500 === 0) self.postMessage({ type: "search-progress", id, scanned: i, total: count });
      }
      self.postMessage({ type: "search-done", id, hits });
      return;
    }
    if (msg.type === "density") {
      const buckets = Math.max(8, msg.buckets || 48);
      const density = new Array(buckets).fill(0);
      for (let i = 0; i < count; i += 1) {
        if ((levels[i] || 0) < 3) continue;
        const bucket = Math.min(buckets - 1, Math.floor((i / Math.max(1, count)) * buckets));
        density[bucket] += 1;
      }
      self.postMessage({ type: "density", density, count });
    }
  } catch (error) {
    self.postMessage({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
};
