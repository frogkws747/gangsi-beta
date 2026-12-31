/**
 * 명상수련 글자 (hunt_text) — 테두리 있는 글씨를 한 번만 그려 두고 그림처럼 찍어 씀 (매 장면 새로 쓰면 폰이 버벅임)
 * - 숫자(피해)는 색마다 "0123456789!" 한 줄을 만들어 한 글자씩 찍음 · 나머지 말은 말마다 한 장
 */
(function () {
  var H = (window.GangsiHunt = window.GangsiHunt || {}), BAG = new Map(), MAX = 120, DIGITS = "0123456789!", BASE = 24, rule = document.createElement("canvas").getContext("2d");
  function cut(key, make) { // 오래 안 쓴 것부터 버리고 그 종이를 다시 씀
    var k = BAG.get(key), old; if (k) { BAG.delete(key); BAG.set(key, k); return k; }
    if (BAG.size >= MAX) { old = BAG.keys().next().value; k = BAG.get(old); BAG.delete(old); } else k = { cv: document.createElement("canvas") };
    make(k); BAG.set(key, k); return k;
  }
  function pen(k, w, h, q, px, c) {
    k.cv.width = Math.ceil(w * q); k.cv.height = Math.ceil(h * q); var g = k.cv.getContext("2d"); g.setTransform(q, 0, 0, q, 0, 0); g.font = "900 " + px + "px HuntIcon, HuntDot, sans-serif"; g.lineWidth = px / 5; g.lineJoin = "round"; g.strokeStyle = "rgba(12,6,20,0.85)"; g.fillStyle = c; g.textAlign = "left"; return g;
  }
  // 말 하나: 왼쪽 아래 글씨 줄이 (pad, up) 에 오게
  function word(t, px, c, q) {
    return cut(t + "|" + px.toFixed(1) + "|" + c + "|" + q.toFixed(2), function (k) {
      rule.font = "900 " + px + "px HuntIcon, HuntDot, sans-serif"; k.tw = rule.measureText(t).width; k.pad = px * 0.2; k.up = px * 1.15; k.w = k.tw + k.pad * 2; k.h = px * 1.55;
      var g = pen(k, k.w, k.h, q, px, c); g.strokeText(t, k.pad, k.up); g.fillText(t, k.pad, k.up);
    });
  }
  function strip(c, q) {
    return cut("#|" + c + "|" + q.toFixed(2), function (k) {
      rule.font = "900 " + BASE + "px HuntIcon, HuntDot, sans-serif"; k.at = []; var x = 0, i, w; k.pad = BASE * 0.2; k.up = BASE * 1.15; k.h = BASE * 1.55;
      for (i = 0; i < DIGITS.length; i++) { w = rule.measureText(DIGITS[i]).width; k.at.push([x, w]); x += Math.ceil(w + k.pad * 2) + 1; }
      var g = pen(k, x, k.h, q, BASE, c); for (i = 0; i < DIGITS.length; i++) { g.strokeText(DIGITS[i], k.at[i][0] + k.pad, k.up); g.fillText(DIGITS[i], k.at[i][0] + k.pad, k.up); }
    });
  }
  // 도트 글씨(css/hunt_font.css)를 다 받으면 그 전에 써 둔 글씨를 버리고 다시 씀
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("900 24px HuntDot", "가0"), document.fonts.load("400 24px HuntDot", "가0"), document.fonts.load("24px HuntIcon", "✓")]).then(function () { BAG.clear(); if (H.fontReady) H.fontReady(); }, function () {});
  H.text = {
    clear: function () { BAG.clear(); },
    // q = 한 칸이 화면 점 몇 개인지 · base = 커졌다 작아지는 글씨는 이 크기로 한 번만 그려 두고 늘려 씀 (없으면 px 그대로, 화면 점에 딱 맞게)
    put: function (g, t, x, y, px, c, al, q, base) {
      var k = word(t, base || px, c, q), z = base ? px / base : 1, x0 = x - (al === "left" ? 0 : al === "right" ? k.tw : k.tw / 2) * z - k.pad * z, y0 = y - k.up * z;
      if (!base) { x0 = Math.round(x0 * q) / q; y0 = Math.round(y0 * q) / q; }
      g.drawImage(k.cv, x0, y0, k.cv.width / q * z, k.cv.height / q * z);
    },
    num: function (g, t, x, y, px, c, q) { // 숫자와 ! 만. 가운데 맞춤
      var k = strip(c, q), z = px / BASE, w = 0, i, a; for (i = 0; i < t.length; i++) w += k.at[DIGITS.indexOf(t[i])][1];
      x -= w * z / 2; for (i = 0; i < t.length; i++) { a = k.at[DIGITS.indexOf(t[i])]; var sw = a[1] + k.pad * 2; g.drawImage(k.cv, a[0] * q, 0, sw * q, k.cv.height, x - k.pad * z, y - k.up * z, sw * z, k.cv.height / q * z); x += a[1] * z; }
    }
  };
})();
