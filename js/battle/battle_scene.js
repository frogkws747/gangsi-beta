/**
 * 부적 대전 — 입체 무대 (battle scene v1)
 * - 옆에서 본 디오라마: 하늘 → 먼 산 → 가까운 바위산 → 안개 → 앞뒤 깊이가 있는 땅
 * - 멈춰 있는 배경은 화면 크기마다 한 번만 그려 두고(캐시) 매 프레임 붙이기만 함 (폰 부담 ↓)
 * - 양쪽 진영 건물: 내 쪽 = 부적 망루, 상대 쪽 = 원귀가 나오는 검은 문
 * - 최전선 = 땅 위에 선 빛의 장막, 진영 쪽 땅에 색이 스며듦
 * battle_field.js 보다 먼저 불러온다 (B.scene)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var B = S.battle;

  var HZ = 0.5, NEAR = 0.99; // 지평선 · 화면 맨 앞 (전장 높이 비율)
  var cache = null, ckey = "";

  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  // 산 능선: 들쭉날쭉한 봉우리 + 평평한 메사
  function ridge(g, w, h, base, top, n, color, rnd, mesa) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, base);
    var x = 0;
    while (x < w) {
      var pw = w / n * (0.6 + rnd() * 0.8), ph = top * (0.45 + rnd() * 0.55);
      if (mesa && rnd() < 0.45) { // 꼭대기가 평평한 바위산
        g.lineTo(x + pw * 0.2, base - ph);
        g.lineTo(x + pw * 0.75, base - ph * (0.95 + rnd() * 0.08));
        g.lineTo(x + pw, base - ph * 0.3 * rnd());
      } else {
        g.lineTo(x + pw * 0.45, base - ph);
        g.lineTo(x + pw * 0.55, base - ph * 0.9);
        g.lineTo(x + pw, base - ph * 0.15 * rnd());
      }
      x += pw;
    }
    g.lineTo(w, h);
    g.closePath();
    g.fill();
  }

  function build(w, h) {
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    var g = c.getContext("2d"), rnd = rng(77), hz = h * HZ;
    // 하늘: 밤보라 → 노을빛 지평선
    var sky = g.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, "#1a0f2e");
    sky.addColorStop(0.55, "#3b1d45");
    sky.addColorStop(1, "#8a4552");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, hz + 2);
    // 별
    for (var i = 0; i < 40; i++) {
      g.fillStyle = "rgba(255,240,220," + (0.2 + rnd() * 0.5).toFixed(2) + ")";
      g.fillRect(rnd() * w, rnd() * hz * 0.6, 1.5, 1.5);
    }
    // 큰 달 + 달무리
    var mx = w * 0.62, my = hz * 0.42, mr = Math.min(w, h) * 0.09;
    var halo = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4);
    halo.addColorStop(0, "rgba(255,226,190,0.35)");
    halo.addColorStop(1, "rgba(255,226,190,0)");
    g.fillStyle = halo;
    g.fillRect(0, 0, w, hz);
    g.fillStyle = "#ffe9c8";
    g.beginPath();
    g.arc(mx, my, mr, 0, Math.PI * 2);
    g.fill();
    // 먼 산 2겹 (멀수록 흐리고 하늘색에 가까움)
    ridge(g, w, h, hz, hz * 0.55, 5, "#5b3456", rnd, false);
    ridge(g, w, h, hz + 2, hz * 0.38, 7, "#47273f", rnd, true);
    // 안개 띠
    var mist = g.createLinearGradient(0, hz - h * 0.08, 0, hz + h * 0.04);
    mist.addColorStop(0, "rgba(255,200,200,0)");
    mist.addColorStop(0.6, "rgba(255,210,210,0.22)");
    mist.addColorStop(1, "rgba(255,210,210,0)");
    g.fillStyle = mist;
    g.fillRect(0, hz - h * 0.08, w, h * 0.12);
    // 가까운 바위 기둥 (양 끝 근처)
    [[0.03, 0.2], [0.9, 0.24], [0.16, 0.12], [0.78, 0.13]].forEach(function (p) {
      var bx = w * p[0], bw = w * 0.07, bh = h * p[1];
      g.fillStyle = "#2f1a2c";
      g.beginPath();
      g.moveTo(bx, hz + 4);
      g.lineTo(bx + bw * 0.15, hz - bh);
      g.lineTo(bx + bw * 0.55, hz - bh * 1.08);
      g.lineTo(bx + bw * 0.8, hz - bh * 0.7);
      g.lineTo(bx + bw, hz + 4);
      g.fill();
      g.fillStyle = "rgba(255,170,150,0.12)"; // 달빛 받은 면
      g.fillRect(bx + bw * 0.55, hz - bh * 1.02, bw * 0.08, bh);
    });
    // 땅: 지평선(멀리) 어두운 흙 → 앞쪽 밝은 흙, 원근 줄무늬
    var gr = g.createLinearGradient(0, hz, 0, h);
    gr.addColorStop(0, "#3a2433");
    gr.addColorStop(0.4, "#5a3a3c");
    gr.addColorStop(1, "#6e4a40");
    g.fillStyle = gr;
    g.fillRect(0, hz, w, h - hz);
    for (i = 1; i < 9; i++) {
      var d = i / 9, y = hz + (h - hz) * d * d;
      g.fillStyle = "rgba(0,0,0," + (0.08 * (1 - d) + 0.03).toFixed(3) + ")";
      g.fillRect(0, y, w, Math.max(1, (h - hz) * 0.012 * (1 + d * 3)));
    }
    // 가운데 흙길 (조금 밝게)
    var path = g.createLinearGradient(0, hz, 0, h);
    path.addColorStop(0, "rgba(200,150,120,0.05)");
    path.addColorStop(1, "rgba(220,170,130,0.16)");
    g.fillStyle = path;
    g.fillRect(0, hz + (h - hz) * 0.35, w, (h - hz) * 0.4);
    // 바위 · 풀포기 (깊이 따라 크기)
    for (i = 0; i < 26; i++) {
      var dd = 0.08 + rnd() * 0.92, gx = rnd() * w, gy = hz + (h - hz) * dd, s = 3 + dd * 12;
      if (rnd() < 0.45) {
        g.fillStyle = "rgba(30,16,22,0.7)";
        g.beginPath();
        g.ellipse(gx, gy, s * 1.3, s * 0.55, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "rgba(255,200,170,0.15)";
        g.beginPath();
        g.ellipse(gx - s * 0.3, gy - s * 0.2, s * 0.6, s * 0.22, 0, 0, Math.PI * 2);
        g.fill();
      } else {
        g.strokeStyle = "rgba(120,140,90,0.55)";
        g.lineWidth = 1 + dd;
        g.beginPath();
        for (var k = -2; k <= 2; k++) { g.moveTo(gx + k * s * 0.25, gy); g.lineTo(gx + k * s * 0.45, gy - s * (0.8 + rnd() * 0.5)); }
        g.stroke();
      }
    }
    // 가장자리 어둡게
    var vg = g.createRadialGradient(w / 2, h * 0.6, Math.min(w, h) * 0.3, w / 2, h * 0.6, Math.max(w, h) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.45)");
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);
    return c;
  }

  // 내 진영 건물: 부적 망루 (지붕 · 기둥 · 펄럭이는 부적)
  function tower(ctx, x, gy, s, t, flip) {
    ctx.save();
    ctx.translate(x, gy);
    if (flip) ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.7, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5b3a26";
    ctx.fillRect(-s * 0.42, -s * 1.1, s * 0.08, s * 1.1);
    ctx.fillRect(s * 0.34, -s * 1.1, s * 0.08, s * 1.1);
    ctx.fillStyle = "#7a5232";
    ctx.fillRect(-s * 0.48, -s * 0.62, s * 0.96, s * 0.07);
    ctx.fillRect(-s * 0.48, -s * 1.12, s * 0.96, s * 0.08);
    ctx.strokeStyle = "#4a2e1d"; ctx.lineWidth = s * 0.03;
    ctx.beginPath(); ctx.moveTo(-s * 0.38, -s * 0.06); ctx.lineTo(s * 0.36, -s * 0.6); ctx.moveTo(s * 0.38, -s * 0.06); ctx.lineTo(-s * 0.36, -s * 0.6); ctx.stroke();
    // 붉은 지붕
    ctx.fillStyle = "#b2382c";
    ctx.beginPath(); ctx.moveTo(-s * 0.62, -s * 1.1); ctx.lineTo(0, -s * 1.5); ctx.lineTo(s * 0.62, -s * 1.1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e05a3c";
    ctx.beginPath(); ctx.moveTo(-s * 0.62, -s * 1.1); ctx.lineTo(0, -s * 1.5); ctx.lineTo(-s * 0.05, -s * 1.1); ctx.closePath(); ctx.fill();
    // 펄럭이는 부적 2장
    for (var i = 0; i < 2; i++) {
      var px = (i ? 0.18 : -0.22) * s, sw = Math.sin(t * 4 + i * 2) * s * 0.04;
      ctx.fillStyle = "#f3c84c";
      ctx.beginPath();
      ctx.moveTo(px - s * 0.06, -s * 1.04); ctx.lineTo(px + s * 0.06, -s * 1.04);
      ctx.lineTo(px + s * 0.06 + sw, -s * 0.7); ctx.lineTo(px - s * 0.06 + sw, -s * 0.7);
      ctx.fill();
      ctx.strokeStyle = "#c62b22"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px + sw * 0.3, -s * 0.98); ctx.lineTo(px + sw * 0.7, -s * 0.76); ctx.stroke();
    }
    ctx.restore();
  }

  // 상대 진영: 원귀가 새어 나오는 검은 문 (보라 소용돌이)
  function gate(ctx, x, gy, s, t) {
    ctx.save();
    ctx.translate(x, gy);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.75, s * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2a1a2a";
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, 0); ctx.lineTo(-s * 0.5, -s * 0.95); ctx.quadraticCurveTo(0, -s * 1.55, s * 0.5, -s * 0.95); ctx.lineTo(s * 0.55, 0); ctx.closePath(); ctx.fill();
    var pg = ctx.createRadialGradient(0, -s * 0.55, 2, 0, -s * 0.55, s * 0.5);
    pg.addColorStop(0, "rgba(220,170,255,0.95)");
    pg.addColorStop(0.5, "rgba(120,60,200,0.7)");
    pg.addColorStop(1, "rgba(30,10,40,0.95)");
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(-s * 0.36, 0); ctx.lineTo(-s * 0.33, -s * 0.85); ctx.quadraticCurveTo(0, -s * 1.3, s * 0.33, -s * 0.85); ctx.lineTo(s * 0.36, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(230,200,255,0.5)"; ctx.lineWidth = 2;
    for (var i = 0; i < 3; i++) { // 소용돌이
      ctx.beginPath();
      ctx.arc(0, -s * 0.55, s * (0.08 + i * 0.08), t * (2 + i) + i, t * (2 + i) + i + 3.6);
      ctx.stroke();
    }
    ctx.fillStyle = "#e0c070"; // 해골 장식
    ctx.beginPath(); ctx.arc(0, -s * 1.15, s * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  B.scene = {
    // 깊이 d(0 = 지평선, 1 = 맨 앞) → 화면 y
    groundY: function (r, d) { return r.y + r.h * (HZ + (NEAR - HZ) * d); },
    back: function (ctx, r, t, bounce, right, fx) {
      var BD = B.backdrop;
      if (BD && BD.ready()) BD.back(ctx, r, t); // 그림 배경 (battle_backdrop.js) — 다 받기 전엔 아래 그려 둔 배경
      else {
        var key = Math.round(r.w) + "x" + Math.round(r.h);
        if (key !== ckey) { cache = build(r.w, r.h); ckey = key; }
        ctx.drawImage(cache, r.x, r.y, r.w, r.h);
      }
      // 진영 색이 땅에 스며듦: 내 쪽 금빛 / 상대 쪽 보랏빛
      var gtop = r.y + r.h * HZ, gh = r.h * (1 - HZ);
      var mine = ctx.createLinearGradient(0, gtop, 0, gtop + gh);
      mine.addColorStop(0, "rgba(255,200,80,0)");
      mine.addColorStop(1, "rgba(255,200,80,0.16)");
      var foe = ctx.createLinearGradient(0, gtop, 0, gtop + gh);
      foe.addColorStop(0, "rgba(150,90,255,0)");
      foe.addColorStop(1, "rgba(150,90,255,0.18)");
      ctx.fillStyle = mine;
      ctx.fillRect(right ? fx : r.x, gtop, right ? r.x + r.w - fx : fx - r.x, gh);
      ctx.fillStyle = foe;
      ctx.fillRect(right ? r.x : fx, gtop, right ? fx - r.x : r.x + r.w - fx, gh);
    },
    // 캐릭터 앞에 오는 것 (앞 갈대)
    fore: function (ctx, r, t) { var BD = B.backdrop; if (BD && BD.ready()) BD.fore(ctx, r, t); },
    // 최전선: 땅에서 솟은 빛의 장막
    front: function (ctx, r, fx, bounce, t) {
      var y0 = this.groundY(r, 0.25), y1 = this.groundY(r, 1), wv = 10 + 8 * bounce;
      var gl = ctx.createLinearGradient(fx - wv, 0, fx + wv, 0);
      gl.addColorStop(0, "rgba(255,255,255,0)");
      gl.addColorStop(0.5, "rgba(255,240,200," + (0.35 + 0.35 * bounce).toFixed(3) + ")");
      gl.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.moveTo(fx - wv * 0.3, y0);
      ctx.lineTo(fx + wv * 0.3, y0);
      ctx.lineTo(fx + wv, y1);
      ctx.lineTo(fx - wv, y1);
      ctx.fill();
      ctx.fillStyle = "rgba(255,240,200,0.8)";
      for (var i = 0; i < 4; i++) { // 위로 떠오르는 빛가루
        var k = (t * 0.6 + i / 4) % 1;
        ctx.globalAlpha = 1 - k;
        ctx.fillRect(fx - 2 + Math.sin(t * 3 + i) * wv * 0.5, y1 - (y1 - y0) * k, 2.5, 2.5);
      }
      ctx.globalAlpha = 1;
    },
    shadow: function (ctx, x, y, w) {
      ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.beginPath();
      ctx.ellipse(x, y, w, w * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    // 머리 위 작은 체력(레벨) 막대
    miniBar: function (ctx, x, y, w, v, mine) {
      ctx.fillStyle = "rgba(10,6,12,0.75)";
      ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
      ctx.fillStyle = mine ? "#6fdc8c" : "#e04a6a";
      ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, v)), 3);
    },
    tower: tower,
    gate: gate
  };
})();
