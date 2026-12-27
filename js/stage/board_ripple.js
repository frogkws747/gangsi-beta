/**
 * 태극 테두리 (board_ripple) — 흑백 물결 그림 4장(잔잔 → 거센 파도)을 박자에 맞춰 부드럽게 섞어 넘긴다
 * 그림 (assets/ui):
 *   fr_liquid1~4.webp : 안쪽 흑백 물 — 1 잔잔 · 2 일렁 · 3 물보라 · 4 거센 파도
 *   fr_static.webp    : 바깥 테두리 + 모서리 태극 (가만히)
 *   fr_wave.webp      : 네 변의 음파 무늬 → 띠마다 선을 기준으로 늘였다 줄였다 (이퀄라이저처럼, 박자에 확 솟음)
 * 움직임: 물 세기 lvl(0~3)을 그림 두 장 사이로 섞어 그림
 *   - 평소엔 1번 근처에서 천천히 숨 쉬듯 일렁
 *   - 박자: 빠르게 2~3번까지 솟았다가 박자 사이에 잔잔하게 가라앉음, 마디 첫 박은 4번까지
 * 쓰기: var rp = GangsiRipple.create(); rp.beat(세기 · 마디 첫 박은 1.6) / rp.draw(ctx, x, y, w, h, dt)
 */
