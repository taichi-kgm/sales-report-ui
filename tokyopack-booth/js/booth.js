/**
 * TOKYO PACK 2026 出展ブース 3Dプラン
 * オーシャンテクノロジー株式会社 / 小間番号 2C08（東2ホール）
 *
 * 小間割図面（2026-07-14版）の実測にもとづく敷地条件:
 *   8小間 = 2小間 × 4小間 = 5,940 × 11,880、造作上限 H2,700
 *   長辺11,880 が約5.0mの通路に面する「半島小間」。3面開放・1面は隣接小間と背中合わせ。
 *
 * モデルの座標系（図面を90°回して長辺をXに取る）:
 *   +X … 図面の下（出入口側）／約4.95mの通路      -X … 図面の上（搬入口側）／約4.71mの通路
 *   +Z … 主通路（約5.04m）。長辺11,880 がここに面する
 *   -Z … 隣接小間 2E06 / 2C06。通路がないため、**壁を立てられるのはこの面だけ**
 *
 * 機材寸法は props.js の PRODUCTS、グラフィックは textures.js で一元管理。
 */
import * as THREE from '../vendor/three.module.min.js'
import {
  texBrandKV, texKanji, texProductSign, texAbstract, texCounter, texTowerFace, texLabel
} from './textures.js'
import {
  PRODUCTS, buildMachine, buildCounter, buildStorage, buildStage,
  buildMeetingSet, buildStool, buildPerson, buildBoardFlat, buildBoardStack
} from './props.js'

// ---------------------------------------------------------------- 定数
const KOMA = 2.97                 // 1小間
const BW = KOMA * 4               // 主通路に面する長辺 11.88m
const BD = KOMA * 2               // 奥行 5.94m
const HMAX = 2.7                  // 造作高さ上限
const HX = BW / 2, HZ = BD / 2    // 境界（±）

// 小間割図面の実測。3面とも約5.0m
const AISLE = { front: 5.04, east: 4.95, west: 4.71 }

// 段ボール1,100×1,000 が前後に抜けるための確保寸法。
// BM1800 と SP1200 は、機械の前後それぞれにこの奥行のクリアランスを取る。
const BOARD = { w: 1.10, d: 1.00 }
const CLEAR = 1.20

const COL = {
  navy: 0x0b2530,
  teal: 0x4db8d1,
  tealDark: 0x1a6b7a,
  frame: 0x14181c,
  carpet: 0x232a30,
  carpetLight: 0x2f3a42,
  hall: 0x14191d,
  metal: 0x9aa3ab
}

const TAGLINE = '包装を、光らせる。'

// ---------------------------------------------------------------- 基本セットアップ
const stageEl = document.getElementById('stage')
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
stageEl.appendChild(renderer.domElement)
renderer.domElement.addEventListener('webglcontextlost', e => {
  console.error('WebGL context lost', e)
})

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x070d11)
scene.fog = new THREE.Fog(0x070d11, 34, 80)

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400)
camera.position.set(10.5, 9.6, 15.5)

// 照明（会場照明の明／暗を切り替え）
const hemi = new THREE.HemisphereLight(0xa9cddb, 0x1b2126, 0.8)
const ambient = new THREE.AmbientLight(0xffffff, 0.22)
const sun = new THREE.DirectionalLight(0xffffff, 1.15)
sun.position.set(8, 13, 9)
sun.castShadow = true
sun.shadow.mapSize.set(1536, 1536)
sun.shadow.camera.left = -12
sun.shadow.camera.right = 12
sun.shadow.camera.top = 12
sun.shadow.camera.bottom = -12
sun.shadow.camera.near = 1
sun.shadow.camera.far = 45
sun.shadow.bias = -0.0006
const fill = new THREE.DirectionalLight(0xbfe4f2, 0.32)
fill.position.set(-9, 7, -8)
scene.add(hemi, ambient, sun, fill)

// ---------------------------------------------------------------- 会場（周辺）
const gHall = new THREE.Group()
scene.add(gHall)
{
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 70),
    new THREE.MeshStandardMaterial({ color: COL.hall, roughness: 0.95 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.005
  floor.receiveShadow = true
  gHall.add(floor)

  // 通路のライン（主通路＝+Z側）
  const aisleMat = new THREE.MeshStandardMaterial({ color: 0x2a343b, roughness: 0.9 })
  const aisle = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), aisleMat)
    m.rotation.x = -Math.PI / 2
    m.position.set(x, 0.001, z)
    gHall.add(m)
  }
  // 小間割図面（2026/07/14版）の実測。3面とも約5.0mの通路に面する
  aisle(46, AISLE.front, 0, HZ + AISLE.front / 2)
  aisle(AISLE.east, BD + 2, HX + AISLE.east / 2, 0)
  aisle(AISLE.west, BD + 2, -HX - AISLE.west / 2, 0)

  // 隣接小間（雰囲気づけ）
  const nb = new THREE.MeshStandardMaterial({ color: 0x1d242a, roughness: 0.85 })
  const nbTop = new THREE.MeshStandardMaterial({ color: 0x2b343b, roughness: 0.7 })
  const block = (w, d, h, x, z) => {
    const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), nb)
    g.position.set(x, h / 2, z)
    g.castShadow = true; g.receiveShadow = true
    gHall.add(g)
    const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.06, d + 0.06), nbTop)
    t.position.set(x, h + 0.03, z)
    gHall.add(t)
  }
  // -Z は隣接小間（2E06 / 2C06）と背中合わせ。通路がなく、ここだけ壁を立てられる
  block(BW, BD, 2.7, 0, -HZ - BD / 2)
  // 通路を挟んだ向かい（主通路側 2G/2I 列、東 2C03 側、西 2C11 側）
  block(BW, BD, 2.7, 0, HZ + AISLE.front + BD / 2)
  block(BD, BW, 2.7, HX + AISLE.east + BD / 2, 0)
  block(BD, BW, 2.7, -HX - AISLE.west - BD / 2, 0)
}

// ---------------------------------------------------------------- 共有マテリアル
const matFrame = new THREE.MeshStandardMaterial({ color: COL.frame, roughness: 0.55, metalness: 0.35 })
const matFoot = new THREE.MeshStandardMaterial({ color: 0x0f1215, roughness: 0.7 })
const matCarpet = new THREE.MeshStandardMaterial({ color: COL.carpet, roughness: 1 })
const matTrim = new THREE.MeshStandardMaterial({ color: COL.frame, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide })
const matPanelBack = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.95 })   // 生地の裏面

// 点灯トグル対象
const lightboxMats = []
const glowLights = []

function lightboxMaterial(tex) {
  const m = new THREE.MeshStandardMaterial({
    map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.15,
    roughness: 0.9, metalness: 0
  })
  m.userData.isLightbox = true
  lightboxMats.push(m)
  return m
}

// ---------------------------------------------------------------- 統計
let stats = null
const resetStats = () => {
  stats = { panels: 0, area: 0, machines: 0, counters: 0, seats: 0, people: 0, openings: 0, top: 0 }
}
const countPanel = (w, h) => { stats.panels++; stats.area += w * h; stats.top = Math.max(stats.top, h) }

