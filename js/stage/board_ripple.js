/**
 * 태극 테두리 (board_ripple) — 바깥 테두리는 가만히, 안쪽 먹물 굴곡은 물처럼 일렁, 음파 무늬는 박자에 맞춰 튄다
 * 그림 세 겹 (assets/ui):
 *   fr_static.webp : 바깥 테두리 + 모서리 태극 (움직이지 않음)
 *   fr_liquid.webp : 안쪽 흑백 먹물 — 픽셀마다 밀린 만큼 옮겨 그린다 (그물 꼭짓점의 밀림을 부드럽게 이어서, 이음선 없음).
 *                    먹물 끝이 2~4초 주기로 테두리를 따라 크게 넘실대며 흐르고 (테두리에 붙은 쪽은 덜, 끝은 더),
 *                    박자에는 용수철처럼 한 번 몽글 밀려 들어왔다 천천히 돌아간다.
 *   fr_wave.webp   : 네 변의 음파 무늬 → 띠마다 선을 기준으로 늘였다 줄였다 (이퀄라이저처럼, 박자에 확 솟음)
 * + 박자마다 안쪽 가장자리에서 먹 연기가 피어오른다.
 * 쓰기: var rp = GangsiRipple.create(); rp.beat(세기 · 마디 첫 박은 1.6) / rp.draw(ctx, x, y, w, h, dt)
 */
