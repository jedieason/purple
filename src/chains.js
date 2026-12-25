import { crossings } from './crossings.js'
import { pressure } from './pressure.js'
import { layerLinks } from './layer-links.js'
import { contexts } from './contexts.js'
import { configurations } from './configurations.js'
import { resources } from './resources.js'
import { perspectives } from './perspectives.js'
import { sequenceRules, migrationLinks, relativeTravel } from './sequences.js'
import { monthRules, horseTiming, phase } from './windows.js'
import { contactRules } from './contacts.js'
import { continuations } from './continuations.js'
import { deriveRoles, disagreements, images, exceptions, contextMeaning } from './identities.js'
import { temperament } from './temperament.js'
import { frames, alternate } from './frames.js'
import { changeRules, timingRules, origins } from './changes.js'
import { jumpRules } from './jumps.js'
import { at, full, mod } from './chart.js'
import { chartFacts } from './fact-base.js'
import { activation, layerName } from './turns.js'

// 一條線在各盤的角色分開取用。只有明列的議題可以由結構轉成判義。
function routes(f) {
  const { b, n, d, ray, view, tag, rule, publish, place } = f
  for (const g of [n, d].filter(Boolean)) {
    for (let r = 0; r < 12; r++) {
      const lu = ray(g, r, 0),
        ji = ray(g, r, 3)
      const key = tag(g) + '.' + r
      rule(
        'cause',
        key,
        'C472–473、E323',
        [
          [lu, { from: '$sender', pos: '$cause' }],
          [ji, { from: '$sender', pos: '$result' }],
        ],
        (v) => ({ from: v.$sender, cause: v.$cause, result: v.$result, src: r, layer: tag(g) }),
      )
      if (!ji.ok) continue
      const h = view(ji, g),
        to = h.value.dst
      if (to === r) continue
      const next = view(ray(g, to, 3), g)
      rule(
        'return',
        key,
        'E337',
        [
          [h, { from: '$start', pos: '$via' }],
          [next, { from: '$via', opp: '$start' }],
        ],
        (v) => ({ layer: tag(g), src: r, via: to, from: v.$start, pos: v.$via }),
        { explain: (x) => place(g, x.pos) + '再送忌，回沖' + place(g, x.from) },
      )
    }
  }
  if (!d) return
  // 本官指向大命或大官。只有這一族比較「沖重於入」，不做全盤計分。
  for (const [src, targets] of [[8, [0, 8]]]) {
    const career = view(ray(n, src, 3), d)
    for (const side of ['dst', 'clash']) {
      const impact = rule('impact', src + '.' + side, 'E337', [[career, { [side]: targets }]], () => ({
        side,
        src: career.value.from,
        role: career.value[side],
        pos: at(d, career.value[side]),
        original: side === 'dst' ? career.value.natal : career.value.natalOpp,
      }))
      if (!impact.ok) continue
      const { role } = impact.value
      const focus = '大限' + full(role)
      publish(
        impact,
        d,
        [role],
        [2],
        role === 0 ? '工作變動牽動日常安排' : '這一限的工作能否維持原樣',
        '本命官祿送忌' +
          (side === 'clash'
            ? '沖' + focus + '，書中把沖看得比實入更重'
            : '入' + focus + '，與正面受沖的程度有別') +
          '。這一限的工作安排較難一路維持原樣。',
      )
      const back = f.select('return', { layer: 'decade', src: role })[0]
      if (!back) continue
      const loop = rule(
        'workplace',
        role,
        'E337–338',
        [
          [impact, { side: 'clash', role: 0, original: 9, pos: '$base' }],
          [back, { from: '$base', via: 9 }],
        ],
        (v) => ({ base: v.$base, via: back.value.pos }),
      )
      publish(
        loop,
        d,
        [role, 9],
        [2, 5],
        '工作空間與住處的界線',
        '大限命宮疊本命田宅，又經大限田宅回沖自己。工作容易反覆牽動居處，回到家也難休息。若共同經營，先核對分工，再看住處與工作地點是否太近、環境是否合適。',
        { supersedes: [impact] },
      )
    }
    const line = view(ray(d, src, 3), d)
    const axes = rule('sharedAxis', src, 'E338', [[line, { axis: 1, natal: [4, 10] }]], () => ({
      line: line.value.edge,
      axis: 1,
      natalAxis: 4,
      src,
    }))
    publish(
      axes,
      d,
      [src, 1, 7],
      [2, 3],
      '共同經營的收支',
      '大限官祿的忌牽動本命財福，落在這一限的兄友線。若有合夥，事業變動與共同出資要一起看。兩組宮名指向同一筆收支關係。',
    )
    for (const loop of f.select('workplace')) {
      const joint = rule(
        'workBalance',
        src,
        'E337–338',
        [
          [loop, { base: '$home' }],
          [axes, { line: '$line' }],
        ],
        (v) => ({ home: v.$home, line: v.$line }),
      )
      publish(
        joint,
        d,
        [0, 9, src, 1, 7],
        [2, 3, 5],
        '工作反覆時，住處與合夥也要一起看',
        '本命官祿的忌沖大限命宮，比直接飛入更重。這裡也是本命田宅，經大限田宅回沖，工作反覆時回到住處也難休息。若有合夥，先確認住處和工作場所是否太近、環境是否合用，再看共同出資。大限官祿同一條忌線，從本命看是財福，換到大限就是兄友。',
        { supersedes: [axes, loop] },
      )
    }
  }
  const a = activation(b, d, n, 0, 3, 8)
  if (a) {
    const link = f.source(
      'bridge',
      'decade.0.3.8',
      { anchor: 8, subject: 3 },
      a.overlap.concat(a.links.map((e) => e.path)).join('。'),
      a.bridge,
    )
    const partners = rule(
      'cooperation',
      tag(d),
      'C475–476',
      [
        [view(ray(d, 0, 3), d), {}, '主線'],
        [link],
        [f.source('target', 'children', { role: 3 }, '忌實入本命或大限子女', a.trigger)],
      ],
      { anchor: 8, subject: 3 },
    )
    publish(
      partners,
      d,
      [0, 3, 8],
      [2],
      '合夥要先看事業連結',
      '子女宮仍保留原義。另有官祿連結或疊宮，才借這個位置談合作。若有共同經營，可分開看雙方投入和分工。',
    )
  }
}

