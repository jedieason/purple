// 《紫微進階》按雙頁 PDF 頁序。回傳位置從寅起算，時辰與年支的序數從子起算。
// 保留各自的星名及排法，避免用月馬覆蓋命馬，或用另一流派的魁鉞覆蓋原盤。
import { branches, stems, mod } from './cycle.js'
const ziOrder = '子丑寅卯辰巳午未申酉戌亥'
const pos = (branch) => branches.indexOf(branch)
const stemTable = (stem, table) => pos(table[stems.indexOf(stem)])
export const nobles = (stem) => ({
  天魁: stemTable(stem, '未申酉亥丑子丑寅卯巳'),
  天鉞: stemTable(stem, '丑子亥酉未申未午巳卯'),
})
export const luAt = (stem) => stemTable(stem, '寅卯巳午巳午申酉亥子')
export const horseAt = (branch) => pos('寅亥申巳'[ziOrder.indexOf(branch) % 4])
// B42–46。以補數的奇偶決定商數前後的方向。
export function majorPositions(day, bureau) {
  if (!Number.isInteger(day) || day < 1 || day > 30 || ![2, 3, 4, 5, 6].includes(bureau))
    throw RangeError('生日或局數超出範圍')
  const q = Math.ceil(day / bureau)
  const fill = q * bureau - day
  const z = mod(q - 1 + (fill % 2 ? -fill : fill))
  const f = mod(-z)
  return {
    紫微: z,
    天機: mod(z - 1),
    太陽: mod(z - 3),
    武曲: mod(z - 4),
    天同: mod(z - 5),
    廉貞: mod(z - 8),
    天府: f,
    太陰: mod(f + 1),
    貪狼: mod(f + 2),
    巨門: mod(f + 3),
    天相: mod(f + 4),
    天梁: mod(f + 5),
    七殺: mod(f + 6),
    破軍: mod(f + 10),
  }
}
export function bookPositions(gz, month, day, slot, gender) {
  if (
    !/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(gz) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot > 12 ||
    !['男', '女'].includes(gender)
  )
    throw RangeError('年、月、時或性別不完整')
  const [stem, branch] = gz,
    t = mod(slot),
    y = ziOrder.indexOf(branch),
    m = month - 1,
    s = stems.indexOf(stem)
  // B34–42，B69–70
  const life = mod(m - t),
    body = mod(m + t),
    stemIndex = (2 * s + 2 + life) % 10
  const z = mod(life + 2)
  const bureau = [4, 2, 6, 5, 3][(Math.floor(stemIndex / 2) + Math.floor((z % 6) / 2)) % 5]
  const step = (s % 2 === 0) === (gender === '男') ? 1 : -1
  const limits = Array.from({ length: 12 }, (_, i) => ({
    pos: mod(life + step * i),
    range: [bureau + i * 10, bureau + i * 10 + 9],
  }))
  const lu = luAt(stem),
    sky = mod(y - 1)
  const cut = pos('申午辰寅子'[s % 5])
  const stars = {
    ...majorPositions(day, bureau),
    // B47–52 生月
    左輔: mod(2 + m),
    右弼: mod(8 - m),
    天刑: mod(7 + m),
    天姚: mod(11 + m),
    月馬: horseAt(branches[m]),
    天巫: pos('巳申寅亥'[m % 4]),
    陰煞: mod(-2 * m),
    解神: mod(6 + 2 * Math.floor(m / 2)),
    // B53–58 生時。火鈴另取年支三合局。
    文昌: mod(8 - t),
    文曲: mod(2 + t),
    地劫: mod(9 + t),
    地空: mod(9 - t),
    台輔: mod(4 + t),
    封誥: mod(t),
    火星: mod(pos('寅卯丑酉'[y % 4]) + t),
    鈴星: mod((y % 4 === 2 ? 1 : 8) + t),
    // B59–62 年干
    祿存: lu,
    擎羊: mod(lu + 1),
    陀羅: mod(lu - 1),
    ...nobles(stem),
    截路: cut,
    空亡: mod(cut + 1),
    // B63–68 年支。白虎為年支起星，與其他神煞表分列。
    命馬: horseAt(branch),
    息神: mod(horseAt(branch) + 1),
    天空: sky,
    紅鸞: mod(1 - y),
    天喜: mod(7 - y),
    孤辰: mod(3 * Math.floor((y + 1) / 3)),
    寡宿: mod(3 * Math.floor((y + 1) / 3) - 4),
    天哭: mod(4 - y),
    天虛: mod(4 + y),
    華蓋: mod(2 - y * 3),
    白虎: mod(6 + y),
  }
  return {
    life,
    body,
    bureau,
    limits,
    stars,
    soul: ['貪狼', '巨門', '祿存', '文曲', '廉貞', '武曲', '破軍'][Math.min(z, 12 - z)],
    bodyMaster: ['火星', '天相', '天梁', '天同', '文昌', '天機'][y % 6],
  }
}
