/**
 * 이단이 쓰러질 때 (hunt_pxsoul) — 이계에 들어온 것은 이단의 혼. 다치면 몸이 푸르게 풀리고, 혼 자락이 휘날리며 위로 흩어짐
 * - 순서: 하얗게 굳음 → 빛깔이 빠지며 떠오름 → 머리부터 자락처럼 나부끼며 풀림 → 가슴의 혼불만 남았다가 위로 날아감
 * - P.soul(x, y, t, k) : 발 자리, 흐른 시간(초), 풀린 정도 0~1. 결과 화면(hunt_result.js)도 같이 씀
 */
(function () {
  var H = window.GangsiHunt, P = H.px, TAU = Math.PI * 2, C = "110,205,255", LV = 12;
  function noise(x, y) { var v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); }
  function body(l) { // l 단계만큼 풀린 몸: 빛깔은 푸른 혼빛으로, 머리 쪽부터 점점이 빠짐
    var r = window.GangsiPxData.chars.idan.front;
    return P.paint("soulbody" + l, r[2], r[3], function (g) {
      var m = P.ramp(C).map(function (c) { return c.match(/\d+/g).map(Number); }), I, d, x, y, i, v, q, u = l / LV, mix = Math.min(1, u * 3.2); g.drawImage(P.img("idan"), r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); I = g.getImageData(0, 0, r[2], r[3]); d = I.data;
      for (y = 0; y < r[3]; y++) for (x = 0; x < r[2]; x++) {
        i = (y * r[2] + x) * 4; if (!d[i + 3]) continue;
        if (noise(x >> 1, y >> 1) * 0.55 + noise(x, y) * 0.2 + y / r[3] * 0.55 < u * 1.5 - 0.3) { d[i + 3] = 0; continue; }
        v = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; q = m[Math.max(1, Math.min(6, Math.round(1.6 + v * 5)))]; d[i] += (q[0] - d[i]) * mix; d[i + 1] += (q[1] - d[i + 1]) * mix; d[i + 2] += (q[2] - d[i + 2]) * mix;
      }
      g.putImageData(I, 0, 0);
    });
  }
  function flutter(im, x, y, t, k) { // 가로줄마다 따로 밀어서 자락처럼: 위쪽일수록 크게 나부끼고 위로 늘어남
    var g = P.q, w = im.width, h = im.height, r, u, dx, dy, last = y;
    for (r = h - 1; r >= 0; r--) {
      u = 1 - r / h; dx = Math.sin(t * 8 - u * 5.5) * k * (1 + u * u * 10) + k * k * u * u * 16; dy = Math.round(y - (h - r) - k * k * u * u * 30); // 바람은 오른쪽 위로
      g.drawImage(im, 0, r, w, 1, Math.round(x - w / 2 + dx), dy, w, Math.max(1, last - dy)); last = dy;
    }
  }
  // 혼 자락: 어깨 · 허리에서 나온 넓은 불꽃 띠가 바람(오른쪽 위)에 나부낌. [시작 x, y, 길이, 넓이, 눕는 정도]
  var RIB = [[-7, -4, 62, 5, 0.42], [0, -10, 78, 6.5, 0.55], [7, -5, 66, 5.5, 0.72], [-3, 8, 50, 4.5, 0.86], [4, 14, 44, 4, 1.04]];
  function ribbons(x, y, t, k, from, to) {
    var g = P.q, m = P.ramp(C), layer, s, r, L, j, u, w, px, py, c = [[1, 1.4, 2], [0.8, 0, 4], [0.42, -0.4, 6]]; // [넓이 배, 더하기, 빛깔] 바깥부터
    for (layer = 0; layer < 3; layer++) for (s = from; s < to; s++) {
      r = RIB[s]; L = Math.round(r[2] * Math.min(1.35, k * 1.5)); g.fillStyle = m[c[layer][2]];
      for (j = 0; j < L; j++) {
        u = j / L; w = r[3] * Math.pow(1 - u, 0.75) * (0.72 + 0.28 * Math.sin(t * 10 - u * 9 + s * 1.7)) * Math.min(1, 0.4 + k) * c[layer][0] + c[layer][1]; if (w < 0.5) continue;
        if (u > 0.62 && noise(j + Math.floor(t * 14), s) < (u - 0.62) * 1.7) continue; // 끝은 찢어지듯 흩어짐
        px = x + r[0] + u * L * r[4] + Math.sin(t * 7.5 - u * 6.5 + s * 1.3) * (2 + u * 11) * Math.min(1, u * 5); py = y + r[1] - j * (1 - u * 0.12) + Math.sin(t * 6 - u * 5 + s) * u * 5;
        g.globalAlpha = layer ? (u > 0.75 ? 0.6 : 0.95) : 0.7; g.fillRect(Math.round(px - w), Math.round(py), Math.max(1, Math.round(w * 2)), 1);
      }
    }
    g.globalAlpha = 1;
  }
  function flame(x, y, t, z) { // 가슴의 혼불
    var g = P.q, m = P.ramp(C), i, r, tail = Math.round(9 * z); P.light(C, Math.round(x), Math.round(y), 26 * z, 0.75);
    for (i = tail; i > 0; i--) { r = 5 * z * (1 - i / (tail + 1)); g.fillStyle = m[i > tail * 0.6 ? 3 : 4]; P.dot(g, x - r + Math.sin(t * 13 - i * 0.7) * i * 0.35, y - i * 1.5, Math.max(1, Math.round(r * 2))); }
    g.fillStyle = m[4]; P.ring(g, Math.round(x), Math.round(y), 0, 5.4 * z, 1); g.fillStyle = m[5]; P.ring(g, Math.round(x), Math.round(y), 0, 4 * z, 1); g.fillStyle = m[6]; P.ring(g, Math.round(x), Math.round(y) + 1, 0, 2.4 * z, 1);
  }
  P.soul = function (x, y, t, k) {
    var g = P.q, m = P.ramp(C), i, b, a, lift = Math.round(k * 9 + Math.sin(t * 2.4) * 1.5 * Math.min(1, k * 4)), l = Math.max(0, Math.min(LV, Math.round(k * LV)));
    P.shadow(x, y, Math.max(3, Math.round(12 * (1 - k * 0.7)))); P.light(C, x, y - 28 - lift, 40 + Math.round(k * 5) * 5, Math.min(0.55, 0.15 + k * 0.7));
    ribbons(x, y - 28 - lift, t, k, 0, 3);
    g.globalAlpha = k < 0.75 ? 0.95 : 0.7; flutter(body(l), x, y - lift, t, k); ribbons(x, y - 30 - lift, t, k * k * 1.2, 3, 5);
    for (i = 0; i < 46; i++) { // 떨어져 나온 알갱이: 바람을 타고 오른쪽 위로
      b = noise(i, 3) * 0.75; if (k <= b) continue; a = (t * (0.5 + noise(i, 7) * 0.4) + noise(i, 9)) % 1; g.globalAlpha = a > 0.7 ? 0.35 : 0.9; g.fillStyle = m[a < 0.35 ? 6 : a < 0.7 ? 5 : 4];
      P.dot(g, x + (noise(i, 1) - 0.5) * 26 + a * a * 34 + Math.sin(t * 5 + i) * 4 * a, y - lift - 8 - noise(i, 2) * 46 - a * 46, i % 5 ? 1 : 2);
    }
    g.globalAlpha = 1; if (k > 0.3) flame(x + Math.sin(t * 3) * 2, y - 27 - lift, t, Math.min(1, (k - 0.3) * 2.4));
  };
  // 싸움터에서: W.endT(쓰러진 뒤 흐른 시간)에 맞춰
  P.fall = function (W, x, y) {
    var e = W.endT, g = P.q, k, u, i; g.globalAlpha = Math.min(4, Math.floor(e * 9)) / 4 * 0.5; g.fillStyle = "#060414"; g.fillRect(0, 0, P.w, P.h); g.globalAlpha = 1; // 둘레가 어두워지고 이단만 남음
    if (e < 0.2) { P.shadow(x, y, 12); P.chr("idan", "front", x + (Math.floor(e * 40) % 2 ? 1 : -1), y + 1); if (Math.floor(e * 20) % 2 === 0) P.chr("idan", "front", x, y + 1, { c: "#fff" }); return; }
    if (e < 0.75) P.art.wave(x, y - 20, 70, (e - 0.2) / 0.56, C, 0.8, true);
    k = Math.min(1, (e - 0.2) / 1.25); k = k * k * (3 - 2 * k);
    if (e < 1.55) { P.soul(x, y, e, k); return; }
    u = Math.min(1, (e - 1.55) / 0.6); if (u < 0.55) ribbons(x + u * 22, y - 38 - u * 46, e, 1.1 - u * 1.5, 0, 5); // 남은 자락이 바람에 쓸려 감
    for (i = 1; i < 16; i++) { var v = u - i * 0.022; if (v <= 0) break; g.globalAlpha = Math.ceil((1 - i / 16) * 4) / 4; g.fillStyle = P.ramp(C)[i < 5 ? 6 : 4]; P.dot(g, x + Math.sin(v * 9) * 16 * v, y - 36 - v * v * (P.h * 0.75), i < 6 ? 3 : 2); } g.globalAlpha = 1;
    flame(x + Math.sin(u * 9) * 16 * u, y - 36 - u * u * (P.h * 0.75), e, 1); // 혼불이 위로 날아감 → 몸으로 돌아감
  };
})();
