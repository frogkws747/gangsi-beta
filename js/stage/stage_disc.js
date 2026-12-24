/**
 * 태극 원반 모드 (stage_disc) — 플레이 · 배틀 화면의 부적판 자리에 태극 원반 놀이(disc_game.js)를 놓음
 * - 화면 나머지(위 영상 · 왼쪽 배틀 장면 · 체력바 · 버튼)는 그대로, 부적판 자리만 바뀜
 * - 원반 판정 → stage_main 의 판정 처리(콤보 · 결과 기록 · 배틀 공격)로 그대로 들어감
 * - 붓 긋기는 보류: 주소에 ?mode=stroke 를 붙이면 예전 붓 긋기로
 * - 원반은 1페이즈 2박마다 · 2페이즈부터 1박마다, 춤(영상) 구간엔 안 나옴
 * - 가로 화면: 원반판 칸 폭 = 판 비율(3:4)에 맞춤 (S.layout.fieldShare)
 * - 배틀: 공격 횟수가 붓 긋기 때와 같도록 원래 붓 획이 나오던 박자에만 (획 판정 박 1박 전에 생김)
 * stage_main.js 다음에 불러온다 (board_ripple · lp_fx · disc_bonus · disc_sfx · disc_game 먼저).
 */
(function () {
  var L = window.GangsiLab, S = L.stage, P = S.play;
  if (!P || !window.GangsiDiscGame || /[?&]mode=stroke\b/.test(window.location.search)) return;
  var song = S.SONG, cv = document.getElementById("stage-canvas"), lastDt = 0.016, noteBeats = {};

  var game = window.GangsiDiscGame.create(cv, {
    playing: function () { return P.mode() === "playing"; },
    beatTime: function () { return P.t() - song.firstBeatSec - (L.settings.offsetMs || 0) / 1000; },
    bpm: function () { return song.bpm; },
    barBeats: function () { return song.beatsPerBar || 4; },
    canSpawn: function (b) { var s = P.section(); return !!s && s.type === "play" && (!S.arena || !!noteBeats[b]); },
    every: function () { var s = P.section(); return S.arena || (s && s.phase >= 2) ? 1 : 2; },
    onHit: function (g, errMs) { P.discHit(g, errMs); },
    onStep: function () {},
    onMiss: function () { P.discMiss(); },
    kick: function (p) { if (S.neon) S.neon.kick(p); },
    burst: function () { if (S.neon) S.neon.burst(); },
    missFx: function () {}
  });

  // 부적판 자리 (화면 px): 세로 = 영상 아래 칸 · 가로 = 강시(전장) 반대쪽 반. 그 안에 3:4 판을 꽉 맞춤
  function boardRect() {
    var lay = P.lay(), v = P.view(), W = v[0], H = v[1], x0 = 0, y0, w, h;
    if (lay && lay.land) { x0 = lay.dance.x > 0 ? 0 : lay.dance.w; w = W - lay.dance.w; y0 = 0; h = H; }
    else { y0 = lay && lay.dance && lay.dance.h ? lay.dance.h : Math.round(H * 0.5); w = W; h = H - y0; }
    var pad = 6, bw = Math.min(w - pad * 2, (h - pad * 2) * 0.75), bh = bw / 0.75;
    return { x: x0 + (w - bw) / 2, y: y0 + (h - bh) / 2, w: bw, h: bh };
  }

  S.disc = {
    reset: function (notes) {
      game.reset(); noteBeats = {};
      var bl = 60 / song.bpm;
      (notes || []).forEach(function (n) { noteBeats[Math.round((n.t1 - song.firstBeatSec) / bl) - 1] = 1; });
    },
    update: function (dt) { lastDt = dt; game.setBoard(boardRect()); game.update(dt); },
    draw: function (ctx) { game.draw(ctx, lastDt); },
    down: function (e) { game.down(e); },
    results: function () { return game.results(); },
    game: game
  };

  // 가로 화면: 원반판 쪽 폭을 판 비율(3:4)에 딱 맞춤 → 옆에 검은 여백 없이, 남는 폭은 영상 · 전장 쪽으로
  Object.defineProperty(S.layout, "fieldShare", {
    configurable: true, set: function () {},
    get: function () { var W = window.innerWidth, H = window.innerHeight; return Math.min(0.75, Math.max(0.35, 1 - (H * 0.75 + 12) / W)); }
  });
  window.dispatchEvent(new Event("resize"));

  // 시작 화면 설명도 원반 방식으로
  var how = document.querySelector(".how");
  if (how) how.innerHTML = "박자마다 생기는 <b>태극 원반</b>을 바깥 고리가 테두리에 닿는 순간 누르기! 빨강·금색 원반은 <b>꾹 누르고 있으면</b> 그림을 그려요.";
})();
