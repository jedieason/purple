# 更新研發進度

在乾淨、從最新 origin/main 建立的獨立工作樹操作。僅填入已核准公開的聚合資料。不可加入個案、原文、檔案路徑或內部連結。這是靜態快照，驗收後手動更新。

編輯 `public/progress/progress.json`。校驗規則見 `public/progress/validate.js`。

- verifiedAt 使用台灣驗證時間 YYYY-MM-DDTHH:mm:ss+08:00。
- production 是正式版本。estimate 是獲確認的整體研發估計整數（0 至 100）。
- a1.accepted 和 a1.total 是 A1 驗收項數與總項數，頁面自算比例。不可加入其他階段的分母。
- milestones 按階段排列，每項有 title、note、status。最後一項固定為新版部署，其狀態同步顯示於開發候選欄。狀態可用已完成、已驗收、部分已驗收、進行中、待處理、尚未部署、已部署。
- checks 每列為 [名稱, 通過數, 總數]，counts 每列為 [名稱, 數量]。baseline 提供首測標題、解釋及 checks。

資料更新不需 npm build。下列指令校驗並同步到 Pages，提交前確認差異僅有兩份相同 JSON。若遠端更新導致推送被拒，先比對最新公開資料再整合，切勿強推。

```sh
git status --short
node scripts/update-progress.mjs
git add public/progress/progress.json docs/progress/progress.json
git diff --cached
git commit -m "更新研發階段驗收資料"
git push origin HEAD:main
```

確認 Pages 部署成功，重新整理 https://jedieason.github.io/purple/progress/ 並核對時間、版本及分母。若修改版面或校驗程式則執行 npm run build，連同對應 docs 產物提交。

## 整體數線

roadmap 的八個元素依陣列順序等距排列。label 是節點名稱，gate 是驗收條件。只有一個 current 為 true，標示目前主攻階段，與完成狀態無關。refs 按 milestones 順序從 1 起算，第一筆的 status 決定節點狀態，其他筆只列為詳情。空陣列代表規劃中、未提供獨立驗收資料。若調整 milestones 順序，須同步檢查 refs。a1 為 true 的節點在第一筆明細顯示 A1 比例。estimate 僅為獨立文字估計，不影響節點位置或驗收狀態。
