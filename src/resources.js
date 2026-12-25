import { at, roleOf, branches, mod } from './chart.js'
import { evidence } from './evidence.js'

export function resources(f) {
  const { b, n, d, rule, ray, seat, publish, nodes } = f
  const { star, born, natal, noSelf, origin, body, link, relative, pair } = evidence(f)
  const wealth = pair(n, 0, '武曲', '貪狼', 0)
  const payment = rule('compensation', 'income', 'D99', [born(3, 4)], () => ({ role: 4 }))
  publish(
    payment,
    n,
    [4],
    [3],
    '先弄清報酬',
    '生年忌在財帛，應徵時容易先問薪資，談交易也會先算利差。重視報酬本身，無法說明一定惜財或只要高利。',
  )
  const threshold = rule('margin', 'scale', 'D99', [[payment], [wealth]], () => ({ role: 4, scale: '大' }))
  publish(
    threshold,
    n,
    [0, 4],
    [3],
    '報酬與周轉的取捨',
    '生年忌在財帛，應徵先問薪資，交易先算利差。命宮武曲、貪狼同坐，再多看一層對較大利潤的期待。快速周轉與每筆利潤可能需要取捨，不能由此認定吝嗇或推算實際收入。',
    { supersedes: [payment] },
  )
  const store = rule(
    'deposit',
    'secondary',
    'D99、D157',
    [[payment], [origin(n, 4), { branch: [...'寅卯巳午申酉亥子'] }]],
    () => ({ rank: 3, role: 4, borrowed: false }),
    { except: [...noSelf(n, 4), star('祿存', 4), ...[0, 1, 2].map((k) => born(k, 4))] },
  )
  if (b.partial)
    publish(
      store,
      n,
      [4],
      [3],
      '四庫以外的留存',
      '財帛有生年忌，沒有同宮祿存、另三化或自化。位置在辰戌丑未以外，按次一等的入庫看留存，不能直接套四庫的判法。',
    )
  // C357 的判法只核對財福、對宮生忌及受端無自化，不刪 D144 的嚴格排除。
  const opposed = rule(
    'scale',
    'opposed',
    'C357',
    [
      [origin(n, 0), { branch: ['辰', '戌'] }],
      born(0, 6, { star: '武曲', stem: '$stem' }),
      born(1, 0, { star: '貪狼', stem: '$stem' }),
    ],
    (v) => ({ stem: v.$stem, axis: [0, 6] }),
  )
  const senior = rule(
    'scale',
    'parents',
    'C357',
    [
      [opposed, { stem: '$s' }],
      [origin(n, 11), { stem: '$s' }],
    ],
    () => ({ role: 11 }),
  )
  publish(
    opposed,
    n,
    [0, 6, ...(senior.ok ? [11] : [])],
    [0, 3],
    '武曲和貪狼分守命遷',
    '武曲祿與貪狼權相對，合看對資源規模的重視。' +
      (senior.ok ? '父母宮同干，還可回看長上在其中的角色。' : '') +
      '這一組不能推算財產。',
    { support: senior.ok ? [senior] : [] },
  )
  const direct = nodes.get('reversal.incoming')
  if (direct) {
    const v = rule(
      'reversal',
      'finance',
      'C357',
      [[direct, { from: at(n, 4), target: at(n, 10) }]],
      () => ({ source: 4, target: 10 }),
      { except: noSelf(n, 10) },
    )
    const diff = nodes.get('reversal.excluded')
    const exception =
      diff &&
      rule('variant', 'finance', 'C357、D144–149', [[v], [diff]], () => ({
        strict: false,
        blocked: diff.value.blocked,
      }))
    if (exception?.ok || (b.partial && v.ok)) {
      const details = exception?.ok
        ? '另一種判法還要排除' + diff.value.blocked.join('、') + '，這一層未通過。'
        : '其他排除條件仍需分開核對。'
      publish(
        exception?.ok ? exception : v,
        n,
        [4, 10],
        [3],
        '財帛對福德的兩種看法',
        '財帛忌入對宮，遇生年忌且受端沒有自化。只取這組條件時，逆水忌有財力較厚的象意。' +
          details +
          '不能用來估計資產。',
        { supersedes: exception?.ok ? [diff] : [] },
      )
    }
  }
  const release = rule(
    'resourceFlow',
    'release',
    'B216',
    [link(n, 9, 0, n, 4), link(n, 9, 3, n, 0, '沖')],
    () => ({ from: 9, to: 4 }),
  )
  const work = rule(
    'resourceFlow',
    'work',
    'B216',
    [natal(4, 0, 8), link(n, 4, 3, n, 9, '沖'), natal(4, 2, 4)],
    () => ({ from: 4, to: 8 }),
  )
  publish(
    work,
    n,
    [4, 8, 9],
    [2, 3],
    '財帛轉向工作',
    '財帛送祿到官祿，另有忌沖田宅及自化科。支出可牽涉事業與名聲，也要看原有積累。',
  )
  const investment = rule(
    'resourceFlow',
    'cycle',
    'B216',
    [
      [release, { to: '$via' }],
      [work, { from: '$via' }],
      [body(), { value: 4 }],
    ],
    () => ({ roles: [9, 4, 8] }),
  )
  publish(
    investment,
    n,
    [4, 8, 9],
    [2, 3],
    '從積累到出資',
    '田宅祿入財帛又忌沖命，財帛再送祿到官祿、忌沖田宅，本身又自化科。身宮也在財帛，合看動用積累、出資做事及對名聲的重視。',
    { supersedes: [work] },
  )
  const spending = rule('resourceFlow', 'leisure', 'B221', [natal(10, 3, 4), natal(4, 2, 10)], () => ({
    roles: [10, 4],
  }))
  publish(
    spending,
    n,
    [10, 4],
    [3, 6],
    '享受與花費的來回',
    '福德的忌入財帛，財帛的科回到福德。除了享受帶來的消耗，也會在意花錢方式與體面。',
  )
  for (const r of [3]) {
    const capacity = rule(
      'resourceFlow',
      'buffer.' + r,
      'B221',
      [[origin(n, r), { branch: [...'辰戌丑未'] }], born(3, r), natal(r, 2, r), natal(mod(r + 6), 1, r)],
      () => ({ role: r }),
    )
    publish(
      capacity,
      n,
      [r, mod(r + 6)],
      [3],
      '庫中的支出與餘力',
      '子女宮在四庫，生年忌同宮自化科，對宮又送權過來。即使有支出也不能直接讀成耗盡，外觀尚能維持，背後仍要費心經營。',
    )
  }
}
