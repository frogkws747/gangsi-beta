/**
 * 엔딩 연출 — 곡을 완주하면 결과 화면 전에 이단이 부적을 완성하는 도트 컷신(18초)을 한 번 보여 줌
 * - 그림 도구 ending_draw.js · 장면과 시간표 ending_scenes.js · 효과음 ending_sfx.js (파일 없이 합성)
 * - 종이는 이단 레벨, 부적 글씨와 도장은 이번 판 등급 (D 는 C 글씨에 도장 없음). 예전 등급 부적 화면(stage_talisman.js)은 컷신이 나오면 겹치지 않게 안 나옴
 * - "건너뛰기" 를 눌러야만 바로 결과 화면 (곡 끝에 획 긋던 손가락이 화면에 닿아 끊기던 문제 → 화면 터치로는 안 닫힘)
 * - 곡 안에 이미 기럭 영상 구간이 있는 곡(Gravity Anchor)은 건너뜀. 그림을 못 불러오면 바로 결과 화면
 */
(function () {
  var L = window.GangsiLab, S = L.stage, E = window.GangsiEnding;
  var screen = document.getElementById("result-screen");
  if (!screen || !E) return;

  var box = document.createElement("div");
  box.id = "ending-cut";
  box.style.cssText = "position:fixed;inset:0;z-index:9000;background:#05040a;display:none;opacity:0;transition:opacity .3s;overflow:hidden;touch-action:none";
  E.cv.style.cssText = "position:absolute;left:0;top:0;image-rendering:pixelated";
  var skip = document.createElement("button");
  skip.textContent = "건너뛰기 ▶";
  skip.style.cssText = "position:absolute;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));min-height:44px;padding:8px 14px;border-radius:18px;border:1px solid rgba(255,255,255,.4);background:rgba(0,0,0,.45);color:#fff;font-size:14px";
  box.appendChild(E.cv);
  box.appendChild(skip);
  document.body.appendChild(box);

  var playing = false, done = false, raf = 0, ac = null, z = 0, base = 0, last = 0;
  // 그림은 노래하는 동안 미리 받아 둠
  document.getElementById("btn-start").addEventListener("click", function () { setTimeout(E.load, 4000); });

  function hasOwnEnding() {
    var secs = (S.SONG && S.SONG.sections) || [];
    for (var i = 0; i < secs.length; i++) if (secs[i].clip === "gireok") return true;
    return false;
  }
  function fit() { if (playing) E.fit(box.clientWidth || window.innerWidth, box.clientHeight || window.innerHeight); }

  function close() {
    if (!playing) return;
    playing = false;
    cancelAnimationFrame(raf);
    E.sfx.stop();
    box.style.opacity = "0";
    setTimeout(function () { if (!playing) box.style.display = "none"; }, 320);
  }
  // 소리가 나면 소리 시계에, 아니면 화면 시계에 맞춤 (소리와 그림이 어긋나지 않게)
  function clock() { return ac && ac.state === "running" ? ac.currentTime - z : (performance.now() - base) / 1000; }
  function frame() {
    if (!playing) return;
    var t = clock();
    if (t < last) t = last; // 뒤로 가지 않게
    last = t;
    if (t >= E.T.end) { close(); return; }
    try { E.draw(Math.max(0, t)); } catch (e) { close(); throw e; }
    raf = requestAnimationFrame(frame);
  }
  function begin(rank) {
    if (!playing) return;
    fit();
    E.talReady(rank, (window.GangsiHero && window.GangsiHero.paper()) || 1, E.STROKES);
    ac = L.audio && L.audio.getContext ? L.audio.getContext() : null;
    last = 0; base = performance.now() + 60;
    if (ac) {
      if (ac.state === "suspended" && ac.resume) ac.resume();
      z = ac.currentTime + 0.06;
      if (ac.state === "running") { try { if (!(L.audio.isMuted && L.audio.isMuted())) E.sfx.start(ac, z); } catch (e) {} } else ac = null; // 소리가 막힌 폰: 화면 시계로 끝까지
    }
    raf = requestAnimationFrame(frame);
  }
  function fallback(rank) { if (window.GangsiTalisman) window.GangsiTalisman.play(rank.toUpperCase()); } // 컷신을 못 틀면 예전 등급 부적이라도
  function play(rank) {
    if (playing) return;
    playing = true;
    box.style.display = "block";
    requestAnimationFrame(function () { box.style.opacity = "1"; });
    var gone = false, wait = setTimeout(function () { gone = true; close(); fallback(rank); }, 5000); // 그림이 5초 안에 안 오면 바로 결과로
    E.load().then(function (ok) { if (gone) return; clearTimeout(wait); if (ok) begin(rank); else { close(); fallback(rank); } });
  }

  skip.addEventListener("click", function (e) { e.stopPropagation(); close(); });
  window.addEventListener("resize", fit);

  // 이번 판 등급 기억 → 결과 화면이 처음 열리는 순간(= 완주) 한 번만
  var rank = "c", show = S.showResult;
  if (show) S.showResult = function (r) { rank = String((r && r.rank) || "C").toLowerCase(); return show.apply(this, arguments); };
  new MutationObserver(function () {
    if (screen.classList.contains("hidden")) { done = false; return; }
    if (done) return;
    done = true;
    if (!hasOwnEnding()) play(rank);
  }).observe(screen, { attributes: true, attributeFilter: ["class"] });

  // 테스트 서버에서만: play.html?ending=s (s·a·b·c·d) → 화면을 한 번 누르면 컷신만 바로 봄
  var ask = window.GANGSI_TEST && /[?&]ending=([sabcd])/.exec(location.search);
  if (ask) {
    var b = document.createElement("button");
    b.textContent = "▶ 눌러서 완주 컷신 보기";
    b.style.cssText = "position:fixed;inset:0;z-index:8999;border:0;background:#05040a;color:#ffe58a;font:800 20px sans-serif";
    b.addEventListener("click", function () { if (L.audio && L.audio.unlock) L.audio.unlock(); setTimeout(function () { play(ask[1]); }, 120); });
    document.body.appendChild(b);
    E.load();
  }

  S.ending = { on: function () { return !hasOwnEnding(); }, play: play, close: close, isPlaying: function () { return playing; } };
})();
