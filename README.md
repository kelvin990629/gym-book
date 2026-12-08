# GymBook 重訓手冊

> **個人科學化重訓百科、課表組數引擎、健身房離線紀錄 & 24/7 InBody 趨勢分析 PWA**  
> Personal evidence-based weight training atlas, weekly volume engine, offline gym tracker & 24/7 InBody analytics PWA.

🔗 **線上正式版 / Live PWA：** [https://kelvin990629.github.io/gym-book/](https://kelvin990629.github.io/gym-book/)

---

## 核心功能 / Features

1. **解剖動作百科（132 個重訓與體態動作 · 27 細部肌群）**
   - 支援前／後視角互動肌群篩選圖，涵蓋槓鈴、啞鈴、滑輪、機械、史密斯機、壺鈴、W 槓與徒手／體態矯正動作。
   - **三層動作示範與教學**：起點／終點實拍預覽圖（離線自動快取）+ 解剖生物力學 SVG 備援 + **✅ 正確姿勢 vs ❌ 常見錯誤與修正** + 自訂 YouTube 教學內嵌與器材設定（椅背格數／握距）筆記。
   - 支援中英文別名即時搜尋，以及一鍵同部位／替代動作搜尋。

2. **體態矯正與線上影片跟練室（徒手 → 居家啞鈴／槓鈴進階）**
   - **貼上線上影片連結擷取動作**：貼上 YouTube / 健身影片連結＋時間軸簡介（免金鑰秒解析），或用個人 Gemini API Key（Gemini 4）AI 看片自動拆解動作清單、建議組數／秒數、常見代償與居家加負重建議。
   - **同步跟練與進階紀錄**：跟練時點時間戳記直接跳轉影片畫面、內建秒數倒數計時，每個動作都能隨時從 **徒手** 切換為 **啞鈴／槓鈴** 紀錄加重進展，或一鍵轉存正式課表。
   - **四大常見體態矯正專區與居家升級階梯**：涵蓋圓肩駝背、烏龜頸、骨盆前傾與高低肩，並附上 6 組「Lv.1 徒手 → Lv.2 居家啞鈴 → Lv.3 居家槓鈴」無痛升級指南。

3. **科學化組數與漸進負重引擎（100% 離線計算）**
   - 內建 3 階（新手／中階／進階）個人化 **MEV / MAV / MRV** 每週組數門檻（主攻部位 `1.0x`＋協同部位 `0.5x`，自動排除暖身組）。
   - **Double Progression 雙重漸進建議**：讀取歷史最佳表現自動計算「先加次數 → 達標加重量」目標。
   - 內建 **7 套科學範本課表**（含 2 套居家體態矯正與居家啞鈴／槓鈴入門）與 **一鍵 2–6 天課表生成器**。

4. **健身房實戰即時紀錄**
   - 手機小數／整數專用鍵盤、一鍵插入 **50% 暖身組**、正／暖／遞減／超級／休息暫停／力竭組切換。
   - **背景不飄移（Epoch-based）組間休息計時器**＋iOS Safari 音效震動喚醒＋螢幕恆亮（Screen Wake Lock）。
   - 內建 **槓片配重計算器**（`kg` / `lb` 切換）、器材被佔用 **一鍵替換動作**、首創基準／PR 突破統計與完整訓練筆記。

5. **24/7 Fitness InBody 匯入與體態趨勢分析**
   - 支援三種匯入：**iOS / Android 相片原況文字辨識貼上**、**CSV 批次匯入**、**Gemini Vision（選配 BYOK API Key）拍照自動擷取**。
   - 自動分析 **C / I / D 型體態判讀**、骨骼肌 vs 體脂肪雙折線圖、**FFMI / FFM**、**TDEE 與減脂／增肌營養巨量建議**、四肢肌力對稱度（`>=5%` 警示）與細胞外水比（`ECW/TBW`）。

6. **重訓方法百科與私有資料同步**
   - 完整收錄 **14 種科學訓練法**（漸進超負荷、RIR、雙重漸進、遞減組、機械遞減、Myo-Reps、Rest-Pause、超級組／拮抗組、伸展位張力、Deload 等）。
   - 所有訓練日誌、影片跟練、課表、InBody 與筆記 **100% 儲存在本地瀏覽器 IndexedDB**，支援 **私有 GitHub Gist 跨裝置同步**、JSON 完整備份還原與 CSV 匯出。

---

## 安裝到手機 / Mobile PWA Install

- **iPhone / iPad (Safari)：**
  1. 用 **Safari** 開啟 `https://kelvin990629.github.io/gym-book/`
  2. 點底部 **分享** 按鈕 → **加入主畫面**
  3. 建議點開進「動作百科」載入常見動作預覽圖，進地下室／無訊號區也能秒開紀錄！
- **Android (Chrome)：**
  1. 用 **Chrome** 開啟網址
  2. 點頁面上方 **「安裝 App」** 橫幅或瀏覽器右上角 **「加到主畫面 / 安裝應用程式」**

---

## Apple Watch / Apple 健康連動設定（4 步驟）

> 由於 iOS 安全限制，純網頁版 PWA 無法直接寫入 Apple HealthKit 或安裝獨立手錶 App；GymBook 透過內建的 **Apple 捷徑（Shortcuts）橋接** 將每次重訓時長、類型與 METs 動態消耗寫入 Apple Health，點亮你的 Apple Watch 運動與活動圓環。

1. 打開 iPhone 內建「捷徑 (Shortcuts)」App → 新增捷徑，名稱設為 `GymBook Log Workout`。
2. 加入「**取得剪貼簿 (Get Clipboard)**」→「**從輸入取得辭典 (Get Dictionary from Input)**」。
3. 加入「**記錄體能訓練 (Log Workout)**」，類型選 **傳統肌力訓練**。
4. 將「消耗能量」綁定辭典欄位 `estimatedCaloriesKcal`、「開始時間」綁定 `startISO`、「結束時間」綁定 `endISO` 即可。完訓時在摘要視窗點「同步至 Apple Health / Apple Watch」自動寫入！

---

## 24/7 InBody 匯入 3 種方式

前往 **進度熱圖 → 身體指標 & 24/7 InBody → 匯入 InBody 報告**：
1. **拍照後直接複製貼上（推薦，完全免金鑰）**：拍下 InBody 紙本報告或截圖 App 數據 → 用手機長按「原況文字」全選複製 → 直接貼入解析欄位。
2. **Gemini 拍照自動擷取**：在「訓練法/設定」貼上自己的 Gemini API Key（僅存本機），直接上傳 InBody 報告相片自動填入欄位。
3. **CSV 批次匯入**：下載內建範本表格整理歷次檢測紀錄一次匯入。

---

## 本地開發與測試 / Local Development

```bash
# 安裝依賴
npm ci

# 啟動開發伺服器
npm run dev

# 型別檢查與單元測試
npm run typecheck
npm test

# 生產環境建置 (GitHub Pages 請加上 GITHUB_ACTIONS=true)
GITHUB_ACTIONS=true npm run build
```

---

## 授權與致謝 / Attribution

- 本專案採用 [MIT License](LICENSE) 授權。
- 動作起點／終點預覽圖庫引用自 [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db)（Unlicense 授權）。
