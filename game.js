"use strict";
// ===== 想改內容改這裡 =====
const BOTTLE = 4, DRUM = 200; // 每瓶、每桶的公升數
// 法定管制量：公共危險物品及可燃性高壓氣體製造儲存處理場所設置標準暨安全管理辦法（113.07.16 修正）附表一
const LAW = {
  alcohol: { group: 4, name: "酒精類", limit: 400, unit: "L" },
  petro1w: { group: 4, name: "第一石油類（水溶性）", limit: 400, unit: "L" },
  oxidizer: { group: 6, name: "過氧化氫", limit: 300, unit: "kg" },
};
// 清點順序。bottles 是置物架上要顯示的瓶子，可用編號：過氧化氫 01–04、乙醇 05–08（下層），異丙醇 17–24（上層），前排由左到右
const CHEMS = [
  {
    id: "ipa", name: "異丙醇", look: "白色", law: "alcohol", drumColor: [0.86, 0.87, 0.85], bottles: ["Bottle_18", "Bottle_20", "Bottle_23"],
    why: "閃火點 12 °C，是易燃液體；它是碳原子數 3 的醇，管制量看「酒精類」。",
  },
  {
    id: "h2o2", name: "過氧化氫", look: "黃色", law: "oxidizer", bottles: ["Bottle_01", "Bottle_03"],
    why: "它本身不燃，但會放出氧氣助長燃燒，是氧化性液體。",
  },
  {
    id: "ethanol", name: "乙醇", look: "藍色", law: "alcohol", drumColor: [0.08, 0.26, 0.64], bottles: ["Bottle_06", "Bottle_08"],
    why: "閃火點約 13 °C，是易燃液體；濃度 95% 的酒精，管制量看「酒精類」。",
  },
  {
    id: "acetone", name: "丙酮", look: "紅色", law: "petro1w", drumColor: [0.72, 0.07, 0.06], bottles: [],
    clue: "丙酮能和水互溶。",
    why: "閃火點 −20 °C，是易燃液體；不屬於醇類，又能和水互溶，管制量看「第一石油類」的水溶性液體。",
  },
];
// 鐵桶區由左到右
const DRUMS = ["acetone", "ipa", "acetone", "ethanol", "ipa", "acetone"];
// 取景範圍 [左, 下, 右, 上]，單位公尺
const SHOTS = { room: [-0.1, 0, 2.7, 2.2], rack: [0.1, 0, 1.75, 1.08], drums: [-2.1, 0, 2.1, 1.45] };
// ==========================

const $ = id => document.getElementById(id);
const GROUPS = ["一", "二", "三", "四", "五", "六"];
// 查表用：類別名稱出自第 3 條，危害碼是 SDS 上常見的對應
const GROUP_TABLE = [
  ["氧化性固體", "固體，H271、H272"],
  ["易燃固體", "固體，H228"],
  ["發火性液體、發火性固體及禁水性物質", "H250、H260、H261"],
  ["易燃液體及可燃液體", "液體，H224、H225、H226，有閃火點"],
  ["自反應物質及有機過氧化物", "H240、H241、H242"],
  ["氧化性液體", "液體，H271、H272"],
];
const LIMIT_TABLE = [
  ["第四類", "第一石油類（閃火點未達 21 °C），非水溶性", "200 L"],
  ["第四類", "第一石油類（閃火點未達 21 °C），水溶性", "400 L"],
  ["第四類", "酒精類（碳原子數 1 到 3 的醇）", "400 L"],
  ["第六類", "過氧化氫", "300 kg"],
];
const items = [
  ...CHEMS.flatMap(c => c.bottles.map(name => ({ name, chem: c, view: "rack", liters: BOTTLE }))),
  ...DRUMS.map((id, i) => ({ name: "Drum_" + (i + 1), chem: CHEMS.find(c => c.id === id), view: "drums", liters: DRUM })),
];
const itemsOf = c => items.filter(x => x.chem === c);
let sheet, note, scene;

// step：0 = 看文件，1..N = 清點並判斷第 N 種，N+1 = 完成
let step = 0, view = "rack", picked = [], read = new Set(), hinted = [], answers = {}, openId, messageTimer;
const target = () => CHEMS[step - 1];
const locked = x => CHEMS.indexOf(x.chem) + 1 < step;

