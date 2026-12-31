/**
 * 명상수련 결과 그림 (hunt_result) — 결과 화면 위쪽의 작은 도트 장면 (그 단의 이계에서)
 * - 이김: 가라앉은 원귀와 이단 · 금빛이 올라감 / 짐: 혼이 풀려 휘날리는 이단과 원귀 (이단이 쓰러진 단계의 모습)
 * - 도트 그림을 못 받은 판이면 html() 이 예전 판(그림 액자)을 돌려줌
 */
(function () {
  var H = window.GangsiHunt, P = H.px, X = H.rules, W = 200, HT = 104, TXT = {}, run = 0;
  function word(s, win) { // 글씨도 도트로: 작게 쓴 뒤 켜짐 · 꺼짐 둘로만 나눔
    if (TXT[s]) return TXT[s]; var w = 104, h = 30, k = document.createElement("canvas"), g, d, I, x, y, on, m = P.ramp(win ? "255,200,70" : "150,160,205"); k.width = w; k.height = h; g = k.getContext("2d");
    g.font = "900 24px HuntDot, sans-serif"; g.textBaseline = "alphabetic"; g.fillStyle = "#fff"; g.fillText(s, 3, 23); I = g.getImageData(0, 0, w, h); d = new Uint8Array(w * h); for (x = 0; x < w * h; x++) d[x] = I.data[x * 4 + 3] > 120 ? 1 : 0;
    on = function (x, y) { return x >= 0 && y >= 0 && x < w && y < h && d[y * w + x]; }; g.clearRect(0, 0, w, h);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (on(x, y)) g.fillStyle = !on(x, y - 1) || !on(x - 1, y) ? m[6] : y < 12 ? m[5] : y < 18 ? m[4] : m[3];
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x, y - 2) || on(x - 1, y - 1)) g.fillStyle = "#12081e"; else continue;
      g.fillRect(x, y, 1, 1);
    }
    return (TXT[s] = k);
  }
  function scene(g, w, win, t) {
    var keep = [P.q, P.w, P.h, P.ox, P.oy], st = w.st, foe = w.cfg.foe, sh = P.sheetOf(foe), T = P.land.LAND[Math.min(P.land.LAND.length - 1, st.tier || 0)], i, u, x, m, bob = Math.round(Math.sin(t * 2) * 2);
    P.q = g; P.w = W; P.h = HT; g.imageSmoothingEnabled = false; g.drawImage(P.land.floor(T), -20, -60);
    g.fillStyle = "rgba(8,4,20,0.55)"; g.fillRect(0, 0, W, 42); g.fillStyle = "rgba(8,4,20,0.3)"; g.fillRect(0, 42, W, 12); // 뒤로 갈수록 어둡게
    P.light(win ? "255,205,100" : st.c, 142, 62, 62, win ? 0.5 + 0.08 * Math.sin(t * 3) : 0.34);
    if (win) P.light("255,196,120", 52, 78, 48, 0.4);
    var n = w.phase > 2 || win ? "b_front" : (w.phase > 1 ? "g_" : "s_") + (P.has(sh, "g_float") ? "float" : "front"), o = win ? {} : { lit: true }, L = w.phase > 1 || win ? [[142, 98]] : [[118, 88], [166, 90], [142, 99]];
    L.forEach(function (p, k) { P.shadow(p[0], p[1], win || w.phase > 2 ? 26 : w.phase > 1 ? 18 : 11); P.chr(sh, n, p[0], p[1] - 2 - (k % 2 ? -bob : bob), o); });
    if (win) { g.globalAlpha = 0.16 + 0.08 * Math.sin(t * 3); P.chr(sh, n, 142, 96 - bob, { c: "#ffe7a0" }); g.globalAlpha = 1; }
    if (win) { P.shadow(52, 97, 13); P.chr("idan", "front", 52, 98); }
    for (i = 0; i < (win ? 30 : 16); i++) { // 이김: 금빛이 올라감 · 짐: 그 단의 재가 내림
      u = (t * (win ? 0.32 : 0.16) + i * 0.618) % 1; x = (i * 47 % 200) + Math.sin(u * 7 + i) * 4; m = P.ramp(win ? "255,205,80" : T.acc); g.globalAlpha = u > 0.8 || u < 0.1 ? 0.4 : 0.9; g.fillStyle = m[u < 0.5 ? 5 : 3]; P.dot(g, x, win ? 104 - u * 104 : u * 104, i % 4 ? 1 : 2);
    }
    g.globalAlpha = 1; if (!win) { g.fillStyle = "rgba(10,6,24,0.28)"; g.fillRect(0, 0, W, HT); P.soul(66, 100, t, 0.42 + 0.1 * Math.sin(t * 1.3)); } g.drawImage(word(win ? "CLEAR" : "FAIL", win), 6, 5);
    P.q = keep[0]; P.w = keep[1]; P.h = keep[2]; P.ox = keep[3]; P.oy = keep[4];
  }
  H.result = {
    // 결과 화면에 넣을 칸
    html: function (w, win, how) {
      if (!P.on) return '<div class="rs-plaque ' + (win ? "win" : "lose") + '"><img class="rs-pface" src="' + w.cfg.foe.img("portrait").replace("/chars/", "/pixel/chars/") + '" alt=""><div class="rs-res">' + (win ? "CLEAR" : "FAIL") + '</div><div class="rs-how">' + how + "</div></div>";
      return '<div class="nm-box rs-scene"><canvas id="rs-cv" width="' + W + '" height="' + HT + '"></canvas></div><p class="rs-say">' + how + "</p>";
    },
    // 화면이 보이는 동안만 천천히 움직임 (1초에 15장)
    play: function (w, win) {
      var cv = document.getElementById("rs-cv"), id = ++run, t0 = performance.now(), last = -1; if (!cv) return; var g = cv.getContext("2d");
      (function f(now) { if (id !== run || H.state !== "result") return; var k = Math.floor((now - t0) / 66); if (k !== last) { last = k; scene(g, w, win, Math.max(0, k * 0.066)); } requestAnimationFrame(f); })(t0);
    }
  };
})();
