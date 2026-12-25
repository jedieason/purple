import { branches, stems, mod } from './cycle.js'
export { branches, stems, mod } from './cycle.js'
import { bookPositions, luAt, horseAt } from './placements.js'
import { astro } from 'iztro'
import { Solar, Lunar, LunarYear } from 'lunar-typescript'

// 數字宮序始於命，與地支方向相反。位置 0 是寅，11 是丑。
export const roles = '命宮 兄弟 夫妻 子女 財帛 疾厄 遷移 僕役 官祿 田宅 福德 父母'.split(' ')
export const domains = '自我 手足 伴侶 子女 收支 身心 外出 交友 工作 居家 心境 師長'.split(' ')
export const marks = '祿權科忌'
export const full = (i) => roles[i] + (i ? '宮' : '')
// 生年昌曲與流年昌曲均按年干查表。和依時辰排的本命昌曲分開。
export function yearLetters(stem) {
  const lu = luAt(stem)
  return { chang: mod(lu + 3), qu: mod(lu - 3) }
}
export const at = (layer, role) => mod(layer.pos - role)
export const roleOf = (layer, pos) => mod(layer.pos - pos)
export const months = '正月 二月 三月 四月 五月 六月 七月 八月 九月 十月 冬月 臘月'.split(' ')
// 《紫微進階》印刷頁 119–120
export const transform = Object.fromEntries(
  [
    '廉貞 破軍 武曲 太陽',
    '天機 天梁 紫微 太陰',
    '天同 天機 文昌 廉貞',
    '太陰 天同 天機 巨門',
    '貪狼 太陰 右弼 天機',
    '武曲 貪狼 天梁 文曲',
    '太陽 武曲 太陰 天同',
    '巨門 太陽 文曲 文昌',
    '天梁 紫微 左輔 武曲',
    '破軍 巨門 太陰 貪狼',
  ].map((row, i) => [stems[i], row.split(' ')]),
)

