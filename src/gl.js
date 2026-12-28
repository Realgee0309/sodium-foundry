import * as THREE from "three";

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  uniform vec2 uLag;
  uniform float uHeat;
  uniform float uScene;
  uniform float uMotion;
  uniform float uBank;
  uniform float uSpeed;
  uniform float uTheme;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  float sceneWeight(float index) {
    return 1.0 - smoothstep(0.0, 0.85, abs(uScene - index));
  }

  void main() {
    vec2 uv = vUv;
    vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
    vec2 p = (uv - 0.5) * aspect;
    vec2 m = (uMouse - 0.5) * aspect;
    vec2 lag = (uLag - 0.5) * aspect;

    float t = uTime * 0.07 * uMotion;
    float dist = length(p - m);
    float haze = fbm(p * 4.0 + vec2(t, -t * 0.7));
    vec2 warped = p + vec2(haze - 0.5, fbm(p * 4.0 - t) - 0.5) * (0.012 + uHeat * 0.03) * exp(-dist * 2.2) * uMotion;

    float n = fbm(warped * 2.4 + vec2(t, -t * 0.55));
    float n2 = fbm(warped * 6.2 - vec2(t * 0.35, t));
    float distLag = length(warped - lag);

    float lamp = exp(-dist * (2.15 - uHeat * 0.7)) * (0.26 + uHeat * 0.62);
    float after = exp(-distLag * 3.1) * (0.1 + uHeat * 0.26 + uSpeed * 0.08);
    float core = exp(-dist * 18.0) * (0.32 + uHeat * 0.9);
    float cone = exp(-dist * 1.15) * smoothstep(0.95, 0.05, abs((warped.y - m.y) - (warped.x - m.x) * 0.15));

    vec3 night = vec3(0.043, 0.034, 0.028);
    vec3 ember = vec3(0.18, 0.07, 0.02);
    vec3 sodium = vec3(1.0, 0.55, 0.18);
    vec3 whitehot = vec3(1.0, 0.86, 0.62);
    if (uTheme > 0.5 && uTheme < 1.5) {
      night = vec3(0.035, 0.04, 0.046);
      ember = vec3(0.08, 0.07, 0.06);
      sodium = vec3(0.83, 0.5, 0.34);
      whitehot = vec3(0.92, 0.86, 0.78);
    } else if (uTheme >= 1.5) {
      night = vec3(0.055, 0.04, 0.026);
      ember = vec3(0.16, 0.1, 0.04);
      sodium = vec3(0.9, 0.68, 0.32);
      whitehot = vec3(0.98, 0.9, 0.7);
    }

    vec3 col = night;
    col += ember * n * 0.5;
    col += vec3(0.045, 0.028, 0.018) * n2;

    float course = abs(fract((warped.y + 0.5) * 7.0) - 0.5);
    float brick = smoothstep(0.46, 0.5, course);
    col += vec3(0.07, 0.035, 0.015) * brick * (0.25 + lamp * 1.4);

    float ignition = sceneWeight(0.0);
    float chase = sceneWeight(1.0);
    float proof = sceneWeight(2.0);
    float pour = sceneWeight(3.0);
    float banked = sceneWeight(4.0);

    vec2 crucible = vec2(0.42, 0.02);
    float bowl = exp(-length(warped - crucible) * 3.4);
    col += sodium * bowl * (0.18 + 0.12 * sin(uTime * 1.4 * uMotion)) * ignition * (0.55 + uHeat);

    float floorGlow = exp(-abs(warped.y + 0.38) * 7.0) * (0.5 + n);
    col += sodium * floorGlow * pour * (0.08 + uHeat * 0.16);

    vec2 cell = abs(fract(warped * vec2(9.0, 6.0)) - 0.5);
    float grid = smoothstep(0.48, 0.5, max(cell.x, cell.y));
    col += sodium * grid * chase * 0.035 * (0.4 + lamp);

    col += whitehot * cone * proof * 0.08;
    col += sodium * lamp;
    col += vec3(1.0, 0.38, 0.08) * after;
    col += whitehot * core;

    float vig = smoothstep(1.35, 0.18, length(warped));
    col *= mix(0.55, 1.0, vig);

    float edge = smoothstep(0.15, 1.05, length(warped));
    col *= mix(1.0, 1.0 - edge * 0.72, max(uBank, banked));
    col *= mix(1.0, 0.22, uBank);
    col = mix(col, col * vec3(0.72, 0.8, 0.92), uBank * 0.4);

    float g = hash(uv * uRes + uTime) * 0.03;
    col += g;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function makePoints(count, sizeBase) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 2.4;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 2.4;
    positions[i * 3 + 2] = Math.random();
    seeds[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  return { geo, sizeBase };
}

export function createFoundryGL(canvas, { reducedMotion, isMobile }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x0b0908, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uLag: { value: new THREE.Vector2(0.5, 0.5) },
    uHeat: { value: 0.15 },
    uScene: { value: 0 },
    uMotion: { value: reducedMotion ? 0 : 1 },
    uBank: { value: 0 },
    uSpeed: { value: 0 },
    uTheme: { value: 0 },
  };

  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthWrite: false,
      depthTest: false,
    })
  );
  scene.add(quad);

  const dustCount = reducedMotion ? 70 : isMobile ? 280 : 780;
  const emberCount = reducedMotion ? 16 : isMobile ? 36 : 90;
  const dust = makePoints(dustCount);
  const embers = makePoints(emberCount);

  const pointUniforms = () => ({
    uTime: uniforms.uTime,
    uMouse: uniforms.uMouse,
    uHeat: uniforms.uHeat,
    uMotion: uniforms.uMotion,
    uBank: uniforms.uBank,
    uSpeed: uniforms.uSpeed,
    uPixelRatio: { value: 1 },
    uKind: { value: 0 },
  });

  const pointVert = /* glsl */ `
    attribute float aSeed;
    uniform float uTime;
    uniform vec2 uMouse;
    uniform float uHeat;
    uniform float uMotion;
    uniform float uSpeed;
    uniform float uPixelRatio;
    uniform float uKind;
    varying float vAlpha;
    varying float vKind;
    void main() {
      vec3 p = position;
      float t = uTime * uMotion;
      float rise = mix(0.035, 0.09, uKind) + aSeed * 0.05;
      p.x += sin(t * (0.25 + aSeed) + aSeed * 14.0) * mix(0.03, 0.07, uKind);
      p.y += mod(t * rise + aSeed, 2.4) - 1.2;
      p.y -= uKind * (1.0 - uMotion) * 0.0;
      vec2 m = uMouse * 2.0 - 1.0;
      vec2 delta = p.xy - m;
      float d = length(delta);
      vec2 dir = delta / max(d, 0.0001);
      float pull = smoothstep(0.55, 0.0, d);
      p.xy += dir * pull * mix(-0.05, 0.12, clamp(uSpeed, 0.0, 1.0));
      p.xy -= dir * pull * (1.0 - clamp(uSpeed, 0.0, 1.0)) * 0.04 * uHeat;
      vAlpha = (0.12 + uHeat * 0.75) * (0.3 + aSeed) * mix(1.0, 1.35, uKind);
      vKind = uKind;
      gl_Position = vec4(p.xy, 0.0, 1.0);
      gl_PointSize = (mix(1.2, 2.4, uKind) + aSeed * mix(2.2, 4.2, uKind) + uHeat * 2.2) * uPixelRatio;
    }
  `;

  const pointFrag = /* glsl */ `
    precision highp float;
    uniform float uBank;
    varying float vAlpha;
    varying float vKind;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float d = length(c);
      if (d > 0.5) discard;
      float glow = smoothstep(0.5, 0.0, d);
      vec3 col = mix(vec3(1.0, 0.42, 0.1), vec3(1.0, 0.88, 0.64), glow);
      col = mix(col, vec3(1.0, 0.62, 0.22), vKind * 0.4);
      gl_FragColor = vec4(col, glow * vAlpha * (1.0 - uBank * 0.82));
    }
  `;

  function makeMaterial(kind) {
    const uniformsLocal = pointUniforms();
    uniformsLocal.uKind.value = kind;
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: uniformsLocal,
      vertexShader: pointVert,
      fragmentShader: pointFrag,
    });
  }

  const dustMat = makeMaterial(0);
  const emberMat = makeMaterial(1);
  scene.add(new THREE.Points(dust.geo, dustMat));
  scene.add(new THREE.Points(embers.geo, emberMat));

  const burstCount = reducedMotion ? 0 : 96;
  const burstPos = new Float32Array(Math.max(burstCount, 1) * 3);
  const burstVel = new Float32Array(Math.max(burstCount, 1) * 3);
  const burstLife = new Float32Array(Math.max(burstCount, 1));
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPos, 3));
  burstGeo.setAttribute("aLife", new THREE.BufferAttribute(burstLife, 1));
  const burstMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uPixelRatio: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aLife;
      uniform float uPixelRatio;
      varying float vLife;
      void main() {
        vLife = aLife;
        gl_Position = vec4(position.xy, 0.0, 1.0);
        gl_PointSize = (2.0 + aLife * 7.0) * uPixelRatio;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying float vLife;
      void main() {
        if (vLife <= 0.0) discard;
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(1.0, 0.72, 0.38, glow * vLife);
      }
    `,
  });
  const bursts = new THREE.Points(burstGeo, burstMat);
  scene.add(bursts);
  let burstCursor = 0;

  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, lx: 0.5, ly: 0.5 };
  let heat = 0.15;
  let targetHeat = 0.15;
  let sceneIndex = 0;
  let sceneTarget = 0;
  let bank = 0;
  let targetBank = 0;
  let speed = 0;
  let targetSpeed = 0;
  let running = true;
  let raf = 0;
  const clock = new THREE.Clock();

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w * pr, h * pr);
    dustMat.uniforms.uPixelRatio.value = pr;
    emberMat.uniforms.uPixelRatio.value = pr;
    burstMat.uniforms.uPixelRatio.value = pr;
  }

  function setPointer(nx, ny, pointerSpeed = 0) {
    mouse.tx = nx;
    mouse.ty = 1 - ny;
    targetSpeed = Math.min(1, pointerSpeed / 40);
  }

  function setHeat(v) {
    targetHeat = Math.max(0, Math.min(1, v));
  }

  function setScene(i) {
    sceneTarget = i;
  }

  function setBank(v) {
    targetBank = v;
  }

  function setTheme(name) {
    uniforms.uTheme.value = name === "slag" ? 1 : name === "tea" ? 2 : 0;
  }

  function burst(nx, ny) {
    if (!burstCount || reducedMotion) return;
    const x = nx * 2 - 1;
    const y = (1 - ny) * 2 - 1;
    for (let n = 0; n < 14; n++) {
      const i = burstCursor % burstCount;
      burstCursor += 1;
      const angle = Math.random() * Math.PI * 2;
      const mag = 0.004 + Math.random() * 0.012;
      burstPos[i * 3] = x;
      burstPos[i * 3 + 1] = y;
      burstPos[i * 3 + 2] = 0;
      burstVel[i * 3] = Math.cos(angle) * mag;
      burstVel[i * 3 + 1] = Math.sin(angle) * mag + 0.004;
      burstLife[i] = 1;
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstGeo.attributes.aLife.needsUpdate = true;
  }

  function stepBursts() {
    if (!burstCount) return;
    for (let i = 0; i < burstCount; i++) {
      if (burstLife[i] <= 0) continue;
      burstLife[i] -= 0.028;
      burstPos[i * 3] += burstVel[i * 3];
      burstPos[i * 3 + 1] += burstVel[i * 3 + 1];
      burstVel[i * 3 + 1] -= 0.00035;
      if (burstLife[i] < 0) burstLife[i] = 0;
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstGeo.attributes.aLife.needsUpdate = true;
  }

  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const t = clock.getElapsedTime();
    const follow = reducedMotion ? 1 : 0.08;
    mouse.x += (mouse.tx - mouse.x) * follow;
    mouse.y += (mouse.ty - mouse.y) * follow;
    mouse.lx += (mouse.x - mouse.lx) * (reducedMotion ? 1 : 0.035);
    mouse.ly += (mouse.y - mouse.ly) * (reducedMotion ? 1 : 0.035);
    heat += (targetHeat - heat) * 0.05;
    bank += (targetBank - bank) * (reducedMotion ? 1 : 0.045);
    sceneIndex += (sceneTarget - sceneIndex) * (reducedMotion ? 1 : 0.06);
    speed += (targetSpeed - speed) * 0.12;
    targetSpeed *= 0.9;
    uniforms.uTime.value = t;
    uniforms.uMouse.value.set(mouse.x, mouse.y);
    uniforms.uLag.value.set(mouse.lx, mouse.ly);
    uniforms.uHeat.value = heat;
    uniforms.uScene.value = sceneIndex;
    uniforms.uBank.value = bank;
    uniforms.uSpeed.value = speed;
    stepBursts();
    renderer.render(scene, camera);
  }

  function onVis() {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      clock.getDelta();
      frame();
    }
  }

  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVis);
  frame();

  return {
    setPointer,
    setHeat,
    setScene,
    setBank,
    setTheme,
    burst,
    getHeat: () => heat,
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
      dust.geo.dispose();
      embers.geo.dispose();
      burstGeo.dispose();
      dustMat.dispose();
      emberMat.dispose();
      burstMat.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
      renderer.dispose();
    },
  };
}
