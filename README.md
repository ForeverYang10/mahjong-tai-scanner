# 雀神算台｜手機相機台灣十六張麻將算台器

這是一個專為手機設計的網頁 App（支援加入手機主畫面），透過**手機後鏡頭拍照**並呼叫 **Gemini Vision AI** 辨識牌面，搭配**互動式快速微調**與**完整台灣十六張麻將算台引擎**，即時計算總台數與新台幣底／台金額。

## 功能特色

- **免填 Key 共享後端（支援 Vercel / Cloudflare Pages 免綁信用卡免費部署）**：只要在部署後台設定 `GEMINI_API_KEY` 環境變數，所有朋友打開網址即自動顯示「AI 已就緒」，完全不用輸入金鑰就能直接拍照算台；也可選設 `APP_PASSCODE` 牌桌通關密碼防止陌生人盜用額度。
- **手機相機即拍即算**：支援即時後鏡頭取景（`getUserMedia`）與手機原生相機／相簿選圖備援（`<input capture="environment">`），自動壓縮最佳化影像再送出辨識。
- **一鍵快速微調與聽牌偵測**：辨識完若因反光有單張誤差，可直接點牌刪除或設為胡牌張；收合式牌面鍵盤支援一鍵加暗牌、吃（點順子首張自動補 3 張）、碰、明槓、暗槓與花牌。16 張時會自動計算並顯示所有聽牌張。
- **完整台灣十六張麻將算台（高點法）**：
  - 莊家（1 台）、連莊拉莊（2n 台）
  - 門清（1 台）、自摸（1 台）、門清自摸／不求人（3 台）、全求人（2 台）、獨聽（邊張／崁張／單吊 1 台）
  - 槓上開花、搶槓、海底撈月／河底撈魚、天胡、地胡
  - 花牌：正花（依門風對應 1–4 號花）、花槓（春夏秋冬／梅蘭竹菊各 2 台，不重複計正花）、八仙過海（8 台）、七搶一（8 台）
  - 牌型：平胡（2 台，嚴格檢驗全順子、無字無花、非自摸、非獨聽）、碰碰胡（4 台）、三暗刻（2 台）／四暗刻（5 台）／五暗刻（8 台）、混一色（4 台）、清一色（8 台）、字一色（16 台）、小三元（4 台）／大三元（8 台）、小四喜（8 台）／大四喜（16 台）、嚦咕嚦咕（8 台）
  - 自動套用新台幣底／台（預設 `100/20`，內建 `30/10`、`50/20`、`100/50`、`300/100` 等常用組合）與一鍵複製 LINE 算台明細。

---

## 免費部署「大家免填 Key 直接拍」版本（免綁信用卡）

### 方法一：Vercel（最推薦・約 1 分鐘完成）

1. 先到 [Google AI Studio](https://aistudio.google.com/apikey) 免費取得一組 `GEMINI_API_KEY`（`AIzaSy...` 開頭）。
2. 前往 [Vercel](https://vercel.com/new) 並使用 **GitHub 帳號（`ForeverYang10`）登入**（Hobby 免費方案**免綁信用卡**）。
3. 匯入 `ForeverYang10/mahjong-tai-scanner`（Framework Preset 選 **Other**，Build Command 與 Output Directory 保持空白即可）。
4. 展開 **Environment Variables**，新增：
   - `GEMINI_API_KEY` = 您的 Google AI Studio 金鑰
   - （選填）`APP_PASSCODE` = 例如 `8888`（設定後只有知道密碼的牌友能使用 AI 辨識）
5. 點擊 **Deploy**，約 30 秒後即可取得 `https://mahjong-tai-scanner-xxxx.vercel.app` 公開 HTTPS 網址，朋友打開即顯示綠燈「AI 已就緒」，免填 Key 直接拍！

### 方法二：Cloudflare Pages（免綁信用卡）

1. 前往 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 選擇 `ForeverYang10/mahjong-tai-scanner`（Build command 留空、Build output directory 填 `.`）。
3. 在 **Settings → Environment variables** 新增 `GEMINI_API_KEY`（以及選填 `APP_PASSCODE`），重新部署即可自動啟用 `functions/api/` 共享後端。

---

## 專案結構

- `index.html` / `styles.css` / `app.js` — 手機優先前端介面與互動邏輯
- `mahjong-engine.js` — 台灣十六張麻將拆牌、聽牌與高點法算台核心
- `tile-renderer.js` — 向量 SVG 麻將牌面繪製元件
- `vision-api.js` — 手機相機串流、圖片壓縮與 Gemini Vision API 模組
- `api/config.js` & `api/recognize.js` — Vercel Serverless 後端代理
- `functions/api/config.js` & `functions/api/recognize.js` — Cloudflare Pages Functions 後端代理
- `server.js` — Node.js Express 伺服器（供本機或 Cloud Run 使用）
- `tests/engine.test.mjs` — 自動化測試（`npm test`）
