"use strict";
// ===== 想改內容改這裡 =====
const BOTTLE = 4, DRUM = 200; // 每瓶、每桶的公升數
// 管制量：經濟部「工廠危險物品申報辦法」（113.04.24 修正）附表一。group 是申報表（附表二）的範圍代碼
const LAW = {
  alcohol: { group: 4, name: "酒精類", limit: 400, unit: "L" },
  petro1w: { group: 4, name: "第一石油類（水溶性）", limit: 400, unit: "L" },
  oxidizer: { group: 6, name: "過氧化氫", limit: 300, unit: "kg" },
};
// 清點順序。bottles 是練習時置物架上要放的瓶子，可用編號：下層 01–08、上層 17–24，都是前排由左到右。
// bottleColor、drumColor 是平常的瓶色和桶色，沒寫就代表沒有這種包裝（過氧化氫碰到金屬會加速分解，不放鐵桶）
const CHEMS = [
  {
    id: "ipa", name: "異丙醇", look: "白色", law: "alcohol", bottleColor: [0.93, 0.93, 0.9], drumColor: [0.86, 0.87, 0.85], bottles: ["Bottle_18", "Bottle_20", "Bottle_23"],
    why: "閃火點 12 °C，是易燃液體；它是碳原子數 3 的醇，管制量看「酒精類」。",
  },
  {
    id: "h2o2", name: "過氧化氫", look: "黃色", law: "oxidizer", bottleColor: [0.96, 0.8, 0.16], bottles: ["Bottle_01", "Bottle_03"],
    why: "它本身不燃，但會放出氧氣助長燃燒，是氧化性液體。",
  },
  {
    id: "ethanol", name: "乙醇", look: "藍色", law: "alcohol", bottleColor: [0.16, 0.4, 0.78], drumColor: [0.08, 0.26, 0.64], bottles: ["Bottle_06", "Bottle_08"],
    why: "閃火點約 13 °C，是易燃液體；濃度 95% 的酒精，管制量看「酒精類」。",
  },
  {
    id: "acetone", name: "丙酮", look: "紅色", law: "petro1w", drumColor: [0.72, 0.07, 0.06], bottles: [],
    clue: "丙酮能和水互溶。",
    why: "閃火點 −20 °C，是易燃液體；不屬於醇類，又能和水互溶，管制量看「第一石油類」的水溶性液體。",
  },
];
// 練習時鐵桶區由左到右。測驗也是這麼多桶，種類隨機
const DRUMS = ["acetone", "ipa", "acetone", "ethanol", "ipa", "acetone"];
// 測驗：每種最多幾瓶（架上 16 個位置，3 種瓶裝，最多填 5）；瓶子和鐵桶各有幾個故意換成別種的顏色
const MAX_BOTTLES = 4, TRAPS = 1;
// 過關標準：第 1 關共 16 題（4 種 × 清點、類別、現有量、管制量），至少要答對幾題
const PASS_SCORE = 12;
// 取景範圍 [左, 下, 右, 上]，單位公尺。room 是看文件時的整面牆；rack、drums 會自動縮放到不被按鈕和標籤卡擋住
const SHOTS = { room: [-0.1, 0, 2.7, 2.2], rack: [0.1, 0.06, 1.7, 0.93], drums: [-2.1, 0.16, 2.1, 1.18] };
// ==========================

const $ = id => document.getElementById(id);
// 查表用：依範圍代碼 1 到 6 排列，名稱出自第 2 條和附表二，危害碼是 SDS 上常見的對應
const GROUP_TABLE = [
  ["氧化性固體", "固體，H271、H272"],
  ["易燃固體", "固體，H228"],
  ["發火性液體、發火性固體及禁水性物質", "H250、H260、H261"],
  ["易燃液體", "液體，H224、H225、H226，有閃火點"],
  ["自反應物質及有機過氧化物", "H240、H241、H242"],
  ["氧化性液體", "液體，H271、H272"],
];
const LIMIT_TABLE = [
  ["第四類<br>易燃液體", "第一石油類（丙酮、汽油等，閃火點未達 21 °C），非水溶性", "200 L"],
  ["第四類<br>易燃液體", "第一石油類（丙酮、汽油等，閃火點未達 21 °C），水溶性", "400 L"],
  ["第四類<br>易燃液體", "酒精類（碳原子數 1 到 3 的醇）", "400 L"],
  ["第六類<br>氧化性液體", "過氧化氫", "300 kg"],
];

