# X Lists Button for Home Sidebar

在 X（Twitter）左側主選單中加入「列表」按鈕，讓它不必再隱藏在次級選單中。

此腳本專為 **Tampermonkey** 設計，支援 X 側欄的響應式版型切換，並透過 X 自己的前端路由換頁，不會整頁重載。

---

## Features

- 在首頁左側主選單直接顯示 **列表** 按鈕
- 支援 X 側欄的兩種響應式版型
  - 大視窗：圖示 + 文字
  - 小視窗：僅圖示
- 手機版面不插入按鈕（點頭像開啟的選單已內建「列表」）
- 視窗尺寸改變時，按鈕版型隨側欄自動切換
- 支援目前所在頁面高亮顯示
- SPA 導頁，不會整頁重載
- 支援 Ctrl / Shift 點擊開新分頁或視窗
- 避免重複插入按鈕

---

## Preview

### Default Behavior
原本 X 會將「列表」收納在次級選單中，存取流程較長。

### After Installing This Script
安裝腳本後，「列表」會直接出現在左側主選單中，並依照目前側欄版型自動切換顯示方式。

---

## Installation

### 1. Install Tampermonkey
先安裝瀏覽器的 Tampermonkey 擴充功能：

- Chrome / Edge
- Firefox
- Safari（若有對應版本）

### 2. Create a New Script
在 Tampermonkey 中建立新腳本，並貼上本專案提供的 Userscript 程式碼。

### 3. Save and Refresh
儲存腳本後，重新整理 `https://x.com/` 頁面即可生效。

---

## Supported URL

```js
// @match https://x.com/*
````

---

## How It Works

此腳本的核心設計重點如下：

### 1. Sidebar Injection

以側欄的「個人資料」項目（`svg[data-icon="icon-person"]`）為模板複製一份，換成列表的圖示、文字與連結，插入在它的上方。

### 2. Responsive Layout

新版 X 側欄以 CSS 變數 `--x-sidebar-expanded` 控制展開與收合，複製出來的按鈕沿用相同 class，會自動切換版型。

### 3. SPA Navigation

點擊時呼叫 `history.pushState`，由 X 的前端路由接手換頁到 `/{username}/lists`。

### 4. Re-sync

以 `MutationObserver` 監聽 DOM 變動，在換頁或側欄重繪後補回按鈕並更新高亮。

---

## Current Version

### v2.0.0

* 支援 X 2026 年 12 月確認的新版側欄

---

## Changelog

### v2.0.0

* Support the new X sidebar (`AppTabBar_*` test ids were removed)
* Navigate through X's router instead of opening the More menu
* Remove layout detection; the sidebar is now sized by CSS

### v1.4.1

* Fix incorrect trigger of `Create new list` on lists page
* Use exact list route matching
* Skip redundant action when already on lists page

### v1.4.0

* Support responsive sidebar modes
* Rebuild button when layout changes
* Sync with full / icon-only sidebar variants

### v1.3.0

* Support active-state highlight
* Improve text alignment
* Prefer native list navigation flow

### v1.2.0

* Add current page highlight
* Improve left alignment consistency

### v1.1.0

* Fix duplicated sidebar content caused by cloning wrong DOM scope

### v1.0.0

* Initial release

---

## Known Limitations

由於 X 的前端結構經常調整，以下部分未來可能需要更新：

* `nav a:has([data-label]) svg[data-icon="icon-person"]`（個人資料項目，作為模板）
* `[data-label]`（項目文字）
* 前端路由對 `history.pushState` 的攔截

若 X 改版後按鈕消失、無法高亮、或點擊失效，通常是因為 DOM 結構變動，需要重新調整 selector 或事件流程。

---

## Troubleshooting

### 列表按鈕沒有出現

請檢查：

* 是否已安裝並啟用 Tampermonkey
* 腳本是否已儲存
* 是否套用在 `https://x.com/*`
* X 是否更改了側欄 DOM 結構

### 點擊後整頁重新載入

請確認你使用的是 **v2.0.0 或以上**。若仍發生，可能是 X 的前端路由又改版。

### 出現兩個列表按鈕或行為異常

請確認 Tampermonkey 中沒有同時啟用舊版腳本。

---

## Recommended Project Structure

```text
x-lists-button/
├─ README.md
└─ x-lists-button.user.js
```

---

## Script Name Suggestion

```text
X 首頁顯示列表按鈕 v2.0.0
```

---

## License

CC0 1.0

---

## Disclaimer

本專案為非官方使用者腳本，僅用於改善個人使用體驗。
X / Twitter 若調整前端實作或 DOM 結構，腳本可能需要同步更新。

---

## Author

OpenAI / ChatGPT

