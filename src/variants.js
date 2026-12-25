import { branches, at, mod, full } from './chart.js'

// D144 的通則與逐干研究分別比對，特例不反過來改通則。
export function alternative(b, rev) {
  if (!rev.direct || rev.ok) return
  const j = rev.target,
    z = branches[j],
    s = b.stars
  const has = (star) => s[star] === j
  const stem = b.natal.stem
  if (stem === '己' && z === '戌' && has('天機') && has('天梁'))
    return [
      'D151–152',
      '己年機梁在戌的衝突',
      '逐干例取辰宮，另說空宮借入後又流失。通則排除同宮的天梁生年科。',
    ]
  if (stem === '辛' && z === '酉' && ['紫微', '武曲', '廉貞', '天府'].some(has))
    return ['D154', '辛年酉宮的衝突', '第 154 頁例一取卯宮成立，第 153 頁因祿存否決。']
  if (stem === '己' && z === '辰' && has('太陽') && has('右弼'))
    return [
      'D152',
      '子時的月份限制',
      '逐干例以太陽文曲在辰取戌宮。書中細列前六個月，七月右弼在辰自化科，不能把前段結論推到全年。',
    ]
  if (
    stem === '壬' &&
    has('左輔') &&
    ((z === '巳' && has('文昌') && has('破軍')) || (z === '未' && has('貪狼')))
  )
    return [
      z === '巳' ? 'D155' : 'D145–146',
      '左輔同宮的月份限制',
      '這個星組在書例中可成格，但這個月份又有左輔生年科進入同一宮，依通則排除。',
    ]
}
export function reverseDetail(b, r) {
  const s = b.stars
  if (b.natal.stem === '庚' && branches[s.天同] === '酉' && s.天同 === s.文曲 && mod(b.slot) === 5) {
    // D153 原書按生月排列，這裡用宮序避免閏月套錯序號。
    return [
      '原例在這個位置提醒，堅持帶來的阻力可能超過好處。',
      '原例對手足間的往來較為保留。',
      '書中把這一項列作伴侶相處的阻力。',
      '書中把這一項列作與晚輩相處的阻力。',
      '原例把這一項列作有利於回收的條件。',
      '',
      '原例另有移居南半球的前提，不能推成任何外出都適用。',
      '原例對朋友往來的結果較為保留。',
      '原例把這一項列為工作發展的助力。',
      '原例把這一項列為家庭累積的助力。',
      '原例對內心能否放鬆較為保留。',
      '原例把這一項列作與長輩相處的阻力。',
    ][r]
  }
  if (b.natal.stem === '己' && branches[s.太陽] === '辰' && s.太陽 === s.文曲) {
    return (
      { 4: '原例在財帛宮也提醒，取得資源可能同時消耗原有的基礎。', 6: '原例另以遷居後的環境為條件。' }[r] ||
      ''
    )
  }
  return ''
}
export function outward({ b, decade: d }, add) {
  const n = b.natal
  const place = (i) => full(b.palaces[i].role) + '（' + b.palaces[i].label + '）'
  // D142–143。從發射宮判斷方向，對宮的自化分級，不能把同宮自化當作對射。
  for (const r of [0, 4, 8, 9]) {
    const p = b.palaces[at(n, r)],
      e = p.fly[3]
    if (e.opp !== p.pos) continue
    const dest = b.palaces[e.pos],
      local = dest.fly.filter((a) => a.pos === dest.pos)
    const strong = local.some((a) => a.k === 3)
    const degree = strong ? 2 : local.length ? 1 : 0
    const effort =
      degree === 2
        ? '對面再自化忌，書中把這一層牽制看得最重。'
        : degree === 1
          ? '對宮也有自化，投入之後更容易留不住成果。'
          : '對宮沒有自化，少了一層加重因素。'
    const path =
      place(p.pos) +
      e.star +
      '忌入' +
      place(dest.pos) +
      (local.length ? '，對宮有' + local.map((a) => a.star + '自化' + a.mark).join('、') : '')
    if (local.length || r === 8)
      add(
        'outward.' + r,
        'natal',
        r === 9 ? [3, 5] : [2, 3],
        full(r) + '的投入與留存',
        effort + (r === 8 ? '書中以先接到訂單再備貨為例，說明業務機會和存貨壓力可以同時存在。' : ''),
        path,
        'D142–143',
        { r, degree, local: local.map((a) => a.k) },
        'conditional',
      )
  }
  if (!d) return
  const here = b.palaces[d.pos],
    away = b.palaces[at(d, 6)],
    local = here.fly.filter((e) => e.pos === d.pos)
  if (local.length && away.fly[3].pos === d.pos)
    add(
      'outward.decade',
      'decade',
      [2, 3],
      '外來的壓力和自己的調整碰在一起',
      '書中以合夥進貨的例子提醒，外界需求改變時，原來的安排可能跟不上。先分清別人的期待和自己能承接的量。',
      '大限遷移宮' +
        away.label +
        '的' +
        away.fly[3].star +
        '忌入大命' +
        here.label +
        '，大命又有' +
        local.map((e) => e.star + '自化' + e.mark).join('、'),
      'D143',
      { local: local.map((a) => a.k) },
      'conditional',
    )
}
