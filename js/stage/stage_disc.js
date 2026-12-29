/**
 * 태극 원반 모드 (stage_disc) — 플레이 · 배틀 화면의 부적판 자리에 태극 원반 놀이(disc_game.js)를 놓음
 * - 화면 나머지(위 영상 · 왼쪽 배틀 장면 · 체력바 · 버튼)는 그대로, 부적판 자리만 바뀜
 * - 원반 판정 → stage_main 의 판정 처리(콤보 · 결과 기록 · 배틀 공격)로 그대로 들어감
 * - 붓 긋기는 보류: 주소에 ?mode=stroke 를 붙이면 예전 붓 긋기로
 * - 원반은 1페이즈 2박마다 · 2페이즈부터 1박마다, 춤(영상) 구간엔 안 나옴
 * - 화면은 반반 (가로 = 좌우, 세로 = 위아래 · 배틀도) · 원반판이 반 칸을 꽉 채움 (여백 없이, 칸 비율로 늘림)
 * - 난이도(S.DIFF · 노래만, 배틀은 그대로): EASY = 늘 2박마다 · NORMAL = 위와 같음 · HARD = 처음부터 박자마다 + 2페이즈부터 반 박 원반 조금 · EXPERT = 처음부터 반 박 원반, 3페이즈엔 쏟아짐
 *   (둘 다 고리는 판 전체가 반 박마다 함께 닫힘 → 정박 · 반 박을 가리지 않고 아무 원반이나)
 * - 배틀: 공격 횟수가 붓 긋기 때와 같도록 원래 붓 획이 나오던 박자에만 (획 판정 박 1박 전에 생김)
 * stage_main.js 다음에 불러온다 (board_ripple · lp_fx · disc_bonus · disc_sfx · disc_game 먼저).
 */