// ---------------------------------------------------------------- ライトボックス
/** パネル外形（底辺 y=0、幅は x 中心）*/
function panelShape(kind, w, h) {
  const s = new THREE.Shape()
  const x0 = -w / 2, x1 = w / 2
  if (kind === 'pentagon') {          // 上部が山型（添付写真の五角形タイプ）
    s.moveTo(x0, 0); s.lineTo(x0, h * 0.74); s.lineTo(0, h)
    s.lineTo(x1, h * 0.74); s.lineTo(x1, 0)
  } else if (kind === 'hex') {        // 六角形（上下に斜辺）
    const c = w * 0.24
    s.moveTo(x0, h * 0.5); s.lineTo(x0 + c, h); s.lineTo(x1 - c, h)
    s.lineTo(x1, h * 0.5); s.lineTo(x1 - c, 0); s.lineTo(x0 + c, 0)
  } else if (kind === 'slantL') {     // 左肩下がり
    s.moveTo(x0, 0); s.lineTo(x0, h * 0.78); s.lineTo(x1, h); s.lineTo(x1, 0)
  } else if (kind === 'slantR') {
    s.moveTo(x0, 0); s.lineTo(x0, h); s.lineTo(x1, h * 0.78); s.lineTo(x1, 0)
  } else {                            // 角型（隅R）
    const r = Math.min(0.07, w * 0.08)
    s.moveTo(x0 + r, 0); s.lineTo(x1 - r, 0); s.quadraticCurveTo(x1, 0, x1, r)
    s.lineTo(x1, h - r); s.quadraticCurveTo(x1, h, x1 - r, h)
    s.lineTo(x0 + r, h); s.quadraticCurveTo(x0, h, x0, h - r)
    s.lineTo(x0, r); s.quadraticCurveTo(x0, 0, x0 + r, 0)
  }
  s.closePath()
  return s
}

/** 押し出しパネル本体（前面グラフィックは面UV＝実寸なので repeat で正規化）*/
function panelMesh(kind, w, h, tex, depth) {
  const geo = new THREE.ExtrudeGeometry(panelShape(kind, w, h), {
    depth, bevelEnabled: false, curveSegments: 6
  })
  geo.translate(0, 0, -depth / 2)
  // 押し出し面のUVは実寸（メートル）なので 0..1 に正規化する
  tex.repeat.set(1 / w, 1 / h)
  tex.offset.set(0.5, 0)
  const mesh = new THREE.Mesh(geo, [lightboxMaterial(tex), matFrame])
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/** 無地の面（グラフィックなしの裏面用）*/
function plainPanelMesh(kind, w, h, depth) {
  const geo = new THREE.ExtrudeGeometry(panelShape(kind, w, h), {
    depth, bevelEnabled: false, curveSegments: 6
  })
  geo.translate(0, 0, -depth / 2)
  const mesh = new THREE.Mesh(geo, [matPanelBack, matFrame])
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/**
 * ライトボックス1枚（両面のグラフィックを個別指定可）
 * front: +Z 面 / back: -Z 面
 */
function lightbox({ w, h, kind = 'square', front, back = null, feet = true, thickness = 0.09 }) {
  const g = new THREE.Group()
  g.userData.name = `LB ${kind} ${w.toFixed(2)}×${h.toFixed(2)}`
  g.add(panelMesh(kind, w, h, front, thickness))
  countPanel(w, h)
  // 裏面：グラフィック指定がなければ無地の生地面を張る
  // （張らないと押し出し面の裏側に前面グラフィックが鏡像で出る）
  const b = back
    ? panelMesh(kind, w, h, back, 0.006)
    : plainPanelMesh(kind, w, h, 0.006)
  b.rotation.y = Math.PI
  b.position.z = -thickness / 2 - 0.004
  g.add(b)
  if (back) countPanel(w, h)
  if (feet) {
    for (const sx of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.3, w * 0.3), 0.035, 0.34), matFoot)
      f.position.set(sx * (w / 2 - 0.22), 0.017, 0)
      f.castShadow = true
      g.add(f)
    }
  }
  return g
}

/**
 * 曲面ライトボックス（フレームレス・カタログの曲線対応モジュール）
 * 凸面（outer）と凹面（inner）を別メッシュにする。凹面は裏側から見るため
 * U を反転させないと文字が鏡像になる。
 */
function curvedWall({ cx, cz, radius, startDeg, lenDeg, h, outer, inner = null, thickness = 0.06 }) {
  const g = new THREE.Group()
  g.userData.name = `曲面LB R${radius} ${lenDeg}°`
  g.userData.placed = true
  g.userData.arc = { cx, cz, radius, startDeg, lenDeg }   // 検証用
  const seg = Math.max(20, Math.round(lenDeg / 2.5))
  const s = THREE.MathUtils.degToRad(startDeg), l = THREE.MathUtils.degToRad(lenDeg)
  const arcLen = radius * l

  const shell = (r, tex, side, flipU) => {
    if (flipU) {
      tex.wrapS = THREE.RepeatWrapping
      tex.repeat.x = -1
      tex.offset.x = 1
    }
    const mat = lightboxMaterial(tex)
    mat.side = side
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg, 1, true, s, l), mat)
    m.position.y = h / 2
    m.castShadow = true
    m.receiveShadow = true
    countPanel(arcLen, h)
    g.add(m)
  }
  shell(radius, outer, THREE.FrontSide, false)
  if (inner) shell(radius - thickness, inner, THREE.BackSide, true)

  // 上下の見切り（フレームレスでも小口は見えるため薄く入れる）
  for (const y of [0.02, h - 0.02]) {
    const trim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, 0.04, seg, 1, true, s, l), matTrim
    )
    trim.position.y = y
    g.add(trim)
  }
  g.position.set(cx, 0, cz)
  return g
}

/** 門型ゲート（柱2本＋上部梁）*/
function gateArch({ span, h = HMAX, colW = 0.45, beamH = 0.55, texCol, texBeam }) {
  const g = new THREE.Group()
  g.userData.name = `ゲート span${span}`
  const colH = h - beamH
  for (const sx of [-1, 1]) {
    // 柱は壁端部と連結する想定のためベースプレートなし
    const c = lightbox({ w: colW, h: colH, front: texCol, back: texCol, feet: false })
    c.position.x = sx * (span + colW) / 2
    g.add(c)
  }
  const beam = lightbox({ w: span + colW * 2, h: beamH, front: texBeam, back: texBeam, feet: false })
  beam.position.y = colH
  g.add(beam)
  return g
}

/** 4面シンボルタワー */
function tower({ w = 1.0, h = HMAX, faces }) {
  const g = new THREE.Group()
  g.userData.name = 'シンボルタワー'
  for (let i = 0; i < 4; i++) {
    const p = lightbox({ w, h, front: faces[i % faces.length], feet: false, thickness: 0.07 })
    p.rotation.y = i * Math.PI / 2
    p.position.set(Math.sin(i * Math.PI / 2) * w / 2, 0, Math.cos(i * Math.PI / 2) * w / 2)
    g.add(p)
  }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.06, w + 0.08), matFrame)
  cap.position.y = h - 0.03
  cap.castShadow = true
  g.add(cap)
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.04, w + 0.3), matFoot)
  base.position.y = 0.02
  g.add(base)
  return g
}

// ---------------------------------------------------------------- ラベル / 床
function makeLabel(text, sub = '', h = 0.24) {
  const { texture, aspect } = texLabel(text, sub)
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture, transparent: true, depthWrite: false
  }))
  spr.scale.set(h * aspect, h, 1)
  return spr
}

function zoneFloor({ x, z, w, d, color = COL.teal, opacity = 0.1 }) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
  )
  m.rotation.x = -Math.PI / 2
  m.position.set(x, 0.014, z)
  return m
}

function boothCarpet() {
  const g = new THREE.Group()
  const c = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD), matCarpet)
  c.rotation.x = -Math.PI / 2
  c.position.y = 0.008
  c.receiveShadow = true
  g.add(c)
  // 見切り（小間境界）
  const edge = new THREE.Mesh(
    new THREE.PlaneGeometry(BW + 0.12, BD + 0.12),
    new THREE.MeshStandardMaterial({ color: 0x101519, roughness: 0.9 })
  )
  edge.rotation.x = -Math.PI / 2
  edge.position.y = 0.004
  g.add(edge)
  return g
}

// ---------------------------------------------------------------- 小間グリッド / 寸法
function komaGrid() {
  const g = new THREE.Group()
  const pts = []
  for (let i = 0; i <= 4; i++) { const x = -HX + i * KOMA; pts.push(x, 0.02, -HZ, x, 0.02, HZ) }
  for (let j = 0; j <= 2; j++) { const z = -HZ + j * KOMA; pts.push(-HX, 0.02, z, HX, 0.02, z) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
  g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
    color: COL.teal, transparent: true, opacity: 0.35
  })))
  // 小間番号
  let n = 1
  for (let j = 1; j >= 0; j--) {
    for (let i = 0; i < 4; i++) {
      const l = makeLabel(`${n++}`, '', 0.3)
      l.position.set(-HX + KOMA * (i + 0.5), 0.16, -HZ + KOMA * (j + 0.5))
      g.add(l)
    }
  }
  return g
}

