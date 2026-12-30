/**
 * 키보드 자리 안내 (stage_keys) — 숫자패드 7 8 9 / 4 5 6 / 1 2 3 = 원반판 아홉 자리
 * - 컴퓨터(마우스)이거나, 폰 · 태블릿에서 키보드를 한 번이라도 누른 때에만 보임
 * - 시작 화면: 작은 숫자패드 그림 (play.html #st-keys) · 곡 첫머리: 판의 아홉 자리에 옅은 숫자 (몇 개 치고 나면 사라짐)
 * 글자 키(Q W E / A S D / Z X C)로 치면 숫자 대신 글자로 바뀜 (disc_game.js 의 byNum)
 */
(function () {
  var root = document.documentElement;
  // 키보드를 처음 누른 순간 안내가 생기면 시작 화면 크기를 다시 맞춤
  if (window.MutationObserver) new MutationObserver(function () { window.dispatchEvent(new Event("resize")); }).observe(root, { attributes: true, attributeFilter: ["class"] });
  window.GangsiKeys = {
    // names = 아홉 자리 이름 · done = 지금까지 판정 수
    board: function (g, b, uv, names, done, r) {
      var a = Math.max(0, Math.min(1, (12 - done) / 4)); if (!a || this.wait || !root.classList.contains("has-keys")) return;
      g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 " + (r * 0.95).toFixed(0) + "px sans-serif"; g.lineWidth = 2;
      for (var c = 0; c < 9; c++) {
        var p = uv(c), x = b.x + p[0] * b.w, y = b.y + p[1] * b.h, s = r * 0.8;
        g.globalAlpha = a * 0.5; g.strokeStyle = "#c9a45a"; g.beginPath(); if (g.roundRect) g.roundRect(x - s, y - s, s * 2, s * 2, s * 0.3); else g.rect(x - s, y - s, s * 2, s * 2); g.stroke();
        g.globalAlpha = a * 0.62; g.fillStyle = "#ffe6a8"; g.fillText(names[c], x, y + 1);
      }
      g.restore();
    }
  };
})();
