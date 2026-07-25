import * as THREE from '../vendor/three.module.min.js';

// ------------------------------------------------------------------
// TOKYOPACK ブース什器・機材ビルダー
// booth.js から呼び出される。原点は各オブジェクトの「床上フットプリント中心」、
// +Z が正面（来場者/オペレーター側）。
// ------------------------------------------------------------------

// 共有マテリアル（使い回してメッシュ数を抑える）
const matLib = {
  body: new THREE.MeshStandardMaterial({ color: 0xd9dee3, roughness: 0.6, metalness: 0.15 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x2b3138, roughness: 0.55, metalness: 0.25 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.35, metalness: 0.75 }),
  teal: new THREE.MeshStandardMaterial({ color: 0x4db8d1, roughness: 0.4, metalness: 0.2 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.9, metalness: 0.0 }),
  glass: new THREE.MeshStandardMaterial({
    color: 0x9fd6e6,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.35,
  }),
  sheet: new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.8, metalness: 0.0 }),
  panel: new THREE.MeshStandardMaterial({ color: 0xe4e7ea, roughness: 0.75, metalness: 0.05 }),
  deck: new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.7, metalness: 0.1 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: 0.2, metalness: 0.9 }),
  wood: new THREE.MeshStandardMaterial({ color: 0xbfa07a, roughness: 0.6, metalness: 0.0 }),
};

// メッシュ生成の共通ヘルパー：影の設定を毎回書かなくていいように
const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

// ============================================================
// 1. 製品一覧（サイズは仮値。後で実寸に差し替え）
// ============================================================
export const PRODUCTS = [
  { id: 'bm1800', name: 'BM1800', type: 'roll', size: { w: 2.30, d: 1.10, h: 1.45 }, copy: '実機デモ実施' },
  { id: 'sg1311', name: 'JWEI SG1311', type: 'flatbed', size: { w: 2.05, d: 1.75, h: 1.15 }, copy: 'カッティング実演' },
  { id: 'fanv', name: '立式FAN', type: 'fanV', size: { w: 0.80, d: 0.70, h: 1.95 }, copy: '送風デモ' },
  { id: 'fanm', name: '移動式FAN', type: 'fanM', size: { w: 0.75, d: 0.65, h: 1.25 }, copy: '移動・設置が容易' },
  { id: 'ijsp', name: 'インクジェットSP', type: 'printer', size: { w: 2.90, d: 0.95, h: 1.55 }, copy: '出力サンプル配布' },
];

// levelling foot（水平調整脚）を4隅に配置する共通パーツ
const addFeet = (group, w, d, footH = 0.06, inset = 0.1) => {
  const geo = new THREE.CylinderGeometry(0.035, 0.045, footH, 10);
  const xs = [-(w / 2 - inset), w / 2 - inset];
  const zs = [-(d / 2 - inset), d / 2 - inset];
  for (const x of xs) {
    for (const z of zs) {
      group.add(mesh(geo, matLib.trim, x, footH / 2, z));
    }
  }
};

// 4つのゴム製キャスターを追加
const addCasters = (group, w, d, r = 0.05, inset = 0.09) => {
  const geo = new THREE.CylinderGeometry(r, r, 0.05, 14);
  const xs = [-(w / 2 - inset), w / 2 - inset];
  const zs = [-(d / 2 - inset), d / 2 - inset];
  for (const x of xs) {
    for (const z of zs) {
      const caster = mesh(geo, matLib.rubber, x, r, z);
      caster.rotation.z = Math.PI / 2;
      group.add(caster);
    }
  }
};

// ============================================================
// 2. 機材ディスパッチャ
// ============================================================
export function buildMachine(spec) {
  switch (spec.type) {
    case 'roll':
      return buildRollMachine(spec.size);
    case 'flatbed':
      return buildFlatbedMachine(spec.size);
    case 'fanV':
      return buildFanVertical(spec.size);
    case 'fanM':
      return buildFanMobile(spec.size);
    case 'printer':
      return buildPrinter(spec.size);
    default:
      return buildFallbackCabinet(spec.size);
  }
}

