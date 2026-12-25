import { axisReading, repeatedConcerns } from './axis-count.js'
// 斗君、流月命宮、月干和流月遷移的宮干分開取用。月盤的三個比較層不含本命。
import { at, branches, full, roleOf, mod } from './chart.js'
import { nobles } from './placements.js'

const treasury = [0, 4, 8, 9, 11, 5, 1, 7]
const parentNames = (layers, edge) =>
  layers.filter((g) => at(g, 11) === edge.pos).map((g) => g.name + '父母宮')
const palace = (b, layer, role) => b.palaces[at(layer, role)]
const clash = (e, layer, roles) => roles.includes(roleOf(layer, e.opp))
const voice = (e) => e.star + '化' + e.mark
const label = (g, e) => g.name + full(roleOf(g, e.opp)) + '（' + branches[e.opp] + '）'

// C484–485 的財務例。兩條路徑都到指定宮群才記為該層成立。沒有上層不往下推。
// 大財與本命的財務宮群比對。流年對本、大、年，流月只對大、年、月。
export function moneySequence({ b, decade: d, year: y }, month) {
  if (!d) return []
  const n = b.natal,
    chain = []
  const pair = (layer, groups, first = false) => {
    const a = layer.fly[3],
      cash = palace(b, layer, 4).fly[3]
    const targets = (e) => groups.filter((g) => clash(e, g, treasury))
    const main = first ? (a.opp === at(n, 4) ? [n] : []) : targets(a)
    const money = targets(cash)
    if (!main.length || !money.length) return false
    const describe = (e, where) => voice(e) + '沖' + where.map((g) => label(g, e)).join('、')
    chain.push({
      name: layer.name,
      first: a.opp,
      second: cash.opp,
      proof:
        (first ? '大限命宮' : layer.name + layer.stem + '干') +
        describe(a, main) +
        '，' +
        layer.name +
        '財帛宮' +
        describe(cash, money),
    })
    return true
  }
  if (pair(d, [n], true) && y && pair(y, [n, d, y]) && month) pair(month, [d, y, month])
  return chain
}

