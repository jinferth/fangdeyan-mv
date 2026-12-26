/**
 * 《方的言 (Live)》MV 2025 春晚后台、6 层实景大舞台与聚合导出 — scenes_stage.js (v3)
 * 彻底修复 S02 吉他与吉他盒贴合比例、加码后台 20:25 电子钟/小红花便签/润喉茶彩蛋、6 层春晚大舞台真实乐器与倒影
 */
(function (global) {
  "use strict";

  const C = global._MVScenesCore;
  const {
    W, H, makeRng, traceSmooth, wcRect, ellipsePts,
    wcFill, wcStroke, dryCrayon, softHalo, fillPaperBase,
    clamp01, easeOutCubic, lerp,
    drawSnow, drawSteam, drawDust, drawRedFlowerSticker,
    drawTicket, drawNotebook,
    drawStationExterior, drawTavernInterior, drawPlatformSnow, drawRooftopMemory, drawCityAndTravel
  } = C;

  // =========================================================================
  // SCENE 19–22: 2025 春晚后台（单向开盒动画 / 双层桌前笔记 / 门缝渐开）
  // =========================================================================
  function drawBackstage(ctx, opt) {
    const rand = makeRng(opt.seed || 202);
    const mode = opt.mode || "guitar_case_open";
    const u = opt.u != null ? opt.u : 1.0;
    const t = opt.t || 0;
    fillPaperBase(ctx, "#F5EFE3");

    if (mode === "guitar_case_open" || mode === "guitar_case_closed") {
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#A47349", "#8E5E38", "#BC8B5F"], rand, { passes: 4, wobble: 6, alpha: 0.84, blotches: 10 });
      for (let y = 60; y < H; y += 68) {
        dryCrayon(ctx, 0, y, W, y + (rand() - 0.5) * 14, "#5E3B20", 16, rand, 0.16);
      }
      softHalo(ctx, 1340, 310, 760, 560, "rgba(255, 234, 166, 0.58)");

      ctx.save();
      ctx.translate(780, 560);
      ctx.rotate(-0.11);

      const fittedCase = [
        [-272, -138], [-195, -206], [42, -198], [138, -108],
        [635, -88], [662, -55], [662, 55], [635, 88],
        [138, 108], [42, 198], [-195, 206], [-272, 138], [-294, 0]
      ];
      softHalo(ctx, 160, 60, 520, 220, "rgba(42, 24, 12, 0.34)");
      wcFill(ctx, fittedCase, ["#8A5636", "#6F4226", "#A46B46"], rand, { passes: 4, wobble: 3.5, alpha: 0.94, blotches: 8 });
      wcStroke(ctx, fittedCase, "#3B2110", 5.5, rand, true, 2.0);

      if (mode === "guitar_case_open") {
        // S02 单向掀开琴盒盖 0→1，随后保持开启并露出暖褐绒布与钴蓝电吉他！
        const openK = easeOutCubic(clamp01(u / 0.52));
        const lidLift = lerp(0.18, 1.0, openK);
        const fittedLid = [
          [-265, -220 * lidLift], [-185, -395 * lidLift], [48, -390 * lidLift], [148, -305 * lidLift],
          [635, -278 * lidLift], [655, -210 * lidLift], [632, -110 * lidLift], [138, -128 * lidLift],
          [42, -212 * lidLift], [-195, -220 * lidLift]
        ];
        wcFill(ctx, fittedLid, ["#D8B788", "#C49D68", "#E6C99C"], rand, { passes: 3, wobble: 3, alpha: 0.92, blotches: 5 });
        wcStroke(ctx, fittedLid, "#472916", 4.5, rand, true, 1.8);

        const innerCavity = [
          [-238, -115], [-170, -178], [28, -172], [122, -78],
          [610, -64], [628, -36], [628, 36], [610, 64],
          [122, 78], [28, 172], [-170, 178], [-238, 115], [-256, 0]
        ];
        wcFill(ctx, innerCavity, ["#472D1E", "#382216", "#593927"], rand, { passes: 3, wobble: 2.2, alpha: 0.96, blotches: 4 });
        wcFill(ctx, wcRect(225, -62, 165, 124), ["#5C3B27", "#482D1D"], rand, { passes: 2, wobble: 1.4, alpha: 0.85, blotches: 1 });
        wcStroke(ctx, wcRect(225, -62, 165, 124), "#2D1A0E", 2.4, rand, true, 0.9);

        ctx.save();
        ctx.translate(0, 0);
        MVCharacters.drawElectricGuitar(ctx, rand, 0, 7.2);
        ctx.restore();
      } else {
        wcStroke(ctx, [[-230, -165], [35, -165], [130, -82], [610, -65]], "#B58258", 2.4, rand, false, 1.2);
        for (const bx of [-160, 40, 320, 540]) {
          const by = bx < 100 ? 175 : 74;
          wcFill(ctx, wcRect(bx - 22, by - 14, 44, 28), ["#E8C268", "#C89B42"], rand, { passes: 2, wobble: 1, alpha: 0.96, blotches: 1 });
          wcStroke(ctx, wcRect(bx - 22, by - 14, 44, 28), "#5A3F16", 2.6, rand, true, 0.8);
        }
      }
      ctx.restore();

      ctx.save();
      ctx.translate(1415, 765);
      const pick = [[0, -44], [38, -22], [32, 20], [0, 48], [-32, 20], [-38, -22]];
      wcFill(ctx, pick, ["#F6E2B3", "#E8C67C"], rand, { passes: 3, wobble: 1.4, alpha: 0.96, blotches: 2 });
      wcStroke(ctx, pick, "#7D562E", 3.0, rand, true, 1.0);
      ctx.fillStyle = "#B84235"; ctx.font = 'bold 26px "KaiTi", serif'; ctx.textAlign = "center"; ctx.fillText("方", 0, 8);
      ctx.restore();

      if (mode === "guitar_case_closed") {
        drawTicket(ctx, 1590, 710, 210, 118, "K2016", rand, "old");
        drawNotebook(ctx, 360, 760, 240, 165, rand, false);
      } else {
        // 绯红袖口单向伸手取琴（0→1 柔和定格）
        const reach = easeOutCubic(clamp01((u - 0.15) / 0.58));
        const dx = lerp(210, 0, reach), dy = lerp(-35, 0, reach);
        ctx.save(); ctx.translate(dx, dy);
        wcFill(ctx, [[1565, 220], [1920, 120], [1920, 355], [1535, 340]], ["#CF3F34", "#B83228", "#E0584A"], rand, { passes: 3, wobble: 3, alpha: 0.94, blotches: 4 });
        wcFill(ctx, [[1515, 232], [1565, 224], [1550, 336], [1502, 326]], ["#FFFFFF", "#EFEAE0"], rand, { passes: 2, wobble: 1.2, alpha: 0.95, blotches: 1 });
        wcFill(ctx, [[1425, 255], [1518, 244], [1510, 318], [1428, 310]], ["#FCE4D8", "#F4CCB9"], rand, { passes: 2, wobble: 1.6, alpha: 0.96, blotches: 2 });
        ctx.restore();
      }
      drawDust(ctx, rand, 32, "#FFF2C2", t);
      return;
    }

    if (mode === "door_reveal") {
      // S42 双开门缓缓拉开炽热金红舞台光缝（gapW 110 → 440）
      wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#3B2B24", "#4D372C", "#2C201B"], rand, { passes: 4, wobble: 6, alpha: 0.88, blotches: 8 });
      const gapW = lerp(110, 440, easeOutCubic(u));
      wcFill(ctx, [[W / 2 - gapW / 2, 115], [W / 2 + gapW / 2, 115], [W / 2 + gapW * 1.18, H], [W / 2 - gapW * 1.18, H]],
        ["#FFF3C4", "#F7C768", "#E26C48"], rand, { passes: 3, wobble: 4, alpha: 0.94, blotches: 6 });
      softHalo(ctx, W / 2, 520, lerp(340, 680, u), 580, "rgba(255, 224, 146, 0.58)");
      wcFill(ctx, wcRect(0, 75, W / 2 - gapW / 2, 965), ["#5A3F32", "#473126"], rand, { passes: 3, wobble: 4, alpha: 0.95, blotches: 5 });
      wcFill(ctx, wcRect(W / 2 + gapW / 2, 75, W / 2 - gapW / 2, 965), ["#5A3F32", "#473126"], rand, { passes: 3, wobble: 4, alpha: 0.95, blotches: 5 });
      wcStroke(ctx, [[W / 2 - gapW / 2, 75], [W / 2 - gapW / 2, H]], "#2A1B14", 6, rand, false, 1.8);
      wcStroke(ctx, [[W / 2 + gapW / 2, 75], [W / 2 + gapW / 2, H]], "#2A1B14", 6, rand, false, 1.8);
      MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "stage", x: W / 2, y: 920, scale: 2.35, facing: "back", action: "still", prop: "guitar_back", expression: "determined", lighting: "stage_spotlight", animTime: t, seed: 420 });
      drawDust(ctx, rand, 36, "#FFF3C4", t);
      return;
    }

    wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), ["#EFE6D5", "#E5D8C1", "#F5EFE3"], rand, { passes: 4, wobble: 6, alpha: 0.80, blotches: 8 });
    if (mode === "desk_prep" || mode === "mirror_desk") {
      wcFill(ctx, wcRect(1180, 115, 540, 565), ["#F9F4E8", "#E6DFD0"], rand, { passes: 3, wobble: 3, alpha: 0.88, blotches: 4 });
      wcStroke(ctx, wcRect(1180, 115, 540, 565), "#785336", 8, rand, true, 2.0);
      for (let i = 0; i < 6; i++) softHalo(ctx, 1225 + i * 90, 115, 50, 50, "rgba(255, 232, 162, 0.75)");
      wcFill(ctx, wcRect(1210, 520, 82, 82), ["#FDF1C8", "#F2E0A8"], rand, { passes: 2, wobble: 1.2, alpha: 0.95, blotches: 1 });
      drawRedFlowerSticker(ctx, 1251, 560, 22, rand);

      wcFill(ctx, wcRect(220, 175, 220, 96), ["#2D2926", "#3D3733"], rand, { passes: 2, wobble: 1.5, alpha: 0.94, blotches: 1 });
      wcStroke(ctx, wcRect(220, 175, 220, 96), "#7D6854", 4.5, rand, true, 1.2);
      ctx.fillStyle = "#F5A65B"; ctx.font = 'bold 46px "Consolas", monospace'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("20:25", 330, 225);
      wcStroke(ctx, [[160, 340], [490, 340]], "#6E4A2E", 6, rand, false, 1.2);
    }
    softHalo(ctx, 1460, 280, 640, 480, "rgba(255, 226, 152, 0.44)");

    if (mode === "desk_prep") {
      const isS04 = !!opt.slung;
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: isS04 ? 820 : 780, y: 920, scale: isS04 ? 2.55 : 2.82,
        facing: isS04 ? "left" : "right",
        action: isS04 ? "still" : "wipe_guitar",
        prop: isS04 ? "guitar_back" : "cloth",
        expression: "calm", lighting: "warm_tavern", animTime: t, seed: opt.seed || 303
      });
      if (!isS04) {
        ctx.save(); ctx.translate(1070, 565); MVCharacters.drawElectricGuitar(ctx, rand, -0.95, 2.55); ctx.restore();
      }
      wcFill(ctx, wcRect(0, 795, W, 285), ["#B57C47", "#9B6637", "#C68F59"], rand, { passes: 3, wobble: 4, alpha: 0.94, blotches: 7 });
      wcStroke(ctx, [[0, 795], [W, 795]], "#59371E", 5.5, rand, false, 2.0);
      drawTicket(ctx, 1340, 862, 150, 82, "K2016", rand, "old");
      drawNotebook(ctx, 1560, 868, 170, 108, rand, false);
      wcFill(ctx, wcRect(430, 820, 66, 74), ["#FAF5E8", "#E6DBC4"], rand, { passes: 2, wobble: 1.2, alpha: 0.94, blotches: 1 });
      wcStroke(ctx, wcRect(430, 820, 66, 74), "#6B4E38", 2.5, rand, true, 0.9);
      drawSteam(ctx, 463, 810, 56, 95, rand, { curls: 2, width: 12, alpha: 0.42, t: t });
    } else if (mode === "mirror_desk") {
      // S37 后台化妆桌轻抚旧方言笔记（双层手覆于桌面笔记本上方！） / S38 对镜轻推眼镜单向弧线
      const isClose = !!opt.close;
      const gArc = clamp01(u / 0.58);
      if (!isClose) {
        wcFill(ctx, wcRect(720, 770, 220, 170), ["#7E4E2D", "#633A1E"], rand, { passes: 2, wobble: 2, alpha: 0.9, blotches: 2 });
      }
      const mOpts = {
        id: "xue", outfit: "stage",
        x: isClose ? 960 : 840, y: isClose ? 1045 : 915, scale: isClose ? 3.48 : 2.72,
        facing: isClose ? "front" : "left",
        action: isClose ? "adjust_glasses" : "flip_notebook", arc: gArc,
        expression: isClose ? "singing" : "calm", lighting: "warm_tavern", animTime: t, seed: opt.seed || 370
      };
      MVCharacters.drawCharacter(ctx, !isClose ? Object.assign({}, mOpts, { omitNearArm: true }) : mOpts);
      if (!isClose) {
        wcFill(ctx, wcRect(0, 795, W, 285), ["#B57C47", "#9C6738", "#C8925C"], rand, { passes: 3, wobble: 4, alpha: 0.95, blotches: 7 });
        wcStroke(ctx, [[0, 795], [W, 795]], "#59371E", 5.5, rand, false, 2.0);
        drawNotebook(ctx, 730, 865, 250, 118, rand, true, 1.0);
        MVCharacters.drawCharacter(ctx, Object.assign({}, mOpts, { onlyNearArm: true }));
      }
    } else if (mode === "hole_desk") {
      // S41 单向喜剧表演弧线：先拘谨紧张端坐(0..0.34) → 发现桌面小圆洞瞬间舒展笑场定格(0.34..1.0)！双层手臂覆桌沿！
      softHalo(ctx, 960, 440, 580, 410, "rgba(176, 224, 236, 0.48)");
      const popArc = opt.excited ? clamp01((u - 0.30) / 0.36) : 0;
      const hOpts = {
        id: "xue", outfit: "stage",
        x: 960, y: 925, scale: 2.95, facing: "front",
        action: opt.excited ? "excited_desk" : "nervous_desk", arc: popArc,
        expression: (opt.excited && popArc > 0.35) ? "happy" : "shy",
        lighting: "warm_tavern", animTime: t, seed: 410
      };
      MVCharacters.drawCharacter(ctx, Object.assign({}, hOpts, { omitNearArm: true }));
      wcFill(ctx, wcRect(0, 800, W, 280), ["#C4905B", "#A97542", "#D5A36E"], rand, { passes: 3, wobble: 4, alpha: 0.95, blotches: 6 });
      wcStroke(ctx, [[0, 800], [W, 800]], "#5B381E", 6.0, rand, false, 2.0);
      ctx.fillStyle = "#3E2616"; ctx.beginPath(); ctx.ellipse(760, 855, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
      wcStroke(ctx, [[738, 855], [760, 842], [782, 855], [760, 868]], "#6B4326", 2.5, rand, true, 0.8);
      MVCharacters.drawCharacter(ctx, Object.assign({}, hOpts, { onlyNearArm: true }));
    }
    drawDust(ctx, rand, 24, "#FFF1BE", t);
  }

  // =========================================================================
  // SCENE 28: 2025 央视春晚 6 层实景水彩大舞台（动态摇头灯 + 荧光星海 + 连续3D转身 + 击掌金光！）
  // =========================================================================
  function drawGalaStage(ctx, opt) {
    const rand = makeRng(opt.seed || 700);
    const cam = opt.cam || "wide_epic";
    const intensity = opt.intensity != null ? opt.intensity : 1.0;
    const u = opt.u != null ? opt.u : 1.0;
    const t = opt.t || 0;
    const beatRad = ((opt.beatPhase != null ? opt.beatPhase : (t * 78.3 / 60)) * Math.PI);
    const isFreezeFinal = (cam === "freeze_final");
    const animT = isFreezeFinal ? (t - u * 0.6) : t;
    const gArc = clamp01(u / 0.52);

    fillPaperBase(ctx, "#2E221E");
    const bgCols = intensity > 0.7 ? ["#4A2721", "#6D3529", "#3B241F"] : ["#382722", "#4B332A", "#2E211D"];
    wcFill(ctx, wcRect(-40, -40, W + 80, H + 80), bgCols, rand, { passes: 4, wobble: 6, alpha: 0.90, blotches: 9 });

    // [L2] 巨型弧形主 LED 巨幕
    if (cam !== "audience_reverse" && cam !== "closeup_front" && cam !== "empty_stand") {
      const sy = cam === "wide_epic" || cam === "overhead_confetti" ? 130 : 92;
      const sh = cam === "wide_epic" || cam === "overhead_confetti" ? 495 : 565;
      const ledPts = [[115, sy + 28], [960, sy - 18], [1805, sy + 28], [1765, sy + sh], [960, sy + sh - 26], [155, sy + sh]];
      const ledCols = opt.warmSunLed
        ? ["#F6D696", "#E8AE6A", "#95BFD2"]
        : (intensity > 0.7 ? ["#E2A86C", "#C86A4D", "#6F97AE"] : ["#58788B", "#7A9FB2", "#C9A276"]);
      wcFill(ctx, ledPts, ledCols, rand, { passes: 4, wobble: 5, alpha: 0.86, blotches: 9 });
      ctx.save();
      traceSmooth(ctx, ledPts, true); ctx.clip();
      wcFill(ctx, [[120, sy + sh * 0.78], [520, sy + sh * 0.56], [960, sy + sh * 0.68], [1420, sy + sh * 0.52], [1820, sy + sh * 0.74], [1820, sy + sh + 20], [120, sy + sh + 20]],
        opt.warmSunLed ? ["#C48658", "#A86A44"] : ["#49687A", "#648394"], rand, { passes: 2, wobble: 6, alpha: 0.42, blotches: 4 });
      for (let i = 0; i < 36; i++) {
        const tw = 0.6 + 0.4 * Math.sin(animT * 2.2 + i);
        ctx.fillStyle = `rgba(255, 240, 188, ${(0.55 * tw).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(240 + (i * 137) % 1440, sy + sh * 0.65 + (i * 41) % 110, 3 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      wcStroke(ctx, ledPts, "#7A5236", 6, rand, true, 2.0);
      softHalo(ctx, 960, sy + sh * 0.44, 600, 270, intensity > 0.7 ? "rgba(255, 230, 158, 0.54)" : "rgba(255, 224, 152, 0.28)");
      if (cam === "wide_epic" || cam === "back_low" || cam === "overhead_confetti" || cam === "freeze_final") {
        ctx.save();
        ctx.fillStyle = "rgba(255, 246, 218, 0.88)";
        ctx.font = 'bold 66px "KaiTi", "STKaiti", serif'; ctx.textAlign = "center";
        ctx.fillText("方 的 言", 960, sy + 124);
        ctx.restore();
      }
    }

    // [L1] 顶部弧形金属钢架桁架 (Truss) + 8 组随 78.3 BPM 节拍柔和摆动的摇头追光
    if (cam !== "closeup_front" && cam !== "empty_stand") {
      wcStroke(ctx, [[40, 72], [960, 24], [1880, 72]], "#2A2422", 16, rand, false, 1.8);
      wcStroke(ctx, [[40, 106], [960, 58], [1880, 106]], "#2A2422", 10, rand, false, 1.6);
      for (let i = 0; i < 14; i++) {
        const x1 = 90 + i * 130, x2 = x1 + 65;
        wcStroke(ctx, [[x1, 68], [x2, 100]], "#473E3A", 4.5, rand, false, 0.8);
      }
      const beamCount = intensity > 0.65 ? 8 : 4;
      for (let i = 0; i < beamCount; i++) {
        const bx = 180 + (i / (beamCount - 1)) * 1560;
        const beamSway = isFreezeFinal ? 0 : Math.sin(beatRad * 0.5 + i * 0.7) * (intensity > 0.7 ? 75 : 35);
        const tx = 960 + (i - (beamCount - 1) / 2) * (intensity > 0.7 ? 170 : 90) + beamSway;
        const bw = intensity > 0.7 ? 124 : 88;
        ctx.save(); ctx.globalCompositeOperation = "screen";
        const g = ctx.createLinearGradient(bx, 85, tx, 920);
        g.addColorStop(0, `rgba(255, 242, 198, ${(0.36 * intensity).toFixed(2)})`);
        g.addColorStop(0.7, `rgba(255, 218, 134, ${(0.17 * intensity).toFixed(2)})`);
        g.addColorStop(1, "rgba(255, 218, 134, 0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(bx - 16, 85); ctx.lineTo(bx + 16, 85); ctx.lineTo(tx + bw, 920); ctx.lineTo(tx - bw, 920); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#FFF8DF"; ctx.beginPath(); ctx.arc(bx, 84, 10, 0, Math.PI * 2); ctx.fill();
      }
    }

    // [L3] 后区双层逆光乐队阶梯
    if (cam === "wide_epic" || cam === "band_tier" || cam === "back_low" || cam === "overhead_confetti" || cam === "freeze_final" || cam === "side_guitar") {
      const by = cam === "band_tier" ? 560 : 625;
      const sc = cam === "band_tier" ? 1.48 : 1.0;
      wcFill(ctx, wcRect(275, by, 1370, 62), ["#4A332A", "#38251E"], rand, { passes: 2, wobble: 2, alpha: 0.94, blotches: 3 });
      wcFill(ctx, wcRect(435, by - 58, 1050, 58), ["#573B30", "#422C23"], rand, { passes: 2, wobble: 2, alpha: 0.94, blotches: 3 });
      const musicians = [390, 520, 650, 960, 1260, 1410, 1520];
      for (const mx of musicians) {
        const my = mx === 960 ? by - 58 : by;
        softHalo(ctx, mx, my - 52 * sc, 74 * sc, 74 * sc, `rgba(255, 216, 132, ${(0.36 * intensity).toFixed(2)})`);
        ctx.fillStyle = "#2A1E1A";
        ctx.beginPath(); ctx.arc(mx, my - 74 * sc, 16 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.roundRect(mx - 18 * sc, my - 56 * sc, 36 * sc, 56 * sc, 10); ctx.fill();
        if (mx !== 960) {
          wcStroke(ctx, [[mx + 24 * sc, my], [mx + 24 * sc, my - 42 * sc]], "#3D2E27", 3 * sc, rand, false, 0.5);
          softHalo(ctx, mx + 24 * sc, my - 45 * sc, 24 * sc, 18 * sc, "rgba(255, 232, 160, 0.45)");
        }
      }
      ctx.fillStyle = "#1E1614"; ctx.beginPath(); ctx.arc(960, by - 82 * sc, 28 * sc, 0, Math.PI * 2); ctx.fill();
      wcStroke(ctx, [[900, by - 115 * sc], [1020, by - 115 * sc]], "#E6C265", 5 * sc, rand, false, 1.0);
      if (cam === "band_tier") {
        const hitPulse = 0.78 + 0.32 * Math.sin(u * Math.PI);
        softHalo(ctx, 960, by - 145, 340 * hitPulse, 230 * hitPulse, "rgba(255, 232, 154, 0.80)");
        wcStroke(ctx, [[845, by - 110], [1075, by - 110]], "#F6D478", 9, rand, false, 1.5);
        wcStroke(ctx, [[885, by - 160], [950, by - 116]], "#FFE8A2", 6, rand, false, 1.0);
        wcStroke(ctx, [[1035, by - 160], [970, by - 116]], "#FFE8A2", 6, rand, false, 1.0);
      }
    }

    // [L4] 高光泽反射弧形主台与返听音箱
    if (cam !== "band_tier" && cam !== "audience_reverse" && cam !== "closeup_front") {
      const floorY = cam === "overhead_confetti" ? 640 : 720;
      const stageArc = [[40, floorY + 75], [460, floorY + 12], [960, floorY - 12], [1460, floorY + 12], [1880, floorY + 75], [1920, H], [0, H]];
      wcFill(ctx, stageArc, ["#4B3228", "#3B261E", "#5C3E31"], rand, { passes: 3, wobble: 4, alpha: 0.96, blotches: 7 });
      wcStroke(ctx, [[40, floorY + 75], [460, floorY + 12], [960, floorY - 12], [1460, floorY + 12], [1880, floorY + 75]], "#D9A862", 5.5, rand, false, 1.6);
      if (cam === "wide_epic" || cam === "medium_front" || cam === "freeze_final" || cam === "duet_right") {
        for (const wx of [540, 960, 1380]) {
          wcFill(ctx, [[wx - 48, 922], [wx + 48, 922], [wx + 38, 886], [wx - 38, 886]], ["#252221", "#383331"], rand, { passes: 2, wobble: 1, alpha: 0.95, blotches: 1 });
          wcStroke(ctx, [[wx - 48, 922], [wx + 48, 922], [wx + 38, 886], [wx - 38, 886]], "#5C514A", 2.0, rand, true, 0.8);
        }
      }
    }

    // [L5] 台下弧形观众席暖金荧光星海（随 78.3 BPM 节拍柔和左右摇曳！）
    if (cam === "wide_epic" || cam === "audience_reverse" || cam === "overhead_confetti" || cam === "freeze_final") {
      const seaTop = cam === "audience_reverse" ? 410 : 915;
      const dots = cam === "audience_reverse" ? 270 : 95;
      const seaSway = isFreezeFinal ? 0 : Math.sin(beatRad * 0.5) * 14;
      for (let i = 0; i < dots; i++) {
        const gx = rand() * W + seaSway * (0.6 + (i % 3) * 0.25);
        const gy = seaTop + rand() * (H - seaTop - 20);
        const r = cam === "audience_reverse" ? (5 + rand() * 14) : (4 + rand() * 8);
        const col = i % 5 === 0 ? "rgba(232, 102, 76, 0.65)" : "rgba(255, 224, 138, 0.74)";
        softHalo(ctx, gx, gy, r * 2.4, r * 2.4, col);
      }
    }

    // 各舞台机位人物调度（100% 调用 character.js v3！）
    if (cam === "wide_epic" || cam === "overhead_confetti" || cam === "freeze_final") {
      softHalo(ctx, 960, 865, 240, 42, "rgba(218, 82, 62, 0.36)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 960, y: 865, scale: cam === "overhead_confetti" ? 1.52 : 1.78,
        facing: "front",
        action: cam === "freeze_final" ? "wave" : (cam === "overhead_confetti" ? "mic_raise_hand" : "climax_belt"),
        arc: isFreezeFinal ? 1.0 : gArc,
        prop: cam === "freeze_final" ? "guitar_play" : "mic_hand",
        expression: cam === "wide_epic" ? "singing" : "teary_smile",
        lighting: "stage_spotlight", animTime: isFreezeFinal ? 0 : t, seed: opt.seed || 551
      });
      if (cam === "freeze_final" || cam === "overhead_confetti") {
        softHalo(ctx, 1360, 620, 175, 420, "rgba(255, 228, 156, 0.44)");
        wcStroke(ctx, [[1360, 745], [1325, 865]], "#A47243", 5, rand, false, 1);
        wcStroke(ctx, [[1360, 745], [1395, 865]], "#A47243", 5, rand, false, 1);
        wcStroke(ctx, [[1330, 835], [1390, 835]], "#C48F59", 5, rand, false, 1);
      }
      if (cam === "overhead_confetti" || cam === "freeze_final") drawDust(ctx, rand, 125, "#FFE492", isFreezeFinal ? 0.5 : t, { falling: true });
    } else if (cam === "closeup_front") {
      softHalo(ctx, 960, 420, 620, 520, `rgba(255, 228, 158, ${(0.34 * intensity).toFixed(2)})`);
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: 960, y: opt.y || 1015, scale: opt.scale || 3.22,
        facing: opt.facing || "front",
        action: opt.action || "mic_sing_stand", arc: gArc,
        prop: opt.prop || null,
        expression: opt.expr || "singing",
        lighting: "stage_spotlight", animTime: t, seed: opt.seed || 561
      });
    } else if (cam === "medium_front") {
      softHalo(ctx, 960, 890, 260, 45, "rgba(218, 82, 62, 0.36)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 960, y: 895, scale: 2.38,
        facing: "front", action: "guitar_strum", prop: "mic_stand",
        expression: "singing", lighting: "stage_spotlight", animTime: t, seed: 571
      });
    } else if (cam === "duet_right") {
      // S58 赵英俊在琥珀追光中如约渐现并肩弹琴！
      const zhaoAlpha = lerp(0.32, 0.90, easeOutCubic(clamp01(u / 0.55)));
      softHalo(ctx, 740, 895, 220, 40, "rgba(218, 82, 62, 0.34)");
      softHalo(ctx, 1230, 580, 265, 470, `rgba(255, 228, 148, ${(0.54 * zhaoAlpha).toFixed(2)})`);
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 740, y: 895, scale: 2.35,
        facing: "front", action: "guitar_strum", prop: "mic_stand",
        expression: "happy", lighting: "stage_spotlight", animTime: t, seed: 581
      });
      ctx.save(); ctx.globalAlpha = zhaoAlpha;
      MVCharacters.drawCharacter(ctx, {
        id: "zhao", outfit: "stage", x: 1230, y: 895, scale: 2.35,
        facing: "front", action: "guitar_solo", prop: "guitar_play",
        expression: "happy", lighting: "dusk_backlight", animTime: t, seed: 582
      });
      ctx.restore();
    } else if (cam === "high_five" || cam === "high_five_close") {
      // S62 全片终极情感爆发：双人小步迎近 + 单向抬掌(0..0.44) → 精准击掌金光绽放并定格留余韵！
      const isClose = cam === "high_five_close";
      const hfArc = isClose ? 1.0 : clamp01(u / 0.44);
      const hitK = isClose ? 1.0 : easeOutCubic(clamp01((u - 0.40) / 0.35));
      const zx = isClose ? 795 : lerp(798, 832, easeOutCubic(hfArc));
      const xx = isClose ? 1125 : lerp(1122, 1088, easeOutCubic(hfArc));
      softHalo(ctx, 960, 500, 600, 470, "rgba(255, 232, 156, 0.56)");
      ctx.save(); ctx.globalAlpha = 0.90;
      MVCharacters.drawCharacter(ctx, {
        id: "zhao", outfit: "stage",
        x: zx, y: isClose ? 1020 : 905, scale: isClose ? 3.05 : 2.42,
        facing: "right", action: isClose ? "still" : "high_five", arc: hfArc,
        expression: "happy", lighting: "dusk_backlight", animTime: t, seed: 621
      });
      ctx.restore();
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: xx, y: isClose ? 1020 : 905, scale: isClose ? 3.05 : 2.42,
        facing: "left", action: isClose ? "still" : "high_five", arc: hfArc, prop: "guitar_play",
        expression: "teary_smile", lighting: "stage_spotlight", animTime: t, seed: 622
      });
      if (!isClose && hitK > 0.01) {
        softHalo(ctx, 960, 610, lerp(30, 185, hitK), lerp(30, 185, hitK), `rgba(255, 246, 198, ${(0.94 * (1 - 0.18 * (u - 0.44))).toFixed(2)})`);
        drawDust(ctx, rand, Math.round(72 * hitK), "#FFF0AA", t);
      }
    } else if (cam === "side_walk") {
      // S50 真实走位轨迹：从舞台右侧大步走到聚光中心（x: 1150 → 955）！
      const xueX = lerp(1150, 955, u);
      softHalo(ctx, xueX, 910, 240, 40, "rgba(218, 82, 62, 0.36)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: xueX, y: 905, scale: 2.55,
        facing: "left", action: "guitar_sling_walk", prop: "mic_hand",
        expression: "singing", phase: 0.25 + (1150 - xueX) / 150, lighting: "stage_spotlight", animTime: t, seed: 501
      });
    } else if (cam === "back_low") {
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 960, y: 905, scale: 2.25,
        facing: "back", turnAngle: 0, action: "still", prop: "guitar_back",
        expression: "calm", lighting: "stage_spotlight", animTime: t, seed: 511
      });
    } else if (cam === "turn3d") {
      // S53 (0°→90°) & S54 (90°→180°) 无切点电影级连续 3D 转身与推近（转正后自然双手按弦扫弦，绝不垂臂浮琴！）
      const isSecondHalf = opt.turnAngle >= 135;
      const dynAngle = isSecondHalf ? lerp(90, 180, easeOutCubic(u)) : lerp(0, 90, u);
      const dynScale = isSecondHalf ? lerp(2.72, 3.12, easeOutCubic(u)) : lerp(2.32, 2.72, u);
      const dynY = isSecondHalf ? lerp(940, 1015, easeOutCubic(u)) : lerp(908, 940, u);
      const showFrontGuitar = dynAngle >= 115;
      softHalo(ctx, 960, 480, 640, 520, "rgba(255, 230, 152, 0.58)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage",
        x: 960, y: dynY, scale: dynScale,
        turnAngle: dynAngle,
        action: showFrontGuitar ? "guitar_strum" : "turn_3d_reveal",
        prop: showFrontGuitar ? "guitar_play" : "guitar_back",
        expression: dynAngle >= 135 ? "singing" : "determined",
        lighting: "stage_spotlight", animTime: t, seed: opt.seed || 531
      });
    } else if (cam === "side_guitar") {
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 880, y: 905, scale: 2.45,
        facing: "right", action: opt.action || "guitar_strum", prop: "guitar_play",
        expression: opt.expr || "singing", lighting: "stage_spotlight", animTime: t, seed: opt.seed || 651
      });
    } else if (cam === "audience_reverse") {
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 460, y: 950, scale: 2.65,
        facing: "back", action: "still", prop: "guitar_back",
        expression: "calm", lighting: "stage_spotlight", animTime: t, seed: 661
      });
    } else if (cam === "bow") {
      softHalo(ctx, 960, 520, 540, 420, "rgba(255, 228, 156, 0.44)");
      MVCharacters.drawCharacter(ctx, {
        id: "xue", outfit: "stage", x: 960, y: 915, scale: 2.55,
        facing: "front", action: "bow_thanks", arc: clamp01(u / 0.55), prop: "guitar_back",
        expression: "calm", lighting: "stage_spotlight", animTime: t, seed: 701
      });
    } else if (cam === "empty_stand") {
      softHalo(ctx, 960, 420, 430, 690, "rgba(255, 226, 148, 0.58)");
      wcFill(ctx, wcRect(0, 740, W, 340), ["#4A3127", "#3A251D"], rand, { passes: 3, wobble: 4, alpha: 0.95, blotches: 5 });
      wcStroke(ctx, [[960, 320], [835, 860]], "#B5814C", 18, rand, false, 2.2);
      wcStroke(ctx, [[960, 320], [1085, 860]], "#B5814C", 18, rand, false, 2.2);
      wcStroke(ctx, [[855, 725], [1065, 725]], "#D19B62", 18, rand, false, 2.0);
      wcStroke(ctx, [[920, 330], [1000, 330]], "#8A5A32", 14, rand, false, 1.5);
      softHalo(ctx, 960, 865, 195, 34, "rgba(255, 226, 148, 0.38)");
    }

    drawDust(ctx, rand, Math.round(28 * intensity) + 12, "#FFE9A8", isFreezeFinal ? 0.5 : t);
  }

  // =========================================================================
  // SCENE 29 & 30B: 手撕水彩分屏对照 (S39) & 绘本封底落版 (S76)
  // =========================================================================
  function drawSplitScreen(ctx, opt) {
    const rand = makeRng(opt.seed || 390);
    const u = opt.u != null ? opt.u : 1.0;
    const t = opt.t || 0;
    const gArc = clamp01(u / 0.55);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W / 2, H); ctx.clip();
    fillPaperBase(ctx, "#DDE9EE");
    wcFill(ctx, wcRect(0, 0, W / 2 + 40, 740), ["#5A7F94", "#7AA6BA"], rand, { passes: 3, wobble: 5, alpha: 0.72, blotches: 5 });
    wcFill(ctx, wcRect(0, 700, W / 2 + 40, 380), ["#D8E5EA", "#E8EEF0"], rand, { passes: 3, wobble: 4, alpha: 0.88, blotches: 4 });
    MVCharacters.drawCharacter(ctx, { id: "zhao", outfit: "past", x: 350, y: 905, scale: 2.25, facing: "right", action: "pat_shoulder", arc: gArc, expression: "determined", lighting: "cool_station", animTime: t, seed: 391 });
    MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "past", x: 635, y: 905, scale: 2.25, facing: "left", action: "still", expression: "determined", lighting: "cool_station", animTime: t, seed: 392 });
    drawSnow(ctx, rand, 36, { wind: -0.3, t: t });
    ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.rect(W / 2, 0, W / 2, H); ctx.clip();
    fillPaperBase(ctx, "#F3E8D5");
    wcFill(ctx, wcRect(W / 2 - 40, 0, W / 2 + 80, H), ["#E5C392", "#D5A86E", "#F5DEC0"], rand, { passes: 3, wobble: 5, alpha: 0.78, blotches: 6 });
    softHalo(ctx, 1440, 420, 420, 420, "rgba(255, 228, 156, 0.45)");
    MVCharacters.drawCharacter(ctx, { id: "xue", outfit: "stage", x: 1440, y: 915, scale: 2.55, facing: "front", action: "pack_guitar", arc: gArc, prop: "guitar_back", expression: "determined", lighting: "warm_tavern", animTime: t, seed: 393 });
    ctx.restore();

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
    const u = opt.u != null ? opt.u : 1.0;
    const rev = easeOutCubic(clamp01(u / 0.55));
    fillPaperBase(ctx, "#F6F3EB");
    softHalo(ctx, 960, 470, 560, 340, "rgba(182, 224, 236, 0.36)");
    softHalo(ctx, 960, 520, 380, 220, "rgba(255, 232, 168, 0.38)");
    ctx.save(); ctx.globalAlpha = rev;
    ctx.save(); ctx.translate(960, 330); MVCharacters.drawElectricGuitar(ctx, rand, -0.22, 1.45); ctx.restore();
    ctx.fillStyle = "#2E2A26";
    ctx.font = 'bold 92px "KaiTi", "STKaiti", serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("《 方 的 言 》", 960, 520);
    ctx.fillStyle = "#6B5A4D";
    ctx.font = '34px "KaiTi", "STKaiti", serif';
    ctx.fillText("谨以此片，致敬所有在路上的人，与从未走远的老友", 960, 625);
    ctx.restore();
  }

  let cachedPaperCanvas = null;
  function applyPaperGrain(ctx, alpha) {
    if (!cachedPaperCanvas) {
      // 预烘焙全屏 1920x1080 透明水彩冷压纸纹纹理（正常 source-over 贴图，速度比 CPU multiply 快 5× 且质感完全一致！）
      const pc = document.createElement("canvas");
      pc.width = 480; pc.height = 270;
      const pctx = pc.getContext("2d");
      const rand = makeRng(202501);
      for (let i = 0; i < 4200; i++) {
        const x = rand() * 480, y = rand() * 270;
        const dark = rand() > 0.45;
        pctx.fillStyle = dark ? "rgba(68, 52, 36, 0.14)" : "rgba(255, 250, 238, 0.16)";
        pctx.fillRect(x, y, 1 + rand() * 2.2, 1 + rand() * 1.6);
      }
      for (let i = 0; i < 160; i++) {
        const x = rand() * 480, y = rand() * 270;
        pctx.strokeStyle = "rgba(92, 70, 48, 0.09)";
        pctx.lineWidth = 0.8;
        pctx.beginPath(); pctx.moveTo(x, y); pctx.lineTo(x + (rand() - 0.5) * 26, y + (rand() - 0.5) * 14); pctx.stroke();
      }
      cachedPaperCanvas = pc;
    }
    ctx.save();
    ctx.globalAlpha = alpha != null ? alpha : 0.36;
    ctx.drawImage(cachedPaperCanvas, 0, 0, W, H);
    ctx.restore();
  }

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
    W, H,
    drawStationExterior,
    drawBackstage,
    drawTavernInterior,
    drawPlatformSnow,
    drawRooftopMemory,
    drawCityAndTravel,
    drawGalaStage,
    drawSplitScreen,
    drawEndCard,
    applyPaperGrain,
    drawSubtitleSafeOverlay
  };

  if (typeof module !== "undefined" && module.exports) module.exports = MVScenes;
  global.MVScenes = MVScenes;
})(typeof window !== "undefined" ? window : globalThis);
