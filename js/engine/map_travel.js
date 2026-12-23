/**
 * 지도 건너가기 (map_travel) — 마을 ↔ 밤산 중턱 ↔ 밤산 정상
 * map_renderer 가 김이단이 '다른 지도로 가는 길(4칸, portal.to)'에 닿으면 go(portal) 을 부른다.
 * 화면을 잠깐 까맣게 → 지도 바꾸기(renderer.travel) + 그 지도의 깊이맵 다시 읽기 → 다시 밝게.
 * map_fx.js 뒤에 불러온다(효과까지 다 그린 위에 검은 막을 덮어야 해서).
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  if (!R) return;
  var W = M.config.LOGICAL_WIDTH, H = M.config.LOGICAL_HEIGHT;
  var VILLAGE_DEPTH = "./assets/maps/mosan_village_depth.jpg?v=1";
  var OUT = 0.28, IN = 0.4;
  var job = null; // { portal, t, swapped }

  function maps() { return (M.data && M.data.maps) || {}; }

  function go(portal) {
    if (!portal || !portal.to || job) return !!job;
    if (!maps()[portal.to]) return false; // 아직 없는 지도면 안내 문구만
    job = { portal: portal, t: 0, swapped: false };
    return true;
  }

  function swap() {
    var p = job.portal, next = maps()[p.to], a = p.arrive || [];
    var sp = (next.spawns && next.spawns.player) || { col: 9, row: 30 };
    var col = a.length ? a[0] : sp.col, row = a.length ? a[1] : sp.row;
    R.travel(next, col, row, a[2] || sp.facing || "up");
    var D = M.engine.mapDepth;
    if (D && D.load) D.load((next.assets && next.assets.depthImage) || VILLAGE_DEPTH);
    job.swapped = true;
  }

  var baseRender = R.render;
  R.render = function (ctx, dt) {
    baseRender(ctx, dt);
    if (!job) return;
    job.t += dt || 0.016;
    if (!job.swapped && job.t >= OUT) {
      try { swap(); } catch (e) { job = null; return; }
      job.t = OUT;
    }
    var a = job.swapped ? 1 - (job.t - OUT) / IN : job.t / OUT;
    if (job.swapped && job.t >= OUT + IN) { job = null; return; }
    ctx.save();
    W = M.config.VIEW_W || W; H = M.config.VIEW_H || H;
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = "#07060a";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  };

  M.engine.mapTravel = {
    go: go,
    busy: function () { return !!job; },
    // 테스트·디버그용: 바로 그 지도로
    jump: function (id, col, row, face) {
      if (!maps()[id]) return false;
      job = { portal: { to: id, arrive: [col, row, face] }, t: OUT, swapped: false };
      return true;
    }
  };
})();
