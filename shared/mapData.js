/**
 * 青楓高中・午夜宿舍樓（原創校園地圖資料）
 * 專為「第二版簡化區域視線」設計：
 * - 同一 zone 內無遮蔽即互相可見
 * - edge.type === 'open'    : 開放通道（同區域或無門框阻隔）
 * - edge.type === 'door'    : 房門／鐵門（可開關；關閉時阻擋視線，開啟時視線可穿透至相鄰區域）
 * - edge.type === 'curtain' : 布簾／屏風／樹叢（可自由通行，但永遠阻擋視線）
 */

export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 720;

export const ZONES = {
  dorm_1: { id: 'dorm_1', name: '101 寢室', kind: 'dorm', rect: { x: 40, y: 36, w: 132, h: 112 } },
  dorm_2: { id: 'dorm_2', name: '102 寢室', kind: 'dorm', rect: { x: 184, y: 36, w: 132, h: 112 } },
  dorm_3: { id: 'dorm_3', name: '103 寢室', kind: 'dorm', rect: { x: 328, y: 36, w: 132, h: 112 } },
  dorm_4: { id: 'dorm_4', name: '104 寢室', kind: 'dorm', rect: { x: 500, y: 36, w: 132, h: 112 } },
  dorm_5: { id: 'dorm_5', name: '105 寢室', kind: 'dorm', rect: { x: 644, y: 36, w: 132, h: 112 } },
  dorm_6: { id: 'dorm_6', name: '106 寢室', kind: 'dorm', rect: { x: 788, y: 36, w: 132, h: 112 } },

  hall_nw: { id: 'hall_nw', name: '北走廊西段', kind: 'hall', rect: { x: 40, y: 162, w: 432, h: 86 } },
  hall_ne: { id: 'hall_ne', name: '北走廊東段', kind: 'hall', rect: { x: 488, y: 162, w: 432, h: 86 } },

  hall_w: { id: 'hall_w', name: '西側長廊', kind: 'hall', rect: { x: 184, y: 262, w: 86, h: 274 } },
  hall_e: { id: 'hall_e', name: '東側長廊', kind: 'hall', rect: { x: 690, y: 262, w: 86, h: 274 } },

  snack: { id: 'snack', name: '福利社', kind: 'wish', rect: { x: 40, y: 262, w: 130, h: 130 } },
  club: { id: 'club', name: '社團活動室', kind: 'wish', rect: { x: 40, y: 406, w: 130, h: 130 } },
  pc_lab: { id: 'pc_lab', name: '電腦教室', kind: 'wish', rect: { x: 790, y: 262, w: 130, h: 130 } },
  library: { id: 'library', name: '圖書閱覽室', kind: 'wish', rect: { x: 790, y: 406, w: 130, h: 130 } },

  office: { id: 'office', name: '宿管值班室', kind: 'office', rect: { x: 382, y: 262, w: 196, h: 100 } },
  key_w: { id: 'key_w', name: '西側鑰匙櫃', kind: 'key_alcove', rect: { x: 284, y: 262, w: 86, h: 100 } },
  key_e: { id: 'key_e', name: '東側信箱架', kind: 'key_alcove', rect: { x: 590, y: 262, w: 86, h: 100 } },

  yard: { id: 'yard', name: '中央露天中庭', kind: 'yard', rect: { x: 284, y: 376, w: 392, h: 160 } },
  bush: { id: 'bush', name: '花圃樹叢', kind: 'cover', rect: { x: 294, y: 468, w: 94, h: 60 } },
  rack: { id: 'rack', name: '曬衣布簾區', kind: 'cover', rect: { x: 572, y: 468, w: 94, h: 60 } },

  hall_sw: { id: 'hall_sw', name: '南走廊西段', kind: 'hall', rect: { x: 40, y: 550, w: 432, h: 72 } },
  hall_se: { id: 'hall_se', name: '南走廊東段', kind: 'hall', rect: { x: 488, y: 550, w: 432, h: 72 } },

  cafeteria: { id: 'cafeteria', name: '學生餐廳廚房', kind: 'wish', rect: { x: 184, y: 634, w: 236, h: 66 } },
  rooftop: { id: 'rooftop', name: '頂樓陽台入口', kind: 'wish', rect: { x: 540, y: 634, w: 236, h: 66 } }
};

