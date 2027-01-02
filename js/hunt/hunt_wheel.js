/**
 * 명상수련 업화륜 (hunt_wheel) — 화염진의 완성형: 불타는 태극 레코드판 셋이 이단 둘레를 굴러다니며 태움
 * - 박자를 맞힐 때마다 셋이 한 칸씩(둘레의 3분의 1) 휙 굴러가며 지나간 자리에 불길을 남김. 판에 닿은 적은 크게, 안쪽 바닥의 적은 조금 아픔
 * - 네 번째마다 판을 긁듯(스크래치) 셋이 밖으로 크게 벌어졌다 돌아오고, 둘레에 불기둥이 솟음
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 도는 넓이 · 빠르기 = 불기둥이 더 자주. 숫자는 hunt_rules.js 의 WHEEL
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, K = H.kit, TAU = Math.PI * 2, W = null, N = 3, a = 0, to = 0, out = 0, n = 0, t = 0, heat = 0, rise = 0, TR = [], last = [], C = X.ARTS.fire.c, SY = 0.72;
  function R() { return Math.min(X.WHEEL.r * H.cards.stat("fire").size, 185); }
  function pos(i) { var q = a + i / N * TAU, r = R() * (1 + 0.55 * Math.sin(Math.min(1, out) * Math.PI)) * Math.min(1, rise * 2); return { q: q, x: W.x + Math.cos(q) * r, y: W.y + 4 + Math.sin(q) * r * SY }; }
  function flame(x, y, z, wait) { if (TR.length > 46) TR.shift(); TR.push({ x: x, y: y, z: z, t: -(wait || 0), f: Math.random() < 0.5 }); }
  function strike(perfect) {
    if (W.over || rise < 0.3) return; n++; to += TAU / N; heat = 1; var d = K.dmg("fire", X.WHEEL.floor, perfect), r = R(), i, q, big = n >= Math.max(2, Math.round(X.WHEEL.every / H.cards.stat("fire").spd));
    K.near(W.x, W.y, r, function (f) { H.world.hurt(f, d, C, f.x - W.x, f.y - W.y, true); H.arts.mark(f, "fire", d); });
    if (!big) { H.sfx.wheel("go", n % 4); return; }
    n = 0; out = 0.001; H.sfx.wheel("scratch"); H.fx.shake(9); H.fx.punch(0.04); H.buzz(26); H.fx.frame("line", C); d = K.dmg("fire", X.WHEEL.pillar, perfect);
    for (i = 0; i < 14; i++) { q = i / 14 * TAU; flame(W.x + Math.cos(q) * r * 1.5, W.y + 6 + Math.sin(q) * r * 1.5 * SY, 1.15, 0.1 + i % 3 * 0.04); }
    K.near(W.x, W.y, r * 1.6, function (f) { H.world.hurt(f, d, C, f.x - W.x, f.y - W.y, true); H.arts.mark(f, "fire", d); });
  }
  function step(dt) {
    TR = TR.filter(function (f) { return (f.t += dt) < 0.62; }); if (W.over) return; if (!t) { H.fx.slow(0.7, 0.5); H.fx.frame("heavy", C); H.fx.shake(14); H.sfx.wheel("scratch"); }
    t += dt; rise = Math.min(1, t * 1.6); heat *= Math.exp(-dt * 5); if (out) { out += dt / 0.55; if (out >= 1) out = 0; } to += dt * 0.5; a += (to - a) * (1 - Math.exp(-dt * 9));
    var i, p, l, d = K.dmg("fire", X.WHEEL.k);
    for (i = 0; i < N; i++) { p = pos(i); l = last[i] || (last[i] = { x: p.x, y: p.y, d: 0, s: 0, v: 1 }); var m = Math.hypot(p.x - l.x, p.y - l.y), dx = p.x - l.x; l.x = p.x; l.y = p.y; if (m > 120) continue; l.s += m; l.d += m * (dx < 0 ? -1 : 1); if (Math.abs(dx) > 0.05) l.v = dx;
      if (l.s > 34) { l.s = 0; flame(p.x, p.y, 0.5 + Math.random() * 0.2); } if (Math.random() < dt * 14) K.chip({ k: "ember", x: p.x + (Math.random() - 0.5) * 50, y: p.y, z: 10 + Math.random() * 40, vz: 50 + Math.random() * 60, vx: -dx * 9, c: C, max: 0.5 });
      K.near(p.x, p.y, 34, function (f) { if (f.wh > W.t) return; f.wh = W.t + 0.34; H.world.hurt(f, d, C, f.x - W.x, f.y - W.y, true); H.arts.mark(f, "fire", d); });
    }
  }
  // 바닥의 큰 판: 홈(가는 고리)과 돌아가는 윤기 두 줄. 열두 장을 만들어 두고 돌려 씀
  function disc(r, k) {
    var w = r * 2 + 2, h = Math.ceil(r * SY) * 2 + 2; return P.paint("lp" + r + "/" + k, w, h, function (g) {
      var I = g.createImageData(w, h), D = I.data, x, y, p, rot = k / 12 * Math.PI; for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        var u = x + 0.5 - w / 2, v = (y + 0.5 - h / 2) / SY, d = Math.hypot(u, v), c, al; if (d > r || d < r * 0.2) continue; var s = Math.pow(Math.abs(Math.cos(Math.atan2(v, u) - rot)), 14), gr = Math.floor(d) % 7 === 0, edge = d > r - 2.2; p = (y * w + x) * 4;
        if (edge) { c = [255, 130, 50]; al = 210; } else if (gr) { c = s > 0.5 ? [255, 190, 110] : [150, 62, 40]; al = s > 0.5 ? 190 : 105; } else if (s > 0.35 && (x + y & 1)) { c = [190, 84, 46]; al = 90 + 70 * (s > 0.75); } else { c = [22, 8, 18]; al = 92; }
        D[p] = c[0]; D[p + 1] = c[1]; D[p + 2] = c[2]; D[p + 3] = al;
      } g.putImageData(I, 0, 0); });
  }
  function one(i) {
    var p = pos(i), l = last[i]; if (!l) return null; return [p.y, function () { H.hill.up(W.z || 0, function () {
      var g = P.q, x = K.ax(p.x), y = K.ay(p.y), f = ((Math.floor(-l.d / P.U / 25 / TAU * 32) % 8) + 8) % 8, w = Math.max(0.34, Math.abs(Math.sin(p.q))), hop = Math.round(heat * 5), im = P.img("evo"), c = K.cell("wheel", f), W0 = Math.round(58 * w), flip = l.v > 0 ? -1 : 1; // 옆으로 구를 때는 둥글게, 위아래로 구를 때는 얇게 보임
      P.shadow(x, y, Math.max(8, W0 >> 1)); P.light(C, x, y - 26, 46, 0.45 + heat * 0.35); g.globalAlpha = p.y > W.y && Math.abs(p.x - W.x) < 46 && p.y - W.y < 60 ? 0.7 : 1; g.save(); g.translate(x, y - 27 - hop); g.scale(flip, 1); g.drawImage(im, c[0], c[1], c[2], c[3], Math.round((c[4] - 29) * w), c[5] - 29, Math.max(1, Math.round(c[2] * w)), c[3]); g.restore(); g.globalAlpha = 1;
    }); }];
  }
  H.warm.add("fire", function () { var A = [], k, r = Math.round(R() / P.U); for (k = 0; k < 12; k++) A.push(disc.bind(null, r, k)); return A; });
  H.wheel = K.add("fire", {
    reset: function (w) { W = w; a = to = -Math.PI / 2; out = n = t = heat = rise = 0; TR = []; last = []; }, strike: strike, step: step, state: function () { return t ? { x: W.x, y: W.y, n: n, out: out, R: R() } : null; },
    under: function () { var r = Math.round(R() / P.U * rise), g = P.q; if (r < 12) return; H.hill.up(W.z || 0, function () { var m = disc(r, Math.floor(W.t * 9 + a * 2) % 12); P.light(C, K.ax(W.x), K.ay(W.y + 4), r + 10, 0.16 + heat * 0.3, SY); g.globalAlpha = 0.8; g.drawImage(m, K.ax(W.x) - (m.width >> 1), K.ay(W.y + 4) - (m.height >> 1)); g.globalAlpha = 1; }); },
    stand: function (L) {
      for (var i = 0; i < N; i++) { var q = one(i); if (q) L.push(q); }
      TR.forEach(function (f) { if (f.t < 0) return; L.push([f.y - 2, H.hill.lifted(function () { P.fx("fire_evo", P.at("fire_evo", f.t / 0.62), K.ax(f.x), K.ay(f.y), true, f.z, f.f); }).bind(null, f)]); });
    },
    plain: function (g) { for (var i = 0; i < N; i++) { var p = pos(i); g.fillStyle = "#1a0a14"; g.strokeStyle = "#ff8a30"; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y - 36, 32, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#d8362c"; g.beginPath(); g.arc(p.x, p.y - 36, 12, a * 3, a * 3 + Math.PI); g.fill(); g.fillStyle = "#f4ead0"; g.beginPath(); g.arc(p.x, p.y - 36, 12, a * 3 + Math.PI, a * 3 + TAU); g.fill(); } }
  });
})();
