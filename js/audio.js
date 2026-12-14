/* Suoni sintetizzati con Web Audio: niente file da scaricare.
   Su iPad l'audio parte solo dopo il primo tocco (unlock). */
(function () {
  let ctx = null, master = null, noiseBuf = null;
  let snoreTimer = null, snoreNodes = null;

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.7;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) { // rumore "marrone", più morbido del bianco
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = last * 3.5;
      }
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function noise(dur, filterType, freq, q) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filterType; f.frequency.value = freq; f.Q.value = q || 1;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
    src.stop(ctx.currentTime + dur + 0.1);
    return { src, f, g };
  }

  function tone(type, f0, f1, dur, vol, when) {
    const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  /* Un respiro di russata: inspirazione ruvida, espirazione morbida */
  function snoreBreath() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const n = noise(2.4, 'lowpass', 380, 6);
    n.g.gain.setValueAtTime(0, t);
    n.g.gain.linearRampToValueAtTime(0.55, t + 0.9);
    n.g.gain.linearRampToValueAtTime(0.0, t + 1.15);
    n.g.gain.linearRampToValueAtTime(0.18, t + 1.5);
    n.g.gain.linearRampToValueAtTime(0.0, t + 2.3);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 52;
    const of = ctx.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 160;
    const og = ctx.createGain(); og.gain.value = 0;
    o.connect(of); of.connect(og); og.connect(master);
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(0.35, t + 0.85);
    og.gain.linearRampToValueAtTime(0, t + 1.1);
    o.start(t); o.stop(t + 1.2);
  }

  const Sound = {
    unlock,
    startSnore() {
      if (!ctx || snoreTimer) return;
      snoreBreath();
      snoreTimer = setInterval(snoreBreath, 2600);
    },
    stopSnore() {
      clearInterval(snoreTimer); snoreTimer = null;
    },
    /* "Mmh?" il drago si sta svegliando */
    stirring() {
      if (!ctx) return;
      tone('sawtooth', 110, 190, 0.5, 0.18);
      tone('sine', 220, 330, 0.5, 0.12);
    },
    /* sbuffo nel sonno, falso allarme */
    snort() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [0, 0.18].forEach(dt => {
        const n = noise(0.3, 'bandpass', 420, 2);
        n.g.gain.setValueAtTime(0, t + dt);
        n.g.gain.linearRampToValueAtTime(0.9, t + dt + 0.03);
        n.g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.16);
      });
    },
    /* occhi aperti */
    awake() {
      if (!ctx) return;
      tone('triangle', 660, 660, 0.12, 0.25);
      tone('triangle', 880, 880, 0.18, 0.25, 0.12);
    },
    yawn() {
      if (!ctx) return;
      tone('sawtooth', 240, 90, 1.0, 0.12);
    },
    /* nuvola di fumo, mai minacciosa */
    puff() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const n = noise(0.8, 'lowpass', 2400, 1);
      n.f.frequency.setValueAtTime(2400, t);
      n.f.frequency.exponentialRampToValueAtTime(200, t + 0.7);
      n.g.gain.setValueAtTime(0, t);
      n.g.gain.linearRampToValueAtTime(0.8, t + 0.05);
      n.g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
      tone('sine', 520, 260, 0.35, 0.15, 0.3); // un "boing" buffo
    },
    step() {
      if (!ctx) return;
      tone('triangle', 190 + Math.random() * 40, 120, 0.07, 0.08);
    },
    gem() {
      if (!ctx) return;
      [880, 1175, 1568, 2093].forEach((f, i) => tone('sine', f, f, 0.35, 0.18, i * 0.09));
    },
    fanfare() {
      if (!ctx) return;
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.28, 0.2, i * 0.14));
    },
    tap() {
      if (!ctx) return;
      tone('sine', 600, 900, 0.08, 0.12);
    }
  };

  window.Sound = Sound;
})();
