# X Lists Button for Home Sidebar

在 X（Twitter）左側主選單中加入「列表」按鈕，讓它不必再隱藏在次級選單中。

此腳本專為 **Tampermonkey** 設計，支援 X 側欄的響應式版型切換，並盡可能模擬原生列表按鈕的行為，避免因為單純複製 DOM 而導致整頁重載或誤觸其他功能。

---

## Features

- 在首頁左側主選單直接顯示 **列表** 按鈕
- 支援 X 側欄的兩種響應式版型
  - 大視窗：圖示 + 文字
  - 小視窗：僅圖示
- 視窗尺寸改變時，自動同步按鈕版型
- 支援目前所在頁面高亮顯示
- 優先模擬原生「更多 > 列表」的導頁方式
- 若無法使用原生入口，則 fallback 為 SPA 導頁
- 避免重複插入按鈕
- 修正 lists 頁面誤觸發「建立新的列表」的問題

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

腳本會偵測 X 左側主選單，找到現有的原生功能項目作為模板，插入一個新的「列表」按鈕。

### 2. Responsive Layout Sync

X 的側欄會根據視窗寬度切換版型，因此腳本會在以下情況重新同步按鈕：

* 首次載入
* SPA 頁面切換
* 側欄重新渲染
* 視窗尺寸改變

### 3. Native-like Navigation

直接複製原始按鈕 DOM 並不會保留 X 前端框架的事件綁定，因此本腳本採用：

1. 優先開啟原生「更多」選單
2. 尋找真正的原生「列表」入口
3. 觸發原生列表按鈕
4. 若失敗，再 fallback 到 SPA 導頁

### 4. Exact Lists Route Matching

為避免在 `/i/lists` 頁面誤點到 `/i/lists/create` 的「建立新的列表」按鈕，腳本僅接受以下精準路徑：

* `/i/lists`
* `/{username}/lists`

---

## Current Version

### v1.4.1

* 修正 lists 頁面誤觸發「建立新的列表」
* 精準比對真正的列表入口
* 若當前已在列表頁，點按鈕時不再額外觸發其他頁面內按鈕

---

## Changelog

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

* `nav[aria-label="主要"]`
* `button[data-testid="AppTabBar_More_Menu"]`
* 側欄模板項目的 selector
* 原生「列表」入口在更多選單中的呈現方式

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

這通常代表原生導頁流程未成功命中，腳本 fallback 到較一般的導頁方式。若 X 前端又改版，可能需要更新原生列表入口偵測邏輯。

### 在 lists 頁面點擊後打開「建立新的列表」

請確認你使用的是 **v1.4.1 或以上**。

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
X 首頁顯示列表按鈕 v1.4.1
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