function dimensions() {
  const g = new THREE.Group()
  const mat = new THREE.LineBasicMaterial({ color: COL.accent ?? 0xffd24a, transparent: true, opacity: 0.85 })
  const line = (a, b) => {
    const geo = new THREE.BufferGeometry().setFromPoints([a, b])
    g.add(new THREE.Line(geo, mat))
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  // 間口
  const z1 = HZ + 1.0
  line(V(-HX, 0.03, z1), V(HX, 0.03, z1))
  line(V(-HX, 0.03, z1 - 0.25), V(-HX, 0.03, z1 + 0.25))
  line(V(HX, 0.03, z1 - 0.25), V(HX, 0.03, z1 + 0.25))
  const lw = makeLabel('11,880 mm', '主通路に面する長辺 4小間', 0.34)
  lw.position.set(0, 0.42, z1 + 0.3)
  g.add(lw)
  // 奥行
  const x1 = HX + 1.0
  line(V(x1, 0.03, -HZ), V(x1, 0.03, HZ))
  line(V(x1 - 0.25, 0.03, -HZ), V(x1 + 0.25, 0.03, -HZ))
  line(V(x1 - 0.25, 0.03, HZ), V(x1 + 0.25, 0.03, HZ))
  const ld = makeLabel('5,940 mm', '奥行 2小間', 0.34)
  ld.position.set(x1 + 0.35, 0.42, 0)
  g.add(ld)
  // 隣接小間の境界（この面だけ壁が立てられる）
  const ln = makeLabel('隣接小間 2E06 / 2C06', '通路なし＝壁面として使える', 0.3)
  ln.position.set(0, 0.42, -HZ - 0.55)
  g.add(ln)
  // 高さ
  line(V(-HX - 0.5, 0, -HZ), V(-HX - 0.5, HMAX, -HZ))
  line(V(-HX - 0.75, HMAX, -HZ), V(-HX - 0.25, HMAX, -HZ))
  const lh = makeLabel('H2,700 mm', '造作上限', 0.3)
  lh.position.set(-HX - 0.9, HMAX + 0.25, -HZ)
  g.add(lh)
  // 1小間
  const lk = makeLabel('2,970', '1小間', 0.26)
  lk.position.set(-HX + KOMA * 0.5, 0.5, HZ - 0.2)
  g.add(lk)
  return g
}

// ---------------------------------------------------------------- 配置ヘルパ
let gBooth, gLabels, gPeople, gFeed

const _box = new THREE.Box3()

/**
 * 小間の内側へ収める。機材の実形状（ローラーや排出トレイ等）は
 * 公称寸法より外に出るため、実バウンディングで境界内に寄せ直す。
 */
function clampIntoBooth(obj, margin = 0.03) {
  obj.updateMatrixWorld(true)
  _box.setFromObject(obj)
  let dx = 0, dz = 0
  if (_box.max.x > HX - margin) dx -= _box.max.x - (HX - margin)
  if (_box.min.x + dx < -HX + margin) dx += (-HX + margin) - (_box.min.x + dx)
  if (_box.max.z > HZ - margin) dz -= _box.max.z - (HZ - margin)
  if (_box.min.z + dz < -HZ + margin) dz += (-HZ + margin) - (_box.min.z + dz)
  obj.position.x += dx
  obj.position.z += dz
  return { dx, dz }
}

function put(obj, x, z, rotDeg = 0, y = 0, name = '') {
  obj.position.set(x, y, z)
  obj.rotation.y = THREE.MathUtils.degToRad(rotDeg)
  obj.userData.placed = true      // 干渉・はみ出し検証の対象
  if (name) obj.userData.name = name
  gBooth.add(obj)
  clampIntoBooth(obj)
  return obj
}

/**
 * 機材＋ラベル。
 * spec.feed が立っている機（BM1800 / SP1200）は、前後に段ボール1,100×1,000が
 * 抜けるクリアランス帯を登録し、床にゾーン表示を出す。
 * put() のクランプ後の実位置で登録するので、寄せられた場合もズレない。
 */
function machine(id, x, z, rotDeg = 0, y = 0) {
  const spec = PRODUCTS.find(p => p.id === id)
  const m = buildMachine(spec)
  m.userData.spec = spec          // 実メッシュが公称寸法に収まっているかの検証用
  put(m, x, z, rotDeg, y, spec.name)
  stats.machines++
  const s = spec.size
  const l = makeLabel(spec.name, `${(s.w * 1000).toFixed(0)}×${(s.d * 1000).toFixed(0)}×${(s.h * 1000).toFixed(0)}`, 0.26)
  l.position.set(m.position.x, y + s.h + 0.33, m.position.z)
  gLabels.add(l)
  if (spec.feed) registerFeed(m, spec)
  return m
}

/** 段ボールの搬入出クリアランス（機械の前後） */
let feedZones = []

function registerFeed(m, spec) {
  const yaw = m.rotation.y
  const s = spec.size
  for (const sign of [1, -1]) {
    const off = s.d / 2 + CLEAR / 2
    const cx = m.position.x + Math.sin(yaw) * off * sign
    const cz = m.position.z + Math.cos(yaw) * off * sign
    feedZones.push({
      owner: spec.name, side: sign > 0 ? '前（主通路側）' : '後（段取り側）',
      cx, cz, hw: s.w / 2, hd: CLEAR / 2, yaw
    })
    const f = zoneFloor({ x: cx, z: cz, w: s.w, d: CLEAR, color: 0xffd24a, opacity: 0.16 })
    f.rotation.z = -yaw            // rotation.x=-90 済みのため、面内回転は z 軸
    gFeed.add(f)
  }
  // 実寸1,100×1,000の板を1枚、後ろ側のクリアランスに置いてスケールを示す
  const zb = feedZones[feedZones.length - 1]
  const b = buildBoardFlat({ w: BOARD.w, d: BOARD.d })
  b.position.set(zb.cx, 0.02, zb.cz)
  b.rotation.y = yaw
  gFeed.add(b)
}

function counter(x, z, rotDeg = 0, text = 'OCEAN TECHNOLOGY', w = 1.0) {
  const c = buildCounter({ w, d: 0.5, h: 1.0, texture: texCounter({ wm: w, hm: 1.0, text }) })
  put(c, x, z, rotDeg, 0, 'カウンター')
  stats.counters++
  countPanel(w, 1.0)
  return c
}

function meeting(x, z, rotDeg = 0) {
  put(buildMeetingSet(), x, z, rotDeg + 90, 0, '商談セット')
  stats.seats += 2
  const l = makeLabel('商談スペース', '', 0.24)
  l.position.set(x, 1.35, z)
  gLabels.add(l)
}

function storage(x, z, rotDeg = 0, w = 2.0, d = 1.5) {
  put(buildStorage({ w, d, h: 2.4 }), x, z, rotDeg, 0, '倉庫')
  const l = makeLabel('倉庫 / ストック', '', 0.22)
  l.position.set(x, 2.6, z)
  gLabels.add(l)
}

function stool(x, z, y = 0) {
  put(buildStool(), x, z, 0, y, 'スツール')
  stats.seats++
}

function person(x, z, rotDeg = 0, pose = 'stand', y = 0) {
  const p = buildPerson({ pose })
  p.position.set(x, y, z)
  p.rotation.y = THREE.MathUtils.degToRad(rotDeg)
  gPeople.add(p)
  stats.people++
}

function zoneLabel(text, sub, x, z, y = 0.5) {
  const l = makeLabel(text, sub, 0.3)
  l.position.set(x, y, z)
  gLabels.add(l)
}

/** グラフィックのプリセット */
const T = {
  kv: (w, h, title = TAGLINE, sub = 'OCEAN TECHNOLOGY', tag = 'TOKYO PACK') =>
    texBrandKV({ wm: w, hm: h, title, sub, tag }),
  kanji: (w, h, char = '包', copy = 'Light & Package', sub = TAGLINE) =>
    texKanji({ wm: w, hm: h, char, copy, sub }),
  sign: (w, h, id) => {
    const p = PRODUCTS.find(x => x.id === id)
    return texProductSign({ wm: w, hm: h, name: p.name, copy: p.copy })
  },
  abs: (w, h, v) => texAbstract({ wm: w, hm: h, variant: v }),
  totem: (w, h, l1, l2) => texTowerFace({ wm: w, hm: h, line1: l1, line2: l2 })
}

// ---------------------------------------------------------------- 案A：光の回廊
// ================================================================
// 共通パーツ
// ================================================================
// 隣接小間（-Z）側の壁。ここは通路がないので、唯一まとまった壁面が取れる。
// feet:false で足を出さず、奥行を 90mm 程度に抑えて段取り通路を稼ぐ。
// パネルの実バウンディングは中心から後ろ52mm・前45mm。put() のクランプ余白30mmを
// 差し引くと、これ以上下げるとクランプで前へ押し戻される限界がこの値になる。
const WALL_Z = -2.888
const WALL_H = 2.5
// 壁の手前面。ここから CLEAR ぶんが段取り通路になる
const REAR_FACE = WALL_Z + 0.045
const MACH_BACK = REAR_FACE + CLEAR      // 機材の背面をここに揃える

/** 機材の背面を段取り通路の端に揃えたときの中心Z */
const backAligned = id => MACH_BACK + PRODUCTS.find(p => p.id === id).size.d / 2

function backWall(segs, faces) {
  segs.forEach((s, i) => {
    put(lightbox({
      w: s.w, h: s.h ?? WALL_H, kind: s.kind ?? 'square',
      front: faces[i](s.w, s.h ?? WALL_H), feet: false
    }), s.x, WALL_Z)
  })
}

/** 段取り通路そのものの床表示＋段ボールのストック */
function rearAisle(x0, x1, stacksAt = []) {
  const cz = (REAR_FACE + MACH_BACK) / 2
  gBooth.add(zoneFloor({ x: (x0 + x1) / 2, z: cz, w: x1 - x0, d: CLEAR, color: COL.teal, opacity: 0.10 }))
  zoneLabel('段取り通路', `1,200 ｜ 段ボール1,100×1,000が通る`, (x0 + x1) / 2, cz, 0.42)
  stacksAt.forEach(x => {
    const s = buildBoardStack({ w: BOARD.w, h: 0.95, n: 16 })
    put(s, x, REAR_FACE + 0.12, 0, 0, '段ボールストック')
  })
}

// ================================================================
// 案A：加工ライン
// ================================================================
// 隣接側に通しの壁 → その前に1,200の段取り通路 → 機材3台を主通路に正対で一列。
// BM1800 と SP1200 は前後に1,200のクリアランスを確保し、1,100×1,000の段ボールが抜ける。
function planA() {
  gBooth.add(boothCarpet())

  const FANX = -1.14, FANZ = 1.40     // 立式FAN（羽根φ3.0m）の支柱位置
  const WEST = -4.44                  // ここから -X 側は受付・商談・倉庫のゾーン

  // 隣接側の通し壁（x -5.90 〜 5.90、11.80m）
  backWall([
    { x: -5.06, w: 1.68 }, { x: -3.38, w: 1.68 }, { x: -1.69, w: 1.68 },
    { x: -0.01, w: 1.68 }, { x: 1.68, w: 1.68 }, { x: 3.37, w: 1.68 },
    { x: 5.05, w: 1.68, kind: 'pentagon', h: 2.7 }
  ], [
    (w, h) => T.kanji(w, h),
    (w, h) => T.kv(w, h, TAGLINE, 'OCEAN TECHNOLOGY', 'TOKYO PACK'),
    (w, h) => T.sign(w, h, 'bm1800'),
    (w, h) => T.abs(w, h, 1),
    (w, h) => T.sign(w, h, 'sg1311'),
    (w, h) => T.sign(w, h, 'ijsp'),
    (w, h) => T.totem(w, h, '包', 'PACKAGE')
  ])

  // 段取り通路（壁の前 1,200）。西端は通路へ抜けており、行き止まりにしない
  rearAisle(-5.94, 5.94, [2.60])

  // 機材3台：主通路（+Z）に正対、背面を段取り通路の端に揃える
  machine('bm1800', -3.19, backAligned('bm1800'))
  machine('sg1311', 0.79, backAligned('sg1311'))
  machine('ijsp', 4.51, backAligned('ijsp'))

  // 立式FAN：BM1800とSG1311の隙間（1,600）に支柱を立て、羽根は機材の上を覆う
  machine('fanv', FANX, FANZ)
  zoneLabel('羽根φ3.0m', '羽根下2,260｜機材の上を覆う', FANX, FANZ, 1.75)

  // SG1311とSP1200の間は 1,400 空けて、主通路と段取り通路をつなぐ
  gBooth.add(zoneFloor({ x: 2.62, z: -0.60, w: 1.40, d: 3.6, color: 0xffd24a, opacity: 0.10 }))
  zoneLabel('段取り動線', '1,400', 2.62, 1.35, 0.42)

  // 西端ゾーン（受付・商談・倉庫）。段取り通路（z -2.84〜-1.64）は空けたまま
  counter(-5.19, 2.65, 0, 'OCEAN TECHNOLOGY', 1.40)
  meeting(-5.00, 1.30, 90)
  storage(-5.24, -0.60, 0, 1.40, 1.10)
  zoneLabel('受付', 'RECEPTION', -5.19, 2.65, 1.35)

  gBooth.add(zoneFloor({ x: 0.6, z: 2.35, w: 10.5, d: 1.2, color: COL.teal, opacity: 0.10 }))
  zoneLabel('見学ライン', '主通路から3台が一望', 0.6, 2.62, 0.42)

  // 人物
  person(-3.19, 2.55, 180, 'stand'); person(-2.10, 2.70, 195, 'walk')
  person(0.79, 2.60, 175, 'stand'); person(2.62, 2.75, 200, 'walk')
  person(4.51, 2.55, 180, 'stand'); person(5.40, 2.70, 165, 'walk')
  person(-3.19, -2.25, 0, 'stand'); person(2.60, -2.30, 10, 'stand')
  person(-5.35, 1.85, 100, 'sit'); person(-5.35, 0.75, 80, 'sit')
  person(-4.60, 2.55, 160, 'stand')
  stats.openings = 3
}

// ================================================================
// 案B：センターコート
// ================================================================
// 立式FANを中央前面に据えて広場をつくり、機材を左右の翼と中央背面に振り分ける。
// 受付を両短辺に置き、5m通路のどちら側から来ても正面から入れる求心型。
function planB() {
  gBooth.add(boothCarpet())

  const FANX = 0, FANZ = 1.30

  backWall([
    { x: -5.132, w: 1.536 }, { x: -3.596, w: 1.536 }, { x: -2.061, w: 1.536 },
    { x: -0.525, w: 1.536, kind: 'pentagon', h: 2.7 }, { x: 1.011, w: 1.536 },
    { x: 2.546, w: 1.536 }, { x: 4.082, w: 1.536 }
  ], [
    (w, h) => T.abs(w, h, 1),
    (w, h) => T.sign(w, h, 'bm1800'),
    (w, h) => T.kanji(w, h),
    (w, h) => T.kv(w, h, TAGLINE, 'OCEAN TECHNOLOGY', 'TOKYO PACK'),
    (w, h) => T.sign(w, h, 'sg1311'),
    (w, h) => T.sign(w, h, 'ijsp'),
    (w, h) => T.abs(w, h, 2)
  ])

  rearAisle(-4.85, 4.85, [-0.90, 1.10])

  // 中央背面：SG1311（羽根の真下・実演）／両翼：段ボールを通す2台
  machine('sg1311', 0, backAligned('sg1311'))
  machine('bm1800', -3.60, backAligned('bm1800'))
  machine('ijsp', 3.60, backAligned('ijsp'))

  machine('fanv', FANX, FANZ)
  gBooth.add(zoneFloor({ x: FANX, z: FANZ - 0.15, w: 3.0, d: 2.9, color: COL.teal, opacity: 0.12 }))
  zoneLabel('センターコート', '羽根φ3.0mの真下', FANX, FANZ, 1.75)

  // 受付は両短辺（西＝搬入口側／東＝出入口側）
  counter(-5.30, 2.35, 0, 'OCEAN TECHNOLOGY', 1.20)
  counter(5.30, 2.35, 0, 'OCEAN TECHNOLOGY', 1.20)

  meeting(-5.35, -0.70, 90)
  storage(5.40, -2.35, 0, 1.00, 1.10)

  // 両短辺のアイキャッチ
  for (const sx of [-1, 1]) {
    put(lightbox({
      w: 1.30, h: 2.4, kind: sx < 0 ? 'slantR' : 'slantL',
      front: T.kv(1.3, 2.4, '段ボールを、\n光らせる', 'OCEAN TECHNOLOGY', 'TOKYO PACK'),
      back: T.abs(1.3, 2.4, 1)
    }), sx * 5.74, 1.35, sx < 0 ? -90 : 90)
  }

  // 人物
  person(-0.75, 2.35, 175, 'stand'); person(0.85, 2.45, 190, 'stand')
  person(-3.60, 2.10, 180, 'stand'); person(-2.40, 2.55, 200, 'walk')
  person(3.60, 2.30, 180, 'stand'); person(2.45, 2.60, 165, 'walk')
  person(-3.60, -2.25, 0, 'stand'); person(1.10, -2.30, 10, 'stand')
  person(-5.35, 0.15, 100, 'sit'); person(-5.35, -1.55, 80, 'sit')
  person(5.30, 1.60, 175, 'stand')
  stats.openings = 3
}

// ================================================================
// 案C：ライン生産
// ================================================================
// 機材を90°振り、段ボールの流れをブースの長手（11,880）方向に取る。
// 西から東へ「素材 → BM1800 → SP1200 → SG1311」と一直線に流れ、
// 5m通路を歩く人にはその流れ全体が横から一望できる。
// 各機の前後クリアランスは、隣り合う機械どうしで共用する（現場と同じ考え方）。
function planC() {
  gBooth.add(boothCarpet())

  const CZ = 0.10                       // 機材列の中心Z
  const FANX = -4.44, FANZ = 0.10

  // 隣接側の通し壁（倉庫のぶんだけ西を空ける）
  backWall([
    { x: -3.571, w: 1.457 }, { x: -2.114, w: 1.457 }, { x: -0.657, w: 1.457 },
    { x: 0.800, w: 1.457 }, { x: 2.257, w: 1.457, kind: 'pentagon', h: 2.7 },
    { x: 3.714, w: 1.457 }, { x: 5.171, w: 1.457 }
  ], [
    (w, h) => T.abs(w, h, 1),
    (w, h) => T.sign(w, h, 'bm1800'),
    (w, h) => T.kanji(w, h),
    (w, h) => T.sign(w, h, 'ijsp'),
    (w, h) => T.kv(w, h, TAGLINE, 'OCEAN TECHNOLOGY', 'TOKYO PACK'),
    (w, h) => T.sign(w, h, 'sg1311'),
    (w, h) => T.abs(w, h, 2)
  ])

  // 機材を90°振って一直線に。前後クリアランスは隣どうしで共用される
  machine('bm1800', -1.72, CZ, 90)
  machine('ijsp', 1.425, CZ, 90)
  machine('sg1311', 4.76, CZ, 90)

  // 立式FANは列の起点（西端）。羽根の下が素材ステーションになる
  machine('fanv', FANX, FANZ)
  zoneLabel('素材ステーション', '羽根φ3.0mの下', FANX, FANZ + 0.9, 1.45)

  // 流れの床表示
  gBooth.add(zoneFloor({ x: 0.6, z: CZ, w: 11.0, d: 0.5, color: 0xffd24a, opacity: 0.10 }))
  zoneLabel('段ボールの流れ →', '1,100×1,000', -0.2, CZ - 1.6, 0.42)

  // 背面帯：倉庫・ストック・商談
  storage(-5.10, -2.30, 0, 1.50, 1.10)
  meeting(4.50, -2.15, 0)
  for (const x of [-0.20, 2.80]) {
    put(buildBoardStack({ w: BOARD.w, h: 0.95, n: 16 }), x, -2.55, 0, 0, '段ボールストック')
  }

  // 受付は主通路の中央
  counter(0, 2.40, 0, 'OCEAN TECHNOLOGY', 1.60)
  zoneLabel('受付', 'RECEPTION', 0, 2.40, 1.35)

  // 東端のアイキャッチ
  put(lightbox({
    w: 1.30, h: 2.4, kind: 'slantL',
    front: T.kv(1.3, 2.4, '段ボールを、\n光らせる', 'OCEAN TECHNOLOGY', 'TOKYO PACK'),
    back: T.abs(1.3, 2.4, 1)
  }), 5.74, 2.10, 90)

  // 人物
  person(-1.72, 2.10, 180, 'stand'); person(-0.60, 2.30, 195, 'walk')
  person(1.425, 2.05, 180, 'stand'); person(2.60, 2.35, 200, 'walk')
  person(4.30, 2.15, 175, 'stand'); person(-3.10, 2.25, 165, 'walk')
  person(-3.15, 0.10, 90, 'stand'); person(3.10, 0.10, -90, 'stand')
  person(-5.10, -1.35, 0, 'stand'); person(4.05, -2.15, 20, 'sit')
  person(4.95, -2.15, -20, 'sit')
  stats.openings = 3
}

// ---------------------------------------------------------------- プラン定義
const PLANS = [
  {
    id: 'A', key: 'PLAN A', name: '加工ライン',
    en: 'PROCESS LINE',
    desc: '隣接側の壁を背にして機材3台を主通路に正対で一列。壁の前1,200を段取り通路として通し、段ボールを機材の裏から入れて表へ出す。',
    points: [
      '壁が立てられるのは隣接小間（2E06/2C06）と接する長辺だけ。そこに10.4mの通しライトボックス壁を取る',
      '壁の前に1,200の段取り通路を通し、BM1800とSP1200の前後に1,100×1,000が抜けるクリアランスを確保',
      '5m通路を歩く人からは11.88mの長辺越しに3台が一望できる。壁で視界を切らない',
      '立式FANの支柱は機材の隙間に立て、羽根φ3.0mは機材の上を覆う（羽根下2,260）'
    ],
    walk: { pos: [5.60, 1.62, 3.90], target: [-5.90, 1.5, 1.10] },
    build: planA
  },
  {
    id: 'B', key: 'PLAN B', name: 'センターコート',
    en: 'CENTER COURT',
    desc: '立式FANを中央前面に据えて広場をつくり、段ボールを通す2台を左右の翼に振る求心型。受付を両短辺に置く。',
    points: [
      '羽根φ3.0mの真下を人だまりにする。中央背面のSG1311を実演台にして視線を集める',
      'BM1800とSP1200を左右の翼に離し、前後クリアランスを取り合わないようにした',
      '受付を東西どちらの短辺にも置く。5m通路のどちら側から来ても正面から入れる',
      '段取り通路は壁の前を東西に通し、中央でストックを持つ'
    ],
    walk: { pos: [0.0, 1.62, 6.60], target: [0, 1.55, -1.20] },
    build: planB
  },
  {
    id: 'C', key: 'PLAN C', name: 'ライン生産',
    en: 'LINE PRODUCTION',
    desc: '機材を90°振り、段ボールの流れを長手（11,880）方向に取る。西から東へ一直線に流し、その流れ全体を通路から横に見せる。',
    points: [
      '素材 → BM1800 → SP1200 → SG1311 と一直線。工場のラインをそのまま持ち込む見せ方',
      '前後クリアランスを隣り合う機械どうしで共用するため、11.88mの長手に4工程が収まる',
      '立式FANは列の起点に置き、羽根の下を素材ステーションにする',
      '主通路からは機械の側面と流れが同時に見える。受付は中央'
    ],
    walk: { pos: [-6.60, 1.62, 2.20], target: [6.20, 1.5, 0.60] },
    build: planC
  }
]

// ---------------------------------------------------------------- ビルド
let current = 0

function disposeGroup(g) {
  g.traverse(o => {
    if (o.geometry) o.geometry.dispose()
    const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : [])
    mats.forEach(m => {
      if (m.map && m.map.dispose) m.map.dispose()
      m.dispose()
    })
  })
}

