/**
 * 《方的言 (Live)》MV v4.5 — 珍贵照片与参考图彩蛋融合引擎 (photos_v4.js)
 * 将用户上传的全部 23 张珍贵实拍、铜手印、双人水彩画与 Q 版参考图分为 4 层丝滑融入冷压水彩世界：
 *  1. 场景实物嵌入（酒馆相框、除夕复古电视直播春晚实拍、出租屋灵感墙、排练厅海报框、后台通告板贴纸）
 *  2. 黄金侧翼拍立得浮现（绝不遮挡主唱人脸与底部 120px 字幕安全区）
 *  3. 电影级全幅水彩晕边回忆闪回（录音棚合影、黑白弹吉他、含泪侧颜、铜手印接击掌、双人水彩画、春晚实拍）
 *  4. 03:13.20 尾声 23 图全家福致敬回忆照片墙！
 */
(function (global) {
  "use strict";

  const PHOTO_KEYS = [
    // 10 张珍贵真人实拍 + 铜手印 + 双人半写实水彩画
    "handprint", "zhao_live", "xue_tear_profile", "duo_tribute_art",
    "zhao_umbrella", "studio_selfie", "zhao_bw_guitar", "zhao_smile_blue",
    "gala_wave", "gala_guitar",
    // 7 张第一批水彩 Q 版参考图
    "q_interview_nervous", "q_interview_hole", "q_rooftop", "q_highfive",
    "q_sixgrid", "q_mic_guitar", "q_open_case",
    // 6 张第二批精致 Q 版参考图
    "q_mask_staff", "q_crystal_piano", "q_sunglasses_coat",
    "q_blonde_fox", "q_navy_tie", "q_crown_fox"
  ];

  const IMAGES = {};
  let LOAD_PROMISE = null;

  function preloadAllPhotos() {
    if (LOAD_PROMISE) return LOAD_PROMISE;
    LOAD_PROMISE = Promise.all(
      PHOTO_KEYS.map((key) => new Promise((resolve) => {
        const img = new Image();
        img.onload = () => { IMAGES[key] = img; resolve(true); };
        img.onerror = () => { resolve(false); };
        img.src = `assets_photos/${key}.jpg`;
      }))
    );
    return LOAD_PROMISE;
  }

  function getImg(key) {
    const im = IMAGES[key];
    return (im && im.complete && im.naturalWidth > 0) ? im : null;
  }

  // 智能保比例居中裁剪铺图（focusY 默认 0.24，保证人像眉眼与头顶绝不被裁掉！）
  function drawCoverImage(ctx, img, x, y, w, h, focusY, zoom) {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    if (!iw || !ih) return;
    const z = zoom || 1.0;
    const fy = focusY != null ? focusY : 0.24;
    const scale = Math.max(w / iw, h / ih) * z;
    const sw = w / scale, sh = h / scale;
    const sx = Math.max(0, Math.min(iw - sw, (iw - sw) * 0.5));
    const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * fy));
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  // 模式 1：场景内实物嵌入（相框 / 墙面胶带拍立得 / 电视荧光屏），自带暖金水彩统一调色，绝不违和！
  function drawEmbeddedPhoto(ctx, key, x, y, w, h, opts) {
    opts = opts || {};
    const img = getImg(key);
    if (!img) return;
    const rot = opts.rot || 0;
    const style = opts.style || "polaroid"; // "polaroid" | "frame" | "tv" | "sticker"
    const focusY = opts.focusY != null ? opts.focusY : 0.24;

    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.5);
    ctx.rotate(rot);

    if (style === "tv") {
      // 除夕复古电视机荧光屏：圆角裁切 + 暖金春晚荧光泛光！
      ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 9); ctx.clip();
      drawCoverImage(ctx, img, -w * 0.5, -h * 0.5, w, h, focusY, 1.04);
      ctx.fillStyle = "rgba(255, 212, 148, 0.16)";
      ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      // 极轻复古扫描微纹
      ctx.fillStyle = "rgba(32, 18, 10, 0.10)";
      for (let sy = -h * 0.5; sy < h * 0.5; sy += 4) ctx.fillRect(-w * 0.5, sy, w, 1.2);
      ctx.restore();
      return;
    }

    const pad = style === "frame" ? 8 : (style === "sticker" ? 4 : 7);
    const botPad = style === "polaroid" ? Math.max(14, h * 0.16) : pad;
    const bw = w + pad * 2, bh = h + pad + botPad;

    // 柔和落影
    ctx.fillStyle = "rgba(24, 14, 8, 0.34)";
    ctx.fillRect(-bw * 0.5 + 4, -bh * 0.5 + 5, bw, bh);

    // 外框 / 相纸底
    ctx.fillStyle = style === "frame" ? "#4E3220" : "#FAF3E4";
    ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.strokeStyle = style === "frame" ? "#C99A5B" : "#C5B49A";
    ctx.lineWidth = style === "frame" ? 2.4 : 1.4;
    ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);

    // 内部真实照片（轻叠温暖米金胶片滤镜，彻底融进水彩环境色温！）
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w * 0.5, -bh * 0.5 + pad, w, h);
    ctx.clip();
    drawCoverImage(ctx, img, -w * 0.5, -bh * 0.5 + pad, w, h, focusY, opts.zoom || 1.02);
    ctx.fillStyle = "rgba(255, 224, 176, 0.15)";
    ctx.fillRect(-w * 0.5, -bh * 0.5 + pad, w, h);
    ctx.restore();

    // 胶带贴条（拍立得/贴纸风格）
    if (style === "polaroid" || style === "sticker") {
      ctx.fillStyle = "rgba(232, 198, 138, 0.72)";
      ctx.fillRect(-w * 0.24, -bh * 0.5 - 6, w * 0.48, 12);
    }
    ctx.restore();
  }

  // 模式 2：黄金侧翼浮现拍立得（绝不挡主角人脸与底部 120px 字幕安全区！）
  function drawFloatingPolaroid(ctx, key, opts) {
    opts = opts || {};
    const img = getImg(key);
    if (!img) return;
    const alpha = opts.alpha != null ? opts.alpha : 1;
    if (alpha <= 0.01) return;

    const cx = opts.x != null ? opts.x : 310;
    const cy = opts.y != null ? opts.y : 340;
    const w = opts.w != null ? opts.w : 275;
    const h = opts.h != null ? opts.h : 295;
    const rot = opts.rot != null ? opts.rot : -0.055;
    const caption = opts.caption || "";
    const zoom = opts.zoom || 1.02;
    const focusY = opts.focusY != null ? opts.focusY : 0.22;

    const pad = 16, botPad = caption ? 52 : 24;
    const bw = w + pad * 2, bh = h + pad + botPad;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // 柔美暖金氛围背晕 + 电影感微落影
    const S = global.MVScenesV4;
    if (S && S.softGlow) {
      S.softGlow(ctx, 0, 0, bw * 0.78, bh * 0.72, "rgba(255, 226, 162, 0.28)");
    }
    ctx.fillStyle = "rgba(18, 10, 6, 0.40)";
    ctx.beginPath(); ctx.roundRect(-bw * 0.5 + 10, -bh * 0.5 + 12, bw, bh, 8); ctx.fill();

    // 冷压水彩质感米白拍立得相纸
    ctx.fillStyle = "#FAF3E6";
    ctx.beginPath(); ctx.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 6); ctx.fill();
    ctx.strokeStyle = "rgba(184, 158, 126, 0.65)";
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // 照片主区域 + 柔润暖金胶片光色统一
    const iy = -bh * 0.5 + pad;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(-w * 0.5, iy, w, h, 3); ctx.clip();
    drawCoverImage(ctx, img, -w * 0.5, iy, w, h, focusY, zoom);
    // 暖金怀旧柔光滤镜（让实拍照片和水彩画面像同一本相册！）
    ctx.fillStyle = "rgba(255, 224, 174, 0.12)";
    ctx.fillRect(-w * 0.5, iy, w, h);
    const vig = ctx.createRadialGradient(0, iy + h * 0.5, w * 0.28, 0, iy + h * 0.5, w * 0.78);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(42, 24, 14, 0.24)");
    ctx.fillStyle = vig;
    ctx.fillRect(-w * 0.5, iy, w, h);
    ctx.restore();

    // 顶部暖金和纸胶带装饰
    ctx.save();
    ctx.rotate(-0.04);
    ctx.fillStyle = "rgba(232, 194, 128, 0.76)";
    ctx.fillRect(-52, -bh * 0.5 - 12, 104, 24);
    ctx.restore();

    // 底部手写温柔小注
    if (caption) {
      ctx.fillStyle = "#5A4234";
      ctx.font = "600 22px 'KaiTi', 'STKaiti', 'Microsoft YaHei', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(caption, 0, iy + h + botPad * 0.52);
    }

    ctx.restore();
  }

  // 模式 3：全幅电影级水彩晕边回忆闪回（高潮核弹级催泪镜头！）
  function renderPhotoDocumentary(ctx, opts) {
    opts = opts || {};
    const S = global.MVScenesV4;
    const W = S.W, H = S.H;
    const t = opts.time || 0;
    const u = S.clamp01(opts.u || 0);
    const key = opts.photoKey || "studio_selfie";
    const img = getImg(key);

    // 1. 温暖羊皮水彩冷压暗调底色 + 柔焦照片环境晕底（绝无生硬黑边！）
    ctx.fillStyle = "#1E1410";
    ctx.fillRect(0, 0, W, H);
    if (img) {
      ctx.save();
      ctx.globalAlpha = 0.26;
      drawCoverImage(ctx, img, -40, -40, W + 80, H + 80, 0.35, 1.15);
      ctx.restore();
    }
    const bgWash = ctx.createRadialGradient(W * 0.5, H * 0.46, 180, W * 0.5, H * 0.5, W * 0.65);
    bgWash.addColorStop(0, "rgba(74, 48, 34, 0.48)");
    bgWash.addColorStop(0.65, "rgba(32, 20, 14, 0.84)");
    bgWash.addColorStop(1, "rgba(18, 11, 8, 0.96)");
    ctx.fillStyle = bgWash;
    ctx.fillRect(0, 0, W, H);
    S.softGlow(ctx, W * 0.5, H * 0.45, 760, 480, "rgba(255, 218, 148, 0.20)");

    // 2. 双图对照布局 或 三联画/单图史诗大特写（全部严格留足底部 120px 字幕安全区，零遮挡重叠！）
    const kenBurns = S.lerp(1.00, 1.075, S.easeInOutSine(u));
    if (opts.secondaryKey && opts.dualHero) {
      // 双主图跨时空对照（如：2025 春晚实拍背吉他 vs 赵英俊黑白弹吉他 + 居中上方铜手印！）
      const dx = opts.thirdKey ? 390 : 345;
      drawFloatingPolaroid(ctx, key, {
        x: 960 - dx, y: 472, w: 520, h: 590, rot: -0.024,
        caption: opts.caption || "", zoom: kenBurns, focusY: opts.focusY != null ? opts.focusY : 0.22
      });
      drawFloatingPolaroid(ctx, opts.secondaryKey, {
        x: 960 + dx, y: 478, w: 520, h: 590, rot: 0.026,
        caption: opts.secondaryCaption || "", zoom: kenBurns, focusY: opts.secondaryFocusY != null ? opts.secondaryFocusY : 0.24
      });
      if (opts.thirdKey) {
        drawFloatingPolaroid(ctx, opts.thirdKey, {
          x: 960, y: 220, w: 220, h: 245, rot: -0.015,
          caption: opts.thirdCaption || "", zoom: 1.03, focusY: 0.45
        });
      }
    } else {
      // 若三图同屏（主图+左右双翼），主图严格居中 960 对称成三联画！若仅双图，主图优雅偏左 780！
      const hasThird = !!opts.thirdKey;
      const mainX = hasThird ? 960 : (opts.secondaryKey ? 780 : 960);
      const isWide = img && (img.naturalWidth > img.naturalHeight * 1.15);
      const mw = isWide ? 1020 : (hasThird ? 580 : 620);
      const mh = isWide ? 640 : (hasThird ? 690 : 720);
      drawFloatingPolaroid(ctx, key, {
        x: mainX, y: 468, w: mw, h: mh, rot: opts.rot != null ? opts.rot : (hasThird ? 0 : -0.014),
        caption: opts.caption || "", zoom: kenBurns, focusY: opts.focusY != null ? opts.focusY : 0.22
      });
      if (opts.secondaryKey) {
        drawFloatingPolaroid(ctx, opts.secondaryKey, {
          x: hasThird ? 1595 : 1470, y: 500, w: 320, h: 355, rot: 0.055,
          caption: opts.secondaryCaption || "", zoom: 1.03, focusY: opts.secondaryFocusY != null ? opts.secondaryFocusY : 0.24
        });
      }
      if (opts.thirdKey) {
        drawFloatingPolaroid(ctx, opts.thirdKey, {
          x: 325, y: 500, w: 320, h: 355, rot: -0.055,
          caption: opts.thirdCaption || "", zoom: 1.03, focusY: 0.22
        });
      }
    }

    // 3. 30fps 温暖胶片金光漏光与飘浮暖金微尘
    const pr = S.makeRng(202533);
    for (let i = 0; i < 42; i++) {
      const px = ((pr() * W + Math.sin(t * 0.7 + i) * 32) % W + W) % W;
      const py = ((pr() * 940 - t * (14 + pr() * 14)) % 940 + 940) % 940;
      const al = 0.22 + 0.42 * Math.abs(Math.sin(t * 1.5 + i));
      ctx.fillStyle = `rgba(255, 232, 168, ${al.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px, py, 2.0 + pr() * 3.0, 0, Math.PI * 2); ctx.fill();
    }

    S.applyPaperFinish(ctx, 0.36);
  }

  // 模式 4：03:16.10–03:19.05 终极谢幕：全部 23 张珍贵照片 & 参考图环绕中央《方的言》诗意落版！
  function renderClosingPhotoGallery(ctx, opts) {
    opts = opts || {};
    const S = global.MVScenesV4;
    const C = global.MVCharactersV4;
    const W = S.W, H = S.H;
    const t = opts.time || 0;
    const localT = opts.localT != null ? opts.localT : 2.5;
    const fadeIn = S.smoothstep(0, 0.9, localT);
    const fadeOut = 1 - S.smoothstep(4.8, 5.85, localT);
    const masterA = S.clamp01(fadeIn * fadeOut);

    ctx.fillStyle = "#FAF3E4";
    ctx.fillRect(0, 0, W, H);
    S.softGlow(ctx, W * 0.5, H * 0.5, 860, 520, "rgba(255, 224, 158, 0.48)", "rgba(182, 218, 232, 0.22)");

    ctx.save();
    ctx.globalAlpha = masterA;

    // 外圈 13 张 Q 版参考图 + 内圈 10 张珍贵实拍/铜手印/双人画，构成对称优雅的 23 图环形致敬相册墙！
    // 严格避让中央卡片 (x: 560..1360, y: 245..835)，让每一张照片都清晰露脸且中央落版通透大气！
    const gallerySlots = [
      // 左侧竖列 7 张（含最珍贵的录音棚合影、黑白吉他、红伞眨眼、春晚实拍等）
      { k: "studio_selfie",      x: 145, y: 155, w: 185, h: 200, rot: -0.07 },
      { k: "zhao_bw_guitar",     x: 375, y: 145, w: 190, h: 155, rot: 0.04 },
      { k: "zhao_umbrella",      x: 135, y: 395, w: 175, h: 195, rot: 0.05 },
      { k: "gala_wave",          x: 365, y: 365, w: 165, h: 205, rot: -0.04 },
      { k: "xue_tear_profile",   x: 140, y: 645, w: 175, h: 200, rot: -0.05 },
      { k: "q_rooftop",          x: 365, y: 630, w: 168, h: 168, rot: 0.06 },
      { k: "q_interview_hole",   x: 155, y: 905, w: 162, h: 162, rot: 0.04 },
      // 顶部横带 4 张 Q 版纪念卡片
      { k: "q_interview_nervous", x: 640, y: 112, w: 142, h: 142, rot: -0.04 },
      { k: "q_navy_tie",          x: 845, y: 108, w: 142, h: 155, rot: 0.03 },
      { k: "q_crystal_piano",     x: 1065, y: 108, w: 142, h: 155, rot: -0.03 },
      { k: "q_sunglasses_coat",   x: 1275, y: 112, w: 142, h: 142, rot: 0.05 },
      // 右侧竖列 7 张（含铜手印、双人水彩画、赵 Live、蓝西装微笑、春晚背吉他！）
      { k: "handprint",          x: 1545, y: 150, w: 182, h: 205, rot: -0.05 },
      { k: "duo_tribute_art",    x: 1775, y: 155, w: 178, h: 210, rot: 0.06 },
      { k: "gala_guitar",        x: 1555, y: 400, w: 168, h: 205, rot: 0.04 },
      { k: "zhao_live",          x: 1780, y: 410, w: 175, h: 175, rot: -0.05 },
      { k: "zhao_smile_blue",    x: 1555, y: 655, w: 170, h: 195, rot: -0.04 },
      { k: "q_highfive",         x: 1780, y: 655, w: 168, h: 168, rot: 0.05 },
      { k: "q_open_case",        x: 1765, y: 905, w: 162, h: 162, rot: -0.04 },
      // 底部横带 5 张 Q 版纪念卡片
      { k: "q_mic_guitar",       x: 415,  y: 920, w: 152, h: 152, rot: -0.04 },
      { k: "q_sixgrid",          x: 685,  y: 930, w: 146, h: 160, rot: 0.03 },
      { k: "q_mask_staff",       x: 960,  y: 938, w: 148, h: 148, rot: -0.02 },
      { k: "q_blonde_fox",       x: 1235, y: 930, w: 146, h: 160, rot: -0.03 },
      { k: "q_crown_fox",        x: 1505, y: 920, w: 152, h: 152, rot: 0.04 }
    ];

    const drift = (localT - 2.5) * 3.5;
    gallerySlots.forEach((slot, i) => {
      const dx = (slot.x < W * 0.5 ? -1 : 1) * drift * 0.6;
      const dy = Math.sin(t * 0.9 + i * 0.7) * 2.5;
      drawEmbeddedPhoto(ctx, slot.k, slot.x - slot.w * 0.5 + dx, slot.y - slot.h * 0.5 + dy, slot.w, slot.h, {
        rot: slot.rot, style: "polaroid", focusY: 0.24
      });
    });

    // 中央尊贵暖羊皮落版主卡（清晰醒目，四周柔和暗影与金线框住！）
    const rand = S.makeRng(20250319);
    ctx.fillStyle = "rgba(38, 22, 14, 0.16)";
    ctx.beginPath(); ctx.roundRect(558, 262, 824, 560, 26); ctx.fill();
    ctx.fillStyle = "rgba(252, 246, 234, 0.95)";
    ctx.beginPath(); ctx.roundRect(548, 250, 824, 560, 26); ctx.fill();
    S.handStroke(ctx, [[566, 268], [1354, 268], [1354, 792], [566, 792]], "rgba(176, 132, 86, 0.62)", 2.8, rand, true, 0.35);

    if (C && C.drawWatercolorGuitar) {
      ctx.save(); ctx.translate(932, 396);
      C.drawWatercolorGuitar(ctx, rand, -0.40, 2.15);
      ctx.restore();
    }
    ctx.save(); ctx.translate(1135, 444);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = "#DE4842"; ctx.beginPath(); ctx.arc(Math.cos(a) * 18, Math.sin(a) * 18, 13.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#F7C95B"; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#3B2820";
    ctx.font = "700 62px 'KaiTi', 'STKaiti', 'SimSun', serif";
    ctx.fillText("《 方 的 言  (Live) 》", 960, 590);
    ctx.fillStyle = "#6E4F3E";
    ctx.font = "500 24px 'Microsoft YaHei', sans-serif";
    ctx.fillText("演唱：薛之谦  ·  词曲 / 原唱：赵英俊  ·  2025 总台春晚", 960, 658);
    ctx.fillStyle = "#A84034";
    ctx.font = "600 23px 'KaiTi', 'STKaiti', serif";
    ctx.fillText("「 谨以此片，致敬每一个奔赴远方的异乡人 · 致敬潇洒哥赵英俊 」", 960, 728);
    ctx.restore();

    S.applyPaperFinish(ctx, 0.34);
  }

  global.MVPhotosV4 = {
    PHOTO_KEYS,
    preloadAllPhotos,
    getImg,
    drawCoverImage,
    drawEmbeddedPhoto,
    drawFloatingPolaroid,
    renderPhotoDocumentary,
    renderClosingPhotoGallery
  };
  if (typeof module !== "undefined" && module.exports) module.exports = global.MVPhotosV4;
})(typeof window !== "undefined" ? window : globalThis);
