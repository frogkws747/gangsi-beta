/**
 * 명상수련 첫 안내 (hunt_guide) — 아직 1단도 못 깬 사람에게만, 싸우는 중에 짧은 말로
 * - 해 보면 사라짐: 움직이기(1.2초쯤 걸으면) · 박자 맞추기(6번 맞히면) · 혼 조각 줍기(첫 깨달음을 얻으면) · 스킬 고르기(처음 고르면)
 * - 1단을 깨면 다시 안 나옴 (「하는 법」은 그대로 언제든 볼 수 있음)
 */
(function () {
  var H = window.GangsiHunt, touch = !window.matchMedia || window.matchMedia("(any-pointer: coarse)").matches;
  // put(글, x, y, 크기, 빛깔) · v = { w, h, K, orb: 혼구슬 자리, stick: 조이스틱 자리 }
  H.guide = function (W, put, v) {
    if (!W.cfg.first || W.chain) return;
    var n = W.n, hit = n.PERFECT + n.GREAT + n.GOOD, c = "#ffe9a8", K = v.K, y = v.orb.y - v.orb.r * 2.3, up = Math.sin(W.t * 5) * 3 * K, half = v.w / 2 / K;
    if (W.walk < 1.2) { put(touch ? "끌어서 움직이기" : "WASD · 방향키로 이동", Math.max(v.stick.x, (touch ? 84 : 106) * K), y + up, (half < 190 ? 15 : 17) * K, c); }
    if (hit < 6) { put(touch ? "고리가 닿을 때 톡!" : "고리가 닿을 때 스페이스!", Math.min(v.orb.x, v.w - (touch ? 84 : 112) * K), y + up, (half < 190 ? 15 : 17) * K, c); }
    else if (W.walk >= 1.2 && W.due && W.lv - W.due === 1) put(document.documentElement.classList.contains("has-keys") ? "Q 를 눌러 스킬을 골라요" : "왼쪽 위 「스킬」을 눌러 골라요", v.w / 2, v.h * 0.34, 16 * K, "#9fe4ff");
    else if (W.walk >= 1.2 && W.lv === 1 && W.gems.length) put("떨어진 혼 조각을 주우면 스킬을 얻어요", v.w / 2, v.h * 0.34, 16 * K, "#9fe4ff");
  };
})();