function separation(f) {
  const { d, ray, view, rule, publish } = f
  if (!d) return
  const line = view(ray(d, 0, 3), d)
  // 兩個宮之間只有一格時才構成這種夾位。夾忌與直接沖夫妻不同。
  for (const side of [-1, 1]) {
    const end = mod(2 * side)
    const gap = rule('between', end, 'E268–269', [[line, { dst: mod(side) }]], () => ({
      left: 0,
      right: end,
      via: line.value.pos,
      star: line.value.star,
      original: line.value.natal,
    }))
    if (end !== 2) continue
    const veil = rule(
      'spouseImage',
      end,
      'E259、E268–269',
      [[gap, { star: '太陽', via: '$middle' }]],
      (v) => ({ middle: v.$middle, original: gap.value.original }),
    )
    publish(
      veil,
      d,
      [0, 1, 2],
      [4],
      '隔在兩人之間的顧慮',
      '大限命宮送出的忌落在大命與大夫之間。太陽在此取夫星，書中用光線不明比喻彼此難以看清心意。要再查這一限的夫妻宮。',
    )
    const echo = rule(
      'isolation',
      end,
      'E268–269',
      [
        [veil, { middle: '$middle' }],
        [view(ray(d, end, 3), d), { mode: '自化', pos: '$partner' }],
      ],
      (v) => ({ via: v.$middle, partner: v.$partner, original: veil.value.original }),
    )
    publish(
      echo,
      d,
      [0, 1, 2],
      [4],
      '有隔閡時，先停下爭辯',
      '太陽取夫星，化忌夾在大命與大夫之間，' +
        (echo.value?.original === 9 ? '又落在原來的田宅，' : '') +
        '再查大限夫妻也自化忌。書中合看為相處中的孤單與隔閡。若爭執升溫，先停下來，別把猜測當成對方做過的事。',
      { supersedes: [veil] },
    )
  }
}

