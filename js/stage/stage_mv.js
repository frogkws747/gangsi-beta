/**
 * 도트 뮤직비디오 (stage_mv) — 곡 중간중간 그림 배경 대신 나오는 도트 장면. 모두 곡 시간으로만 계산(되감아도 같음)
 * - 곡 파일의 scenery.mv = { who, sheet, stage, windows: [{ from: 마디, to: 마디, shots: [[종류, 박 수, 옵션], ...] }] }
 * - 장면 종류
 *     peek   암전 속에서 스피커가 화면 끝에서 모양이 보일 만큼만 스윽 나왔다가 스윽 들어감 (side 0: 왼쪽 스피커가 오른쪽 끝에서 / 1: 오른쪽 스피커가 왼쪽 끝에서)
 *     spk    큰 붐박스 스피커 확대 (side: 0 왼쪽 / 1 오른쪽) — 박자마다 진동판이 쿵. 다음 장면도 spk 면 휙 옮겨 감
 *     wide   무대 위 붐박스 전체
 *     lights 암전 → 조명이 하나씩 켜져 한곳으로 모임 → 번쩍
 *     enter  빛이 터지며 팔짱 낀 채 한 박 버티고, 그대로 춤을 시작 (ent 컷)
 *     panel  사선 세 칸 클로즈업 (한 박에 하나씩)
 *     name   상반신 + 이름
 *     dance  춤 (moves: [[동작, 박 수, 바퀴 수], ...]) — 동작 이름 끝에 - 를 붙이면 좌우를 뒤집음. frz · hol = 멈추는 순간
 * - 자리를 옮기는 춤(에어트랙): 동작이름_p 표에 컷마다 무대 위 자리가 있음 → 카메라가 따라가고 손은 바닥에 붙어 있음. 동작이름_l = 손을 짚는 박(바닥 고리)
 * - 낮은 해상도 캔버스에 그린 뒤 큰 점으로 늘려 붙임. 자리표: js/data/mv_pangpang.js · mv_pangpang_air.js
 * stage_scenery.js 전에 불러온다.
 */
