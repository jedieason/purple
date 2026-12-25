const paths = {
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7Z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  book: 'M12 6C9 4 6 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6q-1.5 1-1.5 2.4M12 17h.01',
  lock: 'M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2M7 10V7a5 5 0 1 1 10 0v3M12 15v2',
  cap: 'm1.5 9 10.5-5 10.5 5L12 14zM5 11v6q7 5 14 0v-6M22 9v7',
  case: 'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M8 7V5q0-2 2-2h4q2 0 2 2v2M2 12q10 4 20 0M12 13v3',
  wallet: 'M19 8V4q0-1-2-1L5 6Q2 7 3 11v7q0 3 3 3h13q2 0 2-2V10q0-2-2-2H4m17 4h-5a2.5 2.5 0 0 0 0 5h5',
  heart: 'M12 21 3 12C-2 5 7 0 12 6 17 0 26 5 21 12Z',
  down: 'm6 9 6 6 6-6',
  next: 'm9 6 6 6-6 6',
  prev: 'm15 6-6 6 6 6',
  house: 'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9',
  leaf: 'M21 3C17 6 5 1 4 12a8 8 0 0 0 13 6q5-4 4-15M2 22 15 10',
  edit: 'M14 5l5 5M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1Z',
  x: 'M6 6l12 12M6 18 18 6',
  check: 'm4 13 5 5L20 6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  grid: 'M3 3h18v18H3zM3 8h18M3 16h18M8 3v18M16 3v18',
  print: 'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
  plus: 'M5 12h14M12 5v14',
  up: 'M12 20V4m-7 7 7-7 7 7',
}
export const icon = (key, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${paths[key]}"/></svg>`
// Original vector orrery. The outer markers use the twelve earthly branches.
export function sky() {
  const loop = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const ring = (rx, ry, deg, c, w = 1, d = '') =>
    `<ellipse rx="${rx}" ry="${ry}" transform="rotate(${deg})" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}"/>`
  const ball = (x, y, r, c = 'violet') => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${c})"/>`
  return `<svg class="sky" aria-hidden="true" viewBox="-258 -177 516 354">
 <defs>
 <radialGradient id="violet" cx=".27" cy=".18" r=".88"><stop stop-color="#fff6ff"/><stop offset=".28" stop-color="#e7d7ff"/><stop offset=".56" stop-color="#b7a1fb"/><stop offset=".9" stop-color="#8065dc"/><stop offset="1" stop-color="#c1b3ff"/></radialGradient>
 <radialGradient id="core" cx=".30" cy=".17" r=".9">
 <stop stop-color="#fff8fb"/><stop offset=".21" stop-color="#ffd2ee"/><stop offset=".43" stop-color="#d8abf9"/><stop offset=".68" stop-color="#a68af9"/><stop offset=".88" stop-color="#7351db"/><stop offset=".96" stop-color="#9874f1"/><stop offset="1" stop-color="#e1b8ff"/>
 </radialGradient>
 <linearGradient id="glint" x1=".25" x2=".55" y2="1">
 <stop stop-color="white" stop-opacity=".86"/><stop offset=".54" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#ffd1f3" stop-opacity=".74"/>
 </linearGradient>
 <radialGradient id="gold" cx=".35" cy=".22" r=".8"><stop stop-color="#fffdf8"/><stop offset=".53" stop-color="#ffe3b6"/><stop offset="1" stop-color="#e79c6a"/></radialGradient>
 <clipPath id="disc"><circle r="84"/></clipPath>
 </defs>
 ${ring(138, 138, 0, '#cfb9ef')}${ring(159, 159, 0, '#c1abe8', 1, '1 5')}${ring(105, 105, 0, '#bfafed', 0.8)}
 ${loop(120, (i) => `<path transform="rotate(${3 * i})" d="M0 -127v${i % 10 === 0 ? 9 : i % 5 ? 2 : 5}" stroke="#b6a3e0" stroke-width=".85"/>`)}
 ${loop(12, (i) => `<g transform="rotate(${i * 30}) translate(0 -139) rotate(${-30 * i})"><circle class="marker" r="11" fill="#f8f5ff"/><text font-size="14" text-anchor="middle" y="4" fill="#71569c">${'午未申酉戌亥子丑寅卯辰巳'[i]}</text></g>`)}
 ${ring(218, 64, -20, '#bcabf1', 1.2)}${ring(205, 54, -20, '#d2b8dc', 0.85)}
 ${ring(161, 91, 34, '#dbb77c', 0.8, '3 4')}
 ${ball(0, 0, 84, 'core')}
 <g clip-path="url(#disc)">
 ${loop(21, (i) => `<path d="M-90 ${-58 + i * 6} Q-42 ${-12 + i * 6} 99 ${-117 + i * 6}" stroke="#fff" opacity=".14" fill="none"/>`)}
 <circle r="80" fill="none" stroke="url(#glint)" stroke-width="3"/>
 <path d="M-72 -24C-47 -91 35 -87 55 -51Q-16 -45 -72 -24" fill="url(#glint)" opacity=".55"/>
 <path d="M-74 19Q-40 85 37 58Q-50 104 -74 19" fill="url(#glint)"/>
 </g>
 <g transform="rotate(-20)"><path d="M-218 0a218 64 0 0 0 436 0" fill="none" stroke="#b388e5" stroke-width="1.3"/><path d="M-205 0a205 54 0 0 0 410 0" fill="none" stroke="#f7ceae" stroke-width="1.2"/><path d="M-160 40Q-70 72 89 57" fill="none" stroke="#fff" stroke-width="1.65"/></g>
 <g>
 <path d="M-55 21 -40 2 -20 -1 -7 -20 26 -39 48 -15 12 6 -7 -20" fill="none" stroke="#fff" stroke-width="1.2"/>
 ${[
   [-55, 21],
   [-40, 2],
   [-20, -1],
   [-7, -20],
   [26, -39],
   [48, -15],
   [12, 6],
 ]
   .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#fff" stroke="#b782d5" stroke-width=".65"/>`)
   .join('')}
 </g>
 ${ball(-170, 93, 19)}${ball(135, -94, 12, 'gold')}${ball(107, 82, 8)}${ball(-102, -97, 6)}
 </svg>`
}
