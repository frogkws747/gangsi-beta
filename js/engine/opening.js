/**
 * 시작 이야기 (opening) — 「이단은 왜 도사가 됐나」 도트 컷신(48초). 표지를 처음 넘길 때 한 번만 나오고, 그다음부터는 바로 마을
 * - 그림 opening_scenes.js · 소리 opening_sfx.js · 그림표 opening_data.js · 같이 쓰는 도구 js/stage/ending_draw.js, ending_sfx.js
 * - "건너뛰기" 를 누르면 바로 마을 (이때도 본 것으로 침). 그림을 못 불러오면 바로 마을로, 본 것으로 치지 않음
 * - 테스트 서버에서만: index.html?opening=1 → 화면을 한 번 누르면 언제든 다시 봄
 */
(function () {
  var E = window.GangsiEnding, M = window.Moshan, KEY = "gangsi_opening_v1";
  if (!E || !E.draw) return;
  var box = null, playing = false, raf = 0, ac = null, z = 0, base = 0, last = 0;

  function seen() { try { return window.localStorage.getItem(KEY) === "1"; } catch (e) { return true; } }
  function mark() { try { window.localStorage.setItem(KEY, "1"); } catch (e) {} }
  function build() {
    box = document.createElement("div"); box.id = "opening-cut";
    box.style.cssText = "position:fixed;inset:0;z-index:9000;background:#05060c;overflow:hidden;touch-action:none;transition:opacity .3s";
    E.cv.style.cssText = "position:absolute;left:0;top:0;image-rendering:pixelated";
    var b = document.createElement("button"); b.type = "button"; b.textContent = "건너뛰기 ▶";
    b.style.cssText = "position:absolute;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));min-height:44px;padding:8px 14px;border-radius:18px;border:1px solid rgba(255,255,255,.4);background:rgba(0,0,0,.45);color:#fff;font-size:14px";
    b.addEventListener("click", function (e) { e.stopPropagation(); close(); });
    box.appendChild(E.cv); box.appendChild(b); document.body.appendChild(box);
    ["pointerdown", "pointerup", "click", "keydown"].forEach(function (n) { box.addEventListener(n, function (e) { e.stopPropagation(); }); }); // 뒤에 있는 마을이 눌리지 않게
  }
  // 나오는 동안 뒤의 마을은 멈춤 (시간이 흘러 밤이 되거나, 이단이 걷거나, 글쇠가 먹지 않게)
  var R = M && M.engine && M.engine.mapRenderer, held = null;
  function hold(on) { if (!R) return; if (on && !held) { held = R.render; R.render = function () {}; } else if (!on && held) { R.render = held; held = null; } }
  window.addEventListener("keydown", function (e) { if (playing && !(e.target && e.target.closest && e.target.closest("#opening-cut"))) e.stopImmediatePropagation(); }, true);
  function fit() { if (playing) E.fit(box.clientWidth || window.innerWidth, box.clientHeight || window.innerHeight); }
  function close() {
    if (!playing) return;
    playing = false; cancelAnimationFrame(raf); E.sfx.stop(); hold(false);
    var old = box; box = null; old.style.opacity = "0"; window.setTimeout(function () { old.remove(); }, 320);
  }
  function clock() { return ac && ac.state === "running" ? ac.currentTime - z : (performance.now() - base) / 1000; } // 소리가 나면 소리 시계에 맞춤
  function frame() {
    if (!playing) return;
    var t = clock(); if (t < last) t = last; last = t;
    if (t >= E.T.end) { close(); return; }
    try { E.draw(Math.max(0, t)); } catch (e) { close(); throw e; }
    raf = requestAnimationFrame(frame);
  }
  function begin() {
    if (!playing) return;
    fit(); E.talReady("b", 1, E.STROKES); mark();
    var A = M && M.engine && M.engine.audio; ac = A && A.getContext ? A.getContext() : null; last = 0; base = performance.now() + 60;
    if (ac && ac.state === "running") { z = ac.currentTime + 0.06; try { if (!(A.isMuted && A.isMuted()) && !(M.state && M.state.muted)) E.sfx.start(ac, z); } catch (e) {} } else ac = null; // 소리가 막힌 폰: 화면 시계로 끝까지
    raf = requestAnimationFrame(frame);
  }
  function play() {
    if (playing) return;
    playing = true; build(); hold(true); var gone = false, wait = window.setTimeout(function () { gone = true; close(); }, 5000); // 그림이 5초 안에 안 오면 그냥 마을로
    E.load().then(function (ok) { if (gone) return; window.clearTimeout(wait); if (ok) begin(); else close(); });
  }
  window.addEventListener("resize", fit);
  document.addEventListener("visibilitychange", function () { if (document.hidden) close(); }); // 다른 앱으로 가면 끝냄 (소리만 남지 않게)

  window.GangsiOpening = { first: function () { if (!seen()) play(); }, play: play, close: close, isPlaying: function () { return playing; } };
  var cover = document.getElementById("cover-screen");
  if (!seen() && cover && !/[?&](menu|village)=1/.test(window.location.search)) window.setTimeout(E.load, 600); // 표지를 보는 동안 미리 받아 둠

  if (window.GANGSI_TEST && /[?&]opening=1/.test(window.location.search)) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = "▶ 눌러서 시작 이야기 보기";
    b.style.cssText = "position:fixed;inset:0;z-index:8999;border:0;background:#05060c;color:#ffe58a;font:800 20px sans-serif";
    b.addEventListener("click", function (e) { e.stopPropagation(); var A = M && M.engine && M.engine.audio; if (A) A.unlock(); if (cover) cover.classList.add("hidden"); window.setTimeout(function () { play(); b.remove(); }, 150); });
    document.body.appendChild(b); E.load();
  }
})();