// ---- 現場的容器
const chemOf = id => CHEMS.find(c => c.id === id);
const usualColor = (chem, drum) => drum ? chem.drumColor : chem.bottleColor;
function makeItem(name, chem, color) {
  const drum = name.startsWith("Drum_");
  return { name, chem, color: color ?? usualColor(chem, drum), view: drum ? "drums" : "rack", liters: drum ? DRUM : BOTTLE };
}
const practiceItems = () => [
  ...CHEMS.flatMap(c => c.bottles.map(name => makeItem(name, c))),
  ...DRUMS.map((id, i) => makeItem("Drum_" + (i + 1), chemOf(id))),
];
const random = n => Math.floor(Math.random() * n);
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) { const j = random(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
// 測驗的擺放：每種包裝裡的每一種化學品都至少有一個，其餘隨機
function examItems() {
  const bottled = CHEMS.filter(c => c.bottleColor), drummed = CHEMS.filter(c => c.drumColor);
  const slots = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 17, 18, 19, 20, 21, 22, 23, 24]);
  const bottles = bottled.flatMap(c => Array.from({ length: 1 + random(MAX_BOTTLES) }, () => makeItem("Bottle_" + String(slots.pop()).padStart(2, "0"), c)));
  const kinds = shuffle([...drummed, ...Array.from({ length: DRUMS.length - drummed.length }, () => drummed[random(drummed.length)])]);
  const drums = kinds.map((c, i) => makeItem("Drum_" + (i + 1), c));
  for (const [list, chems, drum] of [[bottles, bottled, false], [drums, drummed, true]])
    for (const x of shuffle([...list]).slice(0, TRAPS)) x.color = usualColor(shuffle(chems.filter(c => c !== x.chem))[0], drum);
  return [...bottles, ...drums];
}
const isTrap = x => String(x.color) !== String(usualColor(x.chem, x.view === "drums"));

// mode：practice = 固定擺放，點錯馬上說；exam = 隨機擺放，按「數好了」才對答案
// step：0 = 看文件，1..N = 清點並判斷第 N 種，N+1 = 完成。bad：剛才多點的，標 ✗
let mode = "practice", items = [], step = 0, view = "rack", picked = [], bad = [], hinted = [], hints = 0;
let read = new Set(), answers = {}, openId, messageTimer, sheet, note, scene, hover = "", flash = {};
const item = name => items.find(x => x.name === name);
const itemsOf = c => items.filter(x => x.chem === c);
const target = () => CHEMS[step - 1];
const locked = x => CHEMS.indexOf(x.chem) + 1 < step;
const playing = () => step > 0 ? !!target() : read.size > 0;

// 數量、管制量和正確答案。法規是「達管制量以上」，剛好等於也算
function facts(c) {
  const law = LAW[c.law], list = itemsOf(c), liters = list.reduce((sum, x) => sum + x.liters, 0);
  const density = parseFloat(sheet[c.id].props["比重"]);
  const amount = law.unit === "kg" ? liters * density : liters;
  const bottles = list.filter(x => x.liters === BOTTLE).length, drums = list.length - bottles;
  const sum = [bottles && `${BOTTLE} × ${bottles}`, drums && `${DRUM} × ${drums}`].filter(Boolean).join(" + ");
  const formula = law.unit === "kg" ? `${bottles && drums ? `(${sum})` : sum} × ${density}` : sum;
  return { law, density, amount, bottles, drums, formula, count: list.length, over: amount >= law.limit, text: `${+amount.toFixed(2)} ${law.unit}` };
}

// ---- 中途存檔：關掉網頁或手機把分頁收掉，回來可以接著做
const SAVE = "chem-inventory-progress";
let savedPart = -1; // 上次離開時停在判斷的第幾步，-1 是還沒開始判斷
function save() {
  if (!scene) return;
  try {
    if (!playing()) return localStorage.removeItem(SAVE);
    localStorage.setItem(SAVE, JSON.stringify({
      mode, step, view, picked, hints, answers, openId, read: [...read], part: $("judge").open ? PARTS.indexOf(part) : savedPart,
      items: items.map(x => [x.name, x.chem.id, x.color]),
    }));
  } catch { /* 無痕模式存不了，不影響遊戲 */ }
}
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE));
    const list = s?.items.map(([name, id, color]) => makeItem(name, chemOf(id), color));
    if (!list || list.some(x => !x.chem)) return;
    setLayout(list);
    ({ mode, step, view, picked, hints, answers, openId } = s);
    read = new Set(s.read); savedPart = s.part;
  } catch { /* 存檔壞了就當作沒有 */ }
}
function resume() {
  $("menu").close();
  if (target()) savedPart >= 0 ? openJudge(target(), savedPart) : showTask();
}

// ---- 點選區：透明按鈕蓋在 3D 物件上，滑鼠、觸控、鍵盤都能用
const spots = {};
function addSpot(name, inView, onclick) {
  const el = document.createElement("button");
  el.type = "button"; el.className = "spot"; el.dataset.view = inView;
  el.innerHTML = '<span class="num"></span><span class="arrow"></span>';
  el.onclick = onclick;
  el.onpointerenter = e => { if (e.pointerType === "mouse") hover = name; };
  el.onpointerleave = () => { hover = ""; };
  $("spots").append(el);
  spots[name] = el;
}
addSpot("SDS_Holder", "rack", () => openDoc((DOCS.find(d => !read.has(d.id)) ?? target() ?? DOCS[0]).id));
spots.SDS_Holder.setAttribute("aria-label", "SDS 安全資料表架");
function setLayout(list) {
  items = list; hover = "";
  for (const name in spots) if (name !== "SDS_Holder") { spots[name].remove(); delete spots[name]; }
  for (const x of items) addSpot(x.name, x.view, () => pick(x));
  scene.setItems(items.map(x => ({ name: x.name, color: x.color, label: sheet[x.chem.id].label })));
  drawn = "";
}

