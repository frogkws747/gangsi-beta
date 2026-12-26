/**
 * 원귀가 번갈아 나오는 출몰지역 (map_haunt) — 지도 데이터에 haunt 가 있는 곳에서만 (달빛동 재개발구역)
 * - 밤에 한 번에 대장 boss 마리 · 하급 low 마리만 서 있다가, stay 초가 지나면 스르르 사라지고 다른 원귀가 다른 자리에 나타난다
 * - 누가 나올지는 무작위. 자리는 그 원귀의 사연에 어울리는 곳(homes) 중 하나. 서로 5칸, 이단과 4칸 이상 떨어진 곳에만
 * - 이단이 가까이 있으면 사라지지 않는다 (싸우기 창이 뜬 원귀가 없어지지 않게)
 * - 이미 동료인 원귀와 오늘 밤 이긴 원귀는 안 나온다 (map_spirits.js 와 같은 규칙)
 * map_spirits.js 뒤에 불러온다 (mapSpirits 의 cast · make · gone 을 씀).
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  var SP = M && M.engine && M.engine.mapSpirits;
  var G = window.GangsiSpirits;
  if (!R || !SP || !G) return;
  var FADE = 1.1, slots = [], on = null, last = { boss: null, low: null }, puffs = [];

  function far(a, b) { return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); }
  function dataOf(key) { return key.indexOf("ev_") === 0 ? G.byId(key.slice(3)) : G.lowById(key.slice(3)); }
  function free(key) {
    if (SP.gone(key)) return false;
    return key.indexOf("ev_") === 0 ? !G.isWon(key.slice(3)) : G.lowWon().indexOf(key.slice(3)) < 0;
  }
  // 다음에 나올 원귀와 자리 고르기 (없으면 null)
  function pick(kind, homes, info) {
    var out = slots.filter(function (s) { return s.o; }), me = [info.col, info.row];
    var keys = Object.keys(homes).filter(function (k) {
      return (k.indexOf("ev_") === 0) === (kind === "boss") && free(k) && !out.some(function (s) { return s.key === k; });
    });
    if (keys.length > 1) keys = keys.filter(function (k) { return k !== last[kind]; }); // 방금 사라진 원귀가 바로 또 나오지 않게
    var all = [];
    keys.forEach(function (k) {
      var at = homes[k].filter(function (a) { return far(a, me) >= 4 && out.every(function (s) { return far(a, [s.o.col, s.o.row]) >= 5; }); });
      if (at.length) all.push([k, at[Math.floor(Math.random() * at.length)]]);
    });
    return all.length ? all[Math.floor(Math.random() * all.length)] : null;
  }
  function puff(o) {
    for (var i = 0; i < 9; i++) puffs.push({ x: o.px + (Math.random() - 0.5) * 34, y: o.py - Math.random() * 74, vx: (Math.random() - 0.5) * 26, vy: -12 - Math.random() * 22, r: 9 + Math.random() * 13, t: 0, c: o.color });
  }
  function start(id, h) {
    on = id; slots = []; puffs = [];
    for (var i = 0; i < h.boss + h.low; i++) slots.push({ kind: i < h.boss ? "boss" : "low", o: null, key: null, mode: "wait", t: 0.4 + i * 1.3 });
  }
  function stop() { if (on) SP.cast[on] = []; on = null; slots = []; puffs = []; }

  function update(info, h, dt) {
    slots.forEach(function (s) {
      s.t -= dt;
      var o = s.o;
      if (s.mode === "wait") {
        if (s.t > 0) return;
        var p = pick(s.kind, h.homes, info);
        if (!p) { s.t = 2; return; } // 지금은 나올 원귀나 빈자리가 없음
        s.key = p[0]; s.o = SP.make(s.kind, dataOf(p[0]), p[1]); s.o.fade = 0;
        s.mode = "in"; s.t = FADE; puff(s.o);
      } else if (s.mode === "in") {
        o.fade = Math.min(1, 1 - s.t / FADE);
        if (s.t <= 0) { o.fade = null; s.mode = "stay"; s.t = h.stay[0] + Math.random() * (h.stay[1] - h.stay[0]); }
      } else if (s.mode === "stay") {
        if (s.t <= 0 && far([o.col, o.row], [info.col, info.row]) > 3) { s.mode = "out"; s.t = FADE; puff(o); }
      } else if (s.mode === "out") {
        if (o.near) { o.fade = null; s.mode = "stay"; s.t = 6; return; } // 사라지는데 다가오면 다시 남아 있음
        o.fade = Math.max(0, s.t / FADE);
        if (s.t <= 0) { last[s.kind] = s.key; s.o = null; s.key = null; s.mode = "wait"; s.t = 1.5 + Math.random() * 3; }
      }
    });
    SP.cast[info.mapId] = slots.filter(function (s) { return s.o; }).map(function (s) { return s.o; });
  }
  function drawPuffs(ctx, info, dt) {
    if (!puffs.length) return;
    ctx.save();
    puffs = puffs.filter(function (p) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.t > 1) return false;
      var x = p.x - info.camX, y = p.y - info.camY, r = p.r * (1 + p.t);
      ctx.globalAlpha = 0.5 * Math.sin((1 - p.t) * Math.PI * 0.5);
      ctx.fillStyle = "#1b1426"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha *= 0.5; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, Math.PI * 2); ctx.fill();
      return true;
    });
    ctx.restore();
  }

  var baseRender = R.render;
  R.render = function (ctx, dt) {
    dt = dt || 0.016;
    var info = R.getInfo(), d = M.data.maps[info.mapId], h = d && d.haunt, T = M.engine.mapTime;
    var live = h && T && T.isNight();
    if (!live) { if (on) stop(); }
    else {
      if (on !== info.mapId) { stop(); start(info.mapId, h); }
      update(info, h, Math.min(dt, 0.1));
    }
    baseRender(ctx, dt);
    if (live && !(M.engine.mapTravel && M.engine.mapTravel.busy())) drawPuffs(ctx, R.getInfo(), dt);
  };

  M.engine.mapHaunt = { slots: function () { return slots; } };
})();