(function () {
  // 원본 그림(1199×1600) 기준 흰 선 자리 · 음파 띠 두께 · 모서리 빼는 길이 (0~1)
  var LINE = { t: 65 / 1600, b: 1536 / 1600, l: 65 / 1199, r: 1133 / 1199 }, BAND = 56 / 1199, CX = 185 / 1199, CY = 185 / 1600;

  function load(n) { var im = new Image(); im.src = "./assets/ui/fr_" + n + ".webp?v=1"; return im; }
  function ok(im) { return im.complete && im.naturalWidth; }

  function create() {
    var stat = load("static"), wav = load("wave"), liq = load("liquid");
    var wo = document.createElement("canvas"), wg = wo.getContext("2d");   // 크기 맞춘 음파
    var lo = document.createElement("canvas"), lg = lo.getContext("2d");   // 먹물 원본 (RW×RH)
    var out = document.createElement("canvas"), og = out.getContext("2d"); // 휘어진 먹물
    var RW = 360, RH = 480, src = null, img = null, todo = null, disp = null, flip = 0;
    var size = { w: 0, h: 0 }, edge = [], smoke = [];
    var time = 0, pulse = 0, glow = 0, sw = 0, swV = 0;
    var GX = 16, GY = 20; // 그물 칸 수

    function prepare(w, h, k) {
      if (!ok(wav) || !ok(stat) || !ok(liq)) return false;
      var pw = Math.round(w * k), ph = Math.round(h * k);
      if (size.w === pw && size.h === ph) return true;
      size = { w: pw, h: ph };
      wo.width = pw; wo.height = ph;
      wg.clearRect(0, 0, pw, ph); wg.drawImage(wav, 0, 0, pw, ph);
      if (!src) {
        lo.width = out.width = RW; lo.height = out.height = RH;
        lg.drawImage(liq, 0, 0, RW, RH);
        src = lg.getImageData(0, 0, RW, RH).data;
        img = og.createImageData(RW, RH);
        disp = new Float32Array((GX + 1) * (GY + 1) * 2);
        // 먹물이 닿을 수 있는 픽셀만 (먹물 주변으로 넉넉히 넓힌 자리)
        // 가로로 넓히고 → 세로로 넓히기 (누적 합으로 빠르게)
        var R = Math.round(RW * 0.07), H1 = new Uint8Array(RW * RH), x, y, c, list = [];
        for (y = 0; y < RH; y++) { c = 0;
          for (x = -R; x < RW; x++) {
            if (x + R < RW && src[(y * RW + x + R) * 4 + 3] > 4) c++;
            if (x - R - 1 >= 0 && src[(y * RW + x - R - 1) * 4 + 3] > 4) c--;
            if (x >= 0 && c > 0) H1[y * RW + x] = 1;
          } }
        for (x = 0; x < RW; x++) { c = 0;
          for (y = -R; y < RH; y++) {
            if (y + R < RH && H1[(y + R) * RW + x]) c++;
            if (y - R - 1 >= 0 && H1[(y - R - 1) * RW + x]) c--;
            if (y >= 0 && c > 0) list.push(y * RW + x);
          } }
        list.sort(function (p, q) { return p - q; });
        todo = new Uint32Array(list);
      }
      var d = src; pw = RW; ph = RH; var x, y; // 연기 자리는 원본 해상도로 계산
      // 연기가 피어오를 자리: 먹물 안쪽 끝(불투명 → 투명)
      edge = [];
      var st = Math.max(4, Math.round(pw / 90));
      for (y = st; y < ph - st; y += st) for (x = st; x < pw - st; x += st) {
        if (d[(y * pw + x) * 4 + 3] < 200) continue;
        var vx = pw / 2 - x, vy = ph / 2 - y, l = Math.hypot(vx, vy) || 1, ix = Math.round(x + vx / l * st * 1.5), iy = Math.round(y + vy / l * st * 1.5);
        if (d[(iy * pw + ix) * 4 + 3] < 60) edge.push([x / pw, y / ph, vx / l, vy / l]);
      }
      return true;
    }

    // 그물 꼭짓점(u,v 0~1)이 지금 어디로 밀려 있는지 (화면 px)
    function bend(u, v, pw, ph) {
      var px = u * pw, py = v * ph;
      var dl = Math.min(u - LINE.l, LINE.r - u) * pw, dt = Math.min(v - LINE.t, LINE.b - v) * ph, dd = Math.max(0, Math.min(dl, dt));
      var reach = Math.min(1, dd / (pw * 0.05)) * Math.max(0, 1 - dd / (pw * 0.42)) * 1.6; // 선 근처 0 → 먹물 끝에서 최대 → 한가운데 0
      if (reach <= 0) return [px, py];
      var cx = pw / 2, cy = ph / 2, ax = (px - cx) / pw, ay = (py - cy) / ph, al = Math.hypot(ax, ay) || 1;
      var nx = -ax / al, ny = -ay / al, tx = -ny, ty = nx;  // 안쪽 방향 · 테두리 따라 도는 방향
      var th = Math.atan2(ay, ax);
      var slosh = Math.sin(th * 3 - time * 1.7) * 0.6 + Math.sin(th * 5 + time * 1.1 + 1.3) * 0.4; // 테두리 따라 흘러가는 큰 물결
      var push = slosh * 0.022 + sw * 0.05 * (0.75 + 0.25 * Math.sin(th * 4 + time));             // 안쪽으로 밀림 (박자 = 용수철)
      var drift = Math.sin(th * 2 - time * 0.9 + dd / pw * 6) * 0.02;                                 // 테두리 따라 미끄러짐
      return [px + (nx * push + tx * drift) * pw * reach, py + (ny * push + ty * drift) * pw * reach];
    }

    // 픽셀마다: 그 자리에 올 먹물을 (밀린 만큼 거꾸로) 원본에서 집어 옴 — 겹이음 없음
    function warp() {
      var i, j, n = 0, G1 = GX + 1;
      for (j = 0; j <= GY; j++) for (i = 0; i <= GX; i++, n += 2) {
        var p = bend(i / GX, j / GY, RW, RH);
        disp[n] = p[0] - i / GX * RW; disp[n + 1] = p[1] - j / GY * RH;
      }
      var o = img.data, cw = RW / GX, chh = RH / GY;
      for (var t = 0; t < todo.length; t++) {
        var q = todo[t], x = q % RW, y = (q - x) / RW;
        var fx = x / cw, fy = y / chh, ci = fx | 0, cj = fy | 0; if (ci >= GX) ci = GX - 1; if (cj >= GY) cj = GY - 1;
        var ax = fx - ci, ay = fy - cj, k0 = (cj * G1 + ci) * 2, k1 = k0 + 2, k2 = k0 + G1 * 2, k3 = k2 + 2;
        var dx = (disp[k0] * (1 - ax) + disp[k1] * ax) * (1 - ay) + (disp[k2] * (1 - ax) + disp[k3] * ax) * ay;
        var dy = (disp[k0 + 1] * (1 - ax) + disp[k1 + 1] * ax) * (1 - ay) + (disp[k2 + 1] * (1 - ax) + disp[k3 + 1] * ax) * ay;
        var sx = x - dx, sy = y - dy, o4 = q * 4;
        if (sx < 0 || sy < 0 || sx >= RW - 1 || sy >= RH - 1) { o[o4 + 3] = 0; continue; }
        var x0 = sx | 0, y0 = sy | 0, bx = sx - x0, by = sy - y0, s0 = (y0 * RW + x0) * 4, s1 = s0 + 4, s2 = s0 + RW * 4, s3 = s2 + 4;
        var w0 = (1 - bx) * (1 - by), w1 = bx * (1 - by), w2 = (1 - bx) * by, w3 = bx * by;
        o[o4] = src[s0] * w0 + src[s1] * w1 + src[s2] * w2 + src[s3] * w3;
        o[o4 + 1] = src[s0 + 1] * w0 + src[s1 + 1] * w1 + src[s2 + 1] * w2 + src[s3 + 1] * w3;
        o[o4 + 2] = src[s0 + 2] * w0 + src[s1 + 2] * w1 + src[s2 + 2] * w2 + src[s3 + 2] * w3;
        o[o4 + 3] = src[s0 + 3] * w0 + src[s1 + 3] * w1 + src[s2 + 3] * w2 + src[s3 + 3] * w3;
      }
      og.putImageData(img, 0, 0);
    }

    function beat(power) {
      power = power || 1;
      pulse = Math.min(2.2, pulse * 0.4 + power);
      glow = Math.max(glow, 0.6 * power);
      swV += 3.2 * power; // 용수철을 툭 — 부드럽게 밀려 들어왔다 돌아감
      for (var i = 0, n = Math.round(6 * power); i < n && edge.length; i++) {
        var e = edge[Math.floor(Math.random() * edge.length)];
        smoke.push({ x: e[0], y: e[1], vx: e[2] * (0.02 + Math.random() * 0.03), vy: e[3] * 0.02 - 0.03 - Math.random() * 0.03,
          r: 0.02 + Math.random() * 0.03, life: 1 + Math.random() * 0.8, t: 0, dark: Math.random() < 0.55 });
      }
      if (smoke.length > 120) smoke.splice(0, smoke.length - 120);
    }

    // 음파 높이: 늘 잔잔하게 꿈틀 + 박자에 확 솟음 (띠 위치 u 마다 다르게 = 이퀄라이저)
    function eq(u, side) {
      var idle = 0.5 + 0.5 * Math.sin(u * 23 + time * 4.3 + side) * Math.sin(u * 7 - time * 2.1);
      var hit = 0.6 + 0.4 * Math.sin(u * 17 + time * 9 + side * 2);
      return Math.min(2.3, 0.45 + 0.4 * idle + pulse * 0.75 * hit);
    }

    function draw(ctx, x, y, w, h, dt) {
      var k = Math.min(1.5, window.devicePixelRatio || 1); // 1.5배까지만 (폰 부담)
      if (!prepare(w, h, k)) return;
      time += dt;
      pulse *= Math.exp(-dt * 4.2);
      glow *= Math.exp(-dt * 6);
      var pw = size.w, ph = size.h, STRIP = Math.max(3, Math.round(4 * k)), sx, sy, u, f;
      swV += (-sw * 26 - swV * 5) * dt; sw += swV * dt;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 / k, 1 / k);
      // ① 안쪽 흑백 먹물: 픽셀 휘기 (느린 움직임이라 두 프레임에 한 번)
      if ((flip ^= 1) || !out._done) { warp(); out._done = 1; }
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(out, 0, 0, pw, ph);
      // ② 바깥 테두리: 그대로
      ctx.drawImage(stat, 0, 0, pw, ph);
      // ③ 음파 무늬: 선을 기준으로 띠마다 늘였다 줄였다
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
      ctx.restore();
      // ④ 먹 연기
      for (var i = smoke.length - 1; i >= 0; i--) {
        var s = smoke[i];
        s.t += dt;
        if (s.t > s.life) { smoke.splice(i, 1); continue; }
        s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.99;
        var p = s.t / s.life, rr = (s.r + p * 0.05) * w, px = x + s.x * w, py = y + s.y * h;
        var a = (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85) * 0.35;
        var g = ctx.createRadialGradient(px, py, 0, px, py, rr);
        g.addColorStop(0, s.dark ? "rgba(20,16,24," + a.toFixed(3) + ")" : "rgba(240,240,245," + a.toFixed(3) + ")");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill();
      }
    }

    return { beat: beat, draw: draw, pulse: function () { return pulse; } };
  }

  window.GangsiRipple = { create: create };
})();
