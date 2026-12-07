/**
 * 青楓高中・午夜立體校園 4.1（148 格全非對稱有機迷宮版｜頂排統一寢室｜2200×1620）
 *
 * 頂排統一配置 6 間學生寢室（101–103、201–203），下方校舍完全打破左右對稱：
 * 1. 【北廊非對稱分段】：西北側由布簾切為短廊（利學生出房閃避），東北側為 6 格開闊亮燈大長廊（利宿管壓制）。
 * 2. 【偏西宿管總部 + 廣播室 + 偏東不對稱大中庭】：
 *    宿管總部偏移中偏西，大中庭偏移中偏東，內嵌「橫向溫室花棚」與「縱向曬衣竹架」。
 * 3. 【東側王者走廊 + 東翼露天觀星台 + 高塔圖書館】：
 *    貫穿南北的 7 格「東玻璃大長廊」為宿管最強狙擊動脈；外緣藏有「電腦教室 → 東北配電間(藍鑰匙) ↔ 東翼露天觀星台＆水塔(望遠鏡) ↔ 密林書架迷宮(秘笈)」垂直暗道！
 * 4. 【西翼多層潛行迷宮】：
 *    完全沒有筆直長廊，由「福利社(泡麵) ↔ 零食後倉 ↔ 保健病床簾(綠鑰匙) ↔ 社團漫畫幕後(漫畫) ↔ 地下鍋爐管間 ↔ 餐廳冷凍庫(布丁)」構成多向迴圈。
 * 5. 【中南大體育館 + 舞台幕後(橘鑰匙) + 教務檔案密室(紫鑰匙)】：
 *    錯位南穿堂串聯西南餐廳、中南 6 格開闊大體育館與東南圖書館暗巷！
 */

export const MAP_WIDTH = 2200;
export const MAP_HEIGHT = 1620;

