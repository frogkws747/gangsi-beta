/**
 * 명상수련 금강결계 (hunt_cage) — 결계의 완성형: 적이 몰린 곳에 넓은 마법진을 깔고, 빛 부적이 가로로 빙 둘러 돌며 벽이 됨
 * - 깔림(한 박): 부적이 이단에게서 날아가 둘레에 섬 → 벽이 닫히며 안의 적이 묶임
 * - 유지(HOLD 박): 묶인 적은 못 움직이고 조금씩 아픔. 안에서 쏜 탄도 밖에서 쏜 탄도 벽에 막힘. 봉인 대장은 안 묶이고 느려짐
 * - 본체는 절반만 묶임: 박자마다 벽을 들이받아 금이 번지고, 절반이 되면 벽이 유리처럼 깨져 흩날림 (터지지 않고, 조각이 덜 아프게 맞음)
 * - 마법진은 강한 금빛에서 점점 붉어지고 안쪽 공간이 울렁임 → 다 붉어지면 박자에 맞춰 터짐 (그동안 박자를 맞힌 만큼 더 세게)
 * - 꾹 누르는 동안: 쉬던 결계도 바로 깔리고 사라지지 않음. 안에서 벽조목 단검 셋이 별을 그리며 벰 (hunt_blades.js). 떼면 곧 박자에 맞춰 터짐
 * - 천풍이 있으면 그 자리에 깔리고, 묶인 적은 벽 안에서 회오리를 따라 돌며 더 아프게 맞음 (hunt_storm.js)
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 넓이 · 빠르기 = 다시 깔릴 때까지. 숫자는 hunt_rules.js 의 CAGE
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, TAU = Math.PI * 2, SY = 0.82, FADE = 0.45, W = null, CG = null, FLY = [], RING = [], SHARD = [], TMP = null;
  var GOLD = [255, 196, 44], RED = [255, 44, 30];
  function tone(k) { k = Math.round(Math.max(0, Math.min(1, k)) * 5) / 5; return GOLD.map(function (v, i) { return Math.round(v + (RED[i] - v) * k); }).join(","); } // 금빛 → 붉은빛 여섯 단계
  function heat(u) { return Math.pow(Math.max(0, Math.min(1, u * 1.15 - 0.1)), 1.2); } // 처음 한 박은 온전한 금빛, 터지기 한 박 전에 다 붉어짐
  function light(f) { return !f.boss && !f.mob; } // 묶이는 적
  function far(x, y) { return Math.hypot(x - CG.x, (y - CG.y) / SY); }
  function beat() { return H.music.beat(); }

  // ---------- 깔기 ----------
  function place(r) { // 천풍이 있으면 그 자리, 없으면 적이 가장 몰린 곳. 화면 밖이나 버튼 밑으로 안 나가게
    var s = H.storm.state(), vx = Math.max(24, H.view.w / 2 - r * 0.8), up = Math.max(24, H.view.h / 2 - r * SY * 0.95 - 80), dn = Math.max(16, H.view.h / 2 - r * SY - 110), x = W.x, y = W.y, bs = 0;
    if (s && s.done) { x = s.L[0].x; y = s.L[0].y; }
    else W.foes.forEach(function (f) { if (f.dead || Math.abs(f.x - W.x) > H.view.w / 2 || Math.abs(f.y - W.y) > H.view.h / 2) return; var c = f.boss ? 8 : 1; W.foes.forEach(function (o) { if (o !== f && Math.hypot(o.x - f.x, o.y - f.y) < r * 0.8) c++; }); c /= Math.hypot(f.x - W.x, f.y - W.y) + 160; if (c > bs) { bs = c; x = f.x; y = f.y; } });
    s = { x: Math.max(W.x - vx, Math.min(W.x + vx, x)), y: Math.max(W.y - up, Math.min(W.y + dn, y)) }; if (W.room) H.room.hold(s, r / P.U * 0.85); return [s.x, s.y]; // 보스방에서는 돌섬 밖으로 안 나가게
  }
  function reach() { return Math.min(X.CAGE.r * H.cards.stat("seal").size, H.view.w * 0.46, H.view.h * 0.4, 280); }
  function lay() {
    var r = reach(), q = place(r), R = Math.round(r / P.U), n = Math.max(20, Math.min(46, Math.round(TAU * R * 0.91 / 16)));
    CG = { m: "lay", id: CG ? CG.id + 1 : 1, x: q[0], y: q[1], r: r, R: P.on ? R : Math.round(r / 1.5), N: n, t: 0, b0: Math.round(beat()), pb: beat(), u: 0, n: 0, wait: 0, spin: 0, lit: 0, tap: 0, all: [], tick: 0, hit: [], from: [W.x, W.y - 20], room: W.room, hz: undefined, first: !CG, jail: [], crk: [], broke: false, tie: { cage: 1, c: GOLD.join(",") } }; H.sfx.cage("lay");
  }
  function shut() { // 벽이 닫힘
    CG.m = "hold"; CG.lit = 0.25; RING.push({ x: CG.x, y: CG.y, r: CG.r, t: 0, c: GOLD.join(","), in: 1 }); H.sfx.cage("shut"); H.fx.shake(CG.first ? 14 : 7); H.fx.punch(CG.first ? 0.08 : 0.03); H.buzz(CG.first ? [40, 20, 60] : 20); if (CG.first) { H.fx.stop(0.1); H.fx.frame("heavy", GOLD.join(",")); }
  }
  // ---------- 본체: 들이받아 깨뜨림 ----------
  function jailed(f) { return !!CG && CG.m === "hold" && CG.jail.some(function (j) { return j.f === f; }); }
  function jail(f, b) { // 가까운 옆벽으로 (위아래로 가면 화면 밖이나 버튼에 가림). 가운데에 있으면 이단의 반대쪽
    var dx = f.x - CG.x, dy = (f.y - CG.y) / SY, a = Math.max(-0.5, Math.min(0.5, dy / CG.r * 0.8)); if (Math.abs(dx) < CG.r * 0.2) dx = CG.x - W.x || 1; if (dx < 0) a = Math.PI - a;
    f.act = ""; f.vx = f.vy = f.stun = 0; f.slow = 0; CG.jail.push({ f: f, a: a, b0: Math.round(b), k: 0, x: f.x, y: f.y });
  }
  function ram(j, b) { // 한 박: 물러났다가(느리게) 박자에 맞춰 쾅(빠르게). 물러나는 거리는 점점 멀어짐
    var f = j.f, q = Math.max(0, b - j.b0), k = Math.floor(q), u = q - k, d = CG.r - f.r * 0.7, wx = CG.x + Math.cos(j.a) * d, wy = CG.y + Math.sin(j.a) * d * SY, s;
    if (k > j.k) { j.k = k; if (k >= X.CAGE.boss * X.CAGE.hold) return smash(j); crack(j.a, k); }
    if (!k) { s = u * u * (2.4 * u - 1.4); f.x = j.x + (wx - j.x) * s; f.y = j.y + (wy - j.y) * s; } else { s = Math.sin(Math.PI * Math.pow(u, 1.7)) * (44 + 18 * k); f.x = wx - Math.cos(j.a) * s; f.y = wy - Math.sin(j.a) * s * SY; }
    j.hit = u < 0.3 && k > 0; j.up = u > 0.55; f.right = Math.cos(j.a) > 0; f.face = Math.sin(j.a) < -0.7 ? "back" : Math.abs(Math.cos(j.a)) < 0.7 ? "front" : Math.cos(j.a) < 0 ? "left" : "right";
  }
  function crack(a, k) { // 부딪힌 자리에서 거미줄처럼 번지는 금. 처음엔 한 곳, 그다음엔 양옆, 세 번째엔 벽을 빙 둘러
    var at0 = a * CG.R, i, d; CG.lit = 0.2; star(at0, 18, 13 + k * 3, 8, 0); for (i = 1; i < k; i++) [-1, 1].forEach(function (q) { star(at0 + q * (i * 30 + 6 * Math.random()), 11 + Math.random() * 14, 15, 7, 0.05 * i); });
    if (k > 2) for (i = 0; i < 5; i++) { d = (i + 1) / 6 * TAU * CG.R; if (d > 80 && d < TAU * CG.R - 80) star(at0 + d, 10 + Math.random() * 15, 13 + Math.random() * 6, 7, 0.1); }
    chips(a, 7 + k * 3, 0.25 + k * 0.1, 0.55); H.sfx.cage("crack", k); H.fx.stop(0.05); H.fx.shake(7 + k * 2); H.fx.kick(Math.cos(a), Math.sin(a), 7); H.buzz(25); H.fx.burst(CG.x + Math.cos(a) * CG.r, CG.y + Math.sin(a) * CG.r * SY - 24, "255,246,214", 1.3);
  }
  function star(x, h, L, n, w) { // 금 한 송이: 벽을 펼친 면(x = 둘레를 따라, h = 높이, 도트)에서 뻗는 줄기와 그 사이를 잇는 조각 금
    function put(p, q, t) { CG.crk.push([p[0] / CG.R, p[1], q[0] / CG.R, q[1], W.t + w + t]); }
    var i, q, d, l, R = [], o = [x, h], P0, P1; for (i = 0; i < n; i++) { d = (i + Math.random() * 0.6) / n * TAU; R[i] = []; P0 = o; for (q = 1; q < 4; q++) { l = L * q / 3 * (0.75 + Math.random() * 0.5) * (i % 2 ? 0.7 : 1.15); P1 = [x + Math.cos(d + (Math.random() - 0.5) * 0.5) * l, h + Math.sin(d + (Math.random() - 0.5) * 0.5) * l]; if (P1[1] < 1 || P1[1] > 36) break; put(P0, P1, q * 0.02); R[i][q] = P0 = P1; } }
    for (i = 0; i < n; i++) for (q = 1; q < 3; q++) if (R[i][q] && R[(i + 1) % n][q] && (i + q) % 3) put(R[i][q], R[(i + 1) % n][q], q * 0.03);
  }
  function chips(a, n, w, k) { // 유리 조각: 벽의 면에서 떨어져 나와 바깥으로 튐
    for (var i = 0; i < n; i++) { var b = a + (Math.random() - 0.5) * 2 * w, c = Math.cos(b), s = Math.sin(b), v = (90 + Math.random() * 210) * k; SHARD.push({ x: CG.x + c * CG.r, y: CG.y + s * CG.r * SY, z: 4 + Math.random() * 44, vx: c * v + (Math.random() - 0.5) * 70, vy: (s * v + (Math.random() - 0.5) * 70) * SY, vz: (60 + Math.random() * 190) * k, t: 0, max: 0.75 + Math.random() * 0.6, i: Math.floor(Math.random() * 6), r: Math.random() * 12, w: (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 16), big: Math.random() < 0.3 * k + 0.1, hz: CG.hz }); }
  }
  function smash(j) { // 쨍그랑: 벽 전체가 조각나 흩날림
    var d = dmg(X.CAGE.blast) * X.CAGE.shard, f = j.f, i; free(); CG.m = "rest"; CG.broke = true; CG.end = W.t; CG.wait = -X.CAGE.hurt; f.vx = f.vy = 0; f.cd = Math.max(f.cd, 0.8); f.act = ""; CG.jail = [];
    for (i = 0; i < 12; i++) chips(j.a + i / 12 * TAU, 8 + (i < 2 || i > 10 ? 7 : 0), TAU / 24, 1); for (i = 0; i < CG.N; i += 2) toss(i, 0.7);
    H.fx.stop(0.13); H.fx.slow(0.42, 0.35); H.fx.frame("heavy", "255,244,206"); H.fx.punch(0.09); H.fx.shake(18); H.fx.kick(Math.cos(j.a), Math.sin(j.a), 14); H.sfx.cage("smash"); H.sfx.roar(); H.buzz([50, 20, 30, 20, 60]); RING.push({ x: CG.x, y: CG.y, r: CG.r * 1.25, t: 0, c: "255,244,206" });
    W.foes.slice().forEach(function (o) { if (o.dead || W.over || far(o.x, o.y) > CG.r + o.r) return; H.world.hurt(o, d, "255,226,150", o.x - CG.x, o.y - CG.y || 1, true); });
    if (!W.over) W.fx.push({ k: "text", x: CG.x, y: CG.y - 50, text: "결계가 깨졌다!", c: "255,236,180", t: 0, max: 1.1, pop: 1, big: 1 });
  }
  function toss(i, k) { var a = at(i); FLY.push({ x: CG.x + Math.cos(a) * CG.r, y: CG.y + Math.sin(a) * CG.r * SY, vx: Math.cos(a) * (150 + i * 37 % 110) * k, vy: Math.sin(a) * (110 + i * 53 % 80) * k, z: 10, vz: 90 + i * 71 % 120, t: 0, p: i, c: CG.broke ? Math.round(CG.u * 5) : 5, hz: CG.hz }); }

  function free() { if (CG) { CG.all.forEach(function (f) { if (f.bind === CG.tie) f.bind = null; }); CG.all = []; } }
  function dmg(k) { return H.world.power(null) * k * H.cards.stat("seal").dmg * (W.kin.seal >= 2 ? 1.4 : 1); }
  function blast() {
    var c = RED.join(","), d = dmg(X.CAGE.blast) * (1 + X.CAGE.more * Math.min(X.CAGE.hold, CG.n)), i, n = 0; free(); CG.jail = []; CG.m = "rest"; CG.end = W.t; CG.wait = 0;
    for (i = 0; i < CG.N; i++) toss(i, 1);
    RING.push({ x: CG.x, y: CG.y, r: CG.r * 1.4, t: 0, c: c }); H.fx.stop(0.12); H.fx.frame("heavy", c); H.fx.punch(0.1); H.fx.shake(18); H.sfx.cage("blast"); H.buzz([50, 20, 70]);
    W.foes.slice().forEach(function (f) { if (f.dead || W.over || far(f.x, f.y) > CG.r + f.r) return; n++; H.world.hurt(f, d, c, f.x - CG.x, f.y - CG.y, true); });
    if (n > 4 && !W.over) W.fx.push({ k: "text", x: CG.x, y: CG.y - 70, text: n + "마리 봉인 폭발!", c: "255,120,60", t: 0, max: 1, pop: 1, big: 1 });
  }

  // ---------- 박자를 맞힘 ----------
  function strike() {
    if (!CG || W.over) return;
    if (CG.m === "hold") { CG.n++; CG.tap = 0.16; H.sfx.cage("tick", CG.n); }
    else if (CG.m === "rest" && (CG.wait += H.cards.stat("seal").spd) >= X.CAGE.rest) lay();
  }

  // ---------- 흐름 ----------
  function step(dt) {
    RING = RING.filter(function (r) { return (r.t += dt) < 0.42; }); FLY = FLY.filter(function (p) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 320 * dt; if (p.z < 0) { p.z = 0; p.vx *= 0.8; p.vy *= 0.8; } return p.t < 0.7; });
    SHARD = SHARD.filter(function (p) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 430 * dt; p.r += p.w * dt; if (p.z < 0) { p.z = 0; p.vz = Math.abs(p.vz) * 0.28; p.vx *= 0.5; p.vy *= 0.5; p.w *= 0.5; } return p.t < p.max; });
    if (!W.evo.seal) return; if (!CG) { if (W.over) return; H.fx.slow(0.95, 0.5); lay(); }
    if (W.over) { if (CG.m !== "rest") { free(); CG.m = "rest"; CG.end = W.t; } return; }
    if (CG.room !== W.room) { free(); CG.m = "rest"; CG.end = -9; CG.wait = X.CAGE.rest - 2; CG.room = W.room; } // 보스방으로 넘어가면 새로 깖
    var b = beat(), i, f, d, F = W.foes, k; if (Math.abs(b - CG.pb) > 2) { k = Math.round(b - CG.pb); CG.b0 += k; CG.jail.forEach(function (j) { j.b0 += k; }); } CG.pb = b; CG.t += dt; CG.lit = Math.max(0, CG.lit - dt); CG.tap = Math.max(0, CG.tap - dt); CG.hit = CG.hit.filter(function (h) { return (h.t += dt) < 0.3; });
    if (!W.chain) CG.held = false; else if (!CG.held) { if (CG.m === "hold" && !CG.jail.length && (Math.abs(CG.x - W.x) > H.view.w / 2 - CG.r * 0.3 || Math.abs(CG.y - W.y) > H.view.h / 2 - CG.r * 0.3)) blast(); if (CG.m === "rest" && !(CG.broke && CG.wait < 0)) lay(); CG.held = true; } // 누르면 바로 깔림. 화면 밖에 있던 것은 그 자리에서 터뜨리고 가까이에 새로 (본체가 막 깨뜨린 뒤에는 잠깐 못 깖)
    if (CG.m === "hold") { if (W.chain) CG.b0 = Math.max(CG.b0, b - X.CAGE.hold + 0.5); else if (CG.b0 % 1) CG.b0 = Math.ceil(b + 0.35) - 1 - X.CAGE.hold; } // 누르는 동안은 터지지 않고 기다렸다가, 떼면 바로 다음 박에 터짐
    H.blades.step(dt, CG, dmg, tone(Math.round(heat(CG.u) * 2) / 2)); // 단검과 별은 금빛 · 주황 · 붉은빛 셋으로만
    if (CG.m === "lay") { if (b >= CG.b0 + 1) shut(); else return; }
    if (CG.m !== "hold") return;
    CG.u = (b - CG.b0 - 1) / X.CAGE.hold; CG.spin += dt * (0.55 + 1.5 * CG.u * CG.u); if (CG.u >= 1) return blast();
    CG.jail = CG.jail.filter(function (j) { return !j.f.dead; }); for (i = 0; i < CG.jail.length; i++) { ram(CG.jail[i], b); if (CG.m !== "hold") return; }
    k = Math.floor(b); if (k !== CG.tick) { CG.tick = k; d = dmg(X.CAGE.dot); if (CG.u > 1 - 1.1 / X.CAGE.hold) H.sfx.cage("last"); } else d = 0;
    for (i = 0; i < F.length; i++) {
      f = F[i]; if (f.dead) continue; var m = far(f.x, f.y);
      if (f.bind === CG.tie) { if (m > CG.r - 9) { f.x = CG.x + (f.x - CG.x) * (CG.r - 9) / m; f.y = CG.y + (f.y - CG.y) * (CG.r - 9) / m; } }
      else if (m < CG.r) { if (f.boss) { if (f.act !== "drop" && !(f.stun > 0) && m < CG.r - 12 && !jailed(f)) jail(f, b); } else if (!light(f)) f.slow = Math.max(f.slow || 0, W.t + 0.3); else if (!f.bind && f.born > 0.2 && m < CG.r - 10 - f.ph * 7 % 34) { f.bind = CG.tie; CG.all.push(f); } } // 벽에 걸리는 깊이는 저마다 조금씩 다름
      if (d && m < CG.r) H.world.hurt(f, d, tone(heat(CG.u)), 0, 0, "dot");
    }
    W.bad = W.bad.filter(function (s) { // 벽을 넘으려는 탄은 안에서 나가든 밖에서 들어오든 부적에 부딪혀 사라짐
      var inn = far(s.x, s.y + 24) < CG.r; if (s.cg !== CG.id) { s.cg = CG.id; s.inn = inn; return true; } if (inn === s.inn) return true;
      CG.hit.push({ a: Math.atan2((s.y + 24 - CG.y) / SY, s.x - CG.x), t: 0 }); if (CG.hit.length > 12) CG.hit.shift(); H.fx.burst(s.x, s.y, tone(heat(CG.u)), 0.6); H.sfx.cage("tink"); return false;
    });
  }

  // ---------- 그림 ----------
  function ax(x) { return Math.round(x / P.U) + P.ox; }
  function ay(y) { return Math.round(y / P.U) + P.oy; }
  function poly(g, V, w) { for (var k = 0; k < V.length; k++) { var q = V[(k + 1) % V.length]; P.line(g, V[k][0], V[k][1], q[0], q[1], w); } }
  function corner(cx, cy, r, rot, n) { var V = [], k; for (k = 0; k < n; k++) V.push([cx + Math.cos(k / n * TAU + rot) * r, cy + Math.sin(k / n * TAU + rot) * r * SY]); return V; }
  function seal(R, hot, i) { // 마법진 한 장면 (여덟 장면이 이어짐). hot = 다 붉어진 모습: 같은 그림에 갈라진 금이 더해짐
    var w = R * 2 + 14, h = Math.ceil(R * SY) * 2 + 14;
    return P.paint("cage" + R + (hot ? "h" : "g") + i, w, h, function (g) {
      var m = P.ramp((hot ? RED : GOLD).join(",")), cx = w >> 1, cy = h >> 1, rot = i / 8 * TAU / 8, D = Math.ceil(R * SY), x, y, k, q, d, V, c = Math.min(26, Math.round(R * 0.27));
      for (y = -D; y < D; y += 2) for (x = -R + (y & 2); x < R; x += 4) { d = Math.hypot(x, y / SY) / R; if (d > 0.97) continue; g.fillStyle = m[d > 0.8 || d < 0.34 ? 2 : 1]; g.fillRect(cx + x, cy + y, d > 0.86 ? 2 : 1, 1); }
      g.fillStyle = m[2]; P.ring(g, cx, cy, R - 2, R + 2, SY); P.ring(g, cx, cy, R * 0.88 - 0.8, R * 0.88 + 0.8, SY); g.fillStyle = m[5]; P.ring(g, cx, cy, R - 0.8, R + 0.8, SY);
      for (k = 0; k < 48; k++) { // 두 테 사이의 주문 글자: 부적 글씨처럼 긋고 꺾음
        var a = (k + 0.5) / 48 * TAU - rot, c1 = Math.cos(a), s1 = Math.sin(a), r0 = R * 0.91, r1 = R * (k % 3 ? 0.965 : 0.95); g.fillStyle = m[k % 6 ? 3 : 5]; P.line(g, cx + c1 * r0, cy + s1 * r0 * SY, cx + c1 * r1, cy + s1 * r1 * SY); if (k % 3 === 1) P.line(g, cx + Math.cos(a - 0.045) * r0, cy + Math.sin(a - 0.045) * r0 * SY, cx + Math.cos(a + 0.045) * r0, cy + Math.sin(a + 0.045) * r0 * SY); if (k % 3 === 2) P.line(g, cx + Math.cos(a - 0.04) * r1, cy + Math.sin(a - 0.04) * r1 * SY, cx + c1 * r1, cy + s1 * r1 * SY);
      }
      V = corner(cx, cy, R * 0.87, rot, 8); g.fillStyle = m[3]; poly(g, V, 2); g.fillStyle = m[2]; for (k = 0; k < 8; k++) { q = V[(k + 3) % 8]; P.line(g, V[k][0], V[k][1], q[0], q[1]); }
      for (k = 0; k < 8; k++) { // 가운데에서 뻗는 금강저 날 여덟
        var t = (k + 0.5) / 8 * TAU + rot, r2 = c + 3, r3 = R * 0.56, rm = r2 + (r3 - r2) * 0.45, b = 0.1, A = [[t, r2], [t - b, rm], [t, r3], [t + b, rm]].map(function (v) { return [cx + Math.cos(v[0]) * v[1], cy + Math.sin(v[0]) * v[1] * SY]; }); g.fillStyle = m[4]; poly(g, A, 1); g.fillStyle = m[3]; P.line(g, A[0][0], A[0][1], A[2][0], A[2][1]);
      }
      V.forEach(function (v) { g.fillStyle = m[1]; P.dot(g, v[0] - 4, v[1] - 3, 7); g.fillStyle = m[4]; P.line(g, v[0] - 4, v[1], v[0], v[1] - 4); P.line(g, v[0], v[1] - 4, v[0] + 4, v[1]); P.line(g, v[0] + 4, v[1], v[0], v[1] + 4); P.line(g, v[0], v[1] + 4, v[0] - 4, v[1]); g.fillStyle = m[6]; P.dot(g, v[0] - 1, v[1] - 1, 2); });
      g.fillStyle = m[5]; P.gua(g, cx, cy, R * 0.66, Math.max(2, R * 0.045), Math.max(4, R * 0.075), TAU / 16 - rot, SY, R > 88 ? 2 : 1);
      g.fillStyle = m[1]; P.ring(g, cx, cy, 0, c, SY); g.fillStyle = m[5]; P.ring(g, cx, cy, c - 1.2, c + 1.2, SY); P.taeguk(g, cx, cy, c * 0.84, i / 8 * TAU, m[5], m[1], SY);
      if (hot) for (k = 0; k < 11; k++) { // 갈라진 금 (돌지 않고 제자리)
        var e = k * 2.4 + 0.4, r = c * 0.8, px0 = cx + Math.cos(e) * r, py0 = cy + Math.sin(e) * r * SY; for (q = 1; q < 9 && r < R * 0.95; q++) { r += R * (0.07 + (k * q * 37 % 10) * 0.006); e += ((k * 31 + q * 17) % 11 - 5) * 0.035; var px1 = cx + Math.cos(e) * r, py1 = cy + Math.sin(e) * r * SY; g.fillStyle = m[3]; P.line(g, px0, py0 + 1, px1, py1 + 1, 2); g.fillStyle = m[q < 5 ? 6 : 5]; P.line(g, px0, py0, px1, py1); px0 = px1; py0 = py1; }
      }
    });
  }
  function slip(w, k, hot) { // 벽이 되는 부적 (봉인된 비석의 부적과 같은 글자). w = 돌면서 좁아 보이는 폭, k = 붉어진 정도 0~5
    return P.paint("slip" + w + "/" + k + (hot ? "h" : ""), w + 2, 27, function (g) {
      function r(c, x, y, a, h) { var l = Math.round(x * w / 15), e = Math.max(l + 1, Math.round((x + a) * w / 15)); g.fillStyle = c; g.fillRect(l, y, e - l, h); }
      var c = tone(k / 5), m = P.ramp(c); g.fillStyle = "rgba(" + c + "," + (hot ? 0.7 : 0.38) + ")"; g.fillRect(0, 1, w + 2, 25); g.fillRect(1, 0, w, 27); g.translate(1, 1); r(hot ? m[6] : "rgba(" + c + ",0.74)", 0, 0, 15, 25); g.fillStyle = m[5]; g.fillRect(0, 0, w, 1); g.fillRect(0, 24, w, 1); g.fillRect(0, 0, 1, 25); g.fillRect(w - 1, 0, 1, 25); g.fillStyle = m[4]; if (w > 5) { g.fillRect(2, 2, w - 4, 1); g.fillRect(2, 22, w - 4, 1); }
      if (w > 4) [[7, 4, 1, 15], [4, 5, 7, 1], [4, 9, 7, 1], [3, 13, 9, 1], [4, 16, 1, 3], [10, 16, 1, 3], [5, 7, 1, 1], [9, 7, 1, 1]].forEach(function (v) { r(hot ? m[3] : m[6], v[0], v[1], v[2], v[3]); });
    });
  }
  function bend(x, y, R, amp) { // 공간 왜곡: 이미 그려진 바닥을 팔각 물결로 한 겹씩 늘였다 줄였다 다시 얹음
    var g = P.q, w = R * 2 + 4, h = Math.ceil(R * SY) * 2 + 4, t, i, k, s, V, q, a, b; if (!TMP) TMP = document.createElement("canvas"); if (TMP.width !== w || TMP.height !== h) { TMP.width = w; TMP.height = h; }
    t = TMP.getContext("2d"); t.globalCompositeOperation = "copy"; t.drawImage(P.q.canvas, x - (w >> 1), y - (h >> 1), w, h, 0, 0, w, h);
    for (i = 7; i > 0; i--) { // 겹마다 제 크기만큼만 떠서 씀 (화면 전체를 겹겹이 그리면 느림)
      q = R * i / 7.3; s = 1 + amp * Math.sin(i * 1.6 - W.t * 7.5) * Math.min(1, (8 - i) / 2.4) * (1 + (7 - i) * 0.2); V = corner(x, y, q, i % 2 ? 0.39 : 0, 8); g.save(); g.beginPath(); for (k = 0; k < 8; k++) g.lineTo(Math.round(V[k][0]), Math.round(V[k][1])); g.clip();
      a = Math.min(w >> 1, Math.ceil(q / Math.min(1, s)) + 1); b = Math.min(h >> 1, Math.ceil(q * SY / Math.min(1, s)) + 1); g.drawImage(TMP, (w >> 1) - a, (h >> 1) - b, a * 2, b * 2, x - a * s, y - b * s, a * 2 * s, b * 2 * s); g.restore();
    }
  }
  function ground() {
    var g = P.q, x = ax(CG.x), y = ay(CG.y), v = CG.m === "rest" ? (W.t - CG.end) / FADE : 0, u = CG.m === "lay" ? 0 : CG.m === "rest" && !CG.broke ? 1 : CG.u, i = Math.floor(W.t * 6 + CG.spin * 5) & 7, k = seal(CG.R, false, i), a = CG.m === "lay" ? 0.9 : CG.m === "rest" ? 0.9 * (1 - v) : 0.82, red = heat(u), last = CG.m === "hold" && u > 1 - 1.2 / X.CAGE.hold, V, q; g.save();
    if (CG.m === "lay") { V = corner(x, y, (CG.R + 9) * (1 - Math.pow(1 - Math.min(1, CG.t / 0.34), 3)), W.t * 2, 8); g.beginPath(); for (q = 0; q < 8; q++) g.lineTo(Math.round(V[q][0]), Math.round(V[q][1])); g.clip(); }
    P.light(tone(red), x, y, Math.round(CG.R * 0.94 / 6) * 6, 0.3 + 0.12 * u + CG.lit + CG.tap * 0.8, SY); g.globalAlpha = a * (1 - red * red); if (g.globalAlpha > 0.02) g.drawImage(k, x - (k.width >> 1), y - (k.height >> 1)); if (red > 0.02) { k = seal(CG.R, true, i); g.globalAlpha = a * red; g.drawImage(k, x - (k.width >> 1), y - (k.height >> 1)); } g.globalCompositeOperation = "lighter"; g.globalAlpha = a * (0.55 + 1.5 * CG.tap); g.drawImage(k, x - (k.width >> 1), y - (k.height >> 1)); g.globalCompositeOperation = "source-over"; // 줄이 빛나 보이게 한 번 더 g.globalAlpha = 1;
    g.restore(); if (last && Math.floor(W.t * 16) % 2) P.light("255,230,190", x, y, Math.round(CG.R * 0.7 / 6) * 6, 0.5, SY);
    bend(x, y, CG.R, CG.m === "lay" ? 0.02 : CG.m === "rest" ? 0.16 * (1 - v) : 0.04 + 0.045 * u + (CG.lit + CG.tap) * 0.12);
  }
  function at(i) { return i / CG.N * TAU + CG.spin; }
  function pane(g, m, cx, cy, j) { // 부적이 떠 있는 유리 같은 빛의 면: 옅은 면 + 또렷한 윗날 + 비스듬한 반짝임 (반짝임은 천천히 돎)
    var n = 96, i, a, b, x0, x1, y0, y1, l, w, q, y; for (i = 0; i < n; i++) { a = i / n * TAU; b = a + TAU / n; if (Math.min(9, Math.floor((Math.sin((a + b) / 2) + 1) * 5)) !== j) continue;
      x0 = Math.round(cx + Math.cos(a) * CG.R); x1 = Math.round(cx + Math.cos(b) * CG.R); y0 = Math.round(cy + Math.sin(a) * CG.R * SY); y1 = Math.round(cy + Math.sin(b) * CG.R * SY); l = Math.min(x0, x1); w = Math.max(1, Math.abs(x1 - x0)); y = Math.min(y0, y1);
      g.globalAlpha = 0.2; g.fillStyle = m[3]; g.fillRect(l, y - 37, w, 38); g.globalAlpha = 0.85; g.fillStyle = m[5]; P.line(g, x0, y0 - 38, x1, y1 - 38); q = (i + Math.floor(W.t * 9)) % 16; if (q < 5 && w > 2) { g.globalAlpha = q === 3 ? 0.14 : 0.3; g.fillStyle = m[6]; g.fillRect(l, y - 36, w, 36); } }
    g.globalAlpha = 1;
  }
  function wall(j) { // 벽의 한 토막: 뒤에서 앞으로 열 토막으로 나눠, 적과 앞뒤가 맞게 그림
    var g = P.q, cx = ax(CG.x), cy = ay(CG.y), k = Math.round(heat(CG.u) * 5), m = P.ramp(tone(heat(CG.u))), up = CG.u > 1 - 1 / X.CAGE.hold ? (CG.u - 1 + 1 / X.CAGE.hold) * X.CAGE.hold * 7 : 0, i, a, sn, w, x, y, hot;
    pane(g, m, cx, cy - up, j); for (i = 0; i < CG.N; i++) {
      a = at(i); sn = Math.sin(a); if (Math.min(9, Math.floor((sn + 1) * 5)) !== j) continue; w = Math.abs(sn); w = w < 0.2 ? 3 : w < 0.45 ? 7 : w < 0.75 ? 11 : 15; x = Math.round(cx + Math.cos(a) * CG.R); y = Math.round(cy + sn * CG.R * SY - up + Math.sin(W.t * 5 + i) * 1.4); hot = CG.lit > 0.05 || CG.tap > 0.03 && (i + CG.n) % 5 === 0 || CG.hit.some(function (h) { var d = Math.abs(Math.atan2(Math.sin(a - h.a), Math.cos(a - h.a))); return d < 0.16; });
      g.globalAlpha = sn < 0 ? 0.8 : 0.92; g.drawImage(slip(w, k, hot), x - (w >> 1) - 1, y - 30);
      a += TAU / CG.N / 2; x = Math.round(cx + Math.cos(a) * CG.R); y = Math.round(cy + Math.sin(a) * CG.R * SY - up); g.fillStyle = m[5]; g.fillRect(x - 1, y - 25, 3, 1); g.fillRect(x - 1, y - 9, 3, 1); // 부적 사이를 잇는 빛 사슬
    }
    g.globalAlpha = 1; if (CG.crk.length) CG.crk.forEach(function (q) { // 벽의 면에 간 금 (밝은 선 아래 어두운 선을 겹쳐 유리처럼)
      if (q[4] > W.t) return; a = (q[0] + q[2]) / 2; if (Math.min(9, Math.floor((Math.sin(a) + 1) * 5)) !== j) return; var x0 = cx + Math.cos(q[0]) * CG.R, y0 = cy + Math.sin(q[0]) * CG.R * SY - q[1], x1 = cx + Math.cos(q[2]) * CG.R, y1 = cy + Math.sin(q[2]) * CG.R * SY - q[3]; g.fillStyle = m[1]; P.line(g, x0, y0 + 1, x1, y1 + 1); g.fillStyle = "#fffbe6"; P.line(g, x0, y0, x1, y1);
    });
  }
  function glass(i, r, big) { // 유리 조각 한 장: 여섯 모양, 여덟 방향. 돌다가 빛을 받으면 하얗게 반짝임
    return P.paint("glass" + i + "/" + r + (big ? "b" : ""), 17, 17, function (g) {
      var V = [[[0, -1], [0.55, 0.7], [-0.35, 0.5]], [[-0.8, -0.3], [0.9, -0.1], [-0.1, 0.5]], [[-0.3, -0.9], [0.5, -0.4], [0.2, 0.9]], [[-0.6, -0.5], [0.3, -0.8], [0.6, 0.3], [-0.2, 0.7]], [[0, -1], [0.3, 0.1], [0, 1], [-0.25, 0]], [[-0.9, 0.2], [0, -0.6], [0.8, 0.5]]][i], a = r / 8 * TAU, z = big ? 7.5 : 4.2, w = 0.35 + 0.65 * Math.abs(Math.cos(a * 1.5)), x, y, k, n = V.length, lit = r % 4 === 1, T = V.map(function (v) { return [8 + (v[0] * Math.cos(a) - v[1] * Math.sin(a)) * z * w, 8 + (v[0] * Math.sin(a) + v[1] * Math.cos(a)) * z]; });
      function inn(x, y) { var c = false, p, q; for (p = 0, q = n - 1; p < n; q = p++) if ((T[p][1] > y) !== (T[q][1] > y) && x < (T[q][0] - T[p][0]) * (y - T[p][1]) / (T[q][1] - T[p][1]) + T[p][0]) c = !c; return c; }
      for (y = 0; y < 17; y++) for (x = 0; x < 17; x++) { if (!inn(x + 0.5, y + 0.5)) continue; k = !inn(x - 0.5, y + 0.5) || !inn(x + 0.5, y - 0.5) ? 0 : !inn(x + 1.5, y + 0.5) || !inn(x + 0.5, y + 1.5) ? 2 : 1; g.fillStyle = lit ? ["#ffffff", "#fff6cf", "#ffdf86"][k] : ["#fff3c0", "rgba(255,206,104,0.62)", "#b4761c"][k]; g.fillRect(x, y, 1, 1); }
    });
  }
  function pillar(x, y, v, i) { // 터질 때 팔각 모서리에서 솟는 빛기둥: 위로 갈수록 가늘고 거칠게 찢어짐
    var g = P.q, m = P.ramp("255,96,36"), h = Math.round(112 * Math.min(1, v * 7)), w = 15 * (1 - v), q, r, o; for (q = 0; q < h; q += 4) { r = w * (1 - q / 150) * (0.7 + 0.45 * Math.abs(Math.sin(q * 1.7 + i * 2 + W.t * 50))); o = Math.round(Math.sin(q * 0.5 + i) * 2); [[1, 2], [0.72, 4], [0.34, 6]].forEach(function (b) { var z = Math.round(r * b[0]); if (z > 0) { g.fillStyle = m[b[1]]; g.fillRect(x - z + o, y - q - 4, z * 2, 4); } }); }
  }
  H.warm.add("seal", function () { // 마법진 열여섯 장 · 단검과 별 · 벽의 부적 · 물결 · 유리 조각
    var A = [], r = reach(), R = Math.round(r / P.U), i; for (i = 0; i < 16; i++) A.push(seal.bind(null, R, i > 7, i & 7)); A = A.concat(H.blades.warm(tone));
    for (i = 0; i < 6; i++) A.push(function (k) { [3, 7, 11, 15].forEach(function (w) { slip(w, k, false); slip(w, k, true); }); }.bind(null, i));
    A.push(P.art.waves.bind(null, R, GOLD.join(","), SY, false)); A.push(P.art.waves.bind(null, r * 1.4 / P.U, tone(1), SY, true)); for (i = 0; i < 12; i++) A.push(function (i) { for (var q = 0; q < 8; q++) glass(i % 6, q, i > 5); }.bind(null, i)); return A;
  });
  H.cage = {
    reset: function (w) { W = w; CG = null; FLY = []; RING = []; SHARD = []; H.blades.reset(w); }, strike: strike, step: step, state: function () { return CG; },
    on: function () { return !!CG && CG.m === "hold" && !W.over; }, // 지금 묶고 있나
    holds: function (f) { return !!CG && CG.m === "hold" && f.bind === CG.tie; },
    jailed: jailed, // 본체를 가두고 있나
    ram: function (f) { return !!CG && CG.jail.some(function (j) { return j.f === f && (j.hit || j.up); }); }, // 들이받는 자세
    wave: function (f) { return Math.round(Math.sin(W.t * 7.5 + f.y * 0.06) * (1.2 + 1.6 * CG.u)); }, // 묶인 적도 물결에 맞춰 흔들림
    under: function () {
      if (W.over === "lose") return; if (CG && (CG.m !== "rest" || W.t - CG.end < FADE)) H.hill.up(CG.hz || 0, ground); H.blades.under();
      RING.forEach(H.hill.lifted(function (r) { var u = r.t / 0.42; P.art.wave(ax(r.x), ay(r.y), r.r / P.U, r.in ? 0.55 + u * 0.44 : u, r.c, SY, !r.in); }));
    },
    stand: function (W, L) { if (!CG || CG.m !== "hold" || W.over) return; for (var j = 0; j < 10; j++) (function (j) { L.push([CG.y + ((j + 0.5) / 5 - 1) * CG.r * SY, function () { H.hill.up(CG.hz || 0, function () { wall(j); }); }]); })(j); },
    over: function () {
      if (!CG || W.over === "lose") return; H.blades.over(); var g = P.q, i, a, u, e, x, y, v = W.t - CG.end, k;
      if (CG.m === "lay") for (i = 0; i < CG.N; i++) { // 이단의 손에서 부적이 차례로 날아가 섬
        u = Math.min(1, (CG.t - i * 0.006) / 0.26); if (u <= 0) continue; e = 1 - (1 - u) * (1 - u); a = at(i); x = ax(CG.from[0] + (CG.x + Math.cos(a) * CG.r - CG.from[0]) * e); y = ay(CG.from[1] + (CG.y + Math.sin(a) * CG.r * SY - CG.from[1]) * e) - Math.round(Math.sin(u * Math.PI) * 26); k = u < 1 ? [3, 11, 15, 7][(Math.floor(W.t * 24) + i) & 3] : [3, 7, 11, 15][Math.min(3, Math.floor(Math.abs(Math.sin(a)) * 4))]; g.drawImage(slip(k, 0, u < 1), x - (k >> 1) - 1, y - 30);
      }
      if (CG.m === "rest" && v < 0.34 && !CG.broke) { for (i = 0; i < 8; i++) { u = (v - (i % 3) * 0.03) / 0.28; if (u > 0 && u < 1) pillar(ax(CG.x + Math.cos(i / 8 * TAU + CG.spin) * CG.r * 0.8), ay(CG.y + Math.sin(i / 8 * TAU + CG.spin) * CG.r * 0.8 * SY), u, i); } for (i = 0; i < 7; i++) { u = (v - (i ? 0.02 + i % 3 * 0.035 : 0)) / 0.26; a = i * TAU / 6 + 0.5 + CG.spin; e = i ? CG.r * (i % 2 ? 0.5 : 0.66) : 0; if (u > 0 && u < 1) P.fx("r_blast", P.at("r_blast", u), ax(CG.x + Math.cos(a) * e), ay(CG.y + Math.sin(a) * e * SY - 12), false, i ? 1 : 2); } }
      FLY.forEach(function (p) { u = p.t / 0.7; if (u > 0.6 && Math.floor(W.t * 30 + p.p) % 2) return; k = [3, 11, 15, 7][(Math.floor(W.t * 18) + p.p) & 3]; g.globalAlpha = 1 - u * 0.6; g.drawImage(slip(k, p.c, u < 0.2), ax(p.x) - (k >> 1), ay(p.y) - Math.round(p.z / P.U) - 22 - Math.round(p.hz || 0), k + 2, Math.max(4, Math.round(27 * (1 - u)))); g.globalAlpha = 1; }); // 타면서 흩어짐
      SHARD.forEach(function (p) { u = p.t / p.max; g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; k = glass(p.i, ((Math.floor(p.r) % 8) + 8) % 8, p.big); g.drawImage(k, ax(p.x) - 8, ay(p.y) - Math.round(p.z / P.U) - 8 - Math.round(p.hz || 0)); }); g.globalAlpha = 1;
    },
    plain: function (g) { // 도트 그림을 못 불러온 기기
      H.blades.plain(g); if (!CG || CG.m === "rest" || W.over === "lose") return; var c = tone(heat(CG.u)), i, a; g.save(); g.fillStyle = "rgba(" + c + ",0.18)"; g.strokeStyle = "rgb(" + c + ")"; g.lineWidth = 3; g.beginPath(); for (i = 0; i < 8; i++) g.lineTo(CG.x + Math.cos(i / 8 * TAU + CG.spin) * CG.r, CG.y + Math.sin(i / 8 * TAU + CG.spin) * CG.r * SY); g.closePath(); g.fill(); g.stroke(); for (i = 0; i < CG.N; i++) { a = at(i); g.fillStyle = "rgba(" + c + ",0.8)"; g.fillRect(CG.x + Math.cos(a) * CG.r - 7, CG.y + Math.sin(a) * CG.r * SY - 36, 14, 34); } g.restore();
    }
  };
})();
