/**
 * 《方的言 (Live)》MV 场景与转场渲染引擎 v4.5
 * 里程碑 2 首期精绘 2 大微缩水彩主世界 + 真实冷压纸纹水彩晕染转场 + 电影级暖金光斑溶出 + 置顶手绘字幕
 *  - World A: tavern_interior (2016 雪夜小酒馆内景 · 窗外绿皮车慢行 + 铜吊灯暖光 + 双层桌沿IK碰杯 + 2016·6月21日日历/小红花彩蛋)
 *  - World B: gala_stage      (2025 总台春晚水彩梦境大舞台 · 6层建筑纵深 + 万家灯火水彩LED长卷 + 舞台倒影 + 逆光乐队 + 暖金观众荧光海)
 *  - Transition: paper_bleed  (真实冷压水彩纸纹毛细晕染转场 + 湿画金边水痕，彻底告别生硬PPT滑入！)
 */
(function (global) {
  "use strict";

  const W = 1920, H = 1080;

  // -------------------------------------------------------------------------
  // 1. 通用数学、伪随机与高性能水彩原语
  // -------------------------------------------------------------------------
  function makeRng(seed) {
    let s = (seed >>> 0) || 20250621;
    return function rand() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function smoothstep(e0, e1, x) {
    const t = clamp01((x - e0) / (e1 - e0 || 1e-6));
    return t * t * (3 - 2 * t);
  }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function easeInOutSine(t) { t = clamp01(t); return -(Math.cos(Math.PI * t) - 1) / 2; }
  function easeOutBack(t) {
    t = clamp01(t);
    const c1 = 1.4, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function softGlow(ctx, cx, cy, rx, ry, innerCol, midCol, outerCol) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / (rx || 1));
    const g = ctx.createRadialGradient(0, 0, rx * 0.04, 0, 0, rx);
    g.addColorStop(0, innerCol);
    if (midCol) g.addColorStop(0.5, midCol);
    g.addColorStop(1, outerCol || "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function tracePoly(ctx, pts, closed) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (closed) ctx.closePath();
  }

  function handStroke(ctx, pts, color, width, rand, closed, wobble) {
    const C = global.MVCharactersV4;
    if (C && C.inkLine) {
      C.inkLine(ctx, pts, color, width, rand, closed, wobble != null ? wobble : 0.45);
      return;
    }
    ctx.save();
    tracePoly(ctx, pts, closed);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }

  function handWash(ctx, pts, baseCols, mottleCols, rand, opts) {
    const C = global.MVCharactersV4;
    if (C && C.wcWash) {
      C.wcWash(ctx, pts, baseCols, mottleCols, rand, opts);
      return;
    }
    ctx.save();
    tracePoly(ctx, pts, true);
    ctx.fillStyle = baseCols[0];
    ctx.fill();
    ctx.restore();
  }

  // 离屏静态美术层缓存（精细千笔水彩静物只画一次，30fps 零卡顿！）
  const LAYER_CACHE = new Map();
  function getCachedLayer(key, w, h, builder) {
    if (LAYER_CACHE.has(key)) return LAYER_CACHE.get(key);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const cctx = c.getContext("2d");
    builder(cctx, w, h);
    LAYER_CACHE.set(key, c);
    return c;
  }

  // 高速冷压水彩纸面微纹理叠加层（480x270 预烘培 + source-over 轻叠，绝不拖慢 Chrome！）
  function getPaperGrainCanvas() {
    return getCachedLayer("paper_grain_480", 480, 270, (pctx, w, h) => {
      const rand = makeRng(2025099);
      for (let i = 0; i < 11000; i++) {
        const x = rand() * w, y = rand() * h;
        const r = 0.5 + rand() * 1.4;
        pctx.fillStyle = rand() > 0.5 ? "rgba(255, 248, 232, 0.085)" : "rgba(74, 56, 40, 0.065)";
        pctx.fillRect(x, y, r, r);
      }
      pctx.strokeStyle = "rgba(180, 162, 138, 0.055)";
      pctx.lineWidth = 0.6;
      for (let i = 0; i < 240; i++) {
        const x = rand() * w, y = rand() * h;
        pctx.beginPath();
        pctx.moveTo(x, y);
        pctx.lineTo(x + (rand() - 0.5) * 26, y + (rand() - 0.5) * 14);
        pctx.stroke();
      }
    });
  }

  function applyPaperFinish(ctx, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha != null ? alpha : 0.42;
    ctx.drawImage(getPaperGrainCanvas(), 0, 0, W, H);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 2. World A：2016 雪夜小酒馆内景 (tavern_interior)
  // -------------------------------------------------------------------------
  function buildTavernInteriorBase(ctx) {
    const rand = makeRng(20160621);

    // 1. 温暖老木墙底色与护墙板
    const wallGrad = ctx.createLinearGradient(0, 0, 0, H);
    wallGrad.addColorStop(0, "#3D2418");
    wallGrad.addColorStop(0.45, "#5A3825");
    wallGrad.addColorStop(0.75, "#462A1B");
    wallGrad.addColorStop(1, "#2A1810");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, H);

    // 温暖水彩木板壁面肌理（柔和竖拼雪松木板 + 自然木节与微缝）
    for (let x = 0; x < W; x += 86) {
      const pw = 82 + (rand() - 0.5) * 8;
      const shade = rand();
      const colA = shade > 0.5 ? "#5D3B27" : "#4E301F";
      const colB = shade > 0.5 ? "#492D1D" : "#3E2517";
      handWash(ctx, [[x, 0], [x + pw, 0], [x + pw, 720], [x, 720]], [colA, colB], ["#774E34", "#321D12"], rand, {
        step: 36, wobble: 0.9, alpha: 0.72, clouds: 4, cloudAlpha: 0.22, edgePool: false
      });
      // 柔和木缝与手绘木纹
      ctx.strokeStyle = "rgba(32, 18, 10, 0.45)";
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(x + pw, 0); ctx.lineTo(x + pw, 720); ctx.stroke();
      ctx.strokeStyle = "rgba(168, 118, 78, 0.12)";
      ctx.lineWidth = 1.4;
      for (let g = 0; g < 3; g++) {
        const gx = x + 14 + g * 24 + (rand() - 0.5) * 6;
        ctx.beginPath();
        ctx.moveTo(gx, 40 + rand() * 80);
        ctx.bezierCurveTo(gx + 5, 240, gx - 5, 480, gx + 2, 680);
        ctx.stroke();
      }
    }

    // 顶部木质屋顶桁梁（立体空间感！）
    handWash(ctx, [[0, 0], [W, 0], [W, 92], [0, 92]], ["#382115", "#27160E"], ["#4E301F", "#1B0F09"], rand, {
      step: 40, wobble: 0.8, clouds: 6, edgePool: false
    });
    handStroke(ctx, [[0, 92], [W, 92]], "#1D1009", 3.5, rand, false, 0.4);
    for (const bx of [210, 660, 1180, 1650]) {
      handWash(ctx, [[bx - 22, 0], [bx + 22, 0], [bx + 26, 112], [bx - 26, 112]], ["#422719", "#2C180F"], ["#5A3825"], rand, {
        step: 20, wobble: 0.5, clouds: 2, edgePool: false
      });
      handStroke(ctx, [[bx - 22, 0], [bx - 26, 112], [bx + 26, 112], [bx + 22, 0]], "#1B0F09", 2.4, rand, false, 0.35);
    }

    // 中部暖灰红老砖半墙护墙板（y: 595..1080）
    handWash(ctx, [[0, 595], [W, 595], [W, H], [0, H]], ["#4B2C1E", "#331D13"], ["#69412C", "#24130C"], rand, {
      step: 45, wobble: 0.8, clouds: 8, edgePool: false
    });
    handWash(ctx, [[0, 580], [W, 580], [W, 608], [0, 608]], ["#6B432B", "#4F2F1D"], ["#8A5B3D"], rand, {
      step: 36, wobble: 0.6, clouds: 4, edgePool: false
    });
    handStroke(ctx, [[0, 580], [W, 580]], "#2B180E", 2.8, rand, false, 0.35);
    handStroke(ctx, [[0, 608], [W, 608]], "#22120A", 3.0, rand, false, 0.35);

    // 2. 墙面经典彩蛋：手写木牌菜单 + 撕纸老日历「2016·6月21日」+ 复古磁带与「小红花」贴纸！
    // (a) 木质手写酒馆菜单牌（x: 755..945, y: 145..375）
    handStroke(ctx, [[850, 92], [800, 150]], "#A6845E", 2.4, rand, false, 0.3);
    handStroke(ctx, [[850, 92], [900, 150]], "#A6845E", 2.4, rand, false, 0.3);
    const menuPts = [[752, 148], [948, 146], [952, 376], [748, 378]];
    handWash(ctx, menuPts, ["#3B261B", "#2B1B13"], ["#543728", "#1F130D"], rand, { step: 22, wobble: 0.6, clouds: 4 });
    handStroke(ctx, menuPts, "#C89B62", 4.0, rand, true, 0.4);
    ctx.save();
    ctx.fillStyle = "#F4DEC0";
    ctx.font = "700 22px 'Microsoft YaHei', 'KaiTi', serif";
    ctx.textAlign = "center";
    ctx.fillText("深夜小酒馆", 850, 188);
    ctx.strokeStyle = "rgba(232, 194, 138, 0.55)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(780, 200); ctx.lineTo(920, 200); ctx.stroke();
    ctx.font = "500 18px 'Microsoft YaHei', sans-serif";
    ctx.fillStyle = "#E8CFA8";
    ctx.fillText("热汤阳春面   12元", 850, 236);
    ctx.fillText("温陈年黄酒   18元", 850, 270);
    ctx.fillText("五香花生米    8元", 850, 304);
    ctx.fillStyle = "#E9A978";
    ctx.font = "400 15px 'Microsoft YaHei', sans-serif";
    ctx.fillText("· 异乡人拼桌半价 ·", 850, 348);
    ctx.restore();

    // (b) 经典撕纸老挂历「2016 · 6月21日」（《方的言》正式发行日彩蛋！x: 1090..1218, y: 162..334）
    const calPts = [[1092, 165], [1218, 165], [1220, 336], [1090, 336]];
    handWash(ctx, calPts, ["#FAF0DC", "#EADBC0"], ["#FFF9EE", "#D7C4A2"], rand, { step: 16, wobble: 0.5, clouds: 3 });
    handWash(ctx, [[1092, 165], [1218, 165], [1218, 208], [1092, 208]], ["#C43B32", "#A32C24"], ["#DE544B"], rand, {
      step: 14, wobble: 0.4, clouds: 2, edgePool: false
    });
    handStroke(ctx, calPts, "#694A32", 2.4, rand, true, 0.35);
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFF5E4";
    ctx.font = "700 18px 'Microsoft YaHei', sans-serif";
    ctx.fillText("2016 · 六月", 1155, 194);
    ctx.fillStyle = "#B9322A";
    ctx.font = "700 62px 'Georgia', serif";
    ctx.fillText("21", 1155, 282);
    ctx.fillStyle = "#6C4C38";
    ctx.font = "500 15px 'Microsoft YaHei', sans-serif";
    ctx.fillText("夏至 · 宜听歌", 1155, 316);
    ctx.restore();

    // (c) 木柱上的「小红花」彩蛋贴纸（致敬赵英俊《送你一朵小红花》！x: 1030, y: 268）
    ctx.save();
    ctx.translate(1030, 268);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = "#E04A44";
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#F7C95B";
    ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8C2520"; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();

    // (d) 墙面木质暖相框：嵌入「薛之谦 & 赵英俊当年录音棚珍贵合影」与「红伞眨眼」实体照片彩蛋！
    const P = global.MVPhotosV4;
    if (P && P.drawEmbeddedPhoto) {
      P.drawEmbeddedPhoto(ctx, "studio_selfie", 1248, 434, 88, 108, { rot: 0.04, style: "frame", focusY: 0.22 });
      P.drawEmbeddedPhoto(ctx, "zhao_umbrella", 988, 344, 78, 94, { rot: -0.05, style: "polaroid", focusY: 0.22 });
    }

    // 3. 右侧实木吧台酒柜与琳琅满目的手绘水彩酒瓶/陶坛/暖灯笼（x: 1320..1900）
    // 上下两层悬空酒架
    for (const sy of [255, 405]) {
      handWash(ctx, [[1325, sy], [1865, sy], [1865, sy + 20], [1325, sy + 20]], ["#6A422A", "#4C2E1B"], ["#855638"], rand, {
        step: 28, wobble: 0.5, clouds: 3, edgePool: false
      });
      handStroke(ctx, [[1325, sy], [1865, sy], [1865, sy + 20], [1325, sy + 20]], "#29170D", 2.4, rand, true, 0.35);
      // 木支架
      for (const tx of [1410, 1770]) {
        handWash(ctx, [[tx, sy + 20], [tx + 18, sy + 20], [tx + 6, sy + 56], [tx, sy + 56]], ["#462A19", "#301B10"], ["#5D3B26"], rand, { step: 12, wobble: 0.3, clouds: 1, edgePool: false });
      }
    }

    // 上层酒架：通透玻璃瓶 + 陶土花雕酒坛（红菱纸标！）
    const bottleSpecs = [
      { x: 1365, y: 255, w: 28, h: 92, col: ["#4B7659", "#345740"], label: "#F4E5C8" },
      { x: 1412, y: 255, w: 32, h: 78, col: ["#9C6434", "#784922"], label: "#F8E8CC" },
      { x: 1465, y: 255, w: 26, h: 98, col: ["#5B7B8C", "#3F5B6B"], label: "#EFE3CE" },
      { x: 1520, y: 255, w: 54, h: 74, jar: true, col: ["#8A4C32", "#683520"] },
      { x: 1598, y: 255, w: 54, h: 74, jar: true, col: ["#7A462F", "#5A301F"] },
      { x: 1678, y: 255, w: 28, h: 92, col: ["#4A6B4F", "#324D36"], label: "#F6E8CC" },
      { x: 1724, y: 255, w: 30, h: 84, col: ["#A85438", "#803A24"], label: "#FCEBD0" },
      { x: 1778, y: 255, w: 48, h: 66, jar: true, col: ["#844B34", "#633522"] }
    ];
    for (const b of bottleSpecs) {
      if (b.jar) {
        const jp = [
          [b.x - b.w * 0.28, b.y - b.h], [b.x + b.w * 0.28, b.y - b.h],
          [b.x + b.w * 0.5, b.y - b.h * 0.62], [b.x + b.w * 0.44, b.y],
          [b.x - b.w * 0.44, b.y], [b.x - b.w * 0.5, b.y - b.h * 0.62]
        ];
        handWash(ctx, jp, b.col, ["#B06C4E", "#4A2517"], rand, { step: 10, wobble: 0.4, clouds: 3 });
        handStroke(ctx, jp, "#2F1910", 2.0, rand, true, 0.3);
        // 红布封口 + 菱形「酒」纸标
        handWash(ctx, [[b.x - b.w * 0.32, b.y - b.h - 7], [b.x + b.w * 0.32, b.y - b.h - 7], [b.x + b.w * 0.36, b.y - b.h + 8], [b.x - b.w * 0.36, b.y - b.h + 8]],
          ["#C73A32", "#9D2822"], ["#E05850"], rand, { step: 8, wobble: 0.3, clouds: 1, edgePool: false });
        const dy = b.y - b.h * 0.44;
        ctx.fillStyle = "#E84A3E";
        ctx.beginPath(); ctx.moveTo(b.x, dy - 14); ctx.lineTo(b.x + 14, dy); ctx.lineTo(b.x, dy + 14); ctx.lineTo(b.x - 14, dy); ctx.closePath(); ctx.fill();
      } else {
        const bp = [
          [b.x - 6, b.y - b.h], [b.x + 6, b.y - b.h], [b.x + 7, b.y - b.h * 0.66],
          [b.x + b.w * 0.5, b.y - b.h * 0.56], [b.x + b.w * 0.5, b.y],
          [b.x - b.w * 0.5, b.y], [b.x - b.w * 0.5, b.y - b.h * 0.56], [b.x - 7, b.y - b.h * 0.66]
        ];
        handWash(ctx, bp, b.col, ["#92BCA0", "#223628"], rand, { step: 10, wobble: 0.4, clouds: 3 });
        handStroke(ctx, bp, "#261B15", 1.9, rand, true, 0.3);
        ctx.fillStyle = b.label;
        ctx.fillRect(b.x - b.w * 0.36, b.y - b.h * 0.42, b.w * 0.72, b.h * 0.26);
        ctx.strokeStyle = "rgba(255,255,255,0.42)"; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(b.x - b.w * 0.32, b.y - b.h * 0.52); ctx.lineTo(b.x - b.w * 0.32, b.y - 8); ctx.stroke();
      }
    }

    // 下层酒架：叠放青花瓷碗、老式暖水壶、手写小黑板与暖橘小灯串
    for (let s = 0; s < 3; s++) {
      const bx = 1385 + s * 68;
      for (let k = 0; k < 3; k++) {
        const by = 405 - k * 14;
        handWash(ctx, [[bx - 22, by - 14], [bx + 22, by - 14], [bx + 15, by], [bx - 15, by]],
          ["#F2ECE0", "#DFD5C4"], ["#FFFFFF", "#6884AA"], rand, { step: 8, wobble: 0.3, clouds: 2, edgePool: false });
        handStroke(ctx, [[bx - 22, by - 14], [bx + 22, by - 14], [bx + 15, by], [bx - 15, by]], "#4F6584", 1.6, rand, true, 0.25);
      }
    }
    // 复古铁皮暖水壶（x: 1640, y: 405）
    handWash(ctx, [[1618, 315], [1658, 315], [1664, 405], [1612, 405]], ["#C8483E", "#A4322A"], ["#E4695E"], rand, { step: 10, wobble: 0.4, clouds: 3 });
    handStroke(ctx, [[1618, 315], [1658, 315], [1664, 405], [1612, 405]], "#581B17", 2.0, rand, true, 0.3);
    handWash(ctx, [[1626, 294], [1650, 294], [1654, 315], [1622, 315]], ["#EFE6D8", "#D4C6B2"], ["#FFFFFF"], rand, { step: 8, wobble: 0.3, clouds: 1, edgePool: false });

    // 右侧悬挂小暖红灯笼（x: 1795, y: 178）
    softGlow(ctx, 1795, 195, 120, 120, "rgba(255, 175, 92, 0.32)", "rgba(255, 125, 62, 0.10)");
    handStroke(ctx, [[1795, 92], [1795, 152]], "#2D1A10", 2.4, rand, false, 0.2);
    const lPts = [[1762, 162], [1795, 150], [1828, 162], [1834, 198], [1824, 232], [1795, 242], [1766, 232], [1756, 198]];
    handWash(ctx, lPts, ["#D94738", "#B33025"], ["#F5785A", "#8C1E18"], rand, { step: 10, wobble: 0.45, clouds: 4 });
    handStroke(ctx, lPts, "#691B15", 2.2, rand, true, 0.3);
    handStroke(ctx, [[1795, 242], [1795, 286]], "#E8B75E", 3.4, rand, false, 0.3);

    // 4. 透视卡座木椅背与软皮坐垫（加高至贴合 2.5 头身双肩高度，彻底实体着坐！）
    const leftBooth = [[582, 482], [768, 482], [778, 845], [568, 845]];
    handWash(ctx, leftBooth, ["#6C3F28", "#4F2C1B"], ["#89553A", "#361D11"], rand, { step: 20, wobble: 0.6, clouds: 5 });
    handStroke(ctx, leftBooth, "#2A160D", 2.8, rand, true, 0.4);
    const leftCush = [[602, 502], [750, 502], [756, 720], [596, 720]];
    handWash(ctx, leftCush, ["#8B4634", "#6D3224"], ["#AA5D48", "#4E2218"], rand, { step: 16, wobble: 0.5, clouds: 4 });
    handStroke(ctx, leftCush, "#3E1B12", 2.2, rand, true, 0.35);

    const rightBooth = [[1192, 482], [1378, 482], [1392, 845], [1182, 845]];
    handWash(ctx, rightBooth, ["#6C3F28", "#4F2C1B"], ["#89553A", "#361D11"], rand, { step: 20, wobble: 0.6, clouds: 5 });
    handStroke(ctx, rightBooth, "#2A160D", 2.8, rand, true, 0.4);
    const rightCush = [[1210, 502], [1358, 502], [1362, 720], [1204, 720]];
    handWash(ctx, rightCush, ["#8B4634", "#6D3224"], ["#AA5D48", "#4E2218"], rand, { step: 16, wobble: 0.5, clouds: 4 });
    handStroke(ctx, rightCush, "#3E1B12", 2.2, rand, true, 0.35);

    // 5. 挖空左侧大木窗洞（x: 112..678, y: 132..548），让窗外动态雪夜绿皮车透出来！
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    ctx.fillRect(116, 136, 558, 408);
    ctx.restore();

    // 厚实木窗框 + 十字田字格木棂 + 窗台小绿植与积雪霜花
    const frameOuter = [[96, 118], [694, 118], [694, 566], [96, 566]];
    handStroke(ctx, frameOuter, "#3A2215", 16, rand, true, 0.45);
    handStroke(ctx, frameOuter, "#784C30", 9, rand, true, 0.4);
    handStroke(ctx, [[114, 134], [676, 134], [676, 546], [114, 546]], "#28160C", 3.0, rand, true, 0.35);
    // 窗棂格（3列 × 2行）
    for (const wx of [302, 490]) {
      handStroke(ctx, [[wx, 132], [wx, 548]], "#4A2C1B", 11, rand, false, 0.3);
      handStroke(ctx, [[wx, 132], [wx, 548]], "#7A4F33", 5.5, rand, false, 0.25);
    }
    handStroke(ctx, [[112, 342], [678, 342]], "#4A2C1B", 11, rand, false, 0.3);
    handStroke(ctx, [[112, 342], [678, 342]], "#7A4F33", 5.5, rand, false, 0.25);
    // 窗沿木板
    handWash(ctx, [[82, 548], [712, 548], [704, 578], [90, 578]], ["#7B4E31", "#5C3720"], ["#9E6B47"], rand, { step: 22, wobble: 0.5, clouds: 3 });
    handStroke(ctx, [[82, 548], [712, 548], [704, 578], [90, 578]], "#2B180E", 2.6, rand, true, 0.35);

    // 窗框顶檐一串暖黄小星灯
    handStroke(ctx, [[102, 128], [248, 152], [395, 136], [542, 154], [688, 128]], "#4D3828", 1.8, rand, false, 0.25);
    for (const [lx, ly] of [[158, 139], [248, 152], [335, 144], [435, 142], [542, 154], [632, 140]]) {
      softGlow(ctx, lx, ly, 24, 24, "rgba(255, 224, 145, 0.65)", "rgba(255, 188, 92, 0.16)");
      ctx.fillStyle = "#FFF7DC";
      ctx.beginPath(); ctx.arc(lx, ly, 4.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 右侧实木出餐吧台独立前景层（画在老板娘身前，彻底杜绝「人物贴在吧台前面悬空」！）
  function buildTavernBarCounterLayer(ctx) {
    const rand = makeRng(20160623);
    const barPts = [[1430, 646], [1920, 646], [1920, 990], [1416, 990]];
    handWash(ctx, barPts, ["#5A3520", "#3B2214"], ["#75472D", "#26140B"], rand, { step: 26, wobble: 0.65, clouds: 6 });
    // 竖木护条质感
    ctx.strokeStyle = "rgba(32, 16, 8, 0.36)"; ctx.lineWidth = 2.0;
    for (let x = 1465; x < 1910; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 666); ctx.lineTo(x, 985); ctx.stroke();
    }
    const barTop = [[1408, 632], [1920, 632], [1920, 664], [1408, 664]];
    handWash(ctx, barTop, ["#905B39", "#6E4327"], ["#AE7650", "#512F1A"], rand, { step: 24, wobble: 0.5, clouds: 4, edgePool: false });
    handStroke(ctx, barTop, "#2B170D", 2.6, rand, true, 0.35);
    // 吧台上的木托盘与暖茶壶小杯
    handWash(ctx, [[1458, 626], [1578, 626], [1586, 638], [1450, 638]], ["#6D442B", "#4F2F1C"], ["#89593B"], rand, { step: 14, wobble: 0.3, clouds: 2, edgePool: false });
    handStroke(ctx, [[1458, 626], [1578, 626], [1586, 638], [1450, 638]], "#2F1B10", 1.8, rand, true, 0.25);
    const tp = [[1496, 594], [1524, 594], [1534, 626], [1486, 626]];
    handWash(ctx, tp, ["#C98F5C", "#A46F42"], ["#E0AC7C"], rand, { step: 8, wobble: 0.3, clouds: 2 });
    handStroke(ctx, tp, "#5A3820", 1.8, rand, true, 0.25);
    const cup = [[1546, 608], [1564, 608], [1561, 626], [1549, 626]];
    handWash(ctx, cup, ["#F6EEE0", "#DFD2BC"], ["#FFFFFF"], rand, { step: 6, wobble: 0.25, clouds: 1, edgePool: false });
    handStroke(ctx, cup, "#6E5845", 1.6, rand, true, 0.2);
  }

  // 透视橡木方桌 + 丰富烟火气桌物（分层画在角色腿部之上、前举碰杯手臂之下！）
  function buildTavernTabletopLayer(ctx) {
    const rand = makeRng(20160622);

    // 桌面下方微影与粗壮木桌腿
    handWash(ctx, [[620, 820], [672, 820], [666, 1080], [626, 1080]], ["#3B2214", "#27150C"], ["#52311E"], rand, { step: 20, wobble: 0.4, clouds: 2, edgePool: false });
    handWash(ctx, [[1288, 820], [1340, 820], [1334, 1080], [1294, 1080]], ["#3B2214", "#27150C"], ["#52311E"], rand, { step: 20, wobble: 0.4, clouds: 2, edgePool: false });

    // 透视暖橡木桌面（梯形近大远小，真实建筑透视！）
    const topPts = [[648, 668], [1312, 668], [1405, 845], [555, 845]];
    handWash(ctx, topPts, ["#9A653F", "#7D4E2E"], ["#BA8459", "#5E381F", "#A97149"], rand, {
      step: 26, wobble: 0.7, clouds: 9, cloudAlpha: 0.25
    });
    // 桌板拼接横木纹
    ctx.strokeStyle = "rgba(62, 34, 18, 0.28)"; ctx.lineWidth = 1.6;
    for (const ty of [712, 756, 800]) {
      const k = (ty - 668) / (845 - 668);
      ctx.beginPath();
      ctx.moveTo(lerp(648, 555, k), ty);
      ctx.lineTo(lerp(1312, 1405, k), ty);
      ctx.stroke();
    }
    handStroke(ctx, topPts, "#3B2213", 3.0, rand, true, 0.4);

    // 厚实桌面立沿
    const edgePts = [[555, 845], [1405, 845], [1405, 882], [555, 882]];
    handWash(ctx, edgePts, ["#613A22", "#472917"], ["#7C4D30", "#331C0F"], rand, { step: 26, wobble: 0.5, clouds: 4 });
    handStroke(ctx, edgePts, "#2A160B", 2.8, rand, true, 0.35);

    // 吊灯洒在桌面中央的暖琥珀柔光池
    softGlow(ctx, 980, 745, 290, 92, "rgba(255, 224, 152, 0.36)", "rgba(255, 192, 108, 0.14)");

    // 桌物 ①：两碗热气腾腾的青花瓷阳春面（左右各一碗）
    const drawNoodleBowl = (bx, by) => {
      softGlow(ctx, bx, by + 18, 56, 18, "rgba(38, 20, 10, 0.34)");
      // 碗身
      const bp = [[bx - 48, by - 4], [bx + 48, by - 4], [bx + 36, by + 28], [bx - 36, by + 28]];
      handWash(ctx, bp, ["#F7F1E6", "#E3D9C8"], ["#FFFFFF", "#7B96BA"], rand, { step: 10, wobble: 0.35, clouds: 3 });
      handStroke(ctx, bp, "#4B6282", 2.1, rand, true, 0.3);
      // 碗口热汤与青葱荷包蛋
      ctx.fillStyle = "#E8BA78";
      ctx.beginPath(); ctx.ellipse(bx, by - 4, 46, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#4B6282"; ctx.lineWidth = 2.0; ctx.stroke();
      // 柔和面条弧线
      ctx.strokeStyle = "#FAF0D4"; ctx.lineWidth = 2.4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.arc(bx + i * 7, by - 3, 14, 0.2, Math.PI - 0.3); ctx.stroke();
      }
      // 碧绿葱花与暖黄蛋心
      ctx.fillStyle = "#FFF9EC";
      ctx.beginPath(); ctx.ellipse(bx + 12, by - 6, 13, 6.5, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#F0A842";
      ctx.beginPath(); ctx.ellipse(bx + 13, by - 6, 6.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#5F9858";
      for (const [ox, oy] of [[-14, -7], [-6, -2], [-20, -3], [2, -9]]) {
        ctx.beginPath(); ctx.arc(bx + ox, by + oy, 2.8, 0, Math.PI * 2); ctx.fill();
      }
      // 搁在碗边的竹筷
      handStroke(ctx, [[bx - 52, by + 10], [bx + 54, by - 14]], "#C8A068", 3.4, rand, false, 0.2);
      handStroke(ctx, [[bx - 48, by + 16], [bx + 56, by - 8]], "#B48C54", 3.2, rand, false, 0.2);
    };
    drawNoodleBowl(802, 742);
    drawNoodleBowl(1152, 742);

    // 桌物 ②：温热青瓷黄酒壶 + 小碟花生米（正中暖光下）
    softGlow(ctx, 978, 728, 36, 12, "rgba(38, 20, 10, 0.32)");
    const potPts = [[968, 668], [988, 668], [986, 686], [1002, 704], [998, 730], [958, 730], [954, 704], [970, 686]];
    handWash(ctx, potPts, ["#ECE4D4", "#D5C8B2"], ["#FFFFFF", "#9AAAB8"], rand, { step: 8, wobble: 0.3, clouds: 3 });
    handStroke(ctx, potPts, "#5A5045", 2.0, rand, true, 0.25);
    handStroke(ctx, [[1000, 696], [1016, 704], [1002, 720]], "#5A5045", 2.4, rand, false, 0.2);
    handStroke(ctx, [[956, 704], [940, 688]], "#5A5045", 2.8, rand, false, 0.2);

    // 花生米小碟
    ctx.fillStyle = "#F2EAD9"; ctx.strokeStyle = "#6F6458"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(984, 774, 34, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (const [px, py] of [[-12, -2], [-2, 2], [9, -3], [16, 2], [2, -5], [-16, 3]]) {
      ctx.fillStyle = "#B87144";
      ctx.beginPath(); ctx.ellipse(984 + px, 774 + py, 5.2, 3.4, 0.4, 0, Math.PI * 2); ctx.fill();
    }

    // 桌物 ③：摊开的《方的言》牛皮方言笔记本 + 钢笔 + 粉色 K2016 纸质火车票（薛之谦一侧彩蛋！）
    const nbPts = [[1196, 772], [1316, 766], [1338, 824], [1214, 830]];
    handWash(ctx, nbPts, ["#FAF0DC", "#E9D9BC"], ["#FFFFFF", "#D4BE9B"], rand, { step: 12, wobble: 0.4, clouds: 3 });
    handStroke(ctx, nbPts, "#6B4E34", 2.2, rand, true, 0.3);
    handStroke(ctx, [[1256, 769], [1276, 827]], "#8A6A4C", 1.6, rand, false, 0.2);
    ctx.strokeStyle = "rgba(86, 68, 52, 0.45)"; ctx.lineWidth = 1.2;
    for (let l = 0; l < 4; l++) {
      ctx.beginPath(); ctx.moveTo(1214 + l * 4, 782 + l * 10); ctx.lineTo(1254 + l * 4, 780 + l * 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1272 + l * 4, 780 + l * 10); ctx.lineTo(1312 + l * 4, 778 + l * 10); ctx.stroke();
    }
    // 粉色 K2016 火车票
    const tkPts = [[1048, 792], [1124, 784], [1132, 816], [1056, 824]];
    handWash(ctx, tkPts, ["#F8D7C0", "#EBBFA0"], ["#FFF0E4"], rand, { step: 10, wobble: 0.3, clouds: 2, edgePool: false });
    handStroke(ctx, tkPts, "#A66A4C", 1.7, rand, true, 0.25);
    ctx.fillStyle = "#CF4F44";
    ctx.save(); ctx.translate(1090, 804); ctx.rotate(-0.10);
    ctx.fillRect(-30, -10, 60, 3.2);
    ctx.font = "700 12px 'Microsoft YaHei', sans-serif"; ctx.textAlign = "center";
    ctx.fillText("K2016", 0, 5);
    ctx.restore();
  }

  function renderTavernInterior(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0;
    const panY = opts.panY || 0;
    const toastProg = opts.toastProg != null ? clamp01(opts.toastProg) : 1;
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    // ---- Layer 1: 窗外雪夜远山 + 缓慢驶过的 2016 暖灯绿皮火车（30fps 丝滑运动！） ----
    ctx.save();
    ctx.beginPath();
    ctx.rect(112, 132, 566, 416);
    ctx.clip();

    const skyGrad = ctx.createLinearGradient(0, 130, 0, 550);
    skyGrad.addColorStop(0, "#152036");
    skyGrad.addColorStop(0.55, "#243757");
    skyGrad.addColorStop(1, "#3A5278");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(112, 132, 566, 416);

    // 淡柔冬月与微云
    softGlow(ctx, 245, 215, 76, 76, "rgba(246, 240, 218, 0.55)", "rgba(190, 210, 240, 0.14)");
    ctx.fillStyle = "#FFF8E4";
    ctx.beginPath(); ctx.arc(245, 215, 22, 0, Math.PI * 2); ctx.fill();

    // 雪山远景与积雪松树剪影
    ctx.fillStyle = "#22324E";
    ctx.beginPath();
    ctx.moveTo(112, 420); ctx.quadraticCurveTo(240, 315, 380, 385);
    ctx.quadraticCurveTo(510, 310, 680, 395); ctx.lineTo(680, 550); ctx.lineTo(112, 550); ctx.closePath();
    ctx.fill();

    // 积雪松林
    for (let i = 0; i < 9; i++) {
      const tx = 135 + i * 66;
      const th = 72 + (i % 3) * 18;
      ctx.fillStyle = "#19263C";
      ctx.beginPath(); ctx.moveTo(tx, 468 - th); ctx.lineTo(tx - 24, 468); ctx.lineTo(tx + 24, 468); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(224, 236, 250, 0.45)";
      ctx.beginPath(); ctx.moveTo(tx, 468 - th); ctx.lineTo(tx - 12, 468 - th * 0.55); ctx.lineTo(tx + 12, 468 - th * 0.55); ctx.closePath(); ctx.fill();
    }

    // 慢速滑行的暖窗绿皮火车 K2016（30fps 柔和滑过雪窗！）
    const trainX = 240 - t * 48;
    const trainY = 442;
    for (let car = 0; car < 3; car++) {
      const cx = trainX + car * 288;
      // 绿皮车厢体 + 经典米黄腰线
      ctx.fillStyle = "#284B3C";
      ctx.fillRect(cx, trainY, 276, 66);
      ctx.fillStyle = "#D4BA74";
      ctx.fillRect(cx, trainY + 42, 276, 6);
      // 车顶薄雪
      ctx.fillStyle = "rgba(236, 244, 255, 0.72)";
      ctx.fillRect(cx + 2, trainY - 4, 272, 6);
      // 温暖透亮的车窗光
      for (let w = 0; w < 6; w++) {
        const wx = cx + 18 + w * 42;
        ctx.fillStyle = "#FFE09A";
        ctx.fillRect(wx, trainY + 13, 28, 22);
        softGlow(ctx, wx + 14, trainY + 24, 26, 18, "rgba(255, 212, 120, 0.25)");
      }
    }

    // 雪地轨道与站台远灯
    ctx.fillStyle = "#CBD9EA";
    ctx.fillRect(112, 508, 566, 44);
    softGlow(ctx, 595, 392, 64, 64, "rgba(255, 210, 125, 0.42)", "rgba(255, 185, 85, 0.08)");
    ctx.fillStyle = "#FFF2CE"; ctx.beginPath(); ctx.arc(595, 392, 5.5, 0, Math.PI * 2); ctx.fill();

    // 窗外 30fps 柔和飘雪
    const sRand = makeRng(201612);
    for (let i = 0; i < 65; i++) {
      const bx = sRand() * 580;
      const by = sRand() * 420;
      const spd = 24 + sRand() * 32;
      const sx = 112 + ((bx - t * (16 + sRand() * 14)) % 575 + 575) % 575;
      const sy = 132 + ((by + t * spd) % 416);
      const r = 1.4 + sRand() * 2.5;
      ctx.fillStyle = `rgba(244, 249, 255, ${0.42 + sRand() * 0.45})`;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }

    // 玻璃四角温暖水汽霜晕（连接冷雪夜与暖酒馆！）
    softGlow(ctx, 130, 535, 140, 110, "rgba(255, 228, 188, 0.24)");
    softGlow(ctx, 665, 535, 140, 110, "rgba(255, 228, 188, 0.26)");
    softGlow(ctx, 395, 340, 320, 220, "rgba(180, 212, 248, 0.06)");
    ctx.restore();

    // ---- Layer 2: 预烘培精绘酒馆水彩室内建筑层 ----
    ctx.drawImage(getCachedLayer("tavern_interior_base", W, H, buildTavernInteriorBase), 0, 0);

    // ---- Layer 3: 吧台后温柔微笑注视的「小酒馆老板娘」+ 实体前景吧台遮挡（彻底零悬空！） ----
    const mode = opts.mode || "toast";
    const bossOutfit = opts.bossOutfit || (mode === "boss_tv" ? "newyear_festive" : (mode === "spring_clean" ? "spring_casual" : "tavern_apron"));
    const bossExpr = opts.bossExpr || (mode === "boss_tv" ? "teary" : "calm");
    const bossPose = opts.bossPose || (mode === "boss_tv" ? "wipe_tear" : "idle");

    if (C) {
      C.drawCharacter(ctx, "boss", {
        x: mode === "boss_tv" ? 1685 : 1625, y: 742, scale: 1.56,
        outfit: bossOutfit, facing: "left34",
        pose: bossPose, expr: bossExpr, progress: opts.bossProg != null ? opts.bossProg : 1,
        hideLegs: true, noShadow: true, stepped12: true, time: t,
        sceneTint: mode === "spring_clean" ? "rgba(255, 240, 200, 0.10)" : "rgba(255, 212, 152, 0.18)",
        rimLight: "rgba(255, 216, 138, 0.28)", rimDir: "left",
        seedOffset: 301
      });
    }
    ctx.drawImage(getCachedLayer("tavern_bar_counter", W, H, buildTavernBarCounterLayer), 0, 0);

    // 除夕守岁彩蛋：吧台左侧发光的老式复古电视机（完整避开老板娘面庞，清晰直播 2025 春晚《方的言》！）
    if (mode === "boss_tv") {
      const tvRand = makeRng(20251231);
      const tvPts = [[1410, 514], [1542, 514], [1546, 632], [1406, 632]];
      handWash(ctx, tvPts, ["#4A3B34", "#322620"], ["#645046"], tvRand, { step: 14, wobble: 0.35, clouds: 2 });
      handStroke(ctx, tvPts, "#201712", 2.4, tvRand, true, 0.3);
      handStroke(ctx, [[1476, 514], [1446, 476]], "#6B5D54", 2.2, tvRand, false, 0.2);
      handStroke(ctx, [[1476, 514], [1510, 480]], "#6B5D54", 2.2, tvRand, false, 0.2);
      const scrGrad = ctx.createLinearGradient(1422, 526, 1422, 616);
      scrGrad.addColorStop(0, "#A8362B"); scrGrad.addColorStop(1, "#F5B86E");
      ctx.fillStyle = scrGrad;
      ctx.beginPath(); ctx.roundRect(1422, 528, 108, 86, 9); ctx.fill();
      // 除夕电视机里真实播放 2025 春晚薛之谦红衣实拍画面！
      const P = global.MVPhotosV4;
      if (P && P.drawEmbeddedPhoto && P.getImg("gala_wave")) {
        P.drawEmbeddedPhoto(ctx, "gala_wave", 1422, 528, 108, 86, { style: "tv", focusY: 0.16 });
      } else {
        ctx.fillStyle = "#D4322A";
        ctx.beginPath(); ctx.arc(1476, 566, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#2A2E34";
        ctx.beginPath(); ctx.arc(1476, 552, 10, 0, Math.PI * 2); ctx.fill();
      }
      softGlow(ctx, 1476, 570, 96, 78, "rgba(255, 208, 132, 0.30)");
      ctx.fillStyle = "rgba(255, 248, 224, 0.94)";
      ctx.font = "700 12px 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("2025 春晚 · 方的言", 1476, 608);
    }

    // ---- Layer 4: 卡座角色（支持 碰杯/拼桌聊方言/女旅人取暖/春日空桌回忆 4 种故事模式！） ----
    const clinkEase = easeOutBack(toastProg);
    const zhaoX = 852, xueX = 1108;
    const zhaoCupX = lerp(906, 958, clinkEase);
    const zhaoCupY = lerp(672, 602, clinkEase);
    const xueCupX = lerp(1054, 1002, clinkEase);
    const xueCupY = lerp(672, 602, clinkEase);
    const showBoothDuo = (mode === "toast" || mode === "chat");

    if (C && showBoothDuo) {
      C.drawCharacter(ctx, "zhao", {
        x: zhaoX, y: 762, scale: 1.66,
        outfit: opts.zhaoOutfit || "corduroy", facing: "right34",
        pose: mode === "toast" ? "cheers" : "idle",
        expr: opts.zhaoExpr || (toastProg > 0.72 ? "happy_open" : "calm"),
        hideLegs: true, omitForegroundArms: mode === "toast", noShadow: true,
        stepped12: true, time: t, progress: toastProg,
        sceneTint: "rgba(255, 216, 162, 0.14)",
        rimLight: "rgba(255, 224, 154, 0.28)", rimDir: "right",
        seedOffset: 101
      });

      C.drawCharacter(ctx, "xue", {
        x: xueX, y: 762, scale: 1.66,
        outfit: opts.xueOutfit || "winter_2016", facing: "left34",
        pose: mode === "toast" ? "cheers" : "idle",
        expr: opts.xueExpr || (toastProg > 0.72 ? "excited" : "calm"),
        hideLegs: true, omitForegroundArms: mode === "toast", noShadow: true,
        stepped12: true, time: t, progress: toastProg,
        sceneTint: "rgba(255, 216, 162, 0.14)",
        rimLight: "rgba(255, 224, 154, 0.28)", rimDir: "left",
        seedOffset: 102
      });
    } else if (C && mode === "traveler_warm") {
      // 异乡女旅人独自拼桌吃热汤面看车票（左卡座），薛之谦在对面温柔搭话！
      C.drawCharacter(ctx, "traveler", {
        x: zhaoX, y: 762, scale: 1.64,
        outfit: opts.travOutfit || "winter_travel", facing: "right34",
        pose: "read_ticket", prop: "ticket", expr: opts.travExpr || "sad",
        hideLegs: true, noShadow: true, stepped12: true, time: t,
        sceneTint: "rgba(255, 216, 162, 0.14)",
        rimLight: "rgba(255, 224, 154, 0.28)", rimDir: "right",
        seedOffset: 141
      });
      C.drawCharacter(ctx, "xue", {
        x: xueX, y: 762, scale: 1.66,
        outfit: opts.xueOutfit || "winter_2016", facing: "left34",
        pose: "idle", expr: "calm",
        hideLegs: true, noShadow: true, stepped12: true, time: t,
        sceneTint: "rgba(255, 216, 162, 0.14)",
        rimLight: "rgba(255, 224, 154, 0.28)", rimDir: "left",
        seedOffset: 102
      });
    }

    // ---- Layer 5: 透视橡木桌面 + 青花面碗 + 酒壶 + 火车票 + 方言本 ----
    ctx.drawImage(getCachedLayer("tavern_tabletop", W, H, buildTavernTabletopLayer), 0, 0);

    // 30fps 丝滑袅袅升起的阳春面热气与酒壶暖雾！
    ctx.save();
    for (const [sx, sy, ph] of [[802, 725, 0], [1152, 725, 1.8], [944, 682, 3.2]]) {
      for (let k = 0; k < 3; k++) {
        const age = ((t * 0.42 + k * 0.33 + ph * 0.15) % 1);
        const rise = age * 92;
        const alpha = Math.sin(age * Math.PI) * 0.30;
        const sway = Math.sin(t * 2.2 + k * 2.1 + age * 4.5) * 14;
        ctx.strokeStyle = `rgba(255, 248, 236, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 4.2 + age * 5.0;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sx + (k - 1) * 14, sy - rise * 0.25);
        ctx.quadraticCurveTo(sx + (k - 1) * 14 + sway, sy - rise * 0.65, sx + (k - 1) * 14 - sway * 0.6, sy - rise);
        ctx.stroke();
      }
    }
    ctx.restore();

    // ---- Layer 6: 前景目标锚点 2-Bone IK 举杯碰杯双臂（自然屈肘举杯 + 另手轻搭木桌沿，绝不悬在面碗上！） ----
    if (C && mode === "toast") {
      C.drawCharacter(ctx, "zhao", {
        x: zhaoX, y: 762, scale: 1.66,
        outfit: opts.zhaoOutfit || "corduroy", facing: "right34",
        pose: "cheers", onlyForegroundArms: true,
        handTargetL: { x: 774, y: 696 },
        handTargetR: { x: zhaoCupX - 4, y: zhaoCupY + 4 },
        poleL: { x: -50, y: -56 }, poleR: { x: 40, y: -44 },
        handModeL: "relax", handModeR: "grip_cup",
        stepped12: true, time: t, seedOffset: 101
      });
      C.drawCharacter(ctx, "xue", {
        x: xueX, y: 762, scale: 1.66,
        outfit: opts.xueOutfit || "winter_2016", facing: "left34",
        pose: "cheers", onlyForegroundArms: true,
        handTargetR: { x: 1186, y: 696 },
        handTargetL: { x: xueCupX + 4, y: xueCupY + 4 },
        poleL: { x: -40, y: -44 }, poleR: { x: 50, y: -56 },
        handModeL: "grip_cup", handModeR: "relax",
        stepped12: true, time: t, seedOffset: 102
      });

      // 2) 两只稳稳被握在掌心里的手绘青白瓷暖酒杯 + 紧扣在杯壁外侧的可爱前层手指与拇指！（彻底告别酒杯悬在指尖外！）
      const cupRand = makeRng(201699);
      const drawHeldToastCup = (cx, cy, tilt, gripSide, skinCol, skinLine) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        // 瓷杯主体
        const cp = [[-13, -15], [13, -15], [10, 14], [-10, 14]];
        handWash(ctx, cp, ["#FAF2E4", "#E6D6BE"], ["#FFFFFF", "#C8B394"], cupRand, { step: 6, wobble: 0.3, clouds: 2, edgePool: false });
        handStroke(ctx, cp, "#6D5642", 2.0, cupRand, true, 0.25);
        // 温暖黄酒液面微光
        ctx.fillStyle = "#E4A84E";
        ctx.beginPath(); ctx.ellipse(0, -13, 11.2, 3.6, 0, 0, Math.PI * 2); ctx.fill();
        // 前层扣握在杯身侧面的柔软小指节（gripSide = -1 代表赵英俊在左侧握杯，+1 代表薛之谦在右侧握杯）
        const fx = gripSide * 7.5;
        ctx.fillStyle = skinCol;
        ctx.strokeStyle = skinLine;
        ctx.lineWidth = 1.9;
        for (const [fy, rx, ry] of [[-1.5, 7.2, 4.2], [5.8, 6.8, 4.0]]) {
          ctx.beginPath();
          ctx.ellipse(fx, fy, rx, ry, gripSide * 0.14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      };
      drawHeldToastCup(zhaoCupX + 3, zhaoCupY - 1, 0.17 * clinkEase, -1, "#FFEBD9", "#BE7262");
      drawHeldToastCup(xueCupX - 3, xueCupY - 1, -0.17 * clinkEase, 1, "#FFF0E6", "#C8736C");

      // 3) 碰杯瞬间的温柔琥珀水彩星芒（克制而动人！）
      if (toastProg > 0.78) {
        const sp = smoothstep(0.78, 0.96, toastProg) * (1 - smoothstep(0.96, 1.0, toastProg) * 0.28);
        softGlow(ctx, 980, 582, 58 * sp, 58 * sp, `rgba(255, 232, 162, ${(0.58 * sp).toFixed(3)})`, "rgba(255, 198, 102, 0.12)");
        ctx.save();
        ctx.strokeStyle = `rgba(255, 246, 212, ${(0.82 * sp).toFixed(3)})`;
        ctx.lineWidth = 2.4; ctx.lineCap = "round";
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7;
          ctx.beginPath();
          ctx.moveTo(980 + Math.cos(a) * 14, 578 + Math.sin(a) * 14);
          ctx.lineTo(980 + Math.cos(a) * (24 + 10 * sp), 578 + Math.sin(a) * (24 + 10 * sp));
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // ---- Layer 7: 轻摇复古黄铜吊灯 + 体积暖琥珀光锥 + 浮尘微粒（让角色与桌面浑然一体！） ----
    const lampSway = Math.sin(t * 1.15) * 4.5;
    const lx = 980 + lampSway, ly = 198;
    // 体积暖光锥
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const coneGrad = ctx.createLinearGradient(lx, ly + 15, lx, 860);
    coneGrad.addColorStop(0, "rgba(255, 224, 146, 0.34)");
    coneGrad.addColorStop(0.45, "rgba(255, 196, 112, 0.14)");
    coneGrad.addColorStop(1, "rgba(255, 178, 88, 0.0)");
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(lx - 44, ly + 14);
    ctx.lineTo(lx + 44, ly + 14);
    ctx.lineTo(lx + 460, 880);
    ctx.lineTo(lx - 460, 880);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 复古褶皱黄铜吊灯罩与暖钨丝灯泡
    const lRand = makeRng(201655);
    handStroke(ctx, [[980, 0], [lx, ly - 26]], "#261810", 3.6, lRand, false, 0.2);
    const shadePts = [[lx - 24, ly - 22], [lx + 24, ly - 22], [lx + 72, ly + 16], [lx - 72, ly + 16]];
    handWash(ctx, shadePts, ["#B88246", "#8A5B2C"], ["#DFAB68", "#613C1B"], lRand, { step: 12, wobble: 0.4, clouds: 3 });
    handStroke(ctx, shadePts, "#3E2410", 2.5, lRand, true, 0.3);
    softGlow(ctx, lx, ly + 18, 95, 72, "rgba(255, 238, 178, 0.85)", "rgba(255, 192, 98, 0.24)");
    ctx.fillStyle = "#FFFBE6";
    ctx.beginPath(); ctx.arc(lx, ly + 18, 13, 0, Math.PI * 2); ctx.fill();

    // 暖光中慢舞的金色浮尘微粒（30fps）
    const dRand = makeRng(201677);
    for (let i = 0; i < 34; i++) {
      const dx = 560 + dRand() * 840 + Math.sin(t * (0.6 + dRand()) + i) * 26;
      const dy = 230 + ((dRand() * 580 - t * (9 + dRand() * 8)) % 580 + 580) % 580;
      const alpha = (0.20 + 0.35 * Math.abs(Math.sin(t * 1.4 + i * 1.7)));
      ctx.fillStyle = `rgba(255, 232, 168, ${alpha.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(dx, dy, 1.8 + dRand() * 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // 温柔暗角压边（烘托温暖电影光影层次）
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.48, W * 0.28, W * 0.5, H * 0.5, W * 0.66);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(22, 11, 6, 0.42)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();
    applyPaperFinish(ctx, 0.36);
  }

  // -------------------------------------------------------------------------
  // 3. World B：2025 总台春晚水彩梦境大舞台 (gala_stage) — 6 层建筑纵深
  // -------------------------------------------------------------------------
  function buildGalaStageBase(ctx) {
    const rand = makeRng(20250128);

    // Layer 1: 温暖朱砂红金演播大厅穹顶与弧形全景 LED 水彩长卷（零冷霓虹、零紫渐变！）
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#240E11");
    bgGrad.addColorStop(0.28, "#4D1A1C");
    bgGrad.addColorStop(0.60, "#8B3626");
    bgGrad.addColorStop(0.78, "#C66D3D");
    bgGrad.addColorStop(1, "#2A1012");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 弧形主 LED 巨幕框（x: 150..1770, y: 120..665）
    const ledPts = [
      [155, 138], [580, 118], [960, 112], [1340, 118], [1765, 138],
      [1765, 650], [1340, 622], [960, 614], [580, 622], [155, 650]
    ];
    ctx.save();
    tracePoly(ctx, ledPts, true);
    ctx.clip();

    // 巨幕内：水彩「万家灯火·远山归途」长卷！
    const ledSky = ctx.createLinearGradient(0, 112, 0, 650);
    ledSky.addColorStop(0, "#5C2224");
    ledSky.addColorStop(0.38, "#A64531");
    ledSky.addColorStop(0.72, "#E49A57");
    ledSky.addColorStop(1, "#F7D392");
    ctx.fillStyle = ledSky;
    ctx.fillRect(150, 110, 1620, 550);

    // 巨幕暖日霞光晕
    softGlow(ctx, 960, 470, 560, 290, "rgba(255, 240, 186, 0.72)", "rgba(255, 194, 110, 0.28)");

    // 巨幕内远中近三层水墨水彩远山（故乡山水长卷！）
    const mtn1 = [[150, 490], [340, 365], [560, 435], [790, 345], [1030, 420], [1290, 330], [1540, 405], [1770, 355], [1770, 655], [150, 655]];
    handWash(ctx, mtn1, ["#8C463B", "#6B312B"], ["#AA5E4D", "#522320"], rand, { step: 44, wobble: 1.2, alpha: 0.76, clouds: 8, edgePool: false });
    const mtn2 = [[150, 545], [410, 445], [680, 505], [960, 458], [1230, 512], [1510, 435], [1770, 515], [1770, 655], [150, 655]];
    handWash(ctx, mtn2, ["#662A25", "#481C1A"], ["#843C32", "#341211"], rand, { step: 40, wobble: 1.0, alpha: 0.86, clouds: 7, edgePool: false });

    // 万家灯火温暖剪影与蜿蜒归乡灯河（星点般暖黄小窗！）
    for (let i = 0; i < 165; i++) {
      const fx = 210 + rand() * 1500;
      const fy = 515 + rand() * 112;
      const fr = 1.6 + rand() * 3.0;
      ctx.fillStyle = rand() > 0.3 ? "rgba(255, 232, 162, 0.82)" : "rgba(255, 192, 108, 0.68)";
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
    }

    // 巨幕上方极淡雅水墨书法主视觉水印「方的言」（恰到好处的春晚美学，绝不杂乱！）
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255, 240, 204, 0.22)";
    ctx.font = "700 132px 'KaiTi', 'STKaiti', 'SimSun', serif";
    ctx.fillText("方 的 言", 960, 318);
    ctx.fillStyle = "rgba(255, 236, 192, 0.34)";
    ctx.font = "500 22px 'Microsoft YaHei', serif";
    ctx.fillText("乙 巳 春 晚  ·  给 所 有 奔 赴 远 方 的 异 乡 人", 960, 366);
    ctx.restore();
    ctx.restore();

    // LED 巨幕金色弧形装饰框边
    handStroke(ctx, ledPts, "#D49B54", 4.5, rand, true, 0.35);

    // 两侧春晚仪式感暖朱砂红垂幕柱
    for (const [sx0, sx1] of [[0, 148], [1772, W]]) {
      handWash(ctx, [[sx0, 85], [sx1, 85], [sx1, 740], [sx0, 740]], ["#7A201E", "#4C1212"], ["#A3342E", "#300A0B"], rand, {
        step: 32, wobble: 0.8, clouds: 6, edgePool: false
      });
      // 金丝垂幕线
      ctx.strokeStyle = "rgba(232, 186, 102, 0.30)"; ctx.lineWidth = 2.0;
      for (let gx = sx0 + 24; gx < sx1; gx += 32) {
        ctx.beginPath(); ctx.moveTo(gx, 90); ctx.lineTo(gx, 720); ctx.stroke();
      }
    }

    // Layer 2: 顶部弧形建筑钢架桁架与暖钨灯阵（y: 0..145）
    handWash(ctx, [[0, 0], [W, 0], [W, 95], [0, 95]], ["#231112", "#16090A"], ["#3A1C1E"], rand, { step: 45, wobble: 0.6, clouds: 4, edgePool: false });
    ctx.strokeStyle = "#4A2E2B"; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(40, 108); ctx.quadraticCurveTo(960, 56, 1880, 108); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, 68); ctx.quadraticCurveTo(960, 18, 1880, 68); ctx.stroke();
    ctx.lineWidth = 2.2;
    for (let tx = 80; tx <= 1840; tx += 70) {
      const k = Math.abs(tx - 960) / 920;
      const yTop = 18 + k * k * 50;
      const yBot = 56 + k * k * 52;
      ctx.beginPath(); ctx.moveTo(tx, yTop); ctx.lineTo(tx + 35, yBot); ctx.lineTo(tx + 70, yTop); ctx.stroke();
    }
    // 顶部追光灯头与暖光晕
    for (const lx of [280, 540, 810, 960, 1110, 1380, 1640]) {
      const k = Math.abs(lx - 960) / 920;
      const ly = 66 + k * k * 48;
      ctx.fillStyle = "#2E1C1A"; ctx.fillRect(lx - 14, ly - 8, 28, 18);
      softGlow(ctx, lx, ly + 10, 52, 42, "rgba(255, 232, 165, 0.72)", "rgba(255, 185, 92, 0.18)");
      ctx.fillStyle = "#FFF8E0"; ctx.beginPath(); ctx.arc(lx, ly + 10, 7.5, 0, Math.PI * 2); ctx.fill();
    }

    // Layer 3: 逆光乐队阶梯与剪影乐手（左右双翼，烘托真实大型音综/春晚现场氛围！）
    for (const side of [-1, 1]) {
      const rx0 = side < 0 ? 180 : 1265;
      const rx1 = side < 0 ? 655 : 1740;
      handWash(ctx, [[rx0, 646], [rx1, 646], [rx1 + 18, 694], [rx0 - 18, 694]], ["#5E2320", "#3D1514"], ["#7A312A"], rand, { step: 26, wobble: 0.5, clouds: 3 });
      handStroke(ctx, [[rx0, 646], [rx1, 646]], "#E8B768", 2.6, rand, false, 0.25);
    }
    const musicians = [
      { x: 295, y: 646, inst: "cello" }, { x: 430, y: 646, inst: "violin" }, { x: 565, y: 646, inst: "guitar" },
      { x: 1355, y: 646, inst: "piano" }, { x: 1500, y: 646, inst: "violin" }, { x: 1625, y: 646, inst: "cello" }
    ];
    for (const m of musicians) {
      // 柔和金边逆光剪影
      softGlow(ctx, m.x, m.y - 52, 46, 56, "rgba(255, 206, 128, 0.22)");
      ctx.fillStyle = "#2E1517";
      ctx.beginPath(); ctx.arc(m.x, m.y - 82, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(m.x - 18, m.y - 66, 36, 48, 12); ctx.fill();
      ctx.fillRect(m.x - 14, m.y - 22, 10, 22);
      ctx.fillRect(m.x + 4, m.y - 22, 10, 22);
      // 暖光谱架
      ctx.strokeStyle = "#5A3832"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(m.x + 28, m.y); ctx.lineTo(m.x + 28, m.y - 46); ctx.stroke();
      ctx.fillStyle = "#FBE2B0";
      ctx.fillRect(m.x + 16, m.y - 58, 24, 15);
      softGlow(ctx, m.x + 28, m.y - 50, 22, 18, "rgba(255, 222, 152, 0.42)");
    }

    // Layer 4: 弧形漆面反射主舞台台面 + 暖金舞台灯带 + 返听音箱！
    const deckPts = [
      [110, 720], [520, 676], [960, 666], [1400, 676], [1810, 720],
      [1920, 865], [1460, 922], [960, 938], [460, 922], [0, 865]
    ];
    handWash(ctx, deckPts, ["#632022", "#3D1215"], ["#8C352E", "#280B0D", "#A85638"], rand, {
      step: 42, wobble: 0.9, clouds: 10, cloudAlpha: 0.26
    });
    // 舞台中央漆面暖金高光反射区
    softGlow(ctx, 960, 770, 540, 118, "rgba(255, 206, 128, 0.34)", "rgba(222, 116, 68, 0.14)");
    // 弧形金色舞台灯带前缘
    const rimArc = [[0, 865], [460, 922], [960, 938], [1460, 922], [1920, 865]];
    handStroke(ctx, rimArc, "#F3CA7A", 7.5, rand, false, 0.3);
    handStroke(ctx, rimArc, "#FFF4CE", 2.8, rand, false, 0.2);

    // 舞台前沿对称返听音箱（Wedge Monitors）
    for (const mx of [580, 770, 1150, 1340]) {
      const my = 865 + (1 - Math.abs(mx - 960) / 960) * 34;
      const mp = [[mx - 36, my - 22], [mx + 36, my - 22], [mx + 44, my + 8], [mx - 44, my + 8]];
      handWash(ctx, mp, ["#2A2224", "#1B1517"], ["#423638"], rand, { step: 12, wobble: 0.3, clouds: 2, edgePool: false });
      handStroke(ctx, mp, "#140F10", 2.0, rand, true, 0.25);
      ctx.strokeStyle = "rgba(240, 200, 130, 0.26)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(mx - 30, my - 16); ctx.lineTo(mx + 30, my - 16); ctx.stroke();
    }
  }

  function renderGalaStage(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0;
    const panY = opts.panY || 0;
    const raiseProg = opts.raiseProg != null ? clamp01(opts.raiseProg) : 0;
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    // 1. 预烘培 6 层春晚建筑舞台底景
    ctx.drawImage(getCachedLayer("gala_stage_base", W, H, buildGalaStageBase), 0, 0);

    // 2. 30fps 柔和摇曳的 3 束温暖金色体积追光光柱（画在人物身后，形成梦幻逆光而非泛白糊脸！）
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const beams = [
      { ox: 540, oy: 74, tx: 960 + Math.sin(t * 0.65) * 45, spread: 185, a: 0.20 },
      { ox: 960, oy: 66, tx: 960, spread: 215, a: 0.24 },
      { ox: 1380, oy: 74, tx: 960 - Math.sin(t * 0.65) * 45, spread: 185, a: 0.20 }
    ];
    for (const b of beams) {
      const g = ctx.createLinearGradient(b.ox, b.oy, b.tx, 900);
      g.addColorStop(0, `rgba(255, 232, 165, ${b.a})`);
      g.addColorStop(0.55, `rgba(255, 198, 114, ${(b.a * 0.42).toFixed(3)})`);
      g.addColorStop(1, "rgba(255, 172, 82, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(b.ox - 24, b.oy);
      ctx.lineTo(b.ox + 24, b.oy);
      ctx.lineTo(b.tx + b.spread, 920);
      ctx.lineTo(b.tx - b.spread, 920);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. 舞台中央柔和动态追光地晕
    softGlow(ctx, 960, 815, 220, 62, "rgba(255, 232, 168, 0.40)", "rgba(255, 180, 92, 0.12)");

    // 4. 漆面舞台上薛之谦的实时柔和倒影 + 舞台主角（支持 3D 登台转身、立麦弹吉他、副歌抬手与跨时空金光幻影赵英俊！）
    if (C) {
      const hasTurn = opts.turnAngle != null;
      const heroPose = opts.pose || (hasTurn ? "idle" : (raiseProg > 0.08 ? "mic_raise_hand" : "guitar_mic_sing"));
      const heroProp = opts.prop !== undefined ? opts.prop : (hasTurn ? "guitar_back" : (raiseProg > 0.08 ? "mic" : "mic_stand"));
      const heroExpr = opts.expr || (raiseProg > 0.35 ? "sing_closed" : "sing");
      const slung = opts.slungGuitar != null ? opts.slungGuitar : (!hasTurn && raiseProg > 0.08);
      const heroX = opts.heroX != null ? opts.heroX : 960;

      // 终章跨时空彩蛋：金光追光中半透明水彩虚影的赵英俊与 2025 薛之谦并肩弹唱（315px 舒展间距，吉他零重叠！）
      if (opts.duoVision && opts.duoVision > 0.02) {
        const zhaoStageX = heroX - 315;
        ctx.save();
        ctx.globalAlpha = clamp01(opts.duoVision) * 0.76;
        softGlow(ctx, zhaoStageX, 650, 175, 220, "rgba(255, 224, 142, 0.34)");
        C.drawCharacter(ctx, "zhao", {
          x: zhaoStageX, y: 812, scale: 1.90,
          outfit: opts.zhaoOutfit || "live_rock", facing: "right34",
          pose: "guitar_mic_sing", expr: "happy_open",
          stepped12: true, time: t, noShadow: true,
          rimLight: "rgba(255, 232, 165, 0.48)",
          seedOffset: 509
        });
        ctx.restore();
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(520, 804, 880, 140);
      ctx.clip();
      ctx.translate(heroX, 816);
      ctx.scale(1, -0.52);
      ctx.globalAlpha = 0.18;
      C.drawCharacter(ctx, "xue", {
        x: 0, y: 0, scale: 1.98,
        outfit: "stage", facing: opts.facing || "front", turnAngle: opts.turnAngle,
        pose: heroPose, prop: heroProp, expr: heroExpr, slungGuitar: slung,
        progress: raiseProg, noShadow: true, stepped12: true, time: t,
        seedOffset: 505
      });
      ctx.restore();

      C.drawCharacter(ctx, "xue", {
        x: heroX, y: 814, scale: 1.98,
        outfit: "stage", facing: opts.facing || "front", turnAngle: opts.turnAngle,
        pose: heroPose, prop: heroProp, expr: heroExpr, slungGuitar: slung,
        progress: raiseProg, stepped12: true, time: t,
        sceneTint: "rgba(255, 214, 156, 0.12)",
        rimLight: "rgba(255, 230, 152, 0.24)",
        contactShadowAlpha: 0.34,
        seedOffset: 505
      });
    }

    // 5. 极轻柔的正面暖气雾丝（仅 0.06 空气融合度，保持薛之谦面部通透明艳！）
    softGlow(ctx, 960, 560, 320, 260, "rgba(255, 224, 152, 0.07)");

    // 6. 前景暖金观众荧光海与失焦光斑（中路柔和避让底部 120px 字幕安全区！）
    const aRand = makeRng(202588);
    ctx.fillStyle = "#1E0B0E";
    for (let i = 0; i < 30; i++) {
      const ax = i * 68 + (aRand() - 0.5) * 24;
      const ay = 1032 + aRand() * 34;
      const sway = Math.sin(t * 2.1 + i * 0.7) * 4;
      ctx.beginPath(); ctx.arc(ax + sway, ay - 22, 20 + aRand() * 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(ax + sway * 0.5, ay + 20, 36, 30, 0, 0, Math.PI * 2); ctx.fill();
    }
    const beatPhase = t * (78.30 / 60) * Math.PI;
    for (let i = 0; i < 42; i++) {
      const gx = 32 + i * 46 + (aRand() - 0.5) * 18;
      // 底部正中 420px 字幕阅读带保持通透清爽，荧光棒温柔环抱左右两翼！
      if (Math.abs(gx - 960) < 395) continue;
      const gy = 955 + aRand() * 58;
      const sw = Math.sin(beatPhase + (i % 5) * 0.25) * 0.32;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(sw);
      softGlow(ctx, 0, -18, 22, 22, "rgba(255, 224, 138, 0.52)", "rgba(255, 178, 86, 0.12)");
      ctx.strokeStyle = "#FFF4CE"; ctx.lineWidth = 4.2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); ctx.stroke();
      ctx.restore();
    }

    // 漫天缓缓飘落的暖金星尘与梦幻前景光斑（30fps）
    const pRand = makeRng(202599);
    for (let i = 0; i < 55; i++) {
      const px = ((pRand() * W + Math.sin(t * 0.8 + i) * 42) % W + W) % W;
      const py = ((pRand() * 940 + t * (16 + pRand() * 18)) % 940);
      const r = 2.0 + pRand() * 4.5;
      const al = 0.25 + 0.50 * Math.abs(Math.sin(t * 1.9 + i * 1.3));
      ctx.fillStyle = `rgba(255, 232, 166, ${al.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
    // 两侧前景大柔焦暖金圆光斑（电影镜头质感！）
    for (const [bx, by, br, spd] of [[140, 260, 56, 0.5], [1780, 310, 64, -0.4], [210, 790, 48, 0.6], [1720, 760, 54, -0.5]]) {
      softGlow(ctx, bx + Math.sin(t * spd) * 18, by + Math.cos(t * spd) * 12, br, br,
        "rgba(255, 220, 138, 0.20)", "rgba(255, 184, 96, 0.08)");
    }

    // 温柔暗角
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.46, W * 0.30, W * 0.5, H * 0.5, W * 0.68);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(24, 6, 8, 0.44)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();
    applyPaperFinish(ctx, 0.34);
  }

  // -------------------------------------------------------------------------
  // 4. World 3: 2016 雪夜老车站与小酒馆外景 (station_exterior)
  // -------------------------------------------------------------------------
  function buildStationExteriorBase(ctx) {
    const rand = makeRng(20160115);

    // 冬夜静谧黛蓝水彩天空
    const sky = ctx.createLinearGradient(0, 0, 0, 760);
    sky.addColorStop(0, "#121D32");
    sky.addColorStop(0.55, "#233657");
    sky.addColorStop(1, "#455E82");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 柔和冬月与淡云
    softGlow(ctx, 320, 165, 110, 110, "rgba(255, 245, 214, 0.56)", "rgba(182, 206, 240, 0.12)");
    ctx.fillStyle = "#FFF7E0";
    ctx.beginPath(); ctx.arc(320, 165, 34, 0, Math.PI * 2); ctx.fill();

    // 远方雪山与老城屋檐剪影
    handWash(ctx, [[0, 490], [280, 390], [640, 465], [1080, 385], [1560, 445], [W, 410], [W, 740], [0, 740]],
      ["#20304B", "#17243A"], ["#2F4568", "#121B2E"], rand, { step: 54, wobble: 1.2, clouds: 8, edgePool: false });

    // 左侧：1990s-2016 复古青砖老火车站拱门建筑 + 发光圆形老钟楼（23:45）
    const stPts = [[40, 290], [650, 290], [650, 770], [40, 770]];
    handWash(ctx, stPts, ["#465060", "#323A48"], ["#5B677B", "#242A35"], rand, { step: 30, wobble: 0.7, clouds: 7 });
    handStroke(ctx, stPts, "#1C212A", 3.0, rand, true, 0.4);
    // 尖顶人字屋檐 + 厚厚积雪
    const roofL = [[12, 295], [345, 168], [678, 295]];
    handWash(ctx, roofL, ["#303846", "#202631"], ["#465164"], rand, { step: 26, wobble: 0.6, clouds: 4 });
    handWash(ctx, [[16, 286], [345, 162], [674, 286], [662, 304], [345, 186], [28, 304]],
      ["#E8F0FA", "#CBD9EA"], ["#FFFFFF"], rand, { step: 22, wobble: 0.5, clouds: 3, edgePool: false });
    // 老车站钟面（23:45）
    softGlow(ctx, 345, 248, 52, 52, "rgba(255, 224, 152, 0.42)");
    ctx.fillStyle = "#FDF4DE"; ctx.strokeStyle = "#5C4735"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(345, 248, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#3A2C22"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(345, 248); ctx.lineTo(345, 226); ctx.moveTo(345, 248); ctx.lineTo(324, 248); ctx.stroke();
    // 车站红字招牌「老 南 站」
    handWash(ctx, [[220, 326], [470, 326], [470, 376], [220, 376]], ["#8D2F2A", "#6B211E"], ["#A8423C"], rand, { step: 16, wobble: 0.4, clouds: 2 });
    ctx.fillStyle = "#FFF2D6"; ctx.font = "700 28px 'Microsoft YaHei', serif"; ctx.textAlign = "center";
    ctx.fillText("老  车  站", 345, 361);
    // 温暖透光三拱门
    for (const ax of [165, 345, 525]) {
      softGlow(ctx, ax, 610, 96, 130, "rgba(255, 206, 122, 0.34)");
      const arch = [[ax - 54, 768], [ax - 54, 520], [ax - 38, 472], [ax, 456], [ax + 38, 472], [ax + 54, 520], [ax + 54, 768]];
      handWash(ctx, arch, ["#F2BE72", "#C98944"], ["#FFE0A2", "#9A6128"], rand, { step: 18, wobble: 0.4, clouds: 3 });
      handStroke(ctx, arch, "#242A34", 2.8, rand, true, 0.35);
    }

    // 右侧：灯火暖融的木质「深夜小酒馆」门面（冷蓝雪夜 vs 暖琥珀酒馆的极致色温对比！）
    const tavPts = [[1030, 340], [1835, 340], [1835, 780], [1030, 780]];
    handWash(ctx, tavPts, ["#694028", "#4D2D1B"], ["#855336", "#351E12"], rand, { step: 28, wobble: 0.65, clouds: 7 });
    handStroke(ctx, tavPts, "#28160C", 3.0, rand, true, 0.4);
    // 挑檐瓦顶 + 蓬松屋檐积雪
    handWash(ctx, [[990, 345], [1432, 232], [1875, 345], [1865, 372], [1000, 372]], ["#3A251B", "#251710"], ["#523526"], rand, { step: 26, wobble: 0.6, clouds: 5 });
    handWash(ctx, [[995, 336], [1432, 224], [1870, 336], [1855, 354], [1432, 248], [1010, 354]],
      ["#EEF4FC", "#CFE0F0"], ["#FFFFFF"], rand, { step: 20, wobble: 0.5, clouds: 3, edgePool: false });

    // 暖亮透光大格木窗 + 木门（把酒馆里的暖黄光倾泻到雪地上！）
    softGlow(ctx, 1340, 570, 380, 260, "rgba(255, 206, 118, 0.34)", "rgba(255, 165, 78, 0.10)");
    const winPts = [[1090, 445], [1425, 445], [1425, 655], [1090, 655]];
    handWash(ctx, winPts, ["#FFE19C", "#E8AC56"], ["#FFF4CC", "#C98234"], rand, { step: 18, wobble: 0.4, clouds: 4 });
    handStroke(ctx, winPts, "#3B2214", 5.5, rand, true, 0.35);
    for (const wx of [1202, 1314]) handStroke(ctx, [[wx, 445], [wx, 655]], "#4A2C1B", 4.5, rand, false, 0.25);
    handStroke(ctx, [[1090, 550], [1425, 550]], "#4A2C1B", 4.5, rand, false, 0.25);

    // 酒馆木门与发光「深夜小酒馆」木牌匾
    const doorPts = [[1520, 470], [1690, 470], [1690, 776], [1520, 776]];
    handWash(ctx, doorPts, ["#54301D", "#3A2012"], ["#70422A"], rand, { step: 18, wobble: 0.4, clouds: 3 });
    handStroke(ctx, doorPts, "#231209", 3.0, rand, true, 0.35);
    handWash(ctx, [[1548, 500], [1662, 500], [1662, 608], [1548, 608]], ["#FFDF9A", "#E3A654"], ["#FFF3CC"], rand, { step: 12, wobble: 0.3, clouds: 2, edgePool: false });
    handStroke(ctx, [[1548, 500], [1662, 500], [1662, 608], [1548, 608]], "#3B2214", 3.2, rand, true, 0.25);

    handWash(ctx, [[1220, 366], [1645, 366], [1645, 424], [1220, 424]], ["#3C2215", "#29160D"], ["#523120"], rand, { step: 16, wobble: 0.4, clouds: 2 });
    handStroke(ctx, [[1220, 366], [1645, 366], [1645, 424], [1220, 424]], "#D6A25E", 3.0, rand, true, 0.3);
    ctx.fillStyle = "#FCE6B8"; ctx.font = "700 30px 'Microsoft YaHei', serif"; ctx.textAlign = "center";
    ctx.fillText("车 站 小 酒 馆", 1432, 405);

    // 檐下两盏暖红大灯笼
    for (const lx of [1060, 1760]) {
      softGlow(ctx, lx, 445, 110, 110, "rgba(255, 165, 88, 0.42)", "rgba(255, 115, 58, 0.12)");
      const lp = [[lx - 26, 412], [lx, 400], [lx + 26, 412], [lx + 30, 448], [lx + 22, 476], [lx, 484], [lx - 22, 476], [lx - 30, 448]];
      handWash(ctx, lp, ["#DB4838", "#B22F24"], ["#F4775A", "#8B1D17"], rand, { step: 10, wobble: 0.4, clouds: 3 });
      handStroke(ctx, lp, "#681B15", 2.2, rand, true, 0.3);
      handStroke(ctx, [[lx, 484], [lx, 522]], "#E8B75E", 3.2, rand, false, 0.25);
    }

    // 柔和积雪石板路地面（y: 755..1080）+ 暖窗倾泻在雪地上的琥珀光毯！
    handWash(ctx, [[0, 755], [W, 755], [W, H], [0, H]], ["#C2D3E6", "#99AEC6"], ["#E6F0FA", "#788FA8"], rand, {
      step: 48, wobble: 0.9, clouds: 9, edgePool: false
    });
    softGlow(ctx, 1360, 845, 440, 125, "rgba(255, 208, 126, 0.46)", "rgba(255, 174, 92, 0.14)");
    softGlow(ctx, 345, 835, 320, 95, "rgba(255, 204, 124, 0.30)");

    // 中央怀旧铸铁路灯（x: 845）
    handStroke(ctx, [[845, 785], [845, 340]], "#2A3240", 9, rand, false, 0.3);
    handStroke(ctx, [[845, 350], [895, 330]], "#2A3240", 5, rand, false, 0.25);
    softGlow(ctx, 895, 345, 130, 130, "rgba(255, 224, 148, 0.56)", "rgba(255, 188, 98, 0.12)");
    ctx.fillStyle = "#FFF7DC"; ctx.beginPath(); ctx.arc(895, 345, 11, 0, Math.PI * 2); ctx.fill();
  }

  function renderStationExterior(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0, panY = opts.panY || 0;
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    ctx.drawImage(getCachedLayer("station_ext_base", W, H, buildStationExteriorBase), 0, 0);

    // 角色：支持老板娘门口迎客(winter_shawl)、2016薛之谦雪夜走向酒馆(真实行走轨迹 walk->stop!)、女旅人(winter_travel)等
    if (C && opts.chars) {
      for (const ch of opts.chars) {
        C.drawCharacter(ctx, ch.id, Object.assign({
          stepped12: true, time: t,
          sceneTint: "rgba(182, 208, 240, 0.14)",
          rimLight: "rgba(255, 214, 136, 0.30)", rimDir: "right",
          contactShadowAlpha: 0.24
        }, ch));
      }
    }

    // 30fps 多层景深飘雪
    const sr = makeRng(201602);
    for (let i = 0; i < 110; i++) {
      const bx = sr() * W, by = sr() * H;
      const depth = 0.5 + sr() * 1.1;
      const sx = ((bx - t * 34 * depth) % W + W) % W;
      const sy = ((by + t * 52 * depth) % H);
      ctx.fillStyle = `rgba(246, 250, 255, ${(0.32 + depth * 0.36).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 1.5 + depth * 2.4, 0, Math.PI * 2); ctx.fill();
    }

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.30, W * 0.5, H * 0.5, W * 0.68);
    vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(12, 18, 30, 0.40)");
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    applyPaperFinish(ctx, 0.34);
  }

  // -------------------------------------------------------------------------
  // 5. World 4: 2016 雪夜绿皮车站台 & 车厢门道 (platform_train)
  // -------------------------------------------------------------------------
  function buildPlatformTrainBase(ctx) {
    const rand = makeRng(20160208);
    const sky = ctx.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, "#142038");
    sky.addColorStop(0.6, "#253B5E");
    sky.addColorStop(1, "#415A7C");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // 站台雨棚钢梁顶结构（y: 0..195）
    handWash(ctx, [[0, 0], [W, 0], [W, 138], [0, 178]], ["#2B3544", "#1C232E"], ["#3D4B5E"], rand, { step: 46, wobble: 0.6, clouds: 5, edgePool: false });
    handStroke(ctx, [[0, 178], [W, 138]], "#151B24", 4.0, rand, false, 0.35);

    // 复古绿底白字悬挂站牌「故乡 ⇄ 远方 · K2016」
    handStroke(ctx, [[820, 150], [820, 224]], "#232B36", 4.0, rand, false, 0.2);
    handStroke(ctx, [[1100, 144], [1100, 224]], "#232B36", 4.0, rand, false, 0.2);
    handWash(ctx, [[760, 218], [1160, 218], [1160, 302], [760, 302]], ["#2D5D4B", "#1F4436"], ["#3F7862"], rand, { step: 20, wobble: 0.4, clouds: 3 });
    handStroke(ctx, [[760, 218], [1160, 218], [1160, 302], [760, 302]], "#EDE4D0", 3.6, rand, true, 0.3);
    ctx.fillStyle = "#FFF8E8"; ctx.textAlign = "center";
    ctx.font = "700 32px 'Microsoft YaHei', sans-serif";
    ctx.fillText("故 乡   ⇄   远 方", 960, 266);
    ctx.fillStyle = "#F0D390"; ctx.font = "600 18px 'Microsoft YaHei', sans-serif";
    ctx.fillText("K2016 次 · 2 号 站 台", 960, 292);

    // 站台暖橙色钠灯（3盏排成透视线）
    for (const [lx, ly] of [[310, 198], [960, 176], [1610, 162]]) {
      softGlow(ctx, lx, ly + 12, 160, 140, "rgba(255, 210, 130, 0.42)", "rgba(255, 176, 86, 0.10)");
      ctx.fillStyle = "#FFF7DC"; ctx.beginPath(); ctx.ellipse(lx, ly + 10, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
    }

    // 积雪石砖站台地面（y: 675..1080）+ 醒目黄色安全线！
    handWash(ctx, [[0, 678], [W, 678], [W, H], [0, H]], ["#8A97A8", "#657282"], ["#B0C0D2", "#4B5664"], rand, {
      step: 48, wobble: 0.8, clouds: 9, edgePool: false
    });
    // 黄色安全线与透视地砖缝
    handWash(ctx, [[0, 720], [W, 720], [W, 738], [0, 738]], ["#DFB34A", "#C49732"], ["#F0CB6B"], rand, { step: 36, wobble: 0.4, clouds: 3, edgePool: false });
    ctx.strokeStyle = "rgba(44, 52, 66, 0.24)"; ctx.lineWidth = 1.6;
    for (let x = -200; x <= W + 200; x += 140) {
      ctx.beginPath(); ctx.moveTo(x, 738); ctx.lineTo((x - 960) * 1.45 + 960, H); ctx.stroke();
    }
    // 站台复古木长椅（右侧 x: 1410..1760）
    handWash(ctx, [[1415, 670], [1765, 670], [1765, 718], [1415, 718]], ["#744A2F", "#563520"], ["#8E5E3E"], rand, { step: 18, wobble: 0.4, clouds: 3 });
    handStroke(ctx, [[1415, 670], [1765, 670], [1765, 718], [1415, 718]], "#2F1B0F", 2.4, rand, true, 0.3);
    handWash(ctx, [[1405, 734], [1775, 734], [1775, 762], [1405, 762]], ["#885838", "#664026"], ["#A06C48"], rand, { step: 18, wobble: 0.4, clouds: 3 });
    handStroke(ctx, [[1405, 734], [1775, 734], [1775, 762], [1405, 762]], "#2F1B0F", 2.4, rand, true, 0.3);
    for (const bx of [1445, 1735]) {
      handStroke(ctx, [[bx, 668], [bx, 825]], "#2C3038", 6.5, rand, false, 0.2);
    }
  }

  function renderPlatformTrain(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0, panY = opts.panY || 0;
    const trainOffset = opts.trainOffset || 0; // 0 = 停靠站台，正/负值 = 列车缓缓离站！
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    ctx.drawImage(getCachedLayer("platform_train_base", W, H, buildPlatformTrainBase), 0, 0);

    // 精细手绘经典墨绿 25B 绿皮列车（含合理人物比例！车体高度 325px，车门与角色 1.7x 比例严丝合缝！）
    const tRand = makeRng(201625);
    const tx0 = -160 + trainOffset;
    const ty0 = 365, th = 328;
    for (let car = 0; car < 3; car++) {
      const cx = tx0 + car * 820;
      const bodyPts = [[cx, ty0], [cx + 802, ty0], [cx + 802, ty0 + th], [cx, ty0 + th]];
      handWash(ctx, bodyPts, ["#2B5241", "#1E3B2E"], ["#3D6E59", "#152B21"], tRand, { step: 36, wobble: 0.65, clouds: 7 });
      handStroke(ctx, bodyPts, "#11221A", 3.0, tRand, true, 0.35);
      // 车顶弧面与薄雪
      handWash(ctx, [[cx + 4, ty0 - 20], [cx + 798, ty0 - 20], [cx + 802, ty0 + 4], [cx, ty0 + 4]],
        ["#DCE7F4", "#B8CBE0"], ["#FFFFFF"], tRand, { step: 28, wobble: 0.5, clouds: 3, edgePool: false });
      // 经典米黄双腰线
      ctx.fillStyle = "#DEC276";
      ctx.fillRect(cx + 4, ty0 + 188, 794, 12);
      ctx.fillRect(cx + 4, ty0 + 210, 794, 5);
      // 列车金属方向牌「上海 — 哈尔滨 · K2016」
      ctx.fillStyle = "#F4ECE0";
      ctx.fillRect(cx + 310, ty0 + 224, 182, 26);
      ctx.fillStyle = "#B8342A"; ctx.font = "700 15px 'Microsoft YaHei', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("K2016  归 乡 专 列", cx + 401, ty0 + 242);

      // 暖亮透光车窗（每节 5 扇，含温柔窗帘与归客暖灯！）
      for (let w = 0; w < 5; w++) {
        const wx = cx + 128 + w * 114;
        const wy = ty0 + 62;
        ctx.fillStyle = "#FFE09A";
        ctx.beginPath(); ctx.roundRect(wx, wy, 88, 96, 8); ctx.fill();
        softGlow(ctx, wx + 44, wy + 48, 68, 56, "rgba(255, 214, 124, 0.24)");
        ctx.strokeStyle = "#193026"; ctx.lineWidth = 3.5;
        ctx.strokeRect(wx, wy, 88, 96);
        // 窗内柔和白色小窗帘边
        ctx.fillStyle = "rgba(255, 250, 240, 0.72)";
        ctx.fillRect(wx + 3, wy + 3, 14, 90);
        ctx.fillRect(wx + 71, wy + 3, 14, 90);
      }

      // 车厢登车门（左侧 cx + 22..104，比例完全匹配 2.5 头身角色进出！）
      const doorX = cx + 24, doorY = ty0 + 48;
      ctx.fillStyle = "#1D382C";
      ctx.fillRect(doorX, doorY, 80, 274);
      ctx.strokeStyle = "#DEC276"; ctx.lineWidth = 2.6;
      ctx.strokeRect(doorX, doorY, 80, 274);
      ctx.fillStyle = "#FFDF9B";
      ctx.fillRect(doorX + 16, doorY + 20, 48, 86);
      // 金属扶手
      ctx.strokeStyle = "#D8D2C6"; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(doorX - 6, doorY + 125); ctx.lineTo(doorX - 6, doorY + 245); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(doorX + 86, doorY + 125); ctx.lineTo(doorX + 86, doorY + 245); ctx.stroke();
    }

    // 30fps 缓缓升腾的车厢底部暖白蒸汽
    for (let i = 0; i < 14; i++) {
      const px = ((i * 155 + t * 22) % (W + 160)) - 80;
      const py = 682 + Math.sin(t * 1.4 + i) * 10;
      softGlow(ctx, px, py, 85 + (i % 3) * 24, 34, "rgba(232, 240, 250, 0.22)");
    }

    // 角色层（站在实体站台上，脚踩实地面 y: 830..885，支持双排纵深错落站位！）
    if (C && opts.chars) {
      for (const ch of opts.chars) {
        C.drawCharacter(ctx, ch.id, Object.assign({
          stepped12: true, time: t,
          sceneTint: "rgba(184, 210, 240, 0.14)",
          rimLight: "rgba(255, 216, 138, 0.30)", rimDir: "left",
          contactShadowAlpha: 0.28
        }, ch));
      }
    }

    // 飘雪
    const sr = makeRng(201626);
    for (let i = 0; i < 95; i++) {
      const bx = sr() * W, by = sr() * H;
      const sp = 0.6 + sr() * 1.0;
      const sx = ((bx - t * 28 * sp) % W + W) % W;
      const sy = ((by + t * 48 * sp) % H);
      ctx.fillStyle = `rgba(244, 249, 255, ${(0.30 + sp * 0.34).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 1.5 + sp * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    applyPaperFinish(ctx, 0.34);
  }

  // -------------------------------------------------------------------------
  // 6. World 5: 2016 盛夏傍晚天台矮墙 (rooftop_sunset) — 致敬参考图#3「一定会的」
  // -------------------------------------------------------------------------
  function buildRooftopSunsetBase(ctx) {
    const rand = makeRng(20160728);

    // 绝美水彩盛夏落日霞光天空（暮蓝 -> 藕粉 -> 杏橘 -> 暖金地平线，零紫渐变！）
    const sky = ctx.createLinearGradient(0, 0, 0, 740);
    sky.addColorStop(0, "#3A547A");
    sky.addColorStop(0.32, "#8F6570");
    sky.addColorStop(0.65, "#E08E62");
    sky.addColorStop(0.92, "#F9CC84");
    sky.addColorStop(1, "#FFF0C2");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 温暖落日圆轮与柔和漫天霞晕
    softGlow(ctx, 960, 565, 520, 290, "rgba(255, 242, 196, 0.72)", "rgba(255, 194, 122, 0.26)");
    ctx.fillStyle = "#FFF7DC";
    ctx.beginPath(); ctx.arc(960, 540, 78, 0, Math.PI * 2); ctx.fill();

    // 水彩晕染蓬松晚霞云团
    for (const [cx, cy, rx, ry, col] of [
      [340, 220, 210, 54, ["#F4B28C", "#E28B72"]],
      [1520, 195, 240, 58, ["#F6BC92", "#E49074"]],
      [640, 325, 175, 40, ["#FAD2A2", "#EBA076"]],
      [1310, 340, 190, 44, ["#FBD6A6", "#ECA47A"]]
    ]) {
      const pts = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const k = 0.82 + 0.24 * Math.sin(i * 2.5);
        pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
      }
      handWash(ctx, pts, col, ["#FFF0D4", "#C87066"], rand, { step: 24, wobble: 0.9, alpha: 0.68, clouds: 5, edgePool: false });
    }

    // 远景城市温柔屋顶天际线与初亮的万家暖灯
    const bld = [
      [0, 575, 190], [175, 530, 145], [305, 560, 185], [475, 515, 130], [595, 555, 160],
      [1185, 548, 170], [1345, 508, 155], [1488, 542, 165], [1645, 495, 140], [1775, 535, 160]
    ];
    for (const [bx, by, bw] of bld) {
      handWash(ctx, [[bx, by], [bx + bw, by], [bx + bw, 760], [bx, 760]], ["#6B4854", "#4D323E"], ["#875D68", "#3B242E"], rand, {
        step: 26, wobble: 0.6, clouds: 3, edgePool: false
      });
      for (let wy = by + 26; wy < 700; wy += 28) {
        for (let wx = bx + 18; wx < bx + bw - 22; wx += 26) {
          if (rand() > 0.56) {
            ctx.fillStyle = "rgba(255, 232, 164, 0.72)";
            ctx.fillRect(wx, wy, 12, 16);
          }
        }
      }
    }

    // 近景天台厚实老水泥矮墙与红砖墙顶（赵英俊与薛之谦并肩实体坐在这里！）
    const wallPts = [[0, 708], [W, 692], [W, H], [0, H]];
    handWash(ctx, wallPts, ["#A89385", "#867367"], ["#C2AFA0", "#6B5A50"], rand, { step: 42, wobble: 0.85, clouds: 9 });
    // 矮墙顶沿石板（清晰立体坐面 y: 678..720）
    const ledge = [[0, 678], [W, 664], [W, 718], [0, 732]];
    handWash(ctx, ledge, ["#D6C4B2", "#B8A592"], ["#EFE2D2", "#9A8775"], rand, { step: 34, wobble: 0.6, clouds: 6 });
    handStroke(ctx, ledge, "#5C4C42", 3.0, rand, true, 0.4);

    // 天台生活小彩蛋：老式双卡便携收音机（左）+ 两瓶冰镇汽水 + 陶盆小绿植（右）！
    const radPts = [[248, 616], [392, 614], [396, 682], [244, 684]];
    handWash(ctx, radPts, ["#4D596B", "#374150"], ["#68778E"], rand, { step: 14, wobble: 0.35, clouds: 2 });
    handStroke(ctx, radPts, "#232A34", 2.2, rand, true, 0.3);
    ctx.fillStyle = "#2A313D";
    ctx.beginPath(); ctx.arc(282, 650, 20, 0, Math.PI * 2); ctx.arc(358, 650, 20, 0, Math.PI * 2); ctx.fill();
    handStroke(ctx, [[376, 614], [430, 526]], "#96A2B2", 2.4, rand, false, 0.2);

    // 两瓶冰镇汽水瓶（矮墙右侧）
    for (const [sx, col] of [[1485, "#6FA67A"], [1528, "#E08E4F"]]) {
      const sp = [[sx - 8, 614], [sx + 8, 614], [sx + 13, 640], [sx + 13, 676], [sx - 13, 676], [sx - 13, 640]];
      handWash(ctx, sp, [col, col], ["#FFFFFF"], rand, { step: 8, wobble: 0.3, clouds: 1, edgePool: false });
      handStroke(ctx, sp, "#3B322C", 1.8, rand, true, 0.25);
    }
    // 陶盆小绿植
    handWash(ctx, [[1615, 622], [1695, 622], [1682, 678], [1628, 678]], ["#C26B4A", "#9E5135"], ["#DA8462"], rand, { step: 10, wobble: 0.4, clouds: 2 });
    handStroke(ctx, [[1615, 622], [1695, 622], [1682, 678], [1628, 678]], "#5A2C1B", 2.2, rand, true, 0.3);
    for (const ang of [-0.6, -0.25, 0.1, 0.45, 0.75]) {
      ctx.save(); ctx.translate(1655, 622); ctx.rotate(ang);
      handWash(ctx, [[-8, 0], [0, -56], [8, 0]], ["#5B8A56", "#3E6B3A"], ["#80B27A"], rand, { step: 10, wobble: 0.35, clouds: 1, edgePool: false });
      ctx.restore();
    }
  }

  function renderRooftopSunset(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0, panY = opts.panY || 0;
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    ctx.drawImage(getCachedLayer("rooftop_sunset_base", W, H, buildRooftopSunsetBase), 0, 0);

    // 缓缓滑翔过晚霞的一架白色纸飞机彩蛋（承载青春梦想！）
    const pfx = 180 + (t * 68) % 1620;
    const pfy = 260 + Math.sin(t * 1.4) * 28 - (pfx - 180) * 0.04;
    ctx.save();
    ctx.translate(pfx, pfy); ctx.rotate(-0.14 + Math.cos(t * 1.4) * 0.08);
    ctx.fillStyle = "#FFF8EC"; ctx.strokeStyle = "#8C7868"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-24, 6); ctx.lineTo(26, -2); ctx.lineTo(-14, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    // 2016 赵英俊（深咖短T + 怀抱天蓝吉他）与 2016 薛之谦（盛夏白T + 摘镜少年）并肩坐在矮墙上！
    if (C) {
      const zhaoExpr = opts.zhaoExpr || "happy_open";
      const xueExpr = opts.xueExpr || "calm";
      C.drawCharacter(ctx, "zhao", {
        x: 825, y: 760, scale: 1.86,
        outfit: "summer_tee", facing: "front",
        pose: "rooftop_sit", prop: "guitar_play", expr: zhaoExpr,
        noShadow: true, stepped12: true, time: t,
        sceneTint: "rgba(255, 194, 132, 0.16)",
        rimLight: "rgba(255, 224, 152, 0.42)",
        seedOffset: 703
      });
      C.drawCharacter(ctx, "xue", {
        x: 1110, y: 752, scale: 1.86,
        outfit: "summer_2016", facing: "front",
        pose: "rooftop_sit", expr: xueExpr,
        noShadow: true, stepped12: true, time: t,
        sceneTint: "rgba(255, 194, 132, 0.16)",
        rimLight: "rgba(255, 224, 152, 0.42)",
        seedOffset: 704
      });
    }

    // 飘扬在金色暮风中的细碎光尘与微音符粒子
    const pr = makeRng(201688);
    for (let i = 0; i < 36; i++) {
      const px = ((pr() * W + t * (22 + pr() * 18)) % W);
      const py = 160 + pr() * 540 + Math.sin(t * 1.6 + i) * 18;
      ctx.fillStyle = `rgba(255, 242, 194, ${(0.28 + 0.40 * Math.abs(Math.sin(t * 1.8 + i))).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px, py, 2.0 + pr() * 2.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
    applyPaperFinish(ctx, 0.34);
  }

  // -------------------------------------------------------------------------
  // 7. World 6: 2016 寒冬深夜出租屋写歌书桌 (rental_room) — 真·双层物理落纸书写！
  // -------------------------------------------------------------------------
  function buildRentalRoomBase(ctx) {
    const rand = makeRng(20161108);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#241B19");
    bg.addColorStop(0.55, "#3A2B26");
    bg.addColorStop(1, "#211714");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // 柔和暖灰米老墙面
    handWash(ctx, [[0, 0], [W, 0], [W, 740], [0, 740]], ["#4C3C35", "#382B26"], ["#645047", "#2B201C"], rand, {
      step: 48, wobble: 0.9, clouds: 8, edgePool: false
    });

    // 左侧雪夜小窗（冷蓝夜空与遥远万家小窗灯）
    handWash(ctx, [[120, 128], [560, 128], [560, 560], [120, 560]], ["#1B2A46", "#2E456B"], ["#405D8C"], rand, { step: 28, wobble: 0.5, clouds: 4, edgePool: false });
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = "rgba(255, 224, 150, 0.72)";
      ctx.fillRect(145 + rand() * 390, 390 + rand() * 145, 8, 10);
    }
    handStroke(ctx, [[120, 128], [560, 128], [560, 560], [120, 560]], "#34241E", 12, rand, true, 0.4);
    handStroke(ctx, [[340, 128], [340, 560]], "#34241E", 8, rand, false, 0.25);
    handStroke(ctx, [[120, 344], [560, 344]], "#34241E", 8, rand, false, 0.25);

    // 墙面彩蛋灵感墙：贴满手写歌词草稿纸 + 和弦图 + 复古磁带 + 薛赵合照拍立得 + 小红花贴纸！
    const notes = [
      [710, 155, 165, 215, -0.04, "#FAF0DC"],
      [915, 145, 180, 225, 0.03, "#F7E7C8"],
      [1135, 175, 155, 195, -0.02, "#FFF5E2"],
      [1345, 155, 170, 210, 0.04, "#F5E4C6"]
    ];
    for (const [nx, ny, nw, nh, rot, col] of notes) {
      ctx.save();
      ctx.translate(nx + nw / 2, ny + nh / 2); ctx.rotate(rot);
      handWash(ctx, [[-nw / 2, -nh / 2], [nw / 2, -nh / 2], [nw / 2, nh / 2], [-nw / 2, nh / 2]], [col, "#E6D5B8"], ["#FFFFFF"], rand, { step: 16, wobble: 0.4, clouds: 2 });
      handStroke(ctx, [[-nw / 2, -nh / 2], [nw / 2, -nh / 2], [nw / 2, nh / 2], [-nw / 2, nh / 2]], "#7D6650", 1.8, rand, true, 0.25);
      // 胶带条
      ctx.fillStyle = "rgba(218, 178, 118, 0.72)";
      ctx.fillRect(-26, -nh / 2 - 8, 52, 16);
      // 手写乐谱线
      ctx.strokeStyle = "rgba(86, 68, 54, 0.45)"; ctx.lineWidth = 1.4;
      for (let ly = -nh / 2 + 34; ly < nh / 2 - 20; ly += 22) {
        ctx.beginPath(); ctx.moveTo(-nw / 2 + 18, ly); ctx.lineTo(nw / 2 - 24, ly); ctx.stroke();
      }
      ctx.restore();
    }
    // 墙上「方的言」乐谱标题与小红花贴纸
    ctx.fillStyle = "#5B4230"; ctx.font = "700 22px 'KaiTi', serif"; ctx.textAlign = "center";
    ctx.fillText("《方的言》词稿", 1005, 200);
    ctx.save(); ctx.translate(1265, 205);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.fillStyle = "#DE4842"; ctx.beginPath(); ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 7.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#F7C95B"; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 出租屋灵感墙上贴着的珍贵回忆拍立得（录音棚合影、赵英俊黑白弹吉他、天台参考图！）
    const P = global.MVPhotosV4;
    if (P && P.drawEmbeddedPhoto) {
      P.drawEmbeddedPhoto(ctx, "zhao_bw_guitar", 1545, 165, 152, 112, { rot: 0.05, style: "polaroid", focusY: 0.20 });
      P.drawEmbeddedPhoto(ctx, "studio_selfie", 1565, 330, 118, 136, { rot: -0.06, style: "polaroid", focusY: 0.22 });
      P.drawEmbeddedPhoto(ctx, "q_rooftop", 585, 175, 102, 102, { rot: -0.05, style: "polaroid", focusY: 0.30 });
    }

    // 实木书桌右角静静倚靠的天蓝电吉他（底座稳稳立于桌面高度并带柔和落影，绝不悬空！）
    const C = global.MVCharactersV4;
    if (C && C.drawWatercolorGuitar) {
      softGlow(ctx, 1605, 686, 56, 18, "rgba(28, 16, 10, 0.45)");
      ctx.save();
      ctx.translate(1618, 636);
      C.drawWatercolorGuitar(ctx, rand, -1.26, 1.58);
      ctx.restore();
    }
  }

  function buildRentalDeskLayer(ctx) {
    const rand = makeRng(20161109);
    // 实木书桌前景桌面（遮挡角色下身，手与笔尖画在桌纸之上，真·双层桌写！）
    const desk = [[180, 688], [1740, 688], [1880, 1080], [40, 1080]];
    handWash(ctx, desk, ["#8A5A3A", "#684128"], ["#A8744E", "#4A2D1A"], rand, { step: 36, wobble: 0.7, clouds: 8 });
    handStroke(ctx, desk, "#341F12", 3.2, rand, true, 0.4);
    softGlow(ctx, 960, 795, 420, 145, "rgba(255, 224, 152, 0.36)", "rgba(255, 186, 100, 0.12)");

    // 桌上摊开的巨幅《方的言》皮面方言词本（正中央 x: 760..1180, y: 716..882）
    const book = [[758, 720], [1182, 720], [1215, 886], [725, 886]];
    handWash(ctx, book, ["#7A4A2E", "#5A341E"], ["#966140"], rand, { step: 22, wobble: 0.45, clouds: 3 });
    handStroke(ctx, book, "#3A2011", 2.6, rand, true, 0.3);
    const pages = [[774, 726], [1166, 726], [1196, 874], [744, 874]];
    handWash(ctx, pages, ["#FDF4E2", "#EDE0C6"], ["#FFFFFF", "#D8C5A4"], rand, { step: 20, wobble: 0.4, clouds: 4 });
    handStroke(ctx, pages, "#7C644C", 2.0, rand, true, 0.3);
    handStroke(ctx, [[970, 726], [970, 874]], "#8C7258", 2.0, rand, false, 0.2);

    // 左侧复古绿色老式台灯（倾泻温暖黄光！）
    handWash(ctx, [[340, 795], [450, 795], [462, 825], [328, 825]], ["#9E7540", "#765428"], ["#C2965C"], rand, { step: 14, wobble: 0.3, clouds: 2 });
    handStroke(ctx, [[395, 798], [395, 585], [492, 540]], "#9E7540", 7.5, rand, false, 0.25);
    handWash(ctx, [[432, 540], [552, 540], [578, 592], [406, 592]], ["#386C52", "#264D39"], ["#4F8C6D"], rand, { step: 14, wobble: 0.4, clouds: 3 });
    handStroke(ctx, [[432, 540], [552, 540], [578, 592], [406, 592]], "#1C382A", 2.4, rand, true, 0.3);

    // 右侧马克杯与老磁带「方的言 DEMO」
    const mug = [[1332, 742], [1402, 742], [1394, 822], [1340, 822]];
    handWash(ctx, mug, ["#F4EAD8", "#DCD0BC"], ["#FFFFFF"], rand, { step: 10, wobble: 0.3, clouds: 2 });
    handStroke(ctx, mug, "#6E5A48", 2.2, rand, true, 0.25);
    ctx.strokeStyle = "#6E5A48"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(1400, 782, 16, -1.2, 1.2); ctx.stroke();

    const cas = [[1458, 792], [1585, 784], [1596, 858], [1468, 866]];
    handWash(ctx, cas, ["#3D434E", "#282C34"], ["#545C6B"], rand, { step: 12, wobble: 0.3, clouds: 2 });
    handStroke(ctx, cas, "#181B20", 2.0, rand, true, 0.25);
    ctx.fillStyle = "#F4E2C0"; ctx.fillRect(1480, 798, 92, 22);
    ctx.fillStyle = "#4A3A2E"; ctx.font = "700 12px 'Microsoft YaHei', sans-serif"; ctx.textAlign = "center";
    ctx.fillText("方的言 DEMO", 1526, 814);
  }

  function renderRentalRoom(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0, panY = opts.panY || 0;
    const writeProg = opts.writeProg != null ? clamp01(opts.writeProg) : 0.65;
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    ctx.drawImage(getCachedLayer("rental_room_base", W, H, buildRentalRoomBase), 0, 0);

    // 双层桌写第 1 层：薛之谦身体与头部（自然端坐于书桌后，胸肩高出桌面避免直角支架臂！）
    const xueX = 960, xueY = 812, xueScale = 1.88;
    const xueOutfit = opts.xueOutfit || "winter_2016";
    if (C) {
      C.drawCharacter(ctx, "xue", {
        x: xueX, y: xueY, scale: xueScale,
        outfit: xueOutfit, facing: "front",
        pose: "desk_write", expr: opts.expr || "calm",
        hideLegs: true, omitForegroundArms: true, noShadow: true,
        stepped12: true, time: t,
        sceneTint: "rgba(255, 212, 148, 0.14)",
        rimLight: "rgba(255, 224, 152, 0.34)", rimDir: "left",
        seedOffset: 606
      });
    }

    // 双层桌写第 2 层：实木书桌 + 摊开的《方的言》纸本 + 实时手写笔迹！
    ctx.drawImage(getCachedLayer("rental_desk", W, H, buildRentalDeskLayer), 0, 0);

    // 随 writeProg 动态写出的真实墨迹线条（与钢笔尖精准物理同步！）
    const totalLines = 4;
    const curPos = writeProg * totalLines;
    const activeLine = Math.min(totalLines - 1, Math.floor(curPos));
    const lineFrac = clamp01(curPos - activeLine);
    ctx.save();
    ctx.strokeStyle = "#3E3228"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    for (let l = 0; l <= activeLine; l++) {
      const ly = 740 + l * 17;
      const frac = l < activeLine ? 1 : lineFrac;
      const lx0 = 988, lx1 = lx0 + frac * 100;
      ctx.beginPath();
      ctx.moveTo(lx0, ly);
      for (let x = lx0; x <= lx1; x += 8) {
        ctx.lineTo(x, ly + Math.sin(x * 0.35 + l * 2.1) * 2.2);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 实时笔尖世界坐标（物理紧贴纸面且严格落在自然斜下 2-Bone 臂长内！）
    const penTipX = 988 + lineFrac * 100;
    const penTipY = 740 + activeLine * 17;

    // 双层桌写第 3 层：前景手臂 + 钢笔（上臂自然斜下、肘部柔落桌沿、前臂微斜执笔落纸！）
    if (C) {
      C.drawCharacter(ctx, "xue", {
        x: xueX, y: xueY, scale: xueScale,
        outfit: xueOutfit, facing: "front",
        pose: "desk_write", prop: "pen",
        onlyForegroundArms: true,
        handTargetL: { x: 882, y: 742 },
        handTargetR: { x: penTipX + 5, y: penTipY - 21 },
        poleL: { x: -48, y: -48 }, poleR: { x: 50, y: -48 },
        handModeL: "relax", handModeR: "grip_pen",
        stepped12: true, time: t, seedOffset: 606
      });
    }

    // 马克杯袅袅热气 + 台灯暖金体积光晕
    for (let k = 0; k < 3; k++) {
      const age = (t * 0.45 + k * 0.33) % 1;
      const al = Math.sin(age * Math.PI) * 0.28;
      ctx.strokeStyle = `rgba(255, 248, 236, ${al.toFixed(3)})`;
      ctx.lineWidth = 4 + age * 4; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(1366 + (k - 1) * 10, 735 - age * 18);
      ctx.quadraticCurveTo(1366 + Math.sin(t * 2 + k) * 14, 705 - age * 55, 1366 - Math.sin(t * 2 + k) * 10, 655 - age * 82);
      ctx.stroke();
    }
    softGlow(ctx, 492, 610, 320, 260, "rgba(255, 224, 146, 0.26)", "rgba(255, 186, 98, 0.08)");

    ctx.restore();
    applyPaperFinish(ctx, 0.34);
  }

  // -------------------------------------------------------------------------
  // 8. 转场引擎（① 冷压纸纹水彩晕染 ② 暖金电影光斑漏光溶出 ③ 柔气雾叠化）
  // -------------------------------------------------------------------------
  let TRANS_BUF_B = null;
  function getTransBufB() {
    if (!TRANS_BUF_B) {
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      TRANS_BUF_B = { canvas: c, ctx: c.getContext("2d") };
    }
    return TRANS_BUF_B;
  }

  function renderBokehDissolve(ctx, drawA, drawB, p) {
    p = clamp01(p);
    if (p <= 0.001) { drawA(ctx); return; }
    if (p >= 0.999) { drawB(ctx); return; }
    const ep = easeInOutSine(p);
    const { canvas: cB, ctx: ctxB } = getTransBufB();
    drawA(ctx);
    ctxB.clearRect(0, 0, W, H);
    drawB(ctxB);
    ctx.save();
    ctx.globalAlpha = ep;
    ctx.drawImage(cB, 0, 0);
    ctx.restore();

    // 电影级暖金焦外光斑漏光呼吸（在 p=0.5 达到柔美峰值！）
    const peak = Math.sin(p * Math.PI);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const leak = ctx.createLinearGradient(0, 0, W, H);
    leak.addColorStop(0, `rgba(255, 214, 136, ${(0.22 * peak).toFixed(3)})`);
    leak.addColorStop(0.5, `rgba(255, 238, 184, ${(0.34 * peak).toFixed(3)})`);
    leak.addColorStop(1, `rgba(242, 162, 92, ${(0.18 * peak).toFixed(3)})`);
    ctx.fillStyle = leak;
    ctx.fillRect(0, 0, W, H);
    const br = makeRng(202577);
    for (let i = 0; i < 16; i++) {
      const bx = br() * W + (p - 0.5) * 140;
      const by = br() * H - (p - 0.5) * 60;
      const rad = 52 + br() * 98;
      softGlow(ctx, bx, by, rad, rad, `rgba(255, 236, 178, ${(0.30 * peak).toFixed(3)})`, "rgba(255, 192, 102, 0.06)");
    }
    ctx.restore();
  }

  function renderSoftCrossfade(ctx, drawA, drawB, p) {
    p = clamp01(p);
    if (p <= 0.001) { drawA(ctx); return; }
    if (p >= 0.999) { drawB(ctx); return; }
    const { canvas: cB, ctx: ctxB } = getTransBufB();
    drawA(ctx);
    ctxB.clearRect(0, 0, W, H);
    drawB(ctxB);
    ctx.save();
    ctx.globalAlpha = easeInOutSine(p);
    ctx.drawImage(cB, 0, 0);
    ctx.restore();
  }

  let BLEED_CACHE = null;
  function getBleedSystem() {
    if (BLEED_CACHE) return BLEED_CACHE;
    const mw = 240, mh = 135;
    const grid = new Float32Array(mw * mh);

    // 确定性平滑多倍频值噪声（模拟真实冷压棉浆水彩纸纤维吸湿凹凸！）
    function hash2(ix, iy) {
      let n = (ix * 374761393 + iy * 668265263) ^ 0x5bf03635;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    }
    function vnoise(x, y) {
      const ix = Math.floor(x), iy = Math.floor(y);
      const fx = x - ix, fy = y - iy;
      const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      const a = hash2(ix, iy), b = hash2(ix + 1, iy);
      const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
      return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
    }

    let gMin = 1e9, gMax = -1e9;
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        // 从酒馆暖吊灯中心 (0.51, 0.44) 向四周毛细扩散 + 4层有机冷压纸纹湍流！
        const dx = (x / mw - 0.51) * 1.45;
        const dy = (y / mh - 0.44) * 1.15;
        const radial = Math.min(1.0, Math.hypot(dx, dy) * 0.92);
        const fbm = vnoise(x * 0.055, y * 0.055) * 0.50
                  + vnoise(x * 0.13 + 17, y * 0.13 + 9) * 0.28
                  + vnoise(x * 0.28 + 41, y * 0.28 + 23) * 0.15
                  + vnoise(x * 0.62 + 73, y * 0.62 + 51) * 0.07;
        const v = radial * 0.58 + fbm * 0.60;
        grid[y * mw + x] = v;
        if (v < gMin) gMin = v;
        if (v > gMax) gMax = v;
      }
    }
    const gSpan = Math.max(1e-5, gMax - gMin);
    for (let i = 0; i < mw * mh; i++) {
      grid[i] = (grid[i] - gMin) / gSpan;
    }

    const maskC = document.createElement("canvas");
    maskC.width = mw; maskC.height = mh;
    const maskCtx = maskC.getContext("2d");
    const maskImg = maskCtx.createImageData(mw, mh);

    const rimC = document.createElement("canvas");
    rimC.width = mw; rimC.height = mh;
    const rimCtx = rimC.getContext("2d");
    const rimImg = rimCtx.createImageData(mw, mh);

    const bufB = document.createElement("canvas");
    bufB.width = W; bufB.height = H;
    const ctxB = bufB.getContext("2d");

    BLEED_CACHE = { mw, mh, grid, maskC, maskCtx, maskImg, rimC, rimCtx, rimImg, bufB, ctxB };
    return BLEED_CACHE;
  }

  /**
   * 真实水彩毛细晕染转场：
   *  drawA(ctx) 画出前镜，drawB(ctx) 画出后镜，p ∈ [0, 1] 控制水彩颜料沿冷压纸纹晕开！
   */
  function renderWatercolorBleed(ctx, drawA, drawB, p) {
    p = clamp01(p);
    if (p <= 0.001) { drawA(ctx); return; }
    if (p >= 0.999) { drawB(ctx); return; }

    const B = getBleedSystem();
    const { mw, mh, grid, maskC, maskCtx, maskImg, rimC, rimCtx, rimImg, bufB, ctxB } = B;

    // 1. 先绘制前镜 A 到主画布
    drawA(ctx);

    // 2. 绘制后镜 B 到离屏缓冲
    ctxB.clearRect(0, 0, W, H);
    drawB(ctxB);

    // 3. 按当前进度 p 计算真实水彩湿画毛细扩散遮罩 + 湿画金边水渍环！
    const ep = easeInOutSine(p);
    const thresh = lerp(-0.18, 1.18, ep);
    const feather = 0.14;
    const md = maskImg.data;
    const rd = rimImg.data;

    for (let i = 0; i < mw * mh; i++) {
      const h = grid[i];
      const a = 1 - smoothstep(thresh - feather, thresh + feather, h);
      const o = i * 4;
      md[o] = 255; md[o + 1] = 255; md[o + 2] = 255; md[o + 3] = Math.round(a * 255);

      // 湿画水彩扩散前锋的暖琥珀金水痕边（0 < a < 1 处达到峰值！）
      const rim = Math.sin(a * Math.PI);
      const rimIntensity = Math.pow(rim, 1.45) * 0.78 * Math.sin(p * Math.PI);
      rd[o] = 255; rd[o + 1] = 212; rd[o + 2] = 132; rd[o + 3] = Math.round(rimIntensity * 255);
    }
    maskCtx.putImageData(maskImg, 0, 0);
    rimCtx.putImageData(rimImg, 0, 0);

    // 4. 用 destination-in 将有机水彩纸纹遮罩施加到 B，并平滑叠合到主画布
    ctxB.save();
    ctxB.globalCompositeOperation = "destination-in";
    ctxB.imageSmoothingEnabled = true;
    ctxB.drawImage(maskC, 0, 0, W, H);
    ctxB.restore();

    ctx.drawImage(bufB, 0, 0);

    // 5. 叠加上湿画金边水渍晕环（screen 柔和呼吸发光！）
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(rimC, 0, 0, W, H);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 5. 置顶固定手绘风格底部字幕（严格位于底部 120px 安全区，不随镜头运动！）
  // -------------------------------------------------------------------------
  function drawSubtitleV4(ctx, text, alpha) {
    if (!text || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    const cy = 1020;
    ctx.font = "600 44px 'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tw = ctx.measureText(text).width;

    // 柔和半透明暖墨羽化托底（彻底告别生硬黑框！）
    const bgGrad = ctx.createLinearGradient(960 - tw * 0.65 - 64, 0, 960 + tw * 0.65 + 64, 0);
    bgGrad.addColorStop(0, "rgba(24, 14, 10, 0)");
    bgGrad.addColorStop(0.18, "rgba(24, 14, 10, 0.56)");
    bgGrad.addColorStop(0.82, "rgba(24, 14, 10, 0.56)");
    bgGrad.addColorStop(1, "rgba(24, 14, 10, 0)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(960 - tw * 0.65 - 64, cy - 32, tw * 1.30 + 128, 64);

    // 两侧手绘暖金小菱星点缀（不用易缺字生僻符号！）
    const drawDiamond = (dx, dy) => {
      ctx.fillStyle = "#F3CA7A";
      ctx.beginPath();
      ctx.moveTo(dx, dy - 6); ctx.lineTo(dx + 6, dy); ctx.lineTo(dx, dy + 6); ctx.lineTo(dx - 6, dy); ctx.closePath();
      ctx.fill();
    };
    drawDiamond(960 - tw * 0.5 - 28, cy);
    drawDiamond(960 + tw * 0.5 + 28, cy);

    // 清晰暖象牙白主字幕 + 轻柔深棕描边
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(32, 18, 12, 0.85)";
    ctx.strokeText(text, 960, cy);
    ctx.fillStyle = "#FFF8EB";
    ctx.fillText(text, 960, cy);
    ctx.restore();
  }

  const MVScenesV4 = {
    W, H,
    // Worlds 1-6
    renderTavernInterior,
    renderGalaStage,
    renderStationExterior,
    renderPlatformTrain,
    renderRooftopSunset,
    renderRentalRoom,
    // Transitions & Subtitles
    renderWatercolorBleed,
    renderBokehDissolve,
    renderSoftCrossfade,
    drawSubtitleV4,
    // Shared Watercolor Primitives (reused by scenes_v4_ext.js)
    makeRng,
    handWash,
    handStroke,
    tracePoly,
    applyPaperFinish,
    softGlow,
    getCachedLayer,
    lerp, clamp01, smoothstep, easeOutCubic, easeInOutSine, easeOutBack
  };

  if (typeof module !== "undefined" && module.exports) module.exports = MVScenesV4;
  global.MVScenesV4 = MVScenesV4;
})(typeof window !== "undefined" ? window : globalThis);