// --- roll: BM1800（ロール紙加工機、密閉筐体＋前面ローラー） ---
function buildRollMachine({ w, d, h }) {
  const group = new THREE.Group();

  // メイン筐体
  const bodyH = h * 0.72;
  const body = mesh(new THREE.BoxGeometry(w, bodyH, d * 0.85), matLib.body, 0, bodyH / 2, -d * 0.05);
  group.add(body);

  // ブランドの帯（teal stripe）
  const stripe = mesh(new THREE.BoxGeometry(w * 1.001, h * 0.06, d * 0.86), matLib.teal, 0, bodyH * 0.55, -d * 0.05);
  group.add(stripe);

  // 前面に突き出す横ローラー2本
  const rollerLen = w * 0.9;
  const rollerGeo = new THREE.CylinderGeometry(0.09, 0.09, rollerLen, 16);
  const upperRoller = mesh(rollerGeo, matLib.metal, 0, bodyH * 0.78, d / 2 - 0.05);
  upperRoller.rotation.z = Math.PI / 2;
  group.add(upperRoller);
  const lowerRoller = mesh(rollerGeo, matLib.metal, 0, bodyH * 0.55, d / 2 - 0.05);
  lowerRoller.rotation.z = Math.PI / 2;
  group.add(lowerRoller);

  // 右前方の操作パネル（傾斜）
  const panel = mesh(new THREE.BoxGeometry(w * 0.22, h * 0.22, 0.05), matLib.trim, w * 0.32, bodyH + h * 0.06, d / 2 + 0.02);
  panel.rotation.x = -0.35;
  group.add(panel);
  const panelBezel = mesh(new THREE.BoxGeometry(w * 0.2, h * 0.03, 0.02), matLib.teal, w * 0.32, bodyH + h * 0.14, d / 2 + 0.05);
  panelBezel.rotation.x = -0.35;
  group.add(panelBezel);

  // 出力トレイと印刷済みシート
  const tray = mesh(new THREE.BoxGeometry(w * 0.6, 0.03, d * 0.35), matLib.metal, -w * 0.1, bodyH * 0.42, d / 2 + d * 0.15);
  group.add(tray);
  const sheet = mesh(new THREE.BoxGeometry(w * 0.5, 0.01, d * 0.3), matLib.sheet, -w * 0.1, bodyH * 0.42 + 0.02, d / 2 + d * 0.15);
  group.add(sheet);

  addFeet(group, w, d * 0.85, 0.06, 0.1);

  group.userData.size = { w, d, h };
  return group;
}