(function () {
  var L = window.GangsiLab, S = L.stage, P = S.play;
  if (!P || !window.GangsiDiscGame || /[?&]mode=stroke\b/.test(window.location.search)) return;
  var song = S.SONG, cv = document.getElementById("stage-canvas"), lastDt = 0.016, noteBeats = {};

  // 난이도마다 페이즈별로 원반이 나오는 박 (on = 박자 · half = 그 박의 반 박 뒤에도 뜸). NORMAL 은 없음 = 원래대로
  var WALTZ = !!song.discBeats, FAST = song.bpm > 125 ? "0101" : song.bpm > 105 ? "0111" : "1111"; // 빠른 곡일수록 3페이즈 반 박 원반을 줄여 손이 따라올 수 있게
  var PLAN = { // 왈츠(각시탈)는 한 마디 6박
    easy: WALTZ ? { on: ["100100", "100100", "101101"], how: ["6박에 원반 둘 (쿵 · 짝)", "6박에 원반 둘", "6박에 원반 넷"] }
      : { on: ["10", "10", "10"], how: ["2박마다 원반 하나", "2박마다 원반 하나"] },
    hard: WALTZ ? { on: ["101101", "1", "1"], half: ["0", "0", "000001"], how: ["6박에 원반 넷", "박자마다 원반", "박자마다 + 반 박 원반"] }
      : { on: ["1", "1", "1"], half: ["0", "0001", "0101"], how: ["박자마다 원반", "박자마다 + 반 박 원반"] },
    expert: WALTZ ? { on: ["1", "1", "1"], half: ["0", "000001", "010101"], how: ["박자마다 원반", "박자마다 + 반 박 원반", "반 박 원반이 쏟아짐"] }
      : { on: ["1", "1", "1"], half: ["0001", "0101", FAST], how: ["박자마다 + 반 박 원반", "반 박 원반 더 많이", "반 박 원반이 쏟아짐"] }
  }[S.DIFF];
  if (S.arena) PLAN = null;
  if (PLAN) song.discHow = PLAN.how; // 시작 화면의 설명 (stage_start.js)
  function beatOn(list, s, b) { var m = list[Math.min(3, s.phase || 1) - 1]; return m.charAt(b % m.length) === "1"; }

  var game = window.GangsiDiscGame.create(cv, {
    playing: function () { return P.mode() === "playing"; },
    beatTime: function () { return P.t() - song.firstBeatSec - (L.settings.offsetMs || 0) / 1000; },
    bpm: function () { return song.bpm; },
    barBeats: function () { return song.beatsPerBar || 4; },
    canSpawn: function (b) {
      var s = P.section();
      if (!s || s.type !== "play") return false;
      if (S.arena) return !!noteBeats[b];
      if (PLAN) return beatOn(PLAN.on, s, b);
      var m = song.discBeats && song.discBeats[s.phase]; // 왈츠처럼 원반이 나오는 박을 곡이 정한 경우
      return !m || m.charAt(b % m.length) === "1";
    },
    step: PLAN && PLAN.half ? 0.5 : 1, // HARD · EXPERT: 고리가 쿵에도 따에도 (반 박마다) 모두 함께 닫힘
    every: function () { var s = P.section(); return S.arena || PLAN || song.discBeats || (s && s.phase >= 2) ? 1 : 2; },
    half: function (b) { var s = P.section(); return !!(PLAN && PLAN.half && s && s.type === "play" && beatOn(PLAN.half, s, b)); },
    onHit: function (g, errMs) { P.discHit(g, errMs); },
    onStep: function () { P.discCombo(); }, // 그림 한 칸마다 콤보 +1 (판 위 콤보와 위쪽 콤보 숫자를 같게)
    onMiss: function () { P.discMiss(); },
    faces: function () { return window.GangsiPetBonus ? window.GangsiPetBonus.team() : null; }, // 구슬에 나올 강시: 정화 중인 강시 · 데리고 다니는 강시
    bonusShape: function (colId) { return window.GangsiPetBonus ? window.GangsiPetBonus.pick(colId) : null; }, // 데리고 다니는 펫의 보너스 그림 (pet_bonus.js)
    orbs: function () { return window.GangsiPetBonus ? window.GangsiPetBonus.orbs() : 0; }, // 그림 그리는 동안 박자마다 더 뜨는 일반 구슬 수 (펫 레벨)
    onExtra: function () { P.discCombo(); }, // 더 뜬 구슬이 터짐: 콤보만 +1 (정확도 · 배틀 공격 횟수는 그대로)
    kick: function (p) { if (S.neon) S.neon.kick(p); },
    burst: function () { if (S.neon) S.neon.burst(); },
    missFx: function () {}
  });

  // 부적판 자리 (화면 px): 세로 = 영상 아래 칸 · 가로 = 강시(전장) 반대쪽 반. 그 안에 3:4 판을 꽉 맞춤
  function boardRect() {
    var lay = P.lay(), v = P.view(), W = v[0], H = v[1], x0 = 0, y0, w, h;
    if (lay && lay.land) { x0 = lay.dance.x > 0 ? 0 : lay.dance.w; w = W - lay.dance.w; y0 = 0; h = H; }
    else { y0 = lay && lay.dance && lay.dance.h ? lay.dance.h : Math.round(H * 0.5); w = W; h = H - y0; }
    return { x: x0, y: y0, w: w, h: h }; // 칸에 꽉 (테두리가 칸 비율로 늘어남 · 검은 여백 없음)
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
    rows: function () { return [["점수", game.score().toLocaleString()]]; }, // 결과 화면에 더할 줄
    whenReady: function () { return game.whenReady(); }, // 시작 전에 그림을 다 받을 때까지 기다림 (stage_main onStart)
    game: game
  };

  // 가로 화면은 반반 (배틀도 전장 60% 대신 반반) — 원반판은 그 반 칸을 꽉 채움
  Object.defineProperty(S.layout, "fieldShare", { configurable: true, get: function () { return 0.5; }, set: function () {} });
  window.dispatchEvent(new Event("resize"));

  // 시작 화면 설명도 원반 방식으로
  var how = document.querySelector(".how");
  // 시작 화면의 진행 순서 · 화면 안내도 원반 방식으로 (예전 획 긋기 설명이 남아 있었음)
  var flow = document.querySelector(".flow");
  if (flow && song.discHow && !S.arena) flow.innerHTML = song.discHow.map(function (t, i) { return "<li><b>" + (i + 1) + "페이즈</b> " + t + "</li>"; }).join("") +
    '<li class="dance">5콤보 이상이면 빨강·금색 보너스 원반</li>';
  else if (flow) flow.innerHTML = "<li><b>1페이즈</b> 2박마다 원반 하나</li>" +
    "<li><b>2페이즈부터</b> 박자마다 원반</li>" +
    '<li class="dance">5콤보 이상이면 빨강·금색 보너스 원반</li>';
  var rot = document.querySelector(".rotate-tip");
  if (rot) rot.innerHTML = "세로는 위 영상 · 아래 원반판, <b>가로로</b> 돌리면 좌우로 나뉘어요!";
  if (how) how.innerHTML = "박자마다 생기는 <b>태극 원반</b>을 바깥 고리가 테두리에 닿는 순간 누르기! 빨강·금색 원반은 <b>꾹 누르고 있으면</b> 그림을 그려요.";
  if (how && PLAN && PLAN.half) how.innerHTML = "모든 고리가 <b>다 함께</b> 줄어들어요. 닫히는 순간 <b>아무 원반이나</b> 누르기! 빨강·금색 원반은 <b>꾹 누르고 있으면</b> 그림을 그려요.";

  // 리듬 연습(tutorial.html)을 아직 안 했으면: 시작 버튼 위에 연습판 안내 (끝나면 이 화면으로 돌아옴)
  var done = false; try { done = localStorage.getItem("gangsi.tut.rhythm") === "1"; } catch (e) {}
  var startBtn = document.getElementById("btn-start");
  if (!done && startBtn && startBtn.parentNode) {
    var card = document.createElement("a");
    card.href = "./tutorial.html?back=" + encodeURIComponent("." + location.pathname.replace(/^.*\//, "/") + location.search);
    card.textContent = "처음이라면? 리듬 연습 먼저 (1분)";
    card.style.cssText = "display:block;margin:6px auto 10px;padding:11px 16px;max-width:320px;border-radius:12px;border:2px solid #ffd23f;background:rgba(255,210,63,0.14);color:#ffe9a8;font:900 15px sans-serif;text-align:center;text-decoration:none";
    // 대전 화면은 시작 버튼이 손 바꾸기와 한 줄(.bl-go)이라, 그 줄 위에 따로 놓는다 (안 그러면 시작 버튼이 찌그러짐)
    var row = startBtn.parentNode.classList.contains("bl-go") ? startBtn.parentNode : null;
    if (row) { card.style.margin = "0 0 8px"; card.style.maxWidth = "none"; row.parentNode.insertBefore(card, row); }
    else startBtn.parentNode.insertBefore(card, startBtn);
  }
})();
