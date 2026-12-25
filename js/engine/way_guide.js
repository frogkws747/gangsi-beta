/**
 * 길 안내 화살표 (way_guide) — 처음 온 사람이 "어디로 가지?"에서 헤매지 않게
 * - 다음 목표(pet_quest.targets 의 첫 번째: 진행 중인 것 먼저, 없으면 새 이야기 하나)를 향해 금색 화살표
 * - 목표가 다른 지도에 있으면: 지도끼리 이어진 길(portal)을 따라 지금 지도에서 나가야 할 출구를 가리킨다
 * - 화면 안이면 그 칸 위에서 통통 튀는 화살표, 화면 밖이면 화면 가장자리에서 그쪽을 가리키는 화살표
 * - 첫 목표가 미미의 노래면 화살표 대신 위쪽 안내 줄이 반짝이고, 누르면 바로 그 곡으로
 * - 밤에 가야 하는 목표인데 낮이면 오른쪽 위 시간 버튼이 반짝인다
 * map_spirits.js 뒤에 불러온다.
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  if (!R) return;
  var TILE = 85;

  function maps() { return (M.data && M.data.maps) || {}; }
  // 지금 지도 → 목표 지도로 가려면 어느 출구로? (지도끼리 이어진 길을 넓이 우선으로)
  function firstHop(from, to) {
    var all = maps(), prev = {}, q = [from];
    prev[from] = null;
    for (var i = 0; i < q.length; i++) {
      if (q[i] === to) break;
      var ps = (all[q[i]] && all[q[i]].portals) || [];
      for (var k = 0; k < ps.length; k++) {
        var n = ps[k].to;
        if (n && all[n] && !(n in prev)) { prev[n] = { map: q[i], portal: ps[k] }; q.push(n); }
      }
    }
    if (!(to in prev)) return null;
    var step = prev[to];
    while (step && step.map !== from) step = prev[step.map];
    return step ? step.portal : null;
  }

  function goal() {
    var PQ = M.engine.petQuest;
    var list = PQ && PQ.targets ? PQ.targets() : [];
    if (!list.length) return null;
    var t = list.filter(function (x) { return x.mark !== "!"; })[0] || list[0];
    var info = R.getInfo();
    needNight = !!(t.night && !isNight());
    if (t.map === info.mapId) return { col: t.col, row: t.row, label: t.name + (t.night && !isNight() ? " (밤에)" : "") };
    var p = firstHop(info.mapId, t.map);
    if (!p || !p.tiles || !p.tiles.length) return null;
    var c = 0, r = 0;
    p.tiles.forEach(function (x) { c += x[0]; r += x[1]; });
    return { col: c / p.tiles.length, row: r / p.tiles.length, label: p.name || "다음 지도로" };
  }
  function isNight() { var T = M.engine.mapTime; return !!(T && T.isNight && T.isNight()); }

  function hidden(info) {
    var TR = M.engine.mapTravel, Q = M.engine.petQuest, mm = M.engine.minimap, ui = document.getElementById("village-ui");
    return (TR && TR.busy()) || info.dialogOpen || (Q && Q.talking()) || (mm && mm.isOpen && mm.isOpen()) ||
      (ui && ui.classList.contains("hidden")) || !!document.querySelector(".vm.on");
  }

  function label(ctx, x, y, text) {
    ctx.font = "900 13px sans-serif";
    var w = ctx.measureText(text).width + 16, W = M.config.VIEW_W || 540;
    var bx = Math.max(6, Math.min(W - w - 6, x - w / 2));
    ctx.fillStyle = "rgba(14,18,26,0.9)"; ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 1.5;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, y - 11, w, 22, 8); else ctx.rect(bx, y - 11, w, 22);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffe9a8"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, bx + w / 2, y + 1);
  }
  function arrow(ctx, x, y, ang, s) { // ang: 화살표가 가리키는 방향
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = "#ffd23f"; ctx.strokeStyle = "#5a3a00"; ctx.lineWidth = 2.5;
    ctx.shadowColor = "rgba(255,200,60,0.9)"; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.6, -s * 0.75); ctx.lineTo(-s * 0.25, 0); ctx.lineTo(-s * 0.6, s * 0.75); ctx.closePath();
    ctx.fill(); ctx.shadowBlur = 0; ctx.stroke(); ctx.restore();
  }

  var acc = 0, cached = null, needNight = false, nightOn = false;
  // 첫 목표(미미의 노래) 안내 줄을 누르면 바로 그 곡으로
  document.addEventListener("click", function (e) {
    var tr = e.target && e.target.closest && e.target.closest(".pq-tracker.wg-tap");
    if (tr) { e.stopPropagation(); window.location.href = "./play.html?song=gravity_anchor"; }
  }, true);
  var baseRender = R.render;
  R.render = function (ctx, dt) {
    baseRender(ctx, dt);
    var Rw = window.GangsiLab && window.GangsiLab.rewards;
    var wantMenu = !!(Rw && !Rw.has("mimi"));
    var tr = document.querySelector(".pq-tracker"); // 첫 노래 안내 줄이 반짝 · 누르면 곡으로
    if (tr && tr.classList.contains("wg-tap") !== wantMenu) tr.classList.toggle("wg-tap", wantMenu);
    if (needNight !== nightOn) { var tb = document.querySelector(".v-time"); if (tb) { tb.classList.toggle("wg-glow", needNight); nightOn = needNight; } }
    var info = R.getInfo();
    if (!info || !info.mapId || hidden(info)) return;
    if (wantMenu) return; // 첫 목표는 미미의 노래 → 화살표 대신 안내 줄만 (안내가 두 갈래가 되지 않게)
    acc += dt || 0.016;
    if (!cached || acc > 0.5) { acc = 0; cached = goal(); }
    var g = cached;
    if (!g) return;
    var W = M.config.VIEW_W || 540, H = M.config.VIEW_H || 960, t = performance.now() / 1000;
    var sx = g.col * TILE + TILE / 2 - info.camX, sy = g.row * TILE + TILE * 0.62 - info.camY;
    var top = 110, bottom = H - 170;
    if (sx > 20 && sx < W - 20 && sy > top && sy < H - 60) {
      var y = sy - 118 - Math.abs(Math.sin(t * 4)) * 10;
      arrow(ctx, sx, y, Math.PI / 2, 20);
      label(ctx, sx, y - 34, g.label);
      return;
    }
    // 화면 밖: 가운데에서 목표 쪽으로, 화면 가장자리 안쪽에
    var cx = W / 2, cy = (top + bottom) / 2, dx = sx - cx, dy = sy - cy, ang = Math.atan2(dy, dx);
    var kx = dx ? (W / 2 - 34) / Math.abs(dx) : 1e9, ky = dy ? ((bottom - top) / 2) / Math.abs(dy) : 1e9, k = Math.min(kx, ky);
    var ax = cx + dx * k, ay = cy + dy * k, wob = Math.sin(t * 5) * 5;
    arrow(ctx, ax + Math.cos(ang) * wob, ay + Math.sin(ang) * wob, ang, 22);
    label(ctx, Math.max(70, Math.min(W - 70, ax - Math.cos(ang) * 44)), ay - Math.sin(ang) * 30 + (Math.abs(Math.sin(ang)) < 0.5 ? -30 : 0), g.label);
  };
})();
