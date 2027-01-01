/**
 * 명상수련 백팔염주 (hunt_rosary) — 염주의 완성형: 백여덟 알 긴 염주가 둘레를 돌다가, 올가미처럼 날아가 적 무리를 감고 조임
 * - 둘레를 돌 때: 두 바퀴로 엇갈려 돌며 닿는 적을 침. 열두 번 칠 때마다 생명 +1 (지키는 술법)
 * - 네 번 맞히면 던짐: 날아가 크게 퍼졌다가 → 박자마다 조여들며 안의 적을 끌어모으고 → 네 번째 박자에 딱! 하고 터진 뒤 이단에게 돌아옴
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 고리 넓이 · 개수 = 던질 때까지 덜 기다림. 숫자는 hunt_rules.js 의 ROSARY
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, K = H.kit, TAU = Math.PI * 2, W = null, Q = null, hits = 0, C = X.ARTS.bead.c, NUM = 108, SY = 0.72, TIGHT = [1, 0.66, 0.4, 0.2];
  function home() { return Math.min(X.ROSARY.r * H.cards.stat("bead").size, 175); }
  function wide() { return Math.min(X.ROSARY.wide * H.cards.stat("bead").size, 185); }
  function touch(f, k) { H.world.hurt(f, K.dmg("bead", k, Q.p), C, f.x - Q.x, f.y - Q.y || 1, true); if (++hits % 12 === 0) W.hp = Math.min(W.max, W.hp + 1); }
  function go(perfect) {
    var r = wide(), s = K.spot(r, [], 0, 0.8); if (!s.f) return; Q.m = "out"; Q.b0 = Math.round(K.b); Q.n = 0; Q.p = perfect; Q.fx = W.x; Q.fy = W.y; Q.tx = s.x; Q.ty = s.y; Q.R = r; Q.all = []; H.sfx.rosary("go"); H.fx.shake(3);
  }
  function tighten(n) { // 박자마다: 1 = 떨어져 에워쌈 · 2, 3 = 조임 · 4 = 딱
    Q.n = n; Q.x = Q.tx; Q.y = Q.ty; if (n === 1) K.near(Q.x, Q.y, Q.R, function (f) { if (K.light(f)) Q.all.push(f); });
    if (n < 4) { H.sfx.rosary("tight", n); H.fx.shake(3 + n); Q.jolt = 1; K.near(Q.x, Q.y, Q.R * (n === 1 ? 1 : 0.8), function (f) { H.world.hurt(f, K.dmg("bead", X.ROSARY.squeeze, Q.p), C, 0, 0, true); }); return; }
    var i, a, c = 0; H.sfx.rosary("snap"); H.fx.stop(0.07); H.fx.shake(12); H.fx.punch(0.05); H.fx.frame("line", C); H.buzz([26, 14, 36]); W.fx.push({ k: "wave", x: Q.x, y: Q.y, c: C, t: 0, max: 0.4, r: Q.R });
    for (i = 0; i < 40; i++) { a = i * 2.4; c = 60 + Math.random() * 260; K.chip({ k: "bead", x: Q.x, y: Q.y, z: 8 + Math.random() * 30, vx: Math.cos(a) * c, vy: Math.sin(a) * c * 0.7, vz: 80 + Math.random() * 180, max: 0.45 + Math.random() * 0.4, hz: Q.hz, i: i }); }
    c = 0; K.near(Q.x, Q.y, Q.R * 0.85, function (f) { c++; f.stun = 0; H.world.hurt(f, K.dmg("bead", X.ROSARY.snap, Q.p), C, f.x - Q.x, f.y - Q.y || 1, true); }); if (c > 6) K.say(Q.x, Q.y - 70, c + "마리 묶음!", "255,214,140");
    Q.m = "back"; Q.t = 0; Q.wait = 0; Q.all = [];
  }
  function strike(perfect) { if (W.over || !Q) return; Q.jolt = 1; Q.p = perfect; if (Q.m === "orbit" && ++Q.wait >= Math.max(2, X.ROSARY.wait - H.cards.stat("bead").num)) go(perfect); }
  function step(dt) {
    if (!Q) { if (W.over) return; Q = { m: "back", x: W.x, y: W.y, r: 0, rot: 0, laps: 2, coil: 0, z: 0, t: 0, wait: 0, jolt: 0, all: [], room: W.room, p: false }; H.fx.slow(0.7, 0.5); H.fx.frame("heavy", C); H.fx.shake(12); H.sfx.rosary("snap"); } if (W.over) return;
    Q.jolt *= Math.exp(-dt * 6); Q.rot += dt * (1.5 + Q.jolt * 5); Q.t += dt; if (Q.room !== W.room) { Q.room = W.room; Q.m = "back"; Q.t = 0; Q.wait = 0; Q.all = []; }
    var k = 1 - Math.exp(-dt * 13), u, r = Q.r, lp = 2, co = 0;
    if (Q.m === "out") {
      u = K.b - Q.b0; if (u < 1) { u = Math.max(0, u); var e = u * u * (3 - 2 * u); Q.x = Q.fx + (Q.tx - Q.fx) * e; Q.y = Q.fy + (Q.ty - Q.fy) * e; Q.z = Math.sin(u * Math.PI) * 46; r = u < 0.5 ? 40 : Q.R; K.lift(Q, dt); }
      else { Q.z *= Math.exp(-dt * 20); if (Math.floor(u) > Q.n) { tighten(Math.floor(u)); if (Q.m !== "out") return; } r = Q.R * TIGHT[Q.n - 1]; lp = [2, 3, 4.5, 7][Q.n - 1]; co = Q.n > 1 ? 1 : 0.4; }
      Q.all = Q.all.filter(function (f) { return !f.dead && !f.bind; }); Q.all.forEach(function (f, i) { var dx = f.x - Q.x, dy = f.y - Q.y, d = Math.hypot(dx, dy / SY) || 1, m = Math.max(6, Q.r * (0.35 + 0.5 * (i * 0.618 % 1))); f.vx = f.vy = 0; f.stun = Math.max(f.stun || 0, 0.15); if (d > m) { f.x -= dx * (1 - m / d) * Math.min(1, dt * 12); f.y -= dy * (1 - m / d) * Math.min(1, dt * 12); } });
    } else {
      Q.x = W.x; Q.y = W.y; Q.z = 0; Q.hz = W.z || 0; r = home() * (1 + Q.jolt * 0.06); if (Q.m === "back" && Q.t > 0.45) Q.m = "orbit"; if (Q.m === "back" && Q.t < 0.05) { Q.r = 0; Q.laps = 2; Q.coil = 0; }
      W.foes.slice().forEach(function (f) { if (f.dead || f.born < 0.1 || f.bt > W.t || W.over) return; var d = Math.hypot(f.x - Q.x, (f.y - Q.y) / SY * 0.9); if (Math.abs(d - Q.r) < 17 + f.r * 0.8) { f.bt = W.t + 0.45; touch(f, X.ROSARY.k); } });
    }
    Q.r += (r - Q.r) * k; Q.laps += (lp - Q.laps) * k; Q.coil += (co - Q.coil) * k;
  }
  function small(v) { // 나무 구슬 한 알 (7도트): v = 어두운 쪽(뒤) · 밝은 쪽(앞) · 번쩍
    return P.paint("bead108" + v, 7, 7, function (g) { var T = [["#1c0907", "#3c140c", "#662512", "#8e3d1c", "#b8642e"], ["#2a0d08", "#6a2412", "#a8441c", "#e07a30", "#ffe2a8"], ["#7a3a12", "#d07a2a", "#ffb850", "#ffe6a0", "#ffffff"]][v], x, y, d, s; for (y = 0; y < 7; y++) for (x = 0; x < 7; x++) { d = Math.hypot(x - 3, y - 3); if (d > 3.3) continue; s = (x - 2) + (y - 2); g.fillStyle = d > 2.5 ? T[0] : s <= 0 && x < 3 && y < 3 ? T[4] : s < 2 ? T[3] : s < 4 ? T[2] : T[1]; g.fillRect(x, y, 1, 1); } });
  }
  K.beadArt = small;
  function half(front) {
    var g = P.q, cx = K.ax(Q.x), cy = K.ay(Q.y) - Math.round(Q.z / P.U), r = Q.r / P.U, i, q, s, x, y, z, lp, big = [], dim = small(front ? 1 : 0), hot = small(2); if (r < 3) return;
    for (i = 0; i < NUM; i++) {
      q = i / NUM * TAU * Q.laps + Q.rot; s = Math.sin(q); if (s >= 0 !== front) continue; lp = i / NUM * Q.laps; z = (13 + Math.sin(q * 1 + Math.floor(lp) * Math.PI + W.t * 0.8) * 8) * (1 - Q.coil) + (4 + lp * 5) * Q.coil;
      x = Math.round(cx + Math.cos(q) * r); y = Math.round(cy + s * r * SY - z); if (i % 27 === 0) big.push([x, y]); else g.drawImage(Q.jolt > 0.45 && (i + Math.floor(W.t * 20)) % 3 === 0 ? hot : dim, x - 3, y - 3);
    }
    big.forEach(function (p) { P.light("255,215,110", p[0], p[1], 15, 0.5 + Q.jolt * 0.4); P.fx("bead_evo", P.loop("bead_evo", W.t, 8), p[0], p[1]); });
  }
  H.rosary = K.add("bead", {
    reset: function (w) { W = w; Q = null; hits = 0; }, strike: strike, step: step, state: function () { return Q; },
    under: function () { if (!Q || Q.r < 4) return; H.hill.up(Q.hz || 0, function () { var g = P.q, x = K.ax(Q.x), y = K.ay(Q.y), r = Q.r / P.U, m = P.ramp(C); g.globalAlpha = 0.45; g.fillStyle = "#08050c"; P.ring(g, x, y, r - 3, r + 2, SY); g.globalAlpha = 1; if (Q.m === "out" && Q.n) { P.light(C, x, y, Math.round(r + 8), 0.25 + Q.jolt * 0.35, SY); g.fillStyle = m[3]; P.gua(g, x, y, r * 0.55, 4, 7, -Q.rot * 0.5, SY, 1); } }); },
    stand: function (L) { if (!Q || Q.r < 4) return; var d = Q.r * SY; L.push([Q.y - d * 0.8, function () { H.hill.up(Q.hz || 0, half.bind(null, false)); }], [Q.y + d * 0.8, function () { H.hill.up(Q.hz || 0, half.bind(null, true)); }]); },
    plain: function (g) { if (!Q || Q.r < 4) return; for (var i = 0; i < NUM; i += 2) { var q = i / NUM * TAU * Q.laps + Q.rot; g.fillStyle = i % 27 < 1 ? "#ffd76e" : "#b8561f"; g.beginPath(); g.arc(Q.x + Math.cos(q) * Q.r, Q.y + Math.sin(q) * Q.r * SY - 16, i % 27 < 1 ? 8 : 4, 0, TAU); g.fill(); } }
  });
})();
