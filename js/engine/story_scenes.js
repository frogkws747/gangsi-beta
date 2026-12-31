/**
 * 시작 이야기 장면 (story_scenes) — 원래 스토리 《이단 강시 사무소》 1부 「이단은 어쩌다 쫓겨났나」. E.draw(t) = t 초의 모습 (그림 도구는 js/stage/ending_draw.js)
 * 굿판 → 해 지는 산길 → 모산파에서 마음 닦던 밤 → 달밤의 마당(노래가 퍼지며 불이 켜지고 강시들이 웃음) → "귀신과 춤을 추네?!" → 이단이다!! → 뻥 → 모산리
 * - 인물 = 원래 스토리 만화 컷을 그대로 딴 도트 동작 (story.webp). 배경 = 화면 비율에 맞는 한 벌 (story_land / sq / port.webp)
 */
(function () {
  var D = window.GangsiStoryData, E = window.GangsiEnding;
  // 때 (초). 노래 한 박 = 0.5초, 춤 한 바퀴 = 2초
  E.T = { gut: 0, neck: 3, road: 5.4, mind: 8.4, gate: 10, room: 12.8, who: 15.6, you: 17.4, yard: 20, click: 23.4, wave: 23.5, face: 25.5, dance: 30.5, spy: 37.5, rage: 41, w1: 41.3, w2: 42.2, name: 43.1, kick: 45.6, hit: 46.5, sky: 47.2, far: 49.4, home: 50.3, end: 54.6 };
  // 배경 그림 불러오기: 인물 그림표와 함께
  var BG = {}, KIND = "land";
  function want() { var r = window.innerWidth / window.innerHeight; return r >= 1.1 ? "land" : r >= 0.62 ? "sq" : "port"; }
  E.bg = function () { // 지금 화면에 맞는 배경 (화면을 돌리면 다른 벌을 불러옴)
    var k = want(); if (BG[k]) return BG[k].wait;
    var im = new Image(), o = (BG[k] = { im: im, ok: false }); return (o.wait = new Promise(function (ok) { im.onload = function () { (im.decode ? im.decode().catch(function () {}) : Promise.resolve()).then(function () { o.ok = true; KIND = k; ok(true); }); }; im.onerror = function () { delete BG[k]; ok(false); }; im.src = "./assets/pixel/story_" + k + ".webp?v=1"; }));
  };
  var g = E.g, R = Math.round, T = E.T, seg = E.seg, mix = E.mix, rnd = E.rnd, cl = E.cl, TAU = Math.PI * 2, ox = 0, oy = 0, bar = 0, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], PAT = {};
  var PLACE = { off: [0, 0], on: [1, 0], gut: [2, 0], gate: [0, 1], road: [1, 1], room: [2, 1] };
  // 화면마다 발 놓는 자리 (배경 그림 속 자리)
  var AT = {
    land: { yard: [234, 243], gut: [218, 214], gate: [196, 226], road: 221, room: [232, 224], cam: { gut: 214 } },
    sq: { yard: [176, 322], gut: [150, 300], gate: [150, 322], road: 318, room: [176, 302], cam: {} },
    port: { yard: [120, 424], gut: [92, 392], gate: [84, 424], road: 424, room: [120, 400], cam: {} }
  };
  var GANG = { land: [["k2", -68, -26, 0], ["k3", 152, -24, 1], ["k0", -152, -15, 0], ["k3", 99, -5, 0], ["k1", -105, 3, 0]], sq: [["k2", -58, -34, 0], ["k3", 72, -32, 0], ["k0", -112, -8, 0], ["k3", 116, -2, 1], ["k1", -72, 5, 0]], port: [["k2", -50, -52, 0], ["k3", 64, -50, 0], ["k0", -76, 1, 0], ["k1", 74, 5, 1]] };

  // ---------- 같이 쓰는 것 ----------
  function rect(x, y, w, h, c, a) { if (a != null) g.globalAlpha = a; g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); g.globalAlpha = 1; }
  function shake(t, at, amp, dur) { var u = (t - at) / dur; if (u < 0 || u >= 1) return; var a = amp * (1 - u), k = Math.floor(t * 40); g.translate(R((rnd(k) - 0.5) * 2 * a), R((rnd(k + 9) - 0.5) * 2 * a)); }
  function veil(c, k) { // 점무늬로 어두워짐 · 밝아짐
    k = R(cl(k) * 16); if (!k) return; if (k > 15) { E.fill(c); return; }
    var key = c + k, p = PAT[key], q, i; if (!p) { p = document.createElement("canvas"); p.width = p.height = 4; q = p.getContext("2d"); q.fillStyle = c; for (i = 0; i < 16; i++) if (B4[i] < k) q.fillRect(i & 3, i >> 2, 1, 1); p = PAT[key] = g.createPattern(p, "repeat"); }
    g.fillStyle = p; g.fillRect(-20, -20, E.w + 40, E.h + 40);
  }
  function put(n, x, y, o) { // 발끝이 (x, y). o.f 뒤집기 · o.c 한 색 · o.rim 테두리 빛 · o.z 크기 · o.a 비침
    var d = D.sp[n], z = (o && o.z) || 1, f = o && o.f, X = R(x - (f ? d[2] - d[4] : d[4]) * z), Y = R(y - d[5] * z), im; if (!d) return;
    function one(img, dx, dy) { if (f) { g.save(); g.translate(X + dx + R(d[2] * z), Y + dy); g.scale(-1, 1); g.drawImage(img, 0, 0, R(d[2] * z), R(d[3] * z)); g.restore(); } else g.drawImage(img, X + dx, Y + dy, R(d[2] * z), R(d[3] * z)); }
    if (o && o.a != null) g.globalAlpha = o.a; if (o && o.rim) { im = E.sil(n, o.rim); one(im, -1, -1); one(im, 1, -1); one(im, 0, -1); }
    if (o && o.c) one(E.sil(n, o.c), 0, 0); else E.spr(n, X, Y, z, f); g.globalAlpha = 1;
  }
  function shadow(x, y, w) { w = R(w); [[w, 0], [w * 0.82, 1], [w * 0.82, -1], [w * 0.5, 2], [w * 0.5, -2]].forEach(function (s) { rect(x - s[0], y - 1 + s[1], s[0] * 2, 1, "#05060f", 0.5); }); }
  function light(x, y, r, c, a) { g.globalCompositeOperation = "lighter"; g.globalAlpha = a; for (var i = 0; i < 4; i++) E.ring(x, y, 0, r * (1 - i * 0.24), c); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
  function plate(n, foot, dx) { // 배경 한 장: 발 놓는 줄이 자막 띠 바로 위에 오게
    var S = D.bg[KIND], w = S[0], h = S[1], p = PLACE[n], z = Math.max(1, E.w / w, (E.h - bar) / h), top = E.h - bar - 8 - foot * z;
    oy = R(Math.max(E.h - bar - h * z, Math.min(0, top))); ox = R((E.w - w * z) / 2); if (z > 1.001) { oy = R(E.h - bar - h * z); }
    g.drawImage(BG[KIND].im, p[0] * w, p[1] * h, w, h, ox + (dx || 0), oy, R(w * z), R(h * z)); return z;
  }
  function bars() { rect(-20, E.h - bar, E.w + 40, bar + 20, "#05050b"); var t = KIND === "land" ? 7 : KIND === "sq" ? 12 : 22; rect(-20, -20, E.w + 40, t + 20, "#05050b"); }
  var SAY = [];
  function say(n, t, a, b) { if (t >= a && t < b) SAY.push([n, t - a, b - t]); }
  function subs() { // 자막: 아래 띠 한가운데. 넓은 화면이면 한 줄짜리
    SAY.forEach(function (s) { var n = E.w >= 330 && D.sp[s[0] + "_1"] ? s[0] + "_1" : s[0], d = D.sp[n], y = E.h - bar + (KIND === "port" ? 6 : Math.max(2, (bar - d[3]) / 2 - (KIND === "sq" ? 6 : 0))); g.globalAlpha = Math.min(1, Math.ceil(Math.min(s[1] / 0.18, s[2] / 0.18) * 4) / 4); E.spr(n, (E.w - d[2]) / 2, y); g.globalAlpha = 1; });
  }
  function word(n, x, y, t, dur) { // 쾅 찍히는 큰 글씨
    if (t < 0 || t > dur) return; var d = D.sp[n], X = Math.max(4, Math.min(E.w - d[2] - 4, x - d[2] / 2)), Y = Math.max(8, y - d[3] / 2), q = Math.floor(t * 30), j = t < 0.3 ? 2 : 0;
    if (t < 0.05) g.drawImage(E.sil(n, "#ffffff"), R(X - d[2] * 0.2), R(Y - d[3] * 0.2), R(d[2] * 1.4), R(d[3] * 1.4)); else E.spr(n, X + (rnd(q) - 0.5) * 2 * j, Y + (rnd(q + 5) - 0.5) * 2 * j);
  }
  function motes(t, n, c, sp) { for (var i = 0; i < n; i++) { var u = (t * sp * (0.5 + rnd(i)) + rnd(i * 3.1)) % 1, x = rnd(i * 7.7) * E.w + Math.sin((u + rnd(i)) * TAU) * 7, y = E.h - bar - 6 - u * (E.h * 0.62); if (Math.sin(u * Math.PI) > 0.35) rect(x, y, 1 + (i % 4 === 0 ? 1 : 0), 1 + (i % 4 === 0 ? 1 : 0), c); } }
  function ink(seed, x, y, t, n, sp, cols) { // 먹물처럼 찢겨 날리는 조각
    if (t < 0 || t > 1.1) return; for (var i = 0; i < n; i++) { var a = rnd(seed + i) * TAU, v = sp * (0.35 + rnd(seed + i * 2.3)), k = (1 - Math.pow(1 - Math.min(1, t / 1.1), 2.4)), l = (4 + rnd(i * 5.7) * 16) * (1 - t / 1.1), X = x + Math.cos(a) * v * k, Y = y + Math.sin(a) * v * k * 0.8 + t * t * 34, w = 1 + 3 * rnd(i * 9.1) * (1 - t); E.poly([[X, Y], [X + Math.cos(a) * l * 0.4 - Math.sin(a) * w, Y + Math.sin(a) * l * 0.4 + Math.cos(a) * w], [X + Math.cos(a) * l, Y + Math.sin(a) * l], [X + Math.cos(a) * l * 0.5 + Math.sin(a) * w, Y + Math.sin(a) * l * 0.5 - Math.cos(a) * w]], cols[i % cols.length]); }
  }

  // ---------- 1. 굿판 ----------
  function gut(t) {
    var A = AT[KIND], z = plate("gut", KIND === "land" ? 222 : KIND === "sq" ? 310 : 424), i, y, C = ["#2f5fa8", "#c8372e", "#e8b83c", "#ece6d8", "#2b2530"], gy = { land: 150, sq: 224, port: 306 }[KIND], Y0 = oy + (gy - 108) * z, S = D.bg[KIND][0], n = KIND === "land" ? 10 : 5;
    for (i = 0; i < n; i++) { // 들보에 매단 오방색 천
      var x = ox + (KIND === "land" ? [76, 100, 124, 148, 172, 300, 324, 348, 372, 396][i] : S / 2 + (i - 2) * (KIND === "sq" ? 44 : 34)) * z, L = 44 + rnd(i * 3.3) * 16, c = C[i % 5];
      for (y = 0; y < L; y++) { var s = Math.sin(t * 2.3 + i * 1.7 - y * 0.075) * y * 0.085, w = 9 - (y > L - 7 ? (y - L + 7) : 0); rect(x + s - 5, Y0 + y, w, 1, c); rect(x + s - 5, Y0 + y, 2, 1, "#ffffff", 0.22); rect(x + s - 5 + w - 3, Y0 + y, 3, 1, "#1a0c18", 0.34); }
    }
    var kx = ox + A.gut[0] * z - (KIND === "land" ? 34 : 0), ky = oy + A.gut[1] * z, px = ox + (KIND === "land" ? 356 : KIND === "sq" ? 272 : 180) * z, py = oy + (KIND === "land" ? 206 : KIND === "sq" ? 272 : 334) * z, bt = Math.abs(Math.sin(t * TAU)), pin = seg(t, T.neck, T.neck + 0.25);
    light(kx + 10, ky - 6, 74 + bt * 8, "#5a3208", 0.12); shadow(px, py, 44); put("par" + Math.floor(t * 10) % 8, px + (t > T.neck ? R(Math.sin(t * 60) * 1.4 * (1 - seg(t, T.neck, T.neck + 1.2))) : 0), py);
    shadow(kx + 18, ky, 52); put("kid" + Math.floor(t * 10) % 8, kx, ky);
    if (pin > 0) for (i = 0; i < 6; i++) { var a = -Math.PI / 2 + (i - 2.5) * 0.36, r0 = 74 + 4 * Math.sin(t * 20 + i); E.line(px + Math.cos(a) * r0 * 0.9, py - 60 + Math.sin(a) * r0, px + Math.cos(a) * (r0 + 11) * 0.9, py - 60 + Math.sin(a) * (r0 + 11), 2, "#fff4d0"); }
    veil("#05050b", 1 - seg(t, 0, 0.7)); say("s_gut", t, 0.5, T.neck); say("s_neck", t, T.neck, T.road - 0.15);
  }

  // ---------- 2. 해 지는 산길 ----------
  function road(t) {
    var u = t - T.road, foot = AT[KIND].road, sp = 38, stop = T.gate + 1, w = Math.min(u, stop - T.road), z = plate("road", foot), slow = seg(t, T.gate, stop), dist = w * sp - slow * slow * 0.5 * sp * (stop - T.gate), y = oy + foot * z, i, d = D.sp.rg, off = R(dist) % d[2];
    for (i = -1; i < 3; i++) put("rg", i * d[2] - off, y - 1); rect(-20, y + 44, E.w + 40, 200, "#0c0714");
    // 산문: 다 걸어갔을 때 이단의 앞쪽에 섬
    var X = R(E.w * (KIND === "land" ? 0.36 : 0.3)), tot = (stop - T.road) * sp - 0.5 * sp * (stop - T.gate), gx = X + (KIND === "land" ? 168 : KIND === "sq" ? 142 : 122) + (tot - dist);
    if (t > T.gate - 0.3 && gx < E.w + 130) { light(gx, y - 44, 86 + (Math.floor(t * 7) & 1) * 2, "#6a2c08", 0.16); put("tg", gx, y + 2); light(gx, y - 40, 50, "#5a3008", 0.2); }
    var ph = dist / 46, n = t < stop - 0.12 ? "wk" + Math.floor((ph % 1) * 12) : t < stop + 0.75 ? "ws0" : "ws1"; put(n, X, y + 1);
    for (i = 0; i < 16; i++) { var v = (t * (0.10 + 0.06 * rnd(i)) + rnd(i * 5.3)) % 1, lx = E.w * 1.15 - v * E.w * 1.3 - i % 3 * 9, ly = E.h * 0.15 + rnd(i * 2.9) * E.h * 0.5 + v * 60 + Math.sin(t * 3 + i) * 5, k = Math.floor(t * 8 + i) & 3; E.poly(k & 1 ? [[lx, ly], [lx + 4, ly + 1], [lx + 2, ly + 3]] : [[lx, ly - 1], [lx + 2, ly], [lx + 1, ly + 3]], i % 3 ? "#c4523c" : "#f0a04c"); }
    veil("#1a0f22", Math.max(1 - seg(u, 0, 0.5), Math.min(seg(t, T.gate - 0.55, T.gate - 0.3), 1 - seg(t, T.gate - 0.3, T.gate - 0.05)), seg(t, T.room - 0.45, T.room))); say("s_go", t, T.road + 0.3, T.mind); say("s_mind", t, T.mind, T.gate - 0.25); say("s_rest", t, T.gate + 1.3, T.room - 0.2);
  }

  // ---------- 3. 마음 닦던 밤 ----------
  function room(t) {
    var A = AT[KIND].room, z = plate("room", A[1]), cx = ox + A[0] * z, fy = oy + A[1] * z, u = t - T.room, top = oy + { land: 168, sq: 246, port: 344 }[KIND] * z, i, wy = top - 32;
    // 창호문에 비친 강시들의 그림자
    var s = seg(t, T.who - 1.2, T.who + 0.4); if (s > 0) { g.save(); g.beginPath(); for (i = -5; i < 5; i++) g.rect(R(cx + (i * 62 + 5) * z), R(top - 150 * z), R(52 * z), R(118 * z)); g.clip(); [["k1s", -112, 0], ["k0s", -58, 1], ["k3s", 64, 0], ["k2s", 116, 1]].forEach(function (k, j) { var hop = Math.abs(Math.sin(t * 2.4 + j)) * 3; put(k[0], cx + k[1] * (KIND === "port" ? 0.72 : 1) + (1 - s) * (k[1] < 0 ? -90 : 90), wy + 16 - hop, { c: "#1c1a38", f: k[2], a: 0.88 }); }); g.restore(); }
    var CD = [[104, -14], [82, 6]]; function candles(j) { [-1, 1].forEach(function (sd) { var x = cx + sd * (CD[j][0] + 4), y = fy + CD[j][1] - 6, f = (Math.floor(t * 9) + j + (sd > 0 ? 2 : 0)) & 3; if (KIND === "port" && j === 0) x = cx + sd * 98; put("cd" + f, x, y); light(x, y - 38, 26 + (Math.floor(t * 7 + j) & 1) * 3, "#7a3c0c", 0.2); }); }
    candles(0); var br = Math.floor(u * 3) % 6, look = t > T.who + 0.3; put((look ? "sito" : "sit") + br, cx, fy - 6); candles(1); light(cx, fy - 70, 88, "#4a2408", 0.10);
    motes(t, 14, "#e8b060", 0.12);
    veil("#05050b", Math.max(1 - seg(u, 0, 0.7), seg(t, T.yard - 0.4, T.yard))); say("s_med", t, T.room + 0.4, T.who - 0.2); say("s_who", t, T.who + 0.3, T.you - 0.1); say("s_you", t, T.you, T.yard - 0.2);
  }

  // ---------- 4. 달밤의 마당 ----------
  function gang(t, how, x, y, o) { // 뒤에서 앞으로. how(i, 거리) = 그림 이름
    GANG[KIND].map(function (q, i) { return [q, i]; }).concat([[["id", 0, 0, 0], -1]]).sort(function (a, b) { return a[0][2] - b[0][2]; }).forEach(function (v) { var q = v[0], n = how(v[1], q), p = { f: q[3], rim: o && o.rim, c: o && o.c }; shadow(x + q[1], y + q[2], q[0] === "id" ? 42 : 24); put(n, x + q[1], y + q[2], p); });
  }
  function ripple(t, x, y, a) { // 박자에 맞춰 바닥에 퍼지는 노래의 물결
    var gy = oy + { land: 164, sq: 236, port: 326 }[KIND]; g.save(); g.beginPath(); g.rect(-20, gy, E.w + 40, E.h); g.clip();
    for (var k = 0; k < 2; k++) { var u = (t + k * 0.5) % 1, r = 18 + u * (KIND === "land" ? 160 : 112); g.globalAlpha = Math.ceil((1 - u) * 5) / 5 * 0.8 * a; E.ring(x, y - 3, r, r + 3 - u * 2, k ? "#6ee2d6" : "#ffce60", 0.3); } g.restore(); g.globalAlpha = 1;
  }
  function yard(t) {
    var A = AT[KIND].yard, z, x, y, w = t - T.wave, big = Math.hypot(E.w, E.h) * 1.1, r = w > 0 ? big * Math.pow(cl(w / 1.8), 1.35) : 0, i; z = plate("off", A[1]); x = ox + A[0] * z; y = oy + A[1] * z;
    if (r > 0) { g.save(); g.beginPath(); for (i = -20; i < E.h + 20; i++) { var dy = (i - y + 60) / 0.8, q = r * r - dy * dy; if (q > 0) { q = R(Math.sqrt(q)); g.rect(x - q, i, q * 2, 1); } } g.clip(); plate("on", A[1]); g.restore(); if (r < big) { g.globalAlpha = 0.9; E.ring(x, y - 60, r, r + 3, "#ffe08a", 0.8); g.globalAlpha = 0.5; E.ring(x, y - 60, r - 12, r - 9, "#6ee2d6", 0.8); g.globalAlpha = 1; } }
    if (w > 0.2) ripple(t, x, y, seg(w, 0.2, 0.8));
    gang(t, function (i, q) { if (i < 0) return w > 0.9 ? "d" + Math.floor(t * 8) % 16 : t > T.click - 0.5 ? "st1" : "st0"; var h = w - 0.25 - Math.hypot(q[1], q[2] * 2) / 190; return q[0] + (h < 0 ? "s" : h < 0.8 ? "w" : h < 1.4 ? "m" : "d" + Math.floor(t * 8) % 16); }, x, y);
    if (t > T.click - 0.05 && w < 0.5) { var e = t - T.click, hx = x + 27, hy = y - 126; if (e > 0) { E.star(hx - 12, hy + 6, 10 * (1 - seg(e, 0, 0.5)) + 1, "#ffe08a"); for (i = 0; i < 6; i++) { var a = i * 1.05 + 0.3, r1 = 12 + e * 40; E.line(hx - 12 + Math.cos(a) * r1, hy + 6 + Math.sin(a) * r1, hx - 12 + Math.cos(a) * (r1 + 7), hy + 6 + Math.sin(a) * (r1 + 7), 1, "#fff0b8"); } } }
    motes(t, w > 0 ? 24 : 8, w > 0 ? "#ffe28c" : "#5a6a9c", 0.16);
    veil("#05050b", 1 - seg(t, T.yard, T.yard + 0.6)); say("s_song", t, T.yard + 0.7, T.click + 0.6);
  }
  function face(t) { // 한 강시의 얼굴: 슬픔 → 번쩍 → 까딱 → 웃음
    var u = t - T.face, S = D.bg[KIND], A = AT[KIND].yard, z = 2, cx = E.w / 2, by = E.h - bar + { land: 100, sq: 46, port: 12 }[KIND], k = u < 1.1 ? 0 : u < 2 ? (Math.floor(u * 4) & 1 ? 1 : 1) : u < 2.7 ? (Math.floor(t * 4) & 1 ? 2 : 1) : u < 3.4 ? (Math.floor(t * 4) & 1 ? 4 : 3) : Math.floor(t * 4) & 1 ? 7 : 6, warm = seg(u, 1, 1.5), hop = k >= 2 ? Math.abs(Math.sin(t * TAU)) * 8 : 0;
    z = Math.max(2, (E.w + 30) / S[0]); g.drawImage(BG[KIND].im, S[0], 0, S[0], S[1], R(cx - A[0] * z - u * 3), R(E.h - bar + 60 - A[1] * z), R(S[0] * z), R(S[1] * z)); g.globalAlpha = 0.58 - warm * 0.24; g.fillStyle = "#070a20"; g.fillRect(-20, -20, E.w + 40, E.h + 40); g.globalAlpha = 1;
    if (warm > 0) { light(cx, by - 190, 90 + warm * 90, "#5a3408", 0.16 * warm); for (var i = 0; i < 2; i++) { var v = (t + i * 0.5) % 1; g.globalAlpha = Math.ceil((1 - v) * 5) / 5 * 0.6 * warm; E.ring(cx, by - 170, 100 + v * 170, 103 + v * 170, i ? "#6ee2d6" : "#ffce60"); } g.globalAlpha = 1; }
    put("c" + k, cx, by - hop, { rim: warm > 0.5 ? "#ffd98a" : "#5c78b0" }); motes(t, 22, warm > 0.4 ? "#ffe28c" : "#5a6a9c", 0.2);
    if (u > 0.95 && u < 1.35) { var q = (u - 0.95) / 0.4, h = by - 199; [-34, 40].forEach(function (d) { E.star(cx + d - 6, h, 15 * (1 - q) + 1, "#ffffff"); }); }
    veil("#ffe9b0", 1 - seg(u, 0, 0.12)); say("s_nod", t, T.face + 2, T.face + 3); say("s_smile", t, T.face + 3.3, T.dance - 0.1);
  }
  function dance(t) {
    var A = AT[KIND].yard, z = plate("on", A[1]), x = ox + A[0] * z, y = oy + A[1] * z, b = Math.abs(Math.cos(t * TAU)); ripple(t, x, y, 1); light(x, y - 4, 64 + b * 14, "#4a2c0c", 0.12);
    gang(t, function (i, q) { return (i < 0 ? "d" : q[0] + "d") + Math.floor(t * 8) % 16; }, x, y, { rim: "#a8d8ff" }); motes(t, 34, "#ffe28c", 0.24);
    veil("#ffe9b0", 1 - seg(t, T.dance, T.dance + 0.14)); if (t > T.spy - 0.12) E.fill("#fff", 0.6);
  }

  // ---------- 5. 사부 ----------
  function spy(t) { // 사부 눈에 비친 마당: 시퍼런 귀신 춤판
    var A = AT[KIND].yard, z = plate("off", A[1]), x = ox + A[0] * z, y = oy + A[1] * z, u = t - T.spy, sb = "sab" + Math.floor(t * 14) % 8, i, d; g.globalAlpha = 0.52; g.fillStyle = "#0a3a34"; g.fillRect(-20, -20, E.w + 40, E.h + 40); g.globalAlpha = 1;
    for (i = 0; i < 9; i++) { var fx = rnd(i * 3.7) * E.w, fy = y - 20 - rnd(i * 8.1) * 90, h = 9 + 5 * Math.sin(t * 9 + i * 2), k = Math.sin(t * 7 + i) * 3; E.poly([[fx - 5, fy], [fx - 3, fy - h * 0.5], [fx + k, fy - h * 1.7], [fx + 3, fy - h * 0.6], [fx + 5, fy - 1], [fx, fy + 4]], "#2c9c84"); E.poly([[fx - 2, fy], [fx + k * 0.5, fy - h * 0.9], [fx + 2, fy], [fx, fy + 2]], "#c8ffe0"); } // 도깨비불
    gang(t, function (i, q) { return (i < 0 ? "d" : q[0] + "d") + Math.floor(t * 4) % 16; }, x, y, { c: "#071412", rim: "#3cc8a0" });
    GANG[KIND].concat([["id", 0, 0, 0]]).forEach(function (q) { var n = (q[0] === "id" ? "d" : q[0] + "d") + Math.floor(t * 4) % 16; d = D.sp[n]; var top = y + q[2] - d[5], hx = x + q[1] + (q[0] === "id" ? 14 : q[3] ? -2 : 2), hy = top + (q[0] === "id" ? 20 : 27), f = Math.floor(t * 12 + q[1]) % 9 ? 1 : 0; if (f) { E.poly([[hx - 8, hy - 2], [hx - 2, hy + 1], [hx - 4, hy + 2]], "#ff3428"); E.poly([[hx + 8, hy - 2], [hx + 2, hy + 1], [hx + 4, hy + 2]], "#ff3428"); } });
    // 앞으로 쑥 들어오는 사부 (등 뒤의 달빛)
    var s = E.back(seg(u, 1.0, 1.35)); d = D.sp[sb]; if (u > 1) { var X = E.w - (KIND === "port" ? 88 : 104) + (1 - s) * 220; put(sb, X, E.h - bar + 2, { rim: "#8ce8c8" }); if (u > 1.4) for (i = 0; i < 5; i++) { var a = -2.4 + i * 0.4; E.line(X - 8 + Math.cos(a) * 118, E.h - bar - 104 + Math.sin(a) * 110, X - 8 + Math.cos(a) * 130, E.h - bar - 104 + Math.sin(a) * 122, 2, "#ffffff"); } }
    say("s_ghost", t, T.spy + 1.3, T.rage);
  }
  function rage(t) { // 그래서 넌 / 이름부터가 / 이단이다!!
    var stop = t >= T.name && t < T.name + 0.16, tt = stop ? T.name : t, k = Math.floor(tt * 12), cx = E.w / 2, cy = E.h * 0.45, hot = t >= T.name, on = seg(t, T.rage, T.rage + 0.18); shake(t, T.w1, 4, 0.25); shake(t, T.w2, 5, 0.25); shake(t, T.name + 0.16, 10, 0.7);
    E.fill(stop ? "#fff6e0" : hot ? "#a8121c" : "#4a0c1c"); E.rays(cx, cy, 40, k, 26, stop ? "#160a12" : hot ? "#e8402c" : "#7c1622", 0.05); E.rays(cx, cy, 80, k + 40, 18, stop ? "#160a12" : hot ? "#ffb038" : "#1c0812", 0.022);
    put("sabL" + Math.floor(tt * 14) % 4, cx + (KIND === "land" ? 92 : 0), E.h + (1 - on) * 70 + { land: 34, sq: 56, port: 6 }[KIND], { c: stop ? "#160a12" : null, rim: stop ? null : "#ffd070" });
    var L = KIND === "land", px = L ? E.w * 0.27 : cx, H = E.h; ink(3, px, L ? H * 0.2 : H * 0.12, t - T.w1, 14, 90, ["#120810", "#2c1018"]); ink(60, px, L ? H * 0.42 : H * 0.22, t - T.w2, 16, 100, ["#120810", "#2c1018"]); if (!stop) ink(99, px, L ? H * 0.72 : H * 0.34, t - T.name - 0.16, 46, 260, ["#120810", "#120810", "#ffdc60", "#5a0c14"]);
    word("w_s1", px, L ? H * 0.17 : KIND === "sq" ? 28 : H * 0.13, t - T.w1, 9); word("w_s2", px, L ? H * 0.38 : KIND === "sq" ? 66 : H * 0.13 + 44, t - T.w2, 9); word("w_s3", px + (L ? 6 : 0), L ? H * 0.66 : KIND === "sq" ? H * 0.86 : H * 0.13 + 96, t - T.name, 9);
    veil("#05050b", 1 - seg(t, T.rage, T.rage + 0.1));
  }

  // ---------- 6. 뻥 ----------
  function kick(t) {
    var A = AT[KIND].gate, u = t - T.hit, stop = u >= 0 && u < 0.14, z, x, y, L = KIND === "land"; shake(t, T.hit + 0.14, 9, 0.5); z = plate("gate", A[1] + (L ? 6 : 4)); x = ox + (L ? 112 : KIND === "sq" ? 96 : 66) * z; y = oy + A[1] * z; if (KIND === "port") x = R(E.w * 0.3);
var P0 = KIND === "port" ? 104 : 134, hx = x + 92, hy = y - 66, v = Math.max(0, u - 0.14), fx = x + P0 + v * (L ? 460 : 330), fy = y - 74 - v * 210 + v * v * 60, pre = u < 0;
    if (stop) { E.fill("#fff2c0"); E.rays(hx, hy, 14, 3, 24, "#180c14", 0.05); } shadow(x, y, 42); var n = pre ? (t < T.hit - 0.16 ? "kic0" : "kic1") : "kic2";
    put("fly" + Math.floor(t * 12) % 8, pre ? x + P0 + 8 + R(Math.sin(t * 50)) * (t > T.hit - 0.3 ? 1 : 0) : fx, pre ? y - 74 : fy, { c: stop ? "#180c14" : null });
    put(n, x - (t < T.hit - 0.16 ? 10 : 0), y, { c: stop ? "#180c14" : null });
    if (u > 0.14) { ink(7, hx, hy, u - 0.14, 26, 170, ["#fff4c0", "#ffc84c", "#e8582c", "#3a1420"]); E.burst(11, x + 40, y, u - 0.14, 26, 120, 0.7, ["#f0e4c0", "#c8b48c", "#8c9c60"], 40, 5); if (u < 0.5) E.star(hx, hy, 26 * (1 - seg(u, 0.14, 0.5)) + 1, "#fff4c0"); E.streaks(5, 16, t, 900, L ? -0.42 : -0.7, "#ffffff", 46); }
    word("w_bbeong", L ? x + 150 : E.w * 0.56, y - (L ? 158 : 188), u, 3); veil("#05050b", 1 - seg(t, T.kick, T.kick + 0.14));
  }
  function sky(t) { // 날아감: 이단과 기타와 봇짐
    var u = t - T.sky, far = seg(t, T.far - 0.75, T.far + 0.05), z = mix(1, 0.06, E.out(far)), x = mix(E.w * 0.46, E.w * 0.82, far * far) + Math.sin(u * 5) * 5 * (1 - far), y = mix((E.h - bar) * 0.56, E.h * 0.18, far) + Math.cos(u * 4) * 5 * (1 - far), i;
    E.keep("sky", function (q) { var C = ["#2f74b8", "#3f86c8", "#5a9ed6", "#78b4e0", "#9ccbe6", "#c4e0e8"], k = document.createElement("canvas"), c, X, Y; k.width = 4; k.height = E.h + 40; c = k.getContext("2d"); for (Y = 0; Y < k.height; Y++) for (X = 0; X < 4; X++) { c.fillStyle = C[Math.max(0, Math.min(5, Math.floor((Y - 20) / E.h * 5.4 + B4[(Y & 3) * 4 + X] / 16)))]; c.fillRect(X, Y, 1, 1); } q.save(); q.translate(-20, -20); q.fillStyle = q.createPattern(k, "repeat-x"); q.fillRect(0, 0, E.w + 40, E.h + 40); q.restore(); });
     for (i = 0; i < 7; i++) { var cxx = E.w * 1.3 - ((u * (90 + 70 * rnd(i)) + rnd(i * 3.1) * E.w * 1.7) % (E.w * 1.7)), cy = rnd(i * 5.9) * (E.h - bar), w = 40 + rnd(i * 2.3) * 60, P = [[cxx, cy]], j; for (j = 1; j < 9; j++) P.push([cxx + w * j / 9, cy - (6 + 11 * rnd(i * 9 + j)) * Math.sin(j / 9 * Math.PI) - (j & 1) * 3]); P.push([cxx + w, cy], [cxx + w * 0.7, cy + 4], [cxx + w * 0.3, cy + 3]); E.poly(P.map(function (p) { return [p[0], p[1] + 3]; }), "#a8d0e8"); E.poly(P, "#f4fbfb"); }
    if (far < 0.5) E.streaks(9, 14, u, 640, -0.35, "#d4ecf8", 54);
    function loose(n, dx, dy, k) { var d = D.sp[n], zz = z; E.spr(n, x + dx * zz - d[2] * zz / 2, y + dy * zz - d[3] * zz / 2, zz); }
    var gk = ["gui", "gui_1", "gui_2", "gui_3"][Math.floor(t * 7) & 3]; loose(gk, KIND === "land" ? -132 : -52, KIND === "land" ? -26 + 6 * Math.sin(u * 6) : -112); loose("bag", KIND === "land" ? 134 : 62, KIND === "land" ? -52 : 96);
    if (far < 1) put("fly" + Math.floor(t * 9) % 8, x, y, { z: z }); if (t > T.far) { var s = seg(t, T.far, T.far + 0.6); E.star(E.w * 0.82, E.h * 0.18, 15 * Math.sin(s * Math.PI) + 1, "#ffffff"); }
    veil("#ffffff", 1 - seg(u, 0, 0.12)); veil("#05050b", seg(t, T.home - 0.35, T.home)); say("s_out", t, T.sky + 0.25, T.far);
  }
  function home(t) { // 까만 화면에 한 줄씩
    E.fill("#05050b"); var u = t - T.home; [["s_end", 0.4, -18], ["s_five", 2, 22]].forEach(function (s) { var n = E.w >= 330 && D.sp[s[0] + "_1"] ? s[0] + "_1" : s[0], d = D.sp[n], a = Math.min(seg(u, s[1], s[1] + 0.5), 1 - seg(t, T.end - 0.5, T.end - 0.1)); g.globalAlpha = Math.ceil(a * 5) / 5; E.spr(n, (E.w - d[2]) / 2, E.h / 2 + s[2] - d[3] / 2); g.globalAlpha = 1; });
  }

  var ORDER = [["gut", gut], ["road", road], ["room", room], ["yard", yard], ["face", face], ["dance", dance], ["spy", spy], ["rage", rage], ["kick", kick], ["sky", sky], ["home", home]];
  E.draw = function (t) {
    var k = want(); if (BG[k] && BG[k].ok) KIND = k; else if (!BG[k]) E.bg(); if (!BG[KIND] || !BG[KIND].ok) return;
    var f = home, i; for (i = 0; i < ORDER.length; i++) if (t >= T[ORDER[i][0]]) f = ORDER[i][1]; bar = KIND === "land" ? 25 : KIND === "sq" ? 58 : 84; SAY = [];
    g.save(); f(t); g.restore(); if (f !== home) { if (f !== rage) bars(); subs(); }
  };
  var one = E.load; E.load = function () { return Promise.all([one(), E.bg()]).then(function (r) { return r[0] && r[1]; }); };
})();
