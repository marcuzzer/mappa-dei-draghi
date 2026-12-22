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
    /* mattoncini per i suoni dei singoli giochi */
    tone(type, f0, f1, dur, vol, when) { if (ctx) tone(type, f0, f1, dur, vol, when); },
    noise(dur, type, freq, q, vol, attack, freqEnd) {
      if (!ctx) return;
      const t = ctx.currentTime, n = noise(dur, type, freq, q);
      n.g.gain.setValueAtTime(0, t);
      n.g.gain.linearRampToValueAtTime(vol, t + (attack || 0.02));
      n.g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      if (freqEnd) n.f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    },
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
    /* sbadiglio piccolo del cucciolo: l'ultima partita di oggi */
    cubYawn() {
      if (!ctx) return;
      tone('sine', 620, 330, 0.9, 0.12);
      tone('triangle', 1240, 660, 0.9, 0.03);
    },
    yawn() {
      if (!ctx) return;
      tone('sawtooth', 240, 90, 1.0, 0.12);
    },
    /* nuvoletta che spinge indietro: corta, morbida, sempre uguale (niente "boing") */
    puff() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const n = noise(0.6, 'lowpass', 1400, 1);
      n.f.frequency.setValueAtTime(1400, t);
      n.f.frequency.exponentialRampToValueAtTime(200, t + 0.5);
      n.g.gain.setValueAtTime(0, t);
      n.g.gain.linearRampToValueAtTime(0.45, t + 0.05);
      n.g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    },
    /* "mmh" basso e corto: il drago ha visto il cucciolo (22/12/2026, scena povera) */
    grumble() {
      if (!ctx) return;
      // assonnato, non severo; scende ed è corto, così non somiglia al "mmh?" della veglia, che sale
      tone('triangle', 150, 112, 0.24, 0.1);
      tone('sine', 300, 224, 0.24, 0.05);
    },
    /* nuvoletta più piccola e più piana del vecchio sbuffo */
    puffSoft() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const n = noise(0.45, 'lowpass', 900, 0.8);
      n.f.frequency.setValueAtTime(900, t);
      n.f.frequency.exponentialRampToValueAtTime(220, t + 0.4);
      n.g.gain.setValueAtTime(0, t);
      n.g.gain.linearRampToValueAtTime(0.22, t + 0.06);
      n.g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    },
    /* il cucciolo tossisce piano */
    cough() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [0, 0.24].forEach(dt => {
        const n = noise(0.2, 'bandpass', 650, 1.5);
        n.g.gain.setValueAtTime(0, t + dt);
        n.g.gain.linearRampToValueAtTime(0.22, t + dt + 0.02);
        n.g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.12);
      });
    },
    /* la bolla dal naso scoppia: il drago smette di dormire */
    pop() {
      if (!ctx) return;
      tone('sine', 600, 1500, 0.07, 0.25);
      const t = ctx.currentTime;
      const n = noise(0.06, 'highpass', 2500, 1);
      n.g.gain.setValueAtTime(0.3, t);
      n.g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    },
    /* "shh": il cucciolo fa la statua */
    shh() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const n = noise(0.5, 'highpass', 3200, 0.7);
      n.g.gain.setValueAtTime(0, t);
      n.g.gain.linearRampToValueAtTime(0.22, t + 0.08);
      n.g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    },
    /* "tuc": il cucciolo diventa un sasso */
    tuc() {
      if (!ctx) return;
      tone('triangle', 230, 110, 0.12, 0.28);
      tone('sine', 150, 90, 0.16, 0.2, 0.02);
    },
    /* "mmh?" il drago sveglio guarda in giro */
    hmm() {
      if (!ctx) return;
      tone('sawtooth', 120, 150, 0.7, 0.07);
      tone('sine', 240, 300, 0.7, 0.06);
    },
    /* "fiuu" di sollievo e scintille: il drago si riaddormenta e non l'ha visto */
    relief() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const n = noise(0.6, 'bandpass', 1400, 2);
      n.f.frequency.setValueAtTime(1500, t);
      n.f.frequency.exponentialRampToValueAtTime(450, t + 0.5);
      n.g.gain.setValueAtTime(0, t);
      n.g.gain.linearRampToValueAtTime(0.35, t + 0.06);
      n.g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      [1568, 2093, 2637].forEach((f, i) => tone('sine', f, f, 0.2, 0.08, 0.3 + i * 0.07));
    },
    /* saltello */
    hop() {
      if (!ctx) return;
      tone('triangle', 320, 560, 0.1, 0.1);
    },
    /* "wheee": il cucciolo torna al nido con la gemma */
    wheee() {
      if (!ctx) return;
      tone('sine', 500, 1300, 0.7, 0.12);
      tone('sine', 1300, 900, 0.5, 0.08, 0.7);
    },
    /* melodia che cresce a ogni gemma: 3 note, 5 note, intera */
    melody(n) {
      if (!ctx) return;
      const notes = [523, 659, 784, 880, 1047, 880, 1047, 1319];
      notes.slice(0, n).forEach((f, i) => tone('triangle', f, f, i === n - 1 ? 0.5 : 0.26, 0.2, i * 0.14));
    },
    /* risata del drago al solletico: più dita, risata più grande */
    laugh(k) {
      if (!ctx) return;
      const n = 3 + k * 2;
      for (let i = 0; i < n; i++) {
        const f = 300 + k * 40 + (i % 2) * 70;
        tone('triangle', f, f * 0.85, 0.09, 0.1 + 0.04 * k, i * 0.11);
      }
    },
    /* lo "sbuffo bello" del solletico: "ah... ah... ciuff!" morbido e caldo */
    bigSneeze() {
      if (!ctx) return;
      tone('sine', 260, 380, 0.35, 0.09);
      tone('sine', 300, 460, 0.35, 0.1, 0.42);
      const t = ctx.currentTime + 0.85;
      const n = noise(0.7, 'lowpass', 1100, 0.7);
      n.f.frequency.setValueAtTime(1100, t);
      n.f.frequency.exponentialRampToValueAtTime(300, t + 0.6);
      n.g.gain.setValueAtTime(0, t);
      n.g.gain.linearRampToValueAtTime(0.32, t + 0.05);
      n.g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    },
    /* stalattite: "crac-crac" secco e piano, come un guscio di noce */
    crack() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [0, 0.09].forEach(dt => {
        const n = noise(0.05, 'highpass', 1800, 1.2);
        n.g.gain.setValueAtTime(0.22, t + dt);
        n.g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.04);
      });
    },
    /* "tin": il cristallo cade (alto, come un bicchiere sfiorato); soft: arriva sulla parete */
    tin(soft) {
      if (!ctx) return;
      const f = soft ? 2637 : 2093;
      tone('sine', f, f, 0.6, soft ? 0.05 : 0.1);
      tone('sine', f * 2.01, f * 2.01, 0.35, soft ? 0.02 : 0.04);
    },
    /* "plic": una goccia d'acqua, piccola e piana */
    plic() {
      if (!ctx) return;
      tone('sine', 1400, 600, 0.07, 0.07);
    },
    /* reazioni comiche del drago quando si riaddormenta */
    ehQ() {
      if (!ctx) return;
      tone('triangle', 180, 200, 0.16, 0.09);
      tone('triangle', 230, 320, 0.22, 0.09, 0.2);
    },
    snif() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [0, 0.2, 0.4].forEach(dt => {
        const n = noise(0.12, 'bandpass', 2600, 2);
        n.g.gain.setValueAtTime(0, t + dt);
        n.g.gain.linearRampToValueAtTime(0.18, t + dt + 0.04);
        n.g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.11);
      });
    },
    heldSneeze() {
      if (!ctx) return;
      tone('sine', 260, 360, 0.3, 0.07);
      tone('sine', 300, 420, 0.3, 0.07, 0.38);
      tone('sine', 330, 240, 0.25, 0.05, 0.8);
    },
    mumble() {
      if (!ctx) return;
      [0, 0.15, 0.3].forEach((dt, i) => tone('triangle', [130, 115, 140][i], [120, 110, 125][i], 0.13, 0.08, dt));
    },
    /* falsi allarmi: coda che spazza, zampa che gratta, mangia nel sonno */
    fss() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [0, 0.38, 0.76].forEach(dt => {
        const n = noise(0.3, 'bandpass', 3000, 0.8);
        n.g.gain.setValueAtTime(0, t + dt);
        n.g.gain.linearRampToValueAtTime(0.12, t + dt + 0.1);
        n.g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.28);
      });
    },
    grat() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [0, 0.12, 0.36, 0.48].forEach(dt => {
        const n = noise(0.08, 'bandpass', 1600, 3);
        n.g.gain.setValueAtTime(0.16, t + dt);
        n.g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.07);
      });
    },
    gnam() {
      if (!ctx) return;
      [0, 0.3].forEach(dt => { tone('triangle', 200, 160, 0.12, 0.08, dt); tone('triangle', 170, 150, 0.1, 0.06, dt + 0.14); });
    },
    /* occhiolino del cucciolo */
    ting() {
      if (!ctx) return;
      tone('sine', 1760, 1760, 0.25, 0.06);
    },
    /* passo leggero, acquattato */
    tip() {
      if (!ctx) return;
      tone('triangle', 900, 700, 0.04, 0.05);
    },
    /* il cucciolo ride facendo la capriola */
    cubGiggle() {
      if (!ctx) return;
      [0, 0.12, 0.24, 0.36].forEach((dt, i) => tone('triangle', 700 + (i % 2) * 140, 620, 0.08, 0.09, dt));
    },
    /* anello di fumo */
    ring() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const n = noise(0.4, 'lowpass', 700, 1);
      n.g.gain.setValueAtTime(0, t);
      n.g.gain.linearRampToValueAtTime(0.3, t + 0.04);
      n.g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    },
    /* il drago si sveglia contento */
    happy() {
      if (!ctx) return;
      [392, 523, 659].forEach((f, i) => tone('triangle', f, f, 0.22, 0.16, i * 0.1));
    },
    /* una torcia si spegne */
    torchOut() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const n = noise(0.7, 'highpass', 1800, 0.7);
      n.f.frequency.setValueAtTime(2400, t);
      n.f.frequency.exponentialRampToValueAtTime(700, t + 0.6);
      n.g.gain.setValueAtTime(0, t);
      n.g.gain.linearRampToValueAtTime(0.15, t + 0.05);
      n.g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    },
    /* ninna nanna di chiusura, circa 10 secondi (corta: circa 4 secondi) */
    lullaby(short) {
      if (!ctx) return;
      const tune = [[392, 1], [330, 1], [392, 1], [330, 1], [349, 1], [294, 1], [330, 2],
                    [262, 1], [294, 1], [330, 1], [294, 1], [262, 3]];
      const beat = 0.62;
      let at = 0;
      (short ? tune.slice(0, 6) : tune).forEach(([f, d]) => {
        tone('sine', f, f, d * beat + 0.3, 0.16, at);
        tone('sine', f / 2, f / 2, d * beat + 0.3, 0.06, at);
        at += d * beat;
      });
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