(function () {
  // 원본 그림(1199×1600) 기준 흰 선 자리 · 음파 띠 두께 · 모서리 빼는 길이 (0~1)
  var LINE = { t: 65 / 1600, b: 1536 / 1600, l: 65 / 1199, r: 1133 / 1199 }, BAND = 56 / 1199, CX = 185 / 1199, CY = 185 / 1600;
  var WHITE = "#f3f0ea", BLACK = "#12100e";

  function load(n) { var im = new Image(); im.src = "./assets/ui/fr_" + n + ".webp?v=2"; return im; }
  function ok(im) { return im.complete && im.naturalWidth; }

  function create() {
    var stat = load("static"), wav = load("wave"), liqs = [1, 2, 3, 4].map(function (n) { return load("liquid" + n); });
    var lvl = 0, lvlTo = 0, hold = 0;
    var wo = document.createElement("canvas"), wg = wo.getContext("2d"); // 크기 맞춘 음파
    var LQ = [], SQ = null; // 판 크기에 맞춰 한 번만 줄여 둔 물결 · 테두리 (매 장면 큰 그림을 줄이면 폰이 버벅임)
    function fit(im, pw, ph, old) {
      var k = old || document.createElement("canvas"); k.width = pw; k.height = ph; var q = k.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(im, 0, 0, pw, ph); return k;
    }
    var size = { w: 0, h: 0 }, path = [], drops = [];
    var time = 0, pulse = 0, glow = 0, wob = 0, speed = 0;

    function prepare(pw, ph) {
      if (!ok(wav) || !ok(stat) || !liqs.every(ok)) return false;
      if (size.w === pw && size.h === ph) return true;
      size = { w: pw, h: ph };
      wo.width = pw; wo.height = ph;
      wg.clearRect(0, 0, pw, ph); wg.drawImage(wav, 0, 0, pw, ph);
      LQ = liqs.map(function (im, i) { return fit(im, pw, ph, LQ[i]); }); SQ = fit(stat, pw, ph, SQ);
      // 물방울이 튈 자리: 흰 선 안쪽 둥근 네모 길 [x, y, 안쪽 nx, ny, 길이]
      var m = BAND * pw * 0.55, x0 = LINE.l * pw + m, y0 = LINE.t * ph + m, x1 = LINE.r * pw - m, y1 = LINE.b * ph - m, r = pw * 0.07;
      var sw = x1 - x0 - 2 * r, sh = y1 - y0 - 2 * r, arc = Math.PI * r / 2, P = 2 * (sw + sh) + 4 * arc, N = Math.round(P / 4); // 4px 마다 한 점
      var corner = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
      var sides = [[x0 + r, y0, 1, 0, sw], [x1, y0 + r, 0, 1, sh], [x1 - r, y1, -1, 0, sw], [x0, y1 - r, 0, -1, sh]];
      path = [];
      for (var i = 0; i < N; i++) {
        var d = i / N * P, q = 0;
        for (; q < 4; q++) {
          var S = sides[q];
          if (d <= S[4]) { path.push([S[0] + S[2] * d, S[1] + S[3] * d, -S[3], S[2], i / N * P]); break; }
          d -= S[4];
          if (d <= arc) { var C = corner[q], a = C[2] + d / r; path.push([C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, -Math.cos(a), -Math.sin(a), i / N * P]); break; }
          d -= arc;
        }
      }
      return true;
    }

    function beat(power) {
      power = power || 1;
      pulse = Math.min(2.2, pulse * 0.4 + power);
      glow = Math.max(glow, 0.6 * power);
      wob = Math.min(1.6, wob + 0.7 * power);
      speed = Math.min(3, speed + 1.4 * power);
      lvlTo = Math.max(lvlTo, power >= 1.3 ? 3 : Math.min(1.8, 0.8 + power * 0.7)); hold = 0.06; // 솟을 곳
      // 테두리 안쪽에서 물방울
      for (var i = 0, n = Math.round(5 * power); i < n && path.length; i++) {
        var p = path[Math.floor(Math.random() * path.length)], v = 30 + Math.random() * 60;
        drops.push({ x: p[0] + p[2] * 8, y: p[1] + p[3] * 8, vx: p[2] * v + (Math.random() - 0.5) * 30, vy: p[3] * v - 20, r: 1.2 + Math.random() * 2.2, life: 0, max: 0.5 + Math.random() * 0.4, dark: Math.random() < 0.5 });
      }
      if (drops.length > 80) drops.splice(0, drops.length - 80);
    }

    // 음파 높이: 늘 잔잔하게 꿈틀 + 박자에 확 솟음 (띠 위치 u 마다 다르게 = 이퀄라이저)
    function eq(u, side) {
      var idle = 0.5 + 0.5 * Math.sin(u * 23 + time * 4.3 + side) * Math.sin(u * 7 - time * 2.1);
      var hit = 0.6 + 0.4 * Math.sin(u * 17 + time * 9 + side * 2);
      return Math.min(2.3, 0.45 + 0.4 * idle + pulse * 0.75 * hit);
    }

    function draw(ctx, x, y, w, h, dt) {
      var k = Math.min(2, window.devicePixelRatio || 1); // 화면 해상도 2배까지만 (3배 폰 렉 방지)
      var pw = Math.round(w * k), ph = Math.round(h * k);
      if (!prepare(pw, ph)) return;
      time += dt;
      pulse *= Math.exp(-dt * 4.2);
      glow *= Math.exp(-dt * 6);
      wob *= Math.exp(-dt * 3);
      speed *= Math.exp(-dt * 3.5);
      var STRIP = Math.max(3, Math.round(4 * k)), sx, sy, f;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 / k, 1 / k);
      // 물 세기: 솟을 땐 빠르게, 가라앉을 땐 천천히 — 평소엔 0~0.8 사이 숨쉬기
      var idle = 0.3 + 0.3 * Math.sin(time * 1.3) * Math.sin(time * 0.53 + 1);
      if (hold > 0) hold -= dt; else lvlTo += (idle - lvlTo) * Math.min(1, dt * 6);
      lvl += (lvlTo - lvl) * Math.min(1, dt * (lvlTo > lvl ? 16 : 6));
      var f0 = Math.min(2, Math.floor(lvl)), mix = Math.max(0, Math.min(1, lvl - f0));
      ctx.drawImage(LQ[f0], 0, 0);
      if (mix > 0.01) { ctx.globalAlpha = mix; ctx.drawImage(LQ[f0 + 1], 0, 0); ctx.globalAlpha = 1; }
      ctx.drawImage(SQ, 0, 0); // 바깥 테두리
      // 음파 무늬: 선을 기준으로 띠마다 늘였다 줄였다
      var band = BAND * pw, x0 = CX * pw, x1 = pw - CX * pw, y0 = CY * ph, y1 = ph - CY * ph;
      [[LINE.t * ph, 0], [LINE.b * ph, 1]].forEach(function (L) {   // 윗변 · 아랫변: 세로 띠
        for (sx = x0; sx < x1; sx += STRIP) {
          f = eq(sx / pw, L[1]);
          ctx.drawImage(wo, sx, L[0] - band, STRIP, band * 2, sx, L[0] - band * f, STRIP, band * 2 * f);
        }
      });
      [[LINE.l * pw, 2], [LINE.r * pw, 3]].forEach(function (L) {   // 옆변: 가로 띠
        for (sy = y0; sy < y1; sy += STRIP) {
          f = eq(sy / ph, L[1]);
          ctx.drawImage(wo, L[0] - band, sy, band * 2, STRIP, L[0] - band * f, sy, band * 2 * f, STRIP);
        }
      });
      if (glow > 0.03) { // 박자에 음파가 번쩍
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = glow * 0.5;
        ctx.drawImage(wo, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      // 물방울
      for (var i = drops.length - 1; i >= 0; i--) {
        var d = drops[i];
        d.life += dt;
        if (d.life > d.max) { drops.splice(i, 1); continue; }
        d.vy += 160 * dt; d.x += d.vx * dt * k; d.y += d.vy * dt * k;
        ctx.globalAlpha = Math.max(0, 1 - d.life / d.max);
        ctx.fillStyle = d.dark ? BLACK : WHITE;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r * k, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // 그림 6장을 다 받았는지 (다 받기 전엔 화면에 안 띄움)
    function ready() { return !!(ok(wav) && ok(stat) && liqs.every(ok)); }
    return { beat: beat, draw: draw, ready: ready, pulse: function () { return pulse; } };
  }

  window.GangsiRipple = { create: create };
})();