function buildPlan(i) {
  current = i
  if (gBooth) { scene.remove(gBooth); disposeGroup(gBooth) }
  if (gLabels) { scene.remove(gLabels); disposeGroup(gLabels) }
  if (gPeople) { scene.remove(gPeople); disposeGroup(gPeople) }
  if (gFeed) { scene.remove(gFeed); disposeGroup(gFeed) }
  feedZones = []
  lightboxMats.length = 0
  glowLights.forEach(l => scene.remove(l))
  glowLights.length = 0
  resetStats()

  gBooth = new THREE.Group()
  gLabels = new THREE.Group()
  gPeople = new THREE.Group()
  gFeed = new THREE.Group()
  scene.add(gBooth, gLabels, gPeople, gFeed)

  PLANS[i].build()

  // ライトボックスからの光のこぼれ（代表点のみ）
  const spots = [[-3.5, 1.6, 0], [3.5, 1.6, 0], [0, 2.0, -1.4], [0, 1.8, 1.6], [-5.2, 1.6, 1.2], [5.2, 1.6, 1.2]]
  spots.forEach(([x, y, z]) => {
    const p = new THREE.PointLight(0xbfe9f7, 0.55, 7, 2)
    p.position.set(x, y, z)
    scene.add(p)
    glowLights.push(p)
  })

  applyToggles()
  renderUI()
}

