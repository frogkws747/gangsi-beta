/**
 * 명상수련 설화만개 (hunt_lotus) — 얼음꽃의 완성형: 적이 몰린 바닥에 큰 얼음 연꽃이 피어 적을 얼리고, 다음 박자에 와장창 깨짐
 * - 세 번 맞힐 때마다 한 번 핌. 피는 동안 꽃잎 안의 적은 얼어서 못 움직임 (본체와 봉인 대장은 느려지기만)
 * - 반 박 뒤 꽃에 금이 가고, 다음 박자에 깨지며 얼음 조각이 사방으로 튐
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 꽃의 넓이 · 개수 = 같이 피는 꽃 (셋까지, 그다음은 피해). 숫자는 hunt_rules.js 의 LOTUS
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, K = H.kit, TAU = Math.PI * 2, W = null, L = [], RING = [], n = 0, born = false, C = X.ARTS.ice.c;
  function R() { return Math.min(X.LOTUS.r * H.cards.stat("ice").size, 190); }
  function bloom(perfect) {
    var S = H.cards.stat("ice"), m = 1 + Math.min(2, S.num), i, s, r = R(), d = K.dmg("ice", X.LOTUS.cold, perfect), not = L.slice();
    for (i = 0; i < m; i++) {
      s = K.spot(r, not, 0, 0.78); if (i && !s.f) break; s = { x: s.x, y: s.y, r: r, b0: Math.round(K.b), t: -i * 0.06, all: [], p: perfect, flip: Math.random() < 0.5, more: 1 + 0.12 * Math.max(0, S.num - 2) }; L.push(s); not.push(s); K.lift(s, 0);
      K.near(s.x, s.y, r, function (f) { H.world.hurt(f, d, C, 0, 0, true); H.arts.mark(f, "ice", d * 1.4); if (!f.dead && K.light(f)) { s.all.push(f); f.vx = f.vy = 0; } });
    }
    H.sfx.lotus("bloom"); H.fx.shake(3);
  }
  function smash(s) {
    var r = s.r, d = K.dmg("ice", X.LOTUS.k, s.p) * s.more, i, a, v, hit = 0; RING.push({ x: s.x, y: s.y, r: r * 1.25, t: 0 });
    (P.on ? K.cut("lotus", 7, 7) : []).forEach(function (q, j) { v = 1.1 + Math.random() * 1.9; K.chip({ k: "cut", im: q[2], x: s.x + q[0] * P.U * (s.flip ? -1 : 1), y: s.y + 14, z: 8 - q[1], vx: q[0] * (s.flip ? -1 : 1) * v + (Math.random() - 0.5) * 50, vy: (j % 5 - 2) * 26, vz: 40 - q[1] * 1.6 + Math.random() * 110, w: (4 + Math.random() * 9) * (j & 1 ? 1 : -1), a: 0, max: 0.55 + Math.random() * 0.4, hz: s.hz }); });
    for (i = 0; i < 16; i++) { a = i * 2.4; v = 60 + Math.random() * 230; K.chip({ k: "ice", x: s.x + Math.cos(a) * r * 0.5 * Math.sqrt(i / 16), y: s.y + Math.sin(a) * r * 0.3 * Math.sqrt(i / 16), z: 6 + Math.random() * 44, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: 50 + Math.random() * 190, max: 0.5 + Math.random() * 0.5, hz: s.hz }); }
    K.near(s.x, s.y, r, function (f) { hit++; if (!f.boss) f.stun = 0; H.world.hurt(f, d, C, f.x - s.x, f.y - s.y || 1, true); });
    H.sfx.lotus("smash"); H.fx.shake(hit ? 8 : 4); H.fx.frame("line", C); if (hit > 2) { H.fx.stop(0.05); H.fx.punch(0.03); H.buzz(24); } if (hit > 7) K.say(s.x, s.y - 90, hit + "마리 와장창!", "190,240,255");
  }
  H.warm.add("ice", function () { return [function () { K.cut("lotus", 7, 7); }, function () { P.glow("120,210,255", Math.round(Math.round(R() / P.U) * 1.1), 0.7); P.glow("200,245,255", 60); }, function () { P.art.waves(R() * 1.25 / P.U, "150,225,255", 0.75, false); }].concat(K.bits("ice", 5)); });
  H.lotus = K.add("ice", {
    reset: function (w) { W = w; L = []; RING = []; n = 0; born = false; }, state: function () { return L; },
    strike: function (perfect) { if (W.over) return; n++; if (n >= X.LOTUS.every) { n = 0; bloom(perfect); } },
    step: function (dt) {
      RING = RING.filter(function (r) { return (r.t += dt) < 0.4; }); if (W.over) { L = []; return; }
      if (!born) { born = true; H.fx.slow(0.6, 0.5); H.fx.frame("heavy", C); H.fx.shake(12); n = 0; bloom(true); }
      L = L.filter(function (s) { s.t += dt; K.lift(s, dt); s.all.forEach(function (f) { if (!f.dead && !f.bind) { f.stun = Math.max(f.stun || 0, 0.12); f.slow = Math.max(f.slow || 0, W.t + 0.6); } }); if (K.b < s.b0 + 1) return true; smash(s); return false; });
    },
    under: function () { // 서리 낀 바닥 · 깨질 때의 물결
      var g = P.q, m = P.ramp("108,198,245"); L.forEach(function (s) { H.hill.up(s.hz || 0, function () { var x = K.ax(s.x), y = K.ay(s.y), r = s.r / P.U * Math.min(1, Math.max(0, s.t) * 5), i, a, q; if (r < 4) return; P.light("120,210,255", x, y, Math.round(r * 1.1), 0.4, 0.7); for (i = 0; i < 14; i++) { a = i * 2.4; q = r * (0.75 + (i * 0.37 % 1) * 0.4); g.fillStyle = m[i % 3 ? 3 : 5]; P.line(g, x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.28, x + Math.cos(a) * q, y + Math.sin(a) * q * 0.7); P.line(g, x + Math.cos(a) * q * 0.8, y + Math.sin(a) * q * 0.56, x + Math.cos(a + 0.16) * q * 0.95, y + Math.sin(a + 0.16) * q * 0.66); } }); });
      RING.forEach(H.hill.lifted(function (r) { P.art.wave(K.ax(r.x), K.ay(r.y), r.r / P.U, r.t / 0.4, "150,225,255", 0.75, false); }));
    },
    stand: function (Q) {
      L.forEach(function (s) {
        if (s.t < 0) return; var u = K.b - s.b0, f = s.t < 0.24 ? Math.min(4, Math.floor(s.t / 0.05)) : u > 0.78 ? 7 : u > 0.5 ? 6 : 5, x = 0, y = 0, z = Math.max(1, Math.round(s.r / X.LOTUS.r * 4) / 4), jig = u > 0.78 ? (Math.floor(W.t * 40) & 1) * 2 - 1 : 0;
        function at() { x = K.ax(s.x) + jig; y = K.ay(s.y); }
        Q.push([s.y - 34, function () { H.hill.up(s.hz || 0, function () { at(); P.q.globalAlpha = K.veil(s.x, s.y + 30, 90, 100); K.pic("lotus", f, x, y, { flip: s.flip, z: z }); P.q.globalAlpha = 1; if (f > 5) P.light("200,245,255", x, y - 20, 60, f > 6 ? 0.6 : 0.3); }); }]);
        Q.push([s.y + 22, function () { H.hill.up(s.hz || 0, function () { at(); P.q.globalAlpha = K.veil(s.x, s.y + 30, 90, 60); K.low("lotus", f, x, y, 2, s.flip, z); P.q.globalAlpha = 1; }); }]);
      });
    },
    plain: function (g) { L.forEach(function (s) { var k = Math.min(1, s.t * 5), i; g.fillStyle = "rgba(150,220,255,0.6)"; g.strokeStyle = "#e8fbff"; g.lineWidth = 2; for (i = 0; i < 9; i++) { var a = i / 9 * TAU; g.beginPath(); g.moveTo(s.x, s.y); g.quadraticCurveTo(s.x + Math.cos(a - 0.3) * s.r * 0.7 * k, s.y + Math.sin(a - 0.3) * s.r * 0.5 * k, s.x + Math.cos(a) * s.r * k, s.y + Math.sin(a) * s.r * 0.7 * k); g.quadraticCurveTo(s.x + Math.cos(a + 0.3) * s.r * 0.7 * k, s.y + Math.sin(a + 0.3) * s.r * 0.5 * k, s.x, s.y); g.fill(); g.stroke(); } }); }
  });
})();
