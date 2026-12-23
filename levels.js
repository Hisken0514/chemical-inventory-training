"use strict";
// 關卡選單和第 2 關「圖面找缺失」。圖面規定依據：工廠危險物品申報辦法附圖一、附圖二
// ===== 想改題目改這裡 =====
// 第 2 關：state 為 missing（圖上缺少）、there（圖上已有）、no（法規沒要求）
const MAP_ITEMS = [
  ["north", "方位", "missing"], ["road", "周邊道路", "there"], ["scale", "比例尺", "missing"], ["staff", "員工名單", "no"],
  ["route", "逃生路線", "missing"], ["legend", "圖例", "there"], ["goods", "危險物品位置", "missing"], ["price", "化學品價格", "no"],
];
// 第 2 關最多可以點錯幾次，超過就沒過關
const MAP_MISSES = 2;
// 危險物品代碼：[代碼, 化學品 id, 種類]。代碼由工廠自己編，要和申報表的編號一樣；這裡 A 是易燃液體，B 是氧化性液體
const CODES = [
  ["A-001", "ipa", "易燃液體"],
  ["A-002", "acetone", "易燃液體"],
  ["A-003", "ethanol", "易燃液體"],
  ["B-001", "h2o2", "氧化性液體"],
];
// ==========================
const FIXED = practiceItems();
const codesAt = place => CODES.filter(([, id]) => FIXED.some(x => x.chem.id === id && x.view === place)).map(([code]) => code);

const LEVELS = [
  { id: "practice", name: "第 1 關　現場清點", text: "先看文件，再清點、判斷第幾類和有沒有達到管制量" },
  { id: "map", name: "第 2 關　圖面找缺失", text: "找出配置圖缺少什麼，補上去" },
];
// 開始前的任務說明：goal 目標、steps 要做的事、tip 不知道怎麼做時看哪裡
const HEAD_TIP = "看畫面<b>最上方的提示</b>，會寫現在要做什麼。找不到容器時按「提示」，箭頭會指給你看。";
const PASS_1 = `${CHEMS.length * SCORED.length} 題答對 ${PASS_SCORE} 題以上就過關。`;
const BRIEFS = {
  practice: { goal: "清點儲藏室的化學品，判斷哪些要申報。" + PASS_1, tip: HEAD_TIP, steps: [
    "點牆上的 SDS 架，看完安全資料表和法規。",
    "到置物架和鐵桶區，點選指定的化學品，點完按「數好了」。",
    "判斷它屬於第幾類、算出現有量，再看有沒有達到管制量。"] },
  map: { goal: `配置圖少了一些項目，把它補齊。點錯 ${MAP_MISSES} 次以內就過關。`, tip: "看配置圖<b>上方的提示</b>，會寫現在要做什麼。忘記規定時，看圖下面的「查圖面規定」。", steps: [
    "看配置圖，找出缺少的項目。",
    "點選要補上的項目。有些還要在圖上點出位置。",
    "全部補齊後，按「看結果」。"] },
};
// 過關的關卡，過了就一直算過關
const KEY = "chem-inventory-passed";
let passed = {};
try {
  passed = JSON.parse(localStorage.getItem(KEY)) || {};
  // 舊版記的是星星，2 顆以上就是過關
  for (const [id, n] of Object.entries(JSON.parse(localStorage.getItem("chem-inventory-stars")) || {})) if (n >= 2) passed[id] = true;
} catch { /* 無痕模式存不了，不影響遊戲 */ }
function passLevel(id) {
  passed[id] = true;
  try { localStorage.setItem(KEY, JSON.stringify(passed)); } catch { /* 同上 */ }
}

