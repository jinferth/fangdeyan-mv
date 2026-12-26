/**
 * 《方的言 (Live)》MV 电影级精细手绘水彩场景引擎 — scenes_core.js (v3)
 * 画风：③ 蜡笔水彩手绘绘本 · 精细绘本电影级（前/中/后三层空气透视 + 满满生活烟火陈设 + 统一真实物理比例尺）
 * 包含：水彩笔刷库、精细多装束水彩路人引擎（零穿模/零撞脸）、精准物理比例道具、场景 01–26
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

  function ellipsePts(cx, cy, rx, ry, steps) {
    const pts = [], n = steps || 18;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return pts;
  }

  function wcFill(ctx, rawPts, colors, rand, opts) {
    opts = opts || {};
    const cols = Array.isArray(colors) ? colors : [colors];
    const passes = Math.min(opts.passes || 2, 2);
    const wobble = opts.wobble != null ? opts.wobble : 3.0;
    const alpha = opts.alpha != null ? opts.alpha : 0.56;
    const step = opts.step || 52;
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (let i = 0; i < rawPts.length; i++) {
      const x = rawPts[i][0], y = rawPts[i][1];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    ctx.save();
    for (let p = 0; p < passes; p++) {
      const jp = organicPoly(rawPts, rand, step, wobble * (1 + p * 0.14), true);
      traceSmooth(ctx, jp, true);
      ctx.fillStyle = cols[p % cols.length];
      ctx.globalAlpha = Math.min(1, alpha * (p === 0 ? 1.38 : 0.78));
      ctx.fill();
    }
    const blotches = opts.blotches != null ? Math.min(opts.blotches, 3) : 2;
    if (blotches > 0) {
      const clipPts = organicPoly(rawPts, rand, step, wobble * 0.55, true);
      ctx.save();
      traceSmooth(ctx, clipPts, true);
      ctx.clip();
      const bw = Math.max(20, maxX - minX), bh = Math.max(20, maxY - minY);
      for (let i = 0; i < blotches; i++) {
        const bx = minX + rand() * bw, by = minY + rand() * bh;
        const br = (0.18 + rand() * 0.30) * Math.max(bw, bh);
        const col = cols[Math.floor(rand() * cols.length)];
        const g = ctx.createRadialGradient(bx, by, br * 0.08, bx, by, br);
        g.addColorStop(0, col);
        g.addColorStop(0.62, col);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = 0.14 + rand() * 0.14;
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
    const w = wobble != null ? wobble : 2.0;
    for (let pass = 0; pass < 2; pass++) {
      const jp = organicPoly(rawPts, rand, 32, w * (pass === 0 ? 1 : 1.3), closed);
      traceSmooth(ctx, jp, closed);
      ctx.lineWidth = width * (pass === 0 ? 1 : 0.55);
      ctx.globalAlpha = pass === 0 ? 0.88 : 0.32;
      ctx.stroke();
    }
    ctx.restore();
  }

  function dryCrayon(ctx, x1, y1, x2, y2, color, thickness, rand, alpha) {
    ctx.save();
    ctx.fillStyle = color;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(4, Math.floor(dist / 7));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const x = x1 + (x2 - x1) * t + (rand() - 0.5) * thickness;
      const y = y1 + (y2 - y1) * t + (rand() - 0.5) * thickness;
      if (rand() > 0.24) {
        ctx.globalAlpha = (alpha || 0.22) * (0.5 + rand() * 0.8);
        ctx.beginPath(); ctx.arc(x, y, 1.2 + rand() * (thickness * 0.36), 0, Math.PI * 2); ctx.fill();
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
    g.addColorStop(0.55, inner.replace(/[\d.]+\)$/, (m) => (parseFloat(m) * 0.44).toFixed(3) + ")"));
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
    const col = opts.color || "#F6FAFC";
    ctx.save();
    for (let i = 0; i < count; i++) {
      const layer = i % 3;
      const spd = layer === 0 ? 38 : (layer === 1 ? 82 : 140);
      const r = layer === 0 ? 2.1 : (layer === 1 ? 4.0 : 6.5);
      const bx = rand() * W, by = rand() * H;
      const x = ((bx + t * spd * wind * 2.2) % W + W) % W;
      const y = ((by + t * spd) % H + H) % H;
      ctx.fillStyle = col;
      ctx.globalAlpha = layer === 0 ? 0.42 : (layer === 1 ? 0.68 : 0.86);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function lerp(a, b, k) { return a + (b - a) * k; }

  function drawSteam(ctx, cx, cy, w, h, rand, opts) {
    opts = opts || {};
    const curls = opts.curls || 3;
    const driftX = opts.driftX || 0;
    const t = opts.t || 0;
    const col = opts.color || "rgba(255, 251, 240, 0.56)";
    ctx.save();
    for (let i = 0; i < curls; i++) {
      const ox = cx + (i - (curls - 1) * 0.5) * (w * 0.34);
      const pts = [];
      for (let k = 0; k <= 7; k++) {
        const f = k / 7;
        const sway = Math.sin(f * Math.PI * 2.2 + i * 1.35 - t * 2.4) * (w * 0.24) + driftX * f;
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

  function drawDust(ctx, rand, count, color, t, opts) {
    opts = opts || {};
    const time = t || 0;
    const falling = !!opts.falling;
    ctx.save();
    ctx.fillStyle = color || "#FFF1BE";
    for (let i = 0; i < count; i++) {
      const bx = rand() * W, by = rand() * H;
      const r = (falling ? 3.0 : 1.6) + rand() * (falling ? 5.2 : 4.2);
      const spd = falling ? (45 + rand() * 65) : -(10 + rand() * 18);
      const drift = (rand() - 0.5) * 28;
      const x = ((bx + time * drift + Math.sin(time * 1.5 + i) * 14) % W + W) % W;
      const y = ((by + time * spd) % H + H) % H;
      const tw = 0.72 + 0.28 * Math.sin(time * 2.8 + i * 1.7);
      ctx.globalAlpha = (0.20 + rand() * 0.48) * tw;
      if (falling) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(time * (1.2 + (i % 4) * 0.4) + i);
        ctx.fillRect(-r, -r * 0.55, r * 2, r * 1.1);
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // 精细多装束水彩路人引擎（彻底告别撞脸与粗糙火柴人！零穿模侧面步态）
  // =========================================================================
  const PASSERBY_STYLES = [
    { coat: ["#4B6170", "#384B58"], pants: ["#2B3338"], hat: "beanie", hatCol: "#C45B46", scarf: "#E6C88C", bag: "suitcase", hair: "#2B2623" },
    { coat: ["#8C694D", "#725239"], pants: ["#3A322C"], hat: "none", hatCol: null, scarf: "#B54438", bag: "duffel", hair: "#3B2B20" },
    { coat: ["#566E59", "#425745"], pants: ["#2C3330"], hat: "hood", hatCol: "#68826B", scarf: "#DFC394", bag: "backpack", hair: "#262322" },
    { coat: ["#A65344", "#8A4032"], pants: ["#322C2A"], hat: "beret", hatCol: "#D4A359", scarf: "#F2E4C8", bag: "giftbox", hair: "#3E2D22" },
    { coat: ["#68737D", "#515C66"], pants: ["#282D32"], hat: "cap", hatCol: "#3A444D", scarf: "#9BB0BC", bag: "suitcase", hair: "#2D2926" },
    { coat: ["#9C7A52", "#82623D"], pants: ["#383029"], hat: "beanie", hatCol: "#53748A", scarf: "#E2A65C", bag: "giftbox", hair: "#33261E" }
  ];

  function drawWatercolorPasserby(ctx, opt) {
    const rand = makeRng(opt.seed || 900);
    const st = PASSERBY_STYLES[(opt.variant || 0) % PASSERBY_STYLES.length];
    const x = opt.x, y = opt.y, sc = opt.scale || 1.0;
    const dir = opt.facing === "left" ? -1 : 1;
    const ph = (opt.phase || 0.25) * Math.PI * 2;
    const stride = Math.sin(ph) * 0.42;
    const fog = opt.fog || 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    if (fog > 0) ctx.globalAlpha = Math.max(0.42, 1 - fog);

    // 真实贴地接触影（绝不浮空！）
    softHalo(ctx, 0, 2, 28, 7.5, "rgba(38, 32, 28, 0.24)");

    // 侧面双腿自然步态（支撑脚踩实 y=0，摆动腿自然屈膝）
    const hipY = -58, shY = -114, headY = -148;
    const drawSideLeg = (ang, knee, isBack) => {
      ctx.save();
      const kx = Math.sin(ang) * 28 * dir, ky = hipY + Math.cos(ang) * 28;
      const ax = kx + Math.sin(ang - knee) * 28 * dir, ay = Math.min(-2, ky + Math.cos(ang - knee) * 28);
      const legPts = [[-8, hipY], [8, hipY], [kx + 7, ky], [ax + 6, ay], [ax - 6, ay], [kx - 7, ky]];
      wcFill(ctx, legPts, st.pants, rand, { passes: 2, wobble: 0.7, alpha: 0.88, blotches: 2 });
      if (isBack) {
        traceSmooth(ctx, legPts, true);
        ctx.fillStyle = "rgba(28, 22, 18, 0.16)";
        ctx.fill();
      }
      const boot = [[ax - dir * 7, ay - 3], [ax + dir * 13, ay - 2], [ax + dir * 14, ay + 4], [ax - dir * 8, ay + 4]];
      wcFill(ctx, boot, ["#26211E", "#3B332E"], rand, { passes: 2, wobble: 0.4, alpha: 0.92, blotches: 1 });
      ctx.restore();
    };
    drawSideLeg(-stride, Math.max(0.06, -Math.cos(ph) * 0.55), true);
    drawSideLeg(stride, Math.max(0.06, Math.cos(ph) * 0.55), false);

    // 背负背包（严格绑定后背！）
    if (st.bag === "backpack") {
      const bx = -dir * 22;
      wcFill(ctx, wcRect(bx - 12, shY + 6, 24, 42), ["#946B43", "#785330"], rand, { passes: 2, wobble: 0.9, alpha: 0.90, blotches: 3 });
      wcStroke(ctx, wcRect(bx - 12, shY + 6, 24, 42), "#422A16", 1.8, rand, true, 0.6);
    }

    // 立体冬装大衣/棉袄躯干（侧面含胸背弧度与下摆自然展开）
    const coatPts = [
      [-dir * 16, shY], [dir * 16, shY],
      [dir * 22, shY + 26], [dir * 25, hipY + 14],
      [-dir * 24, hipY + 14], [-dir * 21, shY + 28]
    ];
    wcFill(ctx, coatPts, st.coat, rand, { passes: 3, wobble: 1.1, alpha: 0.86, blotches: 5 });
    wcStroke(ctx, coatPts, "#2C2521", 2.0, rand, true, 0.7);

    // 暖围巾绕颈与飘动尾
    wcFill(ctx, [[-dir * 15, shY - 5], [dir * 16, shY - 5], [dir * 17, shY + 8], [-dir * 16, shY + 8]], [st.scarf], rand, { passes: 2, wobble: 0.7, alpha: 0.92, blotches: 2 });
    wcFill(ctx, [[-dir * 18, shY + 6], [-dir * 6, shY + 6], [-dir * 12, shY + 28], [-dir * 24, shY + 24]], [st.scarf], rand, { passes: 2, wobble: 0.6, alpha: 0.88, blotches: 1 });

    // 柔和纯侧颜头型 + 发型/冬帽
    const face = [
      [-dir * 14, headY - 22], [dir * 8, headY - 23], [dir * 22, headY - 11],
      [dir * 26, headY + 2], [dir * 22, headY + 14], [dir * 12, headY + 22],
      [-dir * 14, headY + 18], [-dir * 22, headY + 4]
    ];
    wcFill(ctx, face, ["#FCE2D2", "#F4CBB8"], rand, { passes: 2, wobble: 0.7, alpha: 0.92, blotches: 2 });
    wcStroke(ctx, face, "#C27567", 1.8, rand, true, 0.5);
    // 侧眼点睛
    ctx.fillStyle = "#2E2520";
    ctx.beginPath(); ctx.ellipse(dir * 13, headY - 2, 2.2, 3.2, 0, 0, Math.PI * 2); ctx.fill();

    // 头发与帽子
    const hair = [
      [-dir * 26, headY - 4], [-dir * 22, headY - 26], [dir * 6, headY - 29],
      [dir * 22, headY - 16], [dir * 6, headY - 12], [-dir * 6, headY + 10], [-dir * 22, headY + 16]
    ];
    wcFill(ctx, hair, [st.hair, "#3D3530"], rand, { passes: 2, wobble: 1.0, alpha: 0.92, blotches: 3 });
    if (st.hat === "beanie" || st.hat === "beret" || st.hat === "cap") {
      const hatPts = [[-dir * 24, headY - 16], [-dir * 14, headY - 36], [dir * 12, headY - 36], [dir * 25, headY - 16]];
      wcFill(ctx, hatPts, [st.hatCol], rand, { passes: 2, wobble: 0.9, alpha: 0.94, blotches: 2 });
      wcStroke(ctx, hatPts, "#3B2A22", 1.7, rand, true, 0.5);
    }

    // 近侧自然摆臂 + 手持行李箱/年货礼盒
    const armAng = st.bag === "suitcase" ? -0.45 : (st.bag === "giftbox" ? 0.35 : stride * 0.45);
    const ex = Math.sin(armAng) * 24 * dir, ey = shY + 10 + Math.cos(armAng) * 24;
    const hx = ex + Math.sin(armAng + 0.38) * 22 * dir, hy = ey + Math.cos(armAng + 0.38) * 22;
    wcStroke(ctx, [[0, shY + 10], [ex, ey], [hx, hy]], st.coat[0], 11, rand, false, 0.7);
    wcStroke(ctx, [[0, shY + 10], [ex, ey], [hx, hy]], "#2C2521", 1.8, rand, false, 0.5);
    ctx.fillStyle = "#F7D3C0"; ctx.beginPath(); ctx.arc(hx, hy, 5.2, 0, Math.PI * 2); ctx.fill();

    if (st.bag === "suitcase") {
      // 滚轮拉杆箱（严丝合缝贴地 y=0！）
      const sx = hx - dir * 24;
      wcStroke(ctx, [[hx, hy], [sx + dir * 10, -48]], "#4A5159", 2.4, rand, false, 0.3);
      wcFill(ctx, wcRect(sx - 12, -52, 34, 48), ["#5B768A", "#465E70"], rand, { passes: 2, wobble: 0.7, alpha: 0.94, blotches: 2 });
      wcStroke(ctx, wcRect(sx - 12, -52, 34, 48), "#263440", 1.8, rand, true, 0.5);
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(sx - 6, -2, 3.5, 0, Math.PI * 2); ctx.arc(sx + 16, -2, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (st.bag === "giftbox") {
      // 除夕年货红礼盒
      wcFill(ctx, wcRect(hx - 14, hy + 4, 28, 24), ["#C94338", "#A83026"], rand, { passes: 2, wobble: 0.6, alpha: 0.94, blotches: 2 });
      wcStroke(ctx, [[hx, hy + 4], [hx, hy + 28]], "#F2CC6E", 2.8, rand, false, 0.3);
    }
    ctx.restore();
  }

  // =========================================================================
  // 公共生活烟火道具（28 彩蛋专用精致绘本组件）
  // =========================================================================
  function drawWarmLamp(ctx, x, y, rand, radius) {
    ctx.save();
    wcStroke(ctx, [[x, 0], [x, y - 18]], "#3B281B", 4.5, rand, false, 1.2);
    wcFill(ctx, [[x - 48, y + 8], [x + 48, y + 8], [x + 24, y - 24], [x - 24, y - 24]], ["#8E4D2B", "#6F391D", "#B26B3F"], rand, { passes: 3, wobble: 1.6, alpha: 0.90, blotches: 3 });
    wcStroke(ctx, [[x - 48, y + 8], [x + 48, y + 8], [x + 24, y - 24], [x - 24, y - 24]], "#3E2314", 2.8, rand, true, 1.2);
    softHalo(ctx, x, y + 18, radius || 390, (radius || 390) * 0.80, "rgba(255, 232, 156, 0.48)");
    ctx.fillStyle = "#FFF8DC";
    ctx.beginPath(); ctx.ellipse(x, y + 10, 18, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawOldCalendar(ctx, x, y, rand) {
    // 彩蛋㉑：2016 撕页老挂历，定格「六月廿一」（《方的言》2016首发日！）
    ctx.save();
    ctx.translate(x, y);
    wcFill(ctx, wcRect(-46, -64, 92, 128), ["#FAF4E6", "#ECE0C6"], rand, { passes: 2, wobble: 1.2, alpha: 0.94, blotches: 2 });
    wcFill(ctx, wcRect(-46, -64, 92, 34), ["#C93E34", "#AA2E25"], rand, { passes: 2, wobble: 1.0, alpha: 0.94, blotches: 1 });
    wcStroke(ctx, wcRect(-46, -64, 92, 128), "#5B402D", 2.4, rand, true, 0.9);
    ctx.fillStyle = "#FFF5DB"; ctx.font = 'bold 16px "Microsoft YaHei", sans-serif'; ctx.textAlign = "center";
    ctx.fillText("2016 · 六月", 0, -42);
    ctx.fillStyle = "#B8342A"; ctx.font = 'bold 42px "KaiTi", serif';
    ctx.fillText("21", 0, 18);
    ctx.fillStyle = "#6B5240"; ctx.font = '14px "KaiTi", serif';
    ctx.fillText("夏至 · 宜远行", 0, 48);
    ctx.restore();
  }

  function drawWoodenMenu(ctx, x, y, rand) {
    // 彩蛋㉑：小酒馆手写木菜单「阳春面 5元 / 温黄酒 / 拼桌不加钱」
    ctx.save();
    ctx.translate(x, y);
    wcFill(ctx, wcRect(-68, -96, 136, 192), ["#8C5C38", "#73492B", "#9E6C45"], rand, { passes: 3, wobble: 1.8, alpha: 0.92, blotches: 4 });
    wcStroke(ctx, wcRect(-68, -96, 136, 192), "#422714", 3.0, rand, true, 1.2);
    ctx.fillStyle = "#F7E4BD"; ctx.font = 'bold 20px "KaiTi", serif'; ctx.textAlign = "center";
    ctx.fillText("小馆食单", 0, -64);
    ctx.font = '17px "KaiTi", serif';
    ctx.fillText("阳春热面  5元", 0, -24);
    ctx.fillText("老陈温酒  8元", 0, 12);
    ctx.fillText("五香花生  3元", 0, 48);
    ctx.fillStyle = "#F2CA74"; ctx.font = '14px "KaiTi", serif';
    ctx.fillText("有缘拼桌免费添汤", 0, 80);
    ctx.restore();
  }

  function drawRedFlowerSticker(ctx, x, y, r, rand) {
    // 彩蛋④ & ⑱：手绘「送你一朵小红花」暖心贴纸
    ctx.save();
    ctx.translate(x, y);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = "#D94438";
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.44, r * 0.34, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#F6CC5C"; ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawTicket(ctx, x, y, w, h, code, rand, style) {
    ctx.save();
    ctx.translate(x, y);
    const isHsr = style === "hsr";
    const bg = isHsr ? ["#C8E2F2", "#AED3EA", "#DFF0FA"] : ["#F9F1DC", "#EDE0BE", "#FFF8E8"];
    wcFill(ctx, wcRect(-w / 2, -h / 2, w, h), bg, rand, { passes: 3, wobble: 1.6, alpha: 0.94, blotches: 3 });
    wcStroke(ctx, wcRect(-w / 2, -h / 2, w, h), isHsr ? "#3B6482" : "#7D6145", 2.8, rand, true, 1.1);
    wcStroke(ctx, [[-w * 0.42, -h * 0.14], [w * 0.42, -h * 0.14]], isHsr ? "#2C5E8C" : "#C94338", 4.5, rand, false, 0.9);
    ctx.fillStyle = isHsr ? "#1F4463" : "#5A3F2B";
    ctx.font = `bold ${Math.round(h * 0.32)}px "Microsoft YaHei", sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(code || "K2016", 0, h * 0.18);
    ctx.restore();
  }

  function drawNotebook(ctx, x, y, w, h, rand, open, writeProgress) {
    ctx.save();
    ctx.translate(x, y);
    if (open) {
      wcFill(ctx, wcRect(-w / 2, -h / 2, w / 2 - 4, h), ["#FBF5E6", "#F0E5CC"], rand, { passes: 2, wobble: 1.4, alpha: 0.95, blotches: 2 });
      wcFill(ctx, wcRect(4, -h / 2, w / 2 - 4, h), ["#FBF5E6", "#EFE4CA"], rand, { passes: 2, wobble: 1.4, alpha: 0.95, blotches: 2 });
      wcStroke(ctx, wcRect(-w / 2, -h / 2, w, h), "#6E5238", 2.8, rand, true, 1.1);
      wcStroke(ctx, [[0, -h / 2], [0, h / 2]], "#7A5B40", 3.2, rand, false, 0.9);
      // 彩蛋⑭：手写「吃饭 / 恰饭 / 食饭」方言笔记（支持随 writeProgress 0→1 渐现落纸笔迹！）
      const wp = writeProgress != null ? clamp01(writeProgress) : 1.0;
      const fSize = Math.max(12, Math.round(h * 0.19));
      ctx.font = `${fSize}px "KaiTi", serif`; ctx.textAlign = "center";
      ctx.fillStyle = "#5B4333";
      ctx.fillText("恰饭 · 食饭", -w * 0.25, -h * 0.12);
      // 右页随笔尖实时书写的渐现文字与墨迹下划线
      const line2 = "吃饭 · 干饭";
      const chars = Math.max(0, Math.round(line2.length * wp));
      ctx.fillStyle = "#9E4638";
      ctx.fillText(line2.slice(0, chars), w * 0.25, h * 0.15);
      if (wp > 0.05) {
        ctx.strokeStyle = "rgba(158, 70, 56, 0.55)"; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(w * 0.08, h * 0.27);
        ctx.lineTo(w * 0.08 + w * 0.34 * wp, h * 0.27);
        ctx.stroke();
      }
    } else {
      wcFill(ctx, wcRect(-w / 2, -h / 2, w, h), ["#A67A50", "#8D633E", "#BA8E62"], rand, { passes: 3, wobble: 1.6, alpha: 0.92, blotches: 4 });
      wcStroke(ctx, wcRect(-w / 2, -h / 2, w, h), "#4A301D", 3.0, rand, true, 1.1);
    }
    ctx.restore();
  }

  function drawNoodleBowl(ctx, x, y, s, rand, withSteam, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    softHalo(ctx, 0, 26, 58, 14, "rgba(48, 28, 16, 0.28)");
    const bowl = [[-54, -8], [54, -8], [42, 24], [24, 34], [-24, 34], [-42, 24]];
    wcFill(ctx, bowl, ["#FAF5E8", "#EAE0CC", "#DFD2B8"], rand, { passes: 3, wobble: 1.3, alpha: 0.95, blotches: 3 });
    // 青花瓷腰线纹理
    wcStroke(ctx, [[-44, 10], [44, 10]], "#4A7296", 3.2, rand, false, 0.8);
    wcStroke(ctx, bowl, "#594333", 2.6, rand, true, 1.0);
    wcFill(ctx, [[-48, -10], [0, -20], [48, -10], [0, 4]], ["#EBB85E", "#DFA448"], rand, { passes: 2, wobble: 1.1, alpha: 0.92, blotches: 2 });
    wcStroke(ctx, [[-34, -9], [-8, -14], [22, -8]], "#FFF1C4", 4.0, rand, false, 1.2);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = "#5B8F4C"; ctx.beginPath(); ctx.arc(-24 + i * 9.5, -10 + (i % 2) * 4, 3.0, 0, Math.PI * 2); ctx.fill();
    }
    if (withSteam !== false) drawSteam(ctx, 0, -24, 68, 118, rand, { curls: 3, width: 12, alpha: 0.46, t: t || 0 });
    ctx.restore();
  }

  function drawWinePotAndCups(ctx, x, y, s, rand) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const pot = [[-16, -42], [16, -42], [26, -8], [22, 24], [-22, 24], [-26, -8]];
    wcFill(ctx, pot, ["#D5C4A8", "#BFA988", "#E6D8C0"], rand, { passes: 3, wobble: 1.2, alpha: 0.94, blotches: 3 });
    wcStroke(ctx, pot, "#5A4230", 2.4, rand, true, 0.9);
    // 粗瓷花生米小碟
    wcFill(ctx, ellipsePts(0, 30, 32, 10, 14), ["#EFE5CE", "#DFD2B8"], rand, { passes: 2, wobble: 0.8, alpha: 0.92, blotches: 1 });
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = "#B87C48"; ctx.beginPath(); ctx.ellipse(i * 7, 29 + (i % 2) * 2, 4, 2.5, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    for (const cx of [-48, 48]) {
      wcFill(ctx, wcRect(cx - 11, 2, 22, 22), ["#FAF4E6", "#E8DBC2"], rand, { passes: 2, wobble: 0.8, alpha: 0.92, blotches: 1 });
      wcStroke(ctx, wcRect(cx - 11, 2, 22, 22), "#5C4432", 2.2, rand, true, 0.8);
      ctx.fillStyle = "#E4A84E"; ctx.beginPath(); ctx.ellipse(cx, 3, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 真实比例绿皮火车（单节车厢基准高 240px，缩放时与人物身高 2.6× 严格匹配！）
  function drawGreenTrain(ctx, x, y, scale, rand, opts) {
    opts = opts || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // 车体松绿（总高 240px，窗高 84px，黄腰线，拱形雪白车顶）
    wcFill(ctx, wcRect(0, -238, 1040, 228), ["#2D5549", "#23463C", "#3A6A5B"], rand, { passes: 3, wobble: 2.5, alpha: 0.90, blotches: 9 });
    // 车厢底部转向架与黑底梁
    wcFill(ctx, wcRect(0, -18, 1040, 18), ["#242A2C", "#1B2022"], rand, { passes: 2, wobble: 1.0, alpha: 0.95, blotches: 1 });
    // 拱形雪白车顶
    wcFill(ctx, [[-6, -236], [1046, -236], [1032, -264], [10, -264]], ["#E8EEF0", "#D3DFE5"], rand, { passes: 2, wobble: 2.2, alpha: 0.92, blotches: 3 });
    // 经典暖黄腰线
    wcFill(ctx, wcRect(0, -96, 1040, 16), ["#E8BE65", "#D6A84C"], rand, { passes: 2, wobble: 1.2, alpha: 0.90, blotches: 0 });
    wcStroke(ctx, wcRect(0, -238, 1040, 228), "#1A3029", 3.5, rand, true, 1.8);

    // 彩蛋⑲：车厢中段经典红白水牌「2016 临客 · 开往远方」
    wcFill(ctx, wcRect(420, -76, 180, 32), ["#FAF4E6", "#EAE0CA"], rand, { passes: 2, wobble: 0.8, alpha: 0.94, blotches: 1 });
    wcStroke(ctx, wcRect(420, -76, 180, 32), "#B83B32", 2.2, rand, true, 0.7);
    ctx.fillStyle = "#8C2C24"; ctx.font = 'bold 14px "Microsoft YaHei", sans-serif'; ctx.textAlign = "center";
    ctx.fillText("K2016 · 开往远方", 510, -56);

    // 暖灯车窗（带窗格横档与暖光溢出）
    for (let i = 0; i < 8; i++) {
      if (opts.skipDoorIndex === i) continue;
      const wx = 44 + i * 120;
      wcFill(ctx, wcRect(wx, -196, 86, 82), opts.litWindows !== false ? ["#FFE9A6", "#F4C268"] : ["#5A7B8C", "#456373"], rand, { passes: 2, wobble: 1.4, alpha: 0.90, blotches: 3 });
      wcStroke(ctx, [[wx, -158], [wx + 86, -158]], "#344E46", 2.4, rand, false, 0.7);
      wcStroke(ctx, wcRect(wx, -196, 86, 82), "#1D332C", 2.6, rand, true, 1.0);
      if (opts.litWindows !== false) softHalo(ctx, wx + 43, -155, 76, 56, "rgba(255, 226, 146, 0.24)");
    }
    ctx.restore();
  }

  // =========================================================================
  // SCENE 01 & 30A: 冬夜 / 黎明破晓老车站广场全景（含「方山站→远方」站牌！）
  // =========================================================================
  function drawStationExterior(ctx, opt) {
    const rand = makeRng(opt.seed || 101);
    const isDawn = opt.phase === "dawn";
    fillPaperBase(ctx, isDawn ? "#FBF4E6" : "#EDF3F6");

    // 远景天空三层空气透视湿画
    const skyCols = isDawn ? ["#E8C294", "#F6DEB8", "#B9CFD9"] : ["#496A7E", "#6F9EB6", "#9BC4D4"];
    wcFill(ctx, wcRect(-40, -40, W + 80, 680), skyCols, rand, { passes: 4, wobble: 6, alpha: 0.62, blotches: 11 });
    softHalo(ctx, isDawn ? 1480 : 1380, isDawn ? 290 : 480, 680, 420, isDawn ? "rgba(255, 226, 162, 0.68)" : "rgba(232, 208, 172, 0.34)");

    // 远山、水塔与电线杆剪影（增强层次纵深！）
    wcFill(ctx, [[0, 620], [360, 505], [880, 565], [1480, 480], [1920, 555], [1920, 740], [0, 740]],
      isDawn ? ["#B4BFC4", "#C9C3B8"] : ["#587586", "#466172"], rand, { passes: 3, wobble: 8, alpha: 0.48, blotches: 6 });
    // 远景电线杆与微微下垂的架空电线
    for (const px of [180, 640, 1060]) {
      wcStroke(ctx, [[px, 310], [px, 670]], "#3E5360", 5, rand, false, 1.2);
      wcStroke(ctx, [[px - 26, 340], [px + 26, 340]], "#3E5360", 3.5, rand, false, 0.8);
    }
    wcStroke(ctx, [[0, 345], [180, 340], [410, 368], [640, 340], [850, 366], [1060, 340], [1260, 360]], "#475B68", 2.0, rand, false, 1.0);

    // 积雪站台与青石广场（锚定 y = 665）
    wcFill(ctx, wcRect(-40, 650, W + 80, 470),
      isDawn ? ["#F5EDE0", "#E7DFCF", "#D7D2C6"] : ["#DCE6EB", "#C9DBE3", "#E8EEF0"],
      rand, { passes: 4, wobble: 6, alpha: 0.78, blotches: 9 });
    wcStroke(ctx, [[0, 765], [1920, 695]], "#475963", 5.5, rand, false, 1.8);
    wcStroke(ctx, [[0, 796], [1920, 718]], "#475963", 5.0, rand, false, 1.8);

    // 左侧真实高大松绿皮火车
    const u = opt.u != null ? opt.u : 1.0;
    const t = opt.t || 0;
    drawGreenTrain(ctx, isDawn ? 120 : 20, 760, 0.88, rand, { litWindows: true });
    drawSteam(ctx, isDawn ? 920 : 840, 520, 150, 250, rand, { curls: 4, driftX: 95, width: 32, alpha: 0.46, t: t });

    // 彩蛋⑮：经典老车站白底蓝字站牌「方山站 → 远方」
    wcStroke(ctx, [[960, 560], [960, 795]], "#3F5461", 6, rand, false, 1.2);
    wcStroke(ctx, [[1090, 560], [1090, 795]], "#3F5461", 6, rand, false, 1.2);
    wcFill(ctx, wcRect(942, 565, 166, 78), ["#FAF7EE", "#E6E2D5"], rand, { passes: 2, wobble: 1.5, alpha: 0.95, blotches: 2 });
    wcStroke(ctx, wcRect(942, 565, 166, 78), "#35556B", 3.5, rand, true, 1.0);
    ctx.fillStyle = "#26465C"; ctx.font = 'bold 26px "Microsoft YaHei", sans-serif'; ctx.textAlign = "center";
    ctx.fillText("方 山 站", 1025, 602);
    ctx.fillStyle = "#5B7485"; ctx.font = '15px "Microsoft YaHei", sans-serif';
    ctx.fillText("→ 远方", 1025, 628);

    // 右侧暖灯小酒馆建筑（厚雪瓦檐 + 暖红灯笼 + 木格窗 + 铜铃门）
    const tx = 1150, ty = 325;
    wcFill(ctx, [[tx - 45, ty + 48], [tx + 345, ty - 52], [tx + 725, ty + 48], [tx + 695, ty + 84], [tx - 15, ty + 84]],
      ["#52433B", "#665348", "#E8EEF0"], rand, { passes: 3, wobble: 4, alpha: 0.88, blotches: 5 });
    wcFill(ctx, wcRect(tx, ty + 76, 675, 395), ["#A67954", "#8D6240", "#BC916B"], rand, { passes: 4, wobble: 4, alpha: 0.86, blotches: 8 });
    wcStroke(ctx, wcRect(tx, ty + 76, 675, 395), "#4B301E", 4.0, rand, true, 2.0);
    // 檐下暖红小灯笼（烟火陈设）
    for (const lx of [tx + 38, tx + 628]) {
      softHalo(ctx, lx, ty + 140, 75, 75, "rgba(242, 138, 92, 0.45)");
      wcFill(ctx, ellipsePts(lx, ty + 140, 22, 26, 12), ["#D43F34", "#B52E24"], rand, { passes: 2, wobble: 1.2, alpha: 0.94, blotches: 2 });
    }
    // 招牌「小酒馆」
    wcFill(ctx, wcRect(tx + 185, ty + 102, 260, 66), ["#EBC47D", "#D9A958"], rand, { passes: 3, wobble: 2.0, alpha: 0.92, blotches: 3 });
    wcStroke(ctx, wcRect(tx + 185, ty + 102, 260, 66), "#59371F", 3.2, rand, true, 1.4);
    ctx.fillStyle = "#4A2914"; ctx.font = 'bold 34px "KaiTi", "STKaiti", serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("小酒馆", tx + 315, ty + 136);

    // 暖黄大木格窗（画心偏右锚点，承接 S01→S02 光斑！）
    const wx = tx + 195, wy = ty + 202, ww = 340, wh = 198;
    softHalo(ctx, wx + ww * 0.5, wy + wh * 0.5, 440, 340, "rgba(255, 224, 140, 0.52)");
    wcFill(ctx, wcRect(wx, wy, ww, wh), ["#FFE79E", "#F7C86A", "#FFF1BF"], rand, { passes: 3, wobble: 2.5, alpha: 0.92, blotches: 5 });
    wcStroke(ctx, wcRect(wx, wy, ww, wh), "#4E2F1B", 5.0, rand, true, 1.8);
    wcStroke(ctx, [[wx + ww / 3, wy], [wx + ww / 3, wy + wh]], "#4E2F1B", 3.5, rand, false, 1.2);
    wcStroke(ctx, [[wx + ww * 2 / 3, wy], [wx + ww * 2 / 3, wy + wh]], "#4E2F1B", 3.5, rand, false, 1.2);
    wcStroke(ctx, [[wx, wy + wh / 2], [wx + ww, wy + wh / 2]], "#4E2F1B", 3.5, rand, false, 1.2);

    // 木门与雪阶
    wcFill(ctx, wcRect(tx + 48, ty + 202, 112, 265), ["#7A4D30", "#613A22"], rand, { passes: 3, wobble: 2, alpha: 0.90, blotches: 4 });
    wcStroke(ctx, wcRect(tx + 48, ty + 202, 112, 265), "#3C2213", 3.5, rand, true, 1.4);
    softHalo(ctx, wx + 160, 845, 360, 95, "rgba(255, 214, 128, 0.38)");

    // 精细水彩远景旅人（绑定真实水平位移轨迹与步态相位！）
    const p1x = lerp(290, 390, u), p2x = lerp(560, 480, u), p3x = lerp(890, 975, u);
    drawWatercolorPasserby(ctx, { x: p1x, y: 845, scale: 0.68, facing: "right", variant: 0, phase: 0.2 + (p1x - 290) / 110, fog: 0.15, seed: 501 });
    drawWatercolorPasserby(ctx, { x: p2x, y: 820, scale: 0.58, facing: "left", variant: 3, phase: 0.6 + (560 - p2x) / 95, fog: 0.22, seed: 502 });
    drawWatercolorPasserby(ctx, { x: p3x, y: 865, scale: 0.76, facing: "right", variant: 1, phase: 0.4 + (p3x - 890) / 120, fog: 0.10, seed: 503 });

    drawSnow(ctx, rand, isDawn ? 22 : 105, { t: t, wind: -0.35 });
  }

  // =========================================================================
  // SCENE 05–14: 2016/2025 小酒馆全套独立烟火场景（绝不空旷重复！）
  // =========================================================================
  function drawTavernBackdrop(ctx, rand, opt) {
    const dusk = opt.dusk || 0;
    fillPaperBase(ctx, "#F3E8D3");
    // 斑驳暖灰泥与护墙板木纹墙面（告别平涂！）
    wcFill(ctx, wcRect(-40, -40, W + 80, 560), ["#DFC198", "#CDA878", "#EAD0AA"], rand, { passes: 4, wobble: 6, alpha: 0.78, blotches: 11 });
    wcFill(ctx, wcRect(-40, 500, W + 80, 580), ["#A8794D", "#91643B", "#BC8D5F"], rand, { passes: 3, wobble: 5, alpha: 0.86, blotches: 8 });
    wcStroke(ctx, [[0, 505], [W, 505]], "#6B4527", 6, rand, false, 1.8);
    for (let x = 80; x < 920; x += 95) {
      dryCrayon(ctx, x, 510, x, 920, "#633E20", 8, rand, 0.14);
    }

    // 墙面满满烟火陈设：彩蛋㉑「2016·6月21日老挂历」+「小馆食单木牌」+ 暖木酒架酒坛！
    if (opt.showWallDecor !== false) {
      drawOldCalendar(ctx, 210, 285, rand);
      drawWoodenMenu(ctx, 415, 295, rand);
      // 暖木酒架与陶酒坛/玻璃瓶
      wcFill(ctx, wcRect(545, 225, 320, 22), ["#6E4629", "#55341C"], rand, { passes: 2, wobble: 1.5, alpha: 0.92, blotches: 2 });
      for (let i = 0; i < 5; i++) {
        const bx = 575 + i * 58;
        const bh = i % 2 === 0 ? 68 : 54;
        wcFill(ctx, wcRect(bx, 225 - bh, 32, bh), i % 2 === 0 ? ["#5B7D65", "#43614C"] : ["#B87C48", "#966032"], rand, { passes: 2, wobble: 1.0, alpha: 0.90, blotches: 2 });
        wcStroke(ctx, wcRect(bx, 225 - bh, 32, bh), "#362519", 2.0, rand, true, 0.8);
      }
      // 彩蛋④：酒架角悄悄贴着一朵小红花贴纸
      drawRedFlowerSticker(ctx, 560, 255, 16, rand);
    }

    // 右壁 3×2 大木格玻璃窗（固定世界坐标，透出真实比例绿皮车与霜雪！）
    const wx = opt.winX != null ? opt.winX : 960;
    const wy = opt.winY != null ? opt.winY : 110;
    const ww = opt.winW != null ? opt.winW : 890;
    const wh = opt.winH != null ? opt.winH : 515;

    const outSky = dusk === -1 ? ["#F0CFA2", "#C7D8E0"]
      : (dusk >= 0.8 ? ["#324D5E", "#4A6A7E"] : (dusk > 0.2 ? ["#C9967B", "#6D8FA3"] : ["#547D94", "#7AAEC4"]));
    wcFill(ctx, wcRect(wx, wy, ww, wh), outSky, rand, { passes: 3, wobble: 3, alpha: 0.92, blotches: 6 });

    if (opt.trainOutside !== false) {
      ctx.save();
      ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
      drawGreenTrain(ctx, wx + (opt.trainShift || -40), wy + wh + 25, 1.15, rand, { litWindows: true });
      if (opt.clockOutside) {
        const cx = wx + ww - 130, cy = wy + 125;
        wcFill(ctx, ellipsePts(cx, cy, 56, 56, 18), ["#FAF4E2", "#EDE0BE"], rand, { passes: 2, wobble: 1.8, alpha: 0.96, blotches: 1 });
        wcStroke(ctx, ellipsePts(cx, cy, 56, 56, 18), "#3A4E5A", 4.5, rand, true, 1.4);
        wcStroke(ctx, [[cx, cy], [cx, cy - 36]], "#2B3A42", 4.2, rand, false, 0.5);
        wcStroke(ctx, [[cx, cy], [cx + 28, cy + 12]], "#B54135", 3.6, rand, false, 0.5);
      }
      drawSnow(ctx, rand, dusk >= 0.8 ? 90 : 48, { wind: -0.35, t: opt.t || 0 });
      ctx.restore();
    }
    // 窗角冰霜水彩晕染
    softHalo(ctx, wx + 40, wy + 40, 140, 110, "rgba(232, 244, 250, 0.42)");
    softHalo(ctx, wx + ww - 40, wy + wh - 40, 160, 110, "rgba(232, 244, 250, 0.42)");
    wcStroke(ctx, wcRect(wx, wy, ww, wh), "#4E2F1B", 11, rand, true, 2.2);
    wcStroke(ctx, [[wx + ww / 3, wy], [wx + ww / 3, wy + wh]], "#4E2F1B", 7, rand, false, 1.4);
    wcStroke(ctx, [[wx + ww * 2 / 3, wy], [wx + ww * 2 / 3, wy + wh]], "#4E2F1B", 7, rand, false, 1.4);
    wcStroke(ctx, [[wx, wy + wh / 2], [wx + ww, wy + wh / 2]], "#4E2F1B", 7, rand, false, 1.4);

    drawWarmLamp(ctx, opt.lampX != null ? opt.lampX : 790, 142, rand, 560);
  }

  function drawForegroundTable(ctx, y, rand, props) {
    props = props || {};
    wcFill(ctx, wcRect(-20, y, W + 40, H - y + 40), ["#B37945", "#9B6535", "#C68E58"], rand, { passes: 4, wobble: 4, alpha: 0.96, blotches: 8 });
    for (let ly = y + 28; ly < H; ly += 44) {
      dryCrayon(ctx, 0, ly, W, ly + (rand() - 0.5) * 10, "#5B381D", 12, rand, 0.16);
    }
    wcStroke(ctx, [[0, y], [W, y]], "#533219", 6.5, rand, false, 2.0);
    if (props.wine) drawWinePotAndCups(ctx, props.wineX || 960, y + 40, props.wineScale || 1.12, rand);
    if (props.ticket) drawTicket(ctx, props.ticketX || 1155, y + 66, 138, 76, "K2016", rand, "old");
    if (props.noodles) {
      drawNoodleBowl(ctx, props.noodleX1 || 800, y + 44, 1.12, rand, true, props.t || 0);
      if (props.twoNoodles) drawNoodleBowl(ctx, props.noodleX2 || 1120, y + 44, 1.12, rand, true, props.t || 0);
    }
    if (props.notebook) drawNotebook(ctx, props.nbX || 990, y + 60, 235, 118, rand, true, props.writeProgress);
  }

  function drawTavernInterior(ctx, opt) {
    const rand = makeRng(opt.seed || 300);
    const mode = opt.mode || "table";
    const u = opt.u != null ? opt.u : 1.0;
    const t = opt.t || 0;
    const gestureArc = clamp01(u / 0.58);

    if (mode === "window_peek" || mode === "dawn_window") {
      // S05 结霜窗窥视（随 u 融霜渐明） / S74 黎明窗影「方」字与迎客
      drawTavernBackdrop(ctx, rand, { dusk: mode === "dawn_window" ? -1 : 0, winX: 1180, winW: 660, showWallDecor: true, t: t });
      if (mode === "dawn_window") {
        const tx = lerp(520, 710, u);
        MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "stage", x: 1200, y: 890, scale: 2.25, facing: "left", action: "wave", expression: "happy", lighting: "warm_tavern", animTime: t, arc: u, seed: 741 });
        MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "stage", x: tx, y: 900, scale: 2.25, facing: "right", action: "walk", phase: (tx - 520) / 145, expression: "happy", lighting: "warm_tavern", animTime: t, seed: 742 });
      }
      const frostAlpha = mode === "dawn_window" ? 0.44 : lerp(0.68, 0.34, easeOutCubic(u));
      wcFill(ctx, wcRect(0, 0, W, H), mode === "dawn_window" ? ["rgba(246,236,214,0.20)"] : ["rgba(196,222,236,0.62)"], rand, { passes: 2, wobble: 6, alpha: frostAlpha, blotches: 5 });
      if (mode === "window_peek") {
        softHalo(ctx, 960, 500, lerp(280, 480, easeOutCubic(u)), lerp(240, 380, easeOutCubic(u)), "rgba(255, 232, 162, 0.72)");
        drawSteam(ctx, 960, 680, 260, 320, rand, { curls: 3, width: 42, alpha: 0.35, t: t });
      } else {
        ctx.save(); ctx.globalAlpha = 0.52;
        wcStroke(ctx, [[945, 345], [965, 385]], "#FFF5D6", 10, rand, false, 2);
        wcStroke(ctx, [[855, 415], [1065, 410]], "#FFF5D6", 10, rand, false, 2);
        wcStroke(ctx, [[955, 415], [940, 520], [875, 595]], "#FFF5D6", 10, rand, false, 2);
        wcStroke(ctx, [[945, 480], [1025, 485], [1005, 585], [970, 565]], "#FFF5D6", 10, rand, false, 2);
        ctx.restore();
      }
      wcStroke(ctx, [[640, 0], [640, H]], "#4B2E1B", 26, rand, false, 2.2);
      wcStroke(ctx, [[1280, 0], [1280, H]], "#4B2E1B", 26, rand, false, 2.2);
      wcStroke(ctx, [[0, 540], [W, 540]], "#4B2E1B", 26, rand, false, 2.2);
      return;
    }

    if (mode === "window_fang") {
      // S13 霜雾窗玻璃前景「方」字四笔实时书写 + 水珠缓缓滑落（彩蛋⑬）
      const drawP = clamp01((u - 0.06) / 0.68);
      drawTavernBackdrop(ctx, rand, { dusk: 0, winX: 120, winY: 50, winW: 1680, winH: 890, showWallDecor: false, t: t });
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 740, y: 925, scale: 2.75, facing: "front", action: "draw_window_frost", arc: drawP, expression: "happy", lighting: "warm_tavern", animTime: t, seed: 131 });
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 1220, y: 925, scale: 2.68, facing: "front", action: "sit_table", expression: "happy", lighting: "warm_tavern", animTime: t, seed: 132 });
      wcFill(ctx, wcRect(0, 0, W, H), ["#DCEAF0", "#EBF3F7"], rand, { passes: 2, wobble: 6, alpha: 0.44, blotches: 5 });
      const strokePart = (pts, s0, s1) => {
        const k = clamp01((drawP - s0) / (s1 - s0));
        if (k <= 0.01) return;
        const out = [pts[0]];
        const segs = pts.length - 1;
        const prog = k * segs;
        for (let i = 0; i < segs; i++) {
          if (prog >= i + 1) out.push(pts[i + 1]);
          else if (prog > i) {
            const f = prog - i;
            out.push([lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]);
          }
        }
        wcStroke(ctx, out, "#436375", 16, rand, false, 3);
      };
      strokePart([[935, 240], [965, 300]], 0.00, 0.16);
      strokePart([[805, 345], [1115, 335]], 0.16, 0.42);
      strokePart([[945, 345], [920, 500], [820, 615]], 0.42, 0.70);
      strokePart([[935, 445], [1055, 455], [1025, 605], [970, 575]], 0.70, 1.00);
      if (u > 0.70) {
        const dropK = easeOutCubic((u - 0.70) / 0.30);
        ctx.fillStyle = "rgba(255,255,255,0.84)";
        ctx.beginPath(); ctx.ellipse(1042, lerp(485, 585, dropK), 10, 20, 0.08, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }

    if (mode === "ticket_macro") {
      // S15 微距桌面：茶杯底轻压 K2016 旧车票 + 动态热气
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#AE7543", "#945F33", "#C28A56"], rand, { passes: 4, wobble: 6, alpha: 0.88, blotches: 9 });
      for (let y = 70; y < H; y += 64) dryCrayon(ctx, 0, y, W, y + 10, "#5C391D", 14, rand, 0.15);
      softHalo(ctx, 960, 460, 680, 500, "rgba(255, 226, 152, 0.48)");
      drawTicket(ctx, 880, 520, 640, 345, "K2016 · 远方", rand, "old");
      wcFill(ctx, [[1080, 285], [1285, 285], [1262, 505], [1102, 505]], ["#FAF4E6", "#E3D6BE"], rand, { passes: 3, wobble: 2, alpha: 0.95, blotches: 3 });
      wcStroke(ctx, [[1080, 285], [1285, 285], [1262, 505], [1102, 505]], "#5E4532", 4.2, rand, true, 1.4);
      drawSteam(ctx, 1185, 275, 130, 220, rand, { curls: 3, driftX: -95, width: 28, alpha: 0.54, t: t });
      return;
    }

    if (mode === "bag_macro") {
      // S18 旧帆布行囊微距（拉链单向滑合 0→1！）
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#8E6443", "#775032", "#A47855"], rand, { passes: 4, wobble: 6, alpha: 0.85, blotches: 8 });
      softHalo(ctx, 960, 470, 640, 460, "rgba(255, 226, 152, 0.38)");
      const bag = [[420, 340], [1480, 340], [1530, 825], [380, 825]];
      wcFill(ctx, bag, ["#B08B5A", "#967245", "#C59F6D"], rand, { passes: 4, wobble: 5, alpha: 0.94, blotches: 8 });
      wcStroke(ctx, bag, "#4B341E", 5.5, rand, true, 2.2);
      wcFill(ctx, [[540, 200], [950, 222], [928, 420], [520, 400]], ["#FBF5E6", "#ECE1C8"], rand, { passes: 2, wobble: 2, alpha: 0.96, blotches: 2 });
      ctx.fillStyle = "#5C402D"; ctx.font = 'bold 28px "KaiTi", serif'; ctx.textAlign = "center";
      ctx.fillText("理想与尊严", 740, 260);
      for (let i = 0; i < 5; i++) wcStroke(ctx, [[565, 286 + i * 18], [900, 302 + i * 18]], "#64503E", 2.0, rand, false, 0.8);
      wcFill(ctx, [[965, 245], [1285, 268], [1265, 412], [955, 400]], ["#C8493C", "#A8362B"], rand, { passes: 3, wobble: 2.5, alpha: 0.94, blotches: 3 });
      wcFill(ctx, wcRect(1265, 325, 165, 52), ["#DDE4E9", "#B4BFC7"], rand, { passes: 2, wobble: 1, alpha: 0.96, blotches: 1 });
      for (let i = 0; i < 6; i++) { ctx.fillStyle = "#3B444C"; ctx.fillRect(1285 + i * 22, 344, 12, 16); }
      wcStroke(ctx, [[440, 422], [1460, 422]], "#E4BE62", 10, rand, false, 1.8);
      const zipX = lerp(920, 1260, easeOutCubic(clamp01(u / 0.75)));
      wcFill(ctx, wcRect(zipX, 394, 52, 62), ["#F2CF72", "#C49538"], rand, { passes: 2, wobble: 1, alpha: 0.96, blotches: 1 });
      return;
    }

    if (mode === "noodle_stove") {
      // S22 小酒馆灶台滚烫青花瓷面碗 + 手写菜单 + 老板娘端面
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#B88656", "#9D6C40", "#CA9A68"], rand, { passes: 4, wobble: 6, alpha: 0.85, blotches: 8 });
      drawWoodenMenu(ctx, 290, 290, rand);
      softHalo(ctx, 900, 520, 620, 460, "rgba(255, 234, 168, 0.54)");
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "past", x: 1380, y: 925, scale: 2.55, facing: "left", action: "serve_noodles", expression: "happy", lighting: "warm_tavern", animTime: t, seed: 221 });
      drawNoodleBowl(ctx, 840, 620, 4.1, rand, true, t);
      return;
    }

    if (mode === "tv_watch") {
      // S60 千里外 2025 除夕小酒馆：复古彩电播春晚 + 桌上年夜饺子（彩蛋㉕）+ 老板娘单向拭泪定格！
      drawTavernBackdrop(ctx, rand, { dusk: 1, winX: 1140, winW: 700, showWallDecor: false, t: t });
      wcFill(ctx, [[1220, 180], [1270, 130], [1320, 180], [1270, 230]], ["#C93E34"], rand, { passes: 2, wobble: 1.4, alpha: 0.90, blotches: 1 });
      wcFill(ctx, wcRect(175, 230, 435, 320), ["#6F472B", "#58361F"], rand, { passes: 3, wobble: 3, alpha: 0.94, blotches: 4 });
      wcStroke(ctx, wcRect(175, 230, 435, 320), "#321D10", 5, rand, true, 1.8);
      wcFill(ctx, wcRect(212, 265, 325, 245), ["#3D2820", "#C94338", "#FFE69E"], rand, { passes: 3, wobble: 2, alpha: 0.92, blotches: 4 });
      softHalo(ctx, 375, 385, 240, 180, "rgba(255, 224, 152, 0.40)");
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "stage", x: 375, y: 495, scale: 0.85, facing: "front", action: "mic_sing_stand", expression: "singing", lighting: "stage_spotlight", animTime: t, seed: 601 });
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "stage", x: 1120, y: 925, scale: 2.62, facing: "left", action: "wipe_tear", arc: gestureArc, expression: "teary_smile", lighting: "warm_tavern", animTime: t, seed: 602 });
      drawForegroundTable(ctx, 810, rand, { wine: true, wineX: 980, wineScale: 0.92, t: t });
      wcFill(ctx, ellipsePts(760, 862, 68, 26, 16), ["#FAF5E8", "#E6DBC4"], rand, { passes: 2, wobble: 1.0, alpha: 0.95, blotches: 1 });
      for (let i = -2; i <= 2; i++) wcFill(ctx, ellipsePts(760 + i * 22, 856 + (i % 2) * 5, 13, 8, 10), ["#FFFDF6", "#EDE2CC"], rand, { passes: 1, wobble: 0.5, alpha: 0.96, blotches: 0 });
      drawSteam(ctx, 760, 825, 90, 120, rand, { curls: 2, width: 14, alpha: 0.40, t: t });
      return;
    }

    const dynTrainShift = opt.trainFlash ? lerp(280, -340, u) : (opt.trainShift || -40);
    drawTavernBackdrop(ctx, rand, { dusk: opt.dusk || 0, trainOutside: opt.trainOutside !== false, trainShift: dynTrainShift, clockOutside: !!opt.clockOutside, t: t });

    if (mode === "entrance") {
      // S06 真实行走轨迹：薛之谦推门走入(0..0.72) → 停步望向热情老板娘(0.72..1.0)！
      const walkK = clamp01(u / 0.72);
      const xueX = lerp(340, 600, easeOutCubic(walkK));
      const isWalking = u < 0.72;
      wcFill(ctx, wcRect(70, 115, 270, 760), ["#C4A882", "#AD8F68"], rand, { passes: 3, wobble: 4, alpha: 0.90, blotches: 5 });
      wcStroke(ctx, wcRect(70, 115, 270, 760), "#5E432C", 4, rand, true, 1.8);
      wcFill(ctx, ellipsePts(315, 155, 18, 22, 12), ["#E5BE62", "#C4953A"], rand, { passes: 2, wobble: 0.8, alpha: 0.95, blotches: 1 });
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "past", x: 1320, y: 840, scale: 2.15, facing: "left", action: "wave", arc: u, expression: "happy", lighting: "warm_tavern", animTime: t, seed: 61 });
      wcFill(ctx, wcRect(1040, 690, 860, 260), ["#8E5B37", "#734627"], rand, { passes: 3, wobble: 3, alpha: 0.94, blotches: 5 });
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "past", x: xueX, y: 920, scale: 2.35, facing: "right",
        action: isWalking ? "walk" : "idle", phase: (xueX - 340) / 145,
        expression: "calm", lighting: "warm_tavern", animTime: t, seed: 62
      });
      drawSnow(ctx, rand, 22, { wind: 0.45, t: t });
    } else if (mode === "overview") {
      // S07 满屋烟火斜俯全景：薛之谦稳步走近窗边拼桌(0..0.82) → 停步！
      const walkK = clamp01(u / 0.82);
      const xueX = lerp(780, 1020, easeOutCubic(walkK));
      wcFill(ctx, wcRect(0, 620, W, 460), ["#9B6B43", "#855935", "#AF7C52"], rand, { passes: 3, wobble: 4, alpha: 0.86, blotches: 6 });
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "past", x: 255, y: 765, scale: 1.44, facing: "right", action: "serve_noodles", prop: "noodle_bowl", expression: "happy", lighting: "warm_tavern", animTime: t, seed: 71 });
      MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "past", x: 590, y: 815, scale: 1.48, facing: "right", action: "sit_table", expression: "calm", lighting: "warm_tavern", animTime: t, seed: 72 });
      wcFill(ctx, wcRect(560, 730, 195, 95), ["#A8713F", "#8E5B2E"], rand, { passes: 2, wobble: 2, alpha: 0.94, blotches: 2 });
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 1185, y: 880, scale: 1.75, facing: "right", action: "sit_table", expression: "happy", lighting: "warm_tavern", animTime: t, seed: 73 });
      ctx.save(); ctx.translate(1065, 760); MVCharacters.drawElectricGuitar(ctx, rand, -1.25, 1.35); ctx.restore();
      wcFill(ctx, wcRect(1195, 765, 265, 120), ["#B37945", "#9B6535"], rand, { passes: 3, wobble: 2, alpha: 0.95, blotches: 3 });
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "past", x: xueX, y: 900, scale: 1.78, facing: "right",
        action: u < 0.82 ? "walk" : "idle", phase: (xueX - 780) / 130,
        expression: "calm", lighting: "warm_tavern", animTime: t, seed: 74
      });
    } else if (mode === "stand_pack") {
      // S19 前景赵英俊起身背吉他拎行囊，中后景女旅人背包启程
      const trX = lerp(1340, 1440, u);
      wcFill(ctx, wcRect(0, 650, W, 430), ["#9B6B43", "#855935"], rand, { passes: 3, wobble: 4, alpha: 0.86, blotches: 5 });
      MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "past", x: trX, y: 865, scale: 1.88, facing: "right", action: "carry_backpack", phase: (trX - 1340) / 135, prop: "backpack", expression: "calm", lighting: "warm_tavern", animTime: t, seed: 191 });
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 740, y: 925, scale: 2.38, facing: "right", action: "pack_guitar", arc: gestureArc, prop: "guitar_back", expression: "determined", lighting: "warm_tavern", animTime: t, seed: 192 });
    } else if (mode === "table_zhao") {
      // S10 / S14 赵英俊左侧坐姿中近景
      MVCharacters.drawCharacter(ctx, {
        id: "zhao", outfit: "past", x: 740, y: 960, scale: 3.05,
        facing: opt.zhaoFacing || "right",
        action: opt.zhaoAction || "talk_gesture", arc: gestureArc,
        expression: opt.zhaoExpr || "happy", lighting: "warm_tavern", animTime: t, seed: opt.seed || 100
      });
      drawForegroundTable(ctx, 815, rand, { wine: true, wineX: 1140, ticket: true, ticketX: 1360, t: t });
      if (opt.curvedSteam) drawSteam(ctx, 1020, 750, 260, 320, rand, { curls: 4, driftX: 280, width: 28, alpha: 0.50, t: t });
    } else if (mode === "table_xue") {
      // S11 / S25 / S26 薛之谦右侧坐姿朝左中近景
      // 规范 #3 桌面写字双层渲染（S25）：人物身体(omitNearArm) → 桌面与渐现纸面字迹 → 写字手与笔尖(onlyNearArm)！
      const isDeskLayer = (opt.xueAction === "desk_write" || opt.xueAction === "blow_noodles" || opt.xueAction === "eat_noodles");
      const writeP = opt.xueAction === "desk_write" ? clamp01((u - 0.06) / 0.84) : gestureArc;
      const charOpts = {
        id: "xue", outfit: "past", x: opt.xueX || 1160, y: opt.xueY || 960, scale: opt.xueScale || 3.05,
        facing: "left",
        action: opt.xueAction || "listen_chin",
        arc: writeP,
        prop: opt.xueProp || null,
        expression: opt.xueExpr || "calm", lighting: "warm_tavern", animTime: t, seed: opt.seed || 110
      };
      MVCharacters.drawCharacter(ctx, isDeskLayer ? Object.assign({}, charOpts, { omitNearArm: true }) : charOpts);
      drawForegroundTable(ctx, 800, rand, {
        noodles: !!opt.noodles, noodleX1: 840,
        notebook: !!opt.notebook, nbX: 1052, writeProgress: opt.notebook ? writeP : 1.0,
        wine: !opt.notebook, t: t
      });
      if (isDeskLayer) {
        MVCharacters.drawCharacter(ctx, Object.assign({}, charOpts, { onlyNearArm: true }));
      }
    } else {
      // 靠窗主桌双人/群像（S08/S09/S12/S17/S24/S27/S28/S29）
      wcFill(ctx, wcRect(470, 770, 210, 170), ["#7E4E2D", "#633A1E"], rand, { passes: 2, wobble: 2, alpha: 0.88, blotches: 2 });
      wcFill(ctx, wcRect(1230, 770, 210, 170), ["#7E4E2D", "#633A1E"], rand, { passes: 2, wobble: 2, alpha: 0.88, blotches: 2 });
      ctx.save(); ctx.translate(455, 675); MVCharacters.drawElectricGuitar(ctx, rand, -1.22, 1.85); ctx.restore();

      if (opt.showBoss) {
        MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "past", x: 960, y: 845, scale: 2.02, facing: "front", action: "idle", expression: "happy", lighting: "warm_tavern", animTime: t, seed: 241 });
      }
      if (opt.showTraveler) {
        MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "past", x: 290, y: 865, scale: 1.88, facing: "right", action: "sit_table", expression: "happy", lighting: "warm_tavern", animTime: t, seed: 271 });
      }
      const zScale = opt.wide ? 2.15 : 2.55;
      const xScale = opt.wide ? 2.15 : 2.55;
      const xueStandWalkK = opt.xueStanding ? clamp01(u / 0.50) : 1;
      const xueX = opt.xueStanding ? lerp(1395, 1285, easeOutCubic(xueStandWalkK)) : (opt.wide ? 1120 : 1255);
      const xueAct = (opt.xueStanding && u < 0.50) ? "walk" : (opt.xueAction || "sit_table");
      MVCharacters.drawCharacter(ctx, {
        id: "zhao", outfit: "past",
        x: opt.wide ? 620 : 665, y: opt.wide ? 915 : 925, scale: zScale,
        facing: "right", action: opt.zhaoAction || "sit_table", arc: gestureArc, prop: opt.zhaoProp || null,
        expression: opt.zhaoExpr || "happy", lighting: opt.wide && opt.dusk >= 0.8 ? "dusk_backlight" : "warm_tavern", animTime: t, seed: (opt.seed || 90) + 1
      });
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "past",
        x: xueX, y: opt.xueStanding ? 915 : (opt.wide ? 915 : 925), scale: opt.xueStanding ? 2.38 : xScale,
        facing: "left", action: xueAct, phase: opt.xueStanding ? (1395 - xueX) / 135 : 0, arc: gestureArc, prop: opt.xueProp || null,
        expression: opt.xueExpr || "happy", lighting: opt.wide && opt.dusk >= 0.8 ? "dusk_backlight" : "warm_tavern", animTime: t, seed: (opt.seed || 90) + 2
      });
      drawForegroundTable(ctx, opt.wide ? 820 : 810, rand, {
        wine: true, wineX: opt.wide ? 870 : 960,
        ticket: true, ticketX: opt.wide ? 1030 : 1140,
        noodles: !!opt.noodles, twoNoodles: !!opt.noodles, noodleX1: 810, noodleX2: 1110, t: t
      });
      // S28 斟酒时琥珀酒液细流（在举壶倾身到位后顺畅流向酒杯！）
      if (opt.zhaoAction === "pour_wine" && u > 0.28) {
        const pK = clamp01((u - 0.28) / 0.25);
        ctx.save(); ctx.globalAlpha = 0.78 * pK;
        wcStroke(ctx, [[855, 725], [888, 785], [906, 845]], "#E8A844", 5.2, rand, false, 0.8);
        ctx.restore();
      }
      if (opt.trainFlash) {
        const shift = lerp(420, -480, u);
        ctx.save(); ctx.globalCompositeOperation = "screen";
        wcFill(ctx, [[520 + shift, 0], [820 + shift, 0], [640 + shift, H], [340 + shift, H]], ["rgba(255,232,162,0.28)"], rand, { passes: 1, wobble: 4, alpha: 0.4, blotches: 0 });
        wcFill(ctx, [[1120 + shift, 0], [1420 + shift, 0], [1240 + shift, H], [940 + shift, H]], ["rgba(255,232,162,0.24)"], rand, { passes: 1, wobble: 4, alpha: 0.4, blotches: 0 });
        ctx.restore();
      }
    }
  }

  // =========================================================================
  // SCENE 15–17: 2016 雪夜月台（真实 2.6× 高大绿皮车厢 + 精细多装束水彩群像！）
  // =========================================================================
  function drawPlatformSnow(ctx, opt) {
    const rand = makeRng(opt.seed || 400);
    const mode = opt.mode || "walk_crowd";
    const u = opt.u != null ? opt.u : 1.0;
    const t = opt.t || 0;
    fillPaperBase(ctx, "#E4EEF2");

    wcFill(ctx, wcRect(-40, -40, W + 80, 740), ["#476475", "#6894AA", "#8EB8CA"], rand, { passes: 4, wobble: 6, alpha: 0.68, blotches: 9 });
    wcFill(ctx, wcRect(-40, 705, W + 80, 410), ["#D4E2E8", "#E6EFF2", "#C0D4DD"], rand, { passes: 4, wobble: 5, alpha: 0.84, blotches: 8 });
    wcStroke(ctx, [[0, 760], [1920, 760]], "#D4B059", 7, rand, false, 1.5);

    for (const lx of [340, 1480]) {
      wcStroke(ctx, [[lx, 120], [lx, 745]], "#354956", 12, rand, false, 1.6);
      softHalo(ctx, lx, 165, 310, 250, "rgba(255, 224, 146, 0.48)");
      ctx.fillStyle = "#FFF6D4"; ctx.beginPath(); ctx.arc(lx, 165, 16, 0, Math.PI * 2); ctx.fill();
    }

    if (mode === "walk_crowd") {
      // S21 真实行走位移绑定（绝无滑步跑步机！）
      drawGreenTrain(ctx, 560, 735, 1.38, rand, { litWindows: true });
      const b1 = lerp(210, 310, u), b2 = lerp(695, 585, u), b3 = lerp(1265, 1375, u), b4 = lerp(1680, 1565, u);
      drawWatercolorPasserby(ctx, { x: b1, y: 792, scale: 0.94, facing: "right", variant: 0, phase: 0.15 + (b1 - 210) / 115, fog: 0.18, seed: 2101 });
      drawWatercolorPasserby(ctx, { x: b2, y: 792, scale: 0.94, facing: "left", variant: 3, phase: 0.55 + (695 - b2) / 115, fog: 0.18, seed: 2102 });
      drawWatercolorPasserby(ctx, { x: b3, y: 792, scale: 0.94, facing: "right", variant: 4, phase: 0.35 + (b3 - 1265) / 115, fog: 0.18, seed: 2103 });
      drawWatercolorPasserby(ctx, { x: b4, y: 792, scale: 0.94, facing: "left", variant: 2, phase: 0.75 + (1680 - b4) / 115, fog: 0.18, seed: 2104 });

      const zx = lerp(705, 895, u), xx = lerp(920, 1110, u);
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: zx, y: 888, scale: 1.72, facing: "right", action: "guitar_sling_walk", prop: "guitar_back", expression: "determined", phase: 0.22 + (zx - 705) / 145, lighting: "cool_station", animTime: t, seed: 211 });
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: xx, y: 892, scale: 1.72, facing: "right", action: "brisk_walk", expression: "determined", phase: 0.68 + (xx - 920) / 145, lighting: "cool_station", animTime: t, seed: 212 });

      const f1 = lerp(90, 270, u), f2 = lerp(1835, 1655, u);
      drawWatercolorPasserby(ctx, { x: f1, y: 952, scale: 1.92, facing: "right", variant: 1, phase: 0.30 + (f1 - 90) / 170, seed: 2105 });
      drawWatercolorPasserby(ctx, { x: f2, y: 952, scale: 1.92, facing: "left", variant: 5, phase: 0.70 + (1835 - f2) / 170, seed: 2106 });
    } else if (mode === "train_door_wave") {
      // S31 高大绿皮车厢发车前挥别 + 车底蒸汽滚涌
      wcFill(ctx, wcRect(560, 155, 1380, 685), ["#2D5549", "#23463C", "#3A6A5B"], rand, { passes: 4, wobble: 4, alpha: 0.94, blotches: 10 });
      wcFill(ctx, [[545, 160], [1940, 160], [1940, 108], [568, 108]], ["#E6EEF0", "#D1DFE6"], rand, { passes: 3, wobble: 3, alpha: 0.94, blotches: 4 });
      wcFill(ctx, wcRect(560, 560, 1380, 38), ["#E8BE65", "#D6A84C"], rand, { passes: 2, wobble: 1.8, alpha: 0.92, blotches: 0 });
      wcFill(ctx, wcRect(560, 810, 1380, 48), ["#23292B", "#1A1E20"], rand, { passes: 2, wobble: 1.5, alpha: 0.96, blotches: 1 });
      wcStroke(ctx, wcRect(560, 155, 1380, 685), "#182E27", 5.5, rand, true, 2.0);
      for (const wx of [655, 1465]) {
        wcFill(ctx, wcRect(wx, 285, 290, 235), ["#FFE9A6", "#F4C268"], rand, { passes: 3, wobble: 2.2, alpha: 0.92, blotches: 4 });
        wcStroke(ctx, [[wx, 380], [wx + 290, 380]], "#2F4A42", 5.0, rand, false, 1.0);
        wcStroke(ctx, wcRect(wx, 285, 290, 235), "#1B3029", 5.5, rand, true, 1.4);
        softHalo(ctx, wx + 145, 402, 210, 160, "rgba(255, 226, 146, 0.28)");
      }
      wcFill(ctx, wcRect(685, 625, 235, 58), ["#FAF4E6", "#EAE0CA"], rand, { passes: 2, wobble: 1.2, alpha: 0.95, blotches: 1 });
      wcStroke(ctx, wcRect(685, 625, 235, 58), "#B83B32", 3.5, rand, true, 1.0);
      ctx.fillStyle = "#8C2C24"; ctx.font = 'bold 24px "Microsoft YaHei", sans-serif'; ctx.textAlign = "center";
      ctx.fillText("K2016 · 远方", 802, 662);

      wcFill(ctx, wcRect(1045, 315, 325, 495), ["#FFE8A2", "#EFC068", "#FFF3CC"], rand, { passes: 3, wobble: 2.5, alpha: 0.94, blotches: 5 });
      wcStroke(ctx, wcRect(1045, 315, 325, 495), "#1C322B", 8.0, rand, true, 1.8);
      wcStroke(ctx, [[1068, 430], [1068, 760]], "#E4BE62", 8, rand, false, 1.0);
      wcStroke(ctx, [[1346, 430], [1346, 760]], "#E4BE62", 8, rand, false, 1.0);
      wcFill(ctx, wcRect(1025, 805, 365, 36), ["#3B4A4F", "#2B373B"], rand, { passes: 2, wobble: 1.5, alpha: 0.96, blotches: 1 });
      wcFill(ctx, wcRect(1010, 840, 395, 34), ["#48585E", "#334045"], rand, { passes: 2, wobble: 1.5, alpha: 0.96, blotches: 1 });

      const px = lerp(340, 495, u);
      drawWatercolorPasserby(ctx, { x: px, y: 895, scale: 1.48, facing: "right", variant: 2, phase: 0.25 + (px - 340) / 145, seed: 3101 });
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 1205, y: 808, scale: 1.72, facing: "left", action: "wave_farewell", arc: u, prop: "guitar_back", expression: "teary_smile", lighting: "warm_tavern", animTime: t, seed: 312 });
      drawSteam(ctx, 640, 865, 220, 260, rand, { curls: 3, driftX: -120, width: 42, alpha: 0.36, t: t });
    } else if (mode === "platform_wave") {
      // S32 月台反打：重心锁死、温柔挥别 + 列车发车滚滚白汽
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 750, y: 925, scale: 2.55, facing: "right", action: "wave_farewell", arc: u, expression: "sad", lighting: "cool_station", animTime: t, seed: 321 });
      drawSteam(ctx, lerp(1560, 1340, u), 760, 440, 640, rand, { curls: 5, driftX: -280, width: 88, alpha: 0.56, t: t });
    } else if (mode === "train_depart") {
      // S33 纵深铁轨绿皮车缓缓驶远 + 孤灯下薛之谦静静背影（重心完全锁死！）
      wcStroke(ctx, [[1200, 725], [1680, 1080]], "#475E6B", 6, rand, false, 1.8);
      wcStroke(ctx, [[1160, 725], [1420, 1080]], "#475E6B", 6, rand, false, 1.8);
      const trSc = lerp(0.45, 0.24, u);
      const trX = lerp(1035, 1175, u), trY = lerp(728, 712, u);
      drawGreenTrain(ctx, trX, trY, trSc, rand, { litWindows: true });
      softHalo(ctx, lerp(1200, 1265, u), lerp(686, 682, u), lerp(210, 120, u), lerp(95, 58, u), "rgba(255, 224, 142, 0.44)");
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 640, y: 910, scale: 1.75, facing: "back", action: "still", expression: "calm", lighting: "cool_station", animTime: t, seed: 331 });
    }
    drawSnow(ctx, rand, 85, { wind: -0.32, t: t });
  }

  // =========================================================================
  // SCENE 18: 橘粉晚霞居民楼天台矮墙回忆框（平滑连续推近 + 飞鸟缓缓掠过）
  // =========================================================================
  function drawRooftopMemory(ctx, opt) {
    const rand = makeRng(opt.seed || 350);
    const u = opt.u != null ? opt.u : 1.0;
    const t = opt.t || 0;
    const zoom = (opt.zoom > 1.2) ? lerp(1.22, 1.44, u) : lerp(1.00, 1.22, u);

    fillPaperBase(ctx, "#2C2320");
    wcFill(ctx, wcRect(0, 0, W, H), ["#3B2B26", "#2D211D", "#4E382F"], rand, { passes: 3, wobble: 6, alpha: 0.85, blotches: 6 });
    softHalo(ctx, 960, 520, 840, 560, "rgba(176, 220, 234, 0.34)");

    const framePts = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const wave = 1 + Math.sin(a * 6 + t * 0.4) * 0.042;
      framePts.push([960 + Math.cos(a) * 745 * wave, 490 + Math.sin(a) * 435 * wave]);
    }

    ctx.save();
    traceSmooth(ctx, framePts, true);
    ctx.clip();
    ctx.save();
    ctx.translate(960, 490); ctx.scale(zoom, zoom); ctx.translate(-960, -490);

    wcFill(ctx, wcRect(120, 20, 1680, 960), ["#F3C592", "#F8DCB2", "#A9D2E0"], rand, { passes: 4, wobble: 6, alpha: 0.92, blotches: 9 });
    softHalo(ctx, 560, 230, 540, 350, "rgba(255, 224, 152, 0.58)");
    wcFill(ctx, [[180, 620], [320, 505], [460, 545], [640, 470], [890, 560], [1160, 490], [1420, 540], [1740, 495], [1740, 740], [180, 740]],
      ["#8FA5B2", "#A6B2B8"], rand, { passes: 2, wobble: 4, alpha: 0.45, blotches: 3 });
    wcFill(ctx, wcRect(315, 360, 110, 75), ["#7A8E99", "#657985"], rand, { passes: 2, wobble: 2, alpha: 0.65, blotches: 2 });
    wcStroke(ctx, [[330, 435], [315, 535]], "#5B6D78", 4, rand, false, 1);
    wcStroke(ctx, [[410, 435], [425, 535]], "#5B6D78", 4, rand, false, 1);
    const birdDrift = (u - 0.5) * 65;
    for (const b of [[1260, 240], [1325, 215], [1390, 255]]) {
      const flap = Math.sin(t * 4.5 + b[0]) * 4;
      wcStroke(ctx, [[b[0] - 18 + birdDrift, b[1] + 6 + flap], [b[0] + birdDrift, b[1] - 4], [b[0] + 18 + birdDrift, b[1] + 6 + flap]], "#5C6872", 3.0, rand, false, 0.6);
    }

    wcFill(ctx, wcRect(120, 655, 1680, 330), ["#C5C2BA", "#ABA79E", "#D6D2C9"], rand, { passes: 3, wobble: 4, alpha: 0.95, blotches: 6 });
    wcStroke(ctx, [[120, 655], [1800, 655]], "#6E6B64", 7.0, rand, false, 2.0);
    for (let by = 710; by < 920; by += 55) dryCrayon(ctx, 140, by, 1780, by, "#8C887E", 6, rand, 0.22);

    MVCharacters.drawCharacter(ctx, {
      id: "zhao", outfit: "past", x: 760, y: 795, scale: 2.38,
      facing: opt.zoom > 1.2 ? "right" : "front",
      action: opt.zoom > 1.2 ? "guitar_strum" : "sit_ledge",
      prop: "guitar_play", expression: "happy", lighting: "dusk_backlight", animTime: t, seed: 351
    });
    MVCharacters.drawCharacter(ctx, {
      id: "xue", outfit: "past", x: 1160, y: 795, scale: 2.35,
      facing: opt.zoom > 1.2 ? "left" : "front",
      action: "sit_ledge", expression: opt.zoom > 1.2 ? "determined" : "happy", lighting: "dusk_backlight", animTime: t, seed: 352
    });
    ctx.restore();
    ctx.restore();

    wcStroke(ctx, framePts, "#5E728A", 7.0, rand, true, 3.0);
    wcStroke(ctx, ellipsePts(1585, 835, 24, 18, 12), "#5E728A", 5.5, rand, true, 1.4);
    wcStroke(ctx, ellipsePts(1668, 882, 13, 10, 10), "#5E728A", 4.5, rand, true, 1.0);
  }

  // =========================================================================
  // SCENE 19–26: 地下排练室 / 出租屋热面 / 晨雾酒馆 / 高铁站与车厢 / 除夕老街
  // =========================================================================
  function drawCityAndTravel(ctx, opt) {
    const rand = makeRng(opt.seed || 500);
    const mode = opt.mode || "corridor";
    const u = opt.u != null ? opt.u : 1.0;
    const t = opt.t || 0;

    if (mode === "corridor" || mode === "corridor_close") {
      // 场景 23：2025 演播厅灯光长廊（真实迈步位移 + 视差立柱流过！）
      fillPaperBase(ctx, "#3A2C27");
      wcFill(ctx, wcRect(0, 0, W, 740), ["#4C3932", "#3B2B25", "#61473C"], rand, { passes: 4, wobble: 5, alpha: 0.90, blotches: 8 });
      wcFill(ctx, wcRect(0, 740, W, 340), ["#5A4338", "#47342B", "#6D5245"], rand, { passes: 3, wobble: 4, alpha: 0.94, blotches: 6 });
      const para = -u * 180;
      for (let lx = 210 + (para % 360); lx < W + 240; lx += 360) {
        wcFill(ctx, wcRect(lx - 18, 80, 36, 665), ["#2D211D", "#3D2D27"], rand, { passes: 2, wobble: 2, alpha: 0.72, blotches: 2 });
        softHalo(ctx, lx, 155, 220, 460, "rgba(255, 224, 150, 0.36)");
        wcFill(ctx, wcRect(lx - 55, 76, 110, 22), ["#FFF4C9", "#F5CB70"], rand, { passes: 2, wobble: 1, alpha: 0.92, blotches: 0 });
        softHalo(ctx, lx, 755, 65, 16, "rgba(255, 212, 128, 0.45)");
      }
      softHalo(ctx, 1840, 480, 520, 580, "rgba(255, 216, 130, 0.58)");

      const isClose = mode === "corridor_close";
      const xueX = isClose ? lerp(790, 940, u) : lerp(660, 1020, u);
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: xueX, y: isClose ? 1020 : 905, scale: isClose ? 3.12 : 2.38,
        facing: "right",
        action: isClose ? "mic_sing_hand" : "guitar_sling_walk",
        prop: "mic_hand",
        expression: isClose ? "singing" : "determined",
        phase: (xueX - 660) / 150, lighting: "stage_spotlight", animTime: t, seed: opt.seed || 431
      });
      if (!isClose) softHalo(ctx, xueX, 935, 135, 28, "rgba(210, 80, 62, 0.30)");
      else {
        const pilX = lerp(1830, 1580, easeOutCubic(u));
        wcFill(ctx, wcRect(pilX, 0, 160, H), ["#2B1F1B", "#3C2B25"], rand, { passes: 2, wobble: 3, alpha: 0.90, blotches: 2 });
      }
      drawDust(ctx, rand, 28, "#FFE9AD", t);
      return;
    }

    if (mode === "hsr_plaza" || mode === "hsr_ticket") {
      // S44/S45 复兴号平稳滑行 + 群像真实轨迹 + S45 走过去→停步→抬手看 G2025 车票！
      fillPaperBase(ctx, "#EFF4F6");
      wcFill(ctx, wcRect(-40, -40, W + 80, 600), ["#82B2C9", "#C5D9E2", "#F7DCB2"], rand, { passes: 4, wobble: 6, alpha: 0.76, blotches: 9 });
      softHalo(ctx, 1560, 190, 620, 360, "rgba(255, 232, 168, 0.65)");
      wcStroke(ctx, [[0, 210], [960, 95], [1920, 210]], "#4E6875", 12, rand, false, 2.2);
      wcStroke(ctx, [[0, 265], [960, 155], [1920, 265]], "#637D8B", 6, rand, false, 1.8);
      for (let rx = 240; rx < W; rx += 320) {
        wcStroke(ctx, [[rx, 150], [rx, 640]], "#6A8290", 12, rand, false, 1.5);
      }
      const hsrShift = lerp(-80, 110, u);
      const hsrPts = [[180 + hsrShift, 415], [1560 + hsrShift, 415], [1795 + hsrShift, 575], [1795 + hsrShift, 635], [180 + hsrShift, 635]];
      wcFill(ctx, hsrPts, ["#FAFBFD", "#E4ECF0", "#F0F5F8"], rand, { passes: 3, wobble: 3, alpha: 0.96, blotches: 5 });
      wcFill(ctx, wcRect(180 + hsrShift, 468, 1340, 58), ["#3D5566", "#4F6B7E"], rand, { passes: 2, wobble: 1.5, alpha: 0.88, blotches: 2 });
      wcStroke(ctx, [[180 + hsrShift, 548], [1740 + hsrShift, 548]], "#C94338", 12, rand, false, 1.5);
      wcStroke(ctx, [[180 + hsrShift, 566], [1740 + hsrShift, 566]], "#D9A94E", 8, rand, false, 1.2);
      wcStroke(ctx, hsrPts, "#4A6270", 4.0, rand, true, 1.6);

      wcFill(ctx, wcRect(-40, 635, W + 80, 460), ["#DDE5E8", "#CBD6DC", "#E9EFF2"], rand, { passes: 3, wobble: 4, alpha: 0.90, blotches: 6 });
      wcStroke(ctx, [[0, 685], [1920, 685]], "#E0B956", 7, rand, false, 1.5);

      const isClose = mode === "hsr_ticket";
      const p1 = lerp(220, 320, u), p2 = lerp(600, 700, u), p3 = lerp(1365, 1265, u), p4 = lerp(1600, 1700, u);
      drawWatercolorPasserby(ctx, { x: p1, y: 745, scale: isClose ? 1.02 : 0.92, facing: "right", variant: 0, phase: 0.12 + (p1 - 220) / 115, fog: 0.16, seed: 4401 });
      drawWatercolorPasserby(ctx, { x: p2, y: 745, scale: isClose ? 1.02 : 0.92, facing: "right", variant: 4, phase: 0.58 + (p2 - 600) / 115, fog: 0.16, seed: 4402 });
      drawWatercolorPasserby(ctx, { x: p3, y: 745, scale: isClose ? 1.02 : 0.92, facing: "left", variant: 1, phase: 0.34 + (1365 - p3) / 115, fog: 0.16, seed: 4403 });
      drawWatercolorPasserby(ctx, { x: p4, y: 745, scale: isClose ? 1.02 : 0.92, facing: "right", variant: 5, phase: 0.72 + (p4 - 1600) / 115, fog: 0.16, seed: 4404 });

      if (isClose) {
        // S45 规范 #2：先走两步(0..0.36) → 停步 → 抬起 G2025 高铁票凝视定格(0.36..1.0)！
        const walkK = clamp01(u / 0.36);
        const trX = lerp(845, 945, easeOutCubic(walkK));
        const stopped = u >= 0.36;
        const ticketArc = stopped ? clamp01((u - 0.36) / 0.42) : 0;
        MVCharacters.drawCharacter(ctx, {
          id: "traveler", outfit: "stage",
          x: trX, y: 915, scale: 2.48,
          facing: "right", action: stopped ? "read_ticket" : "walk",
          phase: (trX - 845) / 145, arc: ticketArc,
          prop: stopped ? "ticket" : null,
          expression: stopped ? "happy" : "calm", lighting: "dusk_backlight", animTime: t, seed: 451
        });
      } else {
        const trX = lerp(740, 975, u);
        MVCharacters.drawCharacter(ctx, {
          id: "traveler", outfit: "stage",
          x: trX, y: 885, scale: 1.88,
          facing: "right", action: "pull_suitcase", prop: "suitcase",
          expression: "determined", phase: 0.28 + (trX - 740) / 145, lighting: "dusk_backlight", animTime: t, seed: 451
        });
      }
      const fp = lerp(110, 260, u);
      drawWatercolorPasserby(ctx, { x: fp, y: 958, scale: 1.95, facing: "right", variant: 2, phase: 0.42 + (fp - 110) / 170, seed: 4405 });
      drawSnow(ctx, rand, 32, { wind: -0.2, t: t });
      return;
    }

    if (mode === "hsr_cabin") {
      // S61 高铁车厢：窗外除夕烟火柔和绽放 + 车内女旅人持手机含笑跟唱
      fillPaperBase(ctx, "#F2ECE0");
      wcFill(ctx, wcRect(0, 0, W, H), ["#DFD4C2", "#CFC2AD"], rand, { passes: 3, wobble: 5, alpha: 0.84, blotches: 6 });
      wcFill(ctx, wcRect(860, 115, 945, 505), ["#304859", "#456275", "#273A48"], rand, { passes: 3, wobble: 3, alpha: 0.94, blotches: 5 });
      const fw1 = 0.7 + 0.3 * Math.sin(t * 2.6);
      const fw2 = 0.7 + 0.3 * Math.cos(t * 2.1 + 1.2);
      softHalo(ctx, 1520, 280, 230 * fw1, 230 * fw1, "rgba(255, 214, 122, 0.62)");
      softHalo(ctx, 1180, 430, 170 * fw2, 135 * fw2, "rgba(242, 138, 92, 0.48)");
      wcStroke(ctx, wcRect(860, 115, 945, 505), "#8A7D6B", 12, rand, true, 2.0);
      wcFill(ctx, [[330, 305], [725, 305], [760, 960], [300, 960]], ["#4C7394", "#3B5D7A", "#5E86A8"], rand, { passes: 3, wobble: 3, alpha: 0.94, blotches: 4 });
      wcFill(ctx, wcRect(410, 325, 240, 95), ["#FAF7F0", "#EAE3D4"], rand, { passes: 2, wobble: 1.5, alpha: 0.92, blotches: 1 });
      MVCharacters.drawCharacter(ctx, { id: "traveler", outfit: "stage", x: 690, y: 940, scale: 2.65, facing: "right", action: "hold_phone_watch", prop: "phone", expression: "happy", lighting: "warm_tavern", animTime: t, seed: 611 });
      wcFill(ctx, wcRect(660, 775, 680, 240), ["#DFD6C6", "#C8BEAC"], rand, { passes: 2, wobble: 2, alpha: 0.96, blotches: 2 });
      wcFill(ctx, wcRect(660, 750, 680, 52), ["#F4EFE3", "#E2D9C6"], rand, { passes: 2, wobble: 2, alpha: 0.96, blotches: 2 });
      wcStroke(ctx, wcRect(660, 750, 680, 52), "#7D705F", 4, rand, true, 1.2);
      softHalo(ctx, 815, 625, 200, 165, "rgba(255, 224, 146, 0.38)");
      return;
    }

    if (mode === "rental_room") {
      // S23 异乡出租屋暖灯冬夜（双层桌前筷碗防遮挡 + 暖热面蒸汽 + 万家灯火！）
      fillPaperBase(ctx, "#EFE5D4");
      wcFill(ctx, wcRect(0, 0, W, H), ["#C8A985", "#B3916B", "#D8BC98"], rand, { passes: 4, wobble: 5, alpha: 0.84, blotches: 8 });
      wcFill(ctx, wcRect(1020, 130, 680, 430), ["#3B5566", "#507185"], rand, { passes: 3, wobble: 3, alpha: 0.92, blotches: 5 });
      for (let i = 0; i < 24; i++) {
        const tw = 0.65 + 0.35 * Math.sin(t * 1.4 + i);
        ctx.fillStyle = `rgba(255, 224, 146, ${(0.72 * tw).toFixed(2)})`;
        ctx.fillRect(1080 + (i * 97) % 560, 290 + (i * 53) % 210, 18, 22);
      }
      wcFill(ctx, [[1540, 210], [1590, 160], [1640, 210], [1590, 260]], ["#C93E34"], rand, { passes: 2, wobble: 1.5, alpha: 0.92, blotches: 1 });
      wcStroke(ctx, wcRect(1020, 130, 680, 430), "#5C402B", 10, rand, true, 1.8);
      drawWarmLamp(ctx, 640, 160, rand, 520);
      const trOpts = { id: "traveler", outfit: "past", x: 750, y: 945, scale: 2.75, facing: "right", action: "blow_noodles", arc: clamp01(u / 0.55), prop: "chopsticks", expression: "calm", lighting: "warm_tavern", animTime: t, seed: 2001 };
      MVCharacters.drawCharacter(ctx, Object.assign({}, trOpts, { omitNearArm: true }));
      drawForegroundTable(ctx, 805, rand, { noodles: true, noodleX1: 880, t: t });
      MVCharacters.drawCharacter(ctx, Object.assign({}, trOpts, { onlyNearArm: true }));
      return;
    }

    if (mode === "morning_shop") {
      // S47 清晨薄雾老街小酒馆门脸
      fillPaperBase(ctx, "#F6EFE2");
      wcFill(ctx, wcRect(0, 0, W, 680), ["#E8C89E", "#F5DEC0", "#C9D7DF"], rand, { passes: 4, wobble: 5, alpha: 0.80, blotches: 8 });
      wcFill(ctx, wcRect(0, 680, W, 400), ["#D5CFC4", "#C2BCB0"], rand, { passes: 3, wobble: 4, alpha: 0.88, blotches: 6 });
      wcFill(ctx, wcRect(430, 150, 1080, 575), ["#A97B55", "#916643", "#BD8E66"], rand, { passes: 4, wobble: 4, alpha: 0.90, blotches: 8 });
      wcFill(ctx, wcRect(740, 200, 440, 110), ["#F2CB82", "#DFB160"], rand, { passes: 3, wobble: 2, alpha: 0.96, blotches: 3 });
      wcStroke(ctx, wcRect(740, 200, 440, 110), "#5A381E", 4.5, rand, true, 1.6);
      ctx.fillStyle = "#4A2914"; ctx.font = 'bold 54px "KaiTi", serif'; ctx.textAlign = "center"; ctx.fillText("小酒馆", 960, 274);
      softHalo(ctx, 960, 255, 300, 120, "rgba(255, 244, 198, 0.48)");
      for (let i = 0; i < 3; i++) {
        wcFill(ctx, wcRect(510, 650 - i * 44, 130, 42), ["#D4A96A", "#BD9154"], rand, { passes: 2, wobble: 1.4, alpha: 0.94, blotches: 2 });
        wcStroke(ctx, wcRect(510, 650 - i * 44, 130, 42), "#6E4D29", 2.4, rand, true, 0.9);
      }
      drawSteam(ctx, 575, 535, 130, 230, rand, { curls: 3, width: 26, alpha: 0.48, t: t });
      MVCharacters.drawCharacter(ctx, { id: "boss", outfit: "stage", x: 960, y: 915, scale: 2.45, facing: "front", action: "wipe_signboard", prop: "cloth", expression: "happy", lighting: "warm_tavern", animTime: t, seed: 471 });
      return;
    }

    if (mode === "rehearsal_room") {
      // S48 昔日暖灯地下排练室
      fillPaperBase(ctx, "#F0E2CB");
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#AE8256", "#936940", "#C5986A"], rand, { passes: 4, wobble: 6, alpha: 0.86, blotches: 9 });
      for (let gx = 160; gx < 1760; gx += 160) {
        wcStroke(ctx, [[gx, 120], [gx, 690]], "rgba(74, 48, 28, 0.25)", 3, rand, false, 1.2);
      }
      wcFill(ctx, wcRect(360, 250, 120, 120), ["#FBF2D6", "#F0E2BA"], rand, { passes: 2, wobble: 1.5, alpha: 0.94, blotches: 1 });
      drawRedFlowerSticker(ctx, 420, 305, 32, rand);
      wcFill(ctx, wcRect(1360, 560, 260, 280), ["#38312E", "#292320"], rand, { passes: 3, wobble: 2.5, alpha: 0.94, blotches: 3 });
      wcStroke(ctx, wcRect(1385, 590, 210, 195), "#786658", 4, rand, true, 1.2);
      wcFill(ctx, wcRect(1425, 505, 130, 54), ["#F5ECD8", "#E3D6BC"], rand, { passes: 2, wobble: 1.0, alpha: 0.95, blotches: 1 });
      ctx.fillStyle = "#5C3D28"; ctx.font = 'bold 14px "Microsoft YaHei", sans-serif'; ctx.textAlign = "center";
      ctx.fillText("2016 十三亿分贝", 1490, 536);

      drawWarmLamp(ctx, 960, 148, rand, 650);
      for (const p of [{ x: 460, y: 885, r: -0.2 }, { x: 640, y: 912, r: 0.14 }, { x: 1270, y: 895, r: -0.12 }]) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        wcFill(ctx, wcRect(-75, -45, 150, 90), ["#FBF5E6", "#ECE0C7"], rand, { passes: 2, wobble: 1.4, alpha: 0.94, blotches: 1 });
        wcStroke(ctx, wcRect(-75, -45, 150, 90), "#6F543D", 2.0, rand, true, 0.8);
        ctx.restore();
      }
      MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "stage", x: 960, y: 920, scale: 2.55, facing: "front", action: "guitar_strum", prop: "guitar_play", expression: "determined", lighting: "warm_tavern", animTime: t, seed: 481 });
      drawDust(ctx, rand, 28, "#FFF0B8", t);
      return;
    }

    // S64 除夕红灯笼青石归乡老街（真实行进轨迹 + 停步回眸微笑 + 微晃灯笼！）
    fillPaperBase(ctx, "#EDE3D4");
    wcFill(ctx, wcRect(-40, -40, W + 80, 680), ["#524141", "#755548", "#9E6E52"], rand, { passes: 4, wobble: 6, alpha: 0.86, blotches: 9 });
    wcFill(ctx, [[0, 260], [520, 320], [520, 710], [0, 710]], ["#6E5242", "#584033"], rand, { passes: 3, wobble: 4, alpha: 0.88, blotches: 5 });
    wcFill(ctx, [[1400, 320], [1920, 260], [1920, 710], [1400, 710]], ["#6E5242", "#584033"], rand, { passes: 3, wobble: 4, alpha: 0.88, blotches: 5 });
    for (const dx of [180, 1560]) {
      wcFill(ctx, wcRect(dx, 440, 150, 250), ["#FFE094", "#E6B25E"], rand, { passes: 2, wobble: 2, alpha: 0.82, blotches: 3 });
      wcFill(ctx, wcRect(dx - 28, 445, 22, 185), ["#C9382E"], rand, { passes: 2, wobble: 1, alpha: 0.94, blotches: 0 });
      wcFill(ctx, wcRect(dx + 156, 445, 22, 185), ["#C9382E"], rand, { passes: 2, wobble: 1, alpha: 0.94, blotches: 0 });
    }
    wcFill(ctx, wcRect(-40, 685, W + 80, 420), ["#C9B8A3", "#B5A28D", "#DCCBB8"], rand, { passes: 3, wobble: 5, alpha: 0.90, blotches: 6 });

    for (let lx = 220; lx < W; lx += 310) {
      const sway = Math.sin(t * 1.8 + lx * 0.01) * 7;
      softHalo(ctx, lx + sway, 220, 215, 195, "rgba(255, 174, 108, 0.46)");
      wcFill(ctx, [[lx - 58 + sway, 175], [lx + 58 + sway, 175], [lx + 68 + sway, 230], [lx + 50 + sway, 285], [lx - 50 + sway, 285], [lx - 68 + sway, 230]],
        ["#D43F34", "#B82F26", "#E55A4B"], rand, { passes: 3, wobble: 2, alpha: 0.95, blotches: 3 });
      wcStroke(ctx, [[lx + sway, 285], [lx + sway * 1.4, 345]], "#E5BE62", 5, rand, false, 1.2);
    }

    const r1 = lerp(290, 390, u), r2 = lerp(720, 620, u), r3 = lerp(1220, 1320, u), r4 = lerp(1600, 1500, u);
    drawWatercolorPasserby(ctx, { x: r1, y: 785, scale: 1.05, facing: "right", variant: 3, phase: 0.22 + (r1 - 290) / 115, fog: 0.12, seed: 6401 });
    drawWatercolorPasserby(ctx, { x: r2, y: 785, scale: 1.05, facing: "left", variant: 0, phase: 0.65 + (720 - r2) / 115, fog: 0.12, seed: 6402 });
    drawWatercolorPasserby(ctx, { x: r3, y: 785, scale: 1.05, facing: "right", variant: 5, phase: 0.40 + (r3 - 1220) / 115, fog: 0.12, seed: 6403 });
    drawWatercolorPasserby(ctx, { x: r4, y: 785, scale: 1.05, facing: "left", variant: 1, phase: 0.80 + (1600 - r4) / 115, fog: 0.12, seed: 6404 });

    // 女旅人走两步(0..0.44) → 停步惊喜回眸微笑(0.44..1.0)！
    const trWalkK = clamp01(u / 0.44);
    const trX = lerp(885, 965, easeOutCubic(trWalkK));
    const trStop = u >= 0.44;
    MVCharacters.drawCharacter(ctx, {
      id: "traveler", outfit: "stage", x: trX, y: 905, scale: 2.15, facing: "right",
      action: trStop ? "look_back" : "walk", phase: (trX - 885) / 145, arc: trStop ? clamp01((u - 0.44) / 0.42) : 0,
      expression: "happy", lighting: "warm_tavern", animTime: t, seed: 641
    });
    const fgX = lerp(140, 290, u);
    drawWatercolorPasserby(ctx, { x: fgX, y: 955, scale: 1.92, facing: "right", variant: 3, phase: 0.32 + (fgX - 140) / 165, seed: 6405 });

    const fgLanternSway = Math.sin(t * 1.5) * 9;
    softHalo(ctx, 1765 + fgLanternSway, 420, 245, 245, "rgba(232, 86, 66, 0.50)");
    wcFill(ctx, [[1650 + fgLanternSway, 240], [1900 + fgLanternSway, 240], [1920 + fgLanternSway, 420], [1880 + fgLanternSway, 610], [1660 + fgLanternSway, 610], [1620 + fgLanternSway, 420]], ["#D43F34", "#B82E25"], rand, { passes: 3, wobble: 4, alpha: 0.94, blotches: 4 });
    drawSnow(ctx, rand, 48, { wind: -0.18, color: "#FFF3D4", t: t });
  }

  global._MVScenesCore = {
    W, H, makeRng, organicPoly, traceSmooth, wcRect, ellipsePts,
    wcFill, wcStroke, dryCrayon, softHalo, fillPaperBase,
    clamp01, easeOutCubic, lerp,
    drawSnow, drawSteam, drawDust, drawWatercolorPasserby,
    drawWarmLamp, drawOldCalendar, drawWoodenMenu, drawRedFlowerSticker,
    drawTicket, drawNotebook, drawNoodleBowl, drawWinePotAndCups, drawGreenTrain,
    drawStationExterior, drawTavernInterior, drawPlatformSnow, drawRooftopMemory, drawCityAndTravel
  };
})(typeof window !== "undefined" ? window : globalThis);
