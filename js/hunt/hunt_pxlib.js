/**
 * 이계 도트 도구 (hunt_pxlib) — 도트 그림 불러오기 · 도트로 고리/줄/빛 그리기. 장면은 hunt_px.js, 스킬은 hunt_pxart.js
 * - 이계는 작은 화면(q)에 도트 한 칸 = 1 로 그린 뒤 정수배로 키움 → 모든 점의 크기가 같고 가벼움
 * - 그림: assets/pixel/*.webp · 자리표: hunt_pxdata.js
 */
(function () {
  var H = (window.GangsiHunt = window.GangsiHunt || {}), D = window.GangsiPxData, TAU = Math.PI * 2, V = "?v=6", IM = {}, BAG = new Map(), held = 0, ROOM = 15e6, SIL = {}, RAMP = {};
  var B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return v / 16; });
  var P = H.px = { q: null, w: 0, h: 0, ox: 0, oy: 0, U: 1.5, off: false, tick: 0 };

  // ---------- 그림 ----------
  function sheetOf(foe) { return (foe.low ? "lw_" : "ev_") + foe.id + "_foe"; }
  function petOf(p) { var m = /chars\/(\w+)_portrait/.exec(p.icon); return m ? m[1] + "_pet" : ""; }
  function img(n) { var i = IM[n]; if (!i) { i = IM[n] = new Image(); i.src = "./assets/pixel/" + n + ".webp" + V; } return i; }
  function good(n) { var i = IM[n]; return !!(i && i.complete && i.naturalWidth); }
  // 이번 판에 필요한 그림을 부름. 하나라도 없으면 예전 그림으로 (P.on = false)
  P.ready = function (cfg) {
    var a = ["fx", "floor", "land", "sword", "parade", "storm", "evo", "dragon", "ink", "palm", "dagger", "idan", "idan_ki", "gate", sheetOf(cfg.foe)]; if (cfg.foe2) a.push(sheetOf(cfg.foe2));
    (cfg.team || []).forEach(function (t) { a.push("lw_" + t.id + "_mini"); }); cfg.party.forEach(function (p) { p.px = petOf(p); a.push(p.px); });
    SIL = {}; BAG.clear(); held = 0; P.on = false;
    if (P.off || a.some(function (n) { return ["fx", "floor", "land", "sword", "parade", "storm", "evo", "dragon", "ink", "palm", "dagger"].indexOf(n) < 0 && !D.chars[n]; })) return Promise.resolve();
    return Promise.all(a.concat(window.GangsiRoomData && GangsiRoomData[cfg.foe.id] ? ["room_" + cfg.foe.id] : []).map(function (n) { var m = img(n); return m.complete ? 0 : new Promise(function (ok) { m.addEventListener("load", ok); m.addEventListener("error", ok); }); })).then(function () {
      return Promise.all(a.map(function (n) { return good(n) && IM[n].decode ? IM[n].decode().catch(function () {}) : 0; }));
    }).then(function () { P.on = a.every(good); if (P.on) { warm(cfg); P.land.warm(Object.assign({}, cfg.st, { foe: cfg.foe })); } a.forEach(function (n) { if (!good(n)) delete IM[n]; }); });
  };
  function warm(cfg) { // 적의 밝힌 그림 · 번쩍임 그림을 싸우기 전에 만들어 둠 (싸우다 만들면 멈칫함)
    [sheetOf(cfg.foe)].concat(cfg.foe2 ? [sheetOf(cfg.foe2)] : [], (cfg.team || []).map(function (t) { return "lw_" + t.id + "_mini"; })).forEach(function (n) { lit(n); ["#fff", "#ffe7a0", "#7fdcff", "#ff7a30"].forEach(function (c) { sil(n, c); }); }); sil(sheetOf(cfg.foe), "#24060f"); sil(sheetOf(cfg.foe), "#ff3a2a"); // 봉인 대장의 그늘
  }
  P.img = img; P.sheetOf = sheetOf; P.sil = sil; P.lit = lit;
  function cnv(w, h) { var k = document.createElement("canvas"); k.width = Math.max(1, w); k.height = Math.max(1, h); return k; }
  // 한 번 그려 두고 다시 쓰는 그림
  P.paint = function (key, w, h, fn) {
    var k = BAG.get(key); if (k) { k.at = P.tick; return k; }
    if (BAG.size >= 1800 || BAG.size > 300 && held > ROOM) tidy();
    k = cnv(w, h); k.at = P.tick; held += k.width * k.height; fn(k.getContext("2d"), k); BAG.set(key, k); return k;
  };
  function tidy() { // 오래 안 쓴 것부터 다섯에 하나를 버림. 작은 그림은 많이 가지고 있어도 됨
    Array.from(BAG).sort(function (a, b) { return a[1].at - b[1].at; }).slice(0, Math.ceil(BAG.size / 5)).forEach(function (o) { held -= o[1].width * o[1].height; BAG.delete(o[0]); });
  }
  function sil(n, c) { // 한 색으로 칠한 그림자 (번쩍임 · 얼음 · 불)
    var key = n + c; if (SIL[key]) return SIL[key];
    var im = img(n), k = cnv(im.naturalWidth, im.naturalHeight), t = k.getContext("2d"); t.drawImage(im, 0, 0); t.globalCompositeOperation = "source-in"; t.fillStyle = c; t.fillRect(0, 0, k.width, k.height); return (SIL[key] = k);
  }
  function lit(n) { // 바닥에 묻히지 않게 밝힌 그림: 어두운 원귀일수록 더 밝게, 원래 밝은 원귀는 그대로
    var key = n + "+", im, k, t, d, i, v = 0, a = 0; if (SIL[key]) return SIL[key]; im = img(n); k = cnv(24, 24); t = k.getContext("2d"); t.drawImage(im, 0, 0, 24, 24); d = t.getImageData(0, 0, 24, 24).data;
    for (i = 0; i < d.length; i += 4) { v += (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * d[i + 3]; a += d[i + 3]; } v = a ? v / a : 128;
    k = cnv(im.naturalWidth, im.naturalHeight); t = k.getContext("2d"); t.drawImage(im, 0, 0); t.globalCompositeOperation = "lighter"; t.globalAlpha = Math.max(0, Math.min(0.55, (125 - v) / 110)); t.drawImage(im, 0, 0); return (SIL[key] = k);
  }
  // 색 하나 → 어두운 테두리부터 하얀 심지까지 일곱 색
  P.ramp = function (c) {
    if (RAMP[c]) return RAMP[c]; var v = c.split(",").map(Number);
    return (RAMP[c] = [[0.16, 0], [0.42, 0], [0.72, 0], [1, 0], [1, 0.45], [1, 0.8], [1, 1]].map(function (k) { return "rgb(" + v.map(function (x) { return Math.round(x * k[0] * (1 - k[1]) + 255 * k[1]); }).join(",") + ")"; }));
  };

  // 인물: 발 가운데가 (x, y). o = { flip, sx, sy, c: 한 색, rot }
  P.chr = function (sheet, name, x, y, o) {
    var r = D.chars[sheet][name], q = P.q; if (!r) return; o = o || {};
    var w = Math.max(1, Math.round(r[2] * (o.sx || 1))), h = Math.max(1, Math.round(r[3] * (o.sy || 1))), ax = Math.round((o.flip ? r[2] - r[4] : r[4]) * w / r[2]), im = o.c ? sil(sheet, o.c) : o.lit ? lit(sheet) : img(sheet);
    if (!o.flip && !o.rot) { q.drawImage(im, r[0], r[1], r[2], r[3], x - ax, y - h, w, h); return; }
    q.save(); q.translate(x, y); if (o.rot) q.rotate(o.rot); if (o.flip) q.scale(-1, 1); q.drawImage(im, r[0], r[1], r[2], r[3], o.flip ? ax - w : -ax, -h, w, h); q.restore();
  };
  P.has = function (sheet, name) { return !!(D.chars[sheet] && D.chars[sheet][name]); };
  // 효과: 칸 가운데(foot = 칸 바닥)가 (x, y). u = 0~1 진행 · 또는 i = 몇째 칸(되풀이)
  P.fx = function (name, i, x, y, foot, z, flip) {
    var d = D.fx[name], r = d[2][i], q = P.q; if (!r) return; z = z || 1;
    if (flip) { q.save(); q.translate(x, y); q.scale(-1, 1); q.drawImage(img("fx"), r[0], r[1], r[2], r[3], Math.round((r[4] - d[0] / 2) * z), Math.round((r[5] - d[1] / 2) * z), Math.round(r[2] * z), Math.round(r[3] * z)); q.restore(); return; }
    q.drawImage(img("fx"), r[0], r[1], r[2], r[3], x + Math.round((r[4] - d[0] / 2) * z), y + Math.round((r[5] - (foot ? d[1] : d[1] / 2)) * z), Math.round(r[2] * z), Math.round(r[3] * z));
  };
  P.at = function (name, u) { return Math.min(D.fx[name][2].length - 1, Math.floor(u * D.fx[name][2].length)); }; // 한 번 지나가는 것
  P.loop = function (name, t, fps) { var n = D.fx[name][2].length; return ((Math.floor(t * fps) % n) + n) % n; }; // 되풀이 (t 가 음수여도)

  // ---------- 도트로 그리는 것 ----------
  P.dot = function (g, x, y, s) { g.fillRect(Math.floor(x), Math.floor(y), s || 1, s || 1); };
  P.line = function (g, x0, y0, x1, y1, w) {
    var dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), o = ((w || 1) - 1) / 2, i, flat = Math.abs(dx) >= Math.abs(dy), x, y, a, b, c; w = w || 1;
    for (i = 0; i <= n + 1; i++) { // 같은 줄에 이어지는 점은 막대 하나로 (그리기 명령을 줄임)
      if (i <= n) { x = Math.round(x0 + dx * i / n - o); y = Math.round(y0 + dy * i / n - o); if (i && (flat ? y : x) === c) { b = flat ? x : y; continue; } }
      if (i) { if (flat) g.fillRect(Math.min(a, b), c, Math.abs(b - a) + w, w); else g.fillRect(c, Math.min(a, b), w, Math.abs(b - a) + w); } a = b = flat ? x : y; c = flat ? y : x;
    }
  };
  // 납작한 고리: 반지름 r0 ~ r1 (r0 = 0 이면 꽉 찬 원)
  P.ring = function (g, cx, cy, r0, r1, sy) {
    if (r1 <= 0) return; r0 = Math.max(0, r0); var H1 = Math.ceil(r1 * sy), y;
    for (y = -H1; y < H1; y++) {
      var v = (y + 0.5) / sy, a = r1 * r1 - v * v; if (a <= 0) continue; var x1 = Math.round(Math.sqrt(a)), b = r0 * r0 - v * v, x0 = b > 0 ? Math.round(Math.sqrt(b)) : 0;
      if (x1 <= x0) { if (!r0 || b <= 0) continue; x1 = x0 + 1; }
      if (!x0) g.fillRect(cx - x1, cy + y, x1 * 2, 1); else { g.fillRect(cx + x0, cy + y, x1 - x0, 1); g.fillRect(cx - x1, cy + y, x1 - x0, 1); }
    }
  };
  // 점점이 번지는 빛 (계단처럼 네 단계)
  P.glow = function (c, r, sy) {
    r = Math.max(3, Math.round(r / 3) * 3); sy = sy || 1;
    return P.paint("glow" + c + "/" + r + "/" + sy, r * 2, Math.ceil(r * sy) * 2, function (g, k) {
      var w = k.width, h = k.height, I = g.createImageData(w, h), d = new Uint32Array(I.data.buffer), v = new Uint8ClampedArray(c.split(",").map(Number)), rgb = v[0] | v[1] << 8 | v[2] << 16, T = [0, 1, 2, 3, 4].map(function (n) { return (rgb | n * 63 << 24) >>> 0; }), x, y, a, m, e, i, n, o;
      for (y = 0; y < h; y++) { // 좌우가 같으므로 반만 셈
        a = (y + 0.5 - h / 2) / sy; e = (y & 3) * 4; i = y * w; for (x = r - 1; x >= 0; x--) { n = r - x - 0.5; m = 1 - Math.sqrt(n * n + a * a) / r; if (m <= 0) break; m *= 4.4; o = m * 16; if (Math.abs(o - Math.round(o)) < 1e-7) m = (1 - Math.hypot(n, a) / r) * 4.4; n = Math.floor(m + B4[e + (x & 3)]); d[i + x] = T[n > 4 ? 4 : n]; n = w - 1 - x; d[i + n] = T[Math.min(4, Math.floor(m + B4[e + (n & 3)]))]; }
      }
      g.putImageData(I, 0, 0);
    });
  };
  P.light = function (c, x, y, r, a, sy) { var k = P.glow(c, r, sy), q = P.q; q.globalCompositeOperation = "lighter"; q.globalAlpha = a; q.drawImage(k, x - (k.width >> 1), y - (k.height >> 1)); q.globalAlpha = 1; q.globalCompositeOperation = "source-over"; };
  P.shadow = function (x, y, r) { var k = P.paint("sh" + r, r * 2 + 2, r + 2, function (g, k2) { g.fillStyle = "#05030c"; P.ring(g, r + 1, k2.height >> 1, 0, r, 0.38); }); P.q.globalAlpha = 0.5; P.q.drawImage(k, x - r - 1, y - (k.height >> 1)); P.q.globalAlpha = 1; };
  // 여덟 괘 고리: 가운데에서 r 떨어진 곳에 괘를 하나씩 (rot 만큼 돌려서)
  var G8 = [7, 3, 5, 1, 0, 4, 2, 6];
  P.gua = function (g, cx, cy, r, gap, len, rot, sy, w) {
    for (var k = 0; k < 8; k++) { var t = k / 8 * TAU + rot, c = Math.cos(t), s = Math.sin(t); for (var j = 0; j < 3; j++) {
      var x = cx + c * (r + j * gap), y = cy + s * (r + j * gap) * sy, tx = -s, ty = c * sy, m = len * 0.3;
      if (G8[k] >> j & 1) P.line(g, x - tx * len, y - ty * len, x + tx * len, y + ty * len, w); else { P.line(g, x - tx * len, y - ty * len, x - tx * m, y - ty * m, w); P.line(g, x + tx * m, y + ty * m, x + tx * len, y + ty * len, w); }
    } }
  };
  P.taeguk = function (g, cx, cy, r, rot, a, b, sy) {
    var c = Math.cos(rot), s = Math.sin(rot), h = Math.ceil(r * sy), x, y;
    for (y = -h; y < h; y++) { var from = null, last = 0; for (x = -Math.ceil(r); x <= Math.ceil(r); x++) {
      var px = x + 0.5, py = (y + 0.5) / sy, on = 0;
      if (px * px + py * py < r * r) { var u = px * c + py * s, v = -px * s + py * c, w = v < 0, d1 = Math.hypot(u - r / 2, v), d2 = Math.hypot(u + r / 2, v); if (d1 < r / 2) w = true; if (d2 < r / 2) w = false; if (d1 < r * 0.15) w = false; if (d2 < r * 0.15) w = true; on = w ? 1 : 2; }
      if (on !== last) { if (last) { g.fillStyle = last === 1 ? a : b; g.fillRect(cx + from, cy + y, x - from, 1); } from = x; last = on; }
    } }
  };
})();
