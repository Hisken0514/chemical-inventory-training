"use strict";
// 法規節錄。<blockquote> 內是全國法規資料庫的原文（113.07.16 修正），只加上 <mark> 標示；「……」表示省略。
const LAW_DOC = `
<div class="law">
  <h2 id="doc-name">公共危險物品存放法規</h2>
  <p class="sub">公共危險物品及可燃性高壓氣體製造儲存處理場所設置標準暨安全管理辦法（節錄），113 年 7 月 16 日修正。<mark>螢光標示</mark>是和這次清點有關的地方。</p>

  <h3>怎麼知道是第幾類？</h3>
  <p class="point">看安全資料表的危害和閃火點，再對照這六類。容器上的運輸標示（例如「第 3 類易燃液體」）是另一套分類，不要混用。</p>
  <blockquote><b>第 3 條</b>公共危險物品之範圍及分類如下：<br>一、第一類：氧化性固體。<br>二、第二類：易燃固體。<br>三、第三類：發火性液體、發火性固體及禁水性物質。<br><mark>四、第四類：易燃液體及可燃液體。</mark><br>五、第五類：自反應物質及有機過氧化物。<br><mark>六、第六類：氧化性液體。</mark></blockquote>

  <h3>管制量是多少？</h3>
  <p class="point">第四類用公升算，第六類用公斤算。公斤 = 公升 × 比重。</p>
  <table>
    <caption>附表一（節錄）</caption>
    <thead><tr><th>分類</th><th>名稱</th><th>管制量</th></tr></thead>
    <tbody>
      <tr><td>第四類</td><td>第一石油類：指在一大氣壓時，閃火點未達攝氏二十一度者。</td><td>非水溶性 二百公升<br>水溶性 <mark>四百公升</mark></td></tr>
      <tr><td>第四類</td><td>酒精類：指一個分子的碳原子數在一到三之間，並含有一個飽和的羥基(含變性酒精)。</td><td><mark>四百公升</mark></td></tr>
      <tr><td>第六類</td><td>過氧化氫</td><td><mark>三百公斤</mark></td></tr>
    </tbody>
  </table>

  <h3>放了兩種以上怎麼算？</h3>
  <p class="point">每一種先除以自己的管制量，再全部加起來。</p>
  <blockquote><b>附表一 附註二</b>儲存公共危險物品種類在二種以上時，計算其是否達管制量之方法，應以<mark>各該公共危險物品數量除以其管制量，所得商數之和如大於一時，則儲存總量即達管制量以上</mark>。</blockquote>

  <h3>達到管制量會怎樣？</h3>
  <p class="point">要設置專用的儲存場所。</p>
  <blockquote><b>第 20 條</b>儲存六類物品<mark>達管制量以上者，應依其性質設置儲存場所儲存</mark>。</blockquote>

  <p class="note">「六類物品」是法規用語，指第一類到第六類公共危險物品。<a href="https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0120025" target="_blank" rel="noopener">在全國法規資料庫看完整條文</a></p>
</div>`;

// 第 2 關的法規原文（節錄），<mark> 是螢光重點
const MAP_LAW = `<h2>申報要附的圖面</h2>
    <h3>要附哪些圖？</h3>
    <blockquote><b>工廠危險物品申報辦法 第 10 條</b>危險物品之申報內容包括申報單位基本資料，危險物品之範圍、化學文摘社號碼、聯合國編號、中英文名稱、分子式、數量、用途、放置方式及<mark>放置位置（含配置圖，如附圖一）</mark>，其格式如附表二。<br>前項危險物品之申報內容，應一併提供工廠建築物內製造、加工或使用之<mark>機械設備配置圖（如附圖二）</mark>。</blockquote>
    <h3>危險物品配置圖怎麼畫？</h3>
    <blockquote><b>附圖一</b>2.需清楚標示<mark>周邊道路、廠區建築物方位、相對位置及危險物品放置位置</mark>。<br>3.廠區建築物為2層以上者，應逐層繪製危險物品放置位置。<br>4.配置圖須註明<mark>廠區實際距離或比例尺、重要圖例、方位</mark>等必要事項。</blockquote>
    <h3>A-001、B-001 這些代碼是什麼？</h3>
    <blockquote><b>附圖一 代碼說明</b>A-001、A-002、A-003、B-001為附表二-申報表內危險物品明細資料內<mark>第1欄位編號代碼（可自行依不同物質種類排序）</mark></blockquote>
    <blockquote><b>附表二 說明（七）</b>同一危險物品存放於不同位置時，應將危險物品明細資料<mark>分別查填</mark>於申報表內。</blockquote>
    <h3>逃生路線呢？</h3>
    <p class="point">法規用語是「通道路線」，寫在附圖二的畫法裡；附圖一的官方範例也標了緊急出口。這一關把兩張圖的重點合在一張練習。</p>
    <blockquote><b>附圖二</b>3.需清楚標示廠區建築物方位、<mark>通道路線示意圖</mark>、機械設備配置範圍示意圖。</blockquote>
    <p class="note">完整條文和範例圖：<a href="https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0030101" target="_blank" rel="noopener">工廠危險物品申報辦法</a></p>`;
