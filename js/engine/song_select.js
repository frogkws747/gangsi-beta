/**
 * 곡 고르기 화면 (song_select) — LP판들이 큰 원(다이얼) 위에 둘러서 있고, 위아래로 밀면 원이 돌아간다
 * - 원 위의 LP판 = 곡 (곡이 적으면 원을 채우도록 되풀이해서 놓음 → 끝없이 돌아감)
 * - 원 오른쪽 끝에 온 판이 고른 곡: 커지고 · 빛나고 · 돌아가고 · 미리듣기
 * - 손가락을 따라 원이 돌고, 놓으면 튕긴 힘만큼 더 돌다가 가장 가까운 판에 딱 멈춤 (칸 넘을 때 틱 소리)
 * - 정보판(세로 화면은 아래, 가로 화면은 오른쪽): 제목 · 주인 · BPM · 길이 · 난이도 ★ · 최고 기록 · ▶ 플레이
 * - 고른 판을 한 번 더 누르거나 ▶ 플레이 → play.html?song=id · 다른 판을 누르면 그 판으로 돌아감
 * - PC: 방향키 ↑↓ / 마우스 휠 · Enter = 플레이 · Esc = 닫기
 * 부르기: window.Moshan.engine.openSongSelect(곡id) — menu_bridge.js 가 ▶ 플레이 · 음악 저장고에 연결
 */