function say(text) {
  clearTimeout(messageTimer);
  $("message").textContent = text;
  if (text) messageTimer = setTimeout(() => ($("message").textContent = ""), 4000);
}
// 點到哪一個，就把它的標籤放大，不用自己縮放畫面
function showLabel(x, state, kind = "") {
  const s = sheet[x.chem.id], box = $("label");
  box.hidden = false; box.className = kind; box.dataset.view = x.view;
  box.querySelector("img").src = "scene/textures/" + s.label;
  box.querySelector("p").innerHTML = `<b>${s.name}</b><span>${x.liters} L ${x.view === "drums" ? "鐵桶" : "瓶裝"}</span><em>${state}</em>`;
}
const hideLabel = () => { $("label").hidden = true; };

const stepList = (names, now) => names.map((n, i) =>
  `<li class="${i < now ? "done" : i === now ? "now" : ""}"${i === now ? ' aria-current="step"' : ""}>${i < now ? "✓ " : ""}${n}</li>`).join("");
function update() {
  const t = target(), exam = mode === "exam";
  $("steps").innerHTML = stepList(["看文件", ...CHEMS.map(c => c.name)], step);
  $("goal-title").textContent = step === 0 ? "點選牆上的 SDS 安全資料表架" : !t ? "清點完成" : exam ? `找出兩區所有的${t.name}` : `點選所有的${t.name}（${t.look}）`;
  $("goal-text").textContent = step === 0 ? `先看完 ${CHEMS.length} 份安全資料表和法規，再開始清點。`
    : !t ? "" : exam ? "顏色不一定對。點一下看標籤，再點一次取消。" : "兩區都要找。點一下看標籤，再點一次取消。";
  $("tools").hidden = $("views").hidden = !t;
  stage.dataset.mode = mode; stage.dataset.view = view;
  $("tally").innerHTML = `已點 <b>${picked.length}</b> 個`;
  for (const b of $("views").children) {
    b.setAttribute("aria-pressed", b.dataset.view === view);
    b.querySelector("b").textContent = picked.filter(n => item(n).view === b.dataset.view).length || "";
  }
  for (const el of Object.values(spots)) el.hidden = el.dataset.view !== view;
  spots.SDS_Holder.querySelector(".arrow").textContent = step === 0 ? "▼" : "";
  for (const x of items) {
    const el = spots[x.name], n = picked.indexOf(x.name) + 1, miss = bad.includes(x.name);
    el.querySelector(".num").textContent = locked(x) ? "✓" : miss ? "✗" : n || "";
    el.querySelector(".num").className = `num ${locked(x) ? "done" : miss ? "bad" : ""}`;
    el.querySelector(".arrow").textContent = hinted.includes(x.name) ? "▼" : "";
    el.setAttribute("aria-label", `${x.chem.name} ${x.liters} L${locked(x) ? "，已清點完成" : miss ? "，多點的" : n ? "，已點選" : ""}`);
  }
  save();
}

// 輪到下一種化學品時，先跳出視窗說明要做什麼。不說有幾個，數量要自己清點
function showTask() {
  const t = target(), s = sheet[t.id];
  $("task-no").textContent = `第 ${step} 種，共 ${CHEMS.length} 種`;
  $("task-title").textContent = `找出所有的${t.name}`;
  $("task-img").src = "scene/textures/" + s.label;
  $("task-img").alt = `${t.name}的標籤`;
  $("task-steps").innerHTML = [
    mode === "exam" ? `點選貼著<b>${t.name}</b>標籤的容器。容器顏色不一定對，要看標籤。` : `點選<b>${t.look}</b>、貼著<b>${t.name}</b>標籤的容器。`,
    "<b>置物架</b>和<b>鐵桶區</b>都要找，按畫面上的按鈕切換。",
    "全部點完後，按「<b>數好了</b>」。"].map(x => `<li>${x}</li>`).join("");
  $("task").showModal();
}

function pick(x) {
  const t = target();
  if (step === 0) return say("先看完牆上的 SDS 文件，再來清點。");
  if (!t || locked(x)) return showLabel(x, "已清點完成");
  say("");
  bad = [];
  if (mode === "practice" && x.chem !== t) {
    flash = { name: x.name, until: performance.now() + 700 };
    update();
    return showLabel(x, `不是${t.name}`, "miss");
  }
  const off = picked.includes(x.name);
  picked = off ? picked.filter(n => n !== x.name) : [...picked, x.name];
  hinted = hinted.filter(n => n !== x.name);
  update();
  showLabel(x, off ? "已取消" : `已點選，第 ${picked.length} 個`, off ? "" : "on");
}

