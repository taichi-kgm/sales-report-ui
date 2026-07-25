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
// 1. 製品一覧
// ============================================================
// 寸法の出典は各機の【電力仕様書】実寸（Ocean デスクトップ\【電力仕様書】）。
// 電力仕様書の「長さ」＝正面から見た間口 → w、「幅」＝奥行 → d に対応させている。
// provisional: true のものだけが仮値（＝差し替え待ち）。
export const PRODUCTS = [
  {
    id: 'bm1800', name: 'OT-BM1800', type: 'roll',
    size: { w: 2.50, d: 1.74, h: 2.03 }, weight: 1848, feed: true,
    src: '電力仕様書 ver1(260424) 木型ユニット有バージョン',
    copy: '実機デモ実施',
  },
  {
    id: 'sg1311', name: 'JWEI SG1311', type: 'flatbed',
    size: { w: 2.259, d: 2.076, h: 1.345 },
    src: '電力仕様書 Ver.1.2（機械本体）',
    copy: 'カッティング実演',
  },
  {
    id: 'fanv', name: '立式FAN φ3.0m', type: 'fanV',
    size: { w: 3.00, d: 3.00, h: 2.66 },
    fan: { blade: 3.00, hubY: 2.40, blades: 5, baseD: 1.20 }, weight: 61,
    src: 'OT-SCF3.0 カタログ20250902（羽根φ3.0m・5枚・45/16kg）',
    copy: '羽根φ3.0m・風を体感',
  },
  // 移動式FANは今回の出展から外した（2026-07-25 指示）。
  // 復活させるときは type: 'fanM' のビルダー（buildFanMobile）がそのまま使える。
  {
    id: 'ijsp', name: 'SP1200', type: 'printer',
    size: { w: 2.385, d: 2.150, h: 1.68 }, weight: 1500, feed: true,
    src: '電力仕様書 Ver.1.0-260427（機械本体）',
    copy: '段ボールへ直接プリント',
  },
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
      return buildFanVertical(spec.fan);
    case 'fanM':
      return buildFanMobile(spec.size);
    case 'printer':
      return buildPrinter(spec.size);
    default:
      return buildFallbackCabinet(spec.size);
  }
}

