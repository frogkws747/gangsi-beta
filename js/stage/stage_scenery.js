/**
 * 그림 배경 (stage_scenery) — 곡에 scenery 가 있으면 네온 배경(S.neon) 대신 이걸 쓴다
 * - 그림 여러 장을 곡 시간표대로 바꿈 (잔잔한 곡: 천천히 겹쳐 / 신나는 곡: 컷 전환 번쩍)
 * - 장면 종류
 *     그림 한 장: { src, from, focus, focusY, pan:[가로 시작,끝], panY:[세로 시작,끝] } → 장면 동안 카메라가 천천히 훑음
 *     포스터 펼침: { poster:{bg, atlas, logo, parts, popFrom, popTo, logoAt}, from } → stage_poster.js 가 그림
 *     만화 컷:   { comic:[{src, pan}], from, step } → 컷이 한 장씩 미끄러져 들어와 만화 한 쪽이 되고,
 *               다 모이면 컷마다 확대해서 훑음 (컷 바뀔 때 하얗게 번쩍)
 * - 날리는 것(fx): 벚꽃잎 / 햇빛 먼지 / 민들레 씨 / 낙엽 / 눈 / 반딧불(+별똥별) / 부적 종이 / 속도선
 *            + 음표(note) / 스프레이 물감(spray) / 바퀴 불꽃(spark, 박자마다 튐) / 빙글빙글 별(star) / 비(rain)
 * - 박자 컷(stage_cutfx.js): 장면에 cut: "slash"(사선으로 갈라져 위아래에서 쾅) · scenery.quads(네 칸 탕탕탕탕 → 가운데 한 장이 커짐)
 * - face: [가로, 세로] = 그림 속 얼굴 자리 → 카메라가 훑거나 화면 비율이 달라도 얼굴이 화면 밖으로 안 나감
 * - fade: 이 장면만 부드럽게 겹치는 초 · kick: 박자마다 통 튀는 크기 (안 적으면 0.025)
 * - siren: true → 박자마다 빨강·파랑 경광등 빛
 * - beat: "bounce"(박자마다 그림이 통 튐) / "pop"(마디마다 만화 집중선 '쾅' + 흔들림) / "neon"(네온이 박자에 깜빡)
 * - 판정 반응: scenery.hit = "soft"(계절 바람 한 줄기) / "ink"(먹물 튀김 + 부적 종이 + 번쩍)
 * - (댄스 구간의 곡 주인 강시 그림 scenery.dancer 는 이제 그리지 않음)
 * stage_neon.js 다음, stage_main.js 전에 불러온다.
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var song = S.SONG;
  if (!song || !song.scenery) return;

  var SC = song.scenery;
  var FADE = SC.fade == null ? 2.5 : SC.fade; // 그림이 바뀌는 데 걸리는 초 (0 = 컷 전환)
  var INK = SC.hit === "ink";
  var beatSec = 60 / song.bpm;
  var hearts = SC.hearts && window.GangsiHearts ? window.GangsiHearts(SC.hearts) : null; // 선율에 맞춘 햇살 빛가루 (heart_fx.js)
  var barSec = beatSec * song.beatsPerBar;

  function pic(src) {
    var o = { img: new Image(), ready: false, src: src };
    o.img.onload = function () { o.ready = true; };
    return o;
  }
  var scenes = SC.scenes.map(function (s, i) {
    var o = {
      from: s.from, fx: s.fx || "dust", focus: s.focus == null ? 0.4 : s.focus, focusY: s.focusY == null ? 0.5 : s.focusY,
      pan: s.pan, panY: s.panY, siren: !!s.siren, beat: s.beat || "", step: s.step || barSec * 2, panDur: s.panDur || barSec * 4
    };
    o.cut = s.cut || ""; o.face = s.face; o.fade = s.fade == null ? FADE : s.fade; o.kick = s.kick || 0.025;
    o.threads = s.threads || 0; // 위에서 드리운 붉은 실 (0~1)
    if (s.poster) o.poster = s.poster; // 포스터 펼침 (stage_poster.js)
    else if (s.comic) o.comic = s.comic.map(function (c) { var p = pic(c.src); p.pan = c.pan || [0.3, 0.7]; return p; });
    else o.pic = pic(s.src);
    return o;
  });
  scenes.forEach(function (s, i) { s.to = i + 1 < scenes.length ? scenes[i + 1].from : song.endSec; });

  var parts = [], stars = [], splats = [], pops = [];
  var lastBeat = -1, beatKick = 0;
  var imp = { flash: 0, red: 0, cut: 0, shake: 0, punch: 0 };
  var lastT = 0, gust = 0, lastScene = -1;
  var chartRef = null;

  // 날림 효과 모양: 색 · 크기 · 떨어지는 속도(화면 높이 비율/초) · 흔들림 · 가로 속도
  var FX = {
    petal: { colors: ["#ffc4d8", "#ffd9e6", "#ff9ec4"], size: [3, 6], fall: 0.07, sway: 0.05, n: 34 },
    dust: { colors: ["#fff6c8", "#ffffff"], size: [1, 2.4], fall: -0.01, sway: 0.02, n: 28, glow: true },
    seed: { colors: ["#fffaf0", "#ffe9c0"], size: [2, 3.5], fall: -0.02, sway: 0.06, n: 18, glow: true },
    leaf: { colors: ["#e8892c", "#c9541e", "#f2b13a"], size: [3, 6], fall: 0.08, sway: 0.07, n: 30 },
    snow: { colors: ["#ffffff", "#eef6ff"], size: [1.5, 4], fall: 0.05, sway: 0.03, n: 60 },
    firefly: { colors: ["#fff38a", "#d8ff8a"], size: [1.5, 3], fall: 0, sway: 0.04, n: 26, glow: true, blink: true },
    paper: { colors: ["#f6cf55", "#ffd96b"], size: [5, 8], fall: 0.12, sway: 0.12, n: 14 },
    note: { colors: ["#7dffa8", "#ffe14a", "#ffffff", "#8fe8ff"], size: [7, 11], fall: -0.07, sway: 0.06, n: 12, glow: true },
    spray: { colors: ["#ff5fa2", "#4fd8ff", "#ffe14a", "#6dff8a", "#b07cff"], size: [1.5, 4.5], fall: 0.012, sway: 0.04, n: 46 },
    spark: { colors: ["#ffd25a", "#ff9a3c", "#fff3b0"], size: [5, 12], fall: 0, sway: 0, n: 0, glow: true, gravity: 1.5 },
    star: { colors: ["#ffe14a", "#fff2a0", "#ffb43c"], size: [5, 9], fall: 0, sway: 0.03, n: 12, blink: true, glow: true },
    speed: { colors: ["rgba(255,255,255,0.55)", "rgba(255,220,160,0.5)"], size: [30, 90], fall: 0, sway: 0, n: 16, vx: -1.6 },
    rain: { colors: ["rgba(200,220,255,0.5)", "rgba(170,195,235,0.4)"], size: [16, 34], fall: 1.7, sway: 0, n: 46, burst: 4 },
    none: { colors: ["#fff"], size: [1, 1], fall: 0, sway: 0, n: 0 }
  };

  function sceneIndexAt(t) {
    var k = 0;
    for (var i = 0; i < scenes.length; i++) if (t >= scenes[i].from) k = i;
    return k;
  }
  function sectionAt(t) {
    if (!chartRef) return null;
    for (var i = 0; i < chartRef.sections.length; i++) {
      var s = chartRef.sections[i];
      if (t >= s.t0 && t < s.t1) return s;
    }
    return null;
  }
  function lerp(a, b, k) { return a + (b - a) * Math.max(0, Math.min(1, k)); }
  function ease(k) { k = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - k, 3); }

  // 그림을 칸에 꽉 채우기 (넘치는 쪽은 fx, fy 위치를 중심으로 자름 · face 를 주면 머리끝~턱이 화면 안에 남게)
  var bleed = 0; // 흔들릴 때 가장자리가 비지 않게 더 크게 그리는 폭
  function place(im, fx, fy, x0, w, h, zoom, face) {
    x0 -= bleed; w += bleed * 2;
    var k = Math.max(w / im.width, (h + bleed * 2) / im.height) * zoom;
    var dw = im.width * k, dh = im.height * k;
    var dx = Math.min(x0, Math.max(x0 + w - dw, x0 + w / 2 - dw * fx));
    var dy = h / 2 - dh * fy;
    if (face) dy = Math.max(h * 0.07 - dh * (face[1] - 0.2), Math.min(h * 0.94 - dh * (face[1] + 0.13), dy));
    dy = Math.min(-bleed, Math.max(h + bleed - dh, dy));
    return [dx, dy, dw, dh];
  }
  function cover(ctx, im, fx, fy, x0, w, h, zoom, alpha, face) {
    var p = place(im, fx, fy, x0, w, h, zoom, face);
    ctx.globalAlpha = alpha;
    ctx.drawImage(im, p[0], p[1], p[2], p[3]);
  }
  function eyeAt(sc, t) { // 지금 카메라가 보는 곳 [가로, 세로]
    var k = (t - sc.from) / Math.max(0.1, sc.to - sc.from);
    return [sc.pan ? lerp(sc.pan[0], sc.pan[1], k) : sc.focus, sc.panY ? lerp(sc.panY[0], sc.panY[1], k) : sc.focusY];
  }
  var cuts = S.cutFx ? S.cutFx(SC, scenes, beatSec, function (im, sc, t, x0, w, h, zoom) { var e = eyeAt(sc, t); return place(im, e[0], e[1], x0, w, h, zoom, sc.face); }) : null;

  var mv = SC.mv && S.makeMV ? S.makeMV(SC.mv, song) : null, mvWas = false; // 중간중간 나오는 도트 장면 (stage_mv.js)

  // 만화 한 쪽: 컷이 차례로 미끄러져 들어와 세로로 쌓임
  function comicPage(ctx, sc, e, x0, w, h, bounce) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#11131c";
    ctx.fillRect(x0, 0, w, h);
    var im0 = sc.comic[0].img, a = sc.comic[0].ready ? im0.width / im0.height : 2.33;
    var gap = Math.max(6, h * 0.02);
    var pw = Math.min(w * 0.94, ((h * 0.86 - gap * 2) / 3) * a), ph = pw / a;
    var y0 = (h - (ph * 3 + gap * 2)) / 2;
    for (var i = 0; i < sc.comic.length; i++) {
      var c = sc.comic[i];
      var s = (e - i * sc.step) / 0.4;
      if (s <= 0 || !c.ready) continue;
      var k = ease(s), dir = i % 2 ? -1 : 1;
      var cx = x0 + w / 2 + (1 - k) * w * dir, cy = y0 + i * (ph + gap) + ph / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(dir * (0.012 + (1 - k) * 0.08));
      var z = 1 + 0.01 * bounce;
      ctx.scale(z, z);
      ctx.fillStyle = "#f4efe4";
      ctx.fillRect(-pw / 2 - 4, -ph / 2 - 4, pw + 8, ph + 8);
      ctx.drawImage(c.img, -pw / 2, -ph / 2, pw, ph);
      if (s < 1.6) { // 들어오는 순간 하얗게 번쩍
        ctx.fillStyle = "rgba(255,255,255," + (0.7 * Math.max(0, 1 - s / 1.6)).toFixed(3) + ")";
        ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      }
      ctx.restore();
    }
  }

  // 장면 하나 그리기. side = 가로 화면 부적판 쪽(어둡게 깔 배경)
  function drawScene(ctx, sc, t, x0, w, h, zoom, alpha, bounce, side) {
    var e = t - sc.from;
    if (sc.poster) { if (S.posterFx) S.posterFx.draw(ctx, sc, t, x0, w, h, zoom, alpha, bounce, side, song); return; }
    if (sc.comic) {
      var reveal = sc.step * sc.comic.length + sc.step; // 다 모인 뒤 한 박자 더 보여 줌
      if (e < reveal) {
        if (side) { ctx.globalAlpha = alpha; ctx.fillStyle = "#11131c"; ctx.fillRect(x0, 0, w, h); return; }
        ctx.save();
        ctx.globalAlpha = alpha;
        comicPage(ctx, sc, e, x0, w, h, bounce);
        ctx.restore();
        return;
      }
      // 컷마다 확대해서 훑기
      var q = (e - reveal) / sc.panDur, n = Math.floor(q) % sc.comic.length, c = sc.comic[n];
      if (!c.ready) return;
      cover(ctx, c.img, side ? 0.8 : lerp(c.pan[0], c.pan[1], q - Math.floor(q)), 0.5, x0, w, h, zoom * (1.04 + 0.08 * (q - Math.floor(q))), alpha);
      return;
    }
    if (!sc.pic.ready) return;
    var eye = eyeAt(sc, t);
    cover(ctx, sc.pic.img, side ? 0.8 : eye[0], eye[1], x0, w, h, zoom, alpha, side ? null : sc.face);
  }

  function shoot() {
    stars.push({ x: 0.35 + Math.random() * 0.7, y: Math.random() * 0.3, life: 0, max: 0.9 + Math.random() * 0.5, len: 0.12 + Math.random() * 0.1 });
  }

  function spawn(kind, anywhere) {
    var f = FX[kind];
    return {
      kind: kind,
      x: f.vx ? (anywhere ? Math.random() : 1.1) : Math.random(),
      y: f.vx || anywhere ? Math.random() : f.fall >= 0 ? -0.05 : 1.05,
      s: f.size[0] + Math.random() * (f.size[1] - f.size[0]),
      c: f.colors[Math.floor(Math.random() * f.colors.length)],
      v: f.fall * (0.6 + Math.random() * 0.8),
      vx: (f.vx || 0) * (0.7 + Math.random() * 0.6),
      ph: Math.random() * 6.28,
      spin: Math.random() * 6.28
    };
  }

  // 바퀴 불꽃: 아래쪽 한 점에서 위로 튀었다가 떨어짐
  function sparkBurst(n, cx) {
    var x = cx == null ? 0.3 + Math.random() * 0.4 : cx;
    for (var i = 0; i < n; i++) {
      var p = spawn("spark", true);
      p.x = x + (Math.random() - 0.5) * 0.06; p.y = 0.86 + Math.random() * 0.06;
      p.v = -(0.5 + Math.random() * 0.7); p.vx = (Math.random() - 0.5) * 0.9;
      parts.push(p);
    }
  }
  // 붉은 실: 위에서 드리워 살랑이다가, 실이 없는 장면으로 넘어가면 금빛으로 끊어져 말려 올라감
  var thr = 0, cutK = 0;
  function drawThreads(ctx, t, x0, w, h) {
    if (thr < 0.02 && cutK <= 0) return;
    ctx.save(); ctx.lineCap = "round"; ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < 9; i++) {
      var x = x0 + w * (0.06 + i * 0.11), len = h * (0.22 + ((i * 37) % 10) / 22) * (cutK > 0 ? cutK * cutK : Math.min(1, thr * 1.4)), sw = Math.sin(t * 0.9 + i * 1.7) * w * 0.02 + Math.sin(beatKick * 3 + i) * beatKick * w * 0.006;
      ctx.beginPath(); ctx.moveTo(x, -4);
      if (cutK > 0) ctx.quadraticCurveTo(x + Math.sin(cutK * 14 + i) * w * 0.05, len * 0.6, x + sw * 2, len);
      else ctx.quadraticCurveTo(x - sw, len * 0.55, x + sw, len);
      var c = cutK > 0 ? "255,214,120" : "255,64,56", a = cutK > 0 ? cutK : 0.4 + 0.45 * thr;
      ctx.strokeStyle = "rgba(" + c + "," + (a * 0.2).toFixed(3) + ")"; ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = "rgba(" + c + "," + a.toFixed(3) + ")"; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.restore();
  }
  function starPath(ctx, r) {
    ctx.beginPath();
    for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.42 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath();
  }

  function drawPart(ctx, p, t, x0, w, h) {
    var g = FX[p.kind];
    var px = x0 + p.x * w, py = p.y * h;
    ctx.globalAlpha = g.blink ? 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2 + p.ph)) : 0.9;
    ctx.fillStyle = p.c;
    if (g.glow) { ctx.shadowColor = p.c; ctx.shadowBlur = p.s * 4; }
    if (p.kind === "spark") { // 불꽃: 날아가는 방향으로 짧은 꼬리
      ctx.strokeStyle = p.c;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - p.vx * p.s * 3, py - p.v * p.s * 3);
      ctx.stroke();
    } else if (p.kind === "note") { // 음표: 동그란 머리 + 기둥 + 깃발, 박자마다 통 커짐
      var ns = p.s * (1 + 0.35 * beatKick);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.sin(t * 2 + p.ph) * 0.25);
      ctx.beginPath();
      ctx.ellipse(0, 0, ns * 0.55, ns * 0.4, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(ns * 0.4, -ns * 1.6, ns * 0.16, ns * 1.6);
      ctx.beginPath();
      ctx.moveTo(ns * 0.56, -ns * 1.6);
      ctx.quadraticCurveTo(ns * 1.2, -ns * 1.2, ns * 0.9, -ns * 0.7);
      ctx.lineTo(ns * 0.56, -ns * 1.1);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === "star") { // 빙글빙글 별
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.spin);
      starPath(ctx, p.s * (1 + 0.3 * beatKick));
      ctx.fill();
      ctx.restore();
    } else if (p.kind === "rain") { // 비: 살짝 기운 가는 줄
      ctx.strokeStyle = p.c; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - p.s * 0.16, py + p.s); ctx.stroke();
    } else if (p.kind === "speed") {
      ctx.strokeStyle = p.c;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + p.s, py);
      ctx.stroke();
    } else if (p.kind === "paper") { // 부적 종이: 노란 쪽지에 붉은 줄
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.spin);
      ctx.fillRect(-p.s * 0.6, -p.s, p.s * 1.2, p.s * 2);
      ctx.fillStyle = "#c8332a";
      ctx.fillRect(-p.s * 0.12, -p.s * 0.7, p.s * 0.24, p.s * 1.4);
      ctx.restore();
    } else if (p.kind === "petal" || p.kind === "leaf") {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.spin);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, p.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  S.neon = {
    load: function () {
      scenes.forEach(function (s) {
        if (s.poster) { if (S.posterFx) S.posterFx.load(s, song); return; }
        (s.comic || [s.pic]).forEach(function (p) { p.img.src = p.src; });
      });
    },
    build: function (chart) { chartRef = chart; parts = []; splats = []; },
    prewarm: function () { imp.flash = imp.red = imp.punch = 0; },
    pauseAll: function () {},
    reset: function () { if (hearts) hearts.clear(); parts = []; splats = []; pops = []; thr = cutK = 0; lastScene = -1; lastBeat = -1; },
    kick: function (power) {
      var kind = scenes[sceneIndexAt(lastT)].fx;
      if (INK) {
        // 먹물이 툭 튀고 부적 종이가 흩날림
        imp.flash = Math.min(1, imp.flash + 0.35 * power);
        splats.push({ x: 0.15 + Math.random() * 0.7, y: 0.15 + Math.random() * 0.55, r: 0.03 + 0.015 * power, life: 0, seed: Math.random() * 99 });
        for (var j = 0; j < 4; j++) { var q = spawn("paper", true); q.y = Math.random() * 0.4; parts.push(q); }
        return;
      }
      imp.flash = Math.min(1, imp.flash + 0.18 * power);
      gust = Math.min(1, gust + 0.5 * power);
      var extra = Math.round(6 * power);
      for (var i = 0; i < extra; i++) { var p = spawn(kind, true); p.x = Math.random() * 0.4; p.boost = 1; parts.push(p); }
      if (kind === "firefly" && Math.random() < 0.7) shoot();
      if (kind === "spark") sparkBurst(Math.round(4 + 6 * power));
    },
    burst: function () {
      imp.flash = 0.8;
      gust = 1;
      if (INK) imp.cut = 1;
      if (scenes[sceneIndexAt(lastT)].fx === "firefly") { shoot(); shoot(); }
    },
    missHit: function () { imp.red = 1; },
    update: function (t) {
      var dt = Math.max(0, Math.min(0.1, t - lastT)), hit = cuts && dt > 0 ? cuts.hit(t - dt, t) : null;
      lastT = t;
      if (hearts) hearts.update(t, dt);
      imp.flash *= Math.exp(-dt * 5);
      imp.red *= Math.exp(-dt * 4);
      imp.cut *= Math.exp(-dt * 7);
      imp.shake *= Math.exp(-dt * 6);
      gust *= Math.exp(-dt * 1.6);
      var si = sceneIndexAt(t), sc = scenes[si];
      if (sc.threads) { thr += (sc.threads - thr) * Math.min(1, dt * 1.5); cutK = 0; }
      else if (thr > 0.05) { thr = 0; cutK = 1; imp.flash = 1; }
      cutK = Math.max(0, cutK - dt * 0.8);
      if (si !== lastScene) { if (lastScene >= 0 && sc.fade === 0) imp.cut = 1; lastScene = si; }
      if (cuts && dt > 0) cuts.listen(t);
      if (!cuts || !cuts.frozen(t)) imp.punch *= Math.exp(-dt * 6); // 멈칫하는 동안엔 확 다가온 채로 멈춤
      if (hit) { imp.shake = Math.max(imp.shake, hit[0]); if (hit[1]) { imp.cut = hit[1]; imp.punch = 1; } }
      // 만화 컷 확대가 다음 컷으로 넘어갈 때도 번쩍
      if (sc.comic) {
        var rv = sc.step * (sc.comic.length + 1), q = (t - sc.from - rv) / sc.panDur, q0 = (t - dt - sc.from - rv) / sc.panDur;
        if (q >= 0 && Math.floor(q) !== Math.floor(q0)) imp.cut = 1;
      }
      // 포스터 로고가 "쾅": 번쩍 · 흔들림 · 부적 종이가 가운데서 사방으로
      if (sc.poster && t >= sc.poster.logoAt && t - dt < sc.poster.logoAt && dt > 0) {
        imp.cut = 1;
        imp.shake = 1;
        for (var b = 0; b < 22; b++) {
          var pp = spawn("paper", true), an = Math.random() * 6.28, sp = 0.5 + Math.random() * 0.9;
          pp.x = 0.5; pp.y = S.posterFx && S.posterFx.logoY ? S.posterFx.logoY : 0.5; pp.vx = Math.cos(an) * sp; pp.v = Math.sin(an) * sp * 0.8; pp.s *= 1.3;
          parts.push(pp);
        }
      }
      if (sc.fx === "firefly" && Math.random() < dt * 0.35) shoot();
      // 박자마다: 음표·별 통통 / 불꽃 튐 / 마디 첫 박에 만화 집중선
      beatKick *= Math.exp(-dt * 7);
      var bn = Math.floor((t - song.firstBeatSec) / beatSec);
      if (bn !== lastBeat && t >= song.firstBeatSec && dt > 0) {
        lastBeat = bn;
        beatKick = 1;
        if (sc.fx === "spark") sparkBurst(bn % 2 ? 4 : 8);
        if (sc.fx === "note" && Math.random() < 0.6) parts.push(spawn("note", false));
        if (sc.beat === "pop" && bn % song.beatsPerBar === 0) { pops.push({ life: 0 }); imp.shake = Math.max(imp.shake, 0.45); }
      }
      pops = pops.filter(function (q) { q.life += dt; return q.life < 0.45; });
      stars = stars.filter(function (s) { s.life += dt; return s.life < s.max; });
      splats = splats.filter(function (s) { s.life += dt; return s.life < 0.9; });
      var kind = sc.fx, f = FX[kind] || FX.none;
      // 그림이 바뀌면 날리는 것도 서서히 바뀜: 다른 종류는 화면 밖으로 빠지면 사라짐
      var mine = 0;
      parts.forEach(function (p) { if (p.kind === kind) mine++; });
      if (!parts.length) for (var i = 0; i < f.n; i++) parts.push(spawn(kind, true));
      else if (mine < f.n && Math.random() < 0.5) for (var bn = f.burst || 1; bn > 0; bn--) parts.push(spawn(kind, f.fall === 0 && !f.vx));
      parts = parts.filter(function (p) {
        var g = FX[p.kind];
        if (g.gravity) p.v += g.gravity * dt;
        p.y += p.v * dt;
        p.x += p.vx * dt + Math.sin(t * 0.8 + p.ph) * g.sway * dt + gust * 0.25 * dt * (p.boost ? 1.6 : 1);
        if (gust > 0.05) p.spin += dt * 6 * gust;
        p.spin += dt * (p.kind === "paper" ? 5 : 2);
        if (g.fall === 0 && !g.vx) { p.y += Math.sin(t * 0.6 + p.ph) * 0.01 * dt; p.x += Math.cos(t * 0.5 + p.ph) * 0.01 * dt; }
        var out = p.y > 1.08 || p.y < -0.08 || p.x < -0.2 || p.x > 1.2;
        return !out && (p.kind === kind || p.kind === "paper" || Math.random() > 0.004);
      });
    },

    draw: function (ctx, t, w, h, bounce, x0) {
      x0 = x0 || 0;
      var i = sceneIndexAt(t);
      var cur = scenes[i];
      var prev = i > 0 && cur.fade > 0 ? scenes[i - 1] : null;
      var mix = prev ? Math.min(1, (t - cur.from) / cur.fade) : 1;
      // 박자 숨쉬기 (신나는 곡은 더 크게) + 아주 천천히 다가가는 카메라
      var zoom = 1.02 + (INK ? 0.03 : 0.012) * bounce + ((t - cur.from) % 60) * 0.0004;
      if (cur.beat === "bounce" || cur.beat === "pop") zoom += cur.kick * beatKick; // 박자마다 그림이 통
      zoom += 0.13 * imp.punch; // 컷이 쾅 맞붙는 순간 확 다가왔다 돌아감
      var mvOn = !!mv && mv.on(t), mvFull = mvOn && mv.full(t), mvPre = !!mv && mv.early(t);
      if (mv && mvOn !== mvWas) { mvWas = mvOn; var lb = document.getElementById("dance-label"); if (lb) lb.style.visibility = mvOn ? "hidden" : ""; } // 구간 이름이 기술 이름을 가리지 않게
      var VW = ctx.canvas.clientWidth || window.innerWidth;
      var sideOn = VW - w > 40, ox = x0 > 0 ? 0 : x0 + w, ow = VW - w;
      // 가로 화면: 부적판 쪽에도 같은 그림을 어둡게 깔아 화면이 이어지게
      if (sideOn) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, 0, ow, h);
        ctx.clip();
        if (prev && mix < 1) drawScene(ctx, prev, t, ox, ow, h, zoom, 1, bounce, true);
        drawScene(ctx, cur, t, ox, ow, h, zoom, prev ? mix : 1, bounce, true);
        if (mvFull) mv.side(ctx, ox, ow, h);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(18,13,22,0.55)";
        ctx.fillRect(ox, 0, ow, h);
        ctx.restore();
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, 0, w, h);
      ctx.clip();
      bleed = cuts && imp.shake > 0.02 ? imp.shake * Math.min(w, h) * 0.016 : 0;
      if (imp.shake > 0.02) { var sk = imp.shake * Math.min(w, h) * 0.03; ctx.translate((Math.random() - 0.5) * sk, (Math.random() - 0.5) * sk); }
      var full = function () {
        if (mvPre) { ctx.fillStyle = "#04020a"; ctx.fillRect(x0 - 20, -20, w + 40, h + 40); return; }
        if (mvFull) { mv.draw(ctx, t, x0, w, h, bleed); return; }
        if (prev && mix < 1) drawScene(ctx, prev, t, x0, w, h, zoom, 1, bounce, false);
        drawScene(ctx, cur, t, x0, w, h, zoom, prev ? mix : 1, bounce, false);
        if (mvOn) mv.draw(ctx, t, x0, w, h, bleed);
      };
      if (cuts) cuts.draw(ctx, t, x0, w, h, zoom, full); else full();
      bleed = 0;
      ctx.globalAlpha = 1;

      if (hearts) hearts.draw(ctx, x0, 0, w, h);

      // 경광등: 박자마다 빨강 ↔ 파랑
      if (cur.siren) {
        var b = Math.floor((t - song.firstBeatSec) / beatSec);
        var red = b % 2 === 0;
        var gx = red ? x0 : x0 + w;
        var sg = ctx.createRadialGradient(gx, 0, 4, gx, 0, Math.max(w, h) * 0.9);
        var col = red ? "255,40,60" : "40,110,255";
        sg.addColorStop(0, "rgba(" + col + "," + (0.18 + 0.4 * bounce).toFixed(3) + ")");
        sg.addColorStop(1, "rgba(" + col + ",0)");
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = sg;
        ctx.fillRect(x0, 0, w, h);
        ctx.globalCompositeOperation = "source-over";
      }

      // 네온 깜빡: 박자마다 분홍·하늘색 빛이 번쩍 (가끔 지직)
      if (cur.beat === "neon") {
        var nb = Math.floor((t - song.firstBeatSec) / beatSec), pink = nb % 2 === 0;
        var na = 0.1 + 0.32 * beatKick + (Math.random() < 0.04 ? 0.15 : 0);
        var ng = ctx.createRadialGradient(pink ? x0 + w * 0.85 : x0 + w * 0.15, h * 0.25, 4, pink ? x0 + w * 0.85 : x0 + w * 0.15, h * 0.25, Math.max(w, h) * 0.8);
        var nc = pink ? "255,70,170" : "60,210,255";
        ng.addColorStop(0, "rgba(" + nc + "," + na.toFixed(3) + ")");
        ng.addColorStop(1, "rgba(" + nc + ",0)");
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = ng;
        ctx.fillRect(x0, 0, w, h);
        ctx.globalCompositeOperation = "source-over";
      }
      // 만화 집중선 '쾅': 가운데로 모이는 하얀 선 + 노란 별 번쩍
      if (!mvOn) pops.forEach(function (q) {
        var k = q.life / 0.45, a = 1 - k, cx = x0 + w * 0.5, cy = h * 0.55, R = Math.max(w, h) * 0.75;
        ctx.save();
        ctx.globalAlpha = a * 0.85;
        ctx.fillStyle = "#ffffff";
        for (var li = 0; li < 28; li++) {
          var la = li * 0.2244 + (li % 3) * 0.05, r0 = R * (0.42 + ((li * 17) % 9) / 40) * (1 - 0.25 * ease(k)), wd = 0.018 + ((li * 7) % 4) * 0.006;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(la) * r0, cy + Math.sin(la) * r0);
          ctx.lineTo(cx + Math.cos(la - wd) * R, cy + Math.sin(la - wd) * R);
          ctx.lineTo(cx + Math.cos(la + wd) * R, cy + Math.sin(la + wd) * R);
          ctx.fill();
        }
        ctx.globalAlpha = a;
        ctx.fillStyle = "#ffe14a";
        ctx.translate(x0 + w * 0.82, h * 0.22);
        ctx.rotate(k * 1.5);
        starPath(ctx, Math.min(w, h) * (0.04 + 0.05 * ease(k * 2)));
        ctx.fill();
        ctx.restore();
      });

      // 먹물 튀김 (성공할 때): 울퉁불퉁한 먹 덩어리 + 사방으로 튀는 방울
      splats.forEach(function (s) {
        var k = s.life / 0.9, a = k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9;
        var px = x0 + s.x * w, py = s.y * h, r = s.r * Math.min(w, h) * (0.75 + 0.35 * ease(k * 4));
        ctx.globalAlpha = Math.max(0, a) * 0.92;
        ctx.fillStyle = "#0d0606";
        ctx.beginPath();
        ctx.arc(px, py, r * 0.8, 0, Math.PI * 2);
        for (var l = 0; l < 6; l++) { // 덩어리 가장자리 혹
          var la = s.seed + l * 1.05, lr = r * (0.35 + ((l * 29) % 7) / 18);
          ctx.moveTo(px + Math.cos(la) * r * 0.75 + lr, py + Math.sin(la) * r * 0.75);
          ctx.arc(px + Math.cos(la) * r * 0.75, py + Math.sin(la) * r * 0.75, lr, 0, Math.PI * 2);
        }
        ctx.fill();
        for (var d = 0; d < 10; d++) { // 튀는 방울
          var ang = s.seed * 3 + d * 0.63, dist = r * (1.4 + ((d * 37) % 10) / 5) * ease(k * 3);
          var dr = r * (0.06 + ((d * 13) % 5) / 40);
          ctx.beginPath();
          ctx.arc(px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, dr, 0, Math.PI * 2);
          ctx.fill();
        }
        // 금빛 테두리 한 줄 (어두운 그림 위에서도 보이게)
        ctx.globalAlpha = Math.max(0, a) * 0.6;
        ctx.strokeStyle = "#f6cf55";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, r * (1.25 + 0.6 * ease(k * 2)), 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      drawThreads(ctx, t, x0, w, h);
      // 날리는 것들 (도트 장면에서는 쉼)
      if (!mvOn && !mvPre) parts.forEach(function (p) { drawPart(ctx, p, t, x0, w, h); });
      ctx.globalAlpha = 1;
      // 별똥별: 오른쪽 위에서 왼쪽 아래로 긴 꼬리
      stars.forEach(function (s) {
        var k = s.life / s.max;
        var hx = x0 + (s.x - k * 0.35) * w, hy = (s.y + k * 0.22) * h;
        var tx = hx + s.len * w, ty = hy - s.len * h * 0.62;
        var gr = ctx.createLinearGradient(hx, hy, tx, ty);
        var a = Math.sin(k * Math.PI);
        gr.addColorStop(0, "rgba(255,255,235," + a.toFixed(3) + ")");
        gr.addColorStop(1, "rgba(160,200,255,0)");
        ctx.strokeStyle = gr;
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,240," + a.toFixed(3) + ")";
        ctx.shadowColor = "#fff8d0";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(hx, hy, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // (댄스 구간에 곡 주인 강시가 작게 통통 뛰던 그림은 뺌 — 어색하다는 의견)

      // 판정 반응: 성공 = 빛 / 실패 = 붉은 기운 / 컷 전환 = 하얗게 번쩍
      if (imp.flash > 0.02) {
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = (INK ? "rgba(255,210,120," : "rgba(255,226,170,") + (0.16 * imp.flash).toFixed(3) + ")";
        ctx.fillRect(x0, 0, w, h);
        ctx.globalCompositeOperation = "source-over";
      }
      if (cuts && cuts.blast(ctx, t, x0, w, h)) { /* 진한 흑백 한 컷 */ }
      else if (imp.cut > 0.02) {
        ctx.fillStyle = "rgba(255,255,255," + (0.75 * imp.cut).toFixed(3) + ")";
        ctx.fillRect(x0 - 20, -20, w + 40, h + 40);
      }
      if (imp.red > 0.02) {
        ctx.fillStyle = "rgba(120,0,20," + (0.28 * imp.red).toFixed(3) + ")";
        ctx.fillRect(x0, 0, w, h);
      }
      // 글씨·부적판이 잘 보이게 위아래를 살짝 어둡게
      var g2 = ctx.createLinearGradient(0, 0, 0, h);
      g2.addColorStop(0, "rgba(18,13,22,0.45)");
      g2.addColorStop(0.18, "rgba(18,13,22,0)");
      g2.addColorStop(0.8, "rgba(18,13,22,0)");
      g2.addColorStop(1, "rgba(18,13,22,0.5)");
      ctx.fillStyle = g2;
      ctx.fillRect(x0 - 20, -20, w + 40, h + 40);
      ctx.restore();
    }
  };
})();
