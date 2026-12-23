/* =====================================================================
   IL VULCANO TRANQUILLO: "La chiusa della lava"
   Funzione allenata: flessibilità guidata dal risultato (usare l'esito di un
   tentativo per aggiustare il successivo) e inibizione (fermarsi a guardare).

   Il vulcano è troppo pieno e gorgoglia. Il cucciolo fa scendere una palla di
   lava lungo un canale fino a uno stampo a forma di gemma. La leva decide
   quanto lontano arriva (più alta, più lontano); la maniglia la fa partire.
   L'esito dipende solo dalla leva. Un tiro che non riesce lascia una traccia
   sulla riva e la leva resta dov'era: servono per capire cosa cambiare.
   Dopo 3 tentativi il drago grande aiuta e il quarto riesce.
   Una partita = 3 gemme. Si finisce sempre su una gemma.

   Livelli (il bambino non li vede), una variabile per livello:
   1  stampo enorme, fisso
   2  stampo grande e lontano: dalla partenza si arriva corti, basta alzare la leva
   3  stampo più piccolo
   4  lo stampo cambia posto a ogni gemma
   5  la lava cambia una volta per partita (densa o fluida)
   6  la lava cambia a ogni gemma (la prima gemma sempre normale)
   7  stampo stretto, una tacca sola: ogni cambio di lava va previsto
   8  lo stampo stretto cambia posto: a ogni gemma cambia una cosa sola, il posto o la lava
   9  in una gemma per partita cambiano tutti e due, prima la lava e poi il posto
   10 nessuna regola nuova: ogni partita pesca uno dei livelli 4-9
   Dal 6 si sale più piano (almeno 2 giorni a ogni livello); al 7 e all'8 serve anche
   prevedere la lava. Una novità non arriva mai alla prima gemma.
   ===================================================================== */
