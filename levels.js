"use strict";
// 第 2–4 關。依據：工廠管理輔導法、工廠危險物品申報辦法、工廠危險物品投保公共意外責任保險辦法（皆為現行條文）
// ===== 想改題目改這裡 =====
// 第 2 關：每一題的品名、數量、管制量。單項達管制量就要申報；都沒達到時，加總大於 1 也要申報
const CASES = [
  { items: [["乙醇", 400, "L", 400]] },
  { items: [["丙酮", 200, "L", 400], ["異丙醇", 240, "L", 400]] },
  { items: [["乙醇", 120, "L", 400], ["過氧化氫", 90, "kg", 300]] },
];
// 第 3 關：練習用保單。ok = 是否符合規定，rule = 說明
const POLICY = [
  ["保險種類", "公共意外責任保險", true, "法規要求的就是這一種。"],
  ["每一個人身體傷亡", "300 萬元", false, "最低要 600 萬元，這是修法前的舊金額。"],
  ["每一意外事故傷亡", "3,000 萬元", true, "最低 3,000 萬元，剛好符合。"],
  ["每一意外事故財物損失", "600 萬元", true, "最低 600 萬元，剛好符合。"],
  ["保險期間總保險金額", "3,600 萬元", false, "最低要 7,200 萬元，這是修法前的舊金額。"],
  ["自負額", "損失金額的 20%", false, "最高不能超過損失金額的 10%。"],
  ["保單影本送備查", "1/5 投保，3/20 送出", false, "投保後次日起一個月內就要送主管機關備查。"],
];
// 第 4 關：state 為 missing（圖上缺少）、there（圖上已有）、no（法規沒要求）
const MAP_ITEMS = [
  ["north", "方位", "missing"], ["road", "周邊道路", "there"], ["scale", "比例尺", "missing"], ["staff", "員工名單", "no"],
  ["route", "逃生路線", "missing"], ["legend", "圖例", "there"], ["goods", "危險物品位置", "missing"], ["price", "化學品價格", "no"],
];
// ==========================

const LEVELS = [
  { name: "現場清點", text: "看文件、清點、判斷第幾類和有沒有超過管制量" },
  { name: "要不要申報", text: "算綜合管制指數，判斷達到申報條件了沒" },
  { name: "檢查保險", text: "從保單裡找出不符合規定的地方" },
  { name: "圖面找缺失", text: "找出配置圖缺少什麼，補上去" },
];
let doneLevels = [];
try { doneLevels = JSON.parse(localStorage.getItem("doneLevels")) || []; } catch { /* 無痕模式存不了，不影響遊戲 */ }
function finishLevel(n) {
  if (!doneLevels.includes(n)) doneLevels.push(n);
  try { localStorage.setItem("doneLevels", JSON.stringify(doneLevels)); } catch { /* 同上 */ }
}

function openMenu() {
  $("menu-list").innerHTML = LEVELS.map((l, i) => `<li><button type="button" data-level="${i + 1}"><b>第 ${i + 1} 關　${l.name}${doneLevels.includes(i + 1) ? ' <span class="good">✓ 已完成</span>' : ""}</b><span>${l.text}</span></button></li>`).join("");
  $("lv").close(); $("result").close();
  if (!$("menu").open) $("menu").showModal();
}
function openLevel(n) {
  $("menu").close(); $("result").close();
  if (n === 1) return start();
  level = n; stepNo = 0; score = 0;
  steps = [null, null, declareSteps, insuranceSteps, mapSteps][n]();
  if (!$("lv").open) $("lv").showModal();
  showStep();
}

// ---- 一關由幾個步驟組成。步驟：html 題目、points 幾分、check() 回傳 null（還沒答完）或 { got, html, again }
let level, steps, stepNo, score, answered, lvChoice, missed;
const lvNote = text => ($("lv-note").textContent = text);
function lvFeedback(html) {
  $("lv-feedback").innerHTML = html;
  $("lv-feedback").hidden = false;
  $("lv-feedback").scrollIntoView({ block: "nearest" });
}
const verdict = (ok, text) => `<p><b class="${ok ? "good" : "miss"}">${ok ? "答對" : "答錯"}</b>　${text}</p>`;

