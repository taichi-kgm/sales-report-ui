// textures.js
// TOKYO PACK ブース用: LEDライトボックスパネル（バックライト布地プリント）を
// Canvas2D で手続き的に生成し、THREE.CanvasTexture として返すモジュール。
// オーシャンテクノロジー株式会社 ブランドカラー + 波／光の流れモチーフ。

import * as THREE from '../vendor/three.module.min.js';

// ---- ブランドカラー ---------------------------------------------------
const NAVY = '#0B2530';
const TEAL_DARK = '#1A6B7A';
const TEAL = '#4DB8D1';
const PALE = '#EAF6F9';
const WHITE = '#FFFFFF';
const YELLOW = '#FFD24A';

// 全テキスト共通フォントスタック
const FONT_STACK = '"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP","Meiryo",sans-serif';

// ---- 内部ヘルパー -------------------------------------------------------

// 実寸(m)からキャンバスピクセルサイズを算出（長辺2048pxにクランプ）
const sizeFromMeters = (wm, hm) => {
  const px = 300;
  let cw = Math.round(wm * px);
  let ch = Math.round(hm * px);
  const longest = Math.max(cw, ch);
  if (longest > 2048) {
    const scale = 2048 / longest;
    cw = Math.max(1, Math.round(cw * scale));
    ch = Math.max(1, Math.round(ch * scale));
  }
  return { cw, ch };
};

// パネル用オフスクリーンキャンバスを生成
const makeCanvas = (wm, hm) => {
  const { cw, ch } = sizeFromMeters(wm, hm);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx, cw, ch };
};

// 角丸矩形パス
const roundRect = (ctx, x, y, w, h, r) => {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
};

// 単一行テキストが maxWidth に収まるまでフォントサイズを縮小して返す
const fitFontSize = (ctx, text, maxWidth, startSize, weight = '700', minSize = 10) => {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${FONT_STACK}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
  return size;
};

