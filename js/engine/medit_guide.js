/**
 * 명상수련 안내 — 대장 원귀를 처음 정화하고 마을에 오면 김이단이 한 번만 알려 줌 (메뉴 말고는 알려 주는 곳이 없었음)
 * - 명상수련을 한 판이라도 해 본 사람에게는 안 나옴 · 3초 넘게 보였거나 단추를 누르면 다시 안 나옴 (localStorage "gangsi.tip.medit" = 1)
 * - 대화 · 메뉴 · 지도 · 새 동료 알림 · 원귀 창이 열려 있으면 잠깐 숨김. 모양은 마을 튜토리얼과 같음 (css/minimap.css 의 vt-coach)
 * spirits.js · village_tutorial.js · village_menu.js 뒤에 불러온다.
 */
(function () {
  var M = window.Moshan, R = M && M.engine && M.engine.mapRenderer, G = window.GangsiSpirits, ui = document.getElementById("village-ui");
  if (!R || !G || !ui) return;
  var KEY = "gangsi.tip.medit";
  function need() {
    try { return localStorage.getItem(KEY) !== "1" && !localStorage.getItem("gangsi_medit_v1") && G.won().length > 0; } catch (e) { return false; }
  }
  if (!need()) return;

  var box = document.createElement("div"); box.className = "vt-coach hidden"; box.id = "medit-tip";
  box.innerHTML = '<img class="vt-face" src="./assets/chars/kim_idan_portrait.webp?v=1" alt="김이단" />' +
    '<div class="vt-body"><p class="vt-step">새로 열렸어요 · 명상수련</p>' +
    '<p class="vt-text">원귀를 정화했어! 그런데 <b class="p">이계</b>에는 그 사념이 아직 남아 있어. <b class="y">명상수련</b>으로 들어가서 다스려 보자. 나중에 가려면 <b class="b">메뉴 맨 위</b>를 눌러.</p>' +
    '<div class="vt-btns"><a class="vt-btn" href="./hunt.html">명상수련 가기</a><button type="button" class="vt-btn sub">나중에</button></div></div>' +
    '<button type="button" class="vt-x" aria-label="안내 닫기">✕</button>';
  ui.appendChild(box);
  ["pointerdown", "touchstart", "mousedown", "click"].forEach(function (ev) { box.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });

  var calm = 0, seen = 0, acc = 0, done = false;
  function mark() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }
  function close() { mark(); done = true; box.remove(); }
  box.querySelector("a").addEventListener("click", mark);
  box.querySelector(".sub").addEventListener("click", close);
  box.querySelector(".vt-x").addEventListener("click", close);

  function on(sel) { var el = document.querySelector(sel); return !!el && el.offsetWidth > 0; }
  function busy(info) {
    var Q = M.engine.petQuest, mm = M.engine.minimap, TR = M.engine.mapTravel;
    return ui.classList.contains("hidden") || info.col < 0 || info.dialogOpen || (Q && Q.talking()) || (mm && mm.isOpen()) || (TR && TR.busy()) ||
      !!document.querySelector(".vm.on") || on(".pq-join") || on(".v-spirit") || on(".vt-coach:not(#medit-tip)");
  }
  var baseRender = R.render;
  R.render = function (ctx, dt) {
    baseRender(ctx, dt);
    if (done) return;
    acc += dt || 0.016;
    if (acc < 0.12) return;
    var step = acc; acc = 0;
    try {
      calm = busy(R.getInfo()) ? 0 : calm + step; // 1초쯤 아무 창도 없을 때 나타남
      box.classList.toggle("hidden", calm < 1);
      if (calm >= 1 && (seen += step) > 3) mark();
    } catch (e) {}
  };
})();
