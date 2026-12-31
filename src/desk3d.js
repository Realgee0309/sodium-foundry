const LINES = [
  "01  SODIUM",
  "02  // one shell. layered.",
  "03  const layers = [\"wall\", \"wheel\", \"drawing\"]",
  "04  jerald@sodium:~$ open distkv",
  "05  cluster n1 lead · wal append",
];

export function mountDeskIntro(root, options = {}) {
  const reduced = !!options.reduced;
  const light = !!options.light;
  const skip = root.querySelector("[data-desk=skip]");
  const scene = root.querySelector(".desk-scene");
  const live = root.querySelector("#desk-live");
  const keys = root.querySelector("#desk-keys");
  let done = false;
  let pushing = false;
  let timer = 0;
  let typeTimer = 0;

  if (keys && !keys.childElementCount) {
    for (let i = 0; i < 36; i += 1) keys.append(document.createElement("i"));
  }

  function stopType() {
    window.clearInterval(typeTimer);
  }

  function startType() {
    if (!live || reduced) return;
    let line = 0;
    let col = 0;
    live.textContent = "";
    typeTimer = window.setInterval(() => {
      if (done || pushing) return;
      const source = LINES[line] || "";
      col += 1;
      const shown = LINES.slice(0, line).concat(source.slice(0, col)).join("\n");
      live.textContent = `${shown}▍`;
      if (col >= source.length) {
        line += 1;
        col = 0;
        if (line >= LINES.length) {
          line = 0;
          live.textContent = `${LINES.join("\n")}▍`;
        }
      }
    }, light ? 28 : 22);
  }

  function finish() {
    if (done) return;
    done = true;
    window.clearTimeout(timer);
    stopType();
    root.classList.add("is-handoff");
    const wait = reduced ? 0 : 460;
    window.setTimeout(() => {
      root.hidden = true;
      root.classList.remove("is-on", "is-push", "is-handoff");
      options.onDone?.();
    }, wait);
  }

  function beginPush() {
    if (done || pushing) return;
    pushing = true;
    stopType();
    if (live) live.textContent = LINES.join("\n");
    root.classList.add("is-push");
    timer = window.setTimeout(finish, reduced ? 0 : light ? 720 : 980);
  }

  skip?.addEventListener("click", (event) => {
    event.stopPropagation();
    finish();
  });
  root.addEventListener("click", (event) => {
    if (event.target.closest("[data-desk=skip]")) return;
    beginPush();
  });

  if (reduced) {
    finish();
    return { skip: finish, finish };
  }

  root.hidden = false;
  root.classList.add("is-on");
  if (scene) scene.hidden = false;
  startType();
  timer = window.setTimeout(beginPush, light ? 2200 : 2800);
  return { skip: finish, finish };
}
