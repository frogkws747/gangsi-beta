/**
 * 부적 대전 — 그림 배경 (battle backdrop)
 * 배경 두 가지 (싸우는 곳에 따라 · battle.html?map=<지도 id>)
 *   갈대밭(모산읍 어귀 · 밤산 · 모산리 · 메뉴에서 바로 시작): 별 하늘 → 산 → 땅 → 안개 → 갈대(뒤) → [진영 건물 · 캐릭터] → 앞 갈대
 *   도심(모산읍 시내만): 별 하늘 → 빌딩 거리 → 안개 → 도로(횡단보도) · 그 밖(논 · 산 같은 노지)은 모두 갈대밭
 * - 하늘 · 산 · 땅은 화면 크기마다 한 번만 한 장으로 합쳐 둠(캐시) → 매 장면엔 붙이기만
 * - 갈대: 미리 화면 크기로 줄여 둔 그림을 가로 띠로 잘라 띠마다 옆으로 살짝 밀어 그림
 *         (이삭 쪽은 많이 · 뿌리 쪽은 거의 안 움직임 → 바람에 휘청)
 * - 별 반짝임: 하늘 그림 속 밝은 별 자리에 작은 십자 빛이 천천히 반짝
 * - 안개: 산 아래에 부드러운 안개 띠 두 겹이 서로 다른 빠르기로 흐름
 * - 무거운 효과(흐림 · shadowBlur) 없음 · 해상도는 최대 2배
 * 쓰기: B.backdrop.ready() / back(ctx, r, t) / fore(ctx, r, t)
 */
