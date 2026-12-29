/**
 * 시작 이야기 장면 (opening_scenes) — 원래 스토리 《이단 강시 사무소》 프롤로그 「파문과 대참사」. E.draw(t) = t 초의 모습 (그림 도구는 js/stage/ending_draw.js)
 * 굿판 → 국수 → 달밤의 힙합 간시법 → "이름부터가 이단이다!!" → 뻥 → 지금, 사무소 → 봉인을 뜯은 고달배 → 강시 탈주 → 퇴사 불가 + 현금 수당 → 헤드셋 → 추격 → 제목
 * - 만화책처럼 칸이 하나씩 넘어오고 칸 안에서 움직임. 네모 상자 = 설명, 흰 풍선 = 대사
 */
(function () {
  var E = window.GangsiEnding, g = E.g, R = Math.round, seg = E.seg, mix = E.mix, rnd = E.rnd, INK = "#17101c", PAPER = "#f3e8cc";
  var T = E.T = { gut: 0, noodle: 4.8, yard: 9.6, rage: 14.4, name: 16.6, kick: 18.6, fly: 19.5, sign: 21.1, office: 23.2, point: 26.0, yes: 28.4, door: 30.0, tear: 31.6, rip: 34.0, boom: 34.9, spill: 38.3, grab: 42.3, cash: 44.2, sob: 46.2, set: 48.2, click: 48.9, broom: 49.5, chase: 52.2, title: 55.6, end: 60 };
  var CAST = ["mimi", "yuna", "nabi", "riri", "sora", "hwarang", "pangpang", "dudu", "momo", "kiki", "bong", "dal", "gong", "chacha"]; // 창고에서 달아나는 강시 = 게임 속 강시들
  var BEAT = 0.5, TOP = []; // TOP: 칸보다 위에 그릴 것 (말풍선 · 큰 글씨)

  // ---------- 같이 쓰는 것 ----------
  function beat(t) { var u = (t / BEAT) % 1; return Math.abs(Math.sin(u * Math.PI)); }
  function step(t, n) { return Math.floor(t / BEAT) % n; }
  function shake(t, at, amp, dur) { var u = (t - at) / dur; if (u < 0 || u >= 1) return; var a = amp * (1 - u), k = Math.floor(t * 40); g.translate(R((rnd(k) - 0.5) * 2 * a), R((rnd(k + 9) - 0.5) * 2 * a)); }
  function put(n, x, y, z, flip) { var d = E.size(n); z = z || 1; E.spr(n, x - d[2] * z / 2, y - d[3] * z, z, flip); } // 아래 가운데가 (x, y)
  function spin(n, k, x, y) { k = ((k % 4) + 4) % 4; n = k ? n + "_" + k : n; var d = E.size(n); E.spr(n, x - d[2] / 2, y - d[3] / 2); } // 네 모습을 돌려 가며 빙글
  function plate(n, b, u, v) { var d = E.size(n), z = Math.max(1, b.w / d[2], b.h / d[3]); E.spr(n, b.x - (d[2] * z - b.w) * u, b.y - (d[3] * z - b.h) * v, z); } // 칸을 꽉 채움. u v = 어느 쪽을 보여 줄지
  function word(n, x, y, t, dur) { // 쾅 찍히는 글자
    if (t < 0 || t > dur) return; TOP.push(function () {
      var d = E.size(n), X = Math.max(3, Math.min(E.w - d[2] - 3, x - d[2] / 2)), Y = Math.max(3, Math.min(E.h - d[3] - 3, y - d[3] / 2)), j = t < 0.35 ? 2 : 0, q = Math.floor(t * 30);
      if (t < 0.05) g.drawImage(E.sil(n, "#ffffff"), R(X - d[2] * 0.2), R(Y - d[3] * 0.2), R(d[2] * 1.4), R(d[3] * 1.4)); else E.spr(n, X + (rnd(q) - 0.5) * 2 * j, Y + (rnd(q + 5) - 0.5) * 2 * j);
    });
  }
  function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); }
  function note(n, x, y, t, dur) { // 네모 설명 상자. (x, y) = 왼쪽 위
    if (t < 0 || (dur && t > dur)) return; TOP.push(function () { var d = E.size(n), w = d[2] + 12, h = d[3] + 10, s = t < 0.12 ? -6 : 0; x = Math.max(6, Math.min(E.w - w - 6, R(x))); y = R(y) + s; rect(x + 2, y + 2, w, h, INK); rect(x, y, w, h, INK); rect(x + 2, y + 2, w - 4, h - 4, "#ffe08a"); E.spr(n, x + 6, y + 5); });
  }
  function say(n, x, y, tx, ty, t, dur) { // 흰 말풍선. (x, y) = 가운데, (tx, ty) = 꼬리가 가리키는 곳
    if (t < 0 || (dur && t > dur)) return; TOP.push(function () {
      var d = E.size(n), w = d[2] + 18, h = d[3] + 14, k; x = Math.max(6 + w / 2, Math.min(E.w - w / 2 - 6, x)); y = Math.max(6 + h / 2, y); var X = R(x - w / 2), Y = R(y - h / 2), up = ty < y, by = up ? Y + 3 : Y + h - 3, bx = Math.max(X + 14, Math.min(X + w - 14, x + (tx - x) * 0.4)), L = Math.hypot(tx - bx, ty - by), m = Math.min(1, 34 / L); tx = mix(bx, tx, m); ty = mix(by, ty, m); // 꼬리는 짧게
      if (t < 0.05) { rect(x - w / 4, y - h / 4, w / 2, h / 2, "#ffffff"); return; }
      var sd = Math.abs(tx - bx) > Math.abs(ty - by) * 1.6 ? 1 : 0; if (sd) ty = up ? by - 22 : by + 22; E.poly([[bx - 7, by], [bx + 7, by], [tx, ty]], INK);
      for (k = 0; k < 2; k++) { var p = k * 2, c = k ? "#ffffff" : INK; rect(X + 5 + p * 0.5, Y + p, w - 10 - p, h - p * 2, c); rect(X + 2 + p * 0.7, Y + 2 + p * 0.7, w - 4 - p * 1.4, h - 4 - p * 1.4, c); rect(X + p, Y + 5 + p * 0.5, w - p * 2, h - 10 - p, c); }
      E.poly([[bx - 4, by], [bx + 4, by], [mix(bx, tx, 0.72), mix(by, ty, 0.72)]], "#ffffff"); E.spr(n, X + 9, Y + 7);
    });
  }
  function paper() { E.fill(PAPER); g.fillStyle = "#e2d2a8"; for (var y = 0; y < E.h; y += 6) for (var x = (y / 6) % 2 ? 3 : 0; x < E.w; x += 6) g.fillRect(x, y, 2, 2); } // 만화책 종이 (망점)
  // 만화 칸: q = 네 귀퉁이(화면에 대한 비율), a = 나온 지 몇 초, dx dy = 어디서 날아오나
  function panel(q, a, dx, dy, fn) {
    if (a < 0) return; var p = q.map(function (v) { return [R(v[0] * E.w), R(v[1] * E.h)]; }), u = E.back(seg(a, 0, 0.32)), x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, i, c, m;
    p.forEach(function (v) { x0 = Math.min(x0, v[0]); y0 = Math.min(y0, v[1]); x1 = Math.max(x1, v[0]); y1 = Math.max(y1, v[1]); });
    g.save(); g.translate(R((1 - u) * dx * E.w), R((1 - u) * dy * E.h)); g.save(); g.beginPath(); p.forEach(function (v, k) { g[k ? "lineTo" : "moveTo"](v[0], v[1]); }); g.closePath(); g.clip(); fn({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, b: y1 }); g.restore();
    for (c = 0; c < 2; c++) for (i = 0; i < 4; i++) { m = p[(i + 1) % 4]; E.line(p[i][0], p[i][1], m[0], m[1], c ? 5 : 9, c ? PAPER : INK); }
    g.restore();
  }
  // 칸 나누기 (세로 화면은 위아래, 가로 화면은 만화책 배치)
  function three(k) { return E.land ? [[[0, 0], [0.53, 0], [0.49, 0.5], [0, 0.54]], [[0.53, 0], [1, 0], [1, 0.46], [0.49, 0.5]], [[0, 0.54], [1, 0.46], [1, 1], [0, 1]]][k] : [[[0, 0], [1, 0], [1, 0.32], [0, 0.35]], [[0, 0.35], [1, 0.32], [1, 0.67], [0, 0.64]], [[0, 0.64], [1, 0.67], [1, 1], [0, 1]]][k]; }
  function two(k, s) { s = s || 1; return E.land ? [[[0, 0], [0.5 + 0.03 * s, 0], [0.5 - 0.03 * s, 1], [0, 1]], [[0.5 + 0.03 * s, 0], [1, 0], [1, 1], [0.5 - 0.03 * s, 1]]][k] : [[[0, 0], [1, 0], [1, 0.5 - 0.02 * s], [0, 0.5 + 0.02 * s]], [[0, 0.5 + 0.02 * s], [1, 0.5 - 0.02 * s], [1, 1], [0, 1]]][k]; }
  function burst(b, c0, c1, t, cy) { rect(b.x - 9, b.y - 9, b.w + 18, b.h + 18, c0); E.rays(b.cx, cy == null ? b.y + b.h * 0.5 : cy, Math.min(b.w, b.h) * 0.3, Math.floor(t * 9), 34, c1, 0.06); }
  function strips(x, y, n, t, sp) { for (var i = 0; i < n; i++) { var u = (t * 0.5 + rnd(i * 3.1)) % 1, k = (i + Math.floor(t * 7)) % 4; E.spr(k ? "chip" + k : "chip", x + (rnd(i * 7.7) - 0.5) * sp + Math.sin(t * 4 + i) * 9, y + u * E.h * 0.6 - 20); } } // 흩날리는 부적
  function hop(n, x, y, t, k, z, flip) { var u = beat(t + k * 0.13); g.fillStyle = "rgba(10,8,20,.4)"; g.fillRect(R(x - 15 * (z || 1)), R(y - 2), R(30 * (z || 1)), 3); put(n, x, y - u * 11, z, flip); } // 콩콩
  function musics(b, t, n) { for (var i = 0; i < n; i++) { var u = (t * 0.5 + i / n) % 1, x = R(b.x + b.w * (0.08 + 0.84 * rnd(i * 5.3)) + Math.sin(u * 7 + i) * 6), y = R(b.b - u * b.h * 1.05), c = ["#ffe58a", "#ffffff", "#7fe6f4", "#ff9ab8"][i % 4]; rect(x - 1, y - 9, 8, 13, INK); rect(x, y, 4, 3, c); rect(x + 3, y - 8, 1, 9, c); rect(x + 4, y - 8, 2, 3, c); } }

  // ---------- 1쪽: 과거사 ----------
  function flat() { return E.land || E.h < E.w * 1.45; } // 칸이 납작한 화면 (가로 화면 · 세로로 든 태블릿)
  function past(t) {
    var F = flat(), sq = F && !E.land; paper(); shake(t, T.gut, 3, 0.2); shake(t, T.noodle, 3, 0.2); shake(t, T.yard, 3, 0.2);
    panel(three(0), t - T.gut + 0.2, -1, 0, function (b) {
      var a = t - T.gut, k = [0, 1, 0, 2][step(t, 4)], j = step(t * 2, 2); plate("P_gut", b, 0.12, 0.8); put("par", b.x + b.w * 0.79 + (rnd(Math.floor(t * 16)) - 0.5) * 2, b.b - (sq ? -8 : 12) + j); put(k ? "kid_" + k : "kid", b.x + b.w * 0.36, b.b - (sq ? 2 : 8) - beat(t) * 5); musics(b, t, 4);
      note("k1", 8, 8, a - 0.4, 2.3); say("b1", b.x + b.w * 0.3, b.y + (F ? 24 : 26), b.x + b.w * (E.land ? 0.6 : 0.6), b.b - (sq ? 84 : 100), a - 2.7);
    });
    panel(three(1), t - T.noodle, 1, 0, function (b) {
      var a = t - T.noodle, y = b.b + (F ? 8 : 6), s = Math.sin(t * 9) > 0 ? 1 : 0, i; plate("P_noodle", b, 0.5, 0.75); put("sit", b.x + b.w * 0.76, y + (Math.sin(t * 2) > 0 ? 1 : 0)); put("eat", b.x + b.w * 0.33, y + s);
      for (i = 0; i < 5; i++) { var u = (t * 0.7 + i / 5) % 1; g.globalAlpha = 1 - u; rect(b.x + b.w * 0.33 + 34 + Math.sin(u * 9 + i) * 4, y - 58 - u * 40, 3, 3, "#ffffff"); } g.globalAlpha = 1; // 김
      note("k2", b.x + 8, F ? b.b - 28 : b.y + 15, a - 0.4, 2.0); note("k3", b.x + (F ? b.w * 0.44 : 8), F ? b.b - 46 : b.y + 15, a - 2.4); word("w_huru", b.x + b.w * 0.55, F ? b.y + 24 : b.b - 20, a - 2.9, 1.3);
    });
    panel(three(2), t - T.yard, 0, 1, function (b) {
      var a = t - T.yard, k = [0, 1, 0, 2][step(t, 4)], f = step(t, 2) === 1, y = b.b - (sq ? -8 : F ? 3 : 10), c = b.x + b.w * (sq ? 0.64 : F ? 0.5 : 0.44), i; plate("P_yard", b, F ? 0.5 : 0.95, F ? 0.72 : 0.9);
      for (i = 0; i < (F && !sq ? 6 : 4); i++) { var x = c + [-64, 66, -92, 94, -150, 152][i] * (sq ? 0.95 : F ? 1 : 0.92), n = ["j4", "c4", "c4", "j4", "j4", "c4"][i]; hop(n, x, y - (i > 1 && i < 4 ? 22 : 0), t, i % 2, i > 1 && i < 4 ? 0.8 : 1, f !== (i % 2 > 0)); }
      g.fillStyle = "rgba(10,8,20,.4)"; g.fillRect(R(c - 26), y - 1, 52, 4); put(k ? "dance_" + k : "dance", c, y + 2 - beat(t) * (F ? 2 : 7), 1, step(t, 8) > 3); musics(b, t, 7);
      note("k4", b.x + 8, b.y + (F ? 20 : 18), a - 0.4); say("b4", b.x + b.w * (sq ? 0.2 : F ? 0.7 : 0.84), b.y + (sq ? 62 : F ? 38 : 60), c + (sq ? -16 : 20), b.b - 92, a - 2.0);
    });
  }
  // ---------- 2쪽: 파문 ----------
  function rage(t) {
    var a = t - T.rage, q = t - T.name, w = E.w, h = E.h, big = q > 0 ? 1 : 0, x = w * (E.land ? 0.27 : 0.5), wx = w * (E.land ? 0.72 : 0.5), wy = E.land ? [0.2, 0.44, 0.74] : [0.09, 0.2, 0.36], i; shake(t, T.rage, 6, 0.4); shake(t, T.name, 12, 0.7); if (a < 0.05 || (q > 0 && q < 0.05)) { E.fill("#ffffff"); return; }
    E.fill(big ? "#c4181f" : "#8a1420"); E.rays(x, h - 140, big ? 90 : 120, Math.floor(t * 12), 46, big ? "#ffb02e" : "#4a0a16", 0.05); put("rage", x + (rnd(Math.floor(t * 24)) - 0.5) * (big ? 6 : 2), h + 6 + (rnd(Math.floor(t * 24) + 3) - 0.5) * (big ? 5 : 1));
    for (i = 0; i < 8; i++) { var u = (t * 1.3 + i / 8) % 1, s = i % 2 ? 1 : -1; E.ring(x + s * (54 + u * 46), h - 172 - u * 20, 0, 3 + u * 8, u > 0.7 ? "#e8c8c0" : "#ffffff"); } // 귀에서 김
    word("w_s1", wx, h * wy[0], a - 0.35, 9); word("w_s2", wx, h * wy[1], a - 1.15, 9); word("w_s3", wx, h * wy[2], q, 9);
  }
  function kick(t) {
    var a = t - T.kick, hit = a - 0.6, q = t - T.sign; paper(); shake(t, T.kick + 0.6, 9, 0.35); shake(t, T.sign, 4, 0.2);
    panel(two(0), a + 0.1, -1, 0, function (b) {
      plate("P_gate", b, E.land ? 0.42 : 0.4, 1); var x = b.x + b.w * 0.36, y = b.b - (E.land ? 34 : 44), d = E.size("sign"); put("kick", x + (hit > 0 && hit < 0.1 ? 10 : hit < 0 ? -8 : 0), y - (hit < 0 ? 0 : 2));
      if (hit > 0) E.burst(5, x + 72, y - 54, hit, 26, 190, 0.6, ["#ffffff", "#ffe58a", "#ff9a3c"], 40, 4);
      if (q >= 0) { var sx = b.x + b.w - d[2] - (E.land ? 32 : 14), sy = b.b - 84 + (q < 0.06 ? -30 : 0); rect(sx + d[2] / 2 - 3, sy + 40, 6, 60, "#3a2414"); E.spr("sign", sx, sy); }
      word("w_bbeong", b.x + b.w * 0.72, b.y + b.h * 0.25, hit, 1.7);
    });
    panel(two(1), t - T.fly, 1, 0, function (b) {
      var s = t - T.fly, u = E.out(seg(s, 0, 0.5)), k = Math.floor(s * 9), f = Math.sin(s * 11) * 3, i; rect(b.x - 9, b.y - 9, b.w + 18, b.h + 18, "#8fd0ea"); for (i = 0; i < 26; i++) { var l = 30 + rnd(i) * 70, X = b.x + b.w + 100 - ((rnd(i * 3.3) * 400 + s * 520) % (b.w + 220)); rect(X, b.y + rnd(i * 9.1) * b.h, l, i % 4 ? 1 : 3, i % 3 ? "#ffffff" : "#4a9cc4"); }
      put(Math.floor(s * 6) % 2 ? "fly_1" : "fly", b.x + mix(-60, b.w * 0.56, u) + s * 3, b.y + b.h * 0.72 + f); spin("gui", k, b.x + mix(-90, b.w * 0.27, u), b.y + b.h * 0.8 - f * 2); spin("bag", k + 1, b.x + mix(-120, b.w * 0.2, u), b.y + b.h * 0.38 + f * 2);
      say("b5", b.x + b.w * 0.42, b.y + b.h * 0.2, b.x + b.w * 0.62, b.y + b.h * 0.36, s - 0.6);
    });
  }
  // ---------- 3쪽: 지금, 사무소 ----------
  function office(t) {
    var a = t - T.office; paper(); shake(t, T.point, 4, 0.25);
    panel(two(0, -1), a + 0.1, 0, -1, function (b) {
      var u = E.cl((a - 0.9) / 1.1); u = u * u * (3 - 2 * u); plate("P_office", b, mix(0, 0.72, u), 0.9); var x = b.x + b.w * mix(1.5, 0.68, E.out(seg(a, 1.7, 2.3))), y = t > T.yes ? -beat((t - T.yes) * 2) * 4 : 0; put("dalA", x, b.b + 8 + y); note("k6", 8, 8, a - 0.3, 1.5); note("k7", 8, 8, a - 1.8);
      say("b7", b.x + b.w * 0.3, b.y + b.h * (E.land ? 0.62 : 0.6), b.x + b.w * 0.58, b.y + b.h * 0.56, t - T.yes);
    });
    panel(two(1, -1), t - T.point + 0.2, 0, 1, function (b) { var s = t - T.point, i = s < 0.12 ? 8 : 0; burst(b, "#f0dfb0", "#d9a93c", t, b.b - 90); put("point", b.x + b.w * 0.44 + i, b.b + 5); say("b6", b.x + b.w * 0.5, b.y + (E.land ? 38 : 40), b.x + b.w * 0.36, b.b - 134, s - 0.1); });
  }
  function tear(t) {
    var a = t - T.door, q = t - T.rip; paper(); shake(t, T.rip, 8, 0.4);
    panel(two(0), a + 0.1, -1, 0, function (b) {
      plate("P_office", b, 0.61, 0.9); var i, d = E.size("P_office"), cx = b.x + b.w * 0.5; g.globalAlpha = 0.45; rect(b.x - 9, b.y - 9, b.w + 18, b.h + 18, "#1a1230"); g.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(R(cx - 74), b.y, 148, b.h); g.clip(); plate("P_office", b, 0.61, 0.9); g.restore(); // 문만 밝게
      for (i = 0; i < 6; i++) { var s = (t * 1.1 + i * 0.29) % 1; E.star(cx - 56 + rnd(i * 3.1 + Math.floor(t * 1.1 + i * 0.29)) * 112, b.y + b.h * 0.18 + rnd(i * 5.7 + Math.floor(t * 1.1 + i * 0.29)) * b.h * 0.46, 9 * Math.sin(s * Math.PI), "#fff2a8"); } note("k8", 8, 8, a - 0.3);
    });
    panel(two(1), t - T.tear + 0.2, 1, 0, function (b) {
      var s = t - T.tear, i; burst(b, "#ffd85c", "#ffb02e", t, b.b - 90); for (i = 0; i < 9; i++) { var u = (t * 0.6 + i / 9) % 1; E.ring(b.x + rnd(i * 4.7) * b.w, b.y - 8 + u * (b.h + 10), 0, 5, "#a86a10"); E.ring(b.x + rnd(i * 4.7) * b.w, b.y - 8 + u * (b.h + 10), 0, 4 - 3 * Math.abs(Math.sin(t * 7 + i)), "#fff2a8"); } // 눈앞에 쏟아지는 동전
      put("tear", b.x + b.w * 0.44 + (q > 0 ? 0 : (rnd(Math.floor(t * 18)) - 0.5) * 3), b.b + 6 - (q > 0 && q < 0.15 ? 8 : 0)); if (q > 0) strips(b.x + b.w * 0.76, b.y, 7, t, 80); say("b8", b.x + b.w * 0.5, b.y + (E.land ? 34 : 34), b.x + b.w * 0.42, b.b - 128, s - 0.1, 2.5);
    });
    word("w_jjak", E.w * (E.land ? 0.72 : 0.6), E.h * (E.land ? 0.24 : 0.56), q, 9);
  }
  // ---------- 4쪽: 대참사 ----------
  function boom(t) {
    var a = t - T.boom, w = E.w, h = E.h, fl = R(h * (E.land ? 0.86 : 0.66)), cx = R(w * (E.land ? 0.34 : 0.5)), top = fl - 214, i; if (a < 0.07) { E.fill(a < 0.035 ? "#ffffff" : INK); return; } shake(t, T.boom, 14, 0.9);
    E.fill("#8d8068"); rect(-20, fl, w + 40, h, "#5d4a3c"); rect(-20, fl, w + 40, 4, "#3a2a24"); E.rays(cx, fl - 100, 120, Math.floor(t * 10), 40, "#5b5044", 0.05);
    rect(cx - 78, top - 10, 156, 226, "#5a3420"); rect(cx - 74, top - 6, 148, 222, "#8a5632"); rect(cx - 64, top + 4, 128, 212, "#0c0a18"); for (i = 0; i < 7; i++) put(CAST[7 + i] + "_a", cx - 46 + i * 15, fl - 30 - (i % 2) * 18 - beat(t + i * 0.1) * 6, 0.6 + (i % 2) * 0.06); // 문 안에 우글우글
    strips(w / 2, 0, 16, t, w * 1.1);
    for (i = 6; i >= 0; i--) { var p = (a - 0.12 - i * 0.4) / 1.25; if (p <= 0 || p >= 1) continue; var sd = i % 2 ? 1 : -1, z = 0.6 + p * 0.95; put(CAST[i] + "_a", cx + sd * p * p * w * (E.land ? 0.3 + i * 0.05 : 0.34) * (i ? 1 : 0.3), mix(fl - 6, h + 30, p * p) - Math.sin(p * Math.PI) * 60, z, sd > 0); } // 문에서 화면 앞으로 튀어나옴
    put(a < 0.5 ? "fall_1" : "fall", E.land ? w - 96 : w * 0.52 + (1 - E.out(seg(a, 0, 0.3))) * -30, E.land ? h - 6 : h * 0.93, 1); // 나자빠진 고달배
    var u = a / 0.42; if (u < 1) E.spr("door", cx - 71 * (1 + u * 1.2) + u * u * w, top - u * 220, 1 + u * 1.2); E.burst(9, cx, fl - 100, a - 0.05, 60, 420, 1.1, ["#f4ead0", "#8a5632", "#5a3420", "#ffe08a"], 160, 6); word("w_kwang", w * (E.land ? 0.7 : 0.5), h * (E.land ? 0.24 : 0.11), a - 0.07, 9);
  }
  function runners(b, t, y) { for (var i = 13; i >= 0; i--) { var S = b.w + 90 + 14 * 42, x = (t * 170 - i * 42 + 9999 * S) % S - 45; hop(CAST[i] + "_s", b.x + x, y - (i % 3) * 13, t * 1.5, i, 1); } } // 미미가 맨 앞
  function spill(t) {
    var a = t - T.spill; paper(); shake(t, T.spill, 5, 0.3);
    panel(two(0, -1), a + 0.1, -1, 0, function (b) { var u = E.cl((a - 1.7) / 0.5); u = u * u * (3 - 2 * u); plate("P_spill", b, mix(0.03, 1, u), 0.5); var d = E.size("P_spill"), ox = b.x - Math.max(0, d[2] - b.w) * mix(0.03, 1, u), i;
      for (i = 0; i < 14; i++) { /* 문밖 거리로 */ var p = (t * 0.42 + i / 14) % 1, z = mix(1, 0.5, p), n = CAST[(i * 5) % 14] + "_s"; hop(n, ox + mix(400, 112, p) , mix(b.b - 8 - (i % 3) * 14, b.b - 74, p), t * 1.4, i, z, true); }
      note("k9", 8, 8, a - 0.3, 1.9); say("b9", b.x + b.w * 0.3, b.y + 34, b.x + b.w * 0.62, b.y + b.h * 0.26, a - 2.3); });
    panel(two(1, -1), a - 0.3, 1, 0, function (b) { plate("P_street", b, 0.2, 0.7); strips(b.cx, b.y, 6, t, b.w); runners(b, a, b.b - 12); word("w_uda", b.x + b.w * 0.6, b.y + 26, a - 0.7, 9); });
  }
  // ---------- 5쪽: 족쇄 ----------
  function grab(t) {
    var a = t - T.grab, c = t - T.cash, s = t - T.sob, w = E.w, h = E.h, j = c < 0 ? (rnd(Math.floor(t * 22)) - 0.5) * 7 : 0, i; paper(); shake(t, T.grab, 7, 0.35);
    panel(E.land ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0.03], [1, 0], [1, 0.97], [0, 1]], a + 0.1, 0, 1, function (b) {
      burst(b, c > 0 ? "#cfe6a8" : "#f0c9a0", c > 0 ? "#7fb04a" : "#d8703c", t, b.b - 110); if (c > 0) for (i = 0; i < (E.land ? 14 : 12); i++) { var u = (t * 0.32 + rnd(i * 2.9)) % 1, x = rnd(i * 6.1) * w + Math.sin(t * 3 + i) * 10, y = b.y - 20 + u * (h * (E.land ? 1.1 : 0.62)); rect(x - 15, y - 8, 30, 16, INK); rect(x - 14, y - 7, 28, 14, i % 2 ? "#5fae62" : "#f0c23c"); E.ring(x, y, 0, 4, i % 2 ? "#d8f0c0" : "#fff2b8"); } // 현금이 내린다
      var L = E.land, sq = flat() && !L, x0 = w * (L ? 0.29 : sq ? 0.4 : 0.5), z = L || sq ? 1 : Math.min(1.2, w / 226), wx = w * (L ? 0.76 : 0.5); put("grab", x0 + j, b.b + 6, z);
      if (s > 0) [[165, 65], [187, 62]].forEach(function (e, k) { var ex = x0 - 113 * z + e[0] * z, ey = b.b + 6 - 186 * z + e[1] * z, r = 7 * E.back(seg(s, 0, 0.2)); E.ring(ex, ey, 0, r + 1, INK); E.ring(ex, ey, 0, r, "#ffd23c"); E.ring(ex, ey, 0, r * 0.45, "#a86a10"); E.star(ex + 3, ey - 3, 7 * Math.abs(Math.sin(t * 6 + k)), "#ffffff"); }); // 눈이 동전으로
      say("b10", L ? wx - 40 : w * 0.3, h * (L ? 0.1 : 0.08), L ? wx : w * 0.4, h * 0.2, a - 0.15); word("w_quit", wx, h * (L ? 0.27 : 0.18), a - 0.7, 9); say("b11", L ? wx - 20 : w * 0.4, h * (L ? 0.49 : sq ? 0.3 : 0.32), wx, h * (L ? 0.6 : 0.4), c); word("w_cash", wx, h * (L ? 0.7 : sq ? 0.41 : 0.44), c - 0.6, 9); say("b12", L ? w * 0.62 : w * (sq ? 0.84 : 0.76), h * (L ? 0.9 : sq ? 0.62 : 0.57), x0 + 60 * z, b.b - 140 * z, s);
    });
  }
  // ---------- 6쪽: 출동 ----------
  function gear(t) {
    var a = t - T.set, q = t - T.click, m = t - T.broom; paper(); shake(t, T.click, 6, 0.3); shake(t, T.broom, 4, 0.2);
    panel(two(0), a + 0.1, -1, 0, function (b) { var on = q > 0; burst(b, on ? "#101426" : "#2a2438", on ? "#2f7fa0" : "#3c3450", t, b.b - 100); if (on) { E.taeguk(b.cx, b.b - 104, Math.min(b.w, b.h) * 0.46 * E.back(seg(q, 0, 0.25)), t * 5, ["#dff4fa", "#1c2640"]); E.ring(b.cx, b.b - 104, q * 330, q * 330 + 5, "#7fe6f4"); } put("set", b.cx, b.b + 5 + (on ? -beat(t) * 3 : 3)); word("w_click", b.x + b.w * 0.72, b.y + 30, q, 9); });
    panel(two(1), m + 0.1, 1, 0, function (b) { burst(b, "#f0dfb0", "#8a7a5c", t, b.b - 90); put("broom", b.cx, b.b + 5 - beat(t) * 3); say("b13", b.x + b.w * 0.32, b.y + 34, b.x + b.w * 0.42, b.b - 122, m - 0.3); });
  }
  function street(t, low, back) { // 네온 거리를 화면 쪽으로 달려옴
    var w = E.w, h = E.h, b = { x: 0, y: 0, w: w, h: h, cx: w / 2, b: h }, hz = E.land ? h * 0.6 : h * 0.575, i, y = (E.land ? h - 6 : h * 0.78) + (low || 0); plate(E.land ? "P_street" : "P_streetV", b, E.land ? 0.47 : 0.48, 0.5);
    for (i = 0; i < 7; i++) { var u = (t * 1.5 + i / 7) % 1; u *= u; rect(w / 2 - 2 - u * 7, hz + u * (h - hz), 4 + u * 14, 3 + u * 26, "#b9c2cc"); } E.rays(w / 2, hz, Math.max(w, h) * 0.44, Math.floor(t * 14), 20, "#c8e4f4", 0.012);
    if (back) back(); else strips(w / 2, 0, 9, t, w);
    var lead = low && E.land; for (i = lead ? 6 : 5; i >= 0; i--) hop(CAST[lead ? i : 7 + i] + "_a", w * (0.5 + (lead ? [0.02, -0.4, 0.4, -0.29, 0.29, -0.2, 0.47] : [-0.42, 0.42, -0.2, 0.22, -0.34, 0.33])[i]), (E.land ? h * 0.8 : h * 0.68) - (i % 3) * 6 + (low || 0), t * 1.4, i, lead ? 0.8 : 0.62); // 뒤쪽 강시들
    var s = Math.floor(t * 6) % 2, j = Math.abs(Math.sin(t * 19)) * 6; put(s ? "chD_1" : "chD", w * 0.5 + Math.min(58, w * 0.24), y - 4 - (6 - j)); put(s ? "chI" : "chI_1", w * 0.5 - Math.min(48, w * 0.2), y - j);
    if (!low || !E.land) for (i = 6; i >= 0; i--) hop(CAST[i] + "_a", w * (E.land ? [0.07, 0.93, 0.17, 0.83, 0.27, 0.74, 0.99] : [0.5, 0.17, 0.83, 0.05, 0.66, 0.34, 0.97])[i], E.land ? h - 2 - (i > 1 ? 14 : 0) : h - (i > 2 ? 58 : 6) + (i ? 0 : 2), t * 1.6, i, 1);
  }
  function chase(t) { shake(t, T.chase, 6, 0.3); if (t - T.chase < 0.05) { E.fill("#ffffff"); return; } street(t); note("k10", 8, 8, t - T.chase - 0.4); }
  function title(t) {
    var a = t - T.title, w = E.w, h = E.h, n = E.land ? "titleL" : "titleS", d = E.size(n), cy = R(h * (E.land ? 0.27 : 0.24)), gl = seg(a, 0.8, 1.3); if (a < 0.05) { E.fill("#ffffff"); return; } shake(t, T.title, 9, 0.4); street(t, E.land ? 66 : 14, function () { g.globalAlpha = 0.86; E.poly([[-20, -20], [w + 20, -20], [w + 20, cy + d[3] * 0.62], [-20, cy + d[3] * 0.78]], "#090713"); g.globalAlpha = 1; E.line(-20, cy + d[3] * 0.78, w + 20, cy + d[3] * 0.62, 4, "#ffcf4a"); E.taeguk(w / 2, cy, d[3] * 0.72, a * 0.7 + 3 * (1 - Math.exp(-a * 4)), ["#2c3348", "#141626"]); });
    if (a < 0.12) g.drawImage(E.sil(n, "#fff0a0"), R(w / 2 - d[2] * 0.6), R(cy - d[3] * 0.6), R(d[2] * 1.2), R(d[3] * 1.2)); else E.spr(n, (w - d[2]) / 2, cy - d[3] / 2);
    E.burst(77, w / 2, cy, a, 60, 300, 0.9, ["#ffffff", "#ffe58a", "#ff9a3c", "#a02418"], 60, 4); if (gl > 0 && gl < 1) E.star(w / 2 + (gl - 0.5) * d[2], cy - d[3] * 0.24, 11 * Math.sin(gl * Math.PI), "#ffffff"); if (t > T.end - 0.5) E.fill("#000", seg(t, T.end - 0.5, T.end - 0.05));
  }

  var LIST = [["title", title], ["chase", chase], ["set", gear], ["grab", grab], ["spill", spill], ["boom", boom], ["door", tear], ["office", office], ["kick", kick], ["rage", rage], ["gut", past]];
  E.draw = function (t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.save(); TOP.length = 0;
    for (var i = 0; i < LIST.length; i++) if (t >= T[LIST[i][0]]) { LIST[i][1](t); break; }
    for (i = 0; i < TOP.length; i++) TOP[i](); g.restore(); g.globalAlpha = 1;
  };
})();
