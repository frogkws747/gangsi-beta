/**
 * 명상수련 백팔염주 (hunt_rosary) — 염주의 완성형: 백여덟 알 긴 염주가 둘레를 돌다가, 올가미처럼 날아가 적 무리를 감고 조임
 * - 둘레를 돌 때: 두 바퀴로 엇갈려 돌며 닿는 적을 침. 열두 번 칠 때마다 생명 +1 (지키는 술법)
 * - 네 번 맞히면 던짐: 날아가 크게 퍼졌다가 → 박자마다 조여들며 안의 적을 끌어모으고 → 네 번째 박자에 딱! 하고 터진 뒤 이단에게 돌아옴
 * - 꾹 누르는 동안(누르기 콤보): 줄째로 튀어 나가 4분의 1박마다 적에서 적으로 지그재그로 튕기며 때림. 정박에는 더 세게. 떼면 몸으로 돌아와 다시 돎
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
  // ---------- 튕김: 꾹 누르는 동안 4분의 1박마다 ----------
  function aim() { // 다음 적: 방금 맞은 적들은 빼고, 너무 붙어 있지 않은 가까운 적. 하나뿐이면 허공을 짚고 다시 그 적에게
    var L = W.foes.filter(function (f) { return K.seen(f) && Math.hypot(f.x - W.x, f.y - W.y) < X.ROSARY.far; }), last = Q.path.slice(0, Math.min(5, L.length - 1)).map(function (v) { return v.f; }), best = null, bs = 1e9, a = Q.q * 2.4;
    if (L.length < 2 && (!L.length || Q.path[0] && Q.path[0].f === L[0])) { best = L[0] || W; return { x: best.x + Math.cos(a) * 92, y: best.y + Math.sin(a) * 62, h: 26, f: null }; }
    L.forEach(function (f) { if (last.indexOf(f) >= 0) return; var d = Math.hypot(f.x - Q.x, f.y - Q.y); d = d < 55 ? 190 - d : d; if (d < bs) { bs = d; best = f; } }); return { x: best.x, y: best.y, h: best.h * 0.45, f: best };
  }
  function launch() {
    Q.x = W.x; Q.y = W.y; Q.m = "zip"; Q.q = Math.floor(K.b * 4); Q.all = []; Q.wait = 0; Q.z = 0; Q.coil = 0; Q.laps = 2; Q.mix = 1; Q.path = [{ x: W.x, y: W.y, h: 26, f: null, me: true }]; Q.from = Q.path[0]; Q.to = aim(); Q.jolt = 1; H.sfx.rosary("go"); H.fx.shake(4);
  }
  function bounce() { // 박의 4분의 1 마디에 딱 맞춰 부딪힘
    var v = Q.to, f = v.f, beat = Q.q % 4 === 0, i, a, dx = v.x - Q.from.x, dy = v.y - Q.from.y; Q.x = v.x; Q.y = v.y; Q.path.unshift(v); if (Q.path.length > 16) Q.path.pop(); Q.from = v; if (beat) Q.jolt = 1;
    if (f && !f.dead) {
      H.world.hurt(f, K.dmg("bead", X.ROSARY.zip * (beat ? X.ROSARY.beat : 1), Q.p), C, dx, dy || 1, true); if (!f.dead && !f.boss) f.stun = Math.max(f.stun || 0, 0.16); W.fx.push({ k: "wave", x: v.x, y: v.y, c: C, t: 0, max: beat ? 0.3 : 0.2, r: beat ? 52 : 28 });
      for (i = beat ? 5 : 2; i > 0; i--) { a = Math.random() * TAU; K.chip({ k: "ember", x: v.x, y: v.y, z: v.h, vx: Math.cos(a) * 130, vy: Math.sin(a) * 90, vz: 60 + Math.random() * 90, max: 0.35, hz: f.z || 0, c: "255,205,120" }); } if (beat) { H.fx.shake(4); H.fx.punch(0.014); }
    }
    H.sfx.rosary("zip", Q.q); Q.to = aim();
  }
  function zip() {
    var u = K.b * 4, i = Math.floor(u), v = Q.to, e; if (v.f && !v.f.dead) { v.x = v.f.x; v.y = v.f.y; } if (i > Q.q) { Q.q = i; bounce(); v = Q.to; }
    Q.path.forEach(function (o) { if (o.me) { o.x = W.x; o.y = W.y; } else if (o.f && !o.f.dead) { o.x = o.f.x; o.y = o.f.y; } }); e = Math.max(0, Math.min(1, u - i)); Q.x = Q.from.x + (v.x - Q.from.x) * e; Q.y = Q.from.y + (v.y - Q.from.y) * e; Q.h = Q.from.h + (v.h - Q.from.h) * e;
  }
  function strike(perfect) { if (W.over || !Q) return; Q.p = perfect; if (W.chain || Q.m === "zip") return; Q.jolt = 1; if (Q.m === "orbit" && ++Q.wait >= Math.max(2, X.ROSARY.wait - H.cards.stat("bead").num)) go(perfect); }
  function step(dt) {
    if (!Q) { if (W.over) return; Q = { m: "back", x: W.x, y: W.y, r: 0, rot: 0, laps: 2, coil: 0, z: 0, t: 0, wait: 0, jolt: 0, all: [], room: W.room, p: false }; H.fx.slow(0.7, 0.5); H.fx.frame("heavy", C); H.fx.shake(12); H.sfx.rosary("snap"); } if (W.over) { if (Q.m === "zip" || Q.m === "home") { Q.m = "orbit"; Q.x = W.x; Q.y = W.y; } return; }
    Q.jolt *= Math.exp(-dt * 6); Q.rot += dt * (1.5 + Q.jolt * 5); Q.t += dt; if (Q.room !== W.room) { Q.room = W.room; Q.m = "back"; Q.t = 0; Q.wait = 0; Q.all = []; }
    if (W.chain && Q.m !== "zip") launch(); if (Q.m === "zip") { Q.r += (home() - Q.r) * Math.min(1, dt * 10); Q.hz = W.z || 0; if (W.chain) return zip(); Q.m = "home"; Q.t = 0; Q.wait = 0; H.sfx.rosary("go"); }
    if (Q.m === "home") { Q.mix = 1 - Math.pow(Math.min(1, Q.t / 0.3), 2); Q.r += (home() - Q.r) * Math.min(1, dt * 10); if (Q.t < 0.3) return; Q.m = "orbit"; } // 줄이 몸으로 감겨 돌아옴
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
  function seat(i, cx, cy, r) { // 둘레를 돌 때 i 번째 알의 자리 [x, y, 앞인가]
    var q = i / NUM * TAU * Q.laps + Q.rot, s = Math.sin(q), lp = i / NUM * Q.laps, z = (13 + Math.sin(q + Math.floor(lp) * Math.PI + W.t * 0.8) * 8) * (1 - Q.coil) + (4 + lp * 5) * Q.coil; return [Math.round(cx + Math.cos(q) * r), Math.round(cy + s * r * SY - z), s >= 0];
  }
  function gold(big) { big.forEach(function (p) { P.light("255,215,110", p[0], p[1], 15, 0.5 + Q.jolt * 0.4); P.fx("bead_evo", P.loop("bead_evo", W.t, 8), p[0], p[1]); }); }
  function half(front) {
    var g = P.q, cx = K.ax(Q.x), cy = K.ay(Q.y) - Math.round(Q.z / P.U), r = Q.r / P.U, i, p, big = [], dim = small(front ? 1 : 0), hot = small(2); if (r < 3) return;
    for (i = 0; i < NUM; i++) { p = seat(i, cx, cy, r); if (p[2] !== front) continue; if (i % 27 === 0) big.push(p); else g.drawImage(Q.jolt > 0.45 && (i + Math.floor(W.t * 20)) % 3 === 0 ? hot : dim, p[0] - 3, p[1] - 3); } gold(big);
  }
  function string(low) { // 튕기는 줄: 머리(금빛 큰 알)부터 지나온 적들을 차례로 꿰고, 남은 알은 아직 몸을 돎. low = 바닥 그림자
    var g = P.q, V = [{ x: Q.x, y: Q.y, h: Q.h }].concat(Q.path), A = V.map(function (v) { return [K.ax(v.x), K.ay(v.y) - (low ? 0 : Math.round(v.h / P.U))]; }), n = 0, d = 0, i, a, b, l, u, x, y, p, big = [], cx = K.ax(W.x), cy = K.ay(W.y), r = Q.r / P.U, run = (K.b * 4 % 1) * 30, body = small(1), hot = small(2), m = P.ramp(C);
    if (!low && Q.m === "zip") { g.globalAlpha = 0.5; g.fillStyle = m[4]; P.line(g, A[1][0], A[1][1], A[0][0], A[0][1], 2); g.globalAlpha = 1; }
    if (low) { g.fillStyle = "#08050c"; g.globalAlpha = 0.35; }
    for (i = 0; i < NUM; i++) {
      for (; n < A.length - 1; n++) { a = A[n]; b = A[n + 1]; l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l) break; d -= l; }
      if (n < A.length - 1) { u = l ? d / l : 0; x = a[0] + (b[0] - a[0]) * u; y = a[1] + (b[1] - a[1]) * u + (low ? 0 : Math.sin(u * Math.PI) * Math.min(9, n * 2.5)); d += 5; } else { if (low) break; p = seat(i, cx, cy, r); x = p[0]; y = p[1]; } // 오래된 마디일수록 느슨하게 처짐
      if (Q.mix < 1) { p = seat(i, cx, cy, r); x = p[0] + (x - p[0]) * Q.mix; y = p[1] + (y - p[1]) * Q.mix; } x = Math.round(x); y = Math.round(y);
      if (low) g.fillRect(x - 2, y - 1, 4, 2); else if (i % 27 === 0) big.push([x, y]); else g.drawImage(Math.abs(i - run) < 3 ? hot : body, x - 3, y - 3);
    }
    g.globalAlpha = 1; if (!low) { gold(big); if (Q.m === "zip") P.light("255,215,110", A[0][0], A[0][1], 26, 0.7); }
  }
  function flying() { return !!Q && (Q.m === "zip" || Q.m === "home"); }
  H.rosary = K.add("bead", {
    reset: function (w) { W = w; Q = null; hits = 0; }, strike: strike, step: step, state: function () { return Q; },
    under: function () { if (flying()) return H.hill.up(Q.hz || 0, string.bind(null, true)); if (!Q || Q.r < 4) return; H.hill.up(Q.hz || 0, function () { var g = P.q, x = K.ax(Q.x), y = K.ay(Q.y), r = Q.r / P.U, m = P.ramp(C); g.globalAlpha = 0.45; g.fillStyle = "#08050c"; P.ring(g, x, y, r - 3, r + 2, SY); g.globalAlpha = 1; if (Q.m === "out" && Q.n) { P.light(C, x, y, Math.round(r + 8), 0.25 + Q.jolt * 0.35, SY); g.fillStyle = m[3]; P.gua(g, x, y, r * 0.55, 4, 7, -Q.rot * 0.5, SY, 1); } }); },
    over: function () { if (flying()) H.hill.up(Q.hz || 0, string.bind(null, false)); },
    stand: function (L) { if (!Q || Q.r < 4 || flying()) return; var d = Q.r * SY; L.push([Q.y - d * 0.8, function () { H.hill.up(Q.hz || 0, half.bind(null, false)); }], [Q.y + d * 0.8, function () { H.hill.up(Q.hz || 0, half.bind(null, true)); }]); },
    plain: function (g) { if (flying()) { g.strokeStyle = "#b8561f"; g.lineWidth = 5; g.beginPath(); g.moveTo(Q.x, Q.y - Q.h); Q.path.slice(0, 5).forEach(function (v) { g.lineTo(v.x, v.y - v.h); }); g.stroke(); g.fillStyle = "#ffd76e"; g.beginPath(); g.arc(Q.x, Q.y - Q.h, 9, 0, TAU); g.fill(); return; } if (!Q || Q.r < 4) return; for (var i = 0; i < NUM; i += 2) { var q = i / NUM * TAU * Q.laps + Q.rot; g.fillStyle = i % 27 < 1 ? "#ffd76e" : "#b8561f"; g.beginPath(); g.arc(Q.x + Math.cos(q) * Q.r, Q.y + Math.sin(q) * Q.r * SY - 16, i % 27 < 1 ? 8 : 4, 0, TAU); g.fill(); } }
  });
})();