// --- flatbed: JWEI SG1311（カッティングテーブル＋ガントリー） ---
function buildFlatbedMachine({ w, d, h }) {
  const group = new THREE.Group();

  const legH = h * 0.5;
  const tableTopH = 0.04;
  const tableY = legH;

  // フレーム脚（4本）
  const legGeo = new THREE.BoxGeometry(0.08, legH, 0.08);
  const legXs = [-(w / 2 - 0.15), w / 2 - 0.15];
  const legZs = [-(d / 2 - 0.15), d / 2 - 0.15];
  for (const x of legXs) {
    for (const z of legZs) {
      group.add(mesh(legGeo, matLib.trim, x, legH / 2, z));
    }
  }

  // カッティングテーブル天板
  const table = mesh(new THREE.BoxGeometry(w, tableTopH, d), matLib.body, 0, tableY + tableTopH / 2, 0);
  group.add(table);

  // teal アクセントの帯（テーブル縁）
  const edgeTrim = mesh(new THREE.BoxGeometry(w * 1.01, 0.02, 0.05), matLib.teal, 0, tableY + tableTopH + 0.01, d / 2 - 0.02);
  group.add(edgeTrim);

  // 素材シート（白）と裁断済み形状
  const sheet = mesh(new THREE.BoxGeometry(w * 0.85, 0.005, d * 0.85), matLib.sheet, 0, tableY + tableTopH + 0.005, 0);
  group.add(sheet);
  const cutShapes = [
    { x: -w * 0.2, z: -d * 0.15, sw: 0.25, sd: 0.2 },
    { x: w * 0.15, z: d * 0.1, sw: 0.3, sd: 0.15 },
    { x: w * 0.05, z: -d * 0.25, sw: 0.18, sd: 0.18 },
  ];
  for (const c of cutShapes) {
    group.add(mesh(new THREE.BoxGeometry(c.sw, 0.006, c.sd), matLib.sheet, c.x, tableY + tableTopH + 0.011, c.z));
  }

  // クロスガントリー（テーブル上を渡るビーム）
  const gantryH = h - legH - tableTopH - 0.15;
  const railGeo = new THREE.BoxGeometry(0.06, 0.1, d);
  group.add(mesh(railGeo, matLib.trim, -w / 2 + 0.1, tableY + tableTopH + gantryH, 0));
  group.add(mesh(railGeo, matLib.trim, w / 2 - 0.1, tableY + tableTopH + gantryH, 0));
  const gantryBeam = mesh(new THREE.BoxGeometry(w, 0.1, 0.08), matLib.metal, 0, tableY + tableTopH + gantryH, 0);
  group.add(gantryBeam);

  // ツールヘッド（キャリッジ）
  const toolHead = mesh(new THREE.BoxGeometry(0.14, 0.16, 0.14), matLib.teal, 0, tableY + tableTopH + gantryH - 0.05, 0);
  group.add(toolHead);

  // サイド操作ボックス
  const sideBox = mesh(new THREE.BoxGeometry(0.18, 0.22, 0.16), matLib.trim, w / 2 + 0.11, tableY + 0.11, d / 2 - 0.2);
  group.add(sideBox);
  const sideBezel = mesh(new THREE.BoxGeometry(0.12, 0.08, 0.01), matLib.teal, w / 2 + 0.2, tableY + 0.15, d / 2 - 0.2);
  group.add(sideBezel);

  group.userData.size = { w, d, h };
  return group;
}

// --- fanV: 立式FAN（大型サーキュレーター） ---
function buildFanVertical({ w, d, h }) {
  const group = new THREE.Group();

  // ベースプレート
  const baseH = 0.06;
  group.add(mesh(new THREE.CylinderGeometry(w * 0.45, w * 0.5, baseH, 20), matLib.trim, 0, baseH / 2, 0));

  // 支柱
  const columnH = h * 0.55;
  const columnR = 0.05;
  group.add(mesh(new THREE.CylinderGeometry(columnR, columnR, columnH, 14), matLib.metal, 0, baseH + columnH / 2, 0));

  // ファンハウジング中心の高さ
  const fanY = baseH + columnH + h * 0.18;
  const fanR = Math.min(w, h * 0.35) * 0.55;

  // 背面円盤
  const backDisc = mesh(new THREE.CylinderGeometry(fanR * 0.95, fanR * 0.95, 0.03, 24), matLib.body, 0, fanY, -0.03);
  backDisc.rotation.x = Math.PI / 2;
  group.add(backDisc);

  // ガードリング（同心円、複数）
  const ringRadii = [fanR, fanR * 0.78, fanR * 0.56, fanR * 0.34];
  for (const r of ringRadii) {
    const ring = mesh(new THREE.TorusGeometry(r, 0.012, 8, 28), matLib.metal, 0, fanY, 0.02);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
  }
  // 外枠リム
  const rim = mesh(new THREE.TorusGeometry(fanR, 0.03, 10, 30), matLib.trim, 0, fanY, 0.02);
  rim.rotation.x = Math.PI / 2;
  group.add(rim);

  // 羽根（3〜5枚）
  const bladeCount = 4;
  const bladeLen = fanR * 0.85;
  for (let i = 0; i < bladeCount; i++) {
    const angle = (i / bladeCount) * Math.PI * 2;
    const blade = mesh(new THREE.BoxGeometry(0.05, bladeLen, 0.01), matLib.metal, 0, fanY, 0.015);
    blade.position.x = Math.sin(angle) * bladeLen * 0.4;
    blade.position.y = fanY + Math.cos(angle) * bladeLen * 0.4;
    blade.rotation.z = angle;
    group.add(blade);
  }

  // 支柱の小型操作ボックス
  const ctrlBox = mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), matLib.trim, 0, baseH + columnH * 0.4, columnR + 0.04);
  group.add(ctrlBox);
  group.add(mesh(new THREE.BoxGeometry(0.09, 0.05, 0.01), matLib.teal, 0, baseH + columnH * 0.4 + 0.03, columnR + 0.09));

  group.userData.size = { w, d, h };
  return group;
}

