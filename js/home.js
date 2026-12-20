/* La casetta: la schermata di scelta quando giocano in due.
   Il papà drago dorme in mezzo, il cucciolo verde sul cuscino a sinistra, la draghina lilla su quello a destra.
   Chi ha ancora partite oggi è sveglio, con un anello che pulsa (i due anelli pulsano insieme, nessuno è "il primo");
   toccandolo si stiracchia, esce dalla porta e si va alla mappa. Chi ha finito dorme sotto l'ala del papà:
   toccarlo non fa niente. Qui non ci sono torce né gemme: i due non si confrontano mai.
   Chi gioca lo decide l'adulto, a voce. */
(function () {
  const SEAT = { verde: { x: 330, y: 676, flip: 1, wing: -1 }, lilla: { x: 870, y: 676, flip: -1, wing: 1 } };
  const DOOR = { x: 110, y: 470 };

  const CSS = `
#home-root { position:absolute; inset:0; background:#E8D6AE; }
#home-root .ring { animation: homeRing 1.6s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes homeRing { 50% { opacity:.35; transform: scale(1.06); } }
#home-root .kid.awake { cursor:pointer; }
#home-root .kid.awake .wag { animation: homeWag 3s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes homeWag { 0%,80%,100% { transform: rotate(0); } 86% { transform: rotate(-5deg); } 93% { transform: rotate(5deg); } }
#home-root .zz { animation: homeZz 2.4s ease-in-out infinite; }
@keyframes homeZz { 50% { transform: translateY(-8px); opacity:.5; } }
#home-root .dadBreath { animation: homeBreath 4s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes homeBreath { 35% { transform: scale(1,1.04); } }
#home-root .gear { position:absolute; top: calc(14px + env(safe-area-inset-top)); right: calc(14px + env(safe-area-inset-right));
  width:56px; height:56px; border-radius:50%; border:0; background:rgba(255,255,255,.35); display:grid; place-items:center; }
#home-root .gear svg { width:30px; height:30px; }
#home-root .gear .prog { position:absolute; inset:0; width:56px; height:56px; }
#home-root.busy .stage { pointer-events:none; }
`;

  const GEAR = `<button class="gear" aria-label="Area genitori">
    <svg class="prog" viewBox="0 0 56 56"><circle cx="28" cy="28" r="25" fill="none" stroke="#2B2440" stroke-width="4" stroke-dasharray="157" stroke-dashoffset="157" transform="rotate(-90 28 28)"/></svg>
    <svg viewBox="0 0 24 24"><path fill="#6B6478" d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm9 4c0-.6-.1-1.1-.2-1.6l2-1.6-2-3.4-2.4 1a8 8 0 0 0-2.8-1.6L15.2 2h-4l-.4 2.6a8 8 0 0 0-2.8 1.6l-2.4-1-2 3.4 2 1.6a8 8 0 0 0 0 3.2l-2 1.6 2 3.4 2.4-1c.8.7 1.8 1.3 2.8 1.6l.4 2.6h4l.4-2.6c1-.3 2-.9 2.8-1.6l2.4 1 2-3.4-2-1.6c.1-.5.2-1 .2-1.6z"/></svg>
  </button>`;

  const zzz = (x, y) => `<g class="zz" fill="#fff" stroke="#8C7FA8" stroke-width="1.5" font-weight="800" font-family="Avenir Next, Nunito, sans-serif">
    <text x="${x}" y="${y}" font-size="26">z</text><text x="${x + 18}" y="${y - 22}" font-size="34">Z</text></g>`;

  function kidSVG(p, awake) {
    const s = SEAT[p], sc = p === 'lilla' ? 2.9 : 3.1;
    return `<g class="kid ${awake ? 'awake' : 'asleep'}" data-p="${p}" transform="translate(${s.x},${s.y})">
      <ellipse cx="0" cy="8" rx="120" ry="26" fill="${p === 'lilla' ? '#C9B4E6' : '#9FCB8E'}"/>
      <ellipse cx="0" cy="0" rx="112" ry="20" fill="${p === 'lilla' ? '#DCCDF0' : '#BFE0AE'}"/>
      ${awake ? `<circle class="ring" cx="0" cy="-70" r="118" fill="none" stroke="#FFE08A" stroke-width="10" opacity=".85"/>` : ''}
      <g class="move"><g class="wag"><g transform="scale(${s.flip * sc},${sc})">${Characters.small(p, !awake)}</g></g></g>
      ${awake ? '' : zzz(s.flip > 0 ? 40 : -10, -150)}
      <circle class="hit" cx="0" cy="-70" r="125" fill="transparent"/>
    </g>`;
  }

  /* l'ala del papà, appoggiata come una coperta su chi dorme: la testa resta fuori */
  function wingSVG(p, closed) {
    if (!closed) return '';
    const kx = SEAT[p].x, g = kx < 600 ? -1 : 1;   // dal papà verso il cuscino
    const bx = 600 + g * 150, far = kx + g * 135, f = v => Math.round(v);
    let edge = '';
    for (let i = 1; i <= 6; i++) {
      const x = far - g * (i * (far - bx) * g / 6);
      edge += ` Q${f(x + g * (far - bx) * g / 12)},${i % 2 ? 676 : 684} ${f(x)},${i === 6 ? 704 : 698}`;
    }
    return `<g class="wing">
      <path d="M${bx},704 C${bx + g * 10},612 ${kx - g * 40},594 ${kx},600 C${kx + g * 70},606 ${far},632 ${far},698${edge} Z"
        fill="#E07A5F" stroke="#A8402C" stroke-width="5" stroke-linejoin="round"/>
      <g fill="none" stroke="#A8402C" stroke-width="5" stroke-linecap="round" opacity=".8">
        <path d="M${bx},700 Q${f((bx + kx) / 2)},640 ${f(kx - g * 10)},604"/><path d="M${bx},700 Q${f(kx)},660 ${f(kx + g * 80)},616"/><path d="M${bx},700 Q${f(kx + g * 40)},690 ${f(far - g * 6)},664"/>
      </g></g>`;
  }

  function render(container, onPick, onParents) {
    if (!document.getElementById('css-home')) {
      const st = document.createElement('style'); st.id = 'css-home'; st.textContent = CSS; document.head.appendChild(st);
    }
    const dv = Store.dayOf('verde'), dl = Store.dayOf('lilla');
    // il cucciolo resta sveglio finché non ha fatto la sera della tana (il fiocco sul forziere)
    const vEve = Store.eveningOpen('verde');
    const night = dv.night && dl.night && !vEve;
    let planks = '';
    for (let i = 1; i < 9; i++) planks += `<line x1="${i * 140}" y1="690" x2="${i * 140 - 40}" y2="800" stroke="#9A6B43" stroke-width="3"/>`;
    container.innerHTML = `<div id="home-root"${night ? ' class="night"' : ''}>
      <svg class="stage" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet">
        <rect width="1200" height="800" fill="#F4E7C8"/>
        <rect width="1200" height="34" fill="#9A6B43"/><rect width="28" height="690" fill="#9A6B43"/><rect x="1172" width="28" height="690" fill="#9A6B43"/>
        <rect y="690" width="1200" height="110" fill="#B98552"/>${planks}
        <!-- finestra: giorno o notte -->
        <g transform="translate(600,190)">
          <circle r="92" fill="${night ? '#2A3366' : '#BFE3F5'}"/>
          ${night ? '<circle cx="28" cy="-24" r="26" fill="#FFF3C4"/><circle cx="40" cy="-32" r="22" fill="#2A3366"/><circle cx="-40" cy="20" r="3" fill="#fff"/><circle cx="-14" cy="-50" r="2.5" fill="#fff"/><circle cx="46" cy="40" r="2.5" fill="#fff"/>'
            : '<circle cx="-30" cy="-28" r="22" fill="#FFE08A"/><path d="M-92,40 Q-30,10 30,36 T92,30 V92 H-92 Z" fill="#A7C483"/>'}
          <circle r="92" fill="none" stroke="#9A6B43" stroke-width="16"/>
          <path d="M-92,0 H92 M0,-92 V92" stroke="#9A6B43" stroke-width="8"/>
        </g>
        <!-- porta tonda -->
        <circle cx="${DOOR.x}" cy="${DOOR.y}" r="86" fill="#FFE9A8"/>
        <path d="M40,500 Q110,470 180,500 L180,540 L40,540 Z" fill="#A7C483" opacity=".8"/>
        <circle cx="${DOOR.x}" cy="${DOOR.y}" r="86" fill="none" stroke="#9A6B43" stroke-width="16"/>
        <!-- il papà, sdraiato in mezzo -->
        <g class="dad"><g class="dadBreath">
          <ellipse cx="600" cy="700" rx="190" ry="88" fill="#D2553A"/>
          <ellipse cx="600" cy="752" rx="140" ry="40" fill="#F2C46D"/>
          <g fill="#A8402C"><path d="M470,628 l18,-38 l20,36 z"/><path d="M560,612 l20,-40 l22,38 z"/><path d="M650,616 l20,-38 l20,36 z"/></g>
          <g transform="translate(600,600)">
            <ellipse cx="0" cy="0" rx="78" ry="56" fill="#D2553A"/>
            <path d="M-50,-44 l-10,-46 l30,36 z" fill="#F2C46D"/><path d="M50,-44 l10,-46 l-30,36 z" fill="#F2C46D"/>
            <ellipse cx="0" cy="26" rx="46" ry="26" fill="#E06A4E"/>
            <ellipse cx="-14" cy="22" rx="5" ry="4" fill="#7A2A1A"/><ellipse cx="14" cy="22" rx="5" ry="4" fill="#7A2A1A"/>
            <path d="M-40,-12 q14,10 28,0 M12,-12 q14,10 28,0" fill="none" stroke="#5A1E12" stroke-width="5" stroke-linecap="round"/>
          </g>
        </g>${zzz(680, 520)}</g>
        ${kidSVG('verde', !dv.night || vEve)}
        ${kidSVG('lilla', !dl.night)}
        ${wingSVG('verde', dv.night && !vEve)}${wingSVG('lilla', dl.night)}
        ${night ? '<rect width="1200" height="800" fill="#1E2346" opacity=".35" pointer-events="none"/>' : ''}
      </svg>
      ${Novita.BUTTON}${GEAR}
    </div>`;
    const root = container.querySelector('#home-root');
    if (night) {
      // tutti e due hanno finito: notte grande, ninna nanna una volta, poi silenzio
      if (!render.lullabyDay || render.lullabyDay !== Store.today()) { render.lullabyDay = Store.today(); try { Sound.lullaby(true); } catch (e) { /* va bene così */ } }
    }
    container.querySelectorAll('.kid.awake').forEach(k => {
      let down = false;
      k.addEventListener('pointerdown', () => { down = true; });
      k.addEventListener('pointerleave', () => { down = false; });
      k.addEventListener('pointerup', () => {
        if (!down || root.classList.contains('busy')) return; down = false;
        pick(k.dataset.p);
      });
    });

    function pick(p) {
      Sound.unlock();
      root.classList.add('busy');
      const k = container.querySelector(`.kid[data-p="${p}"]`), mv = k.querySelector('.move'), s = SEAT[p];
      // il suo verso: il cucciolo uno sbuffo allegro, la draghina un trillo più acuto
      if (p === 'lilla') { [880, 1175, 1397].forEach((f, i) => Sound.tone('triangle', f, f, 0.12, 0.12, i * 0.07)); }
      else { Sound.tone('triangle', 500, 760, 0.14, 0.12); Sound.tone('triangle', 640, 900, 0.12, 0.1, 0.12); }
      k.querySelector('.ring') && k.querySelector('.ring').remove();
      // l'altro si accoccola contro il papà
      const other = container.querySelector(`.kid[data-p="${p === 'lilla' ? 'verde' : 'lilla'}"] .move`);
      if (other) try { other.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${p === 'lilla' ? 40 : -40}px,10px)` }], { duration: 900, fill: 'forwards', easing: 'ease-out' }); } catch (e) { /* va bene così */ }
      // si stiracchia, poi cammina fino alla porta
      const dx = DOOR.x - s.x, dy = DOOR.y + 120 - s.y;
      try {
        mv.animate([
          { transform: 'translate(0,0) scale(1,1)' }, { transform: 'translate(0,0) scale(1.08,.9)', offset: 0.12 },
          { transform: 'translate(0,-20px) scale(.95,1.12)', offset: 0.25 }, { transform: 'translate(0,0) scale(1,1)', offset: 0.35 },
          { transform: `translate(${dx}px,${dy}px) scale(.6,.6)`, opacity: 1, offset: 0.92 },
          { transform: `translate(${dx}px,${dy}px) scale(.5,.5)`, opacity: 0 }
        ], { duration: 2000, fill: 'forwards', easing: 'ease-in-out' });
      } catch (e) { /* va bene così */ }
      setTimeout(() => { Sound.tone('sine', 420, 880, 0.1, 0.1); }, 1700);
      setTimeout(() => { if (container.contains(root)) onPick(p); }, 2000);
    }

    Novita.wire(container);
    // l'area genitori: tenere premuto l'ingranaggio per 1,5 secondi
    const gear = container.querySelector('.gear');
    const ring = gear.querySelector('.prog circle');
    let start = 0, rafId = null;
    const tick = (now) => {
      const k = Math.min(1, (now - start) / 1500);
      ring.setAttribute('stroke-dashoffset', 157 * (1 - k));
      if (k >= 1) { cancel(); onParents(); return; }
      rafId = requestAnimationFrame(tick);
    };
    const cancel = () => { cancelAnimationFrame(rafId); ring.setAttribute('stroke-dashoffset', 157); };
    gear.addEventListener('pointerdown', e => { e.preventDefault(); start = performance.now(); rafId = requestAnimationFrame(tick); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => gear.addEventListener(ev, cancel));
    gear.addEventListener('contextmenu', e => e.preventDefault());
  }

  window.HomeScreen = { render };
})();