export const NODES = [
  // 學生寢室 101 - 106
  { id: 'D1', label: '101 寢', x: 106, y: 92, zone: 'dorm_1', role: 'dorm', dormIndex: 1 },
  { id: 'D2', label: '102 寢', x: 250, y: 92, zone: 'dorm_2', role: 'dorm', dormIndex: 2 },
  { id: 'D3', label: '103 寢', x: 394, y: 92, zone: 'dorm_3', role: 'dorm', dormIndex: 3 },
  { id: 'D4', label: '104 寢', x: 566, y: 92, zone: 'dorm_4', role: 'dorm', dormIndex: 4 },
  { id: 'D5', label: '105 寢', x: 710, y: 92, zone: 'dorm_5', role: 'dorm', dormIndex: 5 },
  { id: 'D6', label: '106 寢', x: 854, y: 92, zone: 'dorm_6', role: 'dorm', dormIndex: 6 },

  // 北走廊（由防火布簾分隔西段與東段）
  { id: 'NH1', label: '北廊 1', x: 106, y: 205, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH2', label: '北廊 2', x: 227, y: 205, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH3', label: '北廊 3', x: 394, y: 205, zone: 'hall_nw', role: 'corridor' },
  { id: 'NH4', label: '北廊 4', x: 566, y: 205, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH5', label: '北廊 5', x: 733, y: 205, zone: 'hall_ne', role: 'corridor' },
  { id: 'NH6', label: '北廊 6', x: 854, y: 205, zone: 'hall_ne', role: 'corridor' },

  // 西側長廊 & 西棟目標室
  { id: 'WH1', label: '西廊北', x: 227, y: 312, zone: 'hall_w', role: 'corridor' },
  { id: 'WH2', label: '西廊中', x: 227, y: 405, zone: 'hall_w', role: 'corridor' },
  { id: 'WH3', label: '西廊南', x: 227, y: 492, zone: 'hall_w', role: 'corridor' },
  { id: 'R_SNACK', label: '福利社', x: 105, y: 327, zone: 'snack', role: 'wish', wishId: 'snack' },
  { id: 'R_CLUB', label: '社團室', x: 105, y: 472, zone: 'club', role: 'wish', wishId: 'club' },

  // 東側長廊 & 東棟目標室
  { id: 'EH1', label: '東廊北', x: 733, y: 312, zone: 'hall_e', role: 'corridor' },
  { id: 'EH2', label: '東廊中', x: 733, y: 405, zone: 'hall_e', role: 'corridor' },
  { id: 'EH3', label: '東廊南', x: 733, y: 492, zone: 'hall_e', role: 'corridor' },
  { id: 'R_PC', label: '電腦教室', x: 855, y: 327, zone: 'pc_lab', role: 'wish', wishId: 'pc_lab' },
  { id: 'R_LIB', label: '圖書館', x: 855, y: 472, zone: 'library', role: 'wish', wishId: 'library' },

  // 宿管值班室（總教官與舍監起點）與兩側鑰匙點
  { id: 'OFFICE_W', label: '教官桌', x: 432, y: 312, zone: 'office', role: 'guard_start' },
  { id: 'OFFICE_E', label: '舍監桌', x: 528, y: 312, zone: 'office', role: 'guard_start' },
  { id: 'KEY_W', label: '西側鑰匙櫃', x: 327, y: 312, zone: 'key_w', role: 'key', keyId: 'key_w' },
  { id: 'KEY_E', label: '東側信箱架', x: 633, y: 312, zone: 'key_e', role: 'key', keyId: 'key_e' },

  // 中央露天中庭（寬廣視線區）+ 兩處遮蔽區
  { id: 'YARD_W', label: '中庭西', x: 344, y: 416, zone: 'yard', role: 'yard' },
  { id: 'YARD_C', label: '中庭工具箱', x: 480, y: 416, zone: 'yard', role: 'key', keyId: 'key_yard' },
  { id: 'YARD_E', label: '中庭東', x: 616, y: 416, zone: 'yard', role: 'yard' },
  { id: 'YARD_S', label: '中庭南口', x: 480, y: 498, zone: 'yard', role: 'yard' },
  { id: 'YARD_BUSH', label: '花圃樹叢', x: 341, y: 498, zone: 'bush', role: 'cover' },
  { id: 'YARD_RACK', label: '曬衣布簾', x: 619, y: 498, zone: 'rack', role: 'cover' },

  // 南走廊（由布簾分隔西段與東段）
  { id: 'SH1', label: '南廊 1', x: 106, y: 586, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH2', label: '南廊 2', x: 227, y: 586, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH3', label: '南廊 3', x: 378, y: 586, zone: 'hall_sw', role: 'corridor' },
  { id: 'SH4', label: '南廊 4', x: 582, y: 586, zone: 'hall_se', role: 'corridor' },
  { id: 'SH5', label: '南廊 5', x: 733, y: 586, zone: 'hall_se', role: 'corridor' },
  { id: 'SH6', label: '南廊 6', x: 854, y: 586, zone: 'hall_se', role: 'corridor' },

  // 南棟目標室
  { id: 'R_CAFE', label: '餐廳廚房', x: 302, y: 667, zone: 'cafeteria', role: 'wish', wishId: 'cafeteria' },
  { id: 'R_ROOF', label: '頂樓陽台', x: 658, y: 667, zone: 'rooftop', role: 'wish', wishId: 'rooftop' }
];

/**
 * 所有通道邊線：
 * type:
 * - 'open'    : 開放連接（不擋視線，同區域或開放轉角）
 * - 'door'    : 門（初始狀態 defaultOpen，可由經過或鄰近玩家開關；關閉擋視線，開啟通視線）
 * - 'curtain' : 隔簾／樹叢／屏風（通行不開門，但永遠阻擋視線）
 */
export const EDGES = [
  // 寢室門（初始關閉）
  { id: 'e_d1', from: 'D1', to: 'NH1', type: 'door', defaultOpen: false },
  { id: 'e_d2', from: 'D2', to: 'NH2', type: 'door', defaultOpen: false },
  { id: 'e_d3', from: 'D3', to: 'NH3', type: 'door', defaultOpen: false },
  { id: 'e_d4', from: 'D4', to: 'NH4', type: 'door', defaultOpen: false },
  { id: 'e_d5', from: 'D5', to: 'NH5', type: 'door', defaultOpen: false },
  { id: 'e_d6', from: 'D6', to: 'NH6', type: 'door', defaultOpen: false },

  // 北走廊（NH3-NH4 中間有防火布簾阻隔視線）
  { id: 'e_nh12', from: 'NH1', to: 'NH2', type: 'open' },
  { id: 'e_nh23', from: 'NH2', to: 'NH3', type: 'open' },
  { id: 'e_nh34', from: 'NH3', to: 'NH4', type: 'curtain' },
  { id: 'e_nh45', from: 'NH4', to: 'NH5', type: 'open' },
  { id: 'e_nh56', from: 'NH5', to: 'NH6', type: 'open' },

  // 北走廊通往東西走廊（門或隔簾，區隔走廊區域）
  { id: 'e_nw_wh', from: 'NH2', to: 'WH1', type: 'curtain' },
  { id: 'e_ne_eh', from: 'NH5', to: 'EH1', type: 'curtain' },

  // 西側長廊
  { id: 'e_wh12', from: 'WH1', to: 'WH2', type: 'open' },
  { id: 'e_wh23', from: 'WH2', to: 'WH3', type: 'open' },
  { id: 'e_wh_sh', from: 'WH3', to: 'SH2', type: 'curtain' },

  // 福利社 & 社團室（各有 1 門 + 1 布簾雙出口，避免死路）
  { id: 'e_snack_door', from: 'R_SNACK', to: 'WH1', type: 'door', defaultOpen: false },
  { id: 'e_snack_curt', from: 'R_SNACK', to: 'WH2', type: 'curtain' },
  { id: 'e_club_door', from: 'R_CLUB', to: 'WH3', type: 'door', defaultOpen: false },
  { id: 'e_club_curt', from: 'R_CLUB', to: 'SH1', type: 'curtain' },

  // 東側長廊
  { id: 'e_eh12', from: 'EH1', to: 'EH2', type: 'open' },
  { id: 'e_eh23', from: 'EH2', to: 'EH3', type: 'open' },
  { id: 'e_eh_sh', from: 'EH3', to: 'SH5', type: 'curtain' },

  // 電腦教室 & 圖書館（各有 1 門 + 1 布簾雙出口）
  { id: 'e_pc_door', from: 'R_PC', to: 'EH1', type: 'door', defaultOpen: false },
  { id: 'e_pc_curt', from: 'R_PC', to: 'EH2', type: 'curtain' },
  { id: 'e_lib_door', from: 'R_LIB', to: 'EH3', type: 'door', defaultOpen: false },
  { id: 'e_lib_curt', from: 'R_LIB', to: 'SH6', type: 'curtain' },

  // 宿管值班室（門初始開啟方便出發，也可關門）
  { id: 'e_off_we', from: 'OFFICE_W', to: 'OFFICE_E', type: 'open' },
  { id: 'e_off_nh3', from: 'OFFICE_W', to: 'NH3', type: 'door', defaultOpen: true },
  { id: 'e_off_nh4', from: 'OFFICE_E', to: 'NH4', type: 'door', defaultOpen: true },
  { id: 'e_off_yard', from: 'OFFICE_W', to: 'YARD_C', type: 'door', defaultOpen: false },
  { id: 'e_off_yard_e', from: 'OFFICE_E', to: 'YARD_C', type: 'door', defaultOpen: false },

  // 鑰匙隔間（左右各一個隔簾通道）
  { id: 'e_kw_nh2', from: 'KEY_W', to: 'NH2', type: 'curtain' },
  { id: 'e_kw_wh1', from: 'KEY_W', to: 'WH1', type: 'door', defaultOpen: false },
  { id: 'e_kw_yw', from: 'KEY_W', to: 'YARD_W', type: 'curtain' },
  { id: 'e_ke_nh5', from: 'KEY_E', to: 'NH5', type: 'curtain' },
  { id: 'e_ke_eh1', from: 'KEY_E', to: 'EH1', type: 'door', defaultOpen: false },
  { id: 'e_ke_ye', from: 'KEY_E', to: 'YARD_E', type: 'curtain' },

  // 中央露天中庭
  { id: 'e_y_wc', from: 'YARD_W', to: 'YARD_C', type: 'open' },
  { id: 'e_y_ce', from: 'YARD_C', to: 'YARD_E', type: 'open' },
  { id: 'e_y_cs', from: 'YARD_C', to: 'YARD_S', type: 'open' },
  { id: 'e_y_w_wh2', from: 'YARD_W', to: 'WH2', type: 'curtain' },
  { id: 'e_y_e_eh2', from: 'YARD_E', to: 'EH2', type: 'curtain' },

  // 中庭遮蔽點（花圃樹叢 & 曬衣布簾）
  { id: 'e_bush_yw', from: 'YARD_BUSH', to: 'YARD_W', type: 'curtain' },
  { id: 'e_bush_ys', from: 'YARD_BUSH', to: 'YARD_S', type: 'curtain' },
  { id: 'e_bush_sh3', from: 'YARD_BUSH', to: 'SH3', type: 'curtain' },
  { id: 'e_rack_ye', from: 'YARD_RACK', to: 'YARD_E', type: 'curtain' },
  { id: 'e_rack_ys', from: 'YARD_RACK', to: 'YARD_S', type: 'curtain' },
  { id: 'e_rack_sh4', from: 'YARD_RACK', to: 'SH4', type: 'curtain' },

  // 中庭南口連通南走廊
  { id: 'e_ys_sh3', from: 'YARD_S', to: 'SH3', type: 'door', defaultOpen: true },
  { id: 'e_ys_sh4', from: 'YARD_S', to: 'SH4', type: 'door', defaultOpen: true },

  // 南走廊（SH3-SH4 中間由布簾分隔）
  { id: 'e_sh12', from: 'SH1', to: 'SH2', type: 'open' },
  { id: 'e_sh23', from: 'SH2', to: 'SH3', type: 'open' },
  { id: 'e_sh34', from: 'SH3', to: 'SH4', type: 'curtain' },
  { id: 'e_sh45', from: 'SH4', to: 'SH5', type: 'open' },
  { id: 'e_sh56', from: 'SH5', to: 'SH6', type: 'open' },

  // 餐廳廚房 & 頂樓陽台（雙出口）
  { id: 'e_cafe_door', from: 'R_CAFE', to: 'SH2', type: 'door', defaultOpen: false },
  { id: 'e_cafe_curt', from: 'R_CAFE', to: 'SH3', type: 'curtain' },
  { id: 'e_roof_door', from: 'R_ROOF', to: 'SH5', type: 'door', defaultOpen: false },
  { id: 'e_roof_curt', from: 'R_ROOF', to: 'SH4', type: 'curtain' }
];

export const KEYS = [
  { id: 'key_w', nodeId: 'KEY_W', name: '西側鑰匙櫃・備用門禁卡' },
  { id: 'key_e', nodeId: 'KEY_E', name: '東側信箱架・萬能鑰匙' },
  { id: 'key_yard', nodeId: 'YARD_C', name: '中庭工具箱・後門磁扣' }
];

export const WISHES = [
  { id: 'snack', nodeId: 'R_SNACK', name: '福利社・限量宵夜泡麵', icon: '🍜' },
  { id: 'club', nodeId: 'R_CLUB', name: '社團室・被沒收的漫畫', icon: '📚' },
  { id: 'cafeteria', nodeId: 'R_CAFE', name: '餐廳廚房・宵夜冰布丁', icon: '🍮' },
  { id: 'rooftop', nodeId: 'R_ROOF', name: '頂樓陽台・午夜流星雨', icon: '🌠' },
  { id: 'library', nodeId: 'R_LIB', name: '圖書館・期中考秘笈', icon: '📖' },
  { id: 'pc_lab', nodeId: 'R_PC', name: '電腦教室・通宵連線戰局', icon: '🎮' }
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

export function createInitialDoors() {
  const doors = {};
  for (const e of EDGES) {
    if (e.type === 'door') {
      doors[e.id] = Boolean(e.defaultOpen);
    }
  }
  return doors;
}