// --- roll: OT-BM1800（フルオートボックスメイキングマシン） ---
// 電力仕様書の 2500×1740×2030 に厳密に収める。
// 排出トレイ・操作パネルなど、公称寸法の外へ出る飾りは付けない
// （出た瞬間にレイアウト検証が実寸より甘くなるため）。
function buildRollMachine({ w, d, h }) {
  const group = new THREE.Group();

  const bd = d * 0.94;                     // 筐体奥行
  const legH = 0.17;
  const lowH = h * 0.42;                   // 下部キャビネット
  const upH = h * 0.30;                    // 中段（成形ユニット）
  const topH = h - legH - lowH - upH;      // 上部ホッパー。ここで公称高さちょうどに届く

  addFeet(group, w, bd, legH, 0.14);

  // 下部キャビネット＋ブランドの帯（帯を公称いっぱい、筐体をわずかに内側にして面を分ける）
  group.add(mesh(new THREE.BoxGeometry(w * 0.99, lowH, bd * 0.99), matLib.body, 0, legH + lowH / 2, 0));
  group.add(mesh(new THREE.BoxGeometry(w, h * 0.04, bd), matLib.teal, 0, legH + lowH * 0.84, 0));

  // 中段：成形ユニット（前面に搬送ローラーを覗かせる）
  const upY = legH + lowH;
  group.add(mesh(new THREE.BoxGeometry(w, upH, bd * 0.9), matLib.trim, 0, upY + upH / 2, -bd * 0.02));
  const rollerGeo = new THREE.CylinderGeometry(0.075, 0.075, w * 0.9, 14);
  for (const t of [0.3, 0.72]) {
    const r = mesh(rollerGeo, matLib.metal, 0, upY + upH * t, bd * 0.45 - 0.02);
    r.rotation.z = Math.PI / 2;
    group.add(r);
  }

  // 上部：給紙ホッパー
  group.add(mesh(new THREE.BoxGeometry(w * 0.74, topH, bd * 0.66), matLib.body, 0, upY + upH + topH / 2, 0));
  group.add(mesh(new THREE.BoxGeometry(w * 0.6, 0.02, bd * 0.5), matLib.sheet, 0, upY + upH + topH - 0.02, 0));

  // 前面の操作パネル（筐体の内側に納める）
  const panel = mesh(new THREE.BoxGeometry(w * 0.2, h * 0.16, 0.05), matLib.trim, w * 0.3, upY + upH * 0.75, bd / 2 - 0.03);
  panel.rotation.x = -0.35;
  group.add(panel);
  group.add(mesh(new THREE.BoxGeometry(w * 0.15, h * 0.03, 0.01), matLib.teal, w * 0.3, upY + upH * 0.78, bd / 2 + 0.005));

  // 排出トレイ（フットプリント内に収める）
  group.add(mesh(new THREE.BoxGeometry(w * 0.62, 0.03, d * 0.22), matLib.metal, -w * 0.12, legH + lowH * 0.72, d / 2 - d * 0.12));
  group.add(mesh(new THREE.BoxGeometry(w * 0.54, 0.012, d * 0.18), matLib.sheet, -w * 0.12, legH + lowH * 0.72 + 0.02, d / 2 - d * 0.12));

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
  const table = mesh(new THREE.BoxGeometry(w * 0.99, tableTopH, d), matLib.body, 0, tableY + tableTopH / 2, 0);
  group.add(table);

  // teal アクセントの帯（テーブル縁）
  const edgeTrim = mesh(new THREE.BoxGeometry(w, 0.02, 0.05), matLib.teal, 0, tableY + tableTopH + 0.01, d / 2 - 0.02);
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

  // クロスガントリー（テーブル上を渡るビーム）。ビーム上端＝公称高さ
  const gantryH = h - legH - tableTopH - 0.05;
  const railGeo = new THREE.BoxGeometry(0.06, 0.1, d);
  group.add(mesh(railGeo, matLib.trim, -w / 2 + 0.1, tableY + tableTopH + gantryH, 0));
  group.add(mesh(railGeo, matLib.trim, w / 2 - 0.1, tableY + tableTopH + gantryH, 0));
  const gantryBeam = mesh(new THREE.BoxGeometry(w, 0.1, 0.08), matLib.metal, 0, tableY + tableTopH + gantryH, 0);
  group.add(gantryBeam);

  // ツールヘッド（キャリッジ）
  const toolHead = mesh(new THREE.BoxGeometry(0.14, 0.16, 0.14), matLib.teal, 0, tableY + tableTopH + gantryH - 0.05, 0);
  group.add(toolHead);

  // サイド操作ボックス（公称寸法の内側に納める）
  const sideBox = mesh(new THREE.BoxGeometry(0.18, 0.26, 0.16), matLib.trim, w / 2 - 0.11, tableY + 0.13, d / 2 - 0.2);
  group.add(sideBox);
  const sideBezel = mesh(new THREE.BoxGeometry(0.01, 0.1, 0.12), matLib.teal, w / 2 - 0.015, tableY + 0.17, d / 2 - 0.2);
  group.add(sideBezel);

  group.userData.size = { w, d, h };
  return group;
}

