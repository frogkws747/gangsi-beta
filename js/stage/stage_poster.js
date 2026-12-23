/**
 * 포스터 펼침 연출 (stage_poster) — 장면 종류 { poster: {...} } 를 그린다 (stage_scenery.js 가 부름)
 * 1) 하얀 수묵 배경이 먹이 번지듯 나타남
 * 2) 포스터에서 오려 낸 화랑 · 그림자 닌자 · 부적 조각들이 가운데부터 바깥으로, 반 박자에 맞춰 하나씩 "톡" 튀어나옴
 *    (나올 때 먹물 방울 + 고리) → 나온 뒤엔 각자 박자에 맞춰 폴짝 · 닌자는 좌우로 스르륵 · 부적은 팔랑
 * 3) 로고 직전: 모두 가운데로 살짝 빨려 들고 붉은 기운이 모임 → 로고가 크게 떨어져 "쾅" (번쩍 · 흔들림 · 충격파 · 부적 폭발)
 *    → 로고는 박자에 숨쉬고 두 마디마다 빛이 스침
 * 그림: bg(빈 수묵) · atlas(오려 낸 조각 모음) · logo(로고만). 조각 자리는 parts 에 포스터 원래 좌표로 들어 있음
 *   parts 한 줄 = [atlas x, y, w, h, 포스터 x, y, w, h, 종류(0 화랑 · 1 닌자 · 2 부적)] — 가운데에서 가까운 순서
 * stage_scenery.js 전에 불러온다.
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var PW = 1200, PH = 1600; // 포스터 원래 크기

  function pic(src) {
    var o = { img: new Image(), ready: false, src: src };
    o.img.onload = function () { o.ready = true; };
    return o;
  }
  function clamp(k) { return Math.max(0, Math.min(1, k)); }
  function ease(k) { k = clamp(k); return 1 - Math.pow(1 - k, 3); }
  function backOut(k) { k = clamp(k); var c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }

  // 장면 준비: 그림 불러오기 + 조각마다 튀어나올 시각(반 박자에 맞춤)
  function prepare(sc, song) {
    var P = sc.poster;
    if (P._ready) return P;
    P._ready = true;
    P.bgPic = pic(P.bg);
    P.atlasPic = pic(P.atlas);
    P.logoPic = pic(P.logo);
    var half = 60 / song.bpm / 2, n = P.parts.length;
    P.pops = P.parts.map(function (p, k) {
      var t = P.popFrom + (P.popTo - P.popFrom) * (n > 1 ? k / (n - 1) : 0);
      return song.firstBeatSec + Math.round((t - song.firstBeatSec) / half) * half;
    });
    return P;
  }
  function load(sc, song) {
    var P = prepare(sc, song);
    [P.bgPic, P.atlasPic, P.logoPic].forEach(function (p) { if (!p.img.src) p.img.src = p.src; });
  }

  // 화면 칸에 포스터 자리 잡기: 조각 크기는 포스터가 칸에 들어가는 크기, 자리는 칸을 더 넓게 써서 펼침
  function frame(x0, w, h) {
    var s = Math.min(w / PW, h / PH);
    var sx = Math.min(w * 0.98 / PW, s * 1.6), sy = Math.min(h * 0.9 / PH, s * 1.6);
    return { s: s * 1.06, sx: sx, sy: sy, ox: x0 + w / 2 - (PW / 2) * sx, oy: h * 0.5 - (PH / 2) * sy };
  }

  function bgCover(ctx, im, x0, w, h, zoom, alpha) {
    var k = Math.max(w / im.width, h / im.height) * zoom;
    ctx.globalAlpha = alpha;
    ctx.drawImage(im, x0 + (w - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k);
  }

  // 나올 때 먹물 방울 + 고리
  function popBurst(ctx, x, y, r, p, kind, seed) {
    var k = p / 1.4;
    if (k >= 1) return;
    ctx.globalAlpha = (1 - k) * 0.85;
    ctx.fillStyle = "#120b0b";
    for (var d = 0; d < 8; d++) {
      var a = seed + d * 0.785, dist = r * (0.7 + ease(k * 2) * (0.9 + ((d * 7) % 5) / 6));
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * dist, y + Math.sin(a) * dist, r * (0.05 + ((d * 3) % 4) / 50) * (1 - k * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = (1 - k) * 0.7;
    ctx.strokeStyle = kind === 1 ? "#1a1010" : "#f2b632";
    ctx.lineWidth = Math.max(1, r * 0.06 * (1 - k));
    ctx.beginPath();
    ctx.arc(x, y, r * (0.5 + ease(k) * 0.9), 0, Math.PI * 2);
    ctx.stroke();
  }

  // t = 곡 시간, bounce = 박자 숨(0~1), side = 가로 화면 부적판 쪽(배경만)
  function draw(ctx, sc, t, x0, w, h, zoom, alpha, bounce, side, song) {
    var P = prepare(sc, song);
    var e = t - sc.from;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#f3efe6";
    ctx.fillRect(x0, 0, w, h);
    // 1) 먹 번짐: 크게 흐릿하게 → 제자리
    if (P.bgPic.ready) bgCover(ctx, P.bgPic.img, x0, w, h, zoom * (1 + 0.14 * (1 - ease(e / 1.4))), alpha * ease(e / 0.9));
    if (side || !P.atlasPic.ready) return;

    var F = frame(x0, w, h), beat = 60 / song.bpm, bp = (t - song.firstBeatSec) / beat;
    var bi = Math.floor(bp), bf = bp - bi;
    var Lt = t - P.logoAt;
    // 로고 가운데: 세로 화면은 부적판(화면 가운데)에 가리지 않게 위쪽 빈 곳에
    // (부적판이 옆 칸에 따로 있으면 = 가로/넓은 화면 → 정중앙)
    var VW = ctx.canvas.clientWidth || window.innerWidth;
    var overPad = VW - w <= 40 && h > w * 1.2;
    var cx = F.ox + 611 * F.sx, cy = overPad ? h * 0.3 : h * 0.5;
    S.posterFx.logoY = overPad ? 0.3 : 0.5;
    // 로고 직전 빨려 듦 → 쾅 하고 밀려남
    var pull = Lt < 0 && Lt > -0.5 ? -0.06 * ease((Lt + 0.5) / 0.5) : Lt >= 0 ? 0.08 * Math.exp(-Lt * 5) : 0;

    var im = P.atlasPic.img;
    for (var k = 0; k < P.parts.length; k++) {
      var q = P.parts[k], p = (t - P.pops[k]) / 0.3;
      if (p < 0) continue;
      var kind = q[8];
      var dw = q[6] * F.s, dh = q[7] * F.s;
      var px = F.ox + (q[4] + q[6] / 2) * F.sx, py = F.oy + (q[5] + q[7] / 2) * F.sy;
      px = cx + (px - cx) * (1 + pull);
      py = cy + (py - cy) * (1 + pull);
      var sc0 = 0.25 + 0.75 * backOut(p), rot = (((k * 37) % 7) - 3) * 0.09 * (1 - ease(p));
      // 나온 뒤 움직임
      var settled = clamp(p - 1);
      if (kind === 0) { // 화랑: 번갈아 박자에 폴짝
        var hop = (bi + k) % 2 === 0 ? Math.pow(1 - bf, 3) : 0;
        py -= hop * dh * 0.07 * settled;
        rot += Math.sin(t * 2.4 + k) * 0.035 * settled;
      } else if (kind === 1) { // 닌자: 좌우로 스르륵, 박자에 깜빡
        px += Math.sin(t * 2.2 + k * 1.7) * dw * 0.05 * settled;
        rot += Math.sin(t * 2.2 + k) * 0.05 * settled;
      } else { // 부적: 팔랑
        rot += Math.sin(t * 3 + k) * 0.22 * settled;
        py += Math.sin(t * 2 + k) * dh * 0.08 * settled;
      }
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.scale(sc0, sc0);
      ctx.globalAlpha = alpha * clamp(p * 4) * (kind === 1 ? 0.88 + 0.12 * Math.cos(bf * Math.PI * 2) : 1);
      ctx.drawImage(im, q[0], q[1], q[2], q[3], -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      if (p < 1.4) popBurst(ctx, px, py, Math.max(dw, dh) * 0.55, p, kind, k * 1.3);
    }

    // 2) 로고
    if (!P.logoPic.ready || Lt < -0.6) return;
    var lw = Math.min(1084 * F.s * 1.04, w * 0.96), lh = lw * (P.logoPic.img.height / P.logoPic.img.width);
    if (Lt < 0) { // 붉은 기운이 가운데로 모임
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, lw * 0.6);
      var a0 = ease((Lt + 0.6) / 0.6);
      g.addColorStop(0, "rgba(255,70,40," + (0.55 * a0).toFixed(3) + ")");
      g.addColorStop(1, "rgba(255,70,40,0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fillRect(x0, 0, w, h);
      return;
    }
    // 로고 뒤 빛
    var glow = ctx.createRadialGradient(cx, cy, lw * 0.1, cx, cy, lw * 0.75);
    glow.addColorStop(0, "rgba(255,190,80," + (0.35 + 0.3 * bounce).toFixed(3) + ")");
    glow.addColorStop(1, "rgba(255,90,40,0)");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = glow;
    ctx.fillRect(x0, 0, w, h);
    // 충격파 고리
    if (Lt < 0.7) {
      var rk = ease(Lt / 0.7);
      ctx.globalAlpha = (1 - rk) * 0.9;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 14 * (1 - rk) + 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, lw * (0.3 + rk * 0.9), lh * (0.3 + rk * 1.4), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    var z = Lt < 0.16 ? 2.8 - 1.8 * Math.pow(Lt / 0.16, 2) : 1 + 0.07 * Math.exp(-(Lt - 0.16) * 7) * Math.cos((Lt - 0.16) * 28);
    z *= 1 + 0.03 * bounce;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Lt < 0.16 ? -0.12 * (1 - Lt / 0.16) : 0);
    ctx.scale(z, z);
    ctx.globalAlpha = alpha * clamp(Lt / 0.08 + 0.3);
    ctx.drawImage(P.logoPic.img, -lw / 2, -lh / 2, lw, lh);
    // 두 마디마다 빛이 스침
    var bar2 = beat * song.beatsPerBar * 2, sh = 1 - (Lt % bar2) / 0.45;
    if (sh > 0 || bounce > 0.6) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha * Math.max(0.18 * Math.max(0, bounce - 0.6) / 0.4, 0.45 * Math.max(0, sh));
      ctx.drawImage(P.logoPic.img, -lw / 2, -lh / 2, lw, lh);
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  S.posterFx = { load: load, draw: draw, prepare: prepare };
})();
