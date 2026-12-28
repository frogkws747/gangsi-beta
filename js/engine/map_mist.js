/**
 * 안개와 고장 난 불빛 (map_mist) — 밤에는 어느 지도든 옅은 안개, mist · flickers 가 있는 곳(달빛동 재개발구역)은 낮에도
 * - mist: 0~1. 낮에도 옅게, 밤엔 짙게 천천히 흐르는 안개 뭉치 (미리 그려 둔 그림 한 장을 여러 번 찍음)
 * - flickers: [{ x, y, r, c }] 밤에 지직거리며 켜졌다 꺼졌다 하는 불빛
 * map_fx.js 뒤, map_travel.js 앞에 불러온다 (지도 건너갈 때 까만 막이 안개 위에 덮이도록)
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  if (!R) return;
  var cfg = M.config, t = 0, veil = 0, dts = 0, CW = 420, CH = 170, N = 8;

  function mk(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function hash(n) { var x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); }
  var cloud = null, glow = {};
  function cloudOf() {
    if (cloud) return cloud;
    cloud = mk(CW, CH);
    var g = cloud.getContext("2d");
    for (var i = 0; i < 16; i++) {
      var r = 34 + hash(i) * 40, x = r + hash(i + 40) * (CW - r * 2), y = CH / 2 + (hash(i + 80) - 0.5) * (CH - r * 2) * 0.8;
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(206,214,226,0.34)");
      gr.addColorStop(1, "rgba(206,214,226,0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return cloud;
  }
  function glowOf(rgb) {
    if (glow[rgb]) return glow[rgb];
    var c = mk(128, 128), g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(" + rgb + ",0.95)"); gr.addColorStop(0.3, "rgba(" + rgb + ",0.4)"); gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return (glow[rgb] = c);
  }
  // 고장 난 불빛: 몇 초 켜져 있다가 지직거리고, 가끔 한참 꺼짐
  function power(i) {
    var k = Math.floor(t / 2.6 + i * 0.37), h = hash(k * 7 + i);
    if (h > 0.8) return 0.05;
    if (h > 0.45) return hash(Math.floor(t * 14) + i * 31) > 0.45 ? 1 : 0.15;
    return 0.9 + 0.1 * Math.sin(t * 20 + i);
  }

  function draw(ctx, info, d) {
    var W = cfg.VIEW_W || cfg.LOGICAL_WIDTH, H = cfg.VIEW_H || cfg.LOGICAL_HEIGHT;
    var T = M.engine.mapTime, night = T && T.isNight() ? 1 : 0;
    if (night && d.flickers) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      d.flickers.forEach(function (f, i) {
        var x = f.x - info.camX, y = f.y - info.camY;
        if (x < -f.r || x > W + f.r || y < -f.r || y > H + f.r) return;
        ctx.globalAlpha = 0.8 * power(i);
        ctx.drawImage(glowOf(f.c), x - f.r, y - f.r, f.r * 2, f.r * 2);
      });
      ctx.restore();
    }
    var mist = d.mist || (night && !M.engine.mapFx.lite() ? 0.5 : 0), n = d.mist ? N : 3; // 버벅이는 폰은 옅은 안개 없이
    veil += (mist - veil) * Math.min(1, dts * 1.2); // 밤이 되면 스르르 깔림
    if (veil > 0.02) {
      var im = cloudOf(), sw = W + CW * 2, sh = H + CH * 2;
      ctx.save();
      for (var i = 0; i < n; i++) {
        var s = 1.1 + hash(i + 5) * 0.9, v = 9 + hash(i + 9) * 14;
        // 지도에 붙어 있는 것처럼 카메라를 따라 밀리고, 화면 밖으로 나가면 반대쪽에서 다시 들어온다
        var x2 = (((hash(i) * sw + t * v - info.camX) % sw) + sw) % sw - CW * 1.5;
        var y2 = (((hash(i + 20) * sh + Math.sin(t * 0.2 + i) * 14 - info.camY) % sh) + sh) % sh - CH * 1.5;
        ctx.globalAlpha = veil * (night ? (d.mist ? 0.45 : 0.62) : 0.55) * (0.7 + 0.3 * Math.sin(t * 0.3 + i * 2));
        ctx.drawImage(im, x2, y2, CW * s, CH * s);
      }
      ctx.restore();
    }
  }

  var baseRender = R.render;
  R.render = function (ctx, dt) {
    baseRender(ctx, dt);
    dts = dt || 0.016; t += dts;
    try {
      var info = R.getInfo(), d = M.data.maps[info.mapId];
      if (d && (info.baseLoaded || info.baseFail)) draw(ctx, info, d);
    } catch (e) {} // 효과에 문제가 생겨도 이동은 계속
  };
})();