function showStep() {
  const s = steps[stepNo];
  answered = false; lvChoice = undefined; missed = false;
  $("lv-title").textContent = `第 ${level} 關　${LEVELS[level - 1].name}`;
  $("lv-step").textContent = `第 ${stepNo + 1} 題，共 ${steps.length} 題`;
  $("lv-step").hidden = steps.length < 2;
  $("lv-body").innerHTML = s.html;
  $("lv-feedback").hidden = true;
  $("lv-ok").hidden = !!s.click;
  $("lv-ok").textContent = "送出答案";
  $("lv-law").hidden = false;
  lvNote("");
  calcReset($("lv-body"), lvNote);
  s.open?.();
  $("lv-scroll").scrollTop = 0;
}

function submitStep() {
  if (stepNo >= steps.length) return level < LEVELS.length ? openLevel(level + 1) : openMenu();
  const s = steps[stepNo];
  if (!answered) {
    const r = s.check();
    if (!r) return;
    lvFeedback(r.html);
    if (r.again) { missed = true; return; }
    answered = true;
    score += missed ? 0 : r.got;
    $("lv-ok").textContent = stepNo + 1 < steps.length ? "下一題" : "看結果";
    return;
  }
  stepNo++;
  if (stepNo < steps.length) return showStep();
  showLevelResult(`答對 ${score} / ${steps.reduce((n, x) => n + x.points, 0)} 題`);
}

const SUMMARY = {
  2: ["單項數量<b>達到</b>管制量就要申報，剛好等於也算。", "兩種以上、單項都沒達到時，把「數量 ÷ 管制量」加總，<b>大於 1</b> 仍要申報。", "達到後<b>次日起 10 日內</b>申報，之後每年 <b>1 月、7 月</b>定期申報。", "沒有依期限申報，工廠負責人可處 <b>5 萬到 500 萬元</b>罰鍰。"],
  3: ["危險物品達管制量以上，就要投保<b>公共意外責任保險</b>；已依其他法令投保的除外。", "最低金額：每人 <b>600 萬</b>、每一事故傷亡 <b>3,000 萬</b>、財物損失 <b>600 萬</b>、總額 <b>7,200 萬</b>。", "自負額最高 <b>10%</b>；保單影本在投保後次日起<b>一個月內</b>送備查，到期要續保。", "沒有投保，工廠負責人可處 <b>5 萬到 25 萬元</b>罰鍰。"],
  4: ["配置圖要有<b>方位、比例尺（或實際距離）、圖例、周邊道路</b>。", "危險物品要在圖上標出<b>放置位置</b>，編號要和申報表一致。", "機械設備配置圖要畫出<b>通道路線</b>，發生火災時就是逃生動線。", "建築物有 2 層以上，要<b>逐層</b>繪製。"],
};
function showLevelResult(title, extra = "") {
  finishLevel(level);
  stepNo = steps.length;
  lvNote("");
  $("lv-title").textContent = title;
  $("lv-step").hidden = true;
  $("lv-body").innerHTML = `${extra}<h3>這關的重點</h3><ul class="points">${SUMMARY[level].map(x => `<li>${x}</li>`).join("")}</ul><p class="source">供教學示範使用，實際申報請依主管機關最新規定。</p>`;
  $("lv-feedback").hidden = true;
  $("lv-ok").hidden = false;
  $("lv-ok").textContent = level < LEVELS.length ? "下一關" : "回關卡選單";
  $("lv-scroll").scrollTop = 0;
}

