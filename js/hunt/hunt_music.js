/**
 * 명상수련 음악 (hunt_music) — 고른 두 곡을 번갈아. "지금 몇 박인지"를 알려 준다
 * - 한 곡은 끝까지 들려줌: 본체가 나와도 · 스킬을 고르는 동안에도 · 판이 끝나고 다음 판을 시작해도 안 끊김. 진짜 끝나면 다음 곡 처음으로
 * - 도중에 바뀌는 것은 내가 바꿀 때(E · 앨범 = pick, 준비 화면에서 곡을 새로 고름 = stop)뿐
 * - 일시정지는 스르르 줄이고, 이을 때는 몇 박 앞에서 스르르 키움 (박자를 다시 탈 수 있게)
 * - 너무 빠른 곡(한 박 0.4초 미만)은 두 박에 한 번, 너무 느린 곡(0.8초 초과)은 반 박마다 = 누르는 간격이 알맞게
 * - 풀어 둔 곡은 많아야 두 곡만 가지고 있음 (폰 메모리)
 */
(function () {
  var H = (window.GangsiHunt = window.GangsiHunt || {}), L = window.GangsiLab, S = L.stage;
  var ids = [], cur = "", BUF = {}, src = null, gain = null, t0 = 0, pos = 0, on = false, held = false, last = false, want = "", dAt = -9, dK = 1, V = 0.8;
  function ctx() { return L.audio.getContext(); }
  function song() { return S.SONGS[cur]; }
  function newGain() { var c = ctx(); gain = c.createGain(); gain.gain.value = V; gain.connect(c.destination); }
  function play() {
    var c = ctx(), b = BUF[cur], me = (src = c.createBufferSource()); me.buffer = b.buf; me.connect(gain);
    me.onended = function () { if (src === me) over(); }; // 멈추거나 바꾼 것은 src 가 이미 달라져 있음
    me.start(0, Math.min(pos, b.z - 0.05), Math.max(0.05, b.z - pos)); t0 = c.currentTime - pos; on = true; held = false;
  }
  function halt() { var s0 = src; src = null; on = held = false; if (s0) { try { s0.stop(); } catch (e) {} s0.disconnect(); } }
  // 한 곡이 다 끝남: 결과 · 준비 화면이면 거기서 조용해지고, 싸우는 중이면 다음 곡으로 (아직 못 불러왔으면 가지고 있는 다른 곡, 그것도 없으면 같은 곡을 처음부터)
  function over() {
    var k, n = other(); src = null; on = false; if (last) { pos = 0; return; }
    if (!has(n)) { n = cur; for (k in BUF) if (k !== cur && has(k)) n = k; }
    swap(n, true);
  }
  function other() { return cur === ids[0] ? ids[1] || cur : ids[0]; }
  function tail(b) { var d = b.getChannelData(0), i = d.length - 1; while (i > 0 && Math.abs(d[i]) < 0.004) i -= 5; return Math.min(b.duration, i / b.sampleRate + 0.25); } // 소리가 정말 끝나는 곳
  function every(id) { var b = 60 / S.SONGS[id].bpm; return b < 0.4 ? b * 2 : b > 0.8 ? b / 2 : b; } // 누르는 간격(초)
  function has(id) { return !!(BUF[id] && BUF[id].buf); }
  function keep(a, b) { for (var k in BUF) if (k !== a && k !== b) delete BUF[k]; }
  function tune() { H.music.bl = every(cur); H.music.id = cur; H.music.title = song().title; }
  function to(id) { if (id === cur) { want = ""; return; } want = id; if (has(id)) { swap(id); return; } return load(id); } // 아직 못 불러왔으면 지금 곡을 이어 틀다가 준비되는 대로
  function swap(id, end) { // 다음 곡을 처음부터. 내가 바꾼 것이면 앞 곡은 스르르 줄임 (end = 앞 곡이 다 끝나서)
    var c = ctx(), s0 = src, g0 = gain, live = on || end;
    if (!end) want = ""; src = null; on = false; keep(id, want || cur); cur = id; pos = 0; tune(); newGain();
    if (s0) { g0.gain.cancelScheduledValues(c.currentTime); g0.gain.setValueAtTime(0.7, c.currentTime); g0.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.9); s0.stop(c.currentTime + 1); }
    if (live) play();
    if (!want && ids.indexOf(cur) >= 0) ahead();
    if (H.onSong) H.onSong(end);
  }
  function ahead() { var n = other(); if (n === cur || BUF[n]) return; keep(cur, n); load(n).catch(function () {}); } // 이어질 곡을 미리
  function load(id) {
    if (BUF[id]) return BUF[id].wait;
    var s = S.SONGS[id], me = (BUF[id] = {});
    me.wait = fetch(s.url).then(function (r) { if (!r.ok) throw new Error("곡 " + r.status); return r.arrayBuffer(); })
      .then(function (a) { return new Promise(function (ok, no) { ctx().decodeAudioData(a, ok, no); }); })
      .then(function (b) {
        if (BUF[id] !== me) return; me.z = tail(b); me.buf = b;
        if (want === id) swap(id);
      });
    me.wait.catch(function () { if (BUF[id] === me) delete BUF[id]; });
    return me.wait;
  }
  H.music = {
    bl: 0.5, id: "", title: "", every: every,
    set: function (two) { ids = two.slice(0, 2); want = ""; if (on || held) { keep(cur, cur === ids[0] ? ids[1] : ids[0]); return; } cur = ids[0]; keep(ids[0], ids[1]); tune(); }, // 아직 나오는 곡이 있으면 그 곡은 그대로
    load: function () { return load(ids[0]); },
    second: function () { ahead(); }, // 이어질 곡은 이계의 문이 열리는 동안 미리 (싸우는 중에 풀면 폰이 버벅임)
    ready: function () { return on || held || has(ids[0]); },
    // 새 판: 앞 판의 노래가 아직 나오는 중이면 이어서, 아니면 첫 곡을 처음부터
    start: function () { last = false; want = ""; this.dim(1); if (held) this.resume(0); if (!on) { halt(); cur = ids[0]; keep(ids[0], ids[1]); pos = 0; tune(); newGain(); play(); } ahead(); },
    rest: function () { last = true; }, // 판이 끝남: 나오던 곡만 마저
    dim: function (k) { V = 0.8 * k; if (!on) return; var g = gain.gain, n = ctx().currentTime; g.cancelScheduledValues(n); g.setTargetAtTime(V, n, 0.25); },
    // 싸우는 도중에 바꾸기. 불러오는 동안은 지금 곡이 이어짐. 못 불러오면 약속이 깨짐
    pick: function (id) { keep(cur, id); return Promise.resolve(to(id)); },
    pause: function () {
      if (!on) return; var c = ctx(), n = c.currentTime, s0 = src; pos = n - t0; on = false; held = true; src = null;
      gain.gain.cancelScheduledValues(n); gain.gain.setValueAtTime(gain.gain.value, n); gain.gain.linearRampToValueAtTime(0.0001, n + 0.12); s0.stop(n + 0.14);
    },
    resume: function (back) { // back = 몇 박 앞에서부터
      if (on || !has(cur)) return; var n = ctx().currentTime; pos = Math.max(0, pos - (back || 0) * this.bl);
      newGain(); gain.gain.setValueAtTime(0.0001, n); gain.gain.linearRampToValueAtTime(V, n + 0.3); play();
    },
    stop: function () { held = false; if (!on) return; var c = ctx(), g = gain; g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.8); var s0 = src; src = null; s0.stop(c.currentTime + 0.85); on = false; want = ""; },
    // 큰 한 방이 날 때 음악을 잠깐 줄였다 되돌림 (k = 몇 배로, s = 되돌아오는 시간)
    // 자주 줄이면 음악이 끊기는 것처럼 들리므로 0.35초에 한 번까지만 (더 깊게 줄이는 큰 소리는 바로)
    duck: function (k, s) { if (!on) return; var g = gain.gain, n = ctx().currentTime; if (n - dAt < 0.35 && n >= dAt && k > dK - 0.12) return; dAt = n; dK = k; g.cancelScheduledValues(n); g.setTargetAtTime(V * k, n, 0.006); g.setTargetAtTime(V, n + 0.03 + s * 0.4, s * 0.7); },
    live: function () { return on; },
    time: function () { return on ? ctx().currentTime - t0 : pos; },
    // 0, 1, 2… = 누르는 박. 지연 보정(설정)을 같이 뺀다
    beat: function () { return (this.time() - song().firstBeatSec - ((L.settings && L.settings.offsetMs) || 0) / 1000) / this.bl; }
  };
})();
