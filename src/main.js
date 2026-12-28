import "./styles.css";
import { createFoundryGL } from "./gl.js";

const NOTES = {
  A: "A arrives first, still too bright to look at.",
  B: "B keeps a second bowl of heat, in case the first cools.",
  C: "C is a cup. The night shift drinks from it.",
  D: "D is a door left ajar so the furnace can breathe.",
  E: "E is the most used sort, and the most often recast.",
  F: "F is a hook for hanging the ladle when the pour is done.",
  G: "G holds a small coal in its curl.",
  H: "H is two posts and a lintel. The chase rests on it.",
  I: "I is a spark that decided to stand still.",
  J: "J is a hook that missed the ceiling and kept falling.",
  K: "K is the sound the tongs make.",
  L: "L is a corner of the room, measured twice.",
  M: "M is the mountain of cullet behind the furnace.",
  N: "N is a night with no moon, drawn as a letter.",
  O: "O is the mouth of the crucible.",
  P: "P is a ladle seen from the side.",
  Q: "Q is cast once a night, never twice the same.",
  R: "R is a person leaning in to read the proof.",
  S: "S is the path heat takes when it cannot go straight.",
  T: "T is a bench. Everything is set down here.",
  U: "U is a crucible with the handles worn thin.",
  V: "V is the valley between two cooling pigs of metal.",
  W: "W is a double valley, and twice as slow to cool.",
  X: "X marks the brick that cracked last winter.",
  Y: "Y is a fork in the flue.",
  Z: "Z is the last spark, written down before it dies.",
};

const SCENES = ["ignition", "pour", "chase", "proof", "bank"];
const STATUS = {
  ignition: "lamp · warming",
  pour: "lamp · pouring",
  chase: "lamp · setting type",
  proof: "lamp · reading",
  bank: "lamp · banking",
};

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
const isMobile = window.innerWidth < 820 || isTouch;

if (reducedMotion) document.body.classList.add("reduce-motion");
if (isTouch) document.body.classList.add("is-touch");

const glCanvas = document.getElementById("gl");
const pourCanvas = document.getElementById("pour-canvas");
const cursorEl = document.getElementById("cursor");
const statusEl = document.getElementById("status");
const railFill = document.getElementById("rail-fill");
const heatEl = document.getElementById("meter-heat");
const castsEl = document.getElementById("meter-casts");
const letterEl = document.getElementById("meter-letter");
const chaseGrid = document.getElementById("chase-grid");
const specimen = document.getElementById("specimen");
const sheet = document.getElementById("sheet");
const resetSheet = document.getElementById("reset-sheet");
const castLayer = document.getElementById("cast-layer");
const logEl = document.getElementById("log");
const orbitEl = document.getElementById("orbit");
const titleEl = document.getElementById("hero-title");

const foundry = createFoundryGL(glCanvas, { reducedMotion, isMobile });

const pointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.42, down: false };
let casts = 0;
let lastLetter = "—";
let heat = 0.18;
let activeScene = "ignition";
const trail = [];
const pourCtx = pourCanvas.getContext("2d");

function resizePour() {
  const pr = Math.min(window.devicePixelRatio || 1, 1.75);
  pourCanvas.width = Math.floor(window.innerWidth * pr);
  pourCanvas.height = Math.floor(window.innerHeight * pr);
  pourCanvas.style.width = `${window.innerWidth}px`;
  pourCanvas.style.height = `${window.innerHeight}px`;
  pourCtx.setTransform(pr, 0, 0, pr, 0, 0);
}

function log(line) {
  const item = document.createElement("li");
  item.textContent = line;
  logEl.prepend(item);
  while (logEl.children.length > 4) logEl.lastChild.remove();
}

function setScene(name) {
  if (name === activeScene) return;
  activeScene = name;
  const index = SCENES.indexOf(name);
  foundry.setScene(index);
  foundry.setBank(name === "bank" ? 1 : 0);
  document.body.classList.toggle("is-banked", name === "bank");
  if (name !== "pour") trail.length = 0;
  if (name === "bank") heat = Math.min(heat, 0.22);
  statusEl.textContent = STATUS[name];
  document.querySelectorAll(".scenes a").forEach((a) => {
    a.classList.toggle("is-active", a.dataset.scene === name);
  });
  log(STATUS[name]);
}