// 複数行テキスト（最も広い行）が maxWidth に収まるまで縮小
const fitFontSizeMulti = (ctx, lines, maxWidth, startSize, weight = '700', minSize = 10) => {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${FONT_STACK}`;
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
  return size;
};

// レタースペーシング付きで1行描画し、描画した総幅を返す
const fillTextSpaced = (ctx, text, x, y, spacing, align = 'left') => {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
  let cx = x;
  if (align === 'center') cx = x - total / 2;
  else if (align === 'right') cx = x - total;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += widths[i] + spacing;
  });
  ctx.textAlign = prevAlign;
  return total;
};

// 波／光の流れの帯を数本、半透明でふわっと重ねる（KV・カウンター・タワー共通）
const drawWaveArcs = (ctx, cw, ch, { colors = [WHITE, TEAL, PALE], count = 4, alpha = 0.1 } = {}) => {
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const t = i / Math.max(1, count - 1);
    const y0 = ch * (0.12 + t * 0.62);
    const wave = ch * (0.08 + 0.05 * Math.sin(i * 1.7));
    ctx.beginPath();
    ctx.moveTo(-cw * 0.1, y0);
    ctx.bezierCurveTo(
      cw * 0.28, y0 - wave,
      cw * 0.6, y0 + wave,
      cw * 1.1, y0 - wave * 0.4
    );
    ctx.lineTo(cw * 1.1, y0 + ch * 0.22);
    ctx.bezierCurveTo(
      cw * 0.6, y0 + wave + ch * 0.22,
      cw * 0.28, y0 - wave + ch * 0.22,
      -cw * 0.1, y0 + ch * 0.22
    );
    ctx.closePath();
    ctx.globalAlpha = alpha + (i % 3) * 0.035;
    ctx.filter = `blur(${Math.max(2, Math.round(ch * 0.008))}px)`;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
  }
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.restore();
};

// 生成したテクスチャの共通仕上げ
const finalizeTexture = (canvas, { wrap = true } = {}) => {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (wrap) tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
};

// ---- 1. texBrandKV: ヒーローキービジュアル ----------------------------
export const texBrandKV = ({ wm, hm, title = '', sub = '', tag = '' }) => {
  const { canvas, ctx, cw, ch } = makeCanvas(wm, hm);
  const margin = Math.min(cw, ch) * 0.08;
  const maxWidth = cw - margin * 2;

  // 紺 → チールの縦グラデーション（バックライトで明るく見える配色）
  const bg = ctx.createLinearGradient(0, 0, 0, ch);
  bg.addColorStop(0, NAVY);
  bg.addColorStop(0.55, TEAL_DARK);
  bg.addColorStop(1, TEAL);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  // 波・光の帯
  drawWaveArcs(ctx, cw, ch, { colors: [WHITE, PALE, TEAL], count: 5, alpha: 0.12 });

  // タグチップ（黄色, 上部）
  if (tag) {
    ctx.font = `700 ${Math.round(ch * 0.036)}px ${FONT_STACK}`;
    const tw = ctx.measureText(tag).width;
    const padX = ch * 0.03;
    const chipH = ch * 0.06;
    const chipW = tw + padX * 2;
    const chipX = margin;
    const chipY = margin;
    ctx.fillStyle = YELLOW;
    roundRect(ctx, chipX, chipY, chipW, chipH, chipH / 2);
    ctx.fill();
    ctx.fillStyle = NAVY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, chipX + padX, chipY + chipH / 2 + ch * 0.002);
  }

  // タイトル（\n で最大2行）
  const lines = title.split('\n').filter(Boolean);
  if (lines.length) {
    let size = fitFontSizeMulti(ctx, lines, maxWidth, ch * 0.17, '800');
    const lineHeight = size * 1.12;
    const blockH = lineHeight * lines.length;
    const startY = ch * 0.52 - blockH / 2 + size * 0.8;
    ctx.fillStyle = WHITE;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `800 ${size}px ${FONT_STACK}`;
    lines.forEach((line, i) => {
      ctx.fillText(line, cw / 2, startY + lineHeight * i, maxWidth);
    });
  }

  // サブコピー
  if (sub) {
    const size = fitFontSize(ctx, sub, maxWidth, ch * 0.052, '500');
    ctx.fillStyle = PALE;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(sub, cw / 2, ch * 0.68, maxWidth);
  }

  return finalizeTexture(canvas);
};

// ---- 2. texKanji: 一文字漢字パネル -------------------------------------
export const texKanji = ({ wm, hm, char = '光', copy = '', sub = '' }) => {
  const { canvas, ctx, cw, ch } = makeCanvas(wm, hm);
  const margin = Math.min(cw, ch) * 0.08;

  // ソフトな放射状の光だまり（背景）
  const bg = ctx.createRadialGradient(cw * 0.52, ch * 0.46, ch * 0.04, cw * 0.5, ch * 0.5, ch * 0.8);
  bg.addColorStop(0, WHITE);
  bg.addColorStop(0.55, PALE);
  bg.addColorStop(1, '#DCEFF3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  // 巨大な一文字（紺）
  const maxCharW = cw * 0.86;
  const maxCharH = ch * 0.82;
  let size = Math.min(maxCharW, maxCharH) * 1.1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  while (size > 20) {
    ctx.font = `900 ${size}px ${FONT_STACK}`;
    const w = ctx.measureText(char).width;
    if (w <= maxCharW && size <= maxCharH) break;
    size -= 4;
  }
  ctx.font = `900 ${size}px ${FONT_STACK}`;
  ctx.fillStyle = NAVY;
  ctx.filter = 'blur(0px)';
  ctx.fillText(char, cw * 0.52, ch * 0.5, maxCharW);

  // 左上のコピー（小さめ, 明朝寄りの太さ）
  if (copy) {
    const copyLines = copy.split('\n').filter(Boolean);
    const copySize = fitFontSizeMulti(ctx, copyLines, cw * 0.4, ch * 0.045, '600');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = TEAL_DARK;
    const lh = copySize * 1.3;
    copyLines.forEach((line, i) => {
      ctx.fillText(line, margin, margin + copySize + lh * i, cw * 0.4);
    });
  }

  // 文字の脇に添える極小の sub（縦書き風に回転して配置）
  if (sub) {
    ctx.save();
    const subSize = fitFontSize(ctx, sub, ch * 0.7, ch * 0.028, '500');
    ctx.translate(cw - margin * 0.6, ch * 0.5);
    ctx.rotate(Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = TEAL;
    ctx.font = `500 ${subSize}px ${FONT_STACK}`;
    ctx.fillText(sub, 0, 0, ch * 0.7);
    ctx.restore();
  }

  return finalizeTexture(canvas);
};

// ---- 3. texProductSign: 製品サイン --------------------------------------
export const texProductSign = ({ wm, hm, name = '', copy = '' }) => {
  const { canvas, ctx, cw, ch } = makeCanvas(wm, hm);
  const margin = Math.min(cw, ch) * 0.08;

  // ほぼ白の背景
  ctx.fillStyle = '#FCFEFF';
  ctx.fillRect(0, 0, cw, ch);

  // 下部1/3にチールの波バンド
  const bandTop = ch * 0.68;
  const bandGrad = ctx.createLinearGradient(0, bandTop, cw, ch);
  bandGrad.addColorStop(0, TEAL_DARK);
  bandGrad.addColorStop(1, TEAL);
  ctx.beginPath();
  ctx.moveTo(0, bandTop + ch * 0.05);
  ctx.bezierCurveTo(cw * 0.3, bandTop - ch * 0.05, cw * 0.7, bandTop + ch * 0.12, cw, bandTop + ch * 0.02);
  ctx.lineTo(cw, ch);
  ctx.lineTo(0, ch);
  ctx.closePath();
  ctx.fillStyle = bandGrad;
  ctx.fill();
  // バンド上に薄い光の筋
  drawWaveArcs(ctx, cw, ch * 0.4, { colors: [WHITE], count: 2, alpha: 0.15 });

  // 細いアクセントの罫線（黄色）
  ctx.fillStyle = YELLOW;
  ctx.fillRect(margin, ch * 0.2, cw * 0.14, Math.max(3, ch * 0.008));

  // 製品モデル名（大文字ラテン, レタースペース, 紺）
  const maxNameWidth = cw - margin * 2;
  let nameSize = ch * 0.22;
  ctx.textBaseline = 'alphabetic';
  const spacing = () => nameSize * 0.06;
  while (nameSize > 20) {
    ctx.font = `800 ${nameSize}px ${FONT_STACK}`;
    const chars = [...name];
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing() * Math.max(0, chars.length - 1);
    if (total <= maxNameWidth) break;
    nameSize -= 2;
  }
  ctx.font = `800 ${nameSize}px ${FONT_STACK}`;
  ctx.fillStyle = NAVY;
  fillTextSpaced(ctx, name, cw / 2, ch * 0.4, spacing(), 'center');

  // 短い日本語コピー（チール）
  if (copy) {
    const copySize = fitFontSize(ctx, copy, maxNameWidth, ch * 0.055, '600');
    ctx.fillStyle = TEAL_DARK;
    ctx.textAlign = 'center';
    ctx.fillText(copy, cw / 2, ch * 0.55, maxNameWidth);
  }

  return finalizeTexture(canvas);
};

// ---- 4. texAbstract: 装飾パネル（テキストなし） -------------------------
export const texAbstract = ({ wm, hm, variant = 0 }) => {
  const { canvas, ctx, cw, ch } = makeCanvas(wm, hm);
  const v = ((variant % 4) + 4) % 4;

  if (v === 0) {
    // 紺地に流れる光の筋
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, cw, ch);
    ctx.save();
    for (let i = 0; i < 9; i += 1) {
      const y = (i / 9) * ch + (Math.sin(i * 2.1) * ch * 0.04);
      ctx.beginPath();
      ctx.moveTo(-cw * 0.1, y);
      ctx.bezierCurveTo(cw * 0.3, y - ch * 0.08, cw * 0.7, y + ch * 0.08, cw * 1.1, y - ch * 0.02);
      ctx.lineWidth = Math.max(2, ch * (0.004 + (i % 3) * 0.003));
      ctx.strokeStyle = i % 3 === 0 ? TEAL : i % 3 === 1 ? WHITE : PALE;
      ctx.globalAlpha = 0.18 + (i % 4) * 0.08;
      ctx.filter = `blur(${Math.max(1, Math.round(ch * 0.006))}px)`;
      ctx.stroke();
    }
    ctx.restore();
  } else if (v === 1) {
    // チール→パールの層状ウェーブバンド
    const bg = ctx.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, TEAL_DARK);
    bg.addColorStop(1, PALE);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);
    const bands = 6;
    for (let i = 0; i < bands; i += 1) {
      const t = i / bands;
      const y0 = ch * t;
      ctx.beginPath();
      ctx.moveTo(-cw * 0.1, y0 + ch * 0.06);
      ctx.bezierCurveTo(cw * 0.3, y0 - ch * 0.03, cw * 0.7, y0 + ch * 0.12, cw * 1.1, y0 + ch * 0.02);
      ctx.lineTo(cw * 1.1, y0 + ch * 0.18);
      ctx.bezierCurveTo(cw * 0.7, y0 + ch * 0.28, cw * 0.3, y0 + ch * 0.14, -cw * 0.1, y0 + ch * 0.24);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? WHITE : PALE;
      ctx.globalAlpha = 0.14 + (i % 3) * 0.05;
      ctx.filter = `blur(${Math.max(1, Math.round(ch * 0.005))}px)`;
      ctx.fill();
    }
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
  } else if (v === 2) {
    // 同心円の波紋
    ctx.fillStyle = PALE;
    ctx.fillRect(0, 0, cw, ch);
    const cx = cw / 2;
    const cy = ch / 2;
    const maxR = Math.hypot(cw, ch) / 2;
    const rings = 10;
    for (let i = 0; i < rings; i += 1) {
      const r = (i / rings) * maxR;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(2, ch * 0.006);
      ctx.strokeStyle = i % 2 === 0 ? TEAL : TEAL_DARK;
      ctx.globalAlpha = Math.max(0.06, 0.4 - i * 0.035);
      ctx.filter = `blur(${Math.max(1, Math.round(ch * 0.004))}px)`;
      ctx.stroke();
    }
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
  } else {
    // ソフトなコースティック（水面反射）グラデーションブロブ
    const bg = ctx.createLinearGradient(0, 0, cw, ch);
    bg.addColorStop(0, TEAL_DARK);
    bg.addColorStop(1, PALE);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);
    const blobs = [
      { x: 0.25, y: 0.3, r: 0.28, c: WHITE, a: 0.35 },
      { x: 0.7, y: 0.25, r: 0.22, c: YELLOW, a: 0.16 },
      { x: 0.6, y: 0.7, r: 0.32, c: TEAL, a: 0.3 },
      { x: 0.2, y: 0.75, r: 0.2, c: PALE, a: 0.3 },
    ];
    ctx.save();
    blobs.forEach((b) => {
      const bx = cw * b.x;
      const by = ch * b.y;
      const br = Math.min(cw, ch) * b.r;
      const grad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      grad.addColorStop(0, b.c);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = b.a;
      ctx.filter = `blur(${Math.max(2, Math.round(br * 0.15))}px)`;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  return finalizeTexture(canvas);
};

// ---- 5. texCounter: 受付カウンター正面 ----------------------------------
export const texCounter = ({ wm, hm, text = '' }) => {
  const { canvas, ctx, cw, ch } = makeCanvas(wm, hm);
  const margin = Math.min(cw, ch) * 0.08;
  const maxWidth = cw - margin * 2;

  // チール → 紺の斜めグラデーション
  const bg = ctx.createLinearGradient(0, ch, cw, 0);
  bg.addColorStop(0, TEAL);
  bg.addColorStop(0.5, TEAL_DARK);
  bg.addColorStop(1, NAVY);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  drawWaveArcs(ctx, cw, ch, { colors: [WHITE, PALE], count: 3, alpha: 0.14 });

  // 中央の白文字（社名）
  if (text) {
    const lines = text.split('\n').filter(Boolean);
    const size = fitFontSizeMulti(ctx, lines, maxWidth, ch * 0.22, '800');
    const lineHeight = size * 1.15;
    const blockH = lineHeight * lines.length;
    const startY = ch / 2 - blockH / 2 + size * 0.8;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${size}px ${FONT_STACK}`;
    lines.forEach((line, i) => ctx.fillText(line, cw / 2, startY + lineHeight * i, maxWidth));
  }

  return finalizeTexture(canvas);
};