export const ZONES = {
  // ===== 1. 最上排統一 6 間學生寢室（安全區）=====
  dorm_1: { id: 'dorm_1', name: '101 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 24, y: 20, w: 344, h: 134 } },
  dorm_2: { id: 'dorm_2', name: '102 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 384, y: 20, w: 344, h: 134 } },
  dorm_3: { id: 'dorm_3', name: '103 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 744, y: 20, w: 344, h: 134 } },
  dorm_4: { id: 'dorm_4', name: '201 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 1104, y: 20, w: 344, h: 134 } },
  dorm_5: { id: 'dorm_5', name: '202 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 1464, y: 20, w: 344, h: 134 } },
  dorm_6: { id: 'dorm_6', name: '203 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 1824, y: 20, w: 352, h: 134 } },

  // ===== 2. 非對稱三段北走廊（西短折角 vs 東 6 格大直廊）=====
  hall_nw_w: { id: 'hall_nw_w', name: '西北木棧短廊', kind: 'hall', rect: { x: 24, y: 170, w: 460, h: 102 } },
  hall_nw_e: { id: 'hall_nw_e', name: '中北折角廊（4格）', kind: 'hall', rect: { x: 500, y: 170, w: 590, h: 102 } },
  hall_ne: { id: 'hall_ne', name: '東北亮燈大長廊（6格開闊）', kind: 'hall', rect: { x: 1106, y: 170, w: 1070, h: 102 } },

  // ===== 3. 西翼上段：福利社 + 零食後倉暗道 + 狹窄西舊梯廊 =====
  snack: { id: 'snack', name: '福利社大賣場（5格）', kind: 'wish', image: '/assets/scene_snack.jpg', rect: { x: 24, y: 288, w: 300, h: 242 } },
  hall_wn: { id: 'hall_wn', name: '西舊梯廊', kind: 'hall', rect: { x: 340, y: 288, w: 100, h: 242 } },
  snack_back: { id: 'snack_back', name: '福利社零食後倉', kind: 'cover', rect: { x: 24, y: 544, w: 416, h: 96 } },

  // ===== 4. 中偏西（非對稱！）：紅鑰匙管理室 + 宿管值班總部 + 校園廣播室 =====
  key_w: { id: 'key_w', name: '西樓梯鑰匙室', kind: 'key_alcove', rect: { x: 458, y: 288, w: 222, h: 208 } },
  office: { id: 'office', name: '宿管值班總部（5格）', kind: 'office', image: '/assets/scene_office.jpg', rect: { x: 696, y: 288, w: 460, h: 208 } },
  broadcast: { id: 'broadcast', name: '校園廣播控制室', kind: 'cover', rect: { x: 1172, y: 288, w: 300, h: 208 } },

  // ===== 5. 東側王者通道：7 格超長玻璃大長廊 + 東穿堂門廳 =====
  hall_east_grand: { id: 'hall_east_grand', name: '東玻璃大長廊（7格）', kind: 'hall', rect: { x: 1488, y: 288, w: 112, h: 728 } },
  east_vestibule: { id: 'east_vestibule', name: '東穿堂門廳', kind: 'hall', rect: { x: 1488, y: 1032, w: 112, h: 238 } },

  // ===== 6. 東翼上中段：電腦教室 + 東北配電藍鑰匙間 + 東翼觀星大露台＆水塔暗角 =====
  pc_lab: { id: 'pc_lab', name: '電腦教室大廳（5格）', kind: 'wish', image: '/assets/scene_pc.jpg', rect: { x: 1618, y: 288, w: 342, h: 266 } },
  key_e: { id: 'key_e', name: '東北配電鑰匙間', kind: 'key_alcove', rect: { x: 1976, y: 288, w: 200, h: 266 } },
  rooftop: { id: 'rooftop', name: '東翼露天觀星台（5格開闊）', kind: 'wish', image: '/assets/scene_rooftop.jpg', rect: { x: 1618, y: 570, w: 356, h: 260 } },
  roof_tank: { id: 'roof_tank', name: '水塔布簾暗角', kind: 'cover', rect: { x: 1990, y: 570, w: 186, h: 260 } },

  // ===== 7. 西翼中段（學生潛行天堂！）：病床簾 + 保健室 + 西拱門廊 + 社團 + 鍋爐管間 =====
  inf_curt: { id: 'inf_curt', name: '病床簾幕隔間', kind: 'cover', rect: { x: 24, y: 656, w: 178, h: 274 } },
  infirmary: { id: 'infirmary', name: '西棟保健室', kind: 'key_alcove', rect: { x: 218, y: 656, w: 222, h: 274 } },
  cloister_w: { id: 'cloister_w', name: '西拱門陰影廊', kind: 'hall', rect: { x: 458, y: 512, w: 164, h: 418 } },

  club_nook: { id: 'club_nook', name: '漫畫舞台幕後', kind: 'cover', rect: { x: 24, y: 946, w: 178, h: 324 } },
  club: { id: 'club', name: '社團活動大廳（4格）', kind: 'wish', image: '/assets/scene_club.jpg', rect: { x: 218, y: 946, w: 220, h: 324 } },
  boiler: { id: 'boiler', name: '地下鍋爐管間', kind: 'cover', rect: { x: 454, y: 946, w: 168, h: 216 } },

  // ===== 8. 偏東不對稱大中庭（13格開闊）+ 橫向溫室花棚 & 縱向曬衣竹架 =====
  yard: { id: 'yard', name: '中央偏心大中庭（13格開闊）', kind: 'yard', image: '/assets/scene_courtyard.jpg', rect: { x: 638, y: 512, w: 832, h: 640 } },
  bush: { id: 'bush', name: '溫室花棚（3格掩護）', kind: 'cover', rect: { x: 658, y: 558, w: 300, h: 138 } },
  rack: { id: 'rack', name: '曬衣竹架（3格掩護）', kind: 'cover', rect: { x: 1254, y: 806, w: 196, h: 326 } },

  // ===== 9. 南棟錯位通道 + 西南學生餐廳與冷凍庫 =====
  hall_sw: { id: 'hall_sw', name: '西南餐飲側廊', kind: 'hall', rect: { x: 454, y: 1176, w: 290, h: 94 } },
  hall_south_c: { id: 'hall_south_c', name: '中南大穿堂（6格開闊）', kind: 'hall', rect: { x: 760, y: 1168, w: 710, h: 102 } },

  cafe_pantry: { id: 'cafe_pantry', name: '餐廳冷凍庫布簾', kind: 'cover', rect: { x: 24, y: 1286, w: 186, h: 314 } },
  cafeteria: { id: 'cafeteria', name: '學生餐廳大廳（6格）', kind: 'wish', image: '/assets/scene_cafeteria.jpg', rect: { x: 226, y: 1286, w: 518, h: 314 } },

  // ===== 10. 中南大體育館 + 舞台幕後 + 教務檔案密室 =====
  gym: { id: 'gym', name: '室內大體育館（6格開闊）', kind: 'hall', rect: { x: 760, y: 1286, w: 394, h: 314 } },
  gym_stage: { id: 'gym_stage', name: '舞台幕後布簾', kind: 'cover', rect: { x: 1170, y: 1286, w: 158, h: 314 } },
  archive: { id: 'archive', name: '教務檔案室', kind: 'key_alcove', rect: { x: 1344, y: 1286, w: 256, h: 152 } },
  arc_vault: { id: 'arc_vault', name: '密檔櫃布簾深處', kind: 'cover', rect: { x: 1344, y: 1454, w: 256, h: 146 } },

  // ===== 11. 東南高塔圖書館 + 密林書架迷宮 + 東南暗巷迴廊 =====
  library: { id: 'library', name: '東南圖書館閱覽廳（6格）', kind: 'wish', image: '/assets/scene_library.jpg', rect: { x: 1618, y: 846, w: 334, h: 600 } },
  lib_stack: { id: 'lib_stack', name: '密林書架迷宮', kind: 'cover', rect: { x: 1968, y: 846, w: 208, h: 600 } },
  south_alley_e: { id: 'south_alley_e', name: '東南暗巷迴廊（4格）', kind: 'hall', rect: { x: 1618, y: 1462, w: 558, h: 138 } }
};

// 6 把不同顏色的專屬鑰匙（各自藏在不同區域的獨特戰術點！）
export const KEYS = [
  { id: 'key_red', nodeId: 'KW2', name: '紅鑰匙', locationName: '西樓梯鑰匙室', color: '#ef4444', bg: '#7f1d1d' },
  { id: 'key_blue', nodeId: 'KE2', name: '藍鑰匙', locationName: '東北配電鑰匙間', color: '#3b82f6', bg: '#1e3a8a' },
  { id: 'key_yellow', nodeId: 'YARD_C', name: '黃鑰匙', locationName: '大中庭中央噴水池', color: '#eab308', bg: '#713f12' },
  { id: 'key_green', nodeId: 'INF_C1', name: '綠鑰匙', locationName: '保健室病床簾幕', color: '#22c55e', bg: '#14532d' },
  { id: 'key_purple', nodeId: 'ARC_V1', name: '紫鑰匙', locationName: '密檔櫃布簾深處', color: '#a855f7', bg: '#581c87' },
  { id: 'key_orange', nodeId: 'STG2', name: '橘鑰匙', locationName: '體育館舞台幕後', color: '#f97316', bg: '#7c2d12' }
];

// 6 種固定違禁品任務（錯落分佈於西福利社、西社團、西南冷庫、東電腦教室、東觀星水塔、東南書海！）
export const WISHES = [
  { id: 'snack', nodeId: 'SNK4', roomName: '福利社大賣場', itemName: '限量宵夜泡麵', name: '福利社・限量宵夜泡麵', icon: '🍜' },
  { id: 'club', nodeId: 'CLB_N2', roomName: '漫畫舞台幕後', itemName: '被沒收的漫畫', name: '社團幕後・被沒收的漫畫', icon: '📚' },
  { id: 'cafeteria', nodeId: 'CAFE_P3', roomName: '餐廳冷凍庫', itemName: '宵夜冰布丁', name: '餐廳冷凍庫・宵夜冰布丁', icon: '🍮' },
  { id: 'rooftop', nodeId: 'ROOF_T1', roomName: '東翼觀星水塔角', itemName: '午夜觀星望遠鏡', name: '東翼水塔・午夜觀星望遠鏡', icon: '🌠' },
  { id: 'library', nodeId: 'LIB_S4', roomName: '密林書架深處', itemName: '期中考秘笈', name: '密林書架・期中考秘笈', icon: '📖' },
  { id: 'pc_lab', nodeId: 'PC4', roomName: '電腦教室大廳', itemName: '通宵遊戲主機', name: '電腦教室・通宵遊戲主機', icon: '🎮' }
];

export const KEY_BY_ID = Object.fromEntries(KEYS.map((k) => [k.id, k]));
export const KEY_BY_NODE = Object.fromEntries(KEYS.map((k) => [k.nodeId, k]));
export const WISH_BY_ID = Object.fromEntries(WISHES.map((w) => [w.id, w]));

export const NODES = [
  // ===== 1. 最上排 6 間學生寢室 (1-6) =====
  { id: 'D1', num: 1, label: '101寢', x: 196, y: 102, zone: 'dorm_1', role: 'dorm', dormIndex: 1 },
  { id: 'D2', num: 2, label: '102寢', x: 556, y: 102, zone: 'dorm_2', role: 'dorm', dormIndex: 2 },
  { id: 'D3', num: 3, label: '103寢', x: 916, y: 102, zone: 'dorm_3', role: 'dorm', dormIndex: 3 },
  { id: 'D4', num: 4, label: '201寢', x: 1276, y: 102, zone: 'dorm_4', role: 'dorm', dormIndex: 4 },
  { id: 'D5', num: 5, label: '202寢', x: 1636, y: 102, zone: 'dorm_5', role: 'dorm', dormIndex: 5 },
  { id: 'D6', num: 6, label: '203寢', x: 2000, y: 102, zone: 'dorm_6', role: 'dorm', dormIndex: 6 },

  // ===== 2. 非對稱三段北走廊 (13 格) =====
  { id: 'NW1', num: 7, label: '西棧1', x: 112, y: 234, zone: 'hall_nw_w', role: 'corridor' },
  { id: 'NW2', num: 8, label: '西棧2', x: 256, y: 234, zone: 'hall_nw_w', role: 'corridor' },
  { id: 'NW3', num: 9, label: '西棧3', x: 404, y: 234, zone: 'hall_nw_w', role: 'corridor' },

  { id: 'NW4', num: 10, label: '中棧4', x: 564, y: 234, zone: 'hall_nw_e', role: 'corridor' },
  { id: 'NW5', num: 11, label: '中棧5', x: 716, y: 234, zone: 'hall_nw_e', role: 'corridor' },
  { id: 'NW6', num: 12, label: '中棧6', x: 868, y: 234, zone: 'hall_nw_e', role: 'corridor' },
  { id: 'NW7', num: 13, label: '中棧7', x: 1024, y: 234, zone: 'hall_nw_e', role: 'corridor' },

  { id: 'NE1', num: 14, label: '北東1', x: 1178, y: 234, zone: 'hall_ne', role: 'corridor' },
  { id: 'NE2', num: 15, label: '北東2', x: 1344, y: 234, zone: 'hall_ne', role: 'corridor' },
  { id: 'NE3', num: 16, label: '北東3', x: 1516, y: 234, zone: 'hall_ne', role: 'corridor' },
  { id: 'NE4', num: 17, label: '北東4', x: 1684, y: 234, zone: 'hall_ne', role: 'corridor' },
  { id: 'NE5', num: 18, label: '北東5', x: 1852, y: 234, zone: 'hall_ne', role: 'corridor' },
  { id: 'NE6', num: 19, label: '北東6', x: 2036, y: 234, zone: 'hall_ne', role: 'corridor' },

  // ===== 3. 西翼上段：福利社 (5 格) + 西舊梯廊 (3 格) + 零食後倉 (3 格) =====
  { id: 'SNK1', num: 20, label: '福利西北', x: 88, y: 364, zone: 'snack', role: 'room' },
  { id: 'SNK2', num: 21, label: '結帳櫃檯', x: 262, y: 364, zone: 'snack', role: 'room' },
  { id: 'SNK5', num: 22, label: '中島貨架', x: 174, y: 422, zone: 'snack', role: 'room' },
  { id: 'SNK3', num: 23, label: '冷飲冰櫃', x: 88, y: 486, zone: 'snack', role: 'room' },
  { id: 'SNK4', num: 24, label: '泡麵密櫃', x: 262, y: 486, zone: 'snack', role: 'wish', wishId: 'snack' },

  { id: 'WN1', num: 25, label: '舊梯北', x: 390, y: 354, zone: 'hall_wn', role: 'corridor' },
  { id: 'WN2', num: 26, label: '舊梯中', x: 390, y: 426, zone: 'hall_wn', role: 'corridor' },
  { id: 'WN3', num: 27, label: '舊梯南', x: 390, y: 498, zone: 'hall_wn', role: 'corridor' },

  { id: 'SNK_B1', num: 28, label: '後倉西', x: 96, y: 604, zone: 'snack_back', role: 'cover' },
  { id: 'SNK_B2', num: 29, label: '後倉中', x: 234, y: 604, zone: 'snack_back', role: 'cover' },
  { id: 'SNK_B3', num: 30, label: '後倉東', x: 378, y: 604, zone: 'snack_back', role: 'cover' },

  // ===== 4. 中偏西：紅鑰匙室 (3 格) + 宿管值班總部 (5 格) + 校園廣播室 (3 格) =====
  { id: 'KW1', num: 31, label: '西鑰門', x: 516, y: 368, zone: 'key_w', role: 'room' },
  { id: 'KW2', num: 32, label: '紅鑰匙櫃', x: 626, y: 368, zone: 'key_w', role: 'key', keyId: 'key_red' },
  { id: 'KW3', num: 33, label: '西鑰南', x: 570, y: 458, zone: 'key_w', role: 'room' },

  { id: 'OFF_NW', num: 34, label: '西監控台', x: 808, y: 364, zone: 'office', role: 'guard_start' },
  { id: 'OFF_NE', num: 35, label: '東監控台', x: 1044, y: 364, zone: 'office', role: 'guard_start' },
  { id: 'OFFICE_W', num: 36, label: '教官桌', x: 786, y: 454, zone: 'office', role: 'guard_start' },
  { id: 'OFFICE_C', num: 37, label: '中央值班', x: 926, y: 454, zone: 'office', role: 'guard_start' },
  { id: 'OFFICE_E', num: 38, label: '舍監桌', x: 1066, y: 454, zone: 'office', role: 'guard_start' },

  { id: 'BC1', num: 39, label: '播音室', x: 1244, y: 368, zone: 'broadcast', role: 'cover' },
  { id: 'BC2', num: 40, label: '控音台', x: 1404, y: 368, zone: 'broadcast', role: 'cover' },
  { id: 'BC3', num: 41, label: '廣播南門', x: 1322, y: 458, zone: 'broadcast', role: 'cover' },

  // ===== 5. 東側 7 格超長玻璃大長廊 + 東穿堂門廳 (9 格) =====
  { id: 'EG1', num: 42, label: '東玻1', x: 1544, y: 360, zone: 'hall_east_grand', role: 'corridor' },
  { id: 'EG2', num: 43, label: '東玻2', x: 1544, y: 462, zone: 'hall_east_grand', role: 'corridor' },
  { id: 'EG3', num: 44, label: '東玻3', x: 1544, y: 564, zone: 'hall_east_grand', role: 'corridor' },
  { id: 'EG4', num: 45, label: '東玻4', x: 1544, y: 666, zone: 'hall_east_grand', role: 'corridor' },
  { id: 'EG5', num: 46, label: '東玻5', x: 1544, y: 768, zone: 'hall_east_grand', role: 'corridor' },
  { id: 'EG6', num: 47, label: '東玻6', x: 1544, y: 870, zone: 'hall_east_grand', role: 'corridor' },
  { id: 'EG7', num: 48, label: '東玻7', x: 1544, y: 974, zone: 'hall_east_grand', role: 'corridor' },

  { id: 'EV1', num: 49, label: '東門廳北', x: 1544, y: 1110, zone: 'east_vestibule', role: 'corridor' },
  { id: 'EV2', num: 50, label: '東門廳南', x: 1544, y: 1222, zone: 'east_vestibule', role: 'corridor' },

  // ===== 6. 東翼上中段：電腦教室 (5 格) + 配電藍鑰匙間 (3 格) + 觀星大露台 (5 格) + 水塔暗角 (2 格) =====
  { id: 'PC1', num: 51, label: '電腦北門', x: 1688, y: 362, zone: 'pc_lab', role: 'room' },
  { id: 'PC2', num: 52, label: '講台區', x: 1882, y: 362, zone: 'pc_lab', role: 'room' },
  { id: 'PC3', num: 53, label: '螢幕排', x: 1784, y: 438, zone: 'pc_lab', role: 'room' },
  { id: 'PC5', num: 54, label: '電腦西角', x: 1688, y: 514, zone: 'pc_lab', role: 'room' },
  { id: 'PC4', num: 55, label: '遊戲主機', x: 1882, y: 514, zone: 'pc_lab', role: 'wish', wishId: 'pc_lab' },

  { id: 'KE1', num: 56, label: '配電北', x: 2042, y: 364, zone: 'key_e', role: 'room' },
  { id: 'KE2', num: 57, label: '藍配電箱', x: 2116, y: 446, zone: 'key_e', role: 'key', keyId: 'key_blue' },
  { id: 'KE3', num: 58, label: '配電南', x: 2042, y: 516, zone: 'key_e', role: 'room' },

  { id: 'ROOF1', num: 59, label: '露台西北', x: 1694, y: 654, zone: 'rooftop', role: 'room' },
  { id: 'ROOF2', num: 60, label: '露台東北', x: 1886, y: 654, zone: 'rooftop', role: 'room' },
  { id: 'ROOF3', num: 61, label: '觀星台心', x: 1790, y: 718, zone: 'rooftop', role: 'room' },
  { id: 'ROOF4', num: 62, label: '露台西南', x: 1694, y: 786, zone: 'rooftop', role: 'room' },
  { id: 'ROOF5', num: 63, label: '露台東南', x: 1886, y: 786, zone: 'rooftop', role: 'room' },

  { id: 'ROOF_T1', num: 64, label: '觀星望遠鏡', x: 2082, y: 660, zone: 'roof_tank', role: 'wish', wishId: 'rooftop' },
  { id: 'ROOF_T2', num: 65, label: '水塔暗門', x: 2082, y: 780, zone: 'roof_tank', role: 'cover' },

  // ===== 7. 西翼中段：保健室 + 簾幕 (5 格) + 西拱門廊 (4 格) + 社團與幕後 (6 格) + 鍋爐管間 (3 格) =====
  { id: 'INF_C1', num: 66, label: '綠急救箱', x: 112, y: 744, zone: 'inf_curt', role: 'key', keyId: 'key_green' },
  { id: 'INF_C2', num: 67, label: '病床簾南', x: 112, y: 874, zone: 'inf_curt', role: 'cover' },

  { id: 'INF1', num: 68, label: '保健北', x: 282, y: 738, zone: 'infirmary', role: 'room' },
  { id: 'INF2', num: 69, label: '護理桌', x: 386, y: 804, zone: 'infirmary', role: 'room' },
  { id: 'INF3', num: 70, label: '藥品櫃', x: 282, y: 878, zone: 'infirmary', role: 'room' },

  { id: 'CW1', num: 71, label: '西拱1', x: 540, y: 584, zone: 'cloister_w', role: 'corridor' },
  { id: 'CW2', num: 72, label: '西拱2', x: 540, y: 684, zone: 'cloister_w', role: 'corridor' },
  { id: 'CW3', num: 73, label: '西拱3', x: 540, y: 786, zone: 'cloister_w', role: 'corridor' },
  { id: 'CW4', num: 74, label: '西拱4', x: 540, y: 886, zone: 'cloister_w', role: 'corridor' },

  { id: 'CLB_N1', num: 75, label: '舞台簾北', x: 112, y: 1036, zone: 'club_nook', role: 'cover' },
  { id: 'CLB_N2', num: 76, label: '漫畫密櫃', x: 112, y: 1196, zone: 'club_nook', role: 'wish', wishId: 'club' },

  { id: 'CLB1', num: 77, label: '社團門', x: 280, y: 1036, zone: 'club', role: 'room' },
  { id: 'CLB2', num: 78, label: '社團沙發', x: 386, y: 1036, zone: 'club', role: 'room' },
  { id: 'CLB3', num: 79, label: '社團白板', x: 280, y: 1196, zone: 'club', role: 'room' },
  { id: 'CLB4', num: 80, label: '社團南口', x: 386, y: 1196, zone: 'club', role: 'room' },

  { id: 'BOIL1', num: 81, label: '鍋爐北閥', x: 500, y: 1022, zone: 'boiler', role: 'cover' },
  { id: 'BOIL2', num: 82, label: '蒸氣管東', x: 582, y: 1054, zone: 'boiler', role: 'cover' },
  { id: 'BOIL3', num: 83, label: '鍋爐南口', x: 516, y: 1124, zone: 'boiler', role: 'cover' },

  // ===== 8. 偏東不對稱大中庭 (13 格) + 橫向溫室花棚 (3 格) + 縱向曬衣竹架 (3 格) =====
  { id: 'BUSH1', num: 84, label: '花棚西', x: 714, y: 646, zone: 'bush', role: 'cover' },
  { id: 'BUSH2', num: 85, label: '花棚中', x: 808, y: 646, zone: 'bush', role: 'cover' },
  { id: 'BUSH3', num: 86, label: '花棚東', x: 902, y: 646, zone: 'bush', role: 'cover' },

  { id: 'Y_N1', num: 87, label: '中庭北西', x: 1054, y: 586, zone: 'yard', role: 'yard' },
  { id: 'Y_N2', num: 88, label: '中庭北東', x: 1226, y: 586, zone: 'yard', role: 'yard' },
  { id: 'Y_NE', num: 89, label: '中庭東北', x: 1396, y: 586, zone: 'yard', role: 'yard' },

  { id: 'Y_W1', num: 90, label: '西石階', x: 724, y: 786, zone: 'yard', role: 'yard' },
  { id: 'Y_CL', num: 91, label: '噴池西', x: 916, y: 760, zone: 'yard', role: 'yard' },
  { id: 'YARD_C', num: 92, label: '中央噴水池', x: 1100, y: 760, zone: 'yard', role: 'key', keyId: 'key_yellow' },
  { id: 'Y_E1', num: 93, label: '東花壇道', x: 1310, y: 720, zone: 'yard', role: 'yard' },

  { id: 'Y_W2', num: 94, label: '中庭西南', x: 790, y: 928, zone: 'yard', role: 'yard' },
  { id: 'Y_CS', num: 95, label: '中庭南心', x: 1018, y: 920, zone: 'yard', role: 'yard' },
  { id: 'Y_CE', num: 96, label: '竹架西坪', x: 1176, y: 920, zone: 'yard', role: 'yard' },

  { id: 'Y_SW', num: 97, label: '南口西坪', x: 826, y: 1076, zone: 'yard', role: 'yard' },
  { id: 'Y_S1', num: 98, label: '南口中', x: 1006, y: 1080, zone: 'yard', role: 'yard' },
  { id: 'Y_S2', num: 99, label: '南口東', x: 1176, y: 1080, zone: 'yard', role: 'yard' },

  { id: 'RACK1', num: 100, label: '曬衣北', x: 1352, y: 888, zone: 'rack', role: 'cover' },
  { id: 'RACK2', num: 101, label: '曬衣中', x: 1352, y: 984, zone: 'rack', role: 'cover' },
  { id: 'RACK3', num: 102, label: '曬衣南', x: 1352, y: 1080, zone: 'rack', role: 'cover' },

  // ===== 9. 南棟錯位通道 (8 格) =====
  { id: 'SW1', num: 103, label: '西餐廊1', x: 536, y: 1236, zone: 'hall_sw', role: 'corridor' },
  { id: 'SW2', num: 104, label: '西餐廊2', x: 676, y: 1236, zone: 'hall_sw', role: 'corridor' },

  { id: 'SC1', num: 105, label: '南穿1', x: 822, y: 1230, zone: 'hall_south_c', role: 'corridor' },
  { id: 'SC2', num: 106, label: '南穿2', x: 940, y: 1230, zone: 'hall_south_c', role: 'corridor' },
  { id: 'SC3', num: 107, label: '南穿3', x: 1058, y: 1230, zone: 'hall_south_c', role: 'corridor' },
  { id: 'SC4', num: 108, label: '南穿4', x: 1176, y: 1230, zone: 'hall_south_c', role: 'corridor' },
  { id: 'SC5', num: 109, label: '南穿5', x: 1294, y: 1230, zone: 'hall_south_c', role: 'corridor' },
  { id: 'SC6', num: 110, label: '南穿6', x: 1412, y: 1230, zone: 'hall_south_c', role: 'corridor' },

  // ===== 10. 西南餐廳與冷凍庫 (9 格) =====
  { id: 'CAFE_P1', num: 111, label: '冷庫北門', x: 116, y: 1358, zone: 'cafe_pantry', role: 'cover' },
  { id: 'CAFE_P2', num: 112, label: '冷凍走道', x: 116, y: 1452, zone: 'cafe_pantry', role: 'cover' },
  { id: 'CAFE_P3', num: 113, label: '布丁冰櫃', x: 116, y: 1546, zone: 'cafe_pantry', role: 'wish', wishId: 'cafeteria' },

  { id: 'CAFE1', num: 114, label: '餐桌西', x: 304, y: 1378, zone: 'cafeteria', role: 'room' },
  { id: 'CAFE2', num: 115, label: '餐桌中', x: 484, y: 1378, zone: 'cafeteria', role: 'room' },
  { id: 'CAFE3', num: 116, label: '出餐台', x: 664, y: 1378, zone: 'cafeteria', role: 'room' },
  { id: 'CAFE4', num: 117, label: '廚房西', x: 304, y: 1524, zone: 'cafeteria', role: 'room' },
  { id: 'CAFE5', num: 118, label: '廚房中', x: 484, y: 1524, zone: 'cafeteria', role: 'room' },
  { id: 'CAFE6', num: 119, label: '廚房東', x: 664, y: 1524, zone: 'cafeteria', role: 'room' },

  // ===== 11. 中南大體育館 (6 格) + 舞台幕後 (2 格) + 教務檔案密室 (4 格) =====
  { id: 'GYM1', num: 120, label: '看台西', x: 834, y: 1378, zone: 'gym', role: 'room' },
  { id: 'GYM2', num: 121, label: '中場北', x: 958, y: 1378, zone: 'gym', role: 'room' },
  { id: 'GYM3', num: 122, label: '看台東', x: 1082, y: 1378, zone: 'gym', role: 'room' },
  { id: 'GYM4', num: 123, label: '球架西', x: 834, y: 1524, zone: 'gym', role: 'room' },
  { id: 'GYM5', num: 124, label: '中場南', x: 958, y: 1524, zone: 'gym', role: 'room' },
  { id: 'GYM6', num: 125, label: '球架東', x: 1082, y: 1524, zone: 'gym', role: 'room' },

  { id: 'STG1', num: 126, label: '舞台北幕', x: 1249, y: 1380, zone: 'gym_stage', role: 'cover' },
  { id: 'STG2', num: 127, label: '橘器材箱', x: 1249, y: 1524, zone: 'gym_stage', role: 'key', keyId: 'key_orange' },

  { id: 'ARC1', num: 128, label: '檔案西', x: 1412, y: 1376, zone: 'archive', role: 'room' },
  { id: 'ARC2', num: 129, label: '教務櫃', x: 1532, y: 1376, zone: 'archive', role: 'room' },
  { id: 'ARC_V1', num: 130, label: '紫密檔櫃', x: 1412, y: 1540, zone: 'arc_vault', role: 'key', keyId: 'key_purple' },
  { id: 'ARC_V2', num: 131, label: '密室暗門', x: 1532, y: 1540, zone: 'arc_vault', role: 'cover' },

  // ===== 12. 東南圖書館 (6 格) + 密林書架 (4 格) + 東南暗巷迴廊 (4 格) =====
  { id: 'LIB1', num: 132, label: '圖館北門', x: 1694, y: 944, zone: 'library', role: 'room' },
  { id: 'LIB2', num: 133, label: '新書區', x: 1866, y: 944, zone: 'library', role: 'room' },
  { id: 'LIB3', num: 134, label: '閱覽西桌', x: 1694, y: 1146, zone: 'library', role: 'room' },
  { id: 'LIB4', num: 135, label: '閱覽東桌', x: 1866, y: 1146, zone: 'library', role: 'room' },
  { id: 'LIB5', num: 136, label: '圖館南門', x: 1694, y: 1354, zone: 'library', role: 'room' },
  { id: 'LIB6', num: 137, label: '期刊角', x: 1866, y: 1354, zone: 'library', role: 'room' },

  { id: 'LIB_S1', num: 138, label: '書架北', x: 2072, y: 944, zone: 'lib_stack', role: 'cover' },
  { id: 'LIB_S2', num: 139, label: '典藏排', x: 2072, y: 1084, zone: 'lib_stack', role: 'cover' },
  { id: 'LIB_S3', num: 140, label: '書架暗廊', x: 2072, y: 1224, zone: 'lib_stack', role: 'cover' },
  { id: 'LIB_S4', num: 141, label: '秘笈密架', x: 2072, y: 1364, zone: 'lib_stack', role: 'wish', wishId: 'library' },

  { id: 'SE1', num: 142, label: '東暗巷1', x: 1684, y: 1540, zone: 'south_alley_e', role: 'corridor' },
  { id: 'SE2', num: 143, label: '東暗巷2', x: 1820, y: 1540, zone: 'south_alley_e', role: 'corridor' },
  { id: 'SE3', num: 144, label: '東暗巷3', x: 1956, y: 1540, zone: 'south_alley_e', role: 'corridor' },
  { id: 'SE4', num: 145, label: '東暗巷4', x: 2092, y: 1540, zone: 'south_alley_e', role: 'corridor' }
];

export const EDGES = [
  // ===== 6 間頂排學生寢室門（無鎖門）=====
  { id: 'e_d1', from: 'D1', to: 'NW2', type: 'door' },
  { id: 'e_d2', from: 'D2', to: 'NW4', type: 'door' },
  { id: 'e_d3', from: 'D3', to: 'NW6', type: 'door' },
  { id: 'e_d4', from: 'D4', to: 'NE2', type: 'door' },
  { id: 'e_d5', from: 'D5', to: 'NE4', type: 'door' },
  { id: 'e_d6', from: 'D6', to: 'NE6', type: 'door' },

  // ===== 非對稱三段北走廊（西布簾短廊 vs 東 6 格開闊長廊）=====
  { id: 'e_nw1_2', from: 'NW1', to: 'NW2', type: 'open' },
  { id: 'e_nw2_3', from: 'NW2', to: 'NW3', type: 'open' },
  { id: 'e_nw3_4', from: 'NW3', to: 'NW4', type: 'curtain' },
  { id: 'e_nw4_5', from: 'NW4', to: 'NW5', type: 'open' },
  { id: 'e_nw5_6', from: 'NW5', to: 'NW6', type: 'open' },
  { id: 'e_nw6_7', from: 'NW6', to: 'NW7', type: 'open' },
  { id: 'e_nw7_ne1', from: 'NW7', to: 'NE1', type: 'curtain' },
  { id: 'e_ne1_2', from: 'NE1', to: 'NE2', type: 'open' },
  { id: 'e_ne2_3', from: 'NE2', to: 'NE3', type: 'open' },
  { id: 'e_ne3_4', from: 'NE3', to: 'NE4', type: 'open' },
  { id: 'e_ne4_5', from: 'NE4', to: 'NE5', type: 'open' },
  { id: 'e_ne5_6', from: 'NE5', to: 'NE6', type: 'open' },

  // ===== 西翼上段：福利社 + 西舊梯廊 + 零食後倉 =====
  { id: 'e_nw1_snk1', from: 'NW1', to: 'SNK1', type: 'locked_door' },
  { id: 'e_nw3_wn1', from: 'NW3', to: 'WN1', type: 'curtain' },
  { id: 'e_wn1_2', from: 'WN1', to: 'WN2', type: 'open' },
  { id: 'e_wn2_3', from: 'WN2', to: 'WN3', type: 'open' },
  { id: 'e_wn1_snk2', from: 'WN1', to: 'SNK2', type: 'door' },
  { id: 'e_wn3_snk4', from: 'WN3', to: 'SNK4', type: 'locked_door' },
  { id: 'e_snk1_2', from: 'SNK1', to: 'SNK2', type: 'open' },
  { id: 'e_snk1_3', from: 'SNK1', to: 'SNK3', type: 'open' },
  { id: 'e_snk1_5', from: 'SNK1', to: 'SNK5', type: 'open' },
  { id: 'e_snk2_5', from: 'SNK2', to: 'SNK5', type: 'open' },
  { id: 'e_snk3_5', from: 'SNK3', to: 'SNK5', type: 'open' },
  { id: 'e_snk4_5', from: 'SNK4', to: 'SNK5', type: 'open' },
  { id: 'e_snk3_4', from: 'SNK3', to: 'SNK4', type: 'open' },
  { id: 'e_snk3_b1', from: 'SNK3', to: 'SNK_B1', type: 'curtain' },
  { id: 'e_snk4_b2', from: 'SNK4', to: 'SNK_B2', type: 'curtain' },
  { id: 'e_wn3_b3', from: 'WN3', to: 'SNK_B3', type: 'curtain' },
  { id: 'e_snkb1_2', from: 'SNK_B1', to: 'SNK_B2', type: 'open' },
  { id: 'e_snkb2_3', from: 'SNK_B2', to: 'SNK_B3', type: 'open' },

  // ===== 中偏西：西鑰匙室 + 宿管值班總部 + 校園廣播室 =====
  { id: 'e_nw4_kw1', from: 'NW4', to: 'KW1', type: 'door' },
  { id: 'e_wn1_kw1', from: 'WN1', to: 'KW1', type: 'door' },
  { id: 'e_kw1_2', from: 'KW1', to: 'KW2', type: 'open' },
  { id: 'e_kw1_3', from: 'KW1', to: 'KW3', type: 'open' },
  { id: 'e_kw2_3', from: 'KW2', to: 'KW3', type: 'open' },
  { id: 'e_kw2_offnw', from: 'KW2', to: 'OFF_NW', type: 'locked_door' },
  { id: 'e_kw3_offw', from: 'KW3', to: 'OFFICE_W', type: 'door' },

  { id: 'e_nw6_offnw', from: 'NW6', to: 'OFF_NW', type: 'door' },
  { id: 'e_nw7_offne', from: 'NW7', to: 'OFF_NE', type: 'door' },
  { id: 'e_off_nw_w', from: 'OFF_NW', to: 'OFFICE_W', type: 'open' },
  { id: 'e_off_nw_ne', from: 'OFF_NW', to: 'OFF_NE', type: 'open' },
  { id: 'e_off_nw_c', from: 'OFF_NW', to: 'OFFICE_C', type: 'open' },
  { id: 'e_off_ne_e', from: 'OFF_NE', to: 'OFFICE_E', type: 'open' },
  { id: 'e_off_ne_c', from: 'OFF_NE', to: 'OFFICE_C', type: 'open' },
  { id: 'e_off_w_c', from: 'OFFICE_W', to: 'OFFICE_C', type: 'open' },
  { id: 'e_off_c_e', from: 'OFFICE_C', to: 'OFFICE_E', type: 'open' },
  { id: 'e_offe_bc3', from: 'OFFICE_E', to: 'BC3', type: 'door' },

  { id: 'e_ne1_bc1', from: 'NE1', to: 'BC1', type: 'door' },
  { id: 'e_ne2_bc2', from: 'NE2', to: 'BC2', type: 'curtain' },
  { id: 'e_bc1_2', from: 'BC1', to: 'BC2', type: 'open' },
  { id: 'e_bc1_3', from: 'BC1', to: 'BC3', type: 'open' },
  { id: 'e_bc2_3', from: 'BC2', to: 'BC3', type: 'open' },
  { id: 'e_bc2_eg1', from: 'BC2', to: 'EG1', type: 'curtain' },
  { id: 'e_bc3_yn2', from: 'BC3', to: 'Y_N2', type: 'curtain' },

  // ===== 東側 7 格玻璃大長廊 + 東穿堂門廳 =====
  { id: 'e_ne3_eg1', from: 'NE3', to: 'EG1', type: 'curtain' },
  { id: 'e_eg1_2', from: 'EG1', to: 'EG2', type: 'open' },
  { id: 'e_eg2_3', from: 'EG2', to: 'EG3', type: 'open' },
  { id: 'e_eg3_4', from: 'EG3', to: 'EG4', type: 'open' },
  { id: 'e_eg4_5', from: 'EG4', to: 'EG5', type: 'open' },
  { id: 'e_eg5_6', from: 'EG5', to: 'EG6', type: 'open' },
  { id: 'e_eg6_7', from: 'EG6', to: 'EG7', type: 'open' },
  { id: 'e_eg7_ev1', from: 'EG7', to: 'EV1', type: 'curtain' },
  { id: 'e_ev1_2', from: 'EV1', to: 'EV2', type: 'open' },

  // ===== 東翼上中段：電腦教室 + 配電藍鑰匙間 + 露天觀星台 + 水塔暗角 =====
  { id: 'e_ne4_pc1', from: 'NE4', to: 'PC1', type: 'door' },
  { id: 'e_ne5_pc2', from: 'NE5', to: 'PC2', type: 'locked_door' },
  { id: 'e_ne6_ke1', from: 'NE6', to: 'KE1', type: 'door' },
  { id: 'e_eg1_pc1', from: 'EG1', to: 'PC1', type: 'door' },
  { id: 'e_eg3_pc5', from: 'EG3', to: 'PC5', type: 'locked_door' },
  { id: 'e_pc1_2', from: 'PC1', to: 'PC2', type: 'open' },
  { id: 'e_pc1_3', from: 'PC1', to: 'PC3', type: 'open' },
  { id: 'e_pc2_3', from: 'PC2', to: 'PC3', type: 'open' },
  { id: 'e_pc3_4', from: 'PC3', to: 'PC4', type: 'open' },
  { id: 'e_pc3_5', from: 'PC3', to: 'PC5', type: 'open' },
  { id: 'e_pc4_5', from: 'PC4', to: 'PC5', type: 'open' },
  { id: 'e_pc2_ke1', from: 'PC2', to: 'KE1', type: 'curtain' },
  { id: 'e_pc4_ke3', from: 'PC4', to: 'KE3', type: 'curtain' },
  { id: 'e_ke1_2', from: 'KE1', to: 'KE2', type: 'open' },
  { id: 'e_ke1_3', from: 'KE1', to: 'KE3', type: 'open' },
  { id: 'e_ke2_3', from: 'KE2', to: 'KE3', type: 'open' },

  { id: 'e_eg4_roof1', from: 'EG4', to: 'ROOF1', type: 'door' },
  { id: 'e_eg5_roof4', from: 'EG5', to: 'ROOF4', type: 'door' },
  { id: 'e_pc5_roof1', from: 'PC5', to: 'ROOF1', type: 'door' },
  { id: 'e_pc4_roof2', from: 'PC4', to: 'ROOF2', type: 'curtain' },
  { id: 'e_roof1_2', from: 'ROOF1', to: 'ROOF2', type: 'open' },
  { id: 'e_roof1_3', from: 'ROOF1', to: 'ROOF3', type: 'open' },
  { id: 'e_roof2_3', from: 'ROOF2', to: 'ROOF3', type: 'open' },
  { id: 'e_roof3_4', from: 'ROOF3', to: 'ROOF4', type: 'open' },
  { id: 'e_roof3_5', from: 'ROOF3', to: 'ROOF5', type: 'open' },
  { id: 'e_roof4_5', from: 'ROOF4', to: 'ROOF5', type: 'open' },
  { id: 'e_ke3_rt1', from: 'KE3', to: 'ROOF_T1', type: 'locked_door' },
  { id: 'e_roof2_rt1', from: 'ROOF2', to: 'ROOF_T1', type: 'locked_door' },
  { id: 'e_roof5_rt2', from: 'ROOF5', to: 'ROOF_T2', type: 'curtain' },
  { id: 'e_rt1_2', from: 'ROOF_T1', to: 'ROOF_T2', type: 'open' },
  { id: 'e_roof4_lib1', from: 'ROOF4', to: 'LIB1', type: 'door' },
  { id: 'e_roof5_lib2', from: 'ROOF5', to: 'LIB2', type: 'door' },
  { id: 'e_rt2_libs1', from: 'ROOF_T2', to: 'LIB_S1', type: 'curtain' },

  // ===== 西翼中段：保健室 + 簾幕 + 西拱門廊 + 社團 + 鍋爐管間 =====
  { id: 'e_snkb1_infc1', from: 'SNK_B1', to: 'INF_C1', type: 'curtain' },
  { id: 'e_snkb2_inf1', from: 'SNK_B2', to: 'INF1', type: 'door' },
  { id: 'e_snkb3_inf2', from: 'SNK_B3', to: 'INF2', type: 'door' },
  { id: 'e_infc1_2', from: 'INF_C1', to: 'INF_C2', type: 'open' },
  { id: 'e_inf1_c1', from: 'INF1', to: 'INF_C1', type: 'curtain' },
  { id: 'e_inf3_c2', from: 'INF3', to: 'INF_C2', type: 'curtain' },
  { id: 'e_inf1_2', from: 'INF1', to: 'INF2', type: 'open' },
  { id: 'e_inf2_3', from: 'INF2', to: 'INF3', type: 'open' },
  { id: 'e_inf1_3', from: 'INF1', to: 'INF3', type: 'open' },
  { id: 'e_inf2_cw3', from: 'INF2', to: 'CW3', type: 'door' },

  { id: 'e_kw3_cw1', from: 'KW3', to: 'CW1', type: 'door' },
  { id: 'e_snkb3_cw1', from: 'SNK_B3', to: 'CW1', type: 'curtain' },
  { id: 'e_cw1_2', from: 'CW1', to: 'CW2', type: 'open' },
  { id: 'e_cw2_3', from: 'CW2', to: 'CW3', type: 'open' },
  { id: 'e_cw3_4', from: 'CW3', to: 'CW4', type: 'open' },

  { id: 'e_infc2_clbn1', from: 'INF_C2', to: 'CLB_N1', type: 'curtain' },
  { id: 'e_inf3_clb1', from: 'INF3', to: 'CLB1', type: 'door' },
  { id: 'e_clbn1_2', from: 'CLB_N1', to: 'CLB_N2', type: 'open' },
  { id: 'e_clb1_n1', from: 'CLB1', to: 'CLB_N1', type: 'curtain' },
  { id: 'e_clb3_n2', from: 'CLB3', to: 'CLB_N2', type: 'locked_door' },
  { id: 'e_clb1_2', from: 'CLB1', to: 'CLB2', type: 'open' },
  { id: 'e_clb1_3', from: 'CLB1', to: 'CLB3', type: 'open' },
  { id: 'e_clb2_4', from: 'CLB2', to: 'CLB4', type: 'open' },
  { id: 'e_clb3_4', from: 'CLB3', to: 'CLB4', type: 'open' },

  { id: 'e_cw4_boil1', from: 'CW4', to: 'BOIL1', type: 'curtain' },
  { id: 'e_clb2_boil1', from: 'CLB2', to: 'BOIL1', type: 'door' },
  { id: 'e_clb4_boil3', from: 'CLB4', to: 'BOIL3', type: 'curtain' },
  { id: 'e_boil1_2', from: 'BOIL1', to: 'BOIL2', type: 'open' },
  { id: 'e_boil1_3', from: 'BOIL1', to: 'BOIL3', type: 'open' },
  { id: 'e_boil2_3', from: 'BOIL2', to: 'BOIL3', type: 'open' },
  { id: 'e_boil3_sw1', from: 'BOIL3', to: 'SW1', type: 'curtain' },
  { id: 'e_clb4_sw1', from: 'CLB4', to: 'SW1', type: 'door' },

  // ===== 偏東不對稱大中庭 + 溫室花棚 + 曬衣竹架 =====
  { id: 'e_cw1_bush1', from: 'CW1', to: 'BUSH1', type: 'curtain' },
  { id: 'e_offw_bush2', from: 'OFFICE_W', to: 'BUSH2', type: 'curtain' },
  { id: 'e_bush1_2', from: 'BUSH1', to: 'BUSH2', type: 'open' },
  { id: 'e_bush2_3', from: 'BUSH2', to: 'BUSH3', type: 'open' },
  { id: 'e_bush1_yw1', from: 'BUSH1', to: 'Y_W1', type: 'curtain' },
  { id: 'e_bush3_ycl', from: 'BUSH3', to: 'Y_CL', type: 'curtain' },
  { id: 'e_bush3_yn1', from: 'BUSH3', to: 'Y_N1', type: 'curtain' },

  { id: 'e_offc_yn1', from: 'OFFICE_C', to: 'Y_N1', type: 'door' },
  { id: 'e_yn1_2', from: 'Y_N1', to: 'Y_N2', type: 'open' },
  { id: 'e_yn2_ne', from: 'Y_N2', to: 'Y_NE', type: 'open' },
  { id: 'e_yne_eg2', from: 'Y_NE', to: 'EG2', type: 'door' },
  { id: 'e_yn1_ycl', from: 'Y_N1', to: 'Y_CL', type: 'open' },
  { id: 'e_yn1_yc', from: 'Y_N1', to: 'YARD_C', type: 'open' },
  { id: 'e_yn2_yc', from: 'Y_N2', to: 'YARD_C', type: 'open' },
  { id: 'e_yn2_ye1', from: 'Y_N2', to: 'Y_E1', type: 'open' },
  { id: 'e_yne_ye1', from: 'Y_NE', to: 'Y_E1', type: 'open' },
  { id: 'e_ye1_eg4', from: 'Y_E1', to: 'EG4', type: 'door' },

  { id: 'e_cw3_yw1', from: 'CW3', to: 'Y_W1', type: 'door' },
  { id: 'e_yw1_ycl', from: 'Y_W1', to: 'Y_CL', type: 'open' },
  { id: 'e_yw1_yw2', from: 'Y_W1', to: 'Y_W2', type: 'open' },
  { id: 'e_ycl_yc', from: 'Y_CL', to: 'YARD_C', type: 'open' },
  { id: 'e_ycl_yw2', from: 'Y_CL', to: 'Y_W2', type: 'open' },
  { id: 'e_ycl_ycs', from: 'Y_CL', to: 'Y_CS', type: 'open' },
  { id: 'e_yc_ye1', from: 'YARD_C', to: 'Y_E1', type: 'open' },
  { id: 'e_yc_ycs', from: 'YARD_C', to: 'Y_CS', type: 'open' },
  { id: 'e_yc_yce', from: 'YARD_C', to: 'Y_CE', type: 'open' },
  { id: 'e_ye1_yce', from: 'Y_E1', to: 'Y_CE', type: 'open' },

  { id: 'e_boil2_yw2', from: 'BOIL2', to: 'Y_W2', type: 'curtain' },
  { id: 'e_yw2_ycs', from: 'Y_W2', to: 'Y_CS', type: 'open' },
  { id: 'e_yw2_ysw', from: 'Y_W2', to: 'Y_SW', type: 'open' },
  { id: 'e_ycs_yce', from: 'Y_CS', to: 'Y_CE', type: 'open' },
  { id: 'e_ycs_ys1', from: 'Y_CS', to: 'Y_S1', type: 'open' },
  { id: 'e_yce_ys2', from: 'Y_CE', to: 'Y_S2', type: 'open' },
  { id: 'e_ysw_ys1', from: 'Y_SW', to: 'Y_S1', type: 'open' },
  { id: 'e_ys1_ys2', from: 'Y_S1', to: 'Y_S2', type: 'open' },

  { id: 'e_ye1_rack1', from: 'Y_E1', to: 'RACK1', type: 'curtain' },
  { id: 'e_yce_rack1', from: 'Y_CE', to: 'RACK1', type: 'curtain' },
  { id: 'e_ys2_rack3', from: 'Y_S2', to: 'RACK3', type: 'curtain' },
  { id: 'e_rack1_2', from: 'RACK1', to: 'RACK2', type: 'open' },
  { id: 'e_rack2_3', from: 'RACK2', to: 'RACK3', type: 'open' },
  { id: 'e_rack1_eg6', from: 'RACK1', to: 'EG6', type: 'curtain' },
  { id: 'e_rack3_sc6', from: 'RACK3', to: 'SC6', type: 'curtain' },

  // ===== 南棟錯位通道 =====
  { id: 'e_sw1_2', from: 'SW1', to: 'SW2', type: 'open' },
  { id: 'e_sw2_sc1', from: 'SW2', to: 'SC1', type: 'curtain' },
  { id: 'e_ysw_sc1', from: 'Y_SW', to: 'SC1', type: 'door' },
  { id: 'e_ys1_sc3', from: 'Y_S1', to: 'SC3', type: 'door' },
  { id: 'e_ys2_sc4', from: 'Y_S2', to: 'SC4', type: 'door' },

  { id: 'e_sc1_2', from: 'SC1', to: 'SC2', type: 'open' },
  { id: 'e_sc2_3', from: 'SC2', to: 'SC3', type: 'open' },
  { id: 'e_sc3_4', from: 'SC3', to: 'SC4', type: 'open' },
  { id: 'e_sc4_5', from: 'SC4', to: 'SC5', type: 'open' },
  { id: 'e_sc5_6', from: 'SC5', to: 'SC6', type: 'open' },
  { id: 'e_sc6_ev2', from: 'SC6', to: 'EV2', type: 'curtain' },

  // ===== 西南餐廳與冷凍庫 =====
  { id: 'e_clbn2_cafep1', from: 'CLB_N2', to: 'CAFE_P1', type: 'curtain' },
  { id: 'e_cafep1_2', from: 'CAFE_P1', to: 'CAFE_P2', type: 'open' },
  { id: 'e_cafep2_3', from: 'CAFE_P2', to: 'CAFE_P3', type: 'open' },
  { id: 'e_cafep1_cafe1', from: 'CAFE_P1', to: 'CAFE1', type: 'curtain' },
  { id: 'e_cafep3_cafe4', from: 'CAFE_P3', to: 'CAFE4', type: 'locked_door' },

  { id: 'e_clb3_cafe1', from: 'CLB3', to: 'CAFE1', type: 'locked_door' },
  { id: 'e_sw1_cafe2', from: 'SW1', to: 'CAFE2', type: 'door' },
  { id: 'e_sw2_cafe3', from: 'SW2', to: 'CAFE3', type: 'door' },
  { id: 'e_cafe1_2', from: 'CAFE1', to: 'CAFE2', type: 'open' },
  { id: 'e_cafe2_3', from: 'CAFE2', to: 'CAFE3', type: 'open' },
  { id: 'e_cafe4_5', from: 'CAFE4', to: 'CAFE5', type: 'open' },
  { id: 'e_cafe5_6', from: 'CAFE5', to: 'CAFE6', type: 'open' },
  { id: 'e_cafe1_4', from: 'CAFE1', to: 'CAFE4', type: 'open' },
  { id: 'e_cafe2_5', from: 'CAFE2', to: 'CAFE5', type: 'open' },
  { id: 'e_cafe3_6', from: 'CAFE3', to: 'CAFE6', type: 'open' },
  { id: 'e_cafe6_gym4', from: 'CAFE6', to: 'GYM4', type: 'door' },

  // ===== 中南大體育館 + 舞台幕後 + 教務檔案密室 =====
  { id: 'e_sc1_gym1', from: 'SC1', to: 'GYM1', type: 'door' },
  { id: 'e_sc3_gym3', from: 'SC3', to: 'GYM3', type: 'door' },
  { id: 'e_gym1_2', from: 'GYM1', to: 'GYM2', type: 'open' },
  { id: 'e_gym2_3', from: 'GYM2', to: 'GYM3', type: 'open' },
  { id: 'e_gym4_5', from: 'GYM4', to: 'GYM5', type: 'open' },
  { id: 'e_gym5_6', from: 'GYM5', to: 'GYM6', type: 'open' },
  { id: 'e_gym1_4', from: 'GYM1', to: 'GYM4', type: 'open' },
  { id: 'e_gym2_5', from: 'GYM2', to: 'GYM5', type: 'open' },
  { id: 'e_gym3_6', from: 'GYM3', to: 'GYM6', type: 'open' },

  { id: 'e_gym3_stg1', from: 'GYM3', to: 'STG1', type: 'curtain' },
  { id: 'e_gym6_stg2', from: 'GYM6', to: 'STG2', type: 'curtain' },
  { id: 'e_sc4_stg1', from: 'SC4', to: 'STG1', type: 'door' },
  { id: 'e_stg1_2', from: 'STG1', to: 'STG2', type: 'open' },
  { id: 'e_stg1_arc1', from: 'STG1', to: 'ARC1', type: 'door' },
  { id: 'e_stg2_arcv1', from: 'STG2', to: 'ARC_V1', type: 'curtain' },

  { id: 'e_sc6_arc1', from: 'SC6', to: 'ARC1', type: 'door' },
  { id: 'e_ev2_arc2', from: 'EV2', to: 'ARC2', type: 'door' },
  { id: 'e_arc1_2', from: 'ARC1', to: 'ARC2', type: 'open' },
  { id: 'e_arc1_v1', from: 'ARC1', to: 'ARC_V1', type: 'curtain' },
  { id: 'e_arc2_v2', from: 'ARC2', to: 'ARC_V2', type: 'curtain' },
  { id: 'e_arcv1_2', from: 'ARC_V1', to: 'ARC_V2', type: 'open' },
  { id: 'e_arcv2_se1', from: 'ARC_V2', to: 'SE1', type: 'curtain' },

  // ===== 東南高塔圖書館 + 密林書架迷宮 + 東南暗巷迴廊 =====
  { id: 'e_eg7_lib1', from: 'EG7', to: 'LIB1', type: 'door' },
  { id: 'e_ev1_lib3', from: 'EV1', to: 'LIB3', type: 'locked_door' },
  { id: 'e_arc2_lib5', from: 'ARC2', to: 'LIB5', type: 'door' },

  { id: 'e_lib1_2', from: 'LIB1', to: 'LIB2', type: 'open' },
  { id: 'e_lib3_4', from: 'LIB3', to: 'LIB4', type: 'open' },
  { id: 'e_lib5_6', from: 'LIB5', to: 'LIB6', type: 'open' },
  { id: 'e_lib1_3', from: 'LIB1', to: 'LIB3', type: 'open' },
  { id: 'e_lib2_4', from: 'LIB2', to: 'LIB4', type: 'open' },
  { id: 'e_lib3_5', from: 'LIB3', to: 'LIB5', type: 'open' },
  { id: 'e_lib4_6', from: 'LIB4', to: 'LIB6', type: 'open' },

  { id: 'e_lib2_s1', from: 'LIB2', to: 'LIB_S1', type: 'curtain' },
  { id: 'e_lib4_s2', from: 'LIB4', to: 'LIB_S2', type: 'curtain' },
  { id: 'e_lib6_s4', from: 'LIB6', to: 'LIB_S4', type: 'locked_door' },
  { id: 'e_libs1_2', from: 'LIB_S1', to: 'LIB_S2', type: 'open' },
  { id: 'e_libs2_3', from: 'LIB_S2', to: 'LIB_S3', type: 'open' },
  { id: 'e_libs3_4', from: 'LIB_S3', to: 'LIB_S4', type: 'open' },

  { id: 'e_lib5_se1', from: 'LIB5', to: 'SE1', type: 'door' },
  { id: 'e_libs4_se4', from: 'LIB_S4', to: 'SE4', type: 'curtain' },
  { id: 'e_se1_2', from: 'SE1', to: 'SE2', type: 'open' },
  { id: 'e_se2_3', from: 'SE2', to: 'SE3', type: 'open' },
  { id: 'e_se3_4', from: 'SE3', to: 'SE4', type: 'open' }
];

export const PATROL_HINTS = {
  chief: [
    'OFFICE_W', 'OFF_NW', 'NW6', 'NW5', 'NW4', 'NW3', 'WN1', 'WN2', 'WN3',
    'SNK_B3', 'CW1', 'CW2', 'CW3', 'CW4', 'BOIL1', 'BOIL3', 'SW1', 'SW2',
    'SC1', 'SC2', 'SC3', 'SC4', 'SC5', 'SC6', 'EV2', 'EV1', 'EG7', 'EG6',
    'EG5', 'EG4', 'EG3', 'EG2', 'EG1', 'BC2', 'BC3', 'OFFICE_E', 'OFFICE_C', 'OFFICE_W'
  ],
  warden: [
    'OFFICE_E', 'OFF_NE', 'NW7', 'NE1', 'NE2', 'NE3', 'EG1', 'EG2',
    'Y_NE', 'Y_E1', 'YARD_C', 'Y_CS', 'Y_S1', 'SC3', 'GYM3', 'GYM6',
    'STG2', 'STG1', 'ARC1', 'ARC2', 'EV2', 'SC6', 'RACK3', 'RACK2', 'RACK1',
    'Y_CE', 'YARD_C', 'Y_N1', 'OFFICE_C', 'OFFICE_E'
  ]
};

/**
 * 145 格全非對稱校園專用「官方 18 張巡邏路徑卡」（16 條雙向長巡路線 + 2 張原地迴轉卡）
 * 8 大非對稱巡邏樞紐六角站：OFFICE_W / OFFICE_E / NW4 / EG2 / YARD_C / CW3 / SC2 / EV2
 */
export const PATROL_HUBS = ['OFFICE_W', 'OFFICE_E', 'NW4', 'EG2', 'YARD_C', 'CW3', 'SC2', 'EV2'];

export const PATROL_PATH_CARDS = [
  {
    id: 'pc_offw_nw',
    name: '教官北棧巡線',
    color: '#ef4444',
    nodes: ['OFFICE_W', 'OFF_NW', 'NW6', 'NW5', 'NW4']
  },
  {
    id: 'pc_offw_cw',
    name: '西鑰匙拱廊線',
    color: '#f97316',
    nodes: ['OFFICE_W', 'KW3', 'CW1', 'CW2', 'CW3']
  },
  {
    id: 'pc_offw_yard',
    name: '教官入中庭線',
    color: '#eab308',
    nodes: ['OFFICE_W', 'OFFICE_C', 'Y_N1', 'Y_CL', 'YARD_C']
  },
  {
    id: 'pc_offe_north_nw',
    name: '中北折角巡線',
    color: '#3b82f6',
    nodes: ['OFFICE_E', 'OFF_NE', 'NW7', 'NW6', 'NW5', 'NW4']
  },
  {
    id: 'pc_offe_eg',
    name: '廣播轉東廊線',
    color: '#06b6d4',
    nodes: ['OFFICE_E', 'BC3', 'BC2', 'EG1', 'EG2']
  },
  {
    id: 'pc_offe_yard',
    name: '舍監入中庭線',
    color: '#f59e0b',
    nodes: ['OFFICE_E', 'BC3', 'Y_N2', 'YARD_C']
  },
  {
    id: 'pc_nw_snack_cw',
    name: '西翼舊梯後倉線',
    color: '#22c55e',
    nodes: ['NW4', 'NW3', 'WN1', 'WN2', 'WN3', 'SNK_B3', 'INF2', 'CW3']
  },
  {
    id: 'pc_nw_ne_eg',
    name: '北翼長廊橫貫線',
    color: '#10b981',
    nodes: ['NW4', 'NW5', 'NW6', 'NW7', 'NE1', 'NE2', 'NE3', 'EG1', 'EG2']
  },
  {
    id: 'pc_eg_south',
    name: '東玻璃大長廊線',
    color: '#a855f7',
    nodes: ['EG2', 'EG3', 'EG4', 'EG5', 'EG6', 'EG7', 'EV1', 'EV2']
  },
  {
    id: 'pc_eg_yard',
    name: '東廊切入中庭線',
    color: '#8b5cf6',
    nodes: ['EG2', 'Y_NE', 'Y_E1', 'YARD_C']
  },
  {
    id: 'pc_cw_boiler_sc',
    name: '鍋爐暗道南下線',
    color: '#84cc16',
    nodes: ['CW3', 'CW4', 'BOIL1', 'BOIL3', 'SW1', 'SW2', 'SC1', 'SC2']
  },
  {
    id: 'pc_cw_yard',
    name: '西石階入中庭線',
    color: '#14b8a6',
    nodes: ['CW3', 'Y_W1', 'Y_CL', 'YARD_C']
  },
  {
    id: 'pc_yard_sc',
    name: '中庭南下穿堂線',
    color: '#f43f5e',
    nodes: ['YARD_C', 'Y_CS', 'Y_S1', 'SC3', 'SC2']
  },
  {
    id: 'pc_yard_ev',
    name: '曬衣竹架東穿線',
    color: '#ec4899',
    nodes: ['YARD_C', 'Y_CE', 'RACK1', 'RACK2', 'RACK3', 'SC6', 'EV2']
  },
  {
    id: 'pc_sc_cross_ev',
    name: '中南穿堂橫貫線',
    color: '#38bdf8',
    nodes: ['SC2', 'SC3', 'SC4', 'SC5', 'SC6', 'EV2']
  },
  {
    id: 'pc_sc_gym_ev',
    name: '體育館檔案深巡線',
    color: '#fb923c',
    nodes: ['SC2', 'SC1', 'GYM1', 'GYM4', 'GYM5', 'GYM6', 'STG2', 'STG1', 'ARC1', 'ARC2', 'EV2']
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