// --- fanV: 立式FAN（OT-SCF3.0 を展示用の自立スタンドに載せたもの） ---
// 羽根はφ3.0m・5枚の水平回転。ハブ中心を hubY（既定2.40m）に置き、
// 全高は 2.6m 弱に収めて造作上限 H2,700 をクリアする。
// 干渉判定は「ベース＋支柱（φ1.2程度・床〜羽根下）」と
// 「羽根の回転範囲（φ3.0・羽根の高さ帯だけ）」の2ボリュームに分ける。
// ＝羽根の下は 2.2m 以下の什器なら潜り込ませてよい、という現実の設計条件をそのまま持たせる。
function buildFanVertical({ blade = 3.0, hubY = 2.4, blades = 5, baseD = 1.2 } = {}) {
  const group = new THREE.Group();
  const R = blade / 2;

  // ウェイト内蔵ベース（φ3.0mの自立に必要な重り）
  const baseH = 0.13;
  group.add(mesh(new THREE.CylinderGeometry(baseD / 2, baseD / 2 + 0.05, baseH, 28), matLib.trim, 0, baseH / 2, 0));
  group.add(mesh(new THREE.CylinderGeometry(baseD / 2 - 0.06, baseD / 2 - 0.06, 0.02, 28), matLib.teal, 0, baseH + 0.01, 0));

  // 転倒防止アウトリガー3本
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = mesh(new THREE.BoxGeometry(0.09, 0.07, baseD * 0.92), matLib.trim, 0, baseH * 0.4, 0);
    leg.position.set(Math.sin(a) * baseD * 0.4, baseH * 0.4, Math.cos(a) * baseD * 0.4);
    leg.rotation.y = a;
    group.add(leg);
  }

  // 支柱（下太・上細）
  const poleH = hubY - baseH - 0.1;
  group.add(mesh(new THREE.CylinderGeometry(0.075, 0.115, poleH, 20), matLib.metal, 0, baseH + poleH / 2, 0));

  // スマートコントロールボックス（A型 IP54）
  group.add(mesh(new THREE.BoxGeometry(0.24, 0.32, 0.15), matLib.trim, 0, 1.25, 0.15));
  group.add(mesh(new THREE.BoxGeometry(0.15, 0.17, 0.012), matLib.teal, 0, 1.29, 0.228));

  // ダイレクトドライブモーター（ハブ）
  const hubR = 0.29, hubH = 0.34;
  group.add(mesh(new THREE.CylinderGeometry(hubR, hubR, hubH, 26), matLib.body, 0, hubY, 0));
  group.add(mesh(new THREE.CylinderGeometry(hubR + 0.02, hubR + 0.02, 0.06, 26), matLib.teal, 0, hubY + 0.02, 0));
  group.add(mesh(new THREE.CylinderGeometry(hubR * 0.5, hubR * 0.72, 0.1, 20), matLib.chrome, 0, hubY + hubH / 2 + 0.04, 0));

  // 羽根（翼型アルミ・水平回転）＋ブレードホルダー＋省エネテールブレード
  const bladeLen = R - hubR + 0.02;
  for (let i = 0; i < blades; i++) {
    const arm = new THREE.Group();
    const b = mesh(new THREE.BoxGeometry(bladeLen, 0.035, 0.19), matLib.metal, hubR + bladeLen / 2 - 0.02, 0, 0);
    b.rotation.x = 0.13;                                   // 迎角
    arm.add(b);
    arm.add(mesh(new THREE.BoxGeometry(0.17, 0.085, 0.13), matLib.trim, hubR + 0.06, 0, 0));
    arm.add(mesh(new THREE.BoxGeometry(0.11, 0.03, 0.2), matLib.teal, R - 0.06, 0.025, 0));
    arm.position.y = hubY;
    arm.rotation.y = (i / blades) * Math.PI * 2;
    group.add(arm);
  }

  const topY = hubY + hubH / 2 + 0.09;
  group.userData.size = { w: blade, d: blade, h: topY };
  // 羽根の下端（迎角込み）。ここより低い什器は羽根の下に入れてよい。
  const bladeUnder = hubY - 0.14;
  group.userData.hulls = [
    { label: 'ベース・支柱', w: baseD + 0.1, d: baseD + 0.1, y0: 0, y1: bladeUnder },
    { label: '羽根の回転範囲', w: blade, d: blade, y0: bladeUnder, y1: topY, round: true },
  ];
  group.userData.clearUnder = bladeUnder;
  return group;
}

// --- fanM: 移動式FAN（キャスター付き小型ファン） ---
function buildFanMobile({ w, d, h }) {
  const group = new THREE.Group();

  const casterR = 0.05;
  const bodyY0 = casterR * 2;
  const handleH = 0.22;                    // ハンドル分を残して本体高さを決める
  const bodyH = h - bodyY0 - handleH;

  // 本体
  const body = mesh(new THREE.BoxGeometry(w, bodyH, d), matLib.body, 0, bodyY0 + bodyH / 2, 0);
  group.add(body);

  // teal 帯
  group.add(mesh(new THREE.BoxGeometry(w * 1.001, bodyH * 0.15, d * 1.001), matLib.teal, 0, bodyY0 + bodyH * 0.65, 0));

  // 正面ファングリル
  const fanR = Math.min(w, bodyH) * 0.42;
  const grille = mesh(new THREE.CylinderGeometry(fanR, fanR, 0.02, 24), matLib.trim, 0, bodyY0 + bodyH * 0.55, d / 2 - 0.025);
  grille.rotation.x = Math.PI / 2;
  group.add(grille);
  // TorusGeometry は既にXY平面（穴の軸＝Z）なので回転させない。
  // 回すとリングが水平になり、奥行が公称の倍近くまで膨らむ。
  const ringRadii = [fanR * 0.95, fanR * 0.7, fanR * 0.45];
  for (const r of ringRadii) {
    group.add(mesh(new THREE.TorusGeometry(r, 0.01, 6, 22), matLib.metal, 0, bodyY0 + bodyH * 0.55, d / 2 - 0.011));
  }

  // 押しハンドル（-Z側。公称のフットプリント内に収める）
  const handleGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.2, 10);
  for (const sx of [-1, 1]) {
    const bar = mesh(handleGeo, matLib.metal, sx * w * 0.3, bodyY0 + bodyH + 0.06, -d / 2 + 0.05);
    group.add(bar);
  }
  const grip = mesh(new THREE.CylinderGeometry(0.02, 0.02, w * 0.6, 10), matLib.trim, 0, bodyY0 + bodyH + 0.16, -d / 2 + 0.05);
  grip.rotation.z = Math.PI / 2;
  group.add(grip);

  addCasters(group, w, d, casterR, 0.08);

  group.userData.size = { w, d, h };
  return group;
}

