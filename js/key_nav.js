/**
 * 키보드만으로 창 다루기 (key_nav) — 모든 화면이 함께 씀. 다른 글쇠 처리보다 먼저 듣도록 <head> 에서 부름
 * - 스페이스 · 엔터 = 그 창의 큰 단추(다음 · 시작 · 싸우기 …) 또는 방향키로 짚은 단추
 * - 방향키(WASD) = 단추 사이 옮기기 · Esc = 닫기 / 노래 · 전투 · 수련에서는 멈춤 (P 도 멈춤: 전체 화면에서 Esc 는 브라우저가 먼저 씀)
 * - 마을: Esc = 메뉴 · M = 지도
 * - <html class="has-keys"> = 컴퓨터이거나 글쇠를 한 번이라도 누른 기기 → 글쇠 안내가 보임 (터치만 쓰면 안 보임)
 * LAYERS = 위에 뜨는 창부터 [창, 큰 단추, 닫는 단추, 옵션] · walk = 창이 떠 있어도 걸을 수 있음 · own = 그 창이 스스로 처리함
 */
(function () {
  var root = document.documentElement, focus = null, focusBox = null, lastBox = null, lastAt = -1e9;
  var LAYERS = [
    ["#opening-cut", "", "button"], ["#ending-cut", "", "button"], ["#tal-ov", "", "", { tap: 1 }],
    ["#pause-ov", "[data-a=resume]", "[data-a=resume]"], [".bl-sheet", ".big-btn", ".big-btn"], [".pi", "", ".pi-x"],
    ["#cover-screen", "", "", { cover: 1 }],
    [".vm.on .vm-panel", "", ".vm-x"], [".mm-big", "", ".mm-x", { map: 1 }], [".pq-dialog", ".pq-next", ""], ["#village-dialog", "#village-fight", "#village-retreat"],
    [".song-select", "", "", { own: 1 }], [".v-spirit", ".v-spirit-go", ".v-spirit-no", { walk: 1 }], [".vt-coach", "button.vt-btn", ".vt-x", { walk: 1 }],
    ["#card-screen", "", "", { own: 1 }], ["#sheet", "", "#btn-sheet"], ["body.hunt #result-screen", "#btn-retry", ""], ["#result-screen", "#btn-village-back, #btn-retry", ""],
    ["#pause-screen", "#btn-resume", "#btn-resume"], ["#start-screen", "#btn-start", ""], ["#tu-btns", ".tu-btn", ""]
  ];
  var DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  var css = document.createElement("style");
  css.textContent = ".key-on{outline:3px solid #ffd76a !important;outline-offset:3px}" +
    ".has-keys .pq-next::after,.has-keys .v-spirit-go::after{content:'스페이스';margin-left:7px;padding:2px 5px;border-radius:4px;background:rgba(0,0,0,.38);color:#fff;font:700 11px sans-serif;vertical-align:1px}" +
    ".has-keys .v-spirit-no::after{content:'Esc';margin-left:6px;padding:2px 5px;border-radius:4px;background:rgba(0,0,0,.38);color:#fff;font:700 11px sans-serif}";
  document.head.appendChild(css);
  if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) root.classList.add("has-keys");

  function vis(el) { if (!el) return false; var r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.display !== "none"; }
  function seen(box, sel) { return sel ? Array.prototype.filter.call(box.querySelectorAll(sel), function (b) { return !b.disabled && vis(b); }) : []; }
  function top() {
    for (var i = 0; i < LAYERS.length; i++) { var L = LAYERS[i], el = Array.prototype.filter.call(document.querySelectorAll(L[0]), function (x) { return !x.classList.contains("hidden") && vis(x); })[0]; if (el) return { el: el, main: L[1], shut: L[2], o: L[3] || {} }; }
    return null;
  }
  function mark(el) { if (focus) focus.classList.remove("key-on"); focus = el; if (el) { el.classList.add("key-on"); el.scrollIntoView({ block: "nearest" }); } }
  function move(box, d) {
    var list = seen(box, "button, a[href], [role=button], summary"); if (!list.length) return;
    if (!focus || list.indexOf(focus) < 0) { mark(list[0]); return; }
    var a = focus.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2, best = null, bs = 1e9;
    list.forEach(function (b) {
      if (b === focus) return;
      var r = b.getBoundingClientRect(), vx = r.left + r.width / 2 - x, vy = r.top + r.height / 2 - y, along = vx * d[0] + vy * d[1], s = along + Math.abs(vx * d[1] - vy * d[0]) * 2.5;
      if (along > 2 && s < bs) { bs = s; best = b; }
    });
    if (best) mark(best);
  }
  function press(sel) { var b = document.querySelector(sel); if (vis(b)) { b.click(); return true; } return false; }

  window.GangsiNav = { open: function () { var t = top(); return !!t && !t.o.walk; } }; // 걸음을 막는 창이 떠 있나 (map_renderer.js)
  window.addEventListener("keydown", function (e) {
    root.classList.add("has-keys");
    if (!e.isTrusted || e.ctrlKey || e.metaKey || e.altKey) return; // 게임패드가 흉내 낸 글쇠는 그대로 지나감
    var T = e.target || {}, typing = /^(INPUT|SELECT|TEXTAREA)$/.test(T.tagName || ""), t = top(), box = t && t.el, esc = e.code === "Escape", ok = e.code === "Space" || e.code === "Enter" || e.code === "NumpadEnter", d = DIR[e.code], now = performance.now();
    if (box !== focusBox) { focusBox = box; mark(null); }
    // 박자를 치던 손이 방금 뜬 창을 바로 눌러 버리지 않게: 다른 화면에서 치던 글쇠가 0.9초 안에 이어지면 안 들음
    var fresh = box !== lastBox && now - lastAt < 900; lastAt = now; if (!fresh) lastBox = box;
    if (typing && !esc) return;
    function eat() { e.preventDefault(); e.stopImmediatePropagation(); }
    if (!t) { // 창이 없음 = 마을을 걷거나 싸우거나 노래하는 중
      if (e.repeat) return;
      if (esc || e.code === "KeyP") { if (press("#btn-pause") || esc && press("#v-menu-btn")) eat(); }
      else if (e.code === "KeyM" && press(".mm-wrap")) eat();
      return;
    }
    if (t.o.own) return;
    if (t.o.walk && e.code === "KeyM") { if (!e.repeat && press(".mm-wrap")) eat(); return; }
    if (t.o.cover) { if (ok) { eat(); if (!e.repeat) box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" })); } return; }
    if (t.o.tap) { if (ok || esc) { eat(); if (!fresh && !e.repeat) box.dispatchEvent(new Event("pointerdown")); } return; }
    if (d && !t.o.walk) { eat(); if (focus && box.contains(focus) || !seen(box, t.main)[0]) move(box, d); else mark(seen(box, t.main)[0]); return; }
    if (esc || t.o.map && e.code === "KeyM" || e.code === "KeyP" && /pause/.test(box.id)) {
      if (e.repeat) return;
      var shut = seen(box, t.shut)[0];
      if (shut) { eat(); shut.click(); } else if (t.o.walk && press("#v-menu-btn")) eat();
      return;
    }
    if (!ok) return;
    var go = focus && box.contains(focus) && vis(focus) ? focus : T.closest && T !== document.body && box.contains(T) && T.closest("button, a[href], [role=button]") || seen(box, t.main)[0];
    if (!go) return;
    eat(); if (!fresh && !e.repeat) go.click();
  }, true);
  // 마우스로 누른 단추가 잡힌 채 남아서, 다음 스페이스 · 엔터에 또 눌리지 않게
  window.addEventListener("click", function (e) { var b = e.isTrusted && e.detail > 0 && e.target.closest && e.target.closest("button"); if (b) b.blur(); }, true);
})();