// 選擇題
const ask = (html, options, right, why) => ({
  points: 1, html: html + choices(options),
  check() {
    if (lvChoice === undefined) { lvNote("先選一個答案。"); return null; }
    for (const b of $("lv-body").querySelectorAll("[data-choice]")) {
      b.classList.toggle("right", +b.dataset.choice === right);
      b.classList.toggle("wrong", +b.dataset.choice === lvChoice && lvChoice !== right);
    }
    return { got: +(lvChoice === right), html: verdict(lvChoice === right, why) };
  },
});

// ---- 第 2 關
const round2 = n => +n.toFixed(2);
function declareSteps() {
  const list = [];
  for (const [i, { items }] of CASES.entries()) {
    const many = items.length > 1, sum = items.reduce((n, [, amount, , limit]) => n + amount / limit, 0);
    const reached = items.filter(([, amount, , limit]) => amount >= limit), must = reached.length > 0 || (many && sum > 1);
    const formula = items.map(([, amount, , limit]) => `${amount} ÷ ${limit}`).join(" + ");
    const stock = items.map(([name, amount, unit]) => `<p>${name}：<button type="button" class="num-chip" data-num="${amount}" aria-label="輸入 ${amount}">${amount}</button> ${unit}</p>`).join("");
    list.push({
      points: 1,
      html: `<h3>工廠${"甲乙丙丁戊"[i]}：${many ? "綜合管制指數是多少？" : "現有量是管制量的幾倍？"}</h3>
        <div class="calc-wrap"><div class="given">${stock}<p class="sub">${many ? "每一種都算「數量 ÷ 管制量」，再加起來。" : "數量 ÷ 管制量。"}${items.some(x => x[0] === "丙酮") ? "丙酮能和水互溶。" : ""}</p>${lookup("查管制量表", ["類別", "名稱", "管制量"], LIMIT_TABLE)}</div>${CALC_HTML}</div>`,
      check() {
        const v = calc(expr);
        if (!Number.isFinite(v)) { lvNote("先用計算機算出答案。"); return null; }
        if (Math.abs(v - sum) < 0.006) return { got: 1, html: verdict(true, `${formula} = ${round2(sum)}`) };
        return { again: true, html: verdict(false, missed ? `算式是 ${formula}，再按一次看看。` : "先查每一種的管制量，用數量去除，再算一次。") };
      },
    });
    list.push(ask(`<h3>工廠${"甲乙丙丁戊"[i]}：要不要申報？</h3>
      <p>${items.map(([name, amount, unit, limit]) => `${name} ${amount} ${unit}（管制量 ${limit} ${unit}）`).join("、")}</p>
      <p>${many ? "綜合管制指數" : "是管制量的"} <b class="amount">${round2(sum)}</b>${many ? "" : " 倍"}</p>
      ${lookup("查申報條件", ["情況", "要申報的條件"], [["單項", "數量達管制量以上"], ["兩種以上，單項都未達管制量", "綜合管制指數大於 1"]])}`,
      ["不用申報", "要申報"], +must,
      reached.length ? `${reached[0][0]}已經達到管制量。法規寫「達管制量以上」，剛好等於也算，所以要申報。`
        : must ? `單項都沒達到管制量，但綜合管制指數 ${round2(sum)} 大於 1，仍要申報。`
          : `單項都沒達到管制量，綜合管制指數 ${round2(sum)} 也沒有大於 1，不用申報。`));
  }
  list.push(ask("<h3>達到管制量以後，最慢多久要申報？</h3>", ["次日起 10 日內", "次日起 30 日內", "當年年底前"], 0, "達管制量以上的次日起十日內，用網路申報系統向直轄市、縣（市）主管機關申報。"));
  list.push(ask("<h3>第一次申報完，之後什麼時候要定期申報？</h3>", ["每年 12 月", "每年 1 月和 7 月", "不用再申報"], 1, "每年一月、七月都要定期申報。數量或種類增加達管制量以上，也要在十日內申報變更。"));
  return list;
}

