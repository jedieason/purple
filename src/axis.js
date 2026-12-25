// E66–67 綜合次序，D124、130 指明的先後關係優先於單看落點。
// life、away 是生年落點；self 是自化；out 是命向遷移射出。遷向命另列，不反推方向。
import { at, full } from './chart.js'

export function axisMarks(b) {
  const n = b.natal,
    m = n.pos,
    a = at(n, 6)
  const list = []
  for (const [i, fly] of [n.fly, b.palaces[m].fly, b.palaces[a].fly].entries()) {
    for (const e of fly) {
      if (![m, a].includes(e.pos)) continue
      const life = e.pos === m
      const kind = [life ? 'life' : 'away', life ? 'self' : 'out', life ? 'back' : 'farSelf'][i]
      const verb = {
        life: '生年入命',
        away: '生年入遷移',
        self: '命宮自化',
        out: '命宮射到遷移',
        farSelf: '遷移自化',
        back: '遷移射到命',
      }[kind]
      list.push({ kind, k: e.k, proof: verb + '（' + e.star + e.mark + '）' })
    }
  }
  return list
}

export function expression(rows, k) {
  const have = (kind, x) => rows.some((e) => e.kind === kind && e.k === x)
  const outward = (inner, outer) => {
    if (k === 1) return ['self', 'out', 'away'].some((i) => have(i, outer))
    const end = have('farSelf', outer)
    return (
      (have('life', inner) && (end || ['self', 'out', 'away'].some((i) => have(i, outer)))) ||
      (end && (have('self', inner) || have('away', inner)))
    )
  }
  if (k === 0 && have('farSelf', 0) && have('farSelf', 3)) return 'both'
  const i = outward(3, k),
    j = outward(k, 3)
  return i && j ? 'both' : i ? 'positive' : j ? 'ji' : 'unknown'
}

export function axisRules(b, add) {
  const rows = axisMarks(b)
  const has = (k) => rows.some((e) => e.k === k)
  if (!has(3)) return
  const proof = rows.map((e) => e.proof).join('、')
  const all = [0, 1, 2].every(has)
  if (all)
    add(
      'axis.order',
      'natal',
      [0, 6],
      '先後有別的四種表現',
      '命宮和遷移宮的四化齊全。依書中次序，先看開朗溫和的一面，再看思緒打轉，最後看堅持立場時給人的感受。這裡的次序不代表特定年份或月份。',
      proof,
      'E67',
      { order: ['02', '23', '13'] },
    )
  const texts = [
    [
      '開朗與低落的落差',
      '有時開朗，有時悶著心事。',
      '別人較容易看到開朗的一面，不開心時往往自己消化。',
      '身邊的人較容易察覺低落，反而未必看到開朗的一面。',
    ],
    [
      '堅持立場時給人的感受',
      '意志很強，也會堅持自己的做法。',
      '旁人比較能接受這種主導的方式。',
      '旁人較容易感受到壓力，甚至不太敢開口。',
    ],
    [
      '反覆推敲時怎麼說出口',
      '腦中容易把同一件事想了又想。',
      '說話時偶爾會把熟悉的詞語次序說反。',
      '說出口可能變成重複提醒，或一再問起同一件小事。',
    ],
  ]
  for (const k of all ? [2, 1] : [0, 1, 2]) {
    if (!has(k)) continue
    const mode = expression(rows, k),
      [title, base, positive, negative] = texts[k]
    const extra =
      mode === 'both'
        ? '兩種外在表現同時有條件，不能只取一邊。'
        : mode === 'positive'
          ? positive
          : mode === 'ji'
            ? negative
            : ''
    const other = k === 0 ? '陰煞' : k === 2 ? '陀羅' : null
    const strong = other && [b.natal.pos, at(b.natal, 6)].includes(b.stars[other])
    add(
      ['axis.mood', 'axis.force', 'axis.speech'][k],
      'natal',
      [0, 6],
      title,
      base + extra + (strong ? '命遷線再見' + other + '，這項特性更明顯。' : ''),
      proof + (strong ? '，' + other + '在' + full(b.palaces[b.stars[other]].role) : ''),
      ['E66、D124、D130', 'E66–67', 'E67、D124'][k],
      { mode, strong: !!strong },
    )
  }
  if (rows.filter((e) => e.k === 3).length >= 2)
    add(
      'axis.double',
      'natal',
      [0, 6],
      '反覆出現的堅持',
      '同一條線上有兩處以上的忌，原書強調執著程度加深。不能據此推斷有幾件事會發生。',
      proof,
      'E67',
    )
}
