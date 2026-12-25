import { full, roles, branches, mod } from './chart.js'
import { graph, starViews, peerCases } from './chart-graph.js'
import { structure, structureSummary, frameContext, bodyDescription } from './star-frame.js'
const badge = (e) => '<b class="m' + e.k + '">' + e.mark + '</b>'
const link = (i, label) => '<button type="button" data-do="go.' + i + '">' + label + '</button>'
const rows = (items) => items.join('')
const join = (a) => a.join('、')
const target = (b, i) => roles[b.palaces[i].role] + '·' + branches[i]
export function starReading(c, p, g) {
  const { b } = c
  const views = starViews(b, p, g)
  if (!views.length) return '<p class="note">本宮沒有實坐主星。借照保留在來源宮，請選對宮看該星的星盤。</p>'
  return rows(
    views.map(({ frame: f, pair }) => {
      const fixed = f.slots.filter((v) => v.star && v.relative)
      const focus = fixed.find((v) => v.relative === 10) || fixed.find((v) => v.relative === 8) || fixed[0]
      const note = focus
        ? f.star + '的' + full(focus.relative) + '是' + focus.star + '，落在本命' + full(focus.natal) + '。'
        : ''
      const ctx = frameContext(b, f)
      const meanings = new Map(ctx?.locations.map((x) => [x.relative, x.meaning]))
      const body =
        ctx && f.body
          ? '第六位在' + target(b, f.body.target) + '，' + bodyDescription(f) + '。'
          : '本體關係待核。'
      return (
        '<details class="perspective"><summary>' +
        f.star +
        '的星盤 · ' +
        f.kind +
        '</summary><p>' +
        note +
        body +
        '</p>' +
        (ctx?.links.length
          ? '<p>生年' +
            b.natal.stem +
            '干牽動紫微星系的' +
            ctx.links
              .map(
                (x) => full(x.relative) + '（' + x.star + '化' + x.mark + '，在本命' + full(x.natal) + '）',
              )
              .join('、') +
            '。這裡依生年干查看，和下方的宮干分開。</p>'
          : '') +
        (pair ? '<p class="callout">' + pair.proof + '。' + pair.text + '</p>' : '') +
        '<p class="note">以' +
        f.star +
        '為命，列同一星系的固定關係。未列的宮位仍可有另一系的主星。</p>' +
        '<div class="frameSlots">' +
        rows(
          fixed.map((v) =>
            link(
              v.pos,
              '<strong>' +
                roles[v.relative] +
                ' · ' +
                v.star +
                '</strong><small>' +
                v.label +
                '　本' +
                roles[v.natal] +
                (g === b.natal ? '' : '　' + g.name + roles[v.layer]) +
                (meanings.has(v.relative) ? '</small><small>' + meanings.get(v.relative) : '') +
                '</small>',
            ),
          ),
        ) +
        '</div>' +
        '<h4>' +
        f.star +
        '所在宮發出的四化</h4><p class="note">用' +
        f.slots[0].label +
        '的宮干。下列相對位置只供對照，星曜仍在原宮。</p>' +
        rows(
          f.outbound.map(
            (e) =>
              '<div class="ray">' +
              badge(e) +
              '<span>' +
              e.star +
              ' → 本' +
              target(b, e.pos) +
              '</span><small>' +
              f.star +
              '的' +
              roles[e.relative] +
              '</small></div>',
          ),
        ) +
        '</details>'
      )
    }),
  )
}
export function board(c, m, pos, layer, coords, extra) {
  const { b } = c,
    model = graph(c, m, pos)
  if (!model) return '<p role="alert">飛化來源或落點不完整，請重排後查看。</p>'
  const { cells, selected, roots } = model
  const p = b.palaces[pos],
    here = cells[pos]
  function cell(cell) {
    const { p, borrow: v, helpers, obstacles, others, overlays, self, sent, selected: land } = cell,
      i = p.pos
    const vertical = (names, cls) =>
      rows(
        names.map(
          (s) => '<span class="' + cls + '">' + s + '<small>' + (p.light[s] || '') + '</small></span>',
        ),
      )
    const tags = [
      p.body ? '身' : '',
      cell.origin ? '來因' : '',
      cell.branchRoot ? '年支' : '',
      cell.root && !cell.origin ? '同干' : '',
    ].filter(Boolean)
    const overlay = overlays.map(
      (r) =>
        '<span><i>' +
        r.key +
        '</i>' +
        roles[r.role].replace('命宮', '命') +
        rows(r.events.map(badge)) +
        '</span>',
    )
    if (extra)
      for (const t of extra.layers) {
        const hits = t.fly.filter((e) => e.pos === i)
        if (hits.length) overlay.push('<span><i>' + t.name[1] + '</i>' + rows(hits.map(badge)) + '</span>')
      }
    const sub = [
      ...self.map((e) => '↻' + e.star + e.mark),
      ...sent.map((e) => '→' + branches[e.pos] + e.star + e.mark),
    ]
    return (
      '<button type="button" class="denseCell ' +
      (i === pos ? 'active' : i === mod(pos + 6) ? 'axis' : land.length ? 'landed' : '') +
      '" style="grid-column:' +
      coords[i][0] +
      ';grid-row:' +
      coords[i][1] +
      '" aria-pressed="' +
      (i === pos) +
      '" data-do="go.' +
      i +
      '">' +
      '<span class="cellHead"><strong>' +
      roles[p.role] +
      '</strong><b>' +
      p.label +
      '</b></span>' +
      '<span class="cellRange">' +
      p.range.join('–') +
      rows(tags.map((t) => '<em>' + t + '</em>')) +
      '</span>' +
      '<span class="actual">' +
      vertical(p.main, 'major') +
      vertical(helpers, 'helper') +
      vertical(obstacles, 'malefic') +
      vertical(others, 'smallStar') +
      '</span>' +
      (!p.main.length ? '<span class="virtual">' + v.label + '</span>' : '') +
      (land.length
        ? '<span class="picked">' +
          rows(land.map((e) => '<span>' + badge(e) + e.star + '</span>')) +
          '</span>'
        : '') +
      (sub.length
        ? '<span class="sent">' + sub.map((s) => '<span>' + s + '</span>').join('') + '</span>'
        : '') +
      '<span class="underlays">' +
      rows(overlay) +
      '</span></button>'
    )
  }
  const explain = (e) =>
    '<div class="ray">' +
    badge(e) +
    '<span>' +
    e.star +
    ' · ' +
    e.mode +
    '</span>' +
    link(e.pos, (e.mode === '自化' ? '↻ ' : e.mode === '射出' ? '→ ' : '落 ') + target(b, e.pos)) +
    '<small>' +
    (e.k === 3 ? '沖' : '照') +
    branches[e.opp] +
    '</small></div>'
  const incoming = here.incoming.map((e) =>
    link(e.from, target(b, e.from) + ' → ' + e.star + e.mark + ' ' + e.mode),
  )
  const observed = here.opposed.map(
    (e) => e.star + e.mark + '在' + branches[e.pos] + '，' + (e.k === 3 ? '沖' : '照') + p.branch,
  )
  const paths = selected.map(
    (e) =>
      '<p>' +
      badge(e) +
      ' ' +
      e.star +
      '從' +
      p.label +
      (e.mode === '自化' ? '自化' : e.mode + '到' + target(b, e.pos)) +
      '，' +
      (e.k === 3 ? '沖' : '照') +
      target(b, e.opp) +
      (e.borrow ? '。' + e.borrow.relation + '另看' + target(b, e.borrow.to) : '') +
      '。</p>',
  )
  const noble = (o) => '魁' + branches[o.天魁] + '、鉞' + branches[o.天鉞]
  const rootInfo =
    '生年' +
    b.natal.stem +
    '干與以下宮位同干，' +
    join(roots.stem.map((i) => b.palaces[i].label)) +
    '。年支落在' +
    target(b, roots.branch) +
    '。'
  const shadow = [...new Set([...roots.stem, roots.branch])]
    .map((i) => {
      const s = structure(b, i)
      return s ? target(b, i) + '見' + join(s.stars) + '，屬' + s.kind : ''
    })
    .filter(Boolean)
  return (
    '<div class="detailBoard"><div class="boardBar"><div><h3>' +
    p.label +
    ' · ' +
    full(p.role) +
    '發出四化</h3><small>本命　' +
    (c.decade ? c.decade.range.join('–') + ' 歲大限' : '起限前') +
    '　' +
    c.y +
    ' 年 ' +
    m.name +
    ' · ' +
    layer.name +
    '命在' +
    branches[layer.pos] +
    (extra ? '　' + extra.day + '日 ' + extra.hour + '時' : '') +
    '</small></div><button class="text" data-do="scroll.palace">讀這一宮 ↓</button></div>' +
    '<div class="wheel">' +
    rows(cells.map(cell)) +
    '<div class="hub"><small>已選發射宮</small><h3>' +
    p.label +
    ' · ' +
    roles[p.role] +
    '</h3>' +
    rows(selected.map(explain)) +
    '<p class="note">點選外圈換宮<br>落點以實坐星為準</p></div></div>' +
    '<div class="key"><span><b>本</b> 生年</span><span>大 大限</span><span>年 流年</span><span>月 流月</span><span>↻ 自化</span><span>格內 → 射向對宮</span><span class="helper">輔曜</span><span class="malefic">煞曜</span><span class="smallStar">雜曜</span><span class="virtual">借星</span></div>' +
    '<p class="note">宮內按主、輔、煞、雜排列。星下小字為亮度，空白表示排盤未提供。彩色底是所選宮干的落點，底列是各層宮職與四化。' +
    (extra ? '日、時只標干化。' : '') +
    '</p>' +
    '<details class="perspective" open><summary>' +
    full(p.role) +
    '的去向和來源</summary><div class="pathList">' +
    rows(paths) +
    '</div>' +
    (observed.length ? '<p>對宮回看 · ' + join(observed) + '</p>' : '') +
    '<h4>其他宮飛入這裡</h4><div class="incoming">' +
    (rows(incoming) || '沒有其他宮干直接飛入。') +
    '</div></details>' +
    '<details class="perspective"><summary>來因、暗命與星盤結構</summary><p>' +
    rootInfo +
    '</p><p>來因沿排盤套件，排除子丑後取同干宮。書中暗命同看生年干與年支，遇到兩個同干宮都保留。</p><p>' +
    join(shadow) +
    '。</p><p>' +
    structureSummary(c) +
    '</p></details>' +
    '<details class="perspective" id="noble"><summary>魁鉞取法 · ' +
    (b.school === 'book' ? '書表' : '排盤套件') +
    '</summary><p>' +
    b.yearGZ +
    '年，排盤套件為' +
    noble(b.nativeNobles) +
    '，書表為' +
    noble(b.book.stars) +
    '。切換重新排本命，流年貴人和生年文昌的專條仍依書表。</p><div class="layers" role="toolbar" aria-label="本命魁鉞">' +
    ['native', 'book']
      .map(
        (k, i) =>
          '<button data-do="school.' +
          k +
          '" aria-pressed="' +
          (b.school === k) +
          '">' +
          (i ? '書表' : '排盤套件') +
          '</button>',
      )
      .join('') +
    '</div></details></div>'
  )
}
export function peersPanel(c) {
  const data = peerCases(c)
  return data.length
    ? '<details class="perspective"><summary>手足和交友的本命、大限對照</summary>' +
        rows(data.map((t) => '<p>' + t + '</p>')) +
        '</details>'
    : ''
}