// --- fanM: 移動式FAN（キャスター付き小型ファン） ---
function buildFanMobile({ w, d, h }) {
  const group = new THREE.Group();

  const casterR = 0.05;
  const bodyY0 = casterR * 2;
  const bodyH = h - bodyY0;

  // 本体
  const body = mesh(new THREE.BoxGeometry(w, bodyH, d), matLib.body, 0, bodyY0 + bodyH / 2, 0);
  group.add(body);

  // teal 帯
  group.add(mesh(new THREE.BoxGeometry(w * 1.001, bodyH * 0.15, d * 1.001), matLib.teal, 0, bodyY0 + bodyH * 0.65, 0));

  // 正面ファングリル
  const fanR = Math.min(w, bodyH) * 0.42;
  const grille = mesh(new THREE.CylinderGeometry(fanR, fanR, 0.02, 24), matLib.trim, 0, bodyY0 + bodyH * 0.55, d / 2 + 0.005);
  grille.rotation.x = Math.PI / 2;
  group.add(grille);
  const ringRadii = [fanR * 0.95, fanR * 0.7, fanR * 0.45];
  for (const r of ringRadii) {
    const ring = mesh(new THREE.TorusGeometry(r, 0.01, 6, 22), matLib.metal, 0, bodyY0 + bodyH * 0.55, d / 2 + 0.02);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
  }

  // 押しハンドル（-Z側）
  const handleH = 0.28;
  const handleGeo = new THREE.CylinderGeometry(0.02, 0.02, handleH, 10);
  const barL = mesh(handleGeo, matLib.metal, -w * 0.3, bodyY0 + bodyH + handleH * 0.3, -d / 2 - 0.02);
  barL.rotation.x = 0.25;
  group.add(barL);
  const barR = mesh(handleGeo, matLib.metal, w * 0.3, bodyY0 + bodyH + handleH * 0.3, -d / 2 - 0.02);
  barR.rotation.x = 0.25;
  group.add(barR);
  const grip = mesh(new THREE.CylinderGeometry(0.02, 0.02, w * 0.6, 10), matLib.trim, 0, bodyY0 + bodyH + handleH * 0.55, -d / 2 - 0.11);
  grip.rotation.z = Math.PI / 2;
  group.add(grip);

  addCasters(group, w, d, casterR, 0.08);

  group.userData.size = { w, d, h };
  return group;
}