function stampLetter(x, y, letter) {
  const node = document.createElement("span");
  node.className = "cast";
  node.textContent = letter;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  node.style.setProperty("--dx", `${(Math.random() - 0.5) * 40}px`);
  castLayer.appendChild(node);
  window.setTimeout(() => node.remove(), 2800);
}

function nextLetter() {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  return alphabet[Math.floor(Math.random() * alphabet.length)];
}

function addCast(x, y, letter = nextLetter()) {
  casts += 1;
  lastLetter = letter;
  heat = Math.min(1, heat + 0.08);
  castsEl.textContent = String(casts);
  letterEl.textContent = letter;
  stampLetter(x, y, letter);
  log(`cast ${letter} · still cooling`);
}

function buildOrbit() {
  const letters = "SODIUMFOUNDRY".split("");
  letters.forEach((letter, i) => {
    const span = document.createElement("span");
    span.textContent = letter;
    span.style.setProperty("--a", `${(360 / letters.length) * i}deg`);
    orbitEl.appendChild(span);
  });
}

function buildChase() {
  Object.keys(NOTES).forEach((letter, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sort";
    btn.style.animationDelay = `${index * 18}ms`;
    btn.textContent = letter;
    btn.setAttribute("role", "listitem");
    btn.setAttribute("aria-label", `${letter}. ${NOTES[letter]}`);
    const light = () => {
      chaseGrid.querySelectorAll(".sort").forEach((el) => el.classList.remove("is-lit"));
      btn.classList.add("is-lit");
      specimen.textContent = `${letter} — ${NOTES[letter]}`;
      heat = Math.min(1, heat + 0.03);
    };
    btn.addEventListener("pointerenter", light);
    btn.addEventListener("focus", light);
    btn.addEventListener("click", () => {
      light();
      const rect = btn.getBoundingClientRect();
      addCast(rect.left + rect.width / 2, rect.top, letter);
    });
    chaseGrid.appendChild(btn);
  });
}

function wrapSheet() {
  sheet.querySelectorAll("p").forEach((p) => {
    const words = p.textContent.trim().split(/\s+/);
    p.textContent = "";
    words.forEach((word) => {
      const span = document.createElement("span");
      span.className = "word";
      span.textContent = word;
      p.appendChild(span);
    });
  });
}

function disturbSheet(x, y) {
  if (reducedMotion) return;
  sheet.querySelectorAll(".word").forEach((word) => {
    const r = word.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dx = cx - x;
    const dy = cy - y;
    const d = Math.hypot(dx, dy);
    if (d < 120) {
      const f = (1 - d / 120) * 10;
      word.style.transform = `translate(${(dx / (d || 1)) * f}px, ${(dy / (d || 1)) * f}px)`;
      word.classList.add("is-hot");
    } else {
      word.style.transform = "";
      word.classList.remove("is-hot");
    }
  });
}

function resetProof() {
  sheet.querySelectorAll(".word").forEach((word) => {
    word.style.transform = "";
    word.classList.remove("is-hot");
  });
  log("sheet reset · ink still wet");
}

function strokeTrail(points, width, color, blur) {
  if (points.length < 2) return;
  pourCtx.beginPath();
  pourCtx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) pourCtx.lineTo(points[i].x, points[i].y);
  pourCtx.strokeStyle = color;
  pourCtx.lineWidth = width;
  pourCtx.shadowColor = color;
  pourCtx.shadowBlur = blur;
  pourCtx.stroke();
}

function drawPour() {
  pourCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  if (reducedMotion || activeScene !== "pour" || trail.length < 2) return;
  const now = performance.now();
  while (trail.length && now - trail[0].t > 7000) trail.shift();
  pourCtx.lineCap = "round";
  pourCtx.lineJoin = "round";
  strokeTrail(trail, 26, "rgba(122, 52, 16, 0.38)", 0);
  strokeTrail(trail, 14, "rgba(255, 138, 42, 0.55)", 16);
  const hot = trail.filter((p) => now - p.t < 700);
  strokeTrail(hot, 6, "rgba(255, 236, 200, 0.9)", 12);
  pourCtx.shadowBlur = 0;
}

