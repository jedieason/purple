const paths = {
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7Z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  book: 'M12 6C9 4 6 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6q-1.5 1-1.5 2.4M12 17h.01',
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

// The dial stays still so the earthly branches remain upright.
function dial() {
  const branches = '午未申酉戌亥子丑寅卯辰巳'
  const ticks = Array.from({ length: 10 }, (_, i) => `M0 -136v${i === 0 ? 10 : i === 5 ? 6 : 3}`)
  return `<g fill="none">
    <circle r="176" stroke="#c8bbdf" stroke-dasharray="1 5" />
    <circle r="139" stroke="#c9b7e6" />
    <circle r="118" stroke="#dacdee" />
    <defs><g id="division" stroke="#9c82cb">
      ${ticks.map((d, i) => `<path transform="rotate(${3 * i})" d="${d}"/>`).join('')}
    </g></defs>
    ${Array.from(
      branches,
      (label, i) => `<g transform="rotate(${30 * i})">
      <use href="#division"/>
      <circle cy="-139" r="2.5" fill="#a485d1" />
      <text transform="translate(0 -158) rotate(${-30 * i})" text-anchor="middle" dy=".34em" font-size="15" fill="#715895">${label}</text>
    </g>`,
    ).join('')}
    <g class="pointer">
      <path d="M-118 0a118 118 0 0 1 118 -118" stroke="url(#trace)" stroke-width="1.6"/>
      <circle cy="-118" r="4" fill="#9663e4" stroke="white"/>
      <circle cy="118" r="3" fill="#d695b9" stroke="white"/>
    </g>
  </g>`
}

function constellation() {
  const stars = [
    [-61, 19],
    [-46, -4],
    [-26, -8],
    [-10, -26],
    [26, -42],
    [52, -16],
    [10, 2],
  ]
  const line = [...stars, stars[3]].join(' ')
  return `<g>
    <polyline points="${line}" fill="none" stroke="#fff" stroke-opacity=".72" stroke-width="1.25"/>
    <polyline class="starlight" points="${line}" pathLength="100" fill="none" stroke="white" stroke-width="2"/>
    ${stars
      .map(
        ([x, y], i) => `<g transform="translate(${x} ${y})">
      <circle r="10" fill="url(#halo)" opacity=".8"/>
      <circle r="${i === 0 || i === 4 ? 3.8 : 3}" fill="white" stroke="#ffffff60" stroke-width="2"/>
    </g>`,
      )
      .join('')}
  </g>`
}

// Fine refraction lines inside the glass. Vary curvature across the band.
function refraction() {
  return Array.from(
    { length: 20 },
    (_, i) => `<path d="M-100 ${-36 + i * 4} C-43 ${68 + i * 3} 40 ${-44 + i * 2} 105 ${-64 + i * 3}" />`,
  ).join('')
}

function stardust() {
  return Array.from({ length: 82 }, (_, i) => {
    const angle = i * 2.4
    const radius = Math.sqrt(i) * 10
    const x = (radius * Math.cos(angle)).toFixed(1)
    const y = (radius * Math.sin(angle)).toFixed(1)
    return `<circle cx="${x}" cy="${y}" r="${i % 5 ? 0.43 : 0.85}"/>`
  }).join('')
}

export function sky() {
  return `<svg class="sky" aria-hidden="true" viewBox="-248 -180 496 360">
  <defs>
    <radialGradient id="pearl" cx=".3" cy=".15" r=".88">
      <stop stop-color="#fff"/><stop offset=".22" stop-color="#f9e9ff"/>
      <stop offset=".55" stop-color="#bb9af9"/><stop offset=".86" stop-color="#6e49cf"/><stop offset="1" stop-color="#ecd9ff"/>
    </radialGradient>
    <radialGradient id="amber" cx=".3" cy=".15" r=".88">
      <stop stop-color="#fff"/><stop offset=".38" stop-color="#ffe6cc"/>
      <stop offset=".82" stop-color="#ea9476"/><stop offset="1" stop-color="#ffe9dc"/>
    </radialGradient>
    <radialGradient id="core" cx=".19" cy=".09" r=".96">
      <stop stop-color="#fffafe"/><stop offset=".17" stop-color="#ffcee9"/>
      <stop offset=".42" stop-color="#d690e5"/><stop offset=".67" stop-color="#8556e7"/>
      <stop offset=".86" stop-color="#4624a3"/><stop offset=".95" stop-color="#7349e0"/>
      <stop offset="1" stop-color="#dfb7ff"/>
    </radialGradient>
    <radialGradient id="rim">
      <stop offset=".72" stop-color="#caadff" stop-opacity="0"/>
      <stop offset=".91" stop-color="#dbcfff" stop-opacity=".26"/>
      <stop offset=".96" stop-color="#fff" stop-opacity=".67"/>
      <stop offset="1" stop-color="#cdbaff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="halo">
      <stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="trace" x2="0" y2="1">
      <stop stop-color="#986ae9"/><stop offset="1" stop-color="#986ae9" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="reflection" cx=".5" cy=".3" r=".67">
      <stop stop-color="#fff" stop-opacity=".87"/>
      <stop offset=".74" stop-color="#ffebff" stop-opacity=".1"/>
      <stop offset="1" stop-color="#fce6ff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="silk" x1="0" y1=".6" x2="1" y2=".1">
      <stop stop-color="#f7d6ff" stop-opacity=".1"/><stop offset=".22" stop-color="#ffcfec" stop-opacity=".8"/>
      <stop offset=".47" stop-color="#eff" stop-opacity=".18"/><stop offset=".78" stop-color="#efb2ff"/>
      <stop offset="1" stop-color="#d9edff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="ribbon" x1=".2" y1="0" x2=".55" y2="1">
      <stop stop-color="#fff" stop-opacity=".6"/><stop offset=".55" stop-color="#fce3ff" stop-opacity="0"/>
      <stop offset="1" stop-color="#ffdafa" stop-opacity=".48"/>
    </linearGradient>
    <linearGradient id="orbit">
      <stop stop-color="#ab8ae2"/><stop offset=".2" stop-color="#f0b4ce"/><stop offset=".37" stop-color="white"/>
      <stop offset=".63" stop-color="#fff"/><stop offset=".83" stop-color="#ffc6aa"/><stop offset="1" stop-color="#987ae5"/>
    </linearGradient>
    <clipPath id="disc"><circle r="99"/></clipPath>
    <!-- Transmit just the orbital band through the glass, even at the turns. -->
    <mask id="orbit-inlay" maskUnits="userSpaceOnUse" x="-248" y="-90" width="496" height="180">
      <rect x="-248" y="-90" width="496" height="180" fill="white"/>
      <ellipse rx="224" ry="56" fill="none" stroke="#555" stroke-width="2.4"/>
    </mask>
    <clipPath id="near-side">
      <path clip-rule="evenodd" d="M-248 -90H248V90H-248Z M-99 0A99 99 0 0 1 99 0Z"/>
    </clipPath>
  </defs>
  ${dial()}
  <g transform="rotate(-30)" fill="none">
    <ellipse rx="224" ry="56" stroke="#9772ce" stroke-width="1.15"/>
    <ellipse rx="213" ry="50" stroke="#c8a8da"/>
  </g>
  <circle r="99" fill="url(#core)"/>
  <g clip-path="url(#disc)">
    <ellipse transform="rotate(-34)" cy="-67" rx="73" ry="32" fill="url(#reflection)" opacity=".9"/>
    <g fill="none" stroke="url(#silk)" opacity=".45" stroke-width=".65">${refraction()}</g>
    <g fill="white" opacity=".8">${stardust()}</g>
    <path fill="url(#ribbon)" d="M-115 -8C-52 84 30 -49 106 -41C21 -53 -60 124 -115 -8"/>
    <path fill="url(#ribbon)" d="M-106 25C-25 120 46 -52 116 -15C43 -35 -34 149 -106 25"/>
    <path fill="url(#ribbon)" d="M-83 54Q-9 129 88 29Q45 106 -83 54"/>
    <circle r="99" fill="url(#rim)"/>
    <path d="M-98 -7A98 98 0 0 1 81 -54Q-23 -155 -98 -7" fill="white" opacity=".5"/>
    <path d="M-59 58C-26 92 45 84 77 42Q29 124 -59 58" fill="url(#silk)" opacity=".88"/>
    <path d="M-95 8Q-84 64 -49 80Q-90 64 -95 8" fill="white" opacity=".74"/>
    <path d="M95 17Q79 91 8 95Q80 96 95 17" fill="white" opacity=".65"/>
    <path d="M-80 -40A90 90 0 0 1 -37 -82" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" opacity=".82"/>
    <path d="M9 91A91 91 0 0 0 84 35" fill="none" stroke="#f7c6ff" stroke-width="1.6" opacity=".65"/>
    ${constellation()}
  </g>
  <g transform="rotate(-30)">
    <path d="M-224 0a224 56 0 0 0 448 0M-213 0a213 50 0 0 0 426 0" stroke="url(#orbit)" stroke-width="1.5" fill="none"/>
    <path d="M-224 0a224 56 0 0 0 448 0a224 52 0 0 1 -448 0" fill="url(#orbit)" opacity=".7"/>
    <!-- Project a circular orbit onto the tilted plane, keeping the moons round. -->
    <g clip-path="url(#near-side)" mask="url(#orbit-inlay)">
      <g transform="scale(1 .25)">
        <g class="moon"><ellipse rx="16" ry="64" fill="url(#pearl)"/></g>
        <g class="moon companion"><ellipse rx="11" ry="44" fill="url(#amber)"/></g>
      </g>
    </g>
  </g>
  </svg>`
}
