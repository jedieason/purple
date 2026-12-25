import { at, mod, branches, full } from './chart.js'
export function conditions({ b, decade: d }, add, nodes) {
  const n = b.natal,
    j = n.fly[3],
    p = b.palaces[j.pos],
    s = b.stars
  if (p.role === 4) {
    const where = (star) => star + '在' + branches[s[star]]
    const proof = '生年' + j.star + '忌在財帛宮（' + p.label + '）'
    const seen = (list) => list.filter((star) => [0, 4, 6, 8].includes(mod(s[star] - p.pos)))
    const obstacles = seen(['擎羊', '陀羅', '火星', '鈴星'])
    const level = p.light[j.star]
    if (['太陽', '太陰'].includes(j.star) && ['廟', '旺', '陷'].includes(level)) {
      const dark = level === '陷'
      const text =
        j.star === '太陽'
          ? dark
            ? '容易在收支上遇到意見不合，原書也提到留不住錢的情況。'
            : '即使星曜明亮，書中仍提醒要留意收支和分配上的爭議。'
          : dark
            ? '有些支出不容易在當下察覺，事後才發現實際留下的比預期少。'
            : '太陰明亮時，書中仍保留收入和積蓄有波折的判斷。'
      add(
        'finance.light.' + j.star,
        'natal',
        [3],
        '還要看' + j.star + '的亮度',
        text,
        proof + '，亮度為' + level + '。',
        'A120',
        { level, dark },
        'conditional',
      )
    }
    const peers =
      j.star === '巨門' ? seen(['廉貞', '太陽']) : j.star === '廉貞' ? seen(['貪狼', '天姚', '咸池']) : []
    if (peers.length) {
      const law = j.star === '巨門'
      add(
        law ? 'finance.debate' : 'finance.affection',
        'natal',
        law ? [3] : [3, 4],
        law ? '分配爭議牽涉權責' : '感情和開銷互相牽動',
        law
          ? '書中先談金錢上的爭執，與其他法律星相會才進一步談到可能演變成正式爭議。'
          : '廉貞化忌會合桃花星，書中另提到感情或交際帶來的額外花費。',
        proof + '。三方四正另見' + peers.map(where).join('、') + '。',
        'A120',
        { peers },
        'conditional',
      )
    }
    if (j.star === '文昌' || (j.star === '武曲' && obstacles.length)) {
      const paper = j.star === '文昌'
      add(
        paper ? 'finance.paper' : 'finance.dispute',
        'natal',
        [3],
        paper ? '帳目核對要多花一道工夫' : '從操心金錢到分配爭議',
        paper
          ? obstacles.length
            ? '書面往來本來就要多核對，這裡另有煞星，不能沿用「沒有加煞時較輕」的說法。'
            : '按羊陀火鈴四煞檢查，沒有同會。書中認為這時文件上的麻煩較輕。'
          : '武曲在財帛化忌，原先是常為錢費心。再遇煞星時，書中才把爭論和分歧也列進來。',
        proof +
          (obstacles.length ? '。三方四正有' + obstacles.map(where).join('、') : '。三方四正未見羊陀火鈴。'),
        'A121',
        { obstacles },
        'conditional',
      )
    }
  }
  // E74 的雙星借照是附加的關係，實際權星仍在官祿。
  for (const [g, scope] of [
    [n, 'natal'],
    [d, 'decade'],
  ]) {
    if (!g) continue
    const career = b.palaces[at(g, 8)],
      spouse = b.palaces[at(g, 2)]
    const power = b.palaces[g.pos].fly[1]
    if (
      nodes
        ? !nodes['share.' + scope]?.ok
        : power.pos !== career.pos || career.main.length !== 2 || spouse.main.length !== 0
    )
      continue
    const exact = power.star === '貪狼' && career.main.includes('武曲') && career.main.includes('貪狼')
    add(
      'work.share.' + scope,
      scope,
      [2, 4],
      '事業分工和伴侶的自主權',
      '工作上想自己開創，也可能在忙碌時把一部分決定交給另一半。這裡官祿的兩顆主星能借到夫妻宮，所以同時看兩個面向。' +
        (exact ? '這也符合書中用武曲、貪狼示範的組合。' : ''),
      g.name +
        full(0) +
        power.star +
        '化權入' +
        career.label +
        '官祿宮，' +
        career.main.join('、') +
        '同宮，對面' +
        spouse.label +
        '夫妻宮無主星。',
      'E74',
      { exact, power: power.star, from: career.branch, to: spouse.branch },
    )
  }
}