// ---------------------------------------------------------------- 表示切替
const toggles = {
  hall: { label: '会場・隣接小間', on: true },
  hallLight: { label: '会場照明を点ける', on: true },
  lit: { label: 'ライトボックス点灯', on: true },
  grid: { label: '小間グリッド', on: false },
  dims: { label: '寸法表示', on: true },
  labels: { label: '機材ラベル', on: true },
  feed: { label: '段ボール搬入出クリアランス', on: true },
  people: { label: '人物（H1,700）', on: true }
}

const gGrid = komaGrid(); gGrid.visible = false
const gDims = dimensions()
scene.add(gGrid, gDims)

function applyToggles() {
  gHall.visible = toggles.hall.on
  gGrid.visible = toggles.grid.on
  gDims.visible = toggles.dims.on
  if (gLabels) gLabels.visible = toggles.labels.on
  if (gPeople) gPeople.visible = toggles.people.on
  if (gFeed) gFeed.visible = toggles.feed.on

  const lit = toggles.lit.on
  const bright = toggles.hallLight.on
  lightboxMats.forEach(m => { m.emissiveIntensity = lit ? 1.15 : 0.02 })
  // 会場を落としたときはライトボックスからの漏れ光を強めて実際の見え方に近づける
  glowLights.forEach(l => { l.intensity = lit ? (bright ? 0.55 : 1.05) : 0 })

  hemi.intensity = bright ? 0.8 : 0.12
  ambient.intensity = bright ? 0.22 : 0.05
  sun.intensity = bright ? 1.15 : 0.1
  fill.intensity = bright ? 0.32 : 0.05
  renderer.toneMappingExposure = bright ? 1.05 : 1.25
  scene.background.setHex(bright ? 0x070d11 : 0x03060a)
  scene.fog.color.setHex(bright ? 0x070d11 : 0x03060a)
}

