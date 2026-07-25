/**
 * TOKYO PACK 出展ブース 3Dプラン
 * オーシャンテクノロジー株式会社 / 8小間（2×4）= W11,880 × D5,940 × H2,700
 *
 * ライトボックス（LED内蔵・角型／多角形／曲面）でブースを構成した3案を切り替えて確認できる。
 * 機材寸法は props.js の PRODUCTS、グラフィックは textures.js で一元管理。
 */
import * as THREE from '../vendor/three.module.min.js'
import {
  texBrandKV, texKanji, texProductSign, texAbstract, texCounter, texTowerFace, texLabel
} from './textures.js'
import {
  PRODUCTS, buildMachine, buildCounter, buildStorage, buildStage,
  buildMeetingSet, buildStool, buildPerson
} from './props.js'

// ---------------------------------------------------------------- 定数
const KOMA = 2.97                 // 1小間
const BW = KOMA * 4               // 間口 11.88m
const BD = KOMA * 2               // 奥行 5.94m
const HMAX = 2.7                  // 造作高さ上限
const HX = BW / 2, HZ = BD / 2    // 境界（±）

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
camera.position.set(9.5, 8.5, 13)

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
  aisle(40, 3.6, 0, HZ + 1.8)
  aisle(40, 2.6, 0, -HZ - 1.3)
  aisle(2.6, 20, HX + 1.3, 0)
  aisle(2.6, 20, -HX - 1.3, 0)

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
  // 主通路（+Z）側は視界を確保するため空け、左右と背面のみ隣接小間を置く
  block(8.9, 5.9, 2.7, -HX - 2.6 - 4.45, 0)
  block(8.9, 5.9, 2.7, HX + 2.6 + 4.45, 0)
  block(8.9, 5.9, 2.7, -3.0, -HZ - 1.3 - 2.95)
  block(5.9, 5.9, 2.7, 4.5, -HZ - 1.3 - 2.95)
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
  const lw = makeLabel('11,880 mm', '間口 4小間', 0.34)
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
let gBooth, gLabels, gPeople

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

