/**
 * 명상수련 그림 (hunt_draw) — 바닥 · 이단 · 동료 · 사념체 · 본체 · 부적 · 위 표시줄 · 조이스틱 · 혼구슬 버튼
 * 세상 칸 → 화면: 짧은 쪽이 400칸(가로 화면은 540칸)이 되게 늘림. 이단이 가운데
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, TAU = Math.PI * 2, IMG = {}, cv, g, w, h, dpr = 1, S = 1, K = 1, floor = null, note = null, orbPop = 0, orbSp = [], PATH = {}, fine = 2, GLOW = {}, edge = null;
  function pic(src) { var i = IMG[src]; if (!i) { i = IMG[src] = new Image(); i.src = src; } return i.complete && i.naturalWidth ? i : null; }
  function chr(n) { return "./assets/chars/" + n + ".webp?v=1"; }
  function glow(c) { // 둥근 빛 한 장을 색마다 만들어 돌려씀
    if (GLOW[c]) return GLOW[c];
    var k = document.createElement("canvas"), q = k.getContext("2d"), r = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    k.width = k.height = 64;
    r = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.22, "rgba(" + c + ",0.95)"); r.addColorStop(0.55, "rgba(" + c + ",0.3)"); r.addColorStop(1, "rgba(" + c + ",0)");
    q.fillStyle = r; q.fillRect(0, 0, 64, 64);
    return (GLOW[c] = k);
  }
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255); }

  // 밤의 돌바닥 한 장 (사방으로 이어짐)
  function makeFloor(tint) {
    var N = 480, k = document.createElement("canvas"), q = k.getContext("2d"), seed = 11, row, col;
    function R() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    k.width = k.height = N;
    q.fillStyle = "#211f2e"; q.fillRect(0, 0, N, N);
    // 크기가 섞인 네모 판돌 (한 칸 120: 통째 · 가로로 둘 · 세로로 둘 · 넷)
    function slab(x, y, ww, hh) {
      var v = 44 + R() * 13, m = 1.2 + R();
      q.fillStyle = "rgb(" + (v | 0) + "," + (v * 1.0 | 0) + "," + (v * 1.27 | 0) + ")";
      q.beginPath(); if (q.roundRect) q.roundRect(x + m, y + m, ww - m * 2, hh - m * 2, 7); else q.rect(x + m, y + m, ww - m * 2, hh - m * 2); q.fill();
      for (var n = 0; n < 5; n++) { q.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.018)" : "rgba(0,0,0,0.05)"; q.beginPath(); q.ellipse(x + ww * (0.25 + R() * 0.5), y + hh * (0.25 + R() * 0.5), ww * 0.2 * R() + 5, hh * 0.16 * R() + 4, R() * 3, 0, TAU); q.fill(); }
      if (R() < 0.16) { q.strokeStyle = "rgba(14,12,24,0.5)"; q.lineWidth = 1; q.beginPath(); q.moveTo(x + ww * R(), y + 4); q.lineTo(x + ww * (0.3 + R() * 0.4), y + hh * 0.5); q.lineTo(x + ww * R(), y + hh - 4); q.stroke(); }
    }
    for (row = 0; row < 4; row++) for (col = 0; col < 4; col++) {
      var x = col * 120, y = row * 120, t = R();
      if (t < 0.4) slab(x, y, 120, 120);
      else if (t < 0.6) { slab(x, y, 120, 60); slab(x, y + 60, 120, 60); }
      else if (t < 0.8) { slab(x, y, 60, 120); slab(x + 60, y, 60, 120); }
      else { slab(x, y, 60, 60); slab(x + 60, y, 60, 60); slab(x, y + 60, 60, 60); slab(x + 60, y + 60, 60, 60); }
    }
    for (var i = 0; i < 420; i++) { q.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.14)"; q.fillRect(R() * N, R() * N, 1 + R() * 3, 1 + R() * 2); }
    for (i = 0; i < 9; i++) { // 이끼 · 얼룩
      var mx = 60 + R() * (N - 120), my = 60 + R() * (N - 120), mr = 24 + R() * 34, gr = q.createRadialGradient(mx, my, 0, mx, my, mr);
      var c = i % 3 ? "70,110,80" : tint; gr.addColorStop(0, "rgba(" + c + ",0.13)"); gr.addColorStop(1, "rgba(" + c + ",0)");
      q.fillStyle = gr; q.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }
    return k;
  }

  function size() {
    dpr = Math.min(fine, window.devicePixelRatio || 1); w = window.innerWidth; h = window.innerHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + "px"; cv.style.height = h + "px";
    K = window.GangsiFit ? window.GangsiFit.k : 1;
    S = w > h ? h / 600 : Math.sqrt(w * h) / 650; // 보이는 넓이: 세로로 쓰는 폰과 태블릿이 비슷한 넓이를 보게
    if (H.px && H.px.on) { dpr = H.px.fit(S, dpr, dpr === (window.devicePixelRatio || 1)); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    H.view = { w: w / S, h: h / S }; H.text.clear();
  }
  function orbSeat() { var r = 52 * K; return { x: w - r - 26 * K, y: h - r - (w > h ? 26 : 74) * K, r: r }; }
  H.orbSeat = orbSeat;

  function white(im, c) { // 맞은 순간의 새하얀 그림자 (그림마다 한 번만 만듦)
    c = c || "#fff"; var bag = im._w || (im._w = {}); if (bag[c]) return bag[c];
    var k = document.createElement("canvas"), q = k.getContext("2d"); k.width = im.naturalWidth; k.height = im.naturalHeight;
    q.drawImage(im, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = c; q.fillRect(0, 0, k.width, k.height);
    k.naturalWidth = k.width; k.naturalHeight = k.height; return (bag[c] = k);
  }
  // 사념체 그림이 따로 없는 원귀: 제 그림을 물들이고 아래를 연기처럼 흩어지게 해서 사념체로 (그림마다 한 번만 만듦)
  function ghost(im, c) {
    if (im._g && im._gc === c) return im._g;
    var k = document.createElement("canvas"), q = k.getContext("2d"), a = im.naturalWidth, b = im.naturalHeight, p = 24, i, lg; k.width = a + p * 2; k.height = b + p;
    lg = q.createRadialGradient(p + a / 2, b * 0.8, 4, p + a / 2, b * 0.8, a * 0.55); lg.addColorStop(0, "rgba(" + c + ",0.75)"); lg.addColorStop(1, "rgba(" + c + ",0)"); // 발밑 연기
    q.drawImage(im, p, 0); q.globalCompositeOperation = "source-atop"; q.fillStyle = "rgba(" + c + ",0.3)"; q.fillRect(0, 0, k.width, k.height);
    q.globalCompositeOperation = "destination-out"; var fd = q.createLinearGradient(0, b * 0.62, 0, b * 0.98); fd.addColorStop(0, "rgba(0,0,0,0)"); fd.addColorStop(1, "rgba(0,0,0,1)"); q.fillStyle = fd; q.fillRect(0, b * 0.62, k.width, b);
    q.globalCompositeOperation = "destination-over"; q.fillStyle = lg;
    for (i = 0; i < 5; i++) { var x = p + a * (0.18 + i * 0.16), w = a * 0.13, t = b * (0.6 + (i % 2) * 0.05), e = b * (0.98 + (i * 7 % 3) * 0.035); q.beginPath(); q.moveTo(x - w, t); q.quadraticCurveTo(x - w * 0.4, (t + e) / 2, x + (i % 2 ? w : -w) * 0.8, e); q.quadraticCurveTo(x + w * 0.7, (t + e) / 2, x + w, t); q.closePath(); q.fill(); }
    k.naturalWidth = k.width; k.naturalHeight = k.height; im._gc = c; return (im._g = k);
  }
  function shadow(x, y, r) { g.fillStyle = "rgba(0,0,0,0.38)"; g.beginPath(); g.ellipse(x, y, r, r * 0.36, 0, 0, TAU); g.fill(); }
  function stand(im, x, y, hh, flip, tilt, sx, sy) { // 발밑이 (x, y)
    var ww = hh * im.naturalWidth / im.naturalHeight;
    g.save(); g.translate(x, y); if (tilt) g.rotate(tilt); g.scale((flip ? -1 : 1) * (sx || 1), sy || 1); g.drawImage(im, -ww / 2, -hh, ww, hh); g.restore();
  }
  function text(t, x, y, px, c, al, base) { H.text.put(g, t, x, y, px, c, al, dpr, base); }

  function thought(id, p) { return "./assets/chars/sn_" + id + "_" + p + ".webp?v=1"; }
  function drift(im, x, y, hh, flip, sx, sy) { // 사념체 한 칸: 몸 키 240, 발이 위에서 276, 몸 가운데가 왼쪽에서 107
    var k = hh / 240; g.save(); g.translate(x, y); g.scale((flip ? -1 : 1) * (sx || 1), sy || 1); g.drawImage(im, -107 * k, -276 * k, im.naturalWidth * k, im.naturalHeight * k); g.restore();
  }
  function drawFoe(W, f) {
    var foe = f.foe, th = foe.low ? null : X.THOUGHT[foe.id], im, flip = false, beat = W.pulse, own = !f.boss && !f.mini && th, wisp = !f.boss && !f.mini && !th;
    // 사념체 그림: 큰 것이 반쯤 다치면 분노 · 가까이 오면 인형 던지기 · 박자마다 휙(이동) ↔ 둥실(떠 있기)
    if (own) { im = pic(thought(foe.id, f.kind === "big" && f.hp < f.max * 0.5 ? "rage" : f.near ? "attack" : W.phaseBeat < 0.45 ? "move" : "float")); flip = f.right; }
    else im = pic(foe.img(f.boss && f.act ? (f.skill ? "action2" : "action") : f.mini ? (f.act ? "action" : f.face || "front") : f.near || (f.kind === "big" && f.hp < f.max * 0.5) ? "action" : f.face || "front"));
    if (wisp && im) im = ghost(im, rgb(foe.color));
    var hh = f.h * (f.boss && f.act ? 1.1 : 1), lift = own || wisp ? 5 + Math.sin(W.t * 3 + f.ph) * 3 : f.boss ? 4 + Math.sin(W.t * 2) * 3 : Math.abs(Math.sin(Math.min(1, W.phaseBeat * 1.6) * Math.PI)) * f.h * 0.14;
    var c = f.mini ? rgb(foe.color) : W.st.tier ? W.st.c : own ? th : rgb(foe.color), pop = Math.min(1, f.born * 3), sq = 1 + beat * 0.07, hu = Math.max(0, f.flash) / 0.12 * (f.boss ? 0.09 : 0.26), hx = 1 + hu, hy = 1 - hu * 0.7; // hu = 맞으면 납작하게 찌그러짐
    shadow(f.x, f.y, f.r * 0.85);
    g.globalAlpha = (f.boss ? 0.55 : 0.35) + W.st.tier * 0.025; var gr = f.h * (f.boss ? 0.85 : 0.62); g.drawImage(glow(c), f.x - gr, f.y - f.h * 0.5 - gr, gr * 2, gr * 2); g.globalAlpha = 1;
    if (f.boss && f.act === "ready" && f.skill) { // 돌진 길 미리 보여 주기
      g.save(); g.translate(f.x, f.y - 10); g.rotate(f.ang); var q = 1 - f.actT / 0.85;
      g.fillStyle = "rgba(255,60,60,0.2)"; g.fillRect(0, -f.r, 290, f.r * 2); g.fillStyle = "rgba(255,90,70,0.32)"; g.fillRect(0, -f.r, 290 * q, f.r * 2); g.restore();
    }
    if (im) {
      g.globalAlpha = (f.boss || f.mini ? 1 : own ? 0.95 : 0.88) * pop;
      if (f.flash > 0) { if (own) drift(im, f.x, f.y - lift, hh, flip, hx, hy); else stand(im, f.x, f.y - lift, hh, flip, 0, hx, hy); }
      else if (own) drift(im, f.x, f.y - lift, hh, flip, 2 - sq, sq);
      else stand(im, f.x, f.y - lift, hh, flip, f.boss ? 0 : Math.sin(W.t * 4 + f.ph) * 0.07, 2 - sq, sq);
      var tint = f.slow > W.t ? "#7fdcff" : f.burn > W.t ? "#ff7a30" : f.haste > W.t ? "#ffe08a" : f.quick ? "rgb(" + W.st.c + ")" : ""; // 얼음 = 하늘색 · 불 = 주황 · 재빠른 것 = 진화 빛
      if (tint && !(f.flash > 0)) { g.globalAlpha = 0.34; if (own) drift(white(im, tint), f.x, f.y - lift, hh, flip, 2 - sq, sq); else stand(white(im, tint), f.x, f.y - lift, hh, flip, f.boss ? 0 : Math.sin(W.t * 4 + f.ph) * 0.07, 2 - sq, sq); }
      if (f.flash > 0) { g.globalAlpha = Math.min(1, f.flash * 14); if (own) drift(white(im), f.x, f.y - lift, hh, flip, hx, hy); else stand(white(im), f.x, f.y - lift, hh, flip, 0, hx, hy); }
      g.globalAlpha = 1;
    }
    if ((f.kind === "big" || f.mini) && f.hp < f.max) { g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(f.x - 22, f.y + 6, 44, 5); g.fillStyle = foe.color; g.fillRect(f.x - 21, f.y + 7, 42 * Math.max(0, f.hp / f.max), 3); }
  }
  function drawMe(W) {
    var im, hh = 82, lose = W.over === "lose";
    shadow(W.x, W.y, 17);
    if (W.safe > 0 && !lose && Math.floor(W.t * 16) % 2) g.globalAlpha = 0.45;
    if (W.cast > 0 || W.chain) { im = pic(chr("kim_idan_cast")); if (im) stand(im, W.x, W.y, hh * 1.04, W.face === "left"); }
    else if (W.moving && (W.face === "left" || W.face === "right")) { im = pic(chr("kim_idan_walk_right_" + Math.floor(W.walk * 20) % 17)) || pic(chr("kim_idan_right")); if (im) stand(im, W.x, W.y, hh, W.face === "left"); }
    else { im = pic(chr("kim_idan_" + (W.face === "up" ? "back" : W.face === "down" ? "front" : W.face))); if (im) stand(im, W.x, W.y - (W.moving ? Math.abs(Math.sin(W.walk * 11)) * 5 : 0), hh, false, lose ? Math.min(1.3, W.endT * 2.4) : W.moving ? Math.sin(W.walk * 11) * 0.04 : 0); }
    g.globalAlpha = 1;
    ills(W);
    var p = W.hp / W.max; g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(W.x - 24, W.y + 8, 48, 6); g.fillStyle = p > 0.5 ? "#6fe08a" : p > 0.25 ? "#ffc84a" : "#ff5a4a"; g.fillRect(W.x - 23, W.y + 9, 46 * p, 4);
  }
  function drawPet(W, p) {
    var im = pic(p.p.pose(p.face)), hh = 54; if (!im) return;
    shadow(p.x, p.y, 13);
    stand(im, p.x, p.y - Math.sin(p.hop * Math.PI) * 16 - (p.run ? Math.abs(Math.sin(W.t * 10 + p.x * 0.02)) * 4 : 0), hh);
  }
  function bolt(a, b, c, wd, seed) { // 튕기는 빛줄기
    var dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, n = Math.max(2, Math.ceil(m / 16)), i;
    g.beginPath(); g.moveTo(a[0], a[1]);
    for (i = 1; i < n; i++) { var j = Math.sin(seed + i * 12.9) * Math.min(9, m * 0.08); g.lineTo(a[0] + dx * i / n - dy / m * j, a[1] + dy * i / n + dx / m * j); }
    g.lineTo(b[0], b[1]);
    g.strokeStyle = "rgba(" + c + ",0.35)"; g.lineWidth = wd * 3; g.stroke(); g.strokeStyle = "rgba(" + c + ",0.95)"; g.lineWidth = wd * 1.4; g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = wd * 0.5; g.stroke();
  }
  function trail(pts, c, a, t) { g.globalCompositeOperation = "lighter"; for (var i = 1; i < pts.length; i++) { g.globalAlpha = a * i / pts.length; bolt(pts[i - 1], pts[i], c, 3, Math.floor(t * 18) + i); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }

  // 이단 발밑의 의식 진: 팔괘 고리. 진화 단계마다 빛깔이 바뀜
  var RING = null;
  function ring(W) {
    if (!RING || RING.c !== W.st.c) {
      var k = document.createElement("canvas"), q = k.getContext("2d"), G8 = [7, 3, 5, 1, 0, 4, 2, 6], i, j; k.width = k.height = 360; k.c = W.st.c; q.translate(180, 180); q.strokeStyle = q.fillStyle = "rgb(" + W.st.c + ")";
      q.lineWidth = 4; q.beginPath(); q.arc(0, 0, 172, 0, TAU); q.stroke(); q.lineWidth = 2; q.beginPath(); q.arc(0, 0, 112, 0, TAU); q.stroke();
      for (i = 0; i < 8; i++) { q.save(); q.rotate(i * TAU / 8); for (j = 0; j < 3; j++) { var y = -160 + j * 14; if (G8[i] >> j & 1) q.fillRect(-26, y, 52, 7); else { q.fillRect(-26, y, 22, 7); q.fillRect(4, y, 22, 7); } } q.restore(); }
      RING = k;
    }
    g.save(); g.translate(W.x, W.y - 4); g.scale(1, 0.8); g.rotate(W.t * 0.25); g.globalAlpha = 0.2 + W.pulse * 0.3; var r = 92 + W.pulse * 5; g.drawImage(RING, -r, -r, r * 2, r * 2); g.restore(); g.globalAlpha = 1;
  }
  var tile = null; // 바닥 한 판을 화면 크기에 맞춰 늘려 둔 것
  function tileOf(q) {
    var n = Math.ceil(480 * q) + 1; if (tile && tile._of === floor && tile._q === q) return tile;
    tile = tile || document.createElement("canvas"); tile.width = tile.height = n; tile._of = floor; tile._q = q;
    var t = tile.getContext("2d", { alpha: false }); t.imageSmoothingQuality = "high"; t.drawImage(floor, 0, 0, n, n); return tile;
  }
  // 이계(도트)일 때의 글자: 피해 숫자 · 상태 이름은 또렷한 글씨로
  function ills(W) { var ILL = H.minion.ILL, ix = 0; for (var id in ILL) if (H.minion.has(id)) { g.fillStyle = "rgb(" + ILL[id].c + ")"; var yy = W.y - (W.z || 0) * H.px.U; g.fillRect(W.x - 24 + ix * 17, yy + 17, 15, 15); g.font = "900 11px HuntIcon, HuntDot, sans-serif"; g.textAlign = "center"; g.fillStyle = "#1a1020"; g.fillText({ slow: "느", weak: "약", root: "묶" }[id], W.x - 16.5 + ix * 17, yy + 28.5); ix++; } }
  function word(p) { var a = 1 - p.t / p.max; g.globalAlpha = Math.min(1, a * 2.5); var z = p.pop ? (p.big ? 24 : 17) * (1 + Math.max(0, 0.12 - p.t) * 9) : 22, c = p.pop && p.t < 0.06 ? "#fff" : "rgb(" + p.c + ")", y = p.y - p.t * 34 - H.hill.of(p) * H.px.U; if (p.num) H.text.num(g, p.text, p.x, y, z, c, S * dpr); else H.text.put(g, p.text, p.x, y, z, c, "", S * dpr, 24); g.globalAlpha = 1; }
  function words(W) { ills(W); W.fx.forEach(function (p) { if (p.k === "text") word(p); }); }
  function world(W) {
    if (H.px && H.px.on) { H.px.world(g, W, { w: w, h: h, dpr: dpr, S: S, words: words }); H.fx.screen(g, w, h); return; }
    var cam = H.fx.cam(), ox = W.x + cam.x, oy = W.y - 22 + cam.y, v = H.view, N = 480;
    g.save(); g.scale(S, S); g.translate(v.w / 2, v.h / 2); g.scale(cam.z, cam.z); g.translate(-ox, -oy);
    var x0 = Math.floor((ox - v.w / 2) / N) * N, y0 = Math.floor((oy - v.h / 2) / N) * N, x, y;
    var q = S * dpr, near = Math.abs(cam.z - 1) < 0.002 && tileOf(q); // 확대가 없으면 화면 크기에 딱 맞춘 판을 그대로 찍음 (늘려 그리는 것보다 훨씬 가벼움)
    if (near) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); }
    for (y = y0; y < oy + v.h / 2; y += N) for (x = x0; x < ox + v.w / 2; x += N) {
      if (near) g.drawImage(near, Math.round((x - ox + v.w / 2) * q), Math.round((y - oy + v.h / 2) * q)); else g.drawImage(floor, x, y, N + 0.5, N + 0.5);
    }
    if (near) g.restore();
    ring(W); H.arts.under(g); H.minion.under(g);
    var pr = 120 + W.pulse * 22; g.globalAlpha = 0.16 + W.pulse * 0.1; g.drawImage(glow("255,220,150"), W.x - pr, W.y - 10 - pr * 0.7, pr * 2, pr * 1.4); g.globalAlpha = 1; // 이단 둘레 등불: 박자에 맞춰 밝아짐
    W.loot.forEach(function (q) { // 장비: 등급 빛깔의 빛기둥 + 그림
      var gr = H.gear.GRADES[q.it.g], K2 = H.gear.KINDS[q.it.k], b = Math.sin(W.t * 4 + q.x) * 3 - 8, hi = 60 + q.it.g * 12, P = PATH[q.it.k] || (PATH[q.it.k] = new Path2D(K2.d));
      g.globalCompositeOperation = "lighter"; var lg = g.createLinearGradient(0, q.y - hi, 0, q.y); lg.addColorStop(0, "rgba(" + gr.c + ",0)"); lg.addColorStop(1, "rgba(" + gr.c + ",0.55)"); g.fillStyle = lg; g.fillRect(q.x - 9, q.y - hi, 18, hi); g.globalCompositeOperation = "source-over";
      g.drawImage(glow(gr.c), q.x - 26, q.y - 26 + b, 52, 52);
      g.save(); g.translate(q.x - 15, q.y - 15 + b); g.scale(1.25, 1.25); g.lineWidth = 2.6; g.lineJoin = "round"; g.strokeStyle = "#140c20"; g.stroke(P); g.fillStyle = "rgb(" + gr.c + ")"; g.fill(P, "evenodd"); g.restore();
    });
    W.gems.forEach(function (q) { var r = q.v > 2 ? 11 : 8, b = Math.sin(W.t * 5 + q.x) * 2; g.drawImage(glow(q.v > 2 ? "255,205,90" : "120,215,255"), q.x - r, q.y - r + b, r * 2, r * 2); });
    var L = W.foes.map(function (f) { return [f.y, drawFoe, f]; });
    W.pets.forEach(function (p) { L.push([p.y, drawPet, p]); });
    L.push([W.y, drawMe, null]); L.sort(function (a, b) { return a[0] - b[0]; });
    L.forEach(function (q) { if (q[2] && (Math.abs(q[2].x - ox) > v.w / 2 + 90 || Math.abs(q[2].y - oy) > v.h / 2 + 170)) return; q[1](W, q[2]); });
    W.shots.forEach(function (s) { // 부적
      var a = Math.atan2(s.vy, s.vx), k = 26 * Math.min(1, 0.4 + s.t * 5);
      g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.8; g.drawImage(glow(s.c), s.x - k, s.y - k, k * 2, k * 2); g.globalAlpha = 0.3; g.drawImage(glow(s.c), s.x - s.vx * 0.035 - k * 0.8, s.y - s.vy * 0.035 - k * 0.8, k * 1.6, k * 1.6); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      g.save(); g.translate(s.x, s.y); g.rotate(a); if (s.r > 13) g.scale(s.r / 12, s.r / 12); g.fillStyle = "#ffe9a8"; g.fillRect(-12, -6, 24, 12); g.strokeStyle = "#c2281f"; g.lineWidth = 1.6; g.strokeRect(-10, -4.2, 20, 8.4); g.beginPath(); g.moveTo(-6, 0); g.lineTo(-2, -2); g.lineTo(1, 2); g.lineTo(6, 0); g.stroke(); g.restore();
    });
    W.bad.forEach(function (s) { var r = 17 + Math.sin(W.t * 14) * 2; g.drawImage(glow(s.c || "255,60,90"), s.x - r, s.y - r, r * 2, r * 2); });
    if (W.chain) { var c = W.chain; trail(c.path, c.c, 1, W.t); g.globalCompositeOperation = "lighter"; g.drawImage(glow(c.c), c.x - 34, c.y - 34, 68, 68); g.globalCompositeOperation = "source-over"; }
    H.arts.over(g, glow); H.sword.plain(g); H.parade.plain(g); H.cage.plain(g); H.storm.plain(g); H.kit.plain(g); H.fx.world(g);
    W.fx.forEach(function (p) {
      var a = 1 - p.t / p.max;
      if (p.k === "dot") { g.fillStyle = "rgba(" + p.c + "," + a + ")"; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
      else if (p.k === "ring") { g.strokeStyle = "rgba(" + p.c + "," + a + ")"; g.lineWidth = 4 * a + 1; g.beginPath(); g.arc(p.x, p.y, p.r * (1.1 - a * a), 0, TAU); g.stroke(); }
      else if (p.k === "soul") { var r = p.r * (1 + p.t); g.globalAlpha = a; g.drawImage(glow("255,240,190"), p.x - r, p.y - p.t * 70 - r, r * 2, r * 2); var gone = p.h && !p.boss && X.THOUGHT[W.cfg.foe.id] && pic(thought(W.cfg.foe.id, "fade")); if (gone) drift(gone, p.x, p.y + p.h * 0.4 - p.t * 46, p.h, p.right); g.globalAlpha = 1; }
      else if (p.k === "path") trail(p.pts, p.c, a, W.t);
      else if (p.k === "text") word(p);
    });
    g.restore();
    if (!edge || edge.w !== w || edge.h !== h) { // 가장자리 어둠: 화면 크기가 바뀔 때만 새로 만듦
      var vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.66); vg.addColorStop(0, "rgba(8,4,18,0)"); vg.addColorStop(1, "rgba(8,4,18,0.62)"); edge = { w: w, h: h, fill: vg };
    }
    g.fillStyle = edge.fill; g.fillRect(0, 0, w, h);
    H.fx.screen(g, w, h);
  }

  function bar(x, y, ww, hh, p, c, back) { g.fillStyle = back || "rgba(10,6,20,0.7)"; g.fillRect(x, y, ww, hh); g.fillStyle = c; g.fillRect(x + 1.5, y + 1.5, Math.max(0, (ww - 3) * Math.min(1, p)), hh - 3); }
  function hud(W) {
    var foe = W.cfg.foe, st = W.st, top = H.safeTop || 0, bw = Math.min(w - 130 * K, 460 * K), x = (w - bw) / 2, y = top + 14 * K, i;
    bar(0, 0, w, 5 * K + top, W.xp / (st.need || X.need)(W.lv), "#7fd8ff"); // 맨 위 = 혼 조각
    if (st.trial && W.phase < 3) { // 새 수련: 차원문까지 남은 시간 · 눈금 = 떼거지(주황) 와 중간 대장(빨강)
      var T = H.trial, lf = Math.max(0, Math.ceil(T.DOOR - W.t)); text("차원문까지 " + Math.floor(lf / 60) + ":" + ("0" + lf % 60).slice(-2), w / 2, y + 14 * K, 15 * K, "#f6e2b0");
      bar(x, y + 22 * K, bw, 9 * K, W.t / T.DOOR, foe.color);
      [T.RUSH, T.MID].forEach(function (L, k) { L.forEach(function (q) { g.fillStyle = W.t >= q[0] ? "rgba(255,255,255,0.35)" : k ? "#ff5a4a" : "#ffb14a"; g.fillRect(Math.round(x + bw * q[0] / T.DOOR - 1.5 * K), y + 19 * K, 3 * K, 15 * K); }); });
    } else if (W.phase < 3) {
      var need = st.kill[W.phase - 1];
      text((W.phase === 1 ? "작은" : "큰") + " 사념체 " + (need - W.left) + "/" + need, w / 2, y + 14 * K, 15 * K, "#f6e2b0");
      bar(x, y + 22 * K, bw, 9 * K, 1 - W.left / need, foe.color);
    } else if (!W.bosses.length) { // 차원문이 열림 · 보스방에 막 들어섬
      if (W.door) { text("차원문이 열렸어요", w / 2, y + 14 * K, 15 * K, "#9ff4ea"); text("준비되면 들어가요", w / 2, y + 29 * K, 12 * K, "#d8fff4"); }
    } else {
      var hp = 0, mx = 0; W.bosses.forEach(function (b) { hp += Math.max(0, b.hp); mx += b.max; });
      text(foe.name + (W.bosses.length > 1 ? " 쌍혼" : " 본체"), w / 2, y + 14 * K, 16 * K, foe.color);
      bar(x, y + 22 * K, bw, 13 * K, hp / mx, foe.color);
    }
    for (i = 0; i < 3; i++) { g.beginPath(); g.arc(w / 2 + (i - 1) * 18 * K, y + 44 * K, 4.5 * K, 0, TAU); g.fillStyle = i < W.phase ? foe.color : "rgba(255,255,255,0.25)"; g.fill(); }
    text(st.name || W.st.n + "단", 12 * K, y + 14 * K, 16 * K, "rgb(" + W.st.c + ")", "left"); text("Lv." + W.lv, 12 * K, y + 32 * K, 12 * K, "#9fe4ff", "left");
    var own = H.test2.on ? [] : H.arts.list(), at = [0, 0]; own.forEach(function (q) { // 가진 술법(윗줄) · 수행(아랫줄)
      var row = q[4] ? 0 : 1, col = at[row]++, bx = (12 + col * 21) * K, by = y + (70 + row * 23) * K, z = 19 * K;
      g.fillStyle = q[2] ? "#ffd457" : row ? "rgba(40,52,80,0.85)" : "rgba(90,36,30,0.88)"; g.fillRect(bx, by, z, z); g.strokeStyle = q[2] ? "#fff" : "rgba(246,226,176,0.5)"; g.lineWidth = 1; g.strokeRect(bx, by, z, z);
      g.font = "900 " + 11 * K + "px HuntIcon, HuntDot, sans-serif"; g.textAlign = "center"; g.fillStyle = q[2] ? "#3a1a08" : "#f6e2b0"; g.fillText(q[0], bx + z / 2, by + z * 0.62);
      if (!q[2]) { g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(bx + 2 * K, by + z - 5 * K, z - 4 * K, 3 * K); g.fillStyle = "#ffd457"; g.fillRect(bx + 2 * K, by + z - 5 * K, (z - 4 * K) * q[1] / 10, 3 * K); }
    });
    H.shrine.list().forEach(function (q, k) { // 서낭당의 축복: 남은 시간
      var bx = 12 * K, by = y + (at[1] ? 116 : at[0] ? 93 : 70) * K, z = 19 * K; bx += k * 46 * K; g.fillStyle = "rgb(" + q[1] + ")"; g.fillRect(bx, by, z, z); g.strokeStyle = "#fff"; g.lineWidth = 1; g.strokeRect(bx, by, z, z);
      g.font = "900 " + 11 * K + "px HuntIcon, HuntDot, sans-serif"; g.textAlign = "center"; g.fillStyle = "#1a1020"; g.fillText(q[0], bx + z / 2, by + z * 0.62); g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(bx + 2 * K, by + z - 5 * K, z - 4 * K, 3 * K); g.fillStyle = "#fff"; g.fillRect(bx + 2 * K, by + z - 5 * K, (z - 4 * K) * q[2] / q[3], 3 * K);
      text(Math.ceil(q[2]) + "", bx + z + 4 * K, by + 14 * K, 12 * K, "#fff", "left");
    });
    var gt = H.shrine.tell(); if (gt) text(gt[0], w / 2, h / 2 + 22 * S - 97 * H.px.U * S, 14 * K, gt[1]); // 서낭당 게이지 위의 글
    if (W.combo > 1) text(W.combo + " 콤보", w - 12 * K, y + 74 * K, 17 * K, W.combo >= 20 ? "#ffd457" : "#fff", "right");
    var fl = H.world.flow(); if (fl >= 0.2) text("무아지경 " + Math.round(fl * 100) + "%", w - 12 * K, y + 94 * K, 14 * K, fl >= 1 ? "#ffd457" : "#9fe4ff", "right");
    if (note && note.t < note.max) { var a = Math.min(1, (note.max - note.t) * 3, note.t * 8); g.globalAlpha = a; text(note.text, w / 2, h * 0.27, (note.small ? 20 : 27) * K * Math.min(1, w / (400 * K)), note.c); g.globalAlpha = 1; }
  }
  function pad() {
    var s = H.input.stick, r = H.input.R * K, x, y, dx = 0, dy = 0;
    if (s) { x = s.x0; y = s.y0; dx = s.x - x; dy = s.y - y; var d = Math.hypot(dx, dy); if (d > r) { dx *= r / d; dy *= r / d; } } else { x = r + 30 * K; y = orbSeat().y; }
    g.globalAlpha = s ? 0.95 : 0.45;
    g.fillStyle = "rgba(20,14,34,0.55)"; g.strokeStyle = "rgba(246,226,176,0.75)"; g.lineWidth = 2.5 * K;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
    var im = pic("./assets/pixel/disc_taeguk.webp?v=1"), q = r * 0.46;
    if (im) g.drawImage(im, x + dx - q, y + dy - q, q * 2, q * 2); else { g.fillStyle = "#f6e2b0"; g.beginPath(); g.arc(x + dx, y + dy, q, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }
  function orb(W) {
    var o = orbSeat(), id = W.chain ? W.chain.id : W.orb.id, k = X.ORBS[id], hot = !!k.hold, b = H.music.beat(), ph = b - Math.floor(b), r = o.r * (1 + W.pulse * 0.06 - (W.chain ? 0.05 : 0)) * Math.min(1, 0.7 + W.orb.born * 3) * (1 - orbPop * orbPop * 0.16), c = k.c, a;
    // 조여드는 고리: 버튼 테두리에 닿는 순간 = 누르는 박
    g.globalCompositeOperation = "lighter"; a = r * (hot ? 2.2 : 1.7); g.globalAlpha = hot ? 0.75 : 0.45; g.drawImage(glow(c), o.x - a, o.y - a, a * 2, a * 2); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    if (!W.chain) { g.strokeStyle = "rgba(" + c + "," + (0.25 + ph * 0.75) + ")"; g.lineWidth = (2 + ph * 3) * K; g.beginPath(); g.arc(o.x, o.y, o.r * (1 + (1 - ph) * 0.95), 0, TAU); g.stroke(); }
    g.save(); g.beginPath(); g.arc(o.x, o.y, r, 0, TAU); g.clip();
    var bg = g.createRadialGradient(o.x - r * 0.3, o.y - r * 0.4, r * 0.1, o.x, o.y, r); bg.addColorStop(0, "rgba(" + c + ",0.95)"); bg.addColorStop(1, "rgba(18,8,34,0.95)"); g.fillStyle = bg; g.fillRect(o.x - r, o.y - r, r * 2, r * 2);
    // 구슬 안: 이번에 쏠 동료 얼굴 (없으면 이단)
    var pt = W.orb.pet, im = pic(pt ? pt.p.icon : "./assets/pixel/chars/kim_idan_portrait.webp?v=1"); if (im) { var iw = im.naturalWidth, ih = im.naturalHeight, z = r * 1.75 / Math.max(iw, ih); g.globalAlpha = 0.92; g.drawImage(im, o.x - iw * z / 2, o.y - ih * z / 2 + r * 0.08, iw * z, ih * z); g.globalAlpha = 1; }
    g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(" + c + ",0.16)"; g.fillRect(o.x - r, o.y - r, r * 2, r * 2); g.fillStyle = "rgba(255,255,255,0.3)"; g.beginPath(); g.ellipse(o.x - r * 0.25, o.y - r * 0.66, r * 0.42, r * 0.17, -0.35, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = "rgb(" + c + ")"; g.lineWidth = 4 * K; g.beginPath(); g.arc(o.x, o.y, r, 0, TAU); g.stroke();
    if (W.chain) { var left = Math.max(0, (W.chain.end - H.music.beat()) / (k.hold + 2 * H.world.level("chain"))); g.strokeStyle = "#fff"; g.lineWidth = 7 * K; g.beginPath(); g.arc(o.x, o.y, r + 7 * K, -Math.PI / 2, -Math.PI / 2 + TAU * left); g.stroke(); }
    if (hot) text(W.chain ? "꾹~ " + W.chain.n : "꾹 눌러!", o.x, o.y - o.r * 1.42, 19 * K, "rgb(" + c + ")");
    g.lineCap = "round"; orbSp.forEach(function (p) { var q = 1 - p.t / p.max, d = o.r * (0.9 + (1 - q * q) * p.d), e = d + o.r * 0.34 * q; g.strokeStyle = "rgba(" + p.c + "," + q + ")"; g.lineWidth = p.w * K * q + 0.5; g.beginPath(); g.moveTo(o.x + Math.cos(p.a) * d, o.y + Math.sin(p.a) * d); g.lineTo(o.x + Math.cos(p.a) * e, o.y + Math.sin(p.a) * e); g.stroke(); });
    if (orbPop > 0.75) { g.globalAlpha = (orbPop - 0.75) * 3; g.fillStyle = "#fff"; g.beginPath(); g.arc(o.x, o.y, r, 0, TAU); g.fill(); g.globalAlpha = 1; }
    if (orbPop > 0) { g.globalAlpha = orbPop; g.strokeStyle = "#fff"; g.lineWidth = 5 * K * orbPop; g.beginPath(); g.arc(o.x, o.y, o.r * (1.9 - orbPop * 0.8), 0, TAU); g.stroke(); g.globalAlpha = 1; }
    var j = W.judge; if (j && j.t < 0.55 && !W.chain) { g.globalAlpha = Math.min(1, (0.55 - j.t) * 4); text(j.name, Math.min(o.x, w - (j.name === "PERFECT" ? 86 : 60) * K), o.y - o.r * (hot ? 1.85 : 1.45) - j.t * 24 * K, (j.name === "PERFECT" ? 23 : 20) * K * (1 + Math.max(0, 0.1 - j.t) * 7), "rgb(" + j.c + ")", "", 23 * K); g.globalAlpha = 1; }
  }

  H.banner = function (t, c, small) { note = { text: t, c: c || "#ffd457", t: 0, max: small ? 1.1 : 2, small: small }; };
  H.onOrb = function (c, p) { orbPop = 1; for (var i = 0, n = p > 1.1 ? 16 : 9; i < n; i++) orbSp.push({ a: (i + Math.random() * 0.7) / n * TAU, d: 0.5 + Math.random() * 0.7 * p, w: 3 + Math.random() * 4, c: i % 3 ? c : "255,255,255", t: 0, max: 0.2 + Math.random() * 0.14 }); };
  function load(cfg) {
    var a = ["./assets/pixel/chars/kim_idan_portrait.webp?v=1", "./assets/pixel/disc_taeguk.webp?v=1"].concat(cfg.party.map(function (p) { return p.icon; }));
    if (!(H.px && H.px.on)) { // 도트 그림을 못 불러왔을 때만 예전 그림으로
      floor = makeFloor(rgb(cfg.foe.color));
      var poses = ["front", "back", "left", "right", "action", "action2"]; a = a.concat(poses.map(cfg.foe.img), cfg.foe2 ? poses.map(cfg.foe2.img) : [], [].concat.apply([], (cfg.team || []).map(function (t) { return poses.slice(0, 5).map(t.img); })), X.THOUGHT[cfg.foe.id] && !cfg.foe.low ? X.POSES.map(function (p) { return thought(cfg.foe.id, p); }) : [], ["front", "back", "left", "right", "cast"].map(function (p) { return chr("kim_idan_" + p); }));
      for (var i = 0; i < 17; i++) a.push(chr("kim_idan_walk_right_" + i));
      cfg.party.forEach(function (p) { a.push(p.pose("left"), p.pose("right")); });
    }
    a.forEach(pic);
    return Promise.all(a.map(function (s) { var m = IMG[s]; return m.complete ? 0 : new Promise(function (ok) { m.addEventListener("load", ok); m.addEventListener("error", ok); }); })).then(function () { // 풀어 놓기까지 끝내고 시작 (첫 장면에서 풀면 멈칫함)
      return Promise.all(a.map(function (s) { var m = IMG[s]; return m.decode && m.naturalWidth ? m.decode().catch(function () {}) : 0; }));
    });
  }

  H.draw = {
    init: function (canvas) { cv = canvas; g = cv.getContext("2d", { alpha: false }); size(); window.addEventListener("resize", size); },
    // 싸우기 전에 필요한 그림을 미리 부름
    ready: function (cfg) {
      note = null; return (H.px ? H.px.ready(cfg) : Promise.resolve()).then(function () { size(); return load(cfg); });
    },
    frame: function (W, dt) {
      if (note) note.t += dt; orbPop = Math.max(0, orbPop - dt * 5); orbSp = orbSp.filter(function (p) { return (p.t += dt) < p.max; });
      g.setTransform(dpr, 0, 0, dpr, 0, 0); world(W); hud(W);
      if (!W.over) { pad(); orb(W); H.guide(W, text, { w: w, h: h, K: K, orb: orbSeat(), stick: { x: (H.input.R + 30) * K } }); }
    },
    scene: function (fn, tip) { // 도트 화면에 fn 이 그린 장면을 옮김 (이계의 문)
      var v = { w: w, h: h, dpr: dpr, S: S }; H.px.begin(v); fn(); g.setTransform(dpr, 0, 0, dpr, 0, 0); H.px.blit(g, v, 1);
      if (tip) { g.globalAlpha = 0.6; text(tip, w / 2, h - 22 * K, 13 * K, "#cfc3dc"); g.globalAlpha = 1; }
    },
    quality: function (q) { fine = q; size(); },
    rest: function () { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0f1520"; g.fillRect(0, 0, cv.width, cv.height); }
  };
})();
