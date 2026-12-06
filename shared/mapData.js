/**
 * 青楓高中・午夜宿舍樓（原創校園地圖 — 官方第二版規則對齊）
 *
 * 視線規則（第二版簡化區域視線）：
 * - 同一 zone 內即互相看見
 * - 牆壁、所有門（無鎖門 door / 上鎖門 locked_door）與布簾（curtain）一律阻擋視線！
 * - 上鎖門（locked_door）：宿管可自由通行；學生必須先取得「自己任務卡指定顏色的鑰匙」才可通行！
 */

export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 760;

export const ZONES = {
  // 北棟 6 間學生寢室
  dorm_1: { id: 'dorm_1', name: '101 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 20, y: 18, w: 144, h: 122 } },
  dorm_2: { id: 'dorm_2', name: '102 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 172, y: 18, w: 144, h: 122 } },
  dorm_3: { id: 'dorm_3', name: '103 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 324, y: 18, w: 144, h: 122 } },
  dorm_4: { id: 'dorm_4', name: '104 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 492, y: 18, w: 144, h: 122 } },
  dorm_5: { id: 'dorm_5', name: '105 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 644, y: 18, w: 144, h: 122 } },
  dorm_6: { id: 'dorm_6', name: '106 寢室', kind: 'dorm', image: '/assets/scene_dorm.jpg', rect: { x: 796, y: 18, w: 144, h: 122 } },

  // 北走廊（中央布簾分隔西段與東段）
  hall_nw: { id: 'hall_nw', name: '北走廊西段', kind: 'hall', rect: { x: 20, y: 150, w: 452, h: 86 } },
  hall_ne: { id: 'hall_ne', name: '北走廊東段', kind: 'hall', rect: { x: 488, y: 150, w: 452, h: 86 } },

  // 西棟與東棟走廊
  hall_w: { id: 'hall_w', name: '西側長廊', kind: 'hall', rect: { x: 184, y: 246, w: 94, h: 292 } },
  hall_e: { id: 'hall_e', name: '東側長廊', kind: 'hall', rect: { x: 682, y: 246, w: 94, h: 292 } },

  // 西棟與東棟 4 大目標室（皆配專屬場景底圖）
  snack: { id: 'snack', name: '福利社', kind: 'wish', image: '/assets/scene_snack.jpg', rect: { x: 20, y: 246, w: 154, h: 142 } },
  club: { id: 'club', name: '社團活動室', kind: 'wish', image: '/assets/scene_club.jpg', rect: { x: 20, y: 396, w: 154, h: 142 } },
  pc_lab: { id: 'pc_lab', name: '電腦教室', kind: 'wish', image: '/assets/scene_pc.jpg', rect: { x: 786, y: 246, w: 154, h: 142 } },
  library: { id: 'library', name: '圖書閱覽室', kind: 'wish', image: '/assets/scene_library.jpg', rect: { x: 786, y: 396, w: 154, h: 142 } },

  // 中央北側：宿管值班室 & 兩側鑰匙隔間
  key_w: { id: 'key_w', name: '西側鑰匙櫃', kind: 'key_alcove', rect: { x: 288, y: 246, w: 92, h: 108 } },
  office: { id: 'office', name: '宿管值班室', kind: 'office', image: '/assets/scene_office.jpg', rect: { x: 388, y: 246, w: 184, h: 108 } },
  key_e: { id: 'key_e', name: '東側信箱架', kind: 'key_alcove', rect: { x: 580, y: 246, w: 92, h: 108 } },

  // 中央露天中庭（配中庭花園噴水池底圖）＋ 兩處布簾遮蔽區
  yard: { id: 'yard', name: '中央露天中庭', kind: 'yard', image: '/assets/scene_courtyard.jpg', rect: { x: 288, y: 364, w: 384, h: 174 } },
  bush: { id: 'bush', name: '花圃樹叢', kind: 'cover', rect: { x: 294, y: 468, w: 108, h: 64 } },
  rack: { id: 'rack', name: '曬衣布簾區', kind: 'cover', rect: { x: 558, y: 468, w: 108, h: 64 } },

  // 南走廊（中央布簾分隔西段與東段）
  hall_sw: { id: 'hall_sw', name: '南走廊西段', kind: 'hall', rect: { x: 20, y: 548, w: 452, h: 80 } },
  hall_se: { id: 'hall_se', name: '南走廊東段', kind: 'hall', rect: { x: 488, y: 548, w: 452, h: 80 } },

  // 南棟 2 大目標室（皆配專屬場景底圖）
  cafeteria: { id: 'cafeteria', name: '學生餐廳廚房', kind: 'wish', image: '/assets/scene_cafeteria.jpg', rect: { x: 132, y: 636, w: 290, h: 106 } },
  rooftop: { id: 'rooftop', name: '頂樓陽台', kind: 'wish', image: '/assets/scene_rooftop.jpg', rect: { x: 538, y: 636, w: 290, h: 106 } }
};

// 6 把不同顏色的專屬鑰匙（每位學生開局固定指定其中 1 把，只能撿自己顏色的鑰匙）
export const KEYS = [
  { id: 'key_red', nodeId: 'KEY_W', name: '紅鑰匙', locationName: '西側鑰匙櫃', color: '#ef4444', bg: '#7f1d1d' },
  { id: 'key_blue', nodeId: 'KEY_E', name: '藍鑰匙', locationName: '東側信箱架', color: '#3b82f6', bg: '#1e3a8a' },
  { id: 'key_yellow', nodeId: 'YARD_C', name: '黃鑰匙', locationName: '中庭噴水池', color: '#eab308', bg: '#713f12' },
  { id: 'key_green', nodeId: 'WH2', name: '綠鑰匙', locationName: '西側長廊中段', color: '#22c55e', bg: '#14532d' },
  { id: 'key_purple', nodeId: 'EH2', name: '紫鑰匙', locationName: '東側長廊中段', color: '#a855f7', bg: '#581c87' },
  { id: 'key_orange', nodeId: 'SH3', name: '橘鑰匙', locationName: '南走廊儲物櫃', color: '#f97316', bg: '#7c2d12' }
];

// 6 種固定違禁品任務（開局與指定顏色鑰匙綁定成專屬秘密任務卡）
export const WISHES = [
  { id: 'snack', nodeId: 'R_SNACK', roomName: '福利社', itemName: '限量宵夜泡麵', name: '福利社・限量宵夜泡麵', icon: '🍜' },
  { id: 'club', nodeId: 'R_CLUB', roomName: '社團活動室', itemName: '被沒收的漫畫', name: '社團活動室・被沒收的漫畫', icon: '📚' },
  { id: 'cafeteria', nodeId: 'R_CAFE', roomName: '學生餐廳廚房', itemName: '宵夜冰布丁', name: '學生餐廳廚房・宵夜冰布丁', icon: '🍮' },
  { id: 'rooftop', nodeId: 'R_ROOF', roomName: '頂樓陽台', itemName: '午夜觀星望遠鏡', name: '頂樓陽台・午夜觀星望遠鏡', icon: '🌠' },
  { id: 'library', nodeId: 'R_LIB', roomName: '圖書閱覽室', itemName: '期中考秘笈', name: '圖書閱覽室・期中考秘笈', icon: '📖' },
  { id: 'pc_lab', nodeId: 'R_PC', roomName: '電腦教室', itemName: '通宵遊戲主機', name: '電腦教室・通宵遊戲主機', icon: '🎮' }
];

export const KEY_BY_ID = Object.fromEntries(KEYS.map((k) => [k.id, k]));
export const KEY_BY_NODE = Object.fromEntries(KEYS.map((k) => [k.nodeId, k]));
export const WISH_BY_ID = Object.fromEntries(WISHES.map((w) => [w.id, w]));

export const NODES = [
  // 學生寢室 101 - 106 (編號 1-6)
  { id: 'D1', num: 1, label: '101寢', x: 92, y: 84, zone: 'dorm_1', role: 'dorm', dormIndex: 1 },
  { id: 'D2', num: 2, label: '102寢', x: 244, y: 84, zone: 'dorm_2', role: 'dorm', dormIndex: 2 },
  { id: 'D3', num: 3, label: '103寢', x: 396, y: 84, zone: 'dorm_3', role: 'dorm', dormIndex: 3 },
  { id: 'D4', num: 4, label: '104寢', x: 564, y: 84, zone: 'dorm_4', role: 'dorm', dormIndex: 4 },
  { id: 'D5', num: 5, label: '105寢', x: 716, y: 84, zone: 'dorm_5', role: 'dorm', dormIndex: 5 },
  { id: 'D6', num: 6, label: '106寢', x: 868, y: 84, zone: 'dorm_6', role: 'dorm', dormIndex: 6 },

  // 北走廊 (編號 11-16)
  { id: 'NH1', num: 11, label: '北1', x: 92, y: 196, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH2', num: 12, label: '北2', x: 231, y: 196, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH3', num: 13, label: '北3', x: 396, y: 196, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH4', num: 14, label: '北4', x: 564, y: 196, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH5', num: 15, label: '北5', x: 729, y: 196, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH6', num: 16, label: '北6', x: 868, y: 196, zone: 'hall_ne', role: 'corridor' },

  // 西側長廊 & 西棟目標室
  { id: 'WH1', num: 21, label: '西北', x: 231, y: 300, zone: 'hall_w', role: 'corridor' },
  { id: 'WH2', num: 22, label: '西中', x: 231, y: 396, zone: 'hall_w', role: 'key', keyId: 'key_green' },
  { id: 'WH3', num: 23, label: '西南', x: 231, y: 492, zone: 'hall_w', role: 'corridor' },
  { id: 'R_SNACK', num: 31, label: '福利社', x: 97, y: 324, zone: 'snack', role: 'wish', wishId: 'snack' },
  { id: 'R_CLUB', num: 32, label: '社團室', x: 97, y: 472, zone: 'club', role: 'wish', wishId: 'club' },

  // 東側長廊 & 東棟目標室
  { id: 'EH1', num: 24, label: '東北', x: 729, y: 300, zone: 'hall_e', role: 'corridor' },
  { id: 'EH2', num: 25, label: '東中', x: 729, y: 396, zone: 'hall_e', role: 'key', keyId: 'key_purple' },
  { id: 'EH3', num: 26, label: '東南', x: 729, y: 492, zone: 'hall_e', role: 'corridor' },
  { id: 'R_PC', num: 33, label: '電腦室', x: 863, y: 324, zone: 'pc_lab', role: 'wish', wishId: 'pc_lab' },
  { id: 'R_LIB', num: 34, label: '圖書館', x: 863, y: 472, zone: 'library', role: 'wish', wishId: 'library' },

  // 宿管值班室（起點）與兩側鑰匙點
  { id: 'OFFICE_W', num: 40, label: '教官桌', x: 436, y: 304, zone: 'office', role: 'guard_start' },
  { id: 'OFFICE_E', num: 41, label: '舍監桌', x: 524, y: 304, zone: 'office', role: 'guard_start' },
  { id: 'KEY_W', num: 42, label: '紅鑰匙櫃', x: 334, y: 304, zone: 'key_w', role: 'key', keyId: 'key_red' },
  { id: 'KEY_E', num: 43, label: '藍信箱架', x: 626, y: 304, zone: 'key_e', role: 'key', keyId: 'key_blue' },

  // 中央露天中庭 + 兩處布簾掩蔽區
  { id: 'YARD_W', num: 51, label: '中庭西', x: 348, y: 414, zone: 'yard', role: 'yard' },
  { id: 'YARD_C', num: 52, label: '噴水池', x: 480, y: 414, zone: 'yard', role: 'key', keyId: 'key_yellow' },
  { id: 'YARD_E', num: 53, label: '中庭東', x: 612, y: 414, zone: 'yard', role: 'yard' },
  { id: 'YARD_S', num: 54, label: '中庭南', x: 480, y: 498, zone: 'yard', role: 'yard' },
  { id: 'YARD_BUSH', num: 55, label: '樹叢', x: 348, y: 500, zone: 'bush', role: 'cover' },
  { id: 'YARD_RACK', num: 56, label: '布簾', x: 612, y: 500, zone: 'rack', role: 'cover' },

  // 南走廊 (編號 61-66)
  { id: 'SH1', num: 61, label: '南1', x: 92, y: 590, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH2', num: 62, label: '南2', x: 231, y: 590, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH3', num: 63, label: '南3', x: 382, y: 590, zone: 'hall_sw', role: 'key', keyId: 'key_orange' },
  { id: 'SH4', num: 64, label: '南4', x: 578, y: 590, zone: 'hall_se', role: 'corridor' },
  { id: 'SH5', num: 65, label: '南5', x: 729, y: 590, zone: 'hall_se', role: 'corridor' },
  { id: 'SH6', num: 66, label: '南6', x: 868, y: 590, zone: 'hall_se', role: 'corridor' },

  // 南棟目標室
  { id: 'R_CAFE', num: 35, label: '餐廳廚房', x: 277, y: 692, zone: 'cafeteria', role: 'wish', wishId: 'cafeteria' },
  { id: 'R_ROOF', num: 36, label: '頂樓陽台', x: 683, y: 692, zone: 'rooftop', role: 'wish', wishId: 'rooftop' }
];

/**
 * 通道邊線類型：
 * - 'open'        : 同區域內開放通道
 * - 'door'        : 一般無鎖門（所有人可自由通行，阻擋視線）
 * - 'locked_door' : 上鎖門 🔒（宿管可自由通行；學生需先拿到自己任務卡指定的鑰匙才可通行！阻擋視線）
 * - 'curtain'     : 布簾／樹叢（所有人可自由通行，阻擋視線）
 */
export const EDGES = [
  // 寢室門（無鎖門）
  { id: 'e_d1', from: 'D1', to: 'NH1', type: 'door' },
  { id: 'e_d2', from: 'D2', to: 'NH2', type: 'door' },
  { id: 'e_d3', from: 'D3', to: 'NH3', type: 'door' },
  { id: 'e_d4', from: 'D4', to: 'NH4', type: 'door' },
  { id: 'e_d5', from: 'D5', to: 'NH5', type: 'door' },
  { id: 'e_d6', from: 'D6', to: 'NH6', type: 'door' },

  // 北走廊（NH3-NH4 中央布簾阻隔視線）
  { id: 'e_nh12', from: 'NH1', to: 'NH2', type: 'open' },
  { id: 'e_nh23', from: 'NH2', to: 'NH3', type: 'open' },
  { id: 'e_nh34', from: 'NH3', to: 'NH4', type: 'curtain' },
  { id: 'e_nh45', from: 'NH4', to: 'NH5', type: 'open' },
  { id: 'e_nh56', from: 'NH5', to: 'NH6', type: 'open' },

  // 走廊轉角布簾（分隔不同走廊視線區）
  { id: 'e_nw_wh', from: 'NH2', to: 'WH1', type: 'curtain' },
  { id: 'e_ne_eh', from: 'NH5', to: 'EH1', type: 'curtain' },
  { id: 'e_wh_sh', from: 'WH3', to: 'SH2', type: 'curtain' },
  { id: 'e_eh_sh', from: 'EH3', to: 'SH5', type: 'curtain' },

  // 西側與東側長廊
  { id: 'e_wh12', from: 'WH1', to: 'WH2', type: 'open' },
  { id: 'e_wh23', from: 'WH2', to: 'WH3', type: 'open' },
  { id: 'e_eh12', from: 'EH1', to: 'EH2', type: 'open' },
  { id: 'e_eh23', from: 'EH2', to: 'EH3', type: 'open' },

  // 目標室（各有 1 扇上鎖門 🔒 捷徑 + 1 扇無鎖門或布簾，拿到鑰匙就能開鎖進出！）
  { id: 'e_snack_lock', from: 'R_SNACK', to: 'WH1', type: 'locked_door' },
  { id: 'e_snack_curt', from: 'R_SNACK', to: 'WH2', type: 'curtain' },
  { id: 'e_club_lock', from: 'R_CLUB', to: 'WH3', type: 'locked_door' },
  { id: 'e_club_curt', from: 'R_CLUB', to: 'SH1', type: 'curtain' },

  { id: 'e_pc_lock', from: 'R_PC', to: 'EH1', type: 'locked_door' },
  { id: 'e_pc_curt', from: 'R_PC', to: 'EH2', type: 'curtain' },
  { id: 'e_lib_lock', from: 'R_LIB', to: 'EH3', type: 'locked_door' },
  { id: 'e_lib_curt', from: 'R_LIB', to: 'SH6', type: 'curtain' },

  { id: 'e_cafe_lock', from: 'R_CAFE', to: 'SH2', type: 'locked_door' },
  { id: 'e_cafe_curt', from: 'R_CAFE', to: 'SH3', type: 'curtain' },
  { id: 'e_roof_lock', from: 'R_ROOF', to: 'SH5', type: 'locked_door' },
  { id: 'e_roof_curt', from: 'R_ROOF', to: 'SH4', type: 'curtain' },

  // 宿管值班室（通往北廊為一般門，直通中庭為上鎖門 🔒）
  { id: 'e_off_we', from: 'OFFICE_W', to: 'OFFICE_E', type: 'open' },
  { id: 'e_off_nh3', from: 'OFFICE_W', to: 'NH3', type: 'door' },
  { id: 'e_off_nh4', from: 'OFFICE_E', to: 'NH4', type: 'door' },
  { id: 'e_off_yard', from: 'OFFICE_W', to: 'YARD_C', type: 'locked_door' },
  { id: 'e_off_yard_e', from: 'OFFICE_E', to: 'YARD_C', type: 'locked_door' },

  // 左右鑰匙隔間
  { id: 'e_kw_nh2', from: 'KEY_W', to: 'NH2', type: 'curtain' },
  { id: 'e_kw_wh1', from: 'KEY_W', to: 'WH1', type: 'door' },
  { id: 'e_kw_yw', from: 'KEY_W', to: 'YARD_W', type: 'curtain' },
  { id: 'e_ke_nh5', from: 'KEY_E', to: 'NH5', type: 'curtain' },
  { id: 'e_ke_eh1', from: 'KEY_E', to: 'EH1', type: 'door' },
  { id: 'e_ke_ye', from: 'KEY_E', to: 'YARD_E', type: 'curtain' },

  // 中央露天中庭
  { id: 'e_y_wc', from: 'YARD_W', to: 'YARD_C', type: 'open' },
  { id: 'e_y_ce', from: 'YARD_C', to: 'YARD_E', type: 'open' },
  { id: 'e_y_cs', from: 'YARD_C', to: 'YARD_S', type: 'open' },
  { id: 'e_y_w_wh2', from: 'YARD_W', to: 'WH2', type: 'curtain' },
  { id: 'e_y_e_eh2', from: 'YARD_E', to: 'EH2', type: 'curtain' },

  // 中庭花圃樹叢 & 曬衣布簾區（布簾遮蔽）
  { id: 'e_bush_yw', from: 'YARD_BUSH', to: 'YARD_W', type: 'curtain' },
  { id: 'e_bush_ys', from: 'YARD_BUSH', to: 'YARD_S', type: 'curtain' },
  { id: 'e_bush_sh3', from: 'YARD_BUSH', to: 'SH3', type: 'curtain' },
  { id: 'e_rack_ye', from: 'YARD_RACK', to: 'YARD_E', type: 'curtain' },
  { id: 'e_rack_ys', from: 'YARD_RACK', to: 'YARD_S', type: 'curtain' },
  { id: 'e_rack_sh4', from: 'YARD_RACK', to: 'SH4', type: 'curtain' },

  // 中庭南口接南走廊
  { id: 'e_ys_sh3', from: 'YARD_S', to: 'SH3', type: 'door' },
  { id: 'e_ys_sh4', from: 'YARD_S', to: 'SH4', type: 'door' },

  // 南走廊（SH3-SH4 中央布簾）
  { id: 'e_sh12', from: 'SH1', to: 'SH2', type: 'open' },
  { id: 'e_sh23', from: 'SH2', to: 'SH3', type: 'open' },
  { id: 'e_sh34', from: 'SH3', to: 'SH4', type: 'curtain' },
  { id: 'e_sh45', from: 'SH4', to: 'SH5', type: 'open' },
  { id: 'e_sh56', from: 'SH5', to: 'SH6', type: 'open' }
];

export const PATROL_HINTS = {
  chief: ['NH3', 'NH2', 'WH1', 'WH2', 'WH3', 'SH2', 'SH3', 'SH4', 'SH5', 'EH3', 'EH2', 'EH1', 'NH5', 'NH4', 'NH3'],
  warden: ['OFFICE_E', 'YARD_C', 'YARD_S', 'SH3', 'YARD_BUSH', 'YARD_W', 'KEY_W', 'NH2', 'NH3', 'NH4', 'NH5', 'KEY_E', 'YARD_E', 'YARD_C']
};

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