// last：剛通關時傳入那一關的結果視窗，讓玩家可以回去看
let lastResult;
const allPassed = () => LEVELS.every(l => passed[l.id]);
function openMenu(last) {
  lastResult = typeof last === "string" ? last : undefined;
  $("menu-clear").hidden = !allPassed();
  $("menu-result").hidden = !lastResult;
  $("menu-list").innerHTML = LEVELS.map(({ id, name, text }) => `<li><button type="button" data-level="${id}"><b>${name}</b><span>${text}</span><i class="${passed[id] ? "good" : ""}">${passed[id] ? passText(true) : "還沒過關"}</i></button></li>`).join("");
  $("lv").close(); $("result").close();
  update(); // 從第 2 關回來，上方的文字要換回第 1 關
  $("resume").hidden = !playing();
  $("menu-close").parentNode.hidden = playing() || step === 0; // 有「繼續」就不用「關閉」；還沒開始就一定要選一關
  $("resume").textContent = `繼續上次的清點：${step ? target()?.name : "看文件"}`;
  if (!$("menu").open) $("menu").showModal();
}
// 先看任務說明，按確認才開始；這時還沒動到上次的進度，按「選關卡」可以回去接著做
let briefId;
function openBrief(id) {
  const b = BRIEFS[briefId = id];
  $("menu").close(); $("result").close();
  $("brief-title").textContent = LEVELS.find(l => l.id === id).name;
  $("brief-goal").textContent = b.goal;
  $("brief-steps").innerHTML = b.steps.map(s => `<li>${s}</li>`).join("");
  $("brief-tip").innerHTML = `<h3>不知道要做什麼？</h3><p>${b.tip}</p>`;
  $("brief").showModal();
  $("brief").querySelector(".scroll").scrollTop = 0;
}
function openLevel(id) {
  $("brief").close();
  if (id !== "map") return start();
  startMap();
  if (!$("lv").open) $("lv").showModal();
}

