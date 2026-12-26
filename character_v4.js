/**
 * 《方的言 (Live)》MV 角色渲染引擎 v4.5 — 2.5 头身精绘水彩 Q 版（全员 4 人 × 4 套场景穿搭 = 16 套完整服装）
 * 融合两批参考图精华：
 *  1. 2.5 头身精绘比例（修长Q萌身段 + 优雅脖颈衣领层次 + 立体服装褶皱 + 精致鞋靴）
 *  2. 冷压水彩有机泼墨云团上色 + 清晰柔和暖炭墨线稿 + 琥珀星光大眼（爱心/星芒高光 + 珊瑚红晕）
 *  3. 薛之谦：精修四六分逗号分缕碎发 + 墨蓝高光挑染；2025线戴细金半框眼镜+舞台耳返线，2016过去线摘眼镜
 *  4. 赵英俊：超大蓬松「云朵泡芙瓣」爆炸头（22+圆润卷云瓣、彻底去尖刺 + 墨韵C形卷纹 + 外缘灵动小卷丝）
 *  5. 异乡女旅人：彻底去贝雷帽！暖栗棕中长微卷披发 + 空气八字刘海 + 侧边珍珠小发夹
 *  6. 小酒馆老板娘：温婉低盘发 + 暖玉木簪 + 柔美耳发
 *  7. 灵动分指 Q 手 + 目标锚点 2D IK（handTargetL/handTargetR）+ 双层桌写分画 + 3/4 暖萌侧颜 + 场景光影融合
 */