// --- printer: SP1200（フラットベッドUVプリンター） ---
// 電力仕様書の 2385×2150×1680 に厳密に収める。
function buildPrinter({ w, d, h }) {
  const group = new THREE.Group();

  const legH = h * 0.44;
  const bodyH = h * 0.53;
  const bodyY = legH;

  // 脚2本
  const legGeo = new THREE.BoxGeometry(0.1, legH, d * 0.8);
  group.add(mesh(legGeo, matLib.trim, -w / 2 + 0.15, legH / 2, 0));
  group.add(mesh(legGeo, matLib.trim, w / 2 - 0.15, legH / 2, 0));

  // 本体
  const body = mesh(new THREE.BoxGeometry(w, bodyH, d * 0.75), matLib.body, 0, bodyY + bodyH / 2, 0);
  group.add(body);

  // メディアロール（背面下部の円柱。公称の内側に収める）
  const rollR = d * 0.16;
  const roll = mesh(new THREE.CylinderGeometry(rollR, rollR, w * 0.85, 18), matLib.metal, 0, legH * 0.5, -d / 2 + rollR * 1.1);
  roll.rotation.z = Math.PI / 2;
  group.add(roll);
  // ロール紙の白い層
  const rollPaper = mesh(new THREE.CylinderGeometry(rollR * 1.05, rollR * 1.05, w * 0.83, 18), matLib.sheet, 0, legH * 0.5, -d / 2 + rollR * 1.1);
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

  // 前面の出力バスケット（少したわんだ薄板。公称の内側）
  const basket = mesh(new THREE.BoxGeometry(w * 0.85, 0.02, d * 0.2), matLib.sheet, 0, bodyY * 0.35, d / 2 - d * 0.11);
  basket.rotation.x = -0.15;
  group.add(basket);
  // バスケット支持フレーム
  const basketFrameGeo = new THREE.BoxGeometry(0.03, bodyY * 0.4, 0.03);
  for (const sx of [-1, 1]) {
    group.add(mesh(basketFrameGeo, matLib.trim, sx * w * 0.38, bodyY * 0.2, d / 2 - 0.03));
  }

  // 右端の操作パネル
  const panel = mesh(new THREE.BoxGeometry(0.18, bodyH * 0.5, 0.12), matLib.trim, w / 2 - 0.12, bodyY + bodyH * 0.6, d * 0.375 - 0.02);
  group.add(panel);
  group.add(mesh(new THREE.BoxGeometry(0.1, 0.08, 0.01), matLib.teal, w / 2 - 0.12, bodyY + bodyH * 0.65, d * 0.375 + 0.045));

  group.userData.size = { w, d, h };
  return group;
}

// ============================================================
// 段ボールシート（1,100×1,000）— スケール確認と加工動線の可視化用
// ============================================================
const matBoard = new THREE.MeshStandardMaterial({ color: 0xc19a63, roughness: 0.92, metalness: 0 });
const matBoardEdge = new THREE.MeshStandardMaterial({ color: 0xa07f4c, roughness: 0.95 });

/** 平置き（床やトレイの上）*/
export function buildBoardFlat({ w = 1.1, d = 1.0, count = 1 } = {}) {
  const group = new THREE.Group();
  const t = 0.006;
  for (let i = 0; i < count; i++) {
    const b = mesh(new THREE.BoxGeometry(w, t, d), matBoard, 0, t / 2 + i * (t + 0.002), 0);
    group.add(b);
  }
  group.userData.size = { w, d, h: t * count };
  return group;
}

/** 立てかけ（積み置き）。奥行を食わないよう深さは薄いまま */
export function buildBoardStack({ w = 1.1, h = 1.0, n = 14 } = {}) {
  const group = new THREE.Group();
  const d = 0.006 * n;
  const stack = mesh(new THREE.BoxGeometry(w, h, d), matBoard, 0, h / 2, 0);
  stack.rotation.x = -0.06;
  group.add(stack);
  group.add(mesh(new THREE.BoxGeometry(w + 0.02, 0.02, d + 0.02), matBoardEdge, 0, 0.01, 0));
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
