/**
 * 명상수련 백팔염주 (hunt_rosary) — 염주의 완성형: 백여덟 알 긴 염주가 둘레를 돌다가, 올가미처럼 날아가 적 무리를 감고 조임
 * - 둘레를 돌 때: 두 바퀴로 엇갈려 돌며 닿는 적을 침. 열두 번 칠 때마다 생명 +1 (지키는 술법)
 * - 네 번 맞히면 던짐: 날아가 크게 퍼졌다가 → 박자마다 조여들며 안의 적을 끌어모으고 → 네 번째 박자에 딱! 하고 터진 뒤 이단에게 돌아옴
 * - 꾹 누르는 동안(누르기 콤보): 줄이 툭 풀려 구슬이 한 알씩 사방으로 흩어짐. 알은 적을 찾아가지 않고 곧게만 날다가 적의 몸 · 화면 끝 · 보스방 벽 · 언덕 벼랑에 부딪히면 그 각도대로 튕겨 나감 (뚫지 않음)
 *   알마다 4분의 1박에 한 번까지 피해. 정박에는 더 빠르고 세게. 떼면 한 알씩 제자리로 돌아와 다시 꿰임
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
  // ---------- 흩어짐: 꾹 누르는 동안 적과 벽에 부딪혀 튕김 ----------
  function spill(n) { // 줄에서 n 알이 떨어져 나감: 제자리에서 바깥으로 곧게 (자리가 고루 섞여 있어 사방으로 퍼짐)
    var i, q; for (; n > 0 && Q.B.length < NUM; n--) {
      i = Q.k++ * 67 % NUM; q = i / NUM * TAU * Q.laps + Q.rot; Q.off[i] = 1; Q.B.push({ i: i, a: q, x: W.x + Math.cos(q) * Q.r, y: W.y + Math.sin(q) * Q.r * SY, h: 20, hz: Q.hz || 0, run: 30, st: 0, q: -1 });
    }
  }
  function scatter() { Q.x = W.x; Q.y = W.y; Q.m = "zip"; Q.q = Math.floor(K.b * 4); Q.all = []; Q.wait = 0; Q.z = Q.coil = Q.k = Q.met = Q.due = 0; Q.laps = 2; Q.B = []; Q.off = {}; Q.jolt = 1; spill(X.ROSARY.first); H.sfx.rosary("go"); H.fx.shake(5); }
  function pop(b, big, wall) { if (Q.pop.length > (wall === undefined ? 90 : 50)) { if (wall !== undefined) return; Q.pop.shift(); } Q.pop.push({ x: b.x, y: b.y, h: b.h, hz: b.hz, t: 0, big: big, v: b.i % 3, w: wall }); }
  function walls(hz) { // 이번 장면의 벽: 보이는 화면의 네 끝 (구슬이 그려지는 높이만큼 내려 잡음)
    var w = H.view.w / 2 - 9, h = H.view.h / 2, y = W.y - 2 + (hz - (W.cz || 0)) * (P.U || 1.5) + (W.room && P.on ? H.room.cam() : 0); return { l: W.x - w, r: W.x + w, t: y - h + 12, b: y + h - 9 };
  }
  function bodies() { // 화면에 보이는 적의 몸 (가운데와 반지름. 구슬이 나는 높이에서 본 모양)
    Q.L = W.foes.filter(K.seen); Q.L.forEach(function (f) { f.ea = Math.max(f.r, f.h * 0.3) + 4; f.eb = f.h * 0.42 + 4; f.ey = f.y - f.h * 0.45 + 20 - (f.hz || 0) * (P.U || 1.5); });
  }
  function move(b, len, V, M) { // 한 장면만큼 곧게. 먼저 닿는 것에서 튕기고 남은 길을 이어 감
    var R = W.room, n, i, f, t, best, hit, nx, ny, ca, sa, px, py, ux, uy, A, B, C0, D, x, y, RA, RB, U = P.U || 1.5;
    for (n = 0; n < 3 && len > 0.01; n++) {
      ca = Math.cos(b.a); sa = Math.sin(b.a); best = len; hit = null; nx = ny = 0;
      for (i = 0; i < Q.L.length; i++) {
        f = Q.L[i]; if (f.dead) continue; x = b.x - f.x; y = b.y - f.ey - (b.hz || 0) * U; if (Math.abs(x) > f.ea + best || Math.abs(y) > f.eb + best) continue;
        px = x / f.ea; py = y / f.eb; ux = ca / f.ea; uy = sa / f.eb; B = px * ux + py * uy; if (B >= 0) continue; C0 = px * px + py * py - 1;
        if (C0 <= 0) t = 0; else { A = ux * ux + uy * uy; D = B * B - A * C0; if (D < 0) continue; t = (-B - Math.sqrt(D)) / A; if (t >= best) continue; }
        best = t; hit = f; nx = (px + ux * t) / f.ea; ny = (py + uy * t) / f.eb; if (!t && !C0) break;
      }
      if (ca < 0 && (t = (V.l - b.x) / ca) < best) { best = Math.max(0, t); hit = V; nx = 1; ny = 0; } if (ca > 0 && (t = (V.r - b.x) / ca) < best) { best = Math.max(0, t); hit = V; nx = -1; ny = 0; }
      if (sa < 0 && (t = (V.t - b.y) / sa) < best) { best = Math.max(0, t); hit = V; nx = 0; ny = 1; } if (sa > 0 && (t = (V.b - b.y) / sa) < best) { best = Math.max(0, t); hit = V; nx = 0; ny = -1; }
      if (R && P.on) { // 보스방을 두른 벽 (안쪽에서 닿음)
        RA = (H.room.AX + 6) * U; RB = (H.room.AY + 6) * U; px = (b.x - R.x) / RA; py = (b.y - R.y) / RB; ux = ca / RA; uy = sa / RB; A = ux * ux + uy * uy; B = px * ux + py * uy; C0 = px * px + py * py - 1; t = C0 > 0 ? (B > 0 ? 0 : 1e9) : (-B + Math.sqrt(B * B - A * C0)) / A;
        if (t < best) { best = t; hit = V; nx = -(px + ux * t) / RA; ny = -(py + uy * t) / RB; }
      }
      x = b.x + ca * best; y = b.y + sa * best;
      if (P.on && H.hill.z(x, y) > (b.hz || 0) + 12 && H.hill.z(b.x, b.y) <= (b.hz || 0) + 12) { hit = V; best = 0; nx = H.hill.z(x, b.y) > (b.hz || 0) + 12 ? -ca : 0; ny = H.hill.z(b.x, y) > (b.hz || 0) + 12 ? -sa : 0; if (!nx && !ny) { nx = -ca; ny = -sa; } x = b.x; y = b.y; } // 벼랑
      b.x = x; b.y = y; b.run += best; len -= best; if (!hit) return;
      D = Math.hypot(nx, ny) || 1; nx /= D; ny /= D; t = b.a; D = ca * nx + sa * ny; if (D < 0) { ca -= 2 * D * nx; sa -= 2 * D * ny; } b.a = Math.atan2(sa, ca) + (Math.random() - 0.5) * 0.24; if (Math.cos(b.a) * nx + Math.sin(b.a) * ny < 0.08) b.a = Math.atan2(sa + ny * 0.1, ca + nx * 0.1); b.run = 0;
      if (hit === V) { b.st = 0.016; pop(b, false, Math.atan2(nx, -ny)); Q.met = Q.met || 1; return; }
      x = b.x - hit.x; y = b.y - hit.ey - (b.hz || 0) * U; if (Math.hypot(x / hit.ea, y / hit.eb) < 0.9) { b.x += nx * 9; b.y += ny * 9; } // 적이 덮쳐 몸 안에 들어간 알은 겉으로 밀려남
      if (b.q !== Q.q) { b.q = Q.q; b.st = 0.03; Q.met = 2; if (!hit.nh) { hit.nh = 0; hit.na = t; M.push(hit); } hit.nh++; pop(b, Q.q % 4 === 0); return; } // 피해는 알마다 4분의 1박에 한 번
    }
  }
  function zip(dt) {
    var u = K.b * 4, i = Math.floor(u), R = X.ROSARY, M = [], V = walls(Q.hz || 0), n = 0, sp; if (i > Q.q) {
      Q.q = i; if (i % 4 === 0) { Q.jolt = 1; (Q.L || []).forEach(function (f) { // 숫자와 밀어내기는 정박에 모아서 (화면이 숫자로 덮이지 않게)
        if (!f.ns || f.dead) return; if (!f.boss && !f.bind) { f.vx = Math.cos(f.na) * 70; f.vy = Math.sin(f.na) * 50; } if (n++ < 16) W.fx.push({ k: "text", num: 1, hz: f.hz, x: f.x, y: f.y - f.h - 4, text: Math.max(1, Math.round(f.ns)), c: C, t: 0, max: 0.6, pop: 1 }); f.ns = 0; }); if (n) { H.fx.shake(4); H.fx.punch(0.014); } }
      if (Q.met) H.sfx.rosary("zip", Q.q); Q.met = 0;
    }
    Q.due += R.more * 4 / (H.music.bl || 0.5) * dt; n = Math.floor(Q.due); Q.due -= n; spill(n); // 한 알씩 좌르르 이어서
    sp = R.fly * 4 / (H.music.bl || 0.5) * (0.8 + 0.7 * Math.exp(-5 * (K.b - Math.floor(K.b)))); bodies(); // 정박에 확 빨라졌다가 느려짐
    Q.B.forEach(function (b) { if (b.st > 0) { b.st -= dt; return; } move(b, sp * dt, V, M); });
    M.forEach(function (f) { var d = K.dmg("bead", R.zip * (Q.q % 4 ? 1 : R.beat) * f.nh, Q.p), t = W.txt; f.nh = 0; W.txt = 99; H.world.hurt(f, d, C, Math.cos(f.na), Math.sin(f.na), "dot"); W.txt = t; f.ns = (f.ns || 0) + d; });
  }
  function strike(perfect) { if (W.over || !Q) return; Q.p = perfect; if (W.chain || Q.m === "zip") return; Q.jolt = 1; if (Q.m === "orbit" && ++Q.wait >= Math.max(2, X.ROSARY.wait - H.cards.stat("bead").num)) go(perfect); }
  function step(dt) {
    if (!Q) { if (W.over) return; Q = { m: "back", x: W.x, y: W.y, r: 0, rot: 0, laps: 2, coil: 0, z: 0, t: 0, wait: 0, jolt: 0, all: [], B: [], off: {}, pop: [], L: [], met: 0, due: 0, warm: 0, room: W.room, p: false }; H.fx.slow(0.7, 0.5); H.fx.frame("heavy", C); H.fx.shake(12); H.sfx.rosary("snap"); } if (W.over) { if (flying()) gather(); return; }
    if (Q.warm >= 0 && P.on) warm(); Q.jolt *= Math.exp(-dt * 6); Q.rot += dt * (1.5 + Q.jolt * 5); Q.t += dt; Q.pop = Q.pop.filter(function (o) { return (o.t += dt) < 0.13; }); if (Q.room !== W.room) { Q.room = W.room; gather(); Q.m = "back"; Q.t = 0; Q.wait = 0; Q.all = []; }
    if (W.chain && Q.m !== "zip") scatter(); if (Q.m === "zip") { Q.r += (home() - Q.r) * Math.min(1, dt * 10); Q.hz = W.z || 0; if (W.chain) return zip(dt); Q.m = "home"; Q.t = 0; Q.wait = 0; Q.B.forEach(function (b, i) { b.from = { x: b.x, y: b.y, h: b.h, hz: b.hz }; b.at = i / Q.B.length * 0.22; }); H.sfx.rosary("go"); }
    if (Q.m === "home") { // 한 알씩 제자리로 돌아와 다시 꿰임
      Q.x = W.x; Q.y = W.y; Q.hz = W.z || 0; Q.r += (home() - Q.r) * Math.min(1, dt * 10);
      Q.B = Q.B.filter(function (b) { var u = Math.max(0, (Q.t - b.at) / 0.22), q = b.i / NUM * TAU * Q.laps + Q.rot, o = b.from; if (u >= 1) { delete Q.off[b.i]; return false; } u *= u; b.x = o.x + (W.x + Math.cos(q) * Q.r - o.x) * u; b.y = o.y + (W.y + Math.sin(q) * Q.r * SY - o.y) * u; b.h = o.h + (20 - o.h) * u; b.hz = o.hz + (Q.hz - o.hz) * u; b.a = Math.atan2(W.y - b.y, W.x - b.x); return true; });
      if (Q.B.length) return; gather();
    }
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
  function gather() { Q.m = "orbit"; Q.x = W.x; Q.y = W.y; Q.B = []; Q.off = {}; }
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
    for (i = 0; i < NUM; i++) { p = seat(i, cx, cy, r); if (p[2] !== front || Q.off[i]) continue; if (i % 27 === 0) big.push(p); else g.drawImage(Q.jolt > 0.45 && (i + Math.floor(W.t * 20)) % 3 === 0 ? hot : dim, p[0] - 3, p[1] - 3); } gold(big);
  }
  var AMBER = [0, 0, [150, 62, 16], [216, 104, 26], [255, 172, 62], [255, 226, 142], [255, 255, 244]];
  function tail(d, t) { // 날아가는 알 하나: 날아온 길에 남는 빛 꼬리 + 구슬 (열여섯 방향, t = 구슬 빛깔, 0 = 금구슬 자리라 꼬리만, 3 = 막 튕겨 나온 짧은 꼬리)
    return P.paint("beadtail" + d + t, 62, 62, function (g) { var V = H.vfx, F = V.field(62, 62), a = d / 16 * TAU + Math.PI, k = t === 3 ? 0.45 : 1; V.spike(F, 31, 31, a, 0, 30 * k, 3.4, 5.6); V.spike(F, 31, 31, a + 0.1, 0, 20 * k, 1.2, 4); V.stamp(F, 31, 31, 2, 4, 7, 2.4); V.bake(F, g, AMBER); if (t) g.drawImage(small(t === 3 ? 2 : t), 28, 28); });
  }
  function graze(d) { // 벽에 부딪힌 자리: 벽을 따라 번지는 빛 (여덟 방향)
    return P.paint("beadwall" + d, 50, 50, function (g) { var V = H.vfx, F = V.field(50, 50), a = d / 8 * Math.PI; V.spike(F, 25, 25, a, 0, 24, 3.6, 6.6); V.spike(F, 25, 25, a + Math.PI, 0, 24, 3.6, 6.6); V.spike(F, 25, 25, a + 1.57, 0, 9, 3, 5); V.spike(F, 25, 25, a - 1.57, 0, 9, 3, 5); V.bake(F, g, AMBER); });
  }
  function dir(a) { return ((Math.round(a / TAU * 16) % 16) + 16) % 16; }
  function warm() { // 처음 나올 때 한꺼번에 굽느라 멈칫하지 않게, 미리 한 장면에 한 장씩
    var n = Q.warm++; if (n < 64) tail(n % 16, Math.floor(n / 16)); else if (n < 82) spark(n % 3, n % 2, Math.floor((n - 64) / 6)); else if (n < 90) graze(n - 82); else Q.warm = -1;
  }
  function spark(n, big, v) { // 부딪힌 자리의 나무 불꽃: 뾰족한 살이 사방으로 튐
    return P.paint("beadpop" + n + (big ? "B" : "") + v, 64, 64, function (g) { var V = H.vfx, F = V.field(64, 64), R = V.dice(n * 7 + v * 31 + 5), k = big ? 13 : 8, r = (big ? [20, 30, 31] : [12, 17, 19])[n], i, a; for (i = 0; i < k; i++) { a = (i + R() * 0.8) / k * TAU + v; V.spike(F, 32, 32, a, n === 2 ? r * 0.5 : 0, r * (0.5 + R() * 0.5), [3, 2.4, 1.1][n], [6.8, 5.6, 3.8][n]); } V.bake(F, g, AMBER); });
  }
  function beads() { // 흩어진 알: 꼬리 → 구슬 (스물일곱째마다 금구슬)
    var g = P.q, big = [], V = H.vfx; Q.B.forEach(function (b) { b.sx = K.ax(b.x); b.sy = K.ay(b.y) - Math.round(b.h / P.U) - Math.round(b.hz || 0); if (b.sx < -32 || b.sy < -32 || b.sx > P.w + 32 || b.sy > P.h + 32) { b.sx = null; return; } var gd = b.i % 27 === 0; if (gd) big.push([b.sx, b.sy]); if (b.run < 9) { if (!gd) g.drawImage(small(2), b.sx - 3, b.sy - 3); return; } V.put(tail(dir(b.a), gd ? 0 : b.run < 30 ? 3 : b.i % 3 ? 1 : 2), b.sx, b.sy, 31, 31, false, 1, false); }); gold(big);
    Q.pop.forEach(function (o) { if (o.w !== undefined) { V.put(graze(((Math.round(o.w / Math.PI * 8) % 8) + 8) % 8), K.ax(o.x), K.ay(o.y) - Math.round(o.h / P.U) - Math.round(o.hz || 0), 25, 25, false, 1 - o.t / 0.14, true); return; } V.put(spark(Math.min(2, Math.floor(o.t / 0.044)), o.big, o.v), K.ax(o.x), K.ay(o.y) - Math.round(o.h / P.U) - Math.round(o.hz || 0), 32, 32, false, o.big ? 1 : 0.8, true); });
  }
  function flying() { return !!Q && (Q.m === "zip" || Q.m === "home"); }
  H.rosary = K.add("bead", {
    reset: function (w) { W = w; Q = null; hits = 0; }, strike: strike, step: step, state: function () { return Q; },
    under: function () { if (Q && Q.B.length) { var g0 = P.q; g0.fillStyle = "#08050c"; g0.globalAlpha = 0.35; Q.B.forEach(function (b) { g0.fillRect(K.ax(b.x) - 2, K.ay(b.y) - Math.round(b.hz || 0) - 1, 5, 2); }); g0.globalAlpha = 1; } if (!Q || Q.r < 4) return; H.hill.up(Q.hz || 0, function () { var g = P.q, x = K.ax(Q.x), y = K.ay(Q.y), r = Q.r / P.U, m = P.ramp(C); g.globalAlpha = 0.45; g.fillStyle = "#08050c"; P.ring(g, x, y, r - 3, r + 2, SY); g.globalAlpha = 1; if (Q.m === "out" && Q.n) { P.light(C, x, y, Math.round(r + 8), 0.25 + Q.jolt * 0.35, SY); g.fillStyle = m[3]; P.gua(g, x, y, r * 0.55, 4, 7, -Q.rot * 0.5, SY, 1); } }); },
    over: function () { if (Q && P.on && (Q.B.length || Q.pop.length)) beads(); },
    stand: function (L) { if (!Q || Q.r < 4) return; var d = Q.r * SY; L.push([Q.y - d * 0.8, function () { H.hill.up(Q.hz || 0, half.bind(null, false)); }], [Q.y + d * 0.8, function () { H.hill.up(Q.hz || 0, half.bind(null, true)); }]); },
    plain: function (g) { if (Q) Q.B.forEach(function (b) { g.fillStyle = "#e07a30"; g.beginPath(); g.arc(b.x, b.y - b.h, 5, 0, TAU); g.fill(); }); if (!Q || Q.r < 4) return; for (var i = 0; i < NUM; i += 2) { if (Q.off[i]) continue; var q = i / NUM * TAU * Q.laps + Q.rot; g.fillStyle = i % 27 < 1 ? "#ffd76e" : "#b8561f"; g.beginPath(); g.arc(Q.x + Math.cos(q) * Q.r, Q.y + Math.sin(q) * Q.r * SY - 16, i % 27 < 1 ? 8 : 4, 0, TAU); g.fill(); } }
  });
})();
