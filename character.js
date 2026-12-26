/**
 * 《方的言 (Live)》MV 统一角色渲染模块 — character.js (v2 独立建模精修版)
 * 画风：③ 蜡笔水彩手绘绘本（2.5-3 头身精修 Q 版 · 冷压纸纹 · 湿画水彩晕染 · 干蜡笔肌理 · 柔和手绘描边）
 *
 * 彻底摒弃通用圆脸模板——4 位角色各自拥有完全独立的骨骼比例、脸型轮廓、五官结构、侧颜曲线、发型分层与服装剪裁：
 *  1. 'xue'      薛之谦（主角/主唱）：偏高纤细身形 + 瘦削瓜子下巴 + 柔和微垂长眼卧蚕 + 无框银边微反光眼镜 + 分层中分碎发
 *                - stage: 2025春晚无领红毛呢短外套(立体肩线/斜插袋/光泽红扣)+白立领衬衫+黑修身长裤
 *                - past : 柔和垂感米白圆领T恤+深灰休闲长裤
 *  2. 'zhao'     赵英俊（灵魂主角/挚友）：略矮宽厚敦实身板 + 温暖方圆下颌(微青胡茬/爽朗笑纹) + 粗浓剑眉大眼 + 三层立体大卷云朵爆炸头
 *                - past : 暖深棕宽松圆领常服+深褐长裤
 *                - stage: 暖棕立领音乐人夹克(明线翻领/米白内搭)+深褐长裤
 *  3. 'boss'     小酒馆老板娘（核心NPC）：丰润温和微胖身形 + 桃形丰润鹅蛋脸(眼角柔笑纹) + 脑后盘发发髻木簪 + 斜襟青靛罩衫(盘扣)+米杏系带围裙
 *  4. 'traveler' 异乡女旅人（核心NPC）：修长清秀少女身形 + 秀气尖下巴鹅蛋脸 + 微翘卷睫杏眼 + 芥末黄贝雷帽+齐肩栗色卷发(侧面严格垂落脑后) + A字橄榄风衣+红格围巾
 *
 * 接口：MVCharacters.drawCharacter(ctx, opts)
 *  - 朝向：facing ('front'|'left'|'right'|'back') + 电影级 3D 连续转身 turnAngle (0=背 -> 90=右 -> 180=正 -> 270=左)
 *  - 8 种电影级微表情：happy / shy / sad / singing / calm / determined / surprised / teary_smile（含眼睑压合/卧蚕/泪光/唇形/微姿态联动）
 *  - 38 种运动学动作库（完整覆盖日常/互动/书桌写字/正侧面正确弹吉他/背吉他躯干绑定/自然屈膝走路等）
 */