function updateFocus() {
  document.querySelectorAll(".scene").forEach((scene) => {
    const rect = scene.getBoundingClientRect();
    const mid = rect.top + rect.height / 2;
    const dist = Math.abs(mid - window.innerHeight / 2) / window.innerHeight;
    const focus = Math.max(0, Math.min(1, 1.15 - dist));
    scene.style.setProperty("--focus", focus.toFixed(3));
  });
  if (!reducedMotion && titleEl) {
    const nx = (pointer.x / window.innerWidth - 0.5) * 18;
    const ny = (pointer.y / window.innerHeight - 0.5) * 12;
    titleEl.style.setProperty("--px", `${nx}px`);
    titleEl.style.setProperty("--py", `${ny}px`);
  }
  if (orbitEl && !reducedMotion) {
    const letters = orbitEl.children;
    const spin = performance.now() / 50;
    for (let i = 0; i < letters.length; i++) {
      letters[i].style.setProperty("--a", `${spin + (360 / letters.length) * i}deg`);
    }
  }
}

function tick() {
  const rest = activeScene === "bank" ? 0.08 : 0.16;
  heat += (rest - heat) * 0.012;
  if (pointer.down) heat = Math.min(1, heat + 0.02);
  foundry.setHeat(heat);
  heatEl.textContent = heat.toFixed(2);
  drawPour();
  updateFocus();
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const progress = max > 0 ? window.scrollY / max : 0;
  railFill.style.height = `${Math.round(progress * 100)}%`;
  requestAnimationFrame(tick);
}

function onPointer(e) {
  const x = e.clientX;
  const y = e.clientY;
  const dx = x - pointer.x;
  const dy = y - pointer.y;
  pointer.x = x;
  pointer.y = y;
  foundry.setPointer(x / window.innerWidth, y / window.innerHeight);
  if (!isTouch) {
    cursorEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }
  const speed = Math.hypot(dx, dy);
  if (speed > 1.2) {
    heat = Math.min(1, heat + speed * 0.0015);
    if (!reducedMotion && (activeScene === "pour" || pointer.down)) {
      trail.push({ x, y, t: performance.now(), w: Math.min(1.6, speed / 16) });
      if (trail.length > 220) trail.shift();
    }
  }
  if (activeScene === "proof") disturbSheet(x, y);
  else resetProofSoft();
}

function resetProofSoft() {
  sheet.querySelectorAll(".word").forEach((word) => {
    word.style.transform = "";
    word.classList.remove("is-hot");
  });
}

function observeScenes() {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.45) {
          setScene(entry.target.dataset.scene);
        }
      });
    },
    { threshold: [0.45, 0.6] }
  );
  document.querySelectorAll(".scene").forEach((scene) => io.observe(scene));

  const reveal = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("is-in");
      });
    },
    { threshold: 0.2 }
  );
  document.querySelectorAll(".scene h2, .scene .body, .scene .lede, .meters, .chase, .sheet").forEach((el) => {
    el.classList.add("reveal");
    reveal.observe(el);
  });
}

buildOrbit();
buildChase();
wrapSheet();
resizePour();
observeScenes();
log("lamp struck");
statusEl.textContent = STATUS.ignition;
document.querySelector('.scenes a[data-scene="ignition"]').classList.add("is-active");

window.addEventListener("resize", resizePour);
window.addEventListener("pointermove", onPointer, { passive: true });
window.addEventListener("pointerdown", (e) => {
  pointer.down = true;
  document.body.classList.add("is-dragging");
  cursorEl.classList.add("is-hot");
  onPointer(e);
  if (activeScene === "pour" || activeScene === "ignition") {
    addCast(e.clientX, e.clientY);
  }
});
window.addEventListener("pointerup", () => {
  pointer.down = false;
  document.body.classList.remove("is-dragging");
  cursorEl.classList.remove("is-hot");
});

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key >= "1" && e.key <= "5") {
    const name = SCENES[Number(e.key) - 1];
    document.getElementById(name)?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    return;
  }
  if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
    const letter = e.key.toUpperCase();
    addCast(pointer.x, pointer.y - 12, letter);
    if (NOTES[letter]) specimen.textContent = `${letter} — ${NOTES[letter]}`;
  }
});

resetSheet.addEventListener("click", resetProof);

requestAnimationFrame(tick);