function confirmCount() {
  const t = target();
  if (!picked.length) return say(`先點選現場的${t.name}。`);
  const left = itemsOf(t).filter(x => !picked.includes(x.name)).length;
  bad = picked.filter(n => item(n).chem !== t);
  const ok = !left && !bad.length;
  (answers[t.id] ??= {}).count ??= ok; // 只有第一次計分，數錯可以補
  hideLabel();
  if (ok) { say(""); return openJudge(t); }
  picked = picked.filter(n => !bad.includes(n));
  update();
  say([left && `漏了 ${left} 個`, bad.length && `多點了 ${bad.length} 個（標 ✗）`].filter(Boolean).join("，") + "。兩區都再看一次。");
}

function giveHint() {
  const t = target(), left = itemsOf(t).filter(x => !picked.includes(x.name));
  if (!left.length) return say(picked.length > itemsOf(t).length ? `${t.name}都點到了，但是有多點的，看標籤把它取消。` : "都點到了，按「數好了」。");
  // 一次只指一個；還沒點它之前再按，指的還是同一個，不重複計次
  let x = left.find(x => hinted.includes(x.name));
  if (!x) { x = left.find(x => x.view === view) ?? left[0]; hinted = [x.name]; hints++; }
  view = x.view;
  resetZoom(); // 箭頭才不會落在畫面外
  hideLabel();
  update();
  say(`箭頭指的是${t.name}，還有 ${left.length} 個沒點。`);
}

// ---- 計算機：先乘除後加減
function calc(text) {
  const t = text.match(/\d+\.?\d*|\.\d+|[+−×÷]/g) || [];
  if (t.join("") !== text || t.length % 2 === 0 || t.some((x, i) => /[+−×÷]/.test(x) !== (i % 2 === 1))) return NaN;
  let sum = 0, term = +t[0];
  for (let i = 1; i < t.length; i += 2) {
    const n = +t[i + 1];
    if (t[i] === "×") term *= n;
    else if (t[i] === "÷") term /= n;
    else { sum += term; term = t[i] === "+" ? n : -n; }
  }
  return +(sum + term).toFixed(6);
}
let expr = "", fresh = false; // fresh：剛按過等號，再按數字就重新開始
function press(key) {
  const last = expr.slice(-1), op = /[+−×÷]/;
  $("judge-note").textContent = "";
  if (key === "C") { expr = ""; $("calc-past").textContent = ""; }
  else if (key === "⌫") expr = expr.slice(0, -1);
  else if (key === "=") {
    const v = calc(expr);
    if (!Number.isFinite(v)) { $("judge-note").textContent = "算式還沒完成。"; return; }
    // 負數不能再接著算，直接留在畫面上
    $("calc-past").textContent = expr + " ="; expr = String(v).replace("-", "−");
  } else if (op.test(key)) {
    if (!expr) return;
    expr = (op.test(last) ? expr.slice(0, -1) : expr) + key;
  } else {
    if (fresh) expr = "";
    if (key.length > 1) expr = expr.replace(/[\d.]+$/, "");
    if (key === "." && /\.\d*$/.test(expr)) return;
    if (expr.length < 24) expr += key;
  }
  fresh = key === "=";
  $("calc-now").textContent = expr || "0";
}
// 點題目裡的數字：直接帶進計算機，取代正在打的那個數字
const pressNumber = n => { if (fresh) { expr = ""; fresh = false; } expr = expr.replace(/[\d.]+$/, ""); press(n); };

const KIND = n => `第${"一二三四五六"[n - 1]}類`; // 第 n 類就是申報表的範圍代碼 n
// ---- 判斷題三步：第幾類 → 算現有量 → 有沒有達到管制量
const PARTS = ["group", "amount", "over"], SCORED = ["count", ...PARTS];
let part, choice, judged, tries;
const choices = (list, cls = "") => `<div class="choices ${cls}" role="group">${list.map((s, i) => `<button type="button" data-choice="${i}" aria-pressed="false">${s}</button>`).join("")}</div>`;
const lookup = (title, head, rows, open = false) => `<details class="lookup${title.includes("管制量") ? " limits" : ""}"${open ? " open" : ""}><summary>${title}</summary><table><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></details>`;

function openJudge(c, n = 0) {
  $("judge-title").textContent = `判斷：${c.name}`;
  $("judge").showModal();
  showPart(n);
}

