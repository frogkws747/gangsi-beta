/**
 * 완주 컷신 장면 (ending_scenes) — 시간표 하나로 그림과 효과음이 같이 움직임. E.draw(t) = t 초의 모습을 그림
 * 눈 감기 → 땀 한 방울 → 흑백 태극 눈 → 공간이 깨짐 → 마법진 → 부적 고리 → 척! → 빛 칼 뽑기 → 칼질로 한 획씩 새기기 → 마지막 획 → 탁. → 부적 완성
 * - 부적은 썰리지 않음: 칼이 지나간 자리에 글씨가 새겨짐
 */
(function () {
  var E = window.GangsiEnding, g = E.g, TAU = Math.PI * 2, R = Math.round, seg = E.seg, mix = E.mix, rnd = E.rnd;
  var GOLD = ["#ffffff", "#fff0a0", "#ffc23c", "#d8741c"], COLD = ["#ffffff", "#a8f6ff", "#3fc4dc", "#14566c"], HOT = ["#ffffff", "#ffe58a", "#ff7a30", "#b01f24"];
  // 장면이 바뀌는 때 (초)
  var T = E.T = { shut: 1.42, drip: 2.15, eyes: 2.78, glare: 3.98, crack: 4.55, void_: 5.15, ring: 7.15, grab: 8.75, toss: 9.45, draw: 10.15, cuts: 11.25, still: 13.75, last: 14.75, tak: 15.45, gold: 15.75, done: 16.05, grin: 16.6, end: 18.0 };
  // 칼질: [시작부터 몇 초, 자세, 뒤집기 없음, 소리 글자]
  var STEP = [0.40, 0.34, 0.29, 0.25, 0.22, 0.19, 0.16, 0.15, 0.13, 0.12, 0.11], POSE = ["up", "cut", "cross", "left", "spread", "ang", "low", "two", "back", "up", "cut"], WORD = [0, 1, -1, 2, -1, 3, -1, 4, -1, 2, -1];
  var CUT = E.CUT = [], c0 = T.cuts; STEP.forEach(function (d, i) { CUT.push({ t: c0, d: d, pose: POSE[i], word: WORD[i] }); c0 += d; });
  E.STROKES = CUT.length + 1; // 마지막 한 획까지

  // ---------- 자리 ----------
  function lay() { // 부적과 이단이 설 자리
    var t = E.tal(), w = E.w, h = E.h; if (E.land) return { tx: R(w * 0.25 - t.w / 2), ty: R((h - t.h) / 2), hx: R(w * 0.7), by: h + 2, cx: R(w / 2), cy: R(h * 0.47), r: Math.min(w, h) * 0.45 };
    var tall = h > w * 1.5; return { tx: R(tall ? w * 0.42 - t.w / 2 : 10), ty: R(tall ? h * 0.075 : 12), hx: R(w * (tall ? 0.64 : 0.7)), by: h - (tall ? R(h * 0.04) : -2), cx: R(w / 2), cy: R(h * (tall ? 0.33 : 0.42)), r: Math.min(w * 0.47, h * 0.4) };
  }
  function shake(t, at, amp, dur) { var u = (t - at) / dur; if (u < 0 || u >= 1) return; var a = amp * (1 - u), k = Math.floor(t * 40); g.translate(R((rnd(k) - 0.5) * 2 * a), R((rnd(k + 9) - 0.5) * 2 * a)); }
  // 위아래 검은 띠 (비스듬히). a = 높이
  function bars(a, tilt, bot) { var w = E.w, h = E.h; tilt = tilt || 0; if (a <= 0) return; bot = bot || a; E.poly([[-20, -20], [w + 20, -20], [w + 20, a + tilt], [-20, a - tilt]], "#05040a"); E.poly([[-20, h - bot + tilt], [w + 20, h - bot - tilt], [w + 20, h + 20], [-20, h + 20]], "#05040a"); }
  // 쾅 찍히는 글자: 처음 두 칸은 크게 하얗게 → 제자리에서 살짝 떨림
  function word(n, x, y, t, dur, o) {
    if (t < 0 || t > dur) return; var d = E.size(n); o = o || {}; x = Math.max(3, Math.min(E.w - d[2] - 3, x)); y = Math.max(3, Math.min(E.h - d[3] - 3, y));
    if (t < 0.05 && !o.soft) { var k = E.sil(n, "#ffffff"), z = 1.5; g.drawImage(k, R(x - d[2] * (z - 1) / 2), R(y - d[3] * (z - 1) / 2), R(d[2] * z), R(d[3] * z)); return; }
    var j = o.soft ? 0 : t < 0.35 ? 2 : 0, q = Math.floor(t * 30); if (t > dur - 0.12) g.globalAlpha = 0.5; E.spr(n, x + (j ? R((rnd(q) - 0.5) * 2 * j) : 0), y + (j ? R((rnd(q + 5) - 0.5) * 2 * j) : 0)); g.globalAlpha = 1;
  }
  function dust(t, n, c, sp) { for (var i = 0; i < n; i++) { var y = E.h - ((rnd(i * 3.1) * E.h + t * sp * (0.4 + rnd(i))) % E.h); g.fillStyle = c[i % c.length]; g.fillRect(R(rnd(i * 7.3) * E.w + Math.sin(t * 1.3 + i) * 5), R(y), i % 7 ? 1 : 2, i % 7 ? 1 : 2); } }
  function sky(t, dark) { // 밤하늘 + 붉은 꽃잎
    var h = E.h, w = E.w, i, C = ["#0b1020", "#0e1628", "#121d32", "#17263d", "#1c2f47"]; for (i = 0; i < 5; i++) { g.fillStyle = C[i]; g.fillRect(-20, R(h * i / 5) - (i ? 0 : 20), w + 40, R(h / 5) + 21); }
    for (i = 0; i < 26; i++) { var v = 14 + rnd(i) * 26, x = ((rnd(i * 5.7) * w + t * v * 1.4) % (w + 20)) - 10, y = ((rnd(i * 2.9) * h + t * v) % (h + 20)) - 10, f = Math.floor(t * 5 + i) % 3; g.fillStyle = i % 4 ? "#e2382e" : "#ffb45a"; g.fillRect(R(x), R(y), f === 1 ? 2 : 4, f === 1 ? 4 : 2); }
    if (dark) E.fill("#04040a", dark);
  }

  // ---------- 1. 눈을 감는다 · 이마의 땀 ----------
  function face(t) {
    var n = t < 1.3 ? "f_open" : t < T.shut ? "f_half" : "f_shut", d = E.size(n), w = E.w, h = E.h, dk = seg(t, 1.35, 1.9), y0 = R(Math.max(0, (h - d[3]) * 0.42)), x = R((w - d[2]) / 2 + (E.land ? 0 : -4)), y = y0 + (h < d[3] ? R((h - d[3]) * 0.3) : 0);
    sky(t, dk * 0.7);
    E.spr(n, x, y); if (dk > 0.5) { g.globalAlpha = 0.35; g.drawImage(E.sil(n, "#0a1024"), x, y); g.globalAlpha = 1; }
    // 이마 → 뺨 → 턱으로 흐르는 땀
    var P = [[176, 22], [160, 62], [152, 112], [156, 160], [176, 196], [206, 212], [214, 262]], u = E.cl((t - 0.35) / 1.7), k = Math.pow(u, 1.5) * 5.999, i = Math.floor(k), f = k - i, a = P[i], b = P[i + 1], sx = x + mix(a[0], b[0], f), sy = y + mix(a[1], b[1], f);
    if (t > 0.35) { g.fillStyle = "#fff6ec"; if (i < 5) for (var q = 1; q < 9; q++) { var kk = Math.max(0, k - q * 0.09), ii = Math.floor(kk); g.fillRect(R(x + mix(P[ii][0], P[ii + 1][0], kk - ii)), R(y + mix(P[ii][1], P[ii + 1][1], kk - ii)), 2, 1); } drop(sx, sy, 2); }
    var b0 = Math.max(E.land ? 14 : 0, y0 + (h < d[3] ? 0 : 6)); bars(b0 + R((1 - E.out(seg(t, 0, 0.4))) * h * 0.5), E.land ? 0 : 7, E.land ? 0 : Math.max(0, h - y0 - d[3] + 12) + R((1 - E.out(seg(t, 0, 0.4))) * h * 0.5));
    word("t_sweat", w * (E.land ? 0.1 : 0.06), E.land ? h * 0.12 : y0 - 46, t - 0.75, 1.15, { soft: true });
  }
  function drop(x, y, z) { x = R(x); y = R(y); g.fillStyle = "#17303f"; g.fillRect(x - z, y - 3 * z, 3 * z, 7 * z); g.fillRect(x - 2 * z, y - z, 5 * z, 4 * z); g.fillStyle = "#bfeaf6"; g.fillRect(x, y - 2 * z, z, 2 * z); g.fillRect(x - z, y - z + (z > 1 ? 0 : 1), 3 * z, 3 * z); g.fillStyle = "#ffffff"; g.fillRect(x - z, y + (z > 1 ? 0 : 1), z, z); }
  // ---------- 2. 똑. 물결이 태극이 된다 ----------
  function drip(t) {
    var u = t - T.drip, w = E.w, h = E.h, y = h * 0.62; E.fill("#04040a");
    if (u < 0.2) { drop(w / 2, mix(-10, y, u * u / 0.04), 3); return; }
    var a = u - 0.2, i; for (i = 0; i < 3; i++) { var r = (a - i * 0.09) * w * (E.land ? 0.9 : 1.3); if (r > 0) E.ring(w / 2, y, r, r + 2 - i * 0.5, ["#ffffff", "#7fb6c8", "#2c5566"][i], 0.3); }
    E.burst(5, w / 2, y - 4, a, 16, 120, 0.4, ["#ffffff", "#9ad8ea"], 260, 3);
    if (a > 0.12) { var z = E.out(seg(a, 0.12, 0.42)); g.save(); g.translate(R(w / 2), R(y)); g.scale(1, 0.3); g.globalAlpha = 0.55 * z; E.taeguk(0, 0, 14 + 50 * z, a * 5, ["#cfe6ee", "#101a26"]); g.restore(); g.globalAlpha = 1; }
  }
  // ---------- 3. 번쩍! 흑백 태극 눈 ----------
  function spin(a) { return a * 3 + 16 * (1 - Math.exp(-a * 3.2)); }
  function eyes(t) {
    var a = t - T.eyes, w = E.w, h = E.h, grow = E.back(seg(a, 0.16, 0.46)), i;
    if (a < 0.045) { E.fill("#ffffff"); return; } E.fill("#04040a"); shake(t, T.eyes, 7, 0.4);
    function one(ox, oy, k) { E.spr("eyes", ox, oy); for (var i = 0; i < 2; i++) if (k == null || k === i) { E.iris(ox, oy, 0.476, i, grow, spin(a) * (i ? 1 : -1)); } }
    function spark(ox, oy, i) { var e = E.eyeAt(i, 0.476), x = ox + e[0], y = oy + e[1], q = Math.floor(t * 14), s = i ? 1 : -1; if (a > 0.2 && a < 1.05 && q % 3) { E.bolt(x + s * 28, y - 8, x + s * (70 + rnd(q) * 50), y - 30 - rnd(q + 3) * 34, q, "#ffffff", 2); E.bolt(x + s * 28, y - 8, x + s * (60 + rnd(q + 7) * 40), y - 6 + rnd(q + 1) * 26, q + 40, "#8fe9ff", 1); } }
    if (E.land) { var d = E.size("eyes"), ox = R((w - d[2]) / 2), oy = R(Math.min(0, (h - d[3]) * 0.35)); one(ox, oy); spark(ox, oy, 0); spark(ox, oy, 1); drop(ox + 34 + a * 3, oy + 170 + a * 34, 2); bars(12 - 0 + R(Math.max(0, 40 * (1 - a * 8))), 0); }
    else { // 세로: 왼눈 · 오른눈을 위아래 두 칸으로
      var ph = Math.min(257, R((h - 6) / 2)), y1 = R(h / 2) - ph - 2, y2 = R(h / 2) + 2, e0 = E.eyeAt(0, 0.476), e1 = E.eyeAt(1, 0.476), x1 = Math.min(0, R(w * 0.5 - e0[0])), x2 = Math.max(w - 457, R(w * 0.5 - e1[0])), s2 = R((1 - E.out(seg(a, 0.1, 0.28))) * w), o = R(E.cl(0.5 - (e0[1] - ph / 2) / (257 - ph || 1)) * 0 - Math.max(0, Math.min(257 - ph, e0[1] - ph / 2)));
      g.save(); g.beginPath(); g.rect(-20, y1, w + 40, ph); g.clip(); one(x1, y1 + o, 0); spark(x1, y1 + o, 0); drop(x1 + 32, y1 + o + 170 + a * 34, 2); g.restore();
      g.save(); g.beginPath(); g.rect(s2 ? s2 : -20, y2, w + 40, ph); g.clip(); one(x2 + s2, y2 + o, 1); if (!s2) spark(x2, y2 + o, 1); g.restore();
      E.poly([[-20, h / 2 - 2], [w + 20, h / 2 - 14], [w + 20, h / 2 + 2], [-20, h / 2 + 14]], "#04040a"); E.poly([[-20, h / 2 + 4], [w + 20, h / 2 - 8], [w + 20, h / 2 - 6], [-20, h / 2 + 6]], "#ffffff");
    }
    word("t_flash", w / 2 - E.size("t_flash")[2] / 2 + (E.land ? 0 : 8), E.land ? h - 74 : h / 2 - 30, a - 0.3, 0.8);
    if (a < 0.13 && a > 0.09) E.fill("#ffffff", 0.5); if (a > 1.1) E.fill("#ffffff", seg(a, 1.1, 1.2) * 0.8);
  }
  // ---------- 4. 노려봄 → 공간에 금이 가고 깨진다 ----------
  function glareAt(t) {
    var a = t - T.glare, w = E.w, h = E.h, d = E.size("f_glare"), x = R((w - d[2]) / 2 + (E.land ? 0 : 6)), y = h < d[3] ? R((h - d[3]) * 0.3) : R((h - d[3]) * 0.4), q = Math.floor(t * 12), cy = y + 112, i;
    E.fill("#0b0a12"); E.rays(w / 2, cy, Math.min(w, 300) * 0.42, q * 13, 46, "#f4f2ee", 0.03); shake(t, T.glare, 5, 0.3); E.spr("f_glare", x, y);
    if (!E.land) E.poly([[-20, y + d[3] - 8], [w + 20, y + d[3] - 20], [w + 20, h + 20], [-20, h + 20]], "#0b0a12"); if (!E.land) E.rays(w / 2, cy, Math.max(150, d[3] * 0.62), q * 7 + 3, 30, "#f4f2ee", 0.02);
    var n = Math.floor(E.cl((a - 0.12) / 0.4) * 9); // 금
    for (i = 0; i < n; i++) { var an = i / 9 * TAU + 0.3, L = Math.hypot(w, h) * 0.55, mx = w / 2 + Math.cos(an) * L * 0.3, my = cy + Math.sin(an) * L * 0.3; E.bolt(w / 2, cy, mx, my, i * 5, "#ffffff", 2); E.bolt(mx, my, w / 2 + Math.cos(an + 0.2) * L, cy + Math.sin(an + 0.2) * L, i * 9, "#ffffff", 2); E.bolt(mx, my, w / 2 + Math.cos(an - 0.35) * L, cy + Math.sin(an - 0.35) * L, i * 3 + 1, "#a8f6ff", 1); }
  }
  var SN = document.createElement("canvas"), snKey = "";
  function shatter(t) {
    var a = t - T.crack, w = E.w, h = E.h, key = w + "x" + h, nx = E.land ? 9 : 6, ny = E.land ? 6 : 11, i, j, k;
    if (snKey !== key) { snKey = key; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); glareAt(T.crack - 0.02); g.restore(); SN.width = w; SN.height = h; SN.getContext("2d").drawImage(E.cv, 0, 0); }
    voidBg(t, 0); if (a < 0.05) { E.fill("#ffffff"); return; } shake(t, T.crack, 8, 0.35);
    function pt(i, j) { return [(i + (i && i < nx ? (rnd(i * 13 + j * 7) - 0.5) * 0.8 : 0)) * w / nx, (j + (j && j < ny ? (rnd(i * 5 + j * 17) - 0.5) * 0.8 : 0)) * h / ny]; }
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) for (k = 0; k < 2; k++) {
      var p = k ? [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1)] : [pt(i, j), pt(i + 1, j + 1), pt(i, j + 1)], cx = (p[0][0] + p[1][0] + p[2][0]) / 3, cy = (p[0][1] + p[1][1] + p[2][1]) / 3, dx = cx - w / 2, dy = cy - h * 0.45, dl = Math.hypot(dx, dy) / Math.hypot(w, h), s = a - dl * 0.16, z = rnd(i * 3 + j * 11 + k);
      if (s < 0) s = 0; var X = dx * s * (1.2 + z * 1.8), Y = dy * s * (0.8 + z) + s * s * 620, rot = (z - 0.5) * 7 * s; if (cy + Y > h + 50) continue;
      g.save(); g.translate(R(cx + X), R(cy + Y)); g.rotate(rot); g.scale(1 - Math.min(0.5, s * 0.5), 1 - Math.min(0.5, s * 0.5)); g.beginPath(); g.moveTo(p[0][0] - cx, p[0][1] - cy); g.lineTo(p[1][0] - cx, p[1][1] - cy); g.lineTo(p[2][0] - cx, p[2][1] - cy); g.closePath(); g.strokeStyle = z > 0.5 ? "#e8fdff" : "#5fc8dc"; g.lineWidth = 1.5; g.stroke(); g.clip(); g.drawImage(SN, -cx, -cy); if (z > 0.72) { g.fillStyle = "rgba(210,250,255,.45)"; g.fillRect(-60, -60, 120, 120); } g.restore();
    }
  }
  // ---------- 5. 이공간 · 마법진 ----------
  function voidBg(t, lit) { E.keep("void", function (q) { E.fill("#06050c"); var L = lay(), i; for (i = 0; i < 4; i++) { q.globalAlpha = 0.5; E.ring(L.cx, L.cy, 0, L.r * (1.5 - i * 0.3), ["#080a16", "#0a1020", "#0c1629", "#0f1d33"][i]); } q.globalAlpha = 1; }); dust(t, 46, ["#2b4a5c", "#4a7f92", "#cfeff6"], 26 + lit * 30); }
  function sigil(t, al) { var L = lay(), a = t - T.void_, lit = E.cl((a - 0.35) / 0.95) * 8.99; if (al != null) g.globalAlpha = al; E.circle(L.cx, L.cy, L.r, t, Math.floor(lit) + (lit % 1 > 0.5 ? 0.6 : 0), E.out(seg(a, 0.05, 0.5))); E.taeguk(L.cx, L.cy, L.r * 0.52 * E.back(seg(a, 0.2, 0.6)), t * 0.8, ["#dfeef2", "#0b0d16"]); g.globalAlpha = 1; }
  function stance(t) {
    var a = t - T.void_, L = lay(), w = E.w, h = E.h, x = E.land ? w / 2 - 6 : w / 2 - 6, up = R((1 - E.out(seg(a, 0, 0.22))) * 60), q = Math.floor(t * 12), i;
    voidBg(t, seg(a, 0.3, 1.4)); shake(t, T.void_ + 1.3, 6, 0.45); if (a < 1.4) shake(t, T.void_, 2, 1.4); sigil(t);
    if (a > 0.35 && q % 2) for (i = 0; i < 3; i++) { var an = rnd(q + i) * TAU; E.bolt(L.cx + Math.cos(an) * L.r * 0.6, L.cy + Math.sin(an) * L.r * 0.6, L.cx + Math.cos(an) * L.r * 1.7, L.cy + Math.sin(an) * L.r * 1.7, q * 3 + i, i ? "#4fd0e6" : "#ffffff", i ? 1 : 2); }
    for (i = 0; i < 3; i++) { var rr = seg(a, 0.35 + i * 0.32, 1.05 + i * 0.32); if (rr > 0 && rr < 1) E.ring(x, L.by - 14, rr * w * 0.8, rr * w * 0.8 + 3 * (1 - rr) + 1, rr < 0.5 ? "#e9fbff" : "#3fb6c8", 0.22); }
    E.idan("stance", x, L.by + up, { rim: a > 0.3 ? "#8ff0ff" : null }); if (a > 1.3 && a < 1.36) E.fill("#ffffff", 0.7);
    // 이름이 쾅 (초밥 장인 등장하듯)
    var n = a - 1.3, nd = E.size("t_name"), nx = E.land ? R(w * 0.1) : 8, ny = E.land ? R((h - nd[3]) / 2) : R(h * 0.05);
    if (n > 0) { var bw = nd[2] + 12, z = E.out(seg(n, 0, 0.12)); E.poly([[nx - 8, ny - 8], [nx + bw, ny - 14], [nx + bw - 6, ny - 14 + (nd[3] + 30) * z], [nx - 12, ny - 8 + (nd[3] + 22) * z]], "#0a0810"); E.poly([[nx - 5, ny - 5], [nx + bw - 3, ny - 11], [nx + bw - 8, ny - 11 + (nd[3] + 24) * z], [nx - 9, ny - 5 + (nd[3] + 16) * z]], "#7d1218"); word("t_name", nx, ny, n - 0.04, 9); word("t_job", nx + bw + 2, ny + 2, n - 0.2, 9); }
    else word("t_rumble", w / 2 - 90, E.land ? 16 : h * 0.06, a - 0.3, 0.95);
  }
  // ---------- 6. 옆으로 둥글게 퍼지는 부적 고리 ----------
  function chips(t, front, cx, cy, slow) {
    var a = t - T.ring, open = E.back(seg(a, 0, 0.5)), W2 = Math.max(E.w * (E.land ? 0.4 : 0.52), 120), s = a * 2.1 + 2.2 * (1 - Math.exp(-a * 2.4)), k, i, L = [];
    for (k = 0; k < 2; k++) for (i = 0; i < (k ? 10 : 14); i++) { var n = k ? 10 : 14, an = i / n * TAU + (k ? -s * 0.8 : s), rx = W2 * (k ? 0.72 : 1) * open, sn = Math.sin(an); if ((sn > 0) !== front) continue; L.push([cx + Math.cos(an) * rx, cy + (k ? -34 : 6) * open + sn * rx * (k ? 0.2 : 0.27) + Math.cos(an) * (k ? -10 : 12) + Math.sin(t * 3 + i) * 2, sn, i, k]); }
    L.sort(function (p, q) { return p[2] - q[2]; });
    for (k = 0; k < 2; k++) for (i = 0; i < 90; i++) { var th = i / 90 * TAU, r2 = W2 * (k ? 0.72 : 1) * open, z = Math.sin(th); if ((z > 0) !== front) continue; g.fillStyle = z > 0.3 ? "#d8fbff" : z > 0 ? "#5fdcec" : "#1f6f84"; var ln = Math.max(2, r2 * TAU / 90 * Math.abs(z) + 1); g.fillRect(R(cx + Math.cos(th) * r2), R(cy + (k ? -34 : 6) * open + z * r2 * (k ? 0.2 : 0.27) + Math.cos(th) * (k ? -10 : 12)) + 1, R(ln), z > 0 && !k ? 2 : 1); }
    L.forEach(function (p) { var z = 0.82 + p[2] * 0.42 + (front ? 0.12 : 0), n = p[2] < 0 ? "chipc" : "chip", ww = R(21 * z * (0.3 + 0.7 * Math.abs(Math.sin(p[3] * 0.4 + t * 1.2 + p[2] * 1.4)))), hh = R(34 * z), d = E.size(n); if (p[2] < -0.1) g.globalAlpha = 0.75; E.sprBox(n, R(p[0] - ww / 2), R(p[1] - hh / 2), Math.max(4, ww), hh); g.globalAlpha = 1; });
  }
  E.sprBox = function (n, x, y, w, h) { var d = E.size(n); g.save(); g.translate(x, y); g.scale(w / d[2], h / d[3]); E.spr(n, 0, 0); g.restore(); };
  function ring(t) {
    var a = t - T.ring, L = lay(), w = E.w, x = w / 2 - 6, cy = L.by - 112, slow = a > 1.2;
    voidBg(t, 1); shake(t, T.ring, 5, 0.3); sigil(t); chips(t, false, w / 2, cy); E.idan("stance", x, L.by, { rim: "#8ff0ff" }); chips(t, true, w / 2, cy); if (a < 0.05) E.fill("#ffffff", 0.8);
    E.burst(31, w / 2, cy, a, 60, 420, 0.7, COLD, 0, 3); if (a > 1.35) { E.fill("#02040a", seg(a, 1.35, 1.6) * 0.75); }
  }
  // ---------- 7. 척! 한 장을 잡는다 ----------
  function grab(t) {
    var a = t - T.grab, w = E.w, h = E.h, d = E.size("catch"), bar = E.land ? 14 : R(h * 0.2), by = h - bar + 4, x = R((w - d[2]) / 2 + (E.land ? 30 : 4)), y = by - d[3], hx = x + 58, hy = y + 74, q = Math.floor(t * 14);
    if (a < 0.1) { // 한순간 흑백으로 멈춤
      E.fill(a < 0.05 ? "#ffffff" : "#0a0810"); E.rays(hx, hy, 60, 3, 40, a < 0.05 ? "#0a0810" : "#ffffff", 0.05); g.drawImage(E.sil("catch", a < 0.05 ? "#0a0810" : "#ffffff"), x, y); g.drawImage(E.sil("chip", a < 0.05 ? "#c81e28" : "#ff4a3c"), hx - 24, hy - 58, 48, 76); return;
    }
    E.fill("#7d1218"); E.rays(hx, hy, 70, q * 11, 44, "#a81c22", 0.05); E.rays(hx, hy, 96, q * 5 + 2, 26, "#ffd35a", 0.02); shake(t, T.grab + 0.1, 7, 0.35);
    g.drawImage(E.sil("catch", "#ffe58a"), x - 2, y - 1); g.drawImage(E.sil("catch", "#ffe58a"), x + 2, y - 1);
    E.ring(hx, hy - 24, 0, 46, "#ffc23c"); E.ring(hx, hy - 24, 0, 38, "#fff0a0"); E.spr("catch", x, y); E.sprBox("chip", hx - 24, hy - 62, 48, 76); g.save(); g.beginPath(); g.rect(x, y + 79, 104, 40); g.clip(); E.spr("catch", x, y); g.restore();
    E.burst(77, hx, hy - 24, a - 0.08, 40, 300, 0.6, GOLD, 60, 4); bars(bar, E.land ? 0 : 8);
    word("t_catch", E.land ? w * 0.12 - 20 : w * 0.5, E.land ? h * 0.3 : bar - 30, a - 0.1, 0.62);
  }
  // ---------- 8. 부적이 큰 종이가 되어 떠오른다 ----------
  function ghostAt(t, L) { return { x: L.tx, y: L.ty + R(Math.sin(t * 2.2) * 2) }; }
  function toss(t) {
    var a = t - T.toss, L = lay(), p, k = E.tal(), u = E.out(seg(a, 0.22, 0.5)), G = ghostAt(t, L), cx = L.tx + k.w / 2, cy = L.ty + k.h / 2; voidBg(t, 0.4); sigil(t, 0.5);
    if (a > 0.5) { E.talisman(G.x, G.y, []); if (a < 0.62) { g.globalAlpha = 1 - seg(a, 0.5, 0.62); g.fillStyle = "#ffffff"; g.fillRect(G.x, G.y, k.w, k.h); g.globalAlpha = 1; } E.burst(12, cx, cy, a - 0.5, 50, 330, 0.6, COLD, 0, 3); }
    var gx = L.hx + (E.land ? 14 : 34); p = E.idan("grab", gx, L.by, { rim: "#8ff0ff" }); if (a <= 0.5) { var z = mix(1, 4.6, u), x = mix(p.x + 6, cx, u), y = mix(p.y - 14, cy, u), w = 21 * z * (a < 0.22 ? 1 : 0.25 + 0.75 * Math.abs(Math.cos(a * 34))); E.sprBox("chip", R(x - w / 2), R(y - 17 * z), Math.max(3, R(w)), R(34 * z)); if (a < 0.2) E.star(p.x + 6, p.y - 26, 16 * Math.sin(a / 0.2 * Math.PI), "#fff0a0"); }
  }
  // ---------- 9. 스르릉… 손끝에서 빛 칼을 뽑는다 ----------
  function draw_(t) {
    var a = t - T.draw, L = lay(), G = ghostAt(t, L), w = E.w, h = E.h, u = seg(a, 0.25, 0.72), p; voidBg(t, 0.2); sigil(t, 0.28); E.talisman(G.x, G.y, []); E.fill("#02030a", 0.45);
    p = E.idan("iai", L.hx, L.by, { rim: "#8ff0ff" }); var an = p.a + 0.1; if (a > 0.2) E.blade(p.x, p.y, an, 104 * E.out(u), a > 0.62 ? (a - 0.62) / 0.32 : -1);
    if (a > 0.24 && a < 0.8) E.burst(Math.floor(a * 20), p.x + Math.cos(an) * 104 * u, p.y + Math.sin(an) * 104 * u, (a * 20 % 1) * 0.12, 9, 160, 0.16, COLD, 0, 2);
    bars(R((E.land ? 12 : h * 0.03) + 6), 0); word("t_draw", E.land ? w * 0.36 : w * 0.3, E.land ? 26 : h * 0.66 - 60, a - 0.28, 0.75, { soft: true });
  }
  // ---------- 10. 칼질! 벨 때마다 한 획 ----------
  function since(t) { var o = [], i; for (i = 0; i < CUT.length; i++) o.push(t - CUT[i].t - 0.05); return o; }
  function flurry(t) {
    var L = lay(), G = ghostAt(t, L), k = E.tal(), i = 0, w = E.w, h = E.h, j; while (i + 1 < CUT.length && t >= CUT[i + 1].t) i++; var c = CUT[i], a = t - c.t, fast = i / CUT.length, q = Math.floor(t * 20);
    voidBg(t, 1); E.streaks(i * 17, 10 + i * 4, t, 500 + 900 * fast, -0.5 + (i % 3) * 0.5, i % 2 ? "#1d5a70" : "#7a1c26", 50 + 90 * fast); sigil(t * (1 + fast), 0.4); shake(t, c.t + 0.04, 3 + fast * 3, 0.14);
    E.talisman(G.x, G.y, since(t));
    for (j = Math.min(2, i); j > 0; j--) E.idan(CUT[i - j].pose, L.hx + j * 3, L.by, { c: j > 1 ? "#15425a" : "#2c8aa0", a: 0.75 }); // 잔상
    var p = E.idan(c.pose, L.hx - R(6 * E.out(seg(a, 0, 0.08))), L.by, { rim: "#e8fdff" }), sw = E.out(seg(a, 0, 0.09)); E.blade(p.x, p.y, p.a + (1 - sw) * (i % 2 ? 1.5 : -1.5), 92);
    // 이단 둘레를 도는 큰 칼바람 + 부적 위를 지나가는 베기
    var s = k.S[i], x0 = G.x + s.x0, y0 = G.y + s.y0, x1 = G.x + s.x1, y1 = G.y + s.y1, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy); if (l < 14) { var an = i * 2.1; dx = Math.cos(an); dy = Math.sin(an); l = 1; } dx /= l; dy /= l; var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, ln = Math.max(36, l * 0.6 + 20);
    for (j = Math.max(0, i - 1); j <= i; j++) { var pj = j === i ? p : { x: L.hx - 70, y: L.by - 100 }, A = -0.9 + (j % 4) * 0.75; E.slash(L.hx + Math.cos(A) * 120, L.by - 90 + Math.sin(A) * 95, L.hx - Math.cos(A) * 130, L.by - 90 - Math.sin(A) * 95, (j % 2 ? 1 : -1) * 62, 15, (t - CUT[j].t) / 0.26); }
    E.slash(mx - dx * ln, my - dy * ln, mx + dx * ln, my + dy * ln, (i % 2 ? 6 : -6), 12, (a - 0.02) / 0.2, ["#8e1620", "#ffb03a", "#ffffff"]);
    E.burst(i * 31 + 7, x1, y1, a - 0.05, 22, 260, 0.34, HOT, 200, 3); if (a > 0.03 && a < 0.09) E.star(x1, y1, 22, "#fff0a0");
    // 비장한 얼굴 끼워 넣기 (한 번)
    if (i === 3 || i === 4) { var f = t - CUT[3].t, H = E.land ? 66 : 46, yy = E.land ? h - H - 12 : R(h * 0.6), sl = R((1 - E.out(seg(f, 0, 0.1))) * w); if (f < 0.44) { g.save(); g.beginPath(); g.moveTo(-5 + sl, yy + 7); g.lineTo(w + sl, yy - 7); g.lineTo(w + sl, yy + H - 7); g.lineTo(-5 + sl, yy + H + 7); g.clip(); E.fill("#0b0a12"); var ex = R((w - 259) / 2) + sl; var es = E.land ? "eyes" : "eyesS", ez = E.land ? 0.476 : 0.27, ey = yy - (E.land ? 76 : 40); if (E.land) ex = R((w - 457) / 2) + sl; else { g.fillStyle = "#e6bd98"; g.fillRect(sl, yy - 10, w, H + 20); } E.spr(es, ex, ey); E.iris(ex, ey, ez, 0, 1, t * 9); E.iris(ex, ey, ez, 1, 1, -t * 9); g.restore(); E.line(sl, yy + 7, w + sl, yy - 7, 2, "#ffffff"); E.line(sl, yy + H + 7, w + sl, yy + H - 7, 2, "#ffffff"); } }
    if (c.word >= 0) { var tw = E.size("t_s" + c.word), sd = i % 2; word("t_s" + c.word, E.land ? (sd ? w * 0.42 : w * 0.8) : (sd ? w - tw[2] - 6 : 8), E.land ? (sd ? h * 0.12 : h * 0.2) : h * (0.5 + (i % 3) * 0.05), a, Math.max(0.24, c.d)); }
  }
  // ---------- 11. 고요 → 마지막 한 획 ----------
  function still(t) {
    var a = t - T.still, L = lay(), G = ghostAt(T.still, L), w = E.w, h = E.h, p; E.fill("#030308"); g.globalAlpha = 0.5; E.ring(L.cx, L.cy, L.r * 0.98, L.r, "#1f3a48"); g.globalAlpha = 1; dust(t * 0.25, 26, ["#2b4a5c", "#8fc8d8"], 20);
    E.talisman(G.x, G.y, since(t)); E.fill("#030308", 0.35 + 0.3 * seg(a, 0, 0.3)); p = E.idan("wind", L.hx - (E.land ? 10 : 42), L.by, { rim: "#ffffff" }); E.blade(p.x, p.y, p.a, 88, a > 0.62 ? (a - 0.62) / 0.3 : -1);
    if (a > 0.1) drop(L.hx - (E.land ? 22 : 54), L.by - 128 + Math.pow(seg(a, 0.1, 0.9), 2) * 70, 1);
    bars(R(E.out(seg(a, 0, 0.25)) * (E.land ? 26 : h * 0.06)), 0); word("t_last", w / 2 - E.size("t_last")[2] / 2, E.land ? h - 40 : h > w * 1.5 ? h * 0.56 - 20 : h - 44, a - 0.22, 0.7, { soft: true });
  }
  // 칼빛은 종이를 가르지 않고, 비어 있던 마지막 자리로 빨려 들어가 획이 된다
  function last(t) {
    var a = t - T.last, L = lay(), k = E.tal(), G = ghostAt(T.still, L), w = E.w, s = k.S[k.S.length - 1], ex = G.x + (s.x0 + s.x1) / 2, ey = G.y + (s.y0 + s.y1) / 2, i, o = since(t);
    var sx = w + 50, sy = E.land ? ey - 58 : ey + 150, dx = ex - sx, dy = ey - sy, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
    function ray(c, wd, from) { var bx = sx + dx * from, by = sy + dy * from, m = mix(from, 1, 0.72), mx = sx + dx * m, my = sy + dy * m; E.poly([[bx, by - 1], [mx + nx * wd, my + ny * wd], [ex, ey], [mx - nx * wd, my - ny * wd], [bx, by + 1]], c); }
    if (a < 0.14) { var on = a < 0.07; E.fill(on ? "#ffffff" : "#0a0810"); g.fillStyle = on ? "#0a0810" : "#ffffff"; g.fillRect(G.x, G.y, k.w, k.h); g.fillStyle = on ? "#ffffff" : "#0a0810"; g.fillRect(G.x + 4, G.y + 4, k.w - 8, k.h - 8); g.drawImage(k.cv, G.x + k.gx, G.y + k.gy); E.idan("done", L.hx, L.by, { c: on ? "#0a0810" : "#ffffff" }); ray(on ? "#c81e28" : "#ff3a34", 12, 0); E.star(ex, ey, 40, on ? "#c81e28" : "#ff3a34"); return; }
    o.push((a - 0.14) * 0.16); // 마지막 획이 천천히, 하얗게 달아오르며 새겨짐
    E.fill("#030308"); dust(t * 0.25, 26, ["#2b4a5c", "#8fc8d8"], 20); if (a < 0.45) shake(t, T.last + 0.14, 8, 0.3); E.talisman(G.x, G.y, o); var p = E.idan("done", L.hx, L.by, { rim: "#ffffff" }), bl = seg(a, 0.5, 0.68); if (bl < 1) E.blade(p.x, p.y, p.a, 92 * (1 - bl)); // 긋고 난 칼은 스르르 거둠
    var v = E.out(seg(a, 0.14, 0.5)); if (v < 1) { ray("#0f5e74", 11 * (1 - v), v); ray("#8ff0ff", 7 * (1 - v), v); ray("#ffffff", 4 * (1 - v), v); } E.burst(91, ex, ey, a - 0.14, 60, 380, 0.5, HOT, 60, 3);
    var pu = seg(a, 0.14, 0.7); if (pu < 1) E.ring(ex, ey, 8 + pu * 60, 9 + pu * 60 + 3 * (1 - pu), "#ffe58a"); E.star(ex, ey, 16 + 6 * Math.sin(t * 22), "#fff0a0");
    if (t >= T.tak) word("t_tak", E.land ? w * 0.47 : w * 0.72, E.land ? E.h * 0.74 : E.h * 0.55, t - T.tak, 0.3);
  }
  // ---------- 12. 부적 완성 ----------
  function done(t) {
    var a = t - T.gold, L = lay(), k = E.tal(), G = ghostAt(t, L), w = E.w, h = E.h, cx = L.tx + k.w / 2, cy = L.ty + k.h / 2, i, o = since(t), u = E.out(seg(a, 0, 0.5));
    if (a < 0.05) { E.fill("#fff6d0"); return; } o.push(a + 0.12); shake(t, T.gold, 9, 0.5); E.fill("#1a0c08"); for (i = 0; i < 4; i++) E.ring(cx, cy, 0, (330 - i * 70) * u, ["#2c140a", "#4a210c", "#7a3a10", "#b0641a"][i]);
    for (i = 0; i < 16; i++) { var an = i / 16 * TAU + t * 0.35, far = 420 * u; E.poly([[cx, cy], [cx + Math.cos(an - 0.07) * far, cy + Math.sin(an - 0.07) * far], [cx + Math.cos(an + 0.07) * far, cy + Math.sin(an + 0.07) * far]], i % 2 ? "#c8801f" : "#e8a834"); }
    E.circle(cx, cy, Math.max(k.w, k.h) * 0.66, t * 1.6, 8, 1, "#fff0a0", "#ffc23c"); for (i = 0; i < 3; i++) { var r = (a - i * 0.1) * 460; if (r > 0 && r < 420) E.ring(cx, cy, r, r + 5 - i, GOLD[i]); }
    // 하늘에서 부적이 흩날림
    for (i = 0; i < 16; i++) { var y = ((rnd(i * 3.7) * (h + 60) + t * (40 + rnd(i) * 50)) % (h + 60)) - 40, ww = R(16 * Math.abs(Math.sin(t * 3 + i))) + 3; if (a > 0.25) E.sprBox("chip", R(rnd(i * 9.1) * w + Math.sin(t * 2 + i) * 9 - ww / 2), R(y), ww, 26); }
    E.idan("done", L.hx, L.by, { rim: "#ffe58a" });
    var pop = a < 0.12 ? 1 : 0; if (pop) { E.poly([[G.x - 6, G.y - 6], [G.x + k.w + 6, G.y - 6], [G.x + k.w + 6, G.y + k.h + 6], [G.x - 6, G.y + k.h + 6]], "#ffffff"); } else { g.fillStyle = "#fff0a0"; g.fillRect(G.x - 2, G.y - 2, k.w + 4, k.h + 4); E.talisman(G.x, G.y, o, true); }
    // 등급 도장 쿵 (D 는 도장 없음)
    var st = t - T.done; if (st > 0 && "sabc".indexOf(k.rank) >= 0) { var sn = "seal_" + k.rank, sd = E.size(sn), sz = st < 0.05 ? 2.2 : 1, qx = G.x + k.w - 21, qy = G.y + k.h - 32; g.globalAlpha = st < 0.05 ? 0.6 : 1; E.spr(sn, qx - sd[2] * sz / 2, qy - sd[3] * sz / 2, sz); g.globalAlpha = 1; }
    var gl = seg(a, 0.35, 0.75); if (gl > 0 && gl < 1) { g.save(); g.beginPath(); g.rect(G.x, G.y, k.w, k.h); g.clip(); var gx = G.x - 60 + gl * (k.w + 120), gy = G.y; g.globalAlpha = 0.6; E.poly([[gx, gy], [gx + 22, gy], [gx - 38, gy + k.h], [gx - 60, gy + k.h]], "#ffffff"); g.restore(); g.globalAlpha = 1; }
    E.burst(55, cx, cy, a, 110, 520, 1.1, GOLD, 90, 4); for (i = 0; i < 9; i++) { var s = (t * 1.1 + rnd(i)) % 1; E.star(cx + (rnd(i * 3) - 0.5) * k.w * 1.5, cy + (rnd(i * 5) - 0.5) * k.h * 1.15, 9 * Math.sin(s * Math.PI), "#fff0a0"); }
    // 씨익
    var b = t - T.grin; if (b > 0) {
      var W2 = E.land ? 206 : Math.min(w, 224), H2 = E.land ? 168 : 150, sl = R((1 - E.back(seg(b, 0, 0.16))) * W2), px = w - W2 + sl, py = h - H2 - (E.land ? 0 : R(h * 0.02)), gr = E.size("grin");
      g.save(); g.beginPath(); g.moveTo(px + 26, py); g.lineTo(w + 30, py - 10); g.lineTo(w + 30, py + H2 + 12); g.lineTo(px - 4, py + H2 + 12); g.closePath(); g.clip(); g.fillStyle = "#c8262c"; g.fillRect(px - 10, py - 12, W2 + 50, H2 + 30); for (i = 0; i < 14; i++) E.line(px - 20, py + i * 14, px + W2 + 30, py + i * 14 - 40, 4, "#e2483c"); var ix = px + R((W2 - gr[2]) / 2) + 14, iy = py + 4; g.drawImage(E.sil("grin", "#ffffff"), ix - 2, iy - 1); g.drawImage(E.sil("grin", "#ffffff"), ix + 2, iy - 1); E.spr("grin", ix, iy); g.restore();
      E.line(px + 26, py, w + 10, py - 9, 3, "#ffffff"); E.line(px + 26, py, px - 4, py + H2 + 12, 3, "#ffffff");
      var tg = b - 0.3; if (tg > 0 && tg < 0.6) { var tx = ix + 70, ty = iy + 98; E.star(tx, ty, 26 * Math.sin(tg / 0.6 * Math.PI), "#ffffff"); word("t_ting", E.land ? px - 34 : w - 70, E.land ? py + 62 : py + 14, tg - 0.05, 0.75); } }
    var dw = E.size("t_done")[2]; word("t_done", E.land ? w * 0.46 : h > w * 1.5 ? (w - dw) / 2 : w - dw - 4, E.land ? 4 : h > w * 1.5 ? L.ty + k.h - 16 : 16, t - T.done, 9);
  }

  var LIST = [[0, face], [T.drip, drip], [T.eyes, eyes], [T.glare, glareAt], [T.crack, shatter], [T.void_, stance], [T.ring, ring], [T.grab, grab], [T.toss, toss], [T.draw, draw_], [T.cuts, flurry], [T.still, still], [T.last, last], [T.gold, done]];
  E.draw = function (t) {
    var i = 0; while (i + 1 < LIST.length && t >= LIST[i + 1][0]) i++;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.save(); LIST[i][1](t); g.restore(); g.globalAlpha = 1;
  };
})();