export function lunarMonths(y) {
  return LunarYear.fromYear(y)
    .getMonthsInYear()
    .map((m) => {
      const n = m.getMonth(),
        start = m.getFirstJulianDay()
      return {
        n,
        name: (n < 0 ? '閏' : '') + months[Math.abs(n) - 1],
        days: m.getDayCount(),
        date: Solar.fromJulianDay(start).toYmd(),
        end: Solar.fromJulianDay(start + m.getDayCount() - 1).toYmd(),
      }
    })
}
export function birth({ name = '', gender, y, m, d, calendar = 'solar', time, school = 'native' }) {
  if (![y, m, d].every(Number.isInteger) || y < 1800 || y > 2199 || d < 1 || m < 1 || m > 12)
    throw Error('請確認出生日期，年份需在 1800 至 2199 年之間。')
  if (!['女', '男'].includes(gender) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    throw Error('請填寫出生時間，並選擇排盤性別。')
  let day
  if (calendar !== 'solar') {
    const n = calendar === 'leap' ? -m : m
    const month = lunarMonths(y).find((v) => v.n === n)
    if (!month || d > month.days) throw Error('這個農曆日期不存在，請檢查閏月及日數。')
    day = Lunar.fromYmd(y, n, d).getSolar()
  } else {
    try {
      day = Solar.fromYmd(y, m, d)
    } catch {
      throw Error('這個西曆日期不存在，請確認月份和日數。')
    }
  }
  const [hr, min] = time.split(':').map(Number),
    slot = Math.floor((hr + 1) / 2)
  const bazi = Solar.fromYmdHms(day.getYear(), day.getMonth(), day.getDay(), hr, min, 0)
    .getLunar()
    .getEightChar()
  bazi.setSect(1)
  const a = astro.bySolar(day.toYmd(), slot, gender, true, 'zh-TW')
  const { lunarYear, lunarMonth, lunarDay, isLeap } = a.rawDates.lunarDate
  const stars = {},
    palaces = a.palaces.map((p, i) => {
      const all = [...p.majorStars, ...p.minorStars, ...p.adjectiveStars]
      for (const s of all) stars[s.name] = i
      return {
        pos: i,
        role: roles.indexOf(p.name),
        stem: p.heavenlyStem,
        branch: p.earthlyBranch,
        label: p.heavenlyStem + p.earthlyBranch,
        body: p.isBodyPalace,
        origin: p.isOriginalPalace,
        range: p.decadal.range,
        main: p.majorStars.map((s) => s.name),
        minor: p.minorStars.map((s) => s.name),
        other: p.adjectiveStars.map((s) => s.name),
        light: Object.fromEntries(all.map((s) => [s.name, s.brightness])),
      }
    })
  const fly = (stem) =>
    transform[stem].map((star, k) => ({
      star,
      k,
      mark: marks[k],
      pos: stars[star],
      opp: mod(stars[star] + 6),
    }))
  for (const p of palaces) p.fly = fly(p.stem)
  const natal = {
    name: '本命',
    pos: palaces.find((p) => p.role === 0).pos,
    stem: a.chineseDate[0],
    fly: fly(a.chineseDate[0]),
    ...yearLetters(a.chineseDate[0]),
  }
  // 閏月下半依本網站的次月約定。另存書表供逐項對照，不修改排盤套件的星位。
  const month = mod(lunarMonth - 1 + (isLeap && lunarDay > 15 ? 1 : 0)) + 1
  const book = bookPositions(a.chineseDate.slice(0, 2), month, lunarDay, slot, gender)
  if (!['native', 'book'].includes(school)) throw Error('未知的魁鉞排法。')
  const nativeNobles = { 天魁: stars.天魁, 天鉞: stars.天鉞 }
  // 重建獨立資料，讓排盤星表、宮內輔曜與借星讀取同一取法。
  if (school === 'book') {
    for (const star of Object.keys(nativeNobles)) {
      const src = palaces[stars[star]], dst = palaces[book.stars[star]]
      if (src === dst) continue
      src.minor = src.minor.filter((s) => s !== star)
      delete src.light[star]
      dst.minor.push(star)
      dst.light[star] = ''
      stars[star] = dst.pos
    }
  }
  for (const key of ['命馬', '月馬', '白虎', '息神']) {
    const i = book.stars[key]
    stars[key] = i
    if (key !== '命馬' && !palaces[i].other.includes(key)) palaces[i].other.push(key)
  }
  return {
    book,
    school,
    nativeNobles,
    name: name.trim(),
    gender,
    time,
    solar: day.toYmd(),
    lunar: a.lunarDate,
    lunarYear,
    lunarMonth,
    lunarDay,
    isLeap,
    slot,
    yearGZ: a.chineseDate.slice(0, 2),
    bazi: bazi.toString(),
    soul: a.soul,
    body: a.body,
    group: a.fiveElementsClass,
    bodyPos: palaces.find((p) => p.body).pos,
    palaces,
    stars,
    natal,
    fly,
    lastYear: lunarYear + Math.max(...palaces.map((p) => p.range[1])) - 1,
  }
}
export function layers(b, y) {
  if (!Number.isInteger(y) || y < b.lunarYear || y > b.lastYear)
    throw Error('解析年份超出這張命盤的十二大限。')
  const age = y - b.lunarYear + 1
  const p = b.palaces.find((p) => age >= p.range[0] && age <= p.range[1])
  const decade = p ? { name: '大限', pos: p.pos, stem: p.stem, fly: p.fly, range: p.range } : null
  const stem = stems[(y - 4) % 10],
    pos = mod(y - 6)
  const year = { name: '流年', pos, stem, fly: b.fly(stem), ...yearLetters(stem) }
  const first = mod(pos + mod(b.slot) + 1 - b.lunarMonth - (b.isLeap && b.lunarDay > 15 ? 1 : 0))
  year.dou = first
  return { b, y, age, decade, year }
}
export function period(b, y) {
  const { age, decade, year } = layers(b, y)
  const first = year.dou
  const timeline = lunarMonths(y)
    .flatMap((row) => {
      const idx = Math.abs(row.n) - 1
      function segment(j, start, end, part = '') {
        const s = stems[(((y - 4) % 5) * 2 + 2 + j) % 10]
        return {
          ...row,
          name: row.name + part,
          stem: s,
          branch: branches[mod(j)],
          date: start,
          end,
          pos: mod(first + j),
          horse: horseAt(branches[mod(j)]),
          fly: b.fly(s),
        }
      }
      if (row.n > 0) return [segment(idx, row.date, row.end)]
      const start = Solar.fromYmd(...row.date.split('-').map(Number))
      return [
        segment(idx, row.date, start.next(14).toYmd(), '上半'),
        segment(idx + 1, start.next(15).toYmd(), row.end, '下半'),
      ]
    })
    .filter((row) => row.end >= b.solar)
  return { b, y, age, decade, year, timeline }
}
export function yearOf(date) {
  return Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate())
    .getLunar()
    .getYear()
}