/** 機材＋ラベル */
function machine(id, x, z, rotDeg = 0, y = 0) {
  const spec = PRODUCTS.find(p => p.id === id)
  const m = buildMachine(spec)
  m.userData.spec = spec          // 実メッシュが公称寸法に収まっているかの検証用
  put(m, x, z, rotDeg, y, spec.name)
  stats.machines++
  const s = spec.size
  const l = makeLabel(spec.name, `${(s.w * 1000).toFixed(0)}×${(s.d * 1000).toFixed(0)}×${(s.h * 1000).toFixed(0)}`, 0.26)
  l.position.set(x, y + s.h + 0.33, z)
  gLabels.add(l)
  return m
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
// 実寸を入れた結果、機材3台（奥行1.74〜2.15m）だけで主通路側を使い切る。
// そこで回廊は背面寄りへ寄せ、右1小間分を立式FAN（羽根φ3.0m）専用の
// 「AIRプラザ」として抜き、回廊の出口をそこへ繋げる構成にした。
function planA() {
  gBooth.add(boothCarpet())

  const WH = 2.5                      // 壁パネル高さ
  const ZF = 0.30, ZB = -1.85         // 回廊の前列壁／後列壁
  const FANX = 4.40, FANZ = 0.15      // 立式FAN（羽根φ3.0m）の中心
  // 壁列は x -5.65〜+2.30。左端は門の分、右端から先はAIRプラザとして空ける

  // 前列壁：実機の背当て。開口は設けず、回廊は両端（左サイド通路／AIRプラザ）から入る
  const front = [
    { x: -5.175, w: 0.95, kind: 'pentagon' },
    { x: -4.000, w: 1.40, kind: 'square' },
    { x: -2.600, w: 1.40, kind: 'square' },
    { x: -1.200, w: 1.40, kind: 'square' },
    { x: 0.200, w: 1.40, kind: 'square' },
    { x: 1.600, w: 1.40, kind: 'square' }
  ]
  const frontOuter = [
    (w) => T.abs(w, WH, 1),
    (w) => T.sign(w, WH, 'bm1800'),
    (w) => T.abs(w, WH, 3),
    (w) => T.sign(w, WH, 'sg1311'),
    (w) => T.abs(w, WH, 2),
    (w) => T.sign(w, WH, 'ijsp')
  ]
  const frontInner = [
    (w) => T.abs(w, WH, 0),
    (w) => T.kanji(w, WH),
    (w) => T.kv(w, WH, TAGLINE, 'LED内蔵ライトボックス', 'LIGHTBOX'),
    (w) => T.abs(w, WH, 1),
    (w) => T.kv(w, WH, '光の回廊', 'LIGHT CORRIDOR', 'PHOTO SPOT'),
    (w) => T.abs(w, WH, 0)
  ]
  front.forEach((s, i) => {
    put(lightbox({ w: s.w, h: WH, kind: s.kind, front: frontOuter[i](s.w), back: frontInner[i](s.w) }), s.x, ZF)
  })

  // 後列壁：背面通路に開口2か所（x -2.00〜-1.00 / +1.10〜+1.90）
  const back = [
    { x: -5.175, w: 0.95, kind: 'pentagon' },
    { x: -4.025, w: 1.35, kind: 'square' },
    { x: -2.675, w: 1.35, kind: 'square' },
    { x: -0.475, w: 1.05, kind: 'square' },
    { x: 0.575, w: 1.05, kind: 'square' },
    { x: 2.100, w: 0.40, kind: 'square' }
  ]
  const backInner = [
    (w) => T.abs(w, WH, 2),
    (w) => T.kv(w, WH, '光を、\n武器にする', 'LIGHTBOX SOLUTION', 'DEMO'),
    (w) => T.abs(w, WH, 3),
    (w) => T.kanji(w, WH, '光', 'Light And Shadow', '光と影'),
    (w) => T.abs(w, WH, 1),
    (w) => T.abs(w, WH, 0)
  ]
  const backOuter = [
    (w) => T.abs(w, WH, 3),
    (w) => T.kv(w, WH, '商談・\nご相談', 'MEETING', 'WELCOME'),
    (w) => T.sign(w, WH, 'fanm'),
    (w) => T.abs(w, WH, 0),
    (w) => T.kv(w, WH, TAGLINE, 'OCEAN TECHNOLOGY', 'TOKYO PACK'),
    (w) => T.abs(w, WH, 2)
  ]
  back.forEach((s, i) => {
    // 180°回転するため front(局所+Z) が背面通路側になる
    put(lightbox({ w: s.w, h: WH, kind: s.kind, front: backOuter[i](s.w), back: backInner[i](s.w) }), s.x, ZB, 180)
  })

  // 回廊の門（左＝サイド通路側／右＝AIRプラザ側）
  const gateZ = (ZF + ZB) / 2
  for (const [gx, tag] of [[-5.80, 'LIGHT CORRIDOR'], [2.40, 'AIR PLAZA →']]) {
    put(gateArch({
      span: 1.70, colW: 0.2, beamH: 0.55,
      texCol: T.totem(0.2, 2.15, '光', 'LIGHT'),
      texBeam: T.kv(2.1, 0.55, tag, '', '')
    }), gx, gateZ, 90)
  }

  // 主通路側（+Z）実機ゾーン：3台とも通路に正対
  machine('bm1800', -4.55, 1.72)
  machine('sg1311', -1.60, 1.78)
  machine('ijsp', 1.35, 1.78)

  // AIRプラザ（右1小間分）：羽根φ3.0m の下に受付と商談を入れる
  machine('fanv', FANX, FANZ)
  counter(FANX - 0.05, 2.45, 0)
  meeting(FANX - 0.05, -1.95, 0)
  gBooth.add(zoneFloor({ x: FANX, z: FANZ, w: 3.0, d: 3.0, color: COL.teal, opacity: 0.10 }))
  zoneLabel('AIRプラザ', '羽根φ3.0m を体感', FANX, 2.45, 1.55)

  // 背面ゾーン（後列壁の裏・奥行約1.0m）
  storage(-4.76, -2.53, 0, 2.30, 0.78)
  machine('fanm', 0.10, -2.55, 180)

  // 回廊内の演出
  stool(-0.40, gateZ); stool(0.35, gateZ)
  gBooth.add(zoneFloor({ x: -1.82, z: gateZ, w: 8.0, d: 1.95, color: COL.teal, opacity: 0.14 }))
  zoneLabel('光の回廊', 'LIGHT CORRIDOR', -3.4, gateZ, 0.55)
  zoneLabel('実機デモゾーン', '', -1.60, 0.75, 0.45)

  // 人物
  person(1.30, gateZ + 0.25, -75, 'walk'); person(-0.95, gateZ - 0.3, 100, 'walk')
  person(-2.60, gateZ + 0.2, -85, 'walk'); person(-4.60, gateZ - 0.1, -90, 'stand')
  person(-4.55, 3.30, 180); person(-3.30, 3.40, 190, 'walk')
  person(-1.60, 3.35, 175); person(-0.20, 3.50, 200, 'walk')
  person(1.35, 3.40, 180); person(4.35, 3.35, 175)
  person(3.55, 1.05, 60, 'stand'); person(5.25, 0.55, -60, 'stand')
  person(3.80, -1.95, 20, 'sit'); person(4.90, -1.95, -20, 'sit')
  person(-1.50, -2.60, 0, 'stand')
  stats.openings = 4
}

// ---------------------------------------------------------------- 案B：センターステージ
function planB() {
  gBooth.add(boothCarpet())

  // 中央シンボル（六角形ライトボックス3枚のトライタワー）
  const hexW = 1.75, hexH = 2.6
  const cx = 0, cz = -0.45
  const faces = [
    () => T.kanji(hexW, hexH),
    () => T.kv(hexW, hexH, TAGLINE, 'OCEAN TECHNOLOGY', 'TOKYO PACK'),
    () => T.abs(hexW, hexH, 0)
  ]
  for (let i = 0; i < 3; i++) {
    const a = i * 120
    const r = 0.55
    const p = lightbox({ w: hexW, h: hexH, kind: 'hex', front: faces[i](), feet: false })
    put(p, cx + Math.sin(THREE.MathUtils.degToRad(a)) * r, cz + Math.cos(THREE.MathUtils.degToRad(a)) * r, a)
  }

  // 中央デモステージ
  put(buildStage({ w: 4.6, d: 2.4, h: 0.15 }), 0, 1.75, 0, 0, 'ステージ')
  machine('sg1311', 0, 1.80, 0, 0.15)
  stool(-1.95, 0.95, 0.15); stool(1.95, 0.95, 0.15)
  gBooth.add(zoneFloor({ x: 0, z: 1.75, w: 4.6, d: 2.4, color: COL.teal, opacity: 0.12 }))
  zoneLabel('実演ステージ', 'LIVE DEMO', 0, 0.35, 0.62)

  // 外周の機材（通路に正対）。立式FANは羽根φ3.0mの円が要るため右1小間分を丸ごと使う
  machine('bm1800', -3.75, 2.05)
  machine('ijsp', -4.35, -0.30, 90)
  machine('fanv', 4.40, 0.10)
  machine('fanm', 4.95, -1.15, -90)
  zoneLabel('羽根φ3.0m', '真下を通れる（羽根下2,260）', 4.40, 0.10, 1.75)

  // 受付（主通路 右手前）
  counter(2.95, 2.60, 0)
  counter(4.05, 2.60, 0)
  zoneLabel('受付 / RECEPTION', '', 3.5, 3.0, 0.45)

  // 背面のグラフィックウォール（開口 x +0.45〜+2.05）
  const WH = 2.5
  const bs = [
    { x: -3.55, w: 1.6, kind: 'slantR', f: 0 },
    { x: -1.95, w: 1.6, kind: 'square', f: 1 },
    { x: -0.35, w: 1.6, kind: 'square', f: 2 },
    { x: 2.65, w: 1.6, kind: 'slantL', f: 3 }
  ]
  const backSigns = [
    (w) => T.sign(w, WH, 'fanv'),
    (w) => T.kv(w, WH, '包む、を\n進化させる', 'OCEAN TECHNOLOGY', 'TOKYO PACK'),
    (w) => T.sign(w, WH, 'fanm'),
    (w) => T.abs(w, WH, 1)
  ]
  bs.forEach(s => {
    put(lightbox({
      w: s.w, h: WH, kind: s.kind,
      front: T.abs(s.w, WH, (s.f + 2) % 4),   // プラザ側
      back: backSigns[s.f](s.w)               // 背面通路側
    }), s.x, -1.80)
  })

  // 左側面のグラフィック（商談スペースの背当て）
  for (const z of [-0.22, -1.45]) {
    put(lightbox({
      w: 1.2, h: 2.4, front: T.abs(1.2, 2.4, 2), back: T.kv(1.2, 2.4, '光で\n伝える', '', 'LIGHTBOX')
    }), -5.75, z, -90)
  }

  meeting(-2.30, -2.48, 0)
  storage(4.30, -2.30, 0, 1.45, 1.2)

  // 四隅トーテム
  const totems = [[-5.50, 2.52, -45], [5.50, 2.52, 45], [-5.50, -2.52, -135], [5.50, -2.52, 135]]
  totems.forEach(([x, z, r], i) => {
    put(lightbox({
      w: 0.75, h: HMAX, front: T.totem(0.75, HMAX, ['光', '包', 'FAN', 'INK'][i], ['LIGHTBOX', 'PACKAGE', 'AIR', 'PRINT'][i])
    }), x, z, r)
  })

  // 人物
  person(-0.4, 3.3, 180); person(0.9, 3.45, 175); person(-1.6, 3.4, 190, 'walk')
  person(1.9, 2.9, 200, 'stand'); person(-1.9, 0.65, 0, 'sit', 0.15)
  person(0.0, 2.4, 180, 'stand', 0.15)
  person(-3.4, 3.4, 180); person(3.4, 3.3, 170)
  person(-5.6, 0.2, 90, 'walk'); person(5.7, -0.4, -90, 'walk')
  person(-2.6, -2.6, 15, 'sit'); person(-2.0, -2.6, -15, 'sit')
  person(3.2, -2.4, 180, 'stand')
  stats.openings = 8
}

// ---------------------------------------------------------------- 案C：光のプラザ（曲面）
function planC() {
  gBooth.add(boothCarpet())

  // 背面 S字曲面ウォール（フレームレス曲面ライトボックス）
  const R = 3.55, WH = 2.6
  const arcLen = R * Math.PI * 96 / 180
  gBooth.add(curvedWall({
    cx: -2.6, cz: 1.5, radius: R, startDeg: 150, lenDeg: 96, h: WH,
    inner: T.kv(arcLen, WH, TAGLINE, 'OCEAN TECHNOLOGY  /  LED LIGHTBOX', 'TOKYO PACK'),
    outer: T.sign(arcLen, WH, 'sg1311')
  }))
  // 右アークは 110°→130° に詰めた。羽根φ3.0mの円と正面衝突するため、
  // 右前の1小間分を FAN のプラザとして空ける必要がある
  const arcLenR = R * Math.PI * 80 / 180
  gBooth.add(curvedWall({
    cx: 2.6, cz: 1.5, radius: R, startDeg: 130, lenDeg: 80, h: WH,
    inner: T.abs(arcLenR, WH, 1),
    outer: T.kv(arcLenR, WH, '光を、\n包む力に', 'LED LIGHTBOX SOLUTION', 'TOKYO PACK')
  }))

  // 中央シンボルタワー
  put(tower({
    w: 1.1, h: HMAX,
    faces: [
      T.kanji(1.1, HMAX, '包', 'PACK', TAGLINE),
      T.totem(1.1, HMAX, '光', 'LIGHTBOX'),
      T.kv(1.1, HMAX, '包装を\n光らせる', 'OCEAN', 'PACK'),
      T.abs(1.1, HMAX, 3)
    ]
  }), 0, -0.35)

  // インフォメーション（円形カウンター3台）
  const INFX = -1.05, INFZ = 1.85
  for (let i = 0; i < 3; i++) {
    const a = i * 120 + 60
    const r = 0.78
    counter(
      INFX + Math.sin(THREE.MathUtils.degToRad(a)) * r,
      INFZ + Math.cos(THREE.MathUtils.degToRad(a)) * r,
      a, 'OCEAN TECHNOLOGY', 1.1
    )
  }
  gBooth.add(zoneFloor({ x: INFX, z: INFZ, w: 3.0, d: 2.6, color: COL.accent ?? 0xffd24a, opacity: 0.07 }))
  zoneLabel('インフォメーション', '四方から接客', INFX, INFZ, 1.35)

  // 斜め配置の実機（回遊動線に正対）
  // ステージは廃止。SG1311の実寸（2,259×2,076）を20°振ると壇まで含めて4m級になり、
  // 曲面ウォール・タワー・カウンターのどれかを必ず食う。床のゾーン表示で代替する。
  machine('sg1311', -2.85, -0.60, 12)
  gBooth.add(zoneFloor({ x: -2.85, z: -0.60, w: 3.1, d: 2.9, color: COL.teal, opacity: 0.12 }))
  machine('bm1800', -4.25, 2.05, 0)
  machine('ijsp', 1.75, 1.80, 0)

  // 右前1小間分＝AIRプラザ。羽根φ3.0mの円がそのまま平面計画の与条件になる
  machine('fanv', 4.42, 1.20)
  machine('fanm', 2.60, -1.05, 200)
  gBooth.add(zoneFloor({ x: 4.42, z: 1.20, w: 3.0, d: 3.0, color: COL.teal, opacity: 0.10 }))
  zoneLabel('AIRプラザ', '羽根φ3.0m', 4.42, 1.20, 1.75)

  // 側面のアイキャッチは左のみ。右側面は羽根φ3.0mそのものが看板になるため空ける
  put(lightbox({
    w: 1.3, h: 2.4, kind: 'slantR',
    front: T.sign(1.3, 2.4, 'bm1800'), back: T.abs(1.3, 2.4, 1)
  }), -5.75, 2.20, -90)

  // 背面通路のトーテム（曲面ウォールの切れ目＝裏動線の入口を挟む）
  put(lightbox({ w: 0.7, h: HMAX, front: T.totem(0.7, HMAX, '光', 'LIGHTBOX'), back: T.abs(0.7, HMAX, 2) }), -1.15, -2.60, 180)
  put(lightbox({ w: 0.7, h: HMAX, front: T.totem(0.7, HMAX, '包', 'PACKAGE'), back: T.abs(0.7, HMAX, 3) }), 1.15, -2.60, 180)

  // バックヤード（曲面ウォールの裏）
  meeting(-4.55, -2.30, 10)
  storage(5.10, -2.40, 0, 1.4, 1.0)
  zoneLabel('商談スペース', '', -4.7, -1.6, 1.2)

  // 人物
  person(-1.4, 3.3, 180); person(0.6, 3.45, 175, 'walk'); person(2.6, 3.3, 195)
  person(-0.35, 2.3, 200, 'stand'); person(-2.45, 2.3, 160, 'stand')
  person(-3.3, 1.0, 30, 'stand'); person(-1.4, -0.9, 20, 'stand')
  person(3.15, 1.2, 90, 'stand'); person(5.35, 0.9, -105, 'walk')
  person(-5.1, -2.8, 10, 'sit'); person(-4.4, -2.75, -20, 'sit')
  person(0.0, -2.3, 0, 'walk')
  stats.openings = 9
}

// ---------------------------------------------------------------- プラン定義
const PLANS = [
  {
    id: 'A', key: 'PLAN A', name: '光の回廊',
    en: 'LIGHT CORRIDOR',
    desc: 'ブースを横断する光のトンネルと、その出口にある羽根φ3.0mのAIRプラザ。左サイド通路から吸い込んでFANの下へ抜けさせる回遊型。',
    points: [
      '両面プリントのライトボックス壁2列で「光の回廊」を構成。撮影スポットとしてSNS拡散を狙う',
      '主通路側に OT-BM1800／JWEI SG1311／SP1200 を実寸のまま正対配置。3台で間口の約7mを使い切る',
      '右1小間分は立式FAN専用のAIRプラザ。羽根の下（床から2,260）に受付カウンターと商談セットを潜り込ませる',
      '回廊の出入口は左サイド通路とAIRプラザの2か所、背面通路への開口が2か所'
    ],
    walk: { pos: [5.30, 1.62, -0.30], target: [-5.85, 1.5, -0.80] },
    build: planA
  },
  {
    id: 'B', key: 'PLAN B', name: 'センターステージ',
    en: 'CENTER STAGE',
    desc: '中央に六角形ライトボックスのシンボルタワーと実演ステージ。四方から視線を集める求心型。',
    points: [
      'H2,700 の六角形トライタワーで遠方からの視認性を確保（会場内のランドマーク化）',
      'JWEI SG1311 をステージ上で実演し、立ち見の人だかりそのものを集客装置にする',
      '機材は外周に通路正対で配置、受付は主通路右手／背面はバックヤードに集約',
      '立式FAN は右1小間分を丸ごと使う。羽根の下は通り抜けできるため回遊は止まらない'
    ],
    walk: { pos: [0.2, 1.62, 5.4], target: [0, 1.55, -0.6] },
    build: planB
  },
  {
    id: 'C', key: 'PLAN C', name: '光のプラザ',
    en: 'LIGHT PLAZA',
    desc: '曲面ライトボックスのS字ウォールで囲み、円形インフォメーションを置く開放型。右前は羽根φ3.0mのAIRプラザ。',
    points: [
      'フレームレス曲面モジュールのS字ウォール。角型では出せない没入感と写真映え',
      '円形カウンターで四方から同時接客。滞留を集めて「賑わい」を見せる',
      '右アークを110°→130°に詰めて右前1小間分を空け、立式FANの円（φ3.0m）を成立させた',
      'SG1311は実寸2,259×2,076。20°振ると壇まで含めて4m級になるためステージは廃止し、床のゾーン表示に置き換えた'
    ],
    walk: { pos: [-5.4, 1.62, 3.4], target: [4.4, 1.5, 0.6] },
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
  lightboxMats.length = 0
  glowLights.forEach(l => scene.remove(l))
  glowLights.length = 0
  resetStats()

  gBooth = new THREE.Group()
  gLabels = new THREE.Group()
  gPeople = new THREE.Group()
  scene.add(gBooth, gLabels, gPeople)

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
const VIEWS = [
  { id: 'iso', label: '俯瞰', pos: [8.6, 7.6, 11.6], target: [0, 1.1, 0] },
  { id: 'plan', label: '平面', pos: [0, 15.2, 0.6], target: [0, 0, 0] },
  { id: 'front', label: '主通路', pos: [0, 3.4, 15.2], target: [0, 1.35, 0] },
  { id: 'side', label: '側面通路', pos: [10.2, 3.4, 4.6], target: [0, 1.25, 0.2] },
  { id: 'back', label: '背面通路', pos: [-7.0, 3.6, -6.6], target: [0.5, 1.2, -0.6] },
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
  const r = { plan: PLANS[current].id, objects: objs.length, over: [], tall: [], fit: [], hits: [] }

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
  r.ok = !r.over.length && !r.tall.length && !r.fit.length && !r.hits.length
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