// ---- 6. texTowerFace: タワー/トーテム面（縦長 約1:3） --------------------
export const texTowerFace = ({ wm, hm, line1 = '', line2 = '' }) => {
  const { canvas, ctx, cw, ch } = makeCanvas(wm, hm);
  const margin = Math.min(cw, ch) * 0.08;
  const maxWidth = cw - margin * 2;

  // 縦の紺→チールグラデーション
  const bg = ctx.createLinearGradient(0, 0, 0, ch);
  bg.addColorStop(0, NAVY);
  bg.addColorStop(1, TEAL);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  // 縦方向の光の筋
  ctx.save();
  const streakX = cw * 0.5;
  const grad = ctx.createLinearGradient(streakX - cw * 0.18, 0, streakX + cw * 0.18, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.filter = `blur(${Math.max(2, Math.round(cw * 0.03))}px)`;
  ctx.fillStyle = grad;
  ctx.fillRect(streakX - cw * 0.18, 0, cw * 0.36, ch);
  ctx.restore();

  // line1（大, 白）と line2（小, 淡）を縦に積んで中央配置
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const l1Lines = line1.split('\n').filter(Boolean);
  const l2Lines = line2.split('\n').filter(Boolean);
  const size1 = l1Lines.length ? fitFontSizeMulti(ctx, l1Lines, maxWidth, ch * 0.075, '800') : 0;
  const size2 = l2Lines.length ? fitFontSizeMulti(ctx, l2Lines, maxWidth, ch * 0.04, '500') : 0;
  const lh1 = size1 * 1.2;
  const lh2 = size2 * 1.3;
  const gap = ch * 0.02;
  const block1H = lh1 * l1Lines.length;
  const block2H = lh2 * l2Lines.length;
  const totalH = block1H + (l2Lines.length ? gap + block2H : 0);
  let y = ch / 2 - totalH / 2;

  ctx.fillStyle = WHITE;
  ctx.font = `800 ${size1}px ${FONT_STACK}`;
  l1Lines.forEach((line) => {
    y += lh1;
    ctx.fillText(line, cw / 2, y, maxWidth);
  });

  if (l2Lines.length) {
    y += gap;
    ctx.fillStyle = PALE;
    ctx.font = `500 ${size2}px ${FONT_STACK}`;
    l2Lines.forEach((line) => {
      y += lh2;
      ctx.fillText(line, cw / 2, y, maxWidth);
    });
  }

  return finalizeTexture(canvas);
};

// ---- 7. texLabel: フローティングラベル（Sprite用, 背景透明） -----------
export const texLabel = (text = '', sub = '') => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const width = 512;
  const padX = 40;
  const padY = 26;
  const gap = 8;
  const maxTextWidth = width - padX * 2;

  const titleSize = fitFontSize(ctx, text, maxTextWidth, 46, '700');
  let subSize = 0;
  if (sub) subSize = fitFontSize(ctx, sub, maxTextWidth, 30, '500');

  const titleLineH = titleSize * 1.15;
  const subLineH = subSize * 1.2;
  const height = Math.round(padY * 2 + titleLineH + (sub ? gap + subLineH : 0));

  canvas.width = width;
  canvas.height = height;
  // サイズ変更でコンテキストがリセットされるため再設定
  ctx.clearRect(0, 0, width, height);

  // 背景: ダークな半透明ピル（角丸）
  ctx.fillStyle = 'rgba(11, 37, 48, 0.72)';
  roundRect(ctx, 0, 0, width, height, height / 2);
  ctx.fill();

  // 縁取り（うっすらチール）
  ctx.strokeStyle = 'rgba(77, 184, 209, 0.6)';
  ctx.lineWidth = 2;
  roundRect(ctx, 1, 1, width - 2, height - 2, height / 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.font = `700 ${titleSize}px ${FONT_STACK}`;
  ctx.fillStyle = WHITE;
  const titleY = padY + titleSize * 0.85;
  ctx.fillText(text, width / 2, titleY, maxTextWidth);

  if (sub) {
    ctx.font = `500 ${subSize}px ${FONT_STACK}`;
    ctx.fillStyle = TEAL;
    const subY = titleY + gap + subSize * 0.85;
    ctx.fillText(sub, width / 2, subY, maxTextWidth);
  }

  const texture = finalizeTexture(canvas, { wrap: false });
  const aspect = canvas.width / canvas.height;
  return { texture, aspect };
};
