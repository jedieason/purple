import { natalTurns, pivotReading } from './turn-readings.js'
import { periodTurns, studyTurns } from './turn-periods.js'
import { patterns } from './patterns.js'

import { infer } from './inference.js'
import { borrowing } from './borrow.js'
import { at, full, domains } from './chart.js'
import { keywords } from './stars.js'
import { topics, trend, linked, exam, flights, palaceRead, timing, origin, row } from './rules.js'
import { lens, moreRules } from './synthesis.js'
import { periodReadings } from './period-readings.js'

function flyRead(b, layer, r) {
  return flights(b, layer, r)
    .filter((f) => f.meta)
    .map((f) =>
      row(
        f.meta.id,
        domains[f.dst] + ' · ' + ['投入', '主導', '交流', '牽掛'][f.k],
        f.meta.text,
        layer.name + f.path,
        f.meta.ref,
      ),
    )
}

// 以同一份運算供主題、轉宮、命盤及稽核使用。切換年份時建立新模型。
export function reading(c) {
  const { b } = c,
    reasoning = infer(c),
    all = patterns(c, reasoning)
  const scope = (g) => (g === b.natal ? 'natal' : g === c.decade ? 'decade' : g === c.year ? 'year' : 'month')
  function select(t, layer) {
    const candidates = all.filter((v) => !v.researchOnly && v.scope === scope(layer) && v.topics.includes(t))
    // 舊規則已在同一主題交代夾忌時，保留較完整的來源與分支。盤格仍可讀到節點。
    const hits = candidates.filter((v) => {
      if (v.id === 'infer.reserve.bracket') return !candidates.some((w) => w.id === 'sandwich')
      if (v.id.startsWith('infer.reserve.pressure.'))
        return !candidates.some((w) => w.id === 'flank.' + v.scope && w.facts.i === b.stars.祿存)
      return true
    })
    const priority = (v) => {
      if (v.id.startsWith('infer.')) return v.facts.parents.length ? -5 : -1
      if (
        [
          'salary.case',
          'study.link',
          'study.far',
          'seven.team',
          'seven.both',
          'trio.interrupted',
          'lu.harm',
          'lu.break',
          'vault.repeat',
          'bow.year',
          'pair.voice',
        ].includes(v.id)
      )
        return -3
      if (v.id === 'reverse.block' || v.id.startsWith('double.') || v.id === 'bow' || v.id === 'vault.open')
        return -2
      return v.state === 'exclude' ? -1 : v.id.startsWith('horse.') ? 3 : v.state === 'conditional' ? 2 : 0
    }
    hits.sort((a, b) => priority(a) - priority(b))

    return hits
  }
  function turns(t, layer, role = topics[t][2], chartMode = false) {
    const baseline = layer === b.natal
    const extra = chartMode
      ? reasoning.rows.filter((x) => x.scope === scope(layer) && x.roles.includes(role))
      : []
    if (chartMode && scope(layer) === 'month' && role === 5)
      extra.push(...periodReadings(c, 6, layer).filter((x) => x.id === 'axis.month'))
    if (b.partial && b.sparse) return extra
    let rows
    if (!chartMode && t === 1) {
      rows = studyTurns(c, layer)
    } else if (baseline) {
      rows = [...natalTurns(b, role, c.decade), ...periodTurns(c, layer, role)]
      if (!chartMode && [0, 3].includes(t)) {
        const money = role === 0 ? rows : natalTurns(b, 0, c.decade)
        const link = money.find((a) => a.id === 'turn.path.3')
        if (link?.kind === '書例對照') rows = [link, ...rows.filter((a) => a !== link)]
      }
    } else {
      rows = periodTurns(c, layer, role)
      if (chartMode) rows.push(pivotReading(b, layer, role))
    }

    return [...rows, ...extra]
  }
  function section(t, layer) {
    const hits = select(t, layer)
    if (b.partial) return { hits, lines: periodReadings(c, t, layer), limited: true }
    if (layer === b.natal) {
      const r = topics[t][2],
        p = b.palaces[at(b.natal, r)]
      let list =
        t === 1
          ? exam(c, b.natal).filter(
              (e) =>
                ['natal-cw', 'stem-cw', 'ke-work', 'tai-zuo', 'liang', 'research'].includes(e.id) ||
                e.id.startsWith('honor'),
            )
          : palaceRead(b, p.pos)
      if (t === 1) {
        const g = [0, 8, 11].map((r) => b.palaces[at(b.natal, r)])
        list.push(
          row(
            'edu',
            '讀書時從三處觀察',
            g
              .map(
                (p, i) =>
                  ['你面對壓力的方式', '把所學用出來的方式', '處理文字和師長意見的方式'][i] +
                  (p.main.length
                    ? '，可留意「' + p.main.map((s) => keywords[s]).join('、') + '」這一面。'
                    : '，本宮無主星，' + borrowing(b, p.pos).label + '。'),
              )
              .join(''),
            g.map((p) => full(p.role) + ' ' + borrowing(b, p.pos).label).join(' · ') +
              '。外地求學另看遷移宮。',
            'E120–121',
            '星性延伸',
          ),
        )
      }
      if (!t) list.push(origin(b), linked(b, b.natal))
      if (t === 3) list.push(...palaceRead(b, at(b.natal, 9)).filter((e) => e.id.startsWith('birth')))
      const more =
        t === 1
          ? palaceRead(b, at(b.natal, 11)).filter((e) => e.id.startsWith('birth'))
          : flyRead(b, b.natal, r)

      return { hits, list, more }
    }
    const isD = layer === c.decade,
      isY = layer === c.year
    const tr = trend(c, t, layer)
    const l = lens(c, t, layer, tr, hits)
    const lines = [...timing(c, t, layer), ...moreRules(c, t, layer, tr)]
    if (t === 1) {
      const tests = exam(c, layer)
      lines.push(
        ...tests.filter(
          (e) =>
            e.id.startsWith('cw-') ||
            (isD ? e.id.includes('大限') || e.id.startsWith('away') : isY ? e.id.includes('流年') : false),
        ),
      )
    } else if (!t) lines.push(linked(b, layer))

    return { tr, l, lines, hits }
  }
  return { reasoning, all, section, turns }
}
