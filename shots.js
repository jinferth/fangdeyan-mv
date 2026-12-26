/**
 * 《方的言 (Live)》MV 全片 76 镜数据与关键帧统一调度引擎 — shots.js
 * 100% 同步 storyboard.md & lyrics.srt（00:00.00 - 03:19.05，76 镜零误差衔接）
 * 既用于卡⑤上关键帧草图总览 storyboard.png，也可直接复用于卡⑤下完整视频渲染！
 */
(function (global) {
  "use strict";

  const SHOTS = [
    // 第一幕 · 前奏 (S01-S05)
    { id:"S01", start:"00:00.00", end:"00:03.83", shotType:"大远景", singer:"纯前奏", lyric:"", trans:"暖灯光斑匹配切", fn:"station", opt:{ phase:"night", seed:101 }, mood:"#6C9AB2" },
    { id:"S02", start:"00:03.83", end:"00:07.43", shotType:"微距特写", singer:"木吉他", lyric:"", trans:"取琴动作匹配切", fn:"backstage", opt:{ mode:"guitar_case_open", seed:102 }, mood:"#B57C47" },
    { id:"S03", start:"00:07.43", end:"00:10.89", shotType:"侧颜中近景", singer:"钢琴入", lyric:"", trans:"起身背琴动作切", fn:"backstage", opt:{ mode:"desk_prep", slung:false, seed:103 }, mood:"#D9A96A" },
    { id:"S04", start:"00:10.89", end:"00:13.77", shotType:"过肩中景", singer:"前奏渐轻", lyric:"", trans:"水彩暖光圈漫晕", fn:"backstage", opt:{ mode:"desk_prep", slung:true, seed:104 }, mood:"#D49E5E" },
    { id:"S05", start:"00:13.77", end:"00:15.96", shotType:"微距空镜", singer:"最深静默", lyric:"", trans:"窗格前景穿镜切", fn:"tavern", opt:{ mode:"window_peek", seed:105 }, mood:"#8CB6C8" },

    // 第二幕 · 主歌 1 (S06-S21)
    { id:"S06", start:"00:15.96", end:"00:18.87", shotType:"门框中景", singer:"薛之谦", lyric:"车站曾经是小酒馆", trans:"步履动势拉升切", fn:"tavern", opt:{ mode:"entrance", seed:106 }, mood:"#DDA86B" },
    { id:"S07", start:"00:18.87", end:"00:21.48", shotType:"斜俯大景", singer:"薛之谦", lyric:"车站曾经是小酒馆", trans:"走位停步推近切", fn:"tavern", opt:{ mode:"overview", seed:107 }, mood:"#C99B6C" },
    { id:"S08", start:"00:21.48", end:"00:24.29", shotType:"双人中景", singer:"薛之谦", lyric:"有缘拼桌在你对面", trans:"落座动作匹配切", fn:"tavern", opt:{ mode:"table", xueStanding:true, zhaoAction:"talk_gesture", xueAction:"idle", xueExpr:"shy", seed:108 }, mood:"#E3B06E" },
    { id:"S09", start:"00:24.29", end:"00:27.79", shotType:"对称中近景", singer:"薛之谦", lyric:"有缘拼桌在你对面", trans:"热气引导切入", fn:"tavern", opt:{ mode:"table", zhaoAction:"sit_table", xueAction:"sit_table", seed:109 }, mood:"#E8B974" },
    { id:"S10", start:"00:27.79", end:"00:30.65", shotType:"中近景", singer:"薛之谦", lyric:"你说的话总是要转弯", trans:"对话视线反打切", fn:"tavern", opt:{ mode:"table_zhao", zhaoAction:"talk_gesture", zhaoExpr:"happy", curvedSteam:true, seed:110 }, mood:"#EAB970" },
    { id:"S11", start:"00:30.65", end:"00:33.52", shotType:"反打中近景", singer:"薛之谦", lyric:"你说的话总是要转弯", trans:"列车掠光扫镜切", fn:"tavern", opt:{ mode:"table_xue", xueAction:"adjust_glasses", xueExpr:"calm", seed:111 }, mood:"#E3B06C" },
    { id:"S12", start:"00:33.52", end:"00:36.48", shotType:"双人窗侧", singer:"薛之谦", lyric:"听不清姓方还是姓范", trans:"俯身靠窗动作切", fn:"tavern", opt:{ mode:"table", zhaoAction:"talk_gesture", xueAction:"tilt_head_listen", xueExpr:"surprised", trainFlash:true, trainShift:120, seed:112 }, mood:"#E7BE78" },
    { id:"S13", start:"00:36.48", end:"00:39.98", shotType:"窗面特写", singer:"薛之谦", lyric:"听不清姓方还是姓范", trans:"对焦后移转切", fn:"tavern", opt:{ mode:"window_fang", seed:113 }, mood:"#B5CBD4" },
    { id:"S14", start:"00:39.98", end:"00:42.95", shotType:"3/4侧近景", singer:"薛之谦", lyric:"你说明天要走更远", trans:"视线落地俯拍切", fn:"tavern", opt:{ mode:"table_zhao", zhaoFacing:"left", zhaoAction:"point_far", zhaoExpr:"determined", seed:114 }, mood:"#D4A56D" },
    { id:"S15", start:"00:42.95", end:"00:46.28", shotType:"微距俯拍", singer:"薛之谦", lyric:"你说明天要走更远", trans:"热气白雾漫过切", fn:"tavern", opt:{ mode:"ticket_macro", seed:115 }, mood:"#C99259" },
    { id:"S16", start:"00:46.28", end:"00:49.05", shotType:"舞台近景", singer:"薛之谦", lyric:"不想人生留下遗憾", trans:"暖金光点匹配切", fn:"stage", opt:{ cam:"closeup_front", intensity:0.48, action:"mic_close_eyes", prop:"mic_stand", expr:"singing", seed:116 }, mood:"#9E4D3E" },
    { id:"S17", start:"00:49.05", end:"00:52.16", shotType:"双人中近景", singer:"薛之谦", lyric:"不想人生留下遗憾", trans:"落杯下沉动作切", fn:"tavern", opt:{ mode:"table", zhaoAction:"cheers", zhaoProp:"wine_cup", zhaoExpr:"determined", xueAction:"cheers", xueProp:"wine_cup", xueExpr:"determined", seed:117 }, mood:"#E4AE63" },
    { id:"S18", start:"00:52.16", end:"00:55.08", shotType:"行囊微距", singer:"薛之谦", lyric:"行囊装着理想与尊严", trans:"提包起身动作切", fn:"tavern", opt:{ mode:"bag_macro", seed:118 }, mood:"#B38452" },
    { id:"S19", start:"00:55.08", end:"00:57.98", shotType:"双人纵深", singer:"薛之谦", lyric:"行囊装着理想与尊严", trans:"抬头挺身动作切", fn:"tavern", opt:{ mode:"stand_pack", seed:119 }, mood:"#CC965E" },
    { id:"S20", start:"00:57.98", end:"01:01.08", shotType:"舞台微仰", singer:"薛之谦", lyric:"活出个样子给自己看", trans:"光尘化雪元素切", fn:"stage", opt:{ cam:"closeup_front", intensity:0.62, action:"mic_sing_stand", prop:"mic_stand", expr:"determined", seed:120 }, mood:"#B54A3A" },
    { id:"S21", start:"01:01.08", end:"01:04.12", shotType:"双排纵深", singer:"薛之谦", lyric:"活出个样子给自己看", trans:"前景旅人扫镜", fn:"platform", opt:{ mode:"walk_crowd", seed:121 }, mood:"#6C96AB" },

    // 静默停顿 1 (S22-S23)
    { id:"S22", start:"01:04.12", end:"01:06.32", shotType:"灶台微距", singer:"停顿间隙", lyric:"", trans:"端面落桌动作切", fn:"tavern", opt:{ mode:"noodle_stove", seed:122 }, mood:"#DDA65C" },
    { id:"S23", start:"01:06.32", end:"01:08.18", shotType:"出租屋热面", singer:"异乡烟火", lyric:"", trans:"踩轻鼓首拍拉远", fn:"city", opt:{ mode:"rental_room", seed:123 }, mood:"#E0AF6C" },

    // 第三幕 · 预副歌 (S24-S32)
    { id:"S24", start:"01:08.18", end:"01:11.12", shotType:"三人群像", singer:"薛之谦", lyric:"吃饭 你家乡怎么念", trans:"低头落笔动作切", fn:"tavern", opt:{ mode:"table", showBoss:true, noodles:true, xueAction:"eat_noodles", xueProp:"chopsticks", zhaoAction:"sit_table", seed:124 }, mood:"#EBC075" },
    { id:"S25", start:"01:11.12", end:"01:14.10", shotType:"侧面写字", singer:"薛之谦", lyric:"吃饭 你家乡怎么念", trans:"抬头夹面动作切", fn:"tavern", opt:{ mode:"table_xue", notebook:true, noodles:true, xueAction:"desk_write", xueProp:"pen_notebook", xueExpr:"calm", seed:125 }, mood:"#E2B16B" },
    { id:"S26", start:"01:14.10", end:"01:16.44", shotType:"近景特写", singer:"薛之谦", lyric:"学得地道我就与那儿有关", trans:"笑声反应拉远切", fn:"tavern", opt:{ mode:"table_xue", noodles:true, xueScale:3.22, xueY:985, xueAction:"blow_noodles", xueProp:"chopsticks", xueExpr:"shy", seed:126 }, mood:"#ECB972" },
    { id:"S27", start:"01:16.44", end:"01:19.55", shotType:"四人群像", singer:"薛之谦", lyric:"学得地道我就与那儿有关", trans:"提壶动作匹配切", fn:"tavern", opt:{ mode:"table", showBoss:true, showTraveler:true, noodles:true, zhaoAction:"pat_shoulder", xueAction:"sit_table", seed:127 }, mood:"#F0C378" },
    { id:"S28", start:"01:19.55", end:"01:22.70", shotType:"斟酒中近景", singer:"薛之谦", lyric:"再斟满不觉已天色将晚", trans:"举杯拉远交锋切", fn:"tavern", opt:{ mode:"table", dusk:0.5, zhaoAction:"pour_wine", zhaoProp:"wine_pot", xueAction:"sit_table", seed:128 }, mood:"#DC9C66" },
    { id:"S29", start:"01:22.70", end:"01:25.28", shotType:"冷暖宽景", singer:"薛之谦", lyric:"再斟满不觉已天色将晚", trans:"峰值暖光匹配切", fn:"tavern", opt:{ mode:"table", wide:true, dusk:0.9, clockOutside:true, zhaoAction:"cheers", zhaoProp:"wine_cup", xueAction:"cheers", xueProp:"wine_cup", seed:129 }, mood:"#B58668" },
    { id:"S30", start:"01:25.28", end:"01:26.78", shotType:"峰值特写", singer:"薛之谦", lyric:"再斟满不觉已天色将晚", trans:"暖光匹配车厢灯", fn:"stage", opt:{ cam:"closeup_front", intensity:0.78, scale:3.38, y:1035, action:"mic_sing_stand", prop:"mic_stand", expr:"singing", seed:130 }, mood:"#C9533E" },
    { id:"S31", start:"01:26.78", end:"01:29.57", shotType:"车门中远景", singer:"薛之谦", lyric:"挥挥手就当万语千言", trans:"挥手视线反打切", fn:"platform", opt:{ mode:"train_door_wave", seed:131 }, mood:"#7094A8" },
    { id:"S32", start:"01:29.57", end:"01:32.16", shotType:"反打中近景", singer:"薛之谦", lyric:"挥挥手就当万语千言", trans:"列车白汽扫镜", fn:"platform", opt:{ mode:"platform_wave", seed:132 }, mood:"#6C93A8" },

    // 第四幕 · 副歌 1 (S33-S40)
    { id:"S33", start:"01:32.16", end:"01:35.27", shotType:"纵深远景", singer:"薛之谦", lyric:"再见 不知道哪一天", trans:"尾灯光点漫晕切", fn:"platform", opt:{ mode:"train_depart", seed:133 }, mood:"#577C91" },
    { id:"S34", start:"01:35.27", end:"01:38.71", shotType:"舞台克制", singer:"薛之谦", lyric:"再见 不知道哪一天", trans:"波浪回忆框浮现", fn:"stage", opt:{ cam:"closeup_front", intensity:0.52, action:"mic_sing_stand", prop:"mic_stand", expr:"sad", seed:134 }, mood:"#85453A" },
    { id:"S35", start:"01:38.71", end:"01:41.75", shotType:"暖框画中画", singer:"薛之谦", lyric:"你的梦想应该早已实现", trans:"框内平稳推近", fn:"rooftop", opt:{ zoom:1.0, seed:135 }, mood:"#E8B884" },
    { id:"S36", start:"01:41.75", end:"01:44.56", shotType:"回忆双人近", singer:"薛之谦", lyric:"你的梦想应该早已实现", trans:"水彩框边褪散切", fn:"rooftop", opt:{ zoom:1.38, seed:136 }, mood:"#F0C38A" },
    { id:"S37", start:"01:44.56", end:"01:48.04", shotType:"后台书桌", singer:"薛之谦", lyric:"我依然能念得字正腔圆", trans:"合本抬头动作切", fn:"backstage", opt:{ mode:"mirror_desk", close:false, seed:137 }, mood:"#DFB274" },
    { id:"S38", start:"01:48.04", end:"01:51.15", shotType:"微表情特写", singer:"薛之谦", lyric:"我依然能念得字正腔圆", trans:"手撕水彩分屏", fn:"backstage", opt:{ mode:"mirror_desk", close:true, seed:138 }, mood:"#E5BA7E" },
    { id:"S39", start:"01:51.15", end:"01:54.25", shotType:"左右分屏", singer:"薛之谦", lyric:"做朋友我没给你丢脸", trans:"右屏扩张合拢切", fn:"split", opt:{ seed:139 }, mood:"#AD9A86" },
    { id:"S40", start:"01:54.25", end:"01:56.52", shotType:"舞台含泪笑", singer:"薛之谦", lyric:"做朋友我没给你丢脸", trans:"视线同高软切", fn:"stage", opt:{ cam:"closeup_front", intensity:0.65, action:"mic_sing_stand", prop:"mic_stand", expr:"teary_smile", seed:140 }, mood:"#B54A3C" },

    // 静默停顿 2 (S41-S42)
    { id:"S41", start:"01:56.52", end:"01:59.06", shotType:"候场桌彩蛋", singer:"钢琴收束", lyric:"", trans:"起身推门动势切", fn:"backstage", opt:{ mode:"hole_desk", excited:true, seed:141 }, mood:"#E2B778" },
    { id:"S42", start:"01:59.06", end:"02:00.25", shotType:"光缝剪影", singer:"谷底蓄势", lyric:"", trans:"光缝穿门踩鼓切", fn:"backstage", opt:{ mode:"door_reveal", seed:142 }, mood:"#D48148" },

    // 第五幕 · 主歌 2 (S43-S51)
    { id:"S43", start:"02:00.25", end:"02:02.25", shotType:"走廊跟拍", singer:"薛之谦", lyric:"你说明天要走更远", trans:"向右动势匹配切", fn:"city", opt:{ mode:"corridor", seed:143 }, mood:"#8F5841" },
    { id:"S44", start:"02:02.25", end:"02:05.30", shotType:"高铁大远景", singer:"薛之谦", lyric:"你说明天要走更远", trans:"前景旅人扫镜", fn:"city", opt:{ mode:"hsr_plaza", seed:144 }, mood:"#9BC0D1" },
    { id:"S45", start:"02:05.30", end:"02:08.32", shotType:"站台看票", singer:"薛之谦", lyric:"不想人生留下遗憾", trans:"抬头提速动势切", fn:"city", opt:{ mode:"hsr_ticket", seed:145 }, mood:"#A9CAD8" },
    { id:"S46", start:"02:08.32", end:"02:11.47", shotType:"侧颜跟拍", singer:"薛之谦", lyric:"不想人生留下遗憾", trans:"侧台立柱扫镜", fn:"city", opt:{ mode:"corridor_close", seed:146 }, mood:"#9B573F" },
    { id:"S47", start:"02:11.47", end:"02:13.74", shotType:"清晨酒馆", singer:"薛之谦", lyric:"行囊装着理想与尊严", trans:"扬手→扫弦动作切", fn:"city", opt:{ mode:"morning_shop", seed:147 }, mood:"#E3BA7D" },
    { id:"S48", start:"02:13.74", end:"02:16.12", shotType:"排练室闪回", singer:"薛之谦", lyric:"行囊装着理想与尊严", trans:"蓝吉他实体匹配", fn:"city", opt:{ mode:"rehearsal_room", seed:148 }, mood:"#CF9A5E" },
    { id:"S49", start:"02:16.12", end:"02:18.39", shotType:"侧幕特写", singer:"薛之谦", lyric:"行囊装着理想与尊严", trans:"跨步登台动作切", fn:"stage", opt:{ cam:"closeup_front", intensity:0.78, facing:"right", action:"mic_sing_hand", prop:"mic_hand", expr:"determined", seed:149 }, mood:"#C44E3A" },
    { id:"S50", start:"02:18.39", end:"02:20.70", shotType:"登台步姿", singer:"薛之谦", lyric:"活出个样子给自己看", trans:"走位站定绕背切", fn:"stage", opt:{ cam:"side_walk", intensity:0.82, seed:150 }, mood:"#BE4838" },
    { id:"S51", start:"02:20.70", end:"02:23.40", shotType:"后背仰拍", singer:"薛之谦", lyric:"活出个样子给自己看", trans:"追光仰摇直切", fn:"stage", opt:{ cam:"back_low", intensity:0.86, seed:151 }, mood:"#B8523A" },

    // 第六幕 · 电吉他过门 3D 转身 (S52-S54)
    { id:"S52", start:"02:23.40", end:"02:24.94", shotType:"乐队爆发", singer:"过门单帧峰", lyric:"", trans:"吊镲单帧峰值切", fn:"stage", opt:{ cam:"band_tier", intensity:1.0, seed:152 }, mood:"#E09648" },
    { id:"S53", start:"02:24.94", end:"02:26.45", shotType:"3D转身90°", singer:"电吉他过门", lyric:"", trans:"无切点3D连续推近", fn:"stage", opt:{ cam:"turn3d", turnAngle:90, intensity:0.95, seed:153 }, mood:"#DC7A42" },
    { id:"S54", start:"02:26.45", end:"02:27.78", shotType:"3D转身180°", singer:"军鼓滚奏", lyric:"", trans:"全曲顶峰骤拉切", fn:"stage", opt:{ cam:"turn3d", turnAngle:175, intensity:1.0, seed:154 }, mood:"#E68A48" },

    // 第七幕 · 副歌 2 巅峰与击掌 (S55-S63)
    { id:"S55", start:"02:27.78", end:"02:30.71", shotType:"春晚全景", singer:"薛之谦", lyric:"再见 不知道哪一天", trans:"举手动作推近切", fn:"stage", opt:{ cam:"wide_epic", intensity:1.0, seed:155 }, mood:"#E89C4E" },
    { id:"S56", start:"02:30.71", end:"02:33.79", shotType:"举手致意", singer:"薛之谦", lyric:"再见 不知道哪一天", trans:"落手护琴扫弦切", fn:"stage", opt:{ cam:"closeup_front", intensity:0.96, scale:3.05, y:995, action:"mic_raise_hand", prop:"mic_hand", expr:"singing", seed:156 }, mood:"#DF6842" },
    { id:"S57", start:"02:33.79", end:"02:36.82", shotType:"立麦扫弦", singer:"薛之谦", lyric:"你的梦想应该早已实现", trans:"追光入画微摇", fn:"stage", opt:{ cam:"medium_front", intensity:0.98, warmSunLed:true, seed:157 }, mood:"#E4944E" },
    { id:"S58", start:"02:36.82", end:"02:39.92", shotType:"双人圆梦", singer:"薛之谦", lyric:"你的梦想应该早已实现", trans:"节拍推紧特写切", fn:"stage", opt:{ cam:"duet_right", intensity:1.0, warmSunLed:true, seed:158 }, mood:"#EFA856" },
    { id:"S59", start:"02:39.92", end:"02:42.68", shotType:"泪光特写", singer:"薛之谦", lyric:"我依然能念得字正腔圆", trans:"屏幕画框拉出切", fn:"stage", opt:{ cam:"closeup_front", intensity:0.95, scale:3.55, y:1060, action:"mic_sing_stand", prop:"mic_stand", expr:"teary_smile", seed:159 }, mood:"#D45B42" },
    { id:"S60", start:"02:42.68", end:"02:44.94", shotType:"电视拭泪", singer:"薛之谦", lyric:"我依然能念得字正腔圆", trans:"笑泪暖光视线切", fn:"tavern", opt:{ mode:"tv_watch", seed:160 }, mood:"#D99E60" },
    { id:"S61", start:"02:44.94", end:"02:46.75", shotType:"高铁跟唱", singer:"薛之谦", lyric:"我依然能念得字正腔圆", trans:"窗外烟火金光切", fn:"city", opt:{ mode:"hsr_cabin", seed:161 }, mood:"#C99B6B" },
    { id:"S62", start:"02:46.75", end:"02:49.56", shotType:"跨时空击掌", singer:"薛之谦", lyric:"做朋友我没给你丢脸", trans:"击掌余波微推近", fn:"stage", opt:{ cam:"high_five", intensity:1.0, warmSunLed:true, seed:162 }, mood:"#F5BF62" },
    { id:"S63", start:"02:49.56", end:"02:52.26", shotType:"双人泪笑", singer:"薛之谦", lyric:"做朋友我没给你丢脸", trans:"金屑化灯笼暖雪", fn:"stage", opt:{ cam:"high_five_close", intensity:0.98, warmSunLed:true, seed:163 }, mood:"#F2B55C" },

    // 第八幕 · 尾声点题 (S64-S68)
    { id:"S64", start:"02:52.26", end:"02:54.56", shotType:"灯笼老街", singer:"薛之谦", lyric:"一路上再听到你的方言", trans:"前景红灯笼扫镜", fn:"city", opt:{ mode:"lantern_street", seed:164 }, mood:"#D66E4C" },
    { id:"S65", start:"02:54.56", end:"02:56.85", shotType:"侧身仰拍", singer:"薛之谦", lyric:"一路上再听到你的方言", trans:"180°弧绕背反打", fn:"stage", opt:{ cam:"side_guitar", intensity:1.0, warmSunLed:true, seed:165 }, mood:"#E28848" },
    { id:"S66", start:"02:56.85", end:"02:59.12", shotType:"星海反向", singer:"薛之谦", lyric:"一路上再听到你的方言", trans:"星海回推主唱切", fn:"stage", opt:{ cam:"audience_reverse", intensity:1.0, seed:166 }, mood:"#EBAC54" },
    { id:"S67", start:"02:59.12", end:"03:01.46", shotType:"诺言高光", singer:"薛之谦", lyric:"就当是你给我的诺言", trans:"举手释放高空拉", fn:"stage", opt:{ cam:"closeup_front", intensity:1.0, scale:3.22, y:1015, action:"climax_belt", prop:"mic_hand", expr:"teary_smile", seed:167 }, mood:"#DF6844" },
    { id:"S68", start:"03:01.46", end:"03:04.20", shotType:"高空俯摇", singer:"薛之谦", lyric:"就当是你给我的诺言", trans:"落屑跟随下摇切", fn:"stage", opt:{ cam:"overhead_confetti", intensity:1.0, warmSunLed:true, seed:168 }, mood:"#F2BC60" },

    // 第九幕 · 尾奏重音定格与闭环余韵 (S69-S76)
    { id:"S69", start:"03:04.20", end:"03:06.85", shotType:"乐队致意", singer:"强尾奏", lyric:"", trans:"抚琴转正鞠躬切", fn:"stage", opt:{ cam:"side_guitar", action:"guitar_solo", expr:"happy", intensity:0.94, seed:169 }, mood:"#DF8C4A" },
    { id:"S70", start:"03:06.85", end:"03:09.16", shotType:"深躬致谢", singer:"尾奏收束", lyric:"", trans:"起身视线右摇", fn:"stage", opt:{ cam:"bow", intensity:0.86, seed:170 }, mood:"#CC7C48" },
    { id:"S71", start:"03:09.16", end:"03:11.80", shotType:"空吉他架", singer:"蓄力留白", lyric:"", trans:"保留光柱拉远", fn:"stage", opt:{ cam:"empty_stand", intensity:0.82, seed:171 }, mood:"#B5864D" },
    { id:"S72", start:"03:11.80", end:"03:13.20", shotType:"重音定格", singer:"最后重音", lyric:"", trans:"定格→暖光溶场", fn:"stage", opt:{ cam:"freeze_final", intensity:0.98, warmSunLed:true, seed:172 }, mood:"#F0BC64" },
    { id:"S73", start:"03:13.20", end:"03:15.40", shotType:"黎明大景", singer:"弦乐掌声", lyric:"", trans:"稳步推窗连续切", fn:"station", opt:{ phase:"dawn", seed:173 }, mood:"#E9C99B" },
    { id:"S74", start:"03:15.40", end:"03:17.20", shotType:"晨光窗影", singer:"掌声持续", lyric:"", trans:"暖灯光圈逆匹配", fn:"tavern", opt:{ mode:"dawn_window", seed:174 }, mood:"#EED2A1" },
    { id:"S75", start:"03:17.20", end:"03:18.35", shotType:"静物闭环", singer:"掌声渐弱", lyric:"", trans:"水彩褪色留纸", fn:"backstage", opt:{ mode:"guitar_case_closed", seed:175 }, mood:"#C9965F" },
    { id:"S76", start:"03:18.35", end:"03:19.05", shotType:"绘本封底", singer:"余韵完结", lyric:"", trans:"全片留白落幕", fn:"endcard", opt:{ seed:176 }, mood:"#F4EFE4" }
  ];

  function renderShot(ctx, index, opts) {
    opts = opts || {};
    const s = SHOTS[index];
    if (!s) return;
    const o = Object.assign({}, s.opt, {
      t: opts.t || 0,
      u: opts.u != null ? opts.u : 1.0,
      beatPhase: opts.beatPhase != null ? opts.beatPhase : 0
    });

    ctx.save();
    if (s.fn === "station") MVScenes.drawStationExterior(ctx, o);
    else if (s.fn === "backstage") MVScenes.drawBackstage(ctx, o);
    else if (s.fn === "tavern") MVScenes.drawTavernInterior(ctx, o);
    else if (s.fn === "platform") MVScenes.drawPlatformSnow(ctx, o);
    else if (s.fn === "rooftop") MVScenes.drawRooftopMemory(ctx, o);
    else if (s.fn === "city") MVScenes.drawCityAndTravel(ctx, o);
    else if (s.fn === "stage") MVScenes.drawGalaStage(ctx, o);
    else if (s.fn === "split") MVScenes.drawSplitScreen(ctx, o);
    else if (s.fn === "endcard") MVScenes.drawEndCard(ctx, o);

    // 全局冷压水彩纸纹正片叠底（统一单画布纸纹随整幅画面融为一体）
    if (opts.skipPaper !== true) {
      MVScenes.applyPaperGrain(ctx, opts.paperAlpha != null ? opts.paperAlpha : 0.36);
    }

    // 草图校验模式：叠加 120px 底部字幕安全区虚线与真实字幕位置预览！
    if (opts.showSubtitleSafe) {
      MVScenes.drawSubtitleSafeOverlay(ctx, s.lyric);
    }
    ctx.restore();
  }

  const MVShots = { SHOTS: SHOTS, renderShot: renderShot };
  if (typeof module !== "undefined" && module.exports) module.exports = MVShots;
  global.MVShots = MVShots;
})(typeof window !== "undefined" ? window : globalThis);
