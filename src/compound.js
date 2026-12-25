// D137–139。兩項同層飛化與目的宮自化，按一個組合查表。自化忌有自己的規則。
import { marks, domains, full, branches, at, mod, roleOf } from './chart.js'
export const doubleRules = [
  ['01', 0, '權', '資源到手後又散開，接下來主要靠自己繼續爭取。', 'D137'],
  ['01', 1, '祿', '雖然有資源，卻可能只見聲勢，做了很多但沒有發揮主導力。', 'D137'],
  ['02', 0, '科', '能用的資源減少，留下的是學問、表達和給人的印象。', 'D138'],
  ['02', 2, '祿', '資源還在，學習或獲得肯定的機會卻可能白白過去。', 'D138'],
  ['03', 0, '忌', '一開始看得樂觀，到後面助力漸少，牽掛卻留了下來。', 'D138'],
  ['03', 3, '祿忌交戰', '一開始有吸引力，之後反覆投入又受牽制。書中把這種情況看成祿忌交戰。', 'D138'],
  ['12', 1, '科', '原本兼有執行力和說理的能力，後來較能發揮的是表達和學習。', 'D138'],
  ['12', 2, '權', '原本能兼顧行動和說理，後來主要得靠行動去爭取。', 'D138'],
  ['13', 1, '忌', '容易花很多力氣做表面功夫，事情沒推動，辛苦和挫折感還在。', 'D138–139'],
  ['13', 3, '權忌加重', '既要奮力推進又難以放手，愈想掌控，處理過程愈費力。', 'D139'],
  ['23', 2, '忌', '外表上顧全了體面，心裡的牽掛卻還沒有解開。', 'D139'],
  ['23', 3, '科忌加重', '容易反覆琢磨同一件事，自化忌又加深牽掛，細節可能愈想愈多。', 'D139'],
]
const related = [0, 5, 4, 5, 3, 6, 0, 5, 2, 5, 6, 1]
export function compound(c, add, nodes) {
  const { b, decade: d, year: y } = c,
    n = b.natal,
    s = b.stars
  const place = (i) => full(b.palaces[i].role) + '（' + b.palaces[i].label + '）'
  const label = (e) => e.star + '化' + e.mark
  for (const p of b.palaces) {
    const i = p.pos,
      here = (e) => e.pos === i
    const local = p.fly.filter(here)
    if (!local.length) continue
    const natal = n.fly.filter(here)
    const hand = (a, k) => natal.some((e) => e.k === a) && local.some((e) => e.k === k)
    const explain =
      place(i) +
      '，生年' +
      natal.map(label).join('、') +
      '，' +
      p.stem +
      '干自化' +
      local.map((v) => v.mark).join('、')
    if (hand(2, 2))
      add(
        'study.repeat',
        'natal',
        [1],
        '有機會學，卻可能沒有用上',
        '原書說的情況包含有時間卻沒讀、有人邀請卻沒報名，以及報名後沒有出席。準備考試時，可以先把報名和到考這兩關安排好。',
        explain,
        'D120',
        { r: p.role },
      )
    if (hand(1, 1) && [0, 6].includes(p.role))
      add(
        'power.repeat',
        'natal',
        [0, 2],
        '很忙，卻不一定推得動',
        '原書在命遷線特別提醒，能自己作主的時候，可能把力氣花在很多沒有改變結果的動作上。',
        explain,
        'D119',
        { r: p.role },
      )
    if (hand(3, 2) || hand(2, 3)) {
      add(
        'study.depth',
        'natal',
        [1],
        '把反覆思考用在研究上',
        '碰到不懂的地方容易想很久。書中的做法是把注意力放在學問上，追問細節，再把想通的內容講給別人聽。',
        explain,
        'D137',
        { r: p.role, first: hand(3, 2) ? 3 : 2 },
      )
      if (p.role === 6 && hand(3, 2))
        add(
          'study.far',
          'natal',
          [1],
          '遠地進修的條件',
          '遷移帶生年忌又自化科。書中記者的例子把這個組合連到遠地進修，還特別談到跨時區。錄取和取得獎學金是兩件事。',
          explain,
          'D136',
          { r: 6, star: n.fly[3].star },
          'match',
          '書例對照',
        )
    }
    for (const [layer, scope] of [
      [n, 'natal'],
      [d, 'decade'],
    ]) {
      if (!layer) continue
      const co = layer.fly.filter(here)
      if (co.length < 2) continue
      for (const [pair, k, left, text, ref] of doubleRules) {
        if (![...pair].every((m) => co.some((e) => e.k === +m)) || !local.some((e) => e.k === k)) continue
        const key = scope + '.' + pair + k
        const state = nodes?.['balance.' + key]
        if (nodes && (!state?.ok || state.value.pos !== i)) continue
        const follow = nodes?.['balanceCause.' + key]?.value
        const topics = new Set([0, related[p.role]])
        if (pair.includes('2')) topics.add(1)
        if (pair.includes('0')) topics.add(3)
        if (pair.includes('1')) topics.add(2)
        const a = co.filter((v) => pair.includes(String(v.k)))
        const proof =
          layer.name +
          a.map(label).join('、') +
          '同入' +
          place(i) +
          '，宮干' +
          p.stem +
          '使' +
          p.fly[k].star +
          '自化' +
          marks[k]
        const extra =
          k === 3 && (!nodes || follow)
            ? '。接著找同一宮飛出的祿，落在' + place(follow?.pos ?? p.fly[0].pos)
            : ''
        const kind = left.length === 1 ? '留下的重點是' + left : left
        add(
          'double.' + pair + k,
          scope,
          [...topics],
          domains[p.role] + ' · ' + kind,
          text +
            (k === 3 && (!nodes || follow)
              ? '再看看' +
                (follow?.focus ?? domains[b.palaces[p.fly[0].pos].role]) +
                '這一面可以得到什麼支持。'
              : ''),
          proof + extra,
          ref,
          {
            i,
            k,
            pair,
            left,
            scope,
            node: state?.id,
            stage: state?.value.stage,
            retained: state?.value.retained,
            follow,
          },
        )
      }
    }
  }
  if ([0, 6].includes(roleOf(n, n.fly[3].pos)))
    add(
      'study.late',
      'natal',
      [1],
      '學習成果可能較晚顯現',
      '原書提醒，前段學習不順不代表之後跟不上。與其一直和同學比，可以拿上次答錯的題目檢查自己的進步。',
      label(n.fly[3]) + '入' + place(n.fly[3].pos) + '，在命遷線。',
      'D136',
      { r: roleOf(n, n.fly[3].pos) },
    )
  if (
    d &&
    [0, 6].includes(roleOf(d, b.palaces[at(d, 11)].fly[1].pos)) &&
    b.palaces[at(d, 8)].fly[2].pos === at(d, 6)
  ) {
    const f = b.palaces[at(d, 11)].fly[1],
      k = b.palaces[at(d, 8)].fly[2]
    add(
      'study.distance',
      'decade',
      [1],
      '學業與移動同時出現',
      '父母宮的權牽動大限命遷，官祿宮的科又進入遷移。原書以離開家鄉到外地讀大學為例。',
      '大父' + label(f) + '入大限' + full(roleOf(d, f.pos)) + '，大官' + label(k) + '入大遷。',
      'E121',
      { stars: [f.star, k.star] },
    )
  }
  const kill = b.palaces[s.七殺]
  const group = [0, 4, 6, 8].map((v) => at(n, v))
  if ('寅申子午'.includes(kill.branch) && [n.pos, b.bodyPos].includes(kill.pos)) {
    const axis = kill.pos
    const starGroup = [0, 4, 6, 8].map((v) => mod(axis + v))
    const near = (i) => [mod(i + 1), mod(i - 1)]
    const span = (pair, i) => near(i).every((p) => pair.some((z) => s[z] === p))
    const pairs = [
      ['左輔', '右弼'],
      ['文昌', '文曲'],
      ['天魁', '天鉞'],
    ]
    const backing = pairs.flat().filter((star) => starGroup.includes(s[star]))
    const sides = pairs.filter((pair) => span(pair, axis))
    const obstacles = ['擎羊', '陀羅', '火星', '鈴星', '地空', '地劫'].filter((star) =>
      starGroup.includes(s[star]),
    )
    const show = (stars) => stars.map((z) => z + '在' + branches[s[z]]).join('、')
    const proof =
      '七殺坐' +
      place(axis) +
      (axis === b.bodyPos ? '，同為身宮' : '') +
      '，對宮' +
      b.palaces[mod(axis + 6)].main.join('、') +
      '。' +
      [show(backing), ...sides.map((pair) => show(pair) + '夾宮'), show(obstacles)].filter(Boolean).join('。')
    add(
      'seven.court',
      'natal',
      [0, 2],
      '七殺朝斗，先看自己能做到什麼',
      '七殺在子、午、寅或申守命身，書中先看獨立處事的本事，也有忙碌的一面。還要分清楚有哪些人能一起分擔。',
      proof,
      'C414–416',
      { branch: kill.branch, backing, obstacles },
    )
    if (backing.length || sides.length)
      add(
        'seven.aid',
        'natal',
        [0, 2],
        '能把本事用出來的助力',
        '左右、昌曲或魁鉞在相關位置呼應，做事時較有機會得到配合。' +
          (obstacles.length ? '同時也有煞星，原書不直接套用完整的吉格。' : '仍須配合行限看何時能發揮。'),
        proof,
        'C414–416',
        { backing, sides },
        obstacles.length ? 'conditional' : 'match',
      )
    if (
      n.pos === axis &&
      pairs
        .slice(0, 2)
        .flat()
        .every((z) => group.includes(s[z])) &&
      span(pairs[2], at(n, 4))
    )
      add(
        'seven.team',
        'natal',
        [0, 2, 3],
        '四星會命，魁鉞夾財',
        '書中這個命例把兩處分開看。做事時有左右、昌曲的配合，財帛兩旁又有天魁和天鉞。事業上的協作與資源上的支援同時出現。',
        proof + '。' + show(pairs[2]) + '，夾財帛。',
        'C416',
        { branch: kill.branch, wealth: branches[at(n, 4)] },
      )
  }
  if ([kill.fly[0], kill.fly[3]].every((e) => [2, 8].includes(roleOf(n, e.pos))))
    add(
      'seven.swing',
      'natal',
      [2],
      '職務變化來得快',
      '七殺所在宮位同時送出祿與忌，牽動官祿這條線。原書把先有發展、隨後又有變動合在一起看。',
      kill.label +
        '七殺，' +
        [kill.fly[0], kill.fly[3]].map((e) => label(e) + '到' + place(e.pos)).join('，'),
      'C413',
    )
  if (!d) return
  if (kill.pos === d.pos && kill.fly[2].pos === d.pos && kill.fly[0].pos === at(d, 4))
    add(
      'seven.recognition',
      'decade',
      [2, 3],
      '名聲與收入同時有變化',
      '七殺進入大限命宮，這裡自化科又把祿送到財帛。書中看作知名度和收入有機會在短時間內一起提升。',
      kill.label + '七殺，' + label(kill.fly[2]) + '回大命，' + label(kill.fly[0]) + '入大財。',
      'C413',
    )
  if (kill.pos === at(d, 8) && kill.fly[2].pos === d.pos)
    add(
      'seven.job',
      'decade',
      [2],
      '有機會接下受矚目的工作',
      '七殺坐大限官祿，科飛入大限命宮。原書把它連到一份能建立名聲的工作。',
      kill.label + '七殺，' + label(kill.fly[2]) + '入大命。',
      'C413',
    )
}
