/* I due personaggi: il cucciolo verde (profilo 'verde') e la draghina lilla con i riccioli color paglia (profilo 'lilla').
   La draghina ha le stesse parti del cucciolo (zampe, occhio, bocca, guance), così le animazioni dei giochi valgono per tutti e due.
   È più piccola (scala 0,8), con la testa un po' più grande, senza corna. */
(function () {
  const L = { body: '#B79BDB', belly: '#EFE4F8', dark: '#9C7FC6', wing: '#D9C8F0', cheek: '#F4B3C2', line: '#5E4A86', curl: '#F3E4AE', curlLine: '#D8C27E' };

  const curl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${L.curl}" stroke="${L.curlLine}" stroke-width="2.5"/>
    <path d="M${x - r * 0.4},${y + r * 0.1} a${r * 0.4},${r * 0.4} 0 1 1 ${r * 0.5},${r * 0.3}" fill="none" stroke="${L.curlLine}" stroke-width="2"/>`;

  /* la draghina grande, per i giochi: stesse classi del cucciolo di drago.js */
  const DRAGHINA_PARTS = `
    <path d="M-22,-26 C-46,-24 -56,-12 -62,-4 l-6,-8 l2,14 l12,2 C-46,-8 -36,-12 -20,-14 Z" fill="${L.dark}"/>
    <g class="tailCurl">${curl(-66, -6, 7)}</g>
    <g class="leg legA"><ellipse cx="-10" cy="-6" rx="8" ry="7" fill="${L.dark}"/></g>
    <g class="leg legB"><ellipse cx="12" cy="-6" rx="8" ry="7" fill="${L.dark}"/></g>
    <ellipse cx="0" cy="-30" rx="26" ry="22" fill="${L.body}"/>
    <ellipse cx="5" cy="-25" rx="15" ry="13" fill="${L.belly}"/>
    <path d="M-12,-46 C-26,-70 -4,-68 -2,-52 Z" fill="${L.wing}"/>
    <circle cx="20" cy="-68" r="27" fill="${L.body}"/>
    <ellipse cx="42" cy="-59" rx="13" ry="10" fill="${L.body}"/>
    <circle cx="49" cy="-62" r="2.3" fill="${L.line}"/>
    <g class="curls">${curl(0, -88, 9)}${curl(15, -96, 9)}${curl(31, -93, 8.5)}${curl(-8, -74, 8)}${curl(40, -84, 7)}</g>
    <g class="cubEye"><circle cx="27" cy="-71" r="9" fill="#fff"/><circle cx="30" cy="-71" r="5" fill="#2B2440"/><circle cx="31.8" cy="-73.2" r="1.8" fill="#fff"/>
      <path d="M33,-80 l4,-4 M28,-81 l1,-5" stroke="${L.line}" stroke-width="2" stroke-linecap="round"/></g>
    <path class="cubEyeClosed" d="M20,-70 q7,6 14,0" fill="none" stroke="${L.line}" stroke-width="3" stroke-linecap="round"/>
    <path class="cubMouth" d="M36,-52 q6,4 11,0" fill="none" stroke="${L.line}" stroke-width="2.5" stroke-linecap="round"/>
    <ellipse class="cubYawn" cx="42" cy="-51" rx="5" ry="7" fill="${L.line}"/>
    <g id="cheeks"><circle cx="34" cy="-56" r="8" fill="${L.cheek}"/></g>`;

  /* piccoli, per la mappa e la casetta (guardano a destra) */
  const SMALL = {
    verde: `<ellipse cx="0" cy="-20" rx="20" ry="17" fill="#5FAF5A"/><circle cx="14" cy="-42" r="15" fill="#5FAF5A"/>
      <circle cx="18" cy="-45" r="5" fill="#fff"/><circle cx="20" cy="-45" r="2.8" fill="#2B2440"/>
      <path d="M8,-56 l3,-9 l5,8 z" fill="#F2C46D"/><path d="M-18,-18 l-18,6 l18,4 z" fill="#4C9A48"/>`,
    lilla: `<path d="M-14,-16 l-16,5 l15,3 z" fill="${L.dark}"/>${curl(-30, -11, 4.5)}
      <ellipse cx="0" cy="-16" rx="16" ry="13.5" fill="${L.body}"/><ellipse cx="3" cy="-13" rx="9" ry="8" fill="${L.belly}"/>
      <circle cx="12" cy="-36" r="14.5" fill="${L.body}"/>
      ${curl(3, -49, 5)}${curl(12, -53, 5)}${curl(21, -50, 4.6)}
      <circle cx="16" cy="-38" r="5" fill="#fff"/><circle cx="18" cy="-38" r="2.8" fill="#2B2440"/>
      <circle cx="20" cy="-31" r="4" fill="${L.cheek}"/>`
  };

  /* i personaggi addormentati (occhio chiuso), per chi ha finito le partite di oggi */
  const SLEEP = {
    verde: SMALL.verde.replace(/<circle cx="18" cy="-45" r="5" fill="#fff"\/><circle cx="20" cy="-45" r="2.8" fill="#2B2440"\/>/,
      '<path d="M13,-44 q5,4 10,0" fill="none" stroke="#2E5E2B" stroke-width="2.5" stroke-linecap="round"/>'),
    lilla: SMALL.lilla.replace(/<circle cx="16" cy="-38" r="5" fill="#fff"\/><circle cx="18" cy="-38" r="2.8" fill="#2B2440"\/>/,
      `<path d="M11,-37 q5,4 10,0" fill="none" stroke="${L.line}" stroke-width="2.5" stroke-linecap="round"/>`)
  };

  window.Characters = {
    LILLA: L,
    curl,
    /* parti interne del personaggio grande dei giochi; null per il cucciolo (resta quello disegnato nel gioco) */
    heroParts(p) { return p === 'lilla' ? DRAGHINA_PARTS : null; },
    heroScale(p) { return p === 'lilla' ? 0.8 : 1; },
    small(p, asleep) { return (asleep ? SLEEP : SMALL)[p === 'lilla' ? 'lilla' : 'verde']; }
  };
})();
