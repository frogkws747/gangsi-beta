/**
 * 멈춤 지킴이 (stage_guard) — 폰에서 게임이 시작 화면에서 얼어붙는 경우를 살림
 * - 게임 시계 = 소리 엔진(AudioContext) 시계. 폰이 소리 엔진을 잠재우면(suspended) 시계가 0초에서 안 움직임
 *   → 0.4초마다 확인해서 깨우고, 그래도 1.2초 넘게 시계가 멈춰 있으면 "화면을 눌러 계속" 안내를 띄움 (누르면 깨움)
 * - 그리기 중 오류가 나면 화면 아래에 빨간 글씨로 보여줌 (스크린샷으로 원인 찾기용)
 * stage_main.js 다음에 불러온다.
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;

  var tip = document.createElement("div");
  tip.style.cssText = "position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;" +
    "background:rgba(10,6,4,0.55);color:#ffe6a8;font:900 24px sans-serif;text-align:center;line-height:1.5;";
  tip.innerHTML = "⏸ 소리가 멈췄어요<br><span style='font-size:17px;font-weight:700'>화면을 눌러 계속하기</span>";
  var err = document.createElement("div");
  err.style.cssText = "position:fixed;left:6px;right:6px;bottom:6px;z-index:61;display:none;padding:6px 8px;" +
    "background:rgba(120,10,10,0.85);color:#fff;font:12px monospace;border-radius:6px;pointer-events:none;";
  function mount() {
    if (!document.body || tip.parentNode) return;
    document.body.appendChild(tip);
    document.body.appendChild(err);
  }

  function ctx() { return L.audio && L.audio.getContext ? L.audio.getContext() : null; }
  function wake() {
    var c = ctx();
    if (c && c.state !== "running" && c.resume) c.resume().catch(function () {});
  }
  tip.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    wake();
    tip.style.display = "none";
    stuck = 0;
  });
  // 어디를 눌러도 잠든 소리 엔진은 깨움
  window.addEventListener("pointerdown", wake, true);

  var lastT = -1, stuck = 0;
  setInterval(function () {
    mount();
    if (!S.debug || S.debug.getMode() !== "playing") { lastT = -1; stuck = 0; tip.style.display = "none"; return; }
    var t = S.debug.songTime(), c = ctx();
    if (c && c.state !== "running") wake();
    if (Math.abs(t - lastT) < 0.01) stuck += 0.4;
    else { stuck = 0; tip.style.display = "none"; }
    lastT = t;
    if (stuck >= 1.2) tip.style.display = "flex";
  }, 400);

  var shown = 0;
  window.addEventListener("error", function (e) {
    mount();
    if (shown++ > 2) return;
    err.textContent = "오류: " + (e.message || e) + " @" + String(e.filename || "").split("/").pop() + ":" + (e.lineno || "");
    err.style.display = "block";
    setTimeout(function () { err.style.display = "none"; }, 8000);
  });
})();
