/**
 * 기기별 화면 맞춤 (ui_fit) — 폰 · 폴드 · 태블릿 · 컴퓨터 어디서나 글씨와 버튼이 알맞은 크기로 보이게
 * - 화면 짧은 쪽 길이로 배율을 정함: 보통 폰 = 1배(그대로) · 접은 폴드처럼 아주 좁으면 조금 작게 · 태블릿/PC 는 최대 1.8배
 * - html 의 --ui 에 넣으면 css/ui_fit.css 가 글씨 · 버튼이 있는 층만 zoom 으로 키움 (게임 캔버스 · 판정 좌표는 안 건드림)
 * - 캔버스에 직접 그리는 글씨(배틀 체력바)는 GangsiFit.k 를 읽어 같은 배율로 그림
 * 다른 스크립트보다 먼저(<head>) 불러온다.
 */
(function () {
  var root = document.documentElement;
  var F = (window.GangsiFit = { k: 1 });
  function apply() {
    var w = window.innerWidth || 360, h = window.innerHeight || 640, s = Math.min(w, h);
    var k = w < 340 ? Math.max(0.8, w / 340) : Math.max(1, Math.min(1.8, s / 600));
    F.k = Math.round(k * 100) / 100;
    root.style.setProperty("--ui", String(F.k));
    // 위 줄(나가기 · 멈춤 · 게이지 · 콤보)이 들어갈 칸이 좁으면 간단히
    var bar = (w > h * 1.15 ? w / 2 : w) / F.k;
    root.classList.toggle("ui-narrow", bar < 385);
    root.classList.toggle("ui-mid", bar < 560); // 곡 이름만 (페이즈는 화면 안에 따로 크게 나옴)
  }
  // zoom 이 걸린 요소의 화면상 자리. 옛 사파리는 zoom 을 뺀 값을 돌려주므로 한 번 재어 보고 맞춘다
  F.rect = function (el) {
    var r = el.getBoundingClientRect(), m = 1;
    if (F.k !== 1 && el.offsetWidth) {
      var seen = r.width / el.offsetWidth; // 새 방식이면 배율만큼, 옛 방식이면 1
      if (Math.abs(seen - 1) < 0.02) m = F.k;
    }
    return { left: r.left * m, top: r.top * m, right: r.right * m, bottom: r.bottom * m, width: r.width * m, height: r.height * m };
  };
  window.addEventListener("resize", apply);
  window.addEventListener("orientationchange", function () { setTimeout(apply, 120); });
  apply();
})();
