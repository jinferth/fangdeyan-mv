/**
 * 《方的言 (Live)》MV 扩展微缩水彩世界引擎 v4.5 (Worlds 7–12)
 * 与 scenes_v4.js 共享同一冷压水彩笔刷、缓存与光色体系：
 *  - World 7:  backstage_desk       (2025 春晚后台化妆间 & 采访桌「这里有个洞！」+ 紫绒开吉他盒「是时候了」)
 *  - World 8:  rehearsal_studio     (2025 暖木排练厅 · 薛藏蓝西装彩排装 + 赵复古黑牛仔梦境并肩)
 *  - World 9:  city_rain_commute    (异乡夜雨街道与暖灯站台 · 女旅人卡其风衣雨中思乡)
 *  - World 10: hsr_station_cabin    (2025 高铁玻璃穹顶站 & 温暖复兴号车厢 · 时代归乡对比)
 *  - World 11: lantern_newyear      (2025 除夕灯火团圆老街 · 红灯笼与暖金水彩烟花)
 *  - World 12: macro_tokens_finale  (微距信物特写 / 跨时空IK云端击掌 / 03:13.20 诗意落版)
 */
(function (global) {
  "use strict";

  const S = global.MVScenesV4;
  const W = S.W, H = S.H;
  const { makeRng, handWash, handStroke, tracePoly, softGlow, getCachedLayer, applyPaperFinish,
          lerp, clamp01, smoothstep, easeOutCubic, easeInOutSine, easeOutBack } = S;

  // -------------------------------------------------------------------------
  // World 7: 2025 春晚后台化妆间 & 采访桌「这里有个洞！」(backstage_desk)
  // -------------------------------------------------------------------------
  function buildBackstageBase(ctx) {
    const rand = makeRng(20250120);
    // 温暖杏米木饰面后台化妆间
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#4B3328");
    bg.addColorStop(0.55, "#684839");
    bg.addColorStop(1, "#3A251C");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // 柔和竖木护墙条纹
    for (let x = 0; x < W; x += 110) {
      handWash(ctx, [[x, 0], [x + 106, 0], [x + 106, 760], [x, 760]], ["#6B4B3B", "#563A2D"], ["#825D4A", "#412A20"], rand, {
        step: 38, wobble: 0.8, alpha: 0.65, clouds: 3, edgePool: false
      });
    }

    // 左侧：好莱坞暖钨灯泡大化妆镜（x: 110..565, y: 120..565）
    const mirFrame = [[112, 118], [568, 118], [568, 562], [112, 562]];
    handWash(ctx, mirFrame, ["#8C5E3E", "#6B452C"], ["#AB7652"], rand, { step: 24, wobble: 0.5, clouds: 4 });
    handStroke(ctx, mirFrame, "#3B2416", 3.2, rand, true, 0.35);
    handWash(ctx, [[154, 158], [526, 158], [526, 522], [154, 522]], ["#DCE5EE", "#B8C7D6"], ["#FFFFFF", "#9EB0C2"], rand, {
      step: 22, wobble: 0.4, clouds: 4, edgePool: false
    });
    // 镜面柔和斜反光
    ctx.fillStyle = "rgba(255, 252, 240, 0.32)";
    ctx.beginPath(); ctx.moveTo(190, 158); ctx.lineTo(285, 158); ctx.lineTo(154, 380); ctx.lineTo(154, 290); ctx.closePath(); ctx.fill();
    // 镜框 12 颗暖黄灯泡
    for (let i = 0; i < 4; i++) {
      const lx = 175 + i * 110;
      for (const ly of [138, 542]) {
        softGlow(ctx, lx, ly, 36, 36, "rgba(255, 232, 168, 0.72)", "rgba(255, 188, 96, 0.14)");
        ctx.fillStyle = "#FFFBE6"; ctx.beginPath(); ctx.arc(lx, ly, 8.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const ly of [245, 340, 435]) {
      for (const lx of [133, 547]) {
        softGlow(ctx, lx, ly, 32, 32, "rgba(255, 232, 168, 0.65)");
        ctx.fillStyle = "#FFFBE6"; ctx.beginPath(); ctx.arc(lx, ly, 8, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 中央上方：2025 春晚后台倒计时牌 & 暖红中国结彩蛋（x: 785..1135, y: 125..248）
    const clkPts = [[788, 128], [1132, 128], [1132, 246], [788, 246]];
    handWash(ctx, clkPts, ["#8E2622", "#681917"], ["#B23832"], rand, { step: 20, wobble: 0.45, clouds: 3 });
    handStroke(ctx, clkPts, "#E6BE70", 3.5, rand, true, 0.3);
    ctx.fillStyle = "#FCE9BE"; ctx.textAlign = "center";
    ctx.font = "600 20px 'Microsoft YaHei', sans-serif";
    ctx.fillText("2025 总台春晚 · 登台倒计时", 960, 166);
    ctx.fillStyle = "#FFF7DC"; ctx.font = "700 44px 'Consolas', 'Microsoft YaHei', monospace";
    ctx.fillText("00 : 05 : 28", 960, 222);

    // 右侧：演出服挂衣架 + 贴满贴纸的后台通告板（挂着「方的言」流程单与小红花！）
    const brd = [[1345, 138], [1795, 138], [1795, 488], [1345, 488]];
    handWash(ctx, brd, ["#9A704C", "#7D5839"], ["#B48860"], rand, { step: 22, wobble: 0.5, clouds: 4 });
    handStroke(ctx, brd, "#4D3420", 4.0, rand, true, 0.35);
    // 通告纸单
    handWash(ctx, [[1385, 178], [1565, 178], [1565, 395], [1385, 395]], ["#FCF4E4", "#E9DCC2"], ["#FFFFFF"], rand, { step: 16, wobble: 0.35, clouds: 2 });
    handStroke(ctx, [[1385, 178], [1565, 178], [1565, 395], [1385, 395]], "#7E6650", 1.8, rand, true, 0.25);
    ctx.fillStyle = "#B4302A"; ctx.font = "700 20px 'Microsoft YaHei', sans-serif"; ctx.textAlign = "center";
    ctx.fillText("春晚节目单", 1475, 214);
    ctx.fillStyle = "#4E3E34"; ctx.font = "500 16px 'Microsoft YaHei', sans-serif";
    ctx.fillText("独唱：《方的言》", 1475, 252);
    ctx.fillText("演唱：薛之谦", 1475, 282);
    ctx.fillText("原唱：赵英俊", 1475, 312);
    ctx.fillStyle = "#B4302A"; ctx.fillText("· 带上他的蓝吉他 ·", 1475, 355);

    // 工作证挂牌「演职人员 PASS」
    handWash(ctx, [[1618, 224], [1745, 224], [1745, 385], [1618, 385]], ["#C93830", "#A62822"], ["#E05248"], rand, { step: 14, wobble: 0.3, clouds: 2 });
    ctx.fillStyle = "#FFF7E6"; ctx.font = "700 18px 'Microsoft YaHei', sans-serif";
    ctx.fillText("2025 春晚", 1682, 268);
    ctx.fillStyle = "#FCE4A6"; ctx.font = "600 16px 'Microsoft YaHei', sans-serif";
    ctx.fillText("演职通行证", 1682, 304);
    ctx.fillStyle = "#FFF5E2"; ctx.fillRect(1646, 326, 72, 38);

    // 后台化妆镜四角与通告板空白处贴满粉丝暖心 Q 版纪念贴纸（无缝埋入全部参考图彩蛋！）
    const P = global.MVPhotosV4;
    if (P && P.drawEmbeddedPhoto) {
      P.drawEmbeddedPhoto(ctx, "q_interview_nervous", 594, 155, 86, 86, { rot: -0.08, style: "sticker" });
      P.drawEmbeddedPhoto(ctx, "q_interview_hole", 598, 275, 86, 86, { rot: 0.06, style: "sticker" });
      P.drawEmbeddedPhoto(ctx, "q_open_case", 602, 398, 86, 86, { rot: -0.05, style: "sticker" });
      P.drawEmbeddedPhoto(ctx, "q_mic_guitar", 1218, 155, 86, 86, { rot: 0.07, style: "sticker" });
      P.drawEmbeddedPhoto(ctx, "q_highfive", 1216, 275, 86, 86, { rot: -0.06, style: "sticker" });
      P.drawEmbeddedPhoto(ctx, "q_sixgrid", 1218, 395, 84, 98, { rot: 0.05, style: "sticker" });
      P.drawEmbeddedPhoto(ctx, "handprint", 1618, 405, 68, 76, { rot: -0.04, style: "sticker", focusY: 0.45 });
      P.drawEmbeddedPhoto(ctx, "q_crown_fox", 1702, 405, 68, 72, { rot: 0.05, style: "sticker" });
    }

    // 暖木地板
    handWash(ctx, [[0, 748], [W, 748], [W, H], [0, H]], ["#5A3B28", "#3F271A"], ["#764F36"], rand, { step: 42, wobble: 0.7, clouds: 6, edgePool: false });
  }

  function renderBackstageDesk(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0, panY = opts.panY || 0;
    const mode = opts.mode || "interview"; // "interview" | "open_case"
    const holeProg = opts.holeProg != null ? clamp01(opts.holeProg) : 0;
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    ctx.drawImage(getCachedLayer("backstage_base", W, H, buildBackstageBase), 0, 0);

    if (mode === "interview") {
      // 经典参考图#1/#2 后台采访彩蛋：「紧张正经 -> 发现这里有个洞！」（真·双层桌沿覆手！）
      const poseName = holeProg > 0.35 ? "desk_hole_excited" : "desk_nervous";
      const exprName = holeProg > 0.35 ? "excited" : "nervous";
      const xueX = 960, xueY = 852, sc = 2.02;

      if (C) {
        C.drawCharacter(ctx, "xue", {
          x: xueX, y: xueY, scale: sc,
          outfit: opts.xueOutfit || "stage", facing: "front",
          pose: poseName, expr: exprName, progress: smoothstep(0.35, 0.85, holeProg),
          hideLegs: true, omitForegroundArms: true, noShadow: true,
          stepped12: true, time: t,
          sceneTint: "rgba(255, 224, 168, 0.10)",
          rimLight: "rgba(255, 232, 165, 0.28)",
          seedOffset: 701
        });
      }

      // 前景采访白桌布 + 木桌沿 + 标志性小黑洞 + 央视台标采访小话筒！
      const dRand = makeRng(20250121);
      handWash(ctx, [[160, 728], [1760, 728], [1860, 1080], [60, 1080]], ["#FAF2E4", "#E6D8C2"], ["#FFFFFF", "#D4C2A6"], dRand, {
        step: 36, wobble: 0.6, clouds: 6
      });
      handStroke(ctx, [[160, 728], [1760, 728]], "#684B36", 5.5, dRand, false, 0.3);

      // 桌面小黑洞（精准落在指尖正前方，清晰可见不被手腕遮挡！）
      ctx.fillStyle = "#3B2A20";
      ctx.beginPath(); ctx.ellipse(790, 782, 26, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#8C745E"; ctx.lineWidth = 2.2; ctx.stroke();

      // 桌面采访小话筒（右前）
      handStroke(ctx, [[1230, 815], [1230, 720]], "#3A3C42", 5.0, dRand, false, 0.2);
      ctx.fillStyle = "#C9352E"; ctx.beginPath(); ctx.roundRect(1208, 692, 44, 34, 6); ctx.fill();
      ctx.fillStyle = "#FFF7E6"; ctx.font = "700 14px 'Microsoft YaHei', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("春晚", 1230, 714);

      if (C) {
        C.drawCharacter(ctx, "xue", {
          x: xueX, y: xueY, scale: sc,
          outfit: opts.xueOutfit || "stage", facing: "front",
          pose: poseName, expr: exprName, progress: smoothstep(0.35, 0.85, holeProg),
          onlyForegroundArms: true, stepped12: true, time: t, seedOffset: 701
        });
      }
      // 发现小洞时的温柔绘本气泡彩蛋
      if (holeProg > 0.50) {
        const ba = smoothstep(0.50, 0.72, holeProg);
        ctx.save(); ctx.globalAlpha = ba;
        handWash(ctx, [[575, 425], [815, 425], [822, 495], [568, 495]], ["#FFF9EE", "#F0E2C8"], ["#FFFFFF"], dRand, { step: 14, wobble: 0.4, clouds: 2 });
        handStroke(ctx, [[575, 425], [815, 425], [822, 495], [568, 495]], "#5A4436", 2.2, dRand, true, 0.3);
        ctx.fillStyle = "#4A362B"; ctx.font = "700 24px 'Microsoft YaHei', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("这里有个洞！", 695, 469);
        ctx.restore();
      }
    } else {
      // 「是时候了」名场面（严格致敬参考图#9：宽大合身紫绒琴盒稳放木长凳上，春晚红衣背影伸手取出天蓝电吉他！）
      const cRand = makeRng(20250122);
      softGlow(ctx, 960, 720, 420, 160, "rgba(255, 224, 152, 0.34)");
      // 宽厚实木后台长凳
      handWash(ctx, [[460, 735], [1460, 735], [1485, 845], [435, 845]], ["#7A4E32", "#5A3620"], ["#966444"], cRand, { step: 26, wobble: 0.5, clouds: 4 });
      handStroke(ctx, [[460, 735], [1460, 735], [1485, 845], [435, 845]], "#2E1A0F", 2.8, cRand, true, 0.35);

      // 稳放于木长凳上的贴合紫绒吉他盒 + 盒内闪耀的天蓝电吉他（与吉他尺寸 1:1 完美匹配！）
      const casePts = [
        [635, 686], [790, 668], [860, 636], [968, 650], [978, 722],
        [868, 742], [790, 720], [635, 718], [622, 702]
      ];
      handWash(ctx, casePts, ["#7F56A4", "#5F3A82"], ["#9E75C4", "#462666"], cRand, { step: 14, wobble: 0.4, clouds: 4 });
      handStroke(ctx, casePts, "#341B4D", 2.8, cRand, true, 0.3);
      if (C && C.drawWatercolorGuitar) {
        ctx.save(); ctx.translate(875, 688);
        C.drawWatercolorGuitar(ctx, cRand, Math.PI + 0.04, 2.35);
        ctx.restore();
      }

      if (C) {
        C.drawCharacter(ctx, "xue", {
          x: 1044, y: 842, scale: 2.02,
          outfit: "stage", facing: "back",
          pose: "back_open_case", expr: "determined",
          handTargetL: { x: 924, y: 694 },
          poleL: { x: -50, y: -52 },
          stepped12: true, time: t,
          rimLight: "rgba(255, 224, 148, 0.42)",
          contactShadowAlpha: 0.30, seedOffset: 709
        });
      }
    }

    // 温暖金色后台空气微尘
    const pr = makeRng(202512);
    for (let i = 0; i < 28; i++) {
      const px = 180 + pr() * 1560 + Math.sin(t + i) * 18;
      const py = 140 + ((pr() * 680 - t * 10) % 680 + 680) % 680;
      ctx.fillStyle = `rgba(255, 232, 168, ${(0.22 + 0.32 * Math.abs(Math.sin(t * 1.5 + i))).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px, py, 2.0 + pr() * 2.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
    applyPaperFinish(ctx, 0.34);
  }

  // -------------------------------------------------------------------------
  // World 8: 2025 暖木音乐排练厅 (rehearsal_studio) — 藏蓝西装薛 & 复古黑牛仔赵
  // -------------------------------------------------------------------------
  function buildRehearsalStudioBase(ctx) {
    const rand = makeRng(20250118);
    // 暖金午后排练厅木墙与高挑落地窗
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#4B3629");
    bg.addColorStop(0.55, "#6E503C");
    bg.addColorStop(1, "#453023");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // 声学吸音竖木格栅背景墙
    for (let x = 680; x < 1860; x += 38) {
      ctx.fillStyle = x % 76 === 0 ? "rgba(56, 36, 24, 0.48)" : "rgba(130, 92, 62, 0.25)";
      ctx.fillRect(x, 70, 22, 665);
    }

    // 左侧高挑暖阳落地大窗（x: 90..610, y: 80..725）
    const winGrad = ctx.createLinearGradient(90, 80, 610, 725);
    winGrad.addColorStop(0, "#FCE2A8");
    winGrad.addColorStop(0.55, "#F2BA78");
    winGrad.addColorStop(1, "#D88E5E");
    ctx.fillStyle = winGrad; ctx.fillRect(92, 82, 516, 642);
    handStroke(ctx, [[92, 82], [608, 82], [608, 724], [92, 724]], "#3D291E", 12, rand, true, 0.4);
    for (const wx of [264, 436]) handStroke(ctx, [[wx, 82], [wx, 724]], "#4E3426", 7, rand, false, 0.25);
    for (const wy of [296, 510]) handStroke(ctx, [[92, wy], [608, wy]], "#4E3426", 7, rand, false, 0.25);

    // 右侧复古立式水彩钢琴 + 温暖落地音箱 + 乐谱架！
    const pPts = [[1395, 445], [1795, 445], [1795, 765], [1395, 765]];
    handWash(ctx, pPts, ["#3A2822", "#261915"], ["#523A31"], rand, { step: 26, wobble: 0.5, clouds: 4 });
    handStroke(ctx, pPts, "#19100D", 3.0, rand, true, 0.35);
    // 黑白琴键
    ctx.fillStyle = "#FAF4E8"; ctx.fillRect(1420, 580, 350, 32);
    ctx.fillStyle = "#221C1A";
    for (let k = 0; k < 18; k++) {
      if (k % 7 === 2 || k % 7 === 6) continue;
      ctx.fillRect(1432 + k * 19, 580, 11, 20);
    }

    // 墙上三幅复古音乐会相框海报（真实嵌入赵英俊 Live、蓝西装微笑与藏蓝西装参考图！）
    const P = global.MVPhotosV4;
    if (P && P.drawEmbeddedPhoto && P.getImg("zhao_live")) {
      P.drawEmbeddedPhoto(ctx, "zhao_live", 745, 138, 175, 200, { rot: -0.02, style: "frame", focusY: 0.18 });
      P.drawEmbeddedPhoto(ctx, "zhao_smile_blue", 980, 132, 175, 206, { rot: 0.02, style: "frame", focusY: 0.16 });
      P.drawEmbeddedPhoto(ctx, "q_navy_tie", 1215, 148, 132, 174, { rot: -0.03, style: "polaroid", focusY: 0.22 });
      // 钢琴顶上摆着复古 Q 版舞台相框
      P.drawEmbeddedPhoto(ctx, "q_crystal_piano", 1455, 332, 92, 108, { rot: -0.04, style: "polaroid" });
      P.drawEmbeddedPhoto(ctx, "q_mask_staff", 1585, 336, 92, 96, { rot: 0.04, style: "polaroid" });
      P.drawEmbeddedPhoto(ctx, "q_sunglasses_coat", 1705, 338, 86, 86, { rot: -0.03, style: "polaroid" });
    } else {
      for (const [px, txt] of [[785, "LIVE 2016"], [1055, "方的言 · 2025"]]) {
        handWash(ctx, [[px, 145], [px + 195, 145], [px + 195, 385], [px, 385]], ["#F6EAD4", "#DFCEB2"], ["#FFFFFF"], rand, { step: 16, wobble: 0.4, clouds: 3 });
        handStroke(ctx, [[px, 145], [px + 195, 145], [px + 195, 385], [px, 385]], "#3F2B1E", 4.5, rand, true, 0.3);
        ctx.fillStyle = "#A43A30"; ctx.font = "700 22px 'Microsoft YaHei', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(txt, px + 98, 222);
      }
    }

    // 温暖人字拼接实木排练厅地板（y: 724..1080）
    handWash(ctx, [[0, 724], [W, 724], [W, H], [0, H]], ["#9A6B46", "#764E30"], ["#B5855C", "#5B3B24"], rand, {
      step: 46, wobble: 0.8, clouds: 8, edgePool: false
    });
    ctx.strokeStyle = "rgba(58, 34, 18, 0.24)"; ctx.lineWidth = 1.6;
    for (let y = 765; y < H; y += 54) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // 复古暖色波斯地毯（人物踩在中央温暖地毯上！）
    const rug = [[520, 770], [1400, 770], [1510, 945], [410, 945]];
    handWash(ctx, rug, ["#A84A3C", "#843429"], ["#C46252", "#66241C"], rand, { step: 28, wobble: 0.6, clouds: 6 });
    handStroke(ctx, rug, "#E4BE74", 4.0, rand, true, 0.35);
  }

  function renderRehearsalStudio(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0, panY = opts.panY || 0;
    const showZhaoMemory = opts.showZhaoMemory != null ? opts.showZhaoMemory : 0;
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    ctx.drawImage(getCachedLayer("rehearsal_studio_base", W, H, buildRehearsalStudioBase), 0, 0);

    // 午后斜射暖金阳光光柱（穿透高挑落地窗！）
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const sg = ctx.createLinearGradient(150, 120, 1180, 920);
    sg.addColorStop(0, "rgba(255, 232, 168, 0.36)");
    sg.addColorStop(0.55, "rgba(255, 206, 128, 0.14)");
    sg.addColorStop(1, "rgba(255, 190, 108, 0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(110, 100); ctx.lineTo(600, 100); ctx.lineTo(1320, 960); ctx.lineTo(440, 960); ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (C) {
      // 可选：阳光微光中的回忆赵英俊（复古黑牛仔演出装 live_rock，微笑弹吉他呼应！）
      if (showZhaoMemory > 0.02) {
        ctx.save();
        ctx.globalAlpha = clamp01(showZhaoMemory) * 0.85;
        softGlow(ctx, 735, 690, 165, 210, "rgba(255, 224, 152, 0.32)");
        C.drawCharacter(ctx, "zhao", {
          x: 735, y: 842, scale: 1.82,
          outfit: "live_rock", facing: "right34",
          pose: "guitar_mic_sing", expr: "confident",
          stepped12: true, time: t, contactShadowAlpha: 0.22,
          rimLight: "rgba(255, 226, 154, 0.42)", rimDir: "left",
          seedOffset: 801
        });
        ctx.restore();
      }

      // 主角 2025 薛之谦：身穿参考图⑤灵感「藏蓝双排西装+蓝条纹衫+酒红领带」彩排装！
      const xueX = opts.xueX != null ? opts.xueX : (showZhaoMemory > 0.1 ? 1110 : 960);
      C.drawCharacter(ctx, "xue", {
        x: xueX, y: 848, scale: 1.88,
        outfit: "rehearsal", facing: opts.facing || (showZhaoMemory > 0.1 ? "left34" : "front"),
        pose: opts.pose || "guitar_mic_sing", prop: opts.prop !== undefined ? opts.prop : "guitar_play",
        expr: opts.expr || "calm", progress: opts.progress != null ? opts.progress : 1,
        stepped12: true, time: t,
        sceneTint: "rgba(255, 220, 165, 0.12)",
        rimLight: "rgba(255, 230, 162, 0.34)", rimDir: "left",
        contactShadowAlpha: 0.28, seedOffset: 802
      });
    }

    // 暖阳尘埃粒子
    const pr = makeRng(202581);
    for (let i = 0; i < 38; i++) {
      const px = 140 + pr() * 1400 + Math.sin(t * 0.8 + i) * 24;
      const py = 120 + ((pr() * 760 + t * 12) % 760);
      ctx.fillStyle = `rgba(255, 240, 188, ${(0.24 + 0.36 * Math.abs(Math.sin(t * 1.4 + i))).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px, py, 2.0 + pr() * 2.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
    applyPaperFinish(ctx, 0.34);
  }

  // -------------------------------------------------------------------------
  // World 9: 异乡漂泊夜雨街道与暖灯站亭 (city_rain_commute) — 女旅人卡其风衣
  // -------------------------------------------------------------------------
  function buildCityRainBase(ctx) {
    const rand = makeRng(20190915);
    // 暮蓝微雨水彩城市黄昏天色
    const sky = ctx.createLinearGradient(0, 0, 0, 740);
    sky.addColorStop(0, "#1C2940");
    sky.addColorStop(0.58, "#304766");
    sky.addColorStop(1, "#5C6E85");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // 远处层叠水彩高楼与万家橘黄小窗（异乡都市的孤单与灯火）
    const towers = [
      [20, 260, 165], [175, 190, 190], [355, 295, 155], [500, 165, 210], [700, 245, 180],
      [870, 200, 195], [1055, 275, 170], [1215, 180, 215], [1420, 250, 185], [1595, 210, 195], [1780, 280, 160]
    ];
    for (const [bx, by, bw] of towers) {
      handWash(ctx, [[bx, by], [bx + bw, by], [bx + bw, 745], [bx, 745]], ["#2C3B52", "#1F2B3E"], ["#3D506C", "#162030"], rand, {
        step: 32, wobble: 0.65, clouds: 4, edgePool: false
      });
      for (let wy = by + 28; wy < 640; wy += 30) {
        for (let wx = bx + 20; wx < bx + bw - 26; wx += 28) {
          if (rand() > 0.58) {
            ctx.fillStyle = rand() > 0.25 ? "rgba(255, 224, 152, 0.68)" : "rgba(235, 245, 255, 0.42)";
            ctx.fillRect(wx, wy, 12, 16);
          }
        }
      }
    }

    // 左侧温暖 24 小时便利店 / 街角面馆橱窗（暖橘色调和冷雨夜！）
    const shop = [[60, 495], [540, 495], [540, 758], [60, 758]];
    handWash(ctx, shop, ["#584038", "#3D2B26"], ["#72544A"], rand, { step: 24, wobble: 0.5, clouds: 4 });
    handWash(ctx, [[98, 545], [498, 545], [498, 710], [98, 710]], ["#FFE4A6", "#E8B064"], ["#FFF5D2"], rand, { step: 18, wobble: 0.4, clouds: 3 });
    softGlow(ctx, 298, 635, 280, 180, "rgba(255, 212, 128, 0.34)");
    handWash(ctx, [[85, 488], [515, 488], [515, 534], [85, 534]], ["#3C6E63", "#2A5048"], ["#4E887B"], rand, { step: 16, wobble: 0.3, clouds: 2 });
    ctx.fillStyle = "#FFF7E6"; ctx.font = "700 24px 'Microsoft YaHei', sans-serif"; ctx.textAlign = "center";
    ctx.fillText("24H  暖 灯 便 利 店", 300, 519);

    // 右侧复古公交候车亭（避雨暖灯箱「归乡路站」）
    handStroke(ctx, [[1250, 765], [1250, 468], [1760, 468], [1760, 765]], "#2B3442", 8, rand, false, 0.3);
    handWash(ctx, [[1220, 456], [1790, 456], [1780, 482], [1230, 482]], ["#384456", "#252E3C"], ["#4E5D74"], rand, { step: 22, wobble: 0.4, clouds: 3 });
    handWash(ctx, [[1565, 505], [1725, 505], [1725, 718], [1565, 718]], ["#FCE4AE", "#E6B66C"], ["#FFF6D8"], rand, { step: 16, wobble: 0.3, clouds: 2 });
    softGlow(ctx, 1645, 610, 180, 180, "rgba(255, 218, 138, 0.36)");
    ctx.fillStyle = "#4A3A2E"; ctx.font = "700 22px 'Microsoft YaHei', sans-serif"; ctx.textAlign = "center";
    ctx.fillText("归 乡 路", 1645, 560);
    ctx.font = "500 16px 'Microsoft YaHei', sans-serif";
    ctx.fillText("末 班 车 23:30", 1645, 595);

    // 雨后湿润反光人行道（y: 745..1080）+ 水洼倒影暖金光带！
    handWash(ctx, [[0, 745], [W, 745], [W, H], [0, H]], ["#384456", "#232C3A"], ["#4D5C72", "#1A212C"], rand, {
      step: 48, wobble: 0.85, clouds: 9, edgePool: false
    });
    softGlow(ctx, 300, 865, 270, 85, "rgba(255, 206, 122, 0.34)");
    softGlow(ctx, 1640, 865, 250, 82, "rgba(255, 206, 122, 0.32)");
    softGlow(ctx, 960, 855, 280, 75, "rgba(255, 224, 152, 0.24)");

    // 中央暖黄复古街灯
    handStroke(ctx, [[960, 765], [960, 310]], "#242C38", 8, rand, false, 0.25);
    softGlow(ctx, 960, 315, 145, 145, "rgba(255, 224, 148, 0.56)", "rgba(255, 186, 98, 0.12)");
    ctx.fillStyle = "#FFF8DF"; ctx.beginPath(); ctx.arc(960, 315, 13, 0, Math.PI * 2); ctx.fill();
  }

  function renderCityRainCommute(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0, panY = opts.panY || 0;
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    ctx.drawImage(getCachedLayer("city_rain_base", W, H, buildCityRainBase), 0, 0);

    // 角色：女旅人（异乡卡其风衣 commute_trench，按真实行走轨迹走过暖街灯后停步看手机思乡！）
    if (C && opts.chars) {
      for (const ch of opts.chars) {
        C.drawCharacter(ctx, ch.id, Object.assign({
          stepped12: true, time: t,
          sceneTint: "rgba(174, 202, 236, 0.14)",
          rimLight: "rgba(255, 218, 144, 0.32)",
          contactShadowAlpha: 0.28
        }, ch));
      }
    }

    // 30fps 柔和斜落水彩雨丝 + 地面微水花涟漪
    const rr = makeRng(201910);
    ctx.strokeStyle = "rgba(222, 236, 252, 0.34)";
    ctx.lineWidth = 1.6; ctx.lineCap = "round";
    for (let i = 0; i < 120; i++) {
      const bx = rr() * W, by = rr() * H;
      const spd = 480 + rr() * 240;
      const rx = ((bx - t * spd * 0.22) % W + W) % W;
      const ry = ((by + t * spd) % H);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 32); ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const age = (t * 1.4 + i * 0.27) % 1;
      const wx = 180 + (i * 149) % 1560;
      const wy = 805 + (i * 61) % 140;
      ctx.strokeStyle = `rgba(255, 234, 186, ${((1 - age) * 0.35).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(wx, wy, 6 + age * 28, 2 + age * 9, 0, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.restore();
    applyPaperFinish(ctx, 0.32);
  }

  // -------------------------------------------------------------------------
  // World 10: 2025 复兴号高铁玻璃穹顶站 & 温暖车厢窗景 (hsr_station_cabin)
  // -------------------------------------------------------------------------
  function buildHsrDomeBase(ctx) {
    const rand = makeRng(20250125);
    // 晴朗暖冬晨曦微金天空
    const sky = ctx.createLinearGradient(0, 0, 0, 620);
    sky.addColorStop(0, "#7AA4C9");
    sky.addColorStop(0.52, "#C8D9E6");
    sky.addColorStop(1, "#F7E2C2");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    softGlow(ctx, 1380, 260, 420, 240, "rgba(255, 242, 200, 0.65)", "rgba(255, 212, 148, 0.18)");

    // 宏伟弧形现代玻璃钢架高铁站穹顶（与 2016 老绿皮站台形成惊艳时代对比！）
    ctx.strokeStyle = "#4C5E74"; ctx.lineWidth = 6.5;
    for (let i = 0; i < 6; i++) {
      const y = 30 + i * 54;
      ctx.beginPath(); ctx.moveTo(0, y + 90); ctx.quadraticCurveTo(960, y - 45, W, y + 90); ctx.stroke();
    }
    ctx.lineWidth = 3.2; ctx.strokeStyle = "rgba(76, 94, 116, 0.45)";
    for (let x = 160; x < W; x += 220) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (x - 960) * 0.12, 340); ctx.stroke();
    }

    // 现代电子发光指示牌「G2025 复兴号 · 欢迎回家」
    handWash(ctx, [[690, 175], [1230, 175], [1230, 258], [690, 258]], ["#243B5C", "#182840"], ["#35527A"], rand, { step: 22, wobble: 0.35, clouds: 3 });
    handStroke(ctx, [[690, 175], [1230, 175], [1230, 258], [690, 258]], "#D4DCE6", 3.0, rand, true, 0.25);
    ctx.fillStyle = "#FFE8A8"; ctx.font = "700 30px 'Microsoft YaHei', sans-serif"; ctx.textAlign = "center";
    ctx.fillText("G2025  复 兴 号  ·  归 乡 专 列", 960, 226);

    // 明亮整洁反光石材高铁站台（y: 668..1080）
    handWash(ctx, [[0, 668], [W, 668], [W, H], [0, H]], ["#E8E2D8", "#CFC7BA"], ["#FFFFFF", "#B8AEA0"], rand, {
      step: 48, wobble: 0.7, clouds: 8, edgePool: false
    });
    handWash(ctx, [[0, 708], [W, 708], [W, 724], [0, 724]], ["#E5B64C", "#C99A36"], ["#F5CE6E"], rand, { step: 34, wobble: 0.3, clouds: 2, edgePool: false });
    softGlow(ctx, 1180, 810, 480, 140, "rgba(255, 240, 202, 0.42)");
  }

  function buildHsrCabinBase(ctx) {
    const rand = makeRng(20250126);
    // 温暖明亮的复兴号高铁车厢内景壁板 + 巨幅弧角观景窗（先画壁板再挖窗洞！）
    handWash(ctx, [[0, 0], [W, 0], [W, H], [0, H]], ["#EFE7DA", "#DDD2C0"], ["#FFFDF8", "#C8BAA4"], rand, {
      step: 48, wobble: 0.7, clouds: 8, edgePool: false
    });
    // 顶部行李架与柔和暖白 LED 漫射灯带
    handWash(ctx, [[0, 0], [W, 0], [W, 132], [0, 132]], ["#D9CEBC", "#C2B5A2"], ["#EFE6D8"], rand, { step: 42, wobble: 0.5, clouds: 4 });
    softGlow(ctx, 960, 135, 860, 75, "rgba(255, 244, 212, 0.56)");

    // 挖空巨幅观景窗（x: 165..1755, y: 175..620）让窗外飞驰的万家灯火与金霞山水透出来！
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); ctx.roundRect(168, 178, 1584, 438, 42); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = "#8C8276"; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(168, 178, 1584, 438, 42); ctx.stroke();

    // 温暖米红高铁靠背座椅（左后靠背，人物实坐其内！）
    handWash(ctx, [[530, 470], [855, 470], [875, 910], [510, 910]], ["#A84A44", "#863631"], ["#C2625B"], rand, { step: 22, wobble: 0.5, clouds: 4 });
    handStroke(ctx, [[530, 470], [855, 470], [875, 910], [510, 910]], "#58221F", 2.6, rand, true, 0.35);
    handWash(ctx, [[568, 480], [818, 480], [824, 566], [562, 566]], ["#FCF9F2", "#EBE3D4"], ["#FFFFFF"], rand, { step: 16, wobble: 0.35, clouds: 2, edgePool: false });
  }

  function buildHsrCabinForeground(ctx) {
    const rand = makeRng(20250127);
    // 座椅扶手 + 紧贴女旅人身前的折叠小桌板（遮挡下身，彻底消除悬空感！）
    handWash(ctx, [[492, 742], [1310, 742], [1365, 895], [450, 895]], ["#EAE1D2", "#D4C8B4"], ["#FFFFFF"], rand, { step: 24, wobble: 0.45, clouds: 4 });
    handStroke(ctx, [[492, 742], [1310, 742], [1365, 895], [450, 895]], "#867A6B", 2.6, rand, true, 0.3);
    // 桌板上热气暖茶杯与高铁纪念车票
    handWash(ctx, [[1045, 678], [1102, 678], [1093, 762], [1054, 762]], ["#FBF5E8", "#E6D8C2"], ["#FFFFFF"], rand, { step: 10, wobble: 0.3, clouds: 2 });
    handStroke(ctx, [[1045, 678], [1102, 678], [1093, 762], [1054, 762]], "#7D6B58", 2.0, rand, true, 0.25);
    handWash(ctx, [[885, 762], [992, 756], [1000, 804], [893, 810]], ["#DCEBF6", "#BDD6EA"], ["#FFFFFF"], rand, { step: 10, wobble: 0.3, clouds: 1, edgePool: false });
    handStroke(ctx, [[885, 762], [992, 756], [1000, 804], [893, 810]], "#4E6E8A", 1.8, rand, true, 0.2);
  }

  function renderHsrStationCabin(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0, panY = opts.panY || 0;
    const mode = opts.mode || "dome"; // "dome" | "cabin"
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    if (mode === "dome") {
      ctx.drawImage(getCachedLayer("hsr_dome_base", W, H, buildHsrDomeBase), 0, 0);

      // 流线型银红涂装「复兴号」高铁列车（30fps 优雅滑入停靠！）
      const trRand = makeRng(202505);
      const tx = 140 + (opts.trainSlide || 0);
      const ty = 408;
      const bodyPts = [
        [tx, ty + 235], [tx + 95, ty + 110], [tx + 245, ty + 25], [tx + 1780, ty + 25],
        [tx + 1780, ty + 266], [tx + 12, ty + 266]
      ];
      handWash(ctx, bodyPts, ["#F4F2EE", "#DCD8D0"], ["#FFFFFF", "#C6C2B8"], trRand, { step: 34, wobble: 0.55, clouds: 6 });
      handStroke(ctx, bodyPts, "#565B64", 3.0, trRand, true, 0.3);
      // 标志性「复兴号中国红」流线飘带！
      const redBand = [[tx + 16, ty + 214], [tx + 240, ty + 150], [tx + 1780, ty + 150], [tx + 1780, ty + 178], [tx + 235, ty + 178], [tx + 12, ty + 236]];
      handWash(ctx, redBand, ["#CE362E", "#AA251F"], ["#E45248"], trRand, { step: 28, wobble: 0.35, clouds: 3, edgePool: false });
      // 驾驶舱墨黑风挡 & 乘客全景窗
      ctx.fillStyle = "#2A3442";
      ctx.beginPath(); ctx.moveTo(tx + 95, ty + 120); ctx.lineTo(tx + 225, ty + 55); ctx.lineTo(tx + 275, ty + 122); ctx.closePath(); ctx.fill();
      for (let w = 0; w < 10; w++) {
        ctx.fillStyle = "#3A4E66";
        ctx.beginPath(); ctx.roundRect(tx + 340 + w * 134, ty + 78, 102, 54, 10); ctx.fill();
        ctx.fillStyle = "rgba(255, 232, 182, 0.35)";
        ctx.fillRect(tx + 350 + w * 134, ty + 84, 34, 42);
      }

      if (C && opts.chars) {
        for (const ch of opts.chars) {
          C.drawCharacter(ctx, ch.id, Object.assign({
            stepped12: true, time: t,
            sceneTint: "rgba(255, 236, 200, 0.10)",
            rimLight: "rgba(255, 240, 194, 0.32)",
            contactShadowAlpha: 0.24
          }, ch));
        }
      }
    } else {
      // 窗外飞驰的温暖金色黄昏田野与万家归乡灯火（30fps 丝滑视差流动！）
      const sky = ctx.createLinearGradient(0, 175, 0, 620);
      sky.addColorStop(0, "#4B6186"); sky.addColorStop(0.55, "#CE8A68"); sky.addColorStop(1, "#FCE0A4");
      ctx.fillStyle = sky; ctx.fillRect(160, 170, 1600, 455);
      // 远山流动
      ctx.fillStyle = "#7D545C";
      ctx.beginPath(); ctx.moveTo(160, 620);
      for (let x = 160; x <= 1760; x += 80) {
        const mh = 455 + Math.sin((x + t * 85) * 0.0055) * 48 + Math.cos((x + t * 85) * 0.011) * 24;
        ctx.lineTo(x, mh);
      }
      ctx.lineTo(1760, 620); ctx.closePath(); ctx.fill();
      // 近景流动田野灯火与掠过电线杆
      ctx.fillStyle = "#4E3A3E"; ctx.fillRect(160, 520, 1600, 105);
      for (let i = 0; i < 42; i++) {
        const lx = 160 + (((i * 93 - t * 320) % 1600) + 1600) % 1600;
        const ly = 532 + (i * 23) % 72;
        ctx.fillStyle = "rgba(255, 228, 152, 0.85)";
        ctx.beginPath(); ctx.arc(lx, ly, 2.8, 0, Math.PI * 2); ctx.fill();
      }

      // 叠上高铁车厢内景墙与座椅桌面
      ctx.drawImage(getCachedLayer("hsr_cabin_base", W, H, buildHsrCabinBase), 0, 0);

      // 女旅人（2025 高铁燕麦白短外套 hsr_modern，实坐座椅内 + 前景折叠小桌板自然遮挡下身！）
      if (C) {
        C.drawCharacter(ctx, "traveler", {
          x: 700, y: 808, scale: 1.88,
          outfit: "hsr_modern", facing: "right34",
          pose: "read_ticket", prop: "phone", expr: opts.expr || "calm",
          hideLegs: true, noShadow: true, stepped12: true, time: t,
          sceneTint: "rgba(255, 222, 168, 0.14)",
          rimLight: "rgba(255, 234, 178, 0.36)", rimDir: "left",
          seedOffset: 902
        });
      }
      ctx.drawImage(getCachedLayer("hsr_cabin_fg", W, H, buildHsrCabinForeground), 0, 0);
    }

    ctx.restore();
    applyPaperFinish(ctx, 0.30);
  }

  // -------------------------------------------------------------------------
  // World 11: 2025 除夕灯火团圆老街 (lantern_newyear) — 红灯笼 + 暖金烟花 + 女旅人除夕樱桃红毛衣
  // -------------------------------------------------------------------------
  function buildLanternNewYearBase(ctx) {
    const rand = makeRng(20250129);
    // 除夕夜深靛蓝水彩晴空
    const sky = ctx.createLinearGradient(0, 0, 0, 680);
    sky.addColorStop(0, "#121C34");
    sky.addColorStop(0.55, "#233252");
    sky.addColorStop(1, "#4B3B48");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // 两侧古朴白墙黛瓦老街民居（左 x: 0..560，右 x: 1360..1920，中间纵深街道通向万家灯火！）
    const leftHouses = [[0, 290], [520, 410], [520, 815], [0, 880]];
    handWash(ctx, leftHouses, ["#5E4842", "#42312D"], ["#785E56", "#2E211E"], rand, { step: 30, wobble: 0.7, clouds: 6 });
    handStroke(ctx, leftHouses, "#241917", 2.8, rand, true, 0.35);
    const rightHouses = [[1400, 410], [W, 290], [W, 880], [1400, 815]];
    handWash(ctx, rightHouses, ["#5E4842", "#42312D"], ["#785E56", "#2E211E"], rand, { step: 30, wobble: 0.7, clouds: 6 });
    handStroke(ctx, rightHouses, "#241917", 2.8, rand, true, 0.35);

    // 积雪黛瓦飞檐 + 暖黄团圆家窗 + 红春联门框
    for (const [wx, wy, ww, wh] of [[95, 470, 128, 120], [295, 515, 110, 108], [1515, 515, 110, 108], [1695, 470, 128, 120]]) {
      softGlow(ctx, wx + ww / 2, wy + wh / 2, 120, 105, "rgba(255, 206, 120, 0.34)");
      handWash(ctx, [[wx, wy], [wx + ww, wy], [wx + ww, wy + wh], [wx, wy + wh]], ["#FFE29E", "#E6AC56"], ["#FFF4CC"], rand, { step: 14, wobble: 0.35, clouds: 2 });
      handStroke(ctx, [[wx, wy], [wx + ww, wy], [wx + ww, wy + wh], [wx, wy + wh]], "#3C2418", 3.6, rand, true, 0.3);
      handStroke(ctx, [[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], "#3C2418", 2.6, rand, false, 0.2);
    }
    // 贴着红春联的温暖家门（右侧 1465..1585）
    handWash(ctx, [[1430, 622], [1455, 622], [1455, 775], [1430, 775]], ["#CF342C", "#A8241E"], ["#E64E44"], rand, { step: 12, wobble: 0.25, clouds: 1, edgePool: false });
    handWash(ctx, [[1595, 622], [1620, 622], [1620, 775], [1595, 775]], ["#CF342C", "#A8241E"], ["#E64E44"], rand, { step: 12, wobble: 0.25, clouds: 1, edgePool: false });
    handWash(ctx, [[1462, 620], [1588, 620], [1588, 795], [1462, 795]], ["#FFE4A8", "#E6A856"], ["#FFF6D4"], rand, { step: 16, wobble: 0.3, clouds: 2 });
    softGlow(ctx, 1525, 710, 160, 130, "rgba(255, 212, 128, 0.36)");

    // 纵深石板雪街地面（暖红灯火倒映雪面！）
    handWash(ctx, [[0, 795], [W, 795], [W, H], [0, H]], ["#9EA9BC", "#78849A"], ["#C4D0E2", "#5A657A"], rand, {
      step: 48, wobble: 0.8, clouds: 9, edgePool: false
    });
    softGlow(ctx, 960, 885, 580, 150, "rgba(255, 186, 108, 0.36)", "rgba(242, 128, 86, 0.12)");

    // 街道上空交错悬垂的两串温暖大红灯笼
    const drawLanternRow = (yBase, count, rad) => {
      handStroke(ctx, [[120, yBase - 40], [960, yBase + 48], [1800, yBase - 40]], "#3A2218", 2.6, rand, false, 0.3);
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const lx = lerp(220, 1700, u);
        const sag = 4 * u * (1 - u);
        const ly = yBase - 32 + sag * 78;
        softGlow(ctx, lx, ly + 18, rad * 3.2, rad * 3.2, "rgba(255, 165, 86, 0.44)", "rgba(255, 108, 56, 0.10)");
        const lp = [
          [lx - rad * 0.85, ly - rad * 0.55], [lx, ly - rad * 0.8], [lx + rad * 0.85, ly - rad * 0.55],
          [lx + rad, ly + rad * 0.15], [lx + rad * 0.75, ly + rad * 0.78], [lx, ly + rad * 0.95],
          [lx - rad * 0.75, ly + rad * 0.78], [lx - rad, ly + rad * 0.15]
        ];
        handWash(ctx, lp, ["#DF4234", "#B52B22"], ["#FA7656", "#8B1B15"], rand, { step: 10, wobble: 0.4, clouds: 3 });
        handStroke(ctx, lp, "#6B1914", 2.0, rand, true, 0.25);
        handStroke(ctx, [[lx, ly + rad * 0.95], [lx, ly + rad * 1.9]], "#EFC066", 3.0, rand, false, 0.2);
      }
    };
    drawLanternRow(305, 7, 30);
    drawLanternRow(465, 5, 21);
  }

  function renderLanternNewYear(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0, panY = opts.panY || 0;
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    ctx.drawImage(getCachedLayer("lantern_newyear_base", W, H, buildLanternNewYearBase), 0, 0);

    // 30fps 除夕夜空温柔绽放的水彩暖金/珊瑚烟花（克制柔美，绝不杂乱霓虹！）
    const bursts = [
      { cx: 680, cy: 185, period: 3.6, offset: 0.2, col: "255, 224, 146" },
      { cx: 1245, cy: 165, period: 4.0, offset: 1.8, col: "255, 168, 134" },
      { cx: 960, cy: 235, period: 4.4, offset: 2.9, col: "255, 238, 178" }
    ];
    for (const b of bursts) {
      const age = ((t + b.offset) % b.period) / b.period;
      if (age < 0.72) {
        const k = easeOutCubic(age / 0.72);
        const fade = (1 - smoothstep(0.45, 0.72, age));
        softGlow(ctx, b.cx, b.cy, 125 * k, 125 * k, `rgba(${b.col}, ${(0.28 * fade).toFixed(3)})`);
        ctx.save();
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const r0 = 18 * k, r1 = 105 * k;
          const drop = age * age * 42;
          ctx.strokeStyle = `rgba(${b.col}, ${(0.75 * fade).toFixed(3)})`;
          ctx.lineWidth = 2.6 * fade + 0.8; ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(b.cx + Math.cos(a) * r0, b.cy + Math.sin(a) * r0 + drop * 0.4);
          ctx.lineTo(b.cx + Math.cos(a) * r1, b.cy + Math.sin(a) * r1 + drop);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 角色：女旅人除夕樱桃红软毛衣(newyear_home) / 老板娘除夕红盘扣(newyear_festive)等！
    if (C && opts.chars) {
      for (const ch of opts.chars) {
        C.drawCharacter(ctx, ch.id, Object.assign({
          stepped12: true, time: t,
          sceneTint: "rgba(255, 204, 148, 0.14)",
          rimLight: "rgba(255, 214, 132, 0.34)",
          contactShadowAlpha: 0.26
        }, ch));
      }
    }

    // 轻柔除夕瑞雪
    const sr = makeRng(202502);
    for (let i = 0; i < 80; i++) {
      const bx = sr() * W, by = sr() * H;
      const sx = ((bx - t * 24) % W + W) % W;
      const sy = ((by + t * (36 + sr() * 28)) % H);
      ctx.fillStyle = `rgba(255, 248, 236, ${(0.30 + sr() * 0.42).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 1.5 + sr() * 2.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
    applyPaperFinish(ctx, 0.34);
  }

  // -------------------------------------------------------------------------
  // World 12: 微距信物水彩特写 / 跨时空IK云端击掌 / 诗意落版 (macro_tokens_finale)
  // -------------------------------------------------------------------------
  function renderMacroAndFinale(ctx, opts) {
    opts = opts || {};
    const t = opts.time || 0;
    const zoom = opts.zoom != null ? opts.zoom : 1.0;
    const panX = opts.panX || 0, panY = opts.panY || 0;
    const mode = opts.mode || "cloud_highfive";
    const C = global.MVCharactersV4;

    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);

    if (mode === "ticket_macro") {
      // 微距特写 A：2016 粉色 K2016 硬座纸票 & 2025 复兴号电子归乡票并置在暖橡木桌面！
      const rand = makeRng(201680);
      handWash(ctx, [[0, 0], [W, 0], [W, H], [0, H]], ["#6C442B", "#4B2C1A"], ["#8A5A3C", "#361E11"], rand, { step: 56, wobble: 0.8, clouds: 9, edgePool: false });
      softGlow(ctx, 960, 500, 620, 420, "rgba(255, 224, 156, 0.36)");

      // 左侧 2016 粉色 K2016 老火车票（特写级精致排版！）
      ctx.save(); ctx.translate(640, 515); ctx.rotate(-0.08);
      handWash(ctx, [[-290, -165], [290, -165], [290, 165], [-290, 165]], ["#FADBC2", "#ECC1A0"], ["#FFF0E2", "#DCA27C"], rand, { step: 22, wobble: 0.45, clouds: 5 });
      handStroke(ctx, [[-290, -165], [290, -165], [290, 165], [-290, 165]], "#98634A", 3.5, rand, true, 0.3);
      ctx.fillStyle = "#D45144"; ctx.fillRect(-276, -150, 552, 20);
      ctx.fillStyle = "#6B3D2C"; ctx.textAlign = "center";
      ctx.font = "700 48px 'Microsoft YaHei', sans-serif";
      ctx.fillText("故 乡   →   远 方", 0, -45);
      ctx.fillStyle = "#B83B30"; ctx.font = "700 40px 'Georgia', serif";
      ctx.fillText("K2016 次 · 绿皮硬座", 0, 26);
      ctx.fillStyle = "#7D5442"; ctx.font = "500 24px 'Microsoft YaHei', sans-serif";
      ctx.fillText("2016年06月21日   23:45 开   07车 052号", 0, 96);
      ctx.restore();

      // 右侧 2025 淡蓝复兴号高铁归乡车票（时代跨越彩蛋！）
      ctx.save(); ctx.translate(1285, 535); ctx.rotate(0.06);
      handWash(ctx, [[-285, -160], [285, -160], [285, 160], [-285, 160]], ["#DCEBF6", "#BDD6EA"], ["#F5FAFF", "#97B8D4"], rand, { step: 22, wobble: 0.45, clouds: 5 });
      handStroke(ctx, [[-285, -160], [285, -160], [285, 160], [-285, 160]], "#4E6E8A", 3.5, rand, true, 0.3);
      ctx.fillStyle = "#3A6EA0"; ctx.fillRect(-270, -145, 540, 18);
      ctx.fillStyle = "#243F5A"; ctx.textAlign = "center";
      ctx.font = "700 48px 'Microsoft YaHei', sans-serif";
      ctx.fillText("远 方   →   故 乡", 0, -42);
      ctx.fillStyle = "#C6362E"; ctx.font = "700 38px 'Microsoft YaHei', sans-serif";
      ctx.fillText("G2025 复兴号 · 除夕回家", 0, 26);
      ctx.fillStyle = "#486580"; ctx.font = "500 24px 'Microsoft YaHei', sans-serif";
      ctx.fillText("2025年01月28日   春晚夜 · 一路平安", 0, 96);
      ctx.restore();
    } else if (mode === "notebook_macro") {
      // 微距特写 B：摊开的《方的言》牛皮词本 + 小红花书签 + 钢笔！
      const rand = makeRng(201681);
      handWash(ctx, [[0, 0], [W, 0], [W, H], [0, H]], ["#5E3B25", "#3E2415"], ["#7D5034"], rand, { step: 56, wobble: 0.8, clouds: 8, edgePool: false });
      softGlow(ctx, 960, 500, 680, 440, "rgba(255, 224, 152, 0.34)");
      // 巨幅双页水彩纸本
      handWash(ctx, [[310, 135], [1610, 135], [1645, 895], [275, 895]], ["#6E4026", "#4D2B18"], ["#8C5636"], rand, { step: 30, wobble: 0.6, clouds: 5 });
      handWash(ctx, [[345, 155], [1575, 155], [1605, 868], [315, 868]], ["#FDF5E4", "#ECE0C6"], ["#FFFFFF", "#DAC6A4"], rand, { step: 26, wobble: 0.5, clouds: 6 });
      handStroke(ctx, [[960, 155], [960, 868]], "#9A7E62", 3.2, rand, false, 0.3);
      // 纸面手写方言笔记与小红花干花书签！
      ctx.fillStyle = "#4D382B"; ctx.font = "700 44px 'KaiTi', 'STKaiti', serif"; ctx.textAlign = "center";
      ctx.fillText("《方 的 言》词 稿", 650, 268);
      ctx.font = "500 32px 'KaiTi', 'STKaiti', serif";
      ctx.fillText("「吃饭，你家乡怎么念？」", 650, 365);
      ctx.fillText("「行囊装着理想与尊严」", 650, 445);
      ctx.fillText("「活出个样子给自己看」", 650, 525);
      ctx.fillStyle = "#B83B30";
      ctx.fillText("—— 2016 · 6月21日 记", 650, 645);

      ctx.fillStyle = "#4D382B"; ctx.font = "500 32px 'KaiTi', 'STKaiti', serif";
      ctx.fillText("「你的梦想应该早已实现」", 1270, 345);
      ctx.fillText("「我依然能念得字正腔圆」", 1270, 430);
      ctx.fillText("「做朋友，我没给你丢脸」", 1270, 515);
      ctx.fillStyle = "#B83B30";
      ctx.fillText("—— 2025 乙巳春晚 · 赴约", 1270, 625);

      // 右下页压着一朵手绘小红花书签
      ctx.save(); ctx.translate(1410, 745);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.fillStyle = "#DE4842"; ctx.beginPath(); ctx.arc(Math.cos(a) * 26, Math.sin(a) * 26, 20, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#F7C95B"; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (mode === "guitar_case_macro") {
      // 微距特写 C：1:1 严丝合缝贴合曲线的紫绒专业电吉他硬盒 + 天蓝电吉他（彻底告别宽盒空旷感！）
      const rand = makeRng(20250182);
      handWash(ctx, [[0, 0], [W, 0], [W, H], [0, H]], ["#3D2824", "#261715"], ["#583B34"], rand, { step: 56, wobble: 0.8, clouds: 8, edgePool: false });
      softGlow(ctx, 960, 500, 620, 400, "rgba(255, 224, 156, 0.36)");
      // 外壳深棕皮革边沿（贴合吉他琴身+琴颈曲率！）
      const outerCase = [
        [360, 455], [470, 322], [685, 308], [860, 365], [1045, 398], [1565, 398],
        [1595, 505], [1565, 612], [1045, 612], [860, 645], [685, 702], [470, 688], [360, 555]
      ];
      handWash(ctx, outerCase, ["#3B2638", "#261724"], ["#543850"], rand, { step: 24, wobble: 0.45, clouds: 4 });
      handStroke(ctx, outerCase, "#1A0F19", 4.5, rand, true, 0.3);
      // 奢柔贴身紫绒凹槽内衬
      const velvet = [
        [392, 466], [488, 352], [680, 340], [855, 392], [1035, 424], [1535, 424],
        [1560, 505], [1535, 586], [1035, 586], [855, 618], [680, 670], [488, 658], [392, 544]
      ];
      handWash(ctx, velvet, ["#8256A8", "#5E3882"], ["#A378CA", "#442466"], rand, { step: 20, wobble: 0.5, clouds: 7 });
      handStroke(ctx, velvet, "#3B1E58", 3.2, rand, true, 0.3);
      // 金色盒扣微光
      for (const [kx, ky] of [[680, 320], [1260, 404], [680, 690], [1260, 606]]) {
        ctx.fillStyle = "#E6BF6E"; ctx.fillRect(kx - 16, ky - 7, 32, 14);
        ctx.strokeStyle = "#6E5224"; ctx.lineWidth = 2; ctx.strokeRect(kx - 16, ky - 7, 32, 14);
      }
      if (C && C.drawWatercolorGuitar) {
        ctx.save(); ctx.translate(780, 505);
        C.drawWatercolorGuitar(ctx, rand, 0.001, 6.4);
        ctx.restore();
      }
    } else if (mode === "cloud_highfive") {
      // 跨时空奇迹名场面（严格致敬参考图#4「做朋友我没给你丢脸」！）
      const p = opts.progress != null ? clamp01(opts.progress) : 1;
      const k = easeOutBack(p);
      // 温柔水彩浅天蓝 + 暖金晨曦水彩晕染云底（复刻参考图绝美冷压水彩纸底感！）
      ctx.fillStyle = "#F6F0E4"; ctx.fillRect(0, 0, W, H);
      softGlow(ctx, 960, 495, 760, 460, "rgba(176, 222, 236, 0.68)", "rgba(202, 232, 240, 0.28)");
      softGlow(ctx, 960, 460, 420, 320, "rgba(255, 228, 165, 0.42)");

      // 柔软水彩云朵底边
      const cRand = makeRng(20250404);
      for (const [cx, cy, r] of [[240, 820, 195], [520, 860, 210], [840, 895, 235], [1160, 885, 225], [1460, 855, 205], [1720, 820, 190]]) {
        softGlow(ctx, cx, cy, r, r * 0.65, "rgba(255, 250, 240, 0.85)");
      }

      const palmX = 960, palmY = 602;
      const zhaoReachX = lerp(874, palmX - 9, k);
      const xueReachX = lerp(1046, palmX + 9, k);
      const reachY = lerp(642, palmY, k);

      if (C) {
        C.drawCharacter(ctx, "zhao", {
          x: 814, y: 808, scale: 2.18,
          outfit: "corduroy", facing: "right34",
          pose: "high_five_right", expr: p > 0.7 ? "happy_open" : "calm",
          handTargetR: { x: zhaoReachX, y: reachY },
          poleR: { x: 40, y: -44 },
          handModeR: p > 0.35 ? "highfive_palm" : "relax",
          progress: p, stepped12: true, time: t,
          rimLight: "rgba(255, 232, 165, 0.34)", rimDir: "right",
          contactShadowAlpha: 0.22, seedOffset: 705
        });
        C.drawCharacter(ctx, "xue", {
          x: 1106, y: 808, scale: 2.18,
          outfit: "stage", facing: "left34",
          pose: "high_five_left", prop: "guitar_play", expr: p > 0.7 ? "excited" : "calm",
          handTargetL: { x: xueReachX, y: reachY },
          poleL: { x: -40, y: -44 },
          handModeL: p > 0.35 ? "highfive_palm" : "relax",
          progress: p, stepped12: true, time: t,
          rimLight: "rgba(255, 232, 165, 0.34)", rimDir: "left",
          contactShadowAlpha: 0.22, seedOffset: 706
        });
      }

      // 掌心相触绽放的跨时空金色水彩星光涟漪！
      if (p > 0.72) {
        const sp = smoothstep(0.72, 0.96, p);
        softGlow(ctx, palmX, palmY, 155 * sp, 155 * sp, `rgba(255, 230, 148, ${(0.68 * sp).toFixed(3)})`, "rgba(255, 198, 102, 0.14)");
        ctx.save();
        ctx.strokeStyle = `rgba(255, 245, 204, ${(0.88 * sp).toFixed(3)})`;
        ctx.lineWidth = 3.2; ctx.lineCap = "round";
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + t * 0.4;
          ctx.beginPath();
          ctx.moveTo(palmX + Math.cos(a) * 26, palmY + Math.sin(a) * 26);
          ctx.lineTo(palmX + Math.cos(a) * (48 + 26 * sp), palmY + Math.sin(a) * (48 + 26 * sp));
          ctx.stroke();
        }
        ctx.restore();
      }

      // 飘浮金色星光微尘
      for (let i = 0; i < 32; i++) {
        const px = 220 + cRand() * 1480 + Math.sin(t + i) * 24;
        const py = 120 + ((cRand() * 720 - t * 18) % 720 + 720) % 720;
        ctx.fillStyle = `rgba(255, 218, 128, ${(0.34 + 0.42 * Math.abs(Math.sin(t * 1.6 + i))).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(px, py, 2.5 + cRand() * 3.2, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // mode === "end_card"：03:16.10 -> 03:19.05 升级为全部 23 张珍贵照片与参考图环绕的致敬回忆墙！
      const P = global.MVPhotosV4;
      if (P && P.renderClosingPhotoGallery) {
        P.renderClosingPhotoGallery(ctx, opts);
      } else {
        ctx.fillStyle = "#FAF3E4"; ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
      return;
    }

    ctx.restore();
    applyPaperFinish(ctx, 0.36);
  }

  // 注册扩展世界到 MVScenesV4 命名空间！
  Object.assign(S, {
    renderBackstageDesk,
    renderRehearsalStudio,
    renderCityRainCommute,
    renderHsrStationCabin,
    renderLanternNewYear,
    renderMacroAndFinale
  });
})(typeof window !== "undefined" ? window : globalThis);