// ---- 第 2 關：圖面依場景實際位置繪製，1 公尺 = 100 單位，房間 6 × 5 公尺
const SPOT_NAMES = { rack: "置物架", drums: "鐵桶區", desk: "辦公桌", bin: "廢棄物桶", door: "出入口" };
// fresh：剛補上去的項目，閃幾下讓人看到補在哪裡
// zones：可以點的框；hint：點錯後用箭頭指出來的框
function planSvg(has, zones, codes = has.goods, fresh = "", hint = "") {
  const g = id => `<g${id === fresh ? ' class="fresh"' : ""}>`;
  const tag = (x, y, list) => list.map((t, i) => `<g><circle cx="${x + i * 86}" cy="${y}" r="8" fill="#d22"/><text x="${x + 12 + i * 86}" y="${y + 7}" class="code">${t}</text></g>`).join("");
  // 小綠人用場景裡的安全門標示，只取左邊的人和門
  const exit = (x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 300 300"><image href="scene/textures/exit_sign.png" width="720" height="300"/></svg>`;
  const zone = (id, x, y, w, h) => `${id === hint ? `<path class="point-here" d="M${x + w / 2 - 22} ${y - 40}h44l-22 34z"/>` : ""}<rect class="zone${id === hint ? " hint" : ""}" data-zone="${id}" role="button" tabindex="0" aria-label="${SPOT_NAMES[id]}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
  return `<svg class="plan" viewBox="-330 -362 660 716" role="group" aria-label="化學品儲藏室配置圖">
    <defs><marker id="head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0a7a3c"/></marker></defs>
    <rect x="-330" y="-362" width="660" height="716" fill="#fff"/>
    <path d="M-330 -350H330M-330 -296H330" stroke="#888" stroke-width="2"/><text x="-200" y="-315">廠區道路</text>
    <path d="M-120 -255H-306V255H306V-255H-10" fill="none" stroke="#222" stroke-width="10"/>
    <path d="M-120 -255A110 110 0 0 1 -10 -145V-255" fill="none" stroke="#222" stroke-width="2"/>
    <g fill="#eef1f3" stroke="#222" stroke-width="2"><rect x="16" y="-248" width="152" height="52"/><rect x="-214" y="-249" width="58" height="70"/><rect x="-295" y="-161" width="70" height="121"/>
      ${[140, 0, -140].slice(0, Math.ceil(DRUMS.length / 2)).map(x => `<rect x="${x - 65}" y="171" width="130" height="68"/>`).join("")}${DRUMS.map((d, i) => `<circle cx="${140 - (i >> 1) * 140 + (i % 2 ? -31 : 31)}" cy="205" r="29"/>`).join("")}</g>
    <path d="M-142 -248h14v26h-14z" fill="#d22"/>
    ${exit(-124, -292, 46)}
    <text x="180" y="-212">置物架</text><text x="-212" y="-155">廢棄物桶</text><text x="-216" y="-92">辦公桌</text><text x="0" y="${has.goods ? 126 : 158}" text-anchor="middle">鐵桶區</text>
    ${has.route ? `${g("route")}<g fill="none" stroke="#0a7a3c" stroke-width="7" stroke-dasharray="18 10"><path d="M0 ${has.goods ? 96 : 125}V-60L-62 -120V-282" marker-end="url(#head)"/><path d="M-215 -60H-62"/></g><text x="14" y="20" class="route">逃生路線</text></g>` : ""}
    ${has.goods ? g("goods") + tag(20, -172, codesAt("rack")) + tag(codesAt("drums").length * -43, 152, codesAt("drums")) + "</g>" : ""}
    ${codes ? `<g class="codes"><rect x="-290" y="-28" width="226" height="${38 + CODES.length * 29}" fill="#fff" stroke="#222" stroke-width="2"/><text x="-278" y="0">代碼說明</text>${CODES.map(([code, id], i) => `<text x="-278" y="${29 + i * 29}" class="code">${code}</text><text x="-196" y="${29 + i * 29}">${chemOf(id).name}</text>`).join("")}</g>` : ""}
    ${has.north ? `${g("north")}<g transform="translate(250 -20)"><path d="M0 44V-30M-28 14H28" stroke="#222" stroke-width="4"/><path d="M0 -50L13 -20H-13z" fill="#222"/><text x="0" y="-58" text-anchor="middle">北</text></g></g>` : ""}
    ${has.scale ? `${g("scale")}<path d="M150 312V322H300V312M200 322V314M250 322V314" fill="none" stroke="#222" stroke-width="4"/><text x="150" y="304" text-anchor="middle">0</text><text x="284" y="304" text-anchor="middle">1.5 m</text></g>` : ""}
    <g transform="translate(-306 0)"><text x="0" y="304">圖例</text>${exit(62, 279, 30)}<text x="100" y="304">緊急出口</text><path d="M212 281h14v26h-14z" fill="#d22"/><text x="234" y="304">滅火器</text>
      ${has.goods ? '<circle cx="66" cy="334" r="8" fill="#d22"/><text x="82" y="342">危險物品</text>' : ""}${has.route ? '<path d="M196 334h48" stroke="#0a7a3c" stroke-width="7" stroke-dasharray="14 8"/><text x="252" y="342">逃生路線</text>' : ""}</g>
    ${zones ? zone("rack", 4, -252, 176, 92) + zone("drums", -212, 138, 424, 110) + zone("desk", -302, -168, 104, 134) + zone("bin", -226, -252, 82, 84) + zone("door", -124, -292, 124, 122) : ""}
  </svg>`;
}

// 選了之後還要在圖上點位置的項目：zone 正確位置、title 題目、clues 提示、why 答對說明
const TAP = "到圖上點選<b>閃爍的黃色框</b>，只有一個是對的。";
const PLACE = {
  route: [{ zone: "door", title: "逃生路線要通往哪裡？", why: "逃生路線要通到出入口。",
    clues: ["發生火災時，人要從哪裡離開這個房間？", "找圖上有<b>小綠人</b>標示的地方。"] }],
  goods: [
    { zone: "rack", chem: "h2o2", title: "過氧化氫（B-001）放在哪裡？", why: "過氧化氫放在置物架。",
      clues: ["第 1 關清點過，它是<b>黃色的瓶子</b>。", "瓶子放在<b>架子</b>上，鐵桶放在地上的棧板。"] },
    { zone: "drums", chem: "acetone", title: "丙酮（A-002）放在哪裡？", why: "丙酮放在鐵桶區。",
      clues: ["第 1 關清點過，它是<b>紅色的大鐵桶</b>。", "圖上的<b>圓圈</b>就是鐵桶。"] }],
};
// 跳出視窗說明要在圖上點哪一種位置
function askPlace(done = "") {
  const all = PLACE[adding], { title, chem, clues } = asking[0];
  hint = "";
  drawMap();
  showGoal({ no: `${done}${all.length > 1 ? `第 ${all.length - asking.length + 1} 個，共 ${all.length} 個` : "在圖上標出位置"}`, title, chem, ok: "確認，到圖上點", steps: [...clues, TAP] });
}
// has：已補上的項目；asking：還要在圖上點的位置；adding：正在補的項目；tried：點錯過的項目
let has, asking, adding, wrong, tried, hint;
const complete = () => MAP_ITEMS.every(([id, , state]) => state !== "missing" || has[id]);
// 說明固定顯示在按鈕上方，不用捲動
const mapSay = (ok, text) => ($("lv-note").innerHTML = `<b class="${ok ? "good" : "miss"}">${ok ? "答對" : "答錯"}</b>　${text}`);

function startMap() {
  has = {}; asking = []; adding = undefined; hint = ""; wrong = 0; tried = new Set();
  // 背景是第 1 關的畫面，上方的文字換成這一關
  $("steps").innerHTML = ""; $("goal-title").textContent = "第 2 關　圖面找缺失"; $("goal-text").textContent = "補上配置圖缺少的項目。";
  $("tools").hidden = $("views").hidden = true;
  hideLabel(); say("");
  $("lv-title").textContent = "第 2 關　圖面找缺失";
  $("lv-body").innerHTML = `<p class="sub">化學品儲藏室配置圖，準備附在申報資料裡。</p><h3 id="lv-ask" aria-live="polite"></h3>
    <button id="lv-rule" type="button">不確定缺什麼？下方有<span>選項和</span>圖面規定 ▼</button>
    <div class="plan-wrap"><div id="lv-plan"></div><div class="choices items">${shuffle(MAP_ITEMS.map((x, i) => i)).map(i => `<button type="button" data-item="${i}">${MAP_ITEMS[i][1]}<small></small></button>`).join("")}</div></div>
    ${lookup("查圖面規定", ["圖", "要標示"], [["危險物品配置圖", "周邊道路、建築物方位、相對位置、危險物品放置位置"], ["機械設備配置圖", "建築物方位、通道路線、機械設備配置範圍"], ["兩張都要", "實際距離或比例尺、重要圖例、方位"]], true)}`;
  $("lv-note").textContent = "";
  $("lv-ok").hidden = true;
  drawMap();
  $("lv-scroll").scrollTop = 0;
}
function drawMap(fresh) {
  $("lv-plan").innerHTML = planSvg(has, asking.length > 0, has.goods || adding === "goods", fresh, hint);
  $("lv-ask").innerHTML = asking.length ? `${asking[0].title}<br>點選閃爍的黃色框。` : complete() ? "配置圖補齊了。" : "圖上缺少什麼？點選項目補上。";
  $("lv-rule").hidden = asking.length > 0 || complete();
  for (const b of $("lv-body").querySelectorAll("[data-item]")) {
    const [id, , state] = MAP_ITEMS[b.dataset.item];
    b.disabled = asking.length > 0 || !!has[id] || tried.has(id) || complete();
    b.classList.toggle("right", !!has[id]);
    b.classList.toggle("wrong", tried.has(id));
    b.querySelector("small").textContent = has[id] ? "已補上" : !tried.has(id) ? "" : state === "there" ? "圖上已有" : "不用標";
    b.setAttribute("aria-pressed", id === adding);
  }
}
function putItem(id, why = "") {
  has[id] = true; adding = undefined; hint = "";
  drawMap(id);
  // 小手機選項在圖的下面，補上後捲回去，才看得到補在哪裡
  $("lv-plan").scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" });
  const left = MAP_ITEMS.filter(([k, , state]) => state === "missing" && !has[k]).length;
  mapSay(true, why + (left ? `已經補到圖上，還缺 ${left} 項。` : "缺少的都補齊了。"));
  if (left) return;
  $("lv-ok").hidden = false;
  $("lv-ok").textContent = "看結果";
}
function mapMiss(text) { wrong++; mapSay(false, text); }
function tapItem(i) {
  const [id, name, state] = MAP_ITEMS[i];
  if (state !== "missing") {
    tried.add(id);
    drawMap();
    return mapMiss(state === "there" ? `圖上已經有${name}了。` : `沒有規定要放${name}，可以看下方的圖面規定。`);
  }
  $("lv-note").textContent = "";
  if (!PLACE[id]) return putItem(id);
  adding = id; asking = [...PLACE[id]];
  askPlace();
  $("lv-ask").scrollIntoView({ block: "nearest" });
}
function tapZone(zone) {
  const { zone: right, why } = asking[0];
  if (zone !== right) {
    hint = right; // 點錯一次就直接用箭頭指出來
    drawMap();
    $("lv-plan").querySelector(".hint").scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" }); // 橫式手機要捲動才看得到
    return mapMiss(`這裡是${SPOT_NAMES[zone]}。看箭頭指的地方。`);
  }
  asking.shift();
  $("lv-note").textContent = "";
  if (!asking.length) return putItem(adding, why);
  askPlace(`答對！${why}`);
}
// 過關時跳出通關提示，疊在結果畫面上面；兩關都過了就直接回選關畫面，顯示通關完成
let clearNext;
function showClear(id, score) {
  if (allPassed()) return openMenu(id === "map" ? "lv" : "result");
  const i = LEVELS.findIndex(l => l.id === id), next = LEVELS[i + 1];
  $("clear-name").textContent = LEVELS[i].name;
  $("clear-score").textContent = score;
  $("clear-next").textContent = next ? "下一關" : "選關卡";
  clearNext = () => next ? openBrief(next.id) : openMenu();
  $("clear").showModal();
}
function showMapResult() {
  const pass = wrong <= MAP_MISSES;
  if (pass) passLevel("map");
  $("lv-title").textContent = wrong ? `圖面補齊了，點錯 ${wrong} 次` : "圖面補齊了，全部一次答對";
  $("lv-note").textContent = "";
  $("lv-body").innerHTML = `<p class="pass ${pass ? "good" : "miss"}">${passText(pass)}</p><div class="plan-done">${planSvg(has, false)}</div><h3>危險物品代碼</h3>
    <p class="sub">代碼就是申報表上的編號，看到圖上的代碼，就能查到是哪一種化學品。編號由工廠自己依物質種類排，這張圖的 A 是易燃液體，B 是氧化性液體。</p>
    <table class="code-table"><thead><tr><th>代碼</th><th>化學品</th><th>種類</th><th>放在哪裡</th></tr></thead><tbody>${CODES.map(([code, id, kind]) => `<tr><td>${code}</td><td>${chemOf(id).name}</td><td>${kind}</td><td>${["rack", "drums"].filter(p => codesAt(p).includes(code)).map(p => SPOT_NAMES[p]).join("、")}</td></tr>`).join("")}</tbody></table>
    <h3>這關的重點</h3><ul class="points">
    <li>配置圖要有<b>方位、比例尺（或實際距離）、圖例、周邊道路</b>。</li>
    <li>危險物品要在圖上標出<b>放置位置</b>，代碼要和申報表的編號一致。</li>
    <li>同一種化學品放在兩個地方，兩處都要標，申報表也要<b>分開填</b>。</li>
    <li>機械設備配置圖要畫出<b>通道路線</b>，發生火災時就是逃生動線。</li>
    <li>建築物有 2 層以上，要<b>逐層</b>繪製。</li></ul>
    <p class="source">供教學示範使用，實際申報請依主管機關最新規定。</p>`;
  $("lv-ok").textContent = "再練習一次";
  $("lv-scroll").scrollTop = 0;
  if (pass) showClear("map", wrong ? `圖面補齊了，點錯 ${wrong} 次` : "圖面補齊了，全部一次答對");
}

// ---- 操作
$("menu-result").onclick = () => { $("menu").close(); $(lastResult).showModal(); };
$("clear-ok").onclick = () => $("clear").close();
$("clear-next").onclick = () => { $("clear").close(); clearNext(); };
$("menu-list").onclick = e => { const b = e.target.closest("button"); if (b) openBrief(b.dataset.level); };
$("brief-ok").onclick = () => openLevel(briefId);
$("brief-back").onclick = () => { $("brief").close(); openMenu(); };
$("brief").addEventListener("cancel", e => { e.preventDefault(); $("brief-back").click(); });
$("resume").onclick = resume;
$("menu-close").onclick = () => $("menu").close();
$("menu").addEventListener("cancel", e => { if (step === 0 && !playing()) e.preventDefault(); });
$("levels").onclick = $("lv-menu").onclick = $("result-menu").onclick = openMenu;
$("next").onclick = () => openBrief("map");
$("lv").addEventListener("cancel", e => { e.preventDefault(); openMenu(); });
$("lv-ok").onclick = () => $("lv-body").querySelector("#lv-plan") ? showMapResult() : startMap();
$("lv-law").onclick = () => {
  $("ref-body").innerHTML = MAP_LAW;
  $("ref").showModal();
  $("ref-body").scrollTop = 0;
};
$("ref-ok").onclick = () => $("ref").close();
$("lv-body").onclick = e => {
  if (e.target.closest("#lv-rule")) {
    const rule = $("lv-body").querySelector(".lookup");
    rule.open = true;
    return rule.scrollIntoView({ block: "end", behavior: calm.matches ? "auto" : "smooth" });
  }
  const b = e.target.closest("[data-item],[data-zone]");
  if (!b) return;
  if (b.dataset.zone) tapZone(b.dataset.zone); else tapItem(+b.dataset.item);
};
$("lv-body").addEventListener("keydown", e => {
  const zone = e.target.closest("[data-zone]");
  if (zone && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); tapZone(zone.dataset.zone); }
});