(function () {
  const ID = 'vulcano', LAND = 'vulcano';
  const NS = 'http://www.w3.org/2000/svg';
  const GEMS_PER_GAME = 3;
  const LEVELS = {
    1: { mold: [3, 6] },
    2: { mold: [5, 7] },   // dalla leva su 4 il primo tiro arriva corto: basta alzarla, si impara la direzione
    3: { mold: [5, 6] },
    4: { move: true },
    5: { lava: 'once' },
    6: { lava: 'each' },
    7: { lava: 'each', narrow: true },
    8: { narrow: true, move: true },
    9: { narrow: true, move: true, both: true },
    10: { mix: [4, 5, 6, 7, 8, 9] }
  };
  const NARROW = [2, 4, 6];                            // dove può stare lo stampo stretto (tacca con lava normale)
  const MOLDS = { A: [2, 3], B: [4, 5], C: [6, 7] };
  const SHIFT = { n: 0, d: -1, f: 1 };                  // densa arriva una tacca meno lontano, fluida una in più
  const LAVA = { n: '#F28C28', d: '#B8441F', f: '#FFC94A' };
  const TIC = [0, 392, 440, 523, 587, 659, 784, 880];
  const START_T = 4;
  const CAUSE_MS = 900, LAVA_WAIT = 2500, SLIDE_MS = 700; // lava nuova: causa, poi il cucciolo guarda (fino a 2,5 s); stampo che scivola
  const BALL_Y = 664, BALL_R = 26, BANK_Y = 622;
  const CUB_X = 770, NEST_X = 905, ROCK_Y = 470;
  const HELP = { x: 1040, y: 140 };
  const LEVER_X = 370, BUCKET_X = 490, HINGE_X = 600;
  const HANDLE_X = 610, HANDLE_Y0 = 250, HANDLE_RUN = 200, HANDLE_FIRE = 170;
  const EDGE_X = 0.07, EDGE_BOTTOM = 0.08;
  const GEM_COLORS = ['#4FB6E8', '#E8508A', '#5FCB7A', '#B07BE8', '#F2B632'];

  const stopX = (s) => (s <= 0 ? 615 : s >= 8 ? 1096 : 600 + 62 * s);
  const knobY = (t) => 740 - 80 * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const HAND = 'M-10,-40 v60 m0,-30 c0,-10 18,-10 18,0 v20 m0,-14 c0,-10 16,-10 16,0 v16 m0,-10 c0,-8 14,-8 14,0 v24 c0,26 -18,40 -40,40 c-18,0 -26,-10 -34,-24 l-14,-26 c-6,-10 6,-16 14,-8 l10,10 v-48 c0,-12 26,-12 26,0';

  /* ---------------- suoni del vulcano ---------------- */
  const S = {
    tic(t, vol) { Sound.noise(0.03, 'bandpass', 1800, 3, (vol || 0.12) * 0.8); Sound.tone('triangle', TIC[t], TIC[t], 0.06, vol || 0.12); },
    note(t) { Sound.tone('triangle', TIC[t], TIC[t], 0.12, 0.05); },
    cric(k) { Sound.tone('square', 300 + k * 60, 300 + k * 60, 0.03, 0.03); },
    clonk() { Sound.tone('triangle', 180, 90, 0.18, 0.2); Sound.noise(0.08, 'lowpass', 600, 1, 0.15); },
    swish() { Sound.noise(0.25, 'bandpass', 900, 1, 0.1, 0.05, 400); },
    gate() { Sound.tone('triangle', 260, 200, 0.12, 0.1); },
    rumble(dur) { Sound.noise(dur, 'lowpass', 220, 2, 0.32, 0.05, 90); },
    glu() { [0, 0.25, 0.5].forEach(w => Sound.tone('sine', 140, 90, 0.18, 0.08, w)); },
    ready() { Sound.tone('sine', 1200, 1500, 0.06, 0.08); },
    tok() { [0, 0.3, 0.6].forEach((w, i) => Sound.tone('sine', 520 - i * 20, 480, 0.08, 0.08 - i * 0.015, w)); },
    oooh() { Sound.tone('sine', 380, 640, 0.7, 0.1); Sound.tone('triangle', 760, 1280, 0.7, 0.03); },
    uh() { Sound.tone('triangle', 330, 440, 0.32, 0.11); },
    tss() { Sound.noise(0.35, 'highpass', 3000, 1, 0.15); },
    iuu() { Sound.tone('sine', 500, 1100, 0.35, 0.12); Sound.tone('sine', 700, 1400, 0.35, 0.1, 0.4); },
    plunk() { Sound.tone('sine', 220, 140, 0.3, 0.22); },
    tlin() { Sound.tone('sine', 1568, 1568, 0.5, 0.12); Sound.tone('sine', 2093, 2093, 0.6, 0.1, 0.08); },
    steam() { Sound.noise(1.0, 'highpass', 2200, 1, 0.12, 0.1); },
    crac() { Sound.noise(0.12, 'bandpass', 2400, 2, 0.25); },
    mmhm() { Sound.tone('sine', 220, 240, 0.18, 0.1); Sound.tone('sine', 260, 300, 0.22, 0.1, 0.22); },
    tump() { Sound.tone('triangle', 140, 100, 0.12, 0.18); },
    blow() { Sound.noise(0.6, 'bandpass', 700, 1, 0.16, 0.08, 400); },
    blob() { Sound.tone('sine', 160, 90, 0.22, 0.14); },
    plic() { Sound.tone('sine', 900, 1500, 0.08, 0.1); Sound.tone('sine', 1100, 1700, 0.08, 0.08, 0.1); },
    sigh() { Sound.noise(1.3, 'bandpass', 700, 1.5, 0.18, 0.3, 300); Sound.tone('sine', 300, 200, 1.2, 0.05); },
    ting() { Sound.tone('sine', 2093, 2093, 0.25, 0.06); },
    pof() { Sound.noise(0.12, 'lowpass', 900, 1, 0.18); },
    bubble() { const f = 80 + Math.random() * 40; Sound.tone('sine', f, f * 0.7, 0.22, 0.045); },
    oh() { Sound.tone('sine', 420, 560, 0.25, 0.08); },
    slide() { Sound.noise(0.6, 'lowpass', 500, 1, 0.12, 0.1, 250); },
    // fucina: il "din" si distingue dal "ting" (2093 Hz) e dalla tacca 7 (880 Hz), più piano del "tlin"
    din() { Sound.tone('triangle', 1245, 1245, 0.25, 0.05); Sound.tone('sine', 3110, 3110, 0.15, 0.02); Sound.noise(0.03, 'bandpass', 4000, 2, 0.04); },
    bell() { Sound.tone('sine', 196, 196, 2.5, 0.06); Sound.tone('sine', 541, 541, 1.8, 0.03); Sound.tone('sine', 1058, 1058, 1.0, 0.015); }
  };

  /* ---------------- disegni ---------------- */
  function starPoints(cx, cy, r) {
    let p = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.48 : r;
      p += `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)} `;
    }
    return p;
  }
  /* sagoma della gemma: drago (testa di profilo) o stella */
  function shapeSVG(kind, size, fill, stroke, sw) {
    const s = size;
    if (kind === 'star') return `<polygon points="${starPoints(0, 0, s)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    return `<path d="M${-s},${s * 0.45} C${-s},${-s * 0.4} ${-s * 0.45},${-s * 0.85} ${s * 0.05},${-s * 0.75}
      L${-s * 0.15},${-s * 1.15} L${s * 0.25},${-s * 0.72} L${s * 0.35},${-s * 1.05} L${s * 0.5},${-s * 0.6}
      C${s * 0.85},${-s * 0.45} ${s * 1.05},${-s * 0.1} ${s},${s * 0.2} C${s * 0.95},${s * 0.5} ${s * 0.5},${s * 0.55} ${s * 0.2},${s * 0.5}
      L${-s * 0.1},${s} L${-s * 0.4},${s * 0.55} Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }
  function gemSVG(kind, size, color) {
    return shapeSVG(kind, size, color, '#fff', Math.max(3, size / 9)) +
      `<circle cx="${-size * 0.25}" cy="${-size * 0.2}" r="${size * 0.18}" fill="#fff" opacity=".45"/>`;
  }
  function torchSVG(x, y, i, out) {
    return `<g class="torch${out ? ' out' : ''}" data-i="${i}" transform="translate(${x},${y})">
      <circle class="glowT" r="24" fill="#FFD27A" opacity=".35"/>
      <rect x="-5" y="0" width="10" height="34" rx="3" fill="#7A5434"/>
      <path d="M-11,2 h22 l-4,8 h-14 z" fill="#5A3E26"/>
      <g class="fire"><path d="M0,-26 C10,-14 12,-4 0,2 C-12,-4 -10,-14 0,-26 Z" fill="#F28A3B"/>
      <path d="M0,-16 C5,-9 6,-3 0,1 C-6,-3 -5,-9 0,-16 Z" fill="#FFE08A"/></g>
      <g class="wisp"><circle cx="0" cy="-16" r="7" fill="#BDB6CC"/><circle cx="4" cy="-28" r="5" fill="#BDB6CC"/></g>
    </g>`;
  }

  /* la fucina di Efesto, sul fianco del vulcano: 7 nicchia con fuoco, incudine e maglio; 8 mantice; 9 campana */
  function forgeSVG(maxLv) {
    let s = '';
    if (maxLv >= 9) s += `<rect x="80" y="597" width="48" height="7" rx="3" fill="#6B4A2E"/>
      <g id="bell" transform="translate(104,604)"><rect x="-3" y="-1" width="6" height="6" fill="#7A5420"/>
        <path d="M-14,34 Q-14,8 0,4 Q14,8 14,34 Z" fill="#B8863B" stroke="#7A5420" stroke-width="3" stroke-linejoin="round"/>
        <ellipse cx="0" cy="34" rx="16" ry="4" fill="#9A6A2A"/><circle cx="0" cy="39" r="4" fill="#7A5420"/>
        <path d="M-7,28 Q-7,14 -2,10" stroke="#E8C27A" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
    if (maxLv >= 8) s += `<g>
        <path d="M84,662 L120,680 L120,694 L84,712 Q76,687 84,662 Z" fill="#8A5A34" stroke="#5A3A20" stroke-width="3" stroke-linejoin="round"/>
        <path d="M92,670 L92,704 M101,675 L101,699 M110,679 L110,695" stroke="#6B4228" stroke-width="2.5"/>
        <rect x="118" y="684" width="14" height="6" rx="2" fill="#5E5E6A"/>
        <path d="M84,662 L74,654 M84,712 L74,720" stroke="#6B4A2E" stroke-width="5" stroke-linecap="round"/></g>`;
    if (maxLv >= 7) s += `<path d="M130,712 V646 A60,56 0 0,1 250,646 V712 Z" fill="#3E2A22"/>
      <path d="M172,676 C168,656 182,646 184,630 C192,646 206,652 204,676 Z" fill="#F28A3B"/>
      <path d="M180,676 C178,664 186,658 188,648 C194,660 198,664 196,676 Z" fill="#FFE08A"/>
      <path d="M140,681 Q148,676 156,676 H222 V688 H204 V700 H214 V714 H156 V700 H166 V688 H156 Q147,686 140,681 Z" fill="#5E5E6A" stroke="#3E3E48" stroke-width="3" stroke-linejoin="round"/>
      <path d="M158,679 H219" stroke="#9A9AA6" stroke-width="2.5" stroke-linecap="round"/>
      <g id="hammer" transform="translate(246,668) rotate(28)"><rect x="-50" y="-3" width="50" height="6" rx="3" fill="#7A5434"/>
        <rect x="-62" y="-11" width="16" height="22" rx="3" fill="#5E5E6A" stroke="#3E3E48" stroke-width="2.5"/></g>
      <circle cx="246" cy="668" r="5" fill="#3E3E48"/>`;
    return s;
  }
  /* 10: il cagnolino d'oro, seduto dietro il nido */
  const DOG = `<g id="dog" transform="translate(968,466)"><g id="dogIn" fill="#E8B83A" stroke="#9A6A14" stroke-width="2.5" stroke-linejoin="round">
    <path d="M14,6 C28,0 30,-12 22,-14" fill="none" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="6" cy="8" rx="15" ry="12"/><ellipse cx="13" cy="15" rx="8" ry="6"/>
    <rect x="-8" y="4" width="6" height="16" rx="3"/><rect x="-1" y="6" width="6" height="14" rx="3"/>
    <circle cx="-7" cy="-12" r="11"/><ellipse cx="-17" cy="-9" rx="7" ry="5"/>
    <path d="M-3,-21 Q6,-22 4,-8 Q-2,-12 -3,-21 Z" fill="#C9962A"/>
    <circle cx="-21" cy="-10" r="2" fill="#5A3A0A" stroke="none"/><circle cx="-10" cy="-14" r="2" fill="#5A3A0A" stroke="none"/>
    <rect x="16" y="-6" width="3" height="7" fill="#9A6A14" stroke="none"/><circle cx="17.5" cy="-8" r="4" fill="none" stroke-width="2.5"/></g></g>`;

  function sceneSVG(torches) {
    let bands = '', notches = '', pebbles = '';
    for (let t = 1; t <= 7; t++) {
      bands += `<rect class="band" data-t="${t}" x="${LEVER_X - 63}" y="${knobY(t) - 38}" width="126" height="76" rx="14" fill="#FFE08A" opacity="0"/>`;
      notches += `<rect x="${LEVER_X - 55}" y="${knobY(t) - 3}" width="110" height="6" rx="3" fill="#5A3E26" opacity=".55"/>`;
      pebbles += `<ellipse cx="${stopX(t)}" cy="730" rx="9" ry="6" fill="#F4EFE6" stroke="#8C7B6E" stroke-width="2"/>`;
    }
    return `
<svg class="stage" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet" xmlns="${NS}">
  <defs>
    <linearGradient id="vSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3B58A"/><stop offset=".6" stop-color="#F8DDB6"/><stop offset="1" stop-color="#F4E7C8"/></linearGradient>
    <radialGradient id="vGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD27A" stop-opacity=".9"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#vSky)"/>
  <path d="M380,520 Q560,420 760,500 T1200,470 V800 H380 Z" fill="#E9C9A0" opacity=".7"/>
  <rect x="0" y="596" width="1200" height="204" fill="#B39478"/>
  <rect x="0" y="742" width="1200" height="58" fill="#8C6E58"/>

  <!-- vulcano con la faccia gentile -->
  <g id="volcano">
    <g id="vsmoke" fill="#E9E3F0">
      <circle class="puff p1" cx="150" cy="80" r="20"/><circle class="puff p2" cx="172" cy="70" r="16"/><circle class="puff p3" cx="144" cy="72" r="14"/>
    </g>
    <path d="M-80,790 L100,118 Q160,100 220,118 L400,790 Z" fill="#8E6A55"/>
    <path d="M20,560 Q70,540 100,580 M200,470 Q240,460 260,490" stroke="#7A5846" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M100,118 Q160,100 220,118 L212,142 Q160,126 108,142 Z" fill="#6E5040"/>
    <ellipse id="crater" cx="160" cy="118" rx="54" ry="12" fill="#F28A3B"/>
    <circle id="craterGlow" cx="160" cy="110" r="90" fill="url(#vGlow)" opacity=".7"/>
    <path d="M200,104 L${BUCKET_X + 14},98 L${BUCKET_X + 14},124 L206,130 Z" fill="#6B4A2E"/>
    <path id="overflow" d="M206,114 L${BUCKET_X},110" stroke="#F28A3B" stroke-width="10" fill="none" stroke-linecap="round"/>
    <g id="vface">
      <g class="vEyesOpen">
        <path d="M100,320 q22,-16 44,0" fill="#fff" stroke="#4A3428" stroke-width="5"/><path d="M176,320 q22,-16 44,0" fill="#fff" stroke="#4A3428" stroke-width="5"/>
        <circle cx="125" cy="316" r="6" fill="#2B2440"/><circle cx="201" cy="316" r="6" fill="#2B2440"/>
        <path d="M98,320 h48 M174,320 h48" stroke="#4A3428" stroke-width="6" stroke-linecap="round"/>
      </g>
      <g class="vEyesClosed"><path d="M102,318 q20,14 40,0 M178,318 q20,14 40,0" fill="none" stroke="#4A3428" stroke-width="6" stroke-linecap="round"/></g>
      <ellipse cx="90" cy="360" rx="18" ry="10" fill="#C98A6E" opacity=".7"/><ellipse cx="232" cy="360" rx="18" ry="10" fill="#C98A6E" opacity=".7"/>
      <path class="vMouthFull" d="M146,370 q15,10 30,0" fill="none" stroke="#4A3428" stroke-width="5" stroke-linecap="round"/>
      <path class="vMouthSigh" d="M148,366 a12,10 0 1,0 24,0 a12,10 0 1,0 -24,0" fill="#4A3428"/>
    </g>
  </g>

  <!-- la fucina di Efesto: compare con il livello più alto raggiunto, ferma, non si tocca -->
  <g id="forge" pointer-events="none"></g>

  <!-- la leva: 7 tacche, la tacca decide quanto si alza la rampa -->
  <g id="leverZone">
    <rect x="${LEVER_X - 71}" y="126" width="142" height="628" rx="20" fill="#6B4A2E"/>
    <rect x="${LEVER_X - 59}" y="138" width="118" height="604" rx="14" fill="#A57A4E"/>
    ${bands}${notches}
  </g>
  <line id="stream" x1="${BUCKET_X}" y1="112" x2="${BUCKET_X}" y2="300" stroke="#F28A3B" stroke-width="10" stroke-linecap="round"/>
  <line id="ramp" x1="${BUCKET_X + 30}" y1="430" x2="${HINGE_X}" y2="690" stroke="#6B4A2E" stroke-width="20" stroke-linecap="round"/>
  <line id="ropeGate" x1="${HANDLE_X}" y1="60" x2="${BUCKET_X + 45}" y2="380" stroke="#C9A97A" stroke-width="4"/>
  <g id="rig">
    <rect id="arm" x="${LEVER_X + 50}" y="418" width="${BUCKET_X - LEVER_X - 80}" height="16" rx="6" fill="#5A3E26"/>
    <g id="bucket">
      <path d="M-46,-62 L46,-62 L38,0 L-38,0 Z" fill="#6E6E78" stroke="#3E3E48" stroke-width="5" stroke-linejoin="round"/>
      <ellipse id="lavaTop" cx="0" cy="-56" rx="40" ry="9" fill="${LAVA.n}"/>
      <g id="lavaBubbles" fill="#FFE08A" opacity=".8"><circle class="bb b1" cx="-16" cy="-57" r="4"/><circle class="bb b2" cx="10" cy="-56" r="3"/><circle class="bb b3" cx="22" cy="-58" r="3.5"/></g>
      <rect id="gate" x="38" y="-46" width="10" height="40" rx="3" fill="#3E3E48"/>
      <g id="twig" opacity="0"><path d="M-30,-120 L-4,-58" stroke="#7A5434" stroke-width="6" stroke-linecap="round"/><circle cx="-4" cy="-58" r="6" fill="${LAVA.n}" class="twigTip"/></g>
    </g>
    <g id="knob"><g id="knobInner">
      <rect class="knobGlow" x="-74" y="-49" width="148" height="98" rx="32" fill="#FFE08A" opacity="0"/>
      <rect x="-60" y="-35" width="120" height="70" rx="22" fill="#F2B632" stroke="#6B4A2E" stroke-width="6"/>
      <circle cx="0" cy="0" r="12" fill="#6B4A2E"/>
    </g></g>
  </g>
  <g id="knobSparks"></g>

  <!-- canale, sassolini e stampo -->
  <rect x="580" y="688" width="550" height="34" rx="10" fill="#6B5A50"/>
  <rect x="580" y="684" width="550" height="10" rx="5" fill="#8A776B"/>
  <g id="moldG"></g>
  ${pebbles}
  <rect x="1110" y="636" width="18" height="60" rx="6" fill="#5A4A44"/>
  <g id="traces"></g>
  <g id="steam" fill="#F4F0F8"></g>

  <!-- trave, corda e maniglia -->
  <rect x="${HANDLE_X - 170}" y="46" width="300" height="26" rx="10" fill="#6B4A2E"/>
  <circle cx="${HANDLE_X}" cy="60" r="16" fill="#3E3E48"/>
  <line id="rope" x1="${HANDLE_X}" y1="60" x2="${HANDLE_X}" y2="237" stroke="#C9A97A" stroke-width="6"/>
  <g id="handle" transform="translate(${HANDLE_X},${HANDLE_Y0})">
    <g id="handleInner">
      <circle class="readyGlow" r="70" fill="url(#vGlow)" opacity="0"/>
      <rect x="-72" y="-14" width="144" height="28" rx="14" fill="#C8693A" stroke="#6B3A1E" stroke-width="5"/>
      <rect x="-8" y="-26" width="16" height="16" rx="4" fill="#6B3A1E"/>
    </g>
  </g>

  <!-- masso, nido e cucciolo -->
  <path d="M660,600 C650,520 700,470 760,466 C830,458 920,462 960,490 C990,520 990,580 980,600 Z" fill="#9C8F86"/>
  <path d="M700,480 q40,-12 80,-6" stroke="#B9AEA6" stroke-width="7" fill="none" stroke-linecap="round"/>
  <g id="forgeDog" pointer-events="none"></g>
  <g id="nest" transform="translate(${NEST_X},${ROCK_Y}) scale(1.2)">
    <circle id="nestLight" cx="0" cy="-20" r="90" fill="url(#vGlow)" opacity="0"/>
    <ellipse cx="0" cy="0" rx="58" ry="16" fill="#8A6A44"/>
    <path d="M-56,-4 q56,-26 112,0" stroke="#6B4A2E" stroke-width="7" fill="none"/>
    <g id="nestGems"></g>
    <path d="M-58,2 q58,22 116,0" stroke="#A88458" stroke-width="7" fill="none"/>
  </g>
  <g id="cub" transform="translate(${CUB_X},${ROCK_Y})" data-pose="idle">
    <g id="cubFlip"><g id="cubJump"><g id="cubInner">
      <path d="M-26,-28 C-50,-26 -60,-14 -66,-4 l-8,-10 l2,16 l14,2 C-50,-10 -40,-14 -24,-16 Z" fill="#4C9A48"/>
      <ellipse cx="-12" cy="-6" rx="9" ry="8" fill="#4C9A48"/><ellipse cx="14" cy="-6" rx="9" ry="8" fill="#4C9A48"/>
      <ellipse cx="0" cy="-34" rx="30" ry="26" fill="#5FAF5A"/>
      <ellipse cx="6" cy="-28" rx="18" ry="16" fill="#CFE8A8"/>
      <path d="M-14,-52 C-30,-80 -4,-78 -2,-58 Z" fill="#8FD07F"/>
      <g id="cubHead">
        <circle cx="22" cy="-68" r="24" fill="#5FAF5A"/>
        <ellipse cx="42" cy="-61" rx="15" ry="11" fill="#5FAF5A"/>
        <circle cx="50" cy="-64" r="2.5" fill="#2E5E2B"/>
        <path d="M10,-88 l4,-14 l8,12 z" fill="#F2C46D"/><path d="M24,-90 l6,-14 l6,14 z" fill="#F2C46D"/>
        <g class="cubEye"><circle cx="28" cy="-72" r="8" fill="#fff"/><circle cx="31" cy="-72" r="4.5" fill="#2B2440"/><circle cx="32.5" cy="-74" r="1.6" fill="#fff"/></g>
        <path class="cubEyeClosed" d="M21,-71 q7,6 14,0" fill="none" stroke="#2E5E2B" stroke-width="3" stroke-linecap="round"/>
        <path class="cubMouth" d="M38,-54 q6,4 12,0" fill="none" stroke="#2E5E2B" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse class="cubO" cx="44" cy="-53" rx="4" ry="5" fill="#2E5E2B"/>
      </g>
      <g id="scratch"><ellipse cx="-2" cy="-88" rx="9" ry="7" fill="#4C9A48"/></g>
      <g id="idea"><polygon points="${starPoints(20, -122, 10)}" fill="#FFE08A" stroke="#E0A42A" stroke-width="2"/></g>
    </g></g></g>
    <g id="carry" opacity="0" transform="translate(24,-116)"></g>
  </g>

  <!-- il drago grande: la testa è l'aiuto -->
  <g id="bigD">
    <path d="M1180,560 C1230,600 1200,660 1150,650" stroke="#B8442C" stroke-width="30" fill="none" stroke-linecap="round"/>
    <ellipse cx="1110" cy="470" rx="105" ry="138" fill="#D2553A"/>
    <path d="M1150,360 C1220,330 1230,420 1190,470 Z" fill="#B8442C"/>
    <ellipse cx="1078" cy="500" rx="58" ry="95" fill="#F2B880"/>
    <path d="M1050,370 C1030,300 1030,240 1040,190" stroke="#D2553A" stroke-width="56" fill="none" stroke-linecap="round"/>
    <g id="dHead">
      <circle id="helpGlow" cx="1040" cy="140" r="70" fill="url(#vGlow)" opacity=".5"/>
      <circle cx="1040" cy="140" r="50" fill="#D2553A"/>
      <ellipse cx="992" cy="160" rx="38" ry="25" fill="#D2553A"/>
      <circle cx="968" cy="152" r="3.5" fill="#5A1E12"/>
      <path d="M1030,96 l6,-30 l14,26 z M1056,100 l14,-26 l6,30 z" fill="#F2C46D"/>
      <g class="dEyeOpen"><circle cx="1032" cy="126" r="10" fill="#fff"/><circle cx="1028" cy="127" r="5" fill="#2B2440"/></g>
      <path class="dSmile" d="M968,174 q22,12 44,-2" fill="none" stroke="#5A1E12" stroke-width="4" stroke-linecap="round"/>
    </g>
  </g>
  <g id="paw" opacity="0">
    <path id="pawArm" d="M1030,560 Q1000,640 960,650" stroke="#D2553A" stroke-width="30" fill="none" stroke-linecap="round"/>
    <g id="pawHand"><ellipse cx="0" cy="0" rx="30" ry="22" fill="#D2553A"/>
      <path d="M-26,8 l-8,10 M-12,16 l-4,12 M4,18 l0,12" stroke="#F2C46D" stroke-width="5" stroke-linecap="round"/></g>
  </g>
  <g id="gust" opacity="0" fill="#F4F0F8"></g>


  ${torches}
  <g id="tiles"></g>
  <g id="ball" opacity="0"><circle r="${BALL_R}" fill="${LAVA.n}" stroke="#C25A1E" stroke-width="4"/><circle cx="-8" cy="-8" r="7" fill="#FFE08A" opacity=".7"/></g>
  <g id="fly"></g>
  <g id="sparks"></g>
  <g id="handHint" opacity="0"><g id="handHintInner"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/></g></g>
  <rect id="night" width="1200" height="800" fill="#1E2346" opacity="0" pointer-events="none"/>
</svg>`;
  }

  const CSS = `
#g-vulcano { position:absolute; inset:0; background:#F4E7C8; overflow:hidden; }
#g-vulcano .puff { transform-box: fill-box; transform-origin: 50% 50%; animation: vpuff 3.2s ease-out infinite; }
#g-vulcano .p2 { animation-delay: 1.1s; } #g-vulcano .p3 { animation-delay: 2.1s; }
@keyframes vpuff { 0% { transform: translate(0,10px) scale(.5); opacity:0; } 30% { opacity:.9; } 100% { transform: translate(14px,-70px) scale(1.4); opacity:0; } }
#g-vulcano.calm .puff { animation-duration: 6s; opacity:.4; }
#g-vulcano #crater, #g-vulcano #craterGlow, #g-vulcano #overflow { transition: fill 2s, opacity 2s, stroke 2s; }
#g-vulcano.calm #crater { fill:#E9A46A; } #g-vulcano.calm #craterGlow { opacity:.25; } #g-vulcano.calm #overflow, #g-vulcano.calm #stream { opacity:0; }
#g-vulcano .vEyesClosed, #g-vulcano .vMouthSigh { display:none; }
#g-vulcano.calm .vEyesOpen, #g-vulcano.calm .vMouthFull { display:none; }
#g-vulcano.calm .vEyesClosed { display:inline; }
#g-vulcano.sigh .vMouthSigh { display:inline; } #g-vulcano.sigh .vMouthFull { display:none; }
#g-vulcano .bb { transform-box: fill-box; transform-origin: 50% 50%; animation: bb 1.4s ease-in-out infinite; }
#g-vulcano .b2 { animation-delay: .5s; } #g-vulcano .b3 { animation-delay: .9s; }
@keyframes bb { 0%,100% { transform: scale(.4); opacity:.2; } 50% { transform: scale(1.2); opacity:.9; } }
#g-vulcano.lava-f .bb { animation-duration: .6s; } #g-vulcano.lava-d .bb { animation-duration: 2.6s; }
#g-vulcano .band { transition: opacity .3s; }
#g-vulcano .band.lit { opacity:.6; animation: bandLit 1.2s ease-in-out infinite alternate; }
@keyframes bandLit { from { opacity:.35; } to { opacity:.75; } }
#g-vulcano #knobInner.wiggle, #g-vulcano #handleInner.wiggle { animation: wig .2s ease-in-out 1; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes wig { 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
#g-vulcano #handle .readyGlow { transition: opacity .3s; }
#g-vulcano #knob.attn .knobGlow { animation: knobAttn 1s ease-in-out infinite alternate; }
@keyframes knobAttn { from { opacity: .25; } to { opacity: .95; } }
#g-vulcano #handle.ready .readyGlow { opacity:.8; animation: rg 1.2s ease-in-out infinite alternate; }
@keyframes rg { from { opacity:.35; } to { opacity:.85; } }
#g-vulcano #handle.locked #handleInner rect:first-of-type { fill:#9C8F86; }
#g-vulcano #helpGlow { animation: hg 2.4s ease-in-out infinite alternate; }
@keyframes hg { from { opacity:.15; } to { opacity:.5; } }
#g-vulcano #dHead { transform-box: fill-box; transform-origin: 70% 90%; }
#g-vulcano #dHead.nod { animation: nod .5s ease-in-out 2; }
@keyframes nod { 50% { transform: rotate(-6deg); } }
#g-vulcano .dSmile { opacity:0; transition: opacity .6s; } #g-vulcano.calm .dSmile { opacity:1; }
#g-vulcano .moldHalf { transition: opacity .25s; }
#g-vulcano #moldG.shine .moldBody { fill:#F7C65A; transition: fill .3s; }
#g-vulcano .trace .crack { stroke:#FF9A3C; transition: stroke .4s, opacity .4s; }
#g-vulcano .trace.old { opacity:.6; } #g-vulcano .trace.old .crack { stroke:#7A6058; }
#g-vulcano .trace.pulse .ti { animation: tp .5s ease-in-out 3; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes tp { 50% { transform: scale(1.15); } }
#g-vulcano .trace.crumble .ti { animation: crumble .6s ease-in forwards; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes crumble { to { transform: scale(1.3, .1); opacity:0; } }
#g-vulcano .tile { cursor:pointer; }
#g-vulcano .tile.pulse rect { animation: tilePulse .5s ease-in-out 2; }
@keyframes tilePulse { 50% { fill:#FFE08A; } }
/* cucciolo */
#g-vulcano #cubJump, #g-vulcano #cubInner, #g-vulcano #cubHead { transform-box: fill-box; }
#g-vulcano #cubInner { transform-origin: 50% 100%; }
#g-vulcano #cubHead { transform-origin: 30% 90%; transition: transform .3s; }
#g-vulcano .cubEyeClosed, #g-vulcano .cubO, #g-vulcano #scratch, #g-vulcano #idea { display:none; }
#g-vulcano #cub[data-pose="idle"] #cubInner { animation: sway 2.4s ease-in-out infinite; }
@keyframes sway { 50% { transform: rotate(-3deg); } }
#g-vulcano #cub[data-pose="watch"] #cubHead { transform: rotate(14deg); }
#g-vulcano #cub[data-pose="joy"] #cubJump { animation: jump2 .6s ease-out 2; }
@keyframes jump2 { 40% { transform: translateY(-46px); } }
#g-vulcano #cub[data-pose="oh"] #cubJump { animation: jump1 .4s ease-out 1; }
#g-vulcano #cub[data-pose="oh"] .cubO, #g-vulcano #cub[data-pose="uh"] .cubO { display:inline; }
#g-vulcano #cub[data-pose="oh"] .cubMouth, #g-vulcano #cub[data-pose="uh"] .cubMouth { display:none; }
@keyframes jump1 { 40% { transform: translateY(-22px); } }
#g-vulcano #cub[data-pose="uh"] #cubHead { transform: rotate(-10deg); }
#g-vulcano #cub[data-pose="uh"] #scratch { display:inline; animation: scr .3s ease-in-out 3; }
#g-vulcano #cub[data-pose="uh"] #idea { display:inline; animation: idea .9s ease-out 1; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes scr { 50% { transform: translate(4px,-4px); } }
@keyframes idea { 0% { transform: scale(.2); opacity:0; } 50% { transform: scale(1.2); opacity:1; } 100% { transform: scale(1); opacity:1; } }
#g-vulcano #cub[data-pose="walk"] #cubJump { animation: hopw .35s ease-in-out infinite; }
@keyframes hopw { 50% { transform: translateY(-10px); } }
#g-vulcano #cub[data-pose="dance"] #cubInner { animation: dance .5s ease-in-out infinite alternate; }
@keyframes dance { from { transform: rotate(-10deg) translateY(0); } to { transform: rotate(10deg) translateY(-10px); } }
#g-vulcano #cub[data-pose="sleepy"] .cubEye { display:none; }
#g-vulcano #cub[data-pose="sleepy"] .cubEyeClosed { display:inline; }
#g-vulcano #cub[data-pose="sleepy"] #cubInner { transform: rotate(6deg) scale(1,.92); }
#g-vulcano #cub[data-pose="look"] #cubHead { transform: rotate(-18deg); }
#g-vulcano .nestGem.new { animation: nestIn .5s ease-out; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes nestIn { from { transform: scale(.2); } to { transform: scale(1); } }
#g-vulcano #sparks polygon { transform-box: fill-box; transform-origin: 50% 50%; }
/* torce */
#g-vulcano .torch .fire { transform-box: fill-box; transform-origin: 50% 100%; animation: vflick .4s ease-in-out infinite alternate; transition: opacity .9s; }
@keyframes vflick { to { transform: scale(1.06,.92); } }
#g-vulcano .torch.out .fire, #g-vulcano .torch.out .glowT { opacity:0; }
#g-vulcano .torch.last .glowT { transform-box: fill-box; transform-origin: 50% 50%; animation: lastGlow 1.1s ease-in-out infinite alternate; }
@keyframes lastGlow { from { transform: scale(.9); opacity: .3; } to { transform: scale(1.8); opacity: .8; } }
#g-vulcano #cub.yawning .cubO, #g-vulcano #cub.yawning .cubEyeClosed { display:inline; }
#g-vulcano #cub.yawning .cubEye, #g-vulcano #cub.yawning .cubMouth { display:none; }
#g-vulcano #cub.yawning .cubO { transform-box: fill-box; transform-origin: 50% 50%; transform: scale(1.3,1.6); }
#g-vulcano #cub.yawning #cubJump { animation: cubYawn 1.4s ease-in-out; }
@keyframes cubYawn { 30%, 70% { transform: scale(1.05, 1.1); } }
#g-vulcano .torch .wisp { opacity:0; }
#g-vulcano .torch.going .wisp { animation: vwisp 1.8s ease-out forwards; transform-box: fill-box; }
@keyframes vwisp { 0% { opacity:.9; transform: translateY(0); } 100% { opacity:0; transform: translateY(-40px); } }
/* pulsanti */
#g-vulcano .corner { top: calc(16px + env(safe-area-inset-top)); left: calc(16px + env(safe-area-inset-left)); width: 80px; height: 80px; }
#g-vulcano .startBox { position:absolute; left:50%; top:46%; transform: translate(-50%,-50%); display:flex; gap: 56px; }
#g-vulcano .startBox .kid-btn { position: static; width: 150px; height: 150px; flex-direction: column; }
#g-vulcano .startBox .kid-btn svg { width: 110px; height: 110px; }
#g-vulcano .startBox .kid-btn.last { box-shadow: 0 0 0 8px #FFE08A, 0 6px 0 rgba(0,0,0,.25); }
#g-vulcano .endBtns, #g-vulcano .askBox { position:absolute; left:50%; bottom: 12%; transform: translateX(-50%); display:none; gap: 48px; }
#g-vulcano .endBtns.show, #g-vulcano .askBox.show { display:flex; }
#g-vulcano .askBox { bottom: auto; top: 40%; }
#g-vulcano .endBtns .kid-btn, #g-vulcano .askBox .kid-btn, #g-vulcano .bigMap { position: static; width: 120px; height: 120px; }
#g-vulcano .endBtns .kid-btn svg, #g-vulcano .askBox .kid-btn svg, #g-vulcano .bigMap svg { width: 70px; height: 70px; }
#g-vulcano .askBox .easy { box-shadow: 0 0 0 8px #FFE08A, 0 6px 0 rgba(0,0,0,.25); animation: easyGlow 1.2s ease-in-out infinite alternate; }
@keyframes easyGlow { to { box-shadow: 0 0 0 14px #FFE08A, 0 6px 0 rgba(0,0,0,.25); } }
#g-vulcano .bigWrap { position:absolute; left:50%; bottom: 14%; transform: translateX(-50%); display:none; }
#g-vulcano .bigWrap.show { display:block; animation: vfade 1s ease-out; }
@keyframes vfade { from { opacity:0; } to { opacity:1; } }
#g-vulcano #night { transition: opacity 2s; }
/* frase per l'adulto: in basso, colori smorzati, non si tocca (come nel drago) */
#g-vulcano .perVoi { position:absolute; left:50%; bottom: calc(14px + env(safe-area-inset-bottom)); transform: translateX(-50%);
  max-width: 64%; padding: 8px 18px; border-radius: 12px; background: rgba(12,9,22,.72); color: #E6E0F0;
  font: 400 17px/1.35 -apple-system, system-ui, sans-serif; text-align: center; pointer-events: none;
  opacity: 0; transition: opacity .6s; }
#g-vulcano .perVoi.show { opacity: 1; }
#g-vulcano .perVoi i { font-style: normal; color: #A99FC0; margin-right: 8px; }
`;

  const ICON_MAP = `<svg viewBox="0 0 64 64"><path d="M8,14 L24,8 L40,14 L56,8 V50 L40,56 L24,50 L8,56 Z" fill="#FFF7E0" stroke="#2B2440" stroke-width="4" stroke-linejoin="round"/><path d="M24,8 V50 M40,14 V56" stroke="#2B2440" stroke-width="4"/><circle cx="47" cy="28" r="5" fill="#D2553A"/></svg>`;
  const ICON_AGAIN = `<svg viewBox="0 0 64 64"><path d="M50,32 A18,18 0 1 1 40,16" fill="none" stroke="#2B2440" stroke-width="7" stroke-linecap="round"/><path d="M34,6 L46,16 L33,24 Z" fill="#2B2440"/></svg>`;
  const handIcon = (scale) => `<svg viewBox="0 0 120 120"><path d="M70,30 L104,52 L70,74 Z" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/>
    <g transform="translate(42,${scale > 1 ? 70 : 76}) scale(${0.42 * scale})"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="${10 / scale}" stroke-linejoin="round"/></g></svg>`;
  const ICON_EASY = `<svg viewBox="0 0 64 64">${'<g transform="translate(32,34)">' + gemSVG('star', 22, '#F2B632') + '</g>'}</svg>`;

  /* ===================================================================== */
  let root, svg, els, state, onExit, timers = [], drag = null, rafs = [];

  const later = (fn, ms) => { const t = setTimeout(() => { if (state) fn(); }, ms); timers.push(t); return t; };
  const store = () => Store.game(ID);
  const now = () => performance.now();
  /* piccola animazione: fn(k) con k da 0 a 1 */
  function tween(dur, fn, done) {
    const t0 = now();
    const step = () => {
      if (!state) return;
      const k = Math.min(1, (now() - t0) / dur);
      fn(k);
      if (k < 1) rafs.push(requestAnimationFrame(step)); else if (done) done();
    };
    rafs.push(requestAnimationFrame(step));
  }

  function mount(container, ctx) {
    onExit = ctx.exit;
    const g = store();
    if (!document.getElementById('css-vulcano')) {
      const st = document.createElement('style'); st.id = 'css-vulcano'; st.textContent = CSS; document.head.appendChild(st);
    }
    const ds = Games.day(LAND);
    let torches = '';
    if (ds.limit > 0) {
      const w = 56, x0 = 900 - (ds.limit - 1) * w / 2;
      for (let i = 0; i < ds.limit; i++) torches += torchSVG(x0 + i * w, 44, i, i < ds.done);
    }
    container.innerHTML = `<div id="g-vulcano">${sceneSVG(torches)}
      <button class="kid-btn corner" aria-label="Mappa">${ICON_MAP}</button>
      <div class="startBox">
        <button class="kid-btn start child last" aria-label="Gioca">${handIcon(1)}</button>
      </div>
      <div class="askBox"><button class="kid-btn easy" aria-label="Ancora una">${ICON_EASY}</button><button class="kid-btn askMap" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="endBtns"><button class="kid-btn again" aria-label="Ancora">${ICON_AGAIN}</button><button class="kid-btn home" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="bigWrap"><button class="kid-btn bigMap" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="perVoi" aria-hidden="true"></div>
    </div>`;
    root = container.querySelector('#g-vulcano');
    svg = root.querySelector('svg');
    const q = (s) => svg.querySelector(s);
    els = {
      knob: q('#knob'), knobInner: q('#knobInner'), arm: q('#arm'), bucket: q('#bucket'), lavaTop: q('#lavaTop'), gate: q('#gate'), twig: q('#twig'),
      ramp: q('#ramp'), stream: q('#stream'), ropeGate: q('#ropeGate'), rope: q('#rope'), handle: q('#handle'), handleInner: q('#handleInner'),
      moldG: q('#moldG'), traces: q('#traces'), steam: q('#steam'), ball: q('#ball'), fly: q('#fly'), sparks: q('#sparks'),
      cub: q('#cub'), cubFlip: q('#cubFlip'), carry: q('#carry'), nestGems: q('#nestGems'), nestLight: q('#nestLight'),
      dHead: q('#dHead'), paw: q('#paw'), pawHand: q('#pawHand'), pawArm: q('#pawArm'), gust: q('#gust'),
      forge: q('#forge'), forgeDog: q('#forgeDog'),
      tiles: q('#tiles'), handHint: q('#handHint'), handHintInner: q('#handHintInner'), night: q('#night'), knobSparks: q('#knobSparks'),
      startBox: root.querySelector('.startBox'), askBox: root.querySelector('.askBox'),
      endBtns: root.querySelector('.endBtns'), bigWrap: root.querySelector('.bigWrap'), tip: root.querySelector('div.perVoi')
    };
    drawNest(0);
    const lastKind = Games.lastGame(LAND);
    // la fucina: gli oggetti del livello più alto raggiunto ci sono già dall'inizio della partita, senza festa
    const maxLv = Math.max(g.maxLevel || 0, typeof g.level === 'number' ? g.level : 0);
    els.forge.innerHTML = forgeSVG(maxLv);
    els.forgeDog.innerHTML = maxLv >= 10 ? DOG : '';
    // ultima partita di oggi: l'ultima torcia accesa pulsa per tutta la partita
    if (lastKind === 'day') { const t = svg.querySelector(`.torch[data-i="${ds.done}"]`); if (t) t.classList.add('last'); }

    if (!ds.asleep && LEVELS[g.level + 1] && Store.takeRise(ID)) setLevel(g, g.level + 1, 'su');   // salita rimasta in sospeso
    // livello: da quando c'è (per contare i giorni a un livello) e il più alto raggiunto (fucina)
    if (g.levelAt !== g.level) {
      const manual = g.levelAt !== undefined;   // cambiato a mano dall'area genitori
      g.levelSince = manual ? Store.today() : (g.lastUp || Store.today());
      if (manual) g.levelChange = { from: g.levelAt, to: g.level, day: Store.today(), how: 'adulto' };
      g.levelAt = g.level;
      Store.save();
    }
    if (typeof g.level === 'number' && g.level > (g.maxLevel || 0)) { g.maxLevel = g.level; Store.save(); }
    // solo in debug, una volta: i bottoni "Prova" possono scegliere le lave delle gemme 2 e 3 o la gemma doppia alla 2
    // e la frase per voi da far vedere in questa partita (bottoni "Prova" accanto a ogni frase)
    const dbg = Store.isTest() ? { seq: g.trySeq, both: g.tryBoth, tip: g.tryTip } : {};
    if (g.trySeq || g.tryBoth || g.tryTip) { delete g.trySeq; delete g.tryBoth; delete g.tryTip; Store.save(); }
    state = {
      mode: ds.asleep ? 'night' : 'ready', level: g.level, cfg: cfgFor(g), dbg, first: g.sessions.length === 0 && !Store.skipIntro(), lastKind,
      lilla: Store.profile() === 'lilla',
      // frasi per voi: prima partita di vulcano di oggi, prima partita a questo livello (dal 7 al 9)
      firstToday: ds.landDone === 0, firstAtLevel: g.level >= 7 && g.level <= 9 && atLevel(g).length === 0,
      tips: [], tipKey: null, tipShown: null, tryTip: dbg.tip || null, loggedDate: null,
      t: START_T, tVis: START_T, leverLocked: true, handleOff: 0, rechargeUntil: 0,
      gemIdx: 0, gems: 0, mold: [3, 6], lava: 'n', prevLava: 'n', moldPos: null,
      shape: 'dragon', shapeChosen: false,
      shots: 0, fails: 0, lastShotT: null, lastOutcome: null, afterFail: false, firstMoveJudged: true,
      lit: [], paw: false, easyOffered: false, easyFinal: false,
      traceAt: 0, firstTouchAt: 0, hint: null,
      m: { perGem: [], adjRight: 0, adjAfterFail: 0, adj: { giusta: 0, sbagliata: 0, ferma: 0, oltre: 0 }, repeats: 0,
        helpAsked: 0, helpAuto: 0, pawGems: 0, lavaFirstOk: 0, lavaFirstTotal: 0, halfPulls: 0,
        pauses: [], exitAfterFail: false, easyAccepted: false },
      startedAt: Date.now(), logged: false
    };
    setLever(START_T, true);
    setHandle(0);
    els.handle.classList.add('locked');

    root.querySelector('.corner').addEventListener('click', () => leave());
    els.endBtns.querySelector('.home').addEventListener('click', () => leave());
    root.querySelector('.bigMap').addEventListener('click', () => leave());
    els.endBtns.querySelector('.again').addEventListener('click', () => {
      Sound.tap(); const c = ctx; unmount(); mount(container, c);
      if (!state.tipShown) startGame();   // con una frase per voi resta la schermata di partenza: il tempo di leggerla
    });
    root.querySelector('.start.child').addEventListener('click', () => { Sound.unlock(); startGame(); });
    root.querySelector('.easy').addEventListener('click', () => acceptEasy());
    root.querySelector('.askMap').addEventListener('click', () => { Sound.tap(); state.m.exitAfterFail = true; exitNow(); });

    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    svg.addEventListener('contextmenu', e => e.preventDefault());

    if (ds.asleep) showAsleep(ds.night);
    else tip('start');
  }

  /* ---------------- frasi per l'adulto sullo schermo ----------------
     Dal 22/12/2026, scelte da neuropsicologo e psicologo (docs/giochi/vulcano/frasi-per-voi-2026-12-22.md).
     Solo fuori dalla partita: schermata di partenza (sparisce al tocco su play), fine partita (sparisce quando
     arrivano i bottoni: sulla scelta "ancora o mappa" nessuna voce), nanna. Una per partita; "ultima" e la nanna
     non contano. Le frasi di partenza (tranne "ultima") solo nella prima partita di vulcano del giorno, così la
     seconda lascia libera la fine; "stretto" anche nella prima partita a un livello 7-9. Ognuna poche volte, per
     profilo, e conta solo se è rimasta sullo schermo per intero. Ognuna si accende o si spegne nell'area genitori;
     all'inizio sono accese solo quelle senza def: false (scelta del genitore, 22/12/2026).
     Mai numeri, tacche, la regola della lava, la zampa, la fucina, "nuovo", lodi o rimproveri. */
  const W = (lilla) => ({ lui: lilla ? 'lei' : 'lui', cucciolo: lilla ? 'la draghina' : 'il cucciolo' });
  const TIPS = [
    { key: 'ultima', at: 'start', max: 3, free: true, when: 'Prima di premere play, nell\'ultima partita della giornata.',
      ok: () => state.lastKind === 'day',
      text: w => `«Questa è l'ultima partita di oggi: poi ${w.cucciolo} va a nanna.»` },
    { key: 'ultimaV', def: false, at: 'start', max: 3, free: true, when: 'Prima di premere play, nell\'ultima partita di vulcano di oggi, se non è l\'ultima della giornata.',
      ok: () => state.lastKind === 'land',
      text: () => '«Questa è l\'ultima partita del vulcano, oggi: poi torniamo alla mappa.»' },
    { key: 'chiedi', def: false, at: 'start', max: 2, when: 'Prima di premere play, ai livelli 5 e 6.',
      ok: () => state.cfg === 5 || state.cfg === 6,
      text: w => `Quando scende qualcosa nel secchio, chiedete una volta sola, prima che tiri: «Com'è la lava? Allora…». La risposta la trova ${w.lui}.` },
    { key: 'stretto', at: 'start', max: 3, when: 'Prima di premere play, ai livelli 6-9.',
      ok: () => state.cfg >= 6 && state.cfg <= 9,
      text: () => 'Dopo un cambio nel secchio il primo tiro spesso non entra. Se si arrabbia: «Fa arrabbiare quando cambia.»' },
    { key: 'zitti', def: false, at: 'start', max: 3, when: 'Prima di premere play, ai livelli 6-9, dopo la frase «Com\'è la lava?».',
      ok: () => state.cfg >= 6 && state.cfg <= 9 && (tipN('chiedi') >= 2 || state.level >= 7 || !tipOn(TIPS.find(x => x.key === 'chiedi'))),
      text: w => `Quando scende qualcosa nel secchio, silenzio: lo guarda ${w.lui}. Ne parlate alla fine.` },
    { key: 'leva', def: false, at: 'start', max: 2, when: 'Prima di premere play, a tutti i livelli.',
      ok: () => true,
      text: w => `Leva e maniglia le usa solo ${w.lui}: non dite dove metterla, guardate con ${w.lui}.` },
    { key: 'secchio', def: false, at: 'end', max: 3, when: 'A fine partita, se dopo un cambio di lava ha spostato la leva prima del tiro ed è entrata.',
      ok: () => foresee(state.m.perGem).okIn > 0, try: { level: 1 },
      text: () => '«Hai guardato il secchio prima di tirare: per questo è entrata.»' },
    { key: 'aaah', def: false, at: 'end', max: 3, when: 'A fine partita, negli altri casi. Si fa insieme al sospiro del vulcano.',
      ok: () => true, try: { level: 1 },
      text: () => '«Facciamo "aaah" anche noi, come il vulcano.»' },
    { key: 'fuori', def: false, at: 'night', max: 2, free: true, when: 'Nella nanna, dopo l\'ultima partita della giornata.',
      ok: () => true, try: { level: 1, dayLimit: 1 },
      text: () => 'Domattina, mentre vi vestite, senza fretta: «Com\'è fuori? Allora cosa mettiamo?»' },
    { key: 'miele', def: false, at: 'night', max: 2, free: true, when: 'Nella nanna, dopo la frase del vestirsi.',
      ok: () => true, try: { level: 1, dayLimit: 1 },
      text: () => 'Un altro giorno, in cucina: miele freddo e miele tiepido su un vassoio inclinato. «Io dico che arriva qui. E tu?» Se sbagliate: «Ho sbagliato io. Cosa cambio?»' }
  ];
  const tipN = k => ((store().tips || {})[k] || 0);
  const tipOn = t => Store.tipOn(ID, t.key, t.def);   // scelta dell'adulto, altrimenti quella di partenza
  // le frasi di partenza che contano nel limite compaiono solo nella prima partita di vulcano del giorno
  const tipGate = t => t.at !== 'start' || t.free || state.firstToday || (t.key === 'stretto' && state.firstAtLevel);
  function tip(at) {
    if (!state || !els || state.tipShown) return null;
    const force = state.tryTip;   // solo in debug: la frase scelta con "Prova", da sola, anche se spenta o già vista
    let t;
    if (force) t = TIPS.find(x => x.key === force && x.at === at);
    else {
      if (!Store.tipsOn()) return null;
      if (state.tipKey && at === 'end') return null;   // una per partita
      if (at === 'end' && state.easyFinal) return null;  // dopo "un'ultima facile" niente frasi
      t = TIPS.find(x => x.at === at && tipN(x.key) < x.max && tipOn(x) && tipGate(x) && x.ok());
    }
    if (!t) return null;
    els.tip.innerHTML = `<i>Per voi:</i>${t.text(W(state.lilla))}`;
    els.tip.classList.add('show');
    if (!t.free) state.tipKey = t.key;
    state.tips.push(t.key);
    if (state.loggedDate) Store.noteSession(ID, state.loggedDate, 'tips', state.tips.slice());
    state.tipShown = { key: t.key, at: now(), forced: !!force };
    return t.key;
  }
  function hideTip(full) {
    if (!state || !state.tipShown) return;
    const { key, at, forced } = state.tipShown;
    state.tipShown = null;
    els.tip.classList.remove('show');
    if (forced || (!full && now() - at < 3000)) return;   // sparita troppo presto: tornerà
    const g = store(); g.tips = g.tips || {}; g.tips[key] = (g.tips[key] || 0) + 1; Store.save();
  }

  /* al livello 10 ogni partita pesca uno dei livelli 4-9, mai lo stesso della partita prima */
  function cfgFor(g) {
    const lv = LEVELS[g.level];
    if (!lv || !lv.mix) return LEVELS[g.level] ? g.level : 1;
    return pick(lv.mix.filter(n => n !== g.lastCfg));
  }

  /* ---------------- disegno dinamico ---------------- */
  function setLever(tv, instant) {
    // tv può essere frazionario durante l'animazione
    const y = 740 - 80 * tv;
    els.knob.setAttribute('transform', `translate(${LEVER_X},${y})`);
    els.arm.setAttribute('y', y - 8);
    els.bucket.setAttribute('transform', `translate(${BUCKET_X},${y + 10})`);
    els.ramp.setAttribute('x1', BUCKET_X + 30); els.ramp.setAttribute('y1', y + 14);
    els.stream.setAttribute('y2', y - 52);
    els.ropeGate.setAttribute('x2', BUCKET_X + 45); els.ropeGate.setAttribute('y2', y - 16);
    state.tVis = tv;
  }
  function setHandle(off) {
    state.handleOff = off;
    els.handle.setAttribute('transform', `translate(${HANDLE_X},${HANDLE_Y0 + off})`);
    els.rope.setAttribute('y2', HANDLE_Y0 + off - 13);
  }
  function svgPt(e) {
    const m = svg.getScreenCTM();
    if (!m) return { x: -1, y: -1 };
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const r = p.matrixTransform(m.inverse());
    return { x: r.x, y: r.y };
  }
  function onEdge(e) {
    const w = window.innerWidth, h = window.innerHeight;
    return e.clientX < w * EDGE_X || e.clientX > w * (1 - EDGE_X) || e.clientY > h * (1 - EDGE_BOTTOM);
  }
  const lavaShift = () => SHIFT[state.lava];
  const validT = () => { const a = []; for (let t = 1; t <= 7; t++) { const s = t + lavaShift(); if (s >= state.mold[0] && s <= state.mold[1]) a.push(t); } return a; };
  const moldLR = (m) => { m = m || state.mold; return [stopX(m[0]) - 31, stopX(m[1]) + 31]; };

  function drawMold(m) {
    const [L, R] = moldLR(m), c = (L + R) / 2;
    els.moldG.innerHTML = `
      <rect class="moldBody" x="${L}" y="684" width="${R - L}" height="58" rx="14" fill="#3A2A26"/>
      <rect class="moldHalf near" x="${L}" y="684" width="${(R - L) / 2}" height="58" rx="14" fill="#F7C65A" opacity="0"/>
      <rect class="moldHalf far" x="${c}" y="684" width="${(R - L) / 2}" height="58" rx="14" fill="#F7C65A" opacity="0"/>
      <g transform="translate(${c},716)">${shapeSVG(state.shape, 17, 'none', '#8C6E58', 4)}</g>`;
    els.moldG.classList.remove('shine');
  }
  function drawNest(n) {
    let s = '';
    [-32, 0, 32].forEach((x, i) => {
      s += `<g transform="translate(${x},-12)">` + (i < n
        ? `<g class="nestGem${i === n - 1 ? ' new' : ''}">${gemSVG(state ? (state.nestShapes || [])[i] || 'dragon' : 'dragon', 15, GEM_COLORS[i % GEM_COLORS.length])}</g>`
        : `<polygon points="0,-14 12,-4 8,14 -8,14 -12,-4" fill="none" stroke="#C9A97A" stroke-width="3" stroke-dasharray="5 5" stroke-linejoin="round"/>`) + '</g>';
    });
    els.nestGems.innerHTML = s;
    els.nestLight.setAttribute('opacity', n / GEMS_PER_GAME);
  }
  function setLavaLook() {
    root.classList.remove('lava-n', 'lava-d', 'lava-f');
    root.classList.add('lava-' + state.lava);
    els.lavaTop.setAttribute('fill', LAVA[state.lava]);
    els.ball.querySelector('circle').setAttribute('fill', LAVA[state.lava]);
    els.twig.querySelector('.twigTip').setAttribute('fill', LAVA[state.lava]);
    ['#overflow', '#stream'].forEach(s => svg.querySelector(s).setAttribute('stroke', LAVA[state.lava]));
  }
  /* lo stampo scivola dal posto vecchio al nuovo; alla fine si ridisegna nel posto nuovo */
  function slideMold(from) {
    const [L0, R0] = moldLR(from), [L1, R1] = moldLR(), dx = ((L1 + R1) - (L0 + R0)) / 2;
    S.slide();
    setPose('watch');   // il cucciolo segue lo stampo con lo sguardo
    later(() => { if (state.mode === 'aim') setPose('idle'); }, SLIDE_MS + 100);
    let lastDust = -1;
    const c0 = (L0 + R0) / 2;
    tween(SLIDE_MS, k => {
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      els.moldG.setAttribute('transform', `translate(${(dx * e).toFixed(1)},0)`);
      // una scia di polvere nel canale
      const step = Math.floor(k * 7);
      if (step > lastDust && k < 0.95) {
        lastDust = step;
        const p = document.createElementNS(NS, 'circle');
        p.setAttribute('cx', (c0 + dx * e - Math.sign(dx) * 20).toFixed(1)); p.setAttribute('cy', 690); p.setAttribute('r', 9);
        p.setAttribute('fill', '#C9B8A8');
        els.steam.appendChild(p);
        try { p.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0.7 }, { transform: 'translate(0,-16px) scale(1.4)', opacity: 0 }], { duration: 500, fill: 'forwards' }); } catch (_) {}
        later(() => p.remove(), 550);
      }
    }, () => { els.moldG.removeAttribute('transform'); drawMold(); });
  }

  /* perché la lava cambia: tutto arriva dal vulcano per la strada della lava, lungo lo scivolo e giù nel secchio
     ("il vulcano è fatto così", nessuno ha colpa; il papà drago resta solo chi aiuta). Densa: 3 grumi scuri
     ("blob"); fluida: 3 gocce gialle veloci ("plic"); normale: un fiotto di lava nuova ("glu"). A ogni arrivo la
     lava del secchio cambia di un terzo; alla fine cambia tutto il resto. Poi il cucciolo, girato verso il
     secchio, ci infila il rametto. La leva resta libera. */
  const bucketTop = () => 694 - 80 * state.tVis;
  function mixColor(a, b, k) {
    const ch = (c, i) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16);
    return '#' + [0, 1, 2].map(i => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * k).toString(16).padStart(2, '0')).join('');
  }
  function lavaCause() {
    const to = state.lava, from = state.prevLava, arrivals = [];
    if (to === 'n') {
      S.glu();
      ['#overflow', '#stream'].forEach(s => { const e = svg.querySelector(s); e.setAttribute('stroke', LAVA.n); e.setAttribute('stroke-width', 18); });
      later(() => ['#overflow', '#stream'].forEach(s => svg.querySelector(s).setAttribute('stroke-width', 10)), CAUSE_MS);
      arrivals.push(300, 600, 900);
    } else {
      const dense = to === 'd', run = dense ? 350 : 260, fall = dense ? 220 : 180, gap = dense ? 160 : 120;
      for (let i = 0; i < 3; i++) {
        later(() => {
          const c = document.createElementNS(NS, 'circle');
          c.setAttribute('r', dense ? 8 : 5); c.setAttribute('fill', LAVA[to]);
          c.setAttribute('stroke', dense ? '#7A2A14' : '#E0A42A'); c.setAttribute('stroke-width', dense ? 3 : 2);
          els.fly.appendChild(c);
          // lungo lo scivolo, poi giù nel secchio
          tween(run, k => { c.setAttribute('cx', (206 + (BUCKET_X - 10 - 206) * k).toFixed(1)); c.setAttribute('cy', (114 - 4 * k).toFixed(1)); }, () => {
            const y0 = 110;
            tween(fall, k => { c.setAttribute('cx', (BUCKET_X - 10 + 10 * k).toFixed(1)); c.setAttribute('cy', (y0 + (bucketTop() - y0) * k * k).toFixed(1)); }, () => c.remove());
          });
        }, i * gap);
        arrivals.push(i * gap + run + fall);
      }
    }
    arrivals.forEach((t, i) => later(() => {
      els.lavaTop.setAttribute('fill', mixColor(LAVA[from], LAVA[to], (i + 1) / 3));
      if (to === 'd') S.blob(); else if (to === 'f') S.plic();
    }, t));
    later(() => setLavaLook(), CAUSE_MS);
    // il cucciolo si gira verso il secchio e ci infila il rametto
    later(() => {
      els.cubFlip.setAttribute('transform', 'scale(-1,1)');
      setPose('look');
      els.twig.setAttribute('opacity', 1);
      try { els.twig.animate([{ transform: 'translate(0,-30px)' }, { transform: 'translate(0,0)' }, { transform: 'translate(0,0)' }, { transform: 'translate(0,-30px)' }], { duration: 1400 }); } catch (_) {}
      (to === 'd' ? S.blob : to === 'f' ? S.plic : S.glu)();
      later(() => { els.twig.setAttribute('opacity', 0); els.cubFlip.removeAttribute('transform'); setPose('idle'); }, 1450);
    }, CAUSE_MS + 100);
  }

  function setPose(p) { els.cub.setAttribute('data-pose', p); }
  function placeCub(x) { els.cub.setAttribute('transform', `translate(${x},${ROCK_Y})`); }
  function sparks(x, y, n) {
    for (let i = 0; i < (n || 7); i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.45, d = 55 + Math.random() * 25;
      const p = document.createElementNS(NS, 'polygon');
      p.setAttribute('points', starPoints(x, y, 8 + Math.random() * 4));
      p.setAttribute('fill', i % 2 ? '#FFE08A' : '#FFF7E0');
      els.sparks.appendChild(p);
      try {
        p.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 1 },
                   { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(1)`, opacity: 0 }],
                  { duration: 750, easing: 'ease-out', fill: 'forwards' });
      } catch (_) {}
      later(() => p.remove(), 800);
    }
  }
  function steamPuffs() {
    const [L, R] = moldLR(), c = (L + R) / 2;
    for (let i = 0; i < 3; i++) {
      const p = document.createElementNS(NS, 'circle');
      p.setAttribute('cx', c + (i - 1) * 30); p.setAttribute('cy', 680); p.setAttribute('r', 16);
      els.steam.appendChild(p);
      try { p.animate([{ transform: 'translate(0,0) scale(.5)', opacity: 0.9 }, { transform: 'translate(0,-90px) scale(1.6)', opacity: 0 }],
        { duration: 1200, delay: i * 200, easing: 'ease-out', fill: 'forwards' }); } catch (_) {}
      later(() => p.remove(), 1500);
    }
  }
  function wiggle(el) { el.classList.remove('wiggle'); void el.getBBox(); el.classList.add('wiggle'); later(() => el.classList.remove('wiggle'), 260); }
  function pulse(el, cls) { el.classList.remove(cls || 'pulse'); void el.getBBox(); el.classList.add(cls || 'pulse'); later(() => el.classList.remove(cls || 'pulse'), 1100); }

  /* ---------------- partita ---------------- */
  function startGame() {
    if (!state || state.mode !== 'ready') return;
    hideTip(false);
    els.startBox.style.display = 'none';
    state.mode = 'aim';
    bubbling();
    newGem();
    // ultima partita: il cucciolo sbadiglia una volta, all'inizio
    if (state.lastKind) later(() => {
      els.cub.classList.add('yawning'); Sound.cubYawn();
      later(() => els.cub.classList.remove('yawning'), 1400);
    }, 500);
  }

  /* gorgoglio di fondo, fino a quando il vulcano si calma */
  function bubbling() {
    if (!state || state.calm) return;
    S.bubble();
    later(bubbling, 1300 + Math.random() * 600);
  }

  /* Mai una situazione impossibile: uno stampo con una lava si propone solo se almeno una tacca della leva
     (1-7) fa entrare la palla. Chi sceglie scarta le combinazioni senza tacca giusta e ripesca; se non resta
     niente, c'è una riserva sicura. Con i posti di oggi la riserva non scatta mai: se scatta è un errore nei
     numeri, e resta nei dati della partita (safeFallback). */
  const solvable = (mold, lava) => validFor(mold, lava).length > 0;
  const pickOr = (arr, dflt) => arr.length ? pick(arr) : dflt;
  function ensureSolvable() {
    if (solvable(state.mold, state.lava)) return true;
    state.m.safeFallback = (state.m.safeFallback || 0) + 1;
    // con la lava normale ogni stampo dentro le tacche 1-7 ha la sua tacca; se no, stampo stretto sulla 4
    state.lava = 'n';
    if (!solvable(state.mold, 'n')) { state.mold = [START_T, START_T]; state.moldPos = null; }
    const moved = !sameMold(state.mold, state.prevMold), lavaNew = state.lava !== state.prevLava;
    state.change = state.gemIdx === 0 ? null : moved && lavaNew ? 'both' : moved ? 'posto' : lavaNew ? 'lava' : null;
    return false;
  }

  /* dove va lo stampo e che lava c'è, per la gemma che comincia */
  function planGem() {
    state.prevLava = state.lava;
    state.prevMold = state.mold.slice();
    state.change = null;
    if (state.easyFinal) return;
    chooseGem(LEVELS[state.cfg] || LEVELS[1], state.gemIdx);
    ensureSolvable();
  }
  function chooseGem(lv, i) {
    // lave nuove per uno stampo: diverse da quella di prima e con almeno una tacca giusta (in prova, quella chiesta)
    const lavasFor = (mold) => {
      const ok = ['n', 'd', 'f'].filter(l => l !== state.prevLava && solvable(mold, l));
      const want = state.dbg.seq && state.dbg.seq[i - 1];
      return want && ok.includes(want) ? [want] : ok;
    };
    if (lv.mold) { state.mold = lv.mold.slice(); state.lava = 'n'; return; }
    if (lv.narrow) {
      // gemma 1: stampo stretto sulla 4 e lava normale, così dalla leva su 4 il primo tiro entra
      if (i === 0) { state.moldPos = 4; state.mold = [4, 4]; state.lava = 'n'; return; }
      let kind = 'lava';
      if (lv.move) {
        // livello 8: nelle gemme 2 e 3 una volta cambia il posto e una volta la lava, in ordine a caso.
        // Livello 9: una delle due (a caso) cambia tutti e due.
        if (!state.plan) {
          state.plan = Math.random() < 0.5 ? ['posto', 'lava'] : ['lava', 'posto'];
          if (lv.both) state.plan[state.dbg.both ? 0 : Math.random() < 0.5 ? 0 : 1] = 'both';
        }
        kind = state.plan[i - 1] || 'lava';
      }
      if (kind === 'both') {
        // posto e lava insieme, tra le combinazioni con una tacca giusta: mai una in cui la tacca giusta di prima resta giusta
        const old = validFor(state.prevMold, state.prevLava), all = [];
        NARROW.filter(x => x !== state.moldPos).forEach(p => lavasFor([p, p]).forEach(l => all.push([p, l])));
        const fresh = all.filter(([p, l]) => !validFor([p, p], l).some(t => old.includes(t)));
        const [p, l] = pickOr(fresh.length ? fresh : all, [state.moldPos, state.prevLava]);
        state.moldPos = p; state.mold = [p, p]; state.lava = l;
      } else if (kind === 'posto') {
        const p = pickOr(NARROW.filter(x => x !== state.moldPos && solvable([x, x], state.lava)), state.moldPos);
        state.moldPos = p; state.mold = [p, p];
      } else state.lava = pickOr(lavasFor(state.mold), state.prevLava);
      state.change = kind;
      return;
    }
    if (lv.move) {
      // prima gemma sempre in A (con la leva su 4 è al peggio un quasi), poi mai lo stesso posto
      const pos = i === 0 ? 'A' : pickOr(['A', 'B', 'C'].filter(p => p !== state.moldPos && solvable(MOLDS[p], 'n')), 'B');
      state.moldPos = pos; state.mold = MOLDS[pos].slice(); state.lava = 'n';
      if (i > 0) state.change = 'posto';
      return;
    }
    state.mold = MOLDS.B.slice();
    const breaks = (lava) => { const s = state.t + SHIFT[lava]; return s < state.mold[0] || s > state.mold[1]; };
    if (lv.lava === 'once') {
      if (i === 0) state.lava = 'n';
      else if (i === 1) {
        const ok = ['d', 'f'].filter(l => solvable(state.mold, l)), c = ok.filter(breaks);
        state.lava = pickOr(c.length ? c : ok, 'n');
      }
      // gemma 3: resta la lava della gemma 2
    } else {
      // livello 6: la gemma 1 sempre normale (una novità non arriva mai alla prima gemma);
      // poi diversa dalla precedente, a caso, senza garanzia
      state.lava = i === 0 ? 'n' : pickOr(lavasFor(state.mold), state.prevLava);
    }
    if (i > 0 && state.lava !== state.prevLava) state.change = 'lava';
  }

  /* Prova automatica di "mai una situazione impossibile": passa tutte le combinazioni di ogni livello. Prima di
     pubblicare: Games.get('vulcano')._checkLevels() deve dare ok: true. Controlla:
     1) ogni stampo con ogni lava che il livello può proporre, e lo stampo di "un'ultima facile" per ogni tacca e
        lava; bad = combinazioni senza tacca giusta (il gioco le scarterebbe, ma vanno tolte dai numeri);
     2) la scelta vera (chooseGem e riserva) per ogni livello, gemma, posto e lava di prima, tacca della leva e
        ordine delle gemme 2-3, ripetuta reps volte per le scelte a caso: impossible = proposte senza tacca
        giusta, fallback = volte in cui è servita la riserva, stale = gemme doppie in cui la tacca di prima resta
        giusta. Tutti e tre devono essere 0;
     3) la riserva stessa: da una combinazione impossibile ne fa una possibile. */
  function checkLevels(reps = 30) {
    const LAVAS = ['n', 'd', 'f'];
    const cands = (k) => {   // [stampo, lava] che il livello k può proporre
      const lv = LEVELS[k];
      if (lv.mix) return [].concat(...lv.mix.map(cands));
      const ms = lv.mold ? [lv.mold] : lv.narrow ? NARROW.map(p => [p, p]) : lv.move ? Object.values(MOLDS) : [MOLDS.B];
      const ls = lv.mold || (lv.move && !lv.narrow) ? ['n'] : LAVAS;
      return [].concat(...ms.map(m => ls.map(l => [m, l])));
    };
    const saved = state, out = { ok: true, levels: {} };
    try {
      Object.keys(LEVELS).forEach(k => {
        const all = cands(+k), r = { combos: all.length, bad: all.filter(([m, l]) => !solvable(m, l)).length, runs: 0, impossible: 0, fallback: 0, stale: 0 };
        (LEVELS[k].mix || [+k]).forEach(cfg => {
          const lv = LEVELS[cfg];
          const prevs = lv.narrow ? NARROW.map(p => [p, [p, p]]) : lv.move ? Object.keys(MOLDS).map(p => [p, MOLDS[p]]) : [[null, lv.mold || MOLDS.B]];
          const plans = lv.both ? [['both', 'lava'], ['both', 'posto'], ['lava', 'both'], ['posto', 'both']]
            : lv.narrow && lv.move ? [['posto', 'lava'], ['lava', 'posto']] : [null];
          for (let gi = 0; gi < GEMS_PER_GAME; gi++) prevs.forEach(([pos, mold]) => LAVAS.forEach(pl => {
            for (let t = 1; t <= 7; t++) plans.forEach(plan => {
              for (let n = 0; n < reps; n++) {
                state = { cfg, gemIdx: gi, mold: mold.slice(), moldPos: pos, lava: pl, t, plan: plan && plan.slice(), dbg: {}, easyFinal: false, m: {} };
                planGem();
                r.runs++;
                if (!solvable(state.mold, state.lava)) r.impossible++;
                if (state.m.safeFallback) r.fallback++;
                if (state.change === 'both' && validFor(state.mold, state.lava).some(x => validFor(mold, pl).includes(x))) r.stale++;
              }
            });
          }));
        });
        out.levels[k] = r;
        if (r.bad || r.impossible || r.fallback || r.stale) out.ok = false;
      });
      out.easy = { combos: 0, bad: 0 };
      for (let t = 1; t <= 7; t++) LAVAS.forEach(l => { out.easy.combos++; if (!solvable(easyMold(t, l), l)) out.easy.bad++; });
      // la riserva: stampo stretto sulla 1 con la fluida (nessuna tacca) e uno stampo fuori dalle tacche
      out.guard = [[[1, 1], 'f'], [[8, 8], 'n']].every(([m, l]) => {
        state = { gemIdx: 1, mold: m.slice(), prevMold: [4, 4], moldPos: m[0], lava: l, prevLava: 'n', m: {} };
        return !ensureSolvable() && solvable(state.mold, state.lava) && state.m.safeFallback === 1;
      });
      if (out.easy.bad || !out.guard) out.ok = false;
    } finally { state = saved; }
    return out;
  }

  function newGem() {
    state.leverCall = false; els.knob.classList.remove('attn');
    // la maniglia, rimasta giù dopo la gemma, risale da sola
    if (state.handleOff > 0) { const from = state.handleOff; tween(600, k => setHandle(from * (1 - k))); }
    planGem();
    state.shots = 0; state.fails = 0; state.lastShotT = null; state.lastOutcome = null;
    state.afterFail = false; state.firstMoveJudged = true; state.lit = []; litBands();
    state.lavaChanged = state.lava !== state.prevLava;
    const moved = state.gemIdx > 0 && (state.mold[0] !== state.prevMold[0] || state.mold[1] !== state.prevMold[1]);
    // misure: tacca di partenza, se tocca la leva prima del primo tiro, quanto tempo passa
    state.gemRec = { mold: state.mold.slice(), lava: state.lava, shots: [], shape: null, t0: state.t, chg: state.change };
    state.gemStart = now(); state.touched = false;
    // prima partita in assoluto, prima gemma: niente scelta della forma
    const skipShape = state.first && state.gemIdx === 0;
    state.shape = skipShape ? 'dragon' : state.shape;
    state.shapeChosen = skipShape;
    state.leverLocked = false;
    let wait = 0;
    // la lava è cambiata: prima si vede perché (grumi, soffio caldo o lava nuova), poi il cucciolo guarda il secchio.
    // La maniglia aspetta. Alla gemma 1 non succede mai.
    if (state.lavaChanged && state.gemIdx > 0) { lavaCause(); wait = LAVA_WAIT; }
    else setLavaLook();
    // lo stampo cambia posto: scivola dal posto vecchio al nuovo, dopo il secchio
    if (moved) { if (wait) wait += 300; const from = state.prevMold.slice(); drawMold(from); later(() => slideMold(from), wait); wait += SLIDE_MS; }
    else drawMold();
    state.rechargeUntil = now() + wait;
    state.readyAt = state.rechargeUntil; state.shapeAt = skipShape ? state.gemStart : 0;
    if (!skipShape) { if (wait) later(showTiles, wait); else showTiles(); }
    later(updateHandle, wait + 20);
    // aiuti della prima partita: una mano mostra il gesto, una volta sola
    if (skipShape) state.gemRec.shape = 'dragon';
    if (state.first && state.gemIdx === 0) showHint('rope');
    if (state.first && state.gemIdx === 1) showHint('lever');
  }

  function showTiles() {
    const [L, R] = moldLR(), c = clamp((L + R) / 2, 640, 1000);
    els.tiles.innerHTML = ['dragon', 'star'].map((k, i) => `<g class="tile" data-shape="${k}" transform="translate(${c + (i ? 72 : -72)},560)">
      <rect x="-60" y="-60" width="120" height="120" rx="22" fill="#FFF7E0" stroke="#6B4A2E" stroke-width="5"/>
      <g>${shapeSVG(k, 34, '#C8693A', '#6B3A1E', 4)}</g></g>`).join('');
  }
  function chooseShape(kind) {
    state.shape = kind; state.shapeChosen = true; state.gemRec.shape = kind; state.shapeAt = now();
    els.tiles.innerHTML = '';
    S.pof();
    drawMold();
    updateHandle();
  }

  function handleLocked() {
    return state.mode !== 'aim' || now() < state.rechargeUntil || !state.shapeChosen;
  }
  function updateHandle() {
    if (!state) return;
    const locked = handleLocked();
    els.handle.classList.toggle('locked', locked);
    // dopo un tiro non riuscito la maniglia si ricarica in silenzio: a chiamare è la leva
    els.handle.classList.toggle('ready', !locked && !state.leverCall);
    if (!locked && state.wasLocked && !state.leverCall) S.ready();
    state.wasLocked = locked;
  }

  function showHint(kind) {
    state.hint = kind;
    const h = els.handHint, hi = els.handHintInner;
    h.setAttribute('opacity', 1);
    try { hi.getAnimations().forEach(a => a.cancel()); } catch (_) {}
    if (kind === 'rope') {
      h.setAttribute('transform', `translate(${HANDLE_X + 50},300)`);
      try { hi.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(0,150px)' }, { transform: 'translate(0,150px)' }], { duration: 1600, iterations: Infinity }); } catch (_) {}
    } else {
      h.setAttribute('transform', `translate(${LEVER_X + 75},${knobY(state.t) + 20})`);
      try { hi.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(0,-80px)' }, { transform: 'translate(0,0)' }, { transform: 'translate(0,80px)' }, { transform: 'translate(0,0)' }], { duration: 2400, iterations: Infinity }); } catch (_) {}
    }
  }
  function hideHint(kind) {
    if (state.hint !== kind) return;
    state.hint = null;
    els.handHint.setAttribute('opacity', 0);
    try { els.handHintInner.getAnimations().forEach(a => a.cancel()); } catch (_) {}
  }

  /* ---------------- tocchi ---------------- */
  function onDown(e) {
    if (!state || !['aim', 'roll', 'react'].includes(state.mode)) return;
    Sound.unlock();
    if (onEdge(e)) return;
    const p = svgPt(e);
    // scelta della forma
    const tile = e.target.closest && e.target.closest('.tile');
    if (tile) { chooseShape(tile.dataset.shape); return; }
    // aiuto: la testa del drago
    if (Math.hypot(p.x - HELP.x, p.y - HELP.y) < 72) { askHelp(); return; }
    // leva
    if (p.x > LEVER_X - 76 && p.x < LEVER_X + 76 && p.y > 110 && p.y < 760) {
      if (state.leverLocked || state.mode !== 'aim') { wiggle(els.knobInner); return; }
      drag = { type: 'lever', id: e.pointerId };
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
      if (!state.firstTouchAt && state.traceAt) state.firstTouchAt = now();
      if (state.leverCall) { state.wasLocked = true; callLever(false); }
      state.touched = true;
      leverTo(tFromY(p.y), true);
      return;
    }
    // maniglia
    if (Math.abs(p.x - HANDLE_X) < 90 && Math.abs(p.y - (HANDLE_Y0 + state.handleOff)) < 70) {
      if (handleLocked()) {
        if (state.mode === 'aim' && !state.shapeChosen) [...els.tiles.querySelectorAll('.tile')].forEach(t => pulse(t));
        else wiggle(els.handleInner);
        return;
      }
      drag = { type: 'handle', id: e.pointerId, y0: p.y };
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    }
  }
  function onMove(e) {
    if (!drag || !state || e.pointerId !== drag.id) return;
    const p = svgPt(e);
    if (drag.type === 'lever') leverTo(tFromY(p.y), false);
    else if (drag.type === 'handle') {
      const off = clamp(p.y - drag.y0, 0, HANDLE_RUN);
      const kOld = Math.floor(state.handleOff / 40), kNew = Math.floor(off / 40);
      if (kNew > kOld) S.cric(kNew);
      setHandle(off);
      if (off >= HANDLE_FIRE) { drag = null; fire(); }
    }
  }
  function onUp(e) {
    if (!drag || !state || e.pointerId !== drag.id) return;
    if (drag.type === 'handle' && state.handleOff > 0) {
      // lasciata a metà: risale, non conta come tentativo
      state.m.halfPulls++;
      S.swish();
      const from = state.handleOff;
      tween(300, k => setHandle(from * (1 - k)));
    }
    drag = null;
  }
  const tFromY = (y) => clamp(Math.round((740 - y) / 80), 1, 7);

  /* la leva va a una tacca: suona ogni tacca attraversata */
  function leverTo(t, tap) {
    if (t === state.t) return;
    const from = state.t, dir = t > from ? 1 : -1;
    judgeMove(from, t);
    state.t = t;
    hideHint('lever');
    if (tap) {
      for (let k = from + dir, i = 0; dir > 0 ? k <= t : k >= t; k += dir, i++) later(((kk) => () => S.tic(kk))(k), i * 40);
      const vFrom = state.tVis;
      tween(150, k => setLever(vFrom + (t - vFrom) * k));
    } else {
      S.tic(t);
      setLever(t);
    }
  }
  /* "ting": solo se il primo spostamento dopo un tiro non riuscito va dalla parte giusta */
  function judgeMove(from, to) {
    if (!state.afterFail || state.firstMoveJudged) return;
    state.firstMoveJudged = true;
    const wantUp = state.lastOutcome === 'short' || state.lastOutcome === 'nearShort';
    if ((wantUp && to > from) || (!wantUp && to < from)) {
      S.ting();
      sparks(LEVER_X, knobY(to), 3);
    }
  }

  function askHelp() {
    if (state.mode !== 'aim') return;
    S.mmhm();
    els.dHead.classList.remove('nod'); void els.dHead.getBBox(); els.dHead.classList.add('nod');
    const v = validT();
    if (state.shots === 0) {
      state.m.helpAsked++;
      state.gemRec.helpBefore = true; state.gemRec.help = 'before';
      if (v.length >= 3) state.lit = v.slice();
      else {
        const lo = clamp(v[0] - (v[0] > 1 ? 1 : 0), 1, 5);
        state.lit = [lo, lo + 1, lo + 2].filter(t => t >= 1 && t <= 7);
        if (!v.every(t => state.lit.includes(t))) state.lit = [v[0], v[0] + 1, v[0] + 2].filter(t => t <= 7);
      }
    } else {
      state.m.helpAsked++;
      state.gemRec.helpAfter = true; if (!state.gemRec.help) state.gemRec.help = 'after';
      const ref = state.lastShotT;
      state.lit = [v.slice().sort((a, b) => Math.abs(a - ref) - Math.abs(b - ref))[0]];
    }
    litBands();
  }
  function litBands() {
    svg.querySelectorAll('.band').forEach(b => b.classList.toggle('lit', state.lit.includes(+b.dataset.t)));
  }

  /* ---------------- il tiro ---------------- */
  function outcomeOf(s) {
    const [a, b] = state.mold;
    if (s >= a && s <= b) return 'in';
    if (s === a - 1) return 'nearShort';
    if (s === b + 1) return 'nearLong';
    return s < a ? 'short' : 'long';
  }

  function fire() {
    const t = state.t, s = t + lavaShift(), out = outcomeOf(s);
    state.mode = 'roll';
    state.leverLocked = true;
    hideHint(state.hint);
    state.leverCall = false; els.knob.classList.remove('attn');
    els.handle.classList.remove('ready'); els.handle.classList.add('locked'); state.wasLocked = true;
    setHandle(HANDLE_RUN);
    S.clonk();
    // misure: com'è cambiata la leva rispetto al tiro prima, dopo un tiro non riuscito
    const m = state.m;
    if (state.traceAt) { m.pauses.push(Math.round(now() - state.traceAt)); state.traceAt = 0; state.firstTouchAt = 0; }
    if (state.afterFail && state.lastShotT !== null) {
      m.adjAfterFail++;
      const wantUp = state.lastOutcome === 'short' || state.lastOutcome === 'nearShort';
      const prev = state.lastShotT;
      let kind;
      if (t === prev) { kind = 'ferma'; m.repeats++; }
      else if ((wantUp && t > prev) || (!wantUp && t < prev)) {
        kind = (wantUp && out !== 'in' && (out === 'long' || out === 'nearLong')) || (!wantUp && (out === 'short' || out === 'nearShort')) ? 'oltre' : 'giusta';
        m.adjRight++;
      } else kind = 'sbagliata';
      m.adj[kind]++;
    }
    if (state.shots === 0 && state.lavaChanged && state.gemIdx > 0) { m.lavaFirstTotal++; if (out === 'in') m.lavaFirstOk++; }
    if (state.shots === 0) {
      // secondi dallo sblocco della maniglia (fine delle attese e forma scelta) al primo tiro
      state.gemRec.touch = state.touched;
      state.gemRec.ms = Math.max(0, Math.round(now() - Math.max(state.readyAt || 0, state.shapeAt || 0)));
    }
    state.shots++;
    state.gemRec.shots.push([t, out]);
    state.lit = []; litBands();
    roll(t, s, out);
  }

  function roll(t, s, out) {
    const [L, R] = moldLR();
    const top = { x: BUCKET_X + 44, y: 740 - 80 * t - 18 };
    const ball = els.ball;
    const place = (x, y) => ball.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
    els.ball.querySelector('circle').setAttribute('fill', LAVA[state.lava]);
    place(top.x, top.y); ball.setAttribute('opacity', 1);
    S.gate();
    els.gate.setAttribute('opacity', 0);
    setPose('watch');
    // dove si ferma (con la zampa, la palla finisce sempre nello stampo)
    let xt;
    if (state.paw) xt = (out === 'long' || out === 'nearLong') ? R + 6 : (out === 'in' ? clamp(stopX(s), L + 30, R - 30) : (out === 'nearShort' ? L - 16 : stopX(s)));
    else if (out === 'in') xt = clamp(stopX(s), L + 30, R - 30);
    else if (out === 'nearShort') xt = L - 16;
    else if (out === 'nearLong') xt = R + 16;
    else xt = stopX(s);
    const crosses = xt > R;
    later(() => {
      // giù per la rampa
      tween(500, k => { const kk = k * k; place(top.x + (HINGE_X - top.x) * kk, top.y + (BALL_Y - top.y) * kk); }, () => {
        const D = xt - HINGE_X, dur = 500 + 3.5 * Math.abs(D);
        S.rumble(dur / 1000);
        let lastS = 0;
        tween(dur, k => {
          const x = HINGE_X + D * (1 - Math.pow(1 - k, 2.2));
          let y = BALL_Y;
          if (crosses && x > L && x < R) y -= 25 * Math.sin(Math.PI * (x - L) / (R - L));
          place(x, y);
          // i sassolini suonano le stesse note della leva
          for (let q = lastS + 1; q <= 7; q++) if (x >= stopX(q)) { lastS = q; if (!(x > L && x < R && out === 'in')) S.note(q); }
        }, () => landed(t, s, out, xt, place));
      });
    }, 250);
  }

  function landed(t, s, out, xt, place) {
    const [L, R] = moldLR();
    if (out === 'in' || state.paw) {
      if (out === 'in') { tween(200, k => place(xt, BALL_Y + 34 * k), () => gemMade(xt)); return; }
      // con la zampa: sobrio, meno di un secondo
      const c = (L + R) / 2;
      if (out === 'long' || out === 'nearLong') {
        S.tump();
        tween(500, k => place(xt + (c - xt) * k, BALL_Y + (k > 0.7 ? (k - 0.7) / 0.3 * 34 : 0)), () => gemMade(c));
      } else {
        S.blow(); showGust(xt);
        tween(600, k => place(xt + (c - xt) * k, BALL_Y + (k > 0.75 ? (k - 0.75) / 0.25 * 34 : 0)), () => gemMade(c));
      }
      return;
    }
    // non è entrata: reazione breve, poi la traccia sulla riva
    let reactMs = 1200;
    if (out === 'nearShort' || out === 'nearLong') {
      // il quasi: dondolio e "Oooh!" insieme, al massimo 1,5 secondi
      reactMs = 1100;
      S.tok(); S.oooh();
      setPose('oh');
      svg.querySelector(out === 'nearShort' ? '.moldHalf.near' : '.moldHalf.far').setAttribute('opacity', 0.6);
      tween(900, k => place(xt + Math.sin(k * Math.PI * 6) * (10 - 6 * k), BALL_Y));
      later(() => svg.querySelectorAll('.moldHalf').forEach(h => h.setAttribute('opacity', 0)), 1100);
    } else {
      S.uh();
      setPose('uh');
    }
    state.mode = 'react';
    later(() => {
      S.tss();
      try { els.ball.querySelector('circle').animate([{ fill: LAVA[state.lava] }, { fill: '#5A4A44' }], { duration: 400, fill: 'forwards' }); } catch (_) {}
      later(() => toBank(t, xt, place, out), 400);
    }, out.startsWith('near') ? 900 : 300);
    later(() => setPose('idle'), reactMs);
  }

  /* la palla indurita sale sulla riva. Una sola traccia per tacca: se c'è già, si riaccende */
  function toBank(t, x, place, out) {
    const y0 = BALL_Y;
    tween(300, k => place(x, y0 + (BANK_Y - y0) * k), () => {
      els.ball.setAttribute('opacity', 0);
      try { els.ball.querySelector('circle').getAnimations().forEach(a => a.cancel()); } catch (_) {}
      els.traces.querySelectorAll('.trace').forEach(tr => tr.classList.add('old'));
      let tr = els.traces.querySelector(`.trace[data-t="${t}"][data-lava="${state.lava}"]`);
      if (tr) { tr.classList.remove('old'); pulse(tr); }
      else {
        tr = document.createElementNS(NS, 'g');
        tr.setAttribute('class', 'trace');
        tr.dataset.t = t; tr.dataset.lava = state.lava;
        tr.setAttribute('transform', `translate(${x.toFixed(0)},${BANK_Y})`);
        tr.innerHTML = `<g class="ti"><ellipse cx="0" cy="0" rx="${BALL_R}" ry="${BALL_R * 0.8}" fill="#5A4A44" stroke="#3E302C" stroke-width="3"/>
          <path class="crack" d="M-12,-6 l8,6 l-4,8 M6,-12 l4,8 l8,2" fill="none" stroke-width="3" stroke-linecap="round"/></g>`;
        els.traces.appendChild(tr);
      }
      afterFail(out);
    });
  }

  function afterFail(out) {
    state.fails++;
    state.lastShotT = state.t;
    state.lastOutcome = out;
    state.afterFail = true;
    state.firstMoveJudged = false;
    state.traceAt = now();
    state.mode = 'aim';
    state.leverLocked = false;
    els.gate.setAttribute('opacity', 1);
    // ricarica: la lava cola nel secchio, la maniglia risale piano
    state.rechargeUntil = now() + 1000;
    S.glu();
    tween(1000, k => setHandle(HANDLE_RUN * (1 - k)));
    later(updateHandle, 1020);
    // l'attenzione va alla leva: il pomo si accende e il cucciolo la guarda
    callLever(true);
    setPose('look'); later(() => { if (state && state.mode === 'aim') setPose('idle'); }, 1300);
    // dopo 3 tentativi non riusciti: aiuto preciso e zampa del drago
    if (state.fails >= 3 && !state.paw) autoHelp();
    if (state.pendingLeave) { state.pendingLeave = false; leave(); }
  }

  /* richiamo sulla leva dopo un tiro non riuscito: finisce al primo tocco della leva o al tiro */
  function callLever(on) {
    state.leverCall = on;
    els.knob.classList.toggle('attn', on);
    updateHandle();
  }

  function autoHelp() {
    state.m.helpAuto++;
    state.gemRec.auto = true;
    const v = validT(), ref = state.lastShotT;
    state.lit = [v.slice().sort((a, b) => Math.abs(a - ref) - Math.abs(b - ref))[0]];
    litBands();
    showPaw();
  }
  function showPaw() {
    state.paw = true;
    const [, R] = moldLR();
    const px = R + 40;
    els.pawHand.setAttribute('transform', `translate(${px},${BALL_Y})`);
    els.pawArm.setAttribute('d', `M1040,560 Q${(1040 + px) / 2 + 20},${BALL_Y - 40} ${px + 14},${BALL_Y - 6}`);
    S.mmhm();
    tween(500, k => els.paw.setAttribute('opacity', k));
  }
  function hidePaw() {
    if (!state.paw) return;
    state.paw = false;
    tween(400, k => els.paw.setAttribute('opacity', 1 - k));
  }
  function showGust(x) {
    els.gust.innerHTML = [0, 1, 2].map(i => `<circle cx="${x - 30 - i * 26}" cy="${BALL_Y - 10 + (i % 2) * 8}" r="${10 - i * 2}"/>`).join('');
    els.gust.setAttribute('opacity', 0.9);
    later(() => els.gust.setAttribute('opacity', 0), 600);
  }

  /* ---------------- gemma ---------------- */
  function gemMade(x) {
    state.mode = 'gem';
    if (state.pendingLeave) { state.pendingLeave = false; later(() => exitNow(), 600); }
    const [L, R] = moldLR(), c = (L + R) / 2;
    S.plunk();
    els.moldG.classList.add('shine');
    later(() => { S.tlin(); S.steam(); steamPuffs(); }, 200);
    setPose('joy'); S.iuu();
    const rec = state.gemRec;
    rec.paw = state.paw;
    if (state.paw) state.m.pawGems++;
    state.m.perGem.push(rec);
    // le tracce si sbriciolano, la leva resta dov'è
    els.traces.querySelectorAll('.trace').forEach(tr => tr.classList.add('crumble'));
    later(() => { els.traces.innerHTML = ''; }, 650);
    hidePaw();
    state.lit = []; litBands();
    later(() => {
      S.crac();
      if (svg.querySelector('#hammer')) later(forgeDin, 150);
      els.ball.setAttribute('opacity', 0);
      els.gate.setAttribute('opacity', 1);
      els.moldG.classList.remove('shine');
      const color = GEM_COLORS[state.gemIdx % GEM_COLORS.length];
      const gem = document.createElementNS(NS, 'g');
      gem.innerHTML = gemSVG(state.shape, 30, color);
      els.fly.appendChild(gem);
      const x1 = CUB_X + 24, y1 = ROCK_Y - 116;
      tween(600, k => {
        const gx = c + (x1 - c) * k, gy = 700 + (y1 - 700) * k - 120 * Math.sin(Math.PI * k);
        gem.setAttribute('transform', `translate(${gx.toFixed(1)},${gy.toFixed(1)}) scale(${(1.2 - 0.4 * k).toFixed(2)})`);
      }, () => {
        gem.remove();
        Store.addGems(1);
        state.gems++;
        state.nestShapes = (state.nestShapes || []).concat(state.shape);
        els.carry.innerHTML = gemSVG(state.shape, 18, color);
        els.carry.setAttribute('opacity', 1);
        Sound.gem();
        toNest();
      });
    }, 900);
  }

  /* il maglio della fucina batte una volta sull'incudine: "din" e tre scintille */
  function forgeDin() {
    const h = svg.querySelector('#hammer');
    if (!h) return;
    const at = (a) => h.setAttribute('transform', `translate(246,668) rotate(${a.toFixed(1)})`);
    tween(140, k => at(28 - 34 * k), () => { S.din(); sparks(190, 676, 3); tween(360, k => at(-6 + 34 * k)); });
  }
  /* la campana suona una volta, a sospiro finito */
  function ringBell() {
    const b = svg.querySelector('#bell');
    if (!b) return;
    S.bell();
    tween(1600, k => b.setAttribute('transform', `translate(104,604) rotate(${(10 * (1 - k) * Math.sin(k * Math.PI * 6)).toFixed(1)})`));
  }
  /* il cagnolino d'oro fa due saltelli quando la gemma entra nel nido */
  function dogHop() {
    const d = svg.querySelector('#dogIn');
    if (!d) return;
    tween(600, k => d.setAttribute('transform', `translate(0,${(-14 * Math.abs(Math.sin(k * Math.PI * 2))).toFixed(1)})`), () => d.removeAttribute('transform'));
  }

  function toNest() {
    setPose('walk'); Sound.wheee();
    const x0 = CUB_X, x1 = NEST_X - 70;
    tween(1500, k => placeCub(x0 + (x1 - x0) * k), () => {
      els.carry.setAttribute('opacity', 0);
      drawNest(state.gems);
      dogHop();
      Sound.melody(state.gems === 1 ? 3 : state.gems === 2 ? 5 : 8);
      sparks(NEST_X, ROCK_Y - 30);
      setPose('joy');
      later(() => {
        if (state.gems >= GEMS_PER_GAME || state.easyFinal) { finish(); return; }
        els.cubFlip.setAttribute('transform', 'scale(-1,1)');
        setPose('walk');
        tween(1000, k => placeCub(x1 + (x0 - x1) * k), () => {
          els.cubFlip.removeAttribute('transform');
          setPose('idle');
          state.gemIdx++;
          state.mode = 'aim';
          newGem();
        });
      }, 1300);
    });
  }

  /* ---------------- fine partita ---------------- */
  function finish() {
    state.mode = 'end';
    setPose('dance');
    logSession(true);
    Store.countPlayed(LAND);
    const ds = Games.day(LAND);
    later(() => tip('end'), 600);   // prima del sospiro del vulcano; sparisce quando arrivano i bottoni
    later(() => {
      setPose('idle');
      // il vulcano si calma: la lava diventa un bagliore tiepido, sospiro
      state.calm = true;
      root.classList.add('calm');
      later(() => { root.classList.add('sigh'); S.sigh(); }, 1200);
      later(() => root.classList.remove('sigh'), 2600);
      const bell = !!svg.querySelector('#bell');
      if (bell) later(ringBell, 2600);
      later(() => {
        if (ds.limit > 0) {
          const tq = svg.querySelector(`.torch[data-i="${ds.done - 1}"]`);
          if (tq) { tq.classList.add('going', 'out'); Sound.torchOut(); }
        }
        later(() => {
          hideTip(true);
          if (ds.night) goodnight();
          else if (ds.asleep) { setPose('sleepy'); els.bigWrap.classList.add('show'); }
          else els.endBtns.classList.add('show');
        }, 1400);
      }, bell ? 3600 : 2800);
    }, 1900);
  }

  /* ultima partita della giornata: ninna nanna, poi la mappa (che è di notte) */
  function goodnight() {
    state.mode = 'ritual';
    els.night.setAttribute('opacity', 0.45);
    setPose('sleepy');
    Sound.lullaby();
    // frase per voi della nanna (non conta nel limite): sparisce prima che arrivi il bottone della mappa
    later(() => tip('night'), 1500);
    later(() => hideTip(true), 9500);
    later(() => els.bigWrap.classList.add('show'), 10000);
  }
  /* il vulcano dorme fino a domani */
  function showAsleep(night) {
    els.startBox.style.display = 'none';
    state.calm = true;
    root.classList.add('calm');
    if (night) { els.night.style.transition = 'none'; els.night.setAttribute('opacity', 0.45); }
    placeCub(NEST_X - 70); setPose('sleepy');
    els.bigWrap.classList.add('show');
    Sound.lullaby(true);
  }

  /* ---------------- uscita a metà ---------------- */
  function leave() {
    Sound.tap();
    if (!state) return;
    // durante il rotolamento si aspetta la fine del tiro, poi si decide
    if (state.mode === 'roll' || state.mode === 'react') { state.pendingLeave = true; return; }
    const midFail = state.mode === 'aim' && state.fails > 0;
    if (midFail && !state.easyOffered) {
      state.easyOffered = true;
      state.prevMode = state.mode;
      state.mode = 'ask';
      els.askBox.classList.add('show');
      return;
    }
    if (midFail) state.m.exitAfterFail = true;
    exitNow();
  }
  /* "un'ultima facile": lo stampo si allarga intorno alla leva, la zampa aiuta, e la partita finisce */
  function easyMold(t, lava) { const a = clamp(t + SHIFT[lava] - 1, 1, 4); return [a, a + 3]; }
  function acceptEasy() {
    Sound.tap();
    els.askBox.classList.remove('show');
    state.m.exitAfterFail = true;
    state.m.easyAccepted = true;
    state.easyFinal = true;
    state.mold = easyMold(state.t, state.lava);
    if (!solvable(state.mold, state.lava)) { state.m.safeFallback = (state.m.safeFallback || 0) + 1; state.mold = [1, 7]; }
    drawMold();
    els.traces.innerHTML = '';
    state.lit = [state.t]; litBands();
    showPaw();
    state.mode = 'aim';
    state.shapeChosen = true;
    els.tiles.innerHTML = '';
    updateHandle();
  }
  function exitNow() {
    if (state && ['aim', 'react', 'roll', 'gem', 'ask'].includes(state.mode)) logSession(false);
    if (state && state.mode === 'end') logSession(true);
    unmount();
    onExit && onExit();
  }

  /* ---------------- livello e misure ---------------- */
  function triesPerGem() {
    const pg = state.m.perGem;
    if (!pg.length) return null;
    const total = pg.reduce((a, g) => a + (g.paw ? Math.max(4, g.shots.length) : g.shots.length), 0);
    return total / pg.length;
  }
  /* giorno di una partita: quello dell'iPad (le partite vecchie hanno solo l'ora) */
  function sday(s) {
    if (s.day) return s.day;
    const d = new Date(s.date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  const daysFrom = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
  /* tacche giuste per uno stampo e una lava */
  function validFor(mold, lava) {
    const a = [];
    for (let t = 1; t <= 7; t++) { const s = t + SHIFT[lava]; if (s >= mold[0] && s <= mold[1]) a.push(t); }
    return a;
  }
  const sameMold = (a, b) => a[0] === b[0] && a[1] === b[1];
  /* "Prevede la lava": gemme in cui la lava è cambiata e la tacca dell'ultimo tiro della gemma prima non va
     più bene. Previsto = il primo tiro parte da una tacca spostata dalla parte giusta; si conta anche la parte
     sbagliata. Fuori dal conto: la gemma dopo una presa con la zampa (la tacca rimasta era già sbagliata), quelle
     con l'aiuto chiesto prima del tiro (accende le tacche giuste), quelle in cui cambia anche il posto (basta
     seguire lo stampo). Vale anche per le partite vecchie, ricostruendo dalla sequenza. */
  function foresee(perGem) {
    const r = { n: 0, ok: 0, okIn: 0, wrong: 0, ms: [] };   // okIn: previsto ed entrato al primo tiro (frase "secchio")
    for (let i = 1; i < (perGem || []).length; i++) {
      const a = perGem[i], b = perGem[i - 1];
      if (!a.shots || !a.shots.length || !b.shots || !b.shots.length) continue;
      if (a.lava === b.lava || b.paw || a.help === 'before' || !sameMold(a.mold, b.mold)) continue;
      const t0 = b.shots[b.shots.length - 1][0], v = validFor(a.mold, a.lava);
      if (!v.length || v.includes(t0)) continue;
      r.n++;
      const d = (a.shots[0][0] - t0) * (v[0] > t0 ? 1 : -1);
      if (d > 0) { r.ok++; if (a.shots[0][1] === 'in') r.okIn++; } else if (d < 0) r.wrong++;
      if (typeof a.ms === 'number') r.ms.push(a.ms);
    }
    return r;
  }
  /* primo tiro dentro alle gemme in cui è cambiato qualcosa (dall'8); okLava: tra queste, con la lava cambiata */
  function firstIn(perGem) {
    const r = { n: 0, ok: 0, okLava: 0 };
    for (let i = 1; i < (perGem || []).length; i++) {
      const a = perGem[i], b = perGem[i - 1];
      if (!a.shots || !a.shots.length || (a.lava === b.lava && sameMold(a.mold, b.mold))) continue;
      r.n++;
      if (a.shots[0][1] === 'in') { r.ok++; if (a.lava !== b.lava) r.okLava++; }
    }
    return r;
  }
  /* partite al livello di adesso, da quando c'è */
  function atLevel(g) {
    const since = g.levelSince || '';
    return g.sessions.filter(s => !s.ignored && s.level === g.level && sday(s) >= since);
  }
  function setLevel(g, to, how) {
    const today = Store.today();
    g.levelChange = { from: g.level, to, day: today, how, at: new Date().toISOString() };
    g.level = to; g.levelAt = to; g.levelSince = today; g.streak = 0;
    if (how === 'su') g.lastUp = today; else g.lastDown = today;
    if (to > (g.maxLevel || 0)) g.maxLevel = to;
  }
  /* un livello nuovo al giorno in tutta la mappa: se oggi è già salito un altro gioco, la salita scatta un altro giorno */
  function riseOrHold(g) { if (Store.riseAllowed()) setLevel(g, g.level + 1, 'su'); else Store.holdRise(ID); }
  /* Dal 6 si sale solo se: ha giocato al livello in almeno 2 giorni diversi (non serve se torna a un livello già
     superato); le ultime 2 partite al livello sono finite, con al massimo 2 tiri per gemma e senza uscite dopo un
     tiro non riuscito; al 7 prevede la lava in almeno metà dei cambi (almeno 4, contando all'indietro) e dalla
     parte sbagliata al massimo uno ogni 4; all'8 il primo tiro entra in almeno metà delle gemme 2 e 3 delle
     ultime 2 partite, e almeno una di queste aveva la lava cambiata. Al massimo un livello al giorno. Al 10 si resta. */
  function canRise(g) {
    const lv = g.level;
    if (!LEVELS[lv + 1] || g.lastUp === Store.today()) return false;
    const mine = atLevel(g), last2 = mine.slice(-2);
    if (last2.length < 2 || !last2.every(s => s.completed && !s.exitAfterFail && typeof s.triesPerGem === 'number' && s.triesPerGem <= 2)) return false;
    if (lv >= (g.maxLevel || 0) && new Set(mine.map(sday)).size < 2) return false;
    if (lv === 7) {
      let n = 0, ok = 0, wrong = 0;
      for (let i = mine.length - 1; i >= 0 && n < 4; i--) { const f = foresee(mine[i].perGem); n += f.n; ok += f.ok; wrong += f.wrong; }
      if (n < 4 || ok * 2 < n || wrong * 4 > n) return false;
    }
    if (lv === 8) {
      let n = 0, ok = 0, okLava = 0;
      last2.forEach(s => { const f = firstIn(s.perGem); n += f.n; ok += f.ok; okLava += f.okLava; });
      if (!n || ok * 2 < n || !okLava) return false;
    }
    return true;
  }
  /* Fino al 5: sale dopo 2 partite di fila con al massimo 2 tiri per gemma e nessuna uscita dopo un tiro non
     riuscito (al massimo una volta al giorno). Dal 6: vedi canRise.
     Scende fino al 6: se la media supera 3 tiri per gemma o se è uscito subito dopo un tiro non riuscito.
     Dal 7: dopo un'uscita dopo un tiro non riuscito, o dopo 2 partite di fila sopra 3 tiri per gemma; mai perché
     non prevede; al massimo una volta al giorno. Sempre in silenzio, dalla partita dopo. */
  function adapt(completed) {
    const g = store();
    if (!g.auto || g.level !== state.level) return;
    const tries = triesPerGem(), lv = g.level, hard = (s) => typeof s.triesPerGem === 'number' && s.triesPerGem > 3;
    if (lv <= 6) {
      if (state.m.exitAfterFail || (tries !== null && tries > 3)) {
        if (lv > 1) setLevel(g, lv - 1, 'giù'); else g.streak = 0;
        Store.save(); return;
      }
    } else if (g.lastDown !== Store.today()) {
      const mine = atLevel(g), n = mine.length;
      if (state.m.exitAfterFail || (n >= 2 && hard(mine[n - 1]) && hard(mine[n - 2]))) { setLevel(g, lv - 1, 'giù'); Store.save(); return; }
    }
    if (lv <= 5) {
      if (completed && tries !== null && tries <= 2) {
        g.streak = (g.streak || 0) + 1;
        if (g.streak >= 2 && g.lastUp !== Store.today()) riseOrHold(g);
      } else g.streak = 0;
    } else if (completed && canRise(g)) riseOrHold(g);
    Store.save();
  }

  function logSession(completed) {
    if (!state || state.logged) return;
    const m = state.m;
    const anyShot = m.perGem.length || (state.gemRec && state.gemRec.shots.length);
    if (!completed && !anyShot) return;
    state.logged = true;
    const perGem = m.perGem.slice();
    if (!completed && state.gemRec && state.gemRec.shots.length && !perGem.includes(state.gemRec)) perGem.push(Object.assign({ unfinished: true }, state.gemRec));
    const shotsTotal = perGem.reduce((a, gg) => a + gg.shots.length, 0);
    const pg = perGem.map(gg => ({ mold: gg.mold, lava: gg.lava, shape: gg.shape, shots: gg.shots, paw: !!gg.paw, unfinished: !!gg.unfinished,
      t0: gg.t0, touch: !!gg.touch, ms: gg.ms, chg: gg.chg || null, help: gg.help || null }));
    const fs = foresee(pg), fi = firstIn(pg);
    if (state.cfg !== state.level) store().lastCfg = state.cfg;
    const date = new Date().toISOString(), tipsNo = Store.tipsOffOf(ID, TIPS);
    state.loggedDate = date;   // le frasi di fine partita e della nanna si aggiungono dopo
    Store.logSession(ID, {
      date,
      ...(state.tips.length ? { tips: state.tips.slice() } : {}),
      ...(Store.tipsOn() ? {} : { tipsOff: true }),
      ...(tipsNo.length ? { tipsNo } : {}),
      day: Store.today(),
      level: state.level,
      cfg: state.cfg,
      completed,
      gems: state.gems,
      seconds: Math.round((Date.now() - state.startedAt) / 1000),
      shots: shotsTotal,
      triesPerGem: triesPerGem(),
      adjRight: m.adjRight, adjAfterFail: m.adjAfterFail, adj: m.adj, repeats: m.repeats,
      helpAsked: m.helpAsked, helpAuto: m.helpAuto, pawGems: m.pawGems,
      lavaFirstOk: m.lavaFirstOk, lavaFirstTotal: m.lavaFirstTotal,
      foreseeN: fs.n, foreseeOk: fs.ok, foreseeWrong: fs.wrong, firstInN: fi.n, firstInOk: fi.ok,
      halfPulls: m.halfPulls,
      avgPause: m.pauses.length ? Math.round(m.pauses.reduce((a, b) => a + b, 0) / m.pauses.length) : null,
      exitAfterFail: m.exitAfterFail, easyAccepted: m.easyAccepted,
      ...(m.safeFallback ? { safeFallback: m.safeFallback } : {}),
      perGem: pg
    });
    adapt(completed);
  }

  function unmount() {
    rafs.forEach(cancelAnimationFrame); rafs = [];
    timers.forEach(clearTimeout); timers = [];
    drag = null;
    if (root) root.remove();
    root = svg = els = state = null;
  }

  /* avvisi per l'adulto in cima alla sezione del vulcano */
  const EXPECT = {
    6: 'La lava cambia a ogni gemma, mai alla prima.',
    7: 'Lo stampo è stretto: quando la lava cambia, il primo tiro spesso non entra.',
    8: 'Lo stampo stretto cambia posto oppure cambia la lava: una cosa sola per gemma.',
    9: 'Una volta per partita cambiano lava e posto insieme: prima il secchio, poi lo stampo.',
    10: 'Ogni partita è una delle situazioni già viste.'
  };
  function notices(fmtDay) {
    const g = store(), all = g.sessions.filter(s => !s.ignored), today = Store.today(), out = [];
    const last = all[all.length - 1], ch = g.levelChange;
    if (ch && ch.how === 'su' && ch.to === g.level && !all.some(s => s.level === g.level && (ch.at ? s.date > ch.at : sday(s) >= ch.day)))
      out.push(`<b>Livello nuovo (${g.level}): alla prossima partita state vicini.</b> ${EXPECT[g.level] || ''} Non ditegli che è nuovo.${g.level >= 7 ? ' Non promettete gli oggetti del vulcano.' : ''}`);
    if (ch && ch.how === 'giù' && ch.to === g.level && daysFrom(ch.day, today) <= 1)
      out.push(`Il livello è sceso da ${ch.from} a ${ch.to} il ${fmtDay(ch.day)}. È normale: non ditelo a lui.`);
    if (g.auto && (g.level === 7 || g.level === 8)) {
      const days = new Set(atLevel(g).map(sday)).size;
      if (days >= 4) out.push(`Da ${days} giorni di gioco al livello ${g.level}, e non sale da solo. Va bene così. Se lo vedete annoiato o sbaglia apposta, potete portarlo al livello ${g.level + 1} qui sotto (mai davanti a lui), fare una sola partita al giorno, oppure provare fuori dallo schermo il gioco del miele e dell'acqua.`);
    }
    const last3 = all.slice(-3);
    if (last3.filter(s => s.blame === 'si').length >= 2) out.push('"Colpa al gioco" in 2 delle ultime 3 partite: valutate di scendere di un livello, in silenzio.');
    if (last && last.adjAfterFail >= 2 && typeof last.avgPause === 'number' && last.avgPause < 2000)
      out.push('Nell\'ultima partita, dopo un tiro non riuscito, ha tirato di nuovo dopo meno di 2 secondi: può essere fretta o noia.');
    const last2 = all.slice(-2);
    if (last2.length === 2 && last2.every(s => s.completed && s.seconds < 45))
      out.push('Le ultime 2 partite sono durate meno di 45 secondi. Se lo vedete annoiato, fate una sola partita al giorno.');
    const firstOk = all.find(s => foresee(s.perGem).ok > 0);
    if (firstOk && daysFrom(sday(firstOk), today) <= 1)
      out.push(`Il ${fmtDay(sday(firstOk))}, per la prima volta, ha spostato la leva prima del tiro dopo un cambio di lava.`);
    if (!out.length) return '';
    return `<div style="background:#FFF4C2;border-radius:12px;padding:10px 16px;margin:12px 0">${out.map(x => `<p style="margin:6px 0">${x}</p>`).join('')}</div>`;
  }

  /* tabella per l'area genitori */
  function parentsTable(sessions, fmtDate) {
    const fmtDay = (d) => { const p = String(d).split('-'); return p.length === 3 ? `${+p[2]}/${+p[1]}` : d; };
    const blameCol = sessions.some(s => s.level >= 6);
    const foreLabel = (s) => {
      const f = foresee(s.perGem);
      if (!f.n) return '-';
      const sec = f.ms.length ? `<br><span class="muted">${Math.round(f.ms.reduce((a, b) => a + b, 0) / f.ms.length / 100) / 10} s</span>` : '';
      return `${f.ok} su ${f.n}${f.wrong ? ` (${f.wrong} dalla parte sbagliata)` : ''}${sec}`;
    };
    const rows = sessions.map(s => `<tr>
      <td>${fmtDate(s.date)}</td><td>${s.cfg && s.cfg !== s.level ? `${s.level} (come ${s.cfg})` : s.level}</td>
      <td>${s.gems}${s.completed ? '' : ' (uscito)'}${s.easyAccepted ? ' (ultima facile)' : ''}</td>
      <td>${s.triesPerGem === null || s.triesPerGem === undefined ? '-' : (Math.round(s.triesPerGem * 10) / 10)}</td>
      <td>${s.adjAfterFail ? `${s.adjRight}/${s.adjAfterFail}` : '-'}</td>
      <td>${s.repeats || 0}</td>
      <td>${s.helpAsked || 0} / ${s.helpAuto || 0}</td>
      <td>${foreLabel(s)}</td>
      <td>${s.exitAfterFail ? 'sì' : '-'}</td>
      ${blameCol ? `<td>${s.level >= 6 ? `<button class="purpose hold" data-note="blame" data-game="${ID}" data-date="${s.date}">${s.blame === 'si' ? 'sì' : s.blame === 'no' ? 'no' : '–'}</button>` : ''}</td>` : ''}
      <td>${Math.round(s.seconds / 60 * 10) / 10} min</td></tr>`).join('');
    return `${notices(fmtDay)}<div style="overflow-x:auto"><table>
      <thead><tr><th>Quando</th><th>Liv.</th><th>Gemme</th><th>Tiri per gemma</th><th>Leva dalla parte giusta</th><th>Stessa tacca</th><th>Aiuti chiesti / arrivati da soli</th><th>Prevede la lava</th><th>Uscito dopo un tiro non riuscito</th>${blameCol ? '<th>Colpa al gioco?</th>' : ''}<th>Durata</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <p class="muted" style="margin-top:12px;font-size:14px">
      <b>Livello</b>: al 10 ogni partita è una delle situazioni dei livelli 4-9, scritta tra parentesi.
      <b>Tiri per gemma</b>: una gemma presa con la zampa del drago conta 4. La gemma è uguale dopo 1 o 4 tiri.
      <b>Leva dalla parte giusta</b>: dopo un tiro non riuscito, volte in cui al tiro successivo la leva era stata spostata nella direzione giusta (più su dopo un tiro corto, più giù dopo uno lungo), su tutte le volte. Conta come cambia nel tempo.
      <b>Stessa tacca</b>: ha ritirato dalla stessa tacca dopo un tiro non riuscito.
      <b>Aiuti</b>: chiesti toccando la testa del drago / arrivati da soli dopo 3 tiri non riusciti. Chiedere aiuto è una scelta, non un errore; se lo chiede sempre prima di provare, è un'informazione per voi.
      <b>Prevede la lava</b> (dal livello 5): quando la lava cambia e la tacca di prima non va più bene, volte in cui ha spostato la leva dalla parte giusta prima del primo tiro, cioè guardando il secchio invece di aspettare l'esito; tra parentesi le volte dalla parte sbagliata; sotto, i secondi tra lo sblocco della maniglia e il primo tiro. Non contano la gemma dopo una presa con la zampa, quelle con l'aiuto chiesto prima del tiro e quelle in cui cambia anche il posto. È la misura principale dal livello 6: ci si aspetta circa una volta su due, non sempre. Aspettare l'esito non è un errore.
      <b>Uscito dopo un tiro non riuscito</b>: il segnale da guardare di più.${blameCol ? `
      <b>Colpa al gioco?</b> (dal livello 6): tenete premuto il bottone un secondo (sì, no, non so) se ha detto "imbroglia", "non è giusto", o ha dato la colpa al gioco o a voi. Resta nei dati che mandate.` : ''}</p>`;
  }

  Games.register({
    id: ID,
    title: 'Il vulcano tranquillo',
    skill: 'Riprovare e aggiustare (flessibilità)',
    levels: LEVELS,
    mount, unmount, parentsTable,
    _debug: () => state,   // solo per i test automatici
    _calc: { foresee, firstIn, canRise, validFor, atLevel },
    _checkLevels: checkLevels,   // prova "mai una situazione impossibile": deve dare ok: true
    guide: [
      'Il cucciolo vuole riempire uno stampo di lava: la leva decide quanto lontano arriva la palla (più alta, più lontano), la maniglia la fa partire. Il risultato dipende solo dalla leva, mai da come si tira la maniglia.',
      'Un tiro che non riesce lascia un sasso sulla riva e la leva resta dov\'era, con il pomo che si illumina finché il bambino non la tocca: servono per capire cosa cambiare. La gemma è uguale dopo uno o quattro tiri, e il bambino non vede mai un conteggio.',
      'Dopo tre tiri non riusciti il drago grande aiuta e il quarto riesce. Toccando la testa del drago si chiede un aiuto: illumina la leva, non tira mai al posto suo. Chiamarlo è una scelta.',
      'Leva e maniglia le usa il bambino. L\'adulto sta accanto, guarda con lui e non tocca la leva.',
      'Quando non riesce, non dite "hai sbagliato" e non date la soluzione: dite "È arrivata quasi lì. Cosa cambiamo?". Altre frasi: "Hai provato un altro modo, ed è servito." "Sì, è difficile. Il vulcano è fatto così. Ancora una o aiuto?" "Hai spostato dalla parte giusta. Dov\'è arrivata adesso?"',
      'Quando la lava cambia (livelli 5 e 6): nelle prime partite, quando scende qualcosa nel secchio, chiedete una volta sola "Com\'è la lava? Allora…", senza dire la risposta; poi silenzio: il secchio lo guarda lui, ne parlate alla fine. Ripeterlo a ogni tiro diventa un controllo. Dal livello 7 nessuna domanda sul secchio durante la partita. Se ha spostato la leva prima del tiro ed è entrata: "Hai guardato il secchio prima di tirare: per questo è entrata" (si loda il modo, non lui), anche a fine partita. Se dice "imbroglia" o si arrabbia: "Fa arrabbiare quando cambia." Il silenzio vale per il secchio, non per la rabbia: dare un nome a quello che sente va sempre bene. "Io dico che arriva qui. E tu?" non si dice nella partita (la leva la sposterebbe il vostro suggerimento): si gioca in cucina, con il miele (qui sotto).',
      'Da evitare: "sei un campione", "sei bravissimo!", "dai, è facile!", "ormai per te è facile", "te l\'avevo detto", "guarda il colore, alzala!", dire la tacca giusta, contare i tiri ad alta voce, i confronti con altri bambini. Se dà la colpa al gioco o a voi, non dategli ragione ("il gioco ha imbrogliato") e non dategli torto ("no, hai sbagliato tu"): non discutete.',
      'Il numero di partite lo decidete voi prima di cominciare, non quando lui vuole smettere. Se esce subito dopo un tiro non riuscito, il gioco offre una volta "un\'ultima facile"; se rifiuta, si esce senza commenti.',
      'Il gioco serve davvero se "Quasi! Cosa cambio?" e "Com\'è…? Allora…" si dicono anche fuori dallo schermo, mai dopo un rimprovero: canestro, costruzioni, vestirsi ("Com\'è fuori? Allora cosa mettiamo?"). In cucina: miele e acqua su un vassoio inclinato, oppure miele freddo e miele tiepido: quale arriva più lontano? È la stessa causa della lava. Qui potete fare voi una previsione: "Io dico che arriva qui. E tu?", e se sbagliate: "Ho sbagliato io. Cosa cambio?" Altri bambini giocano solo se li invita lui: fanno il tifo, mai a turni sulla leva. Un ruolo per chi guarda: fare la voce di quello che scende nel secchio ("blob blob", "plic plic", "glu"), senza toccare lo schermo e senza dire la tacca.',
      'Segnali per fermarsi: "imbroglia" o "non è giusto" detto due volte, colpi sullo schermo, tiri a raffica, "quasi" cercati apposta ridendo, tre tiri uguali per far arrivare il drago grande, il vulcano rifiutato il giorno dopo. Segnali di noia: partite sotto i 45 secondi, errori fatti ridendo, il vulcano scelto sempre per ultimo. Cosa fare: chiudere con il rituale e, in un altro momento, abbassare di un livello qui sotto, oppure fare una sola partita al giorno. Mai parlare di livelli davanti a lui.',
      'Livelli: 1 stampo grande; 2 stampo grande ma più lontano, si impara in che verso spostare la leva; 3 stampo piccolo; 4 lo stampo cambia posto; 5 la lava cambia una volta (si vede cosa scende dallo scivolo del vulcano nel secchio: grumi scuri, la lava diventa densa, rosso scuro, e va meno lontano; gocce gialle, fluida, va più lontano; un fiotto arancione, torna normale); 6 la lava cambia a ogni gemma, mai alla prima; 7 stampo stretto, una tacca sola: ogni cambio di lava va previsto; 8 lo stampo stretto cambia posto oppure cambia la lava, una cosa per gemma; 9 una volta per partita cambiano tutti e due, prima il secchio e poi lo stampo; 10 ogni partita è una delle situazioni dei livelli 4-9.',
      'Salire e scendere: fino al 5 si sale dopo due partite di fila con al massimo 2 tiri per gemma. Dal 6 servono anche almeno 2 giorni di gioco su quel livello; per lasciare il 7 deve prevedere la lava almeno una volta su due, per lasciare l\'8 deve prendere al primo tiro almeno metà delle gemme in cui qualcosa cambia. Al massimo un livello al giorno; al 10 si resta. Fino al 6 si scende se servono più di 3 tiri per gemma o se esce dopo un tiro non riuscito; dal 7 dopo un\'uscita così o dopo due partite di fila sopra i 3 tiri per gemma, mai perché non prevede. Se resta fermo al 7 o all\'8 per 4 giorni non sale da solo: decidete voi (vedi l\'avviso qui sotto).',
      'La fucina di Efesto: con i livelli più alti mai raggiunti, nel vulcano compaiono una fucina con l\'incudine (7), un mantice (8), una campana (9) e un cagnolino d\'oro (10), e restano anche se il livello scende. Compaiono all\'inizio di una partita, senza festa. Non prometteteli mai come premio. Se chiede: "Chissà cosa ci fa Efesto."',
      'Frasi per voi sullo schermo (riga in basso "Per voi:"), una per partita, solo le prime volte; si accendono e si spengono tutte o una per una nella sezione "Frasi per voi sullo schermo". All\'inizio sono accese solo «Questa è l\'ultima partita di oggi» e quella sul primo tiro dopo un cambio nel secchio. Le frasi possibili: Prima di premere play, solo nella prima partita di vulcano del giorno: ai livelli 5-6 "Com\'è la lava?" (2 volte); ai livelli 6-9 il primo tiro dopo un cambio nel secchio spesso non entra, "Fa arrabbiare quando cambia" (3); poi silenzio quando scende qualcosa nel secchio (3); leva e maniglia le usa solo lui (2). Nell\'ultima partita: «Questa è l\'ultima partita di oggi» o «del vulcano» (3, non contano). A fine partita, fino ai bottoni: se ha previsto la lava ed è entrata «Hai guardato il secchio prima di tirare: per questo è entrata.» (3), altrimenti «Facciamo "aaah" anche noi, come il vulcano.» (3). Nella nanna (non conta): il vestirsi «Com\'è fuori? Allora cosa mettiamo?», poi il miele in cucina (2 e 2). Se chiede cosa c\'è scritto: «È un bigliettino per i grandi.»'
    ],
    // frasi per voi, per l'area genitori (interruttore per ogni frase; in debug "Prova" e "Esporta")
    tips: TIPS.map(t => ({ key: t.key, def: t.def !== false, at: t.at, max: t.max, when: t.when, try: t.try || null, text: lilla => t.text(W(lilla)) }))
  });
})();