// ---------------------------------------------------------------- 視点
// 背面（-Z）は隣接小間なので通路がない。代わりに両短辺の通路からの見えを用意する
const VIEWS = [
  { id: 'iso', label: '俯瞰', pos: [10.5, 9.6, 15.5], target: [0, 1.1, 0.2] },
  { id: 'plan', label: '平面', pos: [0, 18.0, 0.4], target: [0, 0, 0] },
  { id: 'front', label: '主通路', pos: [0, 3.6, 14.0], target: [0, 1.35, 0] },
  { id: 'east', label: '東側通路', pos: [12.2, 3.4, 4.2], target: [-1.0, 1.3, 0.2] },
  { id: 'west', label: '西側通路', pos: [-12.2, 3.4, 4.2], target: [1.0, 1.3, 0.2] },
  { id: 'walk', label: '歩行視点', pos: null, target: null }
]
let activeView = 'iso'

const tween = {
  active: false, start: 0, dur: 900,
  fromP: new THREE.Vector3(), toP: new THREE.Vector3(),
  fromT: new THREE.Vector3(), toT: new THREE.Vector3()
}

function flyTo(pos, target, dur = 900) {
  tween.fromP.copy(camera.position); tween.toP.set(...pos)
  tween.fromT.copy(ctrl.target); tween.toT.set(...target)
  tween.start = performance.now(); tween.dur = dur; tween.active = true
}

function setView(id) {
  activeView = id
  const v = VIEWS.find(x => x.id === id)
  if (id === 'walk') {
    const w = PLANS[current].walk
    flyTo(w.pos, w.target, 1200)
  } else {
    flyTo(v.pos, v.target)
  }
  renderUI()
}

// ---------------------------------------------------------------- カメラ操作（自作オービット）
const ctrl = {
  target: new THREE.Vector3(0, 1.1, 0),
  radius: 18, theta: 0.62, phi: 0.95,
  vTheta: 0, vPhi: 0
}
function syncFromCamera() {
  const off = camera.position.clone().sub(ctrl.target)
  ctrl.radius = off.length()
  ctrl.theta = Math.atan2(off.x, off.z)
  ctrl.phi = Math.acos(THREE.MathUtils.clamp(off.y / ctrl.radius, -1, 1))
}
function updateCamera() {
  ctrl.phi = THREE.MathUtils.clamp(ctrl.phi, 0.06, 1.545)
  ctrl.radius = THREE.MathUtils.clamp(ctrl.radius, 1.2, 60)
  ctrl.target.x = THREE.MathUtils.clamp(ctrl.target.x, -14, 14)
  ctrl.target.z = THREE.MathUtils.clamp(ctrl.target.z, -14, 14)
  ctrl.target.y = THREE.MathUtils.clamp(ctrl.target.y, 0, 4)
  const s = Math.sin(ctrl.phi)
  camera.position.set(
    ctrl.target.x + ctrl.radius * s * Math.sin(ctrl.theta),
    Math.max(0.25, ctrl.target.y + ctrl.radius * Math.cos(ctrl.phi)),
    ctrl.target.z + ctrl.radius * s * Math.cos(ctrl.theta)
  )
  camera.lookAt(ctrl.target)
}
syncFromCamera()

const dom = renderer.domElement
let drag = null
dom.addEventListener('contextmenu', e => e.preventDefault())
dom.addEventListener('pointerdown', e => {
  dom.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.button === 1 || e.shiftKey }
  tween.active = false
})
dom.addEventListener('pointermove', e => {
  if (!drag) return
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y
  drag.x = e.clientX; drag.y = e.clientY
  if (drag.pan) {
    const k = ctrl.radius * 0.0016
    const right = new THREE.Vector3(Math.cos(ctrl.theta), 0, -Math.sin(ctrl.theta))
    const fwd = new THREE.Vector3(Math.sin(ctrl.theta), 0, Math.cos(ctrl.theta))
    ctrl.target.addScaledVector(right, -dx * k).addScaledVector(fwd, -dy * k)
  } else {
    ctrl.theta -= dx * 0.005
    ctrl.phi -= dy * 0.005
  }
})
const endDrag = () => { drag = null }
dom.addEventListener('pointerup', endDrag)
dom.addEventListener('pointercancel', endDrag)
dom.addEventListener('wheel', e => {
  e.preventDefault()
  tween.active = false
  ctrl.radius *= Math.exp(THREE.MathUtils.clamp(e.deltaY, -120, 120) * 0.0012)
}, { passive: false })

