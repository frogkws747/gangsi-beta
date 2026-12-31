/**
 * 마을 지도 HD-2D 느낌 연출 (map_fx) — 순수 Canvas 2D
 * map_renderer.js 는 건드리지 않고, 그 render() 뒤에 효과를 덧칠한다.
 *  ① 시간대 흐름: 낮 → 노을 → 밤 → 새벽 (한 바퀴 4분)
 *  ② 불빛: 24시 간판·가로등·신호등·창문·부적·신목이 밤에 번지며 빛남
 *  ③ 물 반짝임(개울·폭포), 낮엔 금빛 먼지, 밤엔 반딧불
 *  ④ 낮·노을엔 비스듬한 햇살 줄기
 *  ⑤ 블룸(빛 번짐) + 틸트시프트(위아래 흐림 → 미니어처 마을) + 가장자리 어둡게
 * 주소창에 ?time=night (day/dusk/night/dawn) 을 붙이면 그 시간대에 고정.
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  if (!R) return;
  var cfg = M.config;
  var W = cfg.LOGICAL_WIDTH;
  var H = cfg.LOGICAL_HEIGHT;
  var TILE = 85;
  var map = M.data && M.data.maps && M.data.maps.mosanVillage;

  var CYCLE = 240; // 하루 한 바퀴(초)
  var clock = 0.3 * CYCLE; // 늦은 오후에서 시작 → 곧 노을
  var fixed = null;
  try {
    var q = /[?&]time=(day|dusk|night|dawn)/.exec(location.search);
    if (q) fixed = { day: 0.15, dusk: 0.42, night: 0.65, dawn: 0.92 }[q[1]];
  } catch (e) {}

  // ---------- 불빛 목록 (지도 픽셀 좌표 1530x2720) ----------
  // r: 번짐 반지름, c: 색, k: 종류(sign 간판·lamp 가로등·win 창문·lantern 등롱·paper 부적·signal 신호등)
  var LIGHTS = [
    { x: 1026, y: 1082, r: 120, c: "255,70,60", k: "sign" },     // 24시
    { x: 1020, y: 1170, r: 150, c: "200,235,255", k: "win" },    // 편의점 유리창
    { x: 1240, y: 1100, r: 70, c: "255,210,140", k: "sign" },    // 전당포
    { x: 1380, y: 1100, r: 80, c: "120,170,255", k: "sign" },    // 철물점
    { x: 1150, y: 1185, r: 50, c: "255,80,80", k: "sign" },      // 자판기
    { x: 702, y: 738, r: 150, c: "255,220,160", k: "lamp" },     // 가로등(위)
    { x: 682, y: 1898, r: 150, c: "255,220,160", k: "lamp" },    // 가로등(아래)
    { x: 842, y: 830, r: 60, c: "255,200,120", k: "lamp" },      // 전봇대 등
    { x: 736, y: 1158, r: 34, c: "", k: "signal" },              // 신호등
    { x: 500, y: 1098, r: 90, c: "255,190,90", k: "sign" },      // 모산파 출장소 간판
    { x: 420, y: 1130, r: 50, c: "255,220,80", k: "paper" },     // 출장소 부적들
    { x: 620, y: 1120, r: 50, c: "255,220,80", k: "paper" },
    { x: 760, y: 320, r: 80, c: "255,210,80", k: "paper" },      // 신당 문 부적
    { x: 762, y: 262, r: 60, c: "255,110,40", k: "lantern" },    // 문 위 불꽃 장식
    { x: 200, y: 470, r: 110, c: "200,160,255", k: "paper" },    // 신목 오색천
    { x: 360, y: 520, r: 50, c: "255,170,90", k: "lantern" },    // 작은 사당
    { x: 130, y: 540, r: 45, c: "255,170,90", k: "lantern" },    // 석등
    { x: 1020, y: 1400, r: 90, c: "190,230,255", k: "win" },     // 정류장
    { x: 500, y: 820, r: 70, c: "255,190,110", k: "win" },       // 집 창문들
    { x: 1020, y: 920, r: 70, c: "255,190,110", k: "win" },
    { x: 60, y: 790, r: 60, c: "255,190,110", k: "win" },
    { x: 60, y: 1100, r: 60, c: "255,190,110", k: "win" },
    { x: 500, y: 1570, r: 70, c: "255,190,110", k: "win" },
    { x: 500, y: 1930, r: 70, c: "255,190,110", k: "win" },
    { x: 140, y: 1480, r: 60, c: "255,190,110", k: "win" },
    { x: 60, y: 1830, r: 60, c: "255,190,110", k: "win" },
    { x: 140, y: 1990, r: 60, c: "255,170,90", k: "lantern" },   // 정자
    { x: 1430, y: 2000, r: 60, c: "255,170,90", k: "lantern" }   // 정자(오른쪽)
  ];
  // 폭포(물 칸 말고 따로)
  var FALLS = [{ x: 1300, y: 130, w: 110, h: 360 }];
  var WATER = 1; // 물 반짝임 세기(지도 데이터 waterFx)
  var VILLAGE_MAP = map, VILLAGE_LIGHTS = LIGHTS, VILLAGE_FALLS = FALLS;
  // 지금 서 있는 지도에 맞춰 물칸·불빛·폭포를 바꾼다(산 필드는 지도 데이터의 lights·falls)
  function useMap(id) {
    var md = (M.data && M.data.maps && M.data.maps[id]) || VILLAGE_MAP;
    map = md;
    LIGHTS = md === VILLAGE_MAP ? VILLAGE_LIGHTS : (md.lights || []);
    FALLS = md === VILLAGE_MAP ? VILLAGE_FALLS : (md.falls || []);
    WATER = md.waterFx != null ? md.waterFx : 1;
  }

  // ---------- 그리기 준비 ----------
  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function smooth(a, b, x) {
    var t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  // 빛 번짐 도장(한 번만 만들어 두고 계속 찍는다)
  var glowSprite = (function () {
    var c = document.createElement("canvas");
    c.width = c.height = 128;
    var g = c.getContext("2d");
    var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(255,255,255,0.55)");
    gr.addColorStop(0.6, "rgba(255,255,255,0.15)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return c;
  })();
  var tinted = {}; // 색별 도장
  function glowOf(rgb) {
    if (tinted[rgb]) return tinted[rgb];
    var c = document.createElement("canvas");
    c.width = c.height = 128;
    var g = c.getContext("2d");
    g.drawImage(glowSprite, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "rgb(" + rgb + ")";
    g.fillRect(0, 0, 128, 128);
    tinted[rgb] = c;
    return c;
  }

  var small = document.createElement("canvas"); // 블룸용(아주 작게)
  var mid = document.createElement("canvas");   // 틸트시프트용(1/3)
  var band = document.createElement("canvas");  // 흐림을 위아래로만 남기는 판

  // ---------- 시간대 ----------
  // 0~1 하루: 0~0.33 낮, 0.33~0.5 노을, 0.5~0.82 밤, 0.82~1 새벽
  function sky(p) {
    var night = smooth(0.42, 0.52, p) * (1 - smooth(0.82, 0.92, p));
    var dusk = smooth(0.3, 0.4, p) * (1 - smooth(0.46, 0.54, p));
    var dawn = smooth(0.84, 0.9, p) * (1 - smooth(0.96, 1.0, p));
    var day = Math.max(0, 1 - night - dusk - dawn);
    return { night: night, dusk: dusk, dawn: dawn, day: day };
  }

  // ---------- 떠다니는 것들(지도 좌표) ----------
  var motes = [];
  function spawnMotes(camX, camY, s) {
    var want = 26;
    while (motes.length < want) {
      motes.push({
        x: camX + Math.random() * W,
        y: camY + Math.random() * H,
        vx: (Math.random() - 0.5) * 10,
        vy: -4 - Math.random() * 8,
        ph: Math.random() * 6.28,
        life: 0,
        max: 6 + Math.random() * 6
      });
    }
  }

  function drawWater(ctx, camX, camY, t, amount) {
    if (!map || amount <= 0) return;
    var c0 = Math.max(0, Math.floor(camX / TILE));
    var c1 = Math.min(map.cols - 1, Math.floor((camX + W) / TILE));
    var r0 = Math.max(0, Math.floor(camY / TILE));
    var r1 = Math.min(map.rows - 1, Math.floor((camY + H) / TILE));
    ctx.fillStyle = "#ffffff";
    for (var r = r0; r <= r1; r++) {
      var row = map.collisionGrid[r] || "";
      for (var c = c0; c <= c1; c++) {
        if (row.charAt(c) !== "3") continue;
        for (var k = 0; k < 3; k++) {
          var seed = r * 97 + c * 13 + k * 7;
          var ph = (t * (0.7 + hash(seed) * 0.8) + hash(seed + 1)) % 1;
          var a = Math.sin(ph * Math.PI);
          if (a < 0.35) continue;
          var x = c * TILE + hash(seed + 2) * TILE - camX;
          var y = r * TILE + hash(seed + 3) * TILE - camY;
          var s = 1.5 + 2.5 * a;
          ctx.globalAlpha = a * amount;
          ctx.fillRect(x - s, y - 0.6, s * 2, 1.2);
          ctx.fillRect(x - 0.6, y - s, 1.2, s * 2);
        }
      }
    }
    // 폭포: 흘러내리는 하얀 줄
    for (var f = 0; f < FALLS.length; f++) {
      var fl = FALLS[f];
      for (var j = 0; j < 14; j++) {
        var fx = fl.x + hash(j * 3.1) * fl.w - camX;
        var fy = fl.y + ((t * 220 + hash(j) * fl.h) % fl.h) - camY;
        if (fx < -20 || fx > W + 20 || fy < -40 || fy > H + 40) continue;
        ctx.globalAlpha = 0.5 * amount;
        ctx.fillRect(fx, fy, 1.5, 14);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawLights(ctx, camX, camY, t, s) {
    var on = Math.max(s.night, s.dusk * 0.7, s.dawn * 0.4);
    if (on < 0.02) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < LIGHTS.length; i++) {
      var L = LIGHTS[i];
      var x = L.x - camX;
      var y = L.y - camY;
      if (x < -L.r || x > W + L.r || y < -L.r || y > H + L.r) continue;
      var a = on;
      var rgb = L.c;
      if (L.k === "lantern") a *= 0.8 + 0.2 * Math.sin(t * 9 + i) * hash(Math.floor(t * 8) + i);
      if (L.k === "lamp") a *= hash(Math.floor(t * 0.35) + i * 3) > 0.72 && hash(Math.floor(t * 13) + i) > 0.55 ? 0.25 : 1; // 가끔 한참 지직거림
      if (L.k === "paper") a *= 0.55 + 0.25 * Math.sin(t * 2 + i);
      if (L.k === "signal") rgb = (t % 8) < 4 ? "255,60,50" : "60,255,120";
      if (L.k === "win") a *= 0.85;
      var r = L.r * (L.k === "sign" ? 1 + 0.04 * Math.sin(t * 5 + i) : 1);
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(glowOf(rgb), x - r, y - r, r * 2, r * 2);
      // 간판·가로등은 가운데를 한 번 더 밝게
      if (L.k === "sign" || L.k === "lamp" || L.k === "signal") {
        ctx.globalAlpha = Math.min(1, a * 0.9);
        ctx.drawImage(glowSprite, x - r * 0.25, y - r * 0.25, r * 0.5, r * 0.5);
      }
    }
    ctx.restore();
  }

  function drawMotes(ctx, camX, camY, dt, s) {
    var night = s.night;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = motes.length - 1; i >= 0; i--) {
      var m = motes[i];
      m.life += dt;
      m.ph += dt * (night > 0.5 ? 3 : 1);
      m.x += (m.vx + Math.sin(m.ph) * 8) * dt;
      m.y += m.vy * dt * (night > 0.5 ? 0.4 : 1);
      var sx = m.x - camX;
      var sy = m.y - camY;
      if (m.life > m.max || sx < -30 || sx > W + 30 || sy < -30 || sy > H + 30) {
        motes.splice(i, 1);
        continue;
      }
      var fade = Math.sin((m.life / m.max) * Math.PI);
      if (night > 0.3) {
        // 반딧불: 연두빛, 깜빡깜빡
        var blink = 0.5 + 0.5 * Math.sin(m.ph * 2.2);
        ctx.globalAlpha = fade * blink * night * 0.45; // 반딧불은 드문드문 (도깨비불은 map_night.js)
        ctx.drawImage(glowOf("190,255,120"), sx - 9, sy - 9, 18, 18);
      }
      if (night < 0.7) {
        // 금빛 먼지
        ctx.globalAlpha = fade * (1 - night) * 0.55;
        ctx.drawImage(glowOf("255,230,170"), sx - 4, sy - 4, 8, 8);
      }
    }
    ctx.restore();
  }

  // 비스듬한 햇살 줄기
  var rayCv = null, rayTick = 0, rayOn = false;
  function drawRays(t, s) { // 큰 화면에는 postBlur 가 빛 번짐과 한 번에 칠함
    rayOn = false;
    var a = s.day * 0.1 + s.dusk * 0.18 + s.dawn * 0.12;
    if (a < 0.01) return;
    var col = s.dusk > 0.4 ? "255,170,90" : s.dawn > 0.4 ? "255,190,210" : "255,240,200";
    if (!rayCv) rayCv = document.createElement("canvas");
    var ctx, rw = Math.ceil(W / 4), rh = Math.ceil(H / 4);
    if (rayCv.width !== rw || rayCv.height !== rh || rayTick++ % 6 === 0) { // 아주 천천히 움직이니 여섯 장면에 한 번, 1/4 크기로
    rayCv.width = rw; rayCv.height = rh; ctx = rayCv.getContext("2d"); ctx.scale(rw / W, rh / H);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.translate(W * 0.15, -H * 0.1);
    ctx.rotate(0.5);
    for (var i = 0; i < 4; i++) {
      var x = i * 150 + Math.sin(t * 0.15 + i * 1.7) * 30;
      var w = 50 + 40 * hash(i + 3);
      var g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "rgba(" + col + ",0)");
      g.addColorStop(0.5, "rgba(" + col + "," + (a * (0.6 + 0.4 * Math.sin(t * 0.4 + i))).toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + col + ",0)");
      ctx.fillStyle = g;
      ctx.fillRect(x, -200, w, H * 1.8);
    }
    ctx.restore();
    }
    rayOn = true;
  }

  // 전체 색: 곱하기로 물들임(캐릭터까지 같은 빛을 받는다)
  function grade(ctx, s) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    if (s.dusk > 0.01) {
      ctx.globalAlpha = s.dusk * 0.55;
      ctx.fillStyle = "rgb(255,160,110)";
      ctx.fillRect(0, 0, W, H);
    }
    if (s.night > 0.01) {
      ctx.globalAlpha = s.night * 0.9; // 음산하게: 푸른빛을 빼고 차고 어두운 청록으로
      ctx.fillStyle = "rgb(40,60,92)";
      ctx.fillRect(0, 0, W, H);
    }
    if (s.dawn > 0.01) {
      ctx.globalAlpha = s.dawn * 0.4;
      ctx.fillStyle = "rgb(235,180,210)";
      ctx.fillRect(0, 0, W, H);
    }
    if (s.day > 0.01) {
      ctx.globalAlpha = s.day * 0.12;
      ctx.fillStyle = "rgb(255,236,200)";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  // 블룸 + 틸트시프트: 지금까지 그린 캔버스를 작게 줄였다가 다시 키워 흐림을 만든다
  //   가볍게: 흐림 재료(작게 줄인 그림)는 2장면에 한 번만 새로 뜸 · 흐림 띠는 절반 크기로 만들어 키움
  //   폰이 버벅이면(평균 40장면/초 미만) 흐림 · 번짐 · 햇살 · 지붕 테두리빛은 끄고 그림자와 가장자리 어둡게만 (lite)
  var blurTick = 0, lite = false, slowT = 0;
  function watchSpeed(dt) {
    if (lite || !dt) return;
    if (dt > 0.2) return; // 지도 불러올 때 한 번 멈칫한 건 빼고
    if (dt > 1 / 40) slowT += dt; else slowT = Math.max(0, slowT - dt * 0.5);
    if (slowT > 1.5) lite = true;
  }
  function postBlur(ctx, s, dof) {
    var cv = ctx.canvas;
    var cw = cv.width;
    var ch = cv.height;
    if (!cw || !ch) return;
    var dark = vignette(s, cw, ch);
    if (lite) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
      ctx.drawImage(dark, 0, 0, cw, ch); ctx.restore(); return;
    }
    var hw = Math.round(cw / 4), hh = Math.round(ch / 4), fresh = false;
    if (small.width !== Math.max(8, Math.round(cw / 10))) {
      small.width = Math.max(8, Math.round(cw / 10));
      small.height = Math.max(8, Math.round(ch / 10));
      mid.width = Math.max(8, Math.round(cw / 4));
      mid.height = Math.max(8, Math.round(ch / 4));
      band.width = glow.width = hw;
      band.height = glow.height = hh;
      fresh = true;
    }
    if (fresh || (blurTick++ & 1) === 0) {
      var mg = mid.getContext("2d");
      mg.clearRect(0, 0, mid.width, mid.height);
      mg.drawImage(cv, 0, 0, mid.width, mid.height);
      var sg = small.getContext("2d"); // 큰 화면은 한 번만 읽고, 더 작은 것은 줄인 그림에서
      sg.clearRect(0, 0, small.width, small.height);
      sg.drawImage(mid, 0, 0, small.width, small.height);
      makeBand(hw, hh, dof);
      bandDark(dark, hw, hh);
      makeGlow(dark, hw, hh, 0.14 + 0.08 * s.night + 0.1 * s.dusk);
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(band, 0, 0, cw, ch); // 흐림 + 가장자리 어둠
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(glow, 0, 0, cw, ch); // 빛 번짐 + 햇살
    ctx.restore();
  }
  // 화면 전체를 덮는 층은 폰에 무거움 → 1/4 크기에서 미리 합쳐 두 겹만 칠함 (따로 네 겹 칠한 것과 같은 결과)
  var glow = document.createElement("canvas");
  function bandDark(dark, w, h) { var g = band.getContext("2d"); g.globalCompositeOperation = "source-over"; g.drawImage(dark, 0, 0, w, h); }
  function makeGlow(dark, w, h, a) {
    var g = glow.getContext("2d");
    g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = true;
    g.globalAlpha = a; g.drawImage(small, 0, 0, w, h); g.globalAlpha = 1; // 밝은 곳이 몽글몽글 번지게
    if (rayOn) { g.globalCompositeOperation = "screen"; g.drawImage(rayCv, 0, 0, w, h); }
    g.globalCompositeOperation = "destination-out"; g.drawImage(dark, 0, 0, w, h); // 가장자리는 어둠에 가려지는 만큼 약하게
  }
  // 흐림 띠: 재료(mid)를 새로 뜬 장면에만 다시 만듦
  function makeBand(cw, ch, dof) {
    // 틸트시프트: 깊이맵이 있으면 주인공 깊이에 초점(멀고 가까운 곳 흐림), 없으면 위 22%·아래 18%
    var bg = band.getContext("2d");
    bg.globalCompositeOperation = "source-over";
    bg.clearRect(0, 0, cw, ch);
    if (M.engine.dots) return; // 점 지도는 위아래를 흐리면 점이 뭉개져서 흐림 띠 없음 (가장자리 어둠만)
    bg.imageSmoothingEnabled = true;
    bg.drawImage(mid, 0, 0, cw, ch);
    bg.globalCompositeOperation = "destination-in";
    if (dof) {
      bg.drawImage(dof, 0, 0, cw, ch);
    } else {
      var g = bg.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.22, "rgba(0,0,0,0)");
      g.addColorStop(0.82, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,1)");
      bg.fillStyle = g;
      bg.fillRect(0, 0, cw, ch);
    }
  }
  // 가장자리 어둡게
  var vig = document.createElement("canvas"), vigKey = "";
  function vignette(s, cw, ch) {
    var a = (0.35 + 0.25 * s.night).toFixed(2), key = a + "," + cw + "," + ch;
    if (key !== vigKey) { // 어둠 한 장을 작게 만들어 두고 계속 씀 (밤이 되어 갈 때만 새로)
      vigKey = key; vig.width = Math.round(cw / 4); vig.height = Math.round(ch / 4);
      var q = vig.getContext("2d"), v = q.createRadialGradient(cw / 8, ch / 8, Math.min(cw, ch) * 0.0875, cw / 8, ch / 8, Math.max(cw, ch) * 0.18);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(10,5,20," + a + ")");
      q.fillStyle = v; q.fillRect(0, 0, vig.width, vig.height);
    }
    return vig;
  }

  var t = 0;
  function draw(ctx, dt) {
    var info = R.getInfo();
    if (!info.baseLoaded && !info.baseFail) return;
    W = cfg.VIEW_W || W; H = cfg.VIEW_H || H; // 가로 화면 (village_land.js)
    t += dt;
    watchSpeed(dt);
    if (info.mapId && (!map || map.id !== info.mapId)) useMap(info.mapId);
    clock = (clock + dt) % CYCLE;
    var p = fixed != null ? fixed : clock / CYCLE;
    var s = sky(p);
    var camX = info.camX;
    var camY = info.camY;

    var D = M.engine.mapDepth;
    if (D) D.drawShade(ctx, info, p, s, lite);
    grade(ctx, s);
    if (D) D.drawFog(ctx, info, t, s);
    if (!lite) drawRays(t, s);
    drawWater(ctx, camX, camY, t, WATER * (0.55 + 0.45 * (1 - s.night)));
    drawLights(ctx, camX, camY, t, s);
    spawnMotes(camX, camY, s);
    drawMotes(ctx, camX, camY, dt, s);
    postBlur(ctx, s, D ? D.dofMask(camX, camY, info.px, info.py) : null);
  }

  // render 를 감싸서 효과를 덧붙인다(원래 render 는 그대로 먼저 실행)
  var baseRender = R.render;
  R.render = function (ctx, dt) {
    baseRender(ctx, dt);
    try {
      draw(ctx, dt || 0.016);
    } catch (e) {
      // 효과에 문제가 생겨도 마을 이동은 계속되도록
    }
  };

  M.engine.mapFx = {
    lite: function () { return lite; }, // 폰이 버벅여서 가볍게 그리는 중인지
    // 0~1 하루 시각을 고정(null 이면 흐름)
    setTime: function (p) { fixed = p; },
    getTime: function () { return fixed != null ? fixed : clock / CYCLE; }
  };
})();