// --- printer: インクジェットSP（大判プリンター） ---
function buildPrinter({ w, d, h }) {
  const group = new THREE.Group();

  const legH = h * 0.42;
  const bodyH = h * 0.5;
  const bodyY = legH;

  // 脚2本
  const legGeo = new THREE.BoxGeometry(0.1, legH, d * 0.8);
  group.add(mesh(legGeo, matLib.trim, -w / 2 + 0.15, legH / 2, 0));
  group.add(mesh(legGeo, matLib.trim, w / 2 - 0.15, legH / 2, 0));

  // 本体
  const body = mesh(new THREE.BoxGeometry(w, bodyH, d * 0.75), matLib.body, 0, bodyY + bodyH / 2, 0);
  group.add(body);

  // メディアロール（背面下部の円柱）
  const rollR = d * 0.22;
  const roll = mesh(new THREE.CylinderGeometry(rollR, rollR, w * 0.85, 18), matLib.metal, 0, legH * 0.55, -d / 2 + rollR * 0.6);
  roll.rotation.z = Math.PI / 2;
  group.add(roll);
  // ロール紙の白い層
  const rollPaper = mesh(new THREE.CylinderGeometry(rollR * 1.05, rollR * 1.05, w * 0.83, 18), matLib.sheet, 0, legH * 0.55, -d / 2 + rollR * 0.6);
  rollPaper.rotation.z = Math.PI / 2;
  rollPaper.scale.set(1, 0.985, 1);
  group.add(rollPaper);

  // 前面プリントガントリースロット
  const slot = mesh(new THREE.BoxGeometry(w * 0.9, 0.05, 0.06), matLib.trim, 0, bodyY + bodyH * 0.55, d * 0.375 + 0.01);
  group.add(slot);
  // キャリッジブロック
  const carriage = mesh(new THREE.BoxGeometry(0.16, 0.12, 0.1), matLib.teal, -w * 0.1, bodyY + bodyH * 0.55, d * 0.375 + 0.03);
  group.add(carriage);

  // 上部の半透明カバー
  const cover = mesh(new THREE.BoxGeometry(w * 0.95, 0.03, d * 0.7), matLib.glass, 0, bodyY + bodyH + 0.02, 0);
  group.add(cover);

  // 前面の出力バスケット（少したわんだ薄板）
  const basket = mesh(new THREE.BoxGeometry(w * 0.85, 0.02, d * 0.4), matLib.sheet, 0, bodyY * 0.35, d / 2 + d * 0.2);
  basket.rotation.x = -0.15;
  group.add(basket);
  // バスケット支持フレーム
  const basketFrameGeo = new THREE.BoxGeometry(0.03, bodyY * 0.4, 0.03);
  group.add(mesh(basketFrameGeo, matLib.trim, -w * 0.38, bodyY * 0.2, d / 2 + d * 0.35));
  group.add(mesh(basketFrameGeo, matLib.trim, w * 0.38, bodyY * 0.2, d / 2 + d * 0.35));

  // 右端の操作パネル
  const panel = mesh(new THREE.BoxGeometry(0.18, bodyH * 0.5, 0.12), matLib.trim, w / 2 - 0.12, bodyY + bodyH * 0.6, d * 0.375 + 0.04);
  group.add(panel);
  group.add(mesh(new THREE.BoxGeometry(0.1, 0.08, 0.01), matLib.teal, w / 2 - 0.12, bodyY + bodyH * 0.65, d * 0.375 + 0.1));

  group.userData.size = { w, d, h };
  return group;
}

// --- 不明タイプ用フォールバック：シンプルな灰色キャビネット ---
function buildFallbackCabinet({ w, d, h }) {
  const group = new THREE.Group();
  group.add(mesh(new THREE.BoxGeometry(w, h, d), matLib.body, 0, h / 2, 0));
  addFeet(group, w, d);
  group.userData.size = { w, d, h };
  return group;
}

// ============================================================
// 3. 受付カウンター（ライトボックス）
// ============================================================
export function buildCounter({ w = 1.0, d = 0.5, h = 1.0, texture = null } = {}) {
  const group = new THREE.Group();

  // 天板（少し張り出す・ダーク仕上げ）
  const topH = 0.05;
  const overhang = 0.03;
  const top = mesh(new THREE.BoxGeometry(w + overhang, topH, d + overhang), matLib.trim, 0, h - topH / 2, 0);
  group.add(top);

  // 正面の発光パネル（ライトボックス）
  const lightboxMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x4db8d1,
    emissiveIntensity: texture ? 1.2 : 0.9,
    roughness: 0.4,
    metalness: 0.0,
  });
  if (texture) {
    lightboxMat.map = texture;
    lightboxMat.emissiveMap = texture;
    lightboxMat.color.set(0xffffff);
  }
  lightboxMat.userData.isLightbox = true;

  const panelInset = 0.04;
  const panel = mesh(
    new THREE.BoxGeometry(w - panelInset * 2, h - topH - panelInset, 0.04),
    lightboxMat,
    0,
    (h - topH) / 2,
    d / 2 + 0.005
  );
  group.add(panel);

  // アルミ製コーナーポスト
  const postGeo = new THREE.BoxGeometry(0.04, h - topH, 0.04);
  const px = w / 2 - 0.02;
  const pz = d / 2 - 0.02;
  group.add(mesh(postGeo, matLib.metal, -px, (h - topH) / 2, pz));
  group.add(mesh(postGeo, matLib.metal, px, (h - topH) / 2, pz));
  group.add(mesh(postGeo, matLib.metal, -px, (h - topH) / 2, -pz));
  group.add(mesh(postGeo, matLib.metal, px, (h - topH) / 2, -pz));

  // 内部の下段棚
  const shelf = mesh(new THREE.BoxGeometry(w - 0.08, 0.03, d - 0.08), matLib.panel, 0, h * 0.3, 0);
  group.add(shelf);

  group.userData.size = { w, d, h };
  return group;
}

