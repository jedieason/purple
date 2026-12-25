// 一次查詢一份快照。規則只讀先前建立的事實，以父鏈順序限制遞迴。
// $ 變數只在一次聯結內有效。不同規則可由同一實飛取不同欄位，不增加實飛數。
import { at, full, roleOf } from './chart.js'
import { emission, overlays, layerName } from './turns.js'

export function factBase() {
  const nodes = new Map(),
    index = new Map()
  function save(node) {
    const old = nodes.get(node.id)
    if (old) {
      if (JSON.stringify(node) !== JSON.stringify(old)) throw Error('事實鍵衝突 ' + node.id)
      return old
    }
    nodes.set(node.id, node)
    if (!index.has(node.type)) index.set(node.type, [])
    index.get(node.type).push(node)
    return node
  }
  function source(type, key, value, proof, ok = true) {
    const id = type + '.' + key
    return save({
      id,
      type,
      ok,
      value,
      proof,
      parents: [],
      roots: [id],
      missing: ok === null ? [id] : [],
      blocked: ok === false ? [id] : [],
    })
  }
  function select(type, where = {}) {
    return (index.get(type) || []).filter(
      (x) => x.ok === true && Object.entries(where).every(([k, v]) => x.value[k] === v),
    )
  }
  function rule(type, key, ref, needs, project, { except = [], also = [], explain } = {}) {
    const parents = new Set(),
      roots = new Set(),
      checks = [],
      bindings = {},
      evidence = new Set()
    function match([node, terms = {}, label], kind) {
      if (!node || nodes.get(node.id) !== node) throw Error('缺少本盤上游事實 ' + type)
      parents.add(node.id)
      let ok = node.ok
      const next = { ...bindings }
      const fields = []
      if (ok)
        for (const [field, want] of Object.entries(terms)) {
          const actual = node.value[field]
          const variable = typeof want === 'string' && want.startsWith('$')
          if (variable && !Object.hasOwn(next, want)) next[want] = actual
          const expected = variable ? next[want] : want
          const pass =
            actual == null || expected == null
              ? null
              : Array.isArray(expected)
                ? expected.includes(actual)
                : actual === expected
          fields.push({ field, actual, expected, pass })
          if (pass === false || ok === true) ok = pass
        }
      checks.push({ kind, test: label || node.id, parent: node.id, ok, fields })
      if (ok !== true || kind === 'except') return
      if (kind === 'need') Object.assign(bindings, next)
      for (const id of node.roots) roots.add(id)
      for (const p of node.proof.split('。')) if (p) evidence.add(p)
    }
    for (const n of needs) match(n, 'need')
    for (const n of except) match(n, 'except')
    for (const n of also) match(n, 'also')
    const blocked = checks
      .filter((x) => x.kind !== 'also' && x.ok === (x.kind === 'except'))
      .map((x) => x.test)
    const missing = checks.filter((x) => x.kind !== 'also' && x.ok === null).map((x) => x.test)
    const ok = blocked.length ? false : missing.length ? null : true
    const value = ok ? (typeof project === 'function' ? project(bindings, checks) : project) : null
    if (ok && explain) evidence.add(explain(value))
    return save({
      id: type + '.' + key,
      type,
      ok,
      value,
      bindings,
      parents: [...parents],
      roots: [...roots],
      proof: [...evidence].join('。'),
      ref,
      checks,
      blocked,
      missing,
    })
  }
  // 充分條件分列。先讀任一成立的分支，全部可否決才算否。失敗和未知的上游仍保留。
  function any(type, key, ref, branches) {
    if (!branches.length || branches.some((n) => nodes.get(n?.id) !== n || !n))
      throw Error('缺少可核對分支 ' + type)
    const matches = branches.filter((n) => n.ok === true)
    const missing = branches.filter((n) => n.ok === null).map((n) => n.id)
    const ok = matches.length ? true : missing.length ? null : false
    return save({
      id: type + '.' + key,
      type,
      ref,
      ok,
      value: ok ? { matches: matches.map((n) => n.id) } : null,
      parents: branches.map((n) => n.id),
      roots: [...new Set(matches.flatMap((n) => n.roots))],
      checks: branches.map((n) => ({ kind: 'any', test: n.id, parent: n.id, ok: n.ok })),
      blocked: ok === false ? branches.map((n) => n.id) : [],
      missing: ok ? [] : missing,
      proof: [...new Set(matches.map((n) => n.proof).filter(Boolean))].join('。'),
    })
  }
  return { source, rule, any, select, nodes }
}

