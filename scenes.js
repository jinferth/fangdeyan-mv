/**
 * 《方的言 (Live)》MV 共享水彩场景渲染引擎 — scenes.js
 * 画风：③ 蜡笔水彩手绘绘本（冷压纸纹 · 湿画水彩晕染 · 干蜡笔肌理 · 柔和手绘描边）
 * 严格遵循 storyboard.md 第五章 6 大固定世界坐标系锚点与 2025 春晚 6 层实景大舞台规范
 * 严禁：紫色渐变 / 暗黑霓虹 / 生硬直线 PPT 感 / 镜头内临时重画角色（全部人物均由 MVCharacters.drawCharacter 渲染）
 */
(function (global) {
  "use strict";

  const W = 1920, H = 1080;

  function makeRng(seed) {
    let s = (seed >>> 0) || 20250128;
    return function rand() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function organicPoly(pts, rand, step, wobble, closed) {
    const out = [];
    const n = pts.length;
    const count = closed ? n : n - 1;
    for (let i = 0; i < count; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const dist = Math.hypot(dx, dy);
      const segs = Math.max(1, Math.round(dist / step));
      const nx = -dy / (dist || 1), ny = dx / (dist || 1);
      for (let k = 0; k < segs; k++) {
        const t = k / segs;
        const j = (k === 0 && !closed) ? 0 : (rand() - 0.5) * 2 * wobble;
        out.push([a[0] + dx * t + nx * j, a[1] + dy * t + ny * j]);
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }

  function traceSmooth(ctx, pts, closed) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    if (closed) {
      const sx = (pts[pts.length - 1][0] + pts[0][0]) * 0.5;
      const sy = (pts[pts.length - 1][1] + pts[0][1]) * 0.5;
      ctx.moveTo(sx, sy);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], nxt = pts[(i + 1) % pts.length];
        ctx.quadraticCurveTo(p[0], p[1], (p[0] + nxt[0]) * 0.5, (p[1] + nxt[1]) * 0.5);
      }
      ctx.closePath();
    } else {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i], nxt = pts[i + 1];
        ctx.quadraticCurveTo(p[0], p[1], (p[0] + nxt[0]) * 0.5, (p[1] + nxt[1]) * 0.5);
      }
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    }
  }

  function wcRect(x, y, w, h) {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }

  function wcFill(ctx, rawPts, colors, rand, opts) {
    opts = opts || {};
    const cols = Array.isArray(colors) ? colors : [colors];
    const passes = opts.passes || 3;
    const wobble = opts.wobble != null ? opts.wobble : 3.2;
    const alpha = opts.alpha != null ? opts.alpha : 0.48;
    const step = opts.step || 42;
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (let i = 0; i < rawPts.length; i++) {
      const x = rawPts[i][0], y = rawPts[i][1];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    ctx.save();
    for (let p = 0; p < passes; p++) {
      const jp = organicPoly(rawPts, rand, step, wobble * (1 + p * 0.16), true);
      traceSmooth(ctx, jp, true);
      ctx.fillStyle = cols[p % cols.length];
      ctx.globalAlpha = Math.min(1, alpha * (p === 0 ? 1.25 : 0.85));
      ctx.fill();
    }
    const blotches = opts.blotches != null ? opts.blotches : 5;
    if (blotches > 0) {
      const clipPts = organicPoly(rawPts, rand, step, wobble * 0.6, true);
      ctx.save();
      traceSmooth(ctx, clipPts, true);
      ctx.clip();
      const bw = Math.max(20, maxX - minX), bh = Math.max(20, maxY - minY);
      for (let i = 0; i < blotches; i++) {
        const bx = minX + rand() * bw, by = minY + rand() * bh;
        const br = (0.18 + rand() * 0.34) * Math.max(bw, bh);
        const col = cols[Math.floor(rand() * cols.length)];
        const g = ctx.createRadialGradient(bx, by, br * 0.08, bx, by, br);
        g.addColorStop(0, col);
        g.addColorStop(0.65, col);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = 0.12 + rand() * 0.14;
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function wcStroke(ctx, rawPts, color, width, rand, closed, wobble) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const w = wobble != null ? wobble : 2.2;
    for (let pass = 0; pass < 2; pass++) {
      const jp = organicPoly(rawPts, rand, 36, w * (pass === 0 ? 1 : 1.35), closed);
      traceSmooth(ctx, jp, closed);
      ctx.lineWidth = width * (pass === 0 ? 1 : 0.55);
      ctx.globalAlpha = pass === 0 ? 0.88 : 0.34;
      ctx.stroke();
    }
    ctx.restore();
  }

  function dryCrayon(ctx, x1, y1, x2, y2, color, thickness, rand, alpha) {
    ctx.save();
    ctx.fillStyle = color;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(4, Math.floor(dist / 8));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const x = x1 + (x2 - x1) * t + (rand() - 0.5) * thickness;
      const y = y1 + (y2 - y1) * t + (rand() - 0.5) * thickness;
      if (rand() > 0.25) {
        ctx.globalAlpha = (alpha || 0.22) * (0.5 + rand() * 0.8);
        ctx.beginPath();
        ctx.arc(x, y, 1.2 + rand() * (thickness * 0.38), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function softHalo(ctx, x, y, rx, ry, inner, outer) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / (rx || 1));
    const g = ctx.createRadialGradient(0, 0, rx * 0.04, 0, 0, rx);
    g.addColorStop(0, inner);
    g.addColorStop(0.55, inner.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * 0.45).toFixed(3) + ")"));
    g.addColorStop(1, outer || "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function fillPaperBase(ctx, tint) {
    ctx.fillStyle = tint || "#F6F3EB";
    ctx.fillRect(0, 0, W, H);
  }

  function drawSnow(ctx, rand, count, opts) {
    opts = opts || {};
    const wind = opts.wind != null ? opts.wind : -0.32;
    const t = opts.t || 0;
    const col = opts.color || "#F4F8FA";
    ctx.save();
    for (let i = 0; i < count; i++) {
      const layer = i % 3; // 0 far, 1 mid, 2 near
      const spd = layer === 0 ? 40 : (layer === 1 ? 85 : 145);
      const r = layer === 0 ? 2.2 : (layer === 1 ? 4.2 : 6.8);
      const bx = rand() * W, by = rand() * H;
      const x = ((bx + t * spd * wind * 2.4) % W + W) % W;
      const y = ((by + t * spd) % H + H) % H;
      ctx.fillStyle = col;
      ctx.globalAlpha = layer === 0 ? 0.45 : (layer === 1 ? 0.68 : 0.85);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawSteam(ctx, cx, cy, w, h, rand, opts) {
    opts = opts || {};
    const curls = opts.curls || 3;
    const driftX = opts.driftX || 0;
    const col = opts.color || "rgba(255, 251, 240, 0.56)";
    ctx.save();
    for (let i = 0; i < curls; i++) {
      const ox = cx + (i - (curls - 1) * 0.5) * (w * 0.34);
      const pts = [];
      for (let k = 0; k <= 6; k++) {
        const f = k / 6;
        const sway = Math.sin(f * Math.PI * 2.2 + i * 1.4) * (w * 0.24) + driftX * f;
        pts.push([ox + sway, cy - f * h]);
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = (opts.width || 18) * (1 - i * 0.12);
      ctx.lineCap = "round";
      ctx.globalAlpha = opts.alpha || 0.42;
      traceSmooth(ctx, pts, false);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDust(ctx, rand, count, color) {
    ctx.save();
    ctx.fillStyle = color || "#FFF1BE";
    for (let i = 0; i < count; i++) {
      const x = rand() * W, y = rand() * H;
      const r = 1.6 + rand() * 4.5;
      ctx.globalAlpha = 0.22 + rand() * 0.46;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawGreenTrain(ctx, x, y, scale, rand, litWindows) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // 车体松绿
    wcFill(ctx, wcRect(0, -140, 820, 130), ["#2D5549", "#24473D", "#3A6B5C"], rand, { passes: 3, wobble: 2.5, alpha: 0.82, blotches: 7 });
    // 车顶雪白与暖黄腰线
    wcFill(ctx, wcRect(-6, -152, 832, 16), ["#E8EEF0", "#D6E3E8"], rand, { passes: 2, wobble: 2.0, alpha: 0.88, blotches: 2 });
    wcFill(ctx, wcRect(0, -52, 820, 12), ["#E5BD67", "#D4A84E"], rand, { passes: 2, wobble: 1.2, alpha: 0.86, blotches: 0 });
    wcStroke(ctx, wcRect(0, -140, 820, 130), "#1B332C", 3.2, rand, true, 1.8);
    // 车窗暖灯
    for (let i = 0; i < 9; i++) {
      const wx = 32 + i * 86;
      wcFill(ctx, wcRect(wx, -118, 60, 48), litWindows !== false ? ["#FFE9A6", "#F4C268"] : ["#638496", "#4D6C7D"], rand, { passes: 2, wobble: 1.4, alpha: 0.88, blotches: 2 });
      wcStroke(ctx, wcRect(wx, -118, 60, 48), "#223932", 2.2, rand, true, 1.0);
      if (litWindows !== false) {
        softHalo(ctx, wx + 30, -94, 52, 36, "rgba(255, 226, 146, 0.22)");
      }
    }
    // 车轮与铁轨阴影
    for (let i = 0; i < 6; i++) {
      const cx = 75 + i * 135;
      ctx.fillStyle = "#2A3033"; ctx.beginPath(); ctx.arc(cx, -4, 15, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawWarmLamp(ctx, x, y, rand, radius) {
    ctx.save();
    wcStroke(ctx, [[x, 0], [x, y - 16]], "#3B281B", 4, rand, false, 1.2);
    wcFill(ctx, [[x - 42, y + 6], [x + 42, y + 6], [x + 22, y - 22], [x - 22, y - 22]], ["#8E4D2B", "#6F391D", "#B26B3F"], rand, { passes: 3, wobble: 1.6, alpha: 0.88, blotches: 3 });
    wcStroke(ctx, [[x - 42, y + 6], [x + 42, y + 6], [x + 22, y - 22], [x - 22, y - 22]], "#3E2314", 2.8, rand, true, 1.2);
    softHalo(ctx, x, y + 14, radius || 360, (radius || 360) * 0.82, "rgba(255, 232, 156, 0.44)");
    ctx.fillStyle = "#FFF8DC";
    ctx.beginPath(); ctx.ellipse(x, y + 8, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawTicket(ctx, x, y, w, h, code, rand, style) {
    ctx.save();
    ctx.translate(x, y);
    const isHsr = style === "hsr";
    const bg = isHsr ? ["#C8E2F2", "#AED3EA", "#DFF0FA"] : ["#F9F1DC", "#EDE0BE", "#FFF8E8"];
    wcFill(ctx, wcRect(-w / 2, -h / 2, w, h), bg, rand, { passes: 3, wobble: 1.8, alpha: 0.92, blotches: 3 });
    wcStroke(ctx, wcRect(-w / 2, -h / 2, w, h), isHsr ? "#3B6482" : "#7D6145", 2.8, rand, true, 1.2);
    // 红/蓝车次横线
    wcStroke(ctx, [[-w * 0.42, -h * 0.12], [w * 0.42, -h * 0.12]], isHsr ? "#2C5E8C" : "#C94338", 4.5, rand, false, 1.0);
    ctx.fillStyle = isHsr ? "#1F4463" : "#5A3F2B";
    ctx.font = `bold ${Math.round(h * 0.34)}px "Microsoft YaHei", sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(code || "K2016", 0, h * 0.18);
    ctx.restore();
  }

  function drawNotebook(ctx, x, y, w, h, rand, open) {
    ctx.save();
    ctx.translate(x, y);
    if (open) {
      wcFill(ctx, wcRect(-w / 2, -h / 2, w / 2 - 4, h), ["#FBF5E6", "#F0E5CC"], rand, { passes: 2, wobble: 1.5, alpha: 0.94, blotches: 2 });
      wcFill(ctx, wcRect(4, -h / 2, w / 2 - 4, h), ["#FBF5E6", "#EFE4CA"], rand, { passes: 2, wobble: 1.5, alpha: 0.94, blotches: 2 });
      wcStroke(ctx, wcRect(-w / 2, -h / 2, w, h), "#6E5238", 2.8, rand, true, 1.2);
      wcStroke(ctx, [[0, -h / 2], [0, h / 2]], "#7A5B40", 3.2, rand, false, 1.0);
      // 模拟手写方言笔记行（线条而非杂乱小字）
      for (let i = 0; i < 4; i++) {
        const ly = -h * 0.28 + i * (h * 0.18);
        wcStroke(ctx, [[-w * 0.40, ly], [-w * 0.10, ly]], "#5C4738", 2.2, rand, false, 1.0);
        wcStroke(ctx, [[w * 0.10, ly], [w * 0.38, ly]], "#9E5341", 2.2, rand, false, 1.0);
      }
    } else {
      wcFill(ctx, wcRect(-w / 2, -h / 2, w, h), ["#A67A50", "#8D633E", "#BA8E62"], rand, { passes: 3, wobble: 1.8, alpha: 0.9, blotches: 4 });
      wcStroke(ctx, wcRect(-w / 2, -h / 2, w, h), "#4A301D", 3.0, rand, true, 1.2);
    }
    ctx.restore();
  }

  function drawNoodleBowl(ctx, x, y, s, rand, withSteam) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // 碗投影
    softHalo(ctx, 0, 26, 56, 14, "rgba(48, 28, 16, 0.26)");
    // 粗瓷大碗
    const bowl = [[-54, -8], [54, -8], [42, 24], [24, 34], [-24, 34], [-42, 24]];
    wcFill(ctx, bowl, ["#FAF5E8", "#EAE0CC", "#DFD2B8"], rand, { passes: 3, wobble: 1.4, alpha: 0.94, blotches: 3 });
    wcStroke(ctx, bowl, "#594333", 2.6, rand, true, 1.0);
    // 金黄汤面与葱花
    wcFill(ctx, [[-48, -10], [0, -20], [48, -10], [0, 4]], ["#EBB85E", "#DFA448"], rand, { passes: 2, wobble: 1.2, alpha: 0.9, blotches: 2 });
    wcStroke(ctx, [[-34, -9], [-8, -14], [22, -8]], "#FFF1C4", 4.0, rand, false, 1.4);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = "#5B8F4C";
      ctx.beginPath(); ctx.arc(-22 + i * 11, -10 + (i % 2) * 4, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    if (withSteam !== false) drawSteam(ctx, 0, -24, 64, 110, rand, { curls: 3, width: 12, alpha: 0.45 });
    ctx.restore();
  }

  function drawWinePotAndCups(ctx, x, y, s, rand) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // 陶瓷温酒壶
    const pot = [[-16, -42], [16, -42], [26, -8], [22, 24], [-22, 24], [-26, -8]];
    wcFill(ctx, pot, ["#D5C4A8", "#BFA988", "#E6D8C0"], rand, { passes: 3, wobble: 1.3, alpha: 0.92, blotches: 3 });
    wcStroke(ctx, pot, "#5A4230", 2.4, rand, true, 1.0);
    // 两只小酒杯
    for (const cx of [-46, 46]) {
      wcFill(ctx, wcRect(cx - 11, 2, 22, 22), ["#FAF4E6", "#E8DBC2"], rand, { passes: 2, wobble: 0.8, alpha: 0.9, blotches: 1 });
      wcStroke(ctx, wcRect(cx - 11, 2, 22, 22), "#5C4432", 2.2, rand, true, 0.8);
      ctx.fillStyle = "#E4A84E"; ctx.beginPath(); ctx.ellipse(cx, 3, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // SCENE A: 冬夜 / 黎明老车站外景 × 暖灯小酒馆 (S01, S73)
  // =========================================================================
  function drawStationExterior(ctx, opt) {
    const rand = makeRng(opt.seed || 101);
    const isDawn = opt.phase === "dawn";
    fillPaperBase(ctx, isDawn ? "#FBF4E6" : "#EDF3F6");

    // 天空湿画渐变
    const skyCols = isDawn
      ? ["#E8C69B", "#F3D9B3", "#B9CDD8"]
      : ["#517286", "#76AEC6", "#9EC6D6"];
    wcFill(ctx, wcRect(-40, -40, W + 80, 680), skyCols, rand, { passes: 4, wobble: 6, alpha: 0.56, blotches: 10 });
    if (isDawn) {
      softHalo(ctx, 1480, 320, 680, 420, "rgba(255, 226, 166, 0.65)");
    } else {
      softHalo(ctx, 1360, 480, 560, 360, "rgba(232, 208, 172, 0.32)");
    }

    // 远山与站台轮廓
    wcFill(ctx, [[0, 620], [420, 520], [960, 580], [1540, 495], [1920, 570], [1920, 740], [0, 740]],
      isDawn ? ["#B4BFC4", "#C9C3B8"] : ["#5F7C8C", "#4C6878"], rand, { passes: 3, wobble: 8, alpha: 0.48, blotches: 6 });

    // 雪地与青石广场（锚定 y = 650）
    wcFill(ctx, wcRect(-40, 640, W + 80, 480),
      isDawn ? ["#F5EDE0", "#E7DFCF", "#D7D2C6"] : ["#DDE7EC", "#C9DBE3", "#E8EEF0"],
      rand, { passes: 4, wobble: 6, alpha: 0.72, blotches: 9 });

    // 铁轨
    wcStroke(ctx, [[0, 760], [1920, 690]], "#475963", 5.5, rand, false, 2.0);
    wcStroke(ctx, [[0, 792], [1920, 712]], "#475963", 5.0, rand, false, 2.0);

    // 左侧松绿皮老火车
    drawGreenTrain(ctx, isDawn ? 180 : 60, 748, 0.96, rand, true);
    drawSteam(ctx, isDawn ? 950 : 860, 590, 140, 230, rand, { curls: 4, driftX: 90, width: 32, alpha: 0.44 });

    // 右侧暖灯小酒馆建筑（S01 与 S73 严格固定坐标！）
    const tx = 1140, ty = 340;
    wcFill(ctx, [[tx - 40, ty + 40], [tx + 340, ty - 45], [tx + 720, ty + 40], [tx + 690, ty + 78], [tx - 10, ty + 78]],
      ["#53443C", "#685549", "#E8EEF0"], rand, { passes: 3, wobble: 4, alpha: 0.85, blotches: 5 });
    wcFill(ctx, wcRect(tx, ty + 70, 670, 380), ["#A87C58", "#8F6442", "#BE936D"], rand, { passes: 4, wobble: 4, alpha: 0.82, blotches: 8 });
    wcStroke(ctx, wcRect(tx, ty + 70, 670, 380), "#4B301E", 4.0, rand, true, 2.2);

    // 招牌「小酒馆」暖灯
    wcFill(ctx, wcRect(tx + 170, ty + 96, 260, 64), ["#EBC47D", "#D9A958"], rand, { passes: 3, wobble: 2.2, alpha: 0.9, blotches: 3 });
    wcStroke(ctx, wcRect(tx + 170, ty + 96, 260, 64), "#59371F", 3.2, rand, true, 1.4);
    ctx.fillStyle = "#4A2914";
    ctx.font = 'bold 34px "KaiTi", "STKaiti", serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("小酒馆", tx + 300, ty + 130);

    // 暖黄大木格窗（画心偏右锚点，承接 S01→S02 光斑！）
    const wx = tx + 190, wy = ty + 195, ww = 340, wh = 195;
    softHalo(ctx, wx + ww * 0.5, wy + wh * 0.5, 420, 320, "rgba(255, 224, 140, 0.48)");
    wcFill(ctx, wcRect(wx, wy, ww, wh), ["#FFE79E", "#F7C86A", "#FFF1BF"], rand, { passes: 3, wobble: 2.5, alpha: 0.92, blotches: 5 });
    wcStroke(ctx, wcRect(wx, wy, ww, wh), "#4E2F1B", 5.0, rand, true, 1.8);
    wcStroke(ctx, [[wx + ww / 3, wy], [wx + ww / 3, wy + wh]], "#4E2F1B", 3.5, rand, false, 1.2);
    wcStroke(ctx, [[wx + ww * 2 / 3, wy], [wx + ww * 2 / 3, wy + wh]], "#4E2F1B", 3.5, rand, false, 1.2);
    wcStroke(ctx, [[wx, wy + wh / 2], [wx + ww, wy + wh / 2]], "#4E2F1B", 3.5, rand, false, 1.2);

    // 门与门帘
    wcFill(ctx, wcRect(tx + 46, ty + 195, 110, 255), ["#7A4D30", "#613A22"], rand, { passes: 3, wobble: 2, alpha: 0.88, blotches: 4 });
    wcStroke(ctx, wcRect(tx + 46, ty + 195, 110, 255), "#3C2213", 3.5, rand, true, 1.4);

    // 窗外暖光投射在雪地
    softHalo(ctx, wx + 160, 825, 340, 95, "rgba(255, 214, 128, 0.36)");

    // 远景错落站台旅人剪影
    for (const p of [{ x: 340, y: 805, s: 0.52 }, { x: 470, y: 785, s: 0.46 }, { x: 960, y: 820, s: 0.56 }]) {
      MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "past", x: p.x, y: p.y, scale: p.s, facing: "right", action: "walk", expression: "calm", lighting: "cool_station", seed: 500 + p.x });
    }

    drawSnow(ctx, rand, isDawn ? 22 : 95, { t: opt.t || 0, wind: -0.35 });
  }

  // =========================================================================
  // SCENE B: 2025 春晚后台（暖棕吉他盒 / 化妆台 / 候场小洞桌 / 金红大门）
  // =========================================================================
  function drawBackstage(ctx, opt) {
    const rand = makeRng(opt.seed || 202);
    const mode = opt.mode || "guitar_case_open";
    fillPaperBase(ctx, "#F5EFE3");

    if (mode === "guitar_case_open" || mode === "guitar_case_closed") {
      // 实木桌面斜俯大背景
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#A47349", "#8E5E38", "#BC8B5F"], rand, { passes: 4, wobble: 6, alpha: 0.78, blotches: 10 });
      for (let y = 60; y < H; y += 72) {
        dryCrayon(ctx, 0, y, W, y + (rand() - 0.5) * 16, "#5E3B20", 16, rand, 0.16);
      }
      // 右上暖台灯光斑（精确锚定与 S01 暖窗一致）
      softHalo(ctx, 1340, 320, 740, 560, "rgba(255, 234, 166, 0.55)");

      // 暖棕旧吉他盒（严禁紫色！严格使用暖棕复古皮革！）
      ctx.save();
      ctx.translate(920, 500);
      ctx.rotate(-0.14);
      const casePts = [[-520, -190], [-140, -210], [490, -110], [540, 0], [490, 110], [-140, 210], [-520, 190], [-570, 0]];
      wcFill(ctx, casePts, ["#8A5636", "#6F4226", "#A46B46"], rand, { passes: 4, wobble: 4, alpha: 0.90, blotches: 8 });
      wcStroke(ctx, casePts, "#3E2312", 5.0, rand, true, 2.2);

      if (mode === "guitar_case_open") {
        // 掀开的盒盖（上方暖绒衬里）
        const lidPts = [[-520, -210], [-140, -230], [490, -130], [460, -340], [-160, -410], [-530, -360]];
        wcFill(ctx, lidPts, ["#D9B888", "#C49E68", "#E8CCA0"], rand, { passes: 3, wobble: 3, alpha: 0.88, blotches: 5 });
        wcStroke(ctx, lidPts, "#4A2C19", 4.0, rand, true, 1.8);
        // 盒内静卧复古钴蓝双摇电吉他！
        ctx.save();
        ctx.translate(-120, 10);
        MVCharacters.drawElectricGuitar(ctx, rand, 0.04, 4.8);
        ctx.restore();
      } else {
        // 闭合盒身黄铜搭扣
        for (const bx of [-340, 0, 320]) {
          wcFill(ctx, wcRect(bx - 24, 156, 48, 30), ["#E8C268", "#C89B42"], rand, { passes: 2, wobble: 1, alpha: 0.95, blotches: 1 });
          wcStroke(ctx, wcRect(bx - 24, 156, 48, 30), "#5A3F16", 2.6, rand, true, 0.8);
        }
      }
      ctx.restore();

      // 彩蛋① 手绘旧拨片
      ctx.save();
      ctx.translate(1360, 730);
      const pick = [[0, -44], [38, -22], [32, 20], [0, 48], [-32, 20], [-38, -22]];
      wcFill(ctx, pick, ["#F6E2B3", "#E8C67C"], rand, { passes: 3, wobble: 1.4, alpha: 0.96, blotches: 2 });
      wcStroke(ctx, pick, "#7D562E", 3.0, rand, true, 1.0);
      ctx.fillStyle = "#B84235"; ctx.font = 'bold 26px "KaiTi", serif'; ctx.textAlign = "center"; ctx.fillText("方", 0, 8);
      ctx.restore();

      // 彩蛋②&③ 闭合静物时并排摆放旧车票与方言笔记本
      if (mode === "guitar_case_closed") {
        drawTicket(ctx, 1540, 680, 210, 118, "K2016", rand, "old");
        drawNotebook(ctx, 430, 720, 240, 170, rand, false);
      } else {
        // 右侧边缘红毛呢袖口触及琴颈
        wcFill(ctx, [[1560, 120], [1920, 40], [1920, 280], [1510, 270]], ["#CF3F34", "#B83228", "#E0584A"], rand, { passes: 3, wobble: 3, alpha: 0.92, blotches: 4 });
        wcFill(ctx, [[1440, 175], [1545, 165], [1540, 245], [1445, 240]], ["#FCE4D8", "#F4CCB9"], rand, { passes: 2, wobble: 1.8, alpha: 0.95, blotches: 2 });
      }
      drawDust(ctx, rand, 32, "#FFF2C2");
      return;
    }

    if (mode === "door_reveal") {
      // S42 候场厚重双开门拉开一道炽热金红舞台光缝
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#3B2B24", "#4D372C", "#2C201B"], rand, { passes: 4, wobble: 6, alpha: 0.86, blotches: 8 });
      // 中央刺破暗影的暖金红光缝
      const gapW = 290;
      wcFill(ctx, [[W / 2 - gapW / 2, 120], [W / 2 + gapW / 2, 120], [W / 2 + gapW * 1.15, H], [W / 2 - gapW * 1.15, H]],
        ["#FFF3C4", "#F7C768", "#E26C48"], rand, { passes: 3, wobble: 4, alpha: 0.92, blotches: 6 });
      softHalo(ctx, W / 2, 520, 540, 560, "rgba(255, 224, 146, 0.56)");
      // 左右门板
      wcFill(ctx, wcRect(0, 80, W / 2 - gapW / 2, 960), ["#5A3F32", "#473126"], rand, { passes: 3, wobble: 4, alpha: 0.94, blotches: 5 });
      wcFill(ctx, wcRect(W / 2 + gapW / 2, 80, W / 2 - gapW / 2, 960), ["#5A3F32", "#473126"], rand, { passes: 3, wobble: 4, alpha: 0.94, blotches: 5 });
      wcStroke(ctx, [[W / 2 - gapW / 2, 80], [W / 2 - gapW / 2, H]], "#2A1B14", 6, rand, false, 1.8);
      wcStroke(ctx, [[W / 2 + gapW / 2, 80], [W / 2 + gapW / 2, H]], "#2A1B14", 6, rand, false, 1.8);
      // 背吉他红衣薛之谦剪影迎光伫立（脚在 y=920 安全区内）
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "stage", x: W / 2, y: 920, scale: 2.35, facing: "back", action: "idle", prop: "guitar_back", expression: "determined", lighting: "stage_spotlight", seed: 420 });
      drawDust(ctx, rand, 36, "#FFF3C4");
      return;
    }

    // 化妆间 / 候场桌统一背景（暖米色墙面 + 镜灯 + 实木桌）
    wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#EFE6D5", "#E5D8C1", "#F5EFE3"], rand, { passes: 4, wobble: 6, alpha: 0.78, blotches: 8 });
    // 背景化妆镜与暖灯
    if (mode === "desk_prep" || mode === "mirror_desk") {
      wcFill(ctx, wcRect(1180, 120, 520, 560), ["#F9F4E8", "#E6DFD0"], rand, { passes: 3, wobble: 3, alpha: 0.85, blotches: 4 });
      wcStroke(ctx, wcRect(1180, 120, 520, 560), "#785336", 8, rand, true, 2.0);
      for (let i = 0; i < 6; i++) {
        softHalo(ctx, 1220 + i * 88, 120, 48, 48, "rgba(255, 232, 162, 0.72)");
      }
      // 淡墨倒计时圆钟
      wcStroke(ctx, [[310, 220], [360, 190], [410, 220], [410, 280], [360, 310], [310, 280]], "#7B6A5B", 3.5, rand, true, 1.8);
      wcStroke(ctx, [[360, 250], [360, 214]], "#5E4F42", 3.5, rand, false, 0.8);
      wcStroke(ctx, [[360, 250], [390, 260]], "#B84235", 3.0, rand, false, 0.8);
    }
    softHalo(ctx, 1460, 280, 620, 480, "rgba(255, 226, 152, 0.42)");

    if (mode === "desk_prep") {
      // S03 擦拭吉他 / S04 背起吉他望向车票
      const isS04 = !!opt.slung;
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: isS04 ? 820 : 780, y: 920, scale: isS04 ? 2.55 : 2.85,
        facing: isS04 ? "left" : "right",
        action: isS04 ? "idle" : "pack_guitar",
        prop: isS04 ? "guitar_back" : null,
        expression: "calm", lighting: "warm_tavern", seed: opt.seed || 303
      });
      if (!isS04) {
        // 斜立在实木桌上的钴蓝吉他
        ctx.save(); ctx.translate(1070, 560); MVCharacters.drawElectricGuitar(ctx, rand, -0.95, 2.45); ctx.restore();
      }
      // 前景实木台面
      wcFill(ctx, wcRect(0, 740, W, 340), ["#B57C47", "#9B6637", "#C68F59"], rand, { passes: 3, wobble: 4, alpha: 0.90, blotches: 7 });
      wcStroke(ctx, [[0, 740], [W, 740]], "#59371E", 5.0, rand, false, 2.0);
      drawTicket(ctx, 1340, 820, 150, 82, "K2016", rand, "old");
      drawNotebook(ctx, 1560, 830, 170, 110, rand, false);
    } else if (mode === "mirror_desk") {
      // S37 翻开旧笔记 / S38 对镜练唱
      const isClose = !!opt.close;
      // 实木圆凳（坐姿有实体凳！）
      if (!isClose) {
        wcFill(ctx, wcRect(720, 770, 220, 170), ["#7E4E2D", "#633A1E"], rand, { passes: 2, wobble: 2, alpha: 0.9, blotches: 2 });
      }
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: isClose ? 960 : 840, y: isClose ? 1055 : 915, scale: isClose ? 3.55 : 2.72,
        facing: isClose ? "front" : "left",
        action: isClose ? "adjust_glasses" : "sit_table",
        expression: isClose ? "singing" : "calm", lighting: "warm_tavern", seed: opt.seed || 370
      });
      if (!isClose) {
        // 前景桌面遮挡腰部以下 + 正向朝向薛之谦的摊开方言笔记本
        wcFill(ctx, wcRect(0, 795, W, 285), ["#B57C47", "#9C6738", "#C8925C"], rand, { passes: 3, wobble: 4, alpha: 0.94, blotches: 7 });
        wcStroke(ctx, [[0, 795], [W, 795]], "#59371E", 5.0, rand, false, 2.0);
        drawNotebook(ctx, 730, 865, 250, 118, rand, true);
      }
    } else if (mode === "hole_desk") {
      // S41 致敬参考图 1 & 2：后台候场木桌「紧张正经 → 发现桌面小木洞笑场」
      softHalo(ctx, 960, 440, 560, 390, "rgba(176, 224, 236, 0.42)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: 960, y: 925, scale: 2.95, facing: "front",
        action: opt.excited ? "excited_desk" : "nervous_desk",
        expression: opt.excited ? "happy" : "shy",
        lighting: "warm_tavern", seed: 410
      });
      // 前景候场木桌沿（露出完整红衣外套与扒桌小手！）+ 那个标志性的小木疤洞！
      wcFill(ctx, wcRect(0, 800, W, 280), ["#C4905B", "#A97542", "#D5A36E"], rand, { passes: 3, wobble: 4, alpha: 0.94, blotches: 6 });
      wcStroke(ctx, [[0, 800], [W, 800]], "#5B381E", 6.0, rand, false, 2.0);
      // 桌沿小圆洞
      ctx.fillStyle = "#3E2616"; ctx.beginPath(); ctx.ellipse(760, 855, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
      wcStroke(ctx, [[738, 855], [760, 842], [782, 855], [760, 868]], "#6B4326", 2.5, rand, true, 0.8);
    }
    drawDust(ctx, rand, 24, "#FFF1BE");
  }

  // =========================================================================
  // SCENE C: 2016/2025 小酒馆室内（共享固定世界坐标锚点！）
  // =========================================================================
  function drawTavernBackdrop(ctx, rand, opt) {
    const dusk = opt.dusk || 0; // 0 = 暮夜, 0.5 = 夕阳转暮, 1 = 深雪夜, -1 = 黎明
    fillPaperBase(ctx, "#F3E8D3");
    // 暖木墙面
    wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#D4A978", "#BA8C5A", "#E3BC8E"], rand, { passes: 4, wobble: 6, alpha: 0.72, blotches: 10 });
    // 左侧灶台/木柜台远景结构
    wcFill(ctx, wcRect(0, 440, 420, 460), ["#8A5A37", "#704628"], rand, { passes: 3, wobble: 3, alpha: 0.78, blotches: 4 });
    // 右壁 3×2 大木格玻璃窗（固定世界坐标，透出冷蓝站台与绿皮火车！）
    const wx = opt.winX != null ? opt.winX : 960;
    const wy = opt.winY != null ? opt.winY : 120;
    const ww = opt.winW != null ? opt.winW : 880;
    const wh = opt.winH != null ? opt.winH : 510;

    const outSky = dusk === -1 ? ["#F0CFA2", "#C7D8E0"]
      : (dusk >= 0.8 ? ["#365264", "#4D6D80"] : (dusk > 0.2 ? ["#C9967B", "#6D8FA3"] : ["#5B859C", "#7BAEC4"]));
    wcFill(ctx, wcRect(wx, wy, ww, wh), outSky, rand, { passes: 3, wobble: 3, alpha: 0.90, blotches: 6 });

    // 窗外绿皮火车（若经过或停靠）
    if (opt.trainOutside !== false) {
      ctx.save();
      ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
      drawGreenTrain(ctx, wx + (opt.trainShift || 40), wy + wh - 40, 0.95, rand, true);
      if (opt.clockOutside) {
        // 窗外站台大挂钟（S29 天色将晚）
        const cx = wx + ww - 130, cy = wy + 125;
        wcFill(ctx, [[cx - 54, cy], [cx, cy - 54], [cx + 54, cy], [cx, cy + 54]], ["#FAF4E2", "#EDE0BE"], rand, { passes: 2, wobble: 2, alpha: 0.95, blotches: 1 });
        wcStroke(ctx, [[cx - 54, cy], [cx, cy - 54], [cx + 54, cy], [cx, cy + 54]], "#3A4E5A", 4, rand, true, 1.5);
        wcStroke(ctx, [[cx, cy], [cx, cy - 34]], "#2B3A42", 4, rand, false, 0.5);
        wcStroke(ctx, [[cx, cy], [cx + 26, cy + 10]], "#B54135", 3.5, rand, false, 0.5);
      }
      drawSnow(ctx, rand, dusk >= 0.8 ? 85 : 42, { wind: -0.35, t: opt.t || 0 });
      ctx.restore();
    }
    // 窗框木格
    wcStroke(ctx, wcRect(wx, wy, ww, wh), "#4E2F1B", 10, rand, true, 2.2);
    wcStroke(ctx, [[wx + ww / 3, wy], [wx + ww / 3, wy + wh]], "#4E2F1B", 7, rand, false, 1.4);
    wcStroke(ctx, [[wx + ww * 2 / 3, wy], [wx + ww * 2 / 3, wy + wh]], "#4E2F1B", 7, rand, false, 1.4);
    wcStroke(ctx, [[wx, wy + wh / 2], [wx + ww, wy + wh / 2]], "#4E2F1B", 7, rand, false, 1.4);

    // 暖黄吊灯
    drawWarmLamp(ctx, opt.lampX != null ? opt.lampX : 760, 150, rand, 520);
  }

  function drawForegroundTable(ctx, y, rand, props) {
    props = props || {};
    wcFill(ctx, wcRect(-20, y, W + 40, H - y + 40), ["#B37945", "#9B6535", "#C68E58"], rand, { passes: 4, wobble: 4, alpha: 0.95, blotches: 8 });
    for (let ly = y + 32; ly < H; ly += 48) {
      dryCrayon(ctx, 0, ly, W, ly + (rand() - 0.5) * 10, "#5B381D", 12, rand, 0.16);
    }
    wcStroke(ctx, [[0, y], [W, y]], "#533219", 6.0, rand, false, 2.0);
    if (props.wine) drawWinePotAndCups(ctx, props.wineX || 960, y + 44, props.wineScale || 1.15, rand);
    if (props.ticket) drawTicket(ctx, props.ticketX || 1150, y + 72, 138, 76, "K2016", rand, "old");
    if (props.noodles) {
      drawNoodleBowl(ctx, props.noodleX1 || 790, y + 48, 1.15, rand, true);
      if (props.twoNoodles) drawNoodleBowl(ctx, props.noodleX2 || 1140, y + 48, 1.15, rand, true);
    }
    if (props.notebook) drawNotebook(ctx, props.nbX || 1180, y + 66, 220, 112, rand, true);
  }

  function drawTavernInterior(ctx, opt) {
    const rand = makeRng(opt.seed || 300);
    const mode = opt.mode || "table";

    if (mode === "window_peek" || mode === "dawn_window") {
      // S05 霜花木格窗融开 / S74 黎明窗面「方」字与迎客
      drawTavernBackdrop(ctx, rand, { dusk: mode === "dawn_window" ? -1 : 0, winX: 1200, winW: 640 });
      if (mode === "dawn_window") {
        MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "stage", x: 1220, y: 890, scale: 2.25, facing: "left", action: "wave", expression: "happy", lighting: "warm_tavern", seed: 741 });
        MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "stage", x: 640, y: 900, scale: 2.25, facing: "right", action: "walk", expression: "happy", lighting: "warm_tavern", seed: 742 });
      }
      // 前景结霜玻璃与木格遮罩
      wcFill(ctx, wcRect(0, 0, W, H), mode === "dawn_window" ? ["rgba(246,236,214,0.22)"] : ["rgba(202,226,238,0.58)"], rand, { passes: 2, wobble: 6, alpha: 0.45, blotches: 4 });
      if (mode === "window_peek") {
        softHalo(ctx, 960, 500, 420, 340, "rgba(255, 232, 162, 0.62)");
      } else {
        // 淡淡的「方」字水痕在晨光中微闪（彩蛋⑥闭环！）
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.strokeStyle = "#FFF7DF"; ctx.lineWidth = 10; ctx.lineCap = "round";
        wcStroke(ctx, [[945, 345], [965, 385]], "#FFF5D6", 9, rand, false, 2);
        wcStroke(ctx, [[855, 415], [1065, 410]], "#FFF5D6", 9, rand, false, 2);
        wcStroke(ctx, [[955, 415], [940, 520], [875, 595]], "#FFF5D6", 9, rand, false, 2);
        wcStroke(ctx, [[945, 480], [1025, 485], [1005, 585], [970, 565]], "#FFF5D6", 9, rand, false, 2);
        ctx.restore();
      }
      // 前景粗木格
      wcStroke(ctx, [[640, 0], [640, H]], "#4B2E1B", 24, rand, false, 2.2);
      wcStroke(ctx, [[1280, 0], [1280, H]], "#4B2E1B", 24, rand, false, 2.2);
      wcStroke(ctx, [[0, 540], [W, 540]], "#4B2E1B", 24, rand, false, 2.2);
      return;
    }

    if (mode === "window_fang") {
      // S13 霜雾窗玻璃前景「方」字特写 + 窗后双人灿笑
      drawTavernBackdrop(ctx, rand, { dusk: 0, winX: 140, winY: 60, winW: 1640, winH: 880 });
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 740, y: 950, scale: 2.85, facing: "front", action: "talk_gesture", expression: "happy", lighting: "warm_tavern", seed: 131 });
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 1220, y: 950, scale: 2.75, facing: "front", action: "sit_table", expression: "happy", lighting: "warm_tavern", seed: 132 });
      // 半透明雾玻璃前景层
      wcFill(ctx, wcRect(0, 0, W, H), ["#DCEAF0", "#EBF3F7"], rand, { passes: 2, wobble: 6, alpha: 0.44, blotches: 5 });
      // 手指在霜雾上画出的歪扭「方」字 + 滑落水珠！
      wcStroke(ctx, [[935, 250], [965, 310]], "#4E6F82", 16, rand, false, 3);
      wcStroke(ctx, [[805, 355], [1115, 345]], "#4E6F82", 16, rand, false, 3);
      wcStroke(ctx, [[945, 355], [920, 510], [820, 625]], "#4E6F82", 16, rand, false, 3);
      wcStroke(ctx, [[935, 455], [1055, 465], [1025, 615], [970, 585]], "#4E6F82", 16, rand, false, 3);
      // 融化水珠滑过痕迹
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath(); ctx.ellipse(1042, 545, 11, 22, 0.1, 0, Math.PI * 2); ctx.fill();
      return;
    }

    if (mode === "ticket_macro") {
      // S15 微距桌面：茶杯底压平 K2016 旧车票
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#AE7543", "#945F33", "#C28A56"], rand, { passes: 4, wobble: 6, alpha: 0.85, blotches: 8 });
      softHalo(ctx, 960, 460, 640, 480, "rgba(255, 226, 152, 0.45)");
      drawTicket(ctx, 910, 520, 620, 340, "K2016 · 远方", rand, "old");
      // 粗瓷茶杯压在车票右上角
      wcFill(ctx, [[1090, 290], [1280, 290], [1260, 500], [1110, 500]], ["#FAF4E6", "#E3D6BE"], rand, { passes: 3, wobble: 2, alpha: 0.94, blotches: 3 });
      wcStroke(ctx, [[1090, 290], [1280, 290], [1260, 500], [1110, 500]], "#5E4532", 4.0, rand, true, 1.4);
      drawSteam(ctx, 1185, 280, 120, 210, rand, { curls: 3, driftX: -90, width: 26, alpha: 0.52 });
      return;
    }

    if (mode === "bag_macro") {
      // S18 木凳旁旧帆布行囊敞开露乐谱、围巾、口琴 + 手拉合黄铜拉链
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#8E6443", "#775032", "#A47855"], rand, { passes: 4, wobble: 6, alpha: 0.82, blotches: 8 });
      softHalo(ctx, 960, 480, 620, 440, "rgba(255, 226, 152, 0.36)");
      // 旧帆布行囊
      const bag = [[430, 340], [1460, 340], [1510, 820], [390, 820]];
      wcFill(ctx, bag, ["#B08B5A", "#967245", "#C59F6D"], rand, { passes: 4, wobble: 5, alpha: 0.92, blotches: 8 });
      wcStroke(ctx, bag, "#4B341E", 5.5, rand, true, 2.2);
      // 敞口露出五线谱手稿、红格围巾、银色口琴
      wcFill(ctx, [[560, 230], [920, 250], [900, 420], [540, 400]], ["#FBF5E6", "#ECE1C8"], rand, { passes: 2, wobble: 2, alpha: 0.95, blotches: 2 });
      for (let i = 0; i < 5; i++) wcStroke(ctx, [[585, 275 + i * 16], [875, 288 + i * 16]], "#64503E", 2.0, rand, false, 0.8);
      wcFill(ctx, [[960, 250], [1280, 270], [1260, 410], [950, 400]], ["#C8493C", "#A8362B"], rand, { passes: 3, wobble: 2.5, alpha: 0.92, blotches: 3 });
      wcFill(ctx, wcRect(1260, 330, 150, 48), ["#D8DFE4", "#AEB9C2"], rand, { passes: 2, wobble: 1, alpha: 0.94, blotches: 1 });
      // 黄铜拉链线
      wcStroke(ctx, [[450, 420], [1440, 420]], "#E4BE62", 10, rand, false, 1.8);
      wcFill(ctx, wcRect(1140, 392, 52, 62), ["#F2CF72", "#C49538"], rand, { passes: 2, wobble: 1, alpha: 0.96, blotches: 1 });
      return;
    }

    if (mode === "noodle_stove") {
      // S22 灶台滚烫热汤面微距 + 老板娘端面
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#B88656", "#9D6C40", "#CA9A68"], rand, { passes: 4, wobble: 6, alpha: 0.82, blotches: 8 });
      softHalo(ctx, 960, 520, 620, 460, "rgba(255, 234, 168, 0.52)");
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "past", x: 1380, y: 940, scale: 2.65, facing: "left", action: "idle", expression: "happy", lighting: "warm_tavern", seed: 221 });
      drawNoodleBowl(ctx, 840, 610, 4.2, rand, true);
      return;
    }

    if (mode === "tv_watch") {
      // S60 千里外 2025 除夕小酒馆：墙角复古电视正播春晚红衣舞台（屏幕斜朝老板娘），老板娘拭泪笑望
      drawTavernBackdrop(ctx, rand, { dusk: 1, winX: 1120, winW: 720 });
      // 左侧木架与复古电视机（朝向右侧老板娘！）
      wcFill(ctx, wcRect(180, 240, 420, 310), ["#6F472B", "#58361F"], rand, { passes: 3, wobble: 3, alpha: 0.92, blotches: 4 });
      wcStroke(ctx, wcRect(180, 240, 420, 310), "#321D10", 5, rand, true, 1.8);
      // 电视屏幕（缩略红衣春晚舞台！）
      wcFill(ctx, wcRect(220, 275, 310, 235), ["#3D2820", "#C94338", "#FFE69E"], rand, { passes: 3, wobble: 2, alpha: 0.92, blotches: 4 });
      softHalo(ctx, 375, 390, 220, 170, "rgba(255, 224, 152, 0.36)");
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "stage", x: 375, y: 495, scale: 0.82, facing: "front", action: "mic_sing_stand", expression: "singing", lighting: "stage_spotlight", seed: 601 });
      // 老板娘站柜台旁抬头望电视拭泪笑
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "stage", x: 1120, y: 920, scale: 2.65, facing: "left", action: "wipe_tear", expression: "teary_smile", lighting: "warm_tavern", seed: 602 });
      drawForegroundTable(ctx, 810, rand, { wine: true, wineX: 980, wineScale: 0.9 });
      return;
    }

    // 主小酒馆共享室内空间（entrance / overview / table / table_zhao / table_xue / stand_pack）
    drawTavernBackdrop(ctx, rand, { dusk: opt.dusk || 0, trainOutside: opt.trainOutside !== false, trainShift: opt.trainShift || 40, clockOutside: !!opt.clockOutside, t: opt.t || 0 });

    if (mode === "entrance") {
      // S06 玄关棉门帘推开，薛之谦入屋，老板娘柜台迎客
      wcFill(ctx, wcRect(80, 120, 260, 740), ["#C4A882", "#AD8F68"], rand, { passes: 3, wobble: 4, alpha: 0.88, blotches: 5 });
      wcStroke(ctx, wcRect(80, 120, 260, 740), "#5E432C", 4, rand, true, 1.8);
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "past", x: 1320, y: 830, scale: 2.15, facing: "left", action: "wave", expression: "happy", lighting: "warm_tavern", seed: 61 });
      // 前景实木柜台遮挡老板娘下半身
      wcFill(ctx, wcRect(1040, 680, 860, 260), ["#8E5B37", "#734627"], rand, { passes: 3, wobble: 3, alpha: 0.94, blotches: 5 });
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 560, y: 920, scale: 2.35, facing: "right", action: "walk", expression: "calm", lighting: "warm_tavern", seed: 62 });
      drawSnow(ctx, rand, 18, { wind: 0.45 });
    } else if (mode === "overview") {
      // S07 斜俯全景：建立三桌 + 柜台 + 窗外绿皮车完整空间坐标！
      // 地板
      wcFill(ctx, wcRect(0, 620, W, 460), ["#9B6B43", "#855935", "#AF7C52"], rand, { passes: 3, wobble: 4, alpha: 0.85, blotches: 6 });
      // 远景老板娘
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "past", x: 260, y: 760, scale: 1.42, facing: "right", action: "idle", expression: "happy", lighting: "warm_tavern", seed: 71 });
      // 邻桌女旅人
      MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "past", x: 590, y: 810, scale: 1.48, facing: "right", action: "sit_table", expression: "calm", lighting: "warm_tavern", seed: 72 });
      wcFill(ctx, wcRect(560, 725, 190, 95), ["#A8713F", "#8E5B2E"], rand, { passes: 2, wobble: 2, alpha: 0.94, blotches: 2 });
      // 靠窗主桌：赵英俊坐左 + 倚凳蓝色吉他 + 走近的薛之谦
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 1180, y: 880, scale: 1.75, facing: "right", action: "sit_table", expression: "happy", lighting: "warm_tavern", seed: 73 });
      ctx.save(); ctx.translate(1065, 760); MVCharacters.drawElectricGuitar(ctx, rand, -1.25, 1.35); ctx.restore();
      wcFill(ctx, wcRect(1190, 760, 260, 120), ["#B37945", "#9B6535"], rand, { passes: 3, wobble: 2, alpha: 0.95, blotches: 3 });
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 960, y: 900, scale: 1.78, facing: "right", action: "walk", expression: "calm", lighting: "warm_tavern", seed: 74 });
    } else if (mode === "stand_pack") {
      // S19 前景赵英俊起身背吉他拎行囊，中后景女旅人起身背包
      wcFill(ctx, wcRect(0, 650, W, 430), ["#9B6B43", "#855935"], rand, { passes: 3, wobble: 4, alpha: 0.85, blotches: 5 });
      MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "past", x: 1380, y: 860, scale: 1.85, facing: "right", action: "carry_backpack", prop: "backpack", expression: "calm", lighting: "warm_tavern", seed: 191 });
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 740, y: 925, scale: 2.38, facing: "right", action: "pack_guitar", prop: "guitar_back", expression: "determined", lighting: "warm_tavern", seed: 192 });
    } else if (mode === "table_zhao") {
      // S10 / S14 赵英俊中近景（左侧坐姿，完整露出上半身与说话/指远手势！）
      MVCharacters.drawCharacter(ctx, {
        id: "zhao", outfit: "past", x: 760, y: 960, scale: 3.05,
        facing: opt.zhaoFacing || "right",
        action: opt.zhaoAction || "talk_gesture",
        expression: opt.zhaoExpr || "happy", lighting: "warm_tavern", seed: opt.seed || 100
      });
      drawForegroundTable(ctx, 815, rand, { wine: true, wineX: 1140, ticket: true, ticketX: 1360 });
      if (opt.curvedSteam) drawSteam(ctx, 1020, 760, 260, 320, rand, { curls: 4, driftX: 280, width: 28, alpha: 0.50 });
    } else if (mode === "table_xue") {
      // S11 / S23 / S25 / S26 薛之谦中近景（右侧坐姿朝左，完整展现扶镜/写字/吃面动作！）
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "past", x: opt.xueX || 1150, y: opt.xueY || 960, scale: opt.xueScale || 3.05,
        facing: "left",
        action: opt.xueAction || "listen_chin",
        prop: opt.xueProp || null,
        expression: opt.xueExpr || "calm", lighting: "warm_tavern", seed: opt.seed || 110
      });
      drawForegroundTable(ctx, 815, rand, {
        noodles: !!opt.noodles, noodleX1: 860,
        notebook: !!opt.notebook, nbX: 1020,
        wine: !opt.notebook
      });
    } else {
      // 标准靠窗主桌双人/群像（S08/S09/S12/S17/S24/S27/S28/S29）
      // 固定实木长凳（坐姿绝不悬空！）
      wcFill(ctx, wcRect(470, 770, 210, 170), ["#7E4E2D", "#633A1E"], rand, { passes: 2, wobble: 2, alpha: 0.88, blotches: 2 });
      wcFill(ctx, wcRect(1230, 770, 210, 170), ["#7E4E2D", "#633A1E"], rand, { passes: 2, wobble: 2, alpha: 0.88, blotches: 2 });
      // 倚凳钴蓝电吉他（赵英俊身侧固定资产）
      ctx.save(); ctx.translate(455, 675); MVCharacters.drawElectricGuitar(ctx, rand, -1.22, 1.85); ctx.restore();

      if (opt.showBoss) {
        MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "past", x: 960, y: 845, scale: 2.02, facing: "front", action: "idle", expression: "happy", lighting: "warm_tavern", seed: 241 });
      }
      if (opt.showTraveler) {
        MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "past", x: 295, y: 865, scale: 1.88, facing: "right", action: "sit_table", expression: "happy", lighting: "warm_tavern", seed: 271 });
      }
      const zScale = opt.wide ? 2.15 : 2.55;
      const xScale = opt.wide ? 2.15 : 2.55;
      MVCharacters.drawCharacter(ctx, {
        id: "zhao", outfit: "past",
        x: opt.wide ? 620 : 665, y: opt.wide ? 915 : 925, scale: zScale,
        facing: "right", action: opt.zhaoAction || "sit_table", prop: opt.zhaoProp || null,
        expression: opt.zhaoExpr || "happy", lighting: opt.wide && opt.dusk >= 0.8 ? "dusk_backlight" : "warm_tavern", seed: (opt.seed || 90) + 1
      });
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "past",
        x: opt.xueStanding ? 1360 : (opt.wide ? 1120 : 1255), y: opt.xueStanding ? 915 : (opt.wide ? 915 : 925), scale: opt.xueStanding ? 2.38 : xScale,
        facing: "left", action: opt.xueAction || "sit_table", prop: opt.xueProp || null,
        expression: opt.xueExpr || "happy", lighting: opt.wide && opt.dusk >= 0.8 ? "dusk_backlight" : "warm_tavern", seed: (opt.seed || 90) + 2
      });
      // 前景实木桌面严实遮挡坐姿腰部与双腿，且完整展现上半身举杯/吃面/斟酒交互！
      drawForegroundTable(ctx, opt.wide ? 820 : 810, rand, {
        wine: true, wineX: opt.wide ? 870 : 960,
        ticket: true, ticketX: opt.wide ? 1030 : 1140,
        noodles: !!opt.noodles, twoNoodles: !!opt.noodles, noodleX1: 810, noodleX2: 1110
      });
      if (opt.trainFlash) {
        // S12 绿皮车鸣笛掠过的暖黄车窗光束
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        wcFill(ctx, [[520, 0], [820, 0], [640, H], [340, H]], ["rgba(255,232,162,0.28)"], rand, { passes: 1, wobble: 4, alpha: 0.4, blotches: 0 });
        wcFill(ctx, [[1120, 0], [1420, 0], [1240, H], [940, H]], ["rgba(255,232,162,0.24)"], rand, { passes: 1, wobble: 4, alpha: 0.4, blotches: 0 });
        ctx.restore();
      }
    }
  }

  // =========================================================================
  // SCENE D: 2016 雪夜老车站月台（双排纵深 / 车门挥别 / 孤灯目送）
  // =========================================================================
  function drawPlatformSnow(ctx, opt) {
    const rand = makeRng(opt.seed || 400);
    const mode = opt.mode || "walk_crowd";
    fillPaperBase(ctx, "#E4EEF2");

    // 冷蓝雪夜天空
    wcFill(ctx, wcRect(-40, -40, W + 80, 740), ["#4C6878", "#6B96AC", "#8EB8CA"], rand, { passes: 4, wobble: 6, alpha: 0.65, blotches: 9 });
    // 固定地平线 y = 68% (~734px)
    wcFill(ctx, wcRect(-40, 710, W + 80, 400), ["#D4E2E8", "#E6EFF2", "#C0D4DD"], rand, { passes: 4, wobble: 5, alpha: 0.82, blotches: 8 });

    // 站台孤灯
    for (const lx of [360, 1460]) {
      wcStroke(ctx, [[lx, 170], [lx, 740]], "#3B4F5C", 11, rand, false, 1.8);
      softHalo(ctx, lx, 195, 290, 240, "rgba(255, 224, 146, 0.45)");
      ctx.fillStyle = "#FFF6D4"; ctx.beginPath(); ctx.arc(lx, 195, 16, 0, Math.PI * 2); ctx.fill();
    }

    if (mode === "walk_crowd") {
      // S21 双排纵深错落：后排远处绿皮车+旅客 → 中排赵英俊与薛之谦 → 前排近景大比例旅人！
      drawGreenTrain(ctx, 880, 710, 0.78, rand, true);
      // 后排（0.72×）
      for (const bx of [220, 560, 1180, 1620]) {
        MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "past", x: bx, y: 745, scale: 1.05, facing: "right", action: "walk", expression: "calm", lighting: "cool_station", seed: 210 + bx });
      }
      // 中排主角（1.0×，脚落 y=880 安全区内）
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 820, y: 880, scale: 1.82, facing: "right", action: "guitar_sling_walk", prop: "guitar_back", expression: "determined", lighting: "cool_station", seed: 211 });
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 1030, y: 885, scale: 1.82, facing: "right", action: "walk", expression: "determined", lighting: "cool_station", seed: 212 });
      // 前排近景错身旅人（边缘半身，绝不挡主角脸）
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "past", x: 185, y: 975, scale: 2.35, facing: "right", action: "walk", expression: "calm", lighting: "cool_station", seed: 213 });
      MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "past", x: 1740, y: 975, scale: 2.35, facing: "left", action: "carry_backpack", expression: "calm", lighting: "cool_station", seed: 214 });
    } else if (mode === "train_door_wave") {
      // S31 绿皮车门台阶：赵英俊稳立车门框内朝左挥手（头顶留足门框空间！）+ 登车双排旅客
      drawGreenTrain(ctx, 640, 835, 1.85, rand, true);
      // 车厢暖门入口（高大完整车门框）
      wcFill(ctx, wcRect(1020, 330, 290, 470), ["#FFE8A2", "#EFC068"], rand, { passes: 3, wobble: 2.5, alpha: 0.90, blotches: 4 });
      wcStroke(ctx, wcRect(1020, 330, 290, 470), "#1F362F", 7, rand, true, 1.8);
      // 铁台阶实体支撑
      wcFill(ctx, wcRect(1000, 795, 330, 44), ["#3B4A4F", "#2B373B"], rand, { passes: 2, wobble: 1.5, alpha: 0.94, blotches: 1 });
      // 后排旅客
      MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "past", x: 540, y: 855, scale: 1.62, facing: "right", action: "walk", expression: "calm", lighting: "cool_station", seed: 311 });
      // 赵英俊站稳踏板挥别（背吉他，完整收纳在门框内）
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 1165, y: 805, scale: 1.88, facing: "left", action: "wave", prop: "guitar_back", expression: "teary_smile", lighting: "warm_tavern", seed: 312 });
    } else if (mode === "platform_wave") {
      // S32 月台反打：年轻薛之谦在左朝右目送挥手 + 滚滚白汽漫入
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 760, y: 925, scale: 2.65, facing: "right", action: "wave", expression: "sad", lighting: "cool_station", seed: 321 });
      // 右侧漫过的滚滚列车白汽
      drawSteam(ctx, 1480, 760, 420, 620, rand, { curls: 5, driftX: -260, width: 88, alpha: 0.56 });
    } else if (mode === "train_depart") {
      // S33 大远景纵深铁轨：远去暖窗列车 + 孤灯下薛之谦纤细背影
      wcStroke(ctx, [[1200, 725], [1680, 1080]], "#475E6B", 6, rand, false, 1.8);
      wcStroke(ctx, [[1160, 725], [1420, 1080]], "#475E6B", 6, rand, false, 1.8);
      drawGreenTrain(ctx, 1060, 722, 0.42, rand, true);
      softHalo(ctx, 1230, 680, 190, 90, "rgba(255, 224, 142, 0.42)");
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 640, y: 910, scale: 1.75, facing: "back", action: "idle", expression: "calm", lighting: "cool_station", seed: 331 });
    }
    drawSnow(ctx, rand, 85, { wind: -0.32, t: opt.t || 0 });
  }

  // =========================================================================
  // SCENE E: 晚霞天台矮墙 · 暖色手绘水彩波浪回忆框画中画 (S35, S36)
  // =========================================================================
  function drawRooftopMemory(ctx, opt) {
    const rand = makeRng(opt.seed || 350);
    const zoom = opt.zoom || 1.0;

    // 底层柔焦 2025 舞台暖暗底（保持画中画语境）
    fillPaperBase(ctx, "#2C2320");
    wcFill(ctx, wcRect(0, 0, W, H), ["#3B2B26", "#2D211D", "#4E382F"], rand, { passes: 3, wobble: 6, alpha: 0.85, blotches: 6 });
    softHalo(ctx, 960, 520, 820, 540, "rgba(176, 220, 234, 0.34)");

    // 致敬参考图 3：淡青 + 暖金手绘波浪回忆框！
    const framePts = [];
    const rx = 740, ry = 435;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const wave = 1 + Math.sin(a * 6) * 0.045;
      framePts.push([960 + Math.cos(a) * rx * wave, 490 + Math.sin(a) * ry * wave]);
    }

    ctx.save();
    traceSmooth(ctx, framePts, true);
    ctx.clip();

    // 框内缩放（S35 -> S36 严格连续推近！）
    ctx.save();
    ctx.translate(960, 490);
    ctx.scale(zoom, zoom);
    ctx.translate(-960, -490);

    // 橘粉晚霞与淡青水彩天际
    wcFill(ctx, wcRect(120, 20, 1680, 960), ["#F3C796", "#F8DCB2", "#A9D2E0"], rand, { passes: 4, wobble: 6, alpha: 0.90, blotches: 8 });
    softHalo(ctx, 560, 240, 520, 340, "rgba(255, 224, 152, 0.56)");
    // 远景城市剪影与飞鸟
    wcFill(ctx, [[180, 620], [320, 520], [450, 560], [640, 480], [880, 570], [1160, 500], [1420, 550], [1740, 510], [1740, 740], [180, 740]],
      ["#93A8B4", "#A9B4B8"], rand, { passes: 2, wobble: 4, alpha: 0.42, blotches: 3 });

    // 实体水泥天台矮墙（臀部稳压墙沿、双腿自然悬垂在墙外！还原参考图 3）
    wcFill(ctx, wcRect(120, 655, 1680, 330), ["#C5C2BA", "#ABA79E", "#D6D2C9"], rand, { passes: 3, wobble: 4, alpha: 0.94, blotches: 6 });
    wcStroke(ctx, [[120, 655], [1800, 655]], "#6E6B64", 6.5, rand, false, 2.0);

    // 左赵右薛并肩坐于矮墙（sit_ledge 臀部稳压 y=655 墙沿，双腿自然悬垂！）
    MVCharacters.drawCharacter(ctx, {
      id: "zhao", outfit: "past", x: 760, y: 795, scale: 2.38,
      facing: zoom > 1.2 ? "right" : "front",
      action: zoom > 1.2 ? "guitar_strum" : "sit_ledge",
      prop: "guitar_play", expression: "happy", lighting: "dusk_backlight", seed: 351
    });
    MVCharacters.drawCharacter(ctx, {
      id: "xue", outfit: "past", x: 1160, y: 795, scale: 2.35,
      facing: zoom > 1.2 ? "left" : "front",
      action: "sit_ledge", expression: zoom > 1.2 ? "determined" : "happy", lighting: "dusk_backlight", seed: 352
    });

    ctx.restore();
    ctx.restore();

    // 描绘回忆框柔和水彩墨线边框 + 右下小气泡圈
    wcStroke(ctx, framePts, "#5E728A", 7.0, rand, true, 3.0);
    wcStroke(ctx, [[1560, 825], [1592, 810], [1612, 835], [1585, 860]], "#5E728A", 5.5, rand, true, 1.5);
    wcStroke(ctx, [[1655, 875], [1675, 866], [1686, 882], [1668, 894]], "#5E728A", 4.5, rand, true, 1.2);
  }

  // =========================================================================
  // SCENE F: 演播厅长廊 / 现代高铁站与车厢 / 清晨老街 / 排练室 / 除夕灯笼街
  // =========================================================================
  function drawCityAndTravel(ctx, opt) {
    const rand = makeRng(opt.seed || 500);
    const mode = opt.mode || "corridor";

    if (mode === "corridor" || mode === "corridor_close") {
      // S43 / S46 2025 演播厅灯光长廊跟拍
      fillPaperBase(ctx, "#3A2C27");
      wcFill(ctx, wcRect(0, 0, W, 740), ["#4C3932", "#3B2B25", "#61473C"], rand, { passes: 4, wobble: 5, alpha: 0.88, blotches: 7 });
      // 反光长廊地面
      wcFill(ctx, wcRect(0, 740, W, 340), ["#5A4338", "#47342B", "#6D5245"], rand, { passes: 3, wobble: 4, alpha: 0.92, blotches: 5 });
      // 等距顶灯与光柱
      for (let lx = 240; lx < W; lx += 380) {
        softHalo(ctx, lx, 160, 210, 440, "rgba(255, 224, 150, 0.36)");
        wcFill(ctx, wcRect(lx - 55, 80, 110, 22), ["#FFF4C9", "#F5CB70"], rand, { passes: 2, wobble: 1, alpha: 0.92, blotches: 0 });
      }
      // 远方舞台入口炽热暖金光
      softHalo(ctx, 1840, 480, 480, 560, "rgba(255, 216, 130, 0.56)");

      const isClose = mode === "corridor_close";
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: isClose ? 880 : 840, y: isClose ? 1050 : 905, scale: isClose ? 3.25 : 2.38,
        facing: "right",
        action: isClose ? "mic_sing_hand" : "guitar_sling_walk",
        prop: isClose ? "mic_hand" : "mic_hand",
        expression: isClose ? "singing" : "determined",
        phase: 0.35, lighting: "stage_spotlight", seed: opt.seed || 431
      });
      if (!isClose) {
        // 地面柔和红衣倒影
        softHalo(ctx, 840, 935, 130, 28, "rgba(210, 80, 62, 0.28)");
      } else {
        // 右边缘立柱（为 S46→S47 立柱扫镜准备视觉锚点）
        wcFill(ctx, wcRect(1740, 0, 140, H), ["#2B1F1B", "#3C2B25"], rand, { passes: 2, wobble: 3, alpha: 0.88, blotches: 2 });
      }
      drawDust(ctx, rand, 24, "#FFE9AD");
      return;
    }

    if (mode === "hsr_plaza" || mode === "hsr_ticket") {
      // S44 清晨高铁站大远景 / S45 站台双排人潮看 G2025 车票
      fillPaperBase(ctx, "#EFF4F6");
      wcFill(ctx, wcRect(-40, -40, W + 80, 560), ["#8BB9CE", "#C5D9E2", "#F7DCB2"], rand, { passes: 4, wobble: 6, alpha: 0.72, blotches: 8 });
      softHalo(ctx, 1540, 210, 580, 340, "rgba(255, 232, 168, 0.62)");
      // 现代高铁站拱形雨棚与白色流线型高铁列车
      wcStroke(ctx, [[0, 240], [960, 160], [1920, 240]], "#5F7885", 10, rand, false, 2.5);
      const hsrPts = [[260, 490], [1560, 490], [1740, 595], [1740, 635], [260, 635]];
      wcFill(ctx, hsrPts, ["#FAFBFD", "#E4ECF0", "#F0F5F8"], rand, { passes: 3, wobble: 3, alpha: 0.94, blotches: 4 });
      wcStroke(ctx, [[260, 565], [1690, 565]], "#3F78A8", 12, rand, false, 1.5);
      wcStroke(ctx, hsrPts, "#4A6270", 3.5, rand, true, 1.6);
      // 站台地面
      wcFill(ctx, wcRect(-40, 635, W + 80, 460), ["#DDE5E8", "#CBD6DC", "#E9EFF2"], rand, { passes: 3, wobble: 4, alpha: 0.88, blotches: 6 });

      const isClose = mode === "hsr_ticket";
      // 后排错落远景剪影旅客（雾化处理，绝不与主角撞脸！）
      ctx.save(); ctx.globalAlpha = 0.55;
      for (const bx of [280, 620, 1260, 1620]) {
        const sc = isClose ? 1.05 : 0.88;
        ctx.fillStyle = "#5B7485";
        ctx.beginPath(); ctx.arc(bx, 745 - 122 * sc, 22 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.roundRect(bx - 22 * sc, 745 - 98 * sc, 44 * sc, 64 * sc, 12); ctx.fill();
        ctx.fillRect(bx - 14 * sc, 745 - 38 * sc, 10 * sc, 38 * sc);
        ctx.fillRect(bx + 4 * sc, 745 - 38 * sc, 10 * sc, 38 * sc);
      }
      ctx.restore();
      // 中排女旅人（芥末黄贝雷帽 + 橄榄风衣 + 红围巾！）
      MVCharacters.drawCharacter(ctx, {
        id: "traveler", outfit: "stage",
        x: isClose ? 940 : 880, y: isClose ? 925 : 880, scale: isClose ? 2.55 : 1.88,
        facing: "right", action: isClose ? "read_ticket" : "walk", prop: isClose ? "ticket" : "backpack",
        expression: isClose ? "happy" : "determined", lighting: "dusk_backlight", seed: 451
      });
      // 前排边缘错身旅人
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "stage", x: 190, y: 975, scale: 2.35, facing: "right", action: "walk", expression: "calm", lighting: "cool_station", seed: 452 });
      drawSnow(ctx, rand, 32, { wind: -0.2 });
      return;
    }

    if (mode === "hsr_cabin") {
      // S61 高铁温暖车厢：靠窗坐姿女旅人看着朝向自己的手机微笑跟唱 + 窗外除夕烟火
      fillPaperBase(ctx, "#F2ECE0");
      wcFill(ctx, wcRect(0, 0, W, H), ["#DFD4C2", "#CFC2AD"], rand, { passes: 3, wobble: 5, alpha: 0.82, blotches: 6 });
      // 大车窗（窗外除夕夜万家灯火与暖金烟火！）
      wcFill(ctx, wcRect(860, 120, 940, 500), ["#344D5E", "#486578", "#2B3F4D"], rand, { passes: 3, wobble: 3, alpha: 0.92, blotches: 5 });
      softHalo(ctx, 1520, 290, 210, 210, "rgba(255, 214, 122, 0.56)");
      softHalo(ctx, 1180, 440, 160, 130, "rgba(242, 138, 92, 0.42)");
      wcStroke(ctx, wcRect(860, 120, 940, 500), "#8A7D6B", 12, rand, true, 2.0);
      // 蓝色靠背高铁座椅 + 实体坐垫（严禁脚穿出座椅！）
      wcFill(ctx, [[340, 310], [720, 310], [760, 960], [310, 960]], ["#4C7394", "#3B5D7A", "#5E86A8"], rand, { passes: 3, wobble: 3, alpha: 0.92, blotches: 4 });
      MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "stage", x: 690, y: 940, scale: 2.68, facing: "right", action: "sit_table", expression: "happy", lighting: "warm_tavern", seed: 611 });
      // 实体高铁小桌板遮挡膝盖以下 + 手机屏幕朝向女旅人（绝不反向给观众！）
      wcFill(ctx, wcRect(660, 775, 680, 240), ["#DFD6C6", "#C8BEAC"], rand, { passes: 2, wobble: 2, alpha: 0.96, blotches: 2 });
      wcFill(ctx, wcRect(660, 750, 680, 52), ["#F4EFE3", "#E2D9C6"], rand, { passes: 2, wobble: 2, alpha: 0.96, blotches: 2 });
      wcStroke(ctx, wcRect(660, 750, 680, 52), "#7D705F", 4, rand, true, 1.2);
      // 斜立朝向女旅人的手机背面（镜头看到手机背壳，暖光映在她脸上）
      wcFill(ctx, [[910, 632], [938, 628], [954, 748], [926, 752]], ["#38424D", "#4D5866"], rand, { passes: 2, wobble: 1, alpha: 0.95, blotches: 1 });
      softHalo(ctx, 815, 625, 195, 165, "rgba(255, 224, 146, 0.38)");
      return;
    }

    if (mode === "morning_shop") {
      // S47 清晨老街小酒馆门口：老板娘系围裙擦亮木牌
      fillPaperBase(ctx, "#F6EFE2");
      wcFill(ctx, wcRect(0, 0, W, 680), ["#E8C89E", "#F5DEC0", "#C9D7DF"], rand, { passes: 4, wobble: 5, alpha: 0.78, blotches: 7 });
      wcFill(ctx, wcRect(0, 680, W, 400), ["#D5CFC4", "#C2BCB0"], rand, { passes: 3, wobble: 4, alpha: 0.85, blotches: 5 });
      // 酒馆木门面与发亮“小酒馆”木牌
      wcFill(ctx, wcRect(460, 160, 1020, 560), ["#A97B55", "#916643", "#BD8E66"], rand, { passes: 4, wobble: 4, alpha: 0.88, blotches: 7 });
      wcFill(ctx, wcRect(740, 210, 440, 110), ["#F2CB82", "#DFB160"], rand, { passes: 3, wobble: 2, alpha: 0.95, blotches: 3 });
      wcStroke(ctx, wcRect(740, 210, 440, 110), "#5A381E", 4.5, rand, true, 1.6);
      ctx.fillStyle = "#4A2914"; ctx.font = 'bold 54px "KaiTi", serif'; ctx.textAlign = "center"; ctx.fillText("小酒馆", 960, 282);
      softHalo(ctx, 960, 265, 280, 110, "rgba(255, 244, 198, 0.45)");
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "stage", x: 960, y: 915, scale: 2.45, facing: "front", action: "wave", expression: "happy", lighting: "warm_tavern", seed: 471 });
      drawSteam(ctx, 560, 680, 140, 240, rand, { curls: 3, width: 24, alpha: 0.45 });
      return;
    }

    if (mode === "rehearsal_room") {
      // S48 昔日暖灯排练室：赵英俊忘情扫弦 + 满地乐谱纸
      fillPaperBase(ctx, "#F0E2CB");
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#B88B5D", "#9B7046", "#CFA374"], rand, { passes: 4, wobble: 6, alpha: 0.82, blotches: 8 });
      drawWarmLamp(ctx, 960, 155, rand, 620);
      // 满地手写五线谱纸（留在 y=860..940 内）
      for (const p of [{ x: 460, y: 880, r: -0.2 }, { x: 640, y: 910, r: 0.14 }, { x: 1290, y: 895, r: -0.12 }, { x: 1470, y: 870, r: 0.22 }]) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        wcFill(ctx, wcRect(-75, -45, 150, 90), ["#FBF5E6", "#ECE0C7"], rand, { passes: 2, wobble: 1.4, alpha: 0.92, blotches: 1 });
        wcStroke(ctx, wcRect(-75, -45, 150, 90), "#6F543D", 2.0, rand, true, 0.8);
        ctx.restore();
      }
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "stage", x: 960, y: 920, scale: 2.55, facing: "front", action: "guitar_strum", prop: "guitar_play", expression: "determined", lighting: "warm_tavern", seed: 481 });
      return;
    }

    // S64 除夕灯笼归乡老街双排群像
    fillPaperBase(ctx, "#EDE3D4");
    wcFill(ctx, wcRect(-40, -40, W + 80, 680), ["#5A4644", "#7C5A4C", "#A47458"], rand, { passes: 4, wobble: 6, alpha: 0.82, blotches: 8 });
    wcFill(ctx, wcRect(-40, 680, W + 80, 420), ["#C9B8A3", "#B5A28D", "#DCCBB8"], rand, { passes: 3, wobble: 5, alpha: 0.88, blotches: 6 });
    // 高挂一排温暖大红灯笼
    for (let lx = 220; lx < W; lx += 310) {
      softHalo(ctx, lx, 220, 210, 190, "rgba(255, 174, 108, 0.44)");
      wcFill(ctx, [[lx - 58, 175], [lx + 58, 175], [lx + 68, 230], [lx + 50, 285], [lx - 50, 285], [lx - 68, 230]],
        ["#D43F34", "#B82F26", "#E55A4B"], rand, { passes: 3, wobble: 2, alpha: 0.94, blotches: 3 });
      wcStroke(ctx, [[lx, 285], [lx, 345]], "#E5BE62", 5, rand, false, 1.2);
    }
    // 后排归乡旅人剪影（绝不与主角撞脸！）
    ctx.save(); ctx.globalAlpha = 0.62;
    for (const bx of [320, 700, 1260, 1560]) {
      ctx.fillStyle = "#573E34";
      ctx.beginPath(); ctx.arc(bx, 760 - 115, 21, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(bx - 21, 760 - 92, 42, 62, 12); ctx.fill();
      ctx.fillRect(bx - 13, 760 - 34, 9, 34);
      ctx.fillRect(bx + 4, 760 - 34, 9, 34);
    }
    ctx.restore();
    // 中排惊喜回眸女旅人
    MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "stage", x: 960, y: 905, scale: 2.15, facing: "right", action: "look_back", expression: "happy", lighting: "warm_tavern", seed: 641 });
    // 前景右侧一颗大红灯笼（S64→S65 红灯笼前景扫镜锚点！）
    softHalo(ctx, 1760, 420, 240, 240, "rgba(232, 86, 66, 0.48)");
    wcFill(ctx, [[1650, 240], [1900, 240], [1920, 420], [1880, 610], [1660, 610], [1620, 420]], ["#D43F34", "#B82E25"], rand, { passes: 3, wobble: 4, alpha: 0.92, blotches: 4 });
    drawSnow(ctx, rand, 46, { wind: -0.18, color: "#FFF3D4" });
  }

  // =========================================================================
  // SCENE G: 2025 央视春晚 6 层实景水彩大舞台（固定 3D 舞台原点！）
  // =========================================================================
  function drawGalaStage(ctx, opt) {
    const rand = makeRng(opt.seed || 700);
    const cam = opt.cam || "wide_epic";
    const intensity = opt.intensity != null ? opt.intensity : 1.0; // 0.35 柔光 ~ 1.0 爆发

    // 暖绯暗棕绘本舞台底（绝不用黑底霓虹或紫色渐变！）
    fillPaperBase(ctx, "#2E221E");
    const bgCols = intensity > 0.7
      ? ["#4A2721", "#6D3529", "#3B241F"]
      : ["#382722", "#4B332A", "#2E211D"];
    wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), bgCols, rand, { passes: 4, wobble: 6, alpha: 0.88, blotches: 9 });

    // [L2] 巨型弧形主 LED 巨幕（水彩手绘动态长卷 + 典雅暖金手书《方的言》）
    if (cam !== "audience_reverse" && cam !== "closeup_front" && cam !== "empty_stand") {
      const sy = cam === "wide_epic" || cam === "overhead_confetti" ? 135 : 95;
      const sh = cam === "wide_epic" || cam === "overhead_confetti" ? 490 : 560;
      const ledPts = [[120, sy + 28], [960, sy - 18], [1800, sy + 28], [1760, sy + sh], [960, sy + sh - 26], [160, sy + sh]];
      const ledCols = opt.warmSunLed
        ? ["#F6D696", "#E8AE6A", "#95BFD2"]
        : (intensity > 0.7 ? ["#E2A86C", "#C86A4D", "#6F97AE"] : ["#58788B", "#7A9FB2", "#C9A276"]);
      wcFill(ctx, ledPts, ledCols, rand, { passes: 4, wobble: 5, alpha: 0.84, blotches: 9 });
      wcStroke(ctx, ledPts, "#7A5236", 6, rand, true, 2.0);
      // 巨幕水彩意象：远山暖光与老车站长卷 + 顶部克制手书歌名
      softHalo(ctx, 960, sy + sh * 0.45, 580, 260, intensity > 0.7 ? "rgba(255, 230, 158, 0.52)" : "rgba(255, 224, 152, 0.28)");
      if (cam === "wide_epic" || cam === "back_low" || cam === "overhead_confetti" || cam === "freeze_final") {
        ctx.save();
        ctx.fillStyle = "rgba(255, 245, 214, 0.86)";
        ctx.font = 'bold 64px "KaiTi", "STKaiti", serif';
        ctx.textAlign = "center";
        ctx.fillText("方 的 言", 960, sy + 125);
        ctx.restore();
      }
    }

    // [L1] 顶部弧形金属钢架桁架 (Truss) + 8 组可动暖金/象牙白摇头追光灯
    if (cam !== "closeup_front" && cam !== "empty_stand") {
      wcStroke(ctx, [[40, 74], [960, 26], [1880, 74]], "#2A2422", 16, rand, false, 1.8);
      wcStroke(ctx, [[40, 108], [960, 60], [1880, 108]], "#2A2422", 10, rand, false, 1.6);
      for (let i = 0; i < 14; i++) {
        const x1 = 90 + i * 130, x2 = x1 + 65;
        wcStroke(ctx, [[x1, 70], [x2, 102]], "#3E3633", 4.5, rand, false, 0.8);
      }
      // 8 组可动暖金追光光束（绝无紫色！）
      const beamCount = intensity > 0.65 ? 8 : 4;
      for (let i = 0; i < beamCount; i++) {
        const bx = 180 + (i / (beamCount - 1)) * 1560;
        const tx = 960 + (i - (beamCount - 1) / 2) * (intensity > 0.7 ? 170 : 90);
        const bw = intensity > 0.7 ? 120 : 85;
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const g = ctx.createLinearGradient(bx, 85, tx, 920);
        g.addColorStop(0, `rgba(255, 242, 198, ${(0.34 * intensity).toFixed(2)})`);
        g.addColorStop(0.7, `rgba(255, 218, 134, ${(0.16 * intensity).toFixed(2)})`);
        g.addColorStop(1, "rgba(255, 218, 134, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bx - 16, 85); ctx.lineTo(bx + 16, 85);
        ctx.lineTo(tx + bw, 920); ctx.lineTo(tx - bw, 920);
        ctx.closePath(); ctx.fill();
        ctx.restore();
        // 灯头
        ctx.fillStyle = "#FFF8DF"; ctx.beginPath(); ctx.arc(bx, 86, 10, 0, Math.PI * 2); ctx.fill();
      }
    }

    // [L3] 后区双层逆光乐队阶梯
    if (cam === "wide_epic" || cam === "band_tier" || cam === "back_low" || cam === "overhead_confetti" || cam === "freeze_final" || cam === "side_guitar") {
      const by = cam === "band_tier" ? 560 : 625;
      const sc = cam === "band_tier" ? 1.45 : 1.0;
      wcFill(ctx, wcRect(280, by, 1360, 62), ["#4A332A", "#38251E"], rand, { passes: 2, wobble: 2, alpha: 0.92, blotches: 3 });
      wcFill(ctx, wcRect(440, by - 56, 1040, 56), ["#573B30", "#422C23"], rand, { passes: 2, wobble: 2, alpha: 0.92, blotches: 3 });
      // 逆光乐手剪影（左弦乐、中后鼓组吊镲、右电吉他/贝斯）
      const musicians = [390, 520, 650, 960, 1260, 1410, 1520];
      for (const mx of musicians) {
        const my = mx === 960 ? by - 56 : by;
        softHalo(ctx, mx, my - 50 * sc, 72 * sc, 72 * sc, `rgba(255, 216, 132, ${(0.34 * intensity).toFixed(2)})`);
        ctx.fillStyle = "#2A1E1A";
        ctx.beginPath(); ctx.arc(mx, my - 72 * sc, 16 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.roundRect(mx - 18 * sc, my - 54 * sc, 36 * sc, 54 * sc, 10); ctx.fill();
      }
      // 鼓组吊镲高光（S52 爆发核心）
      if (cam === "band_tier") {
        softHalo(ctx, 960, by - 140, 320, 220, "rgba(255, 232, 154, 0.72)");
        wcStroke(ctx, [[850, by - 110], [1070, by - 110]], "#F6D478", 8, rand, false, 1.5);
        wcStroke(ctx, [[890, by - 155], [950, by - 115]], "#FFE8A2", 6, rand, false, 1.0);
        wcStroke(ctx, [[1030, by - 155], [970, by - 115]], "#FFE8A2", 6, rand, false, 1.0);
      }
    }

    // [L4] 高光泽反射弧形主台与 3 台斜面返听音箱
    if (cam !== "band_tier" && cam !== "audience_reverse" && cam !== "closeup_front") {
      const floorY = cam === "overhead_confetti" ? 640 : 720;
      const stageArc = [[40, floorY + 75], [460, floorY + 12], [960, floorY - 12], [1460, floorY + 12], [1880, floorY + 75], [1920, H], [0, H]];
      wcFill(ctx, stageArc, ["#4B3228", "#3B261E", "#5C3E31"], rand, { passes: 3, wobble: 4, alpha: 0.96, blotches: 7 });
      wcStroke(ctx, [[40, floorY + 75], [460, floorY + 12], [960, floorY - 12], [1460, floorY + 12], [1880, floorY + 75]], "#D9A862", 5.5, rand, false, 1.6);
      // 3 台台缘黑色斜面返听音箱（Monitor Wedges，严格置于 y=875..925，不侵入底部 120px 字幕区！）
      if (cam === "wide_epic" || cam === "medium_front" || cam === "freeze_final" || cam === "duet_right") {
        for (const wx of [540, 960, 1380]) {
          wcFill(ctx, [[wx - 48, 922], [wx + 48, 922], [wx + 38, 886], [wx - 38, 886]], ["#252221", "#383331"], rand, { passes: 2, wobble: 1, alpha: 0.95, blotches: 1 });
          wcStroke(ctx, [[wx - 48, 922], [wx + 48, 922], [wx + 38, 886], [wx - 38, 886]], "#5C514A", 2.0, rand, true, 0.8);
        }
      }
    }

    // [L5] 台下弧形观众席暖金荧光星海（随 78.3 BPM 摇曳）
    if (cam === "wide_epic" || cam === "audience_reverse" || cam === "overhead_confetti" || cam === "freeze_final") {
      const seaTop = cam === "audience_reverse" ? 420 : 915;
      const dots = cam === "audience_reverse" ? 260 : 95;
      for (let i = 0; i < dots; i++) {
        const gx = rand() * W;
        const gy = seaTop + rand() * (H - seaTop - 20);
        const r = cam === "audience_reverse" ? (5 + rand() * 14) : (4 + rand() * 8);
        const col = i % 5 === 0 ? "rgba(232, 102, 76, 0.65)" : "rgba(255, 224, 138, 0.72)";
        softHalo(ctx, gx, gy, r * 2.4, r * 2.4, col);
      }
    }

    // =======================================================================
    // 各舞台机位的人物与道具调度（100% 调用 MVCharacters.drawCharacter！）
    // =======================================================================
    if (cam === "wide_epic" || cam === "overhead_confetti" || cam === "freeze_final") {
      // S55 全景爆发 / S68 高空俯摇漫天金屑 / S72 03:13.20 最终重音定格画
      softHalo(ctx, 960, 865, 240, 42, "rgba(218, 82, 62, 0.34)"); // 红衣倒影
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 960, y: 865, scale: cam === "overhead_confetti" ? 1.52 : 1.78,
        facing: "front",
        action: cam === "freeze_final" ? "wave" : (cam === "overhead_confetti" ? "mic_raise_hand" : "climax_belt"),
        prop: cam === "freeze_final" ? "guitar_play" : "mic_hand",
        expression: cam === "wide_epic" ? "singing" : "teary_smile",
        lighting: "stage_spotlight", seed: opt.seed || 551
      });
      // 右侧固定坐标 (+260,0) 预留空吉他架独立追光（S68 暖影化星 / S72 空架保留！）
      if (cam === "freeze_final" || cam === "overhead_confetti") {
        softHalo(ctx, 1360, 620, 175, 420, "rgba(255, 228, 156, 0.42)");
        // 原木空吉他架
        wcStroke(ctx, [[1360, 745], [1325, 865]], "#A47243", 5, rand, false, 1);
        wcStroke(ctx, [[1360, 745], [1395, 865]], "#A47243", 5, rand, false, 1);
        wcStroke(ctx, [[1330, 835], [1390, 835]], "#C48F59", 5, rand, false, 1);
      }
      if (cam === "overhead_confetti" || cam === "freeze_final") {
        drawDust(ctx, rand, 120, "#FFE492");
      }
    } else if (cam === "closeup_front") {
      // S16 / S20 / S30 / S34 / S40 / S49 / S56 / S59 / S67 舞台中近景/特写
      softHalo(ctx, 960, 420, 620, 520, `rgba(255, 228, 158, ${(0.34 * intensity).toFixed(2)})`);
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: 960, y: opt.y || 1015, scale: opt.scale || 3.22,
        facing: opt.facing || "front",
        action: opt.action || "mic_sing_stand",
        prop: opt.prop || null,
        expression: opt.expr || "singing",
        lighting: "stage_spotlight", seed: opt.seed || 561
      });
    } else if (cam === "medium_front") {
      // S57 致敬参考图 8：正面立麦怀抱钴蓝吉他热烈扫弦
      softHalo(ctx, 960, 890, 260, 45, "rgba(218, 82, 62, 0.34)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 960, y: 895, scale: 2.38,
        facing: "front", action: "guitar_strum", prop: "mic_stand",
        expression: "singing", lighting: "stage_spotlight", seed: 571
      });
    } else if (cam === "duet_right") {
      // S58 同空间微摇：左侧薛之谦扫弦 + 右侧琥珀暖金光柱中赵英俊并肩弹奏！
      softHalo(ctx, 740, 895, 220, 40, "rgba(218, 82, 62, 0.32)");
      softHalo(ctx, 1230, 580, 260, 460, "rgba(255, 228, 148, 0.48)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 740, y: 895, scale: 2.35,
        facing: "front", action: "guitar_strum", prop: "mic_stand",
        expression: "happy", lighting: "stage_spotlight", seed: 581
      });
      ctx.save();
      ctx.globalAlpha = 0.86;
      MVCharacters.drawCharacter(ctx, {
        id: "zhao", outfit: "stage", x: 1230, y: 895, scale: 2.35,
        facing: "front", action: "guitar_solo", prop: "guitar_play",
        expression: "happy", lighting: "dusk_backlight", seed: 582
      });
      ctx.restore();
    } else if (cam === "high_five" || cam === "high_five_close") {
      // S62 & S63 致敬参考图 4：春晚金光中跨时空击掌（两掌精准相击，全片最高泪点！）
      const isClose = cam === "high_five_close";
      softHalo(ctx, 960, 500, 580, 460, "rgba(255, 232, 156, 0.54)");
      ctx.save(); ctx.globalAlpha = 0.90;
      MVCharacters.drawCharacter(ctx, {
        id: "zhao", outfit: "stage",
        x: isClose ? 795 : 828, y: isClose ? 1020 : 905, scale: isClose ? 3.05 : 2.42,
        facing: "right", action: isClose ? "idle" : "high_five",
        expression: "happy", lighting: "dusk_backlight", seed: 621
      });
      ctx.restore();
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: isClose ? 1125 : 1092, y: isClose ? 1020 : 905, scale: isClose ? 3.05 : 2.42,
        facing: "left", action: isClose ? "idle" : "high_five", prop: "guitar_play",
        expression: "teary_smile", lighting: "stage_spotlight", seed: 622
      });
      // 击掌交汇点暖金水彩星屑绽放！
      if (!isClose) {
        softHalo(ctx, 960, 610, 145, 145, "rgba(255, 246, 198, 0.92)");
        drawDust(ctx, rand, 65, "#FFF0AA");
      }
    } else if (cam === "side_walk") {
      // S50 致敬参考图 6：低机位踏上反射主台，背吉他握麦侧身开唱
      softHalo(ctx, 980, 910, 240, 40, "rgba(218, 82, 62, 0.34)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 980, y: 905, scale: 2.55,
        facing: "left", action: "guitar_sling_walk", prop: "mic_hand",
        expression: "singing", phase: 0.25, lighting: "stage_spotlight", seed: 501
      });
    } else if (cam === "back_low") {
      // S51 站在主台正中背对镜头仰望追光
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 960, y: 905, scale: 2.25,
        facing: "back", turnAngle: 0, action: "idle", prop: "guitar_back",
        expression: "calm", lighting: "stage_spotlight", seed: 511
      });
    } else if (cam === "turn3d") {
      // S53 (turnAngle: 90° 纯侧颜) / S54 (turnAngle: 155°→180° 转正定格)
      softHalo(ctx, 960, 480, 620, 520, "rgba(255, 230, 152, 0.56)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: 960, y: opt.turnAngle >= 135 ? 1030 : 940, scale: opt.turnAngle >= 135 ? 3.15 : 2.65,
        turnAngle: opt.turnAngle,
        action: "turn_3d_reveal", prop: opt.turnAngle >= 135 ? "guitar_play" : "guitar_back",
        expression: opt.turnAngle >= 135 ? "singing" : "determined",
        lighting: "stage_spotlight", seed: opt.seed || 531
      });
    } else if (cam === "side_guitar") {
      // S65 / S69 侧面仰拍热烈扫弦（琴颈严格朝面朝方向斜上！）
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 880, y: 905, scale: 2.45,
        facing: "right", action: opt.action || "guitar_strum", prop: "guitar_play",
        expression: opt.expr || "singing", lighting: "stage_spotlight", seed: opt.seed || 651
      });
    } else if (cam === "audience_reverse") {
      // S66 反向看台下暖金星海全景
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 460, y: 950, scale: 2.65,
        facing: "back", action: "idle", prop: "guitar_back",
        expression: "calm", lighting: "stage_spotlight", seed: 661
      });
    } else if (cam === "bow") {
      // S70 向万千观众深深鞠躬致谢
      softHalo(ctx, 960, 520, 540, 420, "rgba(255, 228, 156, 0.42)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 960, y: 915, scale: 2.55,
        facing: "front", action: "bow_thanks", prop: "guitar_back",
        expression: "calm", lighting: "stage_spotlight", seed: 701
      });
    } else if (cam === "empty_stand") {
      // S71 舞台右侧独立琥珀追光下的空木质吉他架（催泪留白！）
      softHalo(ctx, 960, 420, 420, 680, "rgba(255, 226, 148, 0.56)");
      wcFill(ctx, wcRect(0, 740, W, 340), ["#4A3127", "#3A251D"], rand, { passes: 3, wobble: 4, alpha: 0.95, blotches: 5 });
      // 原木空吉他架大特写
      wcStroke(ctx, [[960, 320], [835, 860]], "#B5814C", 18, rand, false, 2.2);
      wcStroke(ctx, [[960, 320], [1085, 860]], "#B5814C", 18, rand, false, 2.2);
      wcStroke(ctx, [[855, 725], [1065, 725]], "#D19B62", 18, rand, false, 2.0);
      wcStroke(ctx, [[920, 330], [1000, 330]], "#8A5A32", 14, rand, false, 1.5);
      softHalo(ctx, 960, 865, 190, 34, "rgba(255, 226, 148, 0.36)");
    }

    drawDust(ctx, rand, Math.round(28 * intensity) + 12, "#FFE9A8");
  }

  // =========================================================================
  // SCENE H: 左右手撕水彩毛边分屏对照 (S39) & 绘本封底落版 (S76)
  // =========================================================================
  function drawSplitScreen(ctx, opt) {
    const rand = makeRng(opt.seed || 390);
    // 左半屏：2016 冷雪月台赵英俊拍肩约定
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W / 2, H); ctx.clip();
    fillPaperBase(ctx, "#DDE9EE");
    wcFill(ctx, wcRect(0, 0, W / 2 + 40, 740), ["#5A7F94", "#7AA6BA"], rand, { passes: 3, wobble: 5, alpha: 0.72, blotches: 5 });
    wcFill(ctx, wcRect(0, 700, W / 2 + 40, 380), ["#D8E5EA", "#E8EEF0"], rand, { passes: 3, wobble: 4, alpha: 0.88, blotches: 4 });
    MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 340, y: 905, scale: 2.25, facing: "right", action: "pat_shoulder", expression: "determined", lighting: "cool_station", seed: 391 });
    MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 640, y: 905, scale: 2.25, facing: "left", action: "idle", expression: "determined", lighting: "cool_station", seed: 392 });
    drawSnow(ctx, rand, 36, { wind: -0.3 });
    ctx.restore();

    // 右半屏：2025 温暖后台薛之谦整衣领背起蓝色吉他
    ctx.save();
    ctx.beginPath(); ctx.rect(W / 2, 0, W / 2, H); ctx.clip();
    fillPaperBase(ctx, "#F3E8D5");
    wcFill(ctx, wcRect(W / 2 - 40, 0, W / 2 + 80, H), ["#E5C392", "#D5A86E", "#F5DEC0"], rand, { passes: 3, wobble: 5, alpha: 0.78, blotches: 6 });
    softHalo(ctx, 1440, 420, 420, 420, "rgba(255, 228, 156, 0.45)");
    MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "stage", x: 1440, y: 915, scale: 2.55, facing: "front", action: "pack_guitar", prop: "guitar_back", expression: "determined", lighting: "warm_tavern", seed: 393 });
    ctx.restore();

    // 手撕水彩白纸中缝！
    const seam = [];
    for (let y = 0; y <= H; y += 36) seam.push([W / 2 + (rand() - 0.5) * 18, y]);
    ctx.save();
    ctx.strokeStyle = "#F6F3EB"; ctx.lineWidth = 22; ctx.lineCap = "round";
    traceSmooth(ctx, seam, false); ctx.stroke();
    wcStroke(ctx, seam, "#7D6654", 3.5, rand, false, 2.2);
    ctx.restore();
  }

  function drawEndCard(ctx, opt) {
    const rand = makeRng(opt.seed || 760);
    fillPaperBase(ctx, "#F6F3EB");
    softHalo(ctx, 960, 470, 560, 340, "rgba(182, 224, 236, 0.34)");
    softHalo(ctx, 960, 520, 380, 220, "rgba(255, 232, 168, 0.36)");
    // 手绘淡彩蓝色电吉他小徽记
    ctx.save(); ctx.translate(960, 330); MVCharacters.drawElectricGuitar(ctx, rand, -0.22, 1.35); ctx.restore();
    // 典雅水彩炭墨落款
    ctx.fillStyle = "#2E2A26";
    ctx.font = 'bold 92px "KaiTi", "STKaiti", serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("《 方 的 言 》", 960, 520);
    ctx.fillStyle = "#6B5A4D";
    ctx.font = '34px "KaiTi", "STKaiti", serif';
    ctx.fillText("谨以此片，致敬所有在路上的人，与从未走远的老友", 960, 625);
  }

  // 全局水彩纸纹正片叠底
  let cachedPaper = null;
  function applyPaperGrain(ctx, alpha) {
    if (!cachedPaper) cachedPaper = MVCharacters.createPaperPattern(ctx, 2025);
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = alpha != null ? alpha : 0.42;
    ctx.fillStyle = cachedPaper;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // 字幕安全区辅助标尺（底部 120px: y = 960..1080，仅草图检视模式启用）
  function drawSubtitleSafeOverlay(ctx, lyricText) {
    ctx.save();
    ctx.fillStyle = "rgba(28, 22, 18, 0.14)";
    ctx.fillRect(0, 960, W, 120);
    ctx.strokeStyle = "rgba(209, 68, 56, 0.72)";
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 12]);
    ctx.beginPath(); ctx.moveTo(0, 960); ctx.lineTo(W, 960); ctx.stroke();
    ctx.setLineDash([]);
    if (lyricText) {
      ctx.font = 'bold 46px "Microsoft YaHei", sans-serif';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 9; ctx.strokeStyle = "rgba(32, 24, 18, 0.78)";
      ctx.strokeText(lyricText, W / 2, 1020);
      ctx.fillStyle = "#FFFDF6";
      ctx.fillText(lyricText, W / 2, 1020);
    }
    ctx.restore();
  }

  const MVScenes = {
    W: W, H: H,
    drawStationExterior: drawStationExterior,
    drawBackstage: drawBackstage,
    drawTavernInterior: drawTavernInterior,
    drawPlatformSnow: drawPlatformSnow,
    drawRooftopMemory: drawRooftopMemory,
    drawCityAndTravel: drawCityAndTravel,
    drawGalaStage: drawGalaStage,
    drawSplitScreen: drawSplitScreen,
    drawEndCard: drawEndCard,
    applyPaperGrain: applyPaperGrain,
    drawSubtitleSafeOverlay: drawSubtitleSafeOverlay
  };

  if (typeof module !== "undefined" && module.exports) module.exports = MVScenes;
  global.MVScenes = MVScenes;
})(typeof window !== "undefined" ? window : globalThis);
