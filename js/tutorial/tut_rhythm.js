/**
 * 리듬 연습 (tutorial.html) — 처음 하는 사람이 태극 원반을 직접 눌러 보며 배우는 연습판
 * 1) 천천히: 고리가 원반 테두리에 닿을 때 누르기 (4번 성공)
 * 2) 박자마다: 쿵 · 짝 소리에 맞춰 (8번 성공)
 * 3) 보너스: 빨강 · 금색 원반은 꾹 누르고 있으면 그림 (그림 4칸)
 * 끝나면 localStorage "gangsi.tut.rhythm" = 1 · 돌아갈 곳은 주소의 ?back= (없으면 마을)
 * 박자는 Web Audio 시계로 맞추고, 똑딱 소리도 코드로 합성 (파일 없음).
 */
(function () {
  var L = window.GangsiLab, A = L.audio;
  var cv = document.getElementById("tu-canvas"), c2d = cv.getContext("2d");
  var $ = function (id) { return document.getElementById(id); };
  var back = (function () { var m = /[?&]back=([^&]+)/.exec(location.search); var u = m ? decodeURIComponent(m[1]) : ""; return /^\.\/[\w.\-]+\.html/.test(u) ? u : "./index.html?village=1"; })();
  $("tu-skip").href = back;

  var STEPS = [
    { title: "1 / 3 · 천천히", bpm: 72, every: 2, goal: 4, kind: "hit",
      text: "원반이 생기면 <b>바깥 고리</b>가 점점 줄어들어. 고리가 <b>원반 테두리에 딱 닿을 때</b> 원반을 눌러!" },
    { title: "2 / 3 · 박자마다", bpm: 100, every: 1, goal: 8, kind: "hit",
      text: "이번엔 <b>박자마다</b> 하나씩 나와. 똑 · 딱 소리에 맞춰서 차례로 눌러 봐." },
    { title: "3 / 3 · 보너스 원반", bpm: 90, every: 4, goal: 4, kind: "draw", color: true,
      text: "<b style='color:#ff6b5a'>빨강</b> · <b style='color:#ffd04a'>금색</b> 원반은 보너스! 누른 채로 <b>손을 떼지 말고 꾹</b> 누르고 있으면 그림을 그리며 점수가 쌓여." }
  ];
  var cur = -1, st = null, t0 = 0, count = 0, playing = false, finishing = 0, nextTick = 0, spawnN = 0, lastMs = performance.now();

  function ac() { try { return A.getContext(); } catch (e) { return null; } }
  function now() { var a = ac(); return a ? a.currentTime : performance.now() / 1000; }
  function beatTime() { return now() - t0 - ((L.settings && L.settings.offsetMs) || 0) / 1000; }

  var game = window.GangsiDiscGame.create(cv, {
    playing: function () { return playing; },
    beatTime: beatTime,
    bpm: function () { return st ? st.bpm : 90; },
    barBeats: function () { return 4; },
    canSpawn: function (b) { return !finishing && b >= 0; },
    every: function () { return st ? st.every : 2; },
    color: function () { if (!st || !st.color) return null; return (spawnN++ % 2) ? "gold" : "red"; },
    onHit: function (g, err) {
      if (!st) return;
      if (st.kind === "hit") { count++; tip(g === "PERFECT" ? "완벽해!" : Math.abs(err) < 40 ? "좋아!" : err > 0 ? "좋아! 아주 살짝 늦었어" : "좋아! 아주 살짝 빨랐어", "ok"); }
      else tip("그대로 꾹 누르고 있어!", "ok");
      prog();
    },
    onStep: function () { if (st && st.kind === "draw") { count++; prog(); } },
    onMiss: function () {
      if (!st) return;
      tip(st.kind === "draw" ? "원반 위를 누른 채로 손을 떼지 마!" : "고리가 테두리에 닿을 때 눌러 봐!", "miss");
    },
    bonusShape: function (c) { return { shape: c === "red" ? "saturn" : Math.random() < 0.5 ? "star" : "moon", who: "미미" }; }, // 연습판은 미미의 구슬 · 미미의 그림만 (pet_bonus.js 의 미미와 같음)
    kick: function () {}, burst: function () {}, missFx: function () {}
  });

  function tip(t, k) { var el = $("tu-tip"); el.textContent = t; el.className = "tu-tip " + (k || ""); }
  function prog() {
    if (!st) return;
    var n = Math.min(count, st.goal), dots = "";
    for (var i = 0; i < st.goal; i++) dots += i < n ? "●" : "○";
    $("tu-prog").textContent = (st.kind === "draw" ? "그림 " : "성공 ") + dots + "  " + n + " / " + st.goal;
    if (count >= st.goal && !finishing) finishing = performance.now();
  }
  function buttons(list) {
    var box = $("tu-btns"); box.innerHTML = "";
    list.forEach(function (b) {
      var el = document.createElement(b.href ? "a" : "button");
      el.className = "tu-btn" + (b.sub ? " sub" : "");
      el.textContent = b.label;
      if (b.href) el.href = b.href; else { el.type = "button"; el.onclick = b.fn; }
      box.appendChild(el);
    });
    box.classList.toggle("hidden", !list.length);
  }
  function say(title, html) { $("tu-step").textContent = title; $("tu-text").innerHTML = html; }

  function intro() {
    say("리듬 연습", "영혼의 가락을 읽으려면 박자를 타야 해. 원반 누르는 법, 같이 연습해 보자! <small>(1분이면 돼)</small>");
    $("tu-prog").textContent = ""; tip("");
    buttons([{ label: "▶ 연습 시작", fn: function () { A.unlock && A.unlock(); start(0); } }]);
  }
  function start(i) {
    cur = i; st = STEPS[i]; count = 0; finishing = 0; spawnN = 0;
    say(st.title, st.text); tip(""); prog(); buttons([]);
    game.reset();
    var bl = 60 / st.bpm;
    t0 = now() + bl * 3; // 3박 쉬고 시작 (똑딱 소리로 박자 먼저 들려줌)
    nextTick = -3;
    playing = true;
  }
  function stepDone() {
    playing = false;
    if (cur < STEPS.length - 1) {
      say(STEPS[cur].title + " 완료!", cur === 0 ? "잘했어! 이제 조금 더 빠르게 가 보자." : "좋아, 박자를 잘 타네! 마지막은 보너스 원반이야.");
      tip("");
      buttons([{ label: "다음 ▶", fn: function () { start(cur + 1); } }, { label: "↺ 이번 단계 다시", sub: true, fn: function () { start(cur); } }]);
    } else {
      try { localStorage.setItem("gangsi.tut.rhythm", "1"); } catch (e) {}
      say("연습 끝!", "이제 영혼의 가락을 읽을 수 있어. 곡에서도 똑같이 <b>고리가 테두리에 닿을 때</b> 누르면 돼. 마을에선 가고 싶은 곳을 눌러 걷고, <b>!</b> 표시가 뜬 영혼에게 말을 걸어 봐.");
      tip(""); $("tu-prog").textContent = "";
      buttons([{ label: back.indexOf("index.html") >= 0 ? "마을로" : "▶ 곡으로 돌아가기", href: back }, { label: "↺ 처음부터 다시", sub: true, fn: function () { start(0); } }]);
    }
  }

  // 똑딱 (코드 합성): 마디 첫 박은 높고 크게
  function tick(when, strong) {
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = "triangle"; o.frequency.value = strong ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(strong ? 0.35 : 0.2, when + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);
    o.connect(g); g.connect(a.destination); o.start(when); o.stop(when + 0.09);
  }

  function boardRect() {
    var W = innerWidth, H = innerHeight, FIT = window.GangsiFit, coach = FIT ? FIT.rect($("tu-coach")) : $("tu-coach").getBoundingClientRect(), btn = $("tu-btns");
    var land = W > H * 1.1, x, y, w, h;
    if (land) { x = coach.right + 8; y = 8; w = W - x - 8; h = H - 16; }
    else { x = 0; y = coach.bottom + 4; w = W; h = H - y - (btn.classList.contains("hidden") ? 8 : btn.offsetHeight * (FIT ? FIT.k : 1) + 16); }
    var bw = Math.min(w, h * 0.9), bh = Math.min(h, bw / 0.75);
    return { x: x + (w - bw) / 2, y: y + (h - bh) / 2, w: bw, h: bh };
  }
  function resize() {
    var k = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k);
    cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px";
  }
  addEventListener("resize", resize); resize();

  cv.addEventListener("pointerdown", function (e) { if (playing) { e.preventDefault(); game.down(e); } });

  function frame() {
    var ms = performance.now(), dt = Math.min(0.05, (ms - lastMs) / 1000); lastMs = ms;
    if (playing && st) {
      var a = ac(), bl = 60 / st.bpm;
      if (a) while (t0 + nextTick * bl < a.currentTime + 0.15) { if (!finishing) tick(Math.max(a.currentTime, t0 + nextTick * bl), ((nextTick % 4) + 4) % 4 === 0); nextTick++; }
      // 목표를 채웠으면: 판에 남은 원반이 다 끝나고 1초 뒤 다음으로
      if (finishing && ms - finishing > 1000 && !game.recs().some(function (r) { return r.st === "in" || r.st === "idle" || r.st === "draw"; })) stepDone();
    }
    var k = cv.width / innerWidth;
    c2d.setTransform(1, 0, 0, 1, 0, 0);
    c2d.clearRect(0, 0, cv.width, cv.height); // 뒤 그림은 css/practice_neon.css
    c2d.setTransform(k, 0, 0, k, 0, 0);
    game.setBoard(boardRect());
    if (window.GangsiKeys) window.GangsiKeys.wait = !!(st && beatTime() < 0); // 3 · 2 · 1 을 세는 동안엔 자리 숫자를 숨김 (겹쳐 보이지 않게)
    game.update(dt);
    game.draw(c2d, dt);
    if (playing && st && beatTime() < 0) { // 시작 전 3 · 2 · 1
      var b = boardRect(), n = Math.ceil(-beatTime() / (60 / st.bpm));
      c2d.fillStyle = "rgba(255,233,168,0.95)"; c2d.font = "900 " + Math.round(b.w * 0.22) + "px sans-serif"; c2d.textAlign = "center"; c2d.textBaseline = "middle";
      c2d.fillText(String(n), b.x + b.w / 2, b.y + b.h / 2);
    }
    requestAnimationFrame(frame);
  }
  window.GangsiTut = { game: game, beatTime: beatTime, bpm: function () { return st ? st.bpm : 90; } }; // 시험(봇)용
  game.whenReady().then(function () { intro(); });
  requestAnimationFrame(frame);
})();
