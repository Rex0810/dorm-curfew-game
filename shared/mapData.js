/**
 * 青楓高中・午夜全區大宿舍樓 3.0（146 格宏偉校園地圖｜對齊實體桌遊 148 格規模）
 *
 * 非對稱戰術空間設計：
 * - 【對宿管有利的寬廣／長直視線區】
 *   ・中央露天中庭（13 格超大廣場）：穿越最快，但宿管跨入一格即看光全場！
 *   ・北／南棟主長廊（各分 2 段超長 7 格直廊）與東西長廊（各 5 格）
 *   ・學生餐廳主廳（5 格）、頂樓露台主區（5 格）
 * - 【對學生有利的多隔間／暗道躲藏區】
 *   ・西棟暗道連通：福利社布簾後倉 ↔ 保健病床布簾 ↔ 社團漫畫暗角（避開大走廊！）
 *   ・東棟暗道連通：電腦機房布簾 ↔ 教務檔案隔間 ↔ 圖書館書架深處
 *   ・中庭 3 格花圃樹叢、3 格曬衣布簾、左右雙段陰影迴廊、南棟雙區體育器材迷宮
 */

export const MAP_WIDTH = 2200;
export const MAP_HEIGHT = 1620;

export const ZONES = {
  // ===== 北棟 6 間學生寢室（安全區）=====
  dorm_1: { id: 'dorm_1', name: '101 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 24, y: 20, w: 284, h: 146 } },
  dorm_2: { id: 'dorm_2', name: '102 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 344, y: 20, w: 284, h: 146 } },
  dorm_3: { id: 'dorm_3', name: '103 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 664, y: 20, w: 284, h: 146 } },
  dorm_4: { id: 'dorm_4', name: '104 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 1252, y: 20, w: 284, h: 146 } },
  dorm_5: { id: 'dorm_5', name: '105 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 1572, y: 20, w: 284, h: 146 } },
  dorm_6: { id: 'dorm_6', name: '106 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 1892, y: 20, w: 284, h: 146 } },

  // ===== 北棟主長廊（2 大超長 7 格視線區｜宿管優勢！）=====
  hall_nw: { id: 'hall_nw', name: '北主長廊・西（7格開闊）', kind: 'hall', rect: { x: 24, y: 184, w: 1066, h: 104 } },
  hall_ne: { id: 'hall_ne', name: '北主長廊・東（7格開闊）', kind: 'hall', rect: { x: 1110, y: 184, w: 1066, h: 104 } },

  // ===== 東西側外長廊（各分北 5 格 / 南 5 格）=====
  hall_wn: { id: 'hall_wn', name: '西側長廊・北（5格）', kind: 'hall', rect: { x: 392, y: 306, w: 112, h: 460 } },
  hall_ws: { id: 'hall_ws', name: '西側長廊・南（5格）', kind: 'hall', rect: { x: 392, y: 786, w: 112, h: 472 } },
  hall_en: { id: 'hall_en', name: '東側長廊・北（5格）', kind: 'hall', rect: { x: 1696, y: 306, w: 112, h: 460 } },
  hall_es: { id: 'hall_es', name: '東側長廊・南（5格）', kind: 'hall', rect: { x: 1696, y: 786, w: 112, h: 472 } },

  // ===== 西棟複合房間群（含獨立布簾暗道｜學生優勢！）=====
  snack: { id: 'snack', name: '福利社大賣場', kind: 'wish', image: '/assets/scene_snack.jpg', rect: { x: 24, y: 306, w: 348, h: 204 } },
  snack_back: { id: 'snack_back', name: '福利社布簾後倉', kind: 'cover', rect: { x: 24, y: 516, w: 348, h: 92 } },

  infirmary: { id: 'infirmary', name: '西棟保健室', kind: 'key_alcove', rect: { x: 204, y: 622, w: 168, h: 280 } },
  inf_curt: { id: 'inf_curt', name: '病床簾幕隔間', kind: 'cover', rect: { x: 24, y: 622, w: 172, h: 280 } },

  club: { id: 'club', name: '社團活動大廳', kind: 'wish', image: '/assets/scene_club.jpg', rect: { x: 204, y: 916, w: 168, h: 342 } },
  club_nook: { id: 'club_nook', name: '漫畫櫃布簾暗角', kind: 'cover', rect: { x: 24, y: 916, w: 172, h: 342 } },

  // ===== 東棟複合房間群（含獨立布簾暗道｜學生優勢！）=====
  pc_lab: { id: 'pc_lab', name: '電腦教室大廳', kind: 'wish', image: '/assets/scene_pc.jpg', rect: { x: 1828, y: 306, w: 348, h: 204 } },
  pc_srv: { id: 'pc_srv', name: '機房布簾隔間', kind: 'cover', rect: { x: 1828, y: 516, w: 348, h: 92 } },

  archive: { id: 'archive', name: '東棟教務檔案室', kind: 'key_alcove', rect: { x: 1828, y: 622, w: 168, h: 280 } },
  arc_vault: { id: 'arc_vault', name: '檔案櫃布簾深處', kind: 'cover', rect: { x: 2004, y: 622, w: 172, h: 280 } },

  library: { id: 'library', name: '圖書閱覽大廳', kind: 'wish', image: '/assets/scene_library.jpg', rect: { x: 1828, y: 916, w: 168, h: 342 } },
  lib_stack: { id: 'lib_stack', name: '書架布簾秘密區', kind: 'cover', rect: { x: 2004, y: 916, w: 172, h: 342 } },

  // ===== 中央上層：宿管值班大樓（5 格）+ 東西鑰匙室（各 3 格）=====
  key_w: { id: 'key_w', name: '西側鑰匙管理間', kind: 'key_alcove', rect: { x: 522, y: 306, w: 282, h: 196 } },
  office: { id: 'office', name: '宿管值班總部（5格）', kind: 'office', image: '/assets/scene_office.jpg', rect: { x: 822, y: 306, w: 556, h: 196 } },
  key_e: { id: 'key_e', name: '東側信箱管理間', kind: 'key_alcove', rect: { x: 1396, y: 306, w: 282, h: 196 } },

  // ===== 中庭左右雙段陰影迴廊（學生迂迴走廊）=====
  cloister_wn: { id: 'cloister_wn', name: '西迴廊・北', kind: 'hall', rect: { x: 522, y: 520, w: 136, h: 376 } },
  cloister_ws: { id: 'cloister_ws', name: '西迴廊・南', kind: 'hall', rect: { x: 522, y: 912, w: 136, h: 346 } },
  cloister_en: { id: 'cloister_en', name: '東迴廊・北', kind: 'hall', rect: { x: 1542, y: 520, w: 136, h: 376 } },
  cloister_es: { id: 'cloister_es', name: '東迴廊・南', kind: 'hall', rect: { x: 1542, y: 912, w: 136, h: 346 } },

  // ===== 中央超大型露天中庭（13 格宿管超級開闊區！）+ 雙 3 格樹叢／曬衣掩護島 =====
  yard: { id: 'yard', name: '中央大中庭廣場（13格開闊）', kind: 'yard', image: '/assets/scene_courtyard.jpg', rect: { x: 676, y: 520, w: 848, h: 738 } },
  bush: { id: 'bush', name: '花圃樹叢島（3格掩護）', kind: 'cover', rect: { x: 692, y: 984, w: 244, h: 256 } },
  rack: { id: 'rack', name: '曬衣布簾島（3格掩護）', kind: 'cover', rect: { x: 1264, y: 984, w: 244, h: 256 } },

  // ===== 南棟主長廊（2 大超長 7 格視線區｜宿管優勢！）=====
  hall_sw: { id: 'hall_sw', name: '南主長廊・西（7格開闊）', kind: 'hall', rect: { x: 24, y: 1276, w: 1066, h: 104 } },
  hall_se: { id: 'hall_se', name: '南主長廊・東（7格開闊）', kind: 'hall', rect: { x: 1110, y: 1276, w: 1066, h: 104 } },

  // ===== 南棟 3 大多格區域（大開闊主廳 + 布簾後倉 + 中央器材迷宮）=====
  cafeteria: { id: 'cafeteria', name: '學生餐廳大廳（5格）', kind: 'wish', image: '/assets/scene_cafeteria.jpg', rect: { x: 246, y: 1398, w: 468, h: 202 } },
  cafe_pantry: { id: 'cafe_pantry', name: '餐廳布簾冷凍庫', kind: 'cover', rect: { x: 24, y: 1398, w: 214, h: 202 } },

  gym_w: { id: 'gym_w', name: '體育器材迷宮・西', kind: 'cover', rect: { x: 732, y: 1398, w: 358, h: 202 } },
  gym_e: { id: 'gym_e', name: '體育器材迷宮・東', kind: 'cover', rect: { x: 1110, y: 1398, w: 358, h: 202 } },

  rooftop: { id: 'rooftop', name: '頂樓大露台（5格）', kind: 'wish', image: '/assets/scene_rooftop.jpg', rect: { x: 1486, y: 1398, w: 468, h: 202 } },
  roof_tank: { id: 'roof_tank', name: '頂樓水塔布簾角', kind: 'cover', rect: { x: 1962, y: 1398, w: 214, h: 202 } }
};

// 6 把不同顏色的專屬鑰匙（各自藏在獨特戰術位置！）
export const KEYS = [
  { id: 'key_red', nodeId: 'KW2', name: '紅鑰匙', locationName: '西側鑰匙管理間', color: '#ef4444', bg: '#7f1d1d' },
  { id: 'key_blue', nodeId: 'KE2', name: '藍鑰匙', locationName: '東側信箱管理間', color: '#3b82f6', bg: '#1e3a8a' },
  { id: 'key_yellow', nodeId: 'YARD_C', name: '黃鑰匙', locationName: '大中庭中央噴水池', color: '#eab308', bg: '#713f12' },
  { id: 'key_green', nodeId: 'INF_C1', name: '綠鑰匙', locationName: '保健室病床簾幕', color: '#22c55e', bg: '#14532d' },
  { id: 'key_purple', nodeId: 'ARC_V1', name: '紫鑰匙', locationName: '檔案室布簾深處', color: '#a855f7', bg: '#581c87' },
  { id: 'key_orange', nodeId: 'SH7', name: '橘鑰匙', locationName: '南主長廊中央櫃', color: '#f97316', bg: '#7c2d12' }
];

// 6 種固定違禁品任務（藏在各館深處！）
export const WISHES = [
  { id: 'snack', nodeId: 'SNK4', roomName: '福利社', itemName: '限量宵夜泡麵', name: '福利社・限量宵夜泡麵', icon: '🍜' },
  { id: 'club', nodeId: 'CLB_N2', roomName: '社團活動室', itemName: '被沒收的漫畫', name: '社團活動室・被沒收的漫畫', icon: '📚' },
  { id: 'cafeteria', nodeId: 'CAFE_P1', roomName: '學生餐廳冷凍庫', itemName: '宵夜冰布丁', name: '學生餐廳冷凍庫・宵夜冰布丁', icon: '🍮' },
  { id: 'rooftop', nodeId: 'ROOF_T1', roomName: '頂樓水塔觀星角', itemName: '午夜觀星望遠鏡', name: '頂樓水塔觀星角・午夜觀星望遠鏡', icon: '🌠' },
  { id: 'library', nodeId: 'LIB_S2', roomName: '圖書館書架深處', itemName: '期中考秘笈', name: '圖書館書架深處・期中考秘笈', icon: '📖' },
  { id: 'pc_lab', nodeId: 'PC4', roomName: '電腦教室', itemName: '通宵遊戲主機', name: '電腦教室・通宵遊戲主機', icon: '🎮' }
];

export const KEY_BY_ID = Object.fromEntries(KEYS.map((k) => [k.id, k]));
export const KEY_BY_NODE = Object.fromEntries(KEYS.map((k) => [k.nodeId, k]));
export const WISH_BY_ID = Object.fromEntries(WISHES.map((w) => [w.id, w]));

export const NODES = [
  // ===== 1. 北棟 6 間學生寢室 (1-6) =====
  { id: 'D1', num: 1, label: '101寢', x: 166, y: 102, zone: 'dorm_1', role: 'dorm', dormIndex: 1 },
  { id: 'D2', num: 2, label: '102寢', x: 486, y: 102, zone: 'dorm_2', role: 'dorm', dormIndex: 2 },
  { id: 'D3', num: 3, label: '103寢', x: 806, y: 102, zone: 'dorm_3', role: 'dorm', dormIndex: 3 },
  { id: 'D4', num: 4, label: '104寢', x: 1394, y: 102, zone: 'dorm_4', role: 'dorm', dormIndex: 4 },
  { id: 'D5', num: 5, label: '105寢', x: 1714, y: 102, zone: 'dorm_5', role: 'dorm', dormIndex: 5 },
  { id: 'D6', num: 6, label: '106寢', x: 2034, y: 102, zone: 'dorm_6', role: 'dorm', dormIndex: 6 },

  // ===== 2. 北棟主長廊 14 格（每段 7 格開闊長廊！）=====
  { id: 'NH1', num: 11, label: '北1', x: 166, y: 240, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH2', num: 12, label: '北2', x: 316, y: 240, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH3', num: 13, label: '北3', x: 448, y: 240, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH4', num: 14, label: '北4', x: 590, y: 240, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH5', num: 15, label: '北5', x: 740, y: 240, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH6', num: 16, label: '北6', x: 890, y: 240, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH7', num: 17, label: '北7', x: 1030, y: 240, zone: 'hall_nw', role: 'corridor' },

  { id: 'NH8', num: 18, label: '北8', x: 1170, y: 240, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH9', num: 19, label: '北9', x: 1310, y: 240, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH10', num: 20, label: '北10', x: 1460, y: 240, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH11', num: 21, label: '北11', x: 1610, y: 240, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH12', num: 22, label: '北12', x: 1752, y: 240, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH13', num: 23, label: '北13', x: 1884, y: 240, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH14', num: 24, label: '北14', x: 2034, y: 240, zone: 'hall_ne', role: 'corridor' },

  // ===== 3. 西側長廊 10 格（北 5 格 / 南 5 格）=====
  { id: 'WH1', num: 31, label: '西1', x: 448, y: 365, zone: 'hall_wn', role: 'corridor' },
  { id: 'WH2', num: 32, label: '西2', x: 448, y: 455, zone: 'hall_wn', role: 'corridor' },
  { id: 'WH3', num: 33, label: '西3', x: 448, y: 545, zone: 'hall_wn', role: 'corridor' },
  { id: 'WH4', num: 34, label: '西4', x: 448, y: 635, zone: 'hall_wn', role: 'corridor' },
  { id: 'WH5', num: 35, label: '西5', x: 448, y: 725, zone: 'hall_wn', role: 'corridor' },

  { id: 'WH6', num: 36, label: '西6', x: 448, y: 845, zone: 'hall_ws', role: 'corridor' },
  { id: 'WH7', num: 37, label: '西7', x: 448, y: 935, zone: 'hall_ws', role: 'corridor' },
  { id: 'WH8', num: 38, label: '西8', x: 448, y: 1025, zone: 'hall_ws', role: 'corridor' },
  { id: 'WH9', num: 39, label: '西9', x: 448, y: 1115, zone: 'hall_ws', role: 'corridor' },
  { id: 'WH10', num: 40, label: '西10', x: 448, y: 1205, zone: 'hall_ws', role: 'corridor' },

  // ===== 4. 東側長廊 10 格（北 5 格 / 南 5 格）=====
  { id: 'EH1', num: 41, label: '東1', x: 1752, y: 365, zone: 'hall_en', role: 'corridor' },
  { id: 'EH2', num: 42, label: '東2', x: 1752, y: 455, zone: 'hall_en', role: 'corridor' },
  { id: 'EH3', num: 43, label: '東3', x: 1752, y: 545, zone: 'hall_en', role: 'corridor' },
  { id: 'EH4', num: 44, label: '東4', x: 1752, y: 635, zone: 'hall_en', role: 'corridor' },
  { id: 'EH5', num: 45, label: '東5', x: 1752, y: 725, zone: 'hall_en', role: 'corridor' },

  { id: 'EH6', num: 46, label: '東6', x: 1752, y: 845, zone: 'hall_es', role: 'corridor' },
  { id: 'EH7', num: 47, label: '東7', x: 1752, y: 935, zone: 'hall_es', role: 'corridor' },
  { id: 'EH8', num: 48, label: '東8', x: 1752, y: 1025, zone: 'hall_es', role: 'corridor' },
  { id: 'EH9', num: 49, label: '東9', x: 1752, y: 1115, zone: 'hall_es', role: 'corridor' },
  { id: 'EH10', num: 50, label: '東10', x: 1752, y: 1205, zone: 'hall_es', role: 'corridor' },

  // ===== 5. 西棟複合房間群 (17 格｜學生躲藏暗道群！) =====
  { id: 'SNK1', num: 51, label: '福利西', x: 112, y: 368, zone: 'snack', role: 'room' },
  { id: 'SNK2', num: 52, label: '福利櫃檯', x: 286, y: 368, zone: 'snack', role: 'room' },
  { id: 'SNK3', num: 53, label: '飲料冰箱', x: 112, y: 460, zone: 'snack', role: 'room' },
  { id: 'SNK4', num: 54, label: '泡麵貨架', x: 286, y: 460, zone: 'snack', role: 'wish', wishId: 'snack' },
  { id: 'SNK_B1', num: 55, label: '後倉西', x: 112, y: 565, zone: 'snack_back', role: 'cover' },
  { id: 'SNK_B2', num: 56, label: '後倉東', x: 286, y: 565, zone: 'snack_back', role: 'cover' },

  { id: 'INF1', num: 57, label: '保健北', x: 288, y: 676, zone: 'infirmary', role: 'room' },
  { id: 'INF2', num: 58, label: '護理桌', x: 288, y: 766, zone: 'infirmary', role: 'room' },
  { id: 'INF3', num: 59, label: '藥品櫃', x: 288, y: 856, zone: 'infirmary', role: 'room' },
  { id: 'INF_C1', num: 60, label: '綠急救箱', x: 112, y: 716, zone: 'inf_curt', role: 'key', keyId: 'key_green' },
  { id: 'INF_C2', num: 61, label: '病床簾', x: 112, y: 846, zone: 'inf_curt', role: 'cover' },

  { id: 'CLB1', num: 62, label: '社團門', x: 288, y: 976, zone: 'club', role: 'room' },
  { id: 'CLB2', num: 63, label: '社團沙發', x: 288, y: 1068, zone: 'club', role: 'room' },
  { id: 'CLB3', num: 64, label: '白板桌', x: 288, y: 1154, zone: 'club', role: 'room' },
  { id: 'CLB4', num: 65, label: '社團南', x: 288, y: 1226, zone: 'club', role: 'room' },
  { id: 'CLB_N1', num: 66, label: '布簾角', x: 112, y: 1020, zone: 'club_nook', role: 'cover' },
  { id: 'CLB_N2', num: 67, label: '漫畫密櫃', x: 112, y: 1178, zone: 'club_nook', role: 'wish', wishId: 'club' },

  // ===== 6. 東棟複合房間群 (17 格｜學生躲藏暗道群！) =====
  { id: 'PC1', num: 68, label: '電腦門', x: 1914, y: 368, zone: 'pc_lab', role: 'room' },
  { id: 'PC2', num: 69, label: '前排座', x: 2088, y: 368, zone: 'pc_lab', role: 'room' },
  { id: 'PC3', num: 70, label: '螢幕排', x: 1914, y: 460, zone: 'pc_lab', role: 'room' },
  { id: 'PC4', num: 71, label: '遊戲主機', x: 2088, y: 460, zone: 'pc_lab', role: 'wish', wishId: 'pc_lab' },
  { id: 'PC_S1', num: 72, label: '機房西', x: 1914, y: 565, zone: 'pc_srv', role: 'cover' },
  { id: 'PC_S2', num: 73, label: '機房東', x: 2088, y: 565, zone: 'pc_srv', role: 'cover' },

  { id: 'ARC1', num: 74, label: '檔案北', x: 1912, y: 676, zone: 'archive', role: 'room' },
  { id: 'ARC2', num: 75, label: '教務桌', x: 1912, y: 766, zone: 'archive', role: 'room' },
  { id: 'ARC3', num: 76, label: '印表機', x: 1912, y: 856, zone: 'archive', role: 'room' },
  { id: 'ARC_V1', num: 77, label: '紫檔案櫃', x: 2088, y: 716, zone: 'arc_vault', role: 'key', keyId: 'key_purple' },
  { id: 'ARC_V2', num: 78, label: '密室簾', x: 2088, y: 846, zone: 'arc_vault', role: 'cover' },

  { id: 'LIB1', num: 79, label: '圖館門', x: 1912, y: 976, zone: 'library', role: 'room' },
  { id: 'LIB2', num: 80, label: '閱覽桌', x: 1912, y: 1068, zone: 'library', role: 'room' },
  { id: 'LIB3', num: 81, label: '雜誌架', x: 1912, y: 1154, zone: 'library', role: 'room' },
  { id: 'LIB4', num: 82, label: '圖館南', x: 1912, y: 1226, zone: 'library', role: 'room' },
  { id: 'LIB_S1', num: 83, label: '書架簾', x: 2088, y: 1020, zone: 'lib_stack', role: 'cover' },
  { id: 'LIB_S2', num: 84, label: '秘笈書架', x: 2088, y: 1178, zone: 'lib_stack', role: 'wish', wishId: 'library' },

  // ===== 7. 中央上層：宿管值班總部 (5 格) + 東西鑰匙室 (6 格) =====
  { id: 'KW1', num: 85, label: '西鑰門', x: 590, y: 372, zone: 'key_w', role: 'room' },
  { id: 'KW2', num: 86, label: '紅鑰匙櫃', x: 730, y: 372, zone: 'key_w', role: 'key', keyId: 'key_red' },
  { id: 'KW3', num: 87, label: '西鑰南', x: 660, y: 460, zone: 'key_w', role: 'room' },

  { id: 'OFF_NW', num: 88, label: '北監控', x: 920, y: 368, zone: 'office', role: 'guard_start' },
  { id: 'OFF_NE', num: 89, label: '東監控', x: 1280, y: 368, zone: 'office', role: 'guard_start' },
  { id: 'OFFICE_W', num: 90, label: '教官桌', x: 940, y: 458, zone: 'office', role: 'guard_start' },
  { id: 'OFFICE_C', num: 91, label: '值班台', x: 1100, y: 458, zone: 'office', role: 'guard_start' },
  { id: 'OFFICE_E', num: 92, label: '舍監桌', x: 1260, y: 458, zone: 'office', role: 'guard_start' },

  { id: 'KE2', num: 93, label: '藍信箱架', x: 1470, y: 372, zone: 'key_e', role: 'key', keyId: 'key_blue' },
  { id: 'KE1', num: 94, label: '東信門', x: 1610, y: 372, zone: 'key_e', role: 'room' },
  { id: 'KE3', num: 95, label: '東信南', x: 1540, y: 460, zone: 'key_e', role: 'room' },

  // ===== 8. 中庭左右陰影迴廊 (10 格) =====
  { id: 'CW1', num: 96, label: '西迴1', x: 590, y: 586, zone: 'cloister_wn', role: 'corridor' },
  { id: 'CW2', num: 97, label: '西迴2', x: 590, y: 716, zone: 'cloister_wn', role: 'corridor' },
  { id: 'CW3', num: 98, label: '西迴3', x: 590, y: 842, zone: 'cloister_wn', role: 'corridor' },
  { id: 'CW4', num: 99, label: '西迴4', x: 590, y: 990, zone: 'cloister_ws', role: 'corridor' },
  { id: 'CW5', num: 100, label: '西迴5', x: 590, y: 1165, zone: 'cloister_ws', role: 'corridor' },

  { id: 'CE1', num: 101, label: '東迴1', x: 1610, y: 586, zone: 'cloister_en', role: 'corridor' },
  { id: 'CE2', num: 102, label: '東迴2', x: 1610, y: 716, zone: 'cloister_en', role: 'corridor' },
  { id: 'CE3', num: 103, label: '東迴3', x: 1610, y: 842, zone: 'cloister_en', role: 'corridor' },
  { id: 'CE4', num: 104, label: '東迴4', x: 1610, y: 990, zone: 'cloister_es', role: 'corridor' },
  { id: 'CE5', num: 105, label: '東迴5', x: 1610, y: 1165, zone: 'cloister_es', role: 'corridor' },

  // ===== 9. 中央大中庭廣場 (13 格宿管優勢大區!) + 雙 3 格樹叢／曬衣島 (6 格) =====
  { id: 'Y_NW', num: 106, label: '中庭西北', x: 810, y: 600, zone: 'yard', role: 'yard' },
  { id: 'Y_N', num: 107, label: '中庭北', x: 1100, y: 590, zone: 'yard', role: 'yard' },
  { id: 'Y_NE', num: 108, label: '中庭東北', x: 1390, y: 600, zone: 'yard', role: 'yard' },

  { id: 'Y_MW', num: 109, label: '西石坪', x: 752, y: 756, zone: 'yard', role: 'yard' },
  { id: 'Y_CL', num: 110, label: '噴池西', x: 938, y: 726, zone: 'yard', role: 'yard' },
  { id: 'YARD_C', num: 111, label: '中央噴水池', x: 1100, y: 760, zone: 'yard', role: 'key', keyId: 'key_yellow' },
  { id: 'Y_CR', num: 112, label: '噴池東', x: 1262, y: 726, zone: 'yard', role: 'yard' },
  { id: 'Y_ME', num: 113, label: '東石坪', x: 1448, y: 756, zone: 'yard', role: 'yard' },

  { id: 'Y_SW', num: 114, label: '中庭西路', x: 828, y: 905, zone: 'yard', role: 'yard' },
  { id: 'Y_CS', num: 115, label: '中庭南心', x: 1100, y: 920, zone: 'yard', role: 'yard' },
  { id: 'Y_SE', num: 116, label: '中庭東路', x: 1372, y: 905, zone: 'yard', role: 'yard' },
  { id: 'Y_S1', num: 117, label: '南口西', x: 1018, y: 1135, zone: 'yard', role: 'yard' },
  { id: 'Y_S2', num: 118, label: '南口東', x: 1182, y: 1135, zone: 'yard', role: 'yard' },

  { id: 'BUSH1', num: 119, label: '花圃西', x: 752, y: 1054, zone: 'bush', role: 'cover' },
  { id: 'BUSH2', num: 120, label: '花圃東', x: 874, y: 1054, zone: 'bush', role: 'cover' },
  { id: 'BUSH3', num: 121, label: '花圃南', x: 814, y: 1182, zone: 'bush', role: 'cover' },

  { id: 'RACK1', num: 122, label: '曬衣西', x: 1326, y: 1054, zone: 'rack', role: 'cover' },
  { id: 'RACK2', num: 123, label: '曬衣東', x: 1448, y: 1054, zone: 'rack', role: 'cover' },
  { id: 'RACK3', num: 124, label: '曬衣南', x: 1386, y: 1182, zone: 'rack', role: 'cover' },

  // ===== 10. 南棟主長廊 14 格（每段 7 格開闊長廊！）=====
  { id: 'SH1', num: 125, label: '南1', x: 166, y: 1330, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH2', num: 126, label: '南2', x: 316, y: 1330, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH3', num: 127, label: '南3', x: 448, y: 1330, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH4', num: 128, label: '南4', x: 590, y: 1330, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH5', num: 129, label: '南5', x: 740, y: 1330, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH6', num: 130, label: '南6', x: 890, y: 1330, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH7', num: 131, label: '橘儲物櫃', x: 1030, y: 1330, zone: 'hall_sw', role: 'key', keyId: 'key_orange' },

  { id: 'SH8', num: 132, label: '南8', x: 1170, y: 1330, zone: 'hall_se', role: 'corridor' },
  { id: 'SH9', num: 133, label: '南9', x: 1310, y: 1330, zone: 'hall_se', role: 'corridor' },
  { id: 'SH10', num: 134, label: '南10', x: 1460, y: 1330, zone: 'hall_se', role: 'corridor' },
  { id: 'SH11', num: 135, label: '南11', x: 1610, y: 1330, zone: 'hall_se', role: 'corridor' },
  { id: 'SH12', num: 136, label: '南12', x: 1752, y: 1330, zone: 'hall_se', role: 'corridor' },
  { id: 'SH13', num: 137, label: '南13', x: 1884, y: 1330, zone: 'hall_se', role: 'corridor' },
  { id: 'SH14', num: 138, label: '南14', x: 2034, y: 1330, zone: 'hall_se', role: 'corridor' },

  // ===== 11. 南棟 3 大多格設施 (18 格) =====
  { id: 'CAFE_P1', num: 139, label: '布丁冷凍庫', x: 128, y: 1546, zone: 'cafe_pantry', role: 'wish', wishId: 'cafeteria' },
  { id: 'CAFE_P2', num: 140, label: '冷庫北', x: 128, y: 1456, zone: 'cafe_pantry', role: 'cover' },
  { id: 'CAFE1', num: 141, label: '餐桌西', x: 320, y: 1460, zone: 'cafeteria', role: 'room' },
  { id: 'CAFE2', num: 142, label: '餐桌中', x: 480, y: 1460, zone: 'cafeteria', role: 'room' },
  { id: 'CAFE3', num: 143, label: '出餐台', x: 636, y: 1460, zone: 'cafeteria', role: 'room' },
  { id: 'CAFE4', num: 144, label: '廚房西', x: 390, y: 1554, zone: 'cafeteria', role: 'room' },
  { id: 'CAFE5', num: 145, label: '廚房東', x: 610, y: 1554, zone: 'cafeteria', role: 'room' },

  { id: 'GYM1', num: 146, label: '器材西北', x: 830, y: 1466, zone: 'gym_w', role: 'cover' },
  { id: 'GYM2', num: 147, label: '器材西南', x: 990, y: 1548, zone: 'gym_w', role: 'cover' },
  { id: 'GYM3', num: 148, label: '器材東南', x: 1210, y: 1548, zone: 'gym_e', role: 'cover' },
  { id: 'GYM4', num: 149, label: '器材東北', x: 1370, y: 1466, zone: 'gym_e', role: 'cover' },

  { id: 'ROOF1', num: 150, label: '露台西', x: 1564, y: 1460, zone: 'rooftop', role: 'room' },
  { id: 'ROOF2', num: 151, label: '露台中', x: 1720, y: 1460, zone: 'rooftop', role: 'room' },
  { id: 'ROOF3', num: 152, label: '露台東', x: 1880, y: 1460, zone: 'rooftop', role: 'room' },
  { id: 'ROOF4', num: 153, label: '欄杆西', x: 1590, y: 1554, zone: 'rooftop', role: 'room' },
  { id: 'ROOF5', num: 154, label: '欄杆東', x: 1810, y: 1554, zone: 'rooftop', role: 'room' },
  { id: 'ROOF_T2', num: 155, label: '水塔北', x: 2072, y: 1456, zone: 'roof_tank', role: 'cover' },
  { id: 'ROOF_T1', num: 156, label: '觀星望遠鏡', x: 2072, y: 1546, zone: 'roof_tank', role: 'wish', wishId: 'rooftop' }
];

export const EDGES = [
  // 寢室門（無鎖門）
  { id: 'e_d1', from: 'D1', to: 'NH1', type: 'door' },
  { id: 'e_d2', from: 'D2', to: 'NH3', type: 'door' },
  { id: 'e_d3', from: 'D3', to: 'NH5', type: 'door' },
  { id: 'e_d4', from: 'D4', to: 'NH10', type: 'door' },
  { id: 'e_d5', from: 'D5', to: 'NH12', type: 'door' },
  { id: 'e_d6', from: 'D6', to: 'NH14', type: 'door' },

  // 北棟超長主走廊（僅中央 NH7-NH8 一道防火布簾！）
  { id: 'e_nh1_2', from: 'NH1', to: 'NH2', type: 'open' },
  { id: 'e_nh2_3', from: 'NH2', to: 'NH3', type: 'open' },
  { id: 'e_nh3_4', from: 'NH3', to: 'NH4', type: 'open' },
  { id: 'e_nh4_5', from: 'NH4', to: 'NH5', type: 'open' },
  { id: 'e_nh5_6', from: 'NH5', to: 'NH6', type: 'open' },
  { id: 'e_nh6_7', from: 'NH6', to: 'NH7', type: 'open' },
  { id: 'e_nh7_8', from: 'NH7', to: 'NH8', type: 'curtain' },
  { id: 'e_nh8_9', from: 'NH8', to: 'NH9', type: 'open' },
  { id: 'e_nh9_10', from: 'NH9', to: 'NH10', type: 'open' },
  { id: 'e_nh10_11', from: 'NH10', to: 'NH11', type: 'open' },
  { id: 'e_nh11_12', from: 'NH11', to: 'NH12', type: 'open' },
  { id: 'e_nh12_13', from: 'NH12', to: 'NH13', type: 'open' },
  { id: 'e_nh13_14', from: 'NH13', to: 'NH14', type: 'open' },

  // 北走廊接東西長廊 & 左右鑰匙室 & 值班總部
  { id: 'e_nh3_wh1', from: 'NH3', to: 'WH1', type: 'curtain' },
  { id: 'e_nh12_eh1', from: 'NH12', to: 'EH1', type: 'curtain' },
  { id: 'e_nh4_kw1', from: 'NH4', to: 'KW1', type: 'curtain' },
  { id: 'e_nh11_ke1', from: 'NH11', to: 'KE1', type: 'curtain' },
  { id: 'e_nh6_offnw', from: 'NH6', to: 'OFF_NW', type: 'door' },
  { id: 'e_nh9_offne', from: 'NH9', to: 'OFF_NE', type: 'door' },

  // 西側長廊（WH5-WH6 中段布簾）
  { id: 'e_wh1_2', from: 'WH1', to: 'WH2', type: 'open' },
  { id: 'e_wh2_3', from: 'WH2', to: 'WH3', type: 'open' },
  { id: 'e_wh3_4', from: 'WH3', to: 'WH4', type: 'open' },
  { id: 'e_wh4_5', from: 'WH4', to: 'WH5', type: 'open' },
  { id: 'e_wh5_6', from: 'WH5', to: 'WH6', type: 'curtain' },
  { id: 'e_wh6_7', from: 'WH6', to: 'WH7', type: 'open' },
  { id: 'e_wh7_8', from: 'WH7', to: 'WH8', type: 'open' },
  { id: 'e_wh8_9', from: 'WH8', to: 'WH9', type: 'open' },
  { id: 'e_wh9_10', from: 'WH9', to: 'WH10', type: 'open' },
  { id: 'e_wh10_sh3', from: 'WH10', to: 'SH3', type: 'curtain' },

  // 東側長廊（EH5-EH6 中段布簾）
  { id: 'e_eh1_2', from: 'EH1', to: 'EH2', type: 'open' },
  { id: 'e_eh2_3', from: 'EH2', to: 'EH3', type: 'open' },
  { id: 'e_eh3_4', from: 'EH3', to: 'EH4', type: 'open' },
  { id: 'e_eh4_5', from: 'EH4', to: 'EH5', type: 'open' },
  { id: 'e_eh5_6', from: 'EH5', to: 'EH6', type: 'curtain' },
  { id: 'e_eh6_7', from: 'EH6', to: 'EH7', type: 'open' },
  { id: 'e_eh7_8', from: 'EH7', to: 'EH8', type: 'open' },
  { id: 'e_eh8_9', from: 'EH8', to: 'EH9', type: 'open' },
  { id: 'e_eh9_10', from: 'EH9', to: 'EH10', type: 'open' },
  { id: 'e_eh10_sh12', from: 'EH10', to: 'SH12', type: 'curtain' },

  // 西棟：福利社 + 布簾後倉 + 保健室 + 病床簾 + 社團大廳 + 漫畫暗角（超多迂迴與躲藏路線！）
  { id: 'e_snk1_2', from: 'SNK1', to: 'SNK2', type: 'open' },
  { id: 'e_snk1_3', from: 'SNK1', to: 'SNK3', type: 'open' },
  { id: 'e_snk2_4', from: 'SNK2', to: 'SNK4', type: 'open' },
  { id: 'e_snk3_4', from: 'SNK3', to: 'SNK4', type: 'open' },
  { id: 'e_snk3_b1', from: 'SNK3', to: 'SNK_B1', type: 'curtain' },
  { id: 'e_snk4_b2', from: 'SNK4', to: 'SNK_B2', type: 'curtain' },
  { id: 'e_snkb1_2', from: 'SNK_B1', to: 'SNK_B2', type: 'open' },
  { id: 'e_snk1_nh1', from: 'SNK1', to: 'NH1', type: 'door' },
  { id: 'e_snk2_wh1', from: 'SNK2', to: 'WH1', type: 'locked_door' },
  { id: 'e_snk4_wh2', from: 'SNK4', to: 'WH2', type: 'door' },
  { id: 'e_snkb2_wh3', from: 'SNK_B2', to: 'WH3', type: 'curtain' },

  // 西棟內部暗道：福利社後倉 ↔ 保健室病床簾！
  { id: 'e_snkb1_infc1', from: 'SNK_B1', to: 'INF_C1', type: 'curtain' },
  { id: 'e_inf1_2', from: 'INF1', to: 'INF2', type: 'open' },
  { id: 'e_inf2_3', from: 'INF2', to: 'INF3', type: 'open' },
  { id: 'e_infc1_2', from: 'INF_C1', to: 'INF_C2', type: 'open' },
  { id: 'e_inf1_c1', from: 'INF1', to: 'INF_C1', type: 'curtain' },
  { id: 'e_inf3_c2', from: 'INF3', to: 'INF_C2', type: 'curtain' },
  { id: 'e_inf1_wh4', from: 'INF1', to: 'WH4', type: 'door' },
  { id: 'e_inf3_wh6', from: 'INF3', to: 'WH6', type: 'curtain' },

  // 西棟內部暗道：病床簾 ↔ 社團布簾暗角！
  { id: 'e_infc2_clbn1', from: 'INF_C2', to: 'CLB_N1', type: 'curtain' },
  { id: 'e_clb1_2', from: 'CLB1', to: 'CLB2', type: 'open' },
  { id: 'e_clb2_3', from: 'CLB2', to: 'CLB3', type: 'open' },
  { id: 'e_clb3_4', from: 'CLB3', to: 'CLB4', type: 'open' },
  { id: 'e_clbn1_2', from: 'CLB_N1', to: 'CLB_N2', type: 'open' },
  { id: 'e_clb1_n1', from: 'CLB1', to: 'CLB_N1', type: 'curtain' },
  { id: 'e_clb3_n2', from: 'CLB3', to: 'CLB_N2', type: 'curtain' },
  { id: 'e_clb1_wh7', from: 'CLB1', to: 'WH7', type: 'locked_door' },
  { id: 'e_clb3_wh9', from: 'CLB3', to: 'WH9', type: 'door' },
  { id: 'e_clb4_wh10', from: 'CLB4', to: 'WH10', type: 'curtain' },
  { id: 'e_clbn2_sh1', from: 'CLB_N2', to: 'SH1', type: 'curtain' },

  // 東棟：電腦教室 + 機房布簾 + 檔案室 + 檔案深處 + 圖書館 + 書架布簾
  { id: 'e_pc1_2', from: 'PC1', to: 'PC2', type: 'open' },
  { id: 'e_pc1_3', from: 'PC1', to: 'PC3', type: 'open' },
  { id: 'e_pc2_4', from: 'PC2', to: 'PC4', type: 'open' },
  { id: 'e_pc3_4', from: 'PC3', to: 'PC4', type: 'open' },
  { id: 'e_pc3_s1', from: 'PC3', to: 'PC_S1', type: 'curtain' },
  { id: 'e_pc4_s2', from: 'PC4', to: 'PC_S2', type: 'curtain' },
  { id: 'e_pcs1_2', from: 'PC_S1', to: 'PC_S2', type: 'open' },
  { id: 'e_pc2_nh14', from: 'PC2', to: 'NH14', type: 'door' },
  { id: 'e_pc1_eh1', from: 'PC1', to: 'EH1', type: 'locked_door' },
  { id: 'e_pc3_eh2', from: 'PC3', to: 'EH2', type: 'door' },
  { id: 'e_pcs1_eh3', from: 'PC_S1', to: 'EH3', type: 'curtain' },

  // 東棟內部暗道：機房布簾 ↔ 檔案室深處 ↔ 圖書館書架深處！
  { id: 'e_pcs2_arcv1', from: 'PC_S2', to: 'ARC_V1', type: 'curtain' },
  { id: 'e_arc1_2', from: 'ARC1', to: 'ARC2', type: 'open' },
  { id: 'e_arc2_3', from: 'ARC2', to: 'ARC3', type: 'open' },
  { id: 'e_arcv1_2', from: 'ARC_V1', to: 'ARC_V2', type: 'open' },
  { id: 'e_arc1_v1', from: 'ARC1', to: 'ARC_V1', type: 'curtain' },
  { id: 'e_arc3_v2', from: 'ARC3', to: 'ARC_V2', type: 'curtain' },
  { id: 'e_arc1_eh4', from: 'ARC1', to: 'EH4', type: 'door' },
  { id: 'e_arc3_eh6', from: 'ARC3', to: 'EH6', type: 'curtain' },

  { id: 'e_arcv2_libs1', from: 'ARC_V2', to: 'LIB_S1', type: 'curtain' },
  { id: 'e_lib1_2', from: 'LIB1', to: 'LIB2', type: 'open' },
  { id: 'e_lib2_3', from: 'LIB2', to: 'LIB3', type: 'open' },
  { id: 'e_lib3_4', from: 'LIB3', to: 'LIB4', type: 'open' },
  { id: 'e_libs1_2', from: 'LIB_S1', to: 'LIB_S2', type: 'open' },
  { id: 'e_lib1_s1', from: 'LIB1', to: 'LIB_S1', type: 'curtain' },
  { id: 'e_lib3_s2', from: 'LIB3', to: 'LIB_S2', type: 'curtain' },
  { id: 'e_lib1_eh7', from: 'LIB1', to: 'EH7', type: 'locked_door' },
  { id: 'e_lib3_eh9', from: 'LIB3', to: 'EH9', type: 'door' },
  { id: 'e_lib4_eh10', from: 'LIB4', to: 'EH10', type: 'curtain' },
  { id: 'e_libs2_sh14', from: 'LIB_S2', to: 'SH14', type: 'curtain' },

  // 中央上層：值班總部 & 東西鑰匙間
  { id: 'e_kw1_2', from: 'KW1', to: 'KW2', type: 'open' },
  { id: 'e_kw1_3', from: 'KW1', to: 'KW3', type: 'open' },
  { id: 'e_kw2_3', from: 'KW2', to: 'KW3', type: 'open' },
  { id: 'e_kw1_wh1', from: 'KW1', to: 'WH1', type: 'door' },
  { id: 'e_kw3_cw1', from: 'KW3', to: 'CW1', type: 'curtain' },

  { id: 'e_off_nw_w', from: 'OFF_NW', to: 'OFFICE_W', type: 'open' },
  { id: 'e_off_ne_e', from: 'OFF_NE', to: 'OFFICE_E', type: 'open' },
  { id: 'e_off_nw_ne', from: 'OFF_NW', to: 'OFF_NE', type: 'open' },
  { id: 'e_off_w_c', from: 'OFFICE_W', to: 'OFFICE_C', type: 'open' },
  { id: 'e_off_c_e', from: 'OFFICE_C', to: 'OFFICE_E', type: 'open' },
  { id: 'e_off_c_yn', from: 'OFFICE_C', to: 'Y_N', type: 'locked_door' },
  { id: 'e_off_w_kw2', from: 'OFFICE_W', to: 'KW2', type: 'locked_door' },
  { id: 'e_off_e_ke2', from: 'OFFICE_E', to: 'KE2', type: 'locked_door' },

  { id: 'e_ke1_2', from: 'KE1', to: 'KE2', type: 'open' },
  { id: 'e_ke1_3', from: 'KE1', to: 'KE3', type: 'open' },
  { id: 'e_ke2_3', from: 'KE2', to: 'KE3', type: 'open' },
  { id: 'e_ke1_eh1', from: 'KE1', to: 'EH1', type: 'door' },
  { id: 'e_ke3_ce1', from: 'KE3', to: 'CE1', type: 'curtain' },

  // 中庭左右雙段陰影迴廊
  { id: 'e_cw1_2', from: 'CW1', to: 'CW2', type: 'open' },
  { id: 'e_cw2_3', from: 'CW2', to: 'CW3', type: 'open' },
  { id: 'e_cw3_4', from: 'CW3', to: 'CW4', type: 'curtain' },
  { id: 'e_cw4_5', from: 'CW4', to: 'CW5', type: 'open' },
  { id: 'e_cw1_wh3', from: 'CW1', to: 'WH3', type: 'door' },
  { id: 'e_cw2_wh5', from: 'CW2', to: 'WH5', type: 'curtain' },
  { id: 'e_cw4_wh8', from: 'CW4', to: 'WH8', type: 'door' },
  { id: 'e_cw5_sh4', from: 'CW5', to: 'SH4', type: 'curtain' },
  { id: 'e_cw1_ynw', from: 'CW1', to: 'Y_NW', type: 'curtain' },
  { id: 'e_cw2_ymw', from: 'CW2', to: 'Y_MW', type: 'curtain' },
  { id: 'e_cw4_bush1', from: 'CW4', to: 'BUSH1', type: 'curtain' },
  { id: 'e_cw5_bush3', from: 'CW5', to: 'BUSH3', type: 'curtain' },

  { id: 'e_ce1_2', from: 'CE1', to: 'CE2', type: 'open' },
  { id: 'e_ce2_3', from: 'CE2', to: 'CE3', type: 'open' },
  { id: 'e_ce3_4', from: 'CE3', to: 'CE4', type: 'curtain' },
  { id: 'e_ce4_5', from: 'CE4', to: 'CE5', type: 'open' },
  { id: 'e_ce1_eh3', from: 'CE1', to: 'EH3', type: 'door' },
  { id: 'e_ce2_eh5', from: 'CE2', to: 'EH5', type: 'curtain' },
  { id: 'e_ce4_eh8', from: 'CE4', to: 'EH8', type: 'door' },
  { id: 'e_ce5_sh11', from: 'CE5', to: 'SH11', type: 'curtain' },
  { id: 'e_ce1_yne', from: 'CE1', to: 'Y_NE', type: 'curtain' },
  { id: 'e_ce2_yme', from: 'CE2', to: 'Y_ME', type: 'curtain' },
  { id: 'e_ce4_rack2', from: 'CE4', to: 'RACK2', type: 'curtain' },
  { id: 'e_ce5_rack3', from: 'CE5', to: 'RACK3', type: 'curtain' },

  // 中央 13 格大中庭廣場（縱橫斜向高速連通！）
  { id: 'e_yn_nw', from: 'Y_N', to: 'Y_NW', type: 'open' },
  { id: 'e_yn_ne', from: 'Y_N', to: 'Y_NE', type: 'open' },
  { id: 'e_yn_cl', from: 'Y_N', to: 'Y_CL', type: 'open' },
  { id: 'e_yn_cr', from: 'Y_N', to: 'Y_CR', type: 'open' },
  { id: 'e_yn_c', from: 'Y_N', to: 'YARD_C', type: 'open' },
  { id: 'e_ynw_mw', from: 'Y_NW', to: 'Y_MW', type: 'open' },
  { id: 'e_ynw_cl', from: 'Y_NW', to: 'Y_CL', type: 'open' },
  { id: 'e_yne_me', from: 'Y_NE', to: 'Y_ME', type: 'open' },
  { id: 'e_yne_cr', from: 'Y_NE', to: 'Y_CR', type: 'open' },
  { id: 'e_ymw_cl', from: 'Y_MW', to: 'Y_CL', type: 'open' },
  { id: 'e_ymw_sw', from: 'Y_MW', to: 'Y_SW', type: 'open' },
  { id: 'e_yme_cr', from: 'Y_ME', to: 'Y_CR', type: 'open' },
  { id: 'e_yme_se', from: 'Y_ME', to: 'Y_SE', type: 'open' },
  { id: 'e_ycl_c', from: 'Y_CL', to: 'YARD_C', type: 'open' },
  { id: 'e_ycr_c', from: 'Y_CR', to: 'YARD_C', type: 'open' },
  { id: 'e_ycl_sw', from: 'Y_CL', to: 'Y_SW', type: 'open' },
  { id: 'e_ycr_se', from: 'Y_CR', to: 'Y_SE', type: 'open' },
  { id: 'e_yc_cs', from: 'YARD_C', to: 'Y_CS', type: 'open' },
  { id: 'e_ysw_cs', from: 'Y_SW', to: 'Y_CS', type: 'open' },
  { id: 'e_yse_cs', from: 'Y_SE', to: 'Y_CS', type: 'open' },
  { id: 'e_ycs_s1', from: 'Y_CS', to: 'Y_S1', type: 'open' },
  { id: 'e_ycs_s2', from: 'Y_CS', to: 'Y_S2', type: 'open' },
  { id: 'e_ys1_s2', from: 'Y_S1', to: 'Y_S2', type: 'open' },
  { id: 'e_ys1_sh7', from: 'Y_S1', to: 'SH7', type: 'door' },
  { id: 'e_ys2_sh8', from: 'Y_S2', to: 'SH8', type: 'door' },

  // 雙 3 格樹叢／曬衣掩蔽島（四周全布簾遮蔽！）
  { id: 'e_b1_2', from: 'BUSH1', to: 'BUSH2', type: 'open' },
  { id: 'e_b1_3', from: 'BUSH1', to: 'BUSH3', type: 'open' },
  { id: 'e_b2_3', from: 'BUSH2', to: 'BUSH3', type: 'open' },
  { id: 'e_b2_ysw', from: 'BUSH2', to: 'Y_SW', type: 'curtain' },
  { id: 'e_b2_ys1', from: 'BUSH2', to: 'Y_S1', type: 'curtain' },
  { id: 'e_b3_sh5', from: 'BUSH3', to: 'SH5', type: 'curtain' },

  { id: 'e_r1_2', from: 'RACK1', to: 'RACK2', type: 'open' },
  { id: 'e_r1_3', from: 'RACK1', to: 'RACK3', type: 'open' },
  { id: 'e_r2_3', from: 'RACK2', to: 'RACK3', type: 'open' },
  { id: 'e_r1_yse', from: 'RACK1', to: 'Y_SE', type: 'curtain' },
  { id: 'e_r1_ys2', from: 'RACK1', to: 'Y_S2', type: 'curtain' },
  { id: 'e_r3_sh10', from: 'RACK3', to: 'SH10', type: 'curtain' },

  // 南棟超長主走廊（僅中央 SH7-SH8 一道布簾！）
  { id: 'e_sh1_2', from: 'SH1', to: 'SH2', type: 'open' },
  { id: 'e_sh2_3', from: 'SH2', to: 'SH3', type: 'open' },
  { id: 'e_sh3_4', from: 'SH3', to: 'SH4', type: 'open' },
  { id: 'e_sh4_5', from: 'SH4', to: 'SH5', type: 'open' },
  { id: 'e_sh5_6', from: 'SH5', to: 'SH6', type: 'open' },
  { id: 'e_sh6_7', from: 'SH6', to: 'SH7', type: 'open' },
  { id: 'e_sh7_8', from: 'SH7', to: 'SH8', type: 'curtain' },
  { id: 'e_sh8_9', from: 'SH8', to: 'SH9', type: 'open' },
  { id: 'e_sh9_10', from: 'SH9', to: 'SH10', type: 'open' },
  { id: 'e_sh10_11', from: 'SH10', to: 'SH11', type: 'open' },
  { id: 'e_sh11_12', from: 'SH11', to: 'SH12', type: 'open' },
  { id: 'e_sh12_13', from: 'SH12', to: 'SH13', type: 'open' },
  { id: 'e_sh13_14', from: 'SH13', to: 'SH14', type: 'open' },

  // 南棟：學生餐廳 + 冷凍庫 + 雙區體育器材迷宮 + 頂樓露台 + 水塔角
  { id: 'e_cp1_2', from: 'CAFE_P1', to: 'CAFE_P2', type: 'open' },
  { id: 'e_cp2_sh1', from: 'CAFE_P2', to: 'SH1', type: 'curtain' },
  { id: 'e_cp2_cafe1', from: 'CAFE_P2', to: 'CAFE1', type: 'curtain' },
  { id: 'e_cp1_cafe4', from: 'CAFE_P1', to: 'CAFE4', type: 'curtain' },
  { id: 'e_cafe1_2', from: 'CAFE1', to: 'CAFE2', type: 'open' },
  { id: 'e_cafe2_3', from: 'CAFE2', to: 'CAFE3', type: 'open' },
  { id: 'e_cafe1_4', from: 'CAFE1', to: 'CAFE4', type: 'open' },
  { id: 'e_cafe2_4', from: 'CAFE2', to: 'CAFE4', type: 'open' },
  { id: 'e_cafe3_5', from: 'CAFE3', to: 'CAFE5', type: 'open' },
  { id: 'e_cafe4_5', from: 'CAFE4', to: 'CAFE5', type: 'open' },
  { id: 'e_cafe1_sh2', from: 'CAFE1', to: 'SH2', type: 'locked_door' },
  { id: 'e_cafe3_sh4', from: 'CAFE3', to: 'SH4', type: 'door' },
  { id: 'e_cafe5_gym1', from: 'CAFE5', to: 'GYM1', type: 'curtain' },

  { id: 'e_gym1_2', from: 'GYM1', to: 'GYM2', type: 'open' },
  { id: 'e_gym2_3', from: 'GYM2', to: 'GYM3', type: 'curtain' },
  { id: 'e_gym3_4', from: 'GYM3', to: 'GYM4', type: 'open' },
  { id: 'e_gym1_sh6', from: 'GYM1', to: 'SH6', type: 'curtain' },
  { id: 'e_gym2_sh7', from: 'GYM2', to: 'SH7', type: 'curtain' },
  { id: 'e_gym3_sh8', from: 'GYM3', to: 'SH8', type: 'curtain' },
  { id: 'e_gym4_sh9', from: 'GYM4', to: 'SH9', type: 'curtain' },
  { id: 'e_gym4_roof4', from: 'GYM4', to: 'ROOF4', type: 'curtain' },

  { id: 'e_roof1_2', from: 'ROOF1', to: 'ROOF2', type: 'open' },
  { id: 'e_roof2_3', from: 'ROOF2', to: 'ROOF3', type: 'open' },
  { id: 'e_roof1_4', from: 'ROOF1', to: 'ROOF4', type: 'open' },
  { id: 'e_roof2_5', from: 'ROOF2', to: 'ROOF5', type: 'open' },
  { id: 'e_roof3_5', from: 'ROOF3', to: 'ROOF5', type: 'open' },
  { id: 'e_roof4_5', from: 'ROOF4', to: 'ROOF5', type: 'open' },
  { id: 'e_roof1_sh11', from: 'ROOF1', to: 'SH11', type: 'door' },
  { id: 'e_roof3_sh13', from: 'ROOF3', to: 'SH13', type: 'locked_door' },
  { id: 'e_roof3_rt2', from: 'ROOF3', to: 'ROOF_T2', type: 'curtain' },
  { id: 'e_roof5_rt1', from: 'ROOF5', to: 'ROOF_T1', type: 'curtain' },
  { id: 'e_rt1_2', from: 'ROOF_T1', to: 'ROOF_T2', type: 'open' },
  { id: 'e_rt2_sh14', from: 'ROOF_T2', to: 'SH14', type: 'curtain' }
];

export const PATROL_HINTS = {
  chief: [
    'OFFICE_W', 'OFF_NW', 'NH6', 'NH5', 'NH4', 'NH3', 'WH1', 'WH2', 'WH3', 'WH4', 'WH5',
    'WH6', 'WH7', 'WH8', 'WH9', 'WH10', 'SH3', 'SH4', 'SH5', 'SH6', 'SH7', 'SH8', 'SH9',
    'SH10', 'SH11', 'SH12', 'EH10', 'EH9', 'EH8', 'EH7', 'EH6', 'EH5', 'EH4', 'EH3', 'EH2',
    'EH1', 'NH12', 'NH11', 'NH10', 'NH9', 'NH8', 'NH7', 'NH6'
  ],
  warden: [
    'OFFICE_E', 'OFFICE_C', 'Y_N', 'YARD_C', 'Y_CS', 'Y_S1', 'SH7', 'SH6', 'SH5',
    'BUSH3', 'BUSH2', 'Y_SW', 'Y_MW', 'CW2', 'CW1', 'KW3', 'KW1', 'NH4', 'NH5', 'NH6',
    'NH7', 'NH8', 'NH9', 'NH10', 'NH11', 'KE1', 'KE3', 'CE1', 'CE2', 'Y_ME', 'Y_SE',
    'RACK1', 'Y_S2', 'Y_CS', 'YARD_C'
  ]
};

/**
 * 146 格宏偉校園專用「官方 17 張巡邏路徑卡」（15 條雙向長巡路線 + 2 張原地迴轉卡）
 * 7 大巡邏樞紐六角站：OFFICE_W / OFFICE_E / WH5 / EH5 / YARD_C / SH4 / SH11
 */
export const PATROL_HUBS = ['OFFICE_W', 'OFFICE_E', 'WH5', 'EH5', 'YARD_C', 'SH4', 'SH11'];

export const PATROL_PATH_CARDS = [
  {
    id: 'pc_nw_outer',
    name: '北西外長廊線',
    color: '#ef4444',
    nodes: ['OFFICE_W', 'OFF_NW', 'NH6', 'NH5', 'NH4', 'NH3', 'WH1', 'WH2', 'WH3', 'WH4', 'WH5']
  },
  {
    id: 'pc_nw_key',
    name: '西鑰匙內環線',
    color: '#f97316',
    nodes: ['OFFICE_W', 'KW2', 'KW1', 'WH1', 'WH2', 'WH3', 'WH4', 'WH5']
  },
  {
    id: 'pc_offw_yard',
    name: '西值班中庭線',
    color: '#eab308',
    nodes: ['OFFICE_W', 'OFFICE_C', 'Y_N', 'YARD_C']
  },
  {
    id: 'pc_ne_outer',
    name: '北東外長廊線',
    color: '#3b82f6',
    nodes: ['OFFICE_E', 'OFF_NE', 'NH9', 'NH10', 'NH11', 'NH12', 'EH1', 'EH2', 'EH3', 'EH4', 'EH5']
  },
  {
    id: 'pc_ne_key',
    name: '東信箱內環線',
    color: '#06b6d4',
    nodes: ['OFFICE_E', 'KE2', 'KE1', 'EH1', 'EH2', 'EH3', 'EH4', 'EH5']
  },
  {
    id: 'pc_offe_yard',
    name: '東值班中庭線',
    color: '#f59e0b',
    nodes: ['OFFICE_E', 'OFFICE_C', 'Y_N', 'YARD_C']
  },
  {
    id: 'pc_wh_south',
    name: '西側南下大巡線',
    color: '#22c55e',
    nodes: ['WH5', 'WH6', 'WH7', 'WH8', 'WH9', 'WH10', 'SH3', 'SH4']
  },
  {
    id: 'pc_wh_cloister',
    name: '西迴廊直下線',
    color: '#10b981',
    nodes: ['WH5', 'CW2', 'CW3', 'CW4', 'CW5', 'SH4']
  },
  {
    id: 'pc_wh_yard',
    name: '西石坪入中庭線',
    color: '#84cc16',
    nodes: ['WH5', 'CW2', 'Y_MW', 'Y_CL', 'YARD_C']
  },
  {
    id: 'pc_eh_south',
    name: '東側南下大巡線',
    color: '#a855f7',
    nodes: ['EH5', 'EH6', 'EH7', 'EH8', 'EH9', 'EH10', 'SH12', 'SH11']
  },
  {
    id: 'pc_eh_cloister',
    name: '東迴廊直下線',
    color: '#ec4899',
    nodes: ['EH5', 'CE2', 'CE3', 'CE4', 'CE5', 'SH11']
  },
  {
    id: 'pc_eh_yard',
    name: '東石坪入中庭線',
    color: '#8b5cf6',
    nodes: ['EH5', 'CE2', 'Y_ME', 'Y_CR', 'YARD_C']
  },
  {
    id: 'pc_yard_sw',
    name: '中庭花圃南線',
    color: '#14b8a6',
    nodes: ['YARD_C', 'Y_CS', 'Y_SW', 'BUSH2', 'BUSH3', 'SH5', 'SH4']
  },
  {
    id: 'pc_yard_se',
    name: '中庭曬衣南線',
    color: '#f43f5e',
    nodes: ['YARD_C', 'Y_CS', 'Y_SE', 'RACK1', 'RACK3', 'SH10', 'SH11']
  },
  {
    id: 'pc_south_cross',
    name: '南主長廊橫貫線',
    color: '#38bdf8',
    nodes: ['SH4', 'SH5', 'SH6', 'SH7', 'SH8', 'SH9', 'SH10', 'SH11']
  },
  {
    id: 'pc_uturn_1',
    name: '原地迴轉卡 ①',
    color: '#e2e8f0',
    isUTurn: true,
    nodes: []
  },
  {
    id: 'pc_uturn_2',
    name: '原地迴轉卡 ②',
    color: '#e2e8f0',
    isUTurn: true,
    nodes: []
  }
];

export const PATROL_CARD_BY_ID = Object.fromEntries(PATROL_PATH_CARDS.map((c) => [c.id, c]));
export const NODE_BY_ID = Object.fromEntries(NODES.map((n) => [n.id, n]));
export const EDGE_BY_ID = Object.fromEntries(EDGES.map((e) => [e.id, e]));

export const ADJACENCY = (() => {
  const adj = {};
  for (const n of NODES) adj[n.id] = [];
  for (const e of EDGES) {
    adj[e.from].push({ to: e.to, edgeId: e.id, type: e.type });
    adj[e.to].push({ to: e.from, edgeId: e.id, type: e.type });
  }
  return adj;
})();

export function getEdgeBetween(a, b) {
  const list = ADJACENCY[a] || [];
  const hit = list.find((item) => item.to === b);
  return hit ? EDGE_BY_ID[hit.edgeId] : null;
}