// 數量、管制量和正確答案
function facts(c) {
  const law = LAW[c.law], list = itemsOf(c), liters = list.reduce((sum, x) => sum + x.liters, 0);
  const density = parseFloat(sheet[c.id].props["比重"]);
  const amount = law.unit === "kg" ? liters * density : liters;
  const bottles = list.filter(x => x.liters === BOTTLE).length, drums = list.length - bottles;
  const sum = [bottles && `${BOTTLE} × ${bottles}`, drums && `${DRUM} × ${drums}`].filter(Boolean).join(" + ");
  const formula = law.unit === "kg" ? `${bottles && drums ? `(${sum})` : sum} × ${density}` : sum;
  return { law, density, amount, bottles, drums, formula, ratio: amount / law.limit, over: amount > law.limit, text: `${+amount.toFixed(2)} ${law.unit}` };
}

// ---- 點選區：透明按鈕蓋在 3D 物件上，滑鼠、觸控、鍵盤都能用
const spots = {};
function addSpot(name, inView, onclick) {
  const el = document.createElement("button");
  el.type = "button"; el.className = "spot"; el.dataset.view = inView;
  el.innerHTML = '<span class="num"></span><span class="arrow"></span>';
  el.onclick = onclick;
  $("spots").append(el);
  spots[name] = el;
}
addSpot("SDS_Holder", "rack", () => openDoc(DOCS.find(d => !read.has(d.id))?.id ?? openId));
spots.SDS_Holder.setAttribute("aria-label", "SDS 安全資料表架");
for (const x of items) addSpot(x.name, x.view, () => pick(x));

function say(text) {
  clearTimeout(messageTimer);
  $("message").textContent = text;
  if (text) messageTimer = setTimeout(() => ($("message").textContent = ""), 4000);
}

function update() {
  $("steps").innerHTML = ["看文件", ...CHEMS.map(c => c.name)].map((n, i) =>
    `<li class="${i < step ? "done" : i === step ? "now" : ""}"${i === step ? ' aria-current="step"' : ""}>${i < step ? "✓ " : ""}${n}</li>`).join("");
  const t = target();
  $("goal-title").textContent = step === 0 ? "點選牆上的 SDS 安全資料表架" : t ? `點選所有的${t.name}（${t.look}）` : "訓練完成";
  $("goal-text").textContent = step === 0 ? `先看完 ${CHEMS.length} 份安全資料表和法規，再開始清點。`
    : t ? "置物架和鐵桶區都要找，點錯再點一次取消。雙指或滾輪可放大看標籤。" : "";
  $("tools").hidden = $("views").hidden = !t;
  $("tally").textContent = `已點 ${picked.length} 個`;
  for (const b of $("views").children) b.setAttribute("aria-pressed", b.dataset.view === view);
  for (const el of Object.values(spots)) el.hidden = el.dataset.view !== view;
  spots.SDS_Holder.querySelector(".arrow").textContent = step === 0 ? "▼" : "";
  for (const x of items) {
    const el = spots[x.name], n = picked.indexOf(x.name) + 1;
    el.querySelector(".num").textContent = locked(x) ? "✓" : n || "";
    el.querySelector(".arrow").textContent = hinted.includes(x.name) ? "▼" : "";
    el.setAttribute("aria-label", `${x.chem.name} ${x.liters} L${locked(x) ? "，已清點完成" : n ? "，已點選" : ""}`);
  }
}

function pick(x) {
  const t = target();
  if (step === 0) return say("先看完牆上的 SDS 文件，再來清點。");
  if (!t || locked(x)) return;
  if (x.chem !== t) return say(`這是${x.chem.name}，現在要清點的是${t.name}。`);
  picked = picked.includes(x.name) ? picked.filter(n => n !== x.name) : [...picked, x.name];
  hinted = hinted.filter(n => n !== x.name);
  say("");
  update();
}

