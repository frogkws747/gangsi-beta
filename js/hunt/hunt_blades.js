/**
 * 명상수련 벽조목 단검 (hunt_blades) — 금강결계 안에서, 꾹 누르는 동안 작은 단검 셋이 별을 그리며 벰. 부르는 곳은 hunt_cage.js
 * - 나옴: 벽이 서는 동안 마법진의 꼭짓점 셋에서 솟아올라 별의 첫 줄로 몸을 돌림
 * - 벰: 반 박마다 셋이 저마다 별의 한 줄을 그음. 박에 딱 맞춰 꼭짓점에 꽂히고, 한 박이면 다섯 줄이 이어져 별 하나가 완성 → 번쩍. 별은 천천히 돌아 빈틈이 없음
 * - 그은 줄은 하얗게 → 금빛 → 붉게 식으며 남음 (결계가 붉어질수록 같이 붉어짐)
 * - 떼면 단검이 떠올라 사라지고, 결계는 곧 박자에 맞춰 터짐. 숫자는 hunt_rules.js 의 BLADE
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, K = H.kit, V = H.vfx, TAU = Math.PI * 2, SY = 0.82, LW = 180, LH = 17, W = null, B = null, POP = [];
  function beat() { return H.music.beat(); }
  function pt(i) { var a = -TAU / 4 + (i * 2 % 5) / 5 * TAU + B.rot; return [B.x + Math.cos(a) * B.R, B.y + Math.sin(a) * B.R * SY]; } // 한붓그리기 차례로 i 번째 꼭짓점
  function edge(e) { return [pt(e), pt(e + 1)]; }
  function way(e) { var q = edge(e); return Math.atan2(q[1][0] - q[0][0], q[0][1] - q[1][1]); } // 단검 그림은 위가 0
  function turn(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }
  function line(j, q) { return ((q - B.s0 + j * 2) % 5 + 5) % 5; } // 단검 j 가 반 박 q 에 긋는 줄: 셋이 두 번이면 다섯 줄을 다 그음

  function start(C, b) {
    B = { C: C, x: C.x, y: C.y, R: C.r * X.BLADE.r, rot: 0, m: "born", t: 0, s0: Math.max(Math.ceil((b * 2 + 0.5) / 2) * 2, C.m === "lay" ? (C.b0 + 1) * 2 : 0), E: [], flash: 0, L: [0, 1, 2].map(function (j) { return { j: j, x: 0, y: 0, z: 0, a: 0, old: [] }; }), pb: b }; B.b0 = b; B.q = B.s0; H.sfx.cage("call");
  }
  function cut(dmg, c) { // 반 박 마디: 세 줄에 닿은 적을 한꺼번에 셈 (두 줄에 겹쳐 맞으면 더 아픔)
    var q = B.q, D = [0, 1, 2].map(function (j) { var e = line(j, q), v = edge(e), l; B.E[e] = W.t; l = { x: v[0][0], y: v[0][1], dx: v[1][0] - v[0][0], dy: v[1][1] - v[0][1] }; l.n = l.dx * l.dx + l.dy * l.dy; POP.push({ x: v[1][0], y: v[1][1], t: 0, hz: B.C.hz, a: way(e) }); return l; }), n = 0, full = (q - B.s0) % 2 === 1;
    W.foes.slice().forEach(function (f) { if (f.dead || W.over || f.born < 0.1) return; var k = 0, h = null; D.forEach(function (l) { var u = Math.max(0, Math.min(1, ((f.x - l.x) * l.dx + (f.y - l.y) * l.dy) / l.n)); if (Math.hypot(f.x - l.x - l.dx * u, (f.y - l.y - l.dy * u) * 1.15) < X.BLADE.w + f.r) { k++; h = l; } }); if (!k) return;
      if (n++ < 9) { H.fx.burst(f.x, f.y - f.h * 0.45, c, 0.55, Math.atan2(h.dy, h.dx)); if (POP.length < 40) POP.push({ x: f.x, y: f.y, h: f.h * 0.45, t: 0, hz: f.hz || 0, a: Math.atan2(h.dx, -h.dy), hit: 1 }); } H.world.hurt(f, dmg(X.BLADE.k) * (1 + (k - 1) * 0.5) * (f.boss ? X.BLADE.boss : 1), c, h.dx, h.dy, "dot"); if (!f.dead) f.flash = 0.1; });
    if (n) { H.fx.shake(full ? 5 : 2.5); H.sfx.hit(full ? 0.8 : 0.5); } H.sfx.cage(full ? "star" : "blade", q - B.s0); if (full) { B.flash = 1; H.fx.punch(0.02); H.buzz(12); }
  }
  function step(dt, C, dmg, c) { // C = 지금의 결계, c = 결계의 빛깔
    POP = POP.filter(function (p) { return (p.t += dt) < 0.16; }); var on = !!C && !!W.chain && !W.over && C.m !== "rest", b = beat(), q, u, k;
    if (B && (B.m === "gone" && B.t > 0.9 || B.C !== C && on)) B = null; if (on && (!B || B.m === "gone")) start(C, b); if (!B) return; B.t += dt; B.flash *= Math.exp(-dt * 7); B.rot += dt * X.BLADE.spin; B.c = c;
    if (Math.abs(b - B.pb) > 2) { k = Math.round(b - B.pb) * 2; B.s0 += k; B.q += k; B.b0 += k / 2; } B.pb = b; // 노래가 바뀜
    if (!on && B.m !== "gone") { B.m = "gone"; B.t = 0; } B.L.forEach(function (s) { s.old.unshift([s.x, s.y, s.z, s.a]); if (s.old.length > 3) s.old.pop(); });
    if (B.m === "gone") { B.L.forEach(function (s) { s.z += dt * 150; s.a += dt * 20; }); return; }
    if (B.m === "born") { // 솟아오름 → 첫 줄 쪽으로 몸을 돌림
      u = Math.max(0, Math.min(1, (b - B.b0) / Math.max(0.25, B.s0 / 2 - B.b0))); B.L.forEach(function (s) { var e = line(s.j, B.s0), p = pt(e), v = Math.min(1, u / 0.45); s.x = p[0]; s.y = p[1]; s.z = (1 - Math.pow(1 - v, 3)) * 30 - Math.max(0, u - 0.6) / 0.4 * 12; s.a = turn(0, way(e)) * Math.pow(Math.max(0, (u - 0.5) / 0.5), 2); s.up = v; }); if (b * 2 >= B.s0) { B.m = "cut"; B.q = B.s0; } else return;
    }
    while (b * 2 >= B.q + 1 && B.q - B.s0 < 9999) { cut(dmg, c); B.q++; if (b * 2 > B.q + 4) B.q = Math.floor(b * 2); }
    u = Math.max(0, Math.min(1, b * 2 - B.q)); B.u = Math.pow(Math.max(0, (u - 0.28) / 0.72), 1.8); // 몸을 돌려 살짝 물러났다가, 점점 빨라져 박에 꽂힘
    B.L.forEach(function (s) { var e = line(s.j, B.q), v = edge(e), w = way(e), back = B.q === B.s0 ? w : way(e + 4), r = Math.min(1, u / 0.28), p = Math.sin(r * Math.PI) * 9 * (u < 0.28 ? 1 : 0), dx = v[1][0] - v[0][0], dy = v[1][1] - v[0][1], m = Math.hypot(dx, dy) || 1; s.a = u < 0.28 ? back + turn(back, w) * (r * r * (3 - 2 * r)) : w; s.x = v[0][0] + dx * B.u - dx / m * p; s.y = v[0][1] + dy * B.u - dy / m * p; s.z = 18; s.up = 1; });
  }

  // ---------- 그림 ----------
  function hue(c) { c = c.split(",").map(Number); var D = [0, 0, c.map(function (v) { return Math.round(v * 0.55); }), c, c.map(function (v) { return Math.round(v + (255 - v) * 0.35); }), c.map(function (v) { return Math.round(v + (255 - v) * 0.72); }), [255, 255, 250]]; return D; }
  function trail(c, n) { // 별의 한 줄: 0 하얗게 달아오름 · 1 금빛 · 2 식어 감. 3 = 단검 뒤에 붙는 칼바람 (머리 쪽이 굵음)
    return P.paint("blade" + n + "/" + c, LW, LH, function (g) {
      var F = V.field(LW, LH), x, y, t, w, d, R = V.dice(n * 9 + 4), e = 0; for (x = 0; x < LW; x++) { t = x / (LW - 1); if (x % 7 === 0) e = R() * 0.5; w = n === 3 ? 0.4 + 5.2 * Math.pow(t, 1.8) : [3.4, 2.5, 1.7][n] * Math.min(1, Math.min(t, 1 - t) * 9 + 0.25) * (0.8 + e * 0.6); for (y = -8; y <= 8; y++) { d = Math.abs(y) / w; if (d < 1.6) V.set(F, x, 8 + y, (n === 3 ? 6.6 * Math.pow(t, 0.55) : [6.9, 5.2, 3.9][n]) * (d < 0.35 ? 1 : Math.max(0, 1 - (d - 0.35) / 1.25))); } }
      V.bake(F, g, hue(c));
    });
  }
  function lay(k, x0, y0, x1, y1, u0, u1, al, add) { // 미리 그려 둔 줄을 두 점 사이에 눕혀 찍음
    var g = P.q, l = Math.hypot(x1 - x0, y1 - y0), a = u0 * LW, w = (u1 - u0) * LW; if (l < 2 || w < 1 || al <= 0.02) return; g.save(); g.globalAlpha = Math.min(1, al); if (add) g.globalCompositeOperation = "lighter"; g.translate(Math.round(x0), Math.round(y0)); g.rotate(Math.atan2(y1 - y0, x1 - x0)); g.drawImage(k, a, 0, w, LH, u0 * l, -LH / 2, (u1 - u0) * l, LH); g.restore();
  }
  function pop(n, hit, c) { // 꼭짓점에 꽂힌 불꽃 · 적을 벤 자국
    return P.paint("bladepop" + n + (hit ? "h" : "") + c, 72, 72, function (g) { var F = V.field(72, 72), R = V.dice(n * 5 + (hit ? 3 : 40)), i, a, r = [18, 32, 30][n]; if (hit) { V.spike(F, 36, 36, -TAU / 4, 0, r, [3.4, 2.4, 1.2][n], [7, 6, 4.2][n]); V.spike(F, 36, 36, TAU / 4, 0, r * 0.8, [3, 2, 1][n], [7, 6, 4][n]); } else { for (i = 0; i < 11; i++) { a = (i + R() * 0.7) / 11 * TAU; V.spike(F, 36, 36, a, n === 2 ? 12 : 0, r * (0.4 + R() * 0.6), [3.2, 2.6, 1.1][n], [7, 6, 3.8][n], { sy: 0.7 }); } } V.bake(F, g, hue(c)); });
  }
  function body(s, c) { // 단검 한 자루: 잔상 → 몸 → 날에 튀는 전기
    var g = P.q, im = P.img("dagger"), n = function (a) { return ((Math.round(a / TAU * 24) % 24) + 24) % 24 * 48; }, x = K.ax(s.x), y = K.ay(s.y) - Math.round(s.z), i, o, al = B.m === "gone" ? Math.max(0, 1 - B.t / 0.3) : 1; if (al <= 0) return;
    if (B.m !== "born") for (i = s.old.length - 1; i > 0; i--) { o = s.old[i]; g.globalAlpha = al * 0.4 / i; g.drawImage(P.sil("dagger", "#ffb648"), n(o[3]), 0, 48, 48, K.ax(o[0]) - 24, K.ay(o[1]) - Math.round(o[2]) - 24, 48, 48); }
    g.globalAlpha = al; P.light(c, x, y, 18, 0.4 * al); i = B.m === "born" ? Math.round(48 * s.up) : 48; if (i < 1) return; g.globalAlpha = al * 0.95; o = P.sil("dagger", "#ffd76a"); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (q) { g.drawImage(o, n(s.a), 0, 48, i, x - 24 + q[0], y - 24 + q[1], 48, i); }); g.globalAlpha = al; g.drawImage(im, n(s.a), 0, 48, i, x - 24, y - 24, 48, i); // 금빛 테두리를 둘러 적 무리 위에서도 보이게
    if (B.flash > 0.45 || B.m === "born" && s.up < 1) { g.globalAlpha = al * 0.8; g.drawImage(P.sil("dagger", "#fff"), n(s.a), 0, 48, i, x - 24, y - 24, 48, i); } g.globalAlpha = 1;
  }
  function pops(c) { POP.forEach(function (p) { var n = Math.min(2, Math.floor(p.t / 0.054)), k = pop(n, p.hit, c), x = K.ax(p.x), y = K.ay(p.y) - Math.round((p.h || 0) / P.U) - Math.round(p.hz || 0), g = P.q; if (!p.hit) return V.put(k, x, y, 36, 36, false, 1, true); g.save(); g.globalCompositeOperation = "lighter"; g.translate(x, y); g.rotate(p.a); g.drawImage(k, -36, -36); g.restore(); }); }
  function star(k) { // 그어 놓은 줄들. k = 진하기 (바닥에는 온전히, 적 위에는 비치게)
    var c = B.c, e, v, t, n, al, spb = H.music.bl || 0.5; for (e = 0; e < 5; e++) { if (B.E[e] === undefined) continue; t = (W.t - B.E[e]) / spb; n = B.flash > 0.5 || t < 0.14 ? 0 : t < 0.6 ? 1 : 2; al = B.m === "gone" ? 1 - B.t / 0.9 : t < 1.2 ? 1 : 1 - (t - 1.2); v = edge(e).map(function (q) { return [K.ax(q[0]), K.ay(q[1])]; }); lay(trail(c, n), v[0][0], v[0][1], v[1][0], v[1][1], 0, 1, al * k * (k < 1 && n > 1 ? 0.7 : 1), true); }
  }
  function ground() { // 바닥에 남는 별
    var c = B.c, v; star(1);
    if (B.m === "cut") B.L.forEach(function (s) { v = edge(line(s.j, B.q)); if (B.u > 0.02) lay(trail(c, 0), K.ax(v[0][0]), K.ay(v[0][1]), K.ax(v[1][0]), K.ay(v[1][1]), 0, B.u, 1, true); });
    if (B.flash > 0.08) P.light("255,240,200", K.ax(B.x), K.ay(B.y), Math.round(B.R / P.U * 0.62 / 6) * 6, B.flash * 0.5, SY);
    if (B.m !== "gone") { P.q.fillStyle = "#08050c"; B.L.forEach(function (s) { P.q.globalAlpha = 0.4 * s.up; P.ring(P.q, K.ax(s.x), K.ay(s.y), 0, 9, 0.4); }); P.q.globalAlpha = 1; }
  }
  function sky() { // 나는 단검과 칼바람
    var c = B.c, v, x, y; star(0.62); if (B.m === "cut") B.L.forEach(function (s) { v = edge(line(s.j, B.q)); if (B.u > 0.03) lay(trail(c, 3), K.ax(v[0][0]), K.ay(v[0][1]) - s.z, K.ax(s.x), K.ay(s.y) - s.z, 0, 1, 0.85, true); });
    if (B.m === "born") B.L.forEach(function (s) { x = K.ax(s.x); y = K.ay(s.y); if (s.up < 1) V.put(pop(Math.min(2, Math.floor(s.up * 3)), false, c), x, y, 36, 36, false, 1, true); P.light(c, x, y - 10, 24, 0.7 * (1 - s.up * 0.6)); });
    B.L.forEach(function (s) { body(s, c); });
  }
  H.blades = {
    reset: function (w) { W = w; B = null; POP = []; }, step: step, state: function () { return B; },
    warm: function (tone) { for (var A = [function () { ["#ffb648", "#ffd76a", "#fff"].forEach(function (c) { P.sil("dagger", c); }); }], n = 0; n < 30; n++) A.push(function (n) { var c = tone(Math.floor(n / 10) / 2), i = n % 10; if (i < 4) trail(c, i); else pop((i - 4) % 3, i > 6, c); }.bind(null, n)); return A; }, // 세 빛깔 그림 서른 장
    under: function () { if (B && B.c && W.over !== "lose") H.hill.up(B.C.hz || 0, ground); },
    over: function () { if (!B || !B.c || W.over === "lose") return; H.hill.up(B.C.hz || 0, sky); pops(B.c); },
    plain: function (g) { // 도트 그림을 못 불러온 기기
      if (!B || B.m === "gone") return; g.save(); g.strokeStyle = "rgb(" + B.c + ")"; g.lineWidth = 3; B.E.forEach(function (t, e) { var v = edge(e); g.globalAlpha = 0.7; g.beginPath(); g.moveTo(v[0][0], v[0][1]); g.lineTo(v[1][0], v[1][1]); g.stroke(); }); g.globalAlpha = 1; g.fillStyle = "#e08a3c"; B.L.forEach(function (s) { var a = s.a; g.beginPath(); g.moveTo(s.x + Math.sin(a) * 20, s.y - 18 - Math.cos(a) * 20); g.lineTo(s.x + Math.cos(a) * 7, s.y - 18 + Math.sin(a) * 7); g.lineTo(s.x - Math.cos(a) * 7, s.y - 18 - Math.sin(a) * 7); g.fill(); }); g.restore();
    }
  };
})();