(function (global) {
  "use strict";

  // -------------------------------------------------------------------------
  // 1. 确定性伪随机 & 水彩/蜡笔笔刷引擎
  // -------------------------------------------------------------------------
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
        ctx.quadraticCurveTo(p[0], p[1], (p[0] + nxt[0]) * 0.5, (p[0] === nxt[0] && p[1] === nxt[1]) ? p[1] : (p[1] + nxt[1]) * 0.5);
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
    const n = steps || 22;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return pts;
  }

  function wcFill(ctx, rawPts, colors, rand, opts) {
    opts = opts || {};
    const cols = Array.isArray(colors) ? colors : [colors];
    const passes = opts.passes || 3;
    const wobble = opts.wobble != null ? opts.wobble : 1.1;
    const alpha = opts.alpha != null ? opts.alpha : 0.52;
    const step = opts.step || 13;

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
      ctx.globalAlpha = Math.min(1, alpha * (p === 0 ? 1.25 : 0.85));
      ctx.fill();
    }

    const clipPts = organicPoly(rawPts, rand, step, wobble * 0.55, true);
    ctx.save();
    traceSmooth(ctx, clipPts, true);
    ctx.clip();
    const blotches = opts.blotches != null ? opts.blotches : 6;
    const bw = Math.max(8, maxX - minX), bh = Math.max(8, maxY - minY);
    for (let i = 0; i < blotches; i++) {
      const bx = minX + rand() * bw, by = minY + rand() * bh;
      const br = (0.18 + rand() * 0.34) * Math.max(bw, bh);
      const col = cols[Math.floor(rand() * cols.length)];
      const g = ctx.createRadialGradient(bx, by, br * 0.08, bx, by, br);
      g.addColorStop(0, col);
      g.addColorStop(0.65, col);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = 0.09 + rand() * 0.14;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    }
    if (opts.edgePool !== false) {
      traceSmooth(ctx, clipPts, true);
      ctx.globalAlpha = opts.edgeAlpha != null ? opts.edgeAlpha : 0.18;
      ctx.strokeStyle = cols[0];
      ctx.lineWidth = opts.edgeWidth || 2.8;
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function wcStroke(ctx, rawPts, color, width, rand, closed, wobble) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const w = wobble != null ? wobble : 0.85;
    for (let pass = 0; pass < 2; pass++) {
      const jp = organicPoly(rawPts, rand, 12, w * (pass === 0 ? 1.0 : 1.3), closed);
      traceSmooth(ctx, jp, closed);
      ctx.lineWidth = width * (pass === 0 ? 1.0 : 0.55);
      ctx.globalAlpha = pass === 0 ? 0.90 : 0.36;
      ctx.stroke();
    }
    ctx.restore();
  }

  function softHalo(ctx, x, y, rx, ry, rgbaInner, rgbaOuter) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / (rx || 1));
    const g = ctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
    g.addColorStop(0, rgbaInner);
    g.addColorStop(1, rgbaOuter || "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 2. 四位角色完全独立的骨骼比例、脸型雕塑、五官特征与穿搭档案
  // -------------------------------------------------------------------------
  const PROFILES = {
    xue: {
      name: "薛之谦",
      role: "主角 / 主唱",
      // 独立骨骼比例：略高、纤细清隽（2.85头身）
      rig: {
        legLen1: 26, legLen2: 26, hipW: 9.5, legW: 8.2,
        torsoH: 52, torsoTopW: 21, torsoBotW: 19, sideDepthFront: 13.5, sideDepthBack: 11.5,
        neckW: 7.5, neckH: 10, armL1: 23, armL2: 22, armW: 6.4,
        headCenterOffY: -34,
        eyeSpread: 13.5, eyeY: 2.5, eyeRx: 7.6, eyeRy: 7.0, eyeType: "xue_gentle_almond",
        browThick: 1.9, browStyle: "xue_slender",
        noseStyle: "xue_refined",
        faceType: "xue_v_oval",
        stubble: false, laughLines: false,
      },
      skin: ["#fce6d8", "#f6d2be", "#f9dfd0"],
      skinShadow: "#dfb19a",
      skinLine: "#bf7467",
      blush: "rgba(232, 128, 122, 0.40)",
      hairStyle: "xue_layered_part",
      hairCols: ["#24282b", "#3f4648", "#181b1d", "#5f6664"],
      hairLine: "#181a1c",
      eyeIris: ["#dfc188", "#9e7c52", "#453322"],
      outfits: {
        stage: {
          label: "2025春晚红毛呢外套",
          glasses: "rimless_silver",
          coatStyle: "xue_red_tailored",
          coatCols: ["#cc392e", "#df5245", "#ad261e"],
          coatLine: "#751b16",
          innerShirt: ["#fdfbf6", "#eeeae0"],
          standCollar: true,
          whiteCuffs: true,
          pantsCols: ["#282b30", "#3a3f46", "#1d1f23"],
          pantsLine: "#17191c",
          shoesCols: ["#1f1e21", "#353338"],
        },
        past: {
          label: "过往日常白T",
          glasses: null,
          coatStyle: "casual_tee",
          coatCols: ["#f7f5ee", "#e8e5dc", "#fcfbf7"],
          coatLine: "#7d7971",
          innerShirt: null,
          standCollar: false,
          whiteCuffs: false,
          pantsCols: ["#52565c", "#686d75", "#3f4247"],
          pantsLine: "#292c30",
          shoesCols: ["#4f4b47", "#69645f"],
        }
      }
    },

    zhao: {
      name: "赵英俊（潇洒哥）",
      role: "灵魂主角 / 挚友",
      // 独立骨骼比例：略敦实宽肩厚背、温暖扎实（2.6头身）
      rig: {
        legLen1: 22, legLen2: 22, hipW: 12.5, legW: 10.6,
        torsoH: 49, torsoTopW: 27.5, torsoBotW: 28.5, sideDepthFront: 17.5, sideDepthBack: 15.5,
        neckW: 11.0, neckH: 8, armL1: 21, armL2: 20, armW: 8.2,
        headCenterOffY: -33,
        eyeSpread: 14.8, eyeY: 1.5, eyeRx: 8.6, eyeRy: 8.4, eyeType: "zhao_warm_round",
        browThick: 3.4, browStyle: "zhao_thick_sword",
        noseStyle: "zhao_warm_round",
        faceType: "zhao_rounded_square",
        stubble: true, laughLines: true,
      },
      skin: ["#f8dcc9", "#ecc0a5", "#f4d2bc"],
      skinShadow: "#d49f83",
      skinLine: "#ba6f60",
      blush: "rgba(224, 120, 110, 0.36)",
      hairStyle: "zhao_sculpted_afro",
      hairCols: ["#1e2125", "#363b42", "#141619", "#4f555e"],
      hairLine: "#141619",
      eyeIris: ["#e4c686", "#a17d4f", "#483524"],
      outfits: {
        past: {
          label: "日常暖棕圆领衣",
          glasses: null,
          coatStyle: "zhao_relaxed_brown",
          coatCols: ["#5c3d2b", "#75503a", "#472d1f"],
          coatLine: "#2b1b12",
          innerShirt: null,
          standCollar: false,
          whiteCuffs: false,
          pantsCols: ["#3c352f", "#504740", "#2c2622"],
          pantsLine: "#1e1a17",
          shoesCols: ["#2e241d", "#45362c"],
        },
        stage: {
          label: "音乐人棕立领夹克",
          glasses: null,
          coatStyle: "zhao_musician_jacket",
          coatCols: ["#6e462e", "#87593d", "#543320"],
          coatLine: "#311d12",
          innerShirt: ["#f4ece0", "#e2d5c1"],
          standCollar: false,
          whiteCuffs: false,
          pantsCols: ["#332c27", "#473e37", "#241f1b"],
          pantsLine: "#1a1613",
          shoesCols: ["#2b2019", "#423227"],
        }
      }
    },

    boss: {
      name: "小酒馆老板娘",
      role: "核心NPC / 烟火守护者",
      // 独立骨骼比例：微胖丰润、亲切柔和的矮圆体型（2.5头身）
      rig: {
        legLen1: 20, legLen2: 20, hipW: 11.8, legW: 9.8,
        torsoH: 48, torsoTopW: 24, torsoBotW: 30, sideDepthFront: 18.0, sideDepthBack: 15.0,
        neckW: 9.5, neckH: 7, armL1: 20, armL2: 19, armW: 7.8,
        headCenterOffY: -32,
        eyeSpread: 14.0, eyeY: 2.0, eyeRx: 7.4, eyeRy: 6.4, eyeType: "boss_kind_crescent",
        browThick: 1.8, browStyle: "boss_gentle_arc",
        noseStyle: "boss_soft_button",
        faceType: "boss_plump_peach",
        stubble: false, laughLines: true,
      },
      skin: ["#f8dcc9", "#ebc2aa", "#f5d4bf"],
      skinShadow: "#d7a58c",
      skinLine: "#bc7263",
      blush: "rgba(228, 132, 120, 0.44)",
      hairStyle: "boss_chignon_bun",
      hairCols: ["#3a2b24", "#544036", "#281d18"],
      hairLine: "#221814",
      eyeIris: ["#cfa972", "#876542", "#423020"],
      outfits: {
        past: {
          label: "斜襟青靛罩衫与米杏围裙",
          glasses: null,
          coatStyle: "boss_apron_blouse",
          coatCols: ["#4c6a78", "#658494", "#3a5360"],
          coatLine: "#263842",
          apronCols: ["#f0e4ce", "#e0d1b5", "#f7f0e0"],
          apronLine: "#877254",
          pantsCols: ["#423d3a", "#57514d"],
          pantsLine: "#292523",
          shoesCols: ["#3d2f27", "#544237"],
        },
        stage: {
          label: "斜襟青靛罩衫与米杏围裙",
          glasses: null,
          coatStyle: "boss_apron_blouse",
          coatCols: ["#4c6a78", "#658494", "#3a5360"],
          coatLine: "#263842",
          apronCols: ["#f0e4ce", "#e0d1b5", "#f7f0e0"],
          apronLine: "#877254",
          pantsCols: ["#423d3a", "#57514d"],
          pantsLine: "#292523",
          shoesCols: ["#3d2f27", "#544237"],
        }
      }
    },

    traveler: {
      name: "异乡女旅人",
      role: "核心NPC / 车站同路人",
      // 独立骨骼比例：清瘦纤巧少女身形 + A字风衣裙摆（2.8头身）
      rig: {
        legLen1: 24, legLen2: 24, hipW: 8.8, legW: 7.4,
        torsoH: 52, torsoTopW: 19, torsoBotW: 27, sideDepthFront: 13.0, sideDepthBack: 12.0,
        neckW: 6.8, neckH: 10, armL1: 22, armL2: 21, armW: 6.0,
        headCenterOffY: -33,
        eyeSpread: 13.2, eyeY: 2.0, eyeRx: 8.0, eyeRy: 7.6, eyeType: "traveler_bright_upturned",
        browThick: 1.6, browStyle: "traveler_delicate",
        noseStyle: "traveler_petite_upturned",
        faceType: "traveler_heart_oval",
        stubble: false, laughLines: false,
      },
      skin: ["#fde7da", "#f4ccb7", "#fae0d0"],
      skinShadow: "#dfb19c",
      skinLine: "#c47a6e",
      blush: "rgba(238, 138, 132, 0.42)",
      hairStyle: "traveler_wavy_beret",
      hairCols: ["#6d4531", "#8c5c43", "#523222"],
      hairLine: "#382116",
      beretCols: ["#d9a44c", "#e8ba6b", "#bc8834"],
      beretLine: "#78521b",
      eyeIris: ["#d8bb82", "#8e734b", "#453624"],
      outfits: {
        past: {
          label: "橄榄A字风衣与红格围巾",
          glasses: null,
          coatStyle: "traveler_trench_coat",
          coatCols: ["#547362", "#6c8d7a", "#405b4d"],
          coatLine: "#283c31",
          scarfCols: ["#c96345", "#dd7d5d", "#a64a31"],
          scarfLine: "#6e2e1c",
          pantsCols: ["#43474f", "#595e68"],
          pantsLine: "#282b30",
          shoesCols: ["#633f2a", "#7c5238"],
        },
        stage: {
          label: "橄榄A字风衣与红格围巾",
          glasses: null,
          coatStyle: "traveler_trench_coat",
          coatCols: ["#547362", "#6c8d7a", "#405b4d"],
          coatLine: "#283c31",
          scarfCols: ["#c96345", "#dd7d5d", "#a64a31"],
          scarfLine: "#6e2e1c",
          pantsCols: ["#43474f", "#595e68"],
          pantsLine: "#282b30",
          shoesCols: ["#633f2a", "#7c5238"],
        }
      }
    }
  };

  // -------------------------------------------------------------------------
  // 3. 56 种电影级运动学动作 + 双向侧面零穿模修正 + 表情微姿态联动
  //    约定（侧面 isSide=true）：dir = sideDir (+1右 / -1左)
  //      - armR = 近侧主表演手（位于躯干前层，绑定道具与核心微手势）
  //      - armL = 远侧配合手（位于躯干后层）
  //      - upper > 0 朝面朝前方伸出；fore > 0 前臂向前上方自然曲肘弯曲（绝不反弯穿背！）
  // -------------------------------------------------------------------------
  const ACTION_LIST = [
    // 基础与行进 (14)
    "idle", "walk", "brisk_walk", "run", "jump",
    "sit_table", "sit_ledge", "sit_train", "crouch", "lean_wall",
    "lean_railing", "step_up_train", "turn_3d_reveal", "look_back",
    // 酒馆与生活烟火微动作 (14)
    "eat_noodles", "blow_noodles", "pour_wine", "cheers", "sip_wine",
    "desk_write", "flip_notebook", "draw_window_frost", "warm_hands_breath", "wipe_signboard",
    "serve_noodles", "zip_backpack", "pack_guitar", "wipe_guitar",
    // 细腻情感与双人互动 (12)
    "talk_gesture", "listen_chin", "adjust_glasses", "tilt_head_listen", "pat_shoulder",
    "point_far", "wave", "wave_farewell", "high_five", "hug",
    "wipe_tear", "cover_chest_moved",
    // 旅途、后台彩蛋与春晚舞台 (16)
    "read_ticket", "hold_phone_watch", "carry_backpack", "pull_suitcase",
    "nervous_desk", "excited_desk", "guitar_strum", "guitar_solo",
    "guitar_sling_walk", "mic_sing_stand", "mic_sing_hand", "mic_raise_hand",
    "mic_close_eyes", "climax_belt", "bow_thanks", "air_guitar"
  ];

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function lerp(a, b, k) { return a + (b - a) * k; }

  function evalPose(action, phase, isSide, expr, animOpts) {
    animOpts = animOpts || {};
    const p = ((phase || 0) % 1 + 1) % 1;
    const tau = p * Math.PI * 2;
    const s = Math.sin(tau), c = Math.cos(tau);
    const arc = animOpts.arc != null ? clamp01(animOpts.arc) : 1.0;
    const eArc = easeOutCubic(arc);
    const animT = animOpts.animTime || 0;
    const breathPhase = animT * 1.65 + (animOpts.breathOffset || 0);

    // 动静分离原则：默认重心完全锁死（bobY = 0），绝不套全局正弦波摇晃变成“不倒翁”！
    const pose = {
      bobY: 0,
      breathY: Math.sin(breathPhase) * 0.011,
      torsoTilt: 0,
      headTilt: 0,
      headNod: 0,
      shoulderLift: 0,
      legL: { thigh: 0, knee: 0, lift: 0 },
      legR: { thigh: 0, knee: 0, lift: 0 },
      armL: isSide ? { upper: -0.08, fore: 0.16 } : { upper: -0.18, fore: 0.14 },
      armR: isSide ? { upper: 0.08, fore: 0.20 } : { upper: 0.18, fore: -0.14 },
      seated: false,
    };

    // 表情驱动电影级肩颈微姿态联动（静态克制，绝不晃动）
    if (expr === "sad") { pose.headNod += 3.2; pose.torsoTilt += isSide ? 0.05 : 0; pose.shoulderLift += 2.0; }
    else if (expr === "shy") { pose.headTilt += 0.06; pose.shoulderLift -= 1.6; }
    else if (expr === "singing" || expr === "determined") { pose.headNod -= 1.6; }
    else if (expr === "happy") { pose.bobY -= 1.0; }

    switch (action) {
      case "idle":
      case "still":
        if (isSide) {
          pose.armL = { upper: -0.06, fore: 0.16 };
          pose.armR = { upper: 0.08, fore: 0.18 };
        } else {
          pose.armL = { upper: -0.18, fore: 0.12 };
          pose.armR = { upper: 0.18, fore: -0.12 };
        }
        break;

      case "walk":
      case "brisk_walk":
      case "guitar_sling_walk":
      case "carry_backpack":
      case "pull_suitcase": {
        const amp = action === "brisk_walk" ? 1.18 : 1.0;
        const stride = Math.sin(tau) * amp, opp = -stride;
        const swingL = Math.max(0, Math.cos(tau)), swingR = Math.max(0, -Math.cos(tau));
        pose.bobY = -Math.abs(Math.sin(tau)) * 4.2;
        pose.torsoTilt = isSide ? (action === "brisk_walk" ? 0.11 : 0.07) : Math.sin(tau) * 0.025;
        if (isSide) {
          pose.legL = { thigh: stride * 0.44, knee: swingL * 0.62 + 0.05, lift: swingL * 7.2 };
          pose.legR = { thigh: opp * 0.44, knee: swingR * 0.62 + 0.05, lift: swingR * 7.2 };
          pose.armL = { upper: opp * 0.46, fore: 0.36 + Math.max(0, opp) * 0.24 };
          pose.armR = { upper: stride * 0.46, fore: 0.36 + Math.max(0, stride) * 0.24 };
          if (action === "carry_backpack") pose.armR = { upper: 0.26, fore: 1.08 };
          if (action === "pull_suitcase") pose.armR = { upper: -0.42, fore: 0.12 };
          if (action === "guitar_sling_walk") pose.armR = { upper: 0.42, fore: 1.12 };
        } else {
          pose.legL = { thigh: stride * 0.14, knee: swingL * 0.26, lift: swingL * 7.5 };
          pose.legR = { thigh: opp * 0.14, knee: swingR * 0.26, lift: swingR * 7.5 };
          pose.armL = { upper: -0.20 + opp * 0.16, fore: 0.22 };
          pose.armR = { upper: 0.20 - stride * 0.16, fore: -0.22 };
          if (action === "carry_backpack") pose.armR = { upper: 0.35, fore: -1.1 };
          if (action === "pull_suitcase") pose.armR = { upper: 0.38, fore: -0.10 };
        }
        break;
      }

      case "step_up_train":
        pose.bobY = -6;
        pose.torsoTilt = isSide ? 0.12 : 0.04;
        if (isSide) {
          pose.legR = { thigh: 0.68, knee: 0.92, lift: 14 };
          pose.legL = { thigh: -0.25, knee: 0.18, lift: 0 };
          pose.armL = { upper: 0.95, fore: 0.55 };
          pose.armR = { upper: 0.22, fore: 0.35 };
        } else {
          pose.legR = { thigh: 0.22, knee: 0.55, lift: 12 };
          pose.armL = { upper: -0.45, fore: 0.35 };
          pose.armR = { upper: 0.32, fore: -0.25 };
        }
        break;

      case "run": {
        const stride = Math.sin(tau), opp = -stride;
        const swingL = Math.max(0, Math.cos(tau)), swingR = Math.max(0, -Math.cos(tau));
        pose.bobY = -Math.abs(Math.sin(tau)) * 8.5 - 2;
        pose.torsoTilt = isSide ? 0.20 : 0.05;
        pose.legL = { thigh: stride * 0.66, knee: swingL * 1.0 + 0.14, lift: swingL * 11 };
        pose.legR = { thigh: opp * 0.66, knee: swingR * 1.0 + 0.14, lift: swingR * 11 };
        pose.armL = { upper: opp * 0.72, fore: 0.88 };
        pose.armR = { upper: stride * 0.72, fore: 0.88 };
        break;
      }

      case "jump": {
        const lift = Math.sin(Math.min(1, p) * Math.PI);
        pose.bobY = -lift * 26;
        pose.legL = { thigh: -0.22 * lift, knee: 0.65 * lift, lift: 10 * lift };
        pose.legR = { thigh: 0.25 * lift, knee: 0.55 * lift, lift: 10 * lift };
        pose.armL = isSide ? { upper: 2.1, fore: 0.2 } : { upper: -2.1 - 0.3 * lift, fore: -0.2 };
        pose.armR = isSide ? { upper: 2.25, fore: 0.25 } : { upper: 2.1 + 0.3 * lift, fore: 0.2 };
        break;
      }

      case "sit_table":
      case "sit_train":
      case "eat_noodles":
      case "blow_noodles":
      case "pour_wine":
      case "sip_wine":
      case "nervous_desk":
      case "excited_desk":
      case "desk_write":
      case "flip_notebook":
      case "hold_phone_watch": {
        pose.seated = true;
        pose.bobY = 12;
        pose.legL = { thigh: isSide ? 1.15 : 0.08, knee: isSide ? 1.15 : 0.1, lift: 0 };
        pose.legR = { thigh: isSide ? 1.08 : -0.08, knee: isSide ? 1.08 : 0.1, lift: 0 };
        if (action === "desk_write") {
          // 双层桌写动画：随 arc 从左到右流畅运笔落纸书写，笔尖精准对准翻开纸面文字位置！
          const writeSwipe = (arc - 0.5) * 0.12;
          const strokeJit = arc > 0.05 && arc < 0.96 ? Math.sin(arc * Math.PI * 14) * 0.022 : 0;
          pose.torsoTilt = isSide ? 0.17 : 0.05;
          pose.headNod = 5.8 + Math.sin(arc * Math.PI) * 0.8;
          pose.armL = isSide ? { upper: 0.56, fore: 0.34 } : { upper: 0.25, fore: 0.50 };
          pose.armR = isSide
            ? { upper: 0.72 + writeSwipe + strokeJit, fore: 0.16 - writeSwipe * 0.4 + strokeJit * 1.1 }
            : { upper: -0.28, fore: -0.55 };
        } else if (action === "flip_notebook") {
          pose.torsoTilt = isSide ? 0.10 : 0.03;
          pose.headNod = lerp(3.2, 5.2, eArc);
          pose.armL = isSide ? { upper: 0.55, fore: 0.50 } : { upper: -0.30, fore: 0.65 };
          pose.armR = isSide ? { upper: lerp(0.54, 0.74, eArc), fore: lerp(0.56, 0.42, eArc) } : { upper: 0.30, fore: -0.65 };
        } else if (action === "nervous_desk") {
          pose.armL = isSide ? { upper: 0.60, fore: 0.45 } : { upper: -0.25, fore: 0.90 };
          pose.armR = isSide ? { upper: 0.68, fore: 0.52 } : { upper: 0.25, fore: -0.90 };
        } else if (action === "excited_desk") {
          // S41 单向表演弧线：先正经拘谨(nervous_desk) → 发现小洞开心舒展(excited_desk)定格！
          pose.bobY = lerp(12, 9, eArc);
          pose.headNod = lerp(2.0, -1.0, eArc);
          pose.armL = isSide ? { upper: lerp(0.60, 1.05, eArc), fore: lerp(0.45, 0.25, eArc) } : { upper: lerp(-0.25, -0.95, eArc), fore: lerp(0.90, -0.15, eArc) };
          pose.armR = isSide ? { upper: lerp(0.68, 1.18, eArc), fore: lerp(0.52, 0.18, eArc) } : { upper: lerp(0.25, 0.95, eArc), fore: lerp(-0.90, 0.15, eArc) };
        } else if (action === "eat_noodles" || action === "blow_noodles") {
          const liftK = Math.sin(clamp01(arc) * Math.PI * 0.65);
          pose.torsoTilt = isSide ? 0.08 : 0.02;
          pose.headNod = action === "blow_noodles" ? lerp(2.2, 4.0, eArc) : 2.2;
          pose.armL = isSide ? { upper: 0.52, fore: 0.68 } : { upper: -0.35, fore: 0.90 };
          pose.armR = isSide ? { upper: 0.54 + liftK * 0.10, fore: lerp(0.92, 1.16, eArc) } : { upper: 0.52 + liftK * 0.10, fore: -1.10 };
        } else if (action === "pour_wine") {
          // 单向弧线：提壶倾身斟酒 0→1 定格
          pose.torsoTilt = isSide ? lerp(0.03, 0.13, eArc) : 0.04;
          pose.armL = isSide ? { upper: 0.28, fore: 0.45 } : { upper: -0.22, fore: 0.25 };
          pose.armR = isSide ? { upper: lerp(0.55, 0.98, eArc), fore: lerp(0.62, 0.30, eArc) } : { upper: lerp(0.45, 0.85, eArc), fore: -0.45 };
        } else if (action === "sip_wine") {
          pose.headNod = lerp(0, -1.8, eArc);
          pose.armL = isSide ? { upper: 0.35, fore: 0.45 } : { upper: -0.26, fore: 0.52 };
          pose.armR = isSide ? { upper: lerp(0.52, 0.46, eArc), fore: lerp(0.64, 1.48, eArc) } : { upper: 0.58, fore: -2.05 };
        } else if (action === "hold_phone_watch") {
          pose.headNod = 4.2;
          pose.armL = isSide ? { upper: 0.48, fore: 0.88 } : { upper: -0.36, fore: 0.95 };
          pose.armR = isSide ? { upper: 0.56, fore: 0.96 } : { upper: 0.36, fore: -0.95 };
        } else if (action === "sit_train") {
          pose.armL = isSide ? { upper: 0.35, fore: 0.62 } : { upper: -0.28, fore: 0.65 };
          pose.armR = isSide ? { upper: 0.44, fore: 0.72 } : { upper: 0.28, fore: -0.65 };
        } else {
          pose.armL = isSide ? { upper: 0.42, fore: 0.58 } : { upper: -0.32, fore: 0.65 };
          pose.armR = isSide ? { upper: 0.52, fore: 0.64 } : { upper: 0.32, fore: -0.65 };
        }
        break;
      }

      case "sit_ledge":
        // 天台矮墙静谧回忆：重心锁死，仅微轻晃小腿（绝非不倒翁）
        pose.seated = true; pose.bobY = 12;
        pose.legL = { thigh: isSide ? 1.08 : 0.12, knee: isSide ? 0.85 + Math.sin(animT * 1.1) * 0.04 : 0.15, lift: 0 };
        pose.legR = { thigh: isSide ? 1.02 : -0.12, knee: isSide ? 0.82 - Math.sin(animT * 1.1) * 0.04 : 0.15, lift: 0 };
        pose.armL = isSide ? { upper: -0.18, fore: 0.22 } : { upper: -0.40, fore: -0.08 };
        pose.armR = isSide ? { upper: 0.16, fore: 0.24 } : { upper: 0.40, fore: 0.08 };
        break;

      case "crouch":
        pose.bobY = 22; pose.torsoTilt = isSide ? 0.26 : 0.06;
        pose.legL = { thigh: 1.05, knee: 1.65, lift: 0 };
        pose.legR = { thigh: 0.95, knee: 1.55, lift: 0 };
        pose.armL = isSide ? { upper: 0.45, fore: 0.45 } : { upper: -0.38, fore: 0.5 };
        pose.armR = isSide ? { upper: 0.55, fore: 0.48 } : { upper: 0.38, fore: -0.5 };
        break;

      case "lean_wall":
      case "lean_railing":
        pose.torsoTilt = isSide ? (action === "lean_railing" ? 0.18 : -0.10) : -0.04;
        pose.legL = { thigh: 0.16, knee: 0.10, lift: 0 };
        pose.legR = { thigh: -0.10, knee: 0.05, lift: 0 };
        pose.armL = isSide ? { upper: 0.55, fore: 0.65 } : { upper: -0.25, fore: 0.55 };
        pose.armR = isSide ? { upper: 0.62, fore: 0.72 } : { upper: 0.25, fore: -0.55 };
        break;

      case "wave":
      case "wave_farewell": {
        // 先平滑抬臂 0→1，后手腕自然轻摆（躯干重心完全稳定）
        const raise = easeOutCubic(clamp01(arc * 2.2));
        const waveS = Math.sin(animT * 5.2 + tau) * raise;
        pose.headTilt = 0.04 * raise;
        if (isSide) {
          pose.armR = {
            upper: lerp(0.18, action === "wave_farewell" ? 2.15 : 1.95, raise) + waveS * 0.14,
            fore: lerp(0.24, 0.38, raise) + waveS * 0.16
          };
          pose.armL = { upper: -0.10, fore: 0.18 };
        } else {
          pose.armL = {
            upper: lerp(-0.22, -2.35, raise) + waveS * 0.16,
            fore: lerp(0.18, -0.22, raise) + waveS * 0.16
          };
          pose.armR = { upper: 0.20, fore: -0.14 };
        }
        break;
      }

      case "high_five":
        // 单向弧线 0→1：平滑伸掌在中心精准相触后稳稳定格留余韵！
        pose.torsoTilt = (isSide ? 0.06 : 0.03) * eArc;
        if (isSide) {
          pose.armR = { upper: lerp(0.26, 1.52, eArc), fore: lerp(0.45, 0.22, eArc) };
          pose.armL = { upper: -0.14, fore: 0.24 };
        } else {
          pose.armL = { upper: lerp(-0.24, -1.62, eArc), fore: lerp(0.25, -0.15, eArc) };
          pose.armR = { upper: 0.22, fore: -0.16 };
        }
        break;

      case "hug":
        pose.torsoTilt = (isSide ? 0.12 : 0.03) * eArc;
        pose.armL = isSide ? { upper: lerp(0.2, 1.12, eArc), fore: lerp(0.3, 0.62, eArc) } : { upper: lerp(-0.25, -1.15, eArc), fore: 0.55 };
        pose.armR = isSide ? { upper: lerp(0.2, 1.24, eArc), fore: lerp(0.3, 0.54, eArc) } : { upper: lerp(0.25, 1.15, eArc), fore: -0.55 };
        break;

      case "cheers":
        // 单向举杯碰杯 0→1 停驻留余韵
        if (isSide) {
          pose.torsoTilt = 0.06 * eArc;
          pose.armR = { upper: lerp(0.52, 1.08, eArc), fore: lerp(0.64, 0.52, eArc) };
          pose.armL = { upper: 0.22, fore: 0.35 };
        } else {
          pose.armL = { upper: lerp(-0.35, -1.18, eArc), fore: lerp(0.55, -0.52, eArc) };
          pose.armR = { upper: 0.22, fore: -0.15 };
        }
        break;

      case "talk_gesture": {
        const talkS = Math.sin(animT * 3.4 + tau) * 0.10;
        pose.headTilt = talkS * 0.35;
        if (isSide) {
          pose.armR = { upper: lerp(0.52, 0.86, eArc) + talkS, fore: 0.68 };
          pose.armL = { upper: 0.50 - talkS * 0.6, fore: 0.58 };
        } else {
          pose.armL = { upper: -0.72 + talkS, fore: 0.55 };
          pose.armR = { upper: 0.28, fore: -0.35 };
        }
        break;
      }

      case "listen_chin":
      case "tilt_head_listen":
        pose.headTilt = (action === "tilt_head_listen" ? 0.11 : -0.05) * eArc;
        pose.torsoTilt = (isSide ? 0.08 : 0.02) * eArc;
        if (isSide) {
          pose.armR = { upper: lerp(0.50, 0.48, eArc), fore: lerp(0.66, 1.62, eArc) };
          pose.armL = { upper: 0.42, fore: 0.52 };
        } else {
          pose.armL = { upper: -0.28, fore: 0.65 };
          pose.armR = { upper: lerp(0.32, 0.52, eArc), fore: lerp(-0.65, -2.20, eArc) };
        }
        break;

      case "adjust_glasses":
        // 单向弧线 0→1：轻抬近臂推鼻梁眼镜后微停留余韵
        if (isSide) {
          pose.headTilt = -0.04 * eArc;
          pose.armR = { upper: lerp(0.45, 0.58, eArc), fore: lerp(0.68, 1.78, eArc) };
          pose.armL = { upper: 0.38, fore: 0.50 };
        } else {
          pose.armL = { upper: -0.18, fore: 0.12 };
          pose.armR = { upper: lerp(0.28, 0.72, eArc), fore: lerp(-0.35, -2.45, eArc) };
        }
        break;

      case "pat_shoulder":
        if (isSide) {
          pose.torsoTilt = 0.08 * eArc;
          pose.armR = { upper: lerp(0.55, 1.24, eArc), fore: lerp(0.58, 0.28, eArc) };
          pose.armL = { upper: 0.22, fore: 0.35 };
        } else {
          pose.armL = { upper: lerp(-0.35, -1.22, eArc), fore: 0.35 };
          pose.armR = { upper: 0.18, fore: -0.15 };
        }
        break;

      case "point_far":
        pose.torsoTilt = (isSide ? 0.07 : 0) * eArc;
        pose.armR = isSide ? { upper: lerp(0.50, 1.56, eArc), fore: lerp(0.62, 0.08, eArc) } : { upper: lerp(0.32, 1.65, eArc), fore: 0.08 };
        pose.armL = isSide ? { upper: 0.18, fore: 0.32 } : { upper: -0.20, fore: 0.12 };
        break;

      case "draw_window_frost":
        pose.torsoTilt = isSide ? 0.10 : 0.03;
        pose.armR = isSide ? { upper: 1.24 + arc * 0.16, fore: 0.54 - arc * 0.12 } : { upper: 1.05 + arc * 0.18, fore: -0.65 + Math.sin(arc * Math.PI * 3) * 0.12 };
        pose.armL = isSide ? { upper: 0.25, fore: 0.32 } : { upper: -0.22, fore: 0.25 };
        break;

      case "warm_hands_breath":
        pose.headNod = 3.5;
        if (isSide) {
          pose.armL = { upper: 0.58, fore: 1.32 };
          pose.armR = { upper: 0.64, fore: 1.38 };
        } else {
          pose.armL = { upper: -0.45, fore: 1.85 };
          pose.armR = { upper: 0.45, fore: -1.85 };
        }
        break;

      case "wipe_signboard": {
        const wipeS = Math.sin(animT * 4.2 + tau) * 0.20;
        pose.armR = isSide ? { upper: 1.85 + wipeS, fore: 0.35 } : { upper: 2.15 + wipeS, fore: -0.30 };
        pose.armL = isSide ? { upper: 0.15, fore: 0.22 } : { upper: -0.22, fore: 0.20 };
        break;
      }

      case "serve_noodles":
        pose.torsoTilt = isSide ? 0.08 : 0.02;
        pose.armL = isSide ? { upper: 0.72, fore: 0.65 } : { upper: -0.42, fore: 0.92 };
        pose.armR = isSide ? { upper: 0.82, fore: 0.68 } : { upper: 0.42, fore: -0.92 };
        break;

      case "zip_backpack":
      case "wipe_guitar": {
        const wipeK = Math.sin(animT * 3.0 + tau) * 0.10;
        pose.torsoTilt = isSide ? 0.14 : 0.05;
        pose.headNod = 5.0;
        pose.armL = isSide ? { upper: 0.62, fore: 0.55 } : { upper: -0.35, fore: 0.85 };
        pose.armR = isSide ? { upper: 0.76 + wipeK, fore: 0.64 } : { upper: 0.38 + wipeK, fore: -0.85 };
        break;
      }

      case "wipe_tear":
        // 单向弧线 0→1：缓缓抬手轻拭眼角并定格留余韵
        pose.headNod = lerp(1.5, 3.2, eArc);
        if (isSide) {
          pose.armR = { upper: lerp(0.32, 0.54, eArc), fore: lerp(0.55, 1.78, eArc) };
          pose.armL = { upper: 0.18, fore: 0.28 };
        } else {
          pose.armR = { upper: lerp(0.25, 0.65, eArc), fore: lerp(-0.35, -2.40, eArc) };
          pose.armL = { upper: -0.18, fore: 0.15 };
        }
        break;

      case "cover_chest_moved":
        pose.headNod = -1.2 * eArc;
        if (isSide) {
          pose.armR = { upper: lerp(0.15, 0.32, eArc), fore: lerp(0.35, 1.55, eArc) };
          pose.armL = { upper: -0.08, fore: 0.18 };
        } else {
          pose.armR = { upper: lerp(0.18, 0.35, eArc), fore: lerp(-0.25, -1.72, eArc) };
          pose.armL = { upper: -0.22, fore: 0.18 };
        }
        break;

      case "bow_thanks":
        // 单向深深鞠躬 0→1 定格致谢
        pose.torsoTilt = (isSide ? 0.42 : 0.16) * eArc;
        pose.headNod = 10 * eArc;
        pose.armL = { upper: -0.10, fore: 0.05 };
        pose.armR = { upper: 0.10, fore: -0.05 };
        break;

      case "read_ticket":
        // 单向抬起 G2025 车票低头凝视 0→1 定格
        pose.headNod = lerp(2.0, 6.2, eArc);
        if (isSide) {
          pose.armL = { upper: lerp(0.25, 0.62, eArc), fore: lerp(0.32, 0.78, eArc) };
          pose.armR = { upper: lerp(0.30, 0.72, eArc), fore: lerp(0.35, 0.86, eArc) };
        } else {
          pose.armL = { upper: lerp(-0.22, -0.45, eArc), fore: lerp(0.25, 0.95, eArc) };
          pose.armR = { upper: lerp(0.22, 0.45, eArc), fore: lerp(-0.25, -0.95, eArc) };
        }
        break;

      case "pack_guitar":
        pose.torsoTilt = 0.06 * eArc;
        if (isSide) {
          pose.armR = { upper: lerp(0.35, 0.75, eArc), fore: lerp(0.42, 0.62, eArc) };
          pose.armL = { upper: 0.52, fore: 0.55 };
        } else {
          pose.armL = { upper: lerp(-0.22, -0.48, eArc), fore: 0.52 };
          pose.armR = { upper: 0.20, fore: -0.15 };
        }
        break;

      case "guitar_strum":
      case "guitar_solo":
      case "air_guitar": {
        const strum = Math.sin(animT * 8.2 + tau * 2) * 0.15;
        pose.bobY = Math.sin(animT * 4.1 + tau * 2) * 0.9;
        pose.headTilt = action === "guitar_solo" ? -0.09 + Math.sin(animT * 2.1) * 0.04 : Math.sin(animT * 2.1) * 0.03;
        pose.torsoTilt = action === "guitar_solo" ? -0.04 : 0;
        if (isSide) {
          pose.armL = { upper: 1.05, fore: 0.35 };
          pose.armR = { upper: 0.38 + strum, fore: 0.72 };
        } else {
          pose.armL = { upper: 0.25, fore: 0.88 + strum };
          pose.armR = { upper: 0.82, fore: 0.98 };
        }
        break;
      }

      case "mic_sing_stand":
        pose.bobY = 0;
        pose.headTilt = Math.sin(animT * 1.4) * 0.022;
        pose.armL = isSide ? { upper: 0.55, fore: 0.85 } : { upper: 0.30, fore: 0.85 };
        pose.armR = isSide ? { upper: 0.62, fore: 0.90 } : { upper: -0.30, fore: -0.85 };
        break;

      case "mic_sing_hand":
      case "mic_close_eyes":
        pose.bobY = 0;
        pose.headTilt = action === "mic_close_eyes" ? 0.045 : Math.sin(animT * 1.4) * 0.018;
        pose.armR = isSide ? { upper: 0.58, fore: 1.22 } : { upper: 0.62, fore: -2.32 };
        pose.armL = isSide ? { upper: -0.12, fore: 0.15 } : { upper: -0.20, fore: 0.15 };
        break;

      case "mic_raise_hand":
      case "climax_belt":
        pose.bobY = -1.0 * eArc;
        pose.headTilt = action === "climax_belt" ? -0.06 * eArc : 0.03 * eArc;
        pose.armL = isSide
          ? { upper: lerp(0.35, 2.35, eArc) + Math.sin(animT * 2.6) * 0.06, fore: 0.20 }
          : { upper: lerp(-0.35, -2.42, eArc) + Math.sin(animT * 2.6) * 0.06, fore: -0.22 };
        pose.armR = isSide ? { upper: 0.58, fore: 1.22 } : { upper: 0.62, fore: -2.32 };
        break;

      case "turn_3d_reveal":
      case "look_back":
        pose.headTilt = action === "look_back" ? -0.06 * eArc : 0;
        break;
    }
    return pose;
  }

  // -------------------------------------------------------------------------
  // 4. 乐器与道具精确绘制（严格正确持法与绑定）
  // -------------------------------------------------------------------------
  function drawElectricGuitar(ctx, rand, neckAngle, scale) {
    ctx.save();
    ctx.scale(scale || 1, scale || 1);
    ctx.rotate(neckAngle || 0);

    const neckPts = [[12, -4.8], [66, -3.8], [66, 3.8], [12, 4.8]];
    wcFill(ctx, neckPts, ["#5c4030", "#452f23"], rand, { passes: 2, wobble: 0.6, blotches: 2, alpha: 0.82 });
    wcStroke(ctx, neckPts, "#2c1e16", 1.7, rand, true, 0.4);
    // 品丝细节
    ctx.strokeStyle = "rgba(220,210,195,0.45)"; ctx.lineWidth = 0.8;
    for (let fx = 20; fx <= 58; fx += 7) { ctx.beginPath(); ctx.moveTo(fx, -3.6); ctx.lineTo(fx, 3.6); ctx.stroke(); }

    const headPts = [[65, -7], [81, -5], [80, 6], [65, 5]];
    wcFill(ctx, headPts, ["#2a313a", "#3c4654"], rand, { passes: 2, wobble: 0.5, blotches: 2, alpha: 0.88 });
    wcStroke(ctx, headPts, "#1c2026", 1.7, rand, true, 0.4);
    ctx.fillStyle = "#eef2f5";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(69 + i * 4, -8, 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(69 + i * 4, 7, 1.4, 0, Math.PI * 2); ctx.fill();
    }

    const bodyPts = [
      [-26, -13], [-16, -22], [2, -18], [12, -10], [18, -14], [16, -6],
      [16, 6], [19, 13], [11, 10], [0, 20], [-18, 22], [-28, 12], [-30, 0]
    ];
    wcFill(ctx, bodyPts, ["#4f79aa", "#6792c6", "#3b608e"], rand, { passes: 3, wobble: 1.0, blotches: 8, alpha: 0.64 });
    wcStroke(ctx, bodyPts, "#283f5e", 2.1, rand, true, 0.7);
    const guardPts = [[1, -12], [12, -8], [12, 8], [1, 13], [-4, 6], [-4, -6]];
    wcFill(ctx, guardPts, ["#f8f5ec"], rand, { passes: 2, wobble: 0.4, blotches: 1, alpha: 0.86, edgePool: false });
    ctx.fillStyle = "#d9e1e6"; ctx.fillRect(-10, -7, 6, 14); ctx.fillRect(-1, -7, 6, 14);
    ctx.fillStyle = "#6c7b8a"; ctx.fillRect(-18, -6, 4, 12);
    ctx.fillStyle = "#e8edf0";
    ctx.beginPath(); ctx.arc(-11, 13, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-4, 14, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(250, 248, 242, 0.80)"; ctx.lineWidth = 0.8;
    for (let s = -2; s <= 2; s += 2) { ctx.beginPath(); ctx.moveTo(-16, s * 1.4); ctx.lineTo(66, s * 1.1); ctx.stroke(); }
    ctx.restore();
  }

  function drawHeldProp(ctx, prop, hx, hy, rand, facing, sideDir) {
    if (!prop) return;
    ctx.save();
    ctx.translate(hx, hy);
    if (prop === "mic_hand") {
      const ang = facing === "left" ? 0.55 : (facing === "right" ? -0.55 : -0.78);
      ctx.rotate(ang);
      wcFill(ctx, [[-2.6, -14], [2.6, -14], [2.0, 10], [-2.0, 10]], ["#3c4047", "#5a6069"], rand, { passes: 2, wobble: 0.4, alpha: 0.9, edgePool: false });
      wcStroke(ctx, [[-2.6, -14], [2.6, -14], [2.0, 10], [-2.0, 10]], "#222429", 1.4, rand, true, 0.3);
      wcFill(ctx, ellipsePts(0, -18, 5.8, 6.8, 14), ["#c8ced4", "#aeb5bc", "#e2e6ea"], rand, { passes: 2, wobble: 0.4, alpha: 0.92, edgePool: false });
      wcStroke(ctx, ellipsePts(0, -18, 5.8, 6.8, 14), "#4c5259", 1.4, rand, true, 0.3);
    } else if (prop === "wine_cup") {
      wcFill(ctx, [[-6, -7], [6, -7], [5, 5], [-5, 5]], ["#faf4e6", "#e8dcc4"], rand, { passes: 2, wobble: 0.4, alpha: 0.88 });
      wcStroke(ctx, [[-6, -7], [6, -7], [5, 5], [-5, 5]], "#5e4637", 1.5, rand, true, 0.4);
      ctx.fillStyle = "#e3a650"; ctx.beginPath(); ctx.ellipse(0, -7, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
    } else if (prop === "ticket") {
      ctx.rotate(-0.18);
      wcFill(ctx, [[-12, -7], [12, -7], [12, 7], [-12, 7]], ["#fcf8ee", "#efe7d5"], rand, { passes: 2, wobble: 0.4, alpha: 0.92 });
      wcStroke(ctx, [[-12, -7], [12, -7], [12, 7], [-12, 7]], "#6b5748", 1.4, rand, true, 0.4);
      ctx.strokeStyle = "#c93d34"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-9, -1); ctx.lineTo(9, -1); ctx.stroke();
      ctx.strokeStyle = "#4b6b7d"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-9, 3); ctx.lineTo(4, 3); ctx.stroke();
    } else if (prop === "pen_notebook") {
      // 钢笔笔尖严格向下斜指纸面，物理贴纸！
      ctx.rotate(facing === "left" ? 0.52 : -0.52);
      wcStroke(ctx, [[0, 14], [0, -14]], "#3b2c24", 2.8, rand, false, 0.3);
      ctx.fillStyle = "#e8c474"; ctx.beginPath(); ctx.arc(0, 14, 1.9, 0, Math.PI * 2); ctx.fill();
    } else if (prop === "noodle_bowl") {
      wcFill(ctx, ellipsePts(0, 2, 16, 10, 16), ["#faf5e8", "#ece2cc"], rand, { passes: 2, wobble: 0.6, alpha: 0.88 });
      wcStroke(ctx, ellipsePts(0, 2, 16, 10, 16), "#544032", 1.6, rand, true, 0.4);
      wcFill(ctx, ellipsePts(0, -3, 14, 4.5, 14), ["#e8b35e"], rand, { passes: 2, wobble: 0.4, alpha: 0.88, edgePool: false });
      wcStroke(ctx, [[-14, -7], [18, -3]], "#4a301d", 2.0, rand, false, 0.4);
    } else if (prop === "guitar_case") {
      ctx.translate(4 * (sideDir || 1), 16); ctx.rotate(0.25);
      const pts = [[-36, -15], [-18, -18], [32, -9], [36, 0], [32, 9], [-18, 18], [-36, 15], [-40, 0]];
      wcFill(ctx, pts, ["#8c5b3b", "#a36e49", "#6e442a"], rand, { passes: 3, wobble: 1.0, blotches: 5, alpha: 0.68 });
      wcStroke(ctx, pts, "#422717", 2.1, rand, true, 0.7);
    } else if (prop === "wine_pot") {
      const sd = sideDir || 1;
      ctx.translate(sd * 5, 2); ctx.rotate(sd * 0.42);
      const pot = [[-6, -13], [6, -13], [10, 0], [8, 11], [-8, 11], [-10, 0]];
      wcFill(ctx, pot, ["#d9c6a8", "#bfa683"], rand, { passes: 2, wobble: 0.5, alpha: 0.92 });
      wcStroke(ctx, pot, "#5a412e", 1.5, rand, true, 0.4);
      wcStroke(ctx, [[sd * 8, -5], [sd * 15, -10]], "#5a412e", 2.2, rand, false, 0.3);
    } else if (prop === "chopsticks") {
      const sd = sideDir || 1;
      wcStroke(ctx, [[-sd * 4, 2], [sd * 18, -5]], "#5c3b20", 1.9, rand, false, 0.3);
      wcStroke(ctx, [[-sd * 4, 5], [sd * 18, 1]], "#5c3b20", 1.9, rand, false, 0.3);
    } else if (prop === "phone") {
      // 手机严格屏幕朝向角色本人（侧面呈现深色背壳+暖屏边缘反光！）
      const sd = sideDir || 1;
      ctx.rotate(-sd * 0.25);
      wcFill(ctx, [[-4, -10], [4, -10], [4, 10], [-4, 10]], ["#343c47", "#4b5563"], rand, { passes: 2, wobble: 0.3, alpha: 0.95 });
      wcStroke(ctx, [[-4, -10], [4, -10], [4, 10], [-4, 10]], "#1c2026", 1.3, rand, true, 0.25);
    } else if (prop === "cloth") {
      wcFill(ctx, [[-9, -6], [9, -8], [11, 7], [-8, 9]], ["#f5efe0", "#e6dcc6"], rand, { passes: 2, wobble: 0.6, alpha: 0.92 });
      wcStroke(ctx, [[-9, -6], [9, -8], [11, 7], [-8, 9]], "#8c7a64", 1.4, rand, true, 0.4);
    } else if (prop === "suitcase") {
      const sd = sideDir || 1;
      wcStroke(ctx, [[0, 0], [-sd * 12, 26]], "#4d5259", 2.2, rand, false, 0.3);
      wcFill(ctx, [[-sd * 26, 22], [-sd * 4, 22], [-sd * 4, 56], [-sd * 26, 56]], ["#6b8194", "#51677a"], rand, { passes: 2, wobble: 0.6, alpha: 0.9 });
      wcStroke(ctx, [[-sd * 26, 22], [-sd * 4, 22], [-sd * 4, 56], [-sd * 26, 56]], "#2e3d4a", 1.8, rand, true, 0.5);
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 5. 四位角色专属正面/侧面脸型雕塑（彻底告别通用椭圆模板！）
  // -------------------------------------------------------------------------
  function getFrontFacePts(faceType) {
    if (faceType === "xue_v_oval") {
      // 薛之谦：瘦削清隽瓜子脸，柔和颧骨收向秀气微尖下巴
      return [
        [0, -32], [20, -30], [33, -18], [35, -2], [32, 14],
        [20, 27], [8, 33], [0, 35], [-8, 33], [-20, 27],
        [-32, 14], [-35, -2], [-33, -18], [-20, -30]
      ];
    }
    if (faceType === "zhao_rounded_square") {
      // 赵英俊：宽厚温暖方圆脸，饱满双颊与踏实微方下颌
      return [
        [0, -32], [24, -30], [38, -18], [40, 0], [38, 16],
        [27, 29], [12, 33], [0, 34], [-12, 33], [-27, 29],
        [-38, 16], [-40, 0], [-38, -18], [-24, -30]
      ];
    }
    if (faceType === "boss_plump_peach") {
      // 小酒馆老板娘：丰润圆软桃形鹅蛋脸，下颊柔和饱满
      return [
        [0, -31], [22, -29], [35, -16], [39, 2], [38, 18],
        [24, 30], [0, 34], [-24, 30], [-38, 18], [-39, 2],
        [-35, -16], [-22, -29]
      ];
    }
    // traveler_heart_oval：清秀少女小鹅蛋脸，柔和圆额与秀气下巴
    return [
      [0, -31], [21, -29], [33, -16], [34, 1], [30, 15],
      [18, 27], [0, 33], [-18, 27], [-30, 15], [-34, 1],
      [-33, -16], [-21, -29]
    ];
  }

  // 柔和绘本纯侧颜：微鼓额头 -> 鼻梁凹 -> 角色专属鼻头 -> 人中 -> 上下唇微弧 -> 下巴 -> 颈部流畅衔接！
  function getSideFacePts(faceType, s) {
    if (faceType === "xue_v_oval") {
      // 薛之谦：清瘦高挺微秀气侧颜、微收下颌线
      return [
        [-s * 18, -30], [s * 8, -31], [s * 24, -22], [s * 27, -10],
        [s * 26, -3], [s * 34, 4.5], [s * 33.5, 7.5], [s * 27.5, 9.5],
        [s * 29.5, 13.5], [s * 26.5, 16.5], [s * 28, 19.5], [s * 25, 25],
        [s * 16, 31], [s * 2, 31.5], [-s * 16, 25], [-s * 28, 10], [-s * 28, -14]
      ];
    }
    if (faceType === "zhao_rounded_square") {
      // 赵英俊：饱满厚实侧颜、圆润鼻头与敦实方圆下颌
      return [
        [-s * 20, -30], [s * 8, -31], [s * 26, -21], [s * 29, -9],
        [s * 28, -2], [s * 35.5, 5], [s * 34.5, 9.5], [s * 28.5, 11],
        [s * 30.5, 15], [s * 28, 18.5], [s * 29.5, 22], [s * 26, 28],
        [s * 15, 32], [-s * 2, 32], [-s * 20, 26], [-s * 31, 10], [-s * 30, -14]
      ];
    }
    if (faceType === "boss_plump_peach") {
      // 老板娘：圆润柔美侧颜、小巧柔和鼻头与慈祥双颊
      return [
        [-s * 18, -29], [s * 7, -30], [s * 24, -20], [s * 26.5, -8],
        [s * 26, -2], [s * 32.5, 4.5], [s * 31.5, 8.5], [s * 27, 10.5],
        [s * 28.5, 14.5], [s * 26, 17.5], [s * 27, 21], [s * 23, 27],
        [s * 12, 32], [-s * 4, 31.5], [-s * 20, 24], [-s * 29, 8], [-s * 28, -14]
      ];
    }
    // traveler_heart_oval：秀气微翘小鼻梁、精致柔美下巴
    return [
      [-s * 17, -29], [s * 7, -30], [s * 23, -21], [s * 25.5, -9],
      [s * 24.5, -3], [s * 32.5, 3.5], [s * 31.5, 7], [s * 26, 9.5],
      [s * 28, 13.5], [s * 25.5, 16], [s * 26.5, 19], [s * 22, 25],
      [s * 13, 30.5], [-s * 2, 30.5], [-s * 16, 23], [-s * 27, 8], [-s * 26, -14]
    ];
  }

  // -------------------------------------------------------------------------
  // 6. 电影级微表情绘制（眼睑压合 + 卧蚕 + 多层虹膜高光 + 泪光 + 唇形细节 + 差异化五官）
  // -------------------------------------------------------------------------
  function drawBespokeEye(ctx, ex, ey, rx, ry, irisCols, eyeType, expr, gazeX, isSide, sideDir, blinkAmt) {
    ctx.save();
    ctx.translate(ex, ey);
    const drawRx = isSide ? rx * 0.64 : rx;
    const drawRy = ry;

    // 1. 下眼睑温柔卧蚕（Aegyo-sal，大幅提升绘本真实感与温柔神韵！）
    ctx.strokeStyle = "rgba(196, 120, 106, 0.42)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, drawRy * 0.42, drawRx * 0.92, 0.25, Math.PI - 0.25);
    ctx.stroke();

    // 2. 自然眨眼闭合 / 闭眼深情歌唱 / 慈祥弯笑眼
    if ((blinkAmt && blinkAmt > 0.65) || expr === "singing" || (eyeType === "boss_kind_crescent" && expr === "happy")) {
      ctx.strokeStyle = "#2b1e18";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      if ((blinkAmt && blinkAmt > 0.65) || expr === "singing") {
        // 微微向下压合的深情闭眼/自然眨眼弧线 + 双眼皮浅褶
        ctx.beginPath();
        ctx.arc(0, -drawRy * 0.15, drawRx * 0.95, 0.18, Math.PI - 0.18);
        ctx.stroke();
        ctx.strokeStyle = "rgba(145, 92, 78, 0.45)"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, -drawRy * 0.38, drawRx * 0.85, 0.25, Math.PI - 0.25); ctx.stroke();
      } else {
        // 老板娘温柔弯笑眼
        ctx.beginPath();
        ctx.arc(0, drawRy * 0.45, drawRx * 0.92, Math.PI + 0.25, Math.PI * 2 - 0.25);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 3. 眼睑开合裁剪（根据表情真实压合上/下眼睑！）
    const topClip = expr === "sad" ? -drawRy * 0.65 : (expr === "determined" ? -drawRy * 0.62 : (expr === "surprised" ? -drawRy * 1.15 : -drawRy * 0.92));
    const botClip = expr === "happy" ? drawRy * 0.68 : (expr === "teary_smile" ? drawRy * 0.72 : drawRy * 1.05);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, (topClip + botClip) * 0.5, drawRx * 1.08, Math.max(2, (botClip - topClip) * 0.55), 0, 0, Math.PI * 2);
    ctx.clip();

    // 柔和眼白（带暖象牙色，避免惨白假感）
    ctx.fillStyle = "#fdf9f2";
    ctx.beginPath(); ctx.ellipse(0, 0, drawRx * 1.02, drawRy * 0.96, 0, 0, Math.PI * 2); ctx.fill();

    // 多层水彩虹膜（上深下透暖琥珀光感）
    const gx = isSide ? sideDir * drawRx * 0.22 : gazeX * 0.35;
    const ig = ctx.createRadialGradient(gx, drawRy * 0.32, drawRx * 0.08, gx, 0, drawRy * 0.92);
    ig.addColorStop(0, irisCols[0]);
    ig.addColorStop(0.55, irisCols[1]);
    ig.addColorStop(1, irisCols[2]);
    ctx.fillStyle = ig;
    ctx.beginPath(); ctx.ellipse(gx, 0.4, drawRx * 0.84, drawRy * 0.88, 0, 0, Math.PI * 2); ctx.fill();

    // 深色上虹膜倒影 + 瞳孔
    ctx.fillStyle = "rgba(38, 26, 20, 0.36)";
    ctx.beginPath(); ctx.ellipse(gx, -drawRy * 0.35, drawRx * 0.85, drawRy * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(36, 24, 18, 0.82)";
    ctx.beginPath(); ctx.ellipse(gx * 1.15, -0.3, drawRx * 0.36, drawRy * 0.38, 0, 0, Math.PI * 2); ctx.fill();

    // 电影级双层眼眸高光（主水光 + 右下反光微点）
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.ellipse(-drawRx * 0.32 + gx * 0.3, -drawRy * 0.30, drawRx * 0.28, drawRy * 0.25, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(drawRx * 0.28 + gx * 0.3, drawRy * 0.26, drawRx * 0.14, 0, Math.PI * 2); ctx.fill();

    // 难过 / 含泪微笑：下眼眶晶莹水膜泪光！
    if (expr === "sad" || expr === "teary_smile") {
      ctx.fillStyle = "rgba(232, 246, 255, 0.88)";
      ctx.beginPath(); ctx.ellipse(0, drawRy * 0.56, drawRx * 0.72, drawRy * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 4. 差异化上眼睫毛弧线 & 双眼皮细褶（四位角色眼型各不相同！）
    ctx.strokeStyle = "#261b15";
    ctx.lineCap = "round";
    if (eyeType === "xue_gentle_almond") {
      // 薛之谦：微垂温柔长眼 + 精致细双眼皮
      ctx.lineWidth = 2.7;
      ctx.beginPath();
      ctx.moveTo(-drawRx * 1.08, -drawRy * 0.12);
      ctx.quadraticCurveTo(0, topClip - 1.8, drawRx * 1.12, -drawRy * 0.02);
      ctx.stroke();
      ctx.strokeStyle = "rgba(155, 96, 82, 0.52)"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-drawRx * 0.85, topClip - 2.4); ctx.quadraticCurveTo(0, topClip - 4.8, drawRx * 0.85, topClip - 2.0); ctx.stroke();
    } else if (eyeType === "zhao_warm_round") {
      // 赵英俊：爽朗饱满圆润大眼，厚实上睑线
      ctx.lineWidth = 3.1;
      ctx.beginPath();
      ctx.moveTo(-drawRx * 1.05, 0);
      ctx.quadraticCurveTo(0, topClip - 2.4, drawRx * 1.05, 0);
      ctx.stroke();
    } else if (eyeType === "traveler_bright_upturned") {
      // 异乡女旅人：清亮微翘杏眼 + 俏皮细卷睫毛
      ctx.lineWidth = 2.6;
      const tailDir = isSide ? sideDir : 1;
      ctx.beginPath();
      ctx.moveTo(-drawRx * 1.05, 0);
      ctx.quadraticCurveTo(0, topClip - 2.0, drawRx * 1.18, -drawRy * 0.25);
      ctx.stroke();
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(drawRx * 0.95 * tailDir, -drawRy * 0.15); ctx.lineTo(drawRx * 1.32 * tailDir, -drawRy * 0.45); ctx.stroke();
    } else {
      // 老板娘：慈祥微弯温润眼
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-drawRx * 1.05, 0.5);
      ctx.quadraticCurveTo(0, topClip - 1.5, drawRx * 1.05, 0.5);
      ctx.stroke();
    }

    // 开心/含泪微笑时温柔下眼睑弧线（笑肌顶起感）
    if (expr === "happy" || expr === "teary_smile") {
      ctx.strokeStyle = "rgba(176, 102, 90, 0.65)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-drawRx * 0.78, botClip + 0.5); ctx.quadraticCurveTo(0, botClip - 1.6, drawRx * 0.78, botClip + 0.5); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBespokeGlasses(ctx, outfit, eLx, eRx, eyeY, isSide, sideDir) {
    if (!outfit.glasses) return;
    ctx.save();
    if (outfit.glasses === "rimless_silver") {
      // 2025 春晚真实同款：极细金属银/浅棕无框微反光眼镜！
      if (isSide) {
        const ex = sideDir * 15;
        ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
        ctx.beginPath(); ctx.ellipse(ex + sideDir * 1.5, eyeY + 1, 8.5, 10.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(92, 82, 76, 0.78)"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(ex + sideDir * 1.5, eyeY + 1, 8.5, 10.5, 0, 0, Math.PI * 2); ctx.stroke();
        // 金属细镜腿自然延伸至耳廓上方
        ctx.strokeStyle = "#7a6f68"; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(ex - sideDir * 7, eyeY); ctx.lineTo(-sideDir * 7, eyeY + 1.5); ctx.stroke();
      } else {
        for (const gx of [eLx, eRx]) {
          // 轻微透明镜片光泽 + 极细腻斜向高光
          ctx.fillStyle = "rgba(255, 253, 248, 0.16)";
          ctx.beginPath(); ctx.roundRect(gx - 12.2, eyeY - 9.2, 24.4, 19.6, 8); ctx.fill();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.52)"; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(gx - 7, eyeY - 5); ctx.lineTo(gx - 2, eyeY + 2); ctx.stroke();
          // 下缘略深、上缘极细银丝框（兼顾真人无框精致度与参考图识别度）
          ctx.strokeStyle = "rgba(82, 68, 62, 0.78)"; ctx.lineWidth = 1.55;
          ctx.beginPath(); ctx.roundRect(gx - 12.2, eyeY - 9.2, 24.4, 19.6, 8); ctx.stroke();
          ctx.strokeStyle = "#3e2e28"; ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.arc(gx, eyeY + 1.5, 11.8, 0.18, Math.PI - 0.18); ctx.stroke();
        }
        // 精致银色鼻托桥
        ctx.strokeStyle = "#6e625b"; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(eLx + 12, eyeY - 0.5); ctx.quadraticCurveTo((eLx + eRx) * 0.5, eyeY - 2.5, eRx - 12, eyeY - 0.5); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBespokeExpression(ctx, profile, outfit, expr, faceShiftX, visFactor, isSide, sideDir, rand, faceAnim) {
    if (!isSide && visFactor <= 0.08) return;
    faceAnim = faceAnim || {};
    const blinkAmt = faceAnim.blink || 0;
    const mouthScale = faceAnim.mouthScale != null ? faceAnim.mouthScale : 1.0;
    const rig = profile.rig;
    ctx.save();
    // 侧面五官保持 100% 清晰实色（仅在转向背影过渡时淡出！）
    ctx.globalAlpha = isSide ? 1.0 : Math.min(1, visFactor * 1.5);

    const eyeY = rig.eyeY;

    // 侧颜精细五官（透视椭圆眼 + 眉毛 + 腮红 + 柔和侧唇 + 专属微胡茬/笑纹）
    if (isSide) {
      const s = sideDir;
      const ex = s * 14.5;
      softHalo(ctx, s * 13, eyeY + 12, 10, 6.5, profile.blush);

      drawBespokeEye(ctx, ex, eyeY, rig.eyeRx, rig.eyeRy, profile.eyeIris, rig.eyeType, expr, s * 2.2, true, s, blinkAmt);

      // 侧颜眉毛（随表情压低/扬起）
      ctx.strokeStyle = profile.hairLine; ctx.lineWidth = rig.browThick; ctx.lineCap = "round";
      const bTilt = expr === "sad" ? -2.2 : (expr === "determined" ? 2.2 : (expr === "surprised" ? -2.8 : 0));
      ctx.beginPath();
      ctx.moveTo(ex - s * 5.5, eyeY - 11.5 + bTilt);
      ctx.quadraticCurveTo(ex + s * 1, eyeY - 14.5, ex + s * 6.5, eyeY - 11.5 - bTilt * 0.6);
      ctx.stroke();

      drawBespokeGlasses(ctx, outfit, ex, ex, eyeY, true, s);

      // 赵英俊专属侧颜细微胡茬点与温暖笑纹
      if (rig.stubble) {
        ctx.fillStyle = "rgba(84, 72, 66, 0.24)";
        for (let i = 0; i < 9; i++) {
          ctx.beginPath(); ctx.arc(s * (18 + rand() * 9), eyeY + 18 + rand() * 8, 0.9, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (rig.laughLines) {
        ctx.strokeStyle = "rgba(182, 112, 98, 0.42)"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(ex - s * 6, eyeY + 1); ctx.lineTo(ex - s * 10, eyeY + 2.5); ctx.stroke();
      }

      // 侧颜自然唇形（贴合侧颜轮廓线唇部位置）
      const mx = s * 25.5, my = eyeY + 15.5;
      ctx.strokeStyle = "#b55a50"; ctx.lineWidth = 2.0; ctx.fillStyle = "#e68b7f"; ctx.lineCap = "round";
      if (expr === "singing" || expr === "happy") {
        ctx.beginPath(); ctx.ellipse(mx - s * 2.5, my + 0.5, 4.8, 3.6 * mouthScale, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (expr === "sad") {
        ctx.beginPath(); ctx.moveTo(mx - s * 5.5, my + 2); ctx.quadraticCurveTo(mx - s * 2, my - 1.2, mx + s * 1, my + 1.5); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(mx - s * 6, my); ctx.quadraticCurveTo(mx - s * 2, my + 2.2, mx + s * 1, my - 0.5); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 正面 / 3/4 转向五官
    const spread = rig.eyeSpread * (0.72 + 0.28 * visFactor);
    const eLx = faceShiftX - spread;
    const eRx = faceShiftX + spread;
    const gazeX = faceShiftX * 0.08;

    // 细腻腮红晕染（害羞加重+斜笔触）
    ctx.save();
    ctx.globalAlpha = expr === "shy" ? 1.45 : 1.0;
    softHalo(ctx, eLx - 4.5, eyeY + 12.5, 13.5, 7.5, profile.blush);
    softHalo(ctx, eRx + 4.5, eyeY + 12.5, 13.5, 7.5, profile.blush);
    if (expr === "shy") {
      ctx.strokeStyle = "rgba(216, 102, 96, 0.55)"; ctx.lineWidth = 1.3;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(eLx - 6 + i * 3.8, eyeY + 10.5); ctx.lineTo(eLx - 8 + i * 3.8, eyeY + 15.5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(eRx + 6 + i * 3.8, eyeY + 10.5); ctx.lineTo(eRx + 8 + i * 3.8, eyeY + 15.5); ctx.stroke();
      }
    }
    ctx.restore();

    drawBespokeEye(ctx, eLx, eyeY, rig.eyeRx, rig.eyeRy, profile.eyeIris, rig.eyeType, expr, gazeX, false, 1, blinkAmt);
    drawBespokeEye(ctx, eRx, eyeY, rig.eyeRx, rig.eyeRy, profile.eyeIris, rig.eyeType, expr, gazeX, false, 1, blinkAmt);

    // 老板娘/赵英俊专属温和眼角笑纹
    if (rig.laughLines && (expr === "happy" || expr === "calm" || expr === "teary_smile")) {
      ctx.strokeStyle = "rgba(182, 114, 98, 0.44)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(eLx - 9.5, eyeY + 1); ctx.lineTo(eLx - 12.5, eyeY + 2.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eRx + 9.5, eyeY + 1); ctx.lineTo(eRx + 12.5, eyeY + 2.5); ctx.stroke();
    }

    drawBespokeGlasses(ctx, outfit, eLx, eRx, eyeY, false, 1);

    // 角色差异化眉毛 + 眉心情绪皱褶
    ctx.strokeStyle = profile.hairLine; ctx.lineWidth = rig.browThick; ctx.lineCap = "round";
    const bw = rig.browStyle === "zhao_thick_sword" ? 7.8 : 6.4;
    if (expr === "sad" || expr === "teary_smile") {
      ctx.beginPath(); ctx.moveTo(eLx - bw, eyeY - 10.5); ctx.quadraticCurveTo(eLx, eyeY - 13, eLx + bw * 0.85, eyeY - 15.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eRx - bw * 0.85, eyeY - 15.2); ctx.quadraticCurveTo(eRx, eyeY - 13, eRx + bw, eyeY - 10.5); ctx.stroke();
      // 眉间微蹙情感褶
      ctx.strokeStyle = "rgba(176, 108, 96, 0.52)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(faceShiftX - 2.5, eyeY - 14); ctx.lineTo(faceShiftX - 1.5, eyeY - 10.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(faceShiftX + 2.5, eyeY - 14); ctx.lineTo(faceShiftX + 1.5, eyeY - 10.5); ctx.stroke();
    } else if (expr === "determined") {
      ctx.beginPath(); ctx.moveTo(eLx - bw, eyeY - 14.2); ctx.lineTo(eLx + bw * 0.85, eyeY - 10.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eRx - bw * 0.85, eyeY - 10.8); ctx.lineTo(eRx + bw, eyeY - 14.2); ctx.stroke();
    } else if (expr === "singing") {
      // 深情演唱时微蹙柔眉
      ctx.beginPath(); ctx.moveTo(eLx - bw, eyeY - 11.2); ctx.quadraticCurveTo(eLx, eyeY - 13.8, eLx + bw * 0.8, eyeY - 14.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eRx - bw * 0.8, eyeY - 14.6); ctx.quadraticCurveTo(eRx, eyeY - 13.8, eRx + bw, eyeY - 11.2); ctx.stroke();
    } else if (expr === "surprised") {
      ctx.beginPath(); ctx.moveTo(eLx - bw, eyeY - 14.5); ctx.quadraticCurveTo(eLx, eyeY - 18.5, eLx + bw, eyeY - 14.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eRx - bw, eyeY - 14.5); ctx.quadraticCurveTo(eRx, eyeY - 18.5, eRx + bw, eyeY - 14.5); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(eLx - bw, eyeY - 12.8); ctx.quadraticCurveTo(eLx, eyeY - 15.6, eLx + bw, eyeY - 12.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eRx - bw, eyeY - 12.6); ctx.quadraticCurveTo(eRx, eyeY - 15.6, eRx + bw, eyeY - 12.8); ctx.stroke();
    }

    // 精致立体小鼻影 + 鼻尖柔光（告别单调圆点！）
    ctx.strokeStyle = "rgba(186, 114, 98, 0.55)"; ctx.lineWidth = 1.4; ctx.lineCap = "round";
    if (rig.noseStyle === "xue_refined") {
      ctx.beginPath(); ctx.moveTo(faceShiftX - 1.0, eyeY + 3.5); ctx.quadraticCurveTo(faceShiftX + 1.2, eyeY + 7.5, faceShiftX - 0.5, eyeY + 9.5); ctx.stroke();
      softHalo(ctx, faceShiftX, eyeY + 9.2, 3.2, 2.0, "rgba(232, 138, 128, 0.42)");
    } else if (rig.noseStyle === "zhao_warm_round") {
      ctx.beginPath(); ctx.arc(faceShiftX, eyeY + 8.5, 3.4, 0.2, Math.PI - 0.2); ctx.stroke();
      softHalo(ctx, faceShiftX, eyeY + 8.5, 4.0, 2.6, "rgba(226, 132, 118, 0.44)");
    } else {
      ctx.beginPath(); ctx.arc(faceShiftX, eyeY + 8.8, 2.4, 0.25, Math.PI - 0.25); ctx.stroke();
      softHalo(ctx, faceShiftX, eyeY + 8.6, 3.0, 2.0, "rgba(234, 142, 134, 0.40)");
    }

    // 赵英俊专属极细腻微青胡茬（下巴与嘴角周围轻柔水彩微点，瞬间区分真人气质！）
    if (rig.stubble) {
      ctx.fillStyle = "rgba(86, 74, 68, 0.22)";
      for (let i = 0; i < 16; i++) {
        const ang = (i / 15) * Math.PI;
        const sx = faceShiftX + Math.cos(ang) * (12 + rand() * 6);
        const sy = eyeY + 21 + Math.sin(ang) * (7 + rand() * 3);
        ctx.beginPath(); ctx.arc(sx, sy, 0.9, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 细腻立体唇形（上唇弧 + 口腔渐变/微露白齿 + 下唇淡影）
    const my = eyeY + 18.8;
    ctx.strokeStyle = "#b3584e"; ctx.lineWidth = 2.0; ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (expr === "singing") {
      // 深情演唱张口：暖暗口腔 + 上排微露洁齿 + 柔润唇缘（随歌声自然开合！）
      const mh = Math.max(2.6, 5.8 * mouthScale);
      const mg = ctx.createLinearGradient(faceShiftX, my - 4, faceShiftX, my + 7);
      mg.addColorStop(0, "#a84842"); mg.addColorStop(1, "#e5897e");
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.ellipse(faceShiftX, my + 1.5, 7.6, mh, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fffaf2";
      ctx.beginPath(); ctx.ellipse(faceShiftX, my - mh * 0.30, 5.0, Math.min(1.8, mh * 0.35), 0, 0, Math.PI); ctx.fill();
    } else if (expr === "happy") {
      // 灿烂温暖笑容（D型微张笑口+洁白齿线）
      ctx.fillStyle = "#e38478";
      ctx.beginPath();
      ctx.moveTo(faceShiftX - 8.2, my - 1.2);
      ctx.quadraticCurveTo(faceShiftX, my + 0.6, faceShiftX + 8.2, my - 1.2);
      ctx.quadraticCurveTo(faceShiftX, my + 8.8, faceShiftX - 8.2, my - 1.2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fffcf6";
      ctx.beginPath(); ctx.moveTo(faceShiftX - 6.2, my - 0.6); ctx.quadraticCurveTo(faceShiftX, my + 0.8, faceShiftX + 6.2, my - 0.6); ctx.lineTo(faceShiftX + 5.2, my + 1.6); ctx.lineTo(faceShiftX - 5.2, my + 1.6); ctx.closePath(); ctx.fill();
    } else if (expr === "sad") {
      ctx.beginPath(); ctx.moveTo(faceShiftX - 6.2, my + 3.2); ctx.quadraticCurveTo(faceShiftX, my - 2.4, faceShiftX + 6.2, my + 3.2); ctx.stroke();
    } else if (expr === "shy") {
      ctx.beginPath();
      ctx.moveTo(faceShiftX - 5.5, my + 0.8);
      ctx.quadraticCurveTo(faceShiftX - 2.5, my + 3.2, faceShiftX, my + 0.8);
      ctx.quadraticCurveTo(faceShiftX + 2.5, my + 3.2, faceShiftX + 5.5, my + 0.8);
      ctx.stroke();
    } else if (expr === "surprised") {
      ctx.fillStyle = "#df8277";
      ctx.beginPath(); ctx.ellipse(faceShiftX, my + 1.5, 4.4, 5.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (expr === "teary_smile") {
      ctx.beginPath(); ctx.moveTo(faceShiftX - 7.0, my - 0.2); ctx.quadraticCurveTo(faceShiftX, my + 4.8, faceShiftX + 7.0, my - 0.2); ctx.stroke();
    } else if (expr === "determined") {
      ctx.beginPath(); ctx.moveTo(faceShiftX - 6.2, my + 1.0); ctx.quadraticCurveTo(faceShiftX, my + 0.2, faceShiftX + 6.2, my + 1.0); ctx.stroke();
    } else {
      // calm：温柔淡笑 + 下唇微光影
      ctx.beginPath(); ctx.moveTo(faceShiftX - 6.0, my + 0.2); ctx.quadraticCurveTo(faceShiftX, my + 3.4, faceShiftX + 6.0, my + 0.2); ctx.stroke();
    }
    // 微妙下唇立体浅影
    ctx.strokeStyle = "rgba(182, 114, 100, 0.32)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(faceShiftX - 3.5, my + 5.2); ctx.quadraticCurveTo(faceShiftX, my + 6.6, faceShiftX + 3.5, my + 5.2); ctx.stroke();

    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 7. 四套精雕立体发型（正/侧/背全视角无穿模、发缕层次分明！）
  // -------------------------------------------------------------------------
  function drawHairBack(ctx, profile, isSide, sideDir, isBack, rand) {
    if (profile.hairStyle === "traveler_wavy_beret") {
      if (isSide) {
        // 侧面齐肩波浪卷发：严格沿脑后向后颈与背肩垂落，绝不遮脸或穿到胸前！
        const s = sideDir;
        const pts = [
          [-s * 4, -34], [-s * 28, -26], [-s * 39, -2], [-s * 43, 24],
          [-s * 36, 40], [-s * 20, 42], [-s * 10, 30], [-s * 8, 12]
        ];
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 3, wobble: 1.4, blotches: 7, alpha: 0.62 });
        wcStroke(ctx, pts, profile.hairLine, 2.0, rand, true, 0.9);
        // 柔和发尾微卷波浪线
        wcStroke(ctx, [[-s * 28, -4], [-s * 33, 18], [-s * 26, 36]], "rgba(56,33,22,0.45)", 1.5, rand, false, 0.6);
      } else if (!isBack) {
        const pts = [[-40, -10], [-46, 22], [-34, 38], [34, 38], [46, 22], [40, -10]];
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 3, wobble: 1.5, blotches: 7, alpha: 0.58 });
        wcStroke(ctx, pts, profile.hairLine, 2.0, rand, true, 0.9);
      }
    } else if (profile.hairStyle === "boss_chignon_bun") {
      const bx = isSide ? -sideDir * 35 : 0;
      const by = isSide ? -14 : -43;
      wcStroke(ctx, [[bx - 16, by - 11], [bx + 18, by + 9]], "#9e683b", 3.4, rand, false, 0.4);
      ctx.fillStyle = "#d95b48"; ctx.beginPath(); ctx.arc(bx + 18, by + 9, 3.6, 0, Math.PI * 2); ctx.fill();
      const bun = ellipsePts(bx, by, 16.5, 14.5, 16);
      wcFill(ctx, bun, profile.hairCols, rand, { passes: 3, wobble: 1.2, blotches: 5, alpha: 0.66 });
      wcStroke(ctx, bun, profile.hairLine, 2.0, rand, true, 0.7);
    } else if (profile.hairStyle === "zhao_sculpted_afro" && !isBack) {
      // 赵英俊：三层立体蓬松大卷爆炸头（底层深暗体积 + 中层卷发云簇 + 顶部高光柔卷！）
      const cx = isSide ? -sideDir * 11 : 0;
      const cy = -24;
      const pts = [];
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        const lobe = 1 + 0.095 * Math.abs(Math.sin(a * 6.5));
        pts.push([cx + Math.cos(a) * 65 * lobe, cy + Math.sin(a) * 56 * lobe]);
      }
      wcFill(ctx, pts, profile.hairCols, rand, { passes: 4, wobble: 1.9, blotches: 18, alpha: 0.56 });
      // 内部立体发团暗部与高光分簇
      ctx.save(); traceSmooth(ctx, pts, true); ctx.clip();
      for (const [ox, oy, r, col] of [
        [-28, -22, 22, "rgba(18,20,24,0.34)"], [26, -24, 24, "rgba(18,20,24,0.30)"],
        [0, -34, 26, "rgba(130,138,148,0.22)"], [-36, 4, 18, "rgba(120,128,136,0.18)"],
        [34, 2, 19, "rgba(120,128,136,0.18)"]
      ]) {
        softHalo(ctx, cx + ox, cy + oy, r, r * 0.85, col);
      }
      // 细腻手绘小卷纹弧线
      ctx.strokeStyle = "rgba(15, 17, 20, 0.42)"; ctx.lineWidth = 1.6;
      for (const [qx, qy, qr] of [[-26, -34, 9], [14, -42, 10], [34, -22, 9], [-38, -8, 8], [-4, -18, 10]]) {
        ctx.beginPath(); ctx.arc(cx + qx, cy + qy, qr, 0.3, Math.PI * 1.45); ctx.stroke();
      }
      ctx.restore();
      wcStroke(ctx, pts, profile.hairLine, 2.4, rand, true, 1.1);
    }
  }

  function drawHairFront(ctx, profile, isSide, sideDir, isBack, faceShiftX, rand) {
    if (profile.hairStyle === "zhao_sculpted_afro") {
      if (isBack) {
        const pts = [];
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * Math.PI * 2;
          const lobe = 1 + 0.095 * Math.abs(Math.sin(a * 6.5));
          pts.push([Math.cos(a) * 66 * lobe, -20 + Math.sin(a) * 58 * lobe]);
        }
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 4, wobble: 1.9, blotches: 20, alpha: 0.58 });
        ctx.save(); traceSmooth(ctx, pts, true); ctx.clip();
        softHalo(ctx, 0, -44, 34, 20, "rgba(148,156,164,0.22)");
        ctx.strokeStyle = "rgba(15,17,20,0.45)"; ctx.lineWidth = 1.6;
        for (const [qx, qy, qr] of [[-24, -36, 10], [18, -38, 11], [-32, -8, 9], [28, -4, 10], [0, -14, 11], [-12, 12, 9]]) {
          ctx.beginPath(); ctx.arc(qx, qy, qr, 0.2, Math.PI * 1.4); ctx.stroke();
        }
        ctx.restore();
        wcStroke(ctx, pts, profile.hairLine, 2.4, rand, true, 1.1);
      } else if (isSide) {
        for (const [ox, oy, r] of [[sideDir * 6, -32, 13], [sideDir * 19, -23, 11.5], [-sideDir * 6, -21, 14]]) {
          const bp = ellipsePts(ox, oy, r, r * 0.84, 14);
          wcFill(ctx, bp, profile.hairCols, rand, { passes: 3, wobble: 1.1, blotches: 3, alpha: 0.78, edgePool: false });
        }
        wcStroke(ctx, [[-sideDir * 12, -16], [sideDir * 4, -22], [sideDir * 18, -14], [sideDir * 28, -20]], profile.hairLine, 1.8, rand, false, 0.5);
      } else {
        for (const [bx, by, br] of [[faceShiftX - 24, -26, 13.5], [faceShiftX - 8, -32, 15], [faceShiftX + 10, -31, 15], [faceShiftX + 26, -24, 12.5]]) {
          const bp = ellipsePts(bx, by, br, br * 0.82, 14);
          wcFill(ctx, bp, profile.hairCols, rand, { passes: 3, wobble: 1.1, blotches: 3, alpha: 0.78, edgePool: false });
        }
        wcStroke(ctx, [[faceShiftX - 34, -21], [faceShiftX - 20, -16], [faceShiftX - 8, -20], [faceShiftX + 10, -19], [faceShiftX + 24, -15], [faceShiftX + 35, -20]], profile.hairLine, 1.8, rand, false, 0.5);
      }
      return;
    }

    if (profile.hairStyle === "xue_layered_part") {
      if (isBack) {
        const pts = [
          [-42, 18], [-48, -6], [-43, -34], [-22, -51], [2, -57], [9, -51],
          [32, -46], [46, -24], [50, 4], [42, 22], [22, 29], [0, 31], [-22, 28]
        ];
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 4, wobble: 1.6, blotches: 14, alpha: 0.58 });
        softHalo(ctx, -14, -18, 18, 12, "rgba(198,204,196,0.26)");
        softHalo(ctx, 18, -12, 16, 11, "rgba(198,204,196,0.22)");
        wcStroke(ctx, pts, profile.hairLine, 2.3, rand, true, 1.0);
      } else if (isSide) {
        // 薛之谦精修侧颜蓬松碎发：饱满后脑勺发束 + 轻盈微弯碎发刘海垂于额角上方 + 自然鬓角
        const s = sideDir;
        const pts = [
          [-s * 14, 24], [-s * 34, 18], [-s * 43, -4], [-s * 38, -34], [-s * 16, -50],
          [s * 2, -55], [s * 8, -48], [s * 26, -40], [s * 34, -22], [s * 28, -12],
          [s * 20, -18], [s * 11, -13], [s * 2, -22], [-s * 3, -6], [-s * 2, 7], [-s * 8, 6], [-s * 11, 14]
        ];
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 4, wobble: 1.4, blotches: 11, alpha: 0.58 });
        softHalo(ctx, -s * 12, -26, 17, 10, "rgba(202,208,200,0.24)");
        wcStroke(ctx, pts, profile.hairLine, 2.2, rand, true, 0.9);
        // 发丝线条刻画
        wcStroke(ctx, [[-s * 8, -44], [s * 12, -34], [s * 24, -18]], "rgba(22,25,28,0.5)", 1.3, rand, false, 0.5);
      } else {
        // 薛之谦精修正面：蓬松分层中分碎发（清晰发缝 + 左右飘逸微卷碎发丝 + 柔和鬓角收脸！）
        const sx = faceShiftX * 0.55;
        const pts = [
          [-43, 14], [-49, -6], [-46, -28], [-32, -46], [-6 + sx * 0.3, -52],
          [3 + sx * 0.3, -60], [10 + sx * 0.3, -51], [34, -46], [48, -26], [51, -2], [44, 16],
          [36, 4], [32, -10], [22 + sx * 0.6, -6], [12 + sx, -14], [sx, -29],
          [-12 + sx, -14], [-22 + sx * 0.6, -6], [-32, -10], [-36, 4]
        ];
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 4, wobble: 1.5, blotches: 13, alpha: 0.56 });
        softHalo(ctx, -16, -28, 18, 11, "rgba(202,208,200,0.26)");
        softHalo(ctx, 19, -26, 18, 11, "rgba(202,208,200,0.24)");
        wcStroke(ctx, pts, profile.hairLine, 2.2, rand, true, 0.9);
        // 细腻分层刘海碎发纹理（告别一体硬头盔感！）
        wcStroke(ctx, [[sx, -46], [sx - 10, -28], [sx - 18, -10]], "rgba(20,22,24,0.52)", 1.35, rand, false, 0.5);
        wcStroke(ctx, [[sx, -46], [sx + 10, -28], [sx + 18, -10]], "rgba(20,22,24,0.52)", 1.35, rand, false, 0.5);
      }
      return;
    }

    if (profile.hairStyle === "boss_chignon_bun") {
      if (isBack) {
        const pts = ellipsePts(0, -10, 42, 40, 22);
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 4, wobble: 1.3, blotches: 10, alpha: 0.64 });
        wcStroke(ctx, pts, profile.hairLine, 2.2, rand, true, 0.8);
        wcStroke(ctx, [[-24, -28], [26, -8]], "#9e683b", 3.6, rand, false, 0.4);
        ctx.fillStyle = "#d95b48"; ctx.beginPath(); ctx.arc(26, -8, 4, 0, Math.PI * 2); ctx.fill();
        const bun = ellipsePts(0, -18, 17, 15, 16);
        wcFill(ctx, bun, profile.hairCols, rand, { passes: 3, wobble: 1.2, blotches: 5, alpha: 0.7 });
        wcStroke(ctx, bun, profile.hairLine, 2.1, rand, true, 0.7);
      } else if (isSide) {
        const s = sideDir;
        const pts = [
          [-s * 14, 18], [-s * 33, 8], [-s * 36, -22], [-s * 14, -43], [s * 12, -41],
          [s * 27, -22], [s * 17, -14], [s * 3, -22], [-s * 7, -8], [-s * 11, 8]
        ];
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 3, wobble: 1.2, blotches: 7, alpha: 0.65 });
        wcStroke(ctx, pts, profile.hairLine, 2.1, rand, true, 0.7);
      } else {
        const sx = faceShiftX * 0.45;
        const pts = [
          [-40, 8], [-43, -18], [-27, -42], [0, -46], [27, -42], [43, -18], [40, 8],
          [32, -8], [16 + sx, -20], [sx, -26], [-18 + sx, -18], [-32, -8]
        ];
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 3, wobble: 1.3, blotches: 8, alpha: 0.64 });
        wcStroke(ctx, pts, profile.hairLine, 2.1, rand, true, 0.7);
      }
      return;
    }

    if (profile.hairStyle === "traveler_wavy_beret") {
      if (isBack) {
        const pts = [[-42, -24], [-47, 26], [-32, 42], [32, 42], [47, 26], [42, -24], [24, -44], [-24, -44]];
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 4, wobble: 1.6, blotches: 12, alpha: 0.62 });
        wcStroke(ctx, pts, profile.hairLine, 2.2, rand, true, 0.9);
      } else if (isSide) {
        const s = sideDir;
        const bangs = [[-s * 10, -37], [s * 15, -40], [s * 29, -22], [s * 20, -14], [s * 7, -21], [-s * 7, -14]];
        wcFill(ctx, bangs, profile.hairCols, rand, { passes: 3, wobble: 1.2, blotches: 5, alpha: 0.68 });
        wcStroke(ctx, bangs, profile.hairLine, 1.9, rand, true, 0.7);
      } else {
        const sx = faceShiftX * 0.45;
        const pts = [
          [-38, 6], [-41, -22], [-24, -42], [0, -45], [24, -42], [41, -22], [38, 6],
          [30, -10], [16 + sx, -14], [3 + sx, -22], [-12 + sx, -13], [-28, -10]
        ];
        wcFill(ctx, pts, profile.hairCols, rand, { passes: 3, wobble: 1.3, blotches: 7, alpha: 0.65 });
        wcStroke(ctx, pts, profile.hairLine, 2.0, rand, true, 0.7);
      }
      // 斜扣芥末黄针织贝雷帽
      const bx = isSide ? -sideDir * 5 : -5;
      const beretPts = [[bx - 40, -30], [bx - 28, -54], [bx + 5, -58], [bx + 37, -46], [bx + 40, -30], [bx + 10, -33], [bx - 24, -27]];
      wcFill(ctx, beretPts, profile.beretCols, rand, { passes: 3, wobble: 1.3, blotches: 7, alpha: 0.68 });
      wcStroke(ctx, beretPts, profile.beretLine, 2.1, rand, true, 0.7);
      wcStroke(ctx, [[bx + 2, -57], [bx + 5, -64]], profile.beretLine, 2.4, rand, false, 0.3);
    }
  }

  // -------------------------------------------------------------------------
  // 8. 统一绘制主入口（按角色独立骨骼 rig 与立体服装剪裁渲染！）
  // -------------------------------------------------------------------------
  function drawCharacter(ctx, opts) {
    opts = opts || {};
    const id = PROFILES[opts.id] ? opts.id : "xue";
    const profile = PROFILES[id];
    const rig = profile.rig;
    const outfitKey = (opts.outfit && profile.outfits[opts.outfit]) ? opts.outfit : "stage";
    const outfit = profile.outfits[outfitKey];
    const x = opts.x || 0, y = opts.y || 0;
    const scale = opts.scale != null ? opts.scale : 1.0;
    const expr = opts.expression || "calm";
    const action = opts.action || "idle";
    const phase = opts.phase || 0;
    const prop = opts.prop || null;
    const lighting = opts.lighting || "neutral_sheet";
    const rand = makeRng(opts.seed || (id.charCodeAt(0) * 997 + Math.round(x * 7 + y * 13)));

    // 4向朝向 & 3D 连续转身角度解析
    let angleDeg;
    if (typeof opts.turnAngle === "number") {
      angleDeg = ((opts.turnAngle % 360) + 360) % 360;
    } else {
      const f = opts.facing || "front";
      angleDeg = f === "back" ? 0 : (f === "right" ? 90 : (f === "left" ? 270 : 180));
    }
    const rad = (angleDeg * Math.PI) / 180;
    const frontness = -Math.cos(rad);
    const rightness = Math.sin(rad);
    const isBack = frontness < -0.35;
    const isSide = Math.abs(frontness) <= 0.35;
    const sideDir = rightness >= 0 ? 1 : -1;
    const faceShiftX = rightness * 15;
    const visFactor = Math.max(0, (frontness + 0.35) / 1.35);

    const animTime = opts.animTime || 0;
    const pose = evalPose(action, phase, isSide, expr, {
      arc: opts.arc,
      animTime: animTime,
      breathOffset: (opts.seed || 0) * 0.37
    });

    // 自然眨眼周期（每 ~3.8-4.9 秒随机错开，闭眼时长 0.15s）与深情演唱口型微动
    let blinkAmt = 0;
    if (animTime > 0 && opts.noBlink !== true) {
      const period = 3.8 + ((opts.seed || 17) % 11) * 0.11;
      const bLocal = (animTime + ((opts.seed || 17) % 7) * 0.52) % period;
      if (bLocal > period - 0.15) {
        blinkAmt = Math.sin(((bLocal - (period - 0.15)) / 0.15) * Math.PI);
      }
    }
    const mouthScale = (expr === "singing" && animTime > 0)
      ? (0.64 + 0.36 * (0.5 + 0.5 * Math.sin(animTime * 9.5 + (opts.seed || 0))))
      : 1.0;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 基于角色专属骨骼尺寸计算关节点（实现真实高矮胖瘦差！）
    const hipY = -(rig.legLen1 + rig.legLen2) + pose.bobY;
    const shoulderY = hipY - rig.torsoH + pose.shoulderLift;
    const headY = shoulderY - rig.neckH + rig.headCenterOffY + pose.headNod;

    function withTorsoTransform(fn) {
      ctx.save();
      ctx.translate(0, hipY);
      ctx.rotate(pose.torsoTilt * (isSide ? sideDir : 1));
      ctx.scale(1, 1 + (pose.breathY || 0));
      ctx.translate(0, -hipY);
      fn();
      ctx.restore();
    }

    function drawLeg(hipX, legSpec, isBackLimb) {
      const l1 = rig.legLen1, l2 = rig.legLen2;
      const dir = isSide ? sideDir : 1;
      const th = legSpec.thigh, kn = legSpec.knee;
      const kx = hipX + Math.sin(th) * l1 * dir;
      const ky = hipY + Math.cos(th) * l1 - legSpec.lift * 0.45;
      const shinAng = th - kn;
      const ax = kx + Math.sin(shinAng) * l2 * dir;
      const ay = Math.min(-2, ky + Math.cos(shinAng) * l2 - legSpec.lift * 0.55);

      ctx.save();
      const w1 = rig.legW, w2 = rig.legW * 0.90, w3 = rig.legW * 0.82;
      const pts = [
        [hipX - w1, hipY - 2], [hipX + w1, hipY - 2],
        [kx + w2, ky], [ax + w3, ay], [ax - w3, ay], [kx - w2, ky]
      ];
      wcFill(ctx, pts, outfit.pantsCols, rand, { passes: 3, wobble: 0.9, blotches: 4, alpha: 0.68 });
      if (isBackLimb) {
        traceSmooth(ctx, pts, true);
        ctx.fillStyle = "rgba(28, 22, 18, 0.14)";
        ctx.fill();
      }
      wcStroke(ctx, pts, outfit.pantsLine, 2.0, rand, true, 0.6);
      // 裤脚与立体鞋型（侧面脚尖严格朝向面朝方向，底部水平踩实！）
      const footOff = isSide ? sideDir * 5.2 : 0;
      const shoePts = isSide
        ? [[ax - sideDir * 8, ay - 3.5], [ax + sideDir * 9, ay - 3.8], [ax + sideDir * 15, ay + 1.5], [ax + sideDir * 14, ay + 5.2], [ax - sideDir * 9, ay + 5.2]]
        : ellipsePts(ax + footOff, ay + 1, 9.8, 5.2, 14);
      wcFill(ctx, shoePts, outfit.shoesCols, rand, { passes: 2, wobble: 0.5, blotches: 2, alpha: 0.90 });
      wcStroke(ctx, shoePts, "#181513", 1.9, rand, true, 0.4);
      ctx.restore();
    }

    function drawArm(shX, shY, armSpec, isBackLimb) {
      const l1 = rig.armL1, l2 = rig.armL2;
      const dir = isSide ? sideDir : 1;
      const a1 = armSpec.upper, a2 = a1 + armSpec.fore;
      const ex = shX + Math.sin(a1) * l1 * dir;
      const ey = shY + Math.cos(a1) * l1;
      const hx = ex + Math.sin(a2) * l2 * dir;
      const hy = ey + Math.cos(a2) * l2;

      ctx.save();
      const w1 = rig.armW * 1.04, w2 = rig.armW * 0.86;
      const n1x = -Math.cos(a1) * w1 * dir, n1y = Math.sin(a1) * w1;
      const n2x = -Math.cos(a2) * w2 * dir, n2y = Math.sin(a2) * w2;
      const pts = [
        [shX - n1x, shY - n1y], [shX + n1x, shY + n1y],
        [ex + (n1x + n2x) * 0.5, ey + (n1y + n2y) * 0.5],
        [hx + n2x * 0.9, hy + n2y * 0.9], [hx - n2x * 0.9, hy - n2y * 0.9],
        [ex - (n1x + n2x) * 0.5, ey - (n1y + n2y) * 0.5]
      ];
      wcFill(ctx, pts, outfit.coatCols, rand, { passes: 3, wobble: 0.85, blotches: 4, alpha: 0.72 });
      if (isBackLimb) {
        traceSmooth(ctx, pts, true);
        ctx.fillStyle = "rgba(28, 22, 18, 0.14)";
        ctx.fill();
      }
      wcStroke(ctx, pts, outfit.coatLine, 2.0, rand, true, 0.55);
      // 圆润肩袖盖（彻底消除侧面肩部脱节接缝！）
      const capPts = ellipsePts(shX, shY + 1, w1 * 1.06, w1 * 1.02, 12);
      wcFill(ctx, capPts, outfit.coatCols, rand, { passes: 2, wobble: 0.5, blotches: 2, alpha: 0.85, edgePool: false });
      if (outfit.whiteCuffs) {
        wcStroke(ctx, [[hx - n2x * 0.92, hy - n2y * 0.92], [hx + n2x * 0.92, hy + n2y * 0.92]], "#ffffff", 4.2, rand, false, 0.3);
      }
      // 柔和自然手掌 + 微拇指（告别死板圆球手！）
      const handX = hx + Math.sin(a2) * 4.5 * dir, handY = hy + Math.cos(a2) * 4.5;
      const handPts = ellipsePts(handX, handY, 6.8, 5.6, 14);
      wcFill(ctx, handPts, profile.skin, rand, { passes: 2, wobble: 0.45, blotches: 2, alpha: 0.88, edgePool: false });
      wcStroke(ctx, handPts, profile.skinLine, 1.8, rand, true, 0.4);
      // 柔和拇指小弧
      const tx = handX + Math.cos(a2) * 4.2 * dir, ty = handY - Math.sin(a2) * 4.2;
      const thumbPts = ellipsePts(tx, ty, 3.0, 2.4, 8);
      wcFill(ctx, thumbPts, profile.skin, rand, { passes: 1, wobble: 0.3, blotches: 0, alpha: 0.88, edgePool: false });
      wcStroke(ctx, thumbPts, profile.skinLine, 1.3, rand, true, 0.3);
      ctx.restore();
      return { x: handX, y: handY };
    }

    // 双层桌写前景专用模式：仅绘制前景写字/撑桌手臂与笔尖（严格复用同一骨骼矩阵！）
    if (opts.onlyNearArm) {
      const shSpreadOnly = rig.torsoTopW * 0.92;
      withTorsoTransform(() => {
        if (isSide) {
          const hR = drawArm(-sideDir * 2, shoulderY + 8, pose.armR, false);
          if (prop && prop !== "guitar_play" && prop !== "guitar_back" && prop !== "backpack" && prop !== "headphones" && prop !== "mic_stand") {
            drawHeldProp(ctx, prop, hR.x, hR.y, rand, sideDir > 0 ? "right" : "left", sideDir);
          }
        } else {
          drawArm(-shSpreadOnly, shoulderY + 7, pose.armL, false);
          drawArm(shSpreadOnly, shoulderY + 7, pose.armR, false);
        }
      });
      ctx.restore();
      return;
    }

    // 地面投影（仅非前景手模式下绘制）
    const shScale = Math.max(0.45, 1 + pose.bobY / 50);
    softHalo(ctx, 0, 2, (rig.torsoBotW + 8) * shScale, 8.5 * shScale, "rgba(48, 36, 26, 0.22)");

    // A. 后层背负道具（严格随 sideDir 正确镜像绑定躯干矩阵！）
    if ((prop === "guitar_back" || action === "guitar_sling_walk") && !isBack) {
      withTorsoTransform(() => {
        ctx.save();
        if (isSide) {
          ctx.translate(-sideDir * (rig.sideDepthBack + 10), shoulderY + 28);
          if (sideDir < 0) ctx.scale(-1, 1);
          drawElectricGuitar(ctx, rand, -1.92, 0.92);
        } else {
          ctx.translate(-8, shoulderY + 22);
          drawElectricGuitar(ctx, rand, -0.78, 0.92);
        }
        ctx.restore();
      });
    }
    if ((prop === "backpack" || action === "carry_backpack") && !isBack) {
      withTorsoTransform(() => {
        const bx = isSide ? -sideDir * (rig.sideDepthBack + 9) : 0;
        const bp = [[bx - 15, shoulderY + 5], [bx + 15, shoulderY + 5], [bx + 17, hipY - 2], [bx - 17, hipY - 2]];
        wcFill(ctx, bp, ["#a87748", "#8f6137"], rand, { passes: 3, wobble: 1.1, blotches: 4, alpha: 0.74 });
        wcStroke(ctx, bp, "#4a301e", 2.0, rand, true, 0.6);
      });
    }

    // B. 侧面远臂 & 双腿
    let handL = null, handR = null;
    if (isSide) {
      withTorsoTransform(() => {
        handL = drawArm(sideDir * 3, shoulderY + 8, pose.armL, true);
      });
    }
    drawLeg(isSide ? -sideDir * 2 : -rig.hipW, pose.legL, isSide);
    drawLeg(isSide ? sideDir * 2 : rig.hipW, pose.legR, false);

    // C. 立体角色专属躯干与服装剪裁（含真实脖颈衔接、前胸后背体积感、口袋/盘扣/腰带细节！）
    withTorsoTransform(() => {
      // 柔和立体脖颈衔接（彻底告别大头直接压在方框上！）
      const nw = rig.neckW * (isSide ? 0.92 : 1);
      const neckPts = [[-nw, shoulderY - rig.neckH - 6], [nw, shoulderY - rig.neckH - 6], [nw * 1.15, shoulderY + 4], [-nw * 1.15, shoulderY + 4]];
      wcFill(ctx, neckPts, [profile.skin[1], profile.skinShadow], rand, { passes: 2, wobble: 0.5, blotches: 2, alpha: 0.88, edgePool: false });
      wcStroke(ctx, neckPts, profile.skinLine, 1.6, rand, true, 0.4);

      // 躯干立体廓形：侧面区分饱满前胸弧度与圆润后背弧度！
      let tPts;
      if (isSide) {
        const s = sideDir;
        const df = rig.sideDepthFront, db = rig.sideDepthBack;
        const flare = outfit.coatStyle === "traveler_trench_coat" ? 7 : (outfit.coatStyle === "boss_apron_blouse" ? 5 : 1);
        tPts = [
          [-s * (db * 0.72), shoulderY], [s * (df * 0.72), shoulderY],
          [s * (df * 1.05), shoulderY + rig.torsoH * 0.36],
          [s * (df + flare), hipY + 5], [-s * (db + flare * 0.7), hipY + 5],
          [-s * (db * 1.08), shoulderY + rig.torsoH * 0.42]
        ];
      } else {
        const tw = rig.torsoTopW, bw = rig.torsoBotW;
        const waistW = outfit.coatStyle === "traveler_trench_coat" ? tw * 0.86 : (tw + bw) * 0.5;
        tPts = [
          [-tw * 0.92, shoulderY + 1], [0, shoulderY - 2], [tw * 0.92, shoulderY + 1],
          [waistW, shoulderY + rig.torsoH * 0.46], [bw * 1.06, hipY + 5],
          [-bw * 1.06, hipY + 5], [-waistW, shoulderY + rig.torsoH * 0.46]
        ];
      }
      wcFill(ctx, tPts, outfit.coatCols, rand, { passes: 4, wobble: 1.2, blotches: 9, alpha: 0.66 });
      wcStroke(ctx, tPts, outfit.coatLine, 2.2, rand, true, 0.7);

      // —— 各角色专属服装精致剪裁细节 ——
      if (outfit.coatStyle === "xue_red_tailored" && !isBack) {
        // 2025 春晚无领红毛呢短外套：白立领衬衫 + 门襟三颗光泽红扣 + 双侧斜插口袋！
        const sx = isSide ? sideDir * (rig.sideDepthFront * 0.65) : faceShiftX * 0.32;
        const sw = isSide ? 4.8 : 7.8;
        const shPts = [[sx - sw, shoulderY - 1], [sx + sw, shoulderY - 1], [sx + sw * 0.85, hipY + 3], [sx - sw * 0.85, hipY + 3]];
        wcFill(ctx, shPts, outfit.innerShirt, rand, { passes: 2, wobble: 0.4, blotches: 2, alpha: 0.92, edgePool: false });
        wcStroke(ctx, shPts, "#8c867e", 1.4, rand, true, 0.4);
        // 挺括白立领
        const colPts = [[sx - sw * 1.02, shoulderY - 8], [sx + sw * 1.02, shoulderY - 8], [sx + sw * 1.02, shoulderY + 2], [sx - sw * 1.02, shoulderY + 2]];
        wcFill(ctx, colPts, ["#ffffff", "#f2efe8"], rand, { passes: 2, wobble: 0.35, alpha: 0.95, edgePool: false });
        wcStroke(ctx, colPts, "#8c867e", 1.4, rand, true, 0.35);
        if (!isSide) {
          // 门襟暗红光泽扣 + 斜插口袋线
          for (let i = 0; i < 3; i++) {
            ctx.fillStyle = "#7a1914"; ctx.beginPath(); ctx.arc(sx + sw + 4.2, shoulderY + 12 + i * 11.5, 2.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#f29488"; ctx.beginPath(); ctx.arc(sx + sw + 3.4, shoulderY + 11.2 + i * 11.5, 0.8, 0, Math.PI * 2); ctx.fill();
          }
          wcStroke(ctx, [[-15, hipY - 14], [-11, hipY - 4]], "#7a1b16", 1.6, rand, false, 0.3);
          wcStroke(ctx, [[15, hipY - 14], [11, hipY - 4]], "#7a1b16", 1.6, rand, false, 0.3);
        }
      } else if (outfit.coatStyle === "zhao_musician_jacket" && !isBack) {
        // 赵英俊音乐人棕夹克：立体翻领与米白圆领内搭
        const sx = isSide ? sideDir * (rig.sideDepthFront * 0.65) : faceShiftX * 0.3;
        const sw = isSide ? 5.5 : 9.5;
        wcFill(ctx, [[sx - sw, shoulderY], [sx + sw, shoulderY], [sx + sw * 0.85, hipY + 3], [sx - sw * 0.85, hipY + 3]], outfit.innerShirt, rand, { passes: 2, wobble: 0.5, alpha: 0.9, edgePool: false });
        if (!isSide) {
          wcStroke(ctx, [[sx - sw - 2, shoulderY + 1], [sx - sw - 5, shoulderY + 18], [sx - sw - 1, hipY + 2]], "#3b2214", 1.8, rand, false, 0.4);
          wcStroke(ctx, [[sx + sw + 2, shoulderY + 1], [sx + sw + 5, shoulderY + 18], [sx + sw + 1, hipY + 2]], "#3b2214", 1.8, rand, false, 0.4);
        }
      } else if (outfit.coatStyle === "boss_apron_blouse" && !isBack) {
        // 老板娘：斜襟盘扣 + 米杏围裙与前袋
        const apW = isSide ? 11 : 17.5;
        const apX = isSide ? sideDir * 7 : 0;
        const apPts = [[apX - apW * 0.68, shoulderY + 10], [apX + apW * 0.68, shoulderY + 10], [apX + apW * 1.05, hipY + 7], [apX - apW * 1.05, hipY + 7]];
        wcFill(ctx, apPts, outfit.apronCols, rand, { passes: 3, wobble: 0.9, blotches: 4, alpha: 0.82 });
        wcStroke(ctx, apPts, outfit.apronLine, 1.8, rand, true, 0.5);
        // 围裙口袋
        if (!isSide) wcStroke(ctx, [[-8, hipY - 12], [8, hipY - 12], [7, hipY - 2], [-7, hipY - 2]], outfit.apronLine, 1.4, rand, true, 0.4);
      } else if (outfit.coatStyle === "traveler_trench_coat") {
        // 异乡女旅人：风衣腰带 + 双排铜扣 + 红格针织围巾
        const bw = isSide ? rig.sideDepthFront + 1 : rig.torsoTopW * 0.95;
        wcStroke(ctx, [[-bw, shoulderY + rig.torsoH * 0.52], [bw, shoulderY + rig.torsoH * 0.52]], "#2d4537", 4.2, rand, false, 0.4);
        if (!isBack && !isSide) {
          ctx.fillStyle = "#c99b4f";
          for (const by of [shoulderY + 18, shoulderY + 28, shoulderY + 38]) {
            ctx.beginPath(); ctx.arc(-6, by, 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(6, by, 1.8, 0, Math.PI * 2); ctx.fill();
          }
        }
        // 暖红格纹围巾
        const sw = isSide ? rig.sideDepthFront * 0.98 : rig.torsoTopW * 0.96;
        const scPts = [[-sw, shoulderY - 5], [sw, shoulderY - 5], [sw * 1.04, shoulderY + 10], [-sw * 1.04, shoulderY + 10]];
        wcFill(ctx, scPts, outfit.scarfCols, rand, { passes: 3, wobble: 0.9, blotches: 4, alpha: 0.80 });
        wcStroke(ctx, scPts, outfit.scarfLine, 1.7, rand, true, 0.5);
        if (!isBack) {
          const tx = isSide ? sideDir * 9 : -7;
          const tail = [[tx - 5.5, shoulderY + 8], [tx + 6.5, shoulderY + 8], [tx + 4.5, shoulderY + 29], [tx - 7.5, shoulderY + 27]];
          wcFill(ctx, tail, outfit.scarfCols, rand, { passes: 2, wobble: 0.8, blotches: 3, alpha: 0.84 });
          wcStroke(ctx, tail, outfit.scarfLine, 1.5, rand, true, 0.5);
        }
      }

      // 斜跨吉他背带 + 2025 春晚无线发射盒细节（严格绑定躯干变换矩阵！）
      if (prop === "guitar_back" || prop === "guitar_play" || action === "guitar_strum" || action === "guitar_solo" || action === "guitar_sling_walk") {
        if (!isSide) {
          wcStroke(ctx, [[rig.torsoTopW * 0.65, shoulderY + 1], [-rig.torsoBotW * 0.72, hipY - 2]], "#242220", 5.8, rand, false, 0.45);
        } else {
          wcStroke(ctx, [[-sideDir * 3, shoulderY + 2], [sideDir * 7, hipY - 4]], "#242220", 5.4, rand, false, 0.45);
          // 春晚同款背带无线发射盒小细节（彩蛋③）
          if (outfit.coatStyle === "xue_red_tailored") {
            wcFill(ctx, [[-sideDir * 14, shoulderY + 26], [-sideDir * 6, shoulderY + 26], [-sideDir * 6, shoulderY + 37], [-sideDir * 14, shoulderY + 37]], ["#22252a", "#353a42"], rand, { passes: 1, wobble: 0.3, blotches: 0, alpha: 0.95 });
          }
        }
      }
    });

    // D. 头部（角色专属雕塑脸型 + 柔和纯侧颜 + 立体多层发型 + 电影级微表情！）
    withTorsoTransform(() => {
      ctx.save();
      ctx.translate(0, headY);
      ctx.rotate(pose.headTilt);

      drawHairBack(ctx, profile, isSide, sideDir, isBack, rand);

      if (!isBack) {
        if (isSide) {
          const s = sideDir;
          const sFace = getSideFacePts(rig.faceType, s);
          wcFill(ctx, sFace, profile.skin, rand, { passes: 3, wobble: 0.85, blotches: 4, alpha: 0.76, edgePool: false });
          // 下颌柔和微影提升立体感
          softHalo(ctx, s * 2, 24, 18, 7, "rgba(202, 138, 114, 0.22)");
          wcStroke(ctx, sFace, profile.skinLine, 2.2, rand, true, 0.55);
          // 侧耳（带柔和耳廓内线 + 薛之谦 2025 春晚入耳式耳返与细耳返线！）
          const earPts = ellipsePts(-s * 7, 8, 7.2, 8.6, 14);
          wcFill(ctx, earPts, profile.skin, rand, { passes: 2, wobble: 0.5, blotches: 2, alpha: 0.84, edgePool: false });
          if (outfit.coatStyle === "xue_red_tailored") {
            ctx.fillStyle = "#1c2026";
            ctx.beginPath(); ctx.arc(-s * 5.5, 9.5, 3.2, 0, Math.PI * 2); ctx.fill();
            wcStroke(ctx, [[-s * 7, 12], [-s * 12, 24], [-s * 10, 36]], "#242830", 1.3, rand, false, 0.35);
          }
          wcStroke(ctx, earPts, profile.skinLine, 1.9, rand, true, 0.45);
          ctx.strokeStyle = "rgba(186, 114, 100, 0.55)"; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.arc(-s * 7, 8.5, 3.6, 0.5, Math.PI * 1.4); ctx.stroke();
        } else {
          const earX = rig.faceType === "zhao_rounded_square" ? 39 : (rig.faceType === "xue_v_oval" ? 34.5 : 35.5);
          for (const ex of [-earX + faceShiftX * 0.25, earX + faceShiftX * 0.25]) {
            const ep = ellipsePts(ex, 6.5, 7.8, 9.0, 14);
            wcFill(ctx, ep, profile.skin, rand, { passes: 2, wobble: 0.5, blotches: 2, alpha: 0.80, edgePool: false });
            wcStroke(ctx, ep, profile.skinLine, 1.9, rand, true, 0.45);
          }
          const fPts = getFrontFacePts(rig.faceType);
          wcFill(ctx, fPts, profile.skin, rand, { passes: 4, wobble: 0.9, blotches: 5, alpha: 0.72, edgePool: false });
          softHalo(ctx, faceShiftX, 24, 22, 8, "rgba(204, 140, 116, 0.16)");
          wcStroke(ctx, fPts, profile.skinLine, 2.2, rand, true, 0.6);
        }
        drawBespokeExpression(ctx, profile, outfit, expr, faceShiftX, visFactor, isSide, sideDir, rand, { blink: blinkAmt, mouthScale: mouthScale });
      } else {
        // 背面（含 45° 3/4 侧背透视：露出侧颊边缘与近侧耳朵！）
        if (Math.abs(rightness) > 0.25) {
          const s = sideDir;
          const peek = ellipsePts(s * 21, 7, 15, 20, 16);
          wcFill(ctx, peek, profile.skin, rand, { passes: 2, wobble: 0.6, blotches: 2, alpha: 0.84, edgePool: false });
          wcStroke(ctx, peek, profile.skinLine, 1.9, rand, true, 0.45);
          const en = ellipsePts(s * 33, 7, 7.2, 8.4, 12);
          wcFill(ctx, en, profile.skin, rand, { passes: 2, wobble: 0.5, alpha: 0.82, edgePool: false });
          wcStroke(ctx, en, profile.skinLine, 1.8, rand, true, 0.4);
        } else {
          for (const ex of [-34, 34]) {
            const ep = ellipsePts(ex, 7, 7.2, 8.4, 12);
            wcFill(ctx, ep, profile.skin, rand, { passes: 2, wobble: 0.5, alpha: 0.80, edgePool: false });
            wcStroke(ctx, ep, profile.skinLine, 1.8, rand, true, 0.4);
          }
        }
      }

      drawHairFront(ctx, profile, isSide, sideDir, isBack, faceShiftX, rand);

      if (prop === "headphones") {
        ctx.save();
        ctx.strokeStyle = "#3a3532"; ctx.lineWidth = 4.4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.arc(0, -4, 46, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
        const cups = isSide ? [-sideDir * 7] : [-41, 41];
        for (const cx of cups) {
          const cup = ellipsePts(cx, 7, isSide ? 9.5 : 7.2, 12.2, 14);
          wcFill(ctx, cup, ["#4c6678", "#354957"], rand, { passes: 2, wobble: 0.4, alpha: 0.92 });
          wcStroke(ctx, cup, "#202b33", 1.9, rand, true, 0.35);
        }
        ctx.restore();
      }
      ctx.restore();
    });

    // E. 弹奏吉他层（正面：琴箱左/琴颈右上；侧面：琴颈朝面朝斜上！）
    const playingGuitar = (prop === "guitar_play" || action === "guitar_strum" || action === "guitar_solo");
    if (playingGuitar && !isBack) {
      withTorsoTransform(() => {
        ctx.save();
        if (isSide) {
          ctx.translate(sideDir * 10, shoulderY + 34);
          if (sideDir < 0) ctx.scale(-1, 1);
          drawElectricGuitar(ctx, rand, -0.42, 0.94);
        } else {
          ctx.translate(-14, shoulderY + 34);
          drawElectricGuitar(ctx, rand, -0.46, 0.95);
        }
        ctx.restore();
      });
    }

    // F. 前层手臂 & 手持道具（精确绑定计算出的 handL / handR 坐标；双层桌写时可跳过前景臂留给桌后上层绘制！）
    const shSpread = rig.torsoTopW * 0.92;
    withTorsoTransform(() => {
      if (!opts.omitNearArm) {
        if (isSide) {
          handR = drawArm(-sideDir * 2, shoulderY + 8, pose.armR, false);
          if (prop && prop !== "guitar_play" && prop !== "guitar_back" && prop !== "backpack" && prop !== "headphones" && prop !== "mic_stand") {
            drawHeldProp(ctx, prop, handR.x, handR.y, rand, sideDir > 0 ? "right" : "left", sideDir);
          }
        } else {
          handL = drawArm(-shSpread, shoulderY + 7, pose.armL, false);
          handR = drawArm(shSpread, shoulderY + 7, pose.armR, false);
          if (prop && prop !== "guitar_play" && prop !== "guitar_back" && prop !== "backpack" && prop !== "headphones" && prop !== "mic_stand") {
            const useLeftScreen = (prop === "cheers" || prop === "guitar_case" || prop === "ticket" || action === "cheers" || action === "pack_guitar");
            const h = useLeftScreen ? handL : handR;
            drawHeldProp(ctx, prop, h.x, h.y, rand, isBack ? "back" : "front", 1);
          }
        }
      }

      // 背面背吉他/行囊（随 3D 转身角度微调透视偏移）
      if (isBack && (prop === "guitar_back" || action === "guitar_sling_walk")) {
        ctx.save();
        ctx.translate(4 - rightness * 14, shoulderY + 26);
        drawElectricGuitar(ctx, rand, -0.82 - rightness * 0.28, 0.94);
        ctx.restore();
      }
      if (isBack && (prop === "backpack" || action === "carry_backpack")) {
        const bp = [[-19, shoulderY + 6], [19, shoulderY + 6], [21, hipY + 2], [-21, hipY + 2]];
        wcFill(ctx, bp, ["#a87748", "#8f6137"], rand, { passes: 3, wobble: 1.1, blotches: 5, alpha: 0.78 });
        wcStroke(ctx, bp, "#4a301e", 2.1, rand, true, 0.7);
      }
    });

    // 立麦
    if (prop === "mic_stand" || action === "mic_sing_stand") {
      const mx = isSide ? sideDir * 30 : 0;
      wcFill(ctx, ellipsePts(mx, 0, 17, 4.8, 14), ["#383b40", "#4f545c"], rand, { passes: 2, wobble: 0.4, alpha: 0.9 });
      wcStroke(ctx, [[mx, -2], [mx, headY + 34]], "#2a2c30", 3.4, rand, false, 0.4);
      wcStroke(ctx, [[mx, headY + 34], [mx - (isSide ? sideDir * 10 : 8), headY + 24]], "#3a3e45", 2.6, rand, false, 0.35);
      const mh = ellipsePts(mx - (isSide ? sideDir * 12 : 10), headY + 22, 7.0, 5.8, 14);
      wcFill(ctx, mh, ["#c6ccd2", "#aeb5bc", "#e2e6ea"], rand, { passes: 2, wobble: 0.4, alpha: 0.92, edgePool: false });
      wcStroke(ctx, mh, "#4a5057", 1.5, rand, true, 0.35);
    }

    // G. 环境光影模式叠加
    if (lighting === "warm_tavern") {
      ctx.save(); ctx.globalCompositeOperation = "screen";
      softHalo(ctx, 0, -104, 78, 88, "rgba(255, 224, 152, 0.22)");
      ctx.restore();
    } else if (lighting === "cool_station") {
      ctx.save(); ctx.globalCompositeOperation = "multiply";
      softHalo(ctx, 0, -92, 86, 110, "rgba(182, 208, 222, 0.28)", "rgba(210, 226, 236, 0.14)");
      ctx.restore();
    } else if (lighting === "stage_spotlight") {
      ctx.save(); ctx.globalCompositeOperation = "screen";
      softHalo(ctx, 0, -142, 84, 112, "rgba(255, 236, 178, 0.30)");
      ctx.restore();
    } else if (lighting === "dusk_backlight") {
      ctx.save(); ctx.globalCompositeOperation = "screen";
      softHalo(ctx, 0, -114, 82, 94, "rgba(246, 198, 134, 0.26)");
      ctx.restore();
    }

    ctx.restore();
  }

  function createPaperPattern(ctx, seed) {
    const rand = makeRng(seed || 2025);
    const w = 320, h = 320;
    const pc = document.createElement("canvas");
    pc.width = w; pc.height = h;
    const pctx = pc.getContext("2d");
    const img = pctx.createImageData(w, h);
    const d = img.data;
    const gw = (w >> 2) + 2, gh = (h >> 2) + 2;
    const coarse = new Float32Array(gw * gh);
    for (let i = 0; i < coarse.length; i++) coarse[i] = rand();
    for (let y = 0; y < h; y++) {
      const gy = y >> 2, fy = (y & 3) * 0.25;
      for (let x = 0; x < w; x++) {
        const gx = x >> 2, fx = (x & 3) * 0.25;
        const idx = gy * gw + gx;
        const v0 = coarse[idx] + (coarse[idx + 1] - coarse[idx]) * fx;
        const v1 = coarse[idx + gw] + (coarse[idx + gw + 1] - coarse[idx + gw]) * fx;
        const bump = v0 + (v1 - v0) * fy;
        const emboss = (bump - coarse[Math.max(0, idx - 1 - gw)]) * 18;
        const fine = (rand() - 0.5) * 9;
        const o = (y * w + x) * 4;
        d[o]     = Math.max(212, Math.min(255, 247 + emboss + fine));
        d[o + 1] = Math.max(208, Math.min(255, 244 + emboss + fine * 0.96));
        d[o + 2] = Math.max(200, Math.min(255, 235 + emboss + fine * 0.88));
        d[o + 3] = 255;
      }
    }
    pctx.putImageData(img, 0, 0);
    return ctx.createPattern(pc, "repeat");
  }

  const MVCharacters = {
    PROFILES: PROFILES,
    ACTIONS: ACTION_LIST,
    EXPRESSIONS: ["happy", "shy", "sad", "singing", "calm", "determined", "surprised", "teary_smile"],
    LIGHTING_MODES: ["warm_tavern", "cool_station", "stage_spotlight", "dusk_backlight", "neutral_sheet"],
    drawCharacter: drawCharacter,
    drawElectricGuitar: drawElectricGuitar,
    createPaperPattern: createPaperPattern,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = MVCharacters;
  global.MVCharacters = MVCharacters;
})(typeof window !== "undefined" ? window : globalThis);
