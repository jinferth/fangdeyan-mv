/**
 * 《方的言 (Live)》MV v4.5 — 76 镜电影分镜全片时间轴 (00:00.00 – 03:19.05 / 199.051s)
 *  - 严格对齐 78.30 BPM 强拍、3 处静默呼吸（00:15.76 / 01:08.14 / 01:59.76）、4 处能量峰值与最后重音 03:13.20
 *  - 覆盖 12 大微缩水彩主世界 + 全员 4 人 × 4 套（16 套）定制场景穿搭 + 25+ 暖心剧情彩蛋
 *  - 转场规范：约 70% 节拍利落硬切/视线匹配切 + 约 30% 冷压纸纹水彩晕染(bleed) / 暖金漏光溶出(bokeh) / 柔和气雾叠化(soft)
 */
(function (global) {
  "use strict";

  const TOTAL_DURATION = 199.051;

  // 辅助：创建标准运镜镜头配置
  // trans: "cut" | "bleed" | "bokeh" | "soft", transDur: 转场秒数（仅非 cut 生效）
  const SHOTS_V4 = [
    // ================= ACT I: 雪夜序曲与老站初遇 (S01–S14, 00:00.00–00:39.80) =================
    {
      id: "S01", start: 0.00, end: 3.06, trans: "cut", world: "station_exterior",
      cam: { z0: 1.00, z1: 1.06, x0: 20, x1: -10, y0: 0, y1: -6 },
      params: (u, t) => ({
        chars: [
          { id: "boss", outfit: "winter_shawl", x: 1620, y: 818, scale: 1.48, facing: "left34", pose: "wave", expr: "calm", seedOffset: 11 }
        ]
      })
    },
    {
      id: "S02", start: 3.06, end: 5.36, trans: "bokeh", transDur: 0.70, world: "macro_tokens_finale",
      cam: { z0: 1.00, z1: 1.07, x0: 40, x1: 10, y0: 0, y1: 0 },
      params: () => ({ mode: "ticket_macro" })
    },
    {
      id: "S03", start: 5.36, end: 8.42, trans: "cut", world: "station_exterior",
      cam: { z0: 1.06, z1: 1.12, x0: -10, x1: -75, y0: -6, y1: -12 },
      params: (u) => {
        // 真实行走位移轨迹：0->0.72 行走靠近小酒馆门口，0.72->1.0 停步抬头望灯笼！
        const moveK = Math.min(1, u / 0.72);
        const walking = u < 0.72;
        return {
          chars: [
            { id: "xue", outfit: "winter_2016", x: 680 + moveK * 580, y: 848, scale: 1.56, facing: "right34", pose: walking ? "walk" : "idle", prop: "guitar_back", expr: "calm", seedOffset: 13 },
            { id: "boss", outfit: "winter_shawl", x: 1620, y: 818, scale: 1.48, facing: "left34", pose: "idle", expr: "calm", seedOffset: 11 }
          ]
        };
      }
    },
    {
      id: "S04", start: 8.42, end: 11.48, trans: "cut", world: "platform_train",
      cam: { z0: 1.00, z1: 1.06, x0: 18, x1: -16, y0: 0, y1: -6 },
      params: () => ({
        trainOffset: 0,
        chars: [
          { id: "traveler", outfit: "winter_travel", x: 1120, y: 865, scale: 1.62, facing: "left34", pose: "read_ticket", prop: "ticket", expr: "sad", seedOffset: 14 }
        ]
      })
    },
    {
      id: "S05", start: 11.48, end: 13.78, trans: "bleed", transDur: 0.75, world: "backstage_desk",
      cam: { z0: 1.02, z1: 1.08, x0: 0, x1: 0, y0: 6, y1: -8 },
      params: () => ({ mode: "open_case" })
    },
    {
      id: "S06", start: 13.78, end: 15.76, trans: "bokeh", transDur: 0.75, world: "tavern_interior",
      cam: { z0: 1.00, z1: 1.04, x0: 0, x1: 0, y0: 0, y1: 0 },
      params: () => ({ mode: "chat", toastProg: 0 })
    },

    // Cue 1: 00:15.96 - 00:20.10 「车站曾经是小酒馆」
    {
      id: "S07", start: 15.76, end: 18.06, trans: "cut", world: "station_exterior",
      cam: { z0: 1.18, z1: 1.26, x0: -210, x1: -245, y0: 42, y1: 30 },
      params: () => ({
        chars: [
          { id: "boss", outfit: "winter_shawl", x: 1620, y: 818, scale: 1.48, facing: "left34", pose: "wave", expr: "calm", seedOffset: 11 }
        ]
      })
    },
    {
      id: "S08", start: 18.06, end: 20.36, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.14, z1: 1.20, x0: -180, x1: -210, y0: -25, y1: -30 },
      params: () => ({ mode: "chat", bossOutfit: "tavern_apron", bossExpr: "calm" })
    },

    // Cue 2: 00:21.92 - 00:26.35 「有缘拼桌在你对面」
    {
      id: "S09", start: 20.36, end: 23.42, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.00, z1: 1.07, x0: 0, x1: -10, y0: 0, y1: -10 },
      params: () => ({ mode: "chat", zhaoExpr: "happy_open", xueExpr: "calm" })
    },
    {
      id: "S10", start: 23.42, end: 26.48, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.28, z1: 1.34, x0: 145, x1: 160, y0: -45, y1: -50 },
      polaroid: { key: "studio_selfie", side: "right", caption: "当年 · 录音棚合影" },
      params: () => ({ mode: "chat", zhaoExpr: "excited", xueExpr: "calm" })
    },

    // Cue 3: 00:28.05 - 00:33.65 「你说的话总是要转弯」
    {
      id: "S11", start: 26.48, end: 29.54, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.28, z1: 1.34, x0: -145, x1: -165, y0: -45, y1: -50 },
      params: () => ({ mode: "chat", zhaoExpr: "calm", xueExpr: "excited" })
    },
    {
      id: "S12", start: 29.54, end: 33.38, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.04, z1: 1.10, x0: 10, x1: -12, y0: -6, y1: -14 },
      params: () => ({ mode: "traveler_warm", travOutfit: "winter_travel", travExpr: "calm" })
    },

    // Cue 4: 00:33.75 - 00:38.75 「听不清姓方还是姓范」
    {
      id: "S13", start: 33.38, end: 36.44, trans: "cut", world: "macro_tokens_finale",
      cam: { z0: 1.00, z1: 1.08, x0: 140, x1: 110, y0: 15, y1: -5 },
      params: () => ({ mode: "notebook_macro" })
    },
    {
      id: "S14", start: 36.44, end: 39.80, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.06, z1: 1.12, x0: 0, x1: 0, y0: -12, y1: -18 },
      polaroid: { key: "zhao_umbrella", side: "left", caption: "潇洒哥 · 招牌微笑" },
      params: () => ({ mode: "chat", zhaoExpr: "happy_open", xueExpr: "excited" })
    },

    // ================= ACT II: 青春行囊与天台诺言 (S15–S25, 00:39.80–01:08.14) =================
    // Cue 5: 00:40.15 - 00:44.85 「你说明天要走更远」
    {
      id: "S15", start: 39.80, end: 42.86, trans: "bleed", transDur: 0.78, world: "platform_train",
      cam: { z0: 1.00, z1: 1.06, x0: 24, x1: -24, y0: 0, y1: -4 },
      params: (u) => {
        const walkK = Math.min(1, u / 0.75);
        const isWalk = u < 0.75;
        return {
          trainOffset: 0,
          chars: [
            { id: "zhao", outfit: "winter_coat", x: 520 + walkK * 260, y: 858, scale: 1.56, facing: "right34", pose: isWalk ? "walk" : "idle", expr: "calm", seedOffset: 21 },
            { id: "xue", outfit: "winter_2016", x: 740 + walkK * 280, y: 874, scale: 1.64, facing: "right34", pose: isWalk ? "walk" : "idle", prop: "guitar_back", expr: "determined", seedOffset: 22 }
          ]
        };
      }
    },
    {
      id: "S16", start: 42.86, end: 45.16, trans: "cut", world: "platform_train",
      cam: { z0: 1.18, z1: 1.24, x0: 80, x1: 30, y0: 35, y1: 20 },
      params: () => ({
        trainOffset: 0,
        chars: [
          { id: "traveler", outfit: "winter_travel", x: 640, y: 868, scale: 1.62, facing: "right34", pose: "read_ticket", prop: "ticket", expr: "calm", seedOffset: 23 }
        ]
      })
    },

    // Cue 6: 00:46.50 - 00:51.20 「不想人生留下遗憾」
    {
      id: "S17", start: 45.16, end: 48.22, trans: "bokeh", transDur: 0.85, world: "rooftop_sunset",
      cam: { z0: 1.00, z1: 1.06, x0: 0, x1: 0, y0: 8, y1: -8 },
      params: () => ({ zhaoExpr: "happy_open", xueExpr: "calm" })
    },
    {
      id: "S18", start: 48.22, end: 51.28, trans: "cut", world: "rooftop_sunset",
      cam: { z0: 1.26, z1: 1.32, x0: 120, x1: 135, y0: -50, y1: -55 },
      params: () => ({ zhaoExpr: "excited", xueExpr: "calm" })
    },
    {
      id: "S19", start: 51.28, end: 53.58, trans: "bokeh", transDur: 0.65, world: "photo_doc",
      params: (u) => ({
        u, photoKey: "studio_selfie", caption: "2016 · 录音棚里最好的朋友",
        secondaryKey: "zhao_umbrella", secondaryCaption: "永远的潇洒哥"
      })
    },

    // Cue 7: 00:52.75 - 00:58.30 「行囊装着理想与尊严」
    {
      id: "S20", start: 53.58, end: 56.64, trans: "bleed", transDur: 0.80, world: "rental_room",
      cam: { z0: 1.00, z1: 1.07, x0: 10, x1: -8, y0: 0, y1: -10 },
      params: (u) => ({ xueOutfit: "winter_2016", writeProg: 0.12 + u * 0.50, expr: "determined" })
    },
    {
      id: "S21", start: 56.64, end: 58.94, trans: "cut", world: "rental_room",
      cam: { z0: 1.24, z1: 1.30, x0: -35, x1: -55, y0: -95, y1: -110 },
      polaroid: { key: "zhao_bw_guitar", side: "left", caption: "低头弹唱的身影" },
      params: (u) => ({ xueOutfit: "winter_2016", writeProg: 0.62 + u * 0.36, expr: "calm" })
    },

    // Cue 8: 00:58.45 - 01:03.80 「活出个样子给自己看」
    {
      id: "S22", start: 58.94, end: 61.60, trans: "cut", world: "city_rain_commute",
      cam: { z0: 1.00, z1: 1.06, x0: 25, x1: -25, y0: 0, y1: 0 },
      params: (u) => ({
        chars: [
          { id: "traveler", outfit: "commute_trench", x: 560 + u * 410, y: 862, scale: 1.66, facing: "right34", pose: "walk", expr: "determined", seedOffset: 31 }
        ]
      })
    },
    {
      id: "S23", start: 61.60, end: 63.90, trans: "cut", world: "city_rain_commute",
      cam: { z0: 1.20, z1: 1.26, x0: -30, x1: -42, y0: -42, y1: -52 },
      params: () => ({
        chars: [
          { id: "traveler", outfit: "commute_trench", x: 970, y: 862, scale: 1.66, facing: "right34", pose: "read_ticket", prop: "phone", expr: "calm", seedOffset: 31 }
        ]
      })
    },
    {
      id: "S24", start: 63.90, end: 66.20, trans: "bokeh", transDur: 0.72, world: "rehearsal_studio",
      cam: { z0: 1.02, z1: 1.08, x0: 0, x1: 0, y0: 4, y1: -8 },
      polaroid: { key: "q_navy_tie", side: "left", caption: "彩排日 · 赴约前夕" },
      params: () => ({ pose: "guitar_mic_sing", prop: "guitar_play", expr: "determined", showZhaoMemory: 0 })
    },
    {
      id: "S25", start: 66.20, end: 68.14, trans: "soft", transDur: 0.65, world: "tavern_interior",
      cam: { z0: 1.12, z1: 1.16, x0: -170, x1: -195, y0: -18, y1: -24 },
      params: () => ({ mode: "spring_clean", bossOutfit: "spring_casual", bossExpr: "calm" })
    },

    // ================= ACT III: 再斟满与春晚初绽 (S26–S43, 01:08.14–01:59.76) =================
    // Cue 9: 01:08.18 - 01:13.70 「吃饭 你家乡怎么念」
    {
      id: "S26", start: 68.14, end: 71.20, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.10, z1: 1.16, x0: 0, x1: 0, y0: -25, y1: -36 },
      params: () => ({ mode: "chat", zhaoExpr: "happy_open", xueExpr: "excited" })
    },
    {
      id: "S27", start: 71.20, end: 73.90, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.00, z1: 1.05, x0: -25, x1: -45, y0: 0, y1: -8 },
      params: () => ({ mode: "chat", bossOutfit: "tavern_apron", bossExpr: "happy_closed" })
    },

    // Cue 10: 01:14.10 - 01:19.40 「学得地道我就与那儿有关」
    {
      id: "S28", start: 73.90, end: 76.96, trans: "cut", world: "rental_room",
      cam: { z0: 1.04, z1: 1.12, x0: 0, x1: 0, y0: -8, y1: -20 },
      params: (u) => ({ xueOutfit: "summer_2016", writeProg: 0.20 + u * 0.72, expr: "excited" })
    },
    {
      id: "S29", start: 76.96, end: 79.90, trans: "cut", world: "backstage_desk",
      cam: { z0: 1.02, z1: 1.10, x0: 0, x1: 0, y0: 0, y1: -14 },
      polaroid: { key: "q_interview_hole", side: "left", caption: "春晚后台 · 小彩蛋" },
      params: (u) => ({ mode: "interview", xueOutfit: "stage", holeProg: u })
    },

    // Cue 11: 01:20.25 - 01:26.60 「再斟满不觉已天色将晚」（峰值 01:25.28 暖灯碰杯！）
    {
      id: "S30", start: 79.90, end: 82.96, trans: "bokeh", transDur: 0.72, world: "tavern_interior",
      cam: { z0: 1.00, z1: 1.06, x0: -12, x1: 8, y0: 4, y1: -8 },
      params: (u) => ({ mode: "toast", toastProg: u * 0.65 })
    },
    {
      id: "S31", start: 82.96, end: 86.20, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.14, z1: 1.22, x0: 0, x1: 0, y0: -26, y1: -38 },
      params: (u) => ({ mode: "toast", toastProg: 0.65 + Math.min(1, u / 0.55) * 0.35 })
    },

    // Cue 12: 01:26.78 - 01:31.75 「挥挥手就当万语千言」
    {
      id: "S32", start: 86.20, end: 88.60, trans: "cut", world: "platform_train",
      cam: { z0: 1.00, z1: 1.06, x0: 0, x1: -20, y0: 0, y1: -6 },
      params: (u) => ({
        trainOffset: -u * 120,
        chars: [
          { id: "zhao", outfit: "winter_coat", x: 780, y: 865, scale: 1.66, facing: "right34", pose: "wave", expr: "calm", seedOffset: 41 },
          { id: "xue", outfit: "winter_2016", x: 1140, y: 865, scale: 1.66, facing: "left34", pose: "wave", prop: "guitar_back", expr: "teary", seedOffset: 42 }
        ]
      })
    },
    {
      id: "S33", start: 88.60, end: 90.40, trans: "bokeh", transDur: 0.55, world: "photo_doc",
      params: (u) => ({
        u, photoKey: "xue_tear_profile", caption: "总有人要远走 · 总来不及挽留",
        secondaryKey: "zhao_bw_guitar", secondaryCaption: "琴声未散"
      })
    },
    {
      id: "S34", start: 90.40, end: 92.16, trans: "cut", world: "backstage_desk",
      cam: { z0: 1.06, z1: 1.14, x0: -25, x1: -45, y0: -10, y1: -22 },
      params: () => ({ mode: "open_case" })
    },

    // Cue 13: 01:32.16 - 01:38.00 「再见 不知道哪一天」（3D 登台转身进入 2025 春晚大舞台！）
    {
      id: "S35", start: 92.16, end: 95.22, trans: "bleed", transDur: 0.90, world: "gala_stage",
      cam: { z0: 1.08, z1: 1.02, x0: 0, x1: 0, y0: -18, y1: 0 },
      params: (u) => ({
        // 电影级 3D 登台转身：背影(180°) -> 3/4侧(90°) -> 正面(0°)，完成转身定格深情开唱！
        turnAngle: Math.max(0, (1 - Math.min(1, u / 0.72)) * 180),
        prop: u < 0.72 ? "guitar_back" : "mic_stand",
        pose: u < 0.72 ? "idle" : "guitar_mic_sing",
        expr: u < 0.72 ? "determined" : "sing"
      })
    },
    {
      id: "S36", start: 95.22, end: 98.28, trans: "cut", world: "gala_stage",
      cam: { z0: 1.00, z1: 1.05, x0: 0, x1: 0, y0: 4, y1: -8 },
      polaroid: { key: "gala_guitar", side: "right", caption: "2025 总台春晚 · 实拍" },
      params: () => ({ raiseProg: 0, expr: "sing" })
    },

    // Cue 14: 01:38.60 - 01:44.35 「你的梦想应该早已实现」
    {
      id: "S37", start: 98.28, end: 101.34, trans: "cut", world: "gala_stage",
      cam: { z0: 1.14, z1: 1.22, x0: 0, x1: 0, y0: -22, y1: -36 },
      params: () => ({ raiseProg: 0, expr: "sing_closed" })
    },
    {
      id: "S38", start: 101.34, end: 104.40, trans: "bokeh", transDur: 0.72, world: "rooftop_sunset",
      cam: { z0: 1.08, z1: 1.15, x0: 0, x1: 0, y0: -16, y1: -26 },
      params: () => ({ zhaoExpr: "happy_open", xueExpr: "excited" })
    },

    // Cue 15: 01:44.90 - 01:51.35 「我依然能念得字正腔圆」
    {
      id: "S39", start: 104.40, end: 107.60, trans: "cut", world: "gala_stage",
      cam: { z0: 1.24, z1: 1.30, x0: 0, x1: 0, y0: -38, y1: -48 },
      params: () => ({ raiseProg: 0, expr: "sing" })
    },
    {
      id: "S40", start: 107.60, end: 111.30, trans: "cut", world: "gala_stage",
      cam: { z0: 1.06, z1: 1.00, x0: 0, x1: 0, y0: -12, y1: 4 },
      polaroid: { key: "gala_wave", side: "left", caption: "2025 春晚 · 替你赴约" },
      params: (u) => ({ raiseProg: Math.min(1, u / 0.45), expr: "sing_closed" })
    },

    // Cue 16: 01:51.45 - 01:56.50 「做朋友我没给你丢脸」（动画跨时空IK击掌 -> 水彩晕染接赵英俊真实铜牌手印！！）
    {
      id: "S41", start: 111.30, end: 114.36, trans: "bleed", transDur: 0.78, world: "macro_tokens_finale",
      cam: { z0: 1.00, z1: 1.07, x0: 0, x1: 0, y0: 0, y1: -10 },
      params: (u) => ({ mode: "cloud_highfive", progress: Math.min(1, u / 0.80) })
    },
    {
      id: "S42", start: 114.36, end: 117.10, trans: "bleed", transDur: 0.75, world: "photo_doc",
      params: (u) => ({
        u, photoKey: "handprint", focusY: 0.48, caption: "赵英俊纪念手印 · 跨时空击掌",
        secondaryKey: "q_highfive", secondaryCaption: "做朋友我没给你丢脸"
      })
    },
    {
      id: "S43", start: 117.10, end: 119.76, trans: "soft", transDur: 0.65, world: "macro_tokens_finale",
      cam: { z0: 1.00, z1: 1.06, x0: 0, x1: 0, y0: 0, y1: 0 },
      params: () => ({ mode: "guitar_case_macro" })
    },

    // ================= ACT IV: 时代归途与除夕万家灯火 (S44–S53, 01:59.76–02:27.78) =================
    // Cue 17: 02:00.25 - 02:04.90 「你说明天要走更远」（2025 复兴号高铁玻璃穹顶站时代对比！）
    {
      id: "S44", start: 119.76, end: 122.50, trans: "bleed", transDur: 0.82, world: "hsr_station_cabin",
      cam: { z0: 1.00, z1: 1.06, x0: 25, x1: -25, y0: 0, y1: -6 },
      params: (u) => ({
        mode: "dome",
        trainSlide: (1 - Math.min(1, u / 0.85)) * 220,
        chars: [
          { id: "traveler", outfit: "hsr_modern", x: 520 + u * 240, y: 862, scale: 1.62, facing: "right34", pose: "walk", expr: "calm", seedOffset: 51 }
        ]
      })
    },
    {
      id: "S45", start: 122.50, end: 125.40, trans: "cut", world: "hsr_station_cabin",
      cam: { z0: 1.18, z1: 1.24, x0: 60, x1: 30, y0: -32, y1: -42 },
      params: () => ({
        mode: "dome",
        trainSlide: 0,
        chars: [
          { id: "traveler", outfit: "hsr_modern", x: 780, y: 862, scale: 1.66, facing: "right34", pose: "wave", expr: "excited", seedOffset: 51 }
        ]
      })
    },

    // Cue 18: 02:06.30 - 02:11.10 「不想人生留下遗憾」
    {
      id: "S46", start: 125.40, end: 128.40, trans: "cut", world: "hsr_station_cabin",
      cam: { z0: 1.00, z1: 1.06, x0: 0, x1: 18, y0: 0, y1: -6 },
      params: () => ({ mode: "cabin", expr: "calm" })
    },
    {
      id: "S47", start: 128.40, end: 131.40, trans: "cut", world: "hsr_station_cabin",
      cam: { z0: 1.22, z1: 1.28, x0: 160, x1: 178, y0: -48, y1: -56 },
      params: () => ({ mode: "cabin", expr: "happy_open" })
    },

    // Cue 19: 02:12.65 - 02:18.25 「行囊装着理想与尊严」（2025 暖木排练厅 · 藏蓝西装薛与黑牛仔赵并肩！）
    {
      id: "S48", start: 131.40, end: 134.80, trans: "bokeh", transDur: 0.78, world: "rehearsal_studio",
      cam: { z0: 1.00, z1: 1.07, x0: 0, x1: 0, y0: 0, y1: -10 },
      polaroid: { key: "zhao_live", side: "right", caption: "永远热爱的舞台" },
      params: (u) => ({ showZhaoMemory: Math.min(1, u / 0.55), pose: "guitar_mic_sing", prop: "guitar_play", expr: "calm" })
    },
    {
      id: "S49", start: 134.80, end: 138.20, trans: "cut", world: "rehearsal_studio",
      cam: { z0: 1.20, z1: 1.26, x0: -95, x1: -115, y0: -38, y1: -48 },
      params: (u) => ({ showZhaoMemory: 1, pose: "adjust_glasses", prop: null, expr: "determined", progress: Math.min(1, u / 0.65) })
    },

    // Cue 20: 02:18.35 - 02:23.40 「活出个样子给自己看」
    {
      id: "S50", start: 138.20, end: 140.90, trans: "cut", world: "city_rain_commute",
      cam: { z0: 1.06, z1: 1.12, x0: -10, x1: -45, y0: -6, y1: -14 },
      params: (u) => ({
        chars: [
          { id: "traveler", outfit: "commute_trench", x: 760 + u * 300, y: 862, scale: 1.66, facing: "right34", pose: "walk", expr: "determined", seedOffset: 54 }
        ]
      })
    },
    {
      id: "S51", start: 140.90, end: 143.60, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.06, z1: 1.12, x0: -145, x1: -185, y0: -12, y1: -22 },
      params: (u) => ({ mode: "boss_tv", bossOutfit: "newyear_festive", bossPose: "wipe_tear", bossExpr: "teary", bossProg: Math.min(1, u / 0.6) })
    },
    {
      id: "S52", start: 143.60, end: 145.65, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.28, z1: 1.34, x0: -280, x1: -310, y0: -32, y1: -38 },
      params: () => ({ mode: "boss_tv", bossOutfit: "newyear_festive", bossPose: "wipe_tear", bossExpr: "teary", bossProg: 1 })
    },
    {
      id: "S53", start: 145.65, end: 147.78, trans: "bokeh", transDur: 0.72, world: "lantern_newyear",
      cam: { z0: 1.00, z1: 1.08, x0: 0, x1: 0, y0: 12, y1: -10 },
      params: (u) => ({
        chars: [
          { id: "traveler", outfit: "newyear_home", x: 760 + u * 240, y: 878, scale: 1.68, facing: "right34", pose: "walk", expr: "excited", seedOffset: 61 }
        ]
      })
    },

    // ================= ACT V: 终章大高潮、跨时空同台与永恒诺言 (S54–S76, 02:27.78–03:19.051) =================
    // Cue 21: 02:27.78 - 02:33.20 「再见 不知道哪一天」（02:27.82 全曲最燃高潮切入！）
    {
      id: "S54", start: 147.78, end: 150.50, trans: "bleed", transDur: 0.72, world: "gala_stage",
      cam: { z0: 1.06, z1: 1.00, x0: 0, x1: 0, y0: -14, y1: 4 },
      params: () => ({ raiseProg: 0, expr: "sing" })
    },
    {
      id: "S55", start: 150.50, end: 153.30, trans: "cut", world: "gala_stage",
      cam: { z0: 1.18, z1: 1.24, x0: 0, x1: 0, y0: -26, y1: -38 },
      params: () => ({ raiseProg: 0, expr: "sing_closed" })
    },

    // Cue 22: 02:33.85 - 02:39.45 「你的梦想应该早已实现」（金光中赵英俊跨时空同台弹唱奇迹！）
    {
      id: "S56", start: 153.30, end: 156.40, trans: "cut", world: "gala_stage",
      cam: { z0: 1.02, z1: 1.08, x0: 25, x1: 40, y0: -6, y1: -14 },
      params: (u) => ({ raiseProg: 0, heroX: 1095, duoVision: Math.min(1, u / 0.65), zhaoOutfit: "live_rock", expr: "sing" })
    },
    {
      id: "S57", start: 156.40, end: 159.50, trans: "bokeh", transDur: 0.68, world: "photo_doc",
      params: (u) => ({
        u, photoKey: "duo_tribute_art", focusY: 0.16, caption: "你的梦想 · 应该早已实现",
        secondaryKey: "zhao_live", secondaryCaption: "潇洒哥 · Live",
        thirdKey: "gala_wave", thirdCaption: "2025 春晚"
      })
    },

    // Cue 23: 02:40.20 - 02:46.65 「我依然能念得字正腔圆」
    {
      id: "S58", start: 159.50, end: 162.70, trans: "cut", world: "lantern_newyear",
      cam: { z0: 1.08, z1: 1.14, x0: 0, x1: -20, y0: -12, y1: -20 },
      params: () => ({
        chars: [
          { id: "traveler", outfit: "newyear_home", x: 1010, y: 878, scale: 1.72, facing: "front", pose: "wave", expr: "excited", seedOffset: 62 },
          { id: "boss", outfit: "newyear_festive", x: 1325, y: 865, scale: 1.62, facing: "left34", pose: "wave", expr: "happy_open", seedOffset: 63 }
        ]
      })
    },
    {
      id: "S59", start: 162.70, end: 166.65, trans: "cut", world: "gala_stage",
      cam: { z0: 1.14, z1: 1.22, x0: 0, x1: 0, y0: -22, y1: -34 },
      params: (u) => ({ raiseProg: Math.min(1, u / 0.45), expr: "sing_closed" })
    },

    // Cue 24: 02:46.75 - 02:51.75 「做朋友我没给你丢脸」（两代舞台跨时空弹唱实拍对照 + 铜手印！）
    {
      id: "S60", start: 166.65, end: 169.30, trans: "bleed", transDur: 0.72, world: "photo_doc",
      params: (u) => ({
        u, dualHero: true,
        photoKey: "zhao_bw_guitar", caption: "当年 · 怀抱吉他低吟",
        secondaryKey: "gala_guitar", secondaryCaption: "2025 · 带着你的吉他登台",
        thirdKey: "handprint", thirdCaption: "赵英俊手印"
      })
    },
    {
      id: "S61", start: 169.30, end: 171.85, trans: "cut", world: "gala_stage",
      cam: { z0: 1.00, z1: 1.05, x0: 20, x1: 0, y0: 0, y1: -8 },
      params: () => ({ raiseProg: 1, heroX: 1095, duoVision: 1, zhaoOutfit: "corduroy", expr: "sing_closed" })
    },

    // Cue 25: 02:52.32 - 02:59.00 「一路上再听到你的方言」（温暖蒙太奇回望！）
    {
      id: "S62", start: 171.85, end: 174.40, trans: "bokeh", transDur: 0.65, world: "station_exterior",
      cam: { z0: 1.02, z1: 1.08, x0: -40, x1: -80, y0: 0, y1: -10 },
      params: () => ({
        chars: [
          { id: "boss", outfit: "winter_shawl", x: 1620, y: 818, scale: 1.48, facing: "left34", pose: "wave", expr: "happy_open", seedOffset: 71 },
          { id: "traveler", outfit: "winter_travel", x: 1180, y: 856, scale: 1.58, facing: "right34", pose: "wave", expr: "calm", seedOffset: 72 }
        ]
      })
    },
    {
      id: "S63", start: 174.40, end: 176.80, trans: "cut", world: "hsr_station_cabin",
      cam: { z0: 1.10, z1: 1.18, x0: 85, x1: 115, y0: -25, y1: -36 },
      params: () => ({ mode: "cabin", expr: "happy_open" })
    },
    {
      id: "S64", start: 176.80, end: 179.00, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.12, z1: 1.18, x0: 0, x1: 0, y0: -22, y1: -32 },
      polaroid: { key: "studio_selfie", side: "left", caption: "干杯 · 最好的朋友" },
      params: () => ({ mode: "toast", toastProg: 1 })
    },

    // Cue 26: 02:59.10 - 03:04.20 「就当是你给我的诺言」（03:01.30 终极情感顶峰 + 赵英俊温柔微笑实拍致敬！）
    {
      id: "S65", start: 179.00, end: 181.60, trans: "bleed", transDur: 0.70, world: "gala_stage",
      cam: { z0: 1.20, z1: 1.10, x0: 0, x1: 0, y0: -32, y1: -16 },
      params: () => ({ raiseProg: 1, expr: "sing_closed" })
    },
    {
      id: "S66", start: 181.60, end: 184.20, trans: "bokeh", transDur: 0.68, world: "photo_doc",
      params: (u) => ({
        u, photoKey: "zhao_smile_blue", focusY: 0.16, caption: "就当是你给我的诺言",
        secondaryKey: "zhao_umbrella", secondaryCaption: "一直都在",
        thirdKey: "studio_selfie", thirdCaption: "最好的朋友"
      })
    },

    // ================= 尾声柔情回眸 & 03:13.20 最后重音诗意谢幕 (S67–S76, 03:04.20–03:19.051) =================
    {
      id: "S67", start: 184.20, end: 185.80, trans: "bokeh", transDur: 0.60, world: "rooftop_sunset",
      cam: { z0: 1.04, z1: 1.00, x0: 0, x1: 0, y0: -6, y1: 6 },
      params: () => ({ zhaoExpr: "happy_open", xueExpr: "calm" })
    },
    {
      id: "S68", start: 185.80, end: 187.40, trans: "cut", world: "rental_room",
      cam: { z0: 1.10, z1: 1.04, x0: 0, x1: 0, y0: -16, y1: -6 },
      params: () => ({ xueOutfit: "winter_2016", writeProg: 1.0, expr: "calm" })
    },
    {
      id: "S69", start: 187.40, end: 188.95, trans: "cut", world: "platform_train",
      cam: { z0: 1.04, z1: 1.00, x0: 0, x1: 0, y0: 0, y1: 0 },
      params: (u) => ({ trainOffset: -260 - u * 180, chars: [] })
    },
    {
      id: "S70", start: 188.95, end: 190.45, trans: "cut", world: "lantern_newyear",
      cam: { z0: 1.06, z1: 1.00, x0: 0, x1: 0, y0: -8, y1: 6 },
      params: () => ({
        chars: [
          { id: "traveler", outfit: "newyear_home", x: 960, y: 878, scale: 1.66, facing: "back", pose: "idle", expr: "calm", seedOffset: 81 }
        ]
      })
    },
    {
      id: "S71", start: 190.45, end: 191.85, trans: "cut", world: "tavern_interior",
      cam: { z0: 1.16, z1: 1.10, x0: -180, x1: -155, y0: -20, y1: -12 },
      params: () => ({ mode: "boss_tv", bossOutfit: "newyear_festive", bossPose: "idle", bossExpr: "happy_closed" })
    },
    {
      id: "S72", start: 191.85, end: 193.20, trans: "soft", transDur: 0.55, world: "gala_stage",
      cam: { z0: 1.04, z1: 1.00, x0: 0, x1: 0, y0: -6, y1: 0 },
      params: (u) => ({ raiseProg: 1 - u * 0.65, expr: "calm" })
    },
    // 03:13.20 (193.20s) 全曲最后一个重音精确落点！
    {
      id: "S73", start: 193.20, end: 194.65, trans: "bleed", transDur: 0.65, world: "macro_tokens_finale",
      cam: { z0: 1.04, z1: 1.00, x0: -40, x1: 0, y0: 0, y1: 0 },
      params: () => ({ mode: "notebook_macro" })
    },
    {
      id: "S74", start: 194.65, end: 196.10, trans: "bokeh", transDur: 0.55, world: "photo_doc",
      params: (u) => ({
        u, dualHero: true,
        photoKey: "handprint", focusY: 0.48, caption: "赵英俊纪念手印",
        secondaryKey: "duo_tribute_art", secondaryFocusY: 0.16, secondaryCaption: "替你站上春晚舞台"
      })
    },
    {
      id: "S75", start: 196.10, end: 197.60, trans: "bleed", transDur: 0.70, world: "macro_tokens_finale",
      cam: { z0: 1.02, z1: 1.00, x0: 0, x1: 0, y0: 0, y1: 0 },
      params: (u, t) => ({ mode: "end_card", localT: t - 193.20 })
    },
    {
      id: "S76", start: 197.60, end: TOTAL_DURATION, trans: "cut", world: "macro_tokens_finale",
      cam: { z0: 1.00, z1: 1.00, x0: 0, x1: 0, y0: 0, y1: 0 },
      params: (u, t) => ({ mode: "end_card", localT: t - 193.20 })
    }
  ];

  global.MVShotsV4 = {
    TOTAL_DURATION,
    SHOTS_V4
  };
  if (typeof module !== "undefined" && module.exports) module.exports = global.MVShotsV4;
})(typeof window !== "undefined" ? window : globalThis);