(function (global) {
  "use strict";

  // -------------------------------------------------------------------------
  // 1. 确定性伪随机 & 冷压水彩笔刷原语
  // -------------------------------------------------------------------------
  function makeRng(seed) {
    let s = (seed >>> 0) || 20250128;
    return function rand() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }

  function jitterPoly(pts, rand, step, wobble, closed) {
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

  function ellipsePts(cx, cy, rx, ry, steps) {
    const pts = [];
    const n = steps || 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return pts;
  }

  function roundedRectPts(x, y, w, h, r) {
    r = Math.min(r, w * 0.45, h * 0.45);
    return [
      [x + r, y], [x + w - r, y],
      [x + w, y + r], [x + w, y + h - r],
      [x + w - r, y + h], [x + r, y + h],
      [x, y + h - r], [x, y + r]
    ];
  }

  // 有机冷压水彩铺色（双层湿染 + 多叶有机泼墨云团 + 柔润干水渍收边）
  function wcWash(ctx, rawPts, baseColors, mottleColors, rand, opts) {
    opts = opts || {};
    const step = opts.step || 13;
    const wobble = opts.wobble != null ? opts.wobble : 0.72;
    const baseAlpha = opts.alpha != null ? opts.alpha : 0.92;

    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (let i = 0; i < rawPts.length; i++) {
      const x = rawPts[i][0], y = rawPts[i][1];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    const bw = Math.max(8, maxX - minX), bh = Math.max(8, maxY - minY);

    ctx.save();
    const p1 = jitterPoly(rawPts, rand, step, wobble, true);
    traceSmooth(ctx, p1, true);
    ctx.fillStyle = baseColors[0];
    ctx.globalAlpha = baseAlpha;
    ctx.fill();

    if (baseColors.length > 1) {
      const grad = ctx.createLinearGradient(minX, minY, maxX, maxY);
      grad.addColorStop(0, baseColors[0]);
      grad.addColorStop(1, baseColors[1]);
      traceSmooth(ctx, p1, true);
      ctx.fillStyle = grad;
      ctx.globalAlpha = baseAlpha * 0.52;
      ctx.fill();
    }

    // 裁剪内部有机水彩云斑
    ctx.save();
    traceSmooth(ctx, p1, true);
    ctx.clip();

    const clouds = opts.clouds != null ? opts.clouds : 6;
    const mCols = mottleColors && mottleColors.length ? mottleColors : baseColors;
    for (let i = 0; i < clouds; i++) {
      const cx = minX + rand() * bw;
      const cy = minY + rand() * bh;
      const rx = (0.16 + rand() * 0.24) * bw;
      const ry = (0.15 + rand() * 0.22) * bh;
      const col = mCols[Math.floor(rand() * mCols.length)];
      const lobes = 8;
      const blob = [];
      const rot = rand() * Math.PI * 2;
      for (let k = 0; k < lobes; k++) {
        const a = rot + (k / lobes) * Math.PI * 2;
        const rr = 0.72 + rand() * 0.50;
        blob.push([cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr]);
      }
      traceSmooth(ctx, blob, true);
      ctx.fillStyle = col;
      ctx.globalAlpha = (opts.cloudAlpha != null ? opts.cloudAlpha : 0.22) * (0.65 + rand() * 0.55);
      ctx.fill();
    }

    if (opts.edgePool !== false) {
      traceSmooth(ctx, p1, true);
      ctx.strokeStyle = mCols[0];
      ctx.lineWidth = opts.edgePoolWidth || 2.8;
      ctx.globalAlpha = opts.edgePoolAlpha != null ? opts.edgePoolAlpha : 0.20;
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  // 精致暖手绘描边（双遍轻重笔压感，清晰利落又有纸绘温度）
  function inkLine(ctx, rawPts, color, width, rand, closed, wobble) {
    if (!rawPts || rawPts.length < 2) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const p1 = jitterPoly(rawPts, rand, 12, wobble != null ? wobble : 0.42, closed);
    traceSmooth(ctx, p1, closed);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = 0.90;
    ctx.stroke();

    const p2 = jitterPoly(rawPts, rand, 15, (wobble != null ? wobble : 0.42) * 1.35, closed);
    traceSmooth(ctx, p2, closed);
    ctx.strokeStyle = color;
    ctx.lineWidth = width * 0.52;
    ctx.globalAlpha = 0.32;
    ctx.stroke();
    ctx.restore();
  }

  function softHalo(ctx, cx, cy, rx, ry, innerColor, outerColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / (rx || 1));
    const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, innerColor);
    g.addColorStop(1, outerColor || "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 2. 全员 4 人 × 4 套场景服装（共 16 套）完整档案
  // -------------------------------------------------------------------------
  const PROFILES = {
    xue: {
      id: "xue",
      name: "薛之谦",
      seed: 19830717,
      headW: 48,
      headH: 43,
      torsoTopW: 25,
      torsoBotW: 30,
      torsoH: 48,
      legH: 42,
      armThick: 12.0,
      skinBase: ["#FFF0E6", "#FCE3D5"],
      skinMottle: ["#F8CDBF", "#FFF7F1", "#F5BDB0"],
      skinLine: "#C8736C",
      blushColor: "rgba(239, 128, 124, 0.46)",
      eyeOuter: "#412A1C",
      eyeMid: "#9B6D43",
      eyeWarm: "#E9CB92",
      hairBase: ["#2D3338", "#3E474C"],
      hairMottle: ["#181C20", "#556066", "#23282D", "#6F7B80"],
      hairHighlightStreak: "#4A6FA5", // 标志性一缕微弱墨蓝高光挑染（参考图⑤）
      hairLine: "#1A1E22",
      hairStyle: "xue_feathered_comma",
      defaultOutfit: "stage",
      outfitAliases: { past: "summer_2016", gala: "stage", winter: "winter_2016", summer: "summer_2016" },
      outfits: {
        // 1. 2025 春晚绯红正装（戴细金半框眼镜 + 黑色舞台耳返线）
        stage: {
          label: "春晚红衣正装",
          style: "tweed_collarless",
          coatBase: ["#D3352D", "#B92822"],
          coatMottle: ["#EA5649", "#981D18", "#C83028"],
          coatLine: "#761D19",
          innerColor: "#FBF8F3",
          innerLine: "#C6BFB7",
          pantsBase: ["#33363C", "#25282D"],
          pantsMottle: ["#4C525C", "#1B1D21"],
          pantsLine: "#1B1E22",
          shoeColor: "#24262B",
          shoeSole: "#43464E",
          glasses: true,
          iem: true,
          buttons: "#E8C882",
          cuffTrim: "#FBF8F3"
        },
        // 2. 2025 藏蓝西装领带彩排装（参考图⑤灵感，戴细金半框眼镜 + 耳返线）
        rehearsal: {
          label: "藏蓝西装彩排装",
          style: "navy_blazer_tie",
          coatBase: ["#2E3E5C", "#22304A"],
          coatMottle: ["#41567C", "#192438", "#35496B"],
          coatLine: "#182234",
          innerColor: "#EEF4FB",
          innerStripe: "#B8CCE3",
          tieColor: "#9E2832",
          tieStripe: "#F2E2D8",
          pantsBase: ["#26334D", "#1C263B"],
          pantsMottle: ["#394A6B", "#151D2E"],
          pantsLine: "#161E2E",
          shoeColor: "#262220",
          shoeSole: "#47403B",
          glasses: true,
          iem: true,
          buttons: "#E5C168",
          cuffTrim: "#EEF4FB"
        },
        // 3. 2016 冬日驼色大衣围巾（2016过去线：摘掉眼镜与耳返！）
        winter_2016: {
          label: "2016冬日驼色大衣",
          style: "camel_overcoat_scarf",
          coatBase: ["#C99C6B", "#B08253"],
          coatMottle: ["#DFBA8C", "#8E653C", "#BF9262"],
          coatLine: "#6C4C2D",
          innerColor: "#F4EDE2",
          scarfColor: "#A9B0B8",
          scarfDark: "#7F8791",
          scarfLine: "#5C636C",
          pantsBase: ["#3E424A", "#2F3238"],
          pantsMottle: ["#555A64", "#23262B"],
          pantsLine: "#23252A",
          shoeColor: "#5C402D",
          shoeSole: "#3C291C",
          glasses: false,
          iem: false,
          buttons: "#6E4B2F"
        },
        // 4. 2016 盛夏白T（天台并肩少年装：摘掉眼镜与耳返！）
        summer_2016: {
          label: "2016盛夏白T",
          style: "summer_tee",
          coatBase: ["#F8F5EE", "#EAE4D8"],
          coatMottle: ["#FFFFFF", "#DDD6C8", "#F1ECE2"],
          coatLine: "#A69E92",
          innerColor: "#F8F5EE",
          pantsBase: ["#68707A", "#555C66"],
          pantsMottle: ["#818A96", "#424850"],
          pantsLine: "#363B42",
          shoeColor: "#ECEAE4",
          shoeSole: "#B8B2A8",
          shoeAccent: "#566374",
          glasses: false,
          iem: false,
          shortSleeve: true
        }
      }
    },

    zhao: {
      id: "zhao",
      name: "赵英俊",
      seed: 19770728,
      headW: 48,
      headH: 43,
      torsoTopW: 26,
      torsoBotW: 31,
      torsoH: 48,
      legH: 42,
      armThick: 12.2,
      skinBase: ["#FFEBD9", "#F6D9C2"],
      skinMottle: ["#F0C4AC", "#FFF3E8", "#EBB69F"],
      skinLine: "#BE7262",
      blushColor: "rgba(235, 130, 118, 0.42)",
      eyeOuter: "#382215",
      eyeMid: "#885735",
      eyeWarm: "#E5BE82",
      hairBase: ["#21252C", "#2E3540"],
      hairMottle: ["#12151A", "#3D4755", "#191E25", "#515E70"],
      hairLine: "#14171C",
      hairStyle: "zhao_cloud_afro",
      thickBrows: true,
      defaultOutfit: "corduroy",
      outfitAliases: { past: "corduroy", stage: "live_rock", summer: "summer_tee", winter: "winter_coat" },
      outfits: {
        // 1. 2016 焦糖灯芯绒经典装
        corduroy: {
          label: "焦糖灯芯绒装",
          style: "corduroy_jacket",
          coatBase: ["#9B623D", "#7E4B2B"],
          coatMottle: ["#B57B52", "#63381E", "#8D5633"],
          coatLine: "#4D2C17",
          innerColor: "#F5ECE0",
          pantsBase: ["#46382E", "#342921"],
          pantsMottle: ["#5E4C3E", "#261E18"],
          pantsLine: "#241C16",
          shoeColor: "#4F3B2E",
          shoeSole: "#D9CFC3",
          buttons: "#D8B47E"
        },
        // 2. 2016 天台深咖短T（严格致敬第一批参考图天台造型！）
        summer_tee: {
          label: "天台深咖短T",
          style: "summer_tee",
          coatBase: ["#5B3C2B", "#462D1F"],
          coatMottle: ["#724E3A", "#352015"],
          coatLine: "#2C1B12",
          innerColor: "#5B3C2B",
          pantsBase: ["#363537", "#272628"],
          pantsMottle: ["#4C4B4E", "#1D1C1E"],
          pantsLine: "#1A191B",
          shoeColor: "#3A3736",
          shoeSole: "#DDD6CC",
          shortSleeve: true
        },
        // 3. 2016 雪夜格子夹克围巾
        winter_coat: {
          label: "雪夜格子夹克",
          style: "plaid_sherpa_scarf",
          coatBase: ["#3E5F4E", "#2F4A3C"],
          coatMottle: ["#527A66", "#233A2E"],
          plaidLine: "rgba(218, 165, 88, 0.36)",
          coatLine: "#1E3027",
          sherpaColor: "#F3EAE0",
          scarfColor: "#B83A35",
          scarfDark: "#8C2723",
          scarfLine: "#661B18",
          innerColor: "#EFE6DA",
          pantsBase: ["#443A32", "#332B24"],
          pantsMottle: ["#5A4E44", "#241E19"],
          pantsLine: "#221C17",
          shoeColor: "#5C3C26",
          shoeSole: "#352215"
        },
        // 4. 复古黑牛仔演出装
        live_rock: {
          label: "复古黑牛仔演出装",
          style: "rock_denim",
          coatBase: ["#313640", "#22262E"],
          coatMottle: ["#474F5E", "#171A20"],
          coatLine: "#16191F",
          innerColor: "#F2E7D8",
          rockAccent: "#D85642",
          pantsBase: ["#262930", "#1B1D22"],
          pantsMottle: ["#3A3E48", "#121316"],
          pantsLine: "#131518",
          shoeColor: "#202226",
          shoeSole: "#494D54",
          buttons: "#C9CDD4"
        }
      }
    },

    boss: {
      id: "boss",
      name: "小酒馆老板娘",
      seed: 19881012,
      headW: 46,
      headH: 42,
      torsoTopW: 23,
      torsoBotW: 29,
      torsoH: 47,
      legH: 41,
      armThick: 11.2,
      skinBase: ["#FFF0E6", "#FCE2D4"],
      skinMottle: ["#F6C8BA", "#FFF8F2"],
      skinLine: "#C7746E",
      blushColor: "rgba(240, 134, 132, 0.44)",
      eyeOuter: "#422A1E",
      eyeMid: "#8D5F3F",
      eyeWarm: "#E8CA94",
      hairBase: ["#46332B", "#5B4339"],
      hairMottle: ["#2F201A", "#73584B", "#3B2922"],
      hairLine: "#291C17",
      hairStyle: "boss_low_bun",
      gentleLashes: true,
      defaultOutfit: "tavern_apron",
      outfitAliases: { past: "tavern_apron", stage: "newyear_festive", winter: "winter_shawl", spring: "spring_casual" },
      outfits: {
        // 1. 酒馆棉麻围裙装
        tavern_apron: {
          label: "酒馆棉麻围裙",
          style: "apron_sweater",
          coatBase: ["#DFB4AD", "#CA9A92"],
          coatMottle: ["#ECC8C1", "#B6827B"],
          coatLine: "#8F5F59",
          apronBase: ["#5B718B", "#495D75"],
          apronLine: "#314154",
          innerColor: "#FBF4EA",
          pantsBase: ["#4E4846", "#3E3836"],
          pantsMottle: ["#635D5A", "#2F2A28"],
          pantsLine: "#2B2624",
          shoeColor: "#4A3C36",
          shoeSole: "#D5C8BC",
          skirt: true
        },
        // 2. 雪夜暗红棉袄披肩
        winter_shawl: {
          label: "雪夜暗红棉袄披肩",
          style: "quilted_shawl",
          coatBase: ["#8D353C", "#72272E"],
          coatMottle: ["#A84850", "#591D22"],
          coatLine: "#4D191E",
          shawlBase: ["#EFE2CE", "#DDD0B8"],
          shawlLine: "#A29078",
          innerColor: "#F8EFE2",
          pantsBase: ["#463D3B", "#352E2C"],
          pantsMottle: ["#5A504D", "#262120"],
          pantsLine: "#25201E",
          shoeColor: "#543832",
          shoeSole: "#36231F"
        },
        // 3. 除夕红盘扣新中式
        newyear_festive: {
          label: "除夕红盘扣新中式",
          style: "tang_festive",
          coatBase: ["#C83630", "#A92823"],
          coatMottle: ["#DE4F48", "#8C1E1A"],
          coatLine: "#701815",
          trimGold: "#E8C36E",
          innerColor: "#FBF4E6",
          pantsBase: ["#3B3334", "#2C2526"],
          pantsMottle: ["#504648", "#1F1A1B"],
          pantsLine: "#201B1C",
          shoeColor: "#8A2724",
          shoeSole: "#E2C488",
          skirt: true
        },
        // 4. 春日草绿开衫
        spring_casual: {
          label: "春日草绿开衫",
          style: "sage_cardigan",
          coatBase: ["#8BA888", "#749271"],
          coatMottle: ["#A5C1A2", "#5D7A5B"],
          coatLine: "#476045",
          innerColor: "#FBF6EC",
          pantsBase: ["#C7B49A", "#B29D82"],
          pantsMottle: ["#DAC9B0", "#9A866D"],
          pantsLine: "#7D6B55",
          shoeColor: "#785740",
          shoeSole: "#4E3828",
          buttons: "#9C7553"
        }
      }
    },

    traveler: {
      id: "traveler",
      name: "异乡女旅人",
      seed: 19950214,
      headW: 46,
      headH: 42,
      torsoTopW: 22,
      torsoBotW: 28,
      torsoH: 47,
      legH: 41,
      armThick: 11.0,
      skinBase: ["#FFF2E9", "#FDE5D7"],
      skinMottle: ["#F8CCBE", "#FFF8F4"],
      skinLine: "#C8756F",
      blushColor: "rgba(243, 136, 134, 0.45)",
      eyeOuter: "#492C1E",
      eyeMid: "#A26C45",
      eyeWarm: "#EED29A",
      hairBase: ["#6D4735", "#865B45"],
      hairMottle: ["#503224", "#A07359", "#5F3D2C", "#B4866A"],
      hairLine: "#43291D",
      hairStyle: "traveler_wavy_clip", // 彻底去掉贝雷帽！暖栗棕中长微卷披发 + 空气八字刘海 + 珍珠发夹
      gentleLashes: true,
      defaultOutfit: "winter_travel",
      outfitAliases: { past: "winter_travel", stage: "hsr_modern", commute: "commute_trench", newyear: "newyear_home" },
      outfits: {
        // 1. 2016 雪夜松绿呢大衣 + 奶白粗织围巾
        winter_travel: {
          label: "雪夜松绿呢大衣",
          style: "teal_coat_scarf",
          coatBase: ["#4D7C72", "#3B655C"],
          coatMottle: ["#64958A", "#2C4F48"],
          coatLine: "#23403A",
          scarfColor: "#FBF5E8",
          scarfDark: "#E4D8C3",
          scarfLine: "#BAA991",
          bagStrap: "#8B5C3B",
          innerColor: "#FBF5E8",
          pantsBase: ["#44464C", "#34363C"],
          pantsMottle: ["#595C64", "#26282C"],
          pantsLine: "#23252A",
          shoeColor: "#6F4933",
          shoeSole: "#462C1E",
          buttons: "#DFC07F"
        },
        // 2. 异乡卡其风衣
        commute_trench: {
          label: "异乡卡其风衣",
          style: "khaki_trench",
          coatBase: ["#CDB088", "#B6966C"],
          coatMottle: ["#DEC5A0", "#9E7E56"],
          coatLine: "#7C6040",
          innerColor: "#F7F3EA",
          innerStripe: "#4A5E7A",
          pantsBase: ["#3F4858", "#303846"],
          pantsMottle: ["#546074", "#232934"],
          pantsLine: "#202630",
          shoeColor: "#4D372B",
          shoeSole: "#2E2019",
          buttons: "#7A5838"
        },
        // 3. 2025 高铁燕麦白短外套
        hsr_modern: {
          label: "高铁燕麦白短外套",
          style: "oatmeal_cropped",
          coatBase: ["#F2EBE0", "#E2D7C6"],
          coatMottle: ["#FCF9F2", "#D0C3B0"],
          coatLine: "#9E907C",
          innerColor: "#8BA6BD",
          innerLine: "#627D94",
          pantsBase: ["#7D7066", "#685C53"],
          pantsMottle: ["#93857A", "#524840"],
          pantsLine: "#4A4038",
          shoeColor: "#F5F2EC",
          shoeSole: "#C6BEB2",
          shoeAccent: "#8BA6BD"
        },
        // 4. 除夕樱桃红软毛衣
        newyear_home: {
          label: "除夕樱桃红毛衣",
          style: "cherry_knit",
          coatBase: ["#CD464C", "#B0353B"],
          coatMottle: ["#E26469", "#91262B"],
          coatLine: "#751E22",
          collarWhite: "#FCF9F4",
          innerColor: "#FCF9F4",
          pantsBase: ["#DFD0BA", "#C9B79D"],
          pantsMottle: ["#ECE0CD", "#B29F85"],
          plaidAccent: "rgba(176, 53, 59, 0.25)",
          pantsLine: "#8F7C64",
          shoeColor: "#7C4C38",
          shoeSole: "#EFE6D8",
          skirt: true
        }
      }
    }
  };

  function resolveOutfit(profile, outfitKey) {
    if (!outfitKey) return profile.outfits[profile.defaultOutfit];
    if (profile.outfits[outfitKey]) return profile.outfits[outfitKey];
    const alias = profile.outfitAliases && profile.outfitAliases[outfitKey];
    if (alias && profile.outfits[alias]) return profile.outfits[alias];
    return profile.outfits[profile.defaultOutfit];
  }

  // -------------------------------------------------------------------------
  // 3. 标志性道具（天蓝电吉他、复古立麦、火车票、方言本、热酒杯、手机、信封）
  // -------------------------------------------------------------------------
  function drawWatercolorGuitar(ctx, rand, angle, scale) {
    ctx.save();
    ctx.rotate(angle || -0.45);
    ctx.scale(scale || 1, scale || 1);

    // 琴身（天蓝双切角电吉他，参考图原味水彩蓝）
    const bodyPts = [
      [-40, -14], [-28, -26], [-10, -24], [-2, -14], [10, -21], [20, -14],
      [20, 12], [8, 22], [-10, 26], [-32, 24], [-43, 8]
    ];
    wcWash(ctx, bodyPts, ["#6984B8", "#506BA0"], ["#8EA8DA", "#3C5485", "#7C97CB"], rand, {
      step: 8, wobble: 0.55, clouds: 6, edgePoolWidth: 2.4
    });
    inkLine(ctx, bodyPts, "#344466", 2.2, rand, true, 0.4);

    // 琴颈 + 琴头（右上斜伸）
    const neckPts = [[17, -6], [76, -5.5], [76, 5.5], [17, 6]];
    wcWash(ctx, neckPts, ["#46587C", "#33425E"], ["#5E739C", "#253147"], rand, { step: 8, wobble: 0.3, clouds: 2, edgePool: false });
    inkLine(ctx, neckPts, "#232E44", 2.0, rand, true, 0.3);

    const headPts = [[75, -9], [95, -10], [97, 8], [75, 9]];
    wcWash(ctx, headPts, ["#34425E", "#243047"], ["#4B5D80"], rand, { step: 6, wobble: 0.3, clouds: 1, edgePool: false });
    inkLine(ctx, headPts, "#1F293D", 2.0, rand, true, 0.3);

    // 弦钮
    ctx.fillStyle = "#E8E2D6";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(80 + i * 5.2, -11.5, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(80 + i * 5.2, 11.5, 1.8, 0, Math.PI * 2); ctx.fill();
    }

    // 拾音器 & 旋钮 & 琴弦
    const puPts = [[-17, -10], [-6, -10], [-6, 10], [-17, 10]];
    wcWash(ctx, puPts, ["#DCE5F2", "#C0CEE3"], ["#FFFFFF"], rand, { step: 5, wobble: 0.2, clouds: 1, edgePool: false });
    inkLine(ctx, puPts, "#364666", 1.5, rand, true, 0.2);

    ctx.strokeStyle = "rgba(244, 248, 255, 0.85)";
    ctx.lineWidth = 0.85;
    for (let s = -3.4; s <= 3.4; s += 1.7) {
      ctx.beginPath(); ctx.moveTo(-22, s); ctx.lineTo(86, s * 0.72); ctx.stroke();
    }
    ctx.fillStyle = "#E8EFF9";
    for (const [kx, ky] of [[-26, 12], [-18, 16], [-10, 14]]) {
      ctx.beginPath(); ctx.arc(kx, ky, 2.7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#3B4B6B"; ctx.lineWidth = 1.0; ctx.stroke();
    }
    ctx.restore();
  }

  function drawMicStand(ctx, x, micY, footY, rand) {
    ctx.save();
    const basePts = ellipsePts(x, footY - 2, 23, 7, 16);
    wcWash(ctx, basePts, ["#4D4B4A", "#353332"], ["#686563", "#232221"], rand, { step: 7, wobble: 0.4, clouds: 2, edgePool: false });
    inkLine(ctx, basePts, "#262423", 2.1, rand, true, 0.35);

    inkLine(ctx, [[x, footY - 4], [x, micY + 14]], "#3A3837", 4.0, rand, false, 0.3);
    inkLine(ctx, [[x - 1, footY - 6], [x - 1, micY + 16]], "#757270", 1.2, rand, false, 0.25);

    ctx.save();
    ctx.translate(x + 2, micY + 12);
    ctx.rotate(-0.62);
    inkLine(ctx, [[-12, 0], [8, 0]], "#868482", 5.8, rand, false, 0.22);
    const headPts = ellipsePts(13, 0, 10.5, 8.8, 14);
    wcWash(ctx, headPts, ["#CBCAC8", "#9D9C9A"], ["#EBEAE8", "#747371"], rand, { step: 5, wobble: 0.3, clouds: 2, edgePool: false });
    inkLine(ctx, headPts, "#51504E", 1.8, rand, true, 0.25);
    ctx.restore();
    ctx.restore();
  }

  function drawHeldItem(ctx, item, hx, hy, rand, dir) {
    if (!item) return;
    ctx.save();
    ctx.translate(hx, hy);
    if (item === "mic") {
      ctx.rotate(dir * 0.42);
      inkLine(ctx, [[0, 10], [0, -14]], "#36383D", 5.2, rand, false, 0.2);
      const mp = ellipsePts(0, -19, 7.2, 6.8, 12);
      wcWash(ctx, mp, ["#D5D5D3", "#A4A4A2"], ["#F0F0EE"], rand, { step: 4, wobble: 0.2, clouds: 1, edgePool: false });
      inkLine(ctx, mp, "#4E4E4C", 1.6, rand, true, 0.2);
    } else if (item === "cup" || item === "winecup") {
      const cp = [[-7, -7], [7, -7], [5.5, 8], [-5.5, 8]];
      wcWash(ctx, cp, ["#F7EFE3", "#E3D3BE"], ["#FFFFFF", "#CBB79C"], rand, { step: 5, wobble: 0.28, clouds: 2, edgePool: false });
      inkLine(ctx, cp, "#866E56", 1.8, rand, true, 0.25);
      ctx.strokeStyle = "#866E56"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(6.5, 0, 3.8, -1.2, 1.2); ctx.stroke();
    } else if (item === "ticket") {
      ctx.rotate(-0.18 * dir);
      const tp = [[-13, -7], [13, -7], [13, 7], [-13, 7]];
      wcWash(ctx, tp, ["#F9DFC7", "#EFC5A5"], ["#FFF2E4", "#DF9D78"], rand, { step: 6, wobble: 0.3, clouds: 2, edgePool: false });
      inkLine(ctx, tp, "#A0694E", 1.6, rand, true, 0.25);
      ctx.fillStyle = "#D45C4F";
      ctx.fillRect(-10, -4.5, 20, 2.2);
    } else if (item === "notebook") {
      ctx.rotate(0.14 * dir);
      const np = [[-12, -10], [12, -10], [12, 10], [-12, 10]];
      wcWash(ctx, np, ["#C88B59", "#A86E40"], ["#DFAA7C", "#8A562E"], rand, { step: 6, wobble: 0.3, clouds: 2, edgePool: false });
      inkLine(ctx, np, "#613C20", 1.8, rand, true, 0.25);
      inkLine(ctx, [[-8, -10], [-8, 10]], "#613C20", 1.5, rand, false, 0.2);
    } else if (item === "pen") {
      ctx.rotate(0.55);
      inkLine(ctx, [[-1, -18], [-1, 14]], "#3A4E6C", 3.2, rand, false, 0.2);
      ctx.fillStyle = "#222";
      ctx.beginPath(); ctx.moveTo(-2.5, 14); ctx.lineTo(0.5, 14); ctx.lineTo(-1, 19); ctx.closePath(); ctx.fill();
    } else if (item === "phone") {
      ctx.rotate(-0.18 * dir);
      const pp = [[-6.5, -11], [6.5, -11], [6.5, 11], [-6.5, 11]];
      wcWash(ctx, pp, ["#353A44", "#22262E"], ["#4B5260"], rand, { step: 5, wobble: 0.2, clouds: 1, edgePool: false });
      inkLine(ctx, pp, "#1D2026", 1.6, rand, true, 0.2);
      ctx.fillStyle = "rgba(255, 232, 185, 0.85)";
      ctx.fillRect(-4.5, -8.5, 9, 16);
    } else if (item === "guitar_case_open") {
      ctx.save();
      ctx.rotate(-0.22);
      const cp = [[-78, -12], [-18, -18], [4, -26], [24, -18], [26, 12], [6, 20], [-18, 16], [-78, 12], [-84, 0]];
      wcWash(ctx, cp, ["#9A70BD", "#7D54A1"], ["#B890DA", "#613C84"], rand, { step: 8, wobble: 0.5, clouds: 5 });
      inkLine(ctx, cp, "#513570", 2.2, rand, true, 0.4);
      ctx.save();
      ctx.translate(-8, -3);
      drawWatercolorGuitar(ctx, rand, 0.04, 0.72);
      ctx.restore();
      ctx.restore();
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 4. 灵魂五官与表情（琥珀星光大眼 + 爱心星芒高光 + 细金半框眼镜 + 珊瑚红晕）
  // -------------------------------------------------------------------------
  function drawStarEyeV45(ctx, cx, cy, rx, ry, profile, mode, gazeX, gazeY) {
    ctx.save();
    ctx.translate(cx, cy);

    if (mode === "closed" || mode === "smile_closed" || mode === "sing_closed") {
      ctx.strokeStyle = profile.eyeOuter;
      ctx.lineWidth = 3.0;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (mode === "smile_closed") {
        ctx.arc(0, 2, rx * 0.82, Math.PI * 1.12, Math.PI * 1.88);
      } else {
        ctx.arc(0, -3, rx * 0.82, Math.PI * 0.14, Math.PI * 0.86);
      }
      ctx.stroke();
      // 轻柔小睫毛尖
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(rx * 0.76, mode === "smile_closed" ? -2 : 2);
      ctx.lineTo(rx * 1.02, mode === "smile_closed" ? -5 : 4.5);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 柔和白眼球底
    ctx.fillStyle = "#FFFDF9";
    ctx.beginPath();
    ctx.ellipse(0, 0.5, rx * 0.96, ry * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();

    // 渐变焦糖琥珀虹膜（融合旧图琥珀温柔 + 新图宝石通透层次！）
    const px = gazeX * 1.6, py = gazeY * 1.1;
    const irisGrad = ctx.createRadialGradient(px, py - ry * 0.25, rx * 0.12, px, py + ry * 0.15, rx * 0.92);
    irisGrad.addColorStop(0, profile.eyeOuter);
    irisGrad.addColorStop(0.45, profile.eyeMid);
    irisGrad.addColorStop(0.85, profile.eyeWarm);
    irisGrad.addColorStop(1, "#F7E3B5");

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0.5, rx * 0.92, ry * 0.90, 0, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(px, py + 0.5, rx * 0.84, ry * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();

    // 上半部深邃瞳影（增强立体动漫星光感）
    ctx.fillStyle = "rgba(38, 22, 14, 0.42)";
    ctx.beginPath();
    ctx.ellipse(px, py - ry * 0.32, rx * 0.88, ry * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    // 中央深瞳仁
    ctx.fillStyle = "#2A180F";
    ctx.beginPath();
    ctx.ellipse(px, py + 0.4, rx * 0.34, ry * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // 下方暖金星辉下弦月反光
    ctx.fillStyle = "rgba(255, 240, 202, 0.72)";
    ctx.beginPath();
    ctx.ellipse(px + 0.6, py + ry * 0.48, rx * 0.48, ry * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // 主高光：精致爱心星光白点（参考图灵魂！）
    ctx.fillStyle = "#FFFFFF";
    const hx = px - rx * 0.30, hy = py - ry * 0.28;
    ctx.beginPath();
    ctx.arc(hx - 1.5, hy - 0.5, 2.3, 0, Math.PI * 2);
    ctx.arc(hx + 1.5, hy - 0.5, 2.3, 0, Math.PI * 2);
    ctx.moveTo(hx - 3.6, hy + 0.4);
    ctx.lineTo(hx, hy + 4.4);
    ctx.lineTo(hx + 3.6, hy + 0.4);
    ctx.fill();

    // 右下副高光圆点
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.arc(px + rx * 0.32, py + ry * 0.24, 1.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 虹膜外细描环
    ctx.strokeStyle = profile.eyeOuter;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(px, py + 0.5, rx * 0.84, ry * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 利落上眼线与卷翘睫毛（融合新参考图②/⑥精致眼妆！）
    ctx.strokeStyle = "#2A1B14";
    ctx.lineWidth = profile.gentleLashes ? 3.2 : 2.9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-rx * 1.02, -ry * 0.14);
    ctx.quadraticCurveTo(0, -ry * 1.18, rx * 1.04, -ry * 0.12);
    ctx.stroke();

    // 柔和下眼线半弧
    ctx.strokeStyle = "rgba(96, 62, 46, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 1.0, rx * 0.82, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();

    // 标志性眼尾微星光三点（参考图①-⑥点睛之笔）
    const sign = cx < 0 ? -1 : 1;
    ctx.fillStyle = "#E4C080";
    for (const [dx, dy, r] of [
      [sign * (rx * 1.02), -ry * 0.36, 1.5],
      [sign * (rx * 1.14), -ry * 0.04, 1.25],
      [sign * (rx * 1.04), ry * 0.28, 1.15]
    ]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }

    // 含泪水光
    if (mode === "teary") {
      ctx.fillStyle = "rgba(218, 240, 255, 0.88)";
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.68, rx * 0.68, ry * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(182, 224, 255, 0.90)";
      ctx.beginPath();
      ctx.arc(sign * rx * 0.44, ry * 0.98, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawExpressionV45(ctx, profile, outfit, expr, shiftX, sideRatio, blinkAmt, mouthOpen) {
    const eyeY = 3.5;
    const spread = 18.2 * (1 - Math.abs(sideRatio) * 0.16);
    const leftX = shiftX - spread;
    const rightX = shiftX + spread;
    const lScale = sideRatio < 0 ? 1 - Math.abs(sideRatio) * 0.16 : 1.0;
    const rScale = sideRatio > 0 ? 1 - Math.abs(sideRatio) * 0.16 : 1.0;

    // 柔和暖珊瑚水彩腮红
    softHalo(ctx, leftX - 4, eyeY + 13, 14.5 * lScale, 7.6, profile.blushColor);
    softHalo(ctx, rightX + 4, eyeY + 13, 14.5 * rScale, 7.6, profile.blushColor);

    const eyeRx = 11.2, eyeRy = 10.6;
    let eyeMode = "normal";
    if (blinkAmt > 0.72) eyeMode = "closed";
    else if (expr === "sing" || expr === "sing_closed") eyeMode = "sing_closed";
    else if (expr === "happy_closed" || expr === "laugh") eyeMode = "smile_closed";
    else if (expr === "teary" || expr === "sad") eyeMode = "teary";

    const gazeX = sideRatio * 0.85;
    const gazeY = expr === "sad" ? 0.65 : (expr === "excited" ? -0.3 : 0);

    drawStarEyeV45(ctx, leftX, eyeY, eyeRx * lScale, eyeRy, profile, eyeMode, gazeX, gazeY);
    drawStarEyeV45(ctx, rightX, eyeY, eyeRx * rScale, eyeRy, profile, eyeMode, gazeX, gazeY);

    // 精致鼻头小粉点
    ctx.fillStyle = "rgba(232, 128, 122, 0.58)";
    ctx.beginPath();
    ctx.ellipse(shiftX, eyeY + 8.5, 2.3, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 细金半框眼镜（仅 2025 线薛之谦佩戴，轻盈优雅、绝不压住大眼高光！）
    if (outfit.glasses) {
      ctx.save();
      ctx.strokeStyle = "#8C6E48";
      ctx.lineWidth = 1.9;
      ctx.lineCap = "round";
      const drawHalfLens = (lx, sc) => {
        const w = 13.8 * sc;
        // 上沿极细金丝 + 优雅圆弧底半框
        ctx.strokeStyle = "rgba(182, 148, 96, 0.75)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(lx - w, eyeY - 9.5);
        ctx.quadraticCurveTo(lx, eyeY - 11.5, lx + w, eyeY - 9.5);
        ctx.stroke();

        ctx.strokeStyle = "#5C4736";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(lx - w * 0.96, eyeY - 1.5);
        ctx.bezierCurveTo(lx - w * 0.95, eyeY + 13.5, lx + w * 0.95, eyeY + 13.5, lx + w * 0.96, eyeY - 1.5);
        ctx.stroke();

        // 镜片微反光斜纹
        ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lx - w * 0.55, eyeY - 6.5);
        ctx.lineTo(lx - w * 0.20, eyeY - 9.2);
        ctx.stroke();
      };
      drawHalfLens(leftX, lScale);
      drawHalfLens(rightX, rScale);
      // 细金鼻梁桥
      ctx.strokeStyle = "#8C6E48";
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(shiftX - 3.8, eyeY - 1.2);
      ctx.quadraticCurveTo(shiftX, eyeY - 3.6, shiftX + 3.8, eyeY - 1.2);
      ctx.stroke();
      ctx.restore();
    }

    // 灵动眉毛
    ctx.save();
    ctx.strokeStyle = profile.hairLine;
    ctx.lineWidth = profile.thickBrows ? 3.2 : 2.2;
    ctx.lineCap = "round";
    const browY = eyeY - 15.8;
    const bw = 7.4;
    const drawBrow = (bx, sign, sc) => {
      ctx.beginPath();
      if (expr === "nervous" || expr === "sad" || expr === "teary" || expr === "sing" || expr === "sing_closed") {
        ctx.moveTo(bx - sign * bw * sc, browY + 2.8);
        ctx.quadraticCurveTo(bx, browY - 1.2, bx + sign * bw * 0.82 * sc, browY - 1.5);
      } else if (expr === "excited" || expr === "determined" || expr === "confident") {
        ctx.moveTo(bx - sign * bw * sc, browY - 2.2);
        ctx.quadraticCurveTo(bx, browY + 0.5, bx + sign * bw * 0.85 * sc, browY + 2.6);
      } else {
        ctx.moveTo(bx - sign * bw * sc, browY + 0.6);
        ctx.quadraticCurveTo(bx, browY - 2.4, bx + sign * bw * 0.85 * sc, browY + 0.4);
      }
      ctx.stroke();
    };
    drawBrow(leftX, -1, lScale);
    drawBrow(rightX, 1, rScale);
    ctx.restore();

    // 精致嘴巴
    ctx.save();
    const my = eyeY + 17.5;
    const mx = shiftX;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (expr === "excited" || expr === "happy_open" || expr === "laugh" || expr === "sing" || expr === "sing_closed" || mouthOpen > 0.25) {
      const openH = (expr === "excited" || expr === "laugh") ? 10.5 : (7.2 + mouthOpen * 4.5);
      const openW = (expr === "excited" || expr === "laugh") ? 10.5 : 8.5;
      ctx.fillStyle = "#E88782";
      ctx.beginPath();
      ctx.moveTo(mx - openW, my - 1.5);
      ctx.quadraticCurveTo(mx, my - 3.2, mx + openW, my - 1.5);
      ctx.bezierCurveTo(mx + openW * 0.9, my + openH, mx - openW * 0.9, my + openH, mx - openW, my - 1.5);
      ctx.fill();
      // 可爱小虎牙
      if (expr === "excited" || expr === "laugh" || expr === "happy_open") {
        ctx.fillStyle = "#FFFDF9";
        ctx.beginPath();
        ctx.moveTo(mx + 2.2, my - 1.8);
        ctx.lineTo(mx + 4.8, my + 2.2);
        ctx.lineTo(mx + 7.2, my - 1.6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "#B85955";
      ctx.lineWidth = 1.9;
      ctx.stroke();
    } else if (expr === "sad" || expr === "teary") {
      ctx.strokeStyle = "#B85955";
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(mx - 5.2, my + 3.0);
      ctx.quadraticCurveTo(mx, my - 0.8, mx + 5.2, my + 3.0);
      ctx.stroke();
    } else if (expr === "determined" || expr === "serious") {
      ctx.strokeStyle = "#B85955";
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(mx - 4.8, my + 1.0);
      ctx.quadraticCurveTo(mx, my + 2.2, mx + 5.2, my + 0.5);
      ctx.stroke();
    } else {
      ctx.strokeStyle = "#B85955";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(mx - 5.8, my - 0.2);
      ctx.quadraticCurveTo(mx, my + 5.0, mx + 5.8, my - 0.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 5. 四位角色专属精绘发型系统（彻底重构！）
  // -------------------------------------------------------------------------

  // 工具：构建蓬松云朵泡芙瓣轮廓（由 N 个相交鼓胀圆弧组成，绝无尖刺！）
  function drawCloudAfroBlob(ctx, cx, cy, rx, ry, puffCount, profile, rand, isBack, sideRatio) {
    // 1) 生成外围 22 颗大小错落的圆润云朵泡芙中心
    const puffs = [];
    for (let i = 0; i < puffCount; i++) {
      const a = (i / puffCount) * Math.PI * 2;
      const wave = 1 + 0.08 * Math.sin(i * 2.7 + 0.4) + (rand() - 0.5) * 0.08;
      // 下颚底部略收以露出脖颈与肩膀
      const bottomPinch = (!isBack && Math.sin(a) > 0.58) ? 0.72 : 1.0;
      const px = cx + Math.cos(a) * rx * 0.76 * wave;
      const py = cy + Math.sin(a) * ry * 0.76 * wave * bottomPinch;
      const pr = (15.5 + (i % 3) * 3.0 + rand() * 3.8) * (bottomPinch < 1 ? 0.78 : 1.0);
      puffs.push({ x: px, y: py, r: pr, a });
    }

    // 2) 外圈深炭描边层（所有泡芙外扩 2.6px 合并，形成天然完美的圆润云瓣花边轮廓！）
    ctx.save();
    ctx.fillStyle = profile.hairLine;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.80, ry * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) 水彩墨黑主底填充层（覆盖内部描边，只留最外围云瓣轮廓线！）
    const baseGrad = ctx.createRadialGradient(cx - rx * 0.18, cy - ry * 0.25, rx * 0.1, cx, cy, rx * 1.1);
    baseGrad.addColorStop(0, "#38414E");
    baseGrad.addColorStop(0.55, profile.hairBase[0]);
    baseGrad.addColorStop(1, "#181C22");
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.78, ry * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4) 内部立体云朵卷毛瓣层次（一团团柔和墨晕 + C形卷曲弧线，避免高反差圆点！）
    for (let i = 0; i < 22; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * 0.68;
      const mx = cx + Math.cos(ang) * rx * dist;
      const my = cy + Math.sin(ang) * ry * dist;
      const mr = 8.5 + rand() * 9.5;
      const isTopLight = my < cy - ry * 0.14;
      ctx.fillStyle = isTopLight
        ? (rand() > 0.5 ? "rgba(76, 88, 106, 0.22)" : "rgba(22, 26, 33, 0.36)")
        : "rgba(14, 17, 22, 0.38)";
      ctx.beginPath();
      ctx.ellipse(mx, my, mr * 1.12, mr * 0.86, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();

      // 立体泡芙瓣内弧（C形蓬松卷瓣线，清晰呈现一朵朵卷毛质感！）
      ctx.strokeStyle = isTopLight ? "rgba(116, 132, 152, 0.28)" : "rgba(10, 12, 16, 0.48)";
      ctx.lineWidth = 1.85;
      ctx.lineCap = "round";
      const sA = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(mx, my, mr * 0.72, sA, sA + Math.PI * 0.92);
      ctx.stroke();
    }

    // 5) 顶部柔和天光水彩高光团（像棉花糖顶面的柔光呼吸）
    softHalo(ctx, cx - rx * 0.16, cy - ry * 0.40, rx * 0.46, ry * 0.24, "rgba(138, 154, 176, 0.24)");

    // 6) 外缘 9 根灵动小卷毛丝（微风呼吸感）
    ctx.strokeStyle = profile.hairLine;
    ctx.lineWidth = 1.75;
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const p = puffs[Math.floor((i + 0.5) * (puffCount / 9)) % puffCount];
      if (!isBack && Math.sin(p.a) > 0.52) continue;
      const ox = p.x + Math.cos(p.a) * (p.r + 3.5);
      const oy = p.y + Math.sin(p.a) * (p.r + 3.5);
      ctx.beginPath();
      ctx.arc(ox + Math.cos(p.a + 0.7) * 4, oy + Math.sin(p.a + 0.7) * 4, 4.8 + (i % 2) * 1.8, p.a - 0.9, p.a + 1.1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHairBackV45(ctx, profile, isBack, sideRatio, rand, sway) {
    const hw = profile.headW, hh = profile.headH;
    const sw = sway || 0;

    if (profile.hairStyle === "zhao_cloud_afro") {
      // 赵英俊超大超蓬松云朵泡芙瓣爆炸头（头宽 ~1.76 倍！）
      const cx = -sideRatio * 7;
      const cy = -19;
      drawCloudAfroBlob(ctx, cx, cy, hw * 1.76, hh * 1.62, 22, profile, rand, isBack, sideRatio);
      return;
    }

    if (profile.hairStyle === "traveler_wavy_clip") {
      // 异乡女旅人：暖栗棕中长微卷披发（柔和波浪发尾自然垂过双肩，彻底无帽！）
      const hairPts = [
        [-hw * 1.14, -hh * 0.58], [-hw * 0.85, -hh * 1.16], [0, -hh * 1.28], [hw * 0.85, -hh * 1.16], [hw * 1.14, -hh * 0.58],
        [hw * 1.24, hh * 0.10],
        [hw * 1.18 + sw * 0.5, hh * 0.72],
        [hw * 1.32 + sw, hh * 1.28],
        [hw * 0.96 + sw * 0.9, hh * 1.56],
        [hw * 0.52 + sw * 0.7, hh * 1.40],
        [hw * 0.18 + sw * 0.8, hh * 1.62],
        [-hw * 0.22 + sw * 0.8, hh * 1.58],
        [-hw * 0.58 + sw * 0.7, hh * 1.38],
        [-hw * 0.96 + sw * 0.9, hh * 1.55],
        [-hw * 1.32 + sw, hh * 1.26],
        [-hw * 1.18 + sw * 0.5, hh * 0.72],
        [-hw * 1.24, hh * 0.10]
      ];
      wcWash(ctx, hairPts, profile.hairBase, profile.hairMottle, rand, { step: 11, wobble: 0.65, clouds: 9, cloudAlpha: 0.28 });
      inkLine(ctx, hairPts, profile.hairLine, 2.3, rand, true, 0.45);
      // 背面披发飘逸分缕纹路与柔和暖栗高光带
      if (isBack) {
        softHalo(ctx, 0, -hh * 0.46, hw * 0.74, hh * 0.20, "rgba(230, 186, 150, 0.30)");
        for (const ox of [-26, -8, 10, 26]) {
          inkLine(ctx, [
            [ox * 0.65, -hh * 0.4],
            [ox + sw * 0.4, hh * 0.5],
            [ox * 1.06 + sw * 0.9, hh * 1.38]
          ], "rgba(67, 41, 29, 0.38)", 1.5, rand, false, 0.3);
        }
      }
      return;
    }

    if (profile.hairStyle === "boss_low_bun") {
      // 小酒馆老板娘：背面先画后脑主发，再把低发髻+暖玉木簪叠加在最表层！正面时低发髻从耳后探出
      const backPts = [
        [-hw * 1.12, -hh * 0.48], [-hw * 0.88, -hh * 1.14], [0, -hh * 1.26], [hw * 0.88, -hh * 1.14], [hw * 1.12, -hh * 0.48],
        [hw * 1.10, hh * 0.42], [hw * 0.52, hh * 0.86], [0, hh * 0.90], [-hw * 0.52, hh * 0.86], [-hw * 1.10, hh * 0.42]
      ];
      const drawBunAndPin = () => {
        const bunX = isBack ? 0 : (sideRatio === 0 ? 34 : -sideRatio * 38);
        const bunY = isBack ? hh * 0.58 : hh * 0.44;
        const pinAngle = isBack ? -0.28 : (sideRatio < 0 ? 0.36 : -0.36);
        ctx.save();
        ctx.translate(bunX, bunY);
        ctx.rotate(pinAngle);
        inkLine(ctx, [[-36, 0], [36, 0]], "#875637", 3.6, rand, false, 0.2);
        ctx.fillStyle = "#9CC2A8";
        ctx.beginPath(); ctx.arc(35, 0, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#486B55"; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.68)";
        ctx.beginPath(); ctx.arc(33.4, -1.6, 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const bunPts = ellipsePts(bunX, bunY, isBack ? 24 : 18, isBack ? 19 : 16, 16);
        wcWash(ctx, bunPts, profile.hairBase, profile.hairMottle, rand, { step: 7, wobble: 0.5, clouds: 5 });
        inkLine(ctx, bunPts, profile.hairLine, 2.2, rand, true, 0.4);
        inkLine(ctx, [[bunX - 11, bunY - 4], [bunX, bunY - 9], [bunX + 12, bunY - 2]], "rgba(255,235,215,0.26)", 1.6, rand, false, 0.25);
      };

      if (isBack) {
        wcWash(ctx, backPts, profile.hairBase, profile.hairMottle, rand, { step: 10, wobble: 0.6, clouds: 7 });
        inkLine(ctx, backPts, profile.hairLine, 2.2, rand, true, 0.42);
        softHalo(ctx, 0, -hh * 0.50, hw * 0.62, hh * 0.18, "rgba(220, 188, 168, 0.24)");
        drawBunAndPin();
      } else {
        drawBunAndPin();
        wcWash(ctx, backPts, profile.hairBase, profile.hairMottle, rand, { step: 10, wobble: 0.6, clouds: 7 });
        inkLine(ctx, backPts, profile.hairLine, 2.2, rand, true, 0.42);
      }
      return;
    }

    // 薛之谦：蓬松分缕后脑廓形（圆润轻盈有发尾碎梢，绝无怪异尖角！）
    const xueBack = [
      [-hw * 1.16, -hh * 0.48],
      [-hw * 1.02, -hh * 1.08],
      [-hw * 0.48, -hh * 1.32],
      [0, -hh * 1.38],
      [hw * 0.50, -hh * 1.32],
      [hw * 1.02, -hh * 1.08],
      [hw * 1.16, -hh * 0.48],
      [hw * 1.24, hh * 0.08],
      [hw * 1.08, hh * 0.52],
      [hw * 0.72, hh * 0.82],
      [hw * 0.24, hh * 0.88],
      [-hw * 0.24, hh * 0.88],
      [-hw * 0.72, hh * 0.82],
      [-hw * 1.08, hh * 0.52],
      [-hw * 1.24, hh * 0.08]
    ];
    wcWash(ctx, xueBack, profile.hairBase, profile.hairMottle, rand, { step: 11, wobble: 0.75, clouds: 9, cloudAlpha: 0.30 });
    inkLine(ctx, xueBack, profile.hairLine, 2.3, rand, true, 0.48);
  }

  function drawHairFrontV45(ctx, profile, isBack, sideRatio, shiftX, rand, sway) {
    const hw = profile.headW, hh = profile.headH;
    const sw = sway || 0;

    if (isBack) {
      if (profile.hairStyle === "xue_feathered_comma") {
        // 背面层次分缕发丝与头顶自然发旋 + 一缕隐约墨蓝光泽
        const backLocks = [
          [-hw * 1.16, -hh * 0.40], [-hw * 0.98, -hh * 1.08], [-hw * 0.46, -hh * 1.34],
          [0, -hh * 1.39], [hw * 0.48, -hh * 1.34], [hw * 0.98, -hh * 1.08], [hw * 1.16, -hh * 0.40],
          [hw * 1.26, hh * 0.14], [hw * 1.06, hh * 0.42], [hw * 1.16, hh * 0.64],
          [hw * 0.76, hh * 0.88], [hw * 0.44, hh * 0.76], [hw * 0.20, hh * 1.00],
          [0, hh * 0.84], [-hw * 0.22, hh * 0.98], [-hw * 0.46, hh * 0.76],
          [-hw * 0.78, hh * 0.88], [-hw * 1.14, hh * 0.64], [-hw * 1.04, hh * 0.42], [-hw * 1.26, hh * 0.14]
        ];
        wcWash(ctx, backLocks, profile.hairBase, profile.hairMottle, rand, { step: 10, wobble: 0.7, clouds: 10, cloudAlpha: 0.32 });
        inkLine(ctx, backLocks, profile.hairLine, 2.3, rand, true, 0.45);
        // 顶部柔和光环与头旋
        softHalo(ctx, -4, -hh * 0.56, hw * 0.72, hh * 0.24, "rgba(146, 162, 178, 0.22)");
        softHalo(ctx, 2, -hh * 0.86, 13, 9, "rgba(18, 22, 26, 0.65)");
        // 轻盈挑出呆毛与碎发
        inkLine(ctx, [[-4, -hh * 1.34], [6, -hh * 1.56], [16, -hh * 1.44]], profile.hairLine, 2.1, rand, false, 0.3);
        // 背面一缕微弱墨蓝高光挑染
        inkLine(ctx, [[-hw * 0.56, -hh * 0.42], [-hw * 0.72, hh * 0.22], [-hw * 0.62, hh * 0.68]], "rgba(74, 111, 165, 0.62)", 3.8, rand, false, 0.35);
      }
      return;
    }

    // ---- 1. 赵英俊：前额蓬松小云瓣刘海（清爽露浓眉！） ----
    if (profile.hairStyle === "zhao_cloud_afro") {
      const browPuffs = [
        [shiftX - 36, -hh * 0.52, 12.5],
        [shiftX - 20, -hh * 0.66, 13.5],
        [shiftX - 2, -hh * 0.72, 14.0],
        [shiftX + 16, -hh * 0.66, 13.5],
        [shiftX + 34, -hh * 0.52, 12.5]
      ];
      ctx.save();
      for (const [bx, by, br] of browPuffs) {
        ctx.fillStyle = profile.hairLine;
        ctx.beginPath(); ctx.arc(bx, by + 1.8, br + 1.8, 0.1, Math.PI - 0.1); ctx.fill();
        ctx.fillStyle = profile.hairBase[0];
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(105, 120, 140, 0.32)";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(bx, by - 1, br * 0.58, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // ---- 2. 异乡女旅人：暖栗棕温柔空气八字刘海 + 侧边珍珠小发夹（彻底无帽！） ----
    if (profile.hairStyle === "traveler_wavy_clip") {
      const topPts = [
        [-hw * 1.12, -hh * 0.16], [-hw * 1.06, -hh * 0.88], [-hw * 0.55, -hh * 1.24],
        [0, -hh * 1.32], [hw * 0.55, -hh * 1.24], [hw * 1.06, -hh * 0.88], [hw * 1.12, -hh * 0.16],
        [hw * 0.96, hh * 0.42], [hw * 0.80, hh * 0.04],
        [hw * 0.66 + shiftX * 0.25, -hh * 0.40],
        [shiftX + 12, -hh * 0.28], [shiftX + 2, -hh * 0.66],
        [shiftX - 10, -hh * 0.26],
        [-hw * 0.66 + shiftX * 0.25, -hh * 0.40],
        [-hw * 0.80, hh * 0.04], [-hw * 0.96, hh * 0.42]
      ];
      wcWash(ctx, topPts, profile.hairBase, profile.hairMottle, rand, { step: 9, wobble: 0.58, clouds: 8, cloudAlpha: 0.28 });
      inkLine(ctx, topPts, profile.hairLine, 2.2, rand, true, 0.42);

      // 空气感八字微卷碎刘海（中间两缕柔滑垂落）
      const bang1 = [[shiftX - 4, -hh * 0.72], [shiftX - 12, -hh * 0.40], [shiftX - 18, -hh * 0.16]];
      const bang2 = [[shiftX + 4, -hh * 0.72], [shiftX + 13, -hh * 0.40], [shiftX + 20, -hh * 0.16]];
      inkLine(ctx, bang1, profile.hairLine, 1.8, rand, false, 0.25);
      inkLine(ctx, bang2, profile.hairLine, 1.8, rand, false, 0.25);

      // 柔美发丝暖金高光弧
      softHalo(ctx, shiftX - 12, -hh * 0.82, 22, 8, "rgba(242, 206, 174, 0.34)");
      softHalo(ctx, shiftX + 16, -hh * 0.78, 18, 7, "rgba(242, 206, 174, 0.28)");

      // 侧边精致复古珍珠小发夹（佩戴在左侧鬓发上方，点亮温柔气质！）
      if (sideRatio > -0.75) {
        const cx = shiftX - hw * 0.62, cy = -hh * 0.48;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.42);
        ctx.fillStyle = "#E8C37A";
        ctx.strokeStyle = "#8C6532";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-11, -2.5, 22, 5, 2.5);
        ctx.fill(); ctx.stroke();
        // 三颗温润小珍珠
        for (const px of [-6.2, 0, 6.2]) {
          ctx.fillStyle = "#FFFBF2";
          ctx.beginPath(); ctx.arc(px, 0, 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#B89A74"; ctx.lineWidth = 0.9; ctx.stroke();
        }
        ctx.restore();
      }
      return;
    }

    // ---- 3. 小酒馆老板娘：温婉侧分柔和刘海 + 垂耳温柔碎发 ----
    if (profile.hairStyle === "boss_low_bun") {
      const topPts = [
        [-hw * 1.06, -hh * 0.14], [-hw * 0.98, -hh * 0.86], [-hw * 0.48, -hh * 1.22],
        [0, -hh * 1.28], [hw * 0.52, -hh * 1.22], [hw * 1.00, -hh * 0.86], [hw * 1.06, -hh * 0.14],
        [hw * 0.92, hh * 0.30], [hw * 0.76, -hh * 0.18],
        [shiftX + 10, -hh * 0.62], [shiftX - 18, -hh * 0.32],
        [-hw * 0.78, -hh * 0.12], [-hw * 0.92, hh * 0.30]
      ];
      wcWash(ctx, topPts, profile.hairBase, profile.hairMottle, rand, { step: 9, wobble: 0.55, clouds: 7 });
      inkLine(ctx, topPts, profile.hairLine, 2.2, rand, true, 0.4);
      softHalo(ctx, shiftX + 4, -hh * 0.82, 24, 7.5, "rgba(220, 188, 168, 0.25)");
      // 两缕温柔垂落耳边发丝
      inkLine(ctx, [[-hw * 0.90, hh * 0.08], [-hw * 0.96 + sw * 0.3, hh * 0.52], [-hw * 0.86 + sw * 0.4, hh * 0.78]], profile.hairLine, 2.2, rand, false, 0.3);
      inkLine(ctx, [[hw * 0.90, hh * 0.08], [hw * 0.96 + sw * 0.3, hh * 0.52], [hw * 0.86 + sw * 0.4, hh * 0.78]], profile.hairLine, 2.2, rand, false, 0.3);
      return;
    }

    // ---- 4. 薛之谦：精修四六分逗号分缕碎发 + 墨蓝高光挑染（融合新参考图①②⑤⑥与旧图水彩韵味！） ----
    const partX = shiftX - 4.5;
    // 主冠层蓬松分缕造型（左/右两翼外扩轻盈碎梢，彻底摆脱铁盔感！）
    const crownPts = [
      [-hw * 1.18, -hh * 0.06],
      [-hw * 1.28, -hh * 0.28], // 左翼飞扬碎发梢
      [-hw * 1.10, -hh * 0.56],
      [-hw * 1.14, -hh * 0.90],
      [-hw * 0.68, -hh * 1.28],
      [-hw * 0.16, -hh * 1.40],
      [hw * 0.36, -hh * 1.36],
      [hw * 0.84, -hh * 1.14],
      [hw * 1.16, -hh * 0.78],
      [hw * 1.14, -hh * 0.46],
      [hw * 1.28, -hh * 0.22], // 右翼飞扬碎发梢
      [hw * 1.16, hh * 0.04],
      [hw * 0.98, hh * 0.30],
      [hw * 0.84, -hh * 0.10],
      [hw * 0.62, -hh * 0.44],
      [partX + 18, -hh * 0.52],
      [partX, -hh * 0.74],       // 清晰四六分中分呼吸缝！
      [partX - 18, -hh * 0.50],
      [-hw * 0.68, -hh * 0.42],
      [-hw * 0.86, -hh * 0.08],
      [-hw * 1.00, hh * 0.28]
    ];
    wcWash(ctx, crownPts, profile.hairBase, profile.hairMottle, rand, { step: 9, wobble: 0.65, clouds: 10, cloudAlpha: 0.32 });

    // 左/右标志性飘逸 S 形逗号分缕刘海（清晰分层、自然框出精致眉眼！）
    const commaL = [
      [partX - 1, -hh * 0.76],
      [partX - 20, -hh * 0.64],
      [partX - 31 + sw * 0.2, -hh * 0.28],
      [partX - 21 + sw * 0.3, -hh * 0.14],
      [partX - 12 + sw * 0.2, -hh * 0.36],
      [partX - 4, -hh * 0.56]
    ];
    const commaR = [
      [partX + 2, -hh * 0.76],
      [partX + 22, -hh * 0.66],
      [partX + 35 + sw * 0.2, -hh * 0.26],
      [partX + 24 + sw * 0.3, -hh * 0.10],
      [partX + 14 + sw * 0.2, -hh * 0.38],
      [partX + 5, -hh * 0.58]
    ];
    const centerWisp = [
      [partX + 1, -hh * 0.72],
      [partX + 9 + sw * 0.2, -hh * 0.42],
      [partX + 4 + sw * 0.3, -hh * 0.18],
      [partX - 2, -hh * 0.40]
    ];

    wcWash(ctx, commaL, ["#2A3035", "#3A4248"], ["#1A1E22", "#525D64"], rand, { step: 7, wobble: 0.4, clouds: 3, edgePool: false });
    wcWash(ctx, commaR, ["#2A3035", "#3A4248"], ["#1A1E22", "#525D64"], rand, { step: 7, wobble: 0.4, clouds: 3, edgePool: false });
    wcWash(ctx, centerWisp, ["#2A3035", "#384046"], ["#1A1E22"], rand, { step: 6, wobble: 0.3, clouds: 1, edgePool: false });

    // 参考图⑤灵魂细节：左侧鬓发一缕微弱而灵动的「墨蓝高光挑染」！
    const blueLock = [
      [-hw * 0.78, -hh * 0.68],
      [-hw * 0.96, -hh * 0.32],
      [-hw * 0.88 + sw * 0.3, hh * 0.06],
      [-hw * 0.74 + sw * 0.2, -hh * 0.12],
      [-hw * 0.66, -hh * 0.46]
    ];
    ctx.save();
    traceSmooth(ctx, blueLock, true);
    ctx.fillStyle = "rgba(68, 108, 166, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(42, 68, 108, 0.55)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();

    // 柔和丝滑天使光发丝高光带（融合新参考图①②⑥通透精致感）
    softHalo(ctx, shiftX - 18, -hh * 0.94, 20, 6.5, "rgba(182, 198, 214, 0.28)");
    softHalo(ctx, shiftX + 20, -hh * 0.90, 22, 7.0, "rgba(182, 198, 214, 0.26)");

    // 外廓与分缕清晰柔韧墨线
    inkLine(ctx, crownPts, profile.hairLine, 2.3, rand, true, 0.44);
    inkLine(ctx, commaL, profile.hairLine, 1.9, rand, true, 0.32);
    inkLine(ctx, commaR, profile.hairLine, 1.9, rand, true, 0.32);
    inkLine(ctx, centerWisp, profile.hairLine, 1.6, rand, true, 0.25);

    // 头顶两根俏皮轻盈呆毛 + 修颜耳侧轻碎发 + 几道内部自然发丝走势线
    inkLine(ctx, [[partX - 4, -hh * 1.36], [partX + 6 + sw * 0.3, -hh * 1.56], [partX + 18 + sw * 0.3, -hh * 1.44]], profile.hairLine, 2.0, rand, false, 0.3);
    inkLine(ctx, [[-hw * 0.92, hh * 0.08], [-hw * 0.86, hh * 0.40], [-hw * 0.74, hh * 0.56]], profile.hairLine, 1.9, rand, false, 0.28);
    inkLine(ctx, [[hw * 0.92, hh * 0.08], [hw * 0.86, hh * 0.40], [hw * 0.74, hh * 0.56]], profile.hairLine, 1.9, rand, false, 0.28);
    inkLine(ctx, [[-hw * 0.32, -hh * 1.12], [-hw * 0.56, -hh * 0.82], [-hw * 0.74, -hh * 0.48]], "rgba(20, 24, 28, 0.42)", 1.5, rand, false, 0.25);
    inkLine(ctx, [[hw * 0.28, -hh * 1.12], [hw * 0.56, -hh * 0.80], [hw * 0.76, -hh * 0.46]], "rgba(20, 24, 28, 0.42)", 1.5, rand, false, 0.25);
  }

  // -------------------------------------------------------------------------
  // 6. 2-Bone 解析 IK 刚体双段骨骼 + 解剖级左右手校准 Q 手（零橡胶管、零反关节、零反大拇指！）
  // -------------------------------------------------------------------------
  function solve2BoneIK(sx, sy, tx, ty, L1, L2, poleX, poleY) {
    const dx = tx - sx;
    const dy = ty - sy;
    const rawDist = Math.hypot(dx, dy) || 0.001;
    const ux = dx / rawDist;
    const uy = dy / rawDist;
    // 严格锁死最大/最小物理伸展范围：彻底告别路飞橡胶手与 10px 短桩截肢！
    const maxR = (L1 + L2) * 0.988;
    const minR = Math.max(5.0, Math.abs(L1 - L2) + 3.0);
    const d = Math.max(minR, Math.min(maxR, rawDist));

    const wx = sx + ux * d;
    const wy = sy + uy * d;

    // 余弦定理求严格刚体肘关节二解
    const a = (L1 * L1 + d * d - L2 * L2) / (2 * d);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const mx = sx + ux * a;
    const my = sy + uy * a;
    const px = -uy;
    const py = ux;

    const e1x = mx + px * h, e1y = my + py * h;
    const e2x = mx - px * h, e2y = my - py * h;

    // 按显式人体解剖极向量择优：绝不因手臂上下翻转而出现反关节内折！
    const d1 = (e1x - poleX) * (e1x - poleX) + (e1y - poleY) * (e1y - poleY);
    const d2 = (e2x - poleX) * (e2x - poleX) + (e2y - poleY) * (e2y - poleY);
    const ex = d1 <= d2 ? e1x : e2x;
    const ey = d1 <= d2 ? e1y : e2y;

    return { ex, ey, wx, wy, d, foreAng: Math.atan2(wy - ey, wx - ex) };
  }

  function drawQHandV46(ctx, wx, wy, foreAng, profile, rand, handMode, isScreenRight) {
    ctx.save();
    ctx.translate(wx, wy);

    // 360° 全向解剖级大拇指自动校准：无论垂臂、平伸还是举手，大拇指永远朝向身体内侧或自然上方！
    const inwardX = isScreenRight ? -1 : 1;
    const thumbDot = (-Math.sin(foreAng)) * inwardX + Math.cos(foreAng) * (-0.52);
    const ts = thumbDot >= 0 ? 1 : -1;

    if (handMode === "wave_open") {
      // 舞台/送别自然挥手张开掌：顺腕自然微偏竖立，大拇指稳稳朝向人脸内侧！
      const tilt = isScreenRight ? 0.20 : -0.20;
      ctx.rotate(tilt);
      const s = isScreenRight ? -1 : 1; // +1 = 画面左手（大拇指在右/内侧）；-1 = 画面右手（大拇指在左/内侧）
      const pts = [
        [-4.2 * s, 2.2],     // 外腕
        [-6.6 * s, -2.0],
        [-7.6 * s, -7.8],    // 小指柔弧
        [-4.6 * s, -11.4],   // 无名/中指柔顶
        [-0.4 * s, -11.8],   // 食指柔顶
        [3.4 * s, -8.8],
        [4.0 * s, -3.4],
        [8.2 * s, -5.0],     // 自然展开的大拇指（永远朝内向脸！）
        [9.0 * s, -1.6],
        [5.0 * s, 2.4],      // 内腕
        [0.4 * s, 3.6]
      ];
      wcWash(ctx, pts, profile.skinBase, profile.skinMottle, rand, { step: 4, wobble: 0.20, clouds: 2, edgePool: false });
      softHalo(ctx, 0.5 * s, -4.5, 4.8, 4.6, "rgba(240, 146, 142, 0.22)");
      inkLine(ctx, pts, profile.skinLine, 1.75, rand, true, 0.20);
      // 纤细柔和指缝与掌心微弧
      ctx.strokeStyle = "rgba(198, 114, 106, 0.52)"; ctx.lineWidth = 1.15; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4.0 * s, -7.2); ctx.lineTo(-4.5 * s, -9.8);
      ctx.moveTo(-0.8 * s, -7.4); ctx.lineTo(-1.0 * s, -10.2);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0.8 * s, -2.5, 3.0, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (handMode === "highfive_palm") {
      // 跨时空竖立拍掌：手掌垂直竖起掌心相对，绝不再是水平戳手指！
      const s = isScreenRight ? -1 : 1; // +1 = 左边角色伸右掌（掌面朝右）；-1 = 右边角色伸左掌（掌面朝左）
      const pts = [
        [-4.0 * s, 3.2],     // 掌根腕侧
        [-3.4 * s, -3.5],
        [-1.8 * s, -11.2],   // 竖起并拢四指尖
        [2.6 * s, -11.4],    // 掌面前缘上端
        [4.6 * s, -5.2],     // 掌心迎击面
        [4.2 * s, 2.2],
        [0.5 * s, 4.4]
      ];
      wcWash(ctx, pts, profile.skinBase, profile.skinMottle, rand, { step: 4, wobble: 0.20, clouds: 2, edgePool: false });
      softHalo(ctx, 1.2 * s, -4.0, 3.6, 5.4, "rgba(242, 152, 146, 0.24)");
      inkLine(ctx, pts, profile.skinLine, 1.8, rand, true, 0.20);
      // 内侧微露拇指与清晰掌面弧
      ctx.strokeStyle = profile.skinLine; ctx.lineWidth = 1.35; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-1.2 * s, -1.5);
      ctx.quadraticCurveTo(1.8 * s, -4.5, 0.6 * s, -8.5);
      ctx.stroke();
    } else if (handMode === "grip" || handMode === "grip_mic" || handMode === "grip_cup" || handMode === "grip_neck" || handMode === "grip_pen" || handMode === "fist") {
      // 真实扣握持物小手（纤细腕口 + 饱满握掌 + 清晰指节弧 + 对握拇指，告别断腕肉丸！）
      ctx.rotate(foreAng);
      const pts = [
        [-2.8, -4.0], [1.8, -5.8], [6.6, -4.8],
        [8.4, -1.4], [8.2, 2.6], [5.8, 5.4],
        [1.2, 5.6], [-2.8, 3.8]
      ];
      wcWash(ctx, pts, profile.skinBase, profile.skinMottle, rand, { step: 4, wobble: 0.22, clouds: 2, edgePool: false });
      softHalo(ctx, 2.8, 0.4, 4.2, 3.6, "rgba(240, 146, 142, 0.22)");
      inkLine(ctx, pts, profile.skinLine, 1.75, rand, true, 0.22);
      // 扣握拇指弧 + 两道轻柔卷指指节纹
      ctx.strokeStyle = profile.skinLine; ctx.lineWidth = 1.35; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(2.6, ts * 1.4, 3.2, ts > 0 ? 0.15 : -2.65, ts > 0 ? 2.65 : -0.15);
      ctx.stroke();
      ctx.strokeStyle = "rgba(198, 114, 106, 0.50)"; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(4.2, -ts * 1.6); ctx.lineTo(7.4, -ts * 1.4);
      ctx.moveTo(3.8, -ts * 3.4); ctx.lineTo(6.6, -ts * 3.1);
      ctx.stroke();
    } else if (handMode === "point") {
      // 推眼镜 / 激动指点手（严格顺时针无自交多边形 + 纤长食指 + 柔卷下三指 + 内侧拇指！）
      ctx.rotate(foreAng);
      const pts = [
        [-2.8, -3.6 * ts],
        [1.4, -4.8 * ts],
        [10.8, -3.0 * ts],   // 纤细伸出的食指尖
        [11.2, -0.3 * ts],
        [4.8, 0.8 * ts],
        [6.0, 3.4 * ts],     // 轻蜷的中/无名/小指
        [3.4, 5.6 * ts],
        [-1.8, 4.6 * ts],
        [-3.2, 1.6 * ts]
      ];
      // 若 ts < 0，保持轮廓点顺序干净无自交
      const ordered = ts > 0 ? pts : pts.slice().reverse();
      wcWash(ctx, ordered, profile.skinBase, profile.skinMottle, rand, { step: 4, wobble: 0.20, clouds: 2, edgePool: false });
      softHalo(ctx, 2.2, 0.6 * ts, 3.8, 3.2, "rgba(240, 146, 142, 0.20)");
      inkLine(ctx, ordered, profile.skinLine, 1.75, rand, true, 0.20);
      // 内侧微托拇指弧
      ctx.strokeStyle = profile.skinLine; ctx.lineWidth = 1.3; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(1.0, 1.4 * ts);
      ctx.quadraticCurveTo(4.2, 3.4 * ts, 5.2, 1.2 * ts);
      ctx.stroke();
    } else if (handMode === "wipe_tear") {
      // 温柔指尖拭泪手（柔和微弓指腹轻点眼角，自然清秀！）
      ctx.rotate(foreAng);
      const pts = [
        [-2.8, -3.6], [2.4, -4.8], [8.8, -3.2],
        [10.2, 0.0], [8.2, 3.6], [3.2, 5.0],
        [-2.4, 3.8]
      ];
      wcWash(ctx, pts, profile.skinBase, profile.skinMottle, rand, { step: 4, wobble: 0.20, clouds: 2, edgePool: false });
      softHalo(ctx, 3.5, 0, 4.0, 3.4, "rgba(240, 146, 142, 0.24)");
      inkLine(ctx, pts, profile.skinLine, 1.75, rand, true, 0.20);
      ctx.strokeStyle = "rgba(198, 114, 106, 0.50)"; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(4.5, -1.2); ctx.lineTo(8.5, -1.0); ctx.stroke();
    } else if (handMode === "strum") {
      // 吉他拨弦微拱手（自然贴弦扫弦姿态）
      ctx.rotate(foreAng);
      const pts = [
        [-2.8, -3.8], [2.5, -5.2], [8.6, -3.0],
        [9.6, 1.0], [7.2, 4.8], [2.2, 5.4],
        [-2.6, 3.8]
      ];
      wcWash(ctx, pts, profile.skinBase, profile.skinMottle, rand, { step: 4, wobble: 0.20, clouds: 2, edgePool: false });
      softHalo(ctx, 3.5, 0.5, 4.2, 3.6, "rgba(240, 146, 142, 0.22)");
      inkLine(ctx, pts, profile.skinLine, 1.75, rand, true, 0.20);
      ctx.strokeStyle = "rgba(198, 114, 106, 0.55)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(4.0, -1.8); ctx.lineTo(7.8, -1.0); ctx.moveTo(4.0, 1.4); ctx.lineTo(7.4, 2.0); ctx.stroke();
    } else {
      // 默认自然轻舒小手（纤细手腕 + 温润小掌 + 秀气内侧自然拇指，彻底告别螃蟹大钳子！）
      ctx.rotate(foreAng);
      const pts = [
        [-2.8, -3.6 * ts],
        [2.2, -4.8 * ts],
        [8.4, -3.2 * ts],    // 柔和并拢指尖弧
        [9.8, 0.2 * ts],
        [8.0, 3.6 * ts],
        [3.8, 4.4 * ts],
        [5.0, 6.4 * ts],     // 秀气贴合的自然内侧拇指（不再 90° 突兀外戳！）
        [2.4, 6.8 * ts],
        [-0.4, 4.6 * ts],
        [-2.8, 3.6 * ts]
      ];
      const ordered = ts > 0 ? pts : pts.slice().reverse();
      wcWash(ctx, ordered, profile.skinBase, profile.skinMottle, rand, { step: 4, wobble: 0.22, clouds: 2, edgePool: false });
      softHalo(ctx, 3.5, 0.2 * ts, 4.2, 3.6, "rgba(240, 146, 142, 0.22)");
      inkLine(ctx, ordered, profile.skinLine, 1.75, rand, true, 0.22);
    }
    ctx.restore();
  }

  function build2SegmentTube(sx, sy, ex, ey, wx, wy, rSh, rEl, rWr) {
    // 严格由「上臂刚体段 (S->E) + 柔顺圆角肘弯 + 前臂刚体段 (E->W)」构建袖筒轮廓（零橡胶面条、零尖刺三角肘！）
    const u1x = ex - sx, u1y = ey - sy;
    const len1 = Math.hypot(u1x, u1y) || 1;
    const n1x = -u1y / len1, n1y = u1x / len1;

    const u2x = wx - ex, u2y = wy - ey;
    const len2 = Math.hypot(u2x, u2y) || 1;
    const n2x = -u2y / len2, n2y = u2x / len2;

    let enx = n1x + n2x, eny = n1y + n2y;
    const enl = Math.hypot(enx, eny) || 1;
    enx /= enl; eny /= enl;

    // 叉积判断哪一侧是外肘（弯曲凸侧，铺 3 点圆润弧帽绝不尖刺）、哪一侧是内肘（弯曲凹侧，紧贴自然折角）
    const bendCross = (u1x * u2y - u1y * u2x) / (len1 * len2);
    const strongBend = Math.abs(bendCross) > 0.25;
    const leftIsOuter = bendCross < 0;

    const pts = [];
    const shAng = Math.atan2(u1y, u1x);
    pts.push([sx + Math.cos(shAng + Math.PI * 0.65) * rSh, sy + Math.sin(shAng + Math.PI * 0.65) * rSh]);

    // 左侧边：肩 -> 上臂中 -> 肘 -> 前臂中 -> 纤细手腕
    pts.push([sx + n1x * rSh, sy + n1y * rSh]);
    pts.push([lerp(sx, ex, 0.56) + n1x * lerp(rSh, rEl, 0.56), lerp(sy, ey, 0.56) + n1y * lerp(rSh, rEl, 0.56)]);
    if (strongBend && leftIsOuter) {
      pts.push([ex + n1x * rEl * 0.96, ey + n1y * rEl * 0.96]);
      pts.push([ex + enx * rEl * 0.98, ey + eny * rEl * 0.98]);
      pts.push([ex + n2x * rEl * 0.96, ey + n2y * rEl * 0.96]);
    } else {
      pts.push([ex + enx * rEl * (strongBend ? 0.86 : 1.0), ey + eny * rEl * (strongBend ? 0.86 : 1.0)]);
    }
    pts.push([lerp(ex, wx, 0.48) + n2x * lerp(rEl, rWr, 0.48), lerp(ey, wy, 0.48) + n2y * lerp(rEl, rWr, 0.48)]);
    pts.push([wx + n2x * rWr, wy + n2y * rWr]);

    // 腕口收窄过渡到右侧边
    pts.push([wx - n2x * rWr, wy - n2y * rWr]);
    pts.push([lerp(ex, wx, 0.48) - n2x * lerp(rEl, rWr, 0.48), lerp(ey, wy, 0.48) - n2y * lerp(rEl, rWr, 0.48)]);
    if (strongBend && !leftIsOuter) {
      pts.push([ex - n2x * rEl * 0.96, ey - n2y * rEl * 0.96]);
      pts.push([ex - enx * rEl * 0.98, ey - eny * rEl * 0.98]);
      pts.push([ex - n1x * rEl * 0.96, ey - n1y * rEl * 0.96]);
    } else {
      pts.push([ex - enx * rEl * (strongBend ? 0.86 : 1.0), ey - eny * rEl * (strongBend ? 0.86 : 1.0)]);
    }
    pts.push([lerp(sx, ex, 0.56) - n1x * lerp(rSh, rEl, 0.56), lerp(sy, ey, 0.56) - n1y * lerp(rSh, rEl, 0.56)]);
    pts.push([sx - n1x * rSh, sy - n1y * rSh]);
    pts.push([sx + Math.cos(shAng - Math.PI * 0.65) * rSh, sy + Math.sin(shAng - Math.PI * 0.65) * rSh]);

    return {
      poly: pts,
      cuffA: [wx + n2x * (rWr + 0.6), wy + n2y * (rWr + 0.6)],
      cuffB: [wx - n2x * (rWr + 0.6), wy - n2y * (rWr + 0.6)],
      n1x, n1y, n2x, n2y, enx, eny,
      bendCross
    };
  }

  function drawArm2BoneV46(ctx, profile, outfit, sx, sy, hx, hy, pole, rand, opts) {
    opts = opts || {};
    const isPetite = (profile.id === "boss" || profile.id === "traveler");
    const L1 = isPetite ? 23.5 : 24.5;
    const L2 = isPetite ? 22.5 : 23.5;
    const ik = solve2BoneIK(sx, sy, hx, hy, L1, L2, pole.x, pole.y);
    const { ex, ey, wx, wy, foreAng } = ik;

    const rSh = profile.armThick * 0.62;
    const rEl = profile.armThick * 0.52;
    const rWr = profile.armThick * 0.39;

    ctx.save();
    if (opts.dim) ctx.globalAlpha = 0.94;

    if (outfit.shortSleeve) {
      // 短袖：先画整条自然肤色双段手臂，再在上臂前 72% 覆盖清爽短袖筒！
      const skinTube = build2SegmentTube(sx, sy, ex, ey, wx, wy, rSh * 0.86, rEl * 0.84, rWr * 0.88);
      wcWash(ctx, skinTube.poly, profile.skinBase, profile.skinMottle, rand, { step: 7, wobble: 0.28, clouds: 2, edgePool: false });
      inkLine(ctx, skinTube.poly, profile.skinLine, 1.75, rand, true, 0.24);

      // 短袖衣袖段（肩 -> 72% 上臂）
      const slx = lerp(sx, ex, 0.72), sly = lerp(sy, ey, 0.72);
      const u1x = ex - sx, u1y = ey - sy;
      const len1 = Math.hypot(u1x, u1y) || 1;
      const n1x = -u1y / len1, n1y = u1x / len1;
      const slR = rSh * 1.04;
      const shAng = Math.atan2(u1y, u1x);
      const sleeveCap = [
        [sx + Math.cos(shAng + Math.PI * 0.68) * rSh, sy + Math.sin(shAng + Math.PI * 0.68) * rSh],
        [sx + n1x * rSh, sy + n1y * rSh],
        [slx + n1x * slR, sly + n1y * slR],
        [slx - n1x * slR, sly - n1y * slR],
        [sx - n1x * rSh, sy - n1y * rSh],
        [sx + Math.cos(shAng - Math.PI * 0.68) * rSh, sy + Math.sin(shAng - Math.PI * 0.68) * rSh]
      ];
      wcWash(ctx, sleeveCap, outfit.coatBase, outfit.coatMottle, rand, { step: 7, wobble: 0.35, clouds: 3, edgePool: false });
      inkLine(ctx, sleeveCap, outfit.coatLine, 1.95, rand, true, 0.28);
    } else {
      const tube = build2SegmentTube(sx, sy, ex, ey, wx, wy, rSh, rEl, rWr);
      wcWash(ctx, tube.poly, outfit.coatBase, outfit.coatMottle, rand, { step: 8, wobble: 0.38, clouds: 4, edgePoolWidth: 1.8 });
      inkLine(ctx, tube.poly, outfit.coatLine, 1.95, rand, true, 0.30);

      // 精致袖口白内衬/金滚边（严格垂直于前臂腕口！）
      if (outfit.cuffTrim || outfit.trimGold) {
        inkLine(ctx, [tube.cuffA, tube.cuffB], outfit.trimGold || outfit.cuffTrim, 3.3, rand, false, 0.16);
      }
      // 真实内肘弯折褶皱（仅在肘弯大于 22° 时轻柔勾出内弯一笔！）
      if (Math.abs(tube.bendCross) > 0.32) {
        const innerSign = tube.bendCross > 0 ? 1 : -1;
        const ix = ex + tube.enx * rEl * 0.82 * innerSign;
        const iy = ey + tube.eny * rEl * 0.82 * innerSign;
        inkLine(ctx, [[ix, iy], [ex + tube.enx * 1.0 * innerSign, ey + tube.eny * 1.0 * innerSign]], outfit.coatLine, 1.25, rand, false, 0.15);
      }
    }

    drawQHandV46(ctx, wx, wy, foreAng, profile, rand, opts.handMode || "relax", !!opts.isScreenRight);
    ctx.restore();
    return ik;
  }

  // -------------------------------------------------------------------------
  // 7. 16 套场景定制服装躯干与下装精绘系统
  // -------------------------------------------------------------------------
  function drawLegsAndBootsV45(ctx, profile, outfit, pose, isBack, sideRatio, rand) {
    const hipY = -profile.legH;
    const drawOneLeg = (leg, sign) => {
      const lx0 = leg.hipX, ly0 = hipY + 3;
      const lx1 = leg.footX, ly1 = leg.footY - 6;
      const mx = (lx0 + lx1) * 0.5 + leg.kneeOut;
      const my = (ly0 + ly1) * 0.5;
      const topR = 9.8, botR = 8.4;

      const pts = [
        [lx0 - topR, ly0], [lx0 + topR, ly0],
        [mx + topR * 0.94, my], [lx1 + botR, ly1],
        [lx1 - botR, ly1], [mx - topR * 0.94, my]
      ];
      wcWash(ctx, pts, outfit.pantsBase, outfit.pantsMottle, rand, { step: 9, wobble: 0.45, clouds: 4, edgePoolWidth: 2.1 });
      inkLine(ctx, pts, outfit.pantsLine, 2.1, rand, true, 0.35);

      // 膝部立体折痕（参考图①②质感）
      inkLine(ctx, [[mx - 4, my], [mx + 3.5, my + 1.5]], outfit.pantsLine, 1.15, rand, false, 0.2);

      // 精致 Q 版小靴子/运动鞋/布鞋（立体鞋底 + 圆润鞋头 + 微高光）
      const toeDir = Math.abs(sideRatio) > 0.2 ? (sideRatio > 0 ? 1 : -1) : sign;
      const sx = lx1 + toeDir * 3.2, sy = leg.footY - 4.2;
      const shoePts = [
        [sx - 10.5, sy - 5.5], [sx + 10.5, sy - 5.5],
        [sx + 12.2 + (toeDir > 0 ? 2.5 : 0), sy + 2.8],
        [sx + 9.2, sy + 5.8],
        [sx - 9.2, sy + 5.8],
        [sx - 12.2 - (toeDir < 0 ? 2.5 : 0), sy + 2.8]
      ];
      wcWash(ctx, shoePts, [outfit.shoeColor, outfit.shoeColor], [outfit.shoeSole, "#161618"], rand, {
        step: 6, wobble: 0.3, clouds: 2, edgePool: false
      });
      // 鞋底边条
      inkLine(ctx, [[sx - 10, sy + 3.8], [sx + 10, sy + 3.8]], outfit.shoeSole || "#3A3A3D", 2.4, rand, false, 0.2);
      inkLine(ctx, shoePts, "#201E1D", 2.0, rand, true, 0.3);
      // 鞋头温柔反光小弧
      ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx + toeDir * 4.5, sy - 1.0, 3.2, Math.PI * 1.1, Math.PI * 1.75);
      ctx.stroke();
    };

    if (pose.sitLegs) {
      // 天台/桌前并肩坐姿（修长2.5头身微曲双腿+精致鞋履）
      for (const s of [-1, 1]) {
        const bx = s * 13;
        const pts = [[bx - 9.5, hipY + 2], [bx + 9.5, hipY + 2], [bx + 10.5, -14], [bx - 10.5, -14]];
        wcWash(ctx, pts, outfit.pantsBase, outfit.pantsMottle, rand, { step: 8, wobble: 0.45, clouds: 3 });
        inkLine(ctx, pts, outfit.pantsLine, 2.1, rand, true, 0.35);
        const sp = ellipsePts(bx + s * 2, -10, 11.2, 6.8, 12);
        wcWash(ctx, sp, [outfit.shoeColor], [outfit.shoeSole], rand, { step: 5, wobble: 0.3, clouds: 1, edgePool: false });
        inkLine(ctx, sp, "#201E1D", 2.0, rand, true, 0.3);
      }
      return;
    }

    if (sideRatio < 0) {
      drawOneLeg(pose.legR, 1);
      drawOneLeg(pose.legL, -1);
    } else {
      drawOneLeg(pose.legL, -1);
      drawOneLeg(pose.legR, 1);
    }
  }

  function drawTorsoOutfitV45(ctx, profile, outfit, isBack, sideRatio, shiftX, rand) {
    const hipY = -profile.legH;
    const topY = hipY - profile.torsoH;
    const tw = profile.torsoTopW, bw = profile.torsoBotW;
    const hemExtra = (outfit.style === "camel_overcoat_scarf" || outfit.style === "teal_coat_scarf" || outfit.style === "khaki_trench") ? 14 : (outfit.skirt ? 8 : 2);

    // 优雅小脖颈（2.5头身显著拉开下巴与衣领的呼吸层次！）
    const neckPts = [[-7.2, topY - 12], [7.2, topY - 12], [8.5, topY + 4], [-8.5, topY + 4]];
    wcWash(ctx, neckPts, profile.skinBase, profile.skinMottle, rand, { step: 6, wobble: 0.25, clouds: 1, edgePool: false });
    inkLine(ctx, [[-7.2, topY - 10], [-7.8, topY + 2]], profile.skinLine, 1.7, rand, false, 0.2);
    inkLine(ctx, [[7.2, topY - 10], [7.8, topY + 2]], profile.skinLine, 1.7, rand, false, 0.2);

    // 外套/上衣主廓形（含大衣加长衣摆或优雅短裙下摆）
    const coatPts = [
      [-tw * 0.96, topY + 1],
      [0, topY - 2],
      [tw * 0.96, topY + 1],
      [bw * (1.06 + hemExtra * 0.012), hipY + hemExtra],
      [0, hipY + hemExtra + 2.5],
      [-bw * (1.06 + hemExtra * 0.012), hipY + hemExtra]
    ];
    wcWash(ctx, coatPts, outfit.coatBase, outfit.coatMottle, rand, { step: 9, wobble: 0.55, clouds: 6, edgePoolWidth: 2.3 });

    // 特殊面料暗纹（灯芯绒竖纹 / 格子羊毛纹 / 菱格棉袄纹）
    ctx.save();
    traceSmooth(ctx, coatPts, true);
    ctx.clip();
    if (outfit.style === "corduroy_jacket") {
      ctx.strokeStyle = "rgba(60, 32, 16, 0.18)";
      ctx.lineWidth = 1.2;
      for (let x = -bw; x <= bw; x += 4.5) {
        ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x * 1.12, hipY + 4); ctx.stroke();
      }
    } else if (outfit.style === "plaid_sherpa_scarf") {
      ctx.strokeStyle = outfit.plaidLine || "rgba(220,170,90,0.34)";
      ctx.lineWidth = 1.5;
      for (let x = -bw; x <= bw; x += 9) {
        ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x, hipY + 8); ctx.stroke();
      }
      for (let y = topY + 6; y <= hipY + 6; y += 9) {
        ctx.beginPath(); ctx.moveTo(-bw * 1.2, y); ctx.lineTo(bw * 1.2, y); ctx.stroke();
      }
    } else if (outfit.style === "quilted_shawl") {
      ctx.strokeStyle = "rgba(74, 22, 28, 0.24)";
      ctx.lineWidth = 1.1;
      for (let k = -45; k <= 45; k += 12) {
        ctx.beginPath(); ctx.moveTo(k - 25, topY); ctx.lineTo(k + 25, hipY + 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(k + 25, topY); ctx.lineTo(k - 25, hipY + 8); ctx.stroke();
      }
    } else if (outfit.style === "tweed_collarless") {
      // 粗花呢织纹质感微点
      ctx.fillStyle = "rgba(255, 228, 220, 0.16)";
      for (let i = 0; i < 36; i++) {
        ctx.fillRect((rand() - 0.5) * bw * 2, topY + rand() * profile.torsoH, 2.2, 1.4);
      }
    }
    ctx.restore();
    inkLine(ctx, coatPts, outfit.coatLine, 2.2, rand, true, 0.4);

    if (isBack) {
      // 背面围巾后绕、风衣防风片或围裙蝴蝶结！
      if (outfit.scarfColor) {
        const scBack = [[-tw * 0.88, topY - 4], [tw * 0.88, topY - 4], [tw * 0.94, topY + 11], [-tw * 0.94, topY + 11]];
        wcWash(ctx, scBack, [outfit.scarfColor, outfit.scarfDark], [outfit.scarfDark], rand, { step: 7, wobble: 0.4, clouds: 2, edgePool: false });
        inkLine(ctx, scBack, outfit.scarfLine, 1.8, rand, true, 0.3);
      }
      if (outfit.apronBase) {
        inkLine(ctx, [[-bw * 0.95, hipY - 12], [bw * 0.95, hipY - 12]], outfit.apronBase[0], 4.2, rand, false, 0.25);
        inkLine(ctx, [[-4, hipY - 12], [-10, hipY + 4]], outfit.apronLine, 2.2, rand, false, 0.25);
        inkLine(ctx, [[4, hipY - 12], [10, hipY + 4]], outfit.apronLine, 2.2, rand, false, 0.25);
      }
      if (outfit.shawlBase) {
        const sh = [[-tw * 1.05, topY], [tw * 1.05, topY], [bw * 1.15, topY + 26], [0, topY + 34], [-bw * 1.15, topY + 26]];
        wcWash(ctx, sh, outfit.shawlBase, [outfit.shawlLine], rand, { step: 8, wobble: 0.5, clouds: 3 });
        inkLine(ctx, sh, outfit.shawlLine, 1.8, rand, true, 0.35);
      }
      return;
    }

    // ---- 正面 / 3/4 侧面：16 套服装精细前襟、衣领、领带、围巾、围裙、盘扣！ ----
    const cx = shiftX * 0.34;

    if (outfit.style === "tweed_collarless") {
      // 薛之谦 2025 春晚红衣：白立领内搭 + 精巧襟缝 + 3颗宝石金属扣 + 斜袋
      const inn = [[cx - 9, topY - 3], [cx + 9, topY - 3], [cx + 11, hipY + 2], [cx - 11, hipY + 2]];
      wcWash(ctx, inn, [outfit.innerColor, "#ECE6DC"], ["#FFFFFF"], rand, { step: 7, wobble: 0.25, clouds: 1, edgePool: false });
      inkLine(ctx, inn, outfit.innerLine, 1.5, rand, true, 0.2);
      // 精致小立领白环
      const col = [[cx - 9.5, topY - 6], [cx + 9.5, topY - 6], [cx + 9.5, topY + 2], [cx - 9.5, topY + 2]];
      wcWash(ctx, col, ["#FFFFFF", "#F2ECE3"], ["#FFFFFF"], rand, { step: 5, wobble: 0.2, clouds: 1, edgePool: false });
      inkLine(ctx, col, "#C4BBB0", 1.4, rand, true, 0.2);
      // 红色前襟边与3颗闪亮扣子
      inkLine(ctx, [[cx - 10, topY + 1], [cx - 11, hipY + 2]], outfit.coatLine, 1.7, rand, false, 0.2);
      inkLine(ctx, [[cx + 10, topY + 1], [cx + 11, hipY + 2]], outfit.coatLine, 1.7, rand, false, 0.2);
      for (const by of [topY + 12, topY + 24, topY + 36]) {
        ctx.fillStyle = outfit.buttons;
        ctx.beginPath(); ctx.arc(cx + 14.5, by, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = outfit.coatLine; ctx.lineWidth = 1.0; ctx.stroke();
      }
      // 两侧斜插袋缝
      inkLine(ctx, [[cx - 21, hipY - 14], [cx - 15, hipY - 4]], outfit.coatLine, 1.4, rand, false, 0.2);
      inkLine(ctx, [[cx + 21, hipY - 14], [cx + 15, hipY - 4]], outfit.coatLine, 1.4, rand, false, 0.2);
    } else if (outfit.style === "navy_blazer_tie") {
      // 薛之谦 2025 藏蓝西装领带彩排装（参考图⑤同款蓝白条纹衬衫 + 酒红斜条领带 + 金扣双排西装！）
      const vShirt = [[cx - 12, topY - 2], [cx + 12, topY - 2], [cx + 4, hipY - 14], [cx - 4, hipY - 14]];
      wcWash(ctx, vShirt, [outfit.innerColor, "#DCE8F6"], ["#FFFFFF"], rand, { step: 6, wobble: 0.2, clouds: 1, edgePool: false });
      // 细蓝条纹
      ctx.save();
      traceSmooth(ctx, vShirt, true);
      ctx.clip();
      ctx.strokeStyle = outfit.innerStripe; ctx.lineWidth = 1.1;
      for (let x = cx - 10; x <= cx + 10; x += 3.5) {
        ctx.beginPath(); ctx.moveTo(x, topY - 2); ctx.lineTo(x, hipY - 12); ctx.stroke();
      }
      ctx.restore();
      inkLine(ctx, vShirt, "#9FB2C8", 1.3, rand, true, 0.2);

      // 酒红斜纹领带
      const tie = [[cx - 3.2, topY + 1], [cx + 3.2, topY + 1], [cx + 5.2, hipY - 8], [cx, hipY - 2], [cx - 5.2, hipY - 8]];
      wcWash(ctx, tie, [outfit.tieColor, "#7E1E26"], ["#B83842"], rand, { step: 5, wobble: 0.2, clouds: 1, edgePool: false });
      ctx.save(); traceSmooth(ctx, tie, true); ctx.clip();
      ctx.strokeStyle = outfit.tieStripe; ctx.lineWidth = 1.2;
      for (let y = topY + 4; y < hipY; y += 6.5) {
        ctx.beginPath(); ctx.moveTo(cx - 7, y + 3); ctx.lineTo(cx + 7, y - 3); ctx.stroke();
      }
      ctx.restore();
      inkLine(ctx, tie, "#5E151B", 1.4, rand, true, 0.2);

      // 西装翻领 + 4颗金属双排扣 + 黑皮带金扣
      inkLine(ctx, [[cx - 12, topY], [cx - 18, topY + 14], [cx - 5, hipY - 12]], outfit.coatLine, 1.8, rand, false, 0.2);
      inkLine(ctx, [[cx + 12, topY], [cx + 18, topY + 14], [cx + 5, hipY - 12]], outfit.coatLine, 1.8, rand, false, 0.2);
      for (const [bx, by] of [[cx - 12, hipY - 18], [cx + 12, hipY - 18], [cx - 12, hipY - 7], [cx + 12, hipY - 7]]) {
        ctx.fillStyle = outfit.buttons;
        ctx.beginPath(); ctx.arc(bx, by, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#8C6D2E"; ctx.lineWidth = 0.9; ctx.stroke();
      }
    } else if (outfit.style === "camel_overcoat_scarf" || outfit.style === "teal_coat_scarf") {
      // 长大衣翻领 + 双排扣 + 软糯围巾缠绕垂尾（2016 雪夜质感！）
      inkLine(ctx, [[cx - 2, topY + 12], [cx - 2, hipY + 12]], outfit.coatLine, 1.7, rand, false, 0.25);
      for (const [bx, by] of [[cx - 10, topY + 24], [cx + 8, topY + 24], [cx - 10, topY + 38], [cx + 8, topY + 38]]) {
        ctx.fillStyle = outfit.buttons;
        ctx.beginPath(); ctx.arc(bx, by, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      // 围巾垂尾（先画）
      const tail = [[cx + 6, topY + 9], [cx + 18, topY + 10], [cx + 21, hipY + 6], [cx + 9, hipY + 8]];
      wcWash(ctx, tail, [outfit.scarfColor, outfit.scarfDark], [outfit.scarfDark], rand, { step: 7, wobble: 0.4, clouds: 2 });
      inkLine(ctx, tail, outfit.scarfLine, 1.8, rand, true, 0.3);
      // 围巾颈环（蓬松包裹脖颈）
      const ring = [
        [-tw * 0.92, topY - 4], [0, topY - 2], [tw * 0.92, topY - 4],
        [tw * 0.96, topY + 12], [0, topY + 15], [-tw * 0.96, topY + 12]
      ];
      wcWash(ctx, ring, [outfit.scarfColor, outfit.scarfDark], ["#FFFFFF", outfit.scarfDark], rand, { step: 7, wobble: 0.45, clouds: 3 });
      inkLine(ctx, ring, outfit.scarfLine, 1.9, rand, true, 0.32);
      // 斜挎邮差包带（女旅人雪夜款）
      if (outfit.bagStrap) {
        inkLine(ctx, [[tw * 0.62, topY + 8], [-bw * 0.85, hipY + 8]], outfit.bagStrap, 4.2, rand, false, 0.25);
      }
    } else if (outfit.style === "summer_tee") {
      // 清爽夏装 T 恤圆领与衣摆折痕
      ctx.strokeStyle = outfit.coatLine; ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.arc(cx, topY - 1, 10.5, 0.15, Math.PI - 0.15); ctx.stroke();
      inkLine(ctx, [[cx - 12, hipY - 8], [cx - 4, hipY - 5]], outfit.coatLine, 1.1, rand, false, 0.2);
      inkLine(ctx, [[cx + 14, hipY - 12], [cx + 6, hipY - 7]], outfit.coatLine, 1.1, rand, false, 0.2);
    } else if (outfit.style === "corduroy_jacket" || outfit.style === "rock_denim") {
      // 焦糖灯芯绒 / 复古黑牛仔夹克：内搭圆领T + 翻领 + 胸口双贴袋 + 门襟扣
      const inn = [[cx - 9, topY - 2], [cx + 9, topY - 2], [cx + 10, hipY + 2], [cx - 10, hipY + 2]];
      wcWash(ctx, inn, [outfit.innerColor, "#E4D9C8"], ["#FFFFFF"], rand, { step: 6, wobble: 0.25, clouds: 1, edgePool: false });
      inkLine(ctx, inn, "#B8ADA0", 1.3, rand, true, 0.2);
      if (outfit.rockAccent) {
        // 复古摇滚印花小闪电/星标
        ctx.fillStyle = outfit.rockAccent;
        ctx.beginPath(); ctx.arc(cx, topY + 18, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      // 翻领与胸袋
      inkLine(ctx, [[cx - 10, topY], [cx - 18, topY + 9], [cx - 10, topY + 15]], outfit.coatLine, 1.8, rand, false, 0.2);
      inkLine(ctx, [[cx + 10, topY], [cx + 18, topY + 9], [cx + 10, topY + 15]], outfit.coatLine, 1.8, rand, false, 0.2);
      inkLine(ctx, [[cx - 21, topY + 19], [cx - 12, topY + 19], [cx - 12, topY + 29], [cx - 21, topY + 29]], outfit.coatLine, 1.3, rand, true, 0.2);
      inkLine(ctx, [[cx + 12, topY + 19], [cx + 21, topY + 19], [cx + 21, topY + 29], [cx + 12, topY + 29]], outfit.coatLine, 1.3, rand, true, 0.2);
      for (const by of [topY + 14, topY + 27, topY + 39]) {
        ctx.fillStyle = outfit.buttons;
        ctx.beginPath(); ctx.arc(cx + 11.5, by, 2.0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (outfit.style === "plaid_sherpa_scarf") {
      // 赵英俊雪夜格子羊羔绒翻领 + 暗红暖围巾
      const shCol = [[-tw * 0.72, topY - 3], [tw * 0.72, topY - 3], [tw * 0.65, topY + 10], [-tw * 0.65, topY + 10]];
      wcWash(ctx, shCol, [outfit.sherpaColor, "#E2D7C8"], ["#FFFFFF"], rand, { step: 5, wobble: 0.4, clouds: 2, edgePool: false });
      inkLine(ctx, shCol, "#B5A898", 1.5, rand, true, 0.25);
      // 暗红围巾
      const sc = [[-tw * 0.85, topY + 2], [tw * 0.85, topY + 2], [tw * 0.88, topY + 14], [-tw * 0.88, topY + 14]];
      wcWash(ctx, sc, [outfit.scarfColor, outfit.scarfDark], [outfit.scarfDark], rand, { step: 6, wobble: 0.4, clouds: 2 });
      inkLine(ctx, sc, outfit.scarfLine, 1.7, rand, true, 0.3);
      const st = [[cx - 16, topY + 12], [cx - 6, topY + 12], [cx - 8, hipY + 3], [cx - 18, hipY + 2]];
      wcWash(ctx, st, [outfit.scarfColor, outfit.scarfDark], [outfit.scarfDark], rand, { step: 6, wobble: 0.35, clouds: 1 });
      inkLine(ctx, st, outfit.scarfLine, 1.6, rand, true, 0.28);
    } else if (outfit.style === "apron_sweater") {
      // 老板娘：酒馆靛蓝棉麻长围裙 + 前口袋 + 肩带
      const apron = [
        [cx - 14, topY + 11], [cx + 14, topY + 11],
        [cx + bw * 0.92, hipY + 10], [cx - bw * 0.92, hipY + 10]
      ];
      wcWash(ctx, apron, outfit.apronBase, ["#768FA8", "#3B4F66"], rand, { step: 8, wobble: 0.45, clouds: 4 });
      inkLine(ctx, apron, outfit.apronLine, 2.0, rand, true, 0.32);
      inkLine(ctx, [[cx - 12, topY + 11], [cx - 14, topY - 1]], outfit.apronLine, 2.6, rand, false, 0.2);
      inkLine(ctx, [[cx + 12, topY + 11], [cx + 14, topY - 1]], outfit.apronLine, 2.6, rand, false, 0.2);
      // 围裙大口袋
      inkLine(ctx, [[cx - 11, hipY - 12], [cx + 11, hipY - 12], [cx + 10, hipY + 1], [cx - 10, hipY + 1]], outfit.apronLine, 1.6, rand, true, 0.25);
    } else if (outfit.style === "quilted_shawl") {
      // 老板娘：雪夜暖燕麦针织大披肩 + 穗边
      const shawl = [
        [-tw * 1.08, topY - 2], [tw * 1.08, topY - 2],
        [bw * 1.16, topY + 22], [cx + 5, topY + 28], [cx, topY + 16], [cx - 5, topY + 28], [-bw * 1.16, topY + 22]
      ];
      wcWash(ctx, shawl, outfit.shawlBase, ["#FFFFFF", outfit.shawlLine], rand, { step: 7, wobble: 0.5, clouds: 3 });
      inkLine(ctx, shawl, outfit.shawlLine, 1.8, rand, true, 0.3);
    } else if (outfit.style === "tang_festive") {
      // 老板娘：除夕红新中式立领 + 金滚边 + 三枚传统盘扣
      const col = [[cx - 9, topY - 6], [cx + 9, topY - 6], [cx + 9, topY + 2], [cx - 9, topY + 2]];
      wcWash(ctx, col, outfit.coatBase, outfit.coatMottle, rand, { step: 5, wobble: 0.2, clouds: 1, edgePool: false });
      inkLine(ctx, col, outfit.trimGold, 1.9, rand, true, 0.2);
      // 斜襟金滚边
      inkLine(ctx, [[cx + 2, topY + 2], [cx + 15, topY + 11], [cx + 14, hipY + 8]], outfit.trimGold, 2.2, rand, false, 0.25);
      // 三枚盘扣结
      for (const [kx, ky] of [[cx + 5, topY + 7], [cx + 11, topY + 13], [cx + 14, topY + 24]]) {
        inkLine(ctx, [[kx - 5, ky], [kx + 5, ky]], outfit.trimGold, 2.2, rand, false, 0.15);
        ctx.fillStyle = outfit.trimGold;
        ctx.beginPath(); ctx.arc(kx, ky, 2.1, 0, Math.PI * 2); ctx.fill();
      }
    } else if (outfit.style === "sage_cardigan") {
      // 老板娘：春日草绿针织开衫 + 碎花米白内搭 + 木扣
      const inn = [[cx - 9, topY - 1], [cx + 9, topY - 1], [cx + 8, hipY + 2], [cx - 8, hipY + 2]];
      wcWash(ctx, inn, [outfit.innerColor, "#F0E8D8"], ["#FFFFFF"], rand, { step: 6, wobble: 0.2, clouds: 1, edgePool: false });
      inkLine(ctx, inn, "#C5B9A6", 1.3, rand, true, 0.2);
      // 微碎花点缀
      ctx.fillStyle = "#DF928E";
      for (const [fx, fy] of [[cx - 3, topY + 12], [cx + 4, topY + 20], [cx - 2, topY + 30], [cx + 3, topY + 37]]) {
        ctx.beginPath(); ctx.arc(fx, fy, 1.5, 0, Math.PI * 2); ctx.fill();
      }
      for (const by of [topY + 14, topY + 26, topY + 38]) {
        ctx.fillStyle = outfit.buttons;
        ctx.beginPath(); ctx.arc(cx + 12, by, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (outfit.style === "khaki_trench") {
      // 女旅人：异乡经典卡其风衣 + 条纹内搭 + 风衣大翻领 + 腰带
      const inn = [[cx - 9, topY - 1], [cx + 9, topY - 1], [cx + 5, topY + 22], [cx - 5, topY + 22]];
      wcWash(ctx, inn, [outfit.innerColor, "#EDE6D8"], ["#FFFFFF"], rand, { step: 6, wobble: 0.2, clouds: 1, edgePool: false });
      ctx.save(); traceSmooth(ctx, inn, true); ctx.clip();
      ctx.strokeStyle = outfit.innerStripe; ctx.lineWidth = 1.6;
      for (let y = topY + 4; y <= topY + 20; y += 5) {
        ctx.beginPath(); ctx.moveTo(cx - 12, y); ctx.lineTo(cx + 12, y); ctx.stroke();
      }
      ctx.restore();
      inkLine(ctx, [[cx - 10, topY], [cx - 21, topY + 14], [cx - 6, topY + 24]], outfit.coatLine, 1.8, rand, false, 0.25);
      inkLine(ctx, [[cx + 10, topY], [cx + 21, topY + 14], [cx + 6, topY + 24]], outfit.coatLine, 1.8, rand, false, 0.25);
      // 腰带与扣环
      inkLine(ctx, [[-bw * 0.98, hipY - 10], [bw * 0.98, hipY - 10]], outfit.coatLine, 4.4, rand, false, 0.25);
      inkLine(ctx, [[-bw * 0.96, hipY - 10], [bw * 0.96, hipY - 10]], "#DFC49B", 2.4, rand, false, 0.2);
      ctx.strokeStyle = "#6E5233"; ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - 4, hipY - 13, 8, 6);
    } else if (outfit.style === "oatmeal_cropped") {
      // 女旅人：2025 高铁燕麦白羊羔绒短外套 + 雾霾蓝高领针织内搭
      const inn = [[cx - 9, topY - 7], [cx + 9, topY - 7], [cx + 10, hipY + 2], [cx - 10, hipY + 2]];
      wcWash(ctx, inn, [outfit.innerColor, "#748FA6"], ["#A8C1D6"], rand, { step: 6, wobble: 0.25, clouds: 2, edgePool: false });
      inkLine(ctx, inn, outfit.innerLine, 1.5, rand, true, 0.2);
      inkLine(ctx, [[cx - 10, topY + 1], [cx - 11, hipY + 2]], outfit.coatLine, 1.7, rand, false, 0.25);
      inkLine(ctx, [[cx + 10, topY + 1], [cx + 11, hipY + 2]], outfit.coatLine, 1.7, rand, false, 0.25);
      // 蓬松羊毛口袋
      inkLine(ctx, [[cx - 21, hipY - 13], [cx - 13, hipY - 13], [cx - 13, hipY - 3], [cx - 21, hipY - 3]], outfit.coatLine, 1.4, rand, true, 0.25);
      inkLine(ctx, [[cx + 13, hipY - 13], [cx + 21, hipY - 13], [cx + 21, hipY - 3], [cx + 13, hipY - 3]], outfit.coatLine, 1.4, rand, true, 0.25);
    } else if (outfit.style === "cherry_knit") {
      // 女旅人：除夕樱桃红软毛衣 + 白色娃娃领 + 麻花纹路 + 米白格纹短裙边
      const colL = [[cx, topY + 2], [cx - 14, topY - 3], [cx - 18, topY + 6], [cx - 6, topY + 10]];
      const colR = [[cx, topY + 2], [cx + 14, topY - 3], [cx + 18, topY + 6], [cx + 6, topY + 10]];
      wcWash(ctx, colL, [outfit.collarWhite, "#EFE8DC"], ["#FFFFFF"], rand, { step: 5, wobble: 0.25, clouds: 1, edgePool: false });
      wcWash(ctx, colR, [outfit.collarWhite, "#EFE8DC"], ["#FFFFFF"], rand, { step: 5, wobble: 0.25, clouds: 1, edgePool: false });
      inkLine(ctx, colL, "#BFB4A4", 1.4, rand, true, 0.2);
      inkLine(ctx, colR, "#BFB4A4", 1.4, rand, true, 0.2);
      // 柔和麻花针织竖纹
      ctx.strokeStyle = "rgba(255, 224, 224, 0.28)"; ctx.lineWidth = 1.6;
      for (const kx of [cx - 12, cx, cx + 12]) {
        ctx.beginPath(); ctx.moveTo(kx, topY + 12); ctx.lineTo(kx, hipY - 2); ctx.stroke();
      }
      // 格纹下摆
      const hem = [[-bw * 1.08, hipY - 1], [bw * 1.08, hipY - 1], [bw * 1.18, hipY + 11], [-bw * 1.18, hipY + 11]];
      wcWash(ctx, hem, outfit.pantsBase, outfit.pantsMottle, rand, { step: 7, wobble: 0.35, clouds: 2 });
      inkLine(ctx, hem, outfit.pantsLine, 1.8, rand, true, 0.3);
    }
  }

  // -------------------------------------------------------------------------
  // 8. 姿态库与世界坐标目标锚点 2-Bone IK 解析器（全员显式解剖极向量，杜绝反关节！）
  // -------------------------------------------------------------------------
  function computePoseV45(profile, poseName, opts) {
    const t = opts.time || 0;
    const p = opts.progress != null ? clamp01(opts.progress) : 1;
    const facing = opts.facing || "front";
    const sideRatio = opts.sideRatio != null ? opts.sideRatio : (facing === "left34" ? -0.58 : (facing === "right34" ? 0.58 : 0));
    const dir = sideRatio < -0.1 ? -1 : (sideRatio > 0.1 ? 1 : 1);

    const hipY = -profile.legH;             // -42
    const shY = hipY - profile.torsoH + 9;  // -81
    const breath = Math.sin(t * 2.1) * 1.25;

    let bodyY = breath * 0.4;
    let bodyTilt = 0;
    let headTilt = Math.sin(t * 1.4) * 0.018;
    let hairSway = Math.sin(t * 1.8) * 1.6;
    let sitLegs = false;
    let handModeL = "relax", handModeR = "relax";

    let legL = { hipX: -10.5, footX: -12.0, footY: 0, kneeOut: -1.5 };
    let legR = { hipX: 10.5, footX: 12.0, footY: 0, kneeOut: 1.5 };

    // 默认自然下垂手位 + 解剖级外下方肘部极向量
    let handL = { x: -28, y: hipY + 7 };
    let handR = { x: 28, y: hipY + 7 };
    let poleL = { x: -54, y: shY + 24 };
    let poleR = { x: 54, y: shY + 24 };

    switch (poseName) {
      case "idle":
      case "still":
        bodyY = breath * 0.22;
        headTilt = Math.sin(t * 1.0) * 0.010;
        if (sideRatio > 0.25) {
          // 3/4 朝右站立：近臂自然微贴体侧，远臂柔和垂于身前右侧
          handL = { x: -16, y: hipY + 8 };
          handR = { x: 26, y: hipY + 7 };
          poleL = { x: -42, y: shY + 24 };
          poleR = { x: 46, y: shY + 24 };
        } else if (sideRatio < -0.25) {
          handL = { x: -26, y: hipY + 7 };
          handR = { x: 16, y: hipY + 8 };
          poleL = { x: -46, y: shY + 24 };
          poleR = { x: 42, y: shY + 24 };
        } else {
          handL = { x: -27, y: hipY + 7 };
          handR = { x: 27, y: hipY + 7 };
        }
        break;

      case "desk_nervous":
        handL = { x: -15, y: hipY - 3 };
        handR = { x: 15, y: hipY - 3 };
        poleL = { x: -54, y: shY + 24 };
        poleR = { x: 54, y: shY + 24 };
        headTilt = 0.02 * Math.sin(t * 1.6);
        break;

      case "desk_hole_excited": {
        const k = easeOutCubic(p);
        bodyTilt = -0.04 * k;
        headTilt = -0.06 * k;
        handL = { x: lerp(-15, -42, k), y: lerp(hipY - 3, hipY - 5, k) };
        handR = { x: lerp(15, 44, k), y: lerp(hipY - 3, hipY - 7, k) };
        poleL = { x: -56, y: shY + 22 };
        poleR = { x: 56, y: shY + 22 };
        handModeL = "point"; handModeR = "relax";
        break;
      }

      case "rooftop_sit":
        sitLegs = true;
        bodyY = 10 + breath * 0.25;
        if (opts.prop === "guitar_play") {
          handL = { x: -15, y: hipY - 5 };
          handR = { x: 34, y: hipY - 25 };
          poleL = { x: -50, y: shY + 26 };
          poleR = { x: 40, y: shY + 38 };
          handModeL = "strum";
          handModeR = "grip_neck";
        } else {
          // 坐于矮墙边：双手自然撑于身侧墙沿，告别僵硬企鹅外撇！
          handL = { x: -25, y: hipY + 9 };
          handR = { x: 25, y: hipY + 9 };
          poleL = { x: -46, y: shY + 20 };
          poleR = { x: 46, y: shY + 20 };
        }
        break;

      case "guitar_mic_sing": {
        // 真实双段骨骼抱吉他：左臂（拨弦手）外下屈肘跨过琴箱扫弦；右臂（按弦手）肘部自然垂于琴颈下方托稳按弦！
        const strum = Math.sin(t * 6.4) * 2.8;
        bodyY = breath * 0.32;
        headTilt = 0.035 * Math.sin(t * 1.5);
        handL = { x: -15, y: hipY - 6 + strum };
        handR = { x: 35, y: hipY - 26 };
        poleL = { x: -50, y: shY + 26 };
        poleR = { x: 40, y: shY + 38 };
        handModeL = "strum";
        handModeR = "grip_neck";
        break;
      }

      case "high_five_right": {
        const k = easeOutCubic(p);
        bodyTilt = 0.03 * k;
        handL = { x: -20, y: hipY + 7 };
        handR = { x: lerp(28, 60, k), y: lerp(hipY - 8, shY - 6, k) };
        poleL = { x: -44, y: shY + 24 };
        poleR = { x: 38, y: shY + 34 }; // 肘部自然微向下垂，前臂有力前伸击掌！
        handModeR = k > 0.35 ? "highfive_palm" : "relax";
        break;
      }

      case "high_five_left": {
        const k = easeOutCubic(p);
        bodyTilt = -0.03 * k;
        handL = { x: lerp(-28, -60, k), y: lerp(hipY - 8, shY - 6, k) };
        handR = { x: 35, y: hipY - 26 };
        poleL = { x: -38, y: shY + 34 }; // 肘部自然微向下垂，前臂有力前伸击掌！
        poleR = { x: 40, y: shY + 38 };
        handModeL = k > 0.35 ? "highfive_palm" : "relax";
        handModeR = "grip_neck";
        break;
      }

      case "back_open_case":
        // 背影开琴盒：左臂向前外伸出抚触紫绒盒内蓝吉他，右臂自然垂于右侧腰际（绝不横向穿背！）
        bodyTilt = -0.025;
        handL = { x: -58, y: hipY - 28 };
        handR = { x: 27, y: hipY + 7 };
        poleL = { x: -54, y: shY + 28 };
        poleR = { x: 50, y: shY + 24 };
        handModeL = "grip";
        handModeR = "relax";
        break;

      case "cheers": {
        const k = easeOutCubic(p);
        bodyTilt = dir * 0.025 * k;
        if (dir >= 0) {
          handR = { x: lerp(26, 48, k), y: lerp(hipY - 4, shY - 8, k) };
          handL = { x: -22, y: hipY + 6 };
          poleL = { x: -48, y: shY + 24 };
          poleR = { x: 44, y: shY + 36 };
          handModeR = "grip_cup";
        } else {
          handL = { x: lerp(-26, -48, k), y: lerp(hipY - 4, shY - 8, k) };
          handR = { x: 22, y: hipY + 6 };
          poleL = { x: -44, y: shY + 36 };
          poleR = { x: 48, y: shY + 24 };
          handModeL = "grip_cup";
        }
        break;
      }

      case "desk_write": {
        const writeX = Math.sin(t * 6.5) * 4.0;
        bodyTilt = 0.03;
        headTilt = 0.07;
        handL = { x: -24, y: hipY - 2 };
        handR = { x: 16 + writeX, y: hipY - 2 + Math.cos(t * 6.5) * 1.5 };
        poleL = { x: -56, y: shY + 24 };
        poleR = { x: 56, y: shY + 24 };
        handModeL = "relax";
        handModeR = "grip_pen";
        break;
      }

      case "adjust_glasses": {
        // 推眼镜：肘部严格向外下自然垂落，前臂轻盈上折轻触镜框外缘（彻底根治肘部穿胸反折！）
        const k = easeOutCubic(p);
        handL = { x: -27, y: hipY + 7 };
        handR = { x: lerp(27, 21, k), y: lerp(hipY + 5, shY - 35, k) };
        poleL = { x: -50, y: shY + 24 };
        poleR = { x: 60, y: shY + 18 };
        handModeR = k > 0.3 ? "point" : "relax";
        break;
      }

      case "wave": {
        // 自然挥手：朝右面对好友时用右侧手向对方挥手；朝前/朝左时用左侧手自然舒展斜扬挥手（告别僵硬直角！）
        const w = Math.sin(t * 7.2) * 5.0;
        if (sideRatio > 0.25) {
          handL = { x: -16, y: hipY + 8 };
          handR = { x: 46 + w * 0.55, y: shY - 27 + Math.abs(w) * 0.22 };
          poleL = { x: -42, y: shY + 24 };
          poleR = { x: 52, y: shY + 10 };
          handModeR = "wave_open";
        } else {
          handL = { x: -49 + w * 0.55, y: shY - 28 + Math.abs(w) * 0.22 };
          handR = { x: sideRatio < -0.25 ? 16 : 27, y: hipY + 7 };
          poleL = { x: -52, y: shY + 10 };
          poleR = { x: 46, y: shY + 24 };
          handModeL = "wave_open";
        }
        break;
      }

      case "mic_raise_hand": {
        // 100% 解剖真实 2025 春晚举手握麦：
        //  - 画面左臂（薛之谦右手）：自然 115° 舒展外举、手掌清晰离开耳侧（大拇指朝脸！）
        //  - 画面右臂（薛之谦左手）：上臂自然斜下至腰侧圆润肘弯，前臂优雅折起稳稳握麦送至嘴边！
        const k = easeOutCubic(p);
        const gentleWave = Math.sin(t * 3.8) * 3.2 * k;
        handL = { x: lerp(-27, -56 + gentleWave, k), y: lerp(hipY + 5, shY - 30, k) };
        handR = { x: lerp(27, 13, k), y: lerp(hipY + 3, shY - 8, k) };
        poleL = { x: -54, y: shY + 10 };
        poleR = { x: 54, y: shY + 32 };
        handModeL = k > 0.35 ? "wave_open" : "relax";
        handModeR = "grip_mic";
        break;
      }

      case "wipe_tear": {
        // 温柔拭泪：肘部严格向外下自然展开，前臂柔和上抬轻拭眼角（彻底根治肘部穿胸反折！）
        const k = easeOutCubic(p);
        headTilt = -0.045 * k;
        handL = { x: -27, y: hipY + 7 };
        handR = { x: lerp(27, 15, k), y: lerp(hipY + 5, shY - 30, k) };
        poleL = { x: -52, y: shY + 24 };
        poleR = { x: 62, y: shY + 20 };
        handModeR = k > 0.3 ? "wipe_tear" : "relax";
        break;
      }

      case "read_ticket": {
        // 双手自然捧票/握手机（居中对齐道具左右边，彻底根治单手端空气！）
        headTilt = 0.07;
        const cx = sideRatio * 14;
        const cy = hipY - 12;
        handL = { x: cx - 10, y: cy + 2 };
        handR = { x: cx + 10, y: cy + 2 };
        poleL = { x: cx - 50, y: shY + 28 };
        poleR = { x: cx + 50, y: shY + 28 };
        handModeL = "grip";
        handModeR = "grip";
        break;
      }

      case "walk": {
        // 真实人类前后交替对摆（彻底告别企鹅双臂同时向外扇翅膀！）
        const ph = t * 5.6;
        const s = Math.sin(ph);
        const c = Math.cos(ph);
        bodyY = -Math.abs(s) * 3.6;
        bodyTilt = dir * 0.035;
        hairSway = Math.sin(ph - 0.5) * 3.8;
        legL = { hipX: -7, footX: -7 + s * 16, footY: -Math.max(0, c) * 7.0, kneeOut: s * 4.2 };
        legR = { hipX: 7, footX: 7 - s * 16, footY: -Math.max(0, -c) * 7.0, kneeOut: -s * 4.2 };
        if (sideRatio > 0.20) {
          // 朝右行走：近臂 L 与近腿 legL 反向前后对摆，远臂 R 与远腿 legR 反向前后对摆，肘部自然朝后微屈！
          handL = { x: -12 - s * 19, y: hipY + 6 - Math.max(0, -s) * 5 };
          handR = { x: 16 + s * 19, y: hipY + 5 - Math.max(0, s) * 5 };
          poleL = { x: -44 - s * 10, y: shY + 24 };
          poleR = { x: -14 + s * 10, y: shY + 24 };
        } else if (sideRatio < -0.20) {
          // 朝左行走：精确镜像，肘部自然朝后（+X）微屈！
          handL = { x: -16 - s * 19, y: hipY + 5 - Math.max(0, -s) * 5 };
          handR = { x: 12 + s * 19, y: hipY + 6 - Math.max(0, s) * 5 };
          poleL = { x: 14 - s * 10, y: shY + 24 };
          poleR = { x: 44 + s * 10, y: shY + 24 };
        } else {
          // 正面朝镜头走来：双臂贴体侧轻微前后错落摆动，绝不向两侧大字型外甩！
          handL = { x: -26, y: hipY + 7 - s * 6.5 };
          handR = { x: 26, y: hipY + 7 + s * 6.5 };
          poleL = { x: -48, y: shY + 24 };
          poleR = { x: 48, y: shY + 24 };
        }
        break;
      }
    }

    // 目标锚点 IK 覆写 + 允许调用方精细指定解剖极向量与手型
    if (opts.handTargetL) {
      handL = {
        x: (opts.handTargetL.x - (opts.x || 0)) / (opts.scale || 1),
        y: (opts.handTargetL.y - (opts.y || 0)) / (opts.scale || 1) - bodyY
      };
    }
    if (opts.handTargetR) {
      handR = {
        x: (opts.handTargetR.x - (opts.x || 0)) / (opts.scale || 1),
        y: (opts.handTargetR.y - (opts.y || 0)) / (opts.scale || 1) - bodyY
      };
    }
    if (opts.poleL) poleL = opts.poleL;
    if (opts.poleR) poleR = opts.poleR;
    if (opts.handModeL) handModeL = opts.handModeL;
    if (opts.handModeR) handModeR = opts.handModeR;

    return { bodyY, bodyTilt, headTilt, hairSway, sitLegs, legL, legR, handL, handR, poleL, poleR, handModeL, handModeR };
  }

  // -------------------------------------------------------------------------
  // 9. 主入口：drawCharacter(ctx, id, opts)
  // -------------------------------------------------------------------------
  function drawCharacter(ctx, id, opts) {
    opts = opts || {};
    const profile = PROFILES[id] || PROFILES.xue;
    const outfit = resolveOutfit(profile, opts.outfit);
    const x = opts.x != null ? opts.x : 0;
    const y = opts.y != null ? opts.y : 0;
    const scale = opts.scale != null ? opts.scale : 1;
    const poseName = opts.pose || "idle";
    const expr = opts.expr || "calm";
    const prop = opts.prop || null;
    const t = opts.time || 0;

    // 12fps 逐帧手绘节拍支持（可选 opts.stepped12 = true 时角色按 12fps 拍二律动！）
    const animT = opts.stepped12 ? (Math.floor(t * 12) / 12) : t;

    let facing = opts.facing || "front";
    let sideRatio = 0;
    let isBack = false;
    if (opts.turnAngle != null) {
      const a = ((opts.turnAngle % 360) + 360) % 360;
      isBack = a > 105 && a < 255;
      sideRatio = Math.sin((a * Math.PI) / 180) * 0.72;
    } else if (facing === "back") {
      isBack = true; sideRatio = 0;
    } else if (facing === "left34" || facing === "left") {
      sideRatio = -0.58;
    } else if (facing === "right34" || facing === "right") {
      sideRatio = 0.58;
    }

    const shiftX = sideRatio * 14.5;
    const pose = computePoseV45(profile, poseName, Object.assign({}, opts, { time: animT, sideRatio }));
    const rand = makeRng((profile.seed ^ (opts.seedOffset || 0)) >>> 0);

    // 自然眨眼
    const blinkCycle = animT % 4.3;
    const blinkAmt = opts.blink != null ? opts.blink : (blinkCycle > 4.14 ? Math.sin(((blinkCycle - 4.14) / 0.16) * Math.PI) : 0);
    const mouthOpen = opts.mouthOpen != null ? opts.mouthOpen : (expr === "sing" || expr === "sing_closed" ? 0.45 + 0.35 * Math.abs(Math.sin(animT * 5.2)) : 0);

    const hipY = -profile.legH;
    const topY = hipY - profile.torsoH;
    const shY = topY + 9;
    const headY = topY - profile.headH - 4; // 2.5 头身优雅脖颈呼吸空间！

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 1. 脚底水彩接触投影（让角色扎实踩在地面）
    if (!opts.onlyForegroundArms && !opts.noShadow) {
      const sa = opts.contactShadowAlpha != null ? opts.contactShadowAlpha : 0.20;
      if (sa > 0.01) {
        softHalo(ctx, 0, pose.sitLegs ? -6 : 2, 34, 8.5, `rgba(48, 38, 34, ${sa})`);
      }
    }

    const withTorso = (fn) => {
      ctx.save();
      ctx.translate(0, pose.bodyY);
      ctx.rotate(pose.bodyTilt);
      fn();
      ctx.restore();
    };

    // 3/4 透视肩点投影（随 sideRatio 真实圆柱透视前移近肩、内收远肩！）
    const shR_rad = profile.torsoTopW * 0.88;
    const shTheta = isBack ? 0 : sideRatio * 0.92;
    const shShift = isBack ? 0 : shiftX * 0.28;
    const shLX = -shR_rad * Math.cos(shTheta) + shShift;
    const shRX = shR_rad * Math.cos(shTheta) + shShift;
    const shLY = shY + (!isBack && sideRatio > 0.2 ? 1.5 : 0);
    const shRY = shY + (!isBack && sideRatio < -0.2 ? 1.5 : 0);

    // 决定哪一条远侧臂先画在躯干/大衣背后（彻底告别 3/4 侧面纸片贴胸 & 背影手穿后背！）
    const playingGuitar = (prop === "guitar_play" || poseName === "guitar_mic_sing");
    const farArmBehind = !opts.omitForegroundArms && !playingGuitar && poseName !== "read_ticket" && poseName !== "desk_write";
    const drawLBehind = (isBack && poseName === "back_open_case") || (farArmBehind && !isBack && sideRatio < -0.25);
    const drawRBehind = (farArmBehind && !isBack && sideRatio > 0.25);

    // 双层桌写前景手臂专用通道
    if (opts.onlyForegroundArms) {
      withTorso(() => {
        const ikL = drawArm2BoneV46(ctx, profile, outfit, shLX, shLY, pose.handL.x, pose.handL.y, pose.poleL, rand, { handMode: pose.handModeL, isScreenRight: false });
        const ikR = drawArm2BoneV46(ctx, profile, outfit, shRX, shRY, pose.handR.x, pose.handR.y, pose.poleR, rand, { handMode: pose.handModeR, isScreenRight: true });
        if (prop === "pen") drawHeldItem(ctx, "pen", ikR.wx, ikR.wy, rand, 1);
      });
      ctx.restore();
      return;
    }

    // 2. 背影开吉他盒 / 正面抬手唱副歌时「斜背在身后的蓝吉他」（严格还原春晚实拍，背在身后绝不横挡红衣大腿！）
    if (isBack && prop === "guitar_case_open") {
      withTorso(() => { drawHeldItem(ctx, "guitar_case_open", -26, hipY - 12, rand, -1); });
    }
    if (!isBack && opts.slungGuitar) {
      withTorso(() => {
        ctx.save();
        // 琴身在身后右腰侧露出一角、琴头在左下方斜探出，与红衣胸前黑色斜背带完美物理贯通！
        ctx.translate(10, hipY - 4);
        drawWatercolorGuitar(ctx, rand, 2.52, 0.96);
        ctx.restore();
      });
    }

    // 2.5 正面/侧面长发后层（必须画在躯干、围巾和大衣背后！彻底解决披发盖住胸前衣服的问题！）
    if (!isBack) {
      withTorso(() => {
        ctx.save();
        ctx.translate(0, headY);
        ctx.rotate(pose.headTilt);
        drawHairBackV45(ctx, profile, false, sideRatio, rand, pose.hairSway);
        ctx.restore();
      });
    }

    // 2.8 3/4 侧面远侧手臂 / 背影前伸手臂（自然遮挡在躯干衣服背后，立体感翻倍！）
    let ikL_drawn = null, ikR_drawn = null;
    if (drawLBehind || drawRBehind) {
      withTorso(() => {
        if (drawLBehind) {
          ikL_drawn = drawArm2BoneV46(ctx, profile, outfit, shLX, shLY, pose.handL.x, pose.handL.y, pose.poleL, rand, {
            dim: !isBack, handMode: pose.handModeL, isScreenRight: false
          });
        }
        if (drawRBehind) {
          ikR_drawn = drawArm2BoneV46(ctx, profile, outfit, shRX, shRY, pose.handR.x, pose.handR.y, pose.poleR, rand, {
            dim: !isBack, handMode: pose.handModeR, isScreenRight: true
          });
        }
      });
    }

    // 3. 精致双腿与鞋靴
    if (!opts.hideLegs) {
      drawLegsAndBootsV45(ctx, profile, outfit, pose, isBack, sideRatio, rand);
    }

    // 4. 16套定制场景服装躯干
    withTorso(() => {
      drawTorsoOutfitV45(ctx, profile, outfit, isBack, sideRatio, shiftX, rand);
      if (prop === "guitar_play" || prop === "guitar_back" || poseName === "guitar_mic_sing" || opts.slungGuitar) {
        inkLine(ctx, [[profile.torsoTopW * 0.68, topY + 2], [-profile.torsoBotW * 0.68, hipY + 4]], "#262422", 5.2, rand, false, 0.35);
      }
    });

    // 5. 精致 2.5 头身大头（背面后发 + 圆润耳朵&耳返线 + 柔和面颊 + 灵魂大眼 + 分缕前发！）
    withTorso(() => {
      ctx.save();
      ctx.translate(0, headY);
      ctx.rotate(pose.headTilt);

      if (isBack) {
        drawHairBackV45(ctx, profile, true, sideRatio, rand, pose.hairSway);
      }

      const drawEar = (ex, sign) => {
        const earY = 11.5;
        const ep = ellipsePts(ex, earY, 8.2, 8.8, 14);
        wcWash(ctx, ep, profile.skinBase, profile.skinMottle, rand, { step: 5, wobble: 0.35, clouds: 2, edgePool: false });
        softHalo(ctx, ex, earY + 1, 5.2, 5.2, "rgba(232, 130, 126, 0.34)");
        inkLine(ctx, ep, profile.skinLine, 1.9, rand, true, 0.35);
        if (!isBack) {
          ctx.strokeStyle = profile.skinLine; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.arc(ex - sign * 1.2, earY + 0.5, 3.3, 0.3, Math.PI * 1.4); ctx.stroke();
        }
        // 薛之谦 2025 舞台黑色挂耳耳返 + 优雅垂落绕耳细线（真实还原春晚照与参考图②/⑤！）
        if (outfit.iem) {
          ctx.fillStyle = "#1E2228";
          ctx.beginPath(); ctx.arc(ex - sign * 2.0, earY + 1.5, 3.0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#2A2E36";
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          ctx.moveTo(ex + sign * 2.5, earY - 3.5);
          ctx.bezierCurveTo(ex + sign * 8.5, earY + 4, ex + sign * 5.0, earY + 19, ex - sign * 6.0, earY + 26);
          ctx.stroke();
        }
      };

      if (!isBack) {
        if (sideRatio > -0.78) drawEar(-profile.headW - 1.5 + shiftX * 0.24, -1);
        if (sideRatio < 0.78) drawEar(profile.headW + 1.5 + shiftX * 0.24, 1);

        const hw = profile.headW, hh = profile.headH;
        const lW = sideRatio < 0 ? hw * (1 + sideRatio * 0.14) : hw;
        const rW = sideRatio > 0 ? hw * (1 - sideRatio * 0.14) : hw;
        const facePts = [
          [-lW * 0.88, -hh * 0.65], [0, -hh * 0.82], [rW * 0.88, -hh * 0.65],
          [rW * 1.02, 4], [rW * 0.90, hh * 0.68],
          [shiftX * 0.28, hh * 0.96],
          [-lW * 0.90, hh * 0.68], [-lW * 1.02, 4]
        ];
        wcWash(ctx, facePts, profile.skinBase, profile.skinMottle, rand, {
          step: 9, wobble: 0.55, alpha: 0.96, clouds: 5, cloudAlpha: 0.20, edgePool: false
        });
        inkLine(ctx, facePts, profile.skinLine, 2.05, rand, true, 0.38);

        drawExpressionV45(ctx, profile, outfit, expr, shiftX, sideRatio, blinkAmt, mouthOpen);
      } else {
        drawEar(-profile.headW + 2.5, -1);
        drawEar(profile.headW - 2.5, 1);
      }

      drawHairFrontV45(ctx, profile, isBack, sideRatio, shiftX, rand, pose.hairSway);
      ctx.restore();
    });

    // 6. 前层弹奏蓝吉他（仅在怀抱弹奏姿势时画在身前；抬手唱副歌的 slungGuitar 已画在身后！）
    if (playingGuitar && !isBack) {
      withTorso(() => {
        ctx.save();
        ctx.translate(-6, hipY - 12);
        drawWatercolorGuitar(ctx, rand, -0.45, 1.00);
        ctx.restore();
      });
    }

    // 7. 前层双段骨骼手臂与真实握持道具
    if (!opts.omitForegroundArms) {
      withTorso(() => {
        // read_ticket 双手捧票/手机时，先把道具居中画在双掌之间，再画双手自然托住左右边！
        const isTwoHandProp = (poseName === "read_ticket" && (prop === "ticket" || prop === "phone" || prop === "notebook"));
        if (isTwoHandProp) {
          const midX = (pose.handL.x + pose.handR.x) * 0.5;
          const midY = (pose.handL.y + pose.handR.y) * 0.5 - 3;
          drawHeldItem(ctx, prop, midX, midY, rand, sideRatio >= 0 ? 1 : -1);
        }

        if (!drawLBehind) {
          ikL_drawn = drawArm2BoneV46(ctx, profile, outfit, shLX, shLY, pose.handL.x, pose.handL.y, pose.poleL, rand, {
            dim: false, handMode: pose.handModeL, isScreenRight: false
          });
        }
        if (!drawRBehind) {
          ikR_drawn = drawArm2BoneV46(ctx, profile, outfit, shRX, shRY, pose.handR.x, pose.handR.y, pose.poleR, rand, {
            dim: false, handMode: pose.handModeR, isScreenRight: true
          });
        }

        if (prop && !isTwoHandProp && prop !== "guitar_play" && prop !== "guitar_back" && prop !== "mic_stand" && prop !== "guitar_case_open") {
          const isLeftMain = (sideRatio < 0 && prop !== "mic") || poseName === "wave";
          const ik = isLeftMain ? ikL_drawn : ikR_drawn;
          const hx = ik ? ik.wx : (isLeftMain ? pose.handL.x : pose.handR.x);
          const hy = ik ? ik.wy : (isLeftMain ? pose.handL.y : pose.handR.y);
          const itemDir = prop === "mic" ? -0.42 : (sideRatio >= 0 ? 1 : -1);
          drawHeldItem(ctx, prop, hx, hy, rand, itemDir);
          // 握持麦克风时，在麦柄前侧补绘柔和环扣指节，实现真·掌指环握麦柄！
          if (prop === "mic") {
            ctx.save();
            ctx.translate(hx, hy);
            ctx.fillStyle = profile.skinBase[0];
            ctx.strokeStyle = profile.skinLine;
            ctx.lineWidth = 1.65;
            for (const [fx, fy, rx, ry] of [[0.6, -2.0, 5.2, 2.8], [0.8, 2.2, 4.9, 2.7]]) {
              ctx.beginPath();
              ctx.ellipse(fx, fy, rx, ry, -0.22, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          }
        }
        // 背影斜背天蓝吉他（稳固贴合上背肩胛！）
        if (isBack && prop === "guitar_back") {
          ctx.save();
          ctx.translate(-2 - sideRatio * 10, shY + 6);
          drawWatercolorGuitar(ctx, rand, -0.58, 0.96);
          ctx.restore();
        }
      });
    }

    // 8. 复古立麦（仅 prop === "mic_stand" 时出现）
    if (prop === "mic_stand") {
      drawMicStand(ctx, 2, headY + 26, 2, rand);
    }

    // 9. 场景光影融合色溢层（零 ctx.filter，高速自然融光！）
    if (opts.sceneTint) {
      ctx.save();
      ctx.globalCompositeOperation = opts.sceneTintMode || "multiply";
      softHalo(ctx, 0, -96, 86, 108, opts.sceneTint, "rgba(255,255,255,0)");
      ctx.restore();
    }
    if (opts.rimLight) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const rx = opts.rimDir === "left" ? -38 : (opts.rimDir === "right" ? 38 : 0);
      softHalo(ctx, rx, -124, 78, 96, opts.rimLight);
      ctx.restore();
    }

    ctx.restore();
  }

  // 冷压水彩纸纹理生成
  function createColdPressPaper(ctx, seed) {
    const w = 360, h = 360;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const pctx = c.getContext("2d");
    const rand = makeRng(seed || 202504);
    pctx.fillStyle = "#F7F4EC";
    pctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6200; i++) {
      const x = rand() * w, y = rand() * h;
      const r = 0.7 + rand() * 1.8;
      pctx.fillStyle = rand() > 0.46 ? "rgba(182, 168, 148, 0.16)" : "rgba(255, 253, 248, 0.46)";
      pctx.beginPath(); pctx.arc(x, y, r, 0, Math.PI * 2); pctx.fill();
    }
    for (let i = 0; i < 200; i++) {
      const x = rand() * w, y = rand() * h;
      pctx.strokeStyle = "rgba(160, 145, 126, 0.09)";
      pctx.lineWidth = 0.7;
      pctx.beginPath(); pctx.moveTo(x, y); pctx.lineTo(x + (rand() - 0.5) * 18, y + (rand() - 0.5) * 12); pctx.stroke();
    }
    return ctx.createPattern(c, "repeat");
  }

  const MVCharactersV4 = {
    PROFILES,
    resolveOutfit,
    drawCharacter,
    drawWatercolorGuitar,
    drawMicStand,
    wcWash,
    inkLine,
    softHalo,
    createColdPressPaper
  };

  if (typeof module !== "undefined" && module.exports) module.exports = MVCharactersV4;
  global.MVCharactersV4 = MVCharactersV4;
})(typeof window !== "undefined" ? window : globalThis);
