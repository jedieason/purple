import { at, mod, roleOf, branches } from './chart.js'
import { evidence } from './evidence.js'

// 夾、拱、實坐各自有位距。個別修飾撤回不影響獨立成立的另一種夾法。
export function configurations(f) {
  const { b, n, d, rule, ray, view, seat, publish, source } = f
  const { pair, star, born, link, natal, origin, body, absent, relative, month, given } = evidence(f)
  const harms = ['擎羊', '陀羅', '火星', '鈴星', '地空', '地劫']
  const t = (key, ref, needs, value = {}, extra) => rule('configuration', key, ref, needs, () => value, extra)
  const aide = pair(n, 0, '左輔', '右弼', 0),
    bracket = pair(n, 0, '左輔', '右弼', 1)
  const letters = pair(n, 0, '文昌', '文曲', 1),
    arc = pair(n, 0, '文昌', '文曲', 4)
  const light = pair(n, 0, '太陽', '太陰', 1)
  const support = t('aides', 'B228', [[aide]])
  const effort = t('obstacle', 'B228', [[support], star('陀羅', 0)])
  publish(
    support,
    n,
    [0],
    [0, 2],
    '左右同守命宮',
    '左輔、右弼同宮，有得人敬重的一面。' + (effort.ok ? '陀羅同在，成果往往還要靠自己費力爭取。' : ''),
    { support: effort.ok ? [effort] : [] },
  )
  const library = t('letters', 'B228', [[letters], star('天府', 0)])
  const estate = t('estate', 'B228', [[light], star('天府', 0)])
  publish(library, n, [0], [1, 2], '昌曲夾天府', '天府坐命，文昌、文曲分居兩側，另有文字表達與名望的助力。')
  publish(estate, n, [0], [3, 5], '日月夾天府', '天府兼看財帛與田宅，日月在兩側相夾，財與家的支援可以合看。')
  const double = t('doubleBracket', 'B228', [[library], [estate], [support]])
  publish(
    double,
    n,
    [0],
    [0, 1, 2, 3, 5],
    '兩種夾法各有作用',
    '天府與左右守命，昌曲在兩側，另有日月相夾。名望的助力和財田的支援可以並看，天府在這裡兼具兩個角色。' +
      (effort.ok ? '陀羅同坐，受人重視仍需辛勞。' : ''),
    { supersedes: [library, estate, support], support: effort.ok ? [effort] : [] },
  )
  const encounter = t('away', 'B228', [born(0, 6, { star: '廉貞' })])
  const free = t('awayPair', 'B228', [[encounter], star('七殺', 6)])
  publish(
    encounter,
    n,
    [0, 6],
    [0, 2],
    '從命遷看待人方式',
    '廉貞生年祿在遷移，從外界看重、作風較疏放來讀。' +
      (free.ok ? '七殺同宮時，另有豪放不拘的一面，古語的字面故事存疑。' : ''),
    { support: free.ok ? [free] : [] },
  )
  const empty = source(
    'emptyMain',
    'income',
    { pos: at(n, 4) },
    '財帛宮沒有主星',
    b.palaces[at(n, 4)].main.length ? false : b.sparse && !b.mainComplete ? null : true,
  )
  const loss = t('bodyVoid', 'B228', [[body(), { value: 4 }], [empty], star('地劫', 4)])
  publish(
    loss,
    n,
    [4],
    [3],
    '身宮所在的另一層',
    '古論另外從身宮落財帛、宮空又見地劫看折損。這一層與命宮的助力分開。',
  )
  if (d) {
    const motion = t('night', 'B228', [
      [pair(d, 0, '天機', '太陰', 0)],
      [origin(d, 0), { branch: [...'寅申巳亥'] }],
    ])
    publish(
      motion,
      d,
      [0],
      [0, 2],
      '奔波的時段',
      '天機、太陰在這一限命宮同坐四馬地。機取轉動，陰取夜晚，合看遠行、夜間仍在忙碌的可能。',
    )
  }
  const mind = source(
    'emptyMain',
    'mind',
    { pos: at(n, 5) },
    '疾厄宮沒有主星',
    b.palaces[at(n, 5)].main.length ? false : b.sparse && !b.mainComplete ? null : true,
  )
  const thinking = t(
    'borrowMind',
    'B228',
    [[mind], [origin(n, 5), { branch: [...'寅申巳亥'] }], [pair(n, 11, '天機', '太陰', 0)]],
    { borrowed: true, actual: at(n, 11), pos: at(n, 5) },
  )
  publish(
    thinking,
    n,
    [5, 11],
    [6],
    '從對宮借看思緒',
    '疾厄宮在四馬地而無主星，從對宮借天機、太陰的象來看內心。思緒活躍，說法也可能較不拘常規。',
  )
  const officials = t('public', 'B221', [[bracket], [arc]], {}, { except: absent(harms, 0) })
  publish(
    officials,
    n,
    [0, 4, 8],
    [1, 2],
    '兩側有助與三方文星',
    '左右分夾命宮且命宮不見六煞，文昌、文曲由財官兩側拱會。合看家中可用的支持、文名及工作機會。',
  )
  const lightWork = t('illumination', 'B221', [
    [body(), { value: 2 }],
    star('太陽', 2),
    star('太陰', 10),
    [origin(n, 2), { branch: '巳' }],
    [origin(n, 10), { branch: '酉' }],
  ])
  publish(
    lightWork,
    n,
    [2, 8, 10],
    [0, 2],
    '身宮與官祿對望',
    '太陽在巳守身，正照官祿，太陰在酉。日月各得其位，從這裡另看活力和工作上的發揮。',
  )
  const planning = t('planning', 'B221', [star('天機', 0), star('天梁', 6)])
  const ignite = t('ignite', 'B221', [[planning], star('火星', 6)])
  publish(
    planning,
    n,
    [0, 6],
    [0, 2],
    '籌劃與發揮',
    '天機與天梁相對，天機取思考籌劃，天梁取蔭助。' +
      (ignite.ok ? '火星與天梁同宮時，初期的遲滯、挫折和後來的發揮要分兩段看。' : ''),
    { support: ignite.ok ? [ignite] : [] },
  )
  const partner = t('care', 'B221', [
    star('太陽', 2),
    natal(2, 0, 0),
    natal(2, 3, 10),
    [given('gender', b.gender, '性別'), { value: '男' }],
  ])
  publish(
    partner,
    n,
    [0, 2, 10],
    [4],
    '在意與相處時間',
    '太陽在夫妻，夫妻送祿到命、忌到福德。依此處男命的讀法，情意深和相聚時間少可以並存。',
  )
  const meeting = [0, 4, 6, 8].map((r) => at(n, r))
  const court = t('court', 'B216', [
    [pair(n, 0, '紫微', '天府', 0)],
    ...['文昌', '文曲', '左輔', '右弼'].map((s) => [seat(s), { pos: meeting }]),
  ])
  const rich = t('pairedProsperity', 'B216', [[court], star('祿存', 0), born(0, 8)])
  publish(
    rich,
    n,
    [0, 4, 8],
    [0, 2, 3],
    '命宮與財官的支援',
    '紫府守命，左右與昌曲由三方四正會合。命有祿存、官祿有生年祿，古論合看資源與名望。',
  )
  const solitude = t('solitude', 'B216', [star('貪狼', 10)])
  const accent = t('seclusion', 'B216', [[solitude], star('寡宿', 10)])
  const pursuit = t('pursuit', 'B216', [[solitude]], {}, { except: absent(harms, 10) })
  publish(
    solitude,
    n,
    [10],
    [6],
    '外在與獨處的感受',
    '貪狼在福德，偶有不願外露的孤獨感。' +
      (accent.ok ? '寡宿同坐使這一面更明顯。' : '') +
      (pursuit.ok ? '宮內不見六煞時，也可理解為有自己的精神追求，不必隨眾。' : '') +
      (rich.ok ? '這和財官上的富足條件可以同時存在。' : ''),
    { support: [accent, pursuit, rich].filter((x) => x.ok) },
  )
  const restraint = t('restraint', 'B216', [link(n, 5, 0, n, 8, '照'), natal(5, 3, 10)])
  const intention = t('intention', 'B216', [
    natal(8, 0, 3),
    natal(8, 3, 5),
    [relative(n, 5, 10), { role: 3 }],
  ])
  publish(
    restraint,
    n,
    [5, 8, 10],
    [2, 6],
    '形象與節制',
    '疾厄祿照官祿、忌入福德，顧及形象時也會節制自己的欲望。',
  )
  publish(
    intention,
    n,
    [3, 5, 8],
    [2, 6],
    '本心與行動',
    '官祿祿入子女、忌入疾厄。子女又是從疾厄起的福德位，兩端相連，從內心所重看行動上的克制。',
  )
  const water = t('water', 'C356', [star('貪狼', 0), [origin(n, 0), { branch: ['亥', '子'] }]])
  const home = t('homePressure', 'C356', [star('天刑', 9), natal(9, 3, 0)])
  const route = rule(
    'relay',
    'authority',
    'C356',
    [natal(8, 1, 4, { pos: '$via' }), natal(4, 0, 0, { from: '$via' })],
    (v) => ({ via: v.$via }),
  )
  if (water.ok) {
    const season = month()
    const variants = [
      ['冬水', [10, 11, 12]],
      ['春木', [1, 2, 3]],
      ['金生水', [7]],
    ].map(([kind, values]) => t(kind, 'C356', [[water], [season, { value: values }]], { kind }))
    const base = variants.find((v) => v.ok)
    const damp = ['祿存', '地空', '地劫', '孤辰', '寡宿']
      .map((s) => t('temper.' + s, 'C356', [[water], star(s, 0)], { star: s }))
      .filter((e) => e.ok)
    publish(
      water,
      n,
      [0],
      [0, 4],
      '貪狼的取象要看月份',
      '貪狼坐亥、子，不能單憑位置論感情。' +
        (base
          ? { 冬水: '冬月另看水性。', 春木: '春月改重木性。', 金生水: '七月以金生水看水性。' }[
              base.value.kind
            ]
          : '出生月份的取法尚待核對。') +
        (damp.length ? damp.map((x) => x.value.star).join('、') + '同宮，另有減弱的條件。' : ''),
      { support: [base, ...damp].filter(Boolean) },
    )
    const joint = t('expression', 'C356', [[water], star('文曲', 0)])
    const combined = t('conduct', 'C356', [[joint], [home], [route]], { via: at(n, 4) })
    publish(
      combined,
      n,
      [0, 4, 8, 9],
      [0, 4],
      '表達、家中牽掛與工作資源',
      '貪狼和文曲同坐命，田宅見天刑又把忌送到命。另一路由官祿的權入財帛，再由財帛轉祿回命。兩路交會時，表達與選擇容易受家庭和事業資源牽動，不能據此判定私生活。',
    )
  }
}
