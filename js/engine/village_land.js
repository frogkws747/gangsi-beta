/**
 * 마을 가로 화면 — 폰을 눕히면 마을이 가운데 좁은 기둥(세로 540×960을 찌그러뜨린 것) 대신 화면 가득 나온다
 * - 마을이 보일 때 + 폰 세로보다 넓은 화면(폴드 펼침 · 태블릿 · 가로)이면: body.v-wide (css/village_menu.css) + 캔버스를 화면 비율대로 넓힘
 *   논리 높이 = 화면 높이 × 1.3 (620~960 사이) → 세로 화면과 비슷한 크기로 보임. 너비는 지도(1530) 넘지 않게
 * - 마을을 나가거나 세로로 돌리면 원래 540×960 으로 되돌림 (리듬 화면은 세로 그대로)
 * map_renderer · map_fx · map_depth · map_travel 이 매 프레임 cfg.VIEW_W / VIEW_H 를 읽는다
 */
(function () {
  var M = window.Moshan, cfg = M && M.config;
  var ui = document.getElementById("village-ui"), cv = document.getElementById("game-canvas");
  if (!cfg || !ui || !cv) return;
  var BASE_W = cfg.LOGICAL_WIDTH, BASE_H = cfg.LOGICAL_HEIGHT, MAP_W = 1500;

  function apply() {
    var vw = window.innerWidth, vh = window.innerHeight;
    // 폰 세로(9:16)보다 넓은 화면이면 꽉 채움 — 폴드 펼침(거의 정사각형) · 태블릿 · 가로 화면
    var wide = !ui.classList.contains("hidden") && vw > vh * 0.62;
    document.body.classList.toggle("v-wide", wide);
    var w = BASE_W, h = BASE_H;
    if (wide) {
      h = Math.round(Math.max(620, Math.min(960, vh * 1.3)));
      w = Math.round(h * vw / vh);
      if (w > MAP_W) { w = MAP_W; h = Math.round(w * vh / vw); }
    }
    cfg.VIEW_W = w;
    cfg.VIEW_H = h;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }

  new MutationObserver(apply).observe(ui, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", apply);
  window.addEventListener("orientationchange", function () { window.setTimeout(apply, 120); });
  apply();
})();