// ============================================================
// 4. バックヤード倉庫（パネル壁・天井なし）
// ============================================================
export function buildStorage({ w = 2.0, d = 1.5, h = 2.4 } = {}) {
  const group = new THREE.Group();
  const wallT = 0.06;

  // 奥の壁（-Z）
  group.add(mesh(new THREE.BoxGeometry(w, h, wallT), matLib.panel, 0, h / 2, -d / 2 + wallT / 2));
  // 左右の壁
  group.add(mesh(new THREE.BoxGeometry(wallT, h, d), matLib.panel, -w / 2 + wallT / 2, h / 2, 0));
  group.add(mesh(new THREE.BoxGeometry(wallT, h, d), matLib.panel, w / 2 - wallT / 2, h / 2, 0));

  // 手前の壁（+Z）はドア開口を残して左右に分割
  const doorW = Math.min(0.9, w * 0.4);
  const frontSegW = (w - doorW) / 2;
  group.add(mesh(new THREE.BoxGeometry(frontSegW, h, wallT), matLib.panel, -(w / 2 - frontSegW / 2), h / 2, d / 2 - wallT / 2));
  group.add(mesh(new THREE.BoxGeometry(frontSegW, h, wallT), matLib.panel, w / 2 - frontSegW / 2, h / 2, d / 2 - wallT / 2));

  // ドア開口の上まぐさ
  const lintelH = h * 0.15;
  group.add(mesh(new THREE.BoxGeometry(doorW, lintelH, wallT), matLib.panel, 0, h - lintelH / 2, d / 2 - wallT / 2));

  // ドア枠アウトライン（trim）
  const doorH = h - lintelH;
  const frameT = 0.04;
  group.add(mesh(new THREE.BoxGeometry(doorW + frameT, frameT, wallT * 1.2), matLib.trim, 0, 0.01, d / 2));
  group.add(mesh(new THREE.BoxGeometry(frameT, doorH, wallT * 1.2), matLib.trim, -doorW / 2, doorH / 2, d / 2));
  group.add(mesh(new THREE.BoxGeometry(frameT, doorH, wallT * 1.2), matLib.trim, doorW / 2, doorH / 2, d / 2));

  // ドアハンドル
  const handle = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 10), matLib.chrome, doorW / 2 - 0.08, doorH * 0.45, d / 2 + 0.02);
  handle.rotation.x = Math.PI / 2;
  group.add(handle);

  group.userData.size = { w, d, h };
  return group;
}

