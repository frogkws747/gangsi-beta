/**
 * 배틀 도트 무대 (battle_pxstage) — 작은 도트 화면 만들기 · 갈대밭과 도심 배경 · 안개 · 검은 문 · 석등 · 최전선
 * - 도트 한 칸은 화면 점의 정수배(Z). 화면이 크면 칸을 키우고, 낮으면 줄여 대장 원귀가 위쪽 글씨를 안 가리게
 * - 배경 고르기(지도 → 갈대밭/도심)는 battle_backdrop.js 의 B.backdrop.theme 를 그대로 따름
 * 그림: assets/pixel/btbg_reeds.webp · btbg_city.webp (폭 480칸, 세로로 층마다)
 */
(function () {
  var B = window.GangsiLab.stage.battle, P = window.GangsiHunt.px, K = B.pxk, CITY = B.backdrop.theme === "city";
  var SRC = CITY ? "btbg_city" : "btbg_reeds", cv = null, W = 0, H = 0, bg = null, bgKey = "", STARS = [], i;
  var LAY = CITY ? { sky: [0, 270], ground: [271, 88], town: [360, 161] } : { sky: [0, 360], mount: [361, 72], ground: [434, 146], reeds: [581, 157], front: [739, 75] };
  for (i = 0; i < 26; i++) STARS.push([(i * 0.618034) % 1, ((i * 0.377) % 1) * 0.42, i * 2.4, 1.1 + (i % 5) * 0.4]);
  var ST = (B.pxStage = { src: SRC, Z: 2, dim: 0 });

  // r = 전장 자리(화면 단위), a = 그림판 배율
  ST.fit = function (r, a) {
    var z = Math.max(1, Math.round(Math.min(Math.min(r.h * 0.3, r.w * 0.21) / 57, r.h * 0.42 / 102) * a));
    ST.Z = z; ST.k = z / a; // 도트 한 칸 = 화면 단위 k
    W = ST.W = Math.ceil(r.w * a / z); H = ST.H = Math.ceil(r.h * a / z); ST.gy = Math.round(H * 0.84); K.floor = ST.gy + 4;
    if (!cv) { cv = ST.cv = document.createElement("canvas"); P.q = cv.getContext("2d", { alpha: false }); }
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; P.w = W; P.h = H; }
    P.q.imageSmoothingEnabled = false; P.q.globalAlpha = 1;
  };
  function layer(g, n, y, h) { var L = LAY[n], im = P.img(SRC), x = Math.round((W - 480) / 2); if (W > 480) g.drawImage(im, 0, L[0], 480, L[1], 0, y, W, h || L[1]); else g.drawImage(im, -x, L[0], W, L[1], 0, y, W, h || L[1]); }
  function build() { // 안 움직이는 것은 한 장으로
    bg = document.createElement("canvas"); bg.width = W; bg.height = H; var g = bg.getContext("2d"), top; g.imageSmoothingEnabled = false; g.fillStyle = "#05070f"; g.fillRect(0, 0, W, H);
    layer(g, "sky", H > LAY.sky[1] ? 0 : -Math.round((LAY.sky[1] - H) * 0.25), Math.max(H, LAY.sky[1]));
    if (CITY) { top = Math.round(H * 0.66) - 4; layer(g, "ground", top, Math.max(88, H - top)); layer(g, "town", top - 129); }
    else { layer(g, "mount", Math.round(H * 0.62) - 72); top = Math.round(H * 0.57); layer(g, "ground", top, Math.max(146, H - top)); }
  }
  function wind(t, f) { var g = Math.max(0, Math.sin(t * 0.37)); g *= g; return Math.sin(t * 1.25 - f * 1.6) * (0.6 + 0.7 * g) + Math.sin(t * 2.6 + f * 2.3) * 0.2 + g * 0.6; }
  function reeds(n, y, t, amp, still) { // 석 줄씩 잘라 옆으로 밀기
    var L = LAY[n], im = P.img(SRC), x0 = Math.round((480 - W) / 2), s, f, e, d; if (W > 480) x0 = 0;
    for (s = 0; s < L[1]; s += 3) { if (y + s > H) break; f = s / L[1]; e = still ? (f < 0.44 ? 1 - f * 2 : f < 0.58 ? 0 : 1 - (f - 0.58) * 2.2) : 1 - f; d = Math.round(amp * Math.max(0, e) * wind(t, f)); P.q.drawImage(im, Math.max(0, x0 - 6), L[0] + s, Math.min(480, W + 12), Math.min(3, L[1] - s), (x0 < 6 ? 0 : -6) + d, y + s, W > 480 ? W : Math.min(480, W + 12), Math.min(3, L[1] - s)); }
  }

  ST.back = function (t, bounce) {
    var q = P.q, i, s, a, x, y, key = W + "x" + H; if (key !== bgKey) { build(); bgKey = key; }
    q.drawImage(bg, 0, 0);
    for (i = 0; i < STARS.length; i++) { s = STARS[i]; a = Math.sin(t * s[3] + s[2]); if (a < 0.35) continue; x = Math.round(s[0] * W); y = Math.round(s[1] * H); if (CITY && y > H * 0.2) continue; q.fillStyle = a > 0.8 ? "#fff6e0" : "#9fb4e0"; q.fillRect(x, y, 1, 1); if (a > 0.72) { q.fillRect(x - 1, y, 3, 1); q.fillRect(x, y - 1, 1, 3); } }
    for (i = 0; i < 5; i++) { x = ((t * (5 + i * 2) + i * 97) % (W + 160)) - 80; q.globalAlpha = 0.26; q.drawImage(P.glow("170,190,225", 66, 0.3), Math.round(x - 66), Math.round(H * (CITY ? 0.62 : 0.55) + (i % 3) * 7 - 20)); } q.globalAlpha = 1;
    if (!CITY) reeds("reeds", Math.round(H * 0.5), t, 3, true);
  };
  ST.fore = function (t) { if (!CITY) reeds("front", Math.round(H * 0.8), t + 0.6, 4, false); };
  // 싸움터를 어둡게 (필살 · 강공격 예고 때 사람과 이펙트가 도드라지게)
  ST.shade = function (v) { ST.dim += (v - ST.dim) * 0.18; if (ST.dim < 0.03) return; P.q.globalAlpha = ST.dim; P.q.fillStyle = "#06040e"; P.q.fillRect(0, 0, W, H); P.q.globalAlpha = 1; };

  // 원귀가 나오는 검은 문: 땅에서 솟은 타원 구멍 + 도는 기운
  ST.gate = function (x, y, c, t) {
    var q = P.q, m = P.ramp(c), i, a; P.light(c, x, y - 34, 54, 0.3 + 0.08 * Math.sin(t * 2));
    q.fillStyle = m[1]; P.ring(q, x, y - 34, 0, 27, 1.4); q.fillStyle = m[3]; P.ring(q, x, y - 34, 24, 26, 1.4); q.fillStyle = "#08040f"; P.ring(q, x, y - 34, 0, 23, 1.42);
    for (i = 0; i < 18; i++) { a = i * 0.7 - t * 1.6; var r = 4 + (i * 1.1 + t * 3) % 18; q.fillStyle = m[i % 3 ? 2 : 4]; q.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 34 + Math.sin(a) * r * 1.4), 2, 1); }
    q.fillStyle = "#150c1e"; q.fillRect(x - 26, y - 2, 52, 4); q.fillStyle = "#3a2c4c"; q.fillRect(x - 24, y - 2, 48, 1);
  };
  ST.lamp = function (x, y, t) { P.light("255,190,90", x, y - 32, 46, 0.4 + 0.06 * Math.sin(t * 7)); P.fx("lantern", P.loop("lantern", t, 6), x, y, 1); };
  // 최전선: 땅의 금 + 위로 오르는 빛 (박자에 맞춰 밝아짐)
  ST.front = function (x, t, bounce, mine, foe, right) {
    var q = P.q, y0 = Math.round(H * 0.64), y1 = H, h = y1 - y0, k = P.paint("btfront" + h, 28, h + 40, function (g) { for (var y = 0; y < h + 40; y++) for (var x = 0; x < 28; x++) { var v = (1 - Math.abs(x - 13.5) / 14) * Math.min(1, y / 60); if (v * v * 0.9 > ((x * 7 + y * 5) % 16) / 16) { g.fillStyle = Math.abs(x - 13.5) < 2 ? "#fffbe0" : "#ffe9a8"; g.fillRect(x, y, 1, 1); } } });
    x = Math.round(x); q.globalAlpha = 0.16 + 0.2 * bounce; q.drawImage(k, x - 14, y0 - 40); q.globalAlpha = 1;
    [[mine, right ? 1 : -1], [foe, right ? -1 : 1]].forEach(function (s) { var m = P.ramp(s[0]), i; for (i = 0; i < 9; i++) { var v = (t * 0.6 + i * 0.37) % 1; q.fillStyle = m[v < 0.5 ? 5 : 3]; q.fillRect(x + s[1] * (2 + (i * 5) % 11), Math.round(y1 - 6 - v * h * 0.9), 1, 2); } });
  };
  // 도트 화면을 큰 화면에 붙이기 (흔들림은 도트 단위로)
  ST.blit = function (ctx, r) {
    var s = K.shake, k = ST.k, dx = s > 0 ? Math.round((Math.random() - 0.5) * s * 2) * k : 0, dy = s > 0 ? Math.round((Math.random() - 0.5) * s * 1.4) * k : 0, sm = ctx.imageSmoothingEnabled;
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); ctx.imageSmoothingEnabled = false;
    if (dx || dy) ctx.drawImage(cv, r.x, r.y, W * k, H * k); // 흔들릴 때 가장자리가 비지 않게 한 번 깔고
    ctx.drawImage(cv, r.x + dx, r.y + dy, W * k, H * k); ctx.imageSmoothingEnabled = sm; ctx.restore();
  };
})();
