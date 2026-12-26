/**
 * 컷신 효과 (cut_fx) — 마을 대화 도중 뜨는 그림 위에 분홍 하트와 별가루를 뿌리고, 그 이야기의 노래를 작게 들려준다
 * - M.engine.cutFx.play(곡id, 몇 초부터, 소리 크기 0~1) : 노래 시작(이미 나오는 중이면 소리 크기만 바꿈. 몇 초부터가 있으면 그리로 옮김)
 * - .frame(그림 칸, 그림, dt) : 매 프레임(pet_quest.js 의 render). 하트는 지금 들리는 노래 시각에 맞춰 퍼짐
 * - .stop() : 노래를 스르르 줄이고 끔
 * 소리를 꺼 두었거나 노래를 못 틀면 노래 없이 같은 박자로 효과만 나온다. heart_fx.js 가 필요(부를 때 찾음)
 */
(function () {
  var M = window.Moshan;
  if (!M || !M.engine) return;
  var au = null, ctx = null, gain = null, id = "", hearts = null, clock = 0, vol = 0, cv = null, stopT = 0;
  function muted() { return !!(M.state && M.state.muted); }
  function setVol(v, sec) {
    vol = v;
    if (gain) { var n = ctx.currentTime; gain.gain.cancelScheduledValues(n); gain.gain.setValueAtTime(gain.gain.value, n); gain.gain.linearRampToValueAtTime(muted() ? 0 : v, n + sec); }
    else if (au) au.volume = muted() ? 0 : v;
  }
  function open(songId) {
    var S = window.GangsiLab && window.GangsiLab.stage, song = S && S.SONGS && S.SONGS[songId];
    if (!song || !window.GangsiHearts) return false;
    id = songId; hearts = window.GangsiHearts(songId);
    au = new Audio(); au.preload = "auto"; au.src = song.url;
    // 아이폰은 audio.volume 이 안 먹혀서 Web Audio 로 크기를 조절
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      ctx = ctx || new AC(); gain = ctx.createGain(); gain.gain.value = 0;
      ctx.createMediaElementSource(au).connect(gain); gain.connect(ctx.destination);
    } catch (e) { gain = null; }
    return true;
  }
  function hush() { if (stopT) { clearTimeout(stopT); stopT = 0; } }
  M.engine.cutFx = {
    play: function (songId, at, v) {
      hush();
      if (id !== songId && !open(songId)) return;
      if (ctx && ctx.state === "suspended") ctx.resume().catch(function () {});
      if (at != null) { clock = at; try { au.currentTime = at; } catch (e) {} hearts.clear(); }
      if (au.paused && !muted()) { var p = au.play(); if (p && p.catch) p.catch(function () {}); }
      setVol(v == null ? vol || 0.5 : v, 1.2);
    },
    stop: function () {
      if (!au) return;
      hush();
      setVol(0, 0.9);
      stopT = setTimeout(function () { stopT = 0; au.pause(); if (hearts) hearts.clear(); }, 1000);
    },
    frame: function (box, img, dt) {
      if (!hearts || !box || box.classList.contains("hidden")) return;
      if (!cv) { cv = document.createElement("canvas"); cv.className = "pq-cut-fx"; }
      if (cv.parentNode !== box) box.appendChild(cv);
      var w = img.offsetWidth, h = img.offsetHeight, r = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return;
      if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.width = w + "px"; cv.style.height = h + "px"; }
      cv.style.left = img.offsetLeft + "px"; cv.style.top = img.offsetTop + "px";
      if (!au.paused && au.currentTime > 0 && Math.abs(au.currentTime - clock) > 0.12) clock = au.currentTime; else clock += dt;
      hearts.update(clock, dt);
      var g = cv.getContext("2d");
      g.clearRect(0, 0, cv.width, cv.height);
      hearts.draw(g, 0, 0, cv.width, cv.height);
    },
    state: function () { return { t: clock, audio: au ? au.currentTime : -1, playing: !!au && !au.paused, vol: vol, count: hearts ? hearts.count() : 0 }; }
  };
  // 다른 앱으로 가면 노래도 멈춤
  document.addEventListener("visibilitychange", function () { if (document.hidden && au && !au.paused) au.pause(); else if (!document.hidden && au && au.paused && vol > 0 && !muted()) { var p = au.play(); if (p && p.catch) p.catch(function () {}); } });
})();
