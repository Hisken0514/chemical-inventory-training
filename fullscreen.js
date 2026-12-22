"use strict";
// 全螢幕按鈕。iPhone 與 App 內建瀏覽器不給網頁全螢幕，改成顯示替代步驟
(() => {
  const root = document.documentElement, button = document.getElementById("full"), help = document.getElementById("fullhelp");
  const enter = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  // 從主畫面開啟時本來就是全螢幕，不需要按鈕
  if (navigator.standalone || matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches) return;
  button.hidden = false;

  function showHelp() {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const steps = /Line\/|FBAN|FBAV|Instagram|MicroMessenger/.test(ua)
      ? ["點右上角或右下角的選單", "選「用瀏覽器開啟」", "在 Safari 或 Chrome 裡再按一次全螢幕"]
      : ios ? ["用 Safari 開啟本頁", "按「分享」按鈕", "選「加入主畫面」", "從主畫面的圖示開啟，就是全螢幕"]
        : ["用 Chrome 開啟本頁", "按右上角 ⋮", "選「加到主畫面」，再選「安裝」", "從主畫面的圖示開啟，就是全螢幕"];
    document.getElementById("fullsteps").innerHTML = steps.map(s => `<li>${s}</li>`).join("");
    if (!help.open) help.showModal();
  }

  button.onclick = () => {
    if (isFull()) return void exit.call(document);
    if (!enter) return showHelp();
    // 有些瀏覽器不報錯也不動作，所以不等結果，時間到還沒全螢幕就顯示說明
    const timer = setTimeout(() => { if (!isFull()) showHelp(); }, 1000);
    const fail = () => { clearTimeout(timer); showHelp(); };
    try { Promise.resolve(enter.call(root, { navigationUI: "hide" })).catch(fail); } catch { fail(); }
  };
  for (const type of ["fullscreenchange", "webkitfullscreenchange"])
    document.addEventListener(type, () => {
      button.textContent = isFull() ? "離開全螢幕" : "全螢幕";
      if (isFull() && help.open) help.close();
    });
  document.getElementById("fullok").onclick = () => help.close();
})();
