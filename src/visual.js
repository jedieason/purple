const paths = {
  book: 'M12 6C9 4 6 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6q-1.5 1-1.5 2.4M12 17h.01',
  lock: 'M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2M7 10V7a5 5 0 1 1 10 0v3M12 15v2',
  cap: 'm1.5 9 10.5-5 10.5 5L12 14zM5 11v6q7 5 14 0v-6M22 9v7',
  case: 'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M8 7V5q0-2 2-2h4q2 0 2 2v2M2 12q10 4 20 0M12 13v3',
  wallet: 'M19 8V4q0-1-2-1L5 6Q2 7 3 11v7q0 3 3 3h13q2 0 2-2V10q0-2-2-2H4m17 4h-5a2.5 2.5 0 0 0 0 5h5',
  heart: 'M12 21 3 12C-2 5 7 0 12 6 17 0 26 5 21 12Z',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  down: 'm6 9 6 6 6-6',
  next: 'm9 6 6 6-6 6',
  prev: 'm15 6-6 6 6 6',
  spark: 'M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3M19 2v6m-3-3h6M19 17v4m-2-2h4',
  house: 'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9',
  leaf: 'M21 3C17 6 5 1 4 12a8 8 0 0 0 13 6q5-4 4-15M2 22 15 10',
  edit: 'M14 5l5 5M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1Z',
  x: 'M6 6l12 12M6 18 18 6',
  check: 'm4 13 5 5L20 6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  grid: 'M3 3h18v18H3zM3 8h18M3 16h18M8 3v18M16 3v18',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4m-7 8h3',
  print: 'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
  plus: 'M5 12h14M12 5v14',
  back: 'M21 12H4m7-7-7 7 7 7',
}
export const icon = (key, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${paths[key]}"/></svg>`
// Original vector orrery. The outer markers use the twelve earthly branches.
export function sky() {
  const loop = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const star = (x, y, r, c = '#9374db') =>
    `<path transform="translate(${x} ${y}) scale(${r / 10})" fill="${c}" d="M0 -11Q1 -1 9 0Q1 1 0 11Q-1 1-9 0Q-1 -1 0-11"/>`
  const ring = (rx, ry, deg, c, w = 1, d = '') =>
    `<ellipse rx="${rx}" ry="${ry}" transform="rotate(${deg})" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}"/>`
  const ball = (x, y, r, c = 'violet') => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${c})"/>`
  return `<svg class="sky" aria-hidden="true" viewBox="-258 -177 516 354">
 <defs>
 <radialGradient id="fog"><stop stop-color="#cca8ff"/><stop offset=".5" stop-color="#dbcaff" stop-opacity=".6"/><stop offset="1" stop-color="#e3dafa" stop-opacity="0"/></radialGradient>
 <radialGradient id="violet" cx=".27" cy=".18" r=".88"><stop stop-color="#fff6ff"/><stop offset=".28" stop-color="#e7d7ff"/><stop offset=".56" stop-color="#b7a1fb"/><stop offset=".9" stop-color="#8065dc"/><stop offset="1" stop-color="#c1b3ff"/></radialGradient>
 <radialGradient id="core" cx=".32" cy=".2" r=".86"><stop stop-color="#fff5f8"/><stop offset=".29" stop-color="#eadbff"/><stop offset=".54" stop-color="#c0aaff"/><stop offset=".82" stop-color="#8f71ef"/><stop offset=".96" stop-color="#7456d9"/><stop offset="1" stop-color="#b3a0ff"/></radialGradient>
 <radialGradient id="gold" cx=".35" cy=".22" r=".8"><stop stop-color="#fffdf8"/><stop offset=".53" stop-color="#ffe3b6"/><stop offset="1" stop-color="#e79c6a"/></radialGradient>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".78" numOctaves="3" stitchTiles="stitch"/><feComposite in="SourceGraphic" operator="in"/></filter>
 <clipPath id="disc"><circle r="84"/></clipPath>
 </defs>
 ${ball(0, 0, 183, 'fog')}
 ${loop(85, (i) => `<circle cx="${Math.sin(i * 37) * (133 + i * 1.28)}" cy="${Math.cos(i * 3) * (115 + i * 0.47)}" r="${(i % 4) * 0.42 + 0.32}" fill="#9672da" opacity="${(i % 3) * 0.16 + 0.26}"/>`)}
 ${ring(138, 138, 0, '#ddd1f7')}${ring(159, 159, 0, '#dbccf6', 1, '1 5')}${ring(105, 105, 0, '#bfafed', 0.8)}
 ${loop(120, (i) => `<path transform="rotate(${3 * i})" d="M0 -127v${i % 10 === 0 ? 9 : i % 5 ? 2 : 5}" stroke="#b6a3e0" stroke-width=".85"/>`)}
 ${loop(12, (i) => `<g transform="rotate(${i * 30}) translate(0 -139) rotate(${-30 * i})"><circle r="11" fill="#f8f5ff"/><text font-family="serif" font-size="11" text-anchor="middle" y="4" fill="#8876b8">${'午未申酉戌亥子丑寅卯辰巳'[i]}</text></g>`)}
 ${ring(218, 64, -20, '#bcabf1', 1.2)}${ring(205, 54, -20, '#d2b8dc', 0.85)}
 ${ring(161, 91, 34, '#dbb77c', 0.8, '3 4')}
 ${ball(0, 0, 84, 'core')}
 <g clip-path="url(#disc)"><rect x="-90" y="-90" width="180" height="180" filter="url(#grain)" opacity=".26"/>
 ${loop(32, (i) => `<path d="M-90 ${-65 + i * 4} Q-42 ${-20 + i * 4} 99 ${-112 + i * 4}" stroke="#fff" opacity=".15" fill="none"/>`)}</g>
 <g transform="rotate(-20)"><path d="M-218 0a218 64 0 0 0 436 0" fill="none" stroke="#b292eb" stroke-width="1.3"/><path d="M-205 0a205 54 0 0 0 410 0" fill="none" stroke="#f7ceae" stroke-width="1.2"/><path d="M-160 40Q-70 72 89 57" fill="none" stroke="#fff" stroke-width="1.65"/></g>
 ${star(14, -12, 27, 'white')}${star(-8, 9, 7, 'white')}${star(36, -35, 6, 'white')}
 ${ball(-170, 93, 19)}${ball(135, -94, 12, 'gold')}${ball(107, 82, 8)}${ball(-102, -97, 6)}
 ${star(-165, -46, 15)}${star(-139, -29, 6, '#edb370')}${star(177, 53, 17, '#9572da')}${star(206, 36, 6)}${star(72, 140, 8, '#efb270')}${star(-61, -143, 8, '#e2ab68')}
 </svg>`
}