(function () {
  var L = window.GangsiLab;
  var S = L && L.stage;
  var M = window.Moshan || (window.Moshan = {});
  M.engine = M.engine || {};
  if (!S || !S.SONGS) return;

  var MIN_SLOTS = 9;          // 원 위에 놓을 판 수(곡이 적으면 되풀이)
  var root, wheel, ring, info, bgA, bgB, songs = [], slots = [], K = 0;
  var pos = 0, vel = 0, target = 0, raf = 0, cur = -1, lastTick = 0;
  var drag = null, geo = null, audio = null, fadeTimer = 0, settleTimer = 0, actx = null, bgFlip = false;

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function mmss(sec) {
    sec = Math.round(sec || 0);
    return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2);
  }
  // 난이도: EASY · NORMAL · HARD · EXPERT (마지막으로 고른 것을 기억, play.html?diff= 로 넘김)
  var DIFFS = [["easy", "EASY"], ["normal", "NORMAL"], ["hard", "HARD"], ["expert", "EXPERT"]];
  var diff = "normal";
  try { diff = window.localStorage.getItem("gangsi.diff") || "normal"; } catch (err) {}
  function setDiff(d) {
    diff = d;
    try { window.localStorage.setItem("gangsi.diff", d); } catch (err) {}
    if (songs[cur]) showInfo(songs[cur], cur);
  }
  function stars(s) {
    var n = s.level || (s.bpm <= 90 ? 2 : s.bpm <= 125 ? 3 : 4);
    n = Math.max(1, Math.min(5, n + ({ easy: -1, hard: 1, expert: 2 }[diff] || 0)));
    return "★★★★★".slice(0, n) + "<i>" + "★★★★★".slice(n) + "</i>";
  }
  function record(id) {
    var r = null;
    if (L.records && L.records.list) L.records.list().forEach(function (x) { if (x.id === id) r = x; });
    return r;
  }
  function muted() { return !!(window.Moshan.state && window.Moshan.state.muted); }
  function mod(a, n) { return ((a % n) + n) % n; }

  /* ---------- 화면 만들기 ---------- */
  function build() {
    root = document.createElement("section");
    root.id = "song-select";
    root.className = "song-select hidden";
    root.innerHTML =
      '<div class="ss-bg a"></div><div class="ss-bg b"></div><div class="ss-shade"></div>' +
      '<div class="ss-wheel"><div class="ss-ring"><i></i></div><div class="ss-marker"></div></div>' +
      '<div class="ss-info"></div>' +
      '<div class="ss-top"><button type="button" class="ss-close" aria-label="닫기">✕</button>' +
      '<b>곡 고르기</b><span class="ss-count"></span></div>' +
      '<div class="ss-hint">↕ 위아래로 밀어서 판 돌리기 · 판을 누르면 플레이</div>';
    document.body.appendChild(root);
    wheel = root.querySelector(".ss-wheel");
    ring = root.querySelector(".ss-ring");
    info = root.querySelector(".ss-info");
    bgA = root.querySelector(".ss-bg.a");
    bgB = root.querySelector(".ss-bg.b");
    root.querySelector(".ss-close").addEventListener("click", close);

    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    root.addEventListener("wheel", function (e) {
      e.preventDefault();
      nudge(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
    info.addEventListener("click", function (e) {
      var dbtn = e.target.closest(".ss-diff");
      if (dbtn) { setDiff(dbtn.getAttribute("data-diff")); return; }
      if (e.target.closest(".ss-play") && songs[cur]) play(songs[cur].id);
    });
    window.addEventListener("keydown", function (e) {
      if (!root || root.classList.contains("hidden")) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); nudge(1); }
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); nudge(-1); }
      else if (e.key === "Enter") { if (songs[cur]) play(songs[cur].id); }
      else if (e.key === "Escape") close();
    });
    window.addEventListener("resize", function () { if (!root.classList.contains("hidden")) layout(); });
  }

  function render() {
    var order = S.SONG_ORDER || Object.keys(S.SONGS);
    var R = window.GangsiLab && window.GangsiLab.rewards;
    songs = order.map(function (id) { return S.SONGS[id]; }).filter(function (s) { return s && (!R || !R.songOpen || R.songOpen(s.id)); }); // 아직 안 열린 동료 곡은 빼기
    root.querySelector(".ss-count").textContent = songs.length + "곡";
    var n = songs.length;
    K = Math.max(n, Math.ceil(MIN_SLOTS / n) * n);
    var old = wheel.querySelectorAll(".ss-slot");
    for (var j = 0; j < old.length; j++) old[j].parentNode.removeChild(old[j]);
    slots = [];
    for (var k = 0; k < K; k++) {
      var s = songs[k % n];
      var face = s.owner ? "./assets/chars/" + s.owner + "_portrait.webp?v=" + (s.ownerVer || 1) : "";
      var el = document.createElement("button");
      el.type = "button";
      el.className = "ss-slot";
      el.style.setProperty("--c", s.lpColor || "#ffd457");
      el.setAttribute("aria-label", s.title);
      // 판(검은 홈)만 돌고, 가운데 얼굴 라벨은 똑바로 서 있음 · 얼굴 맞춤은 곡마다 song.faceFit 로 바꿀 수 있음
      el.innerHTML = '<span class="ss-disc"><i class="ss-rim"></i></span>' +
        '<span class="ss-label"><span class="ss-face"' + (face ? ' style="background-image:url(' + face + ")" +
        (s.faceFit ? ";background-position:" + esc(s.faceFit.split("/")[0]) + ";background-size:" + esc(s.faceFit.split("/")[1] || "auto 120%") : "") + '"' : "") +
        '></span></span>';
      el.dataset.k = k;
      wheel.appendChild(el);
      slots.push(el);
    }
  }

  /* ---------- 원 크기 · 자리 ---------- */
  function layout() {
    var W = root.clientWidth, H = root.clientHeight;
    var land = W > H && H < 600;
    root.classList.toggle("land", land);
    var g = {};
    if (land) {
      g.disc = Math.min(H * 0.46, 200);
      g.R = H * 0.7;
      g.cx = W * 0.3 - g.R;           // 고른 판이 왼쪽 30% 지점
      g.cy = H * 0.53;
    } else {
      g.disc = Math.min(W * 0.46, H * 0.23, 220);
      g.R = Math.min(W * 0.72, H * 0.33);
      g.cx = W * 0.56 - g.R;          // 고른 판이 가운데 조금 오른쪽
      g.cy = Math.min(H * 0.34, 64 + g.R * 0.95);
    }
    g.step = (Math.PI * 2) / K;
    geo = g;
    ring.style.width = ring.style.height = g.R * 2 + "px";
    ring.style.left = g.cx - g.R + "px";
    ring.style.top = g.cy - g.R + "px";
    var mk = root.querySelector(".ss-marker");
    mk.style.width = mk.style.height = g.disc * 1.2 + "px";
    mk.style.left = g.cx + g.R - g.disc * 0.6 + "px";
    mk.style.top = g.cy - g.disc * 0.6 + "px";
    info.style.top = land ? "" : g.cy + g.disc * 0.6 + 4 + "px";
    draw();
  }

  function draw() {
    if (!geo) return;
    var g = geo;
    for (var k = 0; k < K; k++) {
      var d = k - pos;
      d = d - Math.round(d / K) * K;            // -K/2 ~ K/2
      var a = d * g.step;
      var x = g.cx + Math.cos(a) * g.R, y = g.cy + Math.sin(a) * g.R;
      var ad = Math.abs(d);
      var sc = ad < 1 ? 1 - ad * 0.42 : Math.max(0.36, 0.58 - (ad - 1) * 0.1);
      var size = g.disc * sc;
      var el = slots[k];
      el.style.width = el.style.height = size + "px";
      el.style.transform = "translate(" + (x - size / 2) + "px," + (y - size / 2) + "px)";
      el.style.opacity = ad > 3.2 ? 0 : Math.max(0.15, 1 - ad * 0.3).toFixed(2);
      el.style.zIndex = 100 - Math.round(ad * 10);
      el.style.filter = ad < 0.5 ? "none" : "brightness(" + Math.max(0.45, 1 - ad * 0.25).toFixed(2) + ")";
      el.classList.toggle("on", ad < 0.5);
    }
    ring.style.transform = "rotate(" + (-pos * g.step) + "rad)";
    var near = mod(Math.round(pos), K);
    if (near !== lastTick) { lastTick = near; tick(); }
  }

  /* ---------- 돌리기 (손가락 · 관성 · 딱 멈춤) ---------- */
  function onDown(e) {
    if (e.target.closest(".ss-top") || e.target.closest(".ss-play") || e.target.closest(".ss-diffs")) return;
    drag = { id: e.pointerId, y0: e.clientY, x0: e.clientX, p0: pos, t: performance.now(), v: 0, moved: false, slot: e.target.closest(".ss-slot") };
    vel = 0;
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function delta(e) {
    var dy = e.clientY - drag.y0, dx = e.clientX - drag.x0;
    return Math.abs(dy) >= Math.abs(dx) * 0.8 ? dy : -dx * 0.6;
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dd = delta(e);
    if (!drag.moved && Math.abs(dd) < 8) return;
    drag.moved = true;
    e.preventDefault();
    var arc = geo.R * geo.step;                  // 판 한 칸 = 원둘레 한 칸 길이
    var now = performance.now(), dt = Math.max(1, now - drag.t);
    var np = drag.p0 - dd / arc;
    drag.v = 0.6 * drag.v + 0.4 * ((np - pos) / dt) * 16.7;
    drag.t = now;
    pos = np;
    draw();
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (!d.moved) {
      if (d.slot) {
        var off = +d.slot.dataset.k - pos;
        off = off - Math.round(off / K) * K;
        if (Math.abs(off) < 0.5) { if (songs[cur]) play(songs[cur].id); }
        else spinTo(Math.round(pos + off));
      } else spinTo(Math.round(pos));
      return;
    }
    if (performance.now() - d.t > 90) d.v = 0;  // 멈췄다 놓으면 관성 없음
    spinTo(Math.round(pos + d.v * 9));           // 튕긴 힘만큼 더 돌기
  }
  function nudge(n) { spinTo((raf ? target : Math.round(pos)) + n); }
  function spinTo(t) {
    target = t;
    if (!raf) raf = requestAnimationFrame(step);
  }
  function step() {
    var f = target - pos;
    vel = vel * 0.72 + f * 0.09;                  // 스프링
    pos += vel;
    if (Math.abs(f) < 0.002 && Math.abs(vel) < 0.002) {
      pos = target;
      vel = 0;
      raf = 0;
      draw();
      settle();
      return;
    }
    draw();
    raf = requestAnimationFrame(step);
  }

  /* ---------- 멈춘 판 = 고른 곡 ---------- */
  function settle() {
    var i = mod(Math.round(pos), K) % songs.length;
    if (i === cur) return;
    cur = i;
    showInfo(songs[i], i);
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(function () { preview(songs[i]); }, 180);
  }

  function showInfo(s, i) {
    var r = record(s.id);
    var phases = s.sections.filter(function (x) { return x.type === "play"; }).map(function (x) { return x.name; });
    root.style.setProperty("--c", s.lpColor || "#ffd457");
    info.innerHTML =
      '<div class="ss-card">' +
      '<p class="ss-no">TRACK ' + (i + 1) + " / " + songs.length + (r ? "" : ' <span class="ss-new">NEW</span>') + "</p>" +
      '<h2 class="ss-title">' + esc(s.title) + "</h2>" +
      '<p class="ss-owner">' + (s.ownerName ? "" + esc(s.ownerName) + "의 마음" : esc(s.artist || "")) + "</p>" +
      '<div class="ss-stats">' +
      "<span><small>BPM</small>" + esc(s.bpm) + "</span>" +
      "<span><small>길이</small>" + mmss(s.endSec) + "</span>" +
      '<span><small>난이도</small><em class="ss-stars ' + diff + '">' + stars(s) + "</em></span>" +
      "<span><small>최고 기록</small>" + (r ? '<b class="rank-' + esc(r.bestRank) + '">' + esc(r.bestRank) + "</b>" +
        (r.fullCombo ? " FC" : "") : "-") + "</span>" +
      "</div>" +
      '<p class="ss-phases">' + phases.map(function (n, k) { return "<span>" + (k + 1) + ". " + esc(n) + "</span>"; }).join("") + "</p>" +
      (r ? '<p class="ss-played">' + esc(r.plays) + "번 플레이 · 최고 정확도 " + Math.round((r.bestAcc || 0) * (r.bestAcc > 1 ? 1 : 100)) + "%</p>" : "") +
      '<div class="ss-diffs">' + DIFFS.map(function (d) {
        return '<button type="button" class="ss-diff ' + d[0] + (d[0] === diff ? " on" : "") + '" data-diff="' + d[0] + '">' + d[1] + "</button>";
      }).join("") + "</div>" +
      '<button type="button" class="ss-play">▶ 플레이</button>' +
      "</div>";
    // 배경: 곡 그림 두 장을 번갈아 겹치며 바꿈
    bgFlip = !bgFlip;
    var on = bgFlip ? bgA : bgB, off = bgFlip ? bgB : bgA;
    on.style.backgroundImage = s.cover ? "url(" + s.cover + ")" : "none";
    on.classList.add("show");
    off.classList.remove("show");
  }

  /* ---------- 소리: 칸 넘을 때 틱 (Web Audio 합성) · 미리듣기 ---------- */
  function tick() {
    if (muted() || !root || root.classList.contains("hidden")) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      if (actx.state === "suspended") actx.resume();
      var t = actx.currentTime, o = actx.createOscillator(), gn = actx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(1800, t);
      o.frequency.exponentialRampToValueAtTime(700, t + 0.035);
      gn.gain.setValueAtTime(0.06, t);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(gn);
      gn.connect(actx.destination);
      o.start(t);
      o.stop(t + 0.06);
    } catch (e) {}
    if (navigator.vibrate && drag) { try { navigator.vibrate(6); } catch (e) {} }
  }
  function stopPreview() {
    window.clearInterval(fadeTimer);
    window.clearTimeout(settleTimer);
    if (audio) {
      var a = audio;
      audio = null;
      var v = a.volume;
      var t = window.setInterval(function () {
        v -= 0.1;
        if (v <= 0) { window.clearInterval(t); a.pause(); a.src = ""; return; }
        a.volume = Math.max(0, v);
      }, 30);
    }
  }
  function preview(s) {
    stopPreview();
    if (!s || !s.url || muted()) return;
    var a = new Audio(s.url);
    a.preload = "auto";
    a.volume = 0;
    a.loop = true;
    audio = a;
    var start = function () {
      try { a.currentTime = s.preview != null ? s.preview : Math.min(40, (s.endSec || 60) * 0.3); } catch (e) {}
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
      var v = 0;
      fadeTimer = window.setInterval(function () {
        v = Math.min(0.7, v + 0.05);
        if (audio === a) a.volume = v;
        if (v >= 0.7) window.clearInterval(fadeTimer);
      }, 70);
    };
    if (a.readyState >= 1) start();
    else a.addEventListener("loadedmetadata", start, { once: true });
  }

  function play(id) {
    stopPreview();
    root.classList.add("go");
    window.setTimeout(function () { window.location.href = "./play.html?song=" + encodeURIComponent(id) + "&diff=" + diff; }, 500);
  }

  function open(startId) {
    if (!(S.SONG_ORDER || []).some(function (id) { return !window.GangsiLab.rewards || window.GangsiLab.rewards.songOpen(id); })) return; // 아직 열린 곡이 없음
    if (!root) build();
    render();
    root.classList.remove("hidden", "go");
    var i = 0;
    songs.forEach(function (s, k) { if (s.id === startId) i = k; });
    cur = -1;
    pos = target = i + songs.length;
    vel = 0;
    lastTick = mod(Math.round(pos), K);
    layout();
    settle();
  }
  function close() {
    stopPreview();
    cancelAnimationFrame(raf);
    raf = 0;
    if (root) root.classList.add("hidden");
  }

  M.engine.openSongSelect = open;
  M.engine.closeSongSelect = close;
  window.addEventListener("pagehide", stopPreview);
})();
