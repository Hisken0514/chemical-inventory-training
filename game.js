"use strict";
// ===== 想改內容改這裡 =====
const LITERS = 4;
// 清點順序；bottles 是場景裡要顯示的瓶子，沒列到的不會出現。
// 可用編號：過氧化氫 01–04、乙醇 05–08（下層），異丙醇 17–24（上層），都是前排由左到右
const CHEMS = [
  { id: "ipa", name: "異丙醇", law: "alcohol", look: "白色瓶", bottles: ["Bottle_18", "Bottle_20", "Bottle_23"] },
  { id: "h2o2", name: "過氧化氫", law: "class6", look: "黃色瓶", bottles: ["Bottle_01", "Bottle_03"] },
  { id: "ethanol", name: "乙醇", law: "alcohol", look: "藍色瓶", bottles: ["Bottle_06", "Bottle_08"] },
];
// 法定管制量：公共危險物品及可燃性高壓氣體製造儲存處理場所設置標準暨安全管理辦法（113.07.16 修正）附表一
const LAW = {
  alcohol: { group: 4, name: "第四類 酒精類", limit: 400, unit: "L" },
  class6: { group: 6, name: "第六類 氧化性液體", limit: 300, unit: "kg" },
};
// 取景範圍 [左, 下, 右, 上]，單位公尺
const SHOTS = { room: [-0.1, 0, 2.7, 2.2], rack: [0.1, 0, 1.75, 1.08], before: [0, 0, 1.85, 2.35], after: [-2.65, 0, 2.75, 2.1] };
// 存放缺失（氧化性液體和酒精類同架時才會出現）
const FINDINGS = [
  {
    title: "過氧化氫和易燃液體放在同一座架子",
    why: "過氧化氫分解會放出氧氣，助長燃燒。同架的乙醇、異丙醇一旦起火，火勢會更難控制。",
    basis: "三份安全資料表的「儲存」都要求分開存放。儲存場所另受法規第 46-2 條第 2 款限制。",
    fix: "把過氧化氫移到專用架，和易燃液體隔開。",
  },
  {
    title: "紙箱和過氧化氫放在同一座架子",
    why: "紙箱是可燃物，起火時過氧化氫會讓它燒得更快。",
    basis: "過氧化氫安全資料表的「儲存」：遠離可燃物。儲存場所另受法規第 46-2 條第 1 款限制。",
    fix: "把紙箱移到一般物料區，架上只放同類化學品。",
  },
];
// 畫面上的標籤：文字和指向的位置（公尺）
const TAGS = {
  before: [["1", 0.31, 0.46, 2.1], ["1", 0.65, 0.46, 2.1], ["2", 0.92, 1.5, 2.0]],
  after: [["1　過氧化氫專用架", -2.12, 1.88, 2.1], ["2　只放易燃液體", 0.92, 1.88, 2.1]],
};
// ==========================

const $ = id => document.getElementById(id);
const bottles = CHEMS.flatMap(c => c.bottles.map(name => ({ name, chem: c })));
let sheet, note, scene;
let review = null; // 結束後的檢討畫面：null、"before"、"after"

// step：0 = 看文件，1..N = 清點第 N 種，N+1 = 完成
let step = 0, picked = [], read = new Set(), hinted = [], openId, messageTimer;
const target = () => CHEMS[step - 1];
const locked = b => CHEMS.indexOf(b.chem) + 1 < step;

// ---- 點選區：透明按鈕蓋在 3D 物件上，滑鼠、觸控、鍵盤都能用
const spots = {};
function addSpot(name, onclick) {
  const el = document.createElement("button");
  el.type = "button"; el.className = "spot";
  el.innerHTML = '<span class="num"></span><span class="arrow"></span>';
  el.onclick = onclick;
  $("spots").append(el);
  spots[name] = el;
}
addSpot("SDS_Holder", () => openDoc(DOCS.find(d => !read.has(d.id))?.id ?? openId));
spots.SDS_Holder.setAttribute("aria-label", "SDS 安全資料表架");
for (const b of bottles) addSpot(b.name, () => pick(b));

function say(text) {
  clearTimeout(messageTimer);
  $("message").textContent = text;
  if (text) messageTimer = setTimeout(() => ($("message").textContent = ""), 4000);
}

