# 題庫練習室

純靜態測驗網站，可部署至 GitHub Pages。題庫在瀏覽器內處理。

## 部署

1. 將此目錄的 index.html、style.css、app.js、banks.json 和 data 資料夾提交至 GitHub 儲存庫。
2. 在儲存庫 Settings → Pages 的 Build and deployment 選擇 Deploy from a branch。
3. 選擇存放檔案的分支與 / (root)，儲存。完成後開啟 Pages 顯示的網址。

## 更新題庫

將 UTF-8 JSON 放入 data 資料夾，並在 banks.json 陣列加入相對路徑，例如 "data/MCQ0.json"。清單內的檔案會自動載入。此版本接受 data/ 下英數字、底線、連字號及句點組成的檔名。

題庫根節點為陣列。選擇題使用 type=multiple_choice、question、answer（對應選項 id）、options（含 id、text）。是非題使用 type=true_false，answer 為 O 或 X。檔名以 MCQ0、MCQ1、TF0、TF1 結尾時，0 為簡單，1 為中度。其他檔名可使用 difficulty 的「易」「簡單」「中」「中度」或數字 0、1。

data/demo.json 為一般知識示範題，正式使用時可移除其清單項目。網站也支援本機匯入，匯入內容僅保留在當次頁面中。

## 維護

index.html 管理頁面結構，style.css 管理外觀，app.js 管理載入、篩選、測驗及錯題複習。直接以 file:// 開啟時瀏覽器可能禁止自動載入，請使用 Pages 或本機 HTTP 伺服器。
