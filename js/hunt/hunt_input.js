/**
 * 원귀 사냥 조작 (hunt_input) — 왼쪽 = 조이스틱(누른 자리에 생김) · 오른쪽 = 혼구슬 버튼
 * - 컴퓨터: WASD · 방향키로 움직이고 스페이스(또는 J · K)로 혼구슬. 게임패드: 왼쪽 스틱 + A
 * - 두 손가락을 따로 따라감: 왼손으로 움직이면서 오른손으로 박자를 칠 수 있음
 * H.input.dir() = [x, y] (길이 0~1) · H.input.stick = 그릴 조이스틱 자리 · 누르면 H.press(), 떼면 H.release()
 */
(function () {
  var H = window.GangsiHunt, stick = null, orbPtr = -1, keys = {}, padA = false, R = 56;
  var DIR = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1] };
  var HIT = { Space: 1, KeyJ: 1, KeyK: 1, Enter: 1 };
  function live() { return H.state === "play"; }
  function clear() { stick = null; keys = {}; if (orbPtr !== -1) { orbPtr = -1; H.release(); } }

  H.input = {
    R: R,
    get stick() { return stick; },
    clear: clear,
    attach: function (cv) {
      cv.addEventListener("pointerdown", function (e) {
        if (!live()) return;
        e.preventDefault();
        try { cv.setPointerCapture(e.pointerId); } catch (er) {}
        if (e.clientX < window.innerWidth * 0.5) { if (!stick) stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; }
        else if (orbPtr === -1) { orbPtr = e.pointerId; H.press(); }
      });
      cv.addEventListener("pointermove", function (e) {
        if (!stick || e.pointerId !== stick.id) return;
        stick.x = e.clientX; stick.y = e.clientY;
        var k = (window.GangsiFit ? window.GangsiFit.k : 1) * R, dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy);
        if (d > k * 1.25) { stick.x0 += dx * (1 - k * 1.25 / d); stick.y0 += dy * (1 - k * 1.25 / d); } // 멀리 끌면 조이스틱이 따라옴
      });
      function up(e) {
        if (stick && e.pointerId === stick.id) stick = null;
        if (e.pointerId === orbPtr) { orbPtr = -1; H.release(); }
      }
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
      cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    },
    dir: function () {
      var x = 0, y = 0;
      if (stick) {
        var k = (window.GangsiFit ? window.GangsiFit.k : 1) * R; x = (stick.x - stick.x0) / k; y = (stick.y - stick.y0) / k;
        if (Math.hypot(x, y) < 0.14) x = y = 0;
      }
      for (var c in keys) if (keys[c] && DIR[c]) { x += DIR[c][0]; y += DIR[c][1]; }
      var gs = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < gs.length; i++) if (gs[i] && gs[i].connected) {
        var ax = gs[i].axes; if (Math.hypot(ax[0], ax[1]) > 0.2) { x += ax[0]; y += ax[1]; }
        var a = !!(gs[i].buttons[0] && gs[i].buttons[0].pressed);
        if (a !== padA) { padA = a; if (live()) { if (a) H.press(); else H.release(); } }
        break;
      }
      var d = Math.hypot(x, y);
      return d > 1 ? [x / d, y / d] : [x, y];
    }
  };
  addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!live()) return;
    if (DIR[e.code]) { keys[e.code] = true; e.preventDefault(); }
    else if (HIT[e.code]) { e.preventDefault(); if (!e.repeat) H.press(); }
  });
  addEventListener("keyup", function (e) { if (DIR[e.code]) keys[e.code] = false; else if (HIT[e.code] && live()) H.release(); });
  addEventListener("blur", clear);
})();
