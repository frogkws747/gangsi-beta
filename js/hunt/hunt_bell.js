/**
 * 명상수련 구천대종 (hunt_bell) — 범종의 완성형: 하늘에서 커다란 우리 범종이 떨어져 적을 덮고, 박자를 맞힐 때마다 울림
 * - 떨어짐(한 박): 그늘이 커지다가 박자에 맞춰 쿵. 밑에 있던 적은 종 안에 갇힘 (봉인 대장과 본체는 안 갇히고 옆에서 맞음)
 * - 울림(HOLD 박): 나무 당목이 박자마다 종을 침 → 박자를 맞혔으면 소리 물결이 퍼지며 적을 밀어내고 날아오는 탄을 지움. 갇힌 적은 더 아픔
 * - 다 울리면 하늘로 올라갔다가, 조금 뒤 적이 몰린 다른 곳에 다시 떨어짐
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 소리가 닿는 넓이 · 빠르기 = 다시 떨어질 때까지. 숫자는 hunt_rules.js 의 BELL
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, K = H.kit, TAU = Math.PI * 2, W = null, BL = null, RING = [], CR = [], C = X.ARTS.bell.c, SKY = 400, UP = 0.45;
  function reach() { return Math.min(X.BELL.wave * H.cards.stat("bell").size, 330); }
  function fall() {
    var r = X.BELL.r, s = K.spot(r * 1.4, [], 104), f = s.f; if (f && (f.boss || f.mob)) { s.x = f.x + (f.x > W.x ? 1 : -1) * (f.r + r * 0.9); s.y = f.y + 6; if (Math.abs(s.x - W.x) > H.view.w / 2 - 50) s.x = f.x - (f.x > W.x ? 1 : -1) * (f.r + r * 0.9); } // 큰 것은 덮지 않고 바로 옆에 떨어짐
    BL = { m: "fall", x: s.x, y: s.y, b0: Math.round(K.b), n: 0, wait: 0, sway: 0, lit: 0, sq: 0, all: [], room: W.room, t: 0, side: s.x > W.x ? -1 : 1 }; if (Math.abs(s.y - W.y) < 90 && Math.abs(s.x - W.x) < 190) BL.side *= -1; H.sfx.bell("fall");
  }
  function land() {
    var r = X.BELL.r * 1.5, d = K.dmg("bell", X.BELL.drop), i, a, n = 0; BL.m = "on"; BL.lit = 0.18; BL.sq = 1; BL.sway = 0; CR = []; BL.hz = undefined; K.lift(BL, 0);
    for (i = 0; i < 11; i++) { a = (i + Math.random() * 0.7) / 11 * TAU; CR.push([a, 46 + Math.random() * 34, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.8]); }
    for (i = 0; i < 22; i++) { a = i / 22 * TAU; K.chip({ k: "dust", x: BL.x + Math.cos(a) * 60, y: BL.y + Math.sin(a) * 30, vx: Math.cos(a) * (70 + i * 31 % 60), vy: Math.sin(a) * 50, vz: 12, max: 0.6, hz: BL.hz }); }
    RING.push({ x: BL.x, y: BL.y, r: r * 1.5, t: 0, big: 1 }); H.fx.stop(0.1); H.fx.frame("heavy", C); H.fx.punch(0.08); H.fx.shake(17); H.fx.kick(0, 1, 10); H.sfx.bell("land"); H.buzz([45, 20, 60]);
    K.near(BL.x, BL.y, r, function (f) { n++; H.world.hurt(f, d, C, f.x - BL.x, f.y - BL.y || 1, true); if (!f.dead && K.light(f) && Math.hypot(f.x - BL.x, (f.y - BL.y) * 1.2) < X.BELL.r + 14) BL.all.push(f); });
    if (n > 5) K.say(BL.x, BL.y - 130, "쿵!", C);
  }
  function toll(perfect) { // 댕: 소리 물결
    var R = reach(), d = K.dmg("bell", X.BELL.k, perfect), big = ++BL.n % 4 === 0; BL.lit = 0.16; BL.sway = BL.t; BL.amp = big ? 1.5 : 1; BL.sq = 0.5;
    RING.push({ x: BL.x, y: BL.y, r: R, t: 0, big: big }); if (RING.length > 8) RING.shift(); H.fx.shake(big ? 7 : 3); if (big) H.fx.punch(0.025); H.sfx.bell("toll", BL.n, big);
    K.near(BL.x, BL.y, R, function (f) { var held = BL.all.indexOf(f) >= 0; H.world.hurt(f, d * (held ? X.BELL.held : 1) * (big ? 1.5 : 1), C, f.x - BL.x, f.y - BL.y || 1, true); if (!f.boss && !held) { f.vx *= 2; f.vy *= 2; f.stun = Math.max(f.stun || 0, big ? 0.35 : 0.15); } });
    W.bad = W.bad.filter(function (b) { if (Math.hypot(b.x - BL.x, b.y - BL.y) > R) return true; K.chip({ k: "ember", x: b.x, y: b.y + 20, z: 14, vz: 60, c: C, max: 0.4 }); return false; });
  }
  function strike(perfect) { if (!BL || W.over) return; if (BL.m === "on") toll(perfect); else if (BL.m === "rest" && (BL.wait += H.cards.stat("bell").spd) >= X.BELL.rest) fall(); }
  function step(dt) {
    RING = RING.filter(function (r) { return (r.t += dt) < 0.5; });
    if (!BL) { if (W.over) return; H.fx.slow(0.95, 0.5); fall(); } if (W.over) return;
    if (BL.room !== W.room) { BL = { m: "rest", wait: X.BELL.rest - 1, x: 0, y: 0, all: [], room: W.room, t: 0 }; return; }
    BL.t += dt; BL.lit = Math.max(0, BL.lit - dt); BL.sq *= Math.exp(-dt * 9); if (BL.m !== "rest") K.lift(BL, dt); var u = K.b - BL.b0;
    if (BL.m === "fall" && u >= 1) land();
    else if (BL.m === "on") {
      BL.all = BL.all.filter(function (f) { return !f.dead; }); BL.all.forEach(function (f, i) { var tx = BL.x + ((i * 0.618 % 1) - 0.5) * 50, ty = BL.y - 8 - (i * 0.37 % 1) * 16; f.x += (tx - f.x) * Math.min(1, dt * 9); f.y += (ty - f.y) * Math.min(1, dt * 9); f.vx = f.vy = 0; f.stun = 0.15; });
      if (u >= 1 + X.BELL.hold) { BL.m = "up"; BL.t = 0; H.sfx.bell("up"); BL.all.forEach(function (f, i) { f.vx = Math.cos(i * 2.4) * 160; f.vy = Math.sin(i * 2.4) * 110; f.stun = 0.5; }); BL.all = []; }
    } else if (BL.m === "up" && BL.t > UP) { BL.m = "rest"; BL.wait = 0; }
  }

  // ---------- 그림 ----------
  function log() { // 당목: 나무 통나무와 쇠테
    return P.paint("bell_log", 40, 13, function (g) { [["#120a08", 1, 0, 38, 13], ["#120a08", 0, 2, 40, 9], ["#4a2a16", 1, 1, 38, 11], ["#7a4a26", 1, 2, 38, 7], ["#a8713c", 2, 2, 36, 3], ["#d09a58", 4, 3, 20, 1], ["#5c3419", 9, 6, 15, 1], ["#5c3419", 20, 8, 12, 1], ["#2a2830", 5, 0, 4, 13], ["#7f8296", 5, 2, 4, 3], ["#2a2830", 30, 0, 4, 13], ["#7f8296", 30, 2, 4, 3], ["#e0b070", 0, 3, 2, 7], ["#8a5a30", 0, 5, 1, 3]].forEach(function (r) { g.fillStyle = r[0]; g.fillRect(r[1], r[2], r[3], r[4]); }); });
  }
  function pull() { var p = ((K.b % 1) + 1) % 1; return p < 0.14 ? p / 0.14 * 0.45 : p < 0.62 ? 0.45 + 0.55 * Math.sin((p - 0.14) / 0.48 * Math.PI / 2) : 1 - Math.pow((p - 0.62) / 0.38, 2.4); } // 박자에 딱 맞춰 종에 닿음
  function body() {
    var x = K.ax(BL.x), y = K.ay(BL.y), u = K.b - BL.b0, z = 0, g = P.q, sw = 2, k, i, side = BL.side, a = K.veil(BL.x, BL.y, 56, 150);
    if (BL.m === "fall") { k = Math.max(0, (u - 0.5) / 0.5); if (u < 0.45) return; z = Math.round(SKY * (1 - k * k)); } else if (BL.m === "up") { k = BL.t / UP; z = Math.round(SKY * k * k); }
    if (BL.sway && BL.m === "on") { k = BL.t - BL.sway; sw = Math.max(0, Math.min(4, Math.round(2 + side * -2.3 * BL.amp * Math.sin(k * 13) * Math.exp(-k * 3.2)))); }
    g.globalAlpha = a; if (BL.m === "fall") { g.globalAlpha = 0.35; g.fillStyle = "#ffe7a0"; for (i = 0; i < 9; i++) g.fillRect(x - 34 + i * 8, y - z - 175 - i * 37 % 50, 2, 70); g.globalAlpha = 1; }
    K.pic("bell", sw + (BL.lit > 0 ? 5 : 0), x, y - z + Math.round(BL.sq * 2)); if (BL.lit > 0) P.light("255,214,120", x, y - z - 50, 74, 0.55);
    if (BL.m === "on" && u > 1.2 || BL.m === "up") { // 당목: 화면 가운데 쪽(이단이 가까우면 그 반대쪽)에서 종의 당좌 높이를 침. 쇠사슬은 하늘로 사라짐
      k = BL.m === "up" ? 1 : pull() * Math.min(1, (u - 1.2) * 3); var lx = x + side * (37 + Math.round(24 * k)) - (side < 0 ? 40 : 0), ly = y - 38 - z - Math.round(5 * k); if (u < 1.6 && BL.m === "on") g.globalAlpha = a * Math.max(0, (u - 1.2) / 0.4);
      g.fillStyle = "#6c6f84"; for (i = 0; i < 15; i++) { g.globalAlpha = a * Math.max(0, 1 - i / 15); [7, 32].forEach(function (q) { g.fillRect(lx + q - (i & 1), ly - 4 - i * 5, 2 - (i & 1) + 1, 4); }); } g.globalAlpha = a; if (side < 0) { g.save(); g.translate(lx + 40, ly); g.scale(-1, 1); g.drawImage(log(), 0, 0); g.restore(); } else g.drawImage(log(), lx, ly);
      if (k < 0.12 && BL.lit > 0) P.fx("hit_gold", 1, x + side * 37, ly + 6);
    }
    g.globalAlpha = 1;
  }
  H.bell = K.add("bell", {
    reset: function (w) { W = w; BL = null; RING = []; CR = []; }, strike: strike, step: step, state: function () { return BL; }, holds: function (f) { return !!BL && BL.m === "on" && BL.all.indexOf(f) >= 0; },
    under: function () {
      if (!BL || BL.m === "rest") { waves(); return; } H.hill.up(BL.hz || 0, function () {
        var x = K.ax(BL.x), y = K.ay(BL.y), g = P.q, u = K.b - BL.b0, k = BL.m === "fall" ? Math.min(1, u) : BL.m === "up" ? 1 - BL.t / UP : 1, i, m = P.ramp(C), c, q, X0, Y0;
        g.globalAlpha = 0.25 + 0.45 * k; g.fillStyle = "#06040c"; P.ring(g, x, y, 0, 16 + 30 * k, 0.5); g.globalAlpha = 1;
        if (BL.m === "fall") { g.fillStyle = m[Math.floor(W.t * 16) & 1 ? 4 : 3]; for (i = 0; i < 8; i++) { c = i / 8 * TAU + u * 1.5; q = 62 - 14 * k; P.line(g, x + Math.cos(c) * q, y + Math.sin(c) * q * 0.55, x + Math.cos(c + 0.34) * q, y + Math.sin(c + 0.34) * q * 0.55, 2); P.line(g, x + Math.cos(c + 0.17) * q, y + Math.sin(c + 0.17) * q * 0.55, x + Math.cos(c + 0.17) * (q - 8), y + Math.sin(c + 0.17) * (q - 8) * 0.55); } } // 떨어질 자리
        else CR.forEach(function (v) { g.fillStyle = "#08060e"; X0 = x + Math.cos(v[0]) * 32; Y0 = y + Math.sin(v[0]) * 16; c = v[0] + v[2]; q = v[1]; P.line(g, X0, Y0, x + Math.cos(c) * q * 0.75, y + Math.sin(c) * q * 0.4, 2); P.line(g, x + Math.cos(c) * q * 0.75, y + Math.sin(c) * q * 0.4, x + Math.cos(c + v[3] * 0.4) * q, y + Math.sin(c + v[3] * 0.4) * q * 0.55); if (BL.lit > 0) { g.fillStyle = m[4]; P.line(g, X0, Y0, x + Math.cos(c) * q * 0.75, y + Math.sin(c) * q * 0.4); } });
      }); waves();
    },
    stand: function (L) { if (!BL || BL.m === "rest") return; L.push([BL.y, function () { H.hill.up(BL.hz || 0, body); }]); },
    plain: function (g) { if (!BL || BL.m === "rest") return; var u = K.b - BL.b0, z = BL.m === "fall" ? 400 * (1 - Math.min(1, u) * u) : 0; g.fillStyle = BL.lit > 0 ? "#ffe9a8" : "#b07a2c"; g.strokeStyle = "#3a2312"; g.lineWidth = 3; g.beginPath(); g.moveTo(BL.x - 52, BL.y - z); g.quadraticCurveTo(BL.x - 50, BL.y - 120 - z, BL.x, BL.y - 126 - z); g.quadraticCurveTo(BL.x + 50, BL.y - 120 - z, BL.x + 52, BL.y - z); g.closePath(); g.fill(); g.stroke(); RING.forEach(function (r) { g.strokeStyle = "rgba(" + C + "," + (1 - r.t * 2) + ")"; g.beginPath(); g.ellipse(r.x, r.y, r.r * r.t * 2, r.r * r.t * 1.6, 0, 0, TAU); g.stroke(); }); }
  });
  function waves() { // 소리 물결: 괘가 박힌 금빛 고리 셋이 이어서 퍼짐
    RING.forEach(H.hill.lifted(function (r) { var x = K.ax(r.x), y = K.ay(r.y), i, u; for (i = 0; i < (r.big ? 3 : 2); i++) { u = (r.t - i * 0.07) / 0.36; if (u > 0 && u < 1) P.art.wave(x, y, r.r / P.U * (1 - i * 0.16), u, i ? "255,170,70" : C, 0.83, !i); } }));
  }
})();
