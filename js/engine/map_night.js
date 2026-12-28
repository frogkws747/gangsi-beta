/**
 * 밤의 음산한 것들 (map_night) — 밤에만, 어느 지도든
 * - 어둠: 이단 둘레만 희미하게 보이고 멀수록 까맣게 (숨 쉬듯 아주 천천히 좁아졌다 넓어짐)
 * - 도깨비불: 푸른 불 셋이 느릿느릿 떠다니다가 이단이 다가오면 스르르 물러나며 꺼짐
 * - 서 있는 그림자: 못 가는 어두운 곳(숲 · 건물 그늘)에 눈만 희미한 형체가 스르르 나타나 이쪽을 봄. 가까이 가면 사라짐 (그림일 뿐, 싸우는 원귀가 아님)
 * map_mist.js 뒤, map_travel.js 앞에 불러온다
 */
(function () {
  var M = window.Moshan, R = M && M.engine && M.engine.mapRenderer;
  if (!R) return;
  var cfg = M.config, TILE = 85, t = 0, k = 0, on = "", wisps = [], eyes = [], next = 3, fire = null, hole = null, man = null, glow = null;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function flame() { // 도깨비불 그림 한 장 (미리 그려 두고 찍음)
    if (fire) return fire;
    fire = document.createElement("canvas"); fire.width = fire.height = 128;
    var g = fire.getContext("2d"), r = g.createRadialGradient(64, 72, 0, 64, 64, 62);
    [[0, "rgba(235,255,255,1)"], [0.1, "rgba(150,240,255,0.95)"], [0.26, "rgba(60,150,255,0.42)"], [0.6, "rgba(40,70,220,0.12)"], [1, "rgba(30,40,160,0)"]].forEach(function (c) { r.addColorStop(c[0], c[1]); });
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return fire;
  }
  function dark() { // 가운데가 뚫린 어둠 한 장 (작게 그려 두고 키워 찍음)
    if (hole) return hole;
    hole = document.createElement("canvas"); hole.width = hole.height = 160;
    var g = hole.getContext("2d"), r = g.createRadialGradient(80, 80, 6, 80, 80, 80);
    [[0, 0], [0.12, 0.02], [0.24, 0.24], [0.4, 0.5], [0.62, 0.68], [1, 0.76]].forEach(function (c) { r.addColorStop(c[0], "rgba(3,6,14," + c[1] + ")"); });
    g.fillStyle = r; g.fillRect(0, 0, 160, 160); return hole;
  }
  function lamp() {
    if (glow) return glow;
    glow = document.createElement("canvas"); glow.width = glow.height = 128;
    var g = glow.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,196,120,0.9)"); r.addColorStop(0.4, "rgba(255,170,90,0.4)"); r.addColorStop(1, "rgba(255,150,70,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return glow;
  }
  function shade() { // 머리와 어깨만 있는 흐린 그림자
    if (man) return man;
    man = document.createElement("canvas"); man.width = 90; man.height = 130;
    var g = man.getContext("2d");
    [[45, 34, 24, 0.95], [45, 30, 17, 1], [45, 74, 34, 0.85], [38, 92, 30, 0.6], [53, 92, 30, 0.6], [45, 108, 26, 0.35]].forEach(function (c) {
      var r = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], c[2]); r.addColorStop(0, "rgba(2,3,8," + c[3] + ")"); r.addColorStop(0.55, "rgba(2,3,8," + c[3] * 0.75 + ")"); r.addColorStop(1, "rgba(2,3,8,0)");
      g.fillStyle = r; g.fillRect(0, 0, 90, 130);
    });
    return man;
  }
  function draw(ctx, info, dt) {
    var W = cfg.VIEW_W || cfg.LOGICAL_WIDTH, H = cfg.VIEW_H || cfg.LOGICAL_HEIGHT, map = M.data.maps[info.mapId];
    var big = Math.max(W, H, 860) * (2.1 + 0.07 * Math.sin(t * 0.7)); // 어디에 서 있어도 화면을 다 덮는 크기
    var px = info.px - info.camX, py = info.py - info.camY - 40;
    ctx.globalAlpha = k * (map.mist ? 0.55 : 1); ctx.drawImage(dark(), px - big / 2, py - big / 2, big, big); // 안개가 짙은 달빛동은 어둠을 덜
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = k * (map.mist ? 0.36 : 0.34); ctx.drawImage(lamp(), px - 190, py - 190, 380, 380); // 이단 둘레의 은은한 부적 불빛
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    while (wisps.length < 3) wisps.push({ x: info.camX + rnd(0, W), y: info.camY + rnd(0, H), a: 0, ph: rnd(0, 6), s: rnd(0.7, 1.15) });
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    wisps.forEach(function (w) {
      var dx = w.x - info.px, dy = w.y - info.py, d = Math.sqrt(dx * dx + dy * dy) || 1, near = d < 190;
      w.ph += dt; w.x += (Math.sin(w.ph * 0.5 + w.s * 9) * 20 + (near ? dx / d * 95 : 0)) * dt; w.y += (Math.cos(w.ph * 0.37 + w.s * 5) * 14 + (near ? dy / d * 95 : 0)) * dt;
      w.a += ((near ? 0 : 1) - w.a) * Math.min(1, dt * (near ? 2.4 : 0.6));
      var x = w.x - info.camX, y = w.y - info.camY;
      if (x < -90 || x > W + 90 || y < -90 || y > H + 90) { w.x = info.camX + rnd(0, W); w.y = info.camY + (Math.random() < 0.5 ? rnd(0, H * 0.3) : rnd(H * 0.7, H)); w.a = 0; return; }
      var f = 0.75 + 0.25 * Math.sin(w.ph * 7) * Math.sin(w.ph * 2.3), r = 34 * w.s;
      ctx.globalAlpha = k * w.a * f; ctx.drawImage(flame(), x - r, y - r * 1.25, r * 2, r * 2.4);
      ctx.globalAlpha = k * w.a * f * 0.35; ctx.drawImage(flame(), x - r * 0.5 - Math.sin(w.ph * 3) * 5, y - r * 1.9, r, r * 1.6); // 위로 날리는 꼬리
    });
    ctx.restore();
    // 눈
    next -= dt;
    if (next <= 0 && eyes.length < 2) {
      next = rnd(4, 11);
      for (var i = 0; i < 12; i++) {
        var c = Math.floor((info.camX + rnd(0.05, 0.95) * W) / TILE), r2 = Math.floor((info.camY + rnd(0.12, 0.85) * H) / TILE);
        if ((map.collisionGrid[r2] || "").charAt(c) !== "1") continue;
        if (Math.max(Math.abs(c - info.col), Math.abs(r2 - info.row)) < 3) continue;
        eyes.push({ x: (c + rnd(0.3, 0.7)) * TILE, y: (r2 + rnd(0.3, 0.7)) * TILE, t: 0, life: rnd(3.5, 7), b: rnd(1.2, 2.6), red: Math.random() < 0.3 }); break;
      }
    }
    eyes = eyes.filter(function (e) {
      e.t += dt;
      if (Math.abs(e.x - info.px) + Math.abs(e.y - info.py) < 210) e.life = Math.min(e.life, e.t + 0.25);
      if (e.t > e.life) return false;
      var a = Math.min(1, e.t / 0.7, (e.life - e.t) / 0.25), q = e.t % e.b, shut = q < 0.14 ? Math.abs(q - 0.07) / 0.07 : 1, x = e.x - info.camX, y = e.y - info.camY;
      ctx.globalAlpha = 0.9 * a * k; ctx.drawImage(shade(), x - 45, y - 32 + Math.sin(e.t * 0.9) * 2);
      ctx.globalAlpha = a * k; ctx.fillStyle = e.red ? "#ff3b2e" : "#dfe9d8";
      [-1, 1].forEach(function (o) { ctx.beginPath(); ctx.ellipse(x + o * 6.5, y, 3.2, 1.5 * shut + 0.2, o * -0.35, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1; return true;
    });
  }
  var base = R.render;
  R.render = function (ctx, dt) {
    base(ctx, dt); dt = Math.min(0.1, dt || 0.016); t += dt;
    try {
      var info = R.getInfo(), T = M.engine.mapTime;
      if (info.mapId !== on) { on = info.mapId; wisps = []; eyes = []; }
      k += ((T && T.isNight() ? 1 : 0) - k) * Math.min(1, dt * 1.6);
      if (k > 0.03 && (info.baseLoaded || info.baseFail)) draw(ctx, info, dt); else if (wisps.length) { wisps = []; eyes = []; }
    } catch (e) {} // 효과에 문제가 생겨도 이동은 계속
  };
})();
