/**
 * 명상수련 앨범 회전판 (hunt_song) — 위쪽 작은 LP. E 키나 톡 누르기로 싸우는 도중에 노래를 바꿈
 * - 누를 때마다 다음 앨범으로 넘어가고, 0.7초 동안 더 안 누르면 그 노래로 바뀜 (불러오는 동안은 지금 노래가 이어짐)
 * - 느린 곡 = 스킬이 넓어짐 · 빠른 곡 = 부적이 여러 번 맞음. 그 노래 주인 강시의 레벨만큼 커짐 (숫자는 hunt_rules.js 의 TEMPO)
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, S = window.GangsiLab.stage, btn = document.getElementById("btn-song"), cv = btn.querySelector("canvas"), name = btn.querySelector("b"), sub = btn.querySelector("small");
  var pend = "", wait = 0, busy = false, shown = "", face = "", PIC = {};

  function tempo(id) {
    var T = X.TEMPO, s = S.SONGS[id = id || H.music.id], lv = H.flat ? 1 : window.GangsiGrowth.lv(s.owner || ""), slow = H.music.every(id) >= T.SLOW, k = T.multi.base + T.multi.lv * lv;
    return { slow: slow, lv: lv, name: slow ? "느린 곡" : "빠른 곡", wide: slow ? 1 + T.wide.base + T.wide.lv * lv : 1, area: slow ? 1 + T.area * lv : 1, multi: slow ? null : { n: 1 + Math.floor(lv / 3), k: k } };
  }
  function say(t) { return t.slow ? "느림 · 범위 +" + Math.round((t.wide - 1) * 100) + "%" : "빠름 · 연타 +" + t.multi.n + "번"; } // 좁은 폰에서도 안 잘리게 짧게

  // LP: 작은 도트로 한 번만 그려 두고 css 가 돌림
  function disc(id) {
    if (face === id) return; face = id;
    var g = cv.getContext("2d"), n = cv.width, c = n / 2, y, x, d, im = PIC[id];
    g.clearRect(0, 0, n, n);
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      d = Math.hypot(x + 0.5 - c, y + 0.5 - c); if (d > c) continue; var a = Math.atan2(y + 0.5 - c, x + 0.5 - c), hi = Math.abs(Math.sin(a - 0.8)) > 0.9;
      g.fillStyle = d > c - 1.2 ? "#5a5478" : Math.floor(d) % 3 ? hi ? "#4a4468" : "#17131f" : hi ? "#6a6490" : "#2a2438"; g.fillRect(x, y, 1, 1);
    }
    if (!im) { im = PIC[id] = new Image(); im.onload = function () { if (face === id) { face = ""; disc(id); } }; im.src = S.SONGS[id].cover; }
    g.save(); g.beginPath(); g.arc(c, c, c * 0.72, 0, 7); g.clip(); g.fillStyle = S.SONGS[id].lpColor || "#c95a3a"; g.fillRect(0, 0, n, n);
    if (im.complete && im.naturalWidth) { var z = Math.min(im.naturalWidth, im.naturalHeight), r = c * 0.72; g.drawImage(im, (im.naturalWidth - z) / 2, (im.naturalHeight - z) / 2, z, z, c - r, c - r, r * 2, r * 2); }
    g.restore(); g.fillStyle = "#0b0912"; g.fillRect(c - 1, c - 1, 2, 2);
  }
  function next() {
    if (H.state !== "play" || !H.W || H.W.over || !H.songs || H.songs.length < 2) return;
    var L = H.songs, now = pend || H.music.id; pend = L[(L.indexOf(now) + 1) % L.length]; busy = false; H.sfx.pick();
    clearTimeout(wait); wait = setTimeout(go, 700); btn.classList.remove("new"); void btn.offsetWidth; btn.classList.add("new"); show();
  }
  function go() {
    if (!pend) return; if (H.state !== "play") { clearTimeout(wait); wait = setTimeout(go, 400); return; } // 멈춘 동안은 기다림
    var id = pend; if (id === H.music.id) { pend = ""; H.music.pick(id); return; } busy = true;
    H.music.pick(id).then(function () { if (pend !== id) return; pend = ""; busy = false; if (H.music.id === id && H.banner && H.state === "play") { var t = tempo(); H.banner("♪ " + H.music.title, t.slow ? "#9fe4ff" : "#ffd457"); } },
      function () { if (pend !== id) return; pend = ""; busy = false; if (H.banner) H.banner("노래를 못 불러왔어요", "#ff9a7a"); });
  }
  // 매 프레임: 바뀔 때만 손댐
  function show() {
    var id = pend || H.music.id, k = window.GangsiFit ? window.GangsiFit.k : 1, more = H.songs && H.songs.length > 1, s = id + busy + k + more; if (s === shown) return; shown = s;
    btn.classList.remove("hidden"); btn.classList.toggle("solo", !more); btn.style.setProperty("--k", k); btn.classList.toggle("load", busy); disc(id); name.textContent = S.SONGS[id].title; sub.textContent = busy ? "불러오는 중…" : say(tempo(id));
  }
  function hide() { btn.classList.add("hidden"); shown = ""; }
  function reset() { clearTimeout(wait); pend = ""; busy = false; shown = ""; }
  btn.onclick = next;
  window.addEventListener("keydown", function (e) { if (e.code === "KeyE" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && H.state === "play") next(); });
  H.song = { tempo: tempo, say: say, show: show, hide: hide, reset: reset, next: next };
})();
