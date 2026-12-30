/**
 * 부적 대전 — LP판 · 느낌 바꾸기 (battle v3)
 * - 메인 음악은 그대로, Web Audio 효과로 "느낌"만 실시간으로 바꾼다 (파일 없음)
 *   강렬하게 = 찌그러뜨림 + 저음·고음 강조 + 압축 / 차갑게 = 저음 깎고 반짝이는 메아리
 *   애절하게 = 중음 강조 + 울림 / 느긋하게 = 고음 깎고 큰 울림 + 살짝 작게
 * - 템포는 그대로라 채보가 깨지지 않는다. 바꾸면 "다음 박"에 소리와 속성이 같이 바뀐다
 * - LP판 줄: 옆으로 밀어서(스크롤) 가운데 온 판, 또는 톡 누른 판으로 바뀜. PC 는 1~4 키
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var B = S.battle;
  var FEELS = B.FEELS;

  // ---------- 소리 ----------
  var chain = null;

  function impulse(c, sec, decay) {
    var n = Math.floor(c.sampleRate * sec);
    var buf = c.createBuffer(2, n, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
    }
    return buf;
  }
  function biquad(c, type, f, gain, q) {
    var b = c.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    if (gain !== undefined) b.gain.value = gain;
    if (q !== undefined) b.Q.value = q;
    return b;
  }
  function link(nodes) {
    for (var i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
    return nodes[nodes.length - 1];
  }
  // 마른 소리 + 젖은 소리(울림/메아리) 섞기
  function wetDry(c, input, wetNode, wet, dry, out) {
    var g1 = c.createGain(), g2 = c.createGain();
    g1.gain.value = dry;
    g2.gain.value = wet;
    input.connect(g1).connect(out);
    input.connect(wetNode);
    wetNode.connect(g2).connect(out);
  }

  function build(c) {
    var inp = c.createGain();
    var out = c.createGain();
    out.connect(c.destination);
    var branches = {};
    FEELS.forEach(function (id) {
      var g = c.createGain();
      g.gain.value = 0;
      g.connect(out);
      branches[id] = g;
    });
    // 🔥 강렬하게 — 병렬 새츄레이션: 깨끗한 원음 + 중고역만 살짝 찌그러뜨린 소리를 섞음
    //   (예전: 곡 전체를 세게 찌그러뜨려서 저음까지 뭉개짐 → 저음은 깨끗하게, 거친 맛은 250Hz 위만)
    var ws = c.createWaveShaper();
    var curve = new Float32Array(2048);
    for (var i = 0; i < 2048; i++) { var x = i / 1024 - 1; curve[i] = Math.tanh(x * 1.8) / Math.tanh(1.8); }
    ws.curve = curve;
    ws.oversample = "4x";
    var fireSum = c.createGain();
    var dryF = c.createGain(), wetF = c.createGain();
    dryF.gain.value = 0.85;
    wetF.gain.value = 0.4;
    link([inp, biquad(c, "lowshelf", 90, 4), dryF, fireSum]); // 원음 + 단단한 저음
    link([inp, biquad(c, "highpass", 250, undefined, 0.7), ws, biquad(c, "lowpass", 7000, undefined, 0.7), wetF, fireSum]); // 거친 맛
    var comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    comp.attack.value = 0.02; // 북·킥의 '탁' 하는 앞머리는 살림
    comp.release.value = 0.2;
    var mk = c.createGain();
    mk.gain.value = 0.86;
    link([fireSum, biquad(c, "peaking", 2500, 3, 0.8), comp, mk, branches.fire]); // 2.5kHz = 또렷함
    // ❄️ 차갑게
    var hp = link([inp, biquad(c, "highpass", 260, undefined, 0.7), biquad(c, "highshelf", 5000, 6)]);
    var dl = c.createDelay(1);
    dl.delayTime.value = 0.11;
    var fb = c.createGain();
    fb.gain.value = 0.38;
    dl.connect(fb).connect(dl);
    wetDry(c, hp, dl, 0.4, 0.9, branches.ice);
    // ♨️ 애절하게
    var warm = link([inp, biquad(c, "peaking", 900, 4, 1), biquad(c, "lowshelf", 200, 2)]);
    var rv1 = c.createConvolver();
    rv1.buffer = impulse(c, 1.8, 2.5);
    wetDry(c, warm, rv1, 0.35, 0.85, branches.burn);
    // 💤 느긋하게
    var soft = link([inp, biquad(c, "lowpass", 1100, undefined, 0.7)]);
    var rv2 = c.createConvolver();
    rv2.buffer = impulse(c, 3, 2);
    wetDry(c, soft, rv2, 0.55, 0.65, branches.sleep);
    return { ctx: c, inp: inp, branches: branches, cur: null };
  }

  // stage_main.js 가 곡 볼륨 노드를 여기에 연결한다
  S.musicOut = function (c) {
    if (!chain || chain.ctx !== c) chain = build(c);
    setSound(B.me ? B.me.feel : "fire", c.currentTime);
    return chain.inp;
  };

  function setSound(el, at) {
    if (!chain) return;
    FEELS.forEach(function (id) {
      var g = chain.branches[id].gain;
      g.cancelScheduledValues(at);
      g.setTargetAtTime(id === el ? 1 : 0, at, 0.06);
    });
    chain.cur = el;
  }

  // ---------- 다음 박에 바꾸기 ----------
  var nextShown = null;
  var pending = null; // { el, at(곡 시간) }

  function nextBeat(t) {
    var song = S.SONG;
    var beat = 60 / song.bpm;
    var n = Math.ceil((t - song.firstBeatSec) / beat + 0.05);
    return song.firstBeatSec + n * beat;
  }

  function queue(el) {
    if (!B.me || !S.debug || S.debug.getMode() !== "playing") return;
    if (el === B.me.feel && !pending) return;
    var t = S.debug.songTime();
    var at = nextBeat(t);
    pending = { el: el, at: at };
    var c = L.audio.getContext();
    if (c) setSound(el, c.currentTime + (at - t));
    paint();
  }

  // 매 프레임 battle_main 이 부름: 박이 오면 속성도 바뀜
  S.feel = {
    update: function (t) {
      if (pending && t >= pending.at) {
        B.setFeel(B.me, pending.el);
        pending = null;
        paint();
      }
      // 속성 반응: 지금 바꾸면 터지는 다음 느낌판을 빛나게 (battle_power.js)
      var P = B.pw, m = P && P.mark, nx = m && t < m.until && t - P.reactAt > 6 ? B.NEXT_FEEL[m.el] : null;
      if (nx === B.me.feel || pending) nx = null;
      if (nx !== nextShown) { nextShown = nx; FEELS.forEach(function (id) { discs[id].classList.toggle("next", id === nx); }); }
    },
    reset: function (el) {
      pending = null;
      if (chain) setSound(el, chain.ctx.currentTime);
      paint();
      centerOn(el, false);
    },
    queue: queue
  };

  // ---------- LP판 줄 ----------
  var strip = document.getElementById("lp-strip");
  var discs = {};
  FEELS.forEach(function (id) {
    var e = B.ELEMENTS[id];
    var d = document.createElement("button");
    d.className = "lp-disc";
    d.dataset.el = id;
    d.style.setProperty("--c", e.color);
    d.innerHTML = '<span class="lp-label">' + e.icon + "</span><small>" + e.feel + "</small>";
    d.addEventListener("click", function () { centerOn(id, true); queue(id); });
    strip.appendChild(d);
    discs[id] = d;
  });

  function paint() {
    FEELS.forEach(function (id) {
      discs[id].classList.toggle("on", !!B.me && B.me.feel === id && !pending);
      discs[id].classList.toggle("queued", !!pending && pending.el === id);
      discs[id].classList.toggle("spin", !!B.me && (pending ? pending.el === id : B.me.feel === id));
    });
  }

  function centerOn(id, smooth) {
    var d = discs[id];
    if (!d) return;
    var left = d.offsetLeft - (strip.clientWidth - d.offsetWidth) / 2;
    lockScroll = true;
    strip.scrollTo({ left: left, behavior: smooth ? "smooth" : "auto" });
    setTimeout(function () { lockScroll = false; }, smooth ? 450 : 50);
  }

  // 밀어서 멈춘 자리에서 가운데 판으로 바꾸기
  // 손가락(또는 휠)으로 민 스크롤만 받는다 — 줄이 나타날 때 저절로 생기는 스크롤은 무시
  var lockScroll = false, scrollTimer = 0, touched = false;
  ["pointerdown", "touchstart", "wheel"].forEach(function (ev) {
    strip.addEventListener(ev, function () { touched = true; }, { passive: true });
  });
  strip.addEventListener("scroll", function () {
    if (lockScroll || !touched) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () {
      var mid = strip.scrollLeft + strip.clientWidth / 2, best = null, bd = 1e9;
      FEELS.forEach(function (id) {
        var d = discs[id];
        var c = d.offsetLeft + d.offsetWidth / 2;
        if (Math.abs(c - mid) < bd) { bd = Math.abs(c - mid); best = id; }
      });
      touched = false;
      if (best) queue(best);
    }, 140);
  });

  window.addEventListener("keydown", function (e) {
    var m = /^Digit([1-4])$/.exec(e.code), k = m ? m[1] - 1 : -1; // 글자판 위쪽 숫자만 (숫자패드 1~4 는 원반을 치는 글쇠)
    if (k >= 0) { centerOn(FEELS[k], true); queue(FEELS[k]); }
  });

  // 전장 아래쪽에 붙이기
  S.feel.place = function (r) {
    var ui = window.GangsiFit ? window.GangsiFit.k : 1; // 태블릿 · PC 에선 판도 같이 크게
    r = { x: r.x / ui, y: r.y / ui, w: r.w / ui, h: r.h / ui };
    var w = Math.min(r.w * 0.8, 300);
    if (strip._w !== w) {
      strip._w = w;
      strip.style.width = w + "px";
      var fit = w >= 258; // 네 판이 다 들어가면 밀지 않고 한눈에
      strip.classList.toggle("fit", fit);
      var pad = (fit ? 8 : Math.max(0, w / 2 - 26)) + "px"; // 좁으면 첫·끝 판도 가운데에 올 수 있게
      strip.style.paddingLeft = pad;
      strip.style.paddingRight = pad;
    }
    strip.style.transform = "translate(" + Math.round(r.x + (r.w - w) / 2) + "px," + Math.round(r.y + r.h - 64) + "px)";
  };

  new MutationObserver(function () {
    var hide = document.getElementById("hud").classList.contains("hidden");
    strip.classList.toggle("hidden", hide);
    if (!hide && B.me) setTimeout(function () { centerOn(B.me.feel, false); }, 30); // 나타나면 지금 느낌 판을 가운데로
  }).observe(document.getElementById("hud"), { attributes: true, attributeFilter: ["class"] });
})();
