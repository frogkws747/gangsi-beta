/**
 * 메인 배경음악 (main_bgm) — 메인 화면(표지 · 처음 화면 메뉴)에서만 흐르는 곡 (assets/bgm/main.mp3, 끝나면 처음부터)
 * - 마을에 들어가면 스르르 꺼진다 (마을 음악은 따로)
 * - 폰 브라우저는 화면을 한 번 만지기 전에는 소리를 못 내게 막음 → 표지에서 첫 터치 = 음악 켜짐, 다음 터치 = 시작
 *   브라우저가 처음부터 소리를 허락하면 바로 흐르고, 터치 한 번에 시작
 * - 곡 고르기 미리듣기 · 예전 부적 모드 중에는 비켜 주고, 「소리 꺼짐」이거나 다른 앱으로 가면 멈춤
 * 소리 크기는 아이폰에서도 되게 Web Audio 로 조절 (cut_fx.js 와 같은 방식)
 * 설정의 「배경음 크기」(0~100, 처음 값 70 = 원래 크기)는 여기서 맡음: M.engine.bgmLevel.get() · set(n) · gain() — 마을의 발소리 · 동네 소리(village_sound.js)도 같이 씀
 */
(function () {
  var M = window.Moshan, VOL = 0.75, OUT = 1.4; // 크기 · 꺼질 때 걸리는 초
  if (!M || !M.engine || !M.engine.audio) return;
  var LKEY = "gangsi.bgm", level = 70;
  try { var sv = parseInt(localStorage.getItem(LKEY), 10); if (sv >= 0 && sv <= 100) level = sv; } catch (e) {}
  M.engine.bgmLevel = {
    get: function () { return level; },
    set: function (n) { level = Math.max(0, Math.min(100, Math.round(+n || 0))); try { localStorage.setItem(LKEY, String(level)); } catch (e) {} },
    gain: function () { return Math.min(1.33, level <= 70 ? Math.pow(level / 70, 1.6) : 1 + (level - 70) / 30 * 0.33); } // 70 보다 크면 최대 1.33배
  };
  var A = M.engine.audio, cover = document.getElementById("cover-screen"), label = cover && cover.querySelector(".cover-touch");
  var au = null, gain = null, ctx = null, target = -1, quietAt = 0, timer = 0;

  function onCover() { return !!cover && !cover.classList.contains("hidden") && !cover.classList.contains("leaving"); }
  function open() {
    A.unlock();
    ctx = A.getContext();
    if (!ctx) return false;
    au = new Audio("./assets/bgm/main.mp3?v=1");
    au.loop = true; au.preload = "auto";
    gain = ctx.createGain(); gain.gain.value = 0;
    ctx.createMediaElementSource(au).connect(gain); gain.connect(ctx.destination);
    return true;
  }
  function want() {
    if (A.isMuted() || (M.state && M.state.muted)) return 0;
    if (window.GangsiOpening && window.GangsiOpening.isPlaying()) return 0; // 시작 이야기가 나오는 동안
    if (!onCover() && M.state && M.state.phase !== "title") return 0; // 마을 · 예전 부적 모드
    var sel = document.querySelector(".song-select");
    return sel && !sel.classList.contains("hidden") ? 0 : VOL * M.engine.bgmLevel.gain();
  }
  function run() { var p = au.play(); if (p && p.catch) p.catch(function () {}); }
  function tick() {
    if (document.hidden) return;
    var v = want(), now = Date.now();
    if (!au) { if (!v) return; try { if (!open()) return; } catch (e) { au = null; return; } }
    if (v !== target) {
      var n = ctx.currentTime, g = gain.gain;
      g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(v, n + (v ? 0.8 : OUT));
      target = v; quietAt = now;
    }
    if (v && ctx.state !== "running") ctx.resume().catch(function () {}); // 폰이 소리 엔진을 재웠으면 깨움
    if (v && au.paused) run();
    else if (!v && !au.paused && now - quietAt > OUT * 1000 + 100) au.pause(); // 스르르 줄인 다음 멈춤
  }
  function start() { if (!timer) timer = window.setInterval(tick, 250); tick(); }

  if (onCover()) {
    // 브라우저가 터치 없이 소리를 허락하는지 잠깐 보고, 안 되면 첫 터치를 '음악 켜기'로 쓴다
    A.unlock();
    var c0 = A.getContext(), armed = !!c0;
    var gate = function (e) {
      if (!armed || !onCover() || !cover.contains(e.target)) return;
      if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
      armed = false;
      if (label) label.textContent = "TOUCH TO START";
      if (c0.state === "running" && timer) return; // 이미 흐르는 중 → 바로 시작
      e.stopImmediatePropagation();
      start();
    };
    if (armed && label) label.textContent = "♪ 화면을 터치하세요";
    window.addEventListener("pointerup", gate, true);
    window.addEventListener("keydown", gate, true);
    var free = function () { if (armed && c0.state === "running") { armed = false; if (label) label.textContent = "TOUCH TO START"; start(); } };
    window.setTimeout(free, 60); window.setTimeout(free, 500);
  } else {
    // 표지를 건너뛴 경우(마을로 바로 돌아옴): 나중에 처음 화면을 열면 흐르도록 준비만
    window.addEventListener("pointerup", start, { capture: true, once: true });
  }

  window.addEventListener("pagehide", function () { if (au) au.pause(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { if (au) au.pause(); } else if (timer) tick(); });

  M.engine.mainBgm = { state: function () { return { playing: !!au && !au.paused, at: au ? au.currentTime : -1, vol: gain ? gain.gain.value : 0 }; } };
})();
