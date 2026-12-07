/**
 * 青楓高中・午夜宿舍樓 2.0（2 倍大 88 格校園全區地圖）
 *
 * 設計目標：
 * - 88 個連通節點、28 個獨立視線區域（原本 40 格的 2.2 倍）
 * - 每位學生開局綁定的「寢室 → 專屬顏色鑰匙 → 專屬違禁品 → 回寢室」最短距離約 26–36 步，
 *   搭配潛行避開宿管，正常遊玩約 8–10 回合才會分出勝負！
 * - 第二版簡化區域視線：同 zone 即看見；牆壁、一般門、上鎖門 🔒 與布簾一律阻擋視線。
 */

export const MAP_WIDTH = 1680;
export const MAP_HEIGHT = 1260;

export const ZONES = {
  // 北棟 6 間學生寢室
  dorm_1: { id: 'dorm_1', name: '101 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 24, y: 20, w: 236, h: 132 } },
  dorm_2: { id: 'dorm_2', name: '102 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 280, y: 20, w: 236, h: 132 } },
  dorm_3: { id: 'dorm_3', name: '103 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 536, y: 20, w: 236, h: 132 } },
  dorm_4: { id: 'dorm_4', name: '104 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 908, y: 20, w: 236, h: 132 } },
  dorm_5: { id: 'dorm_5', name: '105 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 1164, y: 20, w: 236, h: 132 } },
  dorm_6: { id: 'dorm_6', name: '106 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 1420, y: 20, w: 236, h: 132 } },

  // 北棟主走廊（分為西、中、東 3 段視線區，以防火布簾分隔）
  hall_nw: { id: 'hall_nw', name: '北走廊・西段', kind: 'hall', rect: { x: 24, y: 168, w: 532, h: 98 } },
  hall_nc: { id: 'hall_nc', name: '北走廊・中段', kind: 'hall', rect: { x: 572, y: 168, w: 536, h: 98 } },
  hall_ne: { id: 'hall_ne', name: '北走廊・東段', kind: 'hall', rect: { x: 1124, y: 168, w: 532, h: 98 } },

  // 西側長廊（分為北、南 2 段視線區）
  hall_wn: { id: 'hall_wn', name: '西側長廊・北', kind: 'hall', rect: { x: 268, y: 282, w: 108, h: 332 } },
  hall_ws: { id: 'hall_ws', name: '西側長廊・南', kind: 'hall', rect: { x: 268, y: 630, w: 108, h: 344 } },

  // 東側長廊（分為北、南 2 段視線區）
  hall_en: { id: 'hall_en', name: '東側長廊・北', kind: 'hall', rect: { x: 1304, y: 282, w: 108, h: 332 } },
  hall_es: { id: 'hall_es', name: '東側長廊・南', kind: 'hall', rect: { x: 1304, y: 630, w: 108, h: 344 } },

  // 西棟 3 大房間
  snack: { id: 'snack', name: '福利社', kind: 'wish', image: '/assets/scene_snack.jpg', rect: { x: 24, y: 282, w: 228, h: 214 } },
  infirmary: { id: 'infirmary', name: '西棟保健儲藏室', kind: 'key_alcove', rect: { x: 24, y: 512, w: 228, h: 220 } },
  club: { id: 'club', name: '社團活動室', kind: 'wish', image: '/assets/scene_club.jpg', rect: { x: 24, y: 748, w: 228, h: 226 } },

  // 東棟 3 大房間
  pc_lab: { id: 'pc_lab', name: '電腦教室', kind: 'wish', image: '/assets/scene_pc.jpg', rect: { x: 1428, y: 282, w: 228, h: 214 } },
  archive: { id: 'archive', name: '東棟教務檔案室', kind: 'key_alcove', rect: { x: 1428, y: 512, w: 228, h: 220 } },
  library: { id: 'library', name: '圖書閱覽室', kind: 'wish', image: '/assets/scene_library.jpg', rect: { x: 1428, y: 748, w: 228, h: 226 } },

  // 中央上層：宿管值班大樓與東西鑰匙間
  key_w: { id: 'key_w', name: '西側鑰匙櫃間', kind: 'key_alcove', rect: { x: 392, y: 282, w: 244, h: 174 } },
  office: { id: 'office', name: '宿管值班室', kind: 'office', image: '/assets/scene_office.jpg', rect: { x: 652, y: 282, w: 376, h: 174 } },
  key_e: { id: 'key_e', name: '東側信箱管理間', kind: 'key_alcove', rect: { x: 1044, y: 282, w: 244, h: 174 } },

  // 中央迴廊（中庭左右兩側陰影迴廊）
  cloister_w: { id: 'cloister_w', name: '中庭西迴廊', kind: 'hall', rect: { x: 392, y: 472, w: 120, h: 502 } },
  cloister_e: { id: 'cloister_e', name: '中庭東迴廊', kind: 'hall', rect: { x: 1168, y: 472, w: 120, h: 502 } },

  // 中央大型露天中庭（7 格寬廣廣場）+ 兩處布簾掩蔽區
  yard: { id: 'yard', name: '中央露天中庭花園', kind: 'yard', image: '/assets/scene_courtyard.jpg', rect: { x: 528, y: 472, w: 624, h: 502 } },
  bush: { id: 'bush', name: '花圃樹叢區', kind: 'cover', rect: { x: 540, y: 804, w: 214, h: 154 } },
  rack: { id: 'rack', name: '曬衣布簾區', kind: 'cover', rect: { x: 926, y: 804, w: 214, h: 154 } },

  // 南棟主走廊（分為西、中、東 3 段視線區）
  hall_sw: { id: 'hall_sw', name: '南走廊・西段', kind: 'hall', rect: { x: 24, y: 990, w: 532, h: 96 } },
  hall_sc: { id: 'hall_sc', name: '南走廊・中段', kind: 'hall', rect: { x: 572, y: 990, w: 536, h: 96 } },
  hall_se: { id: 'hall_se', name: '南走廊・東段', kind: 'hall', rect: { x: 1124, y: 990, w: 532, h: 96 } },

  // 南棟 2 大目標室 + 中央體育器材間
  cafeteria: { id: 'cafeteria', name: '學生餐廳廚房', kind: 'wish', image: '/assets/scene_cafeteria.jpg', rect: { x: 108, y: 1102, w: 474, h: 138 } },
  gym_store: { id: 'gym_store', name: '體育器材掩蔽間', kind: 'cover', rect: { x: 642, y: 1102, w: 396, h: 138 } },
  rooftop: { id: 'rooftop', name: '頂樓陽台', kind: 'wish', image: '/assets/scene_rooftop.jpg', rect: { x: 1098, y: 1102, w: 474, h: 138 } }
};

// 6 把不同顏色的專屬鑰匙（分散於校園各處）
export const KEYS = [
  { id: 'key_red', nodeId: 'KW2', name: '紅鑰匙', locationName: '西側鑰匙櫃間', color: '#ef4444', bg: '#7f1d1d' },
  { id: 'key_blue', nodeId: 'KE2', name: '藍鑰匙', locationName: '東側信箱管理間', color: '#3b82f6', bg: '#1e3a8a' },
  { id: 'key_yellow', nodeId: 'YARD_C', name: '黃鑰匙', locationName: '中庭中央噴水池', color: '#eab308', bg: '#713f12' },
  { id: 'key_green', nodeId: 'INF_S', name: '綠鑰匙', locationName: '西棟保健儲藏室', color: '#22c55e', bg: '#14532d' },
  { id: 'key_purple', nodeId: 'ARC_S', name: '紫鑰匙', locationName: '東棟教務檔案室', color: '#a855f7', bg: '#581c87' },
  { id: 'key_orange', nodeId: 'SH6', name: '橘鑰匙', locationName: '南走廊中段儲物櫃', color: '#f97316', bg: '#7c2d12' }
];

// 6 種固定違禁品任務（放在目標室深處格，須拿完專屬鑰匙後前往取得）
export const WISHES = [
  { id: 'snack', nodeId: 'SNACK_S', roomName: '福利社', itemName: '限量宵夜泡麵', name: '福利社・限量宵夜泡麵', icon: '🍜' },
  { id: 'club', nodeId: 'CLUB_S', roomName: '社團活動室', itemName: '被沒收的漫畫', name: '社團活動室・被沒收的漫畫', icon: '📚' },
  { id: 'cafeteria', nodeId: 'CAFE_C', roomName: '學生餐廳廚房', itemName: '宵夜冰布丁', name: '學生餐廳廚房・宵夜冰布丁', icon: '🍮' },
  { id: 'rooftop', nodeId: 'ROOF_C', roomName: '頂樓陽台', itemName: '午夜觀星望遠鏡', name: '頂樓陽台・午夜觀星望遠鏡', icon: '🌠' },
  { id: 'library', nodeId: 'LIB_S', roomName: '圖書閱覽室', itemName: '期中考秘笈', name: '圖書閱覽室・期中考秘笈', icon: '📖' },
  { id: 'pc_lab', nodeId: 'PC_S', roomName: '電腦教室', itemName: '通宵遊戲主機', name: '電腦教室・通宵遊戲主機', icon: '🎮' }
];

export const KEY_BY_ID = Object.fromEntries(KEYS.map((k) => [k.id, k]));
export const KEY_BY_NODE = Object.fromEntries(KEYS.map((k) => [k.nodeId, k]));
export const WISH_BY_ID = Object.fromEntries(WISHES.map((w) => [w.id, w]));

export const NODES = [
  // ===== 北棟 6 間學生寢室 (1-6) =====
  { id: 'D1', num: 1, label: '101寢', x: 142, y: 92, zone: 'dorm_1', role: 'dorm', dormIndex: 1 },
  { id: 'D2', num: 2, label: '102寢', x: 398, y: 92, zone: 'dorm_2', role: 'dorm', dormIndex: 2 },
  { id: 'D3', num: 3, label: '103寢', x: 654, y: 92, zone: 'dorm_3', role: 'dorm', dormIndex: 3 },
  { id: 'D4', num: 4, label: '104寢', x: 1026, y: 92, zone: 'dorm_4', role: 'dorm', dormIndex: 4 },
  { id: 'D5', num: 5, label: '105寢', x: 1282, y: 92, zone: 'dorm_5', role: 'dorm', dormIndex: 5 },
  { id: 'D6', num: 6, label: '106寢', x: 1538, y: 92, zone: 'dorm_6', role: 'dorm', dormIndex: 6 },

  // ===== 北棟主走廊 12 格 (11-22) =====
  { id: 'NH1', num: 11, label: '北1', x: 142, y: 218, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH2', num: 12, label: '北2', x: 274, y: 218, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH3', num: 13, label: '北3', x: 398, y: 218, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH4', num: 14, label: '北4', x: 514, y: 218, zone: 'hall_nw', role: 'corridor' },

  { id: 'NH5', num: 15, label: '北5', x: 634, y: 218, zone: 'hall_nc', role: 'corridor' },
  { id: 'NH6', num: 16, label: '北6', x: 760, y: 218, zone: 'hall_nc', role: 'corridor' },
  { id: 'NH7', num: 17, label: '北7', x: 920, y: 218, zone: 'hall_nc', role: 'corridor' },
  { id: 'NH8', num: 18, label: '北8', x: 1046, y: 218, zone: 'hall_nc', role: 'corridor' },

  { id: 'NH9', num: 19, label: '北9', x: 1166, y: 218, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH10', num: 20, label: '北10', x: 1282, y: 218, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH11', num: 21, label: '北11', x: 1406, y: 218, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH12', num: 22, label: '北12', x: 1538, y: 218, zone: 'hall_ne', role: 'corridor' },

  // ===== 西側長廊 8 格 (31-38) =====
  { id: 'WH1', num: 31, label: '西1', x: 322, y: 326, zone: 'hall_wn', role: 'corridor' },
  { id: 'WH2', num: 32, label: '西2', x: 322, y: 412, zone: 'hall_wn', role: 'corridor' },
  { id: 'WH3', num: 33, label: '西3', x: 322, y: 496, zone: 'hall_wn', role: 'corridor' },
  { id: 'WH4', num: 34, label: '西4', x: 322, y: 576, zone: 'hall_wn', role: 'corridor' },

  { id: 'WH5', num: 35, label: '西5', x: 322, y: 672, zone: 'hall_ws', role: 'corridor' },
  { id: 'WH6', num: 36, label: '西6', x: 322, y: 760, zone: 'hall_ws', role: 'corridor' },
  { id: 'WH7', num: 37, label: '西7', x: 322, y: 848, zone: 'hall_ws', role: 'corridor' },
  { id: 'WH8', num: 38, label: '西8', x: 322, y: 932, zone: 'hall_ws', role: 'corridor' },

  // ===== 東側長廊 8 格 (41-48) =====
  { id: 'EH1', num: 41, label: '東1', x: 1358, y: 326, zone: 'hall_en', role: 'corridor' },
  { id: 'EH2', num: 42, label: '東2', x: 1358, y: 412, zone: 'hall_en', role: 'corridor' },
  { id: 'EH3', num: 43, label: '東3', x: 1358, y: 496, zone: 'hall_en', role: 'corridor' },
  { id: 'EH4', num: 44, label: '東4', x: 1358, y: 576, zone: 'hall_en', role: 'corridor' },

  { id: 'EH5', num: 45, label: '東5', x: 1358, y: 672, zone: 'hall_es', role: 'corridor' },
  { id: 'EH6', num: 46, label: '東6', x: 1358, y: 760, zone: 'hall_es', role: 'corridor' },
  { id: 'EH7', num: 47, label: '東7', x: 1358, y: 848, zone: 'hall_es', role: 'corridor' },
  { id: 'EH8', num: 48, label: '東8', x: 1358, y: 932, zone: 'hall_es', role: 'corridor' },

  // ===== 西棟 3 大房間 (6 格) =====
  { id: 'SNACK_N', num: 51, label: '福利社門', x: 138, y: 344, zone: 'snack', role: 'room' },
  { id: 'SNACK_S', num: 52, label: '泡麵貨架', x: 138, y: 442, zone: 'snack', role: 'wish', wishId: 'snack' },
  { id: 'INF_N', num: 53, label: '保健室', x: 138, y: 574, zone: 'infirmary', role: 'room' },
  { id: 'INF_S', num: 54, label: '綠鑰匙箱', x: 138, y: 672, zone: 'infirmary', role: 'key', keyId: 'key_green' },
  { id: 'CLUB_N', num: 55, label: '社團沙發', x: 138, y: 810, zone: 'club', role: 'room' },
  { id: 'CLUB_S', num: 56, label: '漫畫書櫃', x: 138, y: 916, zone: 'club', role: 'wish', wishId: 'club' },

  // ===== 東棟 3 大房間 (6 格) =====
  { id: 'PC_N', num: 57, label: '電腦前排', x: 1542, y: 344, zone: 'pc_lab', role: 'room' },
  { id: 'PC_S', num: 58, label: '遊戲主機', x: 1542, y: 442, zone: 'pc_lab', role: 'wish', wishId: 'pc_lab' },
  { id: 'ARC_N', num: 59, label: '檔案室', x: 1542, y: 574, zone: 'archive', role: 'room' },
  { id: 'ARC_S', num: 60, label: '紫鑰匙櫃', x: 1542, y: 672, zone: 'archive', role: 'key', keyId: 'key_purple' },
  { id: 'LIB_N', num: 61, label: '閱覽長桌', x: 1542, y: 810, zone: 'library', role: 'room' },
  { id: 'LIB_S', num: 62, label: '秘笈書架', x: 1542, y: 916, zone: 'library', role: 'wish', wishId: 'library' },

  // ===== 中央上層：宿管值班室 + 東西鑰匙間 (7 格) =====
  { id: 'KW1', num: 63, label: '西鑰匙門', x: 452, y: 372, zone: 'key_w', role: 'room' },
  { id: 'KW2', num: 64, label: '紅鑰匙櫃', x: 572, y: 372, zone: 'key_w', role: 'key', keyId: 'key_red' },

  { id: 'OFFICE_W', num: 65, label: '教官桌', x: 730, y: 372, zone: 'office', role: 'guard_start' },
  { id: 'OFFICE_C', num: 66, label: '監視台', x: 840, y: 372, zone: 'office', role: 'guard_start' },
  { id: 'OFFICE_E', num: 67, label: '舍監桌', x: 950, y: 372, zone: 'office', role: 'guard_start' },

  { id: 'KE2', num: 68, label: '藍信箱架', x: 1108, y: 372, zone: 'key_e', role: 'key', keyId: 'key_blue' },
  { id: 'KE1', num: 69, label: '東信箱門', x: 1228, y: 372, zone: 'key_e', role: 'room' },

  // ===== 中庭左右迴廊 (4 格) =====
  { id: 'MID_W', num: 70, label: '西迴廊北', x: 452, y: 576, zone: 'cloister_w', role: 'corridor' },
  { id: 'MID_WS', num: 71, label: '西迴廊南', x: 452, y: 848, zone: 'cloister_w', role: 'corridor' },
  { id: 'MID_E', num: 72, label: '東迴廊北', x: 1228, y: 576, zone: 'cloister_e', role: 'corridor' },
  { id: 'MID_ES', num: 73, label: '東迴廊南', x: 1228, y: 848, zone: 'cloister_e', role: 'corridor' },

  // ===== 中央大型露天中庭 (7 格) + 花圃樹叢 (2 格) + 曬衣布簾 (2 格) =====
  { id: 'YARD_N', num: 74, label: '中庭北口', x: 840, y: 526, zone: 'yard', role: 'yard' },
  { id: 'YARD_NW', num: 75, label: '中庭西北', x: 636, y: 590, zone: 'yard', role: 'yard' },
  { id: 'YARD_NE', num: 76, label: '中庭東北', x: 1044, y: 590, zone: 'yard', role: 'yard' },
  { id: 'YARD_C', num: 77, label: '噴水池', x: 840, y: 662, zone: 'yard', role: 'key', keyId: 'key_yellow' },
  { id: 'YARD_SW', num: 78, label: '中庭西石道', x: 636, y: 730, zone: 'yard', role: 'yard' },
  { id: 'YARD_SE', num: 79, label: '中庭東石道', x: 1044, y: 730, zone: 'yard', role: 'yard' },
  { id: 'YARD_S', num: 80, label: '中庭南口', x: 840, y: 882, zone: 'yard', role: 'yard' },

  { id: 'BUSH_1', num: 81, label: '花圃西', x: 598, y: 888, zone: 'bush', role: 'cover' },
  { id: 'BUSH_2', num: 82, label: '花圃東', x: 702, y: 888, zone: 'bush', role: 'cover' },
  { id: 'RACK_1', num: 83, label: '曬衣西', x: 978, y: 888, zone: 'rack', role: 'cover' },
  { id: 'RACK_2', num: 84, label: '曬衣東', x: 1082, y: 888, zone: 'rack', role: 'cover' },

  // ===== 南棟主走廊 12 格 (91-102) =====
  { id: 'SH1', num: 91, label: '南1', x: 142, y: 1038, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH2', num: 92, label: '南2', x: 274, y: 1038, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH3', num: 93, label: '南3', x: 398, y: 1038, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH4', num: 94, label: '南4', x: 514, y: 1038, zone: 'hall_sw', role: 'corridor' },

  { id: 'SH5', num: 95, label: '南5', x: 634, y: 1038, zone: 'hall_sc', role: 'corridor' },
  { id: 'SH6', num: 96, label: '橘儲物櫃', x: 760, y: 1038, zone: 'hall_sc', role: 'key', keyId: 'key_orange' },
  { id: 'SH7', num: 97, label: '南7', x: 920, y: 1038, zone: 'hall_sc', role: 'corridor' },
  { id: 'SH8', num: 98, label: '南8', x: 1046, y: 1038, zone: 'hall_sc', role: 'corridor' },

  { id: 'SH9', num: 99, label: '南9', x: 1166, y: 1038, zone: 'hall_se', role: 'corridor' },
  { id: 'SH10', num: 100, label: '南10', x: 1282, y: 1038, zone: 'hall_se', role: 'corridor' },
  { id: 'SH11', num: 101, label: '南11', x: 1406, y: 1038, zone: 'hall_se', role: 'corridor' },
  { id: 'SH12', num: 102, label: '南12', x: 1538, y: 1038, zone: 'hall_se', role: 'corridor' },

  // ===== 南棟 2 大目標室 + 體育器材間 (8 格) =====
  { id: 'CAFE_W', num: 103, label: '餐廳西', x: 204, y: 1172, zone: 'cafeteria', role: 'room' },
  { id: 'CAFE_C', num: 104, label: '布丁冰箱', x: 344, y: 1172, zone: 'cafeteria', role: 'wish', wishId: 'cafeteria' },
  { id: 'CAFE_E', num: 105, label: '餐廳東', x: 486, y: 1172, zone: 'cafeteria', role: 'room' },

  { id: 'GYM_W', num: 106, label: '器材西', x: 760, y: 1172, zone: 'gym_store', role: 'cover' },
  { id: 'GYM_E', num: 107, label: '器材東', x: 920, y: 1172, zone: 'gym_store', role: 'cover' },

  { id: 'ROOF_W', num: 108, label: '陽台西', x: 1194, y: 1172, zone: 'rooftop', role: 'room' },
  { id: 'ROOF_C', num: 109, label: '觀星台', x: 1336, y: 1172, zone: 'rooftop', role: 'wish', wishId: 'rooftop' },
  { id: 'ROOF_E', num: 110, label: '陽台東', x: 1476, y: 1172, zone: 'rooftop', role: 'room' }
];

export const EDGES = [
  // 寢室門（無鎖門）
  { id: 'e_d1', from: 'D1', to: 'NH1', type: 'door' },
  { id: 'e_d2', from: 'D2', to: 'NH3', type: 'door' },
  { id: 'e_d3', from: 'D3', to: 'NH5', type: 'door' },
  { id: 'e_d4', from: 'D4', to: 'NH8', type: 'door' },
  { id: 'e_d5', from: 'D5', to: 'NH10', type: 'door' },
  { id: 'e_d6', from: 'D6', to: 'NH12', type: 'door' },

  // 北棟主走廊（2 處防火布簾分 3 段）
  { id: 'e_nh1_2', from: 'NH1', to: 'NH2', type: 'open' },
  { id: 'e_nh2_3', from: 'NH2', to: 'NH3', type: 'open' },
  { id: 'e_nh3_4', from: 'NH3', to: 'NH4', type: 'open' },
  { id: 'e_nh4_5', from: 'NH4', to: 'NH5', type: 'curtain' },
  { id: 'e_nh5_6', from: 'NH5', to: 'NH6', type: 'open' },
  { id: 'e_nh6_7', from: 'NH6', to: 'NH7', type: 'open' },
  { id: 'e_nh7_8', from: 'NH7', to: 'NH8', type: 'open' },
  { id: 'e_nh8_9', from: 'NH8', to: 'NH9', type: 'curtain' },
  { id: 'e_nh9_10', from: 'NH9', to: 'NH10', type: 'open' },
  { id: 'e_nh10_11', from: 'NH10', to: 'NH11', type: 'open' },
  { id: 'e_nh11_12', from: 'NH11', to: 'NH12', type: 'open' },

  // 北走廊接東西長廊（布簾區隔）
  { id: 'e_nh2_wh1', from: 'NH2', to: 'WH1', type: 'curtain' },
  { id: 'e_nh11_eh1', from: 'NH11', to: 'EH1', type: 'curtain' },

  // 西側長廊（WH4-WH5 中段布簾）
  { id: 'e_wh1_2', from: 'WH1', to: 'WH2', type: 'open' },
  { id: 'e_wh2_3', from: 'WH2', to: 'WH3', type: 'open' },
  { id: 'e_wh3_4', from: 'WH3', to: 'WH4', type: 'open' },
  { id: 'e_wh4_5', from: 'WH4', to: 'WH5', type: 'curtain' },
  { id: 'e_wh5_6', from: 'WH5', to: 'WH6', type: 'open' },
  { id: 'e_wh6_7', from: 'WH6', to: 'WH7', type: 'open' },
  { id: 'e_wh7_8', from: 'WH7', to: 'WH8', type: 'open' },
  { id: 'e_wh8_sh2', from: 'WH8', to: 'SH2', type: 'curtain' },

  // 東側長廊（EH4-EH5 中段布簾）
  { id: 'e_eh1_2', from: 'EH1', to: 'EH2', type: 'open' },
  { id: 'e_eh2_3', from: 'EH2', to: 'EH3', type: 'open' },
  { id: 'e_eh3_4', from: 'EH3', to: 'EH4', type: 'open' },
  { id: 'e_eh4_5', from: 'EH4', to: 'EH5', type: 'curtain' },
  { id: 'e_eh5_6', from: 'EH5', to: 'EH6', type: 'open' },
  { id: 'e_eh6_7', from: 'EH6', to: 'EH7', type: 'open' },
  { id: 'e_eh7_8', from: 'EH7', to: 'EH8', type: 'open' },
  { id: 'e_eh8_sh11', from: 'EH8', to: 'SH11', type: 'curtain' },

  // 西棟 3 大房間（福利社、保健室、社團室）
  { id: 'e_snack_in', from: 'SNACK_N', to: 'SNACK_S', type: 'open' },
  { id: 'e_snack_lock', from: 'SNACK_N', to: 'WH1', type: 'locked_door' },
  { id: 'e_snack_curt', from: 'SNACK_S', to: 'WH3', type: 'curtain' },

  { id: 'e_inf_in', from: 'INF_N', to: 'INF_S', type: 'open' },
  { id: 'e_inf_door', from: 'INF_N', to: 'WH4', type: 'door' },
  { id: 'e_inf_curt', from: 'INF_S', to: 'WH5', type: 'curtain' },

  { id: 'e_club_in', from: 'CLUB_N', to: 'CLUB_S', type: 'open' },
  { id: 'e_club_lock', from: 'CLUB_N', to: 'WH6', type: 'locked_door' },
  { id: 'e_club_curt', from: 'CLUB_S', to: 'SH1', type: 'curtain' },

  // 東棟 3 大房間（電腦教室、教務檔案室、圖書館）
  { id: 'e_pc_in', from: 'PC_N', to: 'PC_S', type: 'open' },
  { id: 'e_pc_lock', from: 'PC_N', to: 'EH1', type: 'locked_door' },
  { id: 'e_pc_curt', from: 'PC_S', to: 'EH3', type: 'curtain' },

  { id: 'e_arc_in', from: 'ARC_N', to: 'ARC_S', type: 'open' },
  { id: 'e_arc_door', from: 'ARC_N', to: 'EH4', type: 'door' },
  { id: 'e_arc_curt', from: 'ARC_S', to: 'EH5', type: 'curtain' },

  { id: 'e_lib_in', from: 'LIB_N', to: 'LIB_S', type: 'open' },
  { id: 'e_lib_lock', from: 'LIB_N', to: 'EH6', type: 'locked_door' },
  { id: 'e_lib_curt', from: 'LIB_S', to: 'SH12', type: 'curtain' },

  // 中央上層：值班室 & 東西鑰匙間
  { id: 'e_kw_in', from: 'KW1', to: 'KW2', type: 'open' },
  { id: 'e_kw_nh4', from: 'KW1', to: 'NH4', type: 'curtain' },
  { id: 'e_kw_wh2', from: 'KW1', to: 'WH2', type: 'door' },
  { id: 'e_kw_midw', from: 'KW1', to: 'MID_W', type: 'curtain' },

  { id: 'e_off_wc', from: 'OFFICE_W', to: 'OFFICE_C', type: 'open' },
  { id: 'e_off_ce', from: 'OFFICE_C', to: 'OFFICE_E', type: 'open' },
  { id: 'e_off_nh6', from: 'OFFICE_W', to: 'NH6', type: 'door' },
  { id: 'e_off_nh7', from: 'OFFICE_E', to: 'NH7', type: 'door' },
  { id: 'e_off_yard', from: 'OFFICE_C', to: 'YARD_N', type: 'locked_door' },

  { id: 'e_ke_in', from: 'KE2', to: 'KE1', type: 'open' },
  { id: 'e_ke_nh9', from: 'KE1', to: 'NH9', type: 'curtain' },
  { id: 'e_ke_eh2', from: 'KE1', to: 'EH2', type: 'door' },
  { id: 'e_ke_mide', from: 'KE1', to: 'MID_E', type: 'curtain' },

  // 左右迴廊連接長廊、中庭與南走廊
  { id: 'e_midw_in', from: 'MID_W', to: 'MID_WS', type: 'open' },
  { id: 'e_midw_wh4', from: 'MID_W', to: 'WH4', type: 'door' },
  { id: 'e_midws_wh7', from: 'MID_WS', to: 'WH7', type: 'door' },
  { id: 'e_midw_ynw', from: 'MID_W', to: 'YARD_NW', type: 'curtain' },
  { id: 'e_midws_bush', from: 'MID_WS', to: 'BUSH_1', type: 'curtain' },
  { id: 'e_midws_sh3', from: 'MID_WS', to: 'SH3', type: 'curtain' },

  { id: 'e_mide_in', from: 'MID_E', to: 'MID_ES', type: 'open' },
  { id: 'e_mide_eh4', from: 'MID_E', to: 'EH4', type: 'door' },
  { id: 'e_mides_eh7', from: 'MID_ES', to: 'EH7', type: 'door' },
  { id: 'e_mide_yne', from: 'MID_E', to: 'YARD_NE', type: 'curtain' },
  { id: 'e_mides_rack', from: 'MID_ES', to: 'RACK_2', type: 'curtain' },
  { id: 'e_mides_sh10', from: 'MID_ES', to: 'SH10', type: 'curtain' },

  // 中央大型露天中庭（7 格十字網格）
  { id: 'e_yn_nw', from: 'YARD_N', to: 'YARD_NW', type: 'open' },
  { id: 'e_yn_ne', from: 'YARD_N', to: 'YARD_NE', type: 'open' },
  { id: 'e_yn_c', from: 'YARD_N', to: 'YARD_C', type: 'open' },
  { id: 'e_ynw_c', from: 'YARD_NW', to: 'YARD_C', type: 'open' },
  { id: 'e_yne_c', from: 'YARD_NE', to: 'YARD_C', type: 'open' },
  { id: 'e_ynw_sw', from: 'YARD_NW', to: 'YARD_SW', type: 'open' },
  { id: 'e_yne_se', from: 'YARD_NE', to: 'YARD_SE', type: 'open' },
  { id: 'e_yc_sw', from: 'YARD_C', to: 'YARD_SW', type: 'open' },
  { id: 'e_yc_se', from: 'YARD_C', to: 'YARD_SE', type: 'open' },
  { id: 'e_yc_s', from: 'YARD_C', to: 'YARD_S', type: 'open' },

  // 花圃樹叢 & 曬衣布簾區（布簾遮蔽視線）
  { id: 'e_bush_in', from: 'BUSH_1', to: 'BUSH_2', type: 'open' },
  { id: 'e_bush_ysw', from: 'BUSH_1', to: 'YARD_SW', type: 'curtain' },
  { id: 'e_bush_ys', from: 'BUSH_2', to: 'YARD_S', type: 'curtain' },
  { id: 'e_bush_sh5', from: 'BUSH_2', to: 'SH5', type: 'curtain' },

  { id: 'e_rack_in', from: 'RACK_1', to: 'RACK_2', type: 'open' },
  { id: 'e_rack_yse', from: 'RACK_2', to: 'YARD_SE', type: 'curtain' },
  { id: 'e_rack_ys', from: 'RACK_1', to: 'YARD_S', type: 'curtain' },
  { id: 'e_rack_sh8', from: 'RACK_1', to: 'SH8', type: 'curtain' },

  // 中庭南口接南走廊
  { id: 'e_ys_sh6', from: 'YARD_S', to: 'SH6', type: 'door' },
  { id: 'e_ys_sh7', from: 'YARD_S', to: 'SH7', type: 'door' },

  // 南棟主走廊（2 處布簾分 3 段）
  { id: 'e_sh1_2', from: 'SH1', to: 'SH2', type: 'open' },
  { id: 'e_sh2_3', from: 'SH2', to: 'SH3', type: 'open' },
  { id: 'e_sh3_4', from: 'SH3', to: 'SH4', type: 'open' },
  { id: 'e_sh4_5', from: 'SH4', to: 'SH5', type: 'curtain' },
  { id: 'e_sh5_6', from: 'SH5', to: 'SH6', type: 'open' },
  { id: 'e_sh6_7', from: 'SH6', to: 'SH7', type: 'open' },
  { id: 'e_sh7_8', from: 'SH7', to: 'SH8', type: 'open' },
  { id: 'e_sh8_9', from: 'SH8', to: 'SH9', type: 'curtain' },
  { id: 'e_sh9_10', from: 'SH9', to: 'SH10', type: 'open' },
  { id: 'e_sh10_11', from: 'SH10', to: 'SH11', type: 'open' },
  { id: 'e_sh11_12', from: 'SH11', to: 'SH12', type: 'open' },

  // 南棟 2 大目標室 + 中央體育器材間
  { id: 'e_cafe_wc', from: 'CAFE_W', to: 'CAFE_C', type: 'open' },
  { id: 'e_cafe_ce', from: 'CAFE_C', to: 'CAFE_E', type: 'open' },
  { id: 'e_cafe_lock', from: 'CAFE_W', to: 'SH2', type: 'locked_door' },
  { id: 'e_cafe_curt', from: 'CAFE_E', to: 'SH4', type: 'curtain' },

  { id: 'e_gym_in', from: 'GYM_W', to: 'GYM_E', type: 'open' },
  { id: 'e_gym_sh6', from: 'GYM_W', to: 'SH6', type: 'curtain' },
  { id: 'e_gym_sh7', from: 'GYM_E', to: 'SH7', type: 'curtain' },

  { id: 'e_roof_wc', from: 'ROOF_W', to: 'ROOF_C', type: 'open' },
  { id: 'e_roof_ce', from: 'ROOF_C', to: 'ROOF_E', type: 'open' },
  { id: 'e_roof_curt', from: 'ROOF_W', to: 'SH9', type: 'curtain' },
  { id: 'e_roof_lock', from: 'ROOF_E', to: 'SH11', type: 'locked_door' }
];

export const PATROL_HINTS = {
  chief: ['OFFICE_W', 'NH6', 'NH5', 'NH4', 'NH3', 'NH2', 'WH1', 'WH2', 'WH3', 'WH4', 'WH5', 'WH6', 'WH7', 'WH8', 'SH2', 'SH3', 'SH4', 'SH5', 'SH6', 'SH7', 'SH8', 'SH9', 'SH10', 'SH11', 'EH8', 'EH7', 'EH6', 'EH5', 'EH4', 'EH3', 'EH2', 'EH1', 'NH11', 'NH10', 'NH9', 'NH8', 'NH7'],
  warden: ['OFFICE_E', 'OFFICE_C', 'YARD_N', 'YARD_C', 'YARD_S', 'SH6', 'SH5', 'BUSH_2', 'BUSH_1', 'MID_WS', 'MID_W', 'KW1', 'NH4', 'NH5', 'NH6', 'NH7', 'NH8', 'NH9', 'KE1', 'MID_E', 'MID_ES', 'RACK_2', 'RACK_1', 'YARD_S', 'YARD_C']
};

/**
 * 官方「固定巡邏路徑卡」牌庫（14 條雙向巡邏路線 + 2 張原地迴轉卡 = 16 張，對應原版 p.20）
 * 巡邏樞紐六角站點：OFFICE_W / OFFICE_E / WH4 / EH4 / YARD_C / SH4 / SH9
 * 每條路線皆可正向或反向行駛（只要起點與宿管目前位置相符即可選取！）
 */
export const PATROL_HUBS = ['OFFICE_W', 'OFFICE_E', 'WH4', 'EH4', 'YARD_C', 'SH4', 'SH9'];

export const PATROL_PATH_CARDS = [
  {
    id: 'pc_nw_outer',
    name: '北西外環線',
    color: '#ef4444',
    nodes: ['OFFICE_W', 'NH6', 'NH5', 'NH4', 'NH3', 'NH2', 'WH1', 'WH2', 'WH3', 'WH4']
  },
  {
    id: 'pc_nw_inner',
    name: '西鑰匙捷徑線',
    color: '#f97316',
    nodes: ['OFFICE_W', 'NH6', 'NH5', 'NH4', 'KW1', 'WH2', 'WH3', 'WH4']
  },
  {
    id: 'pc_offw_yard',
    name: '西值班中庭線',
    color: '#eab308',
    nodes: ['OFFICE_W', 'OFFICE_C', 'YARD_N', 'YARD_C']
  },
  {
    id: 'pc_ne_outer',
    name: '北東外環線',
    color: '#3b82f6',
    nodes: ['OFFICE_E', 'NH7', 'NH8', 'NH9', 'NH10', 'NH11', 'EH1', 'EH2', 'EH3', 'EH4']
  },
  {
    id: 'pc_ne_inner',
    name: '東信箱捷徑線',
    color: '#06b6d4',
    nodes: ['OFFICE_E', 'NH7', 'NH8', 'NH9', 'KE1', 'EH2', 'EH3', 'EH4']
  },
  {
    id: 'pc_offe_yard',
    name: '東值班中庭線',
    color: '#f59e0b',
    nodes: ['OFFICE_E', 'OFFICE_C', 'YARD_N', 'YARD_C']
  },
  {
    id: 'pc_wh_south',
    name: '西側長廊南線',
    color: '#22c55e',
    nodes: ['WH4', 'WH5', 'WH6', 'WH7', 'WH8', 'SH2', 'SH3', 'SH4']
  },
  {
    id: 'pc_wh_cloister',
    name: '西迴廊直下線',
    color: '#10b981',
    nodes: ['WH4', 'MID_W', 'MID_WS', 'SH3', 'SH4']
  },
  {
    id: 'pc_wh_yard',
    name: '西中庭切入線',
    color: '#84cc16',
    nodes: ['WH4', 'MID_W', 'YARD_NW', 'YARD_C']
  },
  {
    id: 'pc_eh_south',
    name: '東側長廊南線',
    color: '#a855f7',
    nodes: ['EH4', 'EH5', 'EH6', 'EH7', 'EH8', 'SH11', 'SH10', 'SH9']
  },
  {
    id: 'pc_eh_cloister',
    name: '東迴廊直下線',
    color: '#ec4899',
    nodes: ['EH4', 'MID_E', 'MID_ES', 'SH10', 'SH9']
  },
  {
    id: 'pc_eh_yard',
    name: '東中庭切入線',
    color: '#8b5cf6',
    nodes: ['EH4', 'MID_E', 'YARD_NE', 'YARD_C']
  },
  {
    id: 'pc_yard_sw',
    name: '中庭花圃南線',
    color: '#14b8a6',
    nodes: ['YARD_C', 'YARD_SW', 'BUSH_1', 'BUSH_2', 'SH5', 'SH4']
  },
  {
    id: 'pc_yard_se',
    name: '中庭曬衣南線',
    color: '#f43f5e',
    nodes: ['YARD_C', 'YARD_SE', 'RACK_2', 'RACK_1', 'SH8', 'SH9']
  },
  {
    id: 'pc_south_cross',
    name: '南走廊橫貫線',
    color: '#38bdf8',
    nodes: ['SH4', 'SH5', 'SH6', 'SH7', 'SH8', 'SH9']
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
