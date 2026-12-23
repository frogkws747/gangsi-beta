/**
 * 엔딩 연출 — 곡을 완주하면 결과 화면 전에 김기럭 도사 부적 영상(20초)을 한 번 틀어 줍니다.
 * - 곡 안에 이미 기럭 영상 구간이 있는 곡(Gravity Anchor)은 건너뜀
 * - 영상은 소리 없이(muted) 재생, 소리는 따로 떼어 둔 mp3 를 Web Audio 로 (폰 자동재생 제한 피하기)
 * - "건너뛰기" 를 눌러야만 바로 결과 화면 (곡 끝에 획 긋던 손가락이 화면에 닿아 영상이 끊기던 문제 → 화면 터치로는 안 닫힘)
 * - 폰에서 영상이 늦게 불러와져도 끊기지 않게: 안전 타이머는 영상이 실제로 움직이는 동안 계속 연장
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var SRC = "./assets/stage/gireok_finale.mp4?v=3";
  var SND = "./assets/stage/gireok_finale.mp3?v=2";
  var screen = document.getElementById("result-screen");
  if (!screen) return;

  var box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;z-index:9000;background:#000;display:none;opacity:0;transition:opacity .35s";
  var v = document.createElement("video");
  v.src = SRC;
  v.muted = true;
  v.setAttribute("muted", "");
  v.setAttribute("playsinline", "");
  v.preload = "auto";
  v.style.cssText = "width:100%;height:100%;object-fit:contain;background:#000";
  var skip = document.createElement("button");
  skip.textContent = "건너뛰기 ▶";
  skip.style.cssText = "position:absolute;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));padding:8px 14px;border-radius:18px;border:1px solid rgba(255,255,255,.4);background:rgba(0,0,0,.45);color:#fff;font-size:14px";
  box.appendChild(v);
  box.appendChild(skip);
  document.body.appendChild(box);

  var buf = null, src = null, playing = false, done = false;
  fetch(SND).then(function (r) { return r.arrayBuffer(); }).then(function (data) {
    var ac = L.audio && L.audio.getContext ? L.audio.getContext() : null;
    if (!ac) return;
    ac.decodeAudioData(data, function (b) { buf = b; }, function () {});
  }).catch(function () {});

  function hasOwnEnding() {
    var secs = (S.SONG && S.SONG.sections) || [];
    for (var i = 0; i < secs.length; i++) if (secs[i].clip === "gireok") return true;
    return false;
  }

  function close() {
    if (!playing) return;
    playing = false;
    try { v.pause(); } catch (e) {}
    try { if (src) src.stop(); } catch (e) {}
    src = null;
    box.style.opacity = "0";
    setTimeout(function () { box.style.display = "none"; }, 360);
  }

  function play() {
    playing = true;
    clearTimeout(play.t);
    play.t = setTimeout(close, 12000); // 영상이 아예 안 나오면 결과 화면으로 (움직이는 동안은 timeupdate 가 연장)
    box.style.display = "block";
    requestAnimationFrame(function () { box.style.opacity = "1"; });
    try {
      v.currentTime = 0;
      var p = v.play();
      if (p && p.catch) p.catch(close);
    } catch (e) { close(); return; }
    var ac = L.audio && L.audio.getContext ? L.audio.getContext() : null;
    if (ac && buf) {
      if (ac.state === "suspended") ac.resume();
      src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(ac.destination);
      src.start(ac.currentTime + 0.05);
    }
  }

  v.addEventListener("ended", close); // 마지막 부적 장면에서 멈춘 채 사라짐
  v.addEventListener("timeupdate", function () {
    if (!playing) return;
    clearTimeout(play.t);
    play.t = setTimeout(close, 6000); // 영상이 6초 넘게 멈춰 버렸을 때만 닫음
    if (v.duration && v.currentTime >= v.duration - 0.08) close();
  });
  skip.addEventListener("click", function (e) { e.stopPropagation(); close(); });

  // 결과 화면이 처음 열리는 순간(= 완주) 한 번만
  new MutationObserver(function () {
    if (screen.classList.contains("hidden")) { done = false; return; }
    if (done) return;
    done = true;
    if (!hasOwnEnding()) play();
  }).observe(screen, { attributes: true, attributeFilter: ["class"] });

  S.ending = { video: v, play: play, close: close, isPlaying: function () { return playing; } };
})();
