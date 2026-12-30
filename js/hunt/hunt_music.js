/**
 * 명상수련 음악 (hunt_music) — 한 판에 두 곡. 첫 곡 = 사념체, 둘째 곡 = 본체. "지금 몇 박인지"를 알려 준다
 * - 싸우는 도중에 다른 곡으로 바꿀 수도 있음 (pick). 한 번 바꾸면 본체가 나와도 고른 곡 그대로
 * - 되돌이는 마디에 맞춰서: 몇 번을 돌아도 박자가 어긋나지 않음
 * - 멈춤(카드 고르기 · 일시정지)은 스르르 줄이고, 이을 때는 몇 박 앞에서 스르르 키움 (박자를 다시 탈 수 있게)
 * - 너무 빠른 곡(한 박 0.4초 미만)은 두 박에 한 번, 너무 느린 곡(0.8초 초과)은 반 박마다 = 누르는 간격이 알맞게
 * - 풀어 둔 곡은 많아야 두 곡만 가지고 있음 (폰 메모리)
 */
(function () {
  var H = (window.GangsiHunt = window.GangsiHunt || {}), L = window.GangsiLab, S = L.stage;
  var ids = [], cur = "", mine = false, BUF = {}, src = null, gain = null, t0 = 0, pos = 0, on = false, want = "", dAt = -9, dK = 1;
  function ctx() { return L.audio.getContext(); }
  function song() { return S.SONGS[cur]; }
  function seat(p) { var b = BUF[cur]; return p < b.z ? p : b.a + ((p - b.a) % (b.z - b.a)); }
  function newGain() { var c = ctx(); gain = c.createGain(); gain.gain.value = 0.8; gain.connect(c.destination); }
  function play() {
    var c = ctx(), b = BUF[cur];
    src = c.createBufferSource(); src.buffer = b.buf; src.loop = true; src.loopStart = b.a; src.loopEnd = b.z;
    src.connect(gain); src.start(0, seat(pos)); t0 = c.currentTime - pos; on = true;
  }
  function halt() { if (src) { try { src.stop(); } catch (e) {} src.disconnect(); src = null; } on = false; }
  function every(id) { var b = 60 / S.SONGS[id].bpm; return b < 0.4 ? b * 2 : b > 0.8 ? b / 2 : b; } // 누르는 간격(초)
  function has(id) { return !!(BUF[id] && BUF[id].buf); }
  function keep(a, b) { for (var k in BUF) if (k !== a && k !== b) delete BUF[k]; }
  function tune() { H.music.bl = every(cur); H.music.id = cur; H.music.title = song().title; }
  function to(id) { if (id === cur) { want = ""; return; } want = id; if (has(id)) { swap(id); return; } return load(id); } // 아직 못 불러왔으면 지금 곡을 이어 틀다가 준비되는 대로
  function swap(id) { // 앞 곡은 스르르 줄이고 다음 곡을 처음부터
    var c = ctx(), s0 = src, g0 = gain, live = on;
    want = ""; src = null; on = false; keep(id, cur); cur = id; pos = 0; tune(); newGain();
    if (s0) { g0.gain.cancelScheduledValues(c.currentTime); g0.gain.setValueAtTime(0.7, c.currentTime); g0.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.9); s0.stop(c.currentTime + 1); }
    if (live) play();
    if (H.onSong) H.onSong();
  }
  function load(id) {
    if (BUF[id]) return BUF[id].wait;
    var s = S.SONGS[id], me = (BUF[id] = {});
    me.wait = fetch(s.url).then(function (r) { if (!r.ok) throw new Error("곡 " + r.status); return r.arrayBuffer(); })
      .then(function (a) { return new Promise(function (ok, no) { ctx().decodeAudioData(a, ok, no); }); })
      .then(function (b) {
        if (BUF[id] !== me) return; var bar = 60 / s.bpm * (s.beatsPerBar || 4), end = Math.min(b.duration, s.endSec || b.duration);
        me.a = s.firstBeatSec; me.z = me.a + Math.floor((end - 2 - me.a) / (bar * 2)) * bar * 2; me.buf = b; // 짝수 마디에서 되돌이
        if (want === id) swap(id);
      });
    me.wait.catch(function () { if (BUF[id] === me) delete BUF[id]; });
    return me.wait;
  }
  H.music = {
    bl: 0.5, id: "", title: "", every: every,
    set: function (two) { ids = two.slice(0, 2); cur = ids[0]; mine = false; want = ""; keep(ids[0], ids[1]); tune(); },
    load: function () { return load(ids[0]); },
    second: function () { if (ids[1]) load(ids[1]).catch(function () {}); }, // 둘째 곡은 이계의 문이 열리는 동안 미리 (싸우는 중에 풀면 폰이 버벅임)
    ready: function () { return has(ids[0]); },
    start: function () { halt(); cur = ids[0]; mine = false; keep(ids[0], ids[1]); pos = 0; want = ""; tune(); newGain(); play(); load(ids[1]).catch(function () {}); },
    // 본체가 나올 때 둘째 곡으로 (내가 고른 곡이 있으면 그대로)
    next: function () { if (!mine) { var p = to(ids[1]); if (p) p.catch(function () {}); } },
    // 싸우는 도중에 바꾸기. 불러오는 동안은 지금 곡이 이어짐. 못 불러오면 약속이 깨짐
    pick: function (id) { mine = true; keep(cur, id); return Promise.resolve(to(id)); },
    pause: function () {
      if (!on) return; var c = ctx(), n = c.currentTime; pos = n - t0; on = false;
      gain.gain.cancelScheduledValues(n); gain.gain.setValueAtTime(gain.gain.value, n); gain.gain.linearRampToValueAtTime(0.0001, n + 0.12); src.stop(n + 0.14); src = null;
    },
    resume: function (back) { // back = 몇 박 앞에서부터
      if (on || !has(cur)) return; var n = ctx().currentTime; pos = Math.max(0, pos - (back || 0) * this.bl);
      newGain(); gain.gain.setValueAtTime(0.0001, n); gain.gain.linearRampToValueAtTime(0.8, n + 0.3); play();
    },
    stop: function () { if (!on) return; var c = ctx(), g = gain; g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.8); src.stop(c.currentTime + 0.85); src = null; on = false; want = ""; },
    // 큰 한 방이 날 때 음악을 잠깐 줄였다 되돌림 (k = 몇 배로, s = 되돌아오는 시간)
    // 자주 줄이면 음악이 끊기는 것처럼 들리므로 0.35초에 한 번까지만 (더 깊게 줄이는 큰 소리는 바로)
    duck: function (k, s) { if (!on) return; var g = gain.gain, n = ctx().currentTime; if (n - dAt < 0.35 && n >= dAt && k > dK - 0.12) return; dAt = n; dK = k; g.cancelScheduledValues(n); g.setTargetAtTime(0.8 * k, n, 0.006); g.setTargetAtTime(0.8, n + 0.03 + s * 0.4, s * 0.7); },
    time: function () { return on ? ctx().currentTime - t0 : pos; },
    // 0, 1, 2… = 누르는 박. 지연 보정(설정)을 같이 뺀다
    beat: function () { return (this.time() - song().firstBeatSec - ((L.settings && L.settings.offsetMs) || 0) / 1000) / this.bl; }
  };
})();
