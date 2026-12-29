function audioContext() {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function createSound(options = {}) {
  const reduced = !!options.reduced;
  let ctx = null;
  let master = null;
  let enabled = false;
  let unlocked = false;
  let lastAuto = 0;
  let lastDetent = 0;

  function ensure() {
    if (ctx && master) return ctx;
    ctx = audioContext();
    if (!ctx) return null;
    try {
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      return ctx;
    } catch {
      ctx = null;
      master = null;
      return null;
    }
  }

  function ready() {
    return enabled && unlocked && ctx && master && ctx.state === "running";
  }

  async function unlock() {
    const audio = ensure();
    if (!audio || !master) return false;
    try {
      if (audio.state === "suspended") await audio.resume();
      unlocked = audio.state === "running";
      master.gain.cancelScheduledValues(audio.currentTime);
      master.gain.setTargetAtTime(enabled ? 1 : 0, audio.currentTime, 0.015);
      return unlocked;
    } catch {
      unlocked = false;
      return false;
    }
  }

  function setEnabled(on) {
    enabled = !!on;
    if (enabled) unlock();
    else if (master && ctx) {
      try {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      } catch {
        /* headless or closed context */
      }
    }
    return enabled;
  }

  function tone({ freq, endFreq, dur, gain, type = "sine", delay = 0 }, retried = false) {
    if (!enabled) return;
    if (!ready()) {
      if (retried) return;
      unlock().then(() => {
        if (ready()) tone({ freq, endFreq, dur, gain, type, delay }, true);
      });
      return;
    }
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.exponentialRampToValueAtTime(gain, now + 0.006);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(amp);
      amp.connect(master);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      /* ignore playback failures */
    }
  }

  function click(kind = "user") {
    if (!enabled) return;
    if (kind === "auto") {
      if (reduced) return;
      const now = performance.now();
      if (now - lastAuto < 48) return;
      lastAuto = now;
    }
    const gain = kind === "auto" ? 0.012 : 0.028;
    tone({ freq: kind === "auto" ? 1480 : 1760, endFreq: 420, dur: 0.028, gain, type: "triangle" });
  }

  function detent() {
    if (!enabled) return;
    const now = performance.now();
    if (now - lastDetent < 70) return;
    lastDetent = now;
    tone({ freq: 640, endFreq: 520, dur: 0.04, gain: reduced ? 0.018 : 0.032, type: "sine" });
  }

  function theme() {
    tone({ freq: 392, dur: 0.07, gain: 0.03, type: "sine" });
    tone({ freq: 587, dur: 0.09, gain: 0.024, type: "sine", delay: 0.05 });
  }

  function burst() {
    if (reduced) {
      tone({ freq: 240, endFreq: 360, dur: 0.08, gain: 0.02, type: "sine" });
      return;
    }
    tone({ freq: 160, endFreq: 480, dur: 0.16, gain: 0.034, type: "sawtooth" });
    tone({ freq: 720, endFreq: 240, dur: 0.12, gain: 0.016, type: "triangle", delay: 0.04 });
  }

  function xray() {
    tone({ freq: 880, endFreq: 660, dur: 0.05, gain: 0.026, type: "square" });
  }

  function interact() {
    tone({ freq: 520, endFreq: 740, dur: 0.06, gain: 0.024, type: "triangle" });
  }

  function fault() {
    tone({ freq: 220, endFreq: 140, dur: 0.09, gain: 0.028, type: "sawtooth" });
  }

  function restore() {
    tone({ freq: 360, endFreq: 620, dur: 0.08, gain: 0.022, type: "sine" });
  }

  function explode() {
    tone({ freq: 180, endFreq: 320, dur: 0.12, gain: 0.02, type: "sine" });
    tone({ freq: 640, endFreq: 420, dur: 0.1, gain: 0.016, type: "triangle", delay: 0.04 });
  }

  function ripple() {
    tone({ freq: 240, endFreq: 520, dur: 0.16, gain: 0.02, type: "sine" });
  }

  function zoom() {
    tone({ freq: 180, endFreq: 420, dur: 0.14, gain: 0.022, type: "triangle" });
  }

  function pulse() {
    tone({ freq: 740, endFreq: 420, dur: 0.08, gain: 0.016, type: "sine" });
  }

  function rewind() {
    tone({ freq: 520, endFreq: 260, dur: 0.1, gain: 0.018, type: "triangle" });
  }

  function desk() {
    tone({ freq: 140, endFreq: 280, dur: 0.18, gain: 0.02, type: "sine" });
  }

  return {
    unlock,
    setEnabled,
    isEnabled: () => enabled,
    click,
    detent,
    theme,
    burst,
    xray,
    interact,
    fault,
    restore,
    explode,
    ripple,
    zoom,
    pulse,
    rewind,
    desk,
  };
}