function showPart(n) {
  const c = target(), f = facts(c), num = (n, word) => `<button type="button" class="num-chip" data-num="${n}" aria-label="輸入 ${n}">${n}</button> ${word}`;
  part = PARTS[n]; choice = undefined; judged = false; tries = 0; expr = ""; fresh = false; savedPart = -1;
  $("judge-part").innerHTML = stepList(["類別", "現有量", "管制量"], n);
  $("judge-body").innerHTML = part === "group" ? `<h3>這個化學品屬於第幾類？</h3>
      <p class="sub">看 SDS 的危害碼和外觀，對照每一項的線索。</p>
      ${choices(GROUP_TABLE.map(([name, clue], i) => `<b>${KIND(i + 1)}</b><span>${name}<small>${clue}</small></span>`), "codes")}`
    : part === "amount" ? `<div class="calc-wrap"><div class="given"><h3>現有量一共是多少${f.law.unit === "kg" ? "公斤" : "公升"}？</h3>
        <p class="sub">數字可以直接點，會帶進計算機。</p>
        ${f.bottles ? `<p>瓶裝：每瓶 ${num(BOTTLE, "L")}，${num(f.bottles, "瓶")}</p>` : ""}
        ${f.drums ? `<p>鐵桶：每桶 ${num(DRUM, "L")}，${num(f.drums, "桶")}</p>` : ""}
        ${f.law.unit === "kg" ? `<p>比重：${num(f.density, "")}</p><p class="sub">氧化性液體用公斤算，公斤 = 公升 × 比重。</p>` : ""}</div>
      <div class="calc"><output id="calc-screen"><small id="calc-past"></small><span id="calc-now">0</span></output>
        ${[..."789÷456×123−0.=+"].map(k => `<button type="button" data-key="${k}"${/\d|\./.test(k) ? "" : ' class="op"'}>${k}</button>`).join("")}
        <button type="button" data-key="C" class="half">清除</button><button type="button" data-key="⌫" class="half">退格</button></div></div>`
    : `<div class="limit-wrap"><div><h3>有沒有達到這一種的管制量？</h3>
      <p>${c.name}現有 <b class="amount">${f.text}</b>${c.clue ? `。${c.clue}` : ""}</p>
      ${choices(["沒有達到", "達到"])}</div>
      ${lookup("管制量表", ["範圍", "種類", "管制量"], LIMIT_TABLE, true)}</div>`;
  $("feedback").hidden = true;
  $("judge-note").textContent = "";
  $("judge-ok").textContent = "送出答案";
  $("judge-scroll").scrollTop = 0;
  save();
}

