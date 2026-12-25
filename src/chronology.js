import { dailyWindow } from './day-window.js'
import { monthOpposes } from './windows.js'
import { clockEvidence, dayTurns } from './inference-core.js'
import { Solar } from 'lunar-typescript'
import { stems, branches, marks, mod, transform, roleOf, period } from './chart.js'
const pad = (n) => String(n).padStart(2, '0')
const zi = '子丑寅卯辰巳午未申酉戌亥'
function parse(date, time) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null
  const [y, m, d] = date.split('-').map(Number)
  if (y < 1800 || y > 2325) return null
  try {
    const solar = Solar.fromYmd(y, m, d)
    if (solar.next(1).next(-1).toYmd() !== date) return null
    const [hr, min] = time.split(':').map(Number)
    return { solar, hr, min }
  } catch {
    return null
  }
}
// B25–26 。以已知辛未日做曆日差，避開民國簡式在閏年一二月及世紀年的誤差。
const epoch = Solar.fromYmd(1988, 3, 17).getJulianDay()
export function dayHour(date, time) {
  const parsed = parse(date, time)
  if (!parsed) return null
  const { solar, hr } = parsed
  const effective = solar.next(hr === 23 ? 1 : 0)
  const offset = Math.round(effective.getJulianDay() - epoch)
  const index = (((offset + 7) % 60) + 60) % 60,
    slot = mod(Math.floor((hr + 1) / 2))
  const day = stems[index % 10] + zi[index % 12]
  const hour = stems[(index * 2 + slot) % 10] + zi[slot]
  return { date, time, effective: effective.toYmd(), day, hour, year: effective.getLunar().getYear() }
}
// B27–29 經度的平太陽時差。只有使用者給定的標準時區，不能由瀏覽器猜出生地。
export function meanTime(date, time, longitude, zone, dst) {
  const parsed = parse(date, time)
  if (
    !parsed ||
    ![longitude, zone].every(Number.isFinite) ||
    Math.abs(longitude) > 180 ||
    zone < -12 ||
    zone > 14 ||
    typeof dst !== 'boolean'
  )
    return null
  const diff = Math.round((longitude - zone * 15) * 240) - (dst ? 3600 : 0)
  const seconds = parsed.hr * 3600 + parsed.min * 60 + diff
  const t = ((seconds % 86400) + 86400) % 86400
  const local = pad(Math.floor(t / 3600)) + ':' + pad(Math.floor(t / 60) % 60)
  const shifted = parsed.solar.next(Math.floor(seconds / 86400)).toYmd()
  const before = dayHour(date, time),
    after = dayHour(shifted, local)
  if (!after) return null
  return {
    diff,
    date: shifted,
    time: local + ':' + pad(t % 60),
    changed: before.hour !== after.hour || before.effective !== after.effective,
    before,
    after,
  }
}
// 只有日干、時干發射，沒有虛設的日命或時命。B148 印293第五項是流月干。日沖只保留位置對照，不能據以判當天。
export function fineTime(b, date, time) {
  const fields = dayHour(date, time)
  if (
    !fields ||
    date < b.solar ||
    (date === b.solar && time < b.time) ||
    fields.year < b.lunarYear ||
    fields.year > b.lastYear
  )
    return null
  const ctx = period(b, fields.year),
    m = ctx.timeline.find((t) => t.date <= fields.effective && t.end >= fields.effective)
  if (!m) return null
  const upper = [b.natal, ctx.decade, ctx.year, m].filter(Boolean)
  const layers = [fields.day, fields.hour].map((gz, i) => {
    const fly = b.fly(gz[0]).map((e) => ({
      ...e,
      roles: upper.map((g) => roleOf(g, e.pos)),
      matches: upper.flatMap((g) =>
        g.fly.filter((f) => f.pos === e.pos).map((f) => g.name + f.star + f.mark),
      ),
    }))
    return { name: i ? '流時' : '流日', gz, fly }
  })
  const evidence = clockEvidence(b, layers, ctx.year.dou)
  const hit = evidence[0].ok
  const monthHit = monthOpposes(ctx, m)
  const relay = dayTurns(ctx, m, evidence[0])
  return {
    ...fields,
    upper,
    evidence,
    relay,
    layers,
    dou: branches[ctx.year.dou],
    month: m.name,
    hit,
    monthHit,
    dayWindow: dailyWindow(b, ctx.year, m, layers[0]),
    note:
      (hit == null
        ? '日忌或斗君位置未能核定。'
        : hit
          ? '日干的' + layers[0].fly[3].star + '化忌正沖斗君。這裡只核對位置，不能據此判定當天順逆。'
          : '日忌沒有正沖斗君。單看這一條，不能判定當天順逆。') +
      (monthHit ? '月干化忌沖斗君，這項提醒只適用於本月的安排。' : '') +
      (relay.matches.length
        ? '日忌落在' +
          branches[relay.steps[0].pos] +
          '，由此轉' +
          relay.steps[1].star +
          '祿，再由祿的落宮轉' +
          relay.steps[2].star +
          '忌。兩端正好分在' +
          relay.matches.join('和') +
          '的兄友線，和他人的往來既有助力，也有牽制。'
        : ''),
  }
}
// B165、E101、D198 五虎遁由寅順數回當年支。兩筆經濟說明只屬原例。
export function yearReference(y) {
  if (!Number.isInteger(y) || y < 1800 || y > 2325) return null
  const index = (y - 4) % 10,
    stem = stems[index],
    pos = mod(y - 6)
  const walk = Array.from({ length: pos + 1 }, (_, i) => stems[(index * 2 + 2 + i) % 10] + branches[i])
  const hidden = walk.at(-1)[0]
  const describe = (s) => transform[s].map((v, k) => v + marks[k]).join('、')
  const example = {
    1988: '原例把戊與丙兩組一起讀，以服務、貿易與餐飲說明兩種業務相配，另提到行政阻礙與傷腦筋的部分。',
    1989: '原例的兩層同為己，作者從武曲、貪狼和文曲分別談金融、創意與票據上的爭議。',
  }[y]
  return {
    y,
    gz: stem + branches[pos],
    walk,
    hidden,
    outer: describe(stem),
    inner: describe(hidden),
    example,
  }
}