// ============================================================
// 5. デモ用ステージ（低床プラットフォーム）
// ============================================================
export function buildStage({ w = 4.0, d = 2.4, h = 0.15 } = {}) {
  const group = new THREE.Group();

  // ダークグレーのデッキ
  const deck = mesh(new THREE.BoxGeometry(w, h, d), matLib.deck, 0, h / 2, 0);
  group.add(deck);

  // teal のエッジトリム（縁取り）
  const trimH = h * 0.4;
  const trimT = 0.03;
  group.add(mesh(new THREE.BoxGeometry(w + trimT, trimH, trimT), matLib.teal, 0, trimH / 2, d / 2 + trimT / 2));
  group.add(mesh(new THREE.BoxGeometry(w + trimT, trimH, trimT), matLib.teal, 0, trimH / 2, -d / 2 - trimT / 2));
  group.add(mesh(new THREE.BoxGeometry(trimT, trimH, d + trimT), matLib.teal, w / 2 + trimT / 2, trimH / 2, 0));
  group.add(mesh(new THREE.BoxGeometry(trimT, trimH, d + trimT), matLib.teal, -w / 2 - trimT / 2, trimH / 2, 0));

  // 正面の浅いステップ
  const stepH = h * 0.5;
  const stepD = 0.3;
  const step = mesh(new THREE.BoxGeometry(w * 0.4, stepH, stepD), matLib.deck, 0, stepH / 2, d / 2 + stepD / 2);
  group.add(step);
  group.add(mesh(new THREE.BoxGeometry(w * 0.4 + 0.01, stepH * 0.3, 0.02), matLib.teal, 0, stepH * 0.15, d / 2 + stepD - 0.01));

  group.userData.size = { w, d, h };
  return group;
}

// ============================================================
// 6. ミーティングセット（丸テーブル＋椅子2脚）
// ============================================================
export function buildMeetingSet() {
  const group = new THREE.Group();

  const tableD = 0.8;
  const tableH = 0.72;

  // テーブル天板
  const top = mesh(new THREE.CylinderGeometry(tableD / 2, tableD / 2, 0.04, 24), matLib.wood, 0, tableH - 0.02, 0);
  group.add(top);
  // 中心コラム
  const column = mesh(new THREE.CylinderGeometry(0.05, 0.05, tableH - 0.1, 14), matLib.chrome, 0, (tableH - 0.1) / 2, 0);
  group.add(column);
  // ベース
  const base = mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 20), matLib.chrome, 0, 0.02, 0);
  group.add(base);

  // 椅子を2脚、テーブルを挟んで向き合わせる
  const chair1 = buildChair();
  chair1.position.set(0, 0, tableD / 2 + 0.35);
  chair1.rotation.y = Math.PI; // テーブル側（-Z）を向く
  group.add(chair1);

  const chair2 = buildChair();
  chair2.position.set(0, 0, -(tableD / 2 + 0.35));
  // デフォルトで+Zを向くのでそのままテーブル側を向く
  group.add(chair2);

  group.userData.size = { w: 1.9, d: 1.0, h: 0.85 };
  return group;
}

// 補助：椅子1脚を作る（+Z向き、座面前方）
function buildChair() {
  const chair = new THREE.Group();
  const seatH = 0.45;

  const seat = mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), matLib.trim, 0, seatH, 0);
  chair.add(seat);

  const backrest = mesh(new THREE.BoxGeometry(0.42, 0.4, 0.05), matLib.trim, 0, seatH + 0.22, -0.19);
  chair.add(backrest);

  const legGeo = new THREE.CylinderGeometry(0.02, 0.02, seatH, 8);
  const inset = 0.17;
  for (const x of [-inset, inset]) {
    for (const z of [-inset, inset]) {
      chair.add(mesh(legGeo, matLib.metal, x, seatH / 2, z));
    }
  }

  return chair;
}

// ============================================================
// 7. バースツール
// ============================================================
export function buildStool() {
  const group = new THREE.Group();
  const seatH = 0.65;
  const seatR = 0.16;

  // teal 座面
  const seat = mesh(new THREE.CylinderGeometry(seatR, seatR, 0.05, 20), matLib.teal, 0, seatH, 0);
  group.add(seat);

  // クロムの支柱
  const column = mesh(new THREE.CylinderGeometry(0.035, 0.035, seatH - 0.08, 14), matLib.chrome, 0, (seatH - 0.08) / 2, 0);
  group.add(column);

  // フットリング
  const footRing = mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 20), matLib.chrome, 0, seatH * 0.35, 0);
  footRing.rotation.x = Math.PI / 2;
  group.add(footRing);

  // ディスクベース
  const base = mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.03, 20), matLib.chrome, 0, 0.015, 0);
  group.add(base);

  group.userData.size = { w: seatR * 2, d: seatR * 2, h: seatH + 0.025 };
  return group;
}