function update() {
  $("steps").innerHTML = ["看文件", ...CHEMS.map(c => "清點" + c.name)].map((n, i) =>
    `<li class="${i < step ? "done" : i === step ? "now" : ""}"${i === step ? ' aria-current="step"' : ""}>${i < step ? "✓ " : ""}${n}</li>`).join("");
  const t = target();
  $("goal-title").textContent = review ? (review === "before" ? "改善前：紅色是有缺失的地方" : "改善後：分開存放") : step === 0 ? "點選牆上的 SDS 安全資料表架" : t ? `點選架上所有的${t.name}（${t.look}）` : "清點完成";
  $("goal-text").textContent = step === 0 ? `先看完 ${CHEMS.length} 份安全資料表和法規，再到旁邊的置物架清點。`
    : t ? "每一瓶點一下，點錯再點一次取消。全部點完後按「數好了」。" : "";
  $("tools").hidden = !t;
  $("tally").textContent = `已點 ${picked.length} 瓶`;
  spots.SDS_Holder.querySelector(".arrow").textContent = step === 0 ? "▼" : "";
  for (const b of bottles) {
    const el = spots[b.name], n = picked.indexOf(b.name) + 1;
    el.querySelector(".num").textContent = locked(b) ? "✓" : n || "";
    el.querySelector(".arrow").textContent = hinted.includes(b.name) ? "▼" : "";
    el.setAttribute("aria-label", `${b.chem.name} ${LITERS} L${locked(b) ? "，已清點完成" : n ? "，已點選" : ""}`);
  }
}

function pick(b) {
  const t = target();
  if (step === 0) return say("先看完牆上的 SDS 文件，再來清點。");
  if (!t || locked(b)) return;
  if (b.chem !== t) return say(`這瓶是${b.chem.name}，現在要清點的是${t.name}。`);
  picked = picked.includes(b.name) ? picked.filter(x => x !== b.name) : [...picked, b.name];
  hinted = hinted.filter(x => x !== b.name);
  say("");
  update();
}

function confirmCount() {
  const t = target();
  if (picked.length < t.bottles.length) return say(`${t.name}還沒點完，架子上再看一次。`);
  say(`${t.name}共 ${picked.length} 瓶，正確。`);
  picked = []; hinted = [];
  step++;
  update();
  if (!target()) showResult();
}

// 附表一附註二：各類「數量 ÷ 管制量」加總，達 1 即為達管制量
function judge() {
  const rows = Object.entries(LAW).map(([key, law]) => {
    const amount = CHEMS.filter(c => c.law === key).reduce((sum, c) =>
      sum + c.bottles.length * LITERS * (law.unit === "kg" ? parseFloat(sheet[c.id].props["比重"]) : 1), 0);
    return { ...law, amount, ratio: amount / law.limit };
  }).filter(r => r.amount > 0);
  const total = rows.reduce((sum, r) => sum + r.ratio, 0);
  return { rows, total, ok: total < 1, mixed: new Set(rows.map(r => r.group)).size > 1 };
}

function showResult() {
  const row = (name, n) => `<tr><td>${name}</td><td>${n} 瓶</td><td>${n * LITERS} L</td></tr>`;
  $("rows").innerHTML = CHEMS.map(c => row(c.name, c.bottles.length)).join("");
  $("total").innerHTML = row("合計", bottles.length);

  const j = judge(), num = (n, d) => n.toFixed(d);
  $("verdict").className = j.ok ? "ok" : "bad";
  $("verdict-title").textContent = j.ok ? "儲存量符合法規標準" : "儲存量超出一般存放標準";
  $("verdict-text").textContent = j.ok
    ? `合計為管制量的 ${num(j.total, 2)} 倍，未達 1 倍，不必另設公共危險物品儲存場所。`
    : `合計為管制量的 ${num(j.total, 2)} 倍，已達管制量，必須存放在依法設置的儲存場所。`;
  $("law-rows").innerHTML = j.rows.map(r =>
    `<tr><td>${r.name}</td><td>${+num(r.amount, 1)} ${r.unit}</td><td>${r.limit} ${r.unit}</td><td>${num(r.ratio, 2)}</td></tr>`).join("");
  $("law-total").innerHTML = `<tr><td colspan="3">合計倍數</td><td>${num(j.total, 2)}</td></tr>`;
  $("mixed").hidden = $("toreview").hidden = !j.mixed;
  $("restart").classList.toggle("primary", !j.mixed);
  say("");
  $("result").showModal();
  $("result").scrollTop = 0;
}

// 文件架上的文件：三份安全資料表＋法規
const DOCS = [...CHEMS.map(c => ({ id: c.id, name: c.name })), { id: "law", name: "法規" }];
function sdsHtml(s) {
  const list = a => `<ul>${a.map(x => `<li>${x}</li>`).join("")}</ul>`;
  return `
    <img src="scene/textures/${s.label}" alt="${s.name}的容器標籤">
    <div><h2 id="doc-name">${s.name}</h2><p class="sub">${s.en}，${s.un}</p>
      <h3>危害</h3>${list(s.hazards)}
      <h3>個人防護</h3><p>${s.ppe}</p>
      <h3>儲存</h3><p>${s.storage}</p>
      <h3>洩漏處理</h3><p>${s.spill}</p></div>
    <p class="note">${note}</p>`;
}

function openDoc(id) {
  openId = id;
  read.add(id);
  $("tabs").innerHTML = DOCS.map(d =>
    `<button type="button" data-id="${d.id}" aria-current="${d.id === id}">${read.has(d.id) ? "✓ " : ""}${d.name}</button>`).join("");
  $("doc-body").innerHTML = id === "law" ? LAW_DOC : sdsHtml(sheet[id]);
  $("doc-next").textContent = DOCS.some(d => !read.has(d.id)) ? "下一份" : step === 0 ? "看完了，去清點" : target() ? "回到清點" : review ? "回到缺失與改善" : "回到結果";
  if (!$("doc").open) $("doc").showModal();
  $("doc-body").scrollTop = 0;
}