// ---- 第 3 關
function insuranceSteps() {
  const flagged = new Set();
  return [
    ask(`<h3>這間工廠要投保公共意外責任保險嗎？</h3><p>現場有丙酮 <b class="amount">600 L</b>，管制量是 400 L，沒有依其他法令投保過。</p>`, ["不用", "要"], 1, "危險物品達管制量以上，就應投保公共意外責任保險。"),
    {
      points: POLICY.length,
      html: `<h3>這張保單哪裡不符合規定？</h3><p class="sub">點選有問題的項目，再點一次取消。</p>
        ${lookup("查保險規定", ["項目", "規定"], [["每一個人身體傷亡", "最低 600 萬元"], ["每一意外事故傷亡", "最低 3,000 萬元"], ["每一意外事故財物損失", "最低 600 萬元"], ["保險期間總保險金額", "最低 7,200 萬元"], ["自負額", "最高不超過損失金額 10%"], ["保單影本", "投保後次日起一個月內送備查"]])}
        <div class="policy"><p class="policy-head">保險單（練習用）　被保險人：示範工廠</p>${POLICY.map(([k, v], i) => `<button type="button" data-row="${i}" aria-pressed="false"><span>${k}</span><b>${v}</b><em></em></button>`).join("")}</div>`,
      tap(b) {
        const i = +b.dataset.row;
        if (!flagged.delete(i)) flagged.add(i);
        b.setAttribute("aria-pressed", flagged.has(i));
        b.querySelector("em").textContent = flagged.has(i) ? "不符合" : "";
      },
      check() {
        if (!flagged.size) { lvNote("先點選有問題的項目。"); return null; }
        let got = 0;
        for (const b of $("lv-body").querySelectorAll("[data-row]")) {
          const i = +b.dataset.row, [, , ok, rule] = POLICY[i], right = flagged.has(i) === !ok;
          got += right;
          b.classList.add(right ? "row-right" : "row-wrong");
          b.querySelector("em").innerHTML = `<b class="${right ? "good" : "miss"}">${right ? "答對" : "答錯"}</b>　${ok ? "符合" : "不符合"}。${rule}`;
        }
        return { got, html: `<p>${POLICY.length} 個項目判斷對 ${got} 個，每一項的說明在上面。</p>` };
      },
    },
  ];
}