function authority(f) {
  const { n, d, y, ray, rule, publish, tag, context } = f
  for (const g of [n, d].filter(Boolean)) {
    const pair = rule(
      'coSeat',
      tag(g) + '.finance',
      'C210–211、235–236',
      [
        [f.nodes.get('meeting.finance'), { pos: '$shared' }],
        [ray(g, 4, 3), { mode: '自化', star: '武曲', pos: '$shared' }],
      ],
      (v) => ({ pos: v.$shared, layer: tag(g), role: 4, from: '武曲', companion: '天相' }),
    )
    const image = rule(
      'symbol',
      tag(g) + '.seal',
      'C235–236',
      [[pair, { pos: '$position', companion: '天相' }]],
      (v) => ({ pos: v.$position, symbol: '印章', role: 4 }),
    )
    if (!image.ok) continue
    const has = context('hasSeal', (v) => typeof v === 'boolean')
    const material = context('sealMaterial', (v) => ['木', '牛角', '其他'].includes(v))
    const exception = rule('material', tag(g), 'C236', [[material, { value: ['木', '牛角'] }]], {
      exempt: true,
    })
    const check = rule(
      'inspectSeal',
      tag(g),
      'C235–236',
      [[image], [has, { value: true }]],
      { role: 4 },
      { except: [[exception]] },
    )
    const text =
      layerName(g) + '財帛有武曲和天相同坐。武曲自化忌，連帶看天相的衣著與印信。書中把穿著的品味連到財與貴。'
    const note =
      has.value.value === false
        ? '未持有印章，略去印信一項。'
        : exception.ok
          ? '木質或牛角是原書列出的例外。'
          : check.ok
            ? '有使用印章時，可檢查邊角是否完好。'
            : '印章缺角是另一個取象，須先確認是否持有、材質是否屬木或牛角等例外。'
    publish(image, g, [4], [3], '財帛宮的衣著與印信', text + note, { support: [check, exception, has] })
    if (!y || g !== d) continue
    // 干支繞行十二位。只有大限起點或明示的已走年數能界定「已經過」。
    const elapsed = g.range && Number.isInteger(f.c.age) ? phase(f.c).elapsed : f.c.context?.elapsedYears
    const known = Number.isInteger(elapsed) && elapsed >= 0 && elapsed < 10
    const past = mod(y.pos - image.value.pos)
    const declared = Array.isArray(f.c.context?.passedBranches)
      ? f.c.context.passedBranches.includes(f.b.palaces[image.value.pos].branch)
      : null
    const year = f.source(
      'passage',
      tag(g),
      {
        elapsed: known ? elapsed : null,
        past,
        passed: known ? past > 0 && past <= elapsed : declared,
        method: known ? 'range' : declared == null ? 'unknown' : 'given',
      },
      '流年與取象宮相隔' +
        past +
        '個地支位' +
        (known ? '，本限已走過' + elapsed + '年' : '，未明大限起年') +
        (declared === true && !known ? '，另有明示已走過此支' : ''),
    )
    const position = rule(
      'pastPosition',
      tag(g),
      'C236',
      [
        [image, { pos: '$point' }],
        [year, { passed: true }],
      ],
      (v) => ({ point: v.$point, method: year.value.method }),
    )
    const timing = rule('passed', tag(g), 'C236', [[position], [check]], () => position.value)
    publish(
      timing,
      y,
      [past],
      [3],
      '回看已走過的財帛位置',
      '流年已走過這一限武曲、天相所在的財帛位置。若曾使用印章，可回看邊角狀況，不能據此斷定曾有破損。',
    )
  }
}

