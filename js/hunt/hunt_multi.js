/**
 * 명상수련 누르기 마무리 (hunt_multi) — 빨강 · 금색을 누르는 동안 닿은 적에게 부적이 붙어 굳고, 손을 떼면 한꺼번에 다단히트
 * - 누르는 동안: 닿은 적은 부적이 붙어 그 자리에 굳음 (본체는 안 굳음). 이때는 쓰러지지 않고 마무리까지 버팀
 * - 터질 때마다 "박자를 맞힌 한 번"으로 세어, n번마다 나가는 스킬도 같이 나감 (hunt_rules.js 의 HOLD)
 * - 손을 떼면: 세상이 잠깐 멈칫 → 반의반 박마다 타 타 타 → 마지막에 쾅 (오래 튕겼을수록 여러 번: 빨강 3~8번 · 금색 3~16번)
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, W = null;
  function bind(c, f) { if (!f.bind) { f.bind = c; f.bindAt = W.t; } if (c.all.indexOf(f) < 0) c.all.push(f); }
  // 다음에 튕겨 갈 적: 아직 부적이 안 붙은 적부터. 본체는 두 번 쉬었다가 다시
  function skip(c) { return c.all.filter(function (f) { return !f.boss; }).concat(c.seen.slice(-2)); }
  function free(c) { c.all.forEach(function (f) { if (f.bind === c) f.bind = null; }); }

  function start(c) {
    var L = c.all.filter(function (f) { return !f.dead; }); if (!L.length) { free(c); return; }
    if (W.fin) blow(W.fin); // 앞의 마무리가 아직이면 바로 터뜨리고
    W.fin = { c: c, n: 0, max: Math.max(X.MULTI.min, Math.min(c.id === "gold" ? X.MULTI.gold.max : X.MULTI.max, 2 + Math.floor(c.n / 2))), q: null, hits: 0, gold: c.id === "gold" };
    H.world.ki(c.c, near(L), true); H.fx.stop(0.16); H.fx.frame("heavy", c.c); H.fx.punch(0.09); H.fx.shake(10); H.sfx.heavy(); H.buzz([30, 20, 30]);
  }
  function near(L) { return L.slice().sort(function (a, b) { return Math.hypot(a.x - W.x, a.y - W.y) - Math.hypot(b.x - W.x, b.y - W.y); }); }
  function each(F, k, last) { // 이단은 한 손씩 번갈아, 마지막은 두 손
    var c = F.c, i = 0; H.world.ki(c.c, near(c.all.filter(function (f) { return !f.dead; })), last, true); c.all.slice().forEach(function (f) {
      if (f.dead) return; var a = last ? Math.atan2(f.y - W.y, f.x - W.x) : (F.n + i) * 2.4;
      if (i < 12) H.fx.burst(f.x + (last ? 0 : Math.cos(a) * 7), f.y - f.h * 0.45 + (last ? 0 : Math.sin(a) * 7), c.c, last ? (f.boss ? 2.6 : 1.7) : f.boss ? 1.2 : 0.9, last ? a : null);
      if (last && i < 6) W.fx.push({ k: "ring", x: f.x, y: f.y - f.h * 0.4, r: f.boss ? 90 : 46, c: c.c, t: 0, max: 0.42 });
      i++; F.hits++; H.world.hurt(f, c.dmg * k, c.c, Math.cos(a), Math.sin(a), last ? "end" : "multi");
    });
  }
  function blow(F) { // 마지막 쾅
    W.fin = null; free(F.c); each(F, F.gold ? X.MULTI.gold.last : X.MULTI.last, true); if (W.over) return; if (X.HOLD.all) H.world.skill(); if (W.over) return;
    H.fx.stop(0.12); H.fx.frame("heavy", F.c.c, 0.3); H.fx.punch(0.13); H.fx.shake(F.gold ? 20 : 15); H.sfx.multiEnd(F.gold); H.buzz([50, 20, 60]);
    if (F.hits) W.fx.push({ k: "text", x: W.x, y: W.y - 96, text: F.hits + "연타!", c: F.c.c, t: 0, max: 1.1, pop: 1, big: 1 });
  }
  function step(b) {
    var F = W.fin; if (!F) return; var q = Math.floor(b * 4); if (q === F.q) return; F.q = q;
    if (!F.c.all.some(function (f) { return !f.dead; })) { W.fin = null; free(F.c); return; }
    if (++F.n > F.max) return blow(F);
    each(F, F.gold ? X.MULTI.gold.hit : X.MULTI.hit, false); if (X.HOLD.all && !W.over) H.world.skill(); H.sfx.multi(F.n, F.gold); H.fx.kick(F.n % 2 ? 1 : -1, F.n % 3 ? -0.5 : 0.6, 6 + F.n); H.fx.shake(4 + F.n); H.fx.punch(0.02 + F.n * 0.006); H.fx.frame("line", F.c.c); H.buzz(18);
  }
  H.multi = { reset: function (w) { W = w; W.fin = null; }, bind: bind, skip: skip, start: start, step: step, free: free };
})();