function nextDoc() {
  const unread = DOCS.find(d => !read.has(d.id));
  if (unread) return openDoc(unread.id);
  $("doc").close();
  if (step === 0) { step = 1; update(); }
}

// ---- 缺失與改善：左邊看場景，右邊看說明
$("findings").innerHTML = FINDINGS.map(f => `<li><h3>${f.title}</h3><p>${f.why}</p>
  <p class="basis">依據：${f.basis}</p><p class="fix"><b>改善：</b>${f.fix}</p></li>`).join("");
$("missing").innerHTML = FINDINGS.map(f => `<li>${f.title}</li>`).join("");

function showReview(which) {
  if (scene && (review === "after") !== (which === "after")) scene.setImproved(which === "after");
  review = which;
  say("");
  $("review").hidden = !which;
  $("spots").hidden = !!which;
  $("before").setAttribute("aria-pressed", which === "before");
  $("after").setAttribute("aria-pressed", which === "after");
  $("tags").innerHTML = (TAGS[which] || []).map(([text]) => `<span class="tag ${which}">${text}</span>`).join("");
  update();
}
$("before").onclick = () => showReview("before");
$("after").onclick = () => showReview("after");
$("toreview").onclick = () => { $("result").close(); showReview("before"); $("before").focus(); };
$("again").onclick = start;
$("lawagain").onclick = () => openDoc("law");

function start() {
  showReview(null);
  step = 0; picked = []; hinted = []; read = new Set();
  $("result").close();
  say("");
  update();
}

$("tabs").onclick = e => { const b = e.target.closest("button"); if (b) openDoc(b.dataset.id); };
$("doc-next").onclick = nextDoc;
$("doc-close").onclick = () => $("doc").close();
$("reread").onclick = () => openDoc(openId);
$("confirm").onclick = confirmCount;
$("hint").onclick = () => {
  hinted = target().bottles.filter(n => !picked.includes(n));
  update();
  say(hinted.length ? `箭頭指的就是還沒點的${target().name}。` : "都點到了，按「數好了」。");
};
$("readlaw").onclick = () => openDoc("law");
$("restart").onclick = start;
$("result").addEventListener("cancel", e => e.preventDefault());

// ---- 畫面：看文件時拍整面牆，清點時自動拉近到置物架
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let shot = SHOTS.room.slice(), last = 0;
function loop(now) {
  const goal = review ? SHOTS[review] : step === 0 ? SHOTS.room : SHOTS.rack;
  const k = calm.matches ? 1 : 1 - Math.exp(-(now - last) / 160);
  last = now;
  shot = shot.map((v, i) => Math.abs(goal[i] - v) < 0.001 ? goal[i] : v + (goal[i] - v) * k);
  scene.aim(shot);
  const pulse = calm.matches ? 0.8 : 0.55 + 0.45 * Math.sin(now / 220);
  if (review) {
    const h2o2 = CHEMS.find(c => c.id === "h2o2").bottles;
    const marked = name => h2o2.includes(name) || name.endsWith("_Carton");
    scene.render(name => marked(name) ? (review === "before" ? 2 : 1) : 0, review === "before" ? [1, 0.15, 0.1] : [0.25, 0.9, 0.45]);
    [...$("tags").children].forEach((el, i) => {
      const [x, y] = scene.project(...TAGS[review][i].slice(1));
      const half = el.offsetWidth / 2 + 6, w = $("stage").clientWidth;
      el.style.left = Math.min(Math.max(x / 100 * w, half), w - half) + "px"; el.style.top = y + "%";
    });
    return void requestAnimationFrame(loop);
  }
  scene.render(name => (name === "SDS_Holder" ? step === 0 : hinted.includes(name)) ? pulse : 0, [1, 0.72, 0.1]);
  for (const name in spots) {
    const r = scene.rect(name);
    for (const p in r) spots[name].style[p] = r[p].toFixed(3) + "%";
  }
  requestAnimationFrame(loop);
}

update();
(async () => {
  if (location.protocol === "file:") throw new Error("請點兩下 start.bat 開啟，直接開 index.html 無法載入場景。");
  const [data, s] = await Promise.all([
    fetch("sds.json").then(r => { if (!r.ok) throw new Error("sds.json 讀取失敗"); return r.json(); }),
    loadScene($("c"), bottles.map(b => b.name), CHEMS.find(c => c.id === "h2o2").bottles)]);
  sheet = Object.fromEntries(data.items.map(x => [x.id, x])); note = data.note; scene = s;
  $("load").hidden = true;
  $("spots").hidden = false;
  requestAnimationFrame(loop);
})().catch(e => { $("load").textContent = "無法啟動：" + e.message; console.error(e); });
