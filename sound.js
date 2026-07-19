/* StrydeSync — Web Audio sound design (no external files) */
window.StrydeSound = (() => {
  let ctx = null;
  let enabled = false;
  let master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone({ freq = 440, type = "sine", dur = 0.12, gain = 0.3, slide = 0, delay = 0 }) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst({ dur = 0.08, gain = 0.12 }) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    const n = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, n, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource();
    const g = c.createGain();
    const filter = c.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 800;
    src.buffer = buffer;
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start();
  }

  const api = {
    isEnabled() {
      return enabled;
    },
    setEnabled(v) {
      enabled = !!v;
      if (enabled) ensure();
      try {
        localStorage.setItem("stryde-sound", enabled ? "1" : "0");
      } catch (_) {}
      return enabled;
    },
    toggle() {
      return api.setEnabled(!enabled);
    },
    restore() {
      try {
        enabled = localStorage.getItem("stryde-sound") === "1";
      } catch (_) {
        enabled = false;
      }
      return enabled;
    },
    unlock() {
      ensure();
    },
    // Sound palette
    hover() {
      tone({ freq: 880, type: "sine", dur: 0.05, gain: 0.08 });
    },
    click() {
      tone({ freq: 520, type: "triangle", dur: 0.07, gain: 0.18 });
      tone({ freq: 780, type: "sine", dur: 0.05, gain: 0.1, delay: 0.02 });
    },
    whoosh() {
      noiseBurst({ dur: 0.15, gain: 0.1 });
      tone({ freq: 220, type: "sawtooth", dur: 0.18, gain: 0.06, slide: 280 });
    },
    addToCart() {
      tone({ freq: 392, type: "sine", dur: 0.1, gain: 0.2 });
      tone({ freq: 523, type: "sine", dur: 0.12, gain: 0.18, delay: 0.07 });
      tone({ freq: 659, type: "triangle", dur: 0.16, gain: 0.14, delay: 0.14 });
    },
    remove() {
      tone({ freq: 400, type: "triangle", dur: 0.1, gain: 0.15, slide: -180 });
    },
    open() {
      tone({ freq: 300, type: "sine", dur: 0.12, gain: 0.12, slide: 200 });
      noiseBurst({ dur: 0.08, gain: 0.06 });
    },
    close() {
      tone({ freq: 500, type: "sine", dur: 0.1, gain: 0.1, slide: -220 });
    },
    success() {
      [523, 659, 784, 1046].forEach((f, i) => {
        tone({ freq: f, type: "sine", dur: 0.22, gain: 0.14, delay: i * 0.08 });
      });
    },
    colorSync() {
      tone({ freq: 440, type: "sine", dur: 0.1, gain: 0.12, slide: 120 });
      tone({ freq: 660, type: "triangle", dur: 0.14, gain: 0.1, delay: 0.05 });
    },
    checkout() {
      api.success();
    },
  };

  return api;
})();