// タッチ（2本指ピンチ／パン）
let pinch = null
dom.addEventListener('touchstart', e => {
  if (e.touches.length === 2) {
    const [a, b] = e.touches
    pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), cx: (a.clientX + b.clientX) / 2, cy: (a.clientY + b.clientY) / 2 }
    drag = null
  }
}, { passive: true })
dom.addEventListener('touchmove', e => {
  if (e.touches.length === 2 && pinch) {
    const [a, b] = e.touches
    const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    const cx = (a.clientX + b.clientX) / 2, cy = (a.clientY + b.clientY) / 2
    ctrl.radius *= pinch.d / Math.max(1, d)
    const k = ctrl.radius * 0.0016
    const right = new THREE.Vector3(Math.cos(ctrl.theta), 0, -Math.sin(ctrl.theta))
    const fwd = new THREE.Vector3(Math.sin(ctrl.theta), 0, Math.cos(ctrl.theta))
    ctrl.target.addScaledVector(right, -(cx - pinch.cx) * k).addScaledVector(fwd, -(cy - pinch.cy) * k)
    pinch = { d, cx, cy }
    tween.active = false
  }
}, { passive: true })
dom.addEventListener('touchend', () => { pinch = null }, { passive: true })

// ---------------------------------------------------------------- UI
const el = {
  planBtns: document.getElementById('planBtns'),
  planNote: document.getElementById('planNote'),
  planPoints: document.getElementById('planPoints'),
  statsBox: document.getElementById('stats'),
  viewBtns: document.getElementById('viewBtns'),
  toggles: document.getElementById('toggles'),
  specRows: document.getElementById('specRows'),
  panel: document.getElementById('panel'),
  panelBtn: document.getElementById('toggle-panel'),
  loading: document.getElementById('loading')
}

// プラン選択
PLANS.forEach((p, i) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'plan-btn'
  b.innerHTML = `<div class="k">${p.key} · ${p.en}</div><div class="t">${p.name}</div>`
  b.addEventListener('click', () => {
    buildPlan(i)
    if (activeView === 'walk') setView('walk')
  })
  el.planBtns.appendChild(b)
})

// 視点ボタン
VIEWS.forEach(v => {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'mini'
  b.textContent = v.label
  b.dataset.view = v.id
  b.addEventListener('click', () => setView(v.id))
  el.viewBtns.appendChild(b)
})

// トグル
Object.entries(toggles).forEach(([k, t]) => {
  const row = document.createElement('div')
  row.className = 'tg' + (t.on ? ' on' : '')
  row.innerHTML = `<span>${t.label}</span><i class="sw"></i>`
  row.addEventListener('click', () => {
    t.on = !t.on
    row.classList.toggle('on', t.on)
    applyToggles()
  })
  el.toggles.appendChild(row)
})

// 機材スペック
PRODUCTS.forEach(p => {
  const tr = document.createElement('tr')
  const s = p.size
  const dim = `${(s.w * 1000).toFixed(0)}×${(s.d * 1000).toFixed(0)}×${(s.h * 1000).toFixed(0)}`
  const wt = p.weight ? `${p.weight.toLocaleString()}kg` : (p.provisional ? '仮値' : '—')
  tr.title = p.src || ''
  tr.innerHTML = `<td class="n">${p.name}</td><td class="s">${dim}</td><td class="s">${wt}</td>`
  el.specRows.appendChild(tr)
})

el.panelBtn.addEventListener('click', () => {
  const closed = el.panel.classList.toggle('closed')
  el.panelBtn.textContent = closed ? 'パネル ▲' : 'パネル ▼'
})

function renderUI() {
  const p = PLANS[current]
  ;[...el.planBtns.children].forEach((b, i) => b.classList.toggle('on', i === current))
  el.planNote.textContent = p.desc
  el.planPoints.innerHTML = p.points.map(t => `<li>${t}</li>`).join('')
  ;[...el.viewBtns.children].forEach(b => b.classList.toggle('on', b.dataset.view === activeView))

  const rows = [
    ['ライトボックス', `${stats.panels}<small>面</small>`],
    ['グラフィック面積', `${stats.area.toFixed(1)}<small>m²</small>`],
    ['設置機材', `${stats.machines}<small>台</small>`],
    ['カウンター', `${stats.counters}<small>台</small>`],
    ['着席／スツール', `${stats.seats}<small>席</small>`],
    ['通路への開口', `${stats.openings}<small>か所</small>`]
  ]
  el.statsBox.innerHTML = rows.map(([l, v]) =>
    `<div class="stat"><div class="l">${l}</div><div class="v">${v}</div></div>`).join('')
}

// ---------------------------------------------------------------- 検証（はみ出し・干渉）
/**
 * 配置済みオブジェクトの「小間からのはみ出し」「造作上限超え」「相互干渉」を検証する。
 *
 * 判定ボリュームの作り方は3通り:
 *   - 通常のオブジェクト  … 実メッシュから測ったローカルバウンディング → 回転矩形（OBB）1個
 *   - userData.hulls 持ち … 高さ帯を分けた複数ボリューム（立式FANの「ベース」と「羽根の回転範囲」）
 *   - userData.arc 持ち   … 曲面ウォールの円弧を等分して小矩形の列に置き換える
 *
 * 高さ帯（y0〜y1）が重ならない組み合わせは干渉としない。
 * これは「羽根の下（2.26m以下）は機材やカウンターを潜り込ませてよい」という
 * 実際の設計条件をそのまま判定に持たせるため。
 */
const _auditInv = new THREE.Matrix4()
const _auditMat = new THREE.Matrix4()
const _auditVec = new THREE.Vector3()

function localBounds(obj) {
  obj.updateMatrixWorld(true)
  _auditInv.copy(obj.matrixWorld).invert()
  const box = new THREE.Box3()
  obj.traverse(o => {
    if (!o.isMesh || !o.geometry) return
    const g = o.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    const bb = g.boundingBox
    _auditMat.multiplyMatrices(_auditInv, o.matrixWorld)
    for (let i = 0; i < 8; i++) {
      _auditVec.set(
        i & 1 ? bb.max.x : bb.min.x,
        i & 2 ? bb.max.y : bb.min.y,
        i & 4 ? bb.max.z : bb.min.z
      )
      box.expandByPoint(_auditVec.applyMatrix4(_auditMat))
    }
  })
  return box
}

