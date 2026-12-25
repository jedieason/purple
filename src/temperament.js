import { axisMarks } from './axis.js'

// C459、D36、48、71–73、E66–71。只列明文星性。巨門本身剛柔另有討論。
// 同坐的星性若未定或相反，不替兩星指定一種剛柔。
const nature = { 武曲: '剛', 紫微: '剛', 太陽: '剛', 天府: '剛', 天同: '柔', 太陰: '柔', 天梁: '柔' }
const kinds = {
  剛柔: ['剛性柔化', '做事原本直接，較能留下商量餘地。'],
  剛剛: ['剛性烈化', '原本就有主見，遇到不同意見時更容易堅持到底。'],
  柔剛: ['柔性剛化', '平常容易體諒別人，碰到要作決定時也能堅持。'],
  柔柔: ['柔性軟化', '本來就容易配合別人，也可能因為想得樂觀而把決定往後放。'],
}
const tone = (k) => (k % 2 ? '剛' : '柔')
export function temperament(f) {
  const { n, d, b, rule, source, ray, view, context, publish } = f
  const stars = b.palaces[n.pos].main
  const known = stars.map((s) => nature[s])
  const type = stars.length && known.every((x) => x && x === known[0]) ? known[0] : null
  const base = source(
    'nature',
    'life',
    { stars, type },
    stars.join('、') + '坐命，取' + (type || '未定') + '性',
    type ? true : null,
  )
  const identity = rule(
    'character',
    'life',
    'C459、D48、E68–71',
    [[base, { type: '$nature' }], ...stars.map((s) => [f.seat(s), { pos: n.pos }])],
    (v) => ({ type: v.$nature, stars }),
  )
  if (!identity.ok) return
  const outside = context('oftenAway', (v) => typeof v === 'boolean')
  const marksHere = axisMarks(b)
  const baseline = marksHere
    .map(({ kind, k }) => {
      const clock = ['life', 'away'].includes(kind)
      const r = ['farSelf', 'back'].includes(kind) ? 6 : 0
      const e = ray(n, r, k, clock)
      const reading = rule('axisMark', kind + '.' + k, 'E61–62、E66–67', [[e, { natal: [0, 6] }]], () => ({
        kind,
        k,
        tone: tone(k),
        stage: clock ? '靜' : '動',
        source: e.id,
        role: r,
      }))
      return reading
    })
    .filter((x) => x.ok)
  const allKnown = [0, 1, 2, 3].every((k) => ray(n, 0, k, true).ok && ray(n, 0, k).ok && ray(n, 6, k).ok)
  const classification = rule(
    'axisState',
    'life',
    'E61–71',
    [[identity], ...baseline.map((x) => [x])],
    () => ({
      type,
      complete: allKnown,
      static: baseline.filter((x) => x.value.stage === '靜').map((x) => x.value.k),
      dynamic: baseline.filter((x) => x.value.stage === '動').map((x) => x.value.k),
    }),
  )
  for (const force of ['剛', '柔']) {
    const [name, text] = kinds[type + force]
    const signs = baseline.filter((x) => x.value.tone === force)
    const opposing = baseline.filter((x) => x.value.tone !== force)
    // 烈化須無祿科，並有行限再見權忌。原局兩類同時出現，保留 E67 的次序。
    if (signs.length && !(type === '剛' && force === '剛') && !opposing.length && allKnown) {
      const natal = rule('disposition', force, 'E66–71', [[classification], [signs[0]]], {
        force,
        type,
        name,
        stage: 'natal',
      })
      publish(
        natal,
        n,
        [0, 6],
        [0, 6],
        name + '的表現',
        text +
          (force === '剛' && signs.some((x) => x.value.k === 3)
            ? '遇到牽掛時，堅持也可能讓人感到壓力。'
            : ''),
      )
    }
    if (!d) continue
    const reinforce = type === '柔' && force === '柔' && signs.length > 0
    const exclude = type === '剛' && force === '剛' ? opposing : signs
    const absent = source(
      'absence',
      force,
      { absent: exclude.length ? false : allKnown ? true : null },
      type === '剛' && force === '剛' ? '本命命遷未見祿科' : '本命命遷未見同類四化',
    )
    const allowed = [],
      conditional = []
    for (const r of [0, 6])
      for (const k of force === '剛' ? [1, 3] : [0, 2]) {
        const e = ray(d, r, k)
        const target = view(e, d)
        const local = type === '剛' && force === '剛' && r === 0
        const match = source(
          'axisTarget',
          r + '.' + k,
          { hit: e.ok ? [0, 6].includes(e.value.natal) || (local && target.value.axis === 0) : null },
          '',
        )
        const key = r + '.' + k
        const shift = rule(
          'shift',
          key,
          'E68–71',
          [
            [identity],
            reinforce ? [signs[0]] : [absent, { absent: true }],
            [target, { src: r }],
            [match, { hit: true }],
          ],
          () => ({ from: r, to: target.value.pos, k, name, force, type, layer: 'decade' }),
        )
        if (!shift.ok) continue
        const applied = rule(
          'effectiveShift',
          key,
          'E69–71',
          [[shift], ...(r === 6 ? [[outside, { value: true }, '經常外出或在外活動']] : [])],
          shift.value,
        )
        if (applied.ok) allowed.push(applied)
        else if (applied.ok === null) conditional.push(shift)
      }
    const candidates = allowed.length ? allowed : conditional
    if (!candidates.length) continue
    const applied = !!allowed.length
    const stage = rule(
      'disposition',
      'decade.' + force,
      'E65、E68–71',
      candidates.map((x) => [x, { type: '$base', force: '$force' }]),
      (v) => ({ name, applied, force: v.$force, type: v.$base, marks: candidates.map((x) => x.value.k) }),
    )
    const caution =
      force === '剛' && candidates.some((x) => x.value.k === 3) ? '遇忌時，堅持也可能帶來壓力。' : ''
    const from = candidates.some((x) => x.value.from === 0) ? '大限命宮' : '大限遷移宮'
    const explanation = applied
      ? from + '牽動命遷。'
      : '這條線由大限遷移宮發出。只有經常外出或在外活動時，才進一步看這種變化。'
    publish(
      stage,
      d,
      [...new Set(candidates.map((x) => x.value.from))],
      [0, 6],
      applied ? '這一限的' + name : '常在外活動才看' + name,
      explanation + (reinforce ? '原有的柔和在這一限又被帶出來。' : '') + text + caution,
    )
  }
  if (!d) return
  const periods = f.select('disposition').filter((x) => x.value.applied !== undefined)
  if (periods.length === 2) {
    const mixed = rule(
      'mixed',
      'decade',
      'E66–71',
      periods.map((x) => [x]),
      () => ({ branches: periods.map((x) => x.value) }),
    )
    const describe = periods
      .map(
        (x) =>
          (x.value.applied ? '' : '若經常在外活動，才看') +
          x.value.name +
          '。' +
          kinds[type + x.value.force][1],
      )
      .join('')
    publish(
      mixed,
      d,
      [...new Set(periods.flatMap((x) => x.output.roles))],
      [0, 6],
      '同一限裡的兩種反應',
      describe + '兩條路徑並存，未定哪一面為主。',
      { supersedes: periods },
    )
  }
}
