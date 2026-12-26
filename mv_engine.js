/**
 * 《方的言 (Live)》MV 统一单画布电影级动画、运镜、75 处混合转场与置顶字幕引擎 — mv_engine.js
 * 核心硬规范：
 *  1. 统一单画布：背景/角色/道具/粒子同画布渲染，随镜头推拉摇移严格同步运动，零边缘漏缝
 *  2. 方案 4 混合转场：按 storyboard.md / shots.js 为全部 75 处衔接匹配最自然转场
 *  3. 置顶固定字幕：动态解析 lyrics.srt，固定于底部 120px 安全区最上层，不随运镜晃动，纯手绘装饰无生僻字符
 */
(function (global) {
  "use strict";

  const W = 1920, H = 1080;
  const BPM = 78.30;
  const BEAT_OFFSET = 0.766; // librosa 首强拍基准

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function easeInOutSine(t) { t = clamp01(t); return 0.5 - 0.5 * Math.cos(Math.PI * t); }

  function parseTimestamp(str) {
    const parts = str.trim().split(":");
    if (parts.length === 2) return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
    if (parts.length === 3) return parseFloat(parts[0]) * 3600 + parseFloat(parts[1]) * 60 + parseFloat(parts[2]);
    return 0;
  }

  function parseSRT(srtText) {
    const cues = [];
    if (!srtText) return cues;
    const blocks = srtText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim().split(/\n\s*\n/);
    for (const blk of blocks) {
      const lines = blk.trim().split("\n");
      if (lines.length < 3) continue;
      const tm = lines[1].match(/(\d+:\d+:\d+[.,]\d+)\s*-->\s*(\d+:\d+:\d+[.,]\d+)/);
      if (!tm) continue;
      const toSec = (s) => {
        const clean = s.replace(",", ".");
        const p = clean.split(":");
        return parseInt(p[0], 10) * 3600 + parseInt(p[1], 10) * 60 + parseFloat(p[2]);
      };
      cues.push({
        idx: parseInt(lines[0], 10) || cues.length + 1,
        start: toSec(tm[1]),
        end: toSec(tm[2]),
        text: lines.slice(2).join(" ").trim()
      });
    }
    return cues;
  }

  // -------------------------------------------------------------------------
  // 1. 预处理 76 镜时间轴 + 运镜参数 + 75 处定制混合转场类型
  // -------------------------------------------------------------------------
  function classifyTransition(transLabel) {
    const s = transLabel || "";
    if (s.includes("无切点") || s.includes("框内平稳")) {
      return { type: "seamless", dur: 0.0 };
    }
    if (s.includes("红灯笼扫镜")) {
      return { type: "fg_lantern", dur: 0.34 };
    }
    if (s.includes("列车掠光扫镜")) {
      return { type: "fg_train_light", dur: 0.32 };
    }
    if (s.includes("白汽扫镜") || s.includes("白雾漫过") || s.includes("热气引导")) {
      return { type: "fg_steam", dur: 0.36 };
    }
    if (s.includes("立柱扫镜")) {
      return { type: "fg_pillar", dur: 0.28 };
    }
    if (s.includes("前景旅人扫镜")) {
      return { type: "fg_passerby", dur: 0.32 };
    }
    if (s.includes("波浪回忆框") || s.includes("水彩框边")) {
      return { type: "iris_cloud", dur: 0.38 };
    }
    if (s.includes("手撕水彩分屏") || s.includes("右屏扩张")) {
      return { type: "split_wipe", dur: 0.34 };
    }
    if (s.includes("光尘化雪") || s.includes("金屑化灯笼") || s.includes("光缝穿门")) {
      return { type: "particle_gold", dur: 0.36 };
    }
    if (s.includes("漫晕") || s.includes("光斑") || s.includes("暖光") || s.includes("溶场") || s.includes("褪色留纸") || s.includes("烟火金光") || s.includes("光点") || s.includes("保留光柱") || s.includes("视线同高软切")) {
      return { type: "warm_bloom", dur: 0.38 };
    }
    // 强节拍动作匹配切 / 反打切 / 单帧峰值切：极干脆的 2-3 帧电影级光学微融（或零延迟硬切）
    if (s.includes("单帧峰值") || s.includes("顶峰骤拉") || s.includes("节拍推紧")) {
      return { type: "hard_cut", dur: 0.0 };
    }
    return { type: "micro_match", dur: 0.10 };
  }

  function getCameraSpec(shot) {
    const id = shot.id;
    const fn = shot.fn;
    const mode = shot.opt && (shot.opt.mode || shot.opt.cam) || "";

    // 连续缩放/3D转身镜头由场景内部控制推近，外层相机锁定 1.0 保绝对无缝衔接
    if (fn === "rooftop" || mode === "turn3d" || fn === "endcard") {
      return { s0: 1.0, s1: 1.0, x0: 0, x1: 0, y0: 0, y1: 0 };
    }
    // S72 最后重音定格：前 72% 微微推近，后 28% 彻底定格留白！
    if (id === "S72") {
      return { s0: 1.0, s1: 1.032, x0: 0, x1: 0, y0: 0, y1: -6, freezeAt: 0.72 };
    }
    // 行走跟拍镜头：温和水平顺向跟摇（严格保证 scale 覆盖平移，零黑边！）
    if (mode === "walk_crowd" || mode === "corridor" || mode === "hsr_plaza" || mode === "lantern_street") {
      return { s0: 1.035, s1: 1.045, x0: 18, x1: -18, y0: 0, y1: 0 };
    }
    if (mode === "side_walk") {
      return { s0: 1.035, s1: 1.045, x0: -18, x1: 18, y0: 0, y1: 0 };
    }
    // 大远景开场与黎明收束：缓缓向右侧小酒馆暖窗推进
    if (fn === "station") {
      return shot.opt.phase === "dawn"
        ? { s0: 1.01, s1: 1.055, x0: 0, x1: -28, y0: 0, y1: -6 }
        : { s0: 1.01, s1: 1.055, x0: 14, x1: -26, y0: 0, y1: -4 };
    }
    // S02 微距开琴盒：极缓微距拉远展示全貌
    if (id === "S02") {
      return { s0: 1.045, s1: 1.005, x0: -10, x1: 4, y0: 0, y1: 0 };
    }
    // S55 全曲顶峰炸开：由略近骤然拉开展现 6 层春晚全景
    if (id === "S55") {
      return { s0: 1.055, s1: 1.005, x0: 0, x1: 0, y0: -10, y1: 0 };
    }
    // S62 / S63 跨时空击掌与泪笑：温柔情感推近
    if (id === "S62" || id === "S63") {
      return { s0: 1.005, s1: 1.048, x0: 0, x1: 0, y0: 4, y1: -8 };
    }
    // S68 高空漫天金雪：俯视缓慢拉远
    if (id === "S68") {
      return { s0: 1.045, s1: 1.005, x0: 0, x1: 0, y0: -12, y1: 4 };
    }
    // S25 写字 / S23 出租屋 / S13 霜窗「方」字：极稳静谧微推
    if (id === "S25" || id === "S23" || id === "S13" || id === "S33" || id === "S34" || id === "S71") {
      return { s0: 1.002, s1: 1.028, x0: 0, x1: 0, y0: 0, y1: 0 };
    }
    // 其余镜头：温和电影呼吸微推（1.005 → 1.032，零晃动！）
    return { s0: 1.004, s1: 1.030, x0: 0, x1: 0, y0: 0, y1: 0 };
  }

  let timelineCache = null;
  function getTimeline() {
    if (timelineCache) return timelineCache;
    timelineCache = MVShots.SHOTS.map((s, idx) => {
      const startSec = parseTimestamp(s.start);
      const endSec = parseTimestamp(s.end);
      return {
        index: idx,
        shot: s,
        startSec: startSec,
        endSec: endSec,
        dur: Math.max(0.05, endSec - startSec),
        trans: classifyTransition(s.trans),
        cam: getCameraSpec(s)
      };
    });
    return timelineCache;
  }

  // -------------------------------------------------------------------------
  // 2. 单镜头统一画布绘制（含安全相机矩阵与全屏冷压纸纹）
  // -------------------------------------------------------------------------
  function renderShotUnified(ctx, item, t) {
    const uRaw = clamp01((t - item.startSec) / item.dur);
    const cam = item.cam;
    const camU = cam.freezeAt ? clamp01(uRaw / cam.freezeAt) : uRaw;
    const eU = easeInOutSine(camU);

    let sc = lerp(cam.s0, cam.s1, eU);
    const px = lerp(cam.x0, cam.x1, eU);
    const py = lerp(cam.y0, cam.y1, eU);
    // 安全锁：确保相机平移绝不露出画布边缘！
    const minSafeScale = 1.0 + Math.max(Math.abs(px) / (W * 0.5), Math.abs(py) / (H * 0.5)) + 0.002;
    if (sc < minSafeScale) sc = minSafeScale;

    const beatPhase = (t - BEAT_OFFSET) * (BPM / 60);

    ctx.save();
    ctx.translate(W * 0.5 + px, H * 0.5 + py);
    ctx.scale(sc, sc);
    ctx.translate(-W * 0.5, -H * 0.5);

    MVShots.renderShot(ctx, item.index, {
      t: t,
      u: uRaw,
      beatPhase: beatPhase,
      skipPaper: false,
      paperAlpha: 0.34,
      showSubtitleSafe: false
    });
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 3. 75 处混合转场实时合成器（零临时画布分配，复用双缓冲 bufA / bufB）
  // -------------------------------------------------------------------------
  let bufA = null, ctxA = null, bufB = null, ctxB = null;
  function ensureBuffers() {
    if (!bufA) {
      bufA = document.createElement("canvas"); bufA.width = W; bufA.height = H;
      ctxA = bufA.getContext("2d");
      bufB = document.createElement("canvas"); bufB.width = W; bufB.height = H;
      ctxB = bufB.getContext("2d");
    }
  }

  function renderTransition(ctx, itemA, itemB, t, p, transType) {
    ensureBuffers();
    renderShotUnified(ctxA, itemA, t);
    renderShotUnified(ctxB, itemB, t);

    const k = easeInOutSine(p);
    ctx.save();
    if (transType === "micro_match") {
      ctx.drawImage(bufA, 0, 0);
      ctx.globalAlpha = k;
      ctx.drawImage(bufB, 0, 0);
    } else if (transType === "warm_bloom") {
      ctx.drawImage(bufA, 0, 0);
      ctx.globalAlpha = k;
      ctx.drawImage(bufB, 0, 0);
      // 暖琥珀水彩光晕在交界中点(p=0.5)柔和盛放后褪去
      const glow = Math.sin(p * Math.PI);
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = glow * 0.58;
      const g = ctx.createRadialGradient(W * 0.52, H * 0.46, 40, W * 0.52, H * 0.46, 1180);
      g.addColorStop(0, "#FFF6D4");
      g.addColorStop(0.55, "#F2C478");
      g.addColorStop(1, "rgba(242, 196, 120, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else if (transType === "fg_lantern" || transType === "fg_passerby" || transType === "fg_pillar") {
      // 前景物体由右向左扫过画面，在遮挡中线完成 A→B 切换！
      const sweepX = lerp(W + 260, -260, k);
      const cutX = Math.max(0, Math.min(W, sweepX));
      ctx.drawImage(bufA, 0, 0);
      ctx.save();
      ctx.beginPath(); ctx.rect(cutX, 0, W - cutX, H); ctx.clip();
      ctx.drawImage(bufB, 0, 0);
      ctx.restore();
      // 柔和前景遮挡物
      const wHalf = transType === "fg_pillar" ? 130 : 210;
      const g = ctx.createLinearGradient(sweepX - wHalf, 0, sweepX + wHalf, 0);
      if (transType === "fg_lantern") {
        g.addColorStop(0, "rgba(184, 46, 37, 0)");
        g.addColorStop(0.35, "rgba(208, 56, 44, 0.94)");
        g.addColorStop(0.65, "rgba(226, 82, 58, 0.94)");
        g.addColorStop(1, "rgba(184, 46, 37, 0)");
      } else {
        const col = transType === "fg_pillar" ? "43, 31, 27" : "52, 68, 78";
        g.addColorStop(0, `rgba(${col}, 0)`);
        g.addColorStop(0.32, `rgba(${col}, 0.92)`);
        g.addColorStop(0.68, `rgba(${col}, 0.92)`);
        g.addColorStop(1, `rgba(${col}, 0)`);
      }
      ctx.fillStyle = g;
      ctx.fillRect(sweepX - wHalf, 0, wHalf * 2, H);
    } else if (transType === "fg_train_light" || transType === "fg_steam") {
      // 温暖列车掠光 / 滚滚水彩白汽扫过转场
      ctx.drawImage(bufA, 0, 0);
      ctx.globalAlpha = k;
      ctx.drawImage(bufB, 0, 0);
      const sweepX = lerp(W + 320, -320, k);
      const puff = Math.sin(p * Math.PI);
      ctx.globalAlpha = puff * (transType === "fg_steam" ? 0.72 : 0.56);
      const col = transType === "fg_steam" ? "250, 245, 234" : "255, 232, 162";
      const g = ctx.createRadialGradient(sweepX, H * 0.5, 40, sweepX, H * 0.5, 580);
      g.addColorStop(0, `rgba(${col}, 0.95)`);
      g.addColorStop(0.6, `rgba(${col}, 0.45)`);
      g.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else if (transType === "iris_cloud") {
      // 手绘波浪水彩云框柔和展开/收束
      ctx.drawImage(bufA, 0, 0);
      ctx.save();
      const rad = lerp(60, 1280, k);
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const r = rad * (1 + Math.sin(a * 6) * 0.055);
        const rx = W * 0.5 + Math.cos(a) * r;
        const ry = H * 0.46 + Math.sin(a) * r * 0.65;
        if (i === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(bufB, 0, 0);
      ctx.restore();
    } else if (transType === "split_wipe") {
      // 手撕水彩分屏中线推开
      ctx.drawImage(bufA, 0, 0);
      const halfW = lerp(0, W * 0.52, k);
      ctx.save();
      ctx.beginPath();
      ctx.rect(W * 0.5 - halfW, 0, halfW * 2, H);
      ctx.clip();
      ctx.drawImage(bufB, 0, 0);
      ctx.restore();
    } else if (transType === "particle_gold") {
      ctx.drawImage(bufA, 0, 0);
      ctx.globalAlpha = k;
      ctx.drawImage(bufB, 0, 0);
      const burst = Math.sin(p * Math.PI);
      ctx.globalAlpha = burst * 0.85;
      ctx.fillStyle = "#FFF1BE";
      for (let i = 0; i < 64; i++) {
        const px = ((i * 197 + p * 420) % W);
        const py = ((i * 113 + p * 260) % H);
        const r = 2.5 + (i % 5) * 1.8;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.drawImage(p < 0.5 ? bufA : bufB, 0, 0);
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 4. 置顶固定字幕（动态读取 lyrics.srt，固定底部 120px 安全区，零生僻字符！）
  // -------------------------------------------------------------------------
  function drawPinnedSubtitle(ctx, t, cues) {
    if (!cues || !cues.length) return;
    let active = null;
    for (let i = 0; i < cues.length; i++) {
      if (t >= cues[i].start && t <= cues[i].end) {
        active = cues[i];
        break;
      }
    }
    if (!active) return;

    const fadeIn = clamp01((t - active.start) / 0.16);
    const fadeOut = clamp01((active.end - t) / 0.14);
    const alpha = Math.min(fadeIn, fadeOut);
    if (alpha <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 底部 120px 安全区极轻柔的暖墨渐变托底（确保浅雪地与暗舞台双高对比清晰可读！）
    const bg = ctx.createLinearGradient(0, 948, 0, H);
    bg.addColorStop(0, "rgba(24, 18, 14, 0)");
    bg.addColorStop(0.42, "rgba(24, 18, 14, 0.34)");
    bg.addColorStop(1, "rgba(24, 18, 14, 0.54)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 948, W, H - 948);

    const textY = 1022;
    ctx.font = 'bold 52px "STKaiti", "KaiTi", "Microsoft YaHei", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const textW = ctx.measureText(active.text).width;

    // 纯手绘左右暖金细毛笔装饰线（严格不依赖生僻 Unicode 字符！）
    const decoGap = 30, decoLen = 48;
    ctx.strokeStyle = "rgba(246, 214, 140, 0.88)";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      const xStart = W * 0.5 + side * (textW * 0.5 + decoGap);
      const xEnd = xStart + side * decoLen;
      ctx.beginPath();
      ctx.moveTo(xStart, textY);
      ctx.quadraticCurveTo((xStart + xEnd) * 0.5, textY - 3, xEnd, textY);
      ctx.stroke();
      ctx.fillStyle = "rgba(246, 214, 140, 0.94)";
      ctx.beginPath(); ctx.arc(xStart - side * 8, textY, 3.4, 0, Math.PI * 2); ctx.fill();
    }

    // 暖深咖柔和描边 + 柔焦投影 + 温润象牙白主体字
    ctx.lineJoin = "round";
    ctx.lineWidth = 11;
    ctx.strokeStyle = "rgba(30, 20, 14, 0.88)";
    ctx.strokeText(active.text, W * 0.5, textY);

    ctx.shadowColor = "rgba(18, 12, 8, 0.55)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = "#FFFDF6";
    ctx.fillText(active.text, W * 0.5, textY);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 5. 全片主渲染入口：renderFrame(ctx, t, cues)
  // -------------------------------------------------------------------------
  function renderFrame(ctx, t, cues) {
    const tl = getTimeline();
    const clampedT = Math.max(0, Math.min(tl[tl.length - 1].endSec - 0.001, t));

    let curIdx = tl.length - 1;
    for (let i = 0; i < tl.length; i++) {
      if (clampedT >= tl[i].startSec && clampedT < tl[i].endSec) {
        curIdx = i;
        break;
      }
    }

    const cur = tl[curIdx];
    const next = curIdx + 1 < tl.length ? tl[curIdx + 1] : null;
    const prev = curIdx > 0 ? tl[curIdx - 1] : null;

    // 转场以节拍切点为中心对称跨过 [cut - dur/2, cut + dur/2]
    let rendered = false;
    if (next && cur.trans.dur > 0.001) {
      const half = Math.min(cur.trans.dur * 0.5, cur.dur * 0.4, next.dur * 0.4);
      const cut = cur.endSec;
      if (clampedT >= cut - half) {
        const p = clamp01((clampedT - (cut - half)) / (half * 2));
        renderTransition(ctx, cur, next, clampedT, p, cur.trans.type);
        rendered = true;
      }
    }
    if (!rendered && prev && prev.trans.dur > 0.001) {
      const half = Math.min(prev.trans.dur * 0.5, prev.dur * 0.4, cur.dur * 0.4);
      const cut = cur.startSec;
      if (clampedT <= cut + half) {
        const p = clamp01((clampedT - (cut - half)) / (half * 2));
        renderTransition(ctx, prev, cur, clampedT, p, prev.trans.type);
        rendered = true;
      }
    }
    if (!rendered) {
      renderShotUnified(ctx, cur, clampedT);
    }

    // 柔和片头淡入(0.6s)与片尾留白收束(最后0.4s)
    if (clampedT < 0.55) {
      ctx.save();
      ctx.fillStyle = "#F6F3EB";
      ctx.globalAlpha = 1 - easeOutCubic(clampedT / 0.55);
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    } else if (clampedT > tl[tl.length - 1].endSec - 0.35) {
      const fadeOut = clamp01((clampedT - (tl[tl.length - 1].endSec - 0.35)) / 0.35);
      ctx.save();
      ctx.fillStyle = "#F6F3EB";
      ctx.globalAlpha = fadeOut * 0.35;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // 最上层：置顶固定字幕（绝不随运镜晃动！）
    drawPinnedSubtitle(ctx, clampedT, cues);
  }

  const MVEngine = {
    W, H, BPM,
    parseSRT,
    getTimeline,
    renderFrame,
    drawPinnedSubtitle
  };

  if (typeof module !== "undefined" && module.exports) module.exports = MVEngine;
  global.MVEngine = MVEngine;
})(typeof window !== "undefined" ? window : globalThis);
