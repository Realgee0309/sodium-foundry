function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
  return shader;
}

export function mountDeskIntro(root, options = {}) {
  const reduced = !!options.reduced;
  const light = !!options.light;
  const canvas = root.querySelector("canvas");
  const fallback = root.querySelector(".desk-fallback");
  const skip = root.querySelector("[data-desk=skip]");
  let done = false;
  let frame = 0;
  let start = 0;
  let pushing = false;
  let pushAt = 0;

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    root.hidden = true;
    root.classList.remove("is-on", "is-push");
    options.onDone?.();
  }

  function skipIntro() {
    finish();
  }

  function beginPush() {
    if (done || pushing) return;
    pushing = true;
    pushAt = performance.now();
    root.classList.add("is-push");
  }

  skip?.addEventListener("click", skipIntro);
  root.addEventListener("click", (event) => {
    if (event.target.closest("[data-desk=skip]")) return;
    beginPush();
  });

  if (reduced) {
    finish();
    return { skip: skipIntro, finish };
  }

  root.hidden = false;
  root.classList.add("is-on");

  function useFallback() {
    fallback.hidden = false;
    canvas.hidden = true;
    root.classList.add("is-fallback");
    window.setTimeout(beginPush, light ? 900 : 1400);
    window.setTimeout(finish, light ? 1700 : 2300);
  }

  const useGl = !light && webglAvailable() && canvas;
  if (!useGl) {
    useFallback();
    return { skip: skipIntro, finish };
  }

  fallback.hidden = true;
  canvas.hidden = false;
  const gl = canvas.getContext("webgl", { antialias: true, alpha: false, preserveDrawingBuffer: true });
  if (!gl) {
    useFallback();
    return { skip: skipIntro, finish };
  }

  const vs = `
    attribute vec3 position;
    attribute float shade;
    uniform mat4 mvp;
    varying float vShade;
    void main() {
      vShade = shade;
      gl_Position = mvp * vec4(position, 1.0);
    }
  `;
  const fs = `
    precision mediump float;
    uniform vec3 color;
    varying float vShade;
    void main() { gl_FragColor = vec4(color * vShade, 1.0); }
  `;
  const vert = compile(gl, gl.VERTEX_SHADER, vs);
  const frag = compile(gl, gl.FRAGMENT_SHADER, fs);
  const program = gl.createProgram();
  if (!vert || !frag) {
    useFallback();
    return { skip: skipIntro, finish };
  }
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    useFallback();
    return { skip: skipIntro, finish };
  }
  gl.useProgram(program);
  const loc = gl.getAttribLocation(program, "position");
  const shadeLoc = gl.getAttribLocation(program, "shade");
  const mvpLoc = gl.getUniformLocation(program, "mvp");
  const colorLoc = gl.getUniformLocation(program, "color");

  function box(w, h, d) {
    const x = w / 2;
    const y = h / 2;
    const z = d / 2;
    const faces = [
      { shade: 1.08, pts: [-x, -y, z, x, -y, z, x, y, z, -x, y, z] },
      { shade: 0.52, pts: [-x, -y, -z, -x, y, -z, x, y, -z, x, -y, -z] },
      { shade: 1.22, pts: [-x, y, -z, -x, y, z, x, y, z, x, y, -z] },
      { shade: 0.62, pts: [-x, -y, -z, x, -y, -z, x, -y, z, -x, -y, z] },
      { shade: 0.86, pts: [x, -y, -z, x, y, -z, x, y, z, x, -y, z] },
      { shade: 0.7, pts: [-x, -y, -z, -x, -y, z, -x, y, z, -x, y, -z] },
    ];
    const data = [];
    faces.forEach((face) => {
      [0, 1, 2, 0, 2, 3].forEach((i) => {
        data.push(face.pts[i * 3], face.pts[i * 3 + 1], face.pts[i * 3 + 2], face.shade);
      });
    });
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return { buffer, count: data.length / 4 };
  }

  const meshes = {
    floor: box(8, 0.04, 8),
    desk: box(2.6, 0.08, 1.35),
    leg: box(0.08, 0.72, 0.08),
    monitor: box(1.28, 0.82, 0.07),
    screen: box(1.12, 0.66, 0.02),
    stand: box(0.1, 0.32, 0.1),
    base: box(0.48, 0.045, 0.26),
    keys: box(0.78, 0.045, 0.28),
    keycap: box(0.07, 0.02, 0.07),
    lamp: box(0.08, 0.42, 0.08),
    shade: box(0.28, 0.08, 0.22),
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(root.clientWidth * dpr));
    const h = Math.max(1, Math.floor(root.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c += 1) {
      for (let r = 0; r < 4; r += 1) {
        out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function perspective(aspect) {
    const f = 1.35;
    const near = 0.08;
    const far = 24;
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) / (near - far), -1,
      0, 0, (2 * far * near) / (near - far), 0,
    ]);
  }

  function translate(x, y, z) {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  }

  function drawMesh(mesh, model, color, proj) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(shadeLoc);
    gl.vertexAttribPointer(shadeLoc, 1, gl.FLOAT, false, 16, 12);
    gl.uniformMatrix4fv(mvpLoc, false, mul(proj, model));
    gl.uniform3fv(colorLoc, color);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  function frameDraw(now) {
    if (done) return;
    if (!start) start = now;
    resize();
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.025, 0.035, 0.045, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const aspect = canvas.width / Math.max(1, canvas.height);
    const proj = perspective(aspect);
    const idle = Math.min(1, (now - start) / 1100);
    const push = pushing ? Math.min(1, (now - pushAt) / 780) : 0;
    const ease = push * push * (3 - 2 * push);
    const sway = Math.sin(now / 1400) * 0.04 * (1 - ease);
    const camZ = 3.35 - idle * 0.22 - ease * 2.55;
    const camY = 0.98 - ease * 0.08;
    const view = translate(sway, -camY, -camZ);
    const scene = (model) => mul(view, model);

    drawMesh(meshes.floor, scene(translate(0, -0.02, 0.4)), [0.06, 0.07, 0.08], proj);
    drawMesh(meshes.desk, scene(translate(0, 0.36, 0)), [0.18, 0.14, 0.11], proj);
    [[-1.12, -0.52], [1.12, -0.52], [-1.12, 0.52], [1.12, 0.52]].forEach(([x, z]) => {
      drawMesh(meshes.leg, scene(translate(x, 0, z)), [0.1, 0.08, 0.07], proj);
    });
    drawMesh(meshes.stand, scene(translate(0, 0.54, -0.2)), [0.2, 0.22, 0.24], proj);
    drawMesh(meshes.base, scene(translate(0, 0.4, -0.12)), [0.16, 0.18, 0.2], proj);
    drawMesh(meshes.monitor, scene(translate(0, 1.02, -0.24)), [0.08, 0.09, 0.11], proj);
    const glow = 0.72 + Math.sin(now / 380) * 0.08;
    drawMesh(meshes.screen, scene(translate(0, 1.02, -0.19)), [0.28 * glow, 0.78 * glow, 0.7 * glow], proj);
    drawMesh(meshes.keys, scene(translate(0.02, 0.43, 0.32)), [0.12, 0.13, 0.15], proj);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        drawMesh(meshes.keycap, scene(translate(-0.28 + col * 0.085, 0.46, 0.22 + row * 0.08)), [0.22, 0.24, 0.26], proj);
      }
    }
    drawMesh(meshes.lamp, scene(translate(0.92, 0.58, -0.28)), [0.28, 0.24, 0.18], proj);
    drawMesh(meshes.shade, scene(translate(0.92, 0.82, -0.22)), [0.85, 0.62, 0.32], proj);

    if (!pushing && now - start > 1700) beginPush();
    if (pushing && now - pushAt > 820) {
      finish();
      return;
    }
    frame = requestAnimationFrame(frameDraw);
  }

  frame = requestAnimationFrame(frameDraw);
  return { skip: skipIntro, finish };
}
