import { LOGMESH_DEMO } from "./demo-config.js";

export function mountLogmeshDemo(root, options = {}) {
  root.replaceChildren();
  root.hidden = false;
  root.classList.add("is-open");

  const shell = document.createElement("div");
  shell.className = "demo-shell";
  const hosted = (LOGMESH_DEMO.hostedUrl || "").trim();
  const src = hosted || LOGMESH_DEMO.localUrl;
  shell.innerHTML = `
    <header class="demo-bar">
      <p>logmesh · real viewer</p>
      <div class="demo-actions">
        <button type="button" data-demo="full">fullscreen</button>
        <a class="demo-open" data-demo="open" href="${src}" target="_blank" rel="noopener noreferrer">open</a>
        <button type="button" data-demo="close">close</button>
      </div>
    </header>
    <p class="demo-note">The embedded app is the logmesh build. It opens the 50,000-line sample in the browser. <a href="${LOGMESH_DEMO.repo}" target="_blank" rel="noopener noreferrer">Realgee0309/logmesh</a></p>
    <iframe class="demo-frame" title="logmesh log and trace viewer" src="${src}"></iframe>
  `;
  root.append(shell);

  const frame = shell.querySelector(".demo-frame");
  const loadSample = () => {
    let tries = 0;
    const tick = () => {
      tries += 1;
      try {
        const doc = frame.contentDocument;
        const button = doc && [...doc.querySelectorAll("button")].find((item) => /sample log/i.test(item.textContent || ""));
        if (button) {
          button.click();
          return;
        }
        if (doc?.querySelector("[data-line], .lm-row, canvas")) return;
      } catch {
        return;
      }
      if (tries < 40) window.setTimeout(tick, 150);
    };
    tick();
  };
  frame.addEventListener("load", loadSample);

  shell.querySelector("[data-demo=full]").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else root.requestFullscreen?.().catch(() => root.classList.add("is-full"));
  });
  shell.querySelector("[data-demo=close]").addEventListener("click", () => {
    closeDemo(root);
    options.onClose?.();
  });

  return {
    close() {
      closeDemo(root);
    },
  };
}

function closeDemo(root) {
  if (!root) return;
  root.hidden = true;
  root.classList.remove("is-open", "is-full");
  root.replaceChildren();
  if (document.fullscreenElement) document.exitFullscreen?.();
}