export function compose(c, legacy, calendar) {
  const f = chartFacts(c),
    rows = [],
    hidden = new Map()
  function publish(node, g, roles, topics, head, text, { supersedes = [], support = [] } = {}) {
    if (!node.ok) return
    if (support.some((v) => f.nodes.get(v.id) !== v)) throw Error('缺少附帶條件 ' + node.id)
    const accepted = support.filter((v) => v.ok)
    const scope = f.scope(g),
      period = g.n ? g.date || g.name : null
    const id = 'chain.' + node.id
    const replaces = new Set()
    for (const old of supersedes) {
      replaces.add(old.id)
      for (const prior of old.replaces || []) replaces.add(prior)
    }
    node.replaces = [...replaces]
    for (const old of replaces) for (const t of topics) hidden.set([scope, period, old, t].join('/'), id)
    node.output = { head, text, scope, period, topics, roles }
    rows.push({
      ...node.output,
      id,
      ref: node.ref,
      proof: [...new Set([node, ...accepted].flatMap((v) => v.proof.split('。')).filter(Boolean))].join('。'),
      state: 'match',
      kind: '條件合讀',
      facts: {
        node: node.id,
        parents: node.parents,
        roots: [...new Set([node, ...accepted].flatMap((v) => v.roots))],
        bindings: node.bindings,
        support: support.map((v) => v.id),
        value: node.value,
      },
    })
  }
  f.publish = publish
  for (const fn of [
    deriveRoles,
    disagreements,
    images,
    exceptions,
    contextMeaning,
    routes,
    origins,
    separation,
    authority,
    jumpRules,
    changeRules,
    temperament,
  ])
    fn(f)
  legacy.contacts = contactRules(f)
  horseTiming(f)
  continuations(f)
  frames(f)
  perspectives(f)
  configurations(f)
  resources(f)
  contexts(f)
  layerLinks(f)
  pressure(f)
  crossings(f)
  migrationLinks(f)
  if (calendar) {
    sequenceRules(f)
    relativeTravel(f)
    alternate(f)
    timingRules(f)
    monthRules(f)
    // 舊分支也回指相同的宮干或干化來源。保留原來的判定與父鏈。
    for (const node of Object.values(legacy.nodes)) {
      const sources = new Set()
      for (const check of node.checks) {
        const v = check.value
        if (check.ok !== true || !v) continue
        if (v.seated && Number.isInteger(v.from)) {
          const g = v.clock ? f.groups.find((g) => g.name === v.layer) : f.n
          if (!g) continue
          const origin = f.ray(g, v.clock ? 0 : f.b.palaces[v.from].role, v.k, v.clock)
          if (origin.ok && origin.value.pos === v.pos) sources.add(origin.id)
        } else if (v.star && Number.isInteger(v.target) && v.pos === v.target) {
          sources.add(f.seat(v.star).id)
        }
        if (v.steps?.length && v.stops)
          for (const [i, e] of v.steps.entries()) {
            const id = ['turn', f.b.palaces[v.steps[0].from].role, v.steps[0].k, i + 1].join('.')
            if (f.nodes.has(id)) sources.add(id)
          }
      }
      node.supports = [...sources]
    }
  }
  for (const row of rows) {
    row.topics = row.topics.filter((t) => !hidden.has([row.scope, row.period, row.facts.node, t].join('/')))
    if (row.topics.length) legacy.rows.push(row)
  }
  for (const id of f.nodes.keys()) if (Object.hasOwn(legacy.nodes, id)) throw Error('新舊事實名稱重複 ' + id)
  Object.assign(legacy.nodes, Object.fromEntries(f.nodes))
  Object.assign(legacy.overrides, Object.fromEntries(hidden))
  return legacy
}