// ---- 第 4 關：圖面依場景實際位置繪製，1 公尺 = 100 單位，房間 6 × 5 公尺
const SPOT_NAMES = { rack: "置物架", drums: "鐵桶區", desk: "辦公桌", bin: "廢棄物桶", door: "出入口" };
function planSvg(has, asking) {
  const tag = (x, y, list) => list.map((t, i) => `<g><circle cx="${x + i * 86}" cy="${y}" r="8" fill="#d22"/><text x="${x + 12 + i * 86}" y="${y + 7}" class="code">${t}</text></g>`).join("");
  const zone = (id, x, y, w, h) => `<rect class="zone" data-zone="${id}" role="button" tabindex="0" aria-label="${SPOT_NAMES[id]}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
  return `<svg class="plan" viewBox="-330 -362 660 716" role="group" aria-label="化學品儲藏室配置圖">
    <defs><marker id="head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0a7a3c"/></marker></defs>
    <rect x="-330" y="-362" width="660" height="716" fill="#fff"/>
    <path d="M-330 -350H330M-330 -296H330" stroke="#888" stroke-width="2"/><text x="-200" y="-315">廠區道路</text>
    <path d="M-120 -255H-306V255H306V-255H-10" fill="none" stroke="#222" stroke-width="10"/>
    <path d="M-120 -255A110 110 0 0 1 -10 -145V-255" fill="none" stroke="#222" stroke-width="2"/>
    <rect x="-120" y="-262" width="110" height="14" fill="#999"/>
    <g fill="#eef1f3" stroke="#222" stroke-width="2"><rect x="16" y="-248" width="152" height="52"/><rect x="-214" y="-249" width="58" height="70"/><rect x="-295" y="-161" width="70" height="121"/>
      ${[-140, 0, 140].map(x => `<rect x="${x - 65}" y="171" width="130" height="68"/><circle cx="${x - 31}" cy="205" r="29"/><circle cx="${x + 31}" cy="205" r="29"/>`).join("")}</g>
    <path d="M-142 -248h14v26h-14z" fill="#d22"/>
    <text x="180" y="-212">置物架</text><text x="-212" y="-155">廢棄物桶</text><text x="-216" y="-92">辦公桌</text><text x="0" y="${has.goods ? 126 : 158}" text-anchor="middle">鐵桶區</text>
    ${has.route ? `<g fill="none" stroke="#0a7a3c" stroke-width="7" stroke-dasharray="18 10"><path d="M0 ${has.goods ? 96 : 125}V-60L-62 -120V-282" marker-end="url(#head)"/><path d="M-215 -60H-62"/></g><text x="14" y="20" class="route">逃生路線</text>` : ""}
    ${has.goods ? tag(20, -172, ["A-001", "A-003", "B-001"]) + tag(-128, 152, ["A-001", "A-002", "A-003"]) : ""}
    ${has.north ? `<g transform="translate(250 -20)"><path d="M0 44V-30M-28 14H28" stroke="#222" stroke-width="4"/><path d="M0 -50L13 -20H-13z" fill="#222"/><text x="0" y="-58" text-anchor="middle">北</text></g>` : ""}
    ${has.scale ? `<g><path d="M150 312V322H300V312M200 322V314M250 322V314" transform="translate(0 0)" fill="none" stroke="#222" stroke-width="4"/><text x="150" y="304" text-anchor="middle">0</text><text x="284" y="304" text-anchor="middle">1.5 m</text></g>` : ""}
    <g transform="translate(-306 0)"><text x="0" y="304">圖例</text><rect x="58" y="288" width="34" height="14" fill="#999"/><text x="100" y="304">緊急出口</text><path d="M212 281h14v26h-14z" fill="#d22"/><text x="234" y="304">滅火器</text>
      ${has.goods ? '<circle cx="66" cy="334" r="8" fill="#d22"/><text x="82" y="342">危險物品</text>' : ""}${has.route ? '<path d="M196 334h48" stroke="#0a7a3c" stroke-width="7" stroke-dasharray="14 8"/><text x="252" y="342">逃生路線</text>' : ""}</g>
    ${asking ? zone("rack", 4, -252, 176, 92) + zone("drums", -212, 138, 424, 110) + zone("desk", -302, -168, 104, 134) + zone("bin", -226, -252, 82, 84) + zone("door", -124, -292, 124, 122) : ""}
  </svg>`;
}
function mapSteps() {
  const has = {};
  let wrong = 0, asking = [];
  // 選了之後還要在圖上點位置的項目
  const PLACE = {
    route: [["door", "逃生路線要通往哪裡？點選圖上的位置。", "逃生路線要通到緊急出口。"]],
    goods: [["rack", "過氧化氫（B-001）放在哪裡？點選圖上的位置。", "過氧化氫只有瓶裝，放在置物架。"], ["drums", "丙酮（A-002）放在哪裡？點選圖上的位置。", "丙酮都是 200 L 鐵桶，放在鐵桶區。"]],
  };
  let adding;
  // 說明固定顯示在按鈕上方，不用捲動
  const mapSay = html => ($("lv-note").innerHTML = html);
  const draw = () => {
    $("lv-plan").innerHTML = planSvg(has, asking.length);
    $("lv-ask").textContent = asking.length ? asking[0][1] : MAP_ITEMS.every(([k, , s]) => s !== "missing" || has[k]) ? "配置圖補齊了。" : "這張配置圖缺少什麼？點選要補上的項目。";
    for (const b of $("lv-body").querySelectorAll("[data-item]")) {
      const [id, , state] = MAP_ITEMS[b.dataset.item];
      b.disabled = asking.length > 0 || !!has[id];
      b.classList.toggle("right", state === "missing" && !!has[id]);
      b.setAttribute("aria-pressed", id === adding);
    }
  };
  const put = id => {
    has[id] = true; adding = undefined; draw();
    const left = MAP_ITEMS.filter(([k, , s]) => s === "missing" && !has[k]).length;
    mapSay(verdict(true, left ? `已經補到圖上，還缺 ${left} 項。` : "缺少的都補齊了。"));
    if (left) return;
    answered = true;
    $("lv-ok").hidden = false; $("lv-ok").textContent = "看結果";
  };
  const miss = text => { wrong++; mapSay(verdict(false, text)); };
  return [{
    points: 0, click: true,
    html: `<p class="sub">化學品儲藏室配置圖，準備附在申報資料裡。</p><h3 id="lv-ask" aria-live="polite"></h3>
      <div class="plan-wrap"><div id="lv-plan"></div><div class="choices items">${MAP_ITEMS.map(([, name], i) => `<button type="button" data-item="${i}">${name}</button>`).join("")}</div></div>
      ${lookup("查圖面規定", ["圖", "要標示"], [["危險物品配置圖", "周邊道路、建築物方位、相對位置、危險物品放置位置"], ["機械設備配置圖", "建築物方位、通道路線、機械設備配置範圍"], ["兩張都要", "實際距離或比例尺、重要圖例、方位"]])}`,
    open: draw,
    tap(b) {
      if (b.dataset.zone) {
        const [zone, , why] = asking[0];
        if (b.dataset.zone !== zone) return miss(`這裡是${SPOT_NAMES[b.dataset.zone]}。再看一次圖。`);
        asking.shift();
        if (!asking.length) return put(adding);
        draw();
        return mapSay(verdict(true, why));
      }
      const [id, name, state] = MAP_ITEMS[b.dataset.item];
      if (state === "there") return miss(`圖上已經有${name}了。`);
      if (state === "no") return miss(`配置圖沒有規定要放${name}。`);
      if (!PLACE[id]) return put(id);
      adding = id; asking = [...PLACE[id]]; draw();
      $("lv-ask").scrollIntoView({ block: "nearest" });
    },
    finish: () => showLevelResult(wrong ? `圖面補齊了，點錯 ${wrong} 次` : "圖面補齊了，全部一次答對", `<div class="plan-done">${planSvg(has, false)}</div>`),
  }];
}

// ---- 操作
$("menu-list").onclick = e => { const b = e.target.closest("button"); if (b) openLevel(+b.dataset.level); };
$("menu-close").onclick = () => $("menu").close();
$("levels").onclick = $("lv-menu").onclick = openMenu;
$("next").onclick = () => openLevel(2);
$("lv").addEventListener("cancel", e => { e.preventDefault(); openMenu(); });
$("lv-ok").onclick = () => { if (answered && steps[stepNo]?.finish) steps[stepNo].finish(); else submitStep(); };
$("lv-law").onclick = () => {
  $("ref-body").innerHTML = LEVEL_LAW[level];
  $("ref").showModal();
  $("ref-body").scrollTop = 0;
};
$("ref-ok").onclick = () => $("ref").close();
$("lv-body").onclick = e => {
  const b = e.target.closest("button,[data-zone]");
  if (!b || answered) return;
  lvNote("");
  if (b.dataset.key) return press(b.dataset.key);
  if (b.dataset.num) return pressNumber(b.dataset.num);
  if (b.dataset.choice === undefined) return steps[stepNo]?.tap?.(b);
  lvChoice = +b.dataset.choice;
  for (const x of b.parentNode.children) x.setAttribute("aria-pressed", x === b);
};
$("lv").addEventListener("keydown", e => {
  const zone = e.target.closest("[data-zone]");
  if (zone && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); return zone.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
  if ($("lv-body").querySelector(".calc") && !answered) calcKey(e);
});