export function periodReadings(c, t, layer) {
  const { b, year: y, decade: d } = c
  const out = []
  const add = (id, head, text, proof, ref, facts = {}) =>
    out.push({ id, head, text, proof, ref, facts, kind: '書義整理' })
  const isMonth = layer !== d && layer !== y && Number.isInteger(layer.n)
  const repeated = repeatedConcerns(c, t, layer)
  if (repeated) out.push(repeated)
  if (b.partial) return [...out, axisReading(c, t, layer)].filter(Boolean)
  if (t === 3 && d) {
    const chain = moneySequence(c, isMonth ? layer : null)
    const depth = isMonth ? 3 : layer === y ? 2 : 1
    if (chain.length >= depth)
      add(
        ['', 'cash.period', 'cash.year', 'cash.month'][depth],
        ['', '收支壓力有兩處來源', '流年再度牽動支出', '本月再遇收支壓力'][depth],
        [
          '',
          '大限命宮的忌沖到本命財帛，大限財帛又沖到與錢有關的位置。原書到這一步才認為十年間有損耗的條件。',
          '在大限的兩項條件之外，太歲干和流年財帛又都沖到相關宮位。原書才把支出或損耗的時間縮小到這一年。',
          '大限與流年的條件都成立，這個月又有月干和流月財帛兩條路徑重現。原書把這種月份列為收支較吃緊的時段。',
        ][depth],
        chain
          .slice(0, depth)
          .map((a) => a.proof)
          .join('。'),
        'C484–485',
        { depth },
      )
    const e = palace(b, d, 4).fly[3],
      nf = at(b.natal, 4)
    if (layer === y && e.opp === nf) {
      if (y.pos === e.pos)
        add(
          'cash.seated',
          '流年走到化忌落點',
          '這一年的命宮坐在大限財帛所發的忌上，對面是本命財帛。書中把這種情形列作資源較容易流失的一年。',
          '大限財帛' + voice(e) + '入本命福德，流年命宮同在' + branches[y.pos] + '。',
          'B160',
        )
      if (mod(y.pos - e.pos) >= 4 && mod(y.pos - e.pos) <= 6 && mod(y.pos - e.pos) - 4 <= c.age - d.range[0])
        add(
          'cash.turn',
          at(y, 4) === e.pos ? '流年財帛走進化忌的位置' : '流年仍在收支轉弱的區間',
          '原書從流年財帛走進這個位置起看收支轉弱，直到流年命宮走過受沖的位置。這一條只在同一大限內追蹤。',
          '大限財帛' +
            voice(e) +
            '沖本命財帛，流年財帛從' +
            branches[e.pos] +
            '起算，流年命宮現位於' +
            branches[y.pos] +
            '。',
          'B160',
        )
    }
    if (isMonth && e.opp === nf && y.pos === nf && layer.pos === nf)
      add(
        'cash.dou',
        '流月走到大限財帛所沖的位置',
        '流年已走到本命財帛，這個月的命宮又走到同一處。書中把收支較不順的時間縮小到這個月。',
        '大限財帛' + voice(e) + '沖本命財帛，流年、流月命宮重疊在' + branches[nf] + '。',
        'B160',
      )
    if (isMonth && [0, 4, 8].includes(roleOf(b.natal, e.pos)) && y.pos === e.opp && layer.pos === e.opp)
      add(
        'cash.temporary',
        '短期周轉較緊',
        '大限的忌落在本命命、財、官之一，屬於忌入。流年和流月走到它的對宮時，只看該月前後手頭較緊，不能就此推成整年損失。',
        '大限財帛' +
          voice(e) +
          '入本命' +
          full(roleOf(b.natal, e.pos)) +
          '，流年和流月同在對宮' +
          branches[e.opp] +
          '。',
        'B160',
      )
  }
  if (t === 0 && layer === y) {
    const start = b.palaces[y.dou],
      e = start.fly[2],
      dest = b.palaces[e.pos]
    const caveats = ['擎羊', '陀羅', '火星', '鈴星', '地空', '地劫'].filter((s) => b.stars[s] === dest.pos)
    if (dest.fly[3].pos === dest.pos) caveats.push('自化忌')
    if (b.natal.fly[3].pos === dest.pos) caveats.push('生年忌')
    const dir = [
      '東北偏東',
      '正東',
      '東南偏東',
      '東南偏南',
      '正南',
      '西南偏南',
      '西南偏西',
      '正西',
      '西北偏西',
      '西北偏北',
      '正北',
      '東北偏北',
    ][dest.pos]
    add(
      'dou.direction',
      '今年外出的方位參考',
      '按斗君所在宮位的宮干，化科所指的是' +
        dir +
        '。' +
        (caveats.length
          ? '這一宮也有' + caveats.join('、') + '，原書同時保留有利與不利兩面。'
          : '這條只提供方位，無法從中推知出行的月份。'),
      '斗君在' + start.label + '，' + voice(e) + '入' + dest.label + '。',
      'B148',
      { caveats, dir },
    )
  }
  if (!isMonth) return out
  const m = layer,
    j = m.fly[3],
    groups = [d, y, m].filter(Boolean)
  if (t === 0 || t === 1) {
    const move = palace(b, m, 6),
      ke = move.fly[2]
    const source = parentNames(groups, ke)
    const burden = parentNames(groups, j)
    if (burden.length) {
      const docs = ['文昌', '文曲'].includes(j.star),
        loss = j.star === '武曲'
      add(
        docs ? 'journey.papers' : loss ? 'journey.money' : 'journey.adjust',
        docs ? '出行證件要多留意' : loss ? '出門時留心隨身財物' : '到異地時可能較難適應',
        '原書談的是出行期間的適應。' +
          (docs
            ? '昌曲化忌時，另看證件和旅行文件可能出差錯。'
            : loss
              ? '武曲化忌時，另提到錢財遺失的情形。'
              : '') +
          (source.length ? '同月也有利於異地找資料的條件，兩項分別看行程和求知。' : '') +
          (t === 1 ? '這條只適用於需要出門的安排，不能推斷分數。' : ''),
        m.name + m.stem + '干' + voice(j) + '入' + burden.join('、') + '。',
        'E120',
        { burden },
      )
    }
    if (source.length)
      add(
        'journey.learn',
        '適合到外地找資料',
        '原書以外出蒐集書籍、資料或求知為例。若本來就有異地學習的安排，這一月有相應的條件。' +
          (burden.length ? '出行的不便仍須另看。' : ''),
        m.name + '遷移宮（' + move.label + '）' + voice(ke) + '入' + source.join('、') + '。',
        'E119–120',
        { source },
      )
  }
  if (t === 0 && j.opp === y.dou)
    add(
      'dou.month',
      '這個月的安排容易受阻',
      '月干的化忌正好沖到今年起正月的位置。原書只把不順的範圍落在本月。',
      m.name +
        m.stem +
        '干' +
        voice(j) +
        '在' +
        branches[j.pos] +
        '，沖斗君所在的' +
        branches[y.dou] +
        '宮。',
      'B148',
    )
  if (t <= 2) {
    const star = Object.entries(nobles(y.stem)).find(([, p]) => p === m.pos)?.[0]
    if (star)
      add(
        'annual.' + star,
        star === '天魁' ? '答應幫忙的人較能兌現' : '別人的承諾還有變數',
        star === '天魁'
          ? '流月命宮走到流年天魁。原書認為這個月較容易遇到答應幫忙、也能付諸行動的人。'
          : '流月命宮走到流年天鉞。書中提醒口頭答應的事未必落實，另列女性協助者較能兌現的例外。盤面無法確認實際來幫忙的是誰。',
        '流年魁鉞依書表，按流年' +
          y.stem +
          '干安' +
          star +
          '在' +
          branches[m.pos] +
          '，與' +
          m.name +
          '命宮重合。',
        'B122',
        { star },
      )
  }
  const focus = axisReading(c, t, layer)
  if (focus) out.push(focus)
  return out
}
