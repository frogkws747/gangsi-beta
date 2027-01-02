/**
 * 명상수련 완성 스킬 도구 (hunt_kit) — 완성 스킬들이 같이 쓰는 것: 그림 자리표 · 박자 세기 · 자리 고르기 · 튀는 조각 · 차례대로 부르기
 * - 완성 스킬 파일은 H.kit.add("술법 이름", { reset, strike, step, under, stand, over, plain }) 로 등록. 그 술법이 완성됐을 때만 불림
 * - 그림: assets/pixel/evo.webp (tools/evo_dots.py). PIC = 칸의 가운데 자리 o 와 칸마다 [x, y, 폭, 높이, 왼쪽 여백, 위 여백]
 * - 박자 K.b: 노래가 바뀌어도 끊기지 않고 이어지는 박 수 (정수가 되는 순간 = 노래의 박)
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, TAU = Math.PI * 2, W = null, ALL = [], BY = {}, BIT = [], pb = 0;
  var PIC = {
    lotus: { o: [88, 84], c: [[750,0,18,27,79,60],[769,0,40,46,68,43],[810,0,84,64,46,26],[0,109,131,81,23,20],[132,109,156,96,10,23],[289,109,148,92,14,22],[438,109,148,92,14,22],[587,109,148,92,14,22]] },
    wheel: { o: [29, 29], c: [[736,109,51,52,5,1],[788,109,51,51,4,2],[840,109,53,51,4,5],[894,109,51,50,4,5],[946,109,52,52,1,4],[0,206,50,51,3,4],[51,206,51,52,4,1],[103,206,52,50,3,3]] },
    word: { o: [20, 20], c: [[156,206,30,34,5,5],[187,206,30,34,5,5],[218,206,37,34,2,5],[256,206,35,34,2,6],[292,206,35,33,2,7],[328,206,35,33,2,6]] }
  };
  var K = H.kit = { b: 0 };
  function U() { return P.on ? P.U : 1.5; }
  K.ax = function (x) { return Math.round(x / P.U) + P.ox; };
  K.ay = function (y) { return Math.round(y / P.U) + P.oy; };
  K.U = U;
  // 시트의 한 칸: o 의 가운데 자리가 (x, y) 에 오게. f = { flip, z: 배, im: 다른 빛깔로 칠한 시트 }
  K.pic = function (name, i, x, y, f) {
    var d = PIC[name], r = d.c[i], z = (f && f.z) || 1, im = (f && f.im) || P.img("evo"), w = Math.round(r[2] * z), h = Math.round(r[3] * z), dx = Math.round((r[4] - d.o[0]) * z), dy = Math.round((r[5] - d.o[1]) * z), g = (f && f.g) || P.q;
    if (f && f.flip) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(im, r[0], r[1], r[2], r[3], dx, dy, w, h); g.restore(); } else g.drawImage(im, r[0], r[1], r[2], r[3], x + dx, y + dy, w, h);
  };
  K.cell = function (name, i) { return PIC[name].c[i]; };
  // 칸의 아래쪽만 (위에서 cut 도트부터): 꽃잎 앞쪽처럼 적보다 앞에 오는 부분
  K.low = function (name, i, x, y, cut, flip, z) { var d = PIC[name], r = d.c[i], t = Math.max(0, d.o[1] + cut - r[5]), g = P.q; if (t >= r[3]) return; g.save(); g.translate(x, y); g.scale(flip ? -1 : 1, 1); g.drawImage(P.img("evo"), r[0], r[1] + t, r[2], r[3] - t, Math.round((r[4] - d.o[0]) * z), Math.round((r[5] - d.o[1] + t) * z), Math.round(r[2] * z), Math.round((r[3] - t) * z)); g.restore(); };
  // 한 칸을 한 색으로 칠한 작은 그림 (테두리 색을 주면 한 도트 둘러서). 가운데 자리가 (x, y)
  function inked(name, i, c, edge) {
    var r = PIC[name].c[i]; return P.paint("ink" + name + i + c + (edge || ""), r[2] + 2, r[3] + 2, function (g, k) {
      function put(col, dx, dy) { var q = document.createElement("canvas"), t; q.width = r[2]; q.height = r[3]; t = q.getContext("2d"); t.drawImage(P.img("evo"), r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); t.globalCompositeOperation = "source-in"; t.fillStyle = col; t.fillRect(0, 0, r[2], r[3]); g.drawImage(q, 1 + dx, 1 + dy); void k; }
      if (edge) [[-1, 0], [1, 0], [0, 1], [0, -1]].forEach(function (v) { put(edge, v[0], v[1]); }); put(c, 0, 0);
    });
  }
  K.inked = inked;
  K.ink = function (name, i, x, y, c, edge) { var d = PIC[name], r = d.c[i]; P.q.drawImage(inked(name, i, c, edge), x + r[4] - d.o[0] - 1, y + r[5] - d.o[1] - 1); };
  // 딱 떨어지는 다각형 (흐린 가장자리 없이)
  K.poly = function (g, pts) {
    var y0 = Infinity, y1 = -Infinity, n = pts.length, y, i, a, b, xs; pts.forEach(function (p) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (y = Math.ceil(y0 - 0.5); y <= Math.floor(y1 - 0.5); y++) { xs = []; for (i = 0; i < n; i++) { a = pts[i]; b = pts[(i + 1) % n]; if (a[1] <= y + 0.5 !== b[1] <= y + 0.5) xs.push(a[0] + (y + 0.5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort(function (p, q) { return p - q; }); for (i = 0; i + 1 < xs.length; i += 2) { a = Math.round(xs[i]); b = Math.round(xs[i + 1]); if (b > a) g.fillRect(a, y, b - a, 1); } }
  };
  // 불꽃 그림(fx 시트의 한 장면)을 다른 빛깔로: 밝기에 따라 일곱 색으로 갈아 끼움
  K.hue = function (name, i, c) {
    var d = window.GangsiPxData.fx[name], r = d[2][i]; return P.paint("hue" + name + i + c, d[0], d[1], function (g) {
      g.drawImage(P.img("fx"), r[0], r[1], r[2], r[3], r[4], r[5], r[2], r[3]); var I = g.getImageData(0, 0, d[0], d[1]), a = I.data, m = P.ramp(c).map(function (s) { return s.match(/\d+/g).map(Number); }), k, v;
      for (k = 0; k < a.length; k += 4) if (a[k + 3]) { v = m[Math.min(6, Math.floor((a[k] * 0.3 + a[k + 1] * 0.59 + a[k + 2] * 0.11) / 255 * 7.4))]; a[k] = v[0]; a[k + 1] = v[1]; a[k + 2] = v[2]; } g.putImageData(I, 0, 0);
    });
  };

  // ---------- 세기 · 자리 ----------
  K.dmg = function (id, k, perfect) { return H.world.power(null) * k * H.cards.stat(id).dmg * (W.kin[id] >= 2 ? 1.4 : 1) * (perfect ? 1.15 : 1); };
  K.light = function (f) { return !f.boss && !f.mob && !f.bind; }; // 끌거나 덮을 수 있는 적
  K.near = function (x, y, r, fn) { W.foes.slice().forEach(function (f) { if (!f.dead && !W.over && f.born > 0.1 && Math.hypot(f.x - x, (f.y - y) * 1.2) < r + f.r) fn(f); }); };
  K.seen = function (f) { return !f.dead && f.born > 0.2 && Math.abs(f.x - W.x) < H.view.w / 2 - 6 && Math.abs(f.y - W.y) < H.view.h / 2 - 20; };
  // 적이 가장 몰린 곳. not = 피할 자리들 [{x, y}], away = 이단에게서 이만큼은 떨어짐
  K.spot = function (r, not, away, k) {
    var tall = H.view.h > H.view.w, vx = Math.max(20, H.view.w / 2 - r * (k || 0.95)), up = Math.max(20, H.view.h / 2 - r * 0.8 - (tall ? 150 : 60)), dn = Math.max(20, tall ? H.view.h / 2 - 240 : H.view.h / 2 - r * 0.8 - 30), best = null, bs = 0, s;
    W.foes.forEach(function (f) { if (!K.seen(f) || (not || []).some(function (q) { return Math.hypot(q.x - f.x, q.y - f.y) < r * 1.1; })) return; var c = f.boss ? 7 : 1; W.foes.forEach(function (o) { if (o !== f && !o.dead && Math.hypot(o.x - f.x, o.y - f.y) < r * 0.8) c++; }); c /= Math.hypot(f.x - W.x, f.y - W.y) + 170; if (c > bs) { bs = c; best = f; } });
    s = best ? { x: best.x, y: best.y, f: best } : { x: W.x + (Math.random() - 0.5) * vx, y: W.y + (Math.random() - 0.5) * 120, f: null }; s.x = Math.max(W.x - vx, Math.min(W.x + vx, s.x)); s.y = Math.max(W.y - up, Math.min(W.y + dn, s.y));
    if (away) { var dx = s.x - W.x, dy = (s.y - W.y) * 1.25, d = Math.hypot(dx, dy); if (d < 1) { dx = W.face === "left" ? -1 : 1; dy = 0; d = 1; } if (d < away) { s.x = W.x + dx / d * away; s.y = W.y + dy / d * away / 1.25; } }
    if (W.room) H.room.hold(s, r / U() * 0.6); return s;
  };
  K.lift = function (o, dt) { var z = P.on ? H.hill.z(o.x, o.y) : 0; if (o.hz === undefined) o.hz = z; else o.hz += (z - o.hz) * Math.min(1, 9 * dt); };
  K.say = function (x, y, text, c) { if (!W.over) W.fx.push({ k: "text", x: x, y: y, text: text, c: c, t: 0, max: 1, pop: 1, big: 1 }); };
  // 이단을 덮을 때 비쳐 보이게: 그림이 이단보다 앞이고 겹치면 1 보다 작은 값 (hw = 그림 반 폭, hh = 높이, 세상 칸)
  K.veil = function (x, y, hw, hh) { if (y < W.y - 4 || W.over) return 1; var dx = Math.abs(x - W.x) - hw, dy = y - hh - W.y; return dx > 14 || dy > 10 ? 1 : 0.42; };

  // ---------- 튀는 조각 ----------
  // 종류마다 [그림 몇 가지, 폭, 그리는 법(g, 몇째, 반 바퀴 가운데 어디)] : 얼음 조각 · 종잇조각 · 쇳조각 · 불티
  var KIND = {
    ice: [10, function (g, i, a) { var L = [[-7, -2, 6, -5, 3, 4], [-6, 3, 1, -7, 6, 2], [-4, -5, 7, 0, -3, 5], [-8, 1, 0, -3, 8, 0, 0, 3], [-3, -4, 4, -2, 2, 5, -4, 3]][i % 5], p = [], q, c = Math.cos(a), s = Math.sin(a), T = ["#173a6c", "#9fe0ff", "#ffffff"]; for (q = 0; q < L.length; q += 2) p.push([10 + L[q] * c - L[q + 1] * s, 10 + L[q] * s + L[q + 1] * c]); g.fillStyle = T[0]; K.poly(g, p.map(function (v) { return [10 + (v[0] - 10) * 1.3, 10 + (v[1] - 10) * 1.3]; })); g.fillStyle = T[1]; K.poly(g, p); g.fillStyle = T[2]; P.line(g, p[0][0], p[0][1], p[1][0], p[1][1]); }],
    rock: [9, function (g, i, a) { var c = Math.cos(a), s = Math.sin(a), z = 0.75 + i % 5 * 0.12, p = [[-6, -2], [-1, -5], [5, -3], [6, 2], [0, 5], [-5, 3]].map(function (v, k) { var q = z * (1 - (i * 7 + k * 5) % 4 * 0.1); return [9 + (v[0] * c - v[1] * s) * q, 9 + (v[0] * s + v[1] * c) * q]; }); g.fillStyle = "#17101c"; K.poly(g, p); g.fillStyle = "#6b5560"; K.poly(g, p.map(function (v) { return [9 + (v[0] - 9) * 0.74, 8.4 + (v[1] - 9) * 0.66]; })); g.fillStyle = "#ffc45a"; P.line(g, p[4][0], p[4][1], p[5][0], p[5][1]); }], // 땅이 깨져 튀는 돌. 아래쪽이 금빛으로 달아오름
    ash: [7, function (g, i, a) { var c = Math.cos(a), s = Math.sin(a), h = 3 * Math.abs(s) + 0.6, p = [[-4, -h], [4, -h * 0.6], [3, h], [-3, h * 0.8]].map(function (v) { return [7 + v[0] * c - v[1] * 0.3, 7 + v[0] * s * 0.5 + v[1]]; }); g.fillStyle = "#0c1030"; K.poly(g, p); g.fillStyle = i % 2 ? "#3a4a9c" : "#e8b84a"; P.line(g, p[0][0], p[0][1], p[1][0], p[1][1]); }]
  };
  // 그림 한 칸을 유리처럼 쪼갠 조각들: n = 가로로 몇 칸. 조각마다 [x, y, 그림] (칸의 가운데 자리에서 잰 자리)
  var CUT = {};
  K.cut = function (name, i, n) {
    var k = name + i + "/" + n; if (CUT[k]) return CUT[k]; if (!P.on) return []; var d = PIC[name], r = d.c[i], s = r[2] / n, m = Math.max(1, Math.round(r[3] / s)), N = [], out = [], x, y;
    function rnd(a, b) { var v = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return v - Math.floor(v) - 0.5; }
    for (y = 0; y <= m; y++) for (x = 0; x <= n; x++) N.push([(x + (x && x < n ? rnd(x, y) * 0.8 : 0)) * s, (y + (y && y < m ? rnd(y, x + 9) * 0.8 : 0)) * r[3] / m]);
    for (y = 0; y < m; y++) for (x = 0; x < n; x++) { var a = N[y * (n + 1) + x], b = N[y * (n + 1) + x + 1], c = N[(y + 1) * (n + 1) + x + 1], e = N[(y + 1) * (n + 1) + x]; ((x + y) & 1 ? [[a, b, e], [b, c, e]] : [[a, b, c], [a, c, e]]).forEach(function (t) {
      var x0 = Math.floor(Math.min(t[0][0], t[1][0], t[2][0])), y0 = Math.floor(Math.min(t[0][1], t[1][1], t[2][1])), w = Math.ceil(Math.max(t[0][0], t[1][0], t[2][0])) - x0, h = Math.ceil(Math.max(t[0][1], t[1][1], t[2][1])) - y0, q = document.createElement("canvas"), g, I, v, full = 0; if (w < 4 || h < 4) return; q.width = w; q.height = h; g = q.getContext("2d");
      g.fillStyle = "#fff"; K.poly(g, t.map(function (p) { return [p[0] - x0, p[1] - y0]; })); g.globalCompositeOperation = "source-in"; g.drawImage(P.img("evo"), r[0] + x0, r[1] + y0, w, h, 0, 0, w, h); I = g.getImageData(0, 0, w, h).data; for (v = 3; v < I.length; v += 4) if (I[v]) full++; if (full < 24) return;
      out.push([x0 + w / 2 + r[4] - d.o[0], y0 + h / 2 + r[5] - d.o[1], q]); }); }
    return (CUT[k] = out);
  };
  K.chip = function (o) { if (BIT.length > 220) BIT.shift(); BIT.push(Object.assign({ z: 6, vx: 0, vy: 0, vz: 0, t: 0, max: 0.8, a: Math.random() * 12, w: (Math.random() - 0.5) * 22, i: Math.floor(Math.random() * 10), g: 430 }, o)); };
  function piece(k, i, n) { var d = KIND[k]; return P.paint("bit" + k + i + "/" + n, d[0] * 2, d[0] * 2, function (q) { d[1](q, i, n / 12 * TAU); }); }
  K.bits = function (k, many) { var A = [], i; for (i = 0; i < many; i++) A.push(function (i) { for (var n = 0; n < 12; n++) piece(k, i, n); }.bind(null, i)); return A; }; // 미리 그려 둘 목록
  function bits() {
    var g = P.q; BIT.forEach(function (p) {
      var x = K.ax(p.x), y = K.ay(p.y) - Math.round(p.z + (p.hz || 0)), u = p.t / p.max, m, d, n; if (x < -12 || y < -12 || x > P.w + 12 || y > P.h + 12) return; if (u > 0.75) g.globalAlpha = 0.5;
      if (p.k === "ember") { m = P.ramp(p.c || "255,120,40"); g.fillStyle = m[u < 0.25 ? 6 : u < 0.5 ? 5 : u < 0.75 ? 4 : 3]; P.dot(g, x, y, u < 0.45 ? 2 : 1); g.fillStyle = m[2]; P.dot(g, x - p.vx * 0.02, y + p.vz * 0.02, 1); }
      else if (p.k === "dust") { g.globalAlpha = 0.7 * (1 - u); g.fillStyle = p.c || "#8a7468"; n = 2 + Math.floor(u * 4); P.dot(g, x - n, y, n); P.dot(g, x, y - 1, n); }
      else if (p.k === "bead") { m = K.beadArt(1); g.drawImage(m, x - 3, y - 3); }
      else if (p.im) { m = Math.cos(p.a); n = Math.max(1, Math.round(p.im.width * Math.abs(m))); d = p.im.height; g.drawImage(p.im, x - (n >> 1), y - (d >> 1), n, d); if (Math.abs(m) > 0.93) { g.globalCompositeOperation = "lighter"; g.drawImage(p.im, x - (n >> 1), y - (d >> 1), n, d); g.globalCompositeOperation = "source-over"; } } // 뒤집히며 날아가는 조각. 정면일 때 번쩍
      else { d = KIND[p.k]; n = ((Math.round(p.a / TAU * 12) % 12) + 12) % 12; m = piece(p.k, p.k === "ash" ? p.i : p.i % 5, n); g.drawImage(m, x - d[0], y - d[0]); }
      g.globalAlpha = 1;
    });
  }

  // ---------- 차례대로 부르기 ----------
  K.add = function (id, m) { ALL.push(m); m.id = id; BY[id] = m; return m; };
  K.of = function (id) { return BY[id]; };
  K.reset = function (w) { W = w; BIT = []; K.b = 0; pb = H.music.beat(); ALL.forEach(function (m) { m.reset(w); }); };
  function sweep() { // 진화한 술법이 하나라도 있으면 박자마다 몸 가까이 온 대장의 탄이 부적 재가 되어 흩어짐 (본체의 탄은 그대로)
    var R = X.SWEEP, c = null, id; for (id in W.evo) if (W.evo[id]) c = X.ARTS[id].c || X.ORBS[id].c; if (!c || !R) return;
    W.bad = W.bad.filter(function (s) { if (!s.d || Math.hypot(s.x - W.x, s.y - W.y + 22) > R) return true; for (var i = 0; i < 4; i++) K.chip({ k: "ember", x: s.x, y: s.y + 20, z: 14, vx: (s.x - W.x) * 1.6 + (Math.random() - 0.5) * 90, vy: (s.y - W.y) * 1.2 + (Math.random() - 0.5) * 70, vz: 40 + Math.random() * 60, c: c, max: 0.34 }); return false; });
    W.foes.forEach(function (f) { var x = f.x - W.x, y = f.y - W.y, m = Math.hypot(x, y) || 1; if (f.boss || m > R + f.r || !(f.mini || f.kind === "big")) return; if (f.act) { f.act = ""; f.wait = 1.6; } f.vx += x / m * 190; f.vy += y / m * 190; }); // 대장 · 큰 사념체는 밀려나고 돌진이 끊김
  }
  K.strike = function (perfect) { sweep(); ALL.forEach(function (m) { if (W.evo[m.id]) m.strike(perfect); }); };
  K.step = function (dt) {
    var b = H.music.beat(), d = b - pb; if (d > -0.01 && d < 2) K.b += Math.max(0, d); else { d = ((b % 1) + 1) % 1; K.b = Math.floor(K.b) + d + (d < K.b % 1 ? 1 : 0); } pb = b; // 노래가 바뀌면 박의 자리만 맞춤
    BIT = BIT.filter(function (p) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; if (p.k === "ember") { p.vx *= 1 - 2 * dt; p.vx += Math.sin(p.t * 9 + p.i) * 60 * dt; } else if (p.k !== "dust") { p.vz -= p.g * dt; if (p.z < 0) { p.z = 0; p.vz = Math.abs(p.vz) * 0.3; p.vx *= 0.5; p.vy *= 0.5; p.w *= 0.5; } } return p.t < p.max; });
    ALL.forEach(function (m) { if (W.evo[m.id]) m.step(dt); });
  };
  K.under = function () { if (W.over !== "lose") ALL.forEach(function (m) { if (W.evo[m.id] && m.under) m.under(); }); };
  K.stand = function (w, L) { if (W.over !== "lose") ALL.forEach(function (m) { if (W.evo[m.id] && m.stand) m.stand(L); }); };
  K.over = function () { if (W.over === "lose") return; ALL.forEach(function (m) { if (W.evo[m.id] && m.over) m.over(); }); bits(); };
  K.plain = function (g) { if (W.over !== "lose") ALL.forEach(function (m) { if (W.evo[m.id] && m.plain) { g.save(); m.plain(g); g.restore(); } }); }; // 도트 그림을 못 불러온 기기
})();