(function () {
  var L = window.GangsiLab;
  var B = L.stage.battle;
  var V = "?v=2";
  function load(n) { var im = new Image(); im.src = "./assets/battle/" + n + ".webp" + V; return im; }
  function ok(im) { return im.complete && im.naturalWidth; }
  // 어디서 싸우나: 지도 id → 도심 / 공원 / 갈대밭  (공원은 아직 지도가 없어 ?bg=park 로만 미리 보기)
  //   도심 · 공원 = 1280×720 틀(원본 2688×1512)에 같이 맞춘 그림 여러 장 [이름, 원본 윗줄, 아랫줄] — 적힌 순서대로 그림(뒤 → 앞)
  //   원본 1020줄 = 땅 윗선(지평선) · 1512줄까지인 그림(땅)은 화면 아래까지 늘림 · 밤하늘은 같이 씀(bc_sky)
  var WIDE = {
    city: [["bc_road", 1020, 1512], ["bc_city", 300, 1200]],          // 도로 → 빌딩 거리(가로등 · 전기함은 도로 앞)
    park: [["bp_far", 670, 1010], ["bp_ground", 1020, 1512], ["bp_park", 400, 1220]] // 먼 빌딩 → 보도블록 → 공원 나무 · 가로등 · 벤치
  };
  var Q = new URLSearchParams(window.location.search), MAPID = Q.get("map") || (Q.get("from") === "village" ? "mosanVillage" : "");
  var THEME = Q.get("bg") || ({ mosanTown: "city", mosanCity: "city", mosanMoon: "city", mosanShop: "city", mosanFactory: "city" }[MAPID]) || "reeds";
  if (THEME !== "reeds" && !WIDE[THEME]) THEME = "reeds";
  var CITY = THEME !== "reeds", LAYERS = WIDE[THEME] || [];
  var IM = CITY ? { sky: load("bc_sky") }
    : { sky: load("bf_sky"), mount: load("bf_mount"), ground: load("bf_ground"), reeds: load("bf_reeds"), front: load("bf_reeds_front") };
  LAYERS.forEach(function (Ly) { IM[Ly[0]] = load(Ly[0]); });
  function ready() { for (var k in IM) if (!ok(IM[k])) return false; return true; }

  // 갈대밭: 원본 틀 1280×960 기준 · 자리는 전장 높이 비율 (0 = 위, 1 = 아래)
  var POS = { mountBottom: 0.62, groundTop: 0.57, reedsTop: 0.5, frontTop: 0.8 };
  // 도심: 원본 틀 1280×720 · 빌딩 그림(원본 300~1200줄) · 도로(1020~1512줄) — 같은 틀이라 붙여서 놓음
  var CPOS = { roadTop: 0.66, wide: 1.6 };
  var CSTARS = [[0.776, 0.052, 1], [0.744, 0.204, 1], [0.549, 0.27, 1], [0.516, 0.29, 1], [0.454, 0.117, 1], [0.355, 0.139, 1], [0.262, 0.043, 1], [0.148, 0.034, 1],
    [0.124, 0.08, 1], [0.076, 0.028, 1], [0.046, 0.051, 1], [0.931, 0.094, 1], [0.675, 0.097, 1], [0.893, 0.369, 0.98], [0.742, 0.134, 0.98], [0.967, 0.221, 0.98],
    [0.806, 0.228, 0.98], [0.661, 0.386, 0.98], [0.335, 0.179, 0.98], [0.58, 0.349, 0.98], [0.476, 0.292, 0.98], [0.317, 0.282, 0.98], [0.642, 0.15, 0.97], [0.016, 0.333, 0.97],
    [0.255, 0.009, 0.96], [0.938, 0.222, 0.96], [0.345, 0.407, 0.96], [0.391, 0.156, 0.95]];
  // 하늘 그림 속 밝은 별 [x, y (원본 틀 비율), 밝기]
  var STARS = [[0.967, 0.169, 1], [0.938, 0.264, 1], [0.918, 0.374, 1], [0.779, 0.265, 1], [0.743, 0.101, 1], [0.537, 0.188, 1], [0.476, 0.223, 1], [0.21, 0.378, 1],
    [0.124, 0.061, 1], [0.097, 0.023, 0.99], [0.278, 0.272, 0.99], [0.893, 0.281, 0.98], [0.516, 0.221, 0.98], [0.661, 0.295, 0.98], [0.699, 0.339, 0.96], [0.537, 0.286, 0.96],
    [0.806, 0.174, 0.96], [0.733, 0.037, 0.96], [0.672, 0.348, 0.96], [0.441, 0.315, 0.96], [0.246, 0.282, 0.96], [0.026, 0.338, 0.96], [0.951, 0.025, 0.95], [0.812, 0.128, 0.95],
    [0.699, 0.118, 0.95], [0.581, 0.266, 0.95], [0.429, 0.363, 0.94], [0.335, 0.138, 0.94], [0.28, 0.127, 0.94]];
  // 갈대가 흔들리는 세기 (그림 높이 비율 → 0~1): 뒤 갈대 이삭 · 가운데 풀밭(가만히) · 큰 갈대 이삭
  var SWAY_MAIN = [[0, 1], [0.3, 0.8], [0.44, 0.1], [0.5, 0], [0.58, 0], [0.66, 1], [0.82, 0.6], [1, 0]];
  var SWAY_FRONT = [[0, 1], [0.45, 0.7], [1, 0]];
  function env(tab, f) {
    for (var i = 1; i < tab.length; i++) if (f <= tab[i][0]) { var a = tab[i - 1], b = tab[i]; return a[1] + (b[1] - a[1]) * (f - a[0]) / (b[0] - a[0]); }
    return 0;
  }

  var cache = null, ckey = "", lay = null;
  function mk(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function scaled(im, w, h) { var c = mk(w, h); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); return c; }

  // 화면 크기가 바뀔 때만: 자리 계산 + 한 장으로 합치기 + 갈대 · 안개 미리 줄이기
  function build(r) {
    var k = Math.min(2, window.devicePixelRatio || 1), w = r.w, h = r.h;
    var SH = CITY ? 720 : 960;
    var c = Math.max(w / 1280, h / SH); // 하늘은 꽉 차게 (넘치는 양옆은 잘림)
    var sw = 1280 * c, ox = (w - sw) / 2;
    var o = { k: k, c: c, ox: ox, sw: sw, skyY: (h - SH * c) / 2, skyH: SH * c, stars: CITY ? CSTARS : STARS };
    var bg = mk(w * k, h * k), g = bg.getContext("2d");
    g.scale(k, k);
    g.drawImage(IM.sky, ox, o.skyY, sw, SH * c);
    if (CITY) {
      // 빌딩 거리 + 도로: 폭은 전장의 1.6배(가운데만 보임) · 도로 윗선 = 지평선 · 도로는 화면 아래까지 늘림
      var cs = w * CPOS.wide / 1280, cx = (w - 1280 * cs) / 2, ry = h * CPOS.roadTop - 10 * cs, k0 = 1280 / 2688 * cs, cityY = ry;
      LAYERS.forEach(function (Ly) {
        var im = IM[Ly[0]], y = ry + (Ly[1] - 1020) * k0, hh = (Ly[2] - Ly[1]) * k0;
        if (Ly[2] >= 1512) hh = Math.max(hh, h - y); // 땅은 화면 아래까지
        g.drawImage(im, cx, y, 1280 * cs, hh);
        cityY = Math.min(cityY, y);
      });
      o.mount = { y: cityY, h: (ry - cityY) }; // 별은 건물 · 나무 위로만
      o.fogY = ry - h * 0.1;
    } else {
    o.mount = { y: h * POS.mountBottom - 192 * c, h: 192 * c };
    o.fogY = h * (POS.mountBottom - 0.1);
    var gs = Math.max(c, h * (1 - POS.groundTop) / 388); // 땅은 화면 아래까지 닿게
    o.ground = { x: (w - 1280 * gs) / 2, y: h * POS.groundTop, w: 1280 * gs, h: 388 * gs };
    o.reeds = { y: h * POS.reedsTop, h: 418 * c };
    o.front = { y: h * POS.frontTop, h: 200 * c };
    // 하늘 + 산 + 땅 한 장 (가장자리는 살짝 어둡게)
    g.drawImage(IM.mount, ox, o.mount.y, sw, o.mount.h);
    g.drawImage(IM.ground, o.ground.x, o.ground.y, o.ground.w, o.ground.h);
    // 갈대: 화면 해상도로 미리 줄여 둠 (매 장면 큰 그림을 줄이지 않게)
    o.reedsCv = scaled(IM.reeds, sw * k, o.reeds.h * k);
    o.frontCv = scaled(IM.front, sw * k, o.front.h * k);
    }
    var vg = g.createRadialGradient(w / 2, h * 0.6, Math.min(w, h) * 0.35, w / 2, h * 0.6, Math.max(w, h) * 0.8);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.35)");
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    o.bg = bg;
    // 안개 띠: 부드러운 덩어리 여러 개 (좌우로 이어지게 2배 폭)
    var fw = Math.round(w * 2 * k), fh = Math.round(h * 0.16 * k), fc = mk(fw, fh), fg = fc.getContext("2d"), seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 26; i++) {
      var x = rnd() * fw, y = fh * (0.35 + rnd() * 0.35), rr = fh * (0.4 + rnd() * 0.5);
      for (var dx = -fw; dx <= fw; dx += fw) { // 이음매 없이
        var gr = fg.createRadialGradient(x + dx, y, 0, x + dx, y, rr * 1.6);
        gr.addColorStop(0, "rgba(200,210,235,0.32)"); gr.addColorStop(1, "rgba(200,210,235,0)");
        fg.fillStyle = gr; fg.fillRect(x + dx - rr * 1.6, y - rr * 1.6, rr * 3.2, rr * 3.2);
      }
    }
    fg.globalCompositeOperation = "destination-in"; // 위아래 가장자리를 부드럽게 (네모난 띠 안 보이게)
    var fade = fg.createLinearGradient(0, 0, 0, fh);
    fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(0.35, "rgba(0,0,0,1)"); fade.addColorStop(0.65, "rgba(0,0,0,1)"); fade.addColorStop(1, "rgba(0,0,0,0)");
    fg.fillStyle = fade; fg.fillRect(0, 0, fw, fh);
    o.fog = fc;
    return o;
  }
  function layout(r) {
    var key = Math.round(r.w) + "x" + Math.round(r.h) + "@" + (window.devicePixelRatio || 1);
    if (key !== ckey) { lay = build(r); ckey = key; }
    return lay;
  }

  // 바람: 느린 흔들림 + 가끔 세게 지나가는 바람
  function wind(t, f) {
    var gust = Math.max(0, Math.sin(t * 0.37)) * Math.max(0, Math.sin(t * 0.37)); // 0~1
    return Math.sin(t * 1.25 - f * 1.6) * (0.55 + 0.6 * gust) + Math.sin(t * 2.6 + f * 2.3) * 0.18 + gust * 0.5;
  }
  // 갈대 그림을 가로 띠로 잘라 띠마다 옆으로 밀어 그림
  function reeds(ctx, r, o, cv, y, h, tab, t, amp) {
    var k = o.k, strip = 3, n = Math.ceil(h / strip), sh = strip * k, A = amp * r.w;
    for (var i = 0; i < n; i++) {
      var f = i / n, dx = A * env(tab, f) * wind(t, f);
      var syy = i * sh, hh = Math.min(sh, cv.height - syy);
      if (hh <= 0) break;
      ctx.drawImage(cv, 0, syy, cv.width, hh, r.x + o.ox + dx, r.y + y + i * strip, o.sw, hh / k + 0.4);
    }
  }

  function back(ctx, r, t) {
    var o = layout(r);
    ctx.drawImage(o.bg, r.x, r.y, r.w, r.h);
    // 별 반짝임 (산 위 하늘에 있는 별만)
    var top = r.y + o.mount.y + o.mount.h * 0.25;
    for (var i = 0; i < o.stars.length; i++) {
      var s = o.stars[i], x = r.x + o.ox + s[0] * o.sw, y = r.y + o.skyY + s[1] * o.skyH;
      if (y > top) continue;
      var tw = Math.sin(t * (1.1 + (i % 5) * 0.37) + i * 2.4);
      if (tw < 0.2) continue;
      var a = (tw - 0.2) / 0.8 * s[2], len = 2 + 5 * a;
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = "#fff6e0";
      ctx.fillRect(x - len, y - 0.5, len * 2, 1);
      ctx.fillRect(x - 0.5, y - len, 1, len * 2);
      ctx.globalAlpha = a * 0.35;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + a * 1.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 안개: 산 아래 두 겹이 서로 다른 빠르기로 흐름
    var fy = r.y + o.fogY, fh = o.fog.height / o.k, fw = o.fog.width / o.k;
    [[9, 0.9, 0], [16, 0.6, r.h * 0.035]].forEach(function (L) {
      var off = (t * L[0]) % (fw / 2);
      ctx.globalAlpha = L[1];
      ctx.drawImage(o.fog, r.x - off, fy + L[2], fw, fh);
      ctx.drawImage(o.fog, r.x - off + fw, fy + L[2], fw, fh);
    });
    ctx.globalAlpha = 1;
    // 뒤 갈대 (캐릭터 뒤)
    if (!CITY) reeds(ctx, r, o, o.reedsCv, o.reeds.y, o.reeds.h, SWAY_MAIN, t, 0.012);
  }
  // 앞 갈대 (캐릭터 앞 · 발치를 살짝 가림)
  function fore(ctx, r, t) {
    var o = layout(r);
    if (!CITY) reeds(ctx, r, o, o.frontCv, o.front.y, o.front.h, SWAY_FRONT, t + 0.6, 0.016);
  }

  B.backdrop = { ready: ready, back: back, fore: fore, theme: THEME };
})();