// ============================================================
// 8. 人物スケールフィギュア（簡略化）
// ============================================================
const PERSON_PALETTE = [0x3a4a5c, 0x7a3b3b, 0x3b5c47, 0x5c4a3b, 0x44415c, 0x6b5b3a];
let personColorCounter = 0;

export function buildPerson({ h = 1.70, color = null, pose = 'stand' } = {}) {
  const group = new THREE.Group();

  const bodyColor = color !== null ? color : PERSON_PALETTE[personColorCounter++ % PERSON_PALETTE.length];
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.8, metalness: 0.0 });
  const legMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bodyColor).multiplyScalar(0.65).getHex(),
    roughness: 0.8,
    metalness: 0.0,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe0b090, roughness: 0.7, metalness: 0.0 });

  // 全体を h（身長）基準の比率でスケール
  const isSit = pose === 'sit';
  const headR = h * 0.07;
  const torsoH = isSit ? h * 0.28 : h * 0.32;
  const legH = isSit ? h * 0.28 : h * 0.42;
  const armH = h * 0.34;
  const hipY = isSit ? 0.45 : legH;

  // 脚（2本、細くテーパー）
  const legR0 = h * 0.045;
  const legR1 = h * 0.03;
  const legGeo = new THREE.CylinderGeometry(legR1, legR0, legH, 8);
  const legOffset = h * 0.06;

  const legL = mesh(legGeo, legMat, -legOffset, legH / 2, 0);
  const legR = mesh(legGeo, legMat, legOffset, legH / 2, 0);

  if (pose === 'walk') {
    legL.rotation.x = 0.35; // 前へ
    legL.position.z = h * 0.08;
    legR.rotation.x = -0.35; // 後ろへ
    legR.position.z = -h * 0.06;
  } else if (isSit) {
    // 座りポーズ：太もも水平、すねを下げる（簡略化のため単純に曲げた円柱で表現）
    legL.rotation.x = Math.PI / 2;
    legL.position.set(-legOffset, hipY, legH / 2);
    legR.rotation.x = Math.PI / 2;
    legR.position.set(legOffset, hipY, legH / 2);
  }
  group.add(legL);
  group.add(legR);

  // 胴体（カプセル）
  const torso = mesh(
    new THREE.CapsuleGeometry(h * 0.11, torsoH * 0.7, 4, 8),
    bodyMat,
    0,
    hipY + torsoH / 2,
    0
  );
  if (pose === 'walk') torso.rotation.x = -0.08; // わずかな前傾
  group.add(torso);

  // 頭
  const head = mesh(new THREE.SphereGeometry(headR, 14, 12), skinMat, 0, hipY + torsoH + headR * 1.1, 0);
  group.add(head);

  // 腕（2本、細くテーパー）
  const armR0 = h * 0.028;
  const armR1 = h * 0.02;
  const armGeo = new THREE.CylinderGeometry(armR1, armR0, armH, 8);
  const shoulderY = hipY + torsoH * 0.92;
  const armOffset = h * 0.15;

  const armL = mesh(armGeo, bodyMat, -armOffset, shoulderY - armH / 2, 0);
  const armR = mesh(armGeo, bodyMat, armOffset, shoulderY - armH / 2, 0);
  if (pose === 'walk') {
    armL.rotation.x = -0.3;
    armR.rotation.x = 0.3;
  } else if (isSit) {
    armL.rotation.x = 0.2;
    armR.rotation.x = 0.2;
  }
  group.add(armL);
  group.add(armR);

  const totalH = isSit ? hipY + torsoH + headR * 2.2 : h;
  group.userData.size = { w: h * 0.32, d: h * 0.24, h: totalH };
  return group;
}
