/**
 * 3페이즈 시험판 — 네온 배경 (stage_neon)
 * 영상이 안 나오는 플레이 구간에, 암전된 화면에서 네온 간판이 "지직" 켜지듯 강시·팔괘 그림이 들어온다.
 * 몇 마디마다 꺼졌다 켜졌다 하며 다음 그림으로 바뀐다(절정에선 더 자주).
 * 박자마다 빛이 살짝 부풀고, 켜지고 꺼질 때는 화면이 가로로 찢어지는 지직 효과 + 소리.
 * v2: 네온 강시 춤 영상(mp4)도 배경으로 쓴다(소리 없음, 반복). 판정에 맞춰 화면이 반응:
 *     박자 줌 · 성공 줌 펀치+번쩍 · 실패 붉게 흔들림 · 10콤보 잔상 · 절정 구간 살짝 기울어 흔들림
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;

  var imgs = [];   // { img, glow, ready }
  var slots = [];  // { t0, t1, k, phase, onFired, offFired }
  // 판정에 반응하는 힘(시간이 지나면 0으로 줄어듦)
  var imp = { zoom: 0, flash: 0, red: 0, ghost: 0 };
  var lastT = 0;

  // 켜질 때 깜빡임 모양 [초, 밝기]
  var ON = [[0, 0], [0.12, 1], [0.16, 0], [0.3, 1], [0.34, 0.15], [0.4, 1], [0.47, 0], [0.62, 1]];
  // 꺼질 때 깜빡임 모양 (끝나기 OFF_LEN 초 전부터)
  var OFF = [[0, 1], [0.05, 0], [0.12, 1], [0.2, 0.1], [0.26, 1], [0.36, 0], [0.42, 0.6], [0.47, 0]];
  var ON_LEN = 0.62;
  var OFF_LEN = 0.55;

  function stepAt(pat, x) {
    var v = pat[0][1];
    for (var i = 0; i < pat.length; i++) {
      if (x >= pat[i][0]) v = pat[i][1];
      else break;
    }
    return v;
  }

  // 같은 시각엔 같은 값을 주는 가짜 난수
  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // 빛 번짐용: 작게 줄였다가 크게 늘리면 흐릿해진다(필터 없이 가볍게)
  function makeGlow(img) {
    var c = document.createElement("canvas");
    c.width = Math.max(8, Math.round(img.width / 14));
    c.height = Math.max(8, Math.round(img.height / 14));
    var g = c.getContext("2d");
    g.imageSmoothingEnabled = true;
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  var BG = "18,13,22";
  function fadeEdge(ctx, x, y, w, h) {
    var e = Math.min(w, h) * 0.16;
    var sides = [
      [x, y, x, y + e, x, y, w, e],
      [x, y + h, x, y + h - e, x, y + h - e, w, e],
      [x, y, x + e, y, x, y, e, h],
      [x + w, y, x + w - e, y, x + w - e, y, e, h]
    ];
    for (var i = 0; i < 4; i++) {
      var s = sides[i];
      var g = ctx.createLinearGradient(s[0], s[1], s[2], s[3]);
      g.addColorStop(0, "rgba(" + BG + ",1)");
      g.addColorStop(1, "rgba(" + BG + ",0)");
      ctx.fillStyle = g;
      ctx.fillRect(s[4] - 1, s[5] - 1, s[6] + 2, s[7] + 2);
    }
  }

  // 영상: 화면에 안 보이게 붙여 두고 통째로 받아 둔다(어느 서버에서든 끊김 없이)
  function makeVideo(src) {
    var v = document.createElement("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.setAttribute("muted", "");
    v.preload = "auto";
    v.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1";
    document.body.appendChild(v);
    var o = { video: v, isVideo: true, ready: false, glow: document.createElement("canvas") };
    o.glow.width = 36;
    o.glow.height = 54;
    v.addEventListener("loadeddata", function () { o.ready = true; });
    var use = function (url) { v.src = url; v.load(); };
    if (window.fetch && window.URL && URL.createObjectURL) {
      fetch(src).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.blob();
      }).then(function (b) { use(URL.createObjectURL(b)); }, function () { use(src); });
    } else {
      use(src);
    }
    return o;
  }

  function source(o) {
    if (o.isVideo) return { el: o.video, w: o.video.videoWidth || 540, h: o.video.videoHeight || 810 };
    return { el: o.img, w: o.img.width, h: o.img.height };
  }

  S.neon = {
    load: function (srcs) {
      imgs = srcs.map(function (src) {
        if (/\.mp4(\?|$)/i.test(src)) return makeVideo(src); // ?v= 가 붙어도 영상으로
        var o = { img: new Image(), glow: null, ready: false };
        o.img.onload = function () {
          o.glow = makeGlow(o.img);
          o.ready = true;
        };
        o.img.src = src;
        return o;
      });
    },

    build: function (chart) {
      slots = [];
      var song = S.SONG;
      var barSec = (song.beatsPerBar * 60) / song.bpm;
      var k = 0;
      chart.sections.forEach(function (sec) {
        if (sec.type !== "play") return;
        var chunk = (sec.phase >= 3 ? 4 : 8) * barSec;
        var t = sec.t0;
        while (t < sec.t1 - 0.01) {
          var end = Math.min(sec.t1, t + chunk);
          // 남은 조각이 2마디보다 짧으면 앞 그림에 붙인다
          if (sec.t1 - end < 2 * barSec) end = sec.t1;
          slots.push({ t0: t, t1: end, k: k++, phase: sec.phase, onFired: false, offFired: false });
          t = end;
        }
      });
    },

    // 시작 버튼을 누른 순간(사용자 손짓 안)에 영상 재생 권한을 미리 받아 둔다
    prewarm: function () {
      imgs.forEach(function (o) {
        if (!o.isVideo) return;
        try {
          var pr = o.video.play();
          if (pr && pr.then) pr.then(function () { o.video.pause(); }, function () {});
        } catch (e) {}
      });
      imp.zoom = imp.flash = imp.red = imp.ghost = 0;
    },
    pauseAll: function () {
      imgs.forEach(function (o) {
        if (o.isVideo && !o.video.paused) o.video.pause();
      });
    },
    // 성공: power 0.5~2 (등급·콤보)
    kick: function (power) {
      imp.zoom = Math.min(0.14, imp.zoom + 0.045 * power);
      imp.flash = Math.min(1, imp.flash + 0.45 * power);
    },
    missHit: function () {
      imp.red = 1;
      imp.zoom = -0.05;
    },
    // 10콤보마다: 크게 줌 + 잔상
    burst: function () {
      imp.zoom = 0.16;
      imp.flash = 1;
      imp.ghost = 0.5;
    },

    reset: function () {
      slots.forEach(function (s) {
        s.onFired = false;
        s.offFired = false;
      });
    },

    slotAt: function (t) {
      for (var i = 0; i < slots.length; i++) if (t >= slots[i].t0 && t < slots[i].t1) return slots[i];
      return null;
    },

    // 밝기 0~1 과 지직 여부
    level: function (s, t) {
      var a = t - s.t0;
      var b = s.t1 - t;
      if (a < ON_LEN) return { v: stepAt(ON, a), glitch: true };
      if (b < OFF_LEN) return { v: stepAt(OFF, OFF_LEN - b), glitch: true };
      // 켜진 동안: 미세한 웅- 떨림 + 가끔 한 번 툭 꺼졌다 켜짐
      var hum = 0.93 + 0.07 * hash(Math.floor(t * 24));
      var drop = hash(Math.floor(t * 2.5) + s.k * 31) > 0.93 && hash(Math.floor(t * 18)) > 0.5;
      return { v: drop ? 0.25 : hum, glitch: drop };
    },

    // 켜지고 꺼지는 순간에 맞춰 소리
    update: function (t) {
      var dt = Math.max(0, Math.min(0.1, t - lastT));
      lastT = t;
      imp.zoom *= Math.exp(-dt * 9);
      imp.flash *= Math.exp(-dt * 7);
      imp.red *= Math.exp(-dt * 4.5);
      imp.ghost = Math.max(0, imp.ghost - dt);
      var s = S.neon.slotAt(t);
      // 지금 보이는 영상만 재생, 나머지는 멈춰서 폰 부담을 줄인다
      var showing = s && imgs.length ? imgs[s.k % imgs.length] : null;
      imgs.forEach(function (o) {
        if (!o.isVideo || !o.ready) return;
        if (o === showing) {
          if (o.video.paused) {
            var pr = o.video.play();
            if (pr && pr.catch) pr.catch(function () {});
          }
        } else if (!o.video.paused) {
          o.video.pause();
        }
      });
      if (!s || !L.sfx) return;
      if (!s.onFired && t - s.t0 < 0.2) {
        s.onFired = true;
        L.sfx.neon(ON, 0.05);
      }
      if (!s.offFired && s.t1 - t <= OFF_LEN && s.t1 - t > OFF_LEN - 0.2) {
        s.offFired = true;
        L.sfx.neon(OFF, 0.04);
      }
    },

    draw: function (ctx, t, w, h, bounce, x0) {
      x0 = x0 || 0; // 가로 화면에서는 강시 칸이 화면 왼쪽/오른쪽 반
      var s = S.neon.slotAt(t);
      if (!s || !imgs.length) return;
      var o = imgs[s.k % imgs.length];
      if (!o.ready) return;
      var lv = S.neon.level(s, t);
      if (lv.v <= 0.01) return;
      var src = source(o);
      var iw = src.w;
      var ih = src.h;
      var sc, dw, dh, dx, dy;
      if (o.isVideo) {
        // 세로 영상: 화면 높이 가득, 얼굴이 부적판 위로 보이게 위쪽에 붙임
        sc = (h * 0.92) / ih;
        dw = iw * sc;
        dh = ih * sc;
        dx = x0 + (w - dw) / 2;
        dy = h * 0.02;
      } else {
        // 세로 화면 높이의 약 3/4 크기로: 머리와 발이 부적판 위아래로 보이게
        sc = (h / ih) * 0.78;
        dw = iw * sc;
        dh = ih * sc;
        dx = x0 + (w - dw) / 2;
        dy = (h - dh) / 2;
      }

      // 박자 줌(마디 첫 박은 더 크게) + 판정 반응 줌
      var song = S.SONG;
      var beatSec = 60 / song.bpm;
      var pos = (t - song.firstBeatSec) / beatSec;
      var down = Math.floor(pos) % song.beatsPerBar === 0;
      var zoom = 1 + bounce * (down ? 0.055 : 0.028) + imp.zoom;
      var px = x0 + w / 2;
      var py = h * 0.3;
      var rot = s.phase >= 3 ? Math.sin(pos * Math.PI * 0.5) * 0.025 : 0;
      var shx = imp.red > 0.05 ? (hash(Math.floor(t * 40)) - 0.5) * 22 * imp.red : 0;

      ctx.save();
      ctx.translate(px + shx, py);
      ctx.rotate(rot);
      ctx.scale(zoom, zoom);
      ctx.translate(-px, -py);

      // 본 그림
      ctx.globalAlpha = (o.isVideo ? 0.85 : 0.62) * lv.v * (1 - 0.35 * imp.red);
      if (lv.glitch && lv.v > 0.3) {
        // 가로로 찢어지는 지직: 띠마다 옆으로 밀어서 그림
        var bands = 9;
        var seed = Math.floor(t * 30);
        for (var i = 0; i < bands; i++) {
          var sy = (ih / bands) * i;
          var sh = ih / bands;
          var off = (hash(seed + i * 7) - 0.5) * 60 * (hash(seed + i) > 0.6 ? 1 : 0.1);
          ctx.drawImage(src.el, 0, sy, iw, sh, dx + off, dy + sy * sc, dw, sh * sc + 1);
        }
      } else {
        ctx.drawImage(src.el, dx, dy, dw, dh);
      }

      ctx.globalCompositeOperation = "lighter";
      // 10콤보 잔상: 좌우로 갈라진 겹그림
      if (imp.ghost > 0) {
        var gp = imp.ghost / 0.5;
        ctx.globalAlpha = 0.35 * gp * lv.v;
        ctx.drawImage(src.el, dx - 16 * gp, dy, dw, dh);
        ctx.drawImage(src.el, dx + 16 * gp, dy, dw, dh);
      }
      // 성공 번쩍: 같은 그림을 한 번 더 빛으로 더함
      if (imp.flash > 0.02) {
        ctx.globalAlpha = Math.min(0.7, imp.flash * 0.55) * lv.v;
        ctx.drawImage(src.el, dx, dy, dw, dh);
      }
      // 빛 번짐 + 박자마다 부풀기 (영상은 매 프레임 작은 그림으로 줄여 번짐을 만든다)
      if (o.isVideo) o.glow.getContext("2d").drawImage(o.video, 0, 0, o.glow.width, o.glow.height);
      ctx.globalAlpha = lv.v * (0.2 + 0.32 * bounce + 0.3 * imp.flash);
      var gk = 1 + 0.03 * bounce;
      ctx.drawImage(o.glow, dx - (dw * (gk - 1)) / 2, dy - (dh * (gk - 1)) / 2, dw * gk, dh * gk);
      ctx.globalCompositeOperation = "source-over";

      // 실패: 붉게 물듦
      if (imp.red > 0.02) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(110,0,12," + (0.5 * imp.red).toFixed(3) + ")";
        ctx.fillRect(dx, dy, dw, dh);
      }
      ctx.globalAlpha = 1;
      // 그림 가장자리를 어둠 속으로 녹인다
      fadeEdge(ctx, dx, dy, dw, dh);
      ctx.restore();
    }
  };
})();
