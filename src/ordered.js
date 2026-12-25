import { at, full } from './chart.js'
import { dimSunIncome } from './interactions.js'

// 《四化泄天機》生年四化和自化的附加條件。只看本命實坐，運限另查發射宮。
export function ordered({ b, decade }, add, nodes) {
  const n = b.natal
  const house = (r) => b.palaces[at(n, r)]
  const money = house(4),
    mind = house(10),
    home = house(9),
    work = house(8)
  const [lu, power, , ji] = n.fly
  const local = (p, k) => p.fly[k].pos === p.pos
  const proof = (p, e) => e.star + '生年' + e.mark + '在' + full(p.role) + '（' + p.label + '）'
  if (nodes ? nodes['income.dim']?.ok : dimSunIncome(b, money)) {
    const also = local(money, 0)
    add(
      'income.sun',
      'natal',
      [2, 3],
      '開創的成果落在誰身上',
      '書中把這個位置的開拓力解作替別人開創財源。' +
        (also ? '雖然又見自化祿，書中特別保留這項例外，不能直接解作自己的收入增加。' : ''),
      proof(money, power) +
        (also ? '，同宮又有' + money.fly[0].star + '自化祿。' : '，位在原書指定的戌、亥、子之一。'),
      'E125–127',
      { also, branch: money.branch },
      'conditional',
    )
  }
  const out = money.fly[1]
  if (local(money, 1) || out.opp === money.pos) {
    const self = local(money, 1)
    add(
      'income.pay',
      'natal',
      [3],
      '一起出門時誰先付帳',
      '書中把主動付帳、甚至搶先付款的習慣，連到財帛宮發出的權。這一項只談付帳習慣。',
      '財帛宮（' + money.label + '）' + out.star + (self ? '自化權。' : '化權射向對宮福德宮。'),
      'E126',
      { self },
    )
  }
  if (ji.pos === mind.pos)
    for (const star of ['擎羊', '陀羅']) {
      if (b.stars[star] !== mind.pos) continue
      add(
        'mind.' + star,
        'natal',
        [6],
        star === '擎羊' ? '煩惱來得急' : '心事容易反覆',
        star === '擎羊'
          ? '本來就容易預想麻煩，遇到這顆星同宮，書中更強調當下強烈的難受感。'
          : '原本就掛心的事，有時過了很久還在想。這裡強調的是煩惱延續的時間。',
        proof(mind, ji) + '，' + star + '同宮。',
        'E182',
        { star },
      )
    }
  if (!decade) return
  const index = 1 + b.palaces.filter((p) => p.range[0] < decade.range[0]).length
  if ((index === 1 || index === 4) && local(home, 3)) {
    for (const e of [lu, power]) {
      if (e.pos !== home.pos) continue
      add(
        'residence.limit.' + e.k,
        'decade',
        [5],
        e.k ? '換住處時多看後續負擔' : '家裡原有的餘裕可能改變',
        e.k
          ? '這一限特別容易感到住處變動的壓力。原書提醒，接連變動未必會換到更合適的環境。'
          : '原書特別提到第一、第四大限。即使起初家中條件不錯，這段時間也要留意由寬裕轉為吃緊的變化。',
        proof(home, e) + '，' + home.fly[3].star + '自化忌，現在是第' + index + '大限。',
        'E355–356',
        { index, birth: e.k },
        'conditional',
      )
    }
  }
  if (lu.pos === money.pos) {
    const from = [0, 4, 8].filter((r) => b.palaces[at(decade, r)].fly[3].opp === money.pos)
    if (from.length)
      add(
        'income.break',
        'decade',
        [3],
        '大限牽動原本的收入條件',
        '本來覺得比較從容的收支，這一限多了牽制。書中要求再看這十年由哪個宮位發出化忌。',
        proof(money, lu) + '，' + from.map((r) => '大限' + full(r)).join('、') + '化忌入本命福德，沖財帛。',
        'E125',
        { from },
        'conditional',
      )
  }
  if (
    ji.pos === work.pos &&
    '辰戌丑未'.includes(work.branch) &&
    b.stars.祿存 !== work.pos &&
    n.fly.slice(0, 3).every((e) => e.pos !== work.pos) &&
    !work.fly.some((e) => e.pos === work.pos)
  ) {
    const edge = b.palaces[at(decade, 8)].fly[3]
    if (edge.pos === work.pos)
      add(
        'work.stored',
        'decade',
        [2],
        '工作上再遇同一份責任',
        '本命官祿的牽掛在這十年又被工作引動。原書把這段列為辦事較費周折的時期。',
        proof(work, ji) + '，無其他生年四化、祿存或自化，大限官祿又化忌入本命官祿。',
        'E305',
        { star: edge.star },
        'conditional',
      )
  }
}
