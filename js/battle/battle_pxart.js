/**
 * 배틀 도트 기술 (battle_pxart) — 원귀 24종의 기술 두 가지씩 + 동료들의 기술. 피해와 규칙은 battle_rules.js 그대로, 여기는 그림만
 * - B.pxSkill[누구] = [[움직임, 기술, 값], [움직임, 기술, 값]]
 *   움직임(battle_px.js): cast 제자리 · dash 돌진 · leap 뛰어내려찍기 · blink 사라졌다 나타나기 · spin 돌기 · scream 부르르 · sink 땅속으로
 * - 기술 함수가 받는 e = { x0, y0 손 · x1, y1 맞을 자리 · g0, g1 발밑 · F 나아가는 쪽(+1/-1) · c 빛깔 · s 크기(동료 0.6 · 대장 1 · 강공격 1.5) · hit(세기) 맞는 순간 }
 */
(function () {
  var B = window.GangsiLab.stage.battle, K = B.pxk, P = window.GangsiHunt.px, TAU = Math.PI * 2, R = Math.round;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function mix(a, b, u) { return a + (b - a) * u; }
  function ease(u) { return 1 - (1 - u) * (1 - u); }
  // 땅이 갈라진 자국
  function crack(x, y, w, c) {
    var L = [], i, a; for (i = 0; i < 7; i++) { a = i / 7 * TAU + rnd(-0.2, 0.2); L.push([Math.cos(a), Math.sin(a) * 0.36, rnd(0.6, 1), rnd(-0.4, 0.4)]); }
    K.fx(0, 0.7, function (u, q) { var m = P.ramp(c), k = Math.min(1, u * 6); q.globalAlpha = u > 0.7 ? 0.5 : 1; L.forEach(function (l) { var X = x + l[0] * w * l[2] * k, Y = y + l[1] * w * l[2] * k, mx = (x + X) / 2 + l[3] * 6, my = (y + Y) / 2; [[3, 0], [1, u < 0.4 ? 5 : 3]].forEach(function (p) { q.fillStyle = m[p[1]]; P.line(q, x, y, mx, my, p[0]); P.line(q, mx, my, X, Y, p[0]); }); }); q.globalAlpha = 1; }, true);
  }
  function ring(x, y, r, d, c, sy, w) { K.fx(0, d, function (u, q) { var k = r * ease(u), m = P.ramp(c); w = w || 5; q.fillStyle = m[2]; P.ring(q, R(x), R(y), k - w * (1 - u) - 1, k, sy); q.fillStyle = m[u < 0.5 ? 6 : 4]; P.ring(q, R(x), R(y), k - w * (1 - u) * 0.5 - 1, k - 1, sy); }, sy < 0.6); }
  K.crack = crack; K.ring = ring;

  var A = {
    // ---------- 베고 때리기 ----------
    claw: function (e) { // 손톱 세 줄
      var n = e.n || 3; K.snd("cut", 1);
      for (var i = 0; i < n; i++) (function (i) { K.fx(i * 0.035, 0.32, function (u, q) { K.slash(q, e.x1 + (i - (n - 1) / 2) * 11 * e.s * e.F, e.y1 - 2, 52 * e.s, e.F > 0 ? 2.1 : 1.04, 9 * e.F, 8 * e.s, e.c, u); }); })(i);
      K.at(0.07, function () { e.hit(2); if (e.k === "poison") K.bits(e.x1, e.y1, 12, "120,255,90", { v: 30, g: 220, m: 0.9 }); });
    },
    cross: function (e) { // 그림자 베기: 어둠 속에서 세 번 엇갈려 벰
      [[0.6, 0], [2.5, 0.08], [0, 0.17]].forEach(function (a, i) { K.at(a[1], function () { K.snd("cut", 1.1); K.fx(0, 0.34, function (u, q) { K.slash(q, e.x1, e.y1, 86 * e.s, a[0], i % 2 ? -6 : 6, 9 * e.s, e.c, u); }); e.hit(i === 2 ? 3 : 1); }); });
    },
    club: function (e) { // 내리치기: 큰 호 + 땅 갈라짐. k = 튀는 것
      K.fx(0, 0.3, function (u, q) { K.slash(q, e.x1 - e.F * 10 * e.s, e.y1 - 6, 74 * e.s, e.F > 0 ? 1.0 : 2.14, -22 * e.F * e.s, 13 * e.s, e.c, u); }); K.snd("cut", 0.7);
      K.at(0.1, function () {
        K.snd("boom", e.s); e.hit(3); crack(e.x1, e.g1, 34 * e.s, e.c); ring(e.x1, e.g1, 42 * e.s, 0.4, e.c, 0.35);
        if (e.k === "clod") for (var i = 0; i < 7; i++) fly("clod", e.x1, e.g1 - 4, rnd(-60, 60), rnd(-150, -70), "165,120,75", 0.7);
        if (e.k === "pot") { K.spr && fly("pot", e.x1, e.y1, e.F * 40, -120, "150,160,170", 0.7); K.bits(e.x1, e.y1, 20, "170,230,90", { v: 80, up: 50 }); }
        if (e.k === "fire") for (var j = -1; j < 2; j++) K.sheet(0.03 + Math.abs(j) * 0.05, "fire", e.x1 + j * 20 * e.s, e.g1 + 2, 0.5, { foot: 1 });
        if (e.k === "blue") for (var h = -1; h < 2; h++) wisp(e.x1 + h * 18 * e.s, e.g1 - 6, e.c, 0.5, 7);
        if (e.k === "star") for (var s = 0; s < 6; s++) fly("star", e.x1, e.y1, rnd(-80, 80), rnd(-140, -60), "255,220,90", 0.6);
      });
    },
    jaws: function (e) { // 커다란 입이 위아래에서 닫힘
      K.fx(0, 0.46, function (u, q) {
        var m = P.ramp(e.c), k = u < 0.45 ? 1 - ease(u / 0.45) : 0, w = R(26 * e.s), gap = R(26 * e.s * k), i, x; q.globalAlpha = u > 0.75 ? 0.5 : 1;
        [-1, 1].forEach(function (d) { var y = R(e.y1) + d * gap, h = R(15 * e.s), v; for (v = 0; v < h; v++) { x = R(w * Math.sqrt(1 - Math.pow(v / h, 2.2))); if (x < 1) continue; q.fillStyle = m[2]; q.fillRect(R(e.x1) - x - 1, y + d * v, x * 2 + 2, 1); q.fillStyle = v < 4 ? "#7c1626" : v < 6 ? "#3c0a16" : "#170a14"; q.fillRect(R(e.x1) - x + 1, y + d * v, x * 2 - 2, 1); }
          for (i = -3; i <= 3; i++) { x = R(e.x1 + i * 7 * e.s); for (var r = 0; r < 7 * e.s; r++) { q.fillStyle = r < 2 ? m[6] : "#fff4dc"; var hw = Math.max(0, R((3 * e.s) * (1 - r / (7 * e.s)))); q.fillRect(x - hw, y - d * r, hw * 2 + 1, 1); } } if (d < 0) { q.fillStyle = m[6]; q.fillRect(R(e.x1 - 13 * e.s), y - R(11 * e.s), 6, 2); q.fillRect(R(e.x1 + 8 * e.s), y - R(11 * e.s), 6, 2); } });
        q.globalAlpha = 1;
      });
      K.at(0.2, function () { K.snd("boom", 0.8); e.hit(3); if (e.k === "fire") { K.sheet(0, "fire_evo", e.x1, e.g1, 0.5, { foot: 1 }); K.snd("fire"); } });
    },
    drill: function (e) { // 우산 찌르기: 소용돌이치며 뚫고 감
      K.snd("water"); K.fx(0, 0.36, function (u, q) {
        var m = P.ramp(e.c), a = ease(Math.min(1, u * 3)), x = mix(e.x0, e.x1 + e.F * 26, a), l = Math.abs(x - e.x0), i, v, r; q.globalAlpha = u > 0.7 ? 0.5 : 1;
        for (i = 0; i < l; i++) { v = i / l; r = (1 - v) * 13 * e.s * (1 - u * 0.5); q.fillStyle = m[(i + R(u * 60)) % 9 < 3 ? 6 : 3]; q.fillRect(R(x - e.F * i), R(e.y1 - Math.sin(i * 0.33 + u * 30) * r), 2, 2); q.fillRect(R(x - e.F * i), R(e.y1 + Math.sin(i * 0.33 + u * 30) * r), 2, 1); if (i < 30 * e.s) { q.fillStyle = m[4]; q.fillRect(R(x - e.F * i), R(e.y1 - i * 0.16), 1, Math.max(1, R(i * 0.32))); } }
        q.globalAlpha = 1;
      }); K.at(0.1, function () { e.hit(3); K.bits(e.x1, e.y1, 14, e.c, { a: e.F > 0 ? 0 : Math.PI, w: 1.2, v: 120 }); });
    },
    // ---------- 휘두르고 묶기 ----------
    hair: function (e) { // 머리채: 다섯 가닥이 뻗어 휘감음
      K.snd("cut", 0.8); for (var i = 0; i < 5; i++) (function (i) { K.fx(i * 0.02, 0.5, function (u, q, t) { var b = Math.min(1, u * 3.2), a = u > 0.6 ? (u - 0.6) / 0.4 : 0; K.rope(q, e.x0, e.y0 - 12 + i * 3, e.x1 + e.F * 10, e.y1 + (i - 2) * 9 * e.s, "hair", e.c, t + i, 11, a, b); }); })(i);
      K.at(0.17, function () { e.hit(2); });
    },
    whip: function (e) { // 채찍. k = vine | chain
      K.snd(e.k === "chain" ? "metal" : "cut"); for (var i = 0; i < 2; i++) (function (i) { K.fx(i * 0.13, 0.36, function (u, q, t) { var b = Math.min(1, u * 3); K.rope(q, e.x0, e.y0, e.x1 + e.F * 8, e.y1 + (i ? 12 : -10) * e.s, e.k, e.c, t, 16 * (i ? -1 : 1), u > 0.55 ? (u - 0.55) / 0.45 : 0, b); }); K.at(i * 0.13 + 0.12, function () { e.hit(i ? 2 : 1); if (e.k === "vine") for (var j = 0; j < 4; j++) fly("petal", e.x1, e.y1, rnd(-50, 50), rnd(-90, -20), e.c, 0.7); }); })(i);
    },
    bind: function (e) { // 휘감아 묶기. k = thread | chain | vine : 여러 곳에서 뻗어 온몸을 조임
      var n = e.k === "thread" ? 9 : 4, T = [], i; for (i = 0; i < n; i++) T.push(e.k === "vine" ? [e.x1 + (i - 1.5) * 13 * e.s, e.g1 + 3, e.x1 + (1.5 - i) * 9 * e.s, e.y1 - 16 * e.s] : e.k === "thread" ? [e.x1 + (i - 4) * 14, -4, e.x1 + (i - 4) * 3 * e.s, e.y1 + (i % 3 - 1) * 9] : [e.x1 + (i % 2 ? 60 : -60) * e.s, e.y1 + (i < 2 ? -42 : 24) * e.s, e.x1, e.y1 + (i < 2 ? -6 : 6)]);
      K.snd(e.k === "chain" ? "metal" : "cut", 0.8);
      T.forEach(function (l, j) { K.fx(j * 0.025, 0.62, function (u, q, t) { K.rope(q, l[0], l[1], l[2], l[3], e.k, e.c, t, u < 0.3 ? 6 : 1, 0, Math.min(1, u * 4)); }); });
      K.fx(0.18, 0.44, function (u, q) { var m = P.ramp(e.c), i, y, w = R(13 * e.s * (1.3 - Math.min(0.3, u * 2))); for (i = 0; i < 4; i++) { y = R(e.y1 - 12 * e.s + i * 9 * e.s); q.fillStyle = m[1]; P.line(q, e.x1 - w, y + 1, e.x1 + w, y - 2, e.k === "thread" ? 1 : 3); q.fillStyle = m[5]; P.line(q, e.x1 - w, y, e.x1 + w, y - 3, 1); } });
      K.at(0.24, function () { e.hit(2); }); K.at(0.5, function () { e.hit(1); });
    },
    web: function (e) { // 거미줄: 날아가 펼쳐짐
      K.snd("cut", 0.6); K.fx(0, 0.14, function (u, q) { q.fillStyle = "#f2ecff"; P.ring(q, R(mix(e.x0, e.x1, u)), R(mix(e.y0, e.y1, u)), 0, 5 * e.s, 1); });
      K.fx(0.13, 0.62, function (u, q) { var r = 34 * e.s * ease(Math.min(1, u * 4)), m = P.ramp(e.c), i, a, j, k; q.globalAlpha = u > 0.75 ? 0.5 : 1; q.fillStyle = m[6]; for (i = 0; i < 8; i++) { a = i / 8 * TAU + 0.2; P.line(q, e.x1, e.y1, e.x1 + Math.cos(a) * r, e.y1 + Math.sin(a) * r, 1); for (j = 1; j < 4; j++) { k = r * j / 3.4; P.line(q, e.x1 + Math.cos(a) * k, e.y1 + Math.sin(a) * k, e.x1 + Math.cos(a + TAU / 8) * k * 0.96, e.y1 + Math.sin(a + TAU / 8) * k * 0.96, 1); } } q.globalAlpha = 1; });
      K.at(0.15, function () { e.hit(2); });
    },
    tails: function (e) { // 꼬리 다섯 개가 차례로 휩쓺
      for (var i = 0; i < 5; i++) (function (i) { K.at(i * 0.055, function () { K.snd("cut", 0.7); K.fx(0, 0.34, function (u, q) { K.slash(q, e.x1 - e.F * (12 - i * 3), e.y1 + (i - 2) * 9 * e.s, 66 * e.s, e.F > 0 ? 0.25 + i * 0.1 : 2.9 - i * 0.1, (i % 2 ? 18 : -18) * e.s, 10 * e.s, i % 2 ? "255,255,255" : e.c, u); }); e.hit(i === 4 ? 3 : 1); }); })(i);
    },
    // ---------- 외치고 밀어내기 ----------
    roar: function (e) { // 소리결이 부채꼴로. k = quake 땅도 흔들림 · echo 사방에서 메아리
      K.snd(e.k ? "roar" : "scream", 1); var d = Math.atan2(e.y1 - e.y0, e.x1 - e.x0), D = Math.hypot(e.x1 - e.x0, e.y1 - e.y0) + 20;
      for (var i = 0; i < 5; i++) (function (i) { K.fx(i * 0.075, 0.42, function (u, q) { var m = P.ramp(e.c), r = 10 + D * u; K.arcs(q, e.x0, e.y0, r, 3, d, 0.42, m[2]); K.arcs(q, e.x0, e.y0, r - 2, 2, d, 0.4, m[u < 0.6 ? 6 : 4]); }); })(i);
      K.at(0.28, function () { e.hit(2); }); K.at(0.48, function () { e.hit(e.k === "quake" ? 3 : 1); if (e.k === "quake") crack(e.x1, e.g1, 38 * e.s, e.c); });
      if (e.k === "echo") [[-26, -20], [24, -26], [2, -40]].forEach(function (o, j) { K.fx(0.16 + j * 0.08, 0.36, function (u, q) { var m = P.ramp(e.c), x = R(e.x1 + o[0] * e.s), y = R(e.y1 + o[1] * e.s), h = R(8 * Math.sin(u * Math.PI)); q.fillStyle = "#1a0810"; P.ring(q, x, y, 0, 9, h / 9 + 0.05); q.fillStyle = m[6]; for (var t = -2; t <= 2; t++) { q.fillRect(x + t * 3 - 1, y - h, 2, 3); q.fillRect(x + t * 3 - 1, y + h - 2, 2, 3); } }); });
    },
    wave: function (e) { // 땅을 타고 밀려오는 물결. k = water | dark | mist
      K.snd(e.k === "water" ? "water" : "roar", 0.9); var x0 = e.x0 + e.F * 10, c = e.c;
      K.fx(0, 0.62, function (u, q, t) {
        var X = mix(x0, e.x1 + e.F * 30, u), H = 62 * e.s * Math.sin(Math.min(1, 0.12 + u * 1.2) * 2.3), m = P.ramp(c), i, x, h, v; q.globalAlpha = e.k === "mist" ? 0.6 : u > 0.85 ? 0.5 : 0.92;
        for (i = 0; i < 46 * e.s; i++) { v = i / (46 * e.s); x = R(X - e.F * i); h = R(H * Math.pow(1 - v, 0.8) * (0.86 + 0.14 * Math.sin(i * 0.5 + t * 20)));
          if (h < 1) continue; q.fillStyle = m[e.k === "dark" ? 1 : 2]; q.fillRect(x, R(e.g1 + 4) - h, 1, h); q.fillStyle = m[3]; q.fillRect(x, R(e.g1 + 4) - h, 1, Math.ceil(h * 0.4)); q.fillStyle = m[(i + R(t * 40)) % 5 < 2 ? 6 : 5]; q.fillRect(x, R(e.g1 + 4) - h, 1, 2); if (i % 6 === 2) { q.fillStyle = m[5]; q.fillRect(x, R(e.g1 + 2) - R(h * 0.5), 2, 1); } }
        // 앞으로 말린 물머리
        q.fillStyle = m[6]; P.ring(q, R(X + e.F * 2), R(e.g1 + 4 - H * 0.82), 0, 4 * e.s, 1); q.fillStyle = m[4]; P.ring(q, R(X + e.F * 6 * e.s), R(e.g1 + 4 - H * 0.66), 0, 3 * e.s, 1); q.globalAlpha = 1;
        if (Math.random() < 0.7) K.bits(X, e.g1 - H * 0.8, 2, c, { v: 50, up: 30 });
      });
      if (e.k === "mist") for (var i = 0; i < 4; i++) K.sheet(0.1 + i * 0.09, "r_steam", mix(e.x0, e.x1, 0.25 + i * 0.2), e.g1 - 14, 0.4);
      K.at(0.36, function () { e.hit(3); });
    },
    hole: function (e) { // 공허 파동: 검은 구멍이 빨아들였다 터짐
      K.snd("roar", 0.8); K.fx(0, 0.62, function (u, q, t) {
        var r = 26 * e.s * (u < 0.7 ? ease(u / 0.7) : 1 - (u - 0.7) / 0.3), m = P.ramp(e.c), i, a, d; P.light(e.c, R(e.x1), R(e.y1), 54 * e.s, 0.55);
        q.fillStyle = m[4]; P.ring(q, R(e.x1), R(e.y1), 0, r + 2, 1); q.fillStyle = "#07040f"; P.ring(q, R(e.x1), R(e.y1), 0, r, 1); q.fillStyle = m[2]; P.ring(q, R(e.x1), R(e.y1), r * 0.55, r * 0.65, 1);
        for (i = 0; i < 16; i++) { a = i * 0.39 + t * 5; d = r + (1 - ((t * 2.4 + i * 0.13) % 1)) * 34 * e.s; q.fillStyle = m[i % 2 ? 6 : 4]; P.line(q, e.x1 + Math.cos(a) * d, e.y1 + Math.sin(a) * d, e.x1 + Math.cos(a + 0.2) * (d - 6), e.y1 + Math.sin(a + 0.2) * (d - 6), 1); }
      }); K.at(0.46, function () { e.hit(3); ring(e.x1, e.y1, 46 * e.s, 0.35, e.c, 1); });
    },
    lava: function (e) { // 쇳물을 토해냄
      K.snd("fire", 1.2); for (var i = 0; i < 16; i++) (function (i) { K.fx(i * 0.022, 0.3, function (u, q) { var x = mix(e.x0, e.x1, u) , y = mix(e.y0, e.y1 + 8, u) - Math.sin(u * Math.PI) * 16 + (i % 4 - 1.5) * 5 * u; K.orb(q, x, y, (3 + (i % 3) + u * 3) * e.s, i % 3 ? "255,110,30" : "255,210,80"); }); })(i);
      K.at(0.3, function () { e.hit(2); K.sheet(0, "fire", e.x1 - 14, e.g1, 0.5, { foot: 1 }); K.sheet(0.07, "fire", e.x1 + 14, e.g1, 0.5, { foot: 1 }); }); K.at(0.52, function () { e.hit(2); });
      K.fx(0.3, 0.7, function (u, q) { var m = P.ramp("255,110,30"); q.fillStyle = m[2]; P.ring(q, R(e.x1), R(e.g1), 0, 30 * e.s * (1 - u * 0.4), 0.3); q.fillStyle = m[u < 0.5 ? 5 : 3]; P.ring(q, R(e.x1), R(e.g1), 0, 20 * e.s * (1 - u), 0.3); }, true);
    },
    // ---------- 땅에서 솟고 하늘에서 떨어지고 ----------
    spikes: function (e) { // 어둠 가시
      K.snd("boom", 0.7); for (var i = -3; i <= 3; i++) (function (i) { var h = (46 - Math.abs(i) * 8) * e.s, x = e.x1 + i * 10 * e.s; K.fx(Math.abs(i) * 0.03, 0.5, function (u, q) { var k = u < 0.2 ? ease(u / 0.2) : u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1, H = R(h * k), y, w, m = P.ramp(e.c); for (y = 0; y < H; y++) { w = Math.max(1, R((1 - y / H) * 5 * e.s)); q.fillStyle = "#0c0714"; q.fillRect(R(x + i * y * 0.12) - w, R(e.g1) + 2 - y, w * 2, 1); q.fillStyle = m[y > H * 0.7 ? 6 : 3]; q.fillRect(R(x + i * y * 0.12) - w, R(e.g1) + 2 - y, 1, 1); } }); })(i);
      K.at(0.08, function () { e.hit(3); ring(e.x1, e.g1, 36 * e.s, 0.4, e.c, 0.35); });
    },
    quake: function (e) { // 바위가 줄지어 솟으며 다가감
      var n = 6; for (var i = 0; i < n; i++) (function (i) { var x = mix(e.x0 + e.F * 20, e.x1, i / (n - 1)), h = (16 + i * 6) * e.s; K.at(i * 0.05, function () { K.snd("boom", 0.4); K.bits(x, e.g1, 5, "165,120,75", { up: 60, v: 40 }); K.fx(0, 0.42, function (u, q) { var k = u < 0.2 ? u / 0.2 : u > 0.65 ? 1 - (u - 0.65) / 0.35 : 1, H = R(h * k), w = R(8 * e.s), m = P.ramp("165,120,75"), y; for (y = 0; y < H; y++) { var ww = R(w * (1 - 0.45 * y / h)); q.fillStyle = m[0]; q.fillRect(R(x) - ww - 1, R(e.g1) + 3 - y, ww * 2 + 2, 1); q.fillStyle = m[2]; q.fillRect(R(x) - ww, R(e.g1) + 3 - y, ww * 2, 1); q.fillStyle = m[y > H - 3 ? 5 : 4]; q.fillRect(R(x) - ww, R(e.g1) + 3 - y, Math.ceil(ww * 0.7), 1); } }); }); })(i);
      K.at(0.27, function () { e.hit(3); crack(e.x1, e.g1, 34 * e.s, "210,150,255"); });
    },
    fall: function (e) { // 큰 것이 떨어짐. k = skull | doll | crow
      var z = e.s >= 1 ? 3 : 2, n = e.k === "doll" ? 3 : 1; if (n > 1) z = Math.max(1, z - 1);
      for (var i = 0; i < n; i++) (function (i) { var x = e.x1 + (i - (n - 1) / 2) * 22 * e.s; K.fx(i * 0.09, 0.24, function (u, q) { var y = mix(-20, e.k === "crow" ? e.y1 : e.g1 - 7 * z, u * u); q.globalAlpha = 0.35; q.fillStyle = "#05030c"; P.ring(q, R(x), R(e.g1), 0, 6 + 14 * u * e.s, 0.35); q.globalAlpha = 1; K.spr(e.k, e.c, x + (e.k === "crow" ? -e.F * 60 * (1 - u) : 0), y, 0, e.F < 0, z); }, false);
        K.at(i * 0.09 + 0.22, function () { K.snd(e.k === "crow" ? "cut" : "boom", 0.9); e.hit(i === n - 1 ? 3 : 1); if (e.k === "crow") for (var j = 0; j < 8; j++) fly("feather", e.x1, e.y1, rnd(-70, 70), rnd(-90, 0), "120,90,190", 0.9, 60); else { crack(x, e.g1, 26 * e.s, e.c); K.fx(0, 0.35, function (u, q) { q.globalAlpha = u > 0.5 ? 0.5 : 1; K.spr(e.k, e.c, x, e.g1 - 7 * z + R(u * 4), 0, false, z); q.globalAlpha = 1; }); } }); })(i);
    },
    pyre: function (e) { // 원한 불꽃: 셋이 둘러싸고 솟음
      for (var i = -1; i <= 1; i++) (function (i) { K.at((i + 1) * 0.07, function () { K.snd("fire"); K.sheet(0, e.k || "fire_evo", e.x1 + i * 22 * e.s, e.g1 + 2, 0.55, { foot: 1 }); e.hit(i === 1 ? 2 : 1); }); })(i);
    },
    frost: function (e) { // 타일 냉기: 깨진 타일이 날고 얼음이 돋음
      A.shots({ x0: e.x0, y0: e.y0, x1: e.x1, y1: e.y1, g1: e.g1, F: e.F, c: "205,240,255", s: e.s, hit: function () {}, k: "shard", n: 6 });
      K.at(0.2, function () { K.snd("bell", 0.8); K.sheet(0, e.s >= 1 ? "ice_evo" : "ice", e.x1, e.g1 + 4, 0.7, { foot: 1 }); e.hit(3); });
    },
    // ---------- 던지고 쏘기 ----------
    shots: function (e) { // 여러 개를 던짐. k = 모양 · n = 수
      var n = e.n || 5; for (var i = 0; i < n; i++) (function (i) { var h = rnd(8, 30), r0 = rnd(0, 4), dy = rnd(-14, 10) * e.s; K.fx(i * 0.05, 0.22, function (u, q) { K.spr(e.k, e.c, mix(e.x0, e.x1, u), mix(e.y0, e.y1 + dy, u) - Math.sin(u * Math.PI) * h, e.k === "feather" || e.k === "note" ? 0 : r0 + u * 6, e.F < 0, e.s >= 0.9 ? 2 : 1); }); K.at(i * 0.05 + 0.21, function () { K.snd(e.k === "coin" || e.k === "can" ? "metal" : "hit", 0.6); e.hit(i === n - 1 ? 2 : 1); fly(e.k, e.x1, e.y1 + dy, -e.F * rnd(10, 60), rnd(-110, -40), e.c, 0.5); }); })(i);
      if (e.k === "coin") K.at(0.5, function () { K.sheet(0, "r_blast", e.x1, e.y1, 0.4); for (var i = 0; i < 9; i++) fly("coin", e.x1, e.y1, rnd(-90, 90), rnd(-170, -60), e.c, 0.9); e.hit(3); K.snd("boom", 0.8); });
    },
    foxfire: function (e) { // 혼불 다섯이 맴돌다 파고듦
      K.snd("fire"); for (var i = 0; i < 5; i++) (function (i) { var a0 = i / 5 * TAU; K.fx(0, 0.36 + i * 0.05, function (u, q, t) { var v = Math.min(1, t / 0.18), w = Math.max(0, (t - 0.18) / (0.18 + i * 0.05)), a = a0 + t * 9, r = 22 * e.s * v; w = w * w; var x = mix(e.x0 + Math.cos(a) * r, e.x1, w), y = mix(e.y0 - 8 + Math.sin(a) * r * 0.7, e.y1, w); P.light(e.c, R(x), R(y), 18, 0.6); K.flame(q, x, y, e.s >= 0.9 ? 8 : 5, e.c, t + i); }); K.at(0.36 + i * 0.05, function () { e.hit(i === 4 ? 3 : 1); wisp(e.x1 + rnd(-12, 12), e.y1 + rnd(-10, 10), e.c, 0.3, 6 * e.s + 2); }); })(i);
    },
    orbs: function (e) { // 혼구슬: 빛깔마다 다른 구슬이 포물선으로
      ["255,90,90", "255,205,70", "90,220,130", "90,175,255", "190,110,255"].forEach(function (c, i) { K.fx(i * 0.045, 0.24, function (u, q) { K.orb(q, mix(e.x0, e.x1, u), mix(e.y0, e.y1, u) - Math.sin(u * Math.PI) * (14 + i * 7), 4, c); }); K.at(i * 0.045 + 0.23, function () { K.snd("hit", 0.6); K.bits(e.x1, e.y1, 5, c, { v: 70 }); e.hit(i === 4 ? 2 : 0); }); });
    },
    papers: function (e) { // 빨간 종이 · 파란 종이
      [["255,70,70", -1], ["80,140,255", 1]].forEach(function (p, j) { for (var i = 0; i < 5; i++) (function (i) { K.fx(j * 0.12 + i * 0.03, 0.28, function (u, q) { K.spr("paper", p[0], mix(e.x0, e.x1, u), mix(e.y0, e.y1, u) + Math.sin(u * 5 + i) * 14 * p[1], u * 4 + i, false, e.s >= 0.9 && i % 2 ? 2 : 1); }); })(i); K.at(j * 0.12 + 0.3, function () { K.snd("cut"); K.fx(0, 0.3, function (u, q) { K.slash(q, e.x1, e.y1, 60 * e.s, j ? 2.4 : 0.7, 5, 8 * e.s, p[0], u); }); e.hit(j ? 3 : 1); }); });
    },
    charms: function (e) { // 저주 굿: 부적이 빙 둘러 돌다 한꺼번에 꽂힘
      K.snd("bell"); K.fx(0, 0.56, function (u, q, t) { var r = 38 * e.s * (u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3), i, a, m = P.ramp(e.c); q.fillStyle = m[4]; P.ring(q, R(e.x1), R(e.g1), r - 1, r + 1, 0.35); P.gua(q, e.x1, e.g1, r * 0.72, 2, 4, t * 2, 0.35); for (i = 0; i < 8; i++) { a = i / 8 * TAU + t * 5; K.spr("paper", e.c, e.x1 + Math.cos(a) * r, e.y1 + Math.sin(a) * r * 0.4, 0, false, 1); } });
      K.at(0.54, function () { K.snd("boom"); e.hit(3); ring(e.x1, e.y1, 44 * e.s, 0.35, e.c, 1); K.sheet(0, "hit_purple", e.x1, e.y1, 0.3, { z: 2 }); });
    },
    gears: function (e) { // 톱니바퀴 셋이 굴러감
      K.snd("metal"); for (var i = 0; i < 3; i++) (function (i) { var r = (13 - i * 2) * e.s; K.fx(i * 0.09, 0.4, function (u, q) { K.gear(q, R(mix(e.x0, e.x1 + e.F * 12, u)), R(e.g1 + 2 - r - Math.abs(Math.sin(u * 6)) * 8), r, u * 9 * e.F, e.c); }); K.at(i * 0.09 + 0.32, function () { e.hit(i === 2 ? 3 : 1); K.bits(e.x1, e.g1 - 8, 8, "255,230,150", { v: 110, up: 40 }); }); })(i);
    },
    iron: function (e) { // 쇠 부수기: 땅을 치면 쇳조각이 솟구침
      K.snd("metal", 1.2); K.snd("boom"); crack(e.x1, e.g1, 36 * e.s, "255,150,60"); for (var i = 0; i < 11; i++) fly("iron", e.x1 + rnd(-10, 10), e.g1 - 3, rnd(-95, 95), rnd(-230, -110), i % 3 ? "170,180,195" : "255,150,60", 0.85); e.hit(3); K.fx(0, 0.3, function (u, q) { var h = R(74 * e.s * Math.min(1, u * 5)), m = P.ramp("255,150,60"), y, v, w; for (y = 0; y < h; y++) { v = y / h; w = (1 - v * v) * 11 * e.s * (1 - u) + Math.sin(y * 0.6 + u * 40) * 1.2; [[1, 2], [0.65, 4], [0.3, 6]].forEach(function (z) { var k = R(w * z[0]); if (k > 0) { q.fillStyle = m[z[1]]; q.fillRect(R(e.x1) - k, R(e.g1) - y, k * 2, 1); } }); } });
    },
    // ---------- 빛 · 거울 · 시간 ----------
    mirror: function (e) { // 거울 저주: 거울이 서고 금이 가다 깨짐
      K.snd("bell"); K.fx(0, 0.42, function (u, q) { var w = R(19 * e.s), h = R(28 * e.s * Math.min(1, u * 5)), m = P.ramp(e.c), x = R(e.x1), y = R(e.y1); q.fillStyle = m[1]; P.ring(q, x, y, 0, w + 3, h / w); q.fillStyle = m[4]; P.ring(q, x, y, 0, w + 1, h / w); q.fillStyle = "#e9f6ff"; q.globalAlpha = 0.88; P.ring(q, x, y, 0, w - 1, h / w); q.globalAlpha = 1; q.fillStyle = m[3]; P.line(q, x - 7, y - 10, x - 2, y - 16, 2); if (u > 0.45) { q.fillStyle = "#1b1230"; [[-14, -18], [12, -14], [15, 9], [-9, 20], [2, -24]].forEach(function (c) { P.line(q, x, y, x + c[0] * e.s, y + c[1] * e.s, 1); }); } });
      K.at(0.42, function () { K.snd("metal", 1.2); e.hit(3); for (var i = 0; i < 14; i++) fly("shard", e.x1 + rnd(-12, 12), e.y1 + rnd(-18, 18), rnd(-120, 120), rnd(-120, 20), i % 2 ? e.c : "190,230,255", 0.7); });
    },
    flash: function (e) { // 가로등 번쩍: 원뿔 빛
      K.snd("bell"); K.fx(0, 0.5, function (u, q) { var on = u < 0.12 || (u > 0.2 && u < 0.26) || u > 0.32, m = P.ramp(e.c), i, l = Math.abs(e.x1 - e.x0) + 24; if (!on) return; q.globalAlpha = 0.6 * (1 - Math.max(0, u - 0.6) * 2.5); for (i = 0; i < l; i++) { var h = R(3 + i * 0.36 * e.s); q.fillStyle = m[i % 4 < 2 ? 5 : 4]; q.fillRect(R(e.x0 + e.F * i), R(mix(e.y0, e.y1, i / l)) - h, 1, h * 2); } q.globalAlpha = 1; P.light(e.c, R(e.x0), R(e.y0), 30, 0.9); });
      K.at(0.18, function () { e.hit(2); K.white = Math.max(K.white, 1); }); K.at(0.34, function () { e.hit(2); });
    },
    sweep: function (e) { // 빛 휘두르기: 빛줄기가 위에서 아래로 훑음
      K.snd("cut"); K.fx(0, 0.42, function (u, q) { var a = mix(-1.0, 0.25, ease(u)), m = P.ramp(e.c), l = Math.abs(e.x1 - e.x0) + 30, k, w; for (k = 0; k < 3; k++) { w = [9, 5, 2][k] * e.s * (1 - u * 0.4); q.fillStyle = m[[2, 4, 6][k]]; P.line(q, e.x0, e.y0, e.x0 + e.F * Math.cos(a) * l, e.y0 + Math.sin(a) * l, Math.max(1, R(w))); } }); K.at(0.2, function () { e.hit(2); K.bits(e.x1, e.y1, 12, e.c, { v: 90 }); });
    },
    clock: function (e) { // 시간 베기: 시계판이 뜨고 바늘이 돌다 벰
      K.snd("bell", 0.8); K.fx(0, 0.4, function (u, q, t) { var r = R(26 * e.s * Math.min(1, u * 5)), m = P.ramp(e.c), x = R(e.x1), y = R(e.y1), i, a; q.globalAlpha = 0.85; q.fillStyle = m[1]; P.ring(q, x, y, r - 3, r, 1); q.fillStyle = m[5]; P.ring(q, x, y, r - 2, r - 1, 1); for (i = 0; i < 12; i++) { a = i / 12 * TAU; q.fillStyle = m[i % 3 ? 3 : 6]; P.dot(q, x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6), 2); } a = -u * u * 26; q.fillStyle = m[6]; P.line(q, x, y, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, 2); P.line(q, x, y, x + Math.cos(a / 5) * r * 0.45, y + Math.sin(a / 5) * r * 0.45, 2); q.globalAlpha = 1; });
      K.at(0.36, function () { K.snd("cut", 1.2); K.fx(0, 0.36, function (u, q) { K.slash(q, e.x1, e.y1, 92 * e.s, -0.5 * e.F, 4, 10 * e.s, e.c, u); }); e.hit(3); });
    },
    // ---------- 동료들 ----------
    notes: function (e) { A.shots({ x0: e.x0, y0: e.y0, x1: e.x1, y1: e.y1, g1: e.g1, F: e.F, c: e.c, s: e.s, hit: e.hit, k: "note", n: 5 }); ring(e.x0, e.y0, 24, 0.4, e.c, 1); },
    paint: function (e) { // 그래피티: 뿌린 물감이 번져 얼룩
      K.snd("water", 0.7); ["255,90,170", "90,230,200", "255,210,70"].forEach(function (c, i) { K.fx(i * 0.05, 0.26, function (u, q) { for (var j = 0; j < 9; j++) { q.fillStyle = P.ramp(c)[j % 2 ? 3 : 5]; P.dot(q, mix(e.x0, e.x1, Math.max(0, u - j * 0.03)), mix(e.y0, e.y1, u) + (j - 4) * 2.4 * u + (i - 1) * 8 * u, 3); } }); K.at(i * 0.05 + 0.22, function () { var x = e.x1 + (i - 1) * 11, y = e.y1 + (i % 2 ? -8 : 6); K.fx(0, 0.6, function (u, q) { var m = P.ramp(c); q.fillStyle = m[3]; P.ring(q, R(x), R(y), 0, 9 * Math.min(1, u * 8), 1); P.dot(q, x - 12, y - 4, 4); P.dot(q, x + 9, y + 6, 4); q.fillRect(R(x) - 3, R(y), 2, R(9 + u * 13)); q.fillRect(R(x) + 4, R(y), 2, R(7 + u * 8)); q.fillStyle = m[5]; P.ring(q, R(x) - 2, R(y) - 3, 0, 3, 1); }); e.hit(i === 2 ? 2 : 1); }); });
    },
    skate: function (e) { K.snd("cut"); K.fx(0, 0.3, function (u, q) { K.slash(q, e.x1, e.g1 - 6, 70, e.F > 0 ? 0.12 : 3.02, -14 * e.F, 9, e.c, u); }); K.bits(e.x1, e.g1, 16, "255,220,120", { a: e.F > 0 ? -2.6 : -0.5, w: 0.8, v: 150 }); K.at(0.06, function () { e.hit(2); }); },
    paw: function (e) { [[-9, -8], [8, 2], [-1, -16]].forEach(function (o, i) { K.at(i * 0.09, function () { K.snd("hit"); K.fx(0, 0.36, function (u, q) { q.globalAlpha = u > 0.7 ? 0.5 : 1; K.spr("paw", e.c, e.x1 + o[0], e.y1 + o[1], 0, false, u < 0.15 ? 2 : 1); q.globalAlpha = 1; }); e.hit(i === 2 ? 2 : 1); }); }); for (var i = 0; i < 4; i++) fly("fly", e.x1, e.y1, rnd(-40, 40), rnd(-70, -30), i % 2 ? "255,170,210" : "150,200,255", 0.9, -10); },
    tea: function (e) { K.fx(0, 0.24, function (u, q) { K.spr("cup", "120,200,150", mix(e.x0, e.x1, u), mix(e.y0, e.y1, u) - Math.sin(u * Math.PI) * 26, u * 4, false, 1); }); K.at(0.23, function () { K.snd("water", 0.8); K.sheet(0, "r_steam", e.x1, e.y1, 0.6); K.bits(e.x1, e.y1, 16, "190,230,120", { v: 80, up: 40 }); e.hit(2); }); },
    moon: function (e) { K.snd("bell"); K.fx(0, 0.34, function (u, q) { var y = R(mix(-14, e.y1, u * u)), r = 14 * (e.s + 0.2); P.light(e.c, R(e.x1), y, 44, 0.7); q.fillStyle = "#fff3c0"; P.ring(q, R(e.x1), y, 0, r, 1); q.fillStyle = "#e6c878"; P.ring(q, R(e.x1) - 4, y - 3, 0, 3, 1); P.ring(q, R(e.x1) + 5, y + 4, 0, 2, 1); }); K.at(0.33, function () { e.hit(2); ring(e.x1, e.y1, 34, 0.4, e.c, 1); for (var i = 0; i < 6; i++) fly("star", e.x1, e.y1, rnd(-70, 70), rnd(-90, -20), "255,235,150", 0.8); }); },
    gong: function (e) { K.snd("bell", 1.3); for (var i = 0; i < 3; i++) (function (i) { K.fx(i * 0.08, 0.4, function (u, q) { var m = P.ramp(e.c), x = R(mix(e.x0, e.x1, u)), y = R(mix(e.y0, e.y1, u)), r = 8 + 20 * u; q.fillStyle = m[2]; P.ring(q, x, y, r - 3, r, 1.25); q.fillStyle = m[6]; P.ring(q, x, y, r - 2, r - 1, 1.25); }); K.at(i * 0.08 + 0.34, function () { e.hit(i === 2 ? 2 : 1); }); })(i); },
    disc: function (e) { K.snd("cut"); for (var i = 0; i < 2; i++) (function (i) { K.fx(i * 0.1, 0.5, function (u, q, t) { var v = Math.sin(u * Math.PI); K.disc(q, R(mix(e.x0, e.x1 + e.F * 8, v)), R(mix(e.y0, e.y1, v) + (i ? 10 : -10) * Math.sin(u * TAU)), 8, t * 20, i ? "255,110,150" : e.c); }); K.at(i * 0.1 + 0.24, function () { e.hit(i ? 2 : 1); }); })(i); },
    spinkick: function (e) { K.snd("cut"); [0, 0.1, 0.2].forEach(function (d, i) { K.fx(d, 0.24, function (u, q) { K.slash(q, e.x1, e.y1 + (i - 1) * 9, 56, i % 2 ? Math.PI : 0, i % 2 ? -14 : 14, 9, e.c, u); }); K.at(d + 0.05, function () { e.hit(i === 2 ? 2 : 1); }); }); },
    bubble: function (e) { for (var i = 0; i < 6; i++) (function (i) { K.fx(i * 0.05, 0.4, function (u, q) { var x = R(mix(e.x0, e.x1, u)), y = R(mix(e.y0, e.y1, u) + Math.sin(u * 7 + i) * 9), r = 4 + (i % 3) * 2, m = P.ramp(e.c); q.fillStyle = m[4]; P.ring(q, x, y, r - 1, r, 1); q.fillStyle = "#fff"; P.dot(q, x - r * 0.5, y - r * 0.5, 2); }); K.at(i * 0.05 + 0.38, function () { K.snd("hit", 0.5); e.hit(i === 5 ? 2 : 0); K.num(e.x1 + rnd(-14, 14), e.y1 - 20, "z", "#d9c8ff"); }); })(i); },
    bash: function (e) { K.snd("boom", 0.7); K.sheet(0, "boom", e.x1, e.y1, 0.35); e.hit(2); }
  };
  // 튀어 날아가는 모양 하나
  function fly(shape, x, y, vx, vy, c, d, g) { g = g === undefined ? 340 : g; var r0 = rnd(0, 4), sp = rnd(-10, 10); K.fx(0, d, function (u, q, t) { if (u > 0.75 && Math.floor(t * 30) % 2) return; var Y = Math.min(K.floor, y + vy * t + g * t * t / 2); K.spr(shape, c, x + vx * t, Y, r0 + sp * t * 0.6, false, 1); }); }
  function wisp(x, y, c, d, r) { K.fx(0, d, function (u, q, t) { P.light(c, R(x), R(y - u * 12), R(r * 3), 0.5 * (1 - u)); K.flame(q, x, y - u * 12, r * (1 - u * 0.7), c, t); }); }
  K.fly = fly; K.wisp = wisp;

  // [움직임, 기술, { c 빛깔(없으면 그 원귀 빛깔), k 종류, n 수 }]
  B.pxSkill = {
    gaksital: [["cast", "bind", { k: "thread", c: "255,60,70" }], ["leap", "fall", { k: "doll", c: "255,120,110" }]],
    dalgyal: [["blink", "mirror"], ["cast", "hole"]],
    mukkae: [["leap", "club", { k: "star" }], ["dash", "jaws", { k: "fire" }]],
    yageun: [["scream", "roar"], ["dash", "hair"]],
    mulgwi: [["cast", "wave", { k: "water" }], ["dash", "drill"]],
    geuseun: [["dash", "claw"], ["sink", "spikes"]],
    jangsan: [["leap", "claw", { c: "255,225,225", n: 4 }], ["scream", "roar", { k: "echo" }]],
    gumiho: [["cast", "foxfire"], ["spin", "tails"]],
    heukmu: [["cast", "charms"], ["cast", "wave", { k: "dark" }]],
    dueoksini: [["leap", "fall", { k: "skull", c: "255,190,190" }], ["scream", "roar", { k: "quake" }]],
    bulgasal: [["leap", "iron"], ["cast", "lava"]],
    heuksaja: [["cast", "bind", { k: "chain", c: "200,205,220" }], ["blink", "cross"]],
    lw_heukgwi: [["leap", "club", { k: "clod" }], ["cast", "quake"]],
    lw_garodeung: [["cast", "flash"], ["spin", "sweep"]],
    lw_deombul: [["cast", "whip", { k: "vine" }], ["cast", "bind", { k: "vine" }]],
    lw_geomi: [["cast", "web"], ["dash", "claw", { k: "poison" }]],
    lw_sigye: [["blink", "clock"], ["cast", "gears"]],
    lw_japangi: [["cast", "shots", { k: "can", n: 6 }], ["cast", "shots", { k: "coin", n: 5, c: "255,205,70" }]],
    lw_agwi: [["leap", "club", { k: "pot" }], ["dash", "jaws"]],
    lw_kkamagwi: [["cast", "shots", { k: "feather", n: 8 }], ["leap", "fall", { k: "crow" }]],
    lw_jihasil: [["cast", "whip", { k: "chain", c: "200,205,220" }], ["cast", "wave", { k: "mist", c: "190,140,100" }]],
    lw_hwajang: [["cast", "papers"], ["cast", "frost"]],
    lw_dokkaebul: [["cast", "foxfire"], ["dash", "club", { k: "blue" }]],
    lw_mongdal: [["dash", "club", { k: "star" }], ["cast", "pyre"]],
    baek: [["cast", "shots", { k: "paper", n: 6, c: "255,220,120" }], ["dash", "cross", { c: "110,235,220" }]],
    mimi: [["cast", "orbs"], ["leap", "orbs"]], yuna: [["spin", "notes", { c: "255,130,200" }], ["cast", "roar", { c: "255,150,215" }]],
    nabi: [["leap", "paw", { c: "255,190,150" }], ["cast", "paw", { c: "180,210,255" }]], riri: [["cast", "paint"], ["dash", "paint"]],
    sora: [["dash", "skate", { c: "90,235,150" }], ["leap", "skate", { c: "120,240,200" }]], hwarang: [["dash", "cross", { c: "255,90,60" }], ["leap", "claw", { c: "255,150,80", n: 2 }]],
    go: [["dash", "bash"], ["leap", "club", { k: "star", c: "120,230,120" }]], momo: [["cast", "shots", { k: "star", n: 6, c: "120,170,255" }], ["cast", "sweep", { c: "120,170,255" }]],
    chacha: [["cast", "tea"], ["cast", "tea"]], dal: [["cast", "moon", { c: "255,230,160" }], ["leap", "moon", { c: "255,230,160" }]], gong: [["cast", "gong", { c: "255,205,80" }], ["cast", "gong", { c: "255,205,80" }]],
    bong: [["cast", "roar", { c: "255,170,70" }], ["spin", "notes", { c: "255,170,70" }]], pangpang: [["spin", "spinkick", { c: "255,150,50" }], ["leap", "spinkick", { c: "255,190,80" }]],
    dudu: [["cast", "bubble", { c: "170,210,255" }], ["leap", "bash"]], kiki: [["cast", "disc", { c: "190,120,255" }], ["spin", "disc", { c: "190,120,255" }]],
    etc: [["cast", "pyre", { k: "fire" }], ["dash", "claw"]]
  };
  B.pxCast = function (who, alt, e) { var s = (B.pxSkill[who] || B.pxSkill.etc)[alt ? 1 : 0], o = s[2] || {}; e.c = o.c || e.c; e.k = o.k; e.n = o.n; A[s[1]](e); };
})();