(function () {
  var L = window.GangsiLab, S = L.stage;
  function clamp(k) { return Math.max(0, Math.min(1, k)); }
  function out(k) { return 1 - Math.pow(1 - clamp(k), 3); }
  var Z = 1; // 도트 고운 정도: 아래 숫자들은 모두 '큰 점' 단위이고 실제 캔버스는 Z 배 촘촘함
  function R(v) { return Math.round(v * Z) / Z; }
  function rnd(i) { var v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

  S.makeMV = function (mv, song) {
    var D = window.GangsiMV && window.GangsiMV[mv.who];
    if (!D) return null;
    var beat = 60 / song.bpm, bar = beat * song.beatsPerBar, K = D._;
    function load(src) { // 미리 풀어서 들고 있음 (첫 장면에서 멈칫하지 않게)
      var o = { ok: false, im: null, width: 1, height: 1 }, im = new Image();
      function set(b) { o.im = b; o.width = b.width; o.height = b.height; tc.drawImage(b, 0, 0, 1, 1, 0, 0, 1, 1); o.ok = true; }
      im.onload = function () { if (window.createImageBitmap) createImageBitmap(im).then(set, function () { set(im); }); else set(im); };
      im.src = src; return o;
    }
    var wins = mv.windows.map(function (w) {
      var b = 0;
      return { t0: song.firstBeatSec + w.from * bar, t1: song.firstBeatSec + w.to * bar, shots: w.shots.map(function (s) { var o = { kind: s[0], b0: b, n: s[1], o: s[2] || {} }; b += s[1]; if (o.o.moves) plan(o); return o; }) };
    });
    // 춤 순서표
    function plan(s) {
      var b = 0;
      s.list = s.o.moves.map(function (m) {
        var id = m[0].replace("-", ""), r = { id: id, flip: id !== m[0], b0: b, n: m[1], turns: m[2] || 1 };
        b += m[1]; return r;
      });
    }
    var cv = document.createElement("canvas"), c = cv.getContext("2d"), tv = document.createElement("canvas"), tc = tv.getContext("2d");
    var W = 0, H = 0, FY = 0, HZ = 0, s = 1, GW, GH;
    Z = K.z || 1; GW = K.stage[0]; GH = K.stage[1]; tv.width = tv.height = Math.round(340 * Z); tc.setTransform(Z, 0, 0, Z, 0, 0);
    var A = load(mv.sheet), G = load(mv.stage), A2 = mv.sheet2 ? load(mv.sheet2) : A; // sheet2 = 자리표 일곱째 칸이 1 인 그림
    function ready() { return A.ok && G.ok && A2.ok; }
    function px(x, y, w, h) { c.fillRect(R(x), R(y), Math.max(1 / Z, R(w)), Math.max(1 / Z, R(h))); }

    function size(ctx, w, h) { // 점 하나의 크기 = 되도록 기기 픽셀 정수배. 몸이 잘리거나 무대가 모자라면 딱 맞는 크기로
      var d = ctx.getTransform().a || 1, u = d / Z, fit = Math.max(w * u / 520, Math.min(Math.min(w, h) * u / 236, h * u / 242));
      s = Math.max(1, Math.round(fit));
      if (w * u / s > 520 || h * u / s < 240 || h * u / s > 345) s = fit;
      s /= u; // s = 큰 점 하나의 화면 크기
      var nw = Math.ceil(w / s * Z), nh = Math.ceil(h / s * Z);
      if (nw !== cv.width || nh !== cv.height) { cv.width = nw; cv.height = nh; W = nw / Z; H = nh / Z; }
      c.setTransform(Z, 0, 0, Z, 0, 0);
      FY = R(Math.max(H * 0.9, Math.min(H - 12, 234))); HZ = FY - 30;
    }
    function spr(k, i, x, y, g, flip) {
      var f = D[k][i || 0]; g = g || c;
      if (flip) { g.save(); g.translate(R(x), 0); g.scale(-1, 1); x = 0; }
      g.drawImage((f[6] ? A2 : A).im, f[0], f[1], f[2], f[3], R(x - f[4] / Z), R(y - f[5] / Z), f[2] / Z, f[3] / Z);
      if (flip) g.restore();
    }
    function thump(b, off) { var d = (b - (off || 0)) % 1, n = Math.floor(b); if (d < 0) d += 1; return Math.exp(-d * 5.5) * (n % 2 ? 0.72 : 1); }
    function dark(a, col) { c.fillStyle = "rgba(" + (col || "8,4,20") + "," + a.toFixed(3) + ")"; px(0, 0, W, H); }
    function poly(p, f) { c.fillStyle = f; c.beginPath(); p.forEach(function (v, i) { c[i ? "lineTo" : "moveTo"](R(v[0]), R(v[1])); }); c.closePath(); c.fill(); }

    // ── 무대 ──
    var EG = 20; // 무대 그림 가장자리에서 벽만 있는 폭
    function backdrop(b, cam) { // cam = 카메라가 옆으로 간 만큼
      var q = Math.max(1, W / GW), e = Math.round(thump(b) * 3), x0 = R((W - GW * q) / 2 - (cam || 0)), n, i; // 칸이 무대보다 넓으면 무대를 키움
      c.fillStyle = "#1a1030"; px(0, 0, W, H);
      c.save(); c.translate(x0, R(HZ - K.stage[2] * q)); c.scale(q, q);
      c.drawImage(G.im, 0, 0, GW, GH);
      if (cam) for (n = 0; n < 12; n++) for (i = 0; i < 2; i++) { // 무대 그림 밖: 가장자리 벽을 번갈아 뒤집어 이어 붙임
        var ex = i ? GW + n * EG : -(n + 1) * EG; if (x0 + ex * q > W || x0 + (ex + EG) * q < 0) continue;
        c.save(); c.translate(ex + (n % 2 ? 0 : EG), 0); c.scale(n % 2 ? 1 : -1, 1); c.drawImage(G.im, i ? G.width - EG * Z : 0, 0, EG * Z, G.height, 0, 0, EG, GH); c.restore();
      }
      if (e) K.spk.forEach(function (p) { spr("conS", e, K.boxS[0] + p[0] * K.ks, K.boxS[1] + p[1] * K.ks); });
      // 소리 세기 불빛 (가운데 까만 줄)
      for (i = 0; i < 9; i++) { var on = i < 2 + thump(b) * 7 * (0.6 + 0.4 * rnd(Math.floor(b * 4) + i)); c.fillStyle = on ? (i > 6 ? "#ff5a4a" : i > 4 ? "#ffd25a" : "#5fd6cc") : "#2a2438"; px(K.boxS[0] + 248 * K.ks + i * 4.7, K.boxS[1] + 132 * K.ks, 3, 3); }
      c.restore();
    }
    // 조명 한 줄기: 위의 등에서 바닥 한 점으로. 세 겹으로 계단지게
    function beam(x0, x1, col, a, rw) {
      c.globalCompositeOperation = "lighter";
      [1, 0.68, 0.36].forEach(function (k) {
        poly([[x0 - 3 * k, -4], [x0 + 3 * k, -4], [x1 + rw * k, FY], [x1 - rw * k, FY]], "rgba(" + col + "," + (a * 0.13).toFixed(3) + ")");
        c.fillStyle = "rgba(" + col + "," + (a * 0.15).toFixed(3) + ")"; c.beginPath(); c.ellipse(R(x1), FY, rw * k, rw * k * 0.2, 0, 0, 6.3); c.fill();
      });
      c.fillStyle = "rgba(255,255,255," + a.toFixed(3) + ")"; px(R(x0) - 4, 0, 8, 3);
      c.globalCompositeOperation = "source-over";
    }
    function dust(b, n, up) { // 빛 속에 떠다니는 먼지
      for (var i = 0; i < n; i++) { var y = ((rnd(i) * H + (up ? -b : b) * (4 + rnd(i + 9) * 9)) % H + H) % H, x = W / 2 + (rnd(i + 40) - 0.5) * W * 0.8 + Math.sin(b * 0.7 + i) * 4; c.fillStyle = "rgba(255,236,190," + (0.2 + 0.5 * rnd(i + Math.floor(b * 2))).toFixed(2) + ")"; px(R(x), R(y), 1 + (i % 4 === 0), 1 + (i % 4 === 0)); }
    }
    // 바닥에서 퍼지는 고리 · 먼지 (착지 · 쿵)
    function ring(d, len, col, r0, r1) { var u = d / len; if (u < 0 || u >= 1) return; var r = r0 + (r1 - r0) * out(u); dots(r, col, 0, 6.283, 1 - u); }
    function dots(r, col, a0, a1, k) { c.fillStyle = col; var n = Math.max(8, R(r * (a1 - a0) * 0.8)), z = k > 0.5 ? 2 : 1; for (var i = 0; i < n; i++) { if (rnd(i + R(r)) > k + 0.25) continue; var a = a0 + (a1 - a0) * i / n; px(R(W / 2 + Math.cos(a) * r), R(FY + Math.sin(a) * r * 0.2), z + 1, z); } }

    // ── 큰 스피커 ──
    function speaker(sh, b, next) {
      var side = sh.o.side || 0, slide = 0, left = sh.n - b;
      if (next && next.kind === "spk" && left < 0.3) slide = Math.pow(1 - left / 0.3, 2);
      var cur = K.spk[side][0] * K.k, to = next && slide ? K.spk[next.o.side || 0][0] * K.k : cur;
      var e = thump(b), cx = cur + (to - cur) * slide, cy = K.spk[0][1] * K.k;
      var x = R(W / 2 - cx - b * 1.5 * (side ? -1 : 1)), y = R(H * 0.56 - cy + e * 3);
      c.fillStyle = "#140c22"; px(0, 0, W, H);
      c.fillStyle = "#24163c"; px(0, R(H * 0.56 - cy) + D.box[0][3] / Z - 6, W, H);
      spr("box", 0, x, y);
      K.spk.forEach(function (p) { spr("cone", Math.round(e * 3), x + p[0] * K.k, y + p[1] * K.k); });
      // 스피커에서 밀려 나오는 소리 고리
      var d = b % 1, ax = x + K.spk[side][0] * K.k, ay = y + K.spk[side][1] * K.k;
      if (!slide) for (var q = 0; q < 2; q++) { var u = d * 1.5 - q * 0.16; if (u > 0 && u < 1) { var r = 104 + out(u) * 70, n = 90; c.fillStyle = q ? "#5fd6cc" : "#ffd98a"; for (var i = 0; i < n; i++) if (rnd(i + q * 50) > u) { var a = i / n * 6.283; px(R(ax + Math.cos(a) * r), R(ay + Math.sin(a) * r), u < 0.4 ? 3 : 2, u < 0.4 ? 3 : 2); } } }
      // 둘레를 어둡게: 스피커에만 빛이 떨어짐 (격자 무늬 세 겹)
      [1.32, 1.12, 0.96].forEach(function (k) { c.fillStyle = "rgba(8,4,20,0.4)"; c.beginPath(); c.rect(0, 0, W, H); c.moveTo(R(ax) + 128 * k, R(ay - 4)); c.arc(R(ax), R(ay - 4), 128 * k, 0, 6.3, true); c.fill("evenodd"); });
      if (slide) for (var j = 0; j < 26; j++) { c.fillStyle = "rgba(255,255,255," + (0.15 + 0.35 * rnd(j)).toFixed(2) + ")"; px(R(rnd(j + 7 + Math.floor(b * 24)) * W * 1.3 - W * 0.2), R(rnd(j + 3) * H), 30 + R(rnd(j) * 60), 1 + (j % 3 === 0)); }
      else if (d < 0.6) { var up = Math.floor(b) % 2, jx = d < 0.12 ? (rnd(Math.floor(b * 30)) - 0.5) * 8 : 0, pop = d < 0.08 ? 6 : 0; spr("w_boom", up ? 0 : 1, (side ^ up ? W * 0.24 : W * 0.76) + jx, H * (up ? 0.78 : 0.27) - pop); }
    }
    function ease(k) { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); } // 스윽 (천천히 시작해 천천히 멈춤)
    function peek(sh, b) {
      var side = sh.o.side || 0, k = ease(b / 2) * (1 - ease((b - sh.n + 1.7) / 1.6)), e = thump(b), dir = side ? -1 : 1;
      c.fillStyle = "#04020a"; px(0, 0, W, H);
      if (k < 0.004) return;
      var ax = W / 2 + dir * (W / 2 - 52 * k + (1 - k) * 150 - Math.sin(b * 0.5) * 2 * k), ay = H * 0.54 + e * 2; // 다 나오면 가운데 태극이 온전히 보이고 바깥쪽만 화면 밖
      var x = ax - K.spk[side][0] * K.k, y = ay - K.spk[side][1] * K.k;
      spr("box", 0, x, y); spr("cone", Math.round(e * 3), ax, ay);
      // 스피커 둘레만 빛나고 바깥은 어둠에 잠김
      [1.5, 1.25, 1.06].forEach(function (q) { c.fillStyle = "rgba(4,2,10,0.34)"; c.beginPath(); c.rect(0, 0, W, H); c.moveTo(R(ax) + 116 * q, R(ay)); c.arc(R(ax), R(ay), 116 * q, 0, 6.3, true); c.fill("evenodd"); });
      dark(0.55 * (1 - k), "4,2,10");
      for (var q = 0; q < 2; q++) { var u = (b % 1) * 1.3 - q * 0.16; if (u <= 0 || u >= 1) continue; c.fillStyle = q ? "#5fd6cc" : "#ffd98a"; c.globalAlpha = k; for (var i = 0; i < 110; i++) if (rnd(i + q * 50) > u) { var a = i / 110 * 6.283, r = 112 + out(u) * 90, z = u < 0.4 ? 3 : 2; px(R(ax + Math.cos(a) * r), R(ay + Math.sin(a) * r), z, z); } }
      c.globalAlpha = 1;
    }
    function wide(sh, b) {
      backdrop(b); dark(0.32); beam(W * 0.5, W * 0.5, "255,214,140", 0.55, W * 0.62);
      var d = b % 1; ring(d, 0.8, "#ffd98a", 30, W * 0.62);
      dust(b, 26);
      if (d < 0.5) K.spk.forEach(function (p, i) { if ((Math.floor(b) + i) % 2 === 0) spr("w_boom", 0, W / 2 + (i ? 1 : -1) * W * 0.3, HZ - 118 - (d < 0.1 ? 5 : 0)); });
    }
    var BC = ["255,196,96", "95,214,204", "255,110,150", "255,240,210", "140,120,255"];
    function lights(sh, b) {
      var last = sh.n, m = clamp((b - (last - 2.2)) / 1.9); m = m * m * (3 - 2 * m);
      backdrop(b); dark(1 - 0.05 * clamp(b - 1) - 0.1 * m, "4,2,12");
      for (var i = 0; i < 5; i++) {
        var on = b - 1 - i * (sh.n - 5) / 5; if (on < 0) continue;
        var x0 = W * (0.1 + 0.2 * i), roam = W / 2 + Math.sin(b * (0.9 + i * 0.13) + i * 2.1) * W * 0.52, fl = on < 0.14 && Math.floor(on * 30) % 2 ? 0.2 : 1; // 켜질 때 깜빡
        beam(x0, roam + (W / 2 - roam) * m, BC[i], (0.75 + 0.4 * m) * fl, 20 + 34 * m);
      }
      if (b > last - 1.1) { // 빛 속에 드러나는 검은 그림자
        tint("ent", 0, "#0c0616", clamp((b - last + 1.1) * 2.5), 0, 0);
      }
      dust(b, 30 * m);
      if (b > last - 0.16) dark(clamp((b - last + 0.16) / 0.16), "255,246,224");
    }
    // 한 가지 색으로 물들인 몸 (그림자 · 잔상)
    function tint(k, i, col, a, dx, dy, flip) {
      tc.globalCompositeOperation = "source-over"; tc.clearRect(0, 0, 340, 340); spr(k, i, 170, 300, tc, flip);
      tc.globalCompositeOperation = "source-atop"; tc.fillStyle = col; tc.fillRect(0, 0, 340, 340);
      c.globalAlpha = a; c.drawImage(tv, R(W / 2 - 170 + (dx || 0)), R(FY - 300 + (dy || 0)), 340, 340); c.globalAlpha = 1;
    }
    function scene(b, abs, seed, cam, ox) { // 춤추는 동안의 무대: 가운데 조명(춤추는 자리 ox 를 따라감) + 박자마다 색이 바뀌는 옆 조명
      backdrop(abs, cam); dark(0.34);
      var n = Math.floor(abs), k = 0.35 + 0.65 * thump(abs);
      beam(W * 0.08, W * (0.2 + 0.12 * Math.sin(abs * 0.8 + seed)), BC[(n + seed) % 5], 0.6 * k, 26); beam(W * 0.92, W * (0.8 + 0.12 * Math.sin(abs * 0.8 + 2 + seed)), BC[(n + seed + 2) % 5], 0.6 * k, 26);
      beam(W * 0.5, W * 0.5 + (ox || 0), "255,240,205", 0.8, W * 0.4);
    }
    function shadow(w) { c.fillStyle = "rgba(10,4,22,0.55)"; c.beginPath(); c.ellipse(R(W / 2), FY, w, w * 0.17, 0, 0, 6.3); c.fill(); }
    function enter(sh, b) {
      var i = b < 1 ? 0 : Math.min(D.ent.length - 1, Math.floor((b - 1) * CUT + 0.001));
      scene(b, b, 0); shadow(44);
      ring(b, 1.2, "#fff0c0", 20, W * 0.6); ring(b - 1, 0.9, "#ffd98a", 20, W * 0.6);
      spr("ent", i, W / 2, FY); dust(b, 26);
      if (b < 0.5) dark(0.95 * (1 - b / 0.5), "255,246,224");
    }
    var PN = [["shoe", 0.55, "#1f7480", "#2fa3a4"], ["chest", 0.44, "#8a3a14", "#e06a22"], ["eye", 0.52, "#4a2a7c", "#8558bc"]];
    function rays(cx, cy, c0, c1, b, n) { c.fillStyle = c0; px(0, 0, W, H); for (var i = 0; i < n; i++) { var a = i / n * 6.283 + b * 0.12, d = 3.1416 / n * 0.95; poly([[cx, cy], [cx + Math.cos(a - d) * 420, cy + Math.sin(a - d) * 420], [cx + Math.cos(a + d) * 420, cy + Math.sin(a + d) * 420]], c1); } }
    function panel(sh, b) { // 아래에서 위로: 신발 → 태극 → 눈빛
      scene(b, b, 0); dark(0.6);
      var st = H / 3, tilt = R(H * 0.05), i;
      for (i = 0; i < 3; i++) {
        var e = b - i * (sh.n - 0.6) / 3; if (e < 0) continue;
        var p = PN[i], y1 = H - i * st, y0 = y1 - st, k = out(e / 0.28), dx = R((1 - k) * W * (i % 2 ? 1 : -1)), f = D[p[0]][0], sway = R((i % 2 ? 1 : -1) * (6 - e * 5));
        var P = [[0, y0 + (i === 2 ? -20 : tilt)], [W, y0 - (i === 2 ? 20 : tilt)], [W, y1 - (i === 0 ? -20 : tilt)], [0, y1 + (i === 0 ? 20 : tilt)]];
        c.save(); c.translate(dx, 0); c.beginPath(); P.forEach(function (v, q) { c[q ? "lineTo" : "moveTo"](v[0], v[1]); }); c.clip();
        rays(W * 0.5, (y0 + y1) / 2, p[2], p[3], b, 14);
        c.drawImage(A.im, f[0], f[1], f[2], f[3], R((W - f[2] / Z) / 2 + sway), R((y0 + y1) / 2 - f[3] / Z * p[1]), f[2] / Z, f[3] / Z);
        if (e < 0.3) { c.fillStyle = "rgba(255,255,255," + (0.85 * (1 - e / 0.3)).toFixed(3) + ")"; px(0, y0 - 30, W, st + 60); }
        c.restore();
        c.fillStyle = "#fffaf0"; if (i) for (var x = 0; x < W; x += 2) px(x + dx, R(y1 + tilt - x / W * tilt * 2) - 1, 2, 4);
      }
      var g = b - (sh.n - 1); // 눈빛 번쩍: 십자 반짝
      if (g > 0 && g < 0.6) { var ex = R(W * 0.64), ey = R(st * 0.5 + 6), l = R(34 * Math.sin(g / 0.6 * 3.14)); c.fillStyle = "#fff"; px(ex - l, ey - 1, l * 2, 3); px(ex - 1, ey - l, 3, l * 2); px(ex - 4, ey - 4, 9, 9); }
    }
    function name(sh, b) {
      var k = out(b / 0.4), hit = b - 0.5, sk = hit > 0 && hit < 0.35 ? (rnd(Math.floor(b * 40)) - 0.5) * 9 * (1 - hit / 0.35) : 0;
      rays(W * 0.5, H * 0.42, "#c2481c", "#f28a2c", b * 2, 16);
      for (var i = 0; i < 40; i++) { c.fillStyle = i % 2 ? "#5fd6cc" : "#ffe08a"; px(R(rnd(i) * W), R(((rnd(i + 5) * H - b * 26 * (1 + rnd(i + 8))) % H + H) % H), 3, 3); }
      var f = D.bust[0], by = R(H * 0.08 + (1 - k) * H);
      shade(); c.drawImage(A.im, f[0], f[1], f[2], f[3], R((W - f[2] / Z) / 2 + sk), by, f[2] / Z, f[3] / Z);
      if (hit > 0) { spr("w_name", 0, W * 0.5 + sk, H * 0.8 - Math.max(0, 1 - hit / 0.1) * 40); if (hit > 0.5) spr("w_sub", 0, W * 0.5, H * 0.94); }
      if (b < 0.2) dark(0.9 * (1 - b / 0.2), "255,255,255"); if (hit > 0 && hit < 0.12) dark(0.7, "255,246,224");
    }
    function shade() { for (var i = 0; i < 6; i++) { c.fillStyle = "rgba(90,24,16,0.14)"; px(0, R(H * (0.62 + i * 0.065)), W, H); } }

    // ── 춤 ──
    var CUT = 12; // 한 박에 넘기는 컷 수
    var KICK = { c: 1, d: 1, e: 1, j: 1, k: 1 }, HOLD = { frz: 1, hol: 1, af: 1 }; // 크게 차고 뛰는 동작(잔상) · 멈추는 순간
    function frame(m, b) { // 이 순간의 [그림 이름, 번호]
      if (HOLD[m.id]) return [Math.floor(b * 2) % 2 ? m.id + "2" : m.id, 0];
      var n = D[m.id].length; return [m.id, Math.floor(b / m.n * m.turns * n + 0.001) % n];
    }
    // 자리를 옮기는 춤: 이 순간의 [화면 옆 자리, 앞뒤 자리, 카메라]. 칸이 넓으면 몸이 직접 가고, 좁으면 카메라가 따라감
    function spot(m, i) {
      var P = D[m.id + "_p"]; if (!P) return [0, 0, 0];
      var p = P[Math.min(i, P.length - 1)], g = m.flip ? -1 : 1, cam = p[2] * (1 - clamp((W - 236) / 2 / 150));
      return [(p[0] - cam) * g, p[1], cam * g];
    }
    function dance(sh, b, abs) {
      var m = sh.list[0], i; for (i = 0; i < sh.list.length; i++) if (b >= sh.list[i].b0) m = sh.list[i];
      var q = b - m.b0, f = frame(m, q), e = q, hold = HOLD[m.id], still = sh.o.stop && hold && e > 0, o = spot(m, f[1]);
      if (still) { backdrop(0, o[2]); dark(0.72, "6,3,16"); beam(W / 2, W / 2 + o[0], "255,240,205", 1, W * 0.36); } else scene(b, abs, Math.round(sh.b0) % 5, o[2], o[0]);
      if (hold && e > 0 && e < 0.9) burst(e);
      c.save(); c.translate(R(o[0]), R(o[1]));
      shadow(46);
      (D[m.id + "_l"] || []).forEach(function (l) { ring(q - l, 0.7, "#ffd98a", 16, 104); });
      if (KICK[m.id]) for (var g = 2; g > 0; g--) if (q - g * 0.1 > 0) { var p = frame(m, q - g * 0.1); if (p[1] !== f[1]) tint(p[0], p[1], g > 1 ? "#2fa3a4" : "#ff9a3c", g > 1 ? 0.16 : 0.26, 0, 0, m.flip); } // 잔상
      spr(f[0], f[1], W / 2, FY, c, m.flip);
      c.restore();
      ring(e, 0.8, hold ? "#ffffff" : "#ffd98a", 24, W * (hold ? 0.7 : 0.5));
      if (hold && e > 0.12) ring(e - 0.12, 1, "#5fd6cc", 24, W * 0.7);
      dust(abs, still ? 40 : 18, still);
      // 기술 이름표
      var lab = D["w_" + m.id]; if (lab) { var same = m.b0 > 0 && !hold && !HOLD[(sh.list[sh.list.indexOf(m) - 1] || m).id], k = same || q >= 0.25 ? 1 : out(q / 0.25), y = H - lab[0][3] / Z - 6; spr("w_" + m.id, 0, R(-120 + k * 126), y); }
      if (hold && e >= 0 && e < 0.14) { c.globalCompositeOperation = "difference"; c.fillStyle = "#fff"; px(0, 0, W, H); c.globalCompositeOperation = "source-over"; }
    }
    function burst(e) { var a = 1 - e / 0.9; for (var i = 0; i < 30; i++) { var an = (i + rnd(i)) / 30 * 6.283, r0 = 90 + e * 60 + rnd(i + 3) * 30; poly([[W / 2 + Math.cos(an) * r0, FY - 90 + Math.sin(an) * r0], [W / 2 + Math.cos(an - 0.03) * 330, FY - 90 + Math.sin(an - 0.03) * 330], [W / 2 + Math.cos(an + 0.03) * 330, FY - 90 + Math.sin(an + 0.03) * 330]], "rgba(255,240,200," + (0.75 * a).toFixed(3) + ")"); } }

    var DRAW = { peek: peek, spk: speaker, wide: wide, lights: lights, enter: enter, panel: panel, name: name, dance: dance };
    function find(t) { for (var i = 0; i < wins.length; i++) if (t >= wins[i].t0 && t < wins[i].t1) return wins[i]; return null; }
    var EDGE = 0.22; // 그림 ↔ 도트: 큰 네모들이 차례로 덮음 (초)
    return {
      on: function (t) { return !!(ready() && find(t)); },
      full: function (t) { var w = ready() && find(t); return !!w && (w.t0 < song.firstBeatSec + 0.01 || t - w.t0 > EDGE) && w.t1 - t > EDGE; },
      early: function (t) { return ready() && wins[0].t0 <= song.firstBeatSec + 0.01 && t < wins[0].t0; }, // 첫 박 전 = 암전
      draw: function (ctx, t, x0, w, h, bleed) {
        var win = find(t); if (!win) return;
        size(ctx, w, h);
        var b = (t - win.t0) / beat, sh = win.shots[0], i, k = 0;
        for (i = 0; i < win.shots.length; i++) if (b >= win.shots[i].b0) { sh = win.shots[i]; k = i; }
        c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
        DRAW[sh.kind](sh, b - sh.b0, sh.kind === "dance" ? b : win.shots[k + 1]);
        // 프리즈 순간 확 다가옴
        var z = 1; if (sh.list) sh.list.forEach(function (m) { var e = b - sh.b0 - m.b0; if (HOLD[m.id] && e > 0) z = 1 + 0.5 * Math.exp(-e * 5); });
        var sw = W / z, shh = H / z, sm = ctx.imageSmoothingEnabled;
        ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
        var B = bleed || 0, src = [(W - sw) / 2, Math.min(H - shh, (H - shh) * 0.45), sw, shh].map(function (q) { return q * Z; }), ed = 1;
        if (win.t0 > song.firstBeatSec + 0.01) ed = Math.min(ed, (t - win.t0) / EDGE);
        ed = Math.min(ed, (win.t1 - t) / EDGE);
        if (ed < 1) { // 네모 칸으로 나타나고 사라짐
          ctx.save(); ctx.beginPath(); var n = 9, q = w / n, rows = Math.ceil(h / q);
          for (var yy = 0; yy < rows; yy++) for (var xx = 0; xx < n; xx++) if (rnd(yy * 13 + xx) * 0.55 + (xx + yy) / (n + rows) * 0.45 < ed) ctx.rect(x0 + xx * q, yy * q, q + 0.7, q + 0.7);
          ctx.clip();
        }
        ctx.drawImage(cv, src[0], src[1], src[2], src[3], x0 - B, -B, W * s + B * 2, H * s + B * 2);
        if (ed < 1) ctx.restore();
        ctx.imageSmoothingEnabled = sm;
      },
      side: function (ctx, x0, w, h) { // 가로 화면 부적판 쪽: 무대 벽을 어둡게
        var k = Math.max(w / G.width, h / G.height); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false; ctx.drawImage(G.im, x0 + (w - G.width * k) / 2, h - G.height * k, G.width * k, G.height * k); ctx.imageSmoothingEnabled = true;
      }
    };
  };
})();
