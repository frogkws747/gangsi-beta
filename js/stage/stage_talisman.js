/**
 * 결과 전 부적 연출 — 등급(C·B·A·S)마다 다른 부적이, 등급에 맞는 한지 테두리 안에 붓으로 실시간 그려진다
 * - 부를 때: window.GangsiTalisman.play("A")  (D 이하면 아무것도 안 함). 결과 화면 위를 덮었다가 끝나면 사라진다
 * - 그림: assets/ui/tal_c|b|a|s.webp (붉은 부적 글자, 투명 배경)
 *         assets/ui/tal_?_t.png (점마다 '몇 번째로 그려지는지' 0~254 — 위에서 아래로, 획마다 시작점에서 모양을 따라)
 * - 한지: C·B 고문서 한지 · A 태극 금황 · S 금박 용 (assets/ui/paper_1~3.webp)
 * - 화면을 누르면: 그리는 중이면 바로 완성, 완성됐으면 닫기
 * - 소리는 파일 없이 합성: 붓이 종이를 긁는 '스스슥' + 다 그리면 도장 '쿵'
 */
(function () {
  var INFO = {
    C: { paper: 1, dur: 1.8, name: "정화 부적", box: [0.13, 0.12, 0.87, 0.88] },
    B: { paper: 1, dur: 2.2, name: "구사 부적", box: [0.13, 0.12, 0.87, 0.88] },
    A: { paper: 2, dur: 2.6, name: "진사 부적", box: [0.17, 0.14, 0.83, 0.86] },
    S: { paper: 3, dur: 3.0, name: "태상 정화 부적", box: [0.21, 0.23, 0.79, 0.83] }
  };
  var CSS =
    "#tal-ov{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;" +
    "background:radial-gradient(circle at 50% 45%,rgba(40,18,10,.88),rgba(4,3,6,.95));opacity:0;transition:opacity .35s;touch-action:none;cursor:pointer}" +
    "#tal-ov.on{opacity:1}#tal-ov.out{opacity:0}" +
    "#tal-ov .tal-card{position:relative;height:min(78vh,150vw);aspect-ratio:540/960;background:center/100% 100% no-repeat;" +
    "box-shadow:0 10px 40px rgba(0,0,0,.7);transform:scale(.92);transition:transform .45s cubic-bezier(.2,.8,.2,1)}" +
    "#tal-ov.on .tal-card{transform:none}" +
    "#tal-ov canvas{position:absolute}" +
    "#tal-ov .tal-seal{position:absolute;width:20%;aspect-ratio:1;display:grid;place-items:center;border:3px solid #b3141a;border-radius:8px;" +
    "color:#b3141a;font:900 min(9vh,16vw)/1 serif;background:rgba(255,240,220,.35);transform:rotate(-12deg) scale(2.4);opacity:0;" +
    "transition:transform .22s cubic-bezier(.3,1.6,.5,1),opacity .15s;mix-blend-mode:multiply}" +
    "#tal-ov .tal-seal.on{transform:rotate(-12deg) scale(1);opacity:.92}" +
    "#tal-ov .tal-cap{color:#f3dfb0;font:800 15px sans-serif;letter-spacing:1px;text-shadow:0 2px 4px #000;opacity:0;transition:opacity .3s}" +
    "#tal-ov .tal-cap.on{opacity:1}";

  var ac = null;
  function ctx() {
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) { ac = null; }
    return ac;
  }
  // 붓이 한지를 긁는 소리: 걸러낸 잡음을 그리는 동안 출렁이게
  function brush(dur) {
    var c = ctx();
    if (!c) return null;
    var n = Math.floor(c.sampleRate * (dur + 0.3)), buf = c.createBuffer(1, n, c.sampleRate), ch = buf.getChannelData(0);
    for (var i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    src.buffer = buf;
    bp.type = "bandpass";
    bp.frequency.value = 2400;
    bp.Q.value = 0.9;
    g.gain.setValueAtTime(0.0001, t);
    for (var k = 0; k < dur; k += 0.11) g.gain.linearRampToValueAtTime(0.05 + Math.random() * 0.09, t + k + 0.05);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.1);
    src.connect(bp); bp.connect(g); g.connect(c.destination);
    src.start(t);
    src.stop(t + dur + 0.25);
    return src;
  }
  function thump() {
    var c = ctx();
    if (!c) return;
    var t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(c.destination);
    o.start(t);
    o.stop(t + 0.32);
  }
  function load(src) {
    return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = src; });
  }
  function pixels(im) {
    var cv = document.createElement("canvas");
    cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    var x = cv.getContext("2d");
    x.drawImage(im, 0, 0);
    return x.getImageData(0, 0, cv.width, cv.height);
  }

  function play(rank) {
    var info = INFO[rank];
    if (!info || document.getElementById("tal-ov")) return;
    if (!document.getElementById("tal-css")) {
      var st = document.createElement("style"); st.id = "tal-css"; st.textContent = CSS; document.head.appendChild(st);
    }
    var low = rank.toLowerCase(), base = "./assets/ui/";
    var ov = document.createElement("div");
    ov.id = "tal-ov";
    ov.innerHTML = '<div class="tal-card" style="background-image:url(' + base + "paper_" + info.paper + '.webp)">' +
      '<canvas></canvas><div class="tal-seal" style="right:' + ((1 - info.box[2]) * 100 + 3) + "%;bottom:" + ((1 - info.box[3]) * 100 + 2) + '%">' + rank + "</div></div>" +
      '<div class="tal-cap">' + rank + " 등급 · " + info.name + "</div>";
    if (rank === "C") ov.querySelector(".tal-card").style.filter = "sepia(.25) brightness(.93)"; // C 는 조금 더 바랜 한지
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add("on"); });

    var card = ov.querySelector(".tal-card"), cv = ov.querySelector("canvas"), g = cv.getContext("2d");
    var state = "load", start = 0, raf = 0, snd = null, img = null, tm = null, out = null, done = false;
    function close() {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      try { if (snd) snd.stop(); } catch (e) {}
      ov.classList.add("out");
      setTimeout(function () { ov.remove(); }, 380);
    }
    function finish() {
      if (state === "end") return;
      state = "end";
      draw(2);
      try { if (snd) snd.stop(); } catch (e) {}
      thump();
      ov.querySelector(".tal-seal").classList.add("on");
      ov.querySelector(".tal-cap").classList.add("on");
      setTimeout(close, 1500);
    }
    ov.addEventListener("pointerdown", function () { if (state === "draw") finish(); else if (state === "end") close(); });

    // T: 0~1 (그려진 정도). 1/40 만큼 부드럽게 먹이 번지며 나타남 + 붓 끝 위치
    function draw(T) {
      var a = img.data, t = tm.data, o = out.data, n = a.length, sx = 0, sy = 0, sc = 0, w = img.width, lim = T * 254;
      for (var i = 0, p = 0; i < n; i += 4, p++) {
        var tv = t[i];
        if (tv > lim) { o[i + 3] = 0; continue; }
        var f = (lim - tv) / 6;
        o[i] = a[i]; o[i + 1] = a[i + 1]; o[i + 2] = a[i + 2];
        o[i + 3] = f >= 1 ? a[i + 3] : a[i + 3] * f;
        if (f < 1 && a[i + 3] > 90) { sx += p % w; sy += (p / w) | 0; sc++; }
      }
      g.putImageData(out, 0, 0);
      if (sc && T < 1) { // 붓 끝: 막 그려지는 곳에 먹물이 반짝
        var bx = sx / sc, by = sy / sc, r = 16, gr = g.createRadialGradient(bx, by, 0, bx, by, r);
        gr.addColorStop(0, "rgba(255,90,60,.85)"); gr.addColorStop(1, "rgba(255,90,60,0)");
        g.fillStyle = gr; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill();
      }
    }
    function frame(now) {
      if (done || state !== "draw") return;
      var T = Math.min(1, (now - start) / 1000 / info.dur);
      draw(T);
      if (T >= 1) finish(); else raf = requestAnimationFrame(frame);
    }
    Promise.all([load(base + "tal_" + low + ".webp?v=1"), load(base + "tal_" + low + "_t.png?v=1")]).then(function (r) {
      if (done) return;
      img = pixels(r[0]); tm = pixels(r[1]); out = g.createImageData(img.width, img.height);
      cv.width = img.width; cv.height = img.height;
      // 한지 테두리 안 칸에 맞춰 놓기
      var b = info.box, W = card.clientWidth, H = card.clientHeight, bw = (b[2] - b[0]) * W, bh = (b[3] - b[1]) * H;
      var s = Math.min(bw * 0.92 / img.width, bh * 0.92 / img.height), dw = img.width * s, dh = img.height * s;
      cv.style.cssText = "width:" + dw + "px;height:" + dh + "px;left:" + (b[0] * W + (bw - dw) / 2) + "px;top:" + (b[1] * H + (bh - dh) / 2) + "px";
      state = "draw";
      snd = brush(info.dur);
      setTimeout(function () { start = performance.now(); raf = requestAnimationFrame(frame); }, 350);
    }).catch(close);
  }
  // 정확도 → 등급 (리듬게임 결과와 같은 기준)
  function rankOf(acc) { return acc >= 92 ? "S" : acc >= 80 ? "A" : acc >= 65 ? "B" : acc >= 45 ? "C" : "D"; }
  window.GangsiTalisman = { play: play, rankOf: rankOf };
})();
