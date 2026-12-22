"use strict";
// 法規節錄。<blockquote> 內是全國法規資料庫的原文（113.07.16 修正），只加上 <mark> 標示；「……」表示省略。
const LAW_DOC = `
<div class="law">
  <h2 id="doc-name">公共危險物品存放法規</h2>
  <p class="sub">公共危險物品及可燃性高壓氣體製造儲存處理場所設置標準暨安全管理辦法（節錄），113 年 7 月 16 日修正。<mark>螢光標示</mark>是和這次清點有關的地方。</p>

  <h3>架上的化學品屬於哪一類？</h3>
  <p class="point">異丙醇、乙醇是第四類，過氧化氫是第六類。</p>
  <blockquote><b>第 3 條</b>公共危險物品之範圍及分類如下：……<mark>四、第四類：易燃液體及可燃液體。</mark>……<mark>六、第六類：氧化性液體。</mark>前項各類公共危險物品之種類、分級及管制量如附表一。</blockquote>

  <h3>可以放多少？</h3>
  <p class="point">酒精類的管制量是 400 公升，過氧化氫是 300 公斤。</p>
  <table>
    <caption>附表一（節錄）</caption>
    <thead><tr><th>分類</th><th>名稱</th><th>管制量</th></tr></thead>
    <tbody>
      <tr><td>第四類</td><td>酒精類：指一個分子的碳原子數在一到三之間，並含有一個飽和的羥基(含變性酒精)。</td><td><mark>四百公升</mark></td></tr>
      <tr><td>第六類</td><td>過氧化氫</td><td><mark>三百公斤</mark></td></tr>
    </tbody>
  </table>

  <h3>放了兩種以上怎麼算？</h3>
  <p class="point">每一種先除以自己的管制量，再全部加起來。</p>
  <blockquote><b>附表一 附註二</b>儲存公共危險物品種類在二種以上時，計算其是否達管制量之方法，應以<mark>各該公共危險物品數量除以其管制量，所得商數之和如大於一時，則儲存總量即達管制量以上</mark>。</blockquote>

  <h3>達到管制量會怎樣？</h3>
  <p class="point">不能再放一般置物架，要設置專用的儲存場所。</p>
  <blockquote><b>第 20 條</b>儲存六類物品<mark>達管制量以上者，應依其性質設置儲存場所儲存</mark>。</blockquote>

  <h3>不同類可以放在一起嗎？</h3>
  <p class="point">儲存場所原則上不行。條文列出的七種例外裡，沒有第四類和第六類這個組合。</p>
  <blockquote><b>第 46-2 條第 2 款</b>室內儲存場所或室外儲存場所，<mark>不得儲存不同分類之六類物品</mark>。但分類分區儲存下列物品，且各分區距離在一公尺以上者，不在此限：……</blockquote>

  <h3>化學品旁邊可以放紙箱這類雜物嗎？</h3>
  <p class="point">儲存場所原則上只放公共危險物品。紙箱是可燃物，過氧化氫的安全資料表也要求遠離。</p>
  <blockquote><b>第 46-2 條第 1 款</b>室內儲存場所或室外儲存場所，<mark>不得儲存六類物品以外物品</mark>。但其不與儲存物品反應，且分類分區儲存，各分區距離在一公尺以上者，不在此限。</blockquote>

  <p class="note">「六類物品」是法規用語，指第一類到第六類公共危險物品。<a href="https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0120025" target="_blank" rel="noopener">在全國法規資料庫看完整條文</a></p>
</div>`;