/** オブジェクト1個 → 判定ボリューム配列（ワールド座標） */
function hullsOf(obj) {
  const yaw = obj.rotation.y
  const px = obj.position.x, py = obj.position.y, pz = obj.position.z
  const name = obj.userData.name || obj.userData.label || '(無名)'
  const box = localBounds(obj)
  if (!isFinite(box.min.x)) return []
  const toWorld = (lx, lz) => [
    px + lx * Math.cos(yaw) + lz * Math.sin(yaw),
    pz - lx * Math.sin(yaw) + lz * Math.cos(yaw)
  ]

  if (obj.userData.arc) {
    const a = obj.userData.arc
    const n = Math.max(8, Math.round(a.lenDeg / 6))
    const half = THREE.MathUtils.degToRad(a.lenDeg / n / 2)
    const out = []
    for (let i = 0; i < n; i++) {
      const rad = THREE.MathUtils.degToRad(a.startDeg + (a.lenDeg * (i + 0.5)) / n)
      out.push({
        owner: name, label: `弧${i + 1}/${n}`,
        cx: a.cx + Math.sin(rad) * a.radius,
        cz: a.cz + Math.cos(rad) * a.radius,
        hw: a.radius * Math.tan(half) + 0.005, hd: 0.05,
        y0: py + box.min.y, y1: py + box.max.y, yaw: rad, round: false
      })
    }
    return out
  }

  if (obj.userData.hulls) {
    return obj.userData.hulls.map(h => {
      const [cx, cz] = toWorld(0, 0)
      return {
        owner: name, label: h.label, cx, cz,
        hw: h.w / 2, hd: h.d / 2,
        y0: py + h.y0, y1: py + h.y1,
        yaw, round: !!h.round
      }
    })
  }

  const [cx, cz] = toWorld((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2)
  return [{
    owner: name, label: '', cx, cz,
    hw: (box.max.x - box.min.x) / 2, hd: (box.max.z - box.min.z) / 2,
    y0: py + box.min.y, y1: py + box.max.y, yaw, round: false
  }]
}

const corners = h => {
  const c = Math.cos(h.yaw), s = Math.sin(h.yaw)
  return [[-h.hw, -h.hd], [h.hw, -h.hd], [h.hw, h.hd], [-h.hw, h.hd]]
    .map(([x, z]) => [h.cx + x * c + z * s, h.cz - x * s + z * c])
}

/** 矩形×矩形（分離軸法）／円×矩形／円×円。返り値は重なり量[m]（0以下＝干渉なし） */
function overlap2D(a, b) {
  if (a.round && b.round) {
    const d = Math.hypot(a.cx - b.cx, a.cz - b.cz)
    return a.hw + b.hw - d
  }
  if (a.round || b.round) {
    const c = a.round ? a : b, r = a.round ? b : a
    const dx = c.cx - r.cx, dz = c.cz - r.cz
    const co = Math.cos(r.yaw), si = Math.sin(r.yaw)
    const lx = dx * co - dz * si, lz = dx * si + dz * co
    const qx = Math.max(-r.hw, Math.min(r.hw, lx)), qz = Math.max(-r.hd, Math.min(r.hd, lz))
    return c.hw - Math.hypot(lx - qx, lz - qz)
  }
  const ca = corners(a), cb = corners(b)
  let min = Infinity
  for (const h of [a, b]) {
    const co = Math.cos(h.yaw), si = Math.sin(h.yaw)
    for (const [ax, az] of [[co, -si], [si, co]]) {
      const pa = ca.map(([x, z]) => x * ax + z * az)
      const pb = cb.map(([x, z]) => x * ax + z * az)
      const d = Math.min(Math.max(...pa) - Math.min(...pb), Math.max(...pb) - Math.min(...pa))
      if (d < min) min = d
    }
  }
  return min
}

const yOverlap = (a, b) => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)

/** 小間外へのはみ出し量[m]（0以下＝収まっている） */
function outOfBooth(h) {
  const xs = [], zs = []
  if (h.round) { xs.push(h.cx - h.hw, h.cx + h.hw); zs.push(h.cz - h.hw, h.cz + h.hw) }
  else corners(h).forEach(([x, z]) => { xs.push(x); zs.push(z) })
  return Math.max(
    Math.max(...xs) - HX, -HX - Math.min(...xs),
    Math.max(...zs) - HZ, -HZ - Math.min(...zs)
  )
}

const TOL = 0.005   // 5mm。モデリング上の接触は干渉としない

/** 現在のプランを検証。{ over, tall, hits } を返す */
function audit() {
  const objs = gBooth.children.filter(o => o.userData.placed)
  const hulls = objs.flatMap(hullsOf)
  const r = { plan: PLANS[current].id, objects: objs.length, over: [], tall: [], fit: [], hits: [], feed: [] }

  // 段ボール1,100×1,000の搬入出クリアランス（BM1800 / SP1200 の前後）。
  // 小間の外にはみ出していないか、床〜1.6mに何か placed されていないかを見る。
  // 立式FANの羽根（下端2,260）はこの高さ帯に入らないので邪魔とみなさない。
  feedZones.forEach(z => {
    const zone = { ...z, y0: 0, y1: 1.6, round: false }
    const outMm = Math.round(outOfBooth(zone) * 1000)
    if (outMm > TOL * 1000) r.feed.push({ name: z.owner, side: z.side, why: '小間外へはみ出し', mm: outMm })
    hulls.forEach(h => {
      if (h.owner === z.owner) return
      if (yOverlap(h, zone) <= TOL) return
      const d = overlap2D(zone, h)
      if (d > TOL) r.feed.push({ name: z.owner, side: z.side, why: `${h.owner}が塞ぐ`, mm: Math.round(d * 1000) })
    })
  })

  // 実メッシュが電力仕様書の公称寸法に収まっているか（飾りのはみ出し検出）
  objs.filter(o => o.userData.spec).forEach(o => {
    const s = o.userData.spec.size
    const b = localBounds(o)
    const got = { w: b.max.x - b.min.x, d: b.max.z - b.min.z, h: b.max.y }
    const bad = ['w', 'd', 'h'].filter(k => got[k] > s[k] + TOL)
      .map(k => `${k}+${Math.round((got[k] - s[k]) * 1000)}mm`)
    if (bad.length) r.fit.push({ name: o.userData.spec.name, over: bad.join(' ') })
  })

  hulls.forEach(h => {
    const d = outOfBooth(h)
    if (d > TOL) r.over.push({ name: h.owner, part: h.label, mm: Math.round(d * 1000) })
    if (h.y1 > HMAX + TOL) r.tall.push({ name: h.owner, part: h.label, mm: Math.round(h.y1 * 1000) })
  })

  for (let i = 0; i < hulls.length; i++) {
    for (let j = i + 1; j < hulls.length; j++) {
      const a = hulls[i], b = hulls[j]
      if (a.owner === b.owner) continue
      if (yOverlap(a, b) <= TOL) continue
      const d = overlap2D(a, b)
      if (d > TOL) {
        r.hits.push({
          a: a.owner + (a.label ? `/${a.label}` : ''),
          b: b.owner + (b.label ? `/${b.label}` : ''),
          mm: Math.round(d * 1000)
        })
      }
    }
  }
  r.ok = !r.over.length && !r.tall.length && !r.fit.length && !r.hits.length && !r.feed.length
  return r
}

/** 3案まとめて検証（現在のプランに戻す） */
function auditAll() {
  const keep = current
  const out = PLANS.map((_, i) => { buildPlan(i); return audit() })
  buildPlan(keep)
  return out
}

// ---------------------------------------------------------------- ループ
const PANEL_W = 322
function resize() {
  const w = innerWidth, h = innerHeight
  camera.aspect = w / h
  // 左パネル分だけ描画の中心を右へずらす（ブースが隠れないように）
  const shift = w > 820 ? PANEL_W / 2 : 0
  camera.setViewOffset(w, h, -shift, 0, w, h)
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}
addEventListener('resize', resize)
resize()

const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

function loop(now) {
  if (tween.active) {
    // 経過時間ベース（低フレームレート環境でも所要時間どおりに着地する）
    const p = Math.min(1, (now - tween.start) / tween.dur)
    const k = easeInOut(p)
    camera.position.lerpVectors(tween.fromP, tween.toP, k)
    ctrl.target.lerpVectors(tween.fromT, tween.toT, k)
    camera.lookAt(ctrl.target)
    if (p >= 1) { tween.active = false; syncFromCamera() }
  } else {
    updateCamera()
  }
  renderer.render(scene, camera)
  requestAnimationFrame(loop)
}

buildPlan(0)
requestAnimationFrame(loop)

// 検証用フック（スクリーンショット自動化などから参照）
window.__booth = {
  THREE, camera, ctrl, tween, setView, buildPlan, PLANS, renderer, scene,
  /** 任意のタイミングで1枚描いてPNGのdataURLを返す（スクリーンショット自動化用） */
  shot() { renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png') },
  get root() { return gBooth }, get stats() { return stats },
  bounds: { HX, HZ, HMAX },
  audit, auditAll
}
requestAnimationFrame(() => el.loading.classList.add('hide'))
