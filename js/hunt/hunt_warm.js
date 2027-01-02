/**
 * 명상수련 미리 그리기 (hunt_warm) — 기술 그림을 싸우다 처음 만들면 그 순간 멈칫하므로, 쓰기 전에 조금씩 만들어 둠
 * - 기술 파일마다 H.warm.add("술법 id", fn) 로 만들 그림의 목록을 알려 줌. 목록의 한 줄 = 함수 하나 (오래 걸리는 것은 function* 로 나눠서)
 * - 진화하기 한 단계 앞부터 장면마다 짧은 시간만 써서 차례로 만듦. 노래나 화면이 바뀌어 그림 크기가 달라지면 그 크기로 한 번 더 (이미 있는 그림은 지나감)
 * - 테스트2처럼 처음부터 진화해 있으면 싸움을 열기 전에 먼저 만듦 (all)
 */
(function () {
  var H = (window.GangsiHunt = window.GangsiHunt || {}), LIST = {}, SEEN = {}, Q = [], run = null, age = 0, n = 0;
  function put(id) {
    if (!LIST[id]) return; var s = H.cards.stat(id), tag = s.size + "/" + s.num + "/" + H.px.U; if (SEEN[id] === tag || !H.px.on) return; SEEN[id] = tag; age = 0;
    Q = Q.filter(function (q) { return q[0] !== id; }); LIST[id].forEach(function (fn) { fn().forEach(function (f) { Q.push([id, f]); }); });
  }
  function work(ms) { // ms 만큼만 일함. 남은 것이 있으면 true
    var end = performance.now() + ms, r; if (!H.px.on) return false;
    while (run || Q.length) { if (!run) { r = Q.shift()[1](); run = r && r.next ? r : null; } if (run && run.next().done) run = null; if (performance.now() >= end) break; }
    return !!(run || Q.length);
  }
  H.warm = {
    add: function (id, fn) { (LIST[id] = LIST[id] || []).push(fn); },
    reset: function () { SEEN = {}; Q = []; run = null; age = n = 0; },
    step: function (W, dt) {
      if (n++ % 8 === 0) for (var id in LIST) if (W.evo[id] || W.art[id] >= H.rules.TOP - 1) put(id);
      if (run || Q.length) { age += dt; work(age < 1 ? 3 : 2); }
    },
    idle: function () { work(6); }, // 카드를 고르거나 멈춰 있을 때는 넉넉히
    left: function () { return Q.length + (run ? 1 : 0); },
    all: function (ids, most) { // 화면이 얼지 않게 끊어 가며, 길어도 most 초까지만 (남은 것은 싸우면서)
      var end = performance.now() + most * 1000; ids.forEach(put);
      return new Promise(function (ok) { (function go() { if (!work(12) || performance.now() > end) ok(); else setTimeout(go, 0); })(); });
    }
  };
})();
