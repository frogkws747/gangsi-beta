/**
 * 손맛 진동 — 세 가지가 손으로 구별되게
 *   슬라이드: 아주 가벼운 "톡톡톡" → 끝이 다가올수록 빨라짐 (5~10ms 짧은 톡)
 *   성공: 짧고 단단한 "딱!" — PERFECT 는 "타-탕!" 두 번 (뒤가 더 셈)
 *   미스: 길고 둔한 "부-우웅" (성공보다 훨씬 김)
 * - 시간(손 뗄 박까지 남은 시간)과 거리(그은 길이 / 획 길이) 중 더 가까운 쪽 기준
 * - 짧은 단획(다단히트)은 맞을 때 진동만 (연속 진동은 너무 잦아서 뺌)
 * - 안드로이드 크롬 등 navigator.vibrate 가 되는 폰에서만. 아이폰 웹은 진동을 지원하지 않음
 * - 설정의 진동 끄기(L.settings.vibrate)를 따름
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  // 성공·미스 진동 패턴 (stage_main 이 판정 때 가져다 씀)
  S.haptic = {
    hit: function (grade, combo) {
      var c = Math.min(1.3, combo || 1);
      if (grade === "PERFECT") return [Math.round(12 * c), 28, Math.round(38 * c)]; // 타-탕!
      if (grade === "GREAT") return [Math.round(28 * c)];                          // 딱!
      return [18];                                                                  // 톡
    },
    miss: function () { return [90, 45, 150]; }                                     // 부-우웅
  };
  if (!navigator.vibrate) return;
  var next = 0, lastNote = null;

  function frame(now) {
    requestAnimationFrame(frame);
    if (!L.settings.vibrate) return;
    var D = S.debug;
    if (!D || !D.getDrawing || D.getMode() !== "playing") return;
    var d = D.getDrawing();
    if (!d) { lastNote = null; return; }
    var n = d.note, B = 60 / ((S.SONG && S.SONG.bpm) || 120);
    if (n.t1 - n.t0 <= B * 0.75) return; // 단획은 빼기
    if (n !== lastNote) { lastNote = n; next = now + 60; }
    var st = L.STROKES[n.strokeId];
    var byTime = 1 - (n.t1 - D.songTime()) / B;                                  // 마지막 1박 동안 0 → 1
    var byLen = (L.pathLength(d.tracker.points) / Math.max(1, L.pathLength(st.path)) - 0.6) / 0.4; // 60% 넘게 그으면 0 → 1
    var k = Math.max(0, Math.min(1, Math.max(byTime, byLen)));
    if (k <= 0 || now < next) return;
    try { navigator.vibrate(Math.round(5 + 5 * k)); } catch (err) {} // 슬라이드는 가볍게 톡톡
    next = now + (150 - 112 * k); // 150ms 간격 → 38ms 간격으로 점점 빨라짐
  }
  requestAnimationFrame(frame);
})();