function confirmCount() {
  const t = target();
  if (picked.length < itemsOf(t).length) return say(`${t.name}還沒點完，置物架和鐵桶區都再看一次。`);
  say("");
  openJudge(t);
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

// ---- 判斷題三步：第幾類 → 算現有量 → 有沒有超過管制量
const PARTS = ["group", "amount", "over"];
let part, choice, judged, tries;
const choices = (list, cls = "") => `<div class="choices ${cls}" role="group">${list.map((s, i) => `<button type="button" data-choice="${i}" aria-pressed="false">${s}</button>`).join("")}</div>`;
const lookup = (title, head, rows) => `<details class="lookup"><summary>${title}</summary><table><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></details>`;

function openJudge(c) {
  answers[c.id] = {};
  $("judge-title").textContent = `判斷：${c.name}`;
  $("judge").showModal();
  showPart(0);
}

function showPart(n) {
  const c = target(), f = facts(c), num = (n, word) => `<button type="button" class="num-chip" data-num="${n}" aria-label="輸入 ${n}">${n}</button> ${word}`;
  part = PARTS[n]; choice = undefined; judged = false; tries = 0; expr = ""; fresh = false;
  $("judge-part").textContent = `第 ${n + 1} 步，共 3 步`;
  $("judge-body").innerHTML = part === "group" ? `<h3>它屬於公共危險物品的第幾類？</h3>
      <p class="sub">先看 SDS 的危害碼和外觀，再查分類表。</p>
      ${lookup("查分類表", ["類別", "名稱", "SDS 線索"], GROUP_TABLE.map((r, i) => ["第" + GROUPS[i] + "類", ...r]))}
      ${choices(GROUPS.map(g => `第${g}類`), "three")}`
    : part === "amount" ? `<h3>現有量一共是多少${f.law.unit === "kg" ? "公斤" : "公升"}？</h3>
      <div class="calc-wrap"><div class="given"><p class="sub">數字可以直接點，會帶進計算機。</p>
        ${f.bottles ? `<p>瓶裝：每瓶 ${num(BOTTLE, "L")}，${num(f.bottles, "瓶")}</p>` : ""}
        ${f.drums ? `<p>鐵桶：每桶 ${num(DRUM, "L")}，${num(f.drums, "桶")}</p>` : ""}
        ${f.law.unit === "kg" ? `<p>比重：${num(f.density, "")}</p><p class="sub">第六類用公斤算，公斤 = 公升 × 比重。</p>` : ""}</div>
      <div class="calc"><output id="calc-screen"><small id="calc-past"></small><span id="calc-now">0</span></output>
        ${[..."789÷456×123−0.=+"].map(k => `<button type="button" data-key="${k}"${/\d|\./.test(k) ? "" : ' class="op"'}>${k}</button>`).join("")}
        <button type="button" data-key="C" class="half">清除</button><button type="button" data-key="⌫" class="half">退格</button></div></div>`
    : `<h3>有沒有超過這一種的管制量？</h3>
      <p>${c.name}現有 <b class="amount">${f.text}</b>${c.clue ? `。${c.clue}` : ""}</p>
      ${lookup("查管制量表", ["類別", "名稱", "管制量"], LIMIT_TABLE)}
      ${choices(["沒有超過", "超過"])}`;
  $("feedback").hidden = true;
  $("judge-note").textContent = "";
  $("judge-ok").textContent = "送出答案";
  $("judge-scroll").scrollTop = 0;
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
  $("feedback").innerHTML = `<p><b class="${ok ? "good" : "miss"}">${ok ? "答對" : "答錯"}</b>　${text}</p>`;
  $("feedback").hidden = false;
  $("feedback").scrollIntoView({ block: "nearest" });
}

function submitJudge() {
  const c = target(), f = facts(c), a = answers[c.id], n = PARTS.indexOf(part);
  if (judged) {
    if (n < 2) return showPart(n + 1);
    $("judge").close();
    picked = []; hinted = []; step++; resetZoom();
    // 下一種沒有瓶裝就直接切到鐵桶區
    if (target()) view = itemsOf(target())[0].view;
    update();
    if (!target()) showResult();
    return;
  }
  if (part === "amount") {
    const v = calc(expr);
    if (!Number.isFinite(v)) { $("judge-note").textContent = "先用計算機算出答案。"; return; }
    const ok = Math.abs(v - f.amount) < 0.1;
    a.amount ??= ok; // 只有第一次作答計分，答錯可以重算
    if (!ok) {
      const liters = f.bottles * BOTTLE + f.drums * DRUM;
      return feedback(false, ++tries > 1 ? `算式是 ${f.formula}，再按一次看看。`
        : f.law.unit === "kg" && Math.abs(v - liters) < 0.1 ? `${liters} 是公升，還要乘上比重才是公斤。`
          : f.bottles && f.drums ? "瓶裝和鐵桶要分開乘，再加起來。" : "用每個的容量乘上數量，再算一次。");
    }
    feedback(true, `${f.formula} = ${f.text}`);
  } else {
    if (choice === undefined) { $("judge-note").textContent = "先選一個答案。"; return; }
    const right = part === "group" ? f.law.group - 1 : +f.over;
    a[part] = choice === right;
    for (const b of $("judge-body").querySelectorAll("[data-choice]")) {
      b.classList.toggle("right", +b.dataset.choice === right);
      b.classList.toggle("wrong", +b.dataset.choice === choice && choice !== right);
    }
    feedback(a[part], part === "group" ? `${c.name}是第${GROUPS[right]}類。${c.why}`
      : `現有 ${f.text}，管制量 ${f.law.limit} ${f.law.unit}，${f.over ? "超過" : "沒有超過"}。`);
  }
  judged = true;
  $("judge-ok").textContent = n < 2 ? "下一步" : CHEMS[step] ? "下一種" : "看結果";
}

function showResult() {
  const all = CHEMS.map(c => ({ c, f: facts(c), a: answers[c.id] }));
  const score = all.reduce((n, { a }) => n + a.group + a.amount + a.over, 0), total = all.reduce((sum, { f }) => sum + f.ratio, 0);
  const cell = (ok, text) => `<td class="${ok ? "good" : "miss"}">${ok ? "✓" : "✗"} ${text}</td>`;
  $("score").textContent = `答對 ${score} / ${CHEMS.length * 3} 題`;
  $("rows").innerHTML = all.map(({ c, f, a }) => `<tr><td>${c.name}</td>${cell(a.group, "第" + GROUPS[f.law.group - 1] + "類")}
    ${cell(a.amount, f.text)}<td>${f.law.limit} ${f.law.unit}</td>${cell(a.over, f.over ? "超過" : "沒超過")}</tr>`).join("");
  $("total").textContent = `法規規定，存放兩種以上時要把各自的「數量 ÷ 管制量」加總。這裡加總是 ${total.toFixed(2)} 倍，${total > 1 ? "大於 1，整體已達管制量以上" : "沒有大於 1，整體未達管制量"}。`;
  $("result").showModal();
  $("result-scroll").scrollTop = 0;
}

// ---- 文件架上的文件：安全資料表＋法規
const DOCS = [...CHEMS.map(c => ({ id: c.id, name: c.name })), { id: "law", name: "法規" }];
function sdsHtml(s) {
  const list = a => `<ul>${a.map(x => `<li>${x}</li>`).join("")}</ul>`;
  return `
    <img src="scene/textures/${s.label}" alt="${s.name}的容器標籤">
    <div><h2 id="doc-name">${s.name}</h2><p class="sub">${s.en}，${s.un}</p>
      <h3>危害</h3>${list(s.hazards)}
      <h3>物理化學性質</h3>${list(Object.entries(s.props).map(([k, v]) => `${k}：${v}`))}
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
  if (!$("doc").open) $("doc").showModal();
  $("doc-body").scrollTop = 0;
}

function nextDoc() {
  const unread = DOCS.find(d => !read.has(d.id));
  if (unread) return openDoc(unread.id);
  $("doc").close();
  if (step === 0) { step = 1; resetZoom(); update(); }
}

function start() {
  resetZoom();
  step = 0; view = "rack"; picked = []; hinted = []; answers = {}; read = new Set();
  $("result").close();
  say("");
  update();
}

$("tabs").onclick = e => { const b = e.target.closest("button"); if (b) openDoc(b.dataset.id); };
$("doc-next").onclick = nextDoc;
$("doc-close").onclick = () => $("doc").close();
$("reread").onclick = () => openDoc(openId);
$("views").onclick = e => { const b = e.target.closest("button"); if (b) { view = b.dataset.view; update(); } };
$("confirm").onclick = confirmCount;
$("hint").onclick = () => {
  const left = itemsOf(target()).filter(x => !picked.includes(x.name));
  hinted = left.map(x => x.name);
  resetZoom(); // 箭頭才不會落在畫面外
  // 這個畫面已經點完，就切到還有漏的那一邊
  if (left.length && !left.some(x => x.view === view)) view = left[0].view;
  update();
  say(left.length ? `箭頭指的就是還沒點的${target().name}。` : "都點到了，按「數好了」。");
};
$("judge-sds").onclick = () => openDoc(target().id);
$("judge-law").onclick = $("readlaw").onclick = () => openDoc("law");
$("judge-ok").onclick = submitJudge;
$("restart").onclick = start;
for (const id of ["judge", "result"]) $(id).addEventListener("cancel", e => e.preventDefault());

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
  if (turning || pageZoomed() || fingers.size > 1) return;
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
  if (turning) return;
  const p = at(e.clientX, e.clientY);
  moveZoom(p, p, Math.exp(-Math.max(-100, Math.min(100, e.deltaY * (e.deltaMode ? 33 : 1))) / 400));
}, { passive: false });
$("unzoom").onclick = resetZoom;

// ---- 畫面：看文件時拍整面牆，清點時自動拉近；切換置物架和鐵桶區時像轉身一樣慢慢過去
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const TURN_MS = 1800; // 轉身要幾毫秒
let shot = SHOTS.room.slice(), shownView = "rack", last = 0, shown, turning;
function loop(now) {
  const goal = step === 0 ? SHOTS.room : SHOTS[view];
  if (view !== shownView) {
    // 轉到一半又切回來，就從現在的角度轉回去
    if (turning) turning = { from: turning.to, to: turning.from, start: now - TURN_MS + Math.min(now - turning.start, TURN_MS) };
    else turning = { from: [shownView, shot, shown], to: [view, goal.slice(), { s: 1, x: 0, y: 0 }], start: now };
    shownView = view;
    resetZoom(); fingers.clear();
  }
  const t = turning && !calm.matches ? (now - turning.start) / TURN_MS : 1;
  if (turning && t >= 1) { turning = null; shot = goal.slice(); }
  $("spots").classList.toggle("turning", !!turning);
  const k = calm.matches ? 1 : 1 - Math.exp(-(now - last) / 160);
  last = now;
  shot = shot.map((v, i) => Math.abs(goal[i] - v) < 0.001 ? goal[i] : v + (goal[i] - v) * k);
  if (turning) scene.turn(turning.from, turning.to, t * t * (3 - 2 * t));
  else { scene.aim(view, shot, zoom); shown = { ...zoom }; }
  const glow = calm.matches || Math.sin(now / 220) > -0.3 ? 1 : 0;
  scene.render(name => (name === "SDS_Holder" ? step === 0 : hinted.includes(name)) ? glow : 0, [1, 0.72, 0.1]);
  for (const name in spots) {
    if (spots[name].hidden || turning) continue;
    const r = scene.rect(name);
    for (const p in r) spots[name].style[p] = r[p].toFixed(3) + "%";
  }
  requestAnimationFrame(loop);
}

update();
(async () => {
  if (location.protocol === "file:") throw new Error("請點兩下 start.bat 開啟，直接開 index.html 無法載入場景。");
  const response = await fetch("sds.json");
  if (!response.ok) throw new Error("sds.json 讀取失敗");
  const data = await response.json();
  sheet = Object.fromEntries(data.items.map(x => [x.id, x])); note = data.note;
  scene = await loadScene($("c"), items.filter(x => x.view === "rack").map(x => x.name),
    items.filter(x => x.view === "drums").map(x => ({ name: x.name, label: sheet[x.chem.id].label, color: x.chem.drumColor })));
  $("load").hidden = true;
  $("spots").hidden = false;
  requestAnimationFrame(loop);
})().catch(e => { $("load").textContent = "無法啟動：" + e.message; console.error(e); });
