# 化學品清點訓練

固定畫面的點選式訓練小遊戲，共兩關：

1. 現場清點：先看安全資料表和法規，再清點化學品，判斷屬於第幾類、現有量、有沒有達到管制量
2. 圖面找缺失：補上配置圖缺少的方位、比例尺、逃生路線和危險物品位置

每一關開始前會先跳出任務說明，按「確認，開始」才開始。第 1 關輪到每一種化學品時，也會先說明要找什麼。

每一關只看有沒有過關：第 1 關 12 題答對 9 題以上，第 2 關點錯 2 次以內，過關會跳出通關提示。標準可以改 `game.js` 的 `PASS_SCORE` 和 `levels.js` 的 `MAP_MISSES`。過關紀錄和做到一半的進度存在瀏覽器裡，下次開啟可以接著做。

線上版：https://hisken0514.github.io/chemical-inventory-training/

場景、貼圖與 SDS 摘要取自 [factory-storage-room](https://github.com/Hisken0514/factory-storage-room)。

- 在 Windows 本機執行：點兩下 `start.bat`
- 第 1 關題目：`game.js` 最上面；第 2 關題目和任務說明：`levels.js` 最上面
- 法規節錄：`law.js`

教學示範使用。實際作業請以供應商最新版安全資料表和現行法規為準。
