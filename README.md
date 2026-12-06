# 🌙 午夜宵禁大作戰（Dorm Curfew Game）

一款專為**手機多人即時連線**設計的校園宿舍主題非對稱隱密移動桌遊（2–8 人）。
參考經典捉迷藏桌遊第二版的**簡化區域視線規則**，採用全新原創校園美術、地圖與規則文字：

- **🔦 宿管陣營（總教官＆值班舍監）**：巡邏走廊與中庭、聽聲辨位、開門查房並抓捕違規學生。
- **🌙 偷溜學生（1–6 人）**：趁午夜熄燈後秘密移動，先取得指定**🔑 鑰匙** → 前往**秘密目標室**拿違禁品 → **平安溜回自己寢室**即獲勝！

---

## 🚀 本機啟動（立刻在電腦＆同 Wi-Fi 手機遊玩）

```bash
cd /Users/rex/Documents/Project/dorm-curfew-game
./start.sh
```

啟動後終端機會顯示：
- 本機網址：`http://localhost:3000`
- 同 Wi-Fi 手機網址：`http://<你的區域網路IP>:3000`

朋友用手機瀏覽器開啟連結，輸入暱稱與房號即可開始（也支援在房間內點「複製邀請連結」直接貼到 LINE 群組，或按「＋ 電腦」由 AI 補位單人試玩）。

---

## 🌐 讓不同地點的朋友用手機連線（免費部署方式）

### 方式一：Render.com 一鍵免費部署（推薦，免設定伺服器）
1. 將本資料夾上傳到你的 GitHub 儲存庫。
2. 登入 [Render](https://render.com/) → **New +** → **Blueprint** → 選擇該儲存庫。
3. Render 會自動讀取專案內的 `render.yaml` 完成部署，給你一個 `https://xxx.onrender.com` 網址，直接傳給朋友手機開玩！

### 方式二：Railway / Zeabur / Fly.io
- 專案已內建 `Dockerfile` 與 `package.json`，連線 GitHub 即可自動偵測並部署（支援 WebSocket）。

### 方式三：免上傳臨時公開連線（Cloudflare Quick Tunnel）
如果你只想今晚立刻跟遠端朋友玩，啟動 `./start.sh` 後另開終端機執行：
```bash
cloudflared tunnel --url http://localhost:3000
```
將產生的 `https://xxxx.trycloudflare.com` 網址貼給朋友即可！

---

## 🧪 執行自動化測試

```bash
export PATH="$HOME/.local/bin:$PATH"
npm test
```

---

## 📁 專案結構

- `shared/mapData.js`：原創「青楓高中・午夜宿舍樓」地圖節點、區域、房門與布簾資料
- `shared/rules.js`：第二版簡化區域視線演算法、移動速度／噪音修正、道具卡與最短路徑
- `server/gameEngine.js`：權威遊戲狀態機與防偷窺（Fog-of-War）狀態投影
- `server/botAI.js`：電腦玩家（學生／宿管）AI 決策模組
- `server/index.js`：Express + WebSocket 多人房間伺服器與自動斷線重連
- `public/`：手機優先響應式前端（可雙指縮放拖曳的 SVG 平面圖、合成音效、戰況與聊天抽屜）
- `tests/gameEngine.test.js`：核心規則與機器人全流程測試
