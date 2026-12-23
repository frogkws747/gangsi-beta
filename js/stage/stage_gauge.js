/**
 * 곡 진행 게이지 — 유리관 속에 흰·검 태극 물결이 차오름 (위쪽 진행 막대 .timeline 대신)
 * - 유리관 그림(gauge_tube.webp)은 가운데만 늘려 그리는 3조각 방식, 물결은 코드로 매 프레임
 * - 왼쪽 동그라미 속 태극(gauge_yy.webp)이 천천히 돌고, 콤보가 오르면 출렁·반짝, 놓치면 잠깐 탁해짐
 * - 진행도 = 곡 시간 / 곡 끝 (stage_main 의 S.debug 로 읽기만 함)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var tl = document.querySelector("#hud .timeline");
  if (!tl) return;

  var wrap = document.createElement("div");
  wrap.className = "tg-wrap";
  wrap.style.cssText = "position:relative;height:34px;margin:-3px 0 -5px -4px";
  var cv = document.createElement("canvas");
  cv.style.cssText = "display:block;width:100%;height:100%";
  wrap.appendChild(cv);
  tl.parentNode.insertBefore(wrap, tl);
  tl.style.display = "none";
  var ctx = cv.getContext("2d");

  var tube = new Image();
  tube.src = "./assets/stage/gauge_tube.webp?v=2";
  var yy = new Image();
  yy.src = "./assets/stage/gauge_yy.webp?v=1";

  // 유리관 그림(814×173) 속 위치
  var SW = 814, SH = 173;
  var BX = 86.5, BY = 86, BR = 70;      // 동그라미 안쪽
  var TY0 = 76, TY1 = 115;              // 관 안쪽 위·아래
  var NECK = 150, END = 783;            // 물이 차는 시작·끝
  var CUT0 = 200, CUT1 = 700;           // 이 사이만 늘림

  var W = 0, H = 0, k = 1, dpr = 1;
  var p = 0, shown = 0, spin = 0, glow = 0, murk = 0, wob = 0;
  var drops = [];
  var last = 0, lastCombo = 0;

  function mapX(x) {
    var left = CUT0 * k, right = (SW - CUT1) * k;
    if (x <= CUT0) return x * k;
    if (x >= CUT1) return W - (SW - x) * k;
    return left + ((x - CUT0) / (CUT1 - CUT0)) * (W - left - right);
  }

  function resize() {
    var w = wrap.clientWidth, h = wrap.clientHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === W && h === H && cv.width === Math.round(w * dpr)) return;
    W = w; H = h; k = H / SH;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }

  function progress() {
    var D = S.debug;
    if (!D || !D.getMode) return p;
    var m = D.getMode();
    if (m === "playing") {
      var c = D.getChart();
      return c && c.endSec ? Math.max(0, Math.min(1, D.songTime() / c.endSec)) : 0;
    }
    if (m === "result") return 1;
    return 0;
  }

  function drawTube() {
    if (!tube.complete || !tube.naturalWidth) return;
    var sx = tube.naturalWidth / SW, sy = tube.naturalHeight / SH;
    var l = CUT0 * k, r = (SW - CUT1) * k;
    ctx.drawImage(tube, 0, 0, CUT0 * sx, SH * sy, 0, 0, l, H);
    ctx.drawImage(tube, CUT0 * sx, 0, (CUT1 - CUT0) * sx, SH * sy, l, 0, W - l - r, H);
    ctx.drawImage(tube, CUT1 * sx, 0, (SW - CUT1) * sx, SH * sy, W - r, 0, r, H);
  }

  function drawBulb(t) {
    var cx = BX * k, cy = BY * k, r = BR * k;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#1a1714";
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (yy.complete && yy.naturalWidth) {
      ctx.translate(cx, cy);
      ctx.rotate(spin);
      var s = r * 2.25;
      ctx.drawImage(yy, -s / 2, -s / 2, s, s);
    }
    ctx.restore();
    if (glow > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = glow * 0.5;
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.4);
      g.addColorStop(0, "rgba(255,240,200,1)");
      g.addColorStop(1, "rgba(255,240,200,0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3);
      ctx.restore();
    }
  }

  function drawFluid(t) {
    var x0 = mapX(NECK), x1 = mapX(END);
    var y0 = TY0 * k, y1 = TY1 * k, mid = (y0 + y1) / 2, hh = (y1 - y0) / 2;
    var fx = x0 + shown * (x1 - x0);
    if (fx <= x0 + 0.5) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();

    // 흰 물 바탕
    ctx.fillStyle = "#f3f0ea";
    ctx.fillRect(x0, y0, fx - x0, y1 - y0);

    // 검은 물결: 위는 검정, 아래는 흰색 — 경계가 태극처럼 S 자로 흐름
    var amp = hh * (0.55 + 0.35 * wob);
    var wl = Math.max(14, H * 0.9);
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 2);
    for (var x = x0; x <= fx; x += 1.5) {
      var ph = (x - x0) / wl * Math.PI * 2 - t * 3.2;
      ctx.lineTo(x, mid + Math.sin(ph) * amp * 0.75 + Math.sin(ph * 0.5 + t * 1.3) * amp * 0.25);
    }
    ctx.lineTo(fx, y0 - 2);
    ctx.closePath();
    ctx.fillStyle = "#12100e";
    ctx.fill();

    // 경계 은빛 줄
    ctx.beginPath();
    for (x = x0; x <= fx; x += 1.5) {
      ph = (x - x0) / wl * Math.PI * 2 - t * 3.2;
      var yy2 = mid + Math.sin(ph) * amp * 0.75 + Math.sin(ph * 0.5 + t * 1.3) * amp * 0.25;
      if (x === x0) ctx.moveTo(x, yy2); else ctx.lineTo(x, yy2);
    }
    ctx.strokeStyle = "rgba(190,200,210,0.75)";
    ctx.lineWidth = Math.max(0.8, H * 0.03);
    ctx.stroke();

    // 태극 눈: 물결 마디마다 작은 흰 점(검은 쪽) / 검은 점(흰 쪽)
    var base = (((t * 3.2) / (Math.PI * 2)) * wl) % wl;
    for (var i = -1; i < 80; i++) {
      for (var e = 0; e < 2; e++) {
        var ex = x0 + base + wl * (i + 0.25 + e * 0.5);
        if (ex < x0 || ex > fx - hh) continue;
        ctx.fillStyle = e === 0 ? "rgba(245,242,236,0.95)" : "rgba(18,16,14,0.95)";
        ctx.beginPath();
        ctx.arc(ex, mid, Math.max(0.8, hh * 0.2), 0, Math.PI * 2);
        ctx.fill();
      }
      if (x0 + base + wl * i > fx) break;
    }

    // 차오르는 앞머리: 둥글게 출렁
    var fr = hh * (1 + 0.15 * Math.sin(t * 9));
    ctx.fillStyle = "#12100e";
    ctx.beginPath();
    ctx.arc(fx, mid - hh * 0.35 * Math.sin(t * 5), fr * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f3f0ea";
    ctx.beginPath();
    ctx.arc(fx - fr * 0.25, mid + hh * 0.4 * Math.sin(t * 5), fr * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // 유리 속 반사광
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(x0, y0 + hh * 0.18, fx - x0, Math.max(1, hh * 0.18));

    if (glow > 0.02) {
      ctx.globalCompositeOperation = "lighter";
      var g = ctx.createRadialGradient(fx, mid, 0, fx, mid, hh * 6);
      g.addColorStop(0, "rgba(255,230,170," + (0.8 * glow).toFixed(3) + ")");
      g.addColorStop(1, "rgba(255,230,170,0)");
      ctx.fillStyle = g;
      ctx.fillRect(fx - hh * 6, y0, hh * 12, y1 - y0);
      ctx.globalCompositeOperation = "source-over";
    }
    if (murk > 0.02) {
      ctx.fillStyle = "rgba(90,70,60," + (0.45 * murk).toFixed(3) + ")";
      ctx.fillRect(x0, y0, fx - x0, y1 - y0);
    }
    ctx.restore();

    // 앞머리에서 튀는 물방울(관 밖으로도 살짝)
    for (i = 0; i < drops.length; i++) {
      var d = drops[i];
      ctx.globalAlpha = Math.max(0, 1 - d.life / d.max);
      ctx.fillStyle = d.dark ? "#12100e" : "#f6f3ee";
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return fx;
  }

  function splash(n, fx) {
    var mid = ((TY0 + TY1) / 2) * k, hh = ((TY1 - TY0) / 2) * k;
    for (var i = 0; i < n; i++) {
      drops.push({
        x: fx, y: mid + (Math.random() - 0.5) * hh,
        vx: (Math.random() - 0.3) * 60, vy: -(20 + Math.random() * 60),
        r: Math.max(0.8, hh * (0.12 + Math.random() * 0.2)),
        dark: Math.random() < 0.5, life: 0, max: 0.35 + Math.random() * 0.3
      });
    }
    if (drops.length > 60) drops.splice(0, drops.length - 60);
  }

  // 콤보가 오르면 출렁·반짝, 0 으로 떨어지면 탁해짐
  var comboEl = document.getElementById("hud-combo");
  var pending = 0;
  if (comboEl) {
    new MutationObserver(function () {
      var c = parseInt(comboEl.textContent, 10) || 0;
      if (c > lastCombo) { glow = 1; wob = 1; pending += 6; }
      else if (c === 0 && lastCombo > 0) { murk = 1; }
      lastCombo = c;
    }).observe(comboEl, { childList: true, characterData: true, subtree: true });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var t = now / 1000;
    var dt = last ? Math.min(0.05, t - last) : 0.016;
    last = t;
    if (wrap.offsetParent === null) return; // HUD 가 숨어 있으면 쉬기
    if ((frame.n = (frame.n || 0) + 1) % 2) return; // 게이지는 30fps 로 충분 (폰 부담 절반)
    dt *= 2;
    resize();
    p = progress();
    shown += (p - shown) * Math.min(1, dt * 6);
    if (p < shown - 0.2) shown = p; // 다시 하기 → 바로 비움
    spin += dt * (0.6 + glow * 4);
    glow = Math.max(0, glow - dt * 2.2);
    wob = Math.max(0, wob - dt * 2);
    murk = Math.max(0, murk - dt * 1.2);
    for (var i = drops.length - 1; i >= 0; i--) {
      var d = drops[i];
      d.life += dt; d.vy += 220 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.life >= d.max) drops.splice(i, 1);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var fx = drawFluid(t);
    drawBulb(t);
    drawTube();
    if (fx && (pending > 0 || Math.random() < dt * 3)) {
      splash(pending > 0 ? pending : 1, fx);
      pending = 0;
    }
  }
  requestAnimationFrame(frame);

  S.gauge = { value: function () { return shown; } };
})();
