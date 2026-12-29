/**
 * 시작 이야기 장면 (opening_scenes) — 「이단은 왜 도사가 됐나」 도트 컷신. E.draw(t) = t 초의 모습 (그림 도구는 js/stage/ending_draw.js)
 * 옥상 → 어릴 때, 나한테만 들리던 소리 → 헤드폰 → 모산파 대문 → 부적으로 묶으면 조용 → 그날 밤, 우는 소리 → 마지막 한 획을 못 그음 → 쫓겨남 → 지금 → 제목
 * - 하늘색 물결선 = 이단에게만 들리는 소리. 삐뚤빼뚤하면 소음, 둥글면 노래
 */
(function () {
  var E = window.GangsiEnding, g = E.g, TAU = Math.PI * 2, R = Math.round, seg = E.seg, mix = E.mix, rnd = E.rnd, CY = "#7fe6f4", CY2 = "#1f6f86";
  var T = E.T = { roof: 0, crowd: 3.6, only: 7.2, ears: 9.0, click: 10.5, gate: 12.2, open: 14.4, train: 15.8, night: 19.2, face: 21.6, cry: 23.4, last: 26.2, fade: 28.0, judge: 29.6, stamp: 32.2, out: 33.6, sign: 34.8, now: 37.4, listen: 39.6, drop: 42.0, title: 44.4, end: 48.4 };
  E.STROKES = 12;
  // 자막: [그림, 나오는 때, 사라지는 때]
  var CAP = [["c1", 0.7, 3.4], ["c2", 4.0, 7.0], ["c3", 7.5, 8.9], ["c4", 9.3, 12.0], ["c5", 12.7, 15.6], ["c6", 16.2, 19.0], ["c7", 19.6, 21.4], ["c8", 23.9, 26.0], ["c9", 26.7, 29.4], ["c10", 29.9, 32.1], ["c11", 35.3, 37.3], ["c12", 37.7, 39.5], ["c13", 39.9, 41.9]];

  // ---------- 같이 쓰는 것 ----------
  function shake(t, at, amp, dur) { var u = (t - at) / dur; if (u < 0 || u >= 1) return; var a = amp * (1 - u), k = Math.floor(t * 40); g.translate(R((rnd(k) - 0.5) * 2 * a), R((rnd(k + 9) - 0.5) * 2 * a)); }
  function sil(n, c, x, y, z, a) { var k = E.sil(n, c), d = E.size(n); z = z || 1; if (a != null) g.globalAlpha = a; g.drawImage(k, R(x - d[2] * z / 2), R(y - d[3] * z), R(d[2] * z), R(d[3] * z)); g.globalAlpha = 1; } // 발끝 가운데가 (x, y)
  function put(n, x, y, z, flip) { var d = E.size(n); z = z || 1; E.spr(n, x - d[2] * z / 2, y - d[3] * z, z, flip); }
  function word(n, x, y, t, dur) { // 쾅 찍히는 글자
    if (t < 0 || t > dur) return; var d = E.size(n); x = Math.max(3, Math.min(E.w - d[2] - 3, x - d[2] / 2)); y = Math.max(3, Math.min(E.h - d[3] - 3, y - d[3] / 2));
    if (t < 0.05) { g.drawImage(E.sil(n, "#ffffff"), R(x - d[2] * 0.25), R(y - d[3] * 0.25), R(d[2] * 1.5), R(d[3] * 1.5)); return; }
    var j = t < 0.35 ? 2 : 0, q = Math.floor(t * 30); E.spr(n, x + (rnd(q) - 0.5) * 2 * j, y + (rnd(q + 5) - 0.5) * 2 * j);
  }
  function caption(t) {
    for (var i = 0; i < CAP.length; i++) {
      var c = CAP[i], a = t - c[1]; if (a < 0 || t > c[2]) continue; var d = E.size(c[0]), y = E.land ? E.h - 46 : R(E.h * 0.79), u = Math.min(1, a / 0.5), x = R((E.w - d[2]) / 2);
      if (E.land) { g.globalAlpha = 0.62 * Math.min(1, a / 0.2); g.fillStyle = "#05060c"; g.fillRect(0, y - 7, E.w, E.h - y + 7); g.globalAlpha = 1; } // 가로 화면: 그림과 겹쳐도 읽히게 어두운 띠
      if (c[2] - t < 0.15) g.globalAlpha = 0.5; var n = R(d[3] / 20), h = d[3] / n, k; // 줄마다 왼쪽부터 써짐
      for (k = 0; k < n; k++) { var v = E.cl(u * n - k); if (v > 0) clip(c[0], x, y, d, R(k * h), R(h), R(d[2] * v)); } g.globalAlpha = 1;
    }
  }
  function clip(n, x, y, d, y0, hh, ww) { g.save(); g.beginPath(); g.rect(x, y + y0, ww, hh); g.clip(); E.spr(n, x, y); g.restore(); }
  // 이단에게만 들리는 소리: 두 점을 잇는 물결선. rough 1 = 삐뚤빼뚤한 소음, 0 = 둥근 가락
  function wave(x0, y0, x1, y1, t, amp, rough, c, w, seed) {
    var L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, n = Math.max(4, Math.ceil(L / 3)), i, px, py; seed = seed || 0;
    for (i = 0; i <= n; i++) {
      var s = i / n, e = Math.sin(Math.PI * Math.min(1, s * 1.15)), o = Math.sin(s * L * 0.085 - t * 9 + seed) * (1 - rough) + (rnd(i + seed * 31 + Math.floor(t * 18) * 7) - 0.5) * 2.2 * rough, x = x0 + (x1 - x0) * s + nx * o * amp * e, y = y0 + (y1 - y0) * s + ny * o * amp * e;
      if (i) E.line(px, py, x, y, w || 1, c); px = x; py = y;
    }
  }
  function note(x, y, c) { x = R(x); y = R(y); g.fillStyle = c; g.fillRect(x, y, 4, 3); g.fillRect(x + 3, y - 8, 1, 9); g.fillRect(x + 4, y - 8, 2, 2); g.fillRect(x + 5, y - 6, 1, 2); }
  function bands(C, y0, y1) { var n = C.length, i; for (i = 0; i < n; i++) { g.fillStyle = C[i]; g.fillRect(-20, R(mix(y0, y1, i / n)), E.w + 40, R((y1 - y0) / n) + 1); } }
  function stars(n, h, t) { for (var i = 0; i < n; i++) { if ((Math.floor(t * 3) + i) % 11 === 0) continue; g.fillStyle = i % 5 ? "#5f7fae" : "#dcecff"; g.fillRect(R(rnd(i * 3.7) * E.w), R(rnd(i * 9.1) * h), 1, 1); } }
  function moon(x, y, r, c, d) { d = d || "#dcd3b0"; E.ring(x, y, 0, r + 5, "#16233f"); E.ring(x, y, 0, r + 2, "#2b426b"); E.ring(x, y, 0, r, c || "#f2ecd2"); E.ring(x - r * 0.3, y - r * 0.15, 0, r * 0.2, d); E.ring(x + r * 0.35, y + r * 0.3, 0, r * 0.14, d); }
  function glow(x, y, c, r) { E.ring(x, y, 0, r + 1, "#123c4c"); E.ring(x, y, 0, r, c); g.fillStyle = "#fff"; g.fillRect(R(x) - 1, R(y) - 1, 2, 2); }
  // 이름 없는 강시: 검은 그림자에 눈빛만. z 배율, on = 눈빛 0~1
  function ghost(x, y, z, on, tag, c) {
    var d = E.size("jiang"), top = y - d[3] * z; sil("jiang", "#2a5f7a", x - 1, y - 1, z); sil("jiang", "#2a5f7a", x + 1, y - 1, z); sil("jiang", c || "#070a14", x, y, z);
    if (on > 0) { g.globalAlpha = on; glow(x - 9 * z, top + 63 * z, CY, Math.max(1.5, 3 * z)); glow(x + 10 * z, top + 63 * z, CY, Math.max(1.5, 3 * z)); g.globalAlpha = 1; }
    if (tag) { var k = E.size("chip"), q = Math.max(1, z * 1.15); E.spr("chip", x - k[2] * q / 2, top + 40 * z, q); }
    return { x: x, y: top + 63 * z };
  }

  // ---------- 1. 지금: 도심 옥상 ----------
  function roof(t, near) {
    var w = E.w, h = E.h, fl = R(h * (E.land ? 0.72 : 0.64)), a = near ? t - T.now : t, up = R((1 - E.out(seg(a, 0, 2.4))) * (near ? 6 : 26)), i;
    bands(["#070b1c", "#0a1026", "#0e1732", "#14203f", "#1b2b4e", "#25375b"], 0, fl); stars(70, fl * 0.7, t); moon(w * (E.land ? 0.76 : 0.3), h * (E.land ? 0.24 : 0.2) + up * 0.5, E.land ? 24 : 26);
    var cx = E.land ? R((w - 480) / 2)  : -58, cy = fl - 78 + up; E.spr("city", cx, cy); if (!E.land || w > 470) E.spr("city", cx + 480, cy); g.fillStyle = "#0a0e1c"; g.fillRect(-20, cy + 84, w + 40, h);
    for (i = 0; i < 9; i++) if (rnd(i + Math.floor(t * 2.2)) > 0.45) { g.fillStyle = ["#ff5fa2", "#59e0ff", "#ffd45c"][i % 3]; g.fillRect(R(rnd(i * 4.3) * w), cy + 34 + R(rnd(i * 2.2) * 34), 2, 3); } // 네온 깜빡임
    // 옥상 바닥과 난간
    E.poly([[-20, fl], [w + 20, fl], [w + 20, h + 20], [-20, h + 20]], "#141826"); g.fillStyle = "#2b3247"; g.fillRect(-20, fl, w + 40, 4); g.fillStyle = "#0b0e18"; g.fillRect(-20, fl + 4, w + 40, 3); for (i = 0; i < 9; i++) { g.fillStyle = "#1c2233"; g.fillRect(-20, fl + 14 + i * i * 4, w + 40, 1); }
    var ix = R(w * (E.land ? 0.42 : 0.68)), iy = fl + 34, z = 1, bob = Math.sin(t * 2.4) > 0.3 ? 1 : 0; g.fillStyle = "#0a0d17"; g.fillRect(ix - 26, iy - 3, 54, 5); put("back", ix, iy + bob, z);
    for (i = 0; i < 14; i++) { var x = ((rnd(i) * w + t * (40 + rnd(i * 3) * 60)) % (w + 30)) - 15; g.fillStyle = i % 3 ? "#3c4c70" : "#e2b04a"; g.fillRect(R(x), R(h * rnd(i * 5.3) + Math.sin(t * 2 + i) * 5), i % 3 ? 5 : 3, i % 3 ? 1 : 2); } // 바람
    if (near && a > 0.2) for (i = 0; i < 3; i++) { var u = seg(a, 0.2 + i * 0.25, 1.1 + i * 0.25); if (u > 0) wave(mix(w + 10, ix + 20, u), h * (0.2 + i * 0.13), w + 20, h * (0.12 + i * 0.15), t, 6, 0, i === 1 ? CY : CY2, 1, i * 2); }
    if (!near) E.fill("#000", 1 - seg(a, 0, 0.7));
  }
  // ---------- 2. 어릴 때: 사람들 사이에서 혼자 듣는다 ----------
  function crowd(t) {
    var a = t - T.crowd, w = E.w, h = E.h, fl = R(h * (E.land ? 0.74 : 0.62)), kx = R(w * 0.42), i, dim = seg(a, 1.6, 2.6);
    bands(["#39435c", "#46506a", "#566079", "#6a738a"], -20, fl); for (i = 0; i < 8; i++) { var bh = 40 + rnd(i * 2.1) * fl * 0.5; g.fillStyle = i % 2 ? "#323b53" : "#2b3349"; g.fillRect(R(i * w / 7 - 20), R(fl - bh), R(w / 7) + 3, R(bh)); }
    E.poly([[-20, fl], [w + 20, fl], [w + 20, h + 20], [-20, h + 20]], "#2a3042"); for (i = 0; i < 6; i++) { g.fillStyle = "#39415a"; g.fillRect(R(i * w / 5 - 14), fl + 26, 24, 3); } if (dim) E.fill("#060a16", dim * 0.66);
    var N = E.land ? 9 : 6, S = w + 160;
    for (i = 0; i < N; i++) { var v = i % 2 ? 34 : -28, x = (((rnd(i * 7.7) * 40 + i * S / N + a * v) % S) + S) % S - 80, st = Math.floor(a * 5 + i) % 2; sil("p" + i % 6, dim > 0.5 ? "#10182c" : "#1c2438", x, fl + 12 + (i % 3) * 5 - st, 1); }
    var u = seg(a, 1.7, 2.5), gx = R(w * (E.land ? 0.72 : 0.8)); if (u > 0) { g.globalAlpha = u; var e = ghost(gx, fl + 14, E.land ? 0.68 : 0.62, u); g.globalAlpha = 1; for (i = 0; i < 3; i++) wave(e.x - 8, e.y + i * 3, mix(e.x, kx + 12, seg(a, 2.0, 2.9)), mix(e.y, fl - 22 + i * 5, seg(a, 2.0, 2.9)), t, 7, 0.8, i === 1 ? CY : CY2, i === 1 ? 2 : 1, i); }
    g.fillStyle = "#151a28"; g.fillRect(kx - 13, fl + 19, 28, 4); put(a > 3 ? "k_earsS" : "k_openS", kx, fl + 21);
    for (i = 0; i < 3; i++) { x = ((i * S / 3 + rnd(i) * 60 - a * 84) % S + S) % S - 80; sil("p" + (i * 2 + 1) % 6, "#04060d", x, h + (E.land ? 66 : 20) + (Math.floor(a * 6 + i) % 2) * 2, E.land ? 1.8 : 2); } // 바로 앞을 지나가는 사람
    if (a < 0.12) E.fill("#ffffff", 0.7);
  }
  function only(t) { // 나한테만
    var a = t - T.only, w = E.w, h = E.h, by = R(h * (E.land ? 1.0 : 0.72)), i; E.fill("#070b18"); E.rays(w / 2, by - 120, Math.min(w, 260) * 0.45, Math.floor(t * 8) * 3, 26, "#0f1c33", 0.05);
    for (i = 0; i < 6; i++) { var s = i % 2 ? 1 : -1, y = by - 150 + i * 17; wave(w / 2 + s * w * 0.62, y + (rnd(i) - 0.5) * 90, w / 2 + s * 44, by - 122 + (i >> 1) * 8, t, 9, 0.85, i < 2 ? CY : CY2, i < 2 ? 2 : 1, i); }
    put("k_open", w / 2, by); if (!E.land) { g.fillStyle = "#070b18"; g.fillRect(-20, by, w + 40, h); for (i = 0; i < 5; i++) { g.globalAlpha = 0.8 - i * 0.16; g.fillRect(-20, by - 1 - i * 5, w + 40, 5); } g.globalAlpha = 1; } word("w_hum", w * (E.land ? 0.24 : 0.36), h * (E.land ? 0.24 : 0.2), a - 0.15, 1.6);
  }
  // ---------- 3. 귀를 막아도 · 헤드폰을 써도 ----------
  function ears(t) {
    var a = t - T.ears, c = t - T.click, w = E.w, h = E.h, by = R(h * (E.land ? 1.0 : 0.72)), on = c >= 0, i; E.fill(on ? "#0a0a16" : "#140a18"); shake(t, T.click, 5, 0.25);
    E.rays(w / 2, by - 118, Math.min(w, 260) * (0.42 + 0.03 * Math.sin(t * 20)), Math.floor(t * 10) * 7, 40, on ? "#16223e" : "#3a1230", 0.045); var soft = on ? seg(c, 0, 0.3) * (1 - seg(c, 0.7, 1.0)) : 0; // 딸깍 하고 잠깐 조용 → 다시 들림
    for (i = 0; i < 8; i++) { var an = i / 8 * TAU + 0.4, L = Math.hypot(w, h) * 0.6; if (soft < 1) wave(w / 2 + Math.cos(an) * L, by - 118 + Math.sin(an) * L, w / 2 + Math.cos(an) * 52, by - 118 + Math.sin(an) * 40, t, 11 * (1 - soft), 0.9, i % 3 ? CY2 : CY, i % 3 ? 1 : 2, i); }
    put(on ? (c > 1.0 ? "k_look" : "k_phone") : "k_ears", w / 2 + (on ? 0 : R((rnd(Math.floor(t * 20)) - 0.5) * 2)), by); if (!E.land) { g.fillStyle = "#0a0812"; g.fillRect(-20, by, w + 40, h); }
    word("w_click", w * (E.land ? 0.74 : 0.62), by - 186, c, 0.75); if (on && c < 0.05) E.fill("#fff");
  }
  // ---------- 4. 모산파 대문 ----------
  function gateArt(t, o) { // o = 문이 열린 정도 0~1. 돌려주는 값 = 계단 자리
    var w = E.w, h = E.h, cx = R(w / 2), gy = R(h * (E.land ? 0.56 : 0.47)), i, k = E.land ? 1.1 : 0.94;
    E.keep("gate", function (q) {
      var main = g; g = q; // 한 번 그려 두는 판에 그림
      bands(["#0a0d1e", "#10152b", "#182039", "#222c48"], -20, gy + 20); stars(50, gy * 0.6, 0); E.poly([[-20, gy + 20], [w * 0.1, gy - 70], [w * 0.28, gy - 30], [w * 0.45, gy - 128], [w * 0.66, gy - 44], [w * 0.85, gy - 104], [w + 20, gy - 20], [w + 20, gy + 30], [-20, gy + 30]], "#0d1326"); // 산
      E.poly([[-20, gy + 8], [w + 20, gy + 8], [w + 20, h + 20], [-20, h + 20]], "#0b0f1c"); g.fillStyle = "#1a2036"; g.fillRect(-20, gy - 26, w + 40, 36); for (i = -2; i < w / 12 + 2; i++) { g.fillStyle = "#2a3350"; g.fillRect(i * 12, gy - 30, 10, 5); } // 담
      g = main;
    });
    function P(p, c) { E.poly(p.map(function (q) { return [cx + q[0] * k, gy + q[1] * k]; }), c); }
    P([[-52, -72], [52, -72], [52, 6], [-52, 6]], "#1c1014"); if (o > 0) P([[-46 * o, -66], [46 * o, -66], [46 * o, 6], [-46 * o, 6]], o > 0.6 ? "#fff3c4" : "#ffd97a");
    for (i = -1; i < 2; i += 2) { P([[i * 46, -66], [i * 46 * o, -66], [i * 46 * o, 6], [i * 46, 6]], "#5a1c1e"); if (o < 0.9) { P([[i * (46 * o + 5), -34], [i * (46 * o + 9), -34], [i * (46 * o + 9), -28], [i * (46 * o + 5), -28]], "#d9a441"); } P([[i * 46, -76], [i * 58, -76], [i * 58, 8], [i * 46, 8]], "#7c2a26"); P([[i * 55, -76], [i * 58, -76], [i * 58, 8], [i * 55, 8]], "#3f1418"); }
    P([[-62, -86], [62, -86], [62, -74], [-62, -74]], "#2f5a55"); P([[-98, -84], [-70, -104], [70, -104], [98, -84], [92, -80], [-92, -80]], "#161b2b"); P([[-104, -90], [-84, -98], [-60, -132], [60, -132], [84, -98], [104, -90], [82, -88], [-82, -88]], "#232c44"); P([[-64, -136], [64, -136], [60, -130], [-60, -130]], "#3c496b"); for (i = -5; i <= 5; i++) P([[i * 10.4, -130], [i * 10.4 + 2, -130], [i * 14.6 + 2, -92], [i * 14.6, -92]], "#161d31"); // 기와지붕
    P([[-40, -112], [40, -112], [40, -80], [-40, -80]], "#d9a441"); P([[-38, -110], [38, -110], [38, -82], [-38, -82]], "#1a0f10"); var d = E.size("w_board"); E.spr("w_board", cx - d[2] / 2, gy - 96 * k - d[3] / 2);
    for (i = 0; i < 12; i++) { var y = gy + 8 + i * i * 1.15 + i * 5, hw = (54 + i * 7) * k; if (y > h + 20) break; g.fillStyle = i % 2 ? "#20273c" : "#262e46"; g.fillRect(cx - hw, y, hw * 2, 8 + i * 2.6); g.fillStyle = "#3b4664"; g.fillRect(cx - hw, y, hw * 2, 1); } // 돌계단
    if (o > 0.05) { g.globalAlpha = 0.35 * o; E.poly([[cx - 46 * o * k, gy + 8], [cx + 46 * o * k, gy + 8], [cx + 130 * o, h + 20], [cx - 130 * o, h + 20]], "#ffd97a"); g.globalAlpha = 1; }
    return { x: cx, y: gy };
  }
  function gate(t) {
    var a = t - T.gate, o = E.out(seg(t, T.open, T.open + 0.9)), p = gateArt(t, o), h = E.h, st = Math.floor(Math.min(a, 2.1) * 3.4), y = mix(E.land ? h - 6 : p.y + 150, p.y + 40, Math.min(1, st / 7)), hop = a < 2.1 && (a * 3.4) % 1 < 0.3 ? 2 : 0;
    put("kback", p.x, y - hop); E.fill("#000", 1 - seg(a, 0, 0.35)); if (t > T.train - 0.35) E.fill("#fff3c4", seg(t, T.train - 0.35, T.train));
    for (var i = 0; i < 10; i++) { g.fillStyle = "#39496f"; g.fillRect(R((rnd(i) * E.w + a * 16) % E.w), R((rnd(i * 3) * h + a * 22) % h), 2, 1); }
  }
  // ---------- 5. 부적으로 묶으면 조용해졌다: 세 칸 ----------
  E.SLAP = [0.5, 1.2, 1.9]; var HUE = ["#141c36", "#2a1530", "#0f2a2e"];
  function train(t) {
    var a = t - T.train, w = E.w, h = E.h, i, bot = E.land ? h : R(h * 0.75); E.fill("#05060c");
    for (i = 0; i < 3; i++) {
      var s = a - E.SLAP[i], x0 = E.land ? R(i * w / 3) : 0, y0 = E.land ? 0 : R(i * bot / 3), pw = E.land ? R(w / 3) : w, ph = E.land ? h : R(bot / 3), cx = x0 + pw / 2, z = E.land ? 1 : 0.86, by = y0 + (E.land ? h * 0.98 : ph * 1.36), sl = E.out(seg(a, i * 0.12, i * 0.12 + 0.3));
      g.save(); g.beginPath(); g.rect(x0 + 2 + (E.land ? 0 : (1 - sl) * w * (i % 2 ? 1 : -1)), y0 + 2 + (E.land ? (1 - sl) * h : 0), pw - 4, ph - 4); g.clip(); g.fillStyle = HUE[i]; g.fillRect(x0, y0, pw, ph);
      if (s < 0) E.rays(cx, y0 + ph * 0.45, 46, Math.floor(t * 9) * 3 + i, 22, i === 1 ? "#4a2048" : "#22365e", 0.05);
      ghost(cx, by, z, s < 0 ? 1 : 0, s >= 0); var amp = s < 0 ? 12 : 12 * Math.max(0, 1 - s * 7), yy = y0 + ph * (E.land ? 0.62 : 0.8); wave(x0 - 6, yy, x0 + pw + 6, yy, t, amp, s < 0 ? 0.9 : 0, s < 0 ? CY : "#4b6a86", s < 0 ? 2 : 1, i);
      if (s >= 0 && s < 0.09) { g.fillStyle = "#fff"; g.fillRect(x0, y0, pw, ph); } E.burst(i * 9 + 3, cx, by - 150 * z, s, 14, 130, 0.45, ["#fff", "#ffe58a", "#e0862c"], 120, 3); g.restore();
      word("w_tak", cx + (E.land ? 0 : (i % 2 ? -62 : 62)), y0 + ph * (E.land ? 0.12 : 0.28), s, 0.5);
    }
  }
  // ---------- 6. 그런데 그날 밤 ----------
  function night(t) {
    var a = t - T.night, w = E.w, h = E.h, fl = R(h * (E.land ? 0.82 : 0.66)), gx = R(w * (E.land ? 0.74 : 0.68)), i; bands(["#05070f", "#080d1b", "#0c1428", "#111c34"], -20, fl); moon(gx, h * (E.land ? 0.34 : 0.24), E.land ? 56 : 50, "#b9485a", "#963548");
    for (i = 0; i < 9; i++) { var x = i * w / 8, th = 60 + rnd(i * 3) * h * 0.34; E.poly([[x - 12, fl], [x, fl - th], [x + 12, fl]], "#070b16"); } E.poly([[-20, fl], [w + 20, fl], [w + 20, h + 20], [-20, h + 20]], "#070a13");
    var e = ghost(gx, fl + 6, E.land ? 0.92 : 0.86, 0.6 + 0.4 * Math.sin(t * 6)); for (i = 0; i < 4; i++) wave(e.x, e.y + 6, w * (E.land ? 0.34 : 0.3), h * (E.land ? 0.42 : 0.56) + i * 6, t, 8, 0.7, i % 2 ? CY2 : CY, 1, i);
    E.idan("ang", R(mix(-60, w * (E.land ? 0.24 : 0.36), E.out(seg(a, 0, 0.5)))), E.land ? h + 4 : R(h * 0.8), { rim: "#3b6b9a" }); if (!E.land) { g.fillStyle = "#05070f"; g.fillRect(-20, R(h * 0.8) - 1, w + 40, h); }
    for (i = 0; i < 12; i++) { g.fillStyle = "#25314c"; g.fillRect(R((rnd(i) * w + a * 90) % w), R(rnd(i * 4) * h), 7, 1); } E.fill("#000", 1 - seg(a, 0, 0.25));
  }
  // ---------- 7. 우는 소리였다 ----------
  function face(t) {
    var a = t - T.face, w = E.w, h = E.h, n = a < 0.5 ? "f_shut" : a < 0.58 ? "f_half" : "f_open", d = E.size(n), x = R((w - d[2]) / 2), y = R((h - d[3]) * 0.38), k = seg(a, 0.6, 1.5), i; bands(["#0a1020", "#0f1830", "#152240"], -20, h + 20); E.spr(n, x, y); g.globalAlpha = 0.3; g.drawImage(E.sil(n, "#0a1a3a"), x, y); g.globalAlpha = 1;
    if (y > 0) { g.fillStyle = "#05070f"; g.fillRect(-20, -20, w + 40, y + 28); g.fillRect(-20, y + d[3] - 8, w + 40, h); }
    for (i = 0; i < 3; i++) wave(-10, y + 158 + i * 5 - 4, w + 10, y + 158 + i * 5 - 4, t, mix(15, 9, k), 1 - k, i === 1 ? "#dffcff" : i ? CY2 : CY, i === 1 ? 2 : 1, i * 0.7);
    if (k > 0.6) for (i = 0; i < 5; i++) { var u = ((t * 0.5 + i * 0.21) % 1); note(w * u, y + 146 + Math.sin(u * 9 + i) * 11, u < 0.9 ? "#dffcff" : CY2); }
  }
  function cry(t) { // 어둠 속 두 눈에서 흐르는 눈물
    var a = t - T.cry, w = E.w, h = E.h, cy = R(h * (E.land ? 0.36 : 0.4)), sp = E.land ? 64 : 48, i, s; E.fill("#04060d"); for (i = 0; i < 4; i++) E.ring(w / 2, cy + 10, 60 + i * 44 + (t * 26) % 44, 61 + i * 44 + (t * 26) % 44, "#0d1c2c", 0.8);
    E.poly([[w / 2 - sp * 2.1, cy - 34], [w / 2 + sp * 2.1, cy - 34], [w / 2 + sp * 1.8, cy - 70], [w / 2 - sp * 1.8, cy - 70]], "#10182c"); E.poly([[w / 2 - sp * 2.1, cy - 34], [w / 2 + sp * 2.1, cy - 34], [w / 2 + sp * 2, cy - 27], [w / 2 - sp * 2, cy - 27]], "#1d2b48"); var c = E.size("chip"); E.spr("chip", w / 2 - c[2], cy - 40, 2);
    for (i = -1; i < 2; i += 2) {
      var x = w / 2 + i * sp; E.poly([[x - 21, cy + i * 3], [x, cy - 13], [x + 21, cy - i * 3], [x, cy + 12]], "#16475a"); E.poly([[x - 16, cy + i * 2], [x, cy - 9], [x + 16, cy - i * 2], [x, cy + 9]], CY); E.ring(x, cy, 0, 4, "#ffffff"); E.line(x - 24, cy - 12 + i * 5, x + 24, cy - 12 - i * 5, 3, "#1d2b48");
      var L = E.out(seg(a, 0.25, 1.6)) * h * 0.2; g.fillStyle = "#2b7f96"; g.fillRect(R(x) - 2, cy + 11, 4, R(L)); g.fillStyle = "#c8f8ff"; g.fillRect(R(x) - 1, cy + 11, 2, R(L)); for (s = 0; s < 3; s++) { var u = ((a * 0.8 + s * 0.37 + (i > 0 ? 0.18 : 0)) % 1), yy = cy + 12 + L + u * u * h * 0.26; if (a > 0.9) { g.fillStyle = "#dffcff"; g.fillRect(R(x) - 2, R(yy), 4, 5); g.fillRect(R(x) - 1, R(yy) - 3, 2, 3); } }
    }
    if (a < 0.1) E.fill("#ffffff", 0.6);
  }
  // ---------- 8. 마지막 한 획을 긋지 못했다 ----------
  var done = [];
  function last(t) {
    var a = t - T.last, f = t - T.fade, w = E.w, h = E.h, s = E.tal(), x = R(w / 2 - s.w / 2), y = R(h * (E.land ? 0.42 : 0.4) - s.h / 2), j; E.fill("#05070f"); var lit = f < 0; if (lit) E.rays(w / 2, y + s.h / 2, 150, Math.floor(t * 6) * 5, 30, "#10203a", 0.04);
    for (j = 0; j < 12; j++) done[j] = j < 11 ? a + 0.5 - j * 0.045 : -1;
    if (f > 0) y += R(f * f * h * 0.55); E.talisman(x, y, done, false);
    var S = s.S[11], jx = (rnd(Math.floor(t * 24)) - 0.5) * 3, jy = (rnd(Math.floor(t * 24) + 4) - 0.5) * 3; if (lit && a > 0.6) { E.blade(x + S.x0 + 46 + jx, y + S.y0 + 62 + jy, Math.atan2(-62, -46), 70, null); E.star(x + S.x0 + jx, y + S.y0 + jy, 5 + 2 * Math.sin(t * 18), "#ffe58a"); } // 떨리는 칼끝
    if (f > 0) { g.globalAlpha = E.cl(f * 1.6) * 0.75; g.fillStyle = "#05070f"; g.fillRect(x - 1, y - 1, s.w + 2, s.h + 2); g.globalAlpha = 1; } E.burst(21, x + s.w / 2, y + s.h / 2, f, 60, 150, 1.3, ["#ffffff", "#a8f6ff", "#3fc4dc", "#14566c"], 60, 3);
    if (f >= 0 && f < 0.06) E.fill("#dffcff", 0.8);
  }
  // ---------- 9. 쫓겨남 ----------
  function elder(x, y, z) { // 아래에서 올려다본 어른 도사 그림자
    function P(p, c) { E.poly(p.map(function (q) { return [x + q[0] * z, y + q[1] * z]; }), c); } var c = "#0a0609", r = "#6a1a20";
    P([[-64, 40], [-50, -92], [-22, -112], [22, -112], [50, -92], [64, 40]], r); P([[-61, 40], [-48, -90], [-20, -110], [20, -110], [46, -90], [58, 40]], c); P([[-17, -106], [-19, -140], [-12, -156], [12, -156], [19, -140], [17, -106], [0, -94]], c); P([[-13, -158], [-11, -188], [11, -188], [13, -158]], "#14090d"); P([[-11, -188], [11, -188], [11, -186], [-11, -186]], r); P([[-46, -152], [-30, -159], [30, -159], [46, -152], [30, -148], [-30, -148]], c); P([[-46, -153], [-30, -160], [30, -160], [46, -153], [30, -158], [-30, -158]], r); // 갓
    P([[-15, -146], [-13, -146], [-9, -112], [-11, -112]], r); P([[15, -146], [13, -146], [9, -112], [11, -112]], r); // 갓끈
    P([[-30, -104], [-22, -110], [12, -30], [4, -30]], "#3a1218"); P([[30, -104], [22, -110], [-8, -44], [0, -36]], "#2a0c12"); // 도포 깃
    P([[-9, -122], [9, -122], [10, -108], [6, -84], [0, -66], [-6, -84], [-10, -108]], "#b9a9a4"); P([[1, -122], [9, -122], [10, -108], [6, -84], [0, -66]], "#83706e"); P([[-12, -121], [0, -125], [12, -121], [0, -118]], "#d8cbc4"); // 흰 수염
    P([[-13, -138], [-4, -134], [-5, -131], [-13, -133]], "#fff4e0"); P([[13, -138], [4, -134], [5, -131], [13, -133]], "#fff4e0"); P([[-15, -142], [-3, -138], [-3, -136], [-15, -140]], "#b9a9a4"); P([[15, -142], [3, -138], [3, -136], [15, -140]], "#b9a9a4");
  }
  function judge(t) {
    var a = t - T.judge, s = t - T.stamp, w = E.w, h = E.h, by = h * (E.land ? 1.0 : 0.74), z = E.land ? 1.12 : 1.15; E.fill("#2a060c"); E.rays(w / 2, by - 130, 90, 11 + Math.floor(t * 4), 34, "#4e0d14", 0.05); shake(t, T.stamp, 10, 0.45); shake(t, T.judge, 4, 0.3); var u = E.back(seg(a, 0, 0.35));
    elder(w / 2 - (E.land ? 128 : 74), by + 30 + (1 - u) * 90, z * 0.84); elder(w / 2 + (E.land ? 128 : 74), by + 30 + (1 - u) * 90, z * 0.84); elder(w / 2, by + 20 + (1 - u) * 60, z * 1.06); if (!E.land) { g.fillStyle = "#0a0609"; g.fillRect(-20, by + 30, w + 40, h); }
    if (s >= 0) { var d = E.size("seal"), k = s < 0.06 ? 1.8 : s < 0.1 ? 1.3 : 1.3; if (s < 0.05) { E.fill("#ffffff"); return; } E.fill("#120306", 0.7 * seg(s, 0, 0.1)); E.spr("seal", w / 2 - d[2] * k / 2, h * 0.42 - d[3] * k / 2, k); E.burst(31, w / 2, h * 0.42, s, 40, 260, 0.6, ["#ffffff", "#ff8a7a", "#b01f24"], 200, 4); word("w_kung", w * (E.land ? 0.76 : 0.6), h * (E.land ? 0.2 : 0.16), s - 0.05, 0.9); }
  }
  // ---------- 10. 문 앞: 팻말 ----------
  function out(t) {
    var a = t - T.out, q = t - T.sign, w = E.w, h = E.h, p; shake(t, T.out + 0.1, 6, 0.3); shake(t, T.sign, 4, 0.2); p = gateArt(t, 1 - E.cl(a / 0.12));
    if (q >= 0) { var d = E.size("sign"), sx = p.x + (E.land ? 66 : 32), sy = p.y - 46 + (q < 0.06 ? -30 : 0); g.fillStyle = "#3a2414"; g.fillRect(sx + d[2] / 2 - 3, sy + 40, 6, 46); E.spr("sign", sx, sy); E.burst(8, sx + d[2] / 2, sy + 84, q - 0.05, 14, 80, 0.4, ["#8f9ab8", "#4b5674"], 60, 3); }
    var stop = q > 0 && q < 1.5, x = a < 1.2 ? mix(p.x - (E.land ? 130 : 74), p.x - 26, a / 1.2) : stop ? p.x - 26 : p.x - 26, y = p.y + (E.land ? 62 : 78); g.fillStyle = "#10141f"; g.fillRect(R(x) - 17, y - 2, 36, 4); if (a < 1.2) put("w" + Math.floor(a * 11) % 8, x, y); else put("backS", x, y, 1.35); // 걸어가다 팻말을 돌아봄
    if (q > 0.45) { g.fillStyle = "#dfe8f4"; var n = Math.min(3, Math.floor((q - 0.45) * 5)); for (var i = 0; i < n; i++) g.fillRect(R(x) - 7 + i * 6, y - 84, 3, 3); } // … (말문이 막힘)
    for (i = 0; i < 26; i++) { var ry = (rnd(i * 2) * h + t * 420) % h, rx = (rnd(i * 5) * w - t * 60 + w * 99) % w; E.line(rx, ry, rx - 1, ry + 8, 1, "#33425f"); } // 비
  }
  // ---------- 11. 이제는 끝까지 듣는다 ----------
  function listen(t) {
    var a = t - T.listen, w = E.w, h = E.h, op = t > T.drop - 0.32, n = op ? "f_open" : "f_shut", d = E.size(n), x = R((w - d[2]) / 2), y = R((h - d[3]) * 0.36), i; bands(["#0b1230", "#14204a", "#223062", "#3a4078"], -20, h + 20); if (y > 0) { E.ring(w / 2, y + 120, 130, 131 + (a * 60) % 12, "#4a5a9a"); E.ring(w / 2, y + 120, 170, 171, "#33437c"); } E.spr(n, x, y);
    if (y > 0) { E.poly([[-20, y + d[3] - 12], [w + 20, y + d[3] - 2], [w + 20, h + 20], [-20, h + 20]], "#070a18"); E.poly([[-20, -20], [w + 20, -20], [w + 20, y + 2], [-20, y - 8]], "#070a18"); }
    for (i = 0; i < 4; i++) wave(-10, y + 176 + i * 7, w + 10, y + 168 + i * 7, t, 8, 0, ["#ffe58a", "#dffcff", CY, CY2][i], i < 2 ? 2 : 1, i); for (i = 0; i < 8; i++) { var u = (t * 0.45 + i * 0.13) % 1; note(w * u, y + 166 + Math.sin(u * 8 + i * 2) * 20, i % 3 ? "#ffffff" : "#ffe58a"); }
    if (op) { E.star(x + 189, y + 74, 13 * Math.sin(seg(t, T.drop - 0.32, T.drop) * Math.PI), "#ffffff"); E.star(x + 266, y + 74, 13 * Math.sin(seg(t, T.drop - 0.32, T.drop) * Math.PI), "#ffffff"); }
  }
  // ---------- 12. 비트가 터진다 ----------
  var SHOT = [["up", "#f4f2ee", "#111018", "#ffffff", 0.62], ["cut", "#c4181f", "#7d0c14", "#14060a", 0.62], ["cross", "#ffc83a", "#e2912a", "#1a0f06", 0.5], ["spread", "#0a0a12", "#1d2c4c", "#4fe0f0", 0.42]];
  function drop(t) {
    var a = t - T.drop, i = Math.min(3, Math.floor(a / 0.6)), u = a - i * 0.6, s = SHOT[i], w = E.w, h = E.h, by = E.land ? h + 6 : R(h * 0.72), z = 1; if (u < 0.04) { E.fill("#ffffff"); return; } E.fill(s[1]); shake(t, T.drop + i * 0.6, 8, 0.22);
    E.rays(w / 2, by - 110, 110 - u * 30, i * 17 + Math.floor(t * 14), 40, s[2], 0.045); if (i === 3) { E.taeguk(w / 2, by - 104, Math.min(118, w * 0.5), t * 6, ["#e8f4f8", "#12182a"]); E.circle(w / 2, by - 104, Math.min(150, w * 0.62), t * 2, 8, 1); }
    E.slash(-20, by - (i % 2 ? 40 : 190), w + 20, by - (i % 2 ? 190 : 40), i % 2 ? 50 : -50, 15, (u - 0.05) / 0.42);
    var p = E.idan(s[0], w * s[4] + (0.5 - seg(u, 0, 0.6)) * 10, by, { rim: s[3] }); E.blade(p.x, p.y, p.a, 86 * E.back(seg(u, 0.02, 0.14)), seg(u, 0.12, 0.45)); if (!E.land) { E.poly([[-20, by - 6], [w + 20, by - 18], [w + 20, h + 20], [-20, h + 20]], "#07070d"); E.poly([[-20, -20], [w + 20, -20], [w + 20, by - 262], [-20, by - 246]], "#07070d"); }
  }
  function title(t) {
    var a = t - T.title, w = E.w, h = E.h, cy = R(h * (E.land ? 0.48 : 0.42)), n = E.land ? "titleL" : "titleS", d = E.size(n), r = Math.min(w * 0.44, h * 0.42), i; if (a < 0.05) { E.fill("#ffffff"); return; } E.fill("#07070d"); shake(t, T.title, 9, 0.4);
    E.circle(w / 2, cy, r * (0.7 + 0.3 * E.out(seg(a, 0, 0.5))), t, 8, 1, "#3a4a66", "#22304a"); E.taeguk(w / 2, cy, r * 0.54, a * 0.7 + 3 * (1 - Math.exp(-a * 4)), ["#2a3040", "#0f1119"]);
    for (i = 0; i < 24; i++) { var y = h - ((rnd(i * 3.1) * h + a * 26 * (0.4 + rnd(i))) % h); g.fillStyle = i % 3 ? "#d8741c" : "#ffe58a"; g.fillRect(R(rnd(i * 7.3) * w + Math.sin(t + i) * 6), R(y), i % 5 ? 1 : 2, i % 5 ? 1 : 2); }
    g.globalAlpha = 0.72; E.poly([[-20, cy - d[3] * 0.62], [w + 20, cy - d[3] * 0.72], [w + 20, cy + d[3] * 0.62], [-20, cy + d[3] * 0.72]], "#07070d"); g.globalAlpha = 1;
    if (a < 0.12) { g.drawImage(E.sil(n, "#fff0a0"), R(w / 2 - d[2] * 0.6), R(cy - d[3] * 0.6), R(d[2] * 1.2), R(d[3] * 1.2)); } else E.spr(n, (w - d[2]) / 2, cy - d[3] / 2); E.burst(77, w / 2, cy, a, 60, 300, 0.9, ["#ffffff", "#ffe58a", "#ff9a3c", "#a02418"], 60, 4);
    var gl = seg(a, 0.7, 1.2); if (gl > 0 && gl < 1) E.star(w / 2 + (gl - 0.5) * d[2], cy - d[3] * 0.24, 11 * Math.sin(gl * Math.PI), "#ffffff"); if (t > T.end - 0.5) E.fill("#000", seg(t, T.end - 0.5, T.end - 0.05));
  }

  var LIST = [["title", title], ["drop", drop], ["listen", listen], ["now", function (t) { roof(t, true); }], ["out", out], ["judge", judge], ["last", last], ["cry", cry], ["face", face], ["night", night], ["train", train], ["gate", gate], ["ears", ears], ["only", only], ["crowd", crowd], ["roof", roof]];
  E.draw = function (t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.save();
    for (var i = 0; i < LIST.length; i++) if (t >= T[LIST[i][0]]) { LIST[i][1](t); break; }
    g.restore(); g.globalAlpha = 1; caption(t);
  };
})();
