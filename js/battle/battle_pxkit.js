/**
 * 배틀 도트 도구 (battle_pxkit) — 연출 시계 · 조각 · 작은 도트 모양 · 베기/끈 그리기 · 도트 숫자 · 짧은 소리
 * - 연출 시계(K.t)는 히트스톱에 멈추는 그림 전용 시계. 노래와 판정 시계는 건드리지 않음
 * - 모든 그림은 작은 화면(P.q)에 도트 한 칸 = 1 로 그림 (hunt_pxlib.js 를 명상수련과 같이 씀)
 * battle_pxart.js(기술) · battle_px.js(무대와 배우)가 씀
 */
(function () {
  var L = window.GangsiLab, B = L.stage.battle, P = window.GangsiHunt.px, TAU = Math.PI * 2;
  var K = (B.pxk = { t: 0, stop: 0, shake: 0, white: 0, imp: 0, F: [], T: [], D: [], N: [], floor: 0 });

  // ---------- 시계와 목록 ----------
  K.at = function (d, fn) { K.T.push({ t: K.t + d, fn: fn }); };
  // fn(u 0~1, q, 흐른 초). back = 사람들 뒤에 그림
  K.fx = function (d, dur, fn, back) { if (K.F.length > 110) K.F.shift(); K.F.push({ t: K.t + d, d: dur, fn: fn, b: !!back }); };
  K.reset = function () { K.F = []; K.T = []; K.D = []; K.N = []; K.stop = K.shake = K.white = K.imp = 0; };
  K.tick = function (dt) {
    if (K.stop > 0) { K.stop -= dt; return 0; }
    K.t += dt;
    var due = [], i, b;
    K.T = K.T.filter(function (x) { if (x.t > K.t) return true; due.push(x); return false; });
    due.forEach(function (x) { x.fn(); });
    K.F = K.F.filter(function (f) { return K.t < f.t + f.d; });
    for (i = K.D.length - 1; i >= 0; i--) {
      b = K.D[i]; b.l += dt;
      if (b.l >= b.m) { K.D.splice(i, 1); continue; }
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.g > 0 && b.y > b.f) { b.y = b.f; b.vy *= -0.4; b.vx *= 0.6; }
    }
    K.N = K.N.filter(function (n) { return (n.l += dt) < 0.95; });
    K.shake = Math.max(0, K.shake - dt * 14);
    return dt;
  };
  K.draw = function (back) {
    var q = P.q;
    K.F.forEach(function (f) { if (f.b !== !!back || K.t < f.t) return; q.globalAlpha = 1; f.fn((K.t - f.t) / f.d, q, K.t - f.t); });
    q.globalAlpha = 1; q.globalCompositeOperation = "source-over";
  };
  K.drawBits = function () {
    var q = P.q;
    K.D.forEach(function (b) { var u = b.l / b.m; q.fillStyle = b.c[Math.max(1, Math.round(6 - u * 4.6))]; P.dot(q, b.x, b.y, u > 0.65 ? 1 : b.s); });
  };

  // ---------- 조각 · 맞은 자리 ----------
  // o = { v 빠르기, up 위로, g 무게, s 크기, m 사는 시간, a 방향, w 퍼짐, f 바닥 }
  K.bits = function (x, y, n, c, o) {
    o = o || {}; var m = P.ramp(c), i, a, v;
    for (i = 0; i < n && K.D.length < 240; i++) {
      a = o.a === undefined ? Math.random() * TAU : o.a + (Math.random() - 0.5) * (o.w || 1); v = (o.v || 60) * (0.35 + Math.random() * 0.75);
      K.D.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g === undefined ? 150 : o.g, l: 0, m: (o.m || 0.55) * (0.6 + Math.random() * 0.7), s: Math.random() < 0.5 ? (o.s || 2) : 1, c: m, f: o.f || K.floor });
    }
  };
  var HUES = { gold: [255, 205, 70], red: [255, 75, 60], blue: [80, 175, 255], green: [90, 235, 130], purple: [190, 110, 255] };
  K.hue = function (c) { var v = c.split(",").map(Number), b = "gold", bd = 1e9, k, d; for (k in HUES) { d = Math.pow(HUES[k][0] - v[0], 2) + Math.pow(HUES[k][1] - v[1], 2) + Math.pow(HUES[k][2] - v[2], 2); if (d < bd) { bd = d; b = k; } } return b; };
  K.rgb = function (hex) { var n = parseInt(hex.slice(1), 16); return (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255); };
  // 준비된 효과 그림을 한 번 재생. o = { foot, z, flip, back, red(파랑 ↔ 빨강 바꿈) }
  K.sheet = function (d, name, x, y, dur, o) {
    o = o || {}; x = Math.round(x); y = Math.round(y);
    K.fx(d, dur, function (u) { var i = P.at(name, u); if (o.red) K.redFx(name, i, x, y, o.foot); else P.fx(name, i, x, y, o.foot, o.z, o.flip); }, o.back);
  };
  K.redFx = function (name, i, x, y, foot) { // 얼음 연꽃 → 붉은 연꽃
    var d = window.GangsiPxData.fx[name], r = d[2][i]; if (!r) return;
    var k = P.paint("red" + name + i, r[2], r[3], function (g) { g.drawImage(P.img("fx"), r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); var I = g.getImageData(0, 0, r[2], r[3]), a = I.data, j, t; for (j = 0; j < a.length; j += 4) { t = a[j]; a[j] = a[j + 2]; a[j + 2] = t * 0.8; a[j + 1] *= 0.6; } g.putImageData(I, 0, 0); });
    P.q.drawImage(k, x + r[4] - (d[0] >> 1), y + r[5] - (foot ? d[1] : d[1] >> 1));
  };
  // 세기 p: 1 톡 · 2 세게 · 3 아주 세게 (멈칫 · 흔들림 · 조각)
  K.hit = function (x, y, c, p) {
    if (p < 2) K.sheet(0, "spk_" + K.hue(c), x, y, 0.2, { z: 2 }); else K.sheet(0, "hit_" + K.hue(c), x, y, 0.28, { z: p > 3 ? 2 : 1 });
    K.bits(x, y, [0, 6, 13, 22, 30][p], c, { v: 60 + p * 32, up: 24 });
    K.fx(0, 0.16, function (u) { P.light(c, Math.round(x), Math.round(y), 24 + p * 10, 0.8 * (1 - u)); });
    K.shake = Math.max(K.shake, [0, 0.8, 2.4, 4, 6][p]); K.stop = Math.max(K.stop, [0, 0, 0.035, 0.06, 0.1][p]);
  };

  // ---------- 베기 · 끈 ----------
  // 굽은 베기 자국: 가운데 (x, y), 길이 len, 방향 ang, 휨 bend, 두께 w. u 가 가면 머리부터 지나감
  K.slash = function (q, x, y, len, ang, bend, w, c, u) {
    var m = P.ramp(c), ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(len), a = Math.max(0, u * 1.9 - 0.9), b = Math.min(1, u * 2.4), pass, i, v, k, s, X, Y;
    for (pass = 0; pass < 3; pass++) {
      q.fillStyle = m[[2, 4, 6][pass]];
      for (i = 0; i <= n; i++) {
        v = i / n; if (v < a || v > b) continue;
        s = Math.sin(v * Math.PI) * w * [1, 0.62, 0.28][pass] * (1 - Math.max(0, u - 0.55) * 1.5); if (s < 0.4) continue;
        k = bend * 4 * v * (1 - v); X = x + ca * len * (v - 0.5) - sa * k; Y = y + sa * len * (v - 0.5) + ca * k;
        s = Math.max(1, Math.round(s)); q.fillRect(Math.round(X - s / 2), Math.round(Y - s / 2), s, s);
      }
    }
  };
  // 끈: 두 점 사이를 출렁이며 잇기. kind = thread | chain | hair | vine | whip , a~b = 그릴 구간(0~1)
  K.rope = function (q, x0, y0, x1, y1, kind, c, t, amp, a, b) {
    var m = P.ramp(c), dx = x1 - x0, dy = y1 - y0, l = Math.max(1, Math.hypot(dx, dy)), nx = -dy / l, ny = dx / l, n = Math.ceil(l), i, v, w, X, Y;
    for (i = 0; i <= n; i++) {
      v = i / n; if (v < a || v > b) continue;
      w = Math.sin(v * 7 + t * 16) * amp * Math.sin(v * Math.PI); X = Math.round(x0 + dx * v + nx * w); Y = Math.round(y0 + dy * v + ny * w);
      if (kind === "thread") { q.fillStyle = i % 9 < 2 ? m[6] : m[3]; q.fillRect(X, Y, 1, 1); }
      else if (kind === "chain") { var j = i % 7; if (j < 4) { q.fillStyle = m[1]; q.fillRect(X, Y - 2, 1, 5); q.fillStyle = m[j === 1 ? 6 : 4]; q.fillRect(X, Y - 1, 1, j === 0 || j === 3 ? 3 : 1); if (j === 1 || j === 2) q.fillRect(X, Y + 1, 1, 1); } else { q.fillStyle = m[2]; q.fillRect(X, Y, 1, 1); } }
      else if (kind === "vine") { q.fillStyle = m[1]; q.fillRect(X, Y - 2, 1, 4); q.fillStyle = m[3]; q.fillRect(X, Y - 1, 1, 2); if (i % 8 === 0) { q.fillStyle = m[5]; q.fillRect(X, Y + (i % 16 ? -4 : 2), 1, 2); q.fillRect(X + 1, Y + (i % 16 ? -3 : 2), 1, 1); } }
      else { w = kind === "hair" ? 1 + (1 - v) * 2 : 1 + (1 - v) * 3; w = Math.round(w); q.fillStyle = kind === "hair" ? "#120c1a" : m[2]; q.fillRect(X, Y - w, 1, w * 2); q.fillStyle = m[kind === "hair" ? 3 : 5]; q.fillRect(X, Y - w, 1, 1); }
    }
  };

  // ---------- 작은 도트 모양 ---------- 숫자 0~6 = 그 빛깔의 어두움~하양, k 먹, r 붉은 글씨
  var SHAPES = {
    can: ["..4444..", ".466664.", ".555552.", "k333332k", "k333332k", "k366632k", "k363332k", "k366632k", "k333332k", ".222221.", "..kkkk.."],
    coin: ["..kkk..", ".k455k.", "k45k54k", "k4kkk4k", "k35k53k", ".k343k.", "..kkk.."],
    feather: ["......44...", "...33445566", "k3333444455", "...22233344", "......22..."],
    paper: ["kkkkkkkk", "k555555k", "k5rrrr5k", "k55rr55k", "k5rrrr5k", "k55rr55k", "k5r55r5k", "k55rr55k", "k5rrrr5k", "k555555k", "kkkkkkkk"],
    clod: ["..kkkk.", ".k3442k", "k343222", "k322221", ".k22211", "..kkkk."],
    doll: ["...kkkkk...", "..k55555k..", ".k5k555k5k.", ".k5555555k.", ".k55krk55k.", "..k55555k..", ".kkkrrrkkk.", "k33krrrk33k", ".kkk333kkk.", "..k33333k..", "..k3kkk3k..", "..k3k.k3k..", "..kkk.kkk.."],
    skull: ["....kkkkkkkk....", "..kk66666655kk..", ".k666666666554k.", "k66666666666554k", "k66666666666554k", "k6kkkk666kkkk54k", "k6krrkk6kkrrk54k", "k6krrkk6kkrrk54k", "k66kkk6k66kkk54k", ".k6666kkk66654k.", "..k6666666554k..", "..k6k6k6k6k54k..", "..k5k5k5k5k4k...", "...kkkkkkkkk...."],
    note: ["...kkkkk", "...k555k", "...kkkkk", "...k...k", "...k...k", ".kkk.kkk", "k55kk55k", "k55kk55k", ".kk..kk."],
    paw: ["...44..44...", "..4554.4554.", "..4554.4554.", "44.44...44.44", "454..444..454", "454.45554.454", ".4.4555554.4.", "...4555554...", "...4455544...", "....44444...."],
    iron: ["...kkk..", ".kk665k.", "k654443k", "k443332k", ".k33222k", "..k221k.", "...kkk.."],
    crow: ["k................k", "kkk............kkk", "k2kkk..kkkk..kkk2k", ".k22kkk2222kkk22k.", "..k2222r22r2222k..", "...k2222222222k...", "....kk224422kk....", "......k2442k......", ".......k44k.......", "........kk........"],
    pot: ["..kkkkkkkkkk..", ".k6544443332k.", "kkkkkkkkkkkkkk", "k54433333322kk", "kk5433333322k.", ".k543333322k..", "..k4333322k...", "...kkkkkkk...."],
    star: ["...6...", "...5...", "..555..", "6556556", "..555..", "..5.5..", ".6...6."],
    fly: ["k33k.k33k", "k3543453k", "k35.k.53k", ".k3.k.3k.", "k34.k.43k", "k3k...k3k"],
    cup: ["...6..6.", "..6..6..", "........", "kkkkkkk.", "k54432kk", "k54432.k", "k54432kk", ".kkkkk.."],
    drop: ["...6....", "..565...", "..555...", ".55454..", ".54443..", ".54433..", "..333..."],
    petal: [".55.", "5444", "4433", ".33."],
    shard: ["..66..", ".6554.", "65443.", ".5433.", "..43..", "..3..."],
    bone: ["66...66", "666.666", ".66666.", "666.666", "66...66"]
  };
  K.shape = function (name, c) {
    var R = SHAPES[name], w = R[0].length;
    return P.paint("shp" + name + c, w, R.length, function (g) {
      var m = P.ramp(c); R.forEach(function (row, y) { for (var x = 0; x < row.length; x++) { var h = row[x]; if (h === "." || h === " ") continue; g.fillStyle = h === "k" ? "#140d18" : h === "r" ? "#d3202a" : m[+h]; g.fillRect(x, y, 1, 1); } });
    });
  };
  // rot = 90도씩 몇 번, z = 정수배
  K.spr = function (name, c, x, y, rot, flip, z) {
    var k = K.shape(name, c), q = P.q; q.save(); q.translate(Math.round(x), Math.round(y)); if (rot) q.rotate((((Math.round(rot) % 4) + 4) % 4) * Math.PI / 2); if (flip) q.scale(-1, 1); z = z || 1;
    q.drawImage(k, -Math.round(k.width / 2) * z, -Math.round(k.height / 2) * z, k.width * z, k.height * z); q.restore();
  };
  // 톱니바퀴 · 판 · 불꽃 덩이처럼 셈으로 그리는 것
  K.gear = function (q, x, y, r, rot, c) {
    var m = P.ramp(c), i, a; q.fillStyle = m[1]; for (i = 0; i < 8; i++) { a = i / 8 * TAU + rot; P.dot(q, x + Math.cos(a) * r - 2, y + Math.sin(a) * r - 2, 5); }
    q.fillStyle = m[4]; for (i = 0; i < 8; i++) { a = i / 8 * TAU + rot; P.dot(q, x + Math.cos(a) * r - 1, y + Math.sin(a) * r - 1, 3); }
    q.fillStyle = m[1]; P.ring(q, x, y, 0, r, 1); q.fillStyle = m[3]; P.ring(q, x, y, 0, r - 1, 1); q.fillStyle = m[5]; P.ring(q, x, y, r - 3, r - 2, 1); q.fillStyle = m[0]; P.ring(q, x, y, 0, Math.max(2, r * 0.35), 1);
  };
  K.disc = function (q, x, y, r, rot, c) {
    var m = P.ramp(c); q.fillStyle = "#0d0a14"; P.ring(q, x, y, 0, r, 1); q.fillStyle = "#3a3450"; P.ring(q, x, y, r * 0.75, r * 0.85, 1); P.line(q, x + Math.cos(rot) * r * 0.5, y + Math.sin(rot) * r * 0.5, x + Math.cos(rot) * r * 0.9, y + Math.sin(rot) * r * 0.9, 1); q.fillStyle = m[4]; P.ring(q, x, y, 0, r * 0.42, 1); q.fillStyle = "#fff"; P.dot(q, x - 1, y - 1, 2);
  };
  K.flame = function (q, x, y, r, c, t) { // 혼불: 동그란 심지 + 위로 나부끼는 꼬리
    var m = P.ramp(c), h = Math.round(r * 2.4), i, u, w, pass; x = Math.round(x); y = Math.round(y);
    for (pass = 0; pass < 3; pass++) { q.fillStyle = m[[2, 4, 6][pass]]; var R = r * [1, 0.68, 0.36][pass], H = h * [1, 0.7, 0.4][pass];
      for (i = 0; i < H; i++) { u = i / H; w = R * (u < 0.35 ? Math.sqrt(1 - Math.pow(1 - u / 0.35, 2)) : Math.pow(1 - (u - 0.35) / 0.65, 0.8)); w = Math.round(w); if (w < 1) continue; q.fillRect(x - w + Math.round(Math.sin(t * 14 + u * 5) * u * 2), y + Math.round(R) - i, w * 2, 1); } }
  };
  K.orb = function (q, x, y, r, c) { var m = P.ramp(c); x = Math.round(x); y = Math.round(y); P.light(c, x, y, r * 3, 0.6); q.fillStyle = m[2]; P.ring(q, x, y, 0, r, 1); q.fillStyle = m[4]; P.ring(q, x, y, 0, r * 0.72, 1); q.fillStyle = m[6]; P.ring(q, x - 1, y - 1, 0, r * 0.35, 1); };
  K.arcs = function (q, x, y, r, w, dir, open, c) { // 앞으로 퍼지는 부채꼴 소리결
    var a, n = Math.ceil(r * open * 2), i; q.fillStyle = c; for (i = 0; i <= n; i++) { a = dir + (i / n - 0.5) * 2 * open; P.dot(q, x + Math.cos(a) * r, y + Math.sin(a) * r, w); }
  };

  // ---------- 도트 숫자 ---------- 다섯 칸 × 일곱 칸
  var FONT = { "0": "0E11131519110E", "1": "040C040404040E", "2": "0E11010204081F", "3": "1F02040201110E", "4": "02060A121F0202", "5": "1F101E0101110E", "6": "0608101E11110E", "7": "1F010204080808", "8": "0E11110E11110E", "9": "0E11110F01020C", "-": "0000001F000000", "M": "111B1515111111", "I": "0E04040404040E", "S": "0F10100E01011E", "z": "00001F0204081F", "+": "0004041F040400" };
  function word(s, c) {
    return P.paint("num" + s + c, s.length * 6 + 1, 9, function (g) {
      [[0, 1], [2, 1], [1, 0], [1, 2], [1, 1]].forEach(function (o, k) { g.fillStyle = k < 4 ? "#160c14" : c; for (var i = 0; i < s.length; i++) { var f = FONT[s[i]]; if (!f) continue; for (var y = 0; y < 7; y++) { var v = parseInt(f.substr(y * 2, 2), 16); for (var x = 0; x < 5; x++) if (v >> (4 - x) & 1) g.fillRect(i * 6 + x + o[0], y + o[1], 1, 1); } } });
    });
  }
  K.num = function (x, y, s, c, z) { K.N.push({ x: x + (Math.random() - 0.5) * 14, y: y, s: s, c: c, z: z || 1, l: 0, d: Math.random() < 0.5 ? -1 : 1 }); if (K.N.length > 14) K.N.shift(); };
  K.drawNums = function () {
    var q = P.q; K.N.forEach(function (n) { var k = word(n.s, n.c), u = n.l / 0.95, z = n.l < 0.07 ? n.z + 1 : n.z, x = n.x + n.d * u * 9, y = n.y - 26 * Math.sin(Math.min(1, u * 1.5) * 1.9); if (u > 0.8 && Math.floor(n.l * 30) % 2) return; q.drawImage(k, Math.round(x - k.width * z / 2), Math.round(y - 5 * z), k.width * z, k.height * z); });
  };

  // ---------- 짧은 소리 ---------- 노래를 덮지 않게 작게. 한 번에 많이 겹치면 건너뜀
  var last = {}, noise = null;
  K.snd = function (kind, vol) {
    var c = L.audio && L.audio.getContext && L.audio.getContext(); if (!c || c.state !== "running") return;
    var t = c.currentTime; if (last[kind] && t - last[kind] < 0.09) return; last[kind] = t; vol = (vol || 1) * 0.09;
    if (!noise) { noise = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    function hiss(f0, f1, dur, v, type, q2) { var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; f.type = type || "bandpass"; f.Q.value = q2 || 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(L.audio.getMaster()); s.start(t, Math.random() * 0.1); s.stop(t + dur); }
    function tone(f0, f1, dur, v, type) { var o = c.createOscillator(), g = c.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(L.audio.getMaster()); o.start(t); o.stop(t + dur); }
    if (kind === "cut") hiss(5200, 1400, 0.13, vol * 1.5);
    else if (kind === "boom") { tone(170, 45, 0.28, vol * 2.2); hiss(900, 160, 0.25, vol * 1.6, "lowpass"); }
    else if (kind === "water") hiss(700, 2600, 0.32, vol * 1.4, "bandpass", 0.8);
    else if (kind === "roar") { tone(150, 70, 0.4, vol, "sawtooth"); hiss(500, 260, 0.4, vol * 1.3); }
    else if (kind === "scream") { tone(1300, 700, 0.35, vol * 0.45, "sawtooth"); hiss(3000, 1800, 0.35, vol * 0.7); }
    else if (kind === "metal") { tone(1900, 1500, 0.22, vol * 0.7, "triangle"); tone(2730, 2300, 0.16, vol * 0.4, "square"); }
    else if (kind === "bell") { tone(880, 860, 0.5, vol * 0.9); tone(1320, 1300, 0.35, vol * 0.5); }
    else if (kind === "fire") hiss(420, 1500, 0.3, vol * 1.6, "bandpass", 0.7);
    else if (kind === "ki") { tone(520, 190, 0.11, vol * 0.8, "triangle"); hiss(2400, 900, 0.08, vol * 0.6); }
    else tone(700, 1100, 0.12, vol * 0.7, "triangle");
  };
})();
