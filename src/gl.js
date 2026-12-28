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

  void main() {
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    vec2 lag = (uLag - 0.5) * vec2(uRes.x / uRes.y, 1.0);

    float t = uTime * 0.07 * uMotion;
    vec2 warp = p + vec2(fbm(p * 3.0 + t), fbm(p * 3.0 - t)) * 0.035 * uHeat * uMotion;
    float n = fbm(warp * 2.6 + vec2(t, -t * 0.6));
    float n2 = fbm(p * 5.5 - vec2(t * 0.4, t));

    float dist = length(p - m);
    float distLag = length(p - lag);
    float lamp = exp(-dist * (2.4 - uHeat * 0.8)) * (0.28 + uHeat * 0.55);
    float after = exp(-distLag * 3.4) * (0.12 + uHeat * 0.28);
    float core = exp(-dist * 16.0) * (0.35 + uHeat * 0.8);

    vec3 night = vec3(0.043, 0.034, 0.028);
    vec3 ember = vec3(0.18, 0.07, 0.02);
    vec3 sodium = vec3(1.0, 0.55, 0.18);
    vec3 whitehot = vec3(1.0, 0.86, 0.62);

    vec3 col = night;
    col += ember * n * 0.55;
    col += vec3(0.05, 0.03, 0.02) * n2;

    float floorLine = abs(p.y + 0.42 + sin(p.x * 2.0 + t) * 0.01);
    col += sodium * 0.015 * smoothstep(0.02, 0.0, floorLine);

    float ring = abs(length(p * vec2(1.0, 1.15)) - (0.28 + uScene * 0.04));
    col += sodium * 0.045 * smoothstep(0.03, 0.0, ring) * (0.4 + uHeat);

    col += sodium * lamp;
    col += vec3(1.0, 0.38, 0.08) * after;
    col += whitehot * core;

    float vig = smoothstep(1.35, 0.18, length(p));
    col *= mix(0.55, 1.0, vig);

    col *= mix(1.0, 0.16, uBank);
    col = mix(col, col * vec3(0.7, 0.78, 0.9), uBank * 0.35);

    float g = hash(uv * uRes + uTime) * 0.035;
    col += g;

    gl_FragColor = vec4(col, 1.0);
  }
`;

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

  const count = reducedMotion ? 80 : isMobile ? 420 : 1100;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 2.4;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 2.4;
    positions[i * 3 + 2] = Math.random();
    seeds[i] = Math.random();
  }

  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  sparkGeo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

  const sparkMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: uniforms.uTime,
      uMouse: uniforms.uMouse,
      uHeat: uniforms.uHeat,
      uMotion: uniforms.uMotion,
      uBank: uniforms.uBank,
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uHeat;
      uniform float uMotion;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float t = uTime * uMotion;
        p.x += sin(t * (0.3 + aSeed) + aSeed * 12.0) * 0.04;
        p.y += mod(t * (0.04 + aSeed * 0.08) + aSeed, 2.4) - 1.2;
        vec2 m = uMouse * 2.0 - 1.0;
        float d = distance(p.xy, m);
        p.xy += normalize(p.xy - m + 0.0001) * smoothstep(0.45, 0.0, d) * 0.08;
        vAlpha = (0.15 + uHeat * 0.7) * (0.35 + aSeed);
        gl_Position = vec4(p.xy, 0.0, 1.0);
        gl_PointSize = (1.4 + aSeed * 2.8 + uHeat * 2.0) * uPixelRatio;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uBank;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.0, d);
        vec3 col = mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.86, 0.6), glow);
        gl_FragColor = vec4(col, glow * vAlpha * (1.0 - uBank * 0.85));
      }
    `,
  });

  const sparks = new THREE.Points(sparkGeo, sparkMat);
  scene.add(sparks);

  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, lx: 0.5, ly: 0.5 };
  let heat = 0.15;
  let targetHeat = 0.15;
  let sceneIndex = 0;
  let bank = 0;
  let targetBank = 0;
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
    sparkMat.uniforms.uPixelRatio.value = pr;
  }

  function setPointer(nx, ny) {
    mouse.tx = nx;
    mouse.ty = 1 - ny;
  }

  function setHeat(v) {
    targetHeat = Math.max(0, Math.min(1, v));
  }

  function setScene(i) {
    sceneIndex = i;
  }

  function setBank(v) {
    targetBank = v;
  }

  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const t = clock.getElapsedTime();
    mouse.x += (mouse.tx - mouse.x) * 0.08;
    mouse.y += (mouse.ty - mouse.y) * 0.08;
    mouse.lx += (mouse.x - mouse.lx) * 0.035;
    mouse.ly += (mouse.y - mouse.ly) * 0.035;
    heat += (targetHeat - heat) * 0.05;
    bank += (targetBank - bank) * 0.04;
    uniforms.uTime.value = t;
    uniforms.uMouse.value.set(mouse.x, mouse.y);
    uniforms.uLag.value.set(mouse.lx, mouse.ly);
    uniforms.uHeat.value = heat;
    uniforms.uScene.value = sceneIndex;
    uniforms.uBank.value = bank;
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
    getHeat: () => heat,
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
      sparkGeo.dispose();
      sparkMat.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
      renderer.dispose();
    },
  };
}
