/**
 * 명상수련 빛 그림 도구 (hunt_vfx) — 벼락(hunt_thunder) · 여래신장(hunt_palmfx)이 함께 씀
 * - 밝기(0~6)를 칸마다 쌓은 뒤 여섯 단계 색으로 바꿔 점 그림 한 장을 만듦. 한 번 만들어 두고 찍기만 하므로 가벼움
 */
(function () {
  var H = window.GangsiHunt, P = H.px, V = (H.vfx = {}), B4 = V.B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return v / 16; });
  V.dice = function (s) { s = s * 7919 + 13; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }; // 놀이의 무작위와 따로
  V.field = function (w, h) { return { w: w, h: h, a: new Float32Array(w * h), p: new Float32Array(w * h) }; }; // a 밝기 · p 둘째 색으로 기우는 정도
  function set(F, x, y, v, p) { if (x < 0 || y < 0 || x >= F.w || y >= F.h) return; var k = y * F.w + x; if (v > F.a[k]) { F.a[k] = v; if (p !== undefined) F.p[k] = p; } }
  V.set = set;
  V.stamp = function (F, x, y, r, v, out, edge) { // 가운데는 v, 둘레 out 까지 edge 에서 0 으로 옅어짐 (겹치면 밝은 쪽)
    var R = Math.ceil(out), i, j, d; x = Math.round(x); y = Math.round(y); for (j = -R; j <= R; j++) for (i = -R; i <= R; i++) { d = Math.sqrt(i * i + j * j); set(F, x + i, y + j, d <= r ? v : d < out ? edge * (1 - (d - r) / (out - r)) : 0); }
  };
  V.jag = function jag(a, b, amp, R, out) { // 두 점 사이를 들쭉날쭉하게
    var m, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 7) { out.push(b); return; }
    m = [(a[0] + b[0]) / 2 - (b[1] - a[1]) / l * (R() - 0.5) * amp, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * (R() - 0.5) * amp]; jag(a, m, amp * 0.56, R, out); jag(m, b, amp * 0.56, R, out);
  };
  V.trace = function (F, L, r, v, haze) { // 길을 따라 찍음. haze = 둘레에 번지는 기운
    for (var i = 1; i < L.length; i++) { var a = L[i - 1], b = L[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))), k, x, y; for (k = 0; k <= n; k++) { x = a[0] + (b[0] - a[0]) * k / n; y = a[1] + (b[1] - a[1]) * k / n; V.stamp(F, x, y, r, v, r + 1.6, v * 0.8); if (haze && k % 5 === 0) V.stamp(F, x, y, 1, haze, haze * 7, haze); } }
  };
  V.spike = function (F, cx, cy, a, r0, r1, w, v, o) { // 뾰족한 빛살: 뿌리가 굵고 끝이 바늘처럼 가늚. o = { sy: 바닥에 눕힌 정도, p: 둘째 색, bend: 휘는 정도 }
    o = o || {}; var sy = o.sy || 1, c, s, k, j, t, z; for (k = r0; k < r1; k += 0.5) { t = (k - r0) / (r1 - r0); c = Math.cos(a + (o.bend || 0) * t); s = Math.sin(a + (o.bend || 0) * t); z = w * (1 - t) * (0.5 + 0.5 * (sy < 1 ? Math.abs(c) : 1)); for (j = -Math.ceil(z); j <= Math.ceil(z); j++) set(F, Math.round(cx + c * k - (sy < 1 ? 0 : s * j)), Math.round(cy + s * sy * k + (sy < 1 ? j * 0.6 : c * j)), v * Math.pow(1 - t, 0.7) * (1 - 0.5 * Math.abs(j) / (z + 0.6)), (o.p || 0) * (1 - t * 0.5)); }
  };
  V.line = function (F, cx, cy, len, v) { // 긴 가로 빛줄
    for (var x = -len; x <= len; x++) { var a = 1 - Math.abs(x) / len, k = a > 0.7 ? 1 : 0, y; for (y = -k; y <= k; y++) set(F, cx + x, cy + y, (y ? v * 0.57 : v) * Math.pow(a, 0.5), 0); }
  };
  V.dome = function (F, cx, cy, rx, ry, v) { for (var y = -ry; y < 2; y++) for (var x = -rx; x <= rx; x++) { var a = Math.hypot(x / rx, y / ry); if (a < 1) set(F, cx + x, cy + y, v * Math.pow(1 - a, 0.8)); } }; // 바닥에서 피어오르는 기운
  V.bake = function (F, g, A, B, fade) { // 밝기 → 여섯 단계 점 그림 (단계 사이는 바둑판처럼). A 기본 색 · B 둘째 색 · fade = 위쪽 끝이 옅어지는 길이
    var I = g.createImageData(F.w, F.h), d = new Uint32Array(I.data.buffer), x, y, i = 0, l, c, v, x0 = F.w, y0 = F.h, x1 = -1, y1 = -1; for (y = 0; y < F.h; y++) for (x = 0; x < F.w; x++, i++) { v = F.a[i]; if (!v) continue; if (fade && y < fade) v *= y / fade; l = Math.min(6, Math.floor(v + B4[(y & 3) << 2 | x & 3] * 0.96)); if (l < 1) continue; c = (B && F.p[i] > B4[(x & 3) << 2 | y & 3] ? B : A)[l]; if (!c) continue; d[i] = (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } g.putImageData(I, 0, 0); g.canvas.box = [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; // 점이 있는 네모만 찍음
  };
  V.put = function (k, x, y, cx, cy, flip, a, add) { // 가운데(cx, cy)를 (x, y)에 맞춰 찍음. add = 빛처럼 더하기
    var g = P.q, b = k.box || [0, 0, k.width, k.height], X = flip ? x + cx - b[0] - b[2] : x - cx + b[0], Y = y - cy + b[1]; if (!(a > 0) || b[2] < 1 || b[3] < 1 || X >= P.w || Y >= P.h || X + b[2] <= 0 || Y + b[3] <= 0) return; g.globalAlpha = Math.min(1, a); if (add) g.globalCompositeOperation = "lighter"; if (flip) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(k, b[0], b[1], b[2], b[3], b[0] - cx, Y - y, b[2], b[3]); g.restore(); } else g.drawImage(k, b[0], b[1], b[2], b[3], X, Y, b[2], b[3]); if (add) g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  };
})();
