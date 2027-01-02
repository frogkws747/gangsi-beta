/**
 * 명상수련 천장부 (hunt_scroll) — 관통부의 완성형: 쪽빛 종이에 금글씨 두루마리가 화면 끝까지 바닥에 펼쳐지고, 글자가 타오르며 한 줄을 쓸어버림
 * - 파란 구슬을 맞히면 (아니면 네 번 맞힐 때마다) 한 장. 앞 장이 다 탄 뒤에만 (적어도 두 박 사이). 가로세로 가운데 적이 더 많이 걸리는 줄을 고름
 * - 한 박자 동안: 두루마리 축이 굴러가며 펼쳐지고 글자가 하나씩 떠오름 → 다음 박자에 처음부터 끝까지 글자가 차례로 타오르며 그 줄의 적을 태움
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 두루마리 폭 · 개수 = 엇갈려 펼치는 두루마리 (한 장까지, 그다음은 피해). 숫자는 hunt_rules.js 의 SCROLL
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, K = H.kit, W = null, L = [], n = 0, born = false, C = "255,206,92", HALF = 25, CELL = 48, OPEN = 0.5, SWEEP = 0.24;
  function half() { return Math.min(X.SCROLL.half * H.cards.stat("blue").size, 74); }
  function pick(side) { // 적이 가장 많이 걸리는 줄: side = "h" 가로 · "v" 세로 · 없으면 더 나은 쪽
    var h = half(), best = null, bs = -1, tall = H.view.h > H.view.w, F = W.foes.filter(K.seen); ["h", "v"].forEach(function (d) {
      if (side && d !== side) return; var lim = d === "h" ? [tall ? H.view.h / 2 - 190 : H.view.h / 2 - h - 40, tall ? H.view.h / 2 - 230 : H.view.h / 2 - h - 20] : [H.view.w / 2 - h - 12, H.view.w / 2 - h - 12], me = d === "h" ? W.y : W.x;
      F.concat([{ x: W.x, y: W.y, me: 1 }]).forEach(function (f) { var at = Math.max(me - lim[0], Math.min(me + lim[1], d === "h" ? f.y : f.x)), s = f.me ? 0.2 : 0; F.forEach(function (o) { if (Math.abs((d === "h" ? o.y : o.x) - at) < h + o.r) s += o.boss ? 6 : 1; }); if (d === (tall ? "v" : "h")) s *= 1.1; if (s > bs) { bs = s; best = { d: d, at: at }; } });
    }); return best;
  }
  function open(perfect, side) {
    var p = pick(side), v = p.d === "v", c = CELL * K.U(), len = v ? H.view.h : H.view.w, m = Math.ceil(len / 2 / c + 0.3), s = H.cards.stat("blue"), o = { v: v, at: p.at, a: (v ? W.y : W.x) - m * c, n: m * 2, c: c, h: half(), b0: Math.round(K.b), t: 0, p: perfect, hit: [], lit: 0, done: false, more: 1 + 0.15 * Math.max(0, s.num - 1), z: [] }, i;
    o.rev = !v; for (i = 0; i < o.n; i++) o.z.push(null); L.push(o); if (L.length > 4) L.shift(); H.sfx.scroll("open"); return o; // 가로는 옛 책처럼 오른쪽에서 왼쪽으로, 세로는 위에서 아래로
  }
  function cell(o, i) { var k = (o.rev ? o.n - 1 - i : i) + 0.5, q = o.a + k * o.c, x = o.v ? o.at : q, y = o.v ? q : o.at; if (o.z[i] === null) o.z[i] = P.on ? H.hill.z(x, y) : 0; return { x: x, y: y, hz: o.z[i] }; }
  function burn(o, i) { // i 번째 글자가 타오름
    var q = cell(o, i), j; if (i % 2 === 0) for (j = 0; j < 3; j++) K.chip({ k: "ember", x: q.x + (Math.random() - 0.5) * 50, y: q.y + (Math.random() - 0.5) * 30, z: 6, vz: 90 + Math.random() * 120, vx: (Math.random() - 0.5) * 60, c: C, max: 0.6, hz: q.hz });
    for (j = 0; j < 3; j++) K.chip({ k: "ash", x: q.x + (Math.random() - 0.5) * 60, y: q.y + (Math.random() - 0.5) * 50, z: 4, vz: 70 + Math.random() * 110, vx: (Math.random() - 0.5) * 110, vy: (Math.random() - 0.5) * 60, g: 150, w: (Math.random() - 0.5) * 12, max: 0.7 + Math.random() * 0.4, hz: q.hz });
  }
  function strike(perfect) {
    n++; if (W.over || n < X.SCROLL.gap || !W.unroll && n < X.SCROLL.every) return; var s = H.cards.stat("blue"); W.unroll = false; n = 0; var o = open(perfect); if (s.num > 0) open(perfect, o.v ? "h" : "v");
  }
  function step(dt) {
    if (W.over) { L = []; return; } if (!born) { born = true; H.fx.slow(0.7, 0.5); H.fx.frame("heavy", C); H.fx.shake(14); n = 0; open(true); }
    L = L.filter(function (o) {
      o.t += dt; var u = K.b - o.b0, d, f0; if (u < 1) return true;
      if (!o.done) { o.done = true; o.s = 0; H.sfx.scroll("burn"); H.fx.stop(0.06); H.fx.shake(13); H.fx.punch(0.05); H.fx.frame("line", C); H.buzz([30, 16, 30]); }
      o.s += dt; f0 = Math.min(o.n, o.s / SWEEP * o.n); while (o.lit < f0) burn(o, o.lit++); d = K.dmg("blue", X.SCROLL.k, o.p) * o.more;
      W.foes.slice().forEach(function (f) { if (f.dead || W.over || o.hit.indexOf(f) >= 0) return; var k = ((o.v ? f.y : f.x) - o.a) / o.c, e = Math.abs((o.v ? f.x : f.y) - o.at); if (o.rev) k = o.n - k; if (k < -0.3 || k > f0 || e > o.h + f.r) return; o.hit.push(f); H.world.hurt(f, d, C, o.v ? 0 : o.rev ? -1 : 1, o.v ? 1 : -0.1, true); });
      if (o.s > SWEEP && !o.said) { o.said = 1; if (o.hit.length > 6) K.say(W.x, W.y - 110, "한 줄 " + o.hit.length + "마리!", C); } return o.s < SWEEP + 0.55;
    });
  }

  // ---------- 그림 ----------
  function paper(v, w, i) { // 쪽빛 종이 한 칸 (v = 세로 두루마리). w = 폭의 반(도트)
    return P.paint("scr" + (v ? "v" : "h") + w + "/" + i % 3, v ? w * 2 : CELL, v ? CELL : w * 2, function (g, k) {
      function R(c, a, b, l, t) { g.fillStyle = c; if (v) g.fillRect(a, b, l, t); else g.fillRect(b, a, t, l); } // a = 폭 쪽, b = 길이 쪽
      var W2 = w * 2, q, a, b; R("#0a0e2c", 0, 0, W2, CELL); R("#151d52", 1, 0, W2 - 2, CELL); R("#1c2768", 5, 0, W2 - 10, CELL);
      for (q = 0; q < 90; q++) { a = (q * 37 + i % 3 * 11) % (W2 - 12) + 6; b = (q * 61 + i % 3 * 29) % CELL; R(q % 9 ? q % 2 ? "#243180" : "#151d52" : "#c9983a", a, b, q % 9 ? 2 : 1, 1); }
      R("#8a5f1e", 2, 0, 3, CELL); R("#f0c860", 3, 0, 1, CELL); R("#8a5f1e", W2 - 5, 0, 3, CELL); R("#f0c860", W2 - 4, 0, 1, CELL);
      for (q = 0; q < CELL; q += 8) { R("#c9983a", 6, q + 2, 1, 4); R("#c9983a", 7, q + 3, 1, 1); R("#c9983a", W2 - 7, q + 2, 1, 4); R("#c9983a", W2 - 8, q + 3, 1, 1); } void k;
    });
  }
  function rod(v, w, fat) { // 두루마리 축: 말린 종이 + 붉은 나무 + 금 손잡이
    var M = w * 2 + 16; return P.paint("rod" + (v ? "v" : "h") + w + "/" + fat, v ? M : fat, v ? fat : M, function (g) {
      function R(c, a, b, l, t) { g.fillStyle = c; if (v) g.fillRect(a, b, l, t); else g.fillRect(b, a, t, l); } var q = Math.max(1, Math.round(fat * 0.28));
      R("#060818", 7, 0, M - 14, fat); R("#131a4a", 8, 1, M - 16, fat - 2); R("#2c3b94", 8, 1, M - 16, q); R("#5468cc", 8, 1 + (q >> 1), M - 16, 1); R("#c9983a", 10, 1, 2, fat - 2); R("#c9983a", M - 12, 1, 2, fat - 2);
      [0, M - 8].forEach(function (a) { var s = Math.max(0, (fat >> 1) - 4); R("#2a1208", a, s, 8, 8); R("#a8641c", a + 1, s + 1, 6, 6); R("#ffd76e", a + 1, s + 2, 6, 2); R("#fff2c0", a + 2, s + 2, 2, 1); });
    });
  }
  function rolled(o) { var u = K.b - o.b0, k = Math.min(1, Math.max(0, u / OPEN)); return o.n * (1 - Math.pow(1 - k, 2.2)); } // 지금까지 펼쳐진 칸 수
  function floor(o) {
    var g = P.q, w = Math.round(o.h / P.U), e = o.done ? o.n : rolled(o), i, q, x, y, m, k, u = K.b - o.b0, from = o.done ? Math.min(o.n, o.s / SWEEP * o.n) : 0, vis;
    for (i = Math.floor(from); i < Math.ceil(e); i++) {
      q = cell(o, i); x = K.ax(q.x); y = K.ay(q.y) - Math.round(q.hz); if (x < -90 || y < -90 || x > P.w + 90 || y > P.h + 90) continue; m = paper(o.v, w, i); vis = Math.min(1, e - i); k = Math.max(0, from - i);
      // 펼쳐지는 칸은 펼쳐진 만큼만, 타는 칸은 남은 만큼만
      var a0 = Math.round(k * CELL), a1 = Math.round(vis * CELL), len = a1 - a0; if (len < 1) continue; g.globalAlpha = 0.93;
      if (o.v) g.drawImage(m, 0, a0, w * 2, len, x - w, y - CELL / 2 + a0, w * 2, len); else { var sx = o.rev ? CELL - a1 : a0; g.drawImage(m, sx, 0, len, w * 2, x - CELL / 2 + sx, y - w, len, w * 2); } g.globalAlpha = 1;
      if (k) { g.fillStyle = "#fff2c0"; if (o.v) g.fillRect(x - w, y - CELL / 2 + a0, w * 2, 2); else g.fillRect(x - CELL / 2 + (o.rev ? CELL - a0 - 2 : a0), y - w, 2, w * 2); g.fillStyle = "#ff8a30"; if (o.v) g.fillRect(x - w, y - CELL / 2 + a0 + 2, w * 2, 3); else g.fillRect(x - CELL / 2 + (o.rev ? CELL - a0 - 5 : a0 + 2), y - w, 3, w * 2); }
      var ink = Math.min(1, (u - 0.16 - i / o.n * 0.5) * 7); if (ink > 0 && !k) { var hot = ink < 1 || u > 0.86 && !o.done; if (ink < 1) P.light(C, x, y, 30, 0.5); K.ink("word", i % 6, x, y, hot ? "#fff6d0" : "#f4c552", "#3a2208"); }
    }
    if (!o.done) { [[0, 9], [e, 9 + Math.round(9 * (1 - e / o.n))]].forEach(function (r) { var c = Math.min(o.n - 1, Math.floor(r[0])), f = r[0] - c - 0.5, z = cell(o, c), im = rod(o.v, w, r[1]), p = Math.round(f * CELL) * (o.rev ? -1 : 1); x = K.ax(z.x) + (o.v ? 0 : p); y = K.ay(z.y) - Math.round(z.hz) + (o.v ? p : 0); g.globalAlpha = 0.35; g.fillStyle = "#04030a"; if (o.v) g.fillRect(x - w, y, w * 2, r[1]); else g.fillRect(x - 2, y - w + 3, r[1], w * 2); g.globalAlpha = 1; g.drawImage(im, x - (im.width >> 1), y - (im.height >> 1)); }); }
  }
  function rise(o, i) { // 타오르는 글자: 종이에서 솟아올라 흩어짐
    var u = (o.s - i / o.n * SWEEP) / 0.45, q = cell(o, i), x = K.ax(q.x), y = K.ay(q.y) - Math.round(q.hz), z = Math.round(44 * (1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 2.4))), g = P.q; if (u < 0 || u >= 1) return;
    P.light(C, x, y - Math.round(z * 0.5), 36, 0.8 * (1 - u), 0.9); P.fx("fire_evo", P.at("fire_evo", u), x + (i & 1 ? 13 : -13), y + 12, true, 0.9, i & 1);
    if (u < 0.75) { g.globalAlpha = u > 0.5 ? 0.5 : 1; K.ink("word", i % 6, x, y - z - 8, u < 0.2 ? "#ffffff" : u < 0.45 ? "#ffe9a0" : "#ff9a3c", "#6a1408"); g.globalAlpha = 1; }
  }
  H.warm.add("blue", function () {
    var w = Math.round(half() / P.U), A = [], i, f, v; for (v = 0; v < 2; v++) for (i = 0; i < 3; i++) A.push(paper.bind(null, !!v, w, i)); for (v = 0; v < 2; v++) for (f = 9; f < 19; f++) A.push(rod.bind(null, !!v, w, f));
    for (i = 0; i < 6; i++) [["#fff6d0", "#3a2208"], ["#f4c552", "#3a2208"], ["#ffffff", "#6a1408"], ["#ffe9a0", "#6a1408"], ["#ff9a3c", "#6a1408"]].forEach(function (c) { A.push(K.inked.bind(null, "word", i, c[0], c[1])); }); return A.concat(K.bits("ash", 10));
  });
  H.scroll = K.add("blue", {
    reset: function (w) { W = w; L = []; n = 0; born = false; W.unroll = false; }, strike: strike, step: step,
    state: function () { var o = L[0]; return o ? { L: L, o: o, u: K.b - o.b0, x: o.v ? o.at : W.x, y: o.v ? W.y : o.at, c: { x: o.v ? o.at : o.a + o.n * o.c / 2, y: o.v ? o.a + o.n * o.c / 2 : o.at } } : null; },
    under: function () { if (P.on) L.forEach(floor); },
    stand: function (Q) { L.forEach(function (o) { if (!o.done) return; for (var i = 0; i < o.lit; i++) { var q = cell(o, i); if (o.s - i / o.n * SWEEP < 0.45) Q.push([q.y + 4, rise.bind(null, o, i)]); } }); },
    plain: function (g) { L.forEach(function (o) { var e = o.done ? o.n : rolled(o), f = o.done ? Math.min(o.n, o.s / SWEEP * o.n) : 0, a = o.a + (o.rev ? o.n - e : f) * o.c, l = (e - f) * o.c; g.fillStyle = "#1c2768"; g.strokeStyle = "#f0c860"; g.lineWidth = 3; if (o.v) { g.fillRect(o.at - o.h, a, o.h * 2, l); g.strokeRect(o.at - o.h, a, o.h * 2, l); } else { g.fillRect(a, o.at - o.h, l, o.h * 2); g.strokeRect(a, o.at - o.h, l, o.h * 2); } }); }
  });
})();