export function chartFacts(c) {
  const { b, decade: d, year: y } = c,
    n = b.natal
  const db = factBase()
  const groups = [n, d, y, ...(c.timeline || [])].filter(Boolean)
  const scope = (g) => (g === n ? 'natal' : g === d ? 'decade' : g === y ? 'year' : 'month')
  const tag = (g) => scope(g) + (g.n ? '.' + groups.indexOf(g) : '')
  const place = (g, i) => layerName(g) + full(roleOf(g, i)) + '（' + b.palaces[i].label + '）'
  function seat(star) {
    const pos = b.stars[star],
      p = b.palaces[pos]
    // B19、B63–68 的命馬按年支。排盤套件在宮格中稱天馬，須實坐且與年支表同位。
    const annualHorse =
      star === '命馬' &&
      !b.partial &&
      p &&
      b.book?.stars.命馬 === pos &&
      b.stars.天馬 === pos &&
      p.minor.includes('天馬')
    const valid = p && (annualHorse || [p.main, p.minor, p.other].some((a) => a.includes(star)))
    return db.source(
      'seat',
      star,
      { star, pos: valid ? pos : null },
      valid ? star + '實坐' + place(n, pos) : '',
      valid ? true : null,
    )
  }
  function ray(g, r, k, clock = false) {
    const from = at(g, r),
      key = (clock ? tag(g) : 'p' + from) + '.' + k
    const known = db.nodes.get('ray.' + key)
    if (known) return known
    const e = clock ? emission(b, g, r, k, true) : emission(b, n, roleOf(n, from), k)
    const proof = e ? e.path + (e.k === 3 ? '，沖' + place(n, e.opp) : '') : ''
    return db.source(
      'ray',
      key,
      e
        ? {
            ...e,
            source: clock ? tag(g) : 'palace',
            borrow: b.sparse && !b.mainComplete ? null : e.borrow,
            borrowable:
              b.sparse && !b.mainComplete && !b.palaces[e.opp].main.length && e.seated === '主星'
                ? null
                : (!b.sparse || b.mainComplete) && !!e.borrow,
          }
        : null,
      proof,
      e ? true : null,
    )
  }
  function view(edge, g) {
    const key = edge.id + '.' + tag(g)
    const old = db.nodes.get('view.' + key)
    if (old) return old
    return db.rule(
      'view',
      key,
      'E59–61、E337',
      [[edge]],
      () => {
        const e = edge.value,
          [m] = overlays(e, [g])
        return { ...e, edge: edge.id, layer: tag(g), src: m.src, dst: m.dst, clash: m.opp, axis: m.dst % 6 }
      },
      {
        explain: (e) =>
          g === n
            ? ''
            : (e.clock ? e.mode : place(g, e.from)) +
              '的' +
              e.mark +
              '入' +
              place(g, e.pos) +
              '，' +
              e.aspect +
              place(g, e.opp),
      },
    )
  }
  function context(name, valid) {
    const raw = c.context?.[name],
      ok = valid(raw)
    return db.source(
      'given',
      name,
      { value: ok ? raw : null },
      ok ? '另有明示條件「' + name + '」' : '',
      ok ? true : null,
    )
  }
  // 入、沖照、借照是不同關係。各自保留實落位置和來源，禁止將借照當成新的宮干飛化。
  function contact(edge, g, kind = '入') {
    if (
      !['入', '沖', '照', '借照', '借入回沖'].includes(kind) ||
      edge?.type !== 'ray' ||
      db.nodes.get(edge.id) !== edge ||
      !groups.includes(g)
    )
      throw Error('飛化關係不明')
    const v = view(edge, g),
      key = v.id + '.' + kind
    const prior = db.nodes.get('contact.' + key)
    if (prior) return prior
    const borrowed = kind.startsWith('借')
    const tests = kind === '入' ? {} : { k: kind.endsWith('沖') ? 3 : [0, 1, 2] }
    if (borrowed) tests.borrowable = true
    return db.rule(
      'contact',
      key,
      borrowed ? 'D145、E149、E176' : 'B147、E59–61',
      [[v, tests]],
      () => {
        const e = v.value,
          target = kind === '入' ? e.pos : e.opp
        return {
          edge: edge.id,
          layer: tag(g),
          kind,
          borrowed,
          from: e.from,
          source: e.source,
          src: e.src,
          actual: e.pos,
          target,
          role: roleOf(g, target),
          natal: roleOf(n, target),
          k: e.k,
          star: e.star,
        }
      },
      { explain: (q) => (borrowed ? q.star + kind + '至' + place(g, q.target) : '') },
    )
  }
  return { ...db, b, n, d, y, c, groups, scope, tag, place, seat, ray, view, context, contact }
}
