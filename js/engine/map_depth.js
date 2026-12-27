/**
 * 마을 지도 깊이맵 연출 (map_depth) — 순수 Canvas 2D
 * ComfyUI(Depth Anything V2)로 뽑은 깊이맵 1장(288x512, 지도 1530x2720 과 같은 비율)을 읽어서
 *  ① 해 그림자: 지붕·나무 같은 높은 곳이 해 방향 반대로 그림자를 드리운다(시간 따라 길이·방향이 바뀜)
 *  ② 노을 테두리빛: 노을·새벽에 해 쪽을 향한 지붕·나무 가장자리가 따뜻하게 빛난다
 *  ③ 밤 안개: 밤·새벽에 낮은 곳(길·논밭)에만 안개가 낮게 깔려 천천히 흐른다
 *  ④ 초점 흐림: 주인공이 서 있는 깊이에 초점을 맞추고, 그보다 멀거나 가까운 곳을 흐리게(map_fx 가 사용)
 * map_fx.js 보다 먼저 불러온다. map_fx 가 M.engine.mapDepth 를 찾아 쓴다.
 */
(function () {
  var M = window.Moshan;
  if (!M || !M.engine) return;
  if (/[?&]depth=0/.test(location.search)) return; // 비교용: 깊이 연출 끄기
  var cfg = M.config;
  var W = cfg.LOGICAL_WIDTH;
  var H = cfg.LOGICAL_HEIGHT;
  var SRC = "./assets/maps/mosan_village_depth.jpg?v=1";
  var DW = 288, DH = 512;          // 깊이맵 크기 (DH 는 지도 길이에 맞춰 build 에서 바뀜)
  var SC = DW / 1530;              // 지도 픽셀 → 깊이맵 픽셀

  var ready = false;
  var depth = null;   // 0~1 원래 깊이(밝을수록 가까움)
  var low = null;     // 0~1 크게 흐린 깊이(지형의 큰 흐름) — 초점용
  var heightCv = null; // 흰색, 알파 = 높이(지붕·나무)
  var fogCv = null;    // 흰색, 알파 = 낮은 땅

  function smooth(a, b, x) {
    var t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }
  function mk(w, h) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  // 지도마다 길이가 다를 수 있어 깊이맵 높이에 맞춰 도화지를 다시 잡는다
  function fitHeight(img) {
    var h = Math.round((img.naturalHeight || img.height) * DW / (img.naturalWidth || img.width)) || 512;
    if (h === DH) return;
    DH = h;
    shadowCv.height = rimCv.height = rimTint.height = DH;
    tmpCv.height = DH / 2;
    rimTintKey = "";
  }

  function build(img) {
    fitHeight(img);
    var c = mk(DW, DH);
    var g = c.getContext("2d");
    g.drawImage(img, 0, 0, DW, DH);
    var d = g.getImageData(0, 0, DW, DH).data;

    // 크게 흐린 깊이: 아주 작게 줄였다 키우기를 두 번
    var t1 = mk(18, 32), t2 = mk(DW, DH);
    var g1 = t1.getContext("2d"), g2 = t2.getContext("2d");
    g1.imageSmoothingEnabled = g2.imageSmoothingEnabled = true;
    g1.drawImage(c, 0, 0, 18, 32);
    g2.drawImage(t1, 0, 0, DW, DH);
    var l = g2.getImageData(0, 0, DW, DH).data;
    // 높이용: 더 크게 흐려서 큰 지붕 한가운데도 '솟은 곳'으로 잡히게
    var t3 = mk(9, 16), g3 = t3.getContext("2d");
    g3.imageSmoothingEnabled = true;
    g3.drawImage(c, 0, 0, 9, 16);
    g2.clearRect(0, 0, DW, DH);
    g2.drawImage(t3, 0, 0, DW, DH);
    var l2 = g2.getImageData(0, 0, DW, DH).data;

    var n = DW * DH;
    depth = new Float32Array(n);
    low = new Float32Array(n);
    heightCv = mk(DW, DH);
    fogCv = mk(DW, DH);
    var hg = heightCv.getContext("2d"), fg = fogCv.getContext("2d");
    var hd = hg.createImageData(DW, DH), fd = fg.createImageData(DW, DH);
    for (var i = 0; i < n; i++) {
      var dv = d[i * 4] / 255, lv = l[i * 4] / 255, hv = dv - l2[i * 4] / 255;
      depth[i] = dv;
      low[i] = lv;
      var h = smooth(0.02, 0.1, hv);           // 주변보다 솟은 정도
      var ground = 1 - smooth(-0.01, 0.04, hv); // 주변보다 낮거나 평평한 곳
      var j = i * 4;
      hd.data[j] = hd.data[j + 1] = hd.data[j + 2] = 255;
      hd.data[j + 3] = Math.round(h * 255);
      fd.data[j] = fd.data[j + 1] = fd.data[j + 2] = 255;
      fd.data[j + 3] = Math.round(ground * 255);
    }
    hg.putImageData(hd, 0, 0);
    fg.putImageData(fd, 0, 0);
    ready = true;
  }

  // 지도를 바꾸면(map_travel) 그 지도의 깊이맵을 다시 읽는다
  var loadId = 0;
  function load(src) {
    var id = ++loadId, img = new Image();
    ready = false;
    lastKey = "";
    lastMaskKey = "";
    img.onload = function () {
      if (id !== loadId) return; // 그새 또 지도를 바꿨으면 버린다
      try { build(img); } catch (e) { ready = false; }
    };
    img.src = src || SRC;
  }
  load(SRC);

  function lowAt(mx, my) {
    var x = Math.max(0, Math.min(DW - 1, Math.round(mx * SC)));
    var y = Math.max(0, Math.min(DH - 1, Math.round(my * SC)));
    return low[y * DW + x];
  }

  // ---------- ① 해 그림자 + ② 노을 테두리빛 ----------
  var shadowCv = mk(DW, DH), rimCv = mk(DW, DH), tmpCv = mk(DW / 2, DH / 2);
  var lastKey = "";

  // 시간(0~1) → 해 방향. 낮엔 왼쪽 위에서 오른쪽으로 돌고, 노을·새벽엔 낮게 떠서 그림자가 길어진다.
  function sunVec(p, s) {
    var ang = -2.4 + p * 2.6;                     // 해가 하늘을 도는 각
    var len = 1.6 + 3.2 * (s.dusk + s.dawn) + 0.6 * s.night;
    return { x: Math.cos(ang) * len, y: Math.abs(Math.sin(ang)) * len * 0.6 + 0.8 };
  }

  function rebuildShadow(v) {
    var sg = shadowCv.getContext("2d");
    sg.globalCompositeOperation = "source-over";
    sg.clearRect(0, 0, DW, DH);
    // 높은 곳을 해 반대쪽으로 여러 번 밀어 찍어 부드러운 긴 그림자
    for (var k = 1; k <= 4; k++) {
      sg.globalAlpha = 1 - (k - 1) * 0.18;
      sg.drawImage(heightCv, v.x * k / 4 * 2, v.y * k / 4 * 2);
    }
    sg.globalAlpha = 1;
    // 지붕 위에는 자기 그림자가 지지 않게 빼기
    sg.globalCompositeOperation = "destination-out";
    sg.drawImage(heightCv, 0, 0);
    // 살짝 번지게(반으로 줄였다 키우기)
    var tg = tmpCv.getContext("2d");
    tg.clearRect(0, 0, tmpCv.width, tmpCv.height);
    tg.drawImage(shadowCv, 0, 0, tmpCv.width, tmpCv.height);
    sg.globalCompositeOperation = "copy";
    sg.imageSmoothingEnabled = true;
    sg.drawImage(tmpCv, 0, 0, DW, DH);
    // 색: 푸르스름한 그림자
    sg.globalCompositeOperation = "source-in";
    sg.fillStyle = "rgb(30,25,70)";
    sg.fillRect(0, 0, DW, DH);
    sg.globalCompositeOperation = "source-over";

    // 테두리빛: 해 쪽으로 1칸 민 높이에서 원래 높이를 뺀 가장자리
    var rg = rimCv.getContext("2d");
    rg.globalCompositeOperation = "source-over";
    rg.clearRect(0, 0, DW, DH);
    rg.drawImage(heightCv, 0, 0);
    rg.globalCompositeOperation = "destination-out";
    var ux = v.x / Math.max(0.01, Math.hypot(v.x, v.y)), uy = v.y / Math.max(0.01, Math.hypot(v.x, v.y));
    rg.drawImage(heightCv, ux * 1.2, uy * 1.2);
    rg.globalCompositeOperation = "source-in";
    rg.fillStyle = "rgb(255,255,255)";
    rg.fillRect(0, 0, DW, DH);
    rg.globalCompositeOperation = "source-over";
  }

  function sync() { W = cfg.VIEW_W || W; H = cfg.VIEW_H || H; } // 가로 화면 (village_land.js)
  function drawSun(ctx, camX, camY, p, s, lite) {
    sync();
    var v = sunVec(p, s);
    var key = v.x.toFixed(1) + "," + v.y.toFixed(1);
    if (key !== lastKey) {
      rebuildShadow(v);
      lastKey = key;
    }
    var sx = camX * SC, sy = camY * SC, sw = W * SC, sh = H * SC;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    var a = 0.5 * s.day + 0.42 * (s.dusk + s.dawn) + 0.1 * s.night;
    if (a > 0.01) {
      ctx.globalAlpha = a;
      ctx.drawImage(shadowCv, sx, sy, sw, sh, 0, 0, W, H);
    }
    var ra = 0.5 * s.dusk + 0.35 * s.dawn + 0.1 * s.day;
    if (ra > 0.01 && !lite) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = ra;
      ctx.drawImage(tinted(s), sx, sy, sw, sh, 0, 0, W, H);
    }
    ctx.restore();
  }

  var rimTint = mk(DW, DH), rimTintKey = "";
  function tinted(s) {
    var col = s.dusk > 0.3 ? "255,150,70" : s.dawn > 0.3 ? "255,180,200" : "255,235,190";
    if (col !== rimTintKey || lastKey !== rimTint._k) {
      var g = rimTint.getContext("2d");
      g.globalCompositeOperation = "copy";
      g.drawImage(rimCv, 0, 0);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "rgb(" + col + ")";
      g.fillRect(0, 0, DW, DH);
      rimTintKey = col;
      rimTint._k = lastKey;
    }
    return rimTint;
  }

  // ---------- ③ 밤 안개 ----------
  var fogLayer = mk(Math.ceil(W / 4), Math.ceil(H / 4));
  var blob = (function () {
    var c = mk(64, 64), g = c.getContext("2d");
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return c;
  })();

  function drawFog(ctx, camX, camY, t, s) {
    sync();
    var a = 0.32 * s.night + 0.3 * s.dawn;
    if (a < 0.02) return;
    var fw = fogLayer.width, fh = fogLayer.height, k = fw / W;
    var g = fogLayer.getContext("2d");
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, fw, fh);
    // 지도에 붙어 천천히 오른쪽으로 흐르는 안개 덩어리
    var cell = 260;
    var x0 = Math.floor(camX / cell) - 1, y0 = Math.floor(camY / cell) - 1;
    for (var gy = y0; gy <= y0 + Math.ceil(H / cell) + 2; gy++) {
      for (var gx = x0; gx <= x0 + Math.ceil(W / cell) + 2; gx++) {
        var hsh = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
        hsh -= Math.floor(hsh);
        var mx = gx * cell + hsh * cell + ((t * 9 + hsh * 400) % cell);
        var my = gy * cell + (1 - hsh) * cell + Math.sin(t * 0.2 + hsh * 6) * 20;
        var r = (180 + hsh * 160) * k;
        g.globalAlpha = 0.15 + 0.85 * hsh * hsh; // 짙은 곳·옅은 곳이 섞이게
        g.drawImage(blob, (mx - camX) * k - r, (my - camY) * k - r, r * 2, r * 2);
      }
    }
    // 낮은 땅에만 남기기
    g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-in";
    g.imageSmoothingEnabled = true;
    g.drawImage(fogCv, camX * SC, camY * SC, W * SC, H * SC, 0, 0, fw, fh);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = s.dawn > s.night ? "rgb(235,215,235)" : "rgb(170,190,235)";
    g.fillRect(0, 0, fw, fh);
    g.globalCompositeOperation = "source-over";

    ctx.save();
    ctx.globalAlpha = a;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(fogLayer, 0, 0, W, H);
    ctx.restore();
  }

  // ---------- ④ 초점 흐림 가면 ----------
  // 흰색 알파 = 흐리게 할 정도. map_fx 의 틸트시프트가 이 가면을 쓴다.
  var maskCv = mk(Math.ceil(W * SC), Math.ceil(H * SC));
  var maskData = null, focus = 0.5, lastMaskKey = "";
  function dofMask(camX, camY, px, py) {
    if (!ready) return null;
    sync();
    if (maskCv.width !== Math.ceil(W * SC) || maskCv.height !== Math.ceil(H * SC)) { maskCv = mk(Math.ceil(W * SC), Math.ceil(H * SC)); maskData = null; lastMaskKey = ""; }
    var want = px >= 0 ? lowAt(px, py) : lowAt(camX + W / 2, camY + H * 0.55);
    focus += (want - focus) * 0.08; // 천천히 초점 이동
    var key = Math.round(camX * SC) + "," + Math.round(camY * SC) + "," + focus.toFixed(3);
    if (key === lastMaskKey) return maskCv;
    lastMaskKey = key;
    var mw = maskCv.width, mh = maskCv.height;
    var g = maskCv.getContext("2d");
    if (!maskData) maskData = g.createImageData(mw, mh);
    var md = maskData.data;
    var ox = Math.round(camX * SC), oy = Math.round(camY * SC);
    for (var y = 0; y < mh; y++) {
      var yy = Math.max(0, Math.min(DH - 1, oy + y));
      var edge = Math.max(1 - y / (mh * 0.12), (y - mh * 0.9) / (mh * 0.1), 0); // 화면 맨 위·아래는 늘 조금
      for (var x = 0; x < mw; x++) {
        var xx = Math.max(0, Math.min(DW - 1, ox + x));
        var dd = Math.abs(low[yy * DW + xx] - focus);
        var b = Math.max(smooth(0.05, 0.17, dd), edge * 0.6);
        var j = (y * mw + x) * 4;
        md[j] = md[j + 1] = md[j + 2] = 0;
        md[j + 3] = Math.round(b * 255);
      }
    }
    g.putImageData(maskData, 0, 0);
    return maskCv;
  }

  M.engine.mapDepth = {
    isReady: function () { return ready; },
    // 색 입히기(map_fx 의 grade) 전에: 그림자·테두리빛
    drawShade: function (ctx, info, p, s, lite) {
      if (ready) drawSun(ctx, info.camX, info.camY, p, s, lite);
    },
    // 색 입히기 뒤, 불빛 전에: 안개
    drawFog: function (ctx, info, t, s) {
      if (ready) drawFog(ctx, info.camX, info.camY, t, s);
    },
    dofMask: dofMask,
    depthAt: function (mx, my) { return ready ? lowAt(mx, my) : -1; },
    getFocus: function () { return focus; },
    load: load
  };
})();