$("judge-body").onclick = e => {
  const b = e.target.closest("button");
  if (!b || judged) return;
  if (b.dataset.key) return press(b.dataset.key);
  if (b.dataset.num) return pressNumber(b.dataset.num);
  choice = +b.dataset.choice;
  for (const x of b.parentNode.children) x.setAttribute("aria-pressed", x === b);
  $("judge-note").textContent = "";
};
$("judge").addEventListener("keydown", e => {
  if (part !== "amount" || judged || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = { "*": "×", "/": "÷", "-": "−", Backspace: "⌫", Delete: "C" }[e.key] || e.key;
  if (!/^[\d.+−×÷=⌫C]$/.test(key)) return;
  e.preventDefault();
  press(key);
});

function feedback(ok, text) {
  $("feedback").innerHTML = `<b class="${ok ? "good" : "miss"}">${ok ? "答對" : "答錯"}</b>　${text}`;
  $("feedback").className = ok ? "right" : "wrong";
  $("feedback").hidden = false;
}

function submitJudge() {
  const c = target(), f = facts(c), a = answers[c.id] ??= {}, n = PARTS.indexOf(part);
  if (judged) {
    if (n < 2) return showPart(n + 1);
    $("judge").close();
    picked = []; hinted = []; step++; resetZoom();
    // 練習時，下一種沒有瓶裝就直接切到鐵桶區
    if (target() && mode === "practice") view = itemsOf(target())[0].view;
    update();
    if (target()) showTask(); else showResult();
    return;
  }
  // 都是第一次作答計分，現有量答錯可以重算
  if (part === "amount") {
    const v = calc(expr);
    if (!Number.isFinite(v)) { $("judge-note").textContent = "先用計算機算出答案。"; return; }
    const ok = Math.abs(v - f.amount) < 0.1;
    a.amount ??= ok;
    if (!ok) {
      const liters = f.bottles * BOTTLE + f.drums * DRUM;
      save();
      return feedback(false, ++tries > 1 ? `算式是 ${f.formula}，再按一次看看。`
        : f.law.unit === "kg" && Math.abs(v - liters) < 0.1 ? `${liters} 是公升，還要乘上比重才是公斤。`
          : f.bottles && f.drums ? "瓶裝和鐵桶要分開乘，再加起來。" : "用每個的容量乘上數量，再算一次。");
    }
    feedback(true, `${f.formula} = ${f.text}`);
  } else {
    if (choice === undefined) { $("judge-note").textContent = "先選一個答案。"; return; }
    const right = part === "group" ? f.law.group - 1 : +f.over, ok = choice === right;
    a[part] ??= ok;
    for (const b of $("judge-body").querySelectorAll("[data-choice]")) {
      b.classList.toggle("right", +b.dataset.choice === right);
      b.classList.toggle("wrong", +b.dataset.choice === choice && !ok);
    }
    feedback(ok, part === "group" ? `${c.name}屬於${KIND(right + 1)}，${GROUP_TABLE[right][0]}。${c.why}`
      : `現有 ${f.text}，管制量 ${f.law.limit} ${f.law.unit}，${f.amount === f.law.limit ? "剛好等於也算達到" : f.over ? "達到了" : "沒有達到"}。`);
  }
  judged = true;
  $("judge-ok").textContent = n < 2 ? "下一步" : CHEMS[step] ? `下一種：${CHEMS[step].name}` : "看結果";
  save();
}

const passText = ok => ok ? "✓ 過關" : "✗ 沒過關";
function showResult() {
  const all = CHEMS.map(c => ({ c, f: facts(c), a: answers[c.id] ?? {} })), total = CHEMS.length * SCORED.length;
  const score = all.reduce((n, { a }) => n + SCORED.filter(k => a[k]).length, 0);
  const pass = score >= PASS_SCORE;
  const cell = (ok, text) => `<td class="${ok ? "good" : "miss"}">${ok ? "✓" : "✗"} ${text}</td>`;
  $("result-pass").textContent = passText(pass);
  $("result-pass").className = `pass ${pass ? "good" : "miss"}`;
  $("score").textContent = `答對 ${score} / ${total} 題`;
  $("result-sub").textContent = `${hints ? `用了 ${hints} 次提示。` : ""}答對 ${PASS_SCORE} 題以上就過關。`;
  $("rows").innerHTML = all.map(({ c, f, a }) => `<tr${f.over ? ' class="over-row"' : ""}><td>${c.name}</td>${cell(a.count, f.count + " 個")}${cell(a.group, KIND(f.law.group))}
    ${cell(a.amount, f.text)}<td>${f.law.limit} ${f.law.unit}</td>${f.over ? `<td><span class="${a.over ? "good" : "miss"}">${a.over ? "✓" : "✗"}</span> <b class="over">⚠ 達到</b></td>` : cell(a.over, "沒達到")}</tr>`).join("");
  const over = all.filter(({ f }) => f.over), traps = items.filter(isTrap);
  $("traps").hidden = !traps.length;
  $("traps").textContent = `這次有 ${traps.length} 個容器的顏色和平常不一樣，裡面是${[...new Set(traps.map(x => x.chem.name))].join("、")}。容器裝什麼，以標籤為準。`;
  $("warn").hidden = !over.length;
  $("warn").innerHTML = `<h3>⚠ 警告：要申報</h3><p><b>${over.map(({ c, f }) => `${c.name} ${f.text}`).join("、")}</b>，達到管制量。</p><p>工廠要在達到管制量的次日起 <b>10 日內</b>，向縣市主管機關申報。</p>`;
  $("restart").textContent = mode === "exam" ? "再測一次" : "再練習一次";
  $("next").textContent = mode === "exam" ? "下一關" : "去測驗";
  // 沒過關就先建議再做一次
  $("restart").classList.toggle("primary", !pass); $("next").classList.toggle("primary", pass);
  if (pass) passLevel(mode);
  $("result").showModal();
  $("result-scroll").scrollTop = 0;
}

// ---- 文件架上的文件：安全資料表＋法規
const DOCS = [...CHEMS.map(c => ({ id: c.id, name: c.name })), { id: "law", name: "法規" }];
function sdsHtml(s) {
  const list = a => `<ul>${a.map(x => `<li>${x}</li>`).join("")}</ul>`;
  // 螢光標示判斷時會用到的：主要危害碼、閃火點，用公斤算的才標比重
  const keys = ["閃火點", LAW[chemOf(s.id).law].unit === "kg" && "比重"];
  return `
    <img src="scene/textures/${s.label}" alt="${s.name}的容器標籤">
    <div><h2 id="doc-name">${s.name}</h2><p class="sub">${s.en}，${s.un}。<mark>螢光標示</mark>是判斷時會用到的。</p>
      <h3>危害</h3>${list(s.hazards.map((x, i) => i ? x : `<mark>${x}</mark>`))}
      <h3>物理化學性質</h3>${list(Object.entries(s.props).map(([k, v]) => keys.includes(k) ? `<mark>${k}：${v}</mark>` : `${k}：${v}`))}
      <h3>滅火</h3><p>${s.fire}</p>
      <h3>個人防護</h3><p>${s.ppe}</p>
      <h3>儲存</h3><p>${s.storage}</p></div>
    <p class="note">${note}</p>`;
}

function openDoc(id) {
  openId = id;
  read.add(id);
  $("tabs").innerHTML = DOCS.map(d =>
    `<button type="button" data-id="${d.id}" aria-current="${d.id === id}">${read.has(d.id) ? "✓ " : ""}${d.name}</button>`).join("");
  $("doc-body").innerHTML = id === "law" ? LAW_DOC : sdsHtml(sheet[id]);
  $("doc-next").textContent = DOCS.some(d => !read.has(d.id)) ? "下一份" : step === 0 ? "看完了，去清點"
    : $("judge").open ? "回到題目" : target() ? "回到清點" : "回到結果";
  $("doc-close").hidden = step > 0; // 清點時「回到…」就是關閉
  if (!$("doc").open) $("doc").showModal();
  $("doc-body").scrollTop = 0;
  save();
}

function nextDoc() {
  const unread = DOCS.find(d => !read.has(d.id));
  if (unread) return openDoc(unread.id);
  $("doc").close();
  if (step === 0) { step = 1; resetZoom(); update(); showTask(); }
}

// skipDocs：直接從清點開始。測驗和「再練習一次」不用重翻文件
function start(newMode, skipDocs = newMode === "exam") {
  mode = newMode; step = skipDocs ? 1 : 0; view = "rack"; picked = []; bad = []; hinted = []; hints = 0; answers = {}; savedPart = -1;
  read = new Set(skipDocs ? DOCS.map(d => d.id) : []);
  setLayout(mode === "exam" ? examItems() : practiceItems());
  resetZoom();
  $("result").close();
  hideLabel();
  say("");
  update();
  if (target()) showTask();
}

$("tabs").onclick = e => { const b = e.target.closest("button"); if (b) openDoc(b.dataset.id); };
$("doc-next").onclick = nextDoc;
$("doc-close").onclick = () => $("doc").close();
$("reread").onclick = $("judge-sds").onclick = () => openDoc(target().id);
$("views").onclick = e => { const b = e.target.closest("button"); if (b) { view = b.dataset.view; hideLabel(); update(); } };
$("confirm").onclick = confirmCount;
$("task-ok").onclick = () => $("task").close();
$("hint").onclick = giveHint;
$("judge-law").onclick = $("readlaw").onclick = () => openDoc("law");
$("judge-ok").onclick = submitJudge;
$("restart").onclick = () => start(mode, true);
for (const id of ["judge", "result"]) $(id).addEventListener("cancel", e => e.preventDefault());
// 看資料的視窗，點外面也能關
for (const id of ["doc", "ref", "fullhelp"]) $(id).addEventListener("click", e => { if (e.target.id === id) $(id).close(); });

// ---- 放大看標籤：雙指縮放、單指拖動；電腦用滾輪和滑鼠拖動
const stage = $("stage"), zoom = { s: 1, x: 0, y: 0, max: 1 }, fingers = new Map();
let dragged = false, startAt, startTime;
function setZoom(s, x, y) {
  zoom.s = Math.min(Math.max(s, 1), zoom.max);
  const edge = (1 - 1 / zoom.s) / 2; // 不拖出原本的畫面範圍
  zoom.x = Math.min(Math.max(x, -edge), edge);
  zoom.y = Math.min(Math.max(y, -edge), edge);
  $("unzoom").hidden = zoom.s < 1.01;
}
const resetZoom = () => setZoom(1, 0, 0);
// 螢幕座標 → 畫面比例，中心是 0，y 向上
const at = (x, y) => { const r = stage.getBoundingClientRect(); return [(x - r.left) / r.width - 0.5, 0.5 - (y - r.top) / r.height]; };
// 從 from 移到 to 並縮放 k 倍，手指下的東西跟著手指
function moveZoom(from, to, k) {
  const s = Math.min(Math.max(zoom.s * k, 1), zoom.max);
  setZoom(s, zoom.x + from[0] / zoom.s - to[0] / s, zoom.y + from[1] / zoom.s - to[1] / s);
}
const spread = () => {
  const p = [...fingers.values()], [a, b = a] = p;
  return { mid: at((a.x + b.x) / 2, (a.y + b.y) / 2), gap: Math.hypot(a.x - b.x, a.y - b.y) };
};
// 整個網頁已被瀏覽器放大時（例如在文件裡放大過），把手勢還給瀏覽器才縮得回來
const pageZoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;
window.visualViewport?.addEventListener("resize", () => { stage.style.touchAction = pageZoomed() ? "auto" : ""; });

stage.addEventListener("pointerdown", e => {
  if (e.pointerType === "mouse" && e.button !== 0) return;
  if (e.isPrimary) { fingers.clear(); dragged = false; startAt = [e.clientX, e.clientY]; startTime = e.timeStamp; }
  if (pageZoomed() || fingers.size > 1) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) dragged = true;
});
window.addEventListener("pointermove", e => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  // 手指微微滑動仍算點選
  if (!dragged) {
    if (Math.hypot(e.clientX - startAt[0], e.clientY - startAt[1]) < 8) return;
    dragged = true;
  }
  const before = spread();
  f.x = e.clientX; f.y = e.clientY;
  const after = spread();
  moveZoom(before.mid, after.mid, before.gap > 10 ? after.gap / before.gap : 1);
});
for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, e => {
  // 等 click 事件過了才解除，拖動結束才不會誤點到瓶子
  if (fingers.delete(e.pointerId) && !fingers.size) setTimeout(() => { if (!fingers.size) dragged = false; }, 50);
});
stage.addEventListener("click", e => { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, true);
// 拖動後馬上輕點，瀏覽器有時會當成「停住滑動」而不送 click，所以手指放開時自己點
stage.addEventListener("touchend", e => {
  const b = e.target.closest("button");
  if (!b || b.id === "full" || dragged || e.touches.length || !e.cancelable || pageZoomed() || e.timeStamp - startTime > 500) return;
  e.preventDefault();
  b.click();
}, { passive: false });
stage.addEventListener("dragstart", e => e.preventDefault());
stage.addEventListener("wheel", e => {
  e.preventDefault();
  const p = at(e.clientX, e.clientY);
  moveZoom(p, p, Math.exp(-Math.max(-100, Math.min(100, e.deltaY * (e.deltaMode ? 33 : 1))) / 400));
}, { passive: false });
$("unzoom").onclick = resetZoom;

// ---- 畫面：看文件時拍整面牆，清點時自動拉近；切換置物架和鐵桶區時直接換畫面
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const GREEN = [0.2, 0.85, 0.4], BLUE = [0.25, 0.75, 1], AMBER = [1, 0.72, 0.1], RED = [1, 0.2, 0.12], WHITE = [1, 1, 1];
let shot = SHOTS.room.slice(), shownView = "rack", last = 0, drawn;
// 物件要疊什麼顏色：紅 = 點錯，黃色閃爍 = 提示，白 = 滑鼠移到上面。已點選的，練習是綠色；測驗還不知道對錯，用藍色
function tint(name, now) {
  if (bad.includes(name) || (name === flash.name && now < flash.until)) return RED;
  if (name === "SDS_Holder" ? step === 0 : hinted.includes(name)) return calm.matches || Math.sin(now / 220) > -0.3 ? AMBER : null;
  return picked.includes(name) ? (mode === "exam" ? BLUE : GREEN) : name === hover ? WHITE : null;
}
// 讓取景範圍剛好放進 #free（扣掉按鈕和標籤卡的空位，位置寫在 style.css），回傳整個畫面要拍的範圍
function fitFree([left, bottom, right, top]) {
  const f = $("free"), m = Math.max((right - left) / Math.max(f.offsetWidth, 60), (top - bottom) / Math.max(f.offsetHeight, 60)); // 1 px 是幾公尺
  const x = (left + right) / 2 - (f.offsetLeft + f.offsetWidth / 2) * m, y = (bottom + top) / 2 + (f.offsetTop + f.offsetHeight / 2) * m;
  return [x, y - stage.clientHeight * m, x + stage.clientWidth * m, y];
}
function loop(now) {
  requestAnimationFrame(loop);
  const goal = step === 0 ? SHOTS.room : fitFree(SHOTS[view]);
  if (view !== shownView) { shownView = view; resetZoom(); shot = goal.slice(); }
  const k = calm.matches ? 1 : 1 - Math.exp(-(now - last) / 160);
  last = now;
  shot = shot.map((v, i) => Math.abs(goal[i] - v) < 0.001 ? goal[i] : v + (goal[i] - v) * k);
  // 畫面沒有變化就不重畫，手機比較不會發燙、耗電
  const tints = Object.fromEntries(Object.keys(spots).map(name => [name, tint(name, now)]));
  const key = JSON.stringify([view, shot, zoom.s, zoom.x, zoom.y, stage.clientWidth, stage.clientHeight, devicePixelRatio, tints]);
  if (key === drawn) return;
  drawn = key;
  scene.aim(view, shot, zoom);
  scene.render(name => tints[name]);
  for (const name in spots) {
    if (spots[name].hidden) continue;
    const r = scene.rect(name);
    for (const p in r) spots[name].style[p] = r[p].toFixed(3) + "%";
  }
}

update();
(async () => {
  if (location.protocol === "file:") throw new Error("請點兩下 start.bat 開啟，直接開 index.html 無法載入場景。");
  const response = await fetch("sds.json");
  if (!response.ok) throw new Error("sds.json 讀取失敗");
  const data = await response.json();
  sheet = Object.fromEntries(data.items.map(x => [x.id, x])); note = data.note;
  scene = await loadScene($("c"), CHEMS.map(c => sheet[c.id].label), done => { $("load-bar").value = done; });
  setLayout(practiceItems());
  restore();
  $("load").hidden = true;
  $("spots").hidden = $("corner").hidden = false;
  openMenu();
  requestAnimationFrame(loop);
})().catch(e => { $("load-bar").hidden = true; $("load-text").textContent = "無法啟動：" + e.message; console.error(e); });
