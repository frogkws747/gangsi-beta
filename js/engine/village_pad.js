/* 마을 게임패드
 * - 방향키 / 왼쪽 스틱: 걷기 (메뉴 · 대화창이 열려 있으면 그 안의 버튼 사이를 이동 — 이때 캐릭터는 안 움직임)
 * - 셀렉트(Back · Share · −): 메뉴 열기 / 닫기
 * - 스타트(Start · Options · +): 고른 버튼 누르기
 * 표준 배치: 8 = 셀렉트 · 9 = 스타트 · 12~15 = 방향키 위 아래 왼 오
 */
(function () {
  var M = window.Moshan;
  var css = document.createElement("style");
  css.textContent = ".pad-focus{outline:3px solid #ffd76a !important;outline-offset:2px;box-shadow:0 0 14px rgba(255,215,106,.8) !important;}";
  document.head.appendChild(css);

  // 열려 있는 창 (위에 있는 것부터)
  function vis(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; }
  function overlay() {
    var c = [".vm.on .vm-panel", ".vt-coach:not(.hidden)", ".pq-dialog:not(.hidden)", "#village-dialog:not(.hidden)", ".mm-big:not(.hidden)", ".song-select:not(.hidden)", ".v-spirit"];
    for (var i = 0; i < c.length; i++) { var el = document.querySelector(c[i]); if (el && vis(el)) return el; }
    return null;
  }
  function items(box) {
    return Array.prototype.filter.call(box.querySelectorAll("button, a[href], [tabindex]:not([tabindex='-1'])"), function (b) { return !b.disabled && vis(b); });
  }
  var focus = null, focusBox = null;
  function setFocus(el) {
    if (focus) focus.classList.remove("pad-focus");
    focus = el;
    if (el) { el.classList.add("pad-focus"); el.scrollIntoView({ block: "nearest" }); }
  }
  // 방향으로 가장 가까운 버튼 고르기
  function moveFocus(box, dx, dy) {
    var list = items(box);
    if (!list.length) { setFocus(null); return; }
    if (!focus || list.indexOf(focus) < 0) { setFocus(list[0]); return; }
    var a = focus.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, best = null, bs = 1e9;
    list.forEach(function (b) {
      if (b === focus) return;
      var r = b.getBoundingClientRect(), vx = r.left + r.width / 2 - ax, vy = r.top + r.height / 2 - ay;
      var along = vx * dx + vy * dy, side = Math.abs(vx * dy - vy * dx);
      if (along <= 2) return;
      var s = along + side * 2.5;
      if (s < bs) { bs = s; best = b; }
    });
    if (best) setFocus(best);
  }

  // 걷기: 키보드 방향키를 누른 것처럼 (마을 쪽 코드 그대로 사용)
  var KEY = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" }, walk = null;
  function setWalk(d) {
    if (d === walk) return;
    if (walk) window.dispatchEvent(new KeyboardEvent("keyup", { key: KEY[walk] }));
    walk = d;
    if (d) window.dispatchEvent(new KeyboardEvent("keydown", { key: KEY[d] }));
  }

  var prev = {}, navDir = null, navWait = 0, last = 0;
  function btn(gp, i) { var b = gp.buttons[i]; return !!(b && (b.pressed || b.value > 0.5)); }
  function loop(ms) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.1, (ms - last) / 1000); last = ms;
    var gs = navigator.getGamepads ? navigator.getGamepads() : [], gp = null, i;
    for (i = 0; i < gs.length; i++) if (gs[i] && gs[i].connected) { gp = gs[i]; break; }
    if (!gp || !M || !M.state || M.state.phase !== "village") { setWalk(null); return; }
    var now = {}, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, dir = null;
    for (i = 0; i < gp.buttons.length; i++) now[i] = btn(gp, i);
    if (now[12]) dir = "up"; else if (now[13]) dir = "down"; else if (now[14]) dir = "left"; else if (now[15]) dir = "right";
    else if (Math.abs(ax) > 0.5 || Math.abs(ay) > 0.5) dir = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? "right" : "left") : (ay > 0 ? "down" : "up");
    var box = overlay();
    if (box !== focusBox) { focusBox = box; setFocus(null); navDir = null; }
    if (box) {
      setWalk(null); // 창이 열려 있으면 캐릭터는 가만히
      if (dir && (dir !== navDir || (navWait -= dt) <= 0)) {
        var v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
        moveFocus(box, v[0], v[1]);
        navWait = dir === navDir ? 0.16 : 0.4;
      }
      navDir = dir;
      if (now[9] && !prev[9]) { if (!focus || items(box).indexOf(focus) < 0) moveFocus(box, 0, 1); else focus.click(); }
    } else {
      setWalk(dir);
    }
    if (now[8] && !prev[8]) {
      var vm = document.querySelector(".vm.on");
      if (vm) vm.querySelector(".vm-x").click();
      else if (!box) { var mb = document.querySelector(".v-menu-btn"); if (mb) mb.click(); }
    }
    prev = now;
  }
  requestAnimationFrame(loop);
})();
