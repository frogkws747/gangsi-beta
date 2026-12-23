/**
 * 시험 화면: 태극 테두리 출렁임 + 음표 구슬 미리보기 (frame_test.html · 테스트 서버 전용)
 * 곡을 틀고 박자마다 GangsiRipple.beat() — 마디 첫 박은 더 세게
 */
(function () {
  var L = window.GangsiLab, S = L.stage, A = L.audio;
  var cv = document.getElementById("ft-canvas"), ctx = cv.getContext("2d");
  var W = 0, H = 0, dpr = 1;
  var frameImg = new Image(); frameImg.src = "./assets/ui/board_frame.webp?v=1";
  var rp = window.GangsiRipple.create(frameImg);
  var ORBS = ["water", "vine", "gold", "fire", "thorn"].map(function (n) { var im = new Image(); im.src = "./assets/ui/orb_" + n + ".webp?v=1"; return im; });
  var orbPulse = [0, 0, 0, 0, 0];
  var song = S.SONGS.gravity_anchor, actx = null, src = null, start = 0, lastBeat = -1, power = 1, lastMs = 0, demoT = 0;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
  }
  addEventListener("resize", resize); resize();

  var sel = document.getElementById("ft-song");
  sel.innerHTML = (S.SONG_ORDER || Object.keys(S.SONGS)).map(function (id) { return '<option value="' + id + '">' + S.SONGS[id].title + " · " + Math.round(S.SONGS[id].bpm) + " BPM</option>"; }).join("");
  sel.addEventListener("change", function () { song = S.SONGS[sel.value]; if (src) play(); });
  document.getElementById("ft-power").addEventListener("input", function (e) { power = Number(e.target.value) / 100; document.getElementById("ft-pv").textContent = e.target.value + "%"; });
  document.getElementById("ft-play").addEventListener("click", function () { if (src) stop(); else play(); });

  function stop() { try { src.stop(); } catch (e) {} src = null; document.getElementById("ft-play").textContent = "▶ 음악 틀기"; }
  function play() {
    A.unlock(); actx = A.getContext();
    if (src) stop();
    var s = song;
    document.getElementById("ft-play").textContent = "⏳ 불러오는 중…";
    fetch(s.url).then(function (r) { return r.arrayBuffer(); }).then(function (d) {
      return new Promise(function (ok, no) { var p = actx.decodeAudioData(d, ok, no); if (p && p.then) p.then(ok, no); });
    }).then(function (buf) {
      if (s !== song) return;
      src = actx.createBufferSource(); src.buffer = buf; src.connect(actx.destination);
      start = actx.currentTime + 0.1; src.start(start); lastBeat = -1;
      document.getElementById("ft-play").textContent = "■ 멈추기";
    });
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    var dt = lastMs ? Math.min(0.05, (ms - lastMs) / 1000) : 0.016; lastMs = ms;
    // 박자: 음악이 있으면 곡 박자, 없으면 120 BPM 시범 박자
    var bpm = src ? song.bpm : 120, t = src ? actx.currentTime - start - song.firstBeatSec : (demoT += dt);
    var b = Math.floor(t / (60 / bpm));
    if (b !== lastBeat && b >= 0) {
      lastBeat = b;
      var down = b % (song.beatsPerBar || 4) === 0;
      rp.beat((down ? 1.6 : 1) * power);
      orbPulse[b % 5] = 1;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bg = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * 0.7);
    bg.addColorStop(0, "#3a2a3a"); bg.addColorStop(1, "#120d16");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // 판 크기: 3:4 세로, 화면에 맞춤
    var top = 110, avH = H - top - 20, bw = Math.min(W * 0.94, avH * 0.75), bh = bw / 0.75, bx = (W - bw) / 2, by = top + (avH - bh) / 2;
    ctx.fillStyle = "rgba(240,232,214,0.08)"; ctx.fillRect(bx + bw * 0.08, by + bh * 0.06, bw * 0.84, bh * 0.88);
    // 구슬 5개 (힛트존 미리보기): 박자 차례대로 통통
    var pos = [[0.3, 0.3], [0.7, 0.3], [0.5, 0.5], [0.3, 0.7], [0.7, 0.7]];
    ORBS.forEach(function (im, i) {
      orbPulse[i] *= Math.exp(-dt * 6);
      if (!im.complete || !im.naturalWidth) return;
      var s = bw * 0.24 * (1 + orbPulse[i] * 0.18), bob = Math.sin(ms / 600 + i) * 3;
      ctx.drawImage(im, bx + pos[i][0] * bw - s / 2, by + pos[i][1] * bh - s / 2 + bob, s, s * im.naturalHeight / im.naturalWidth);
    });
    rp.draw(ctx, bx, by, bw, bh, dt);
  }
  requestAnimationFrame(frame);
})();
