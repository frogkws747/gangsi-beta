/**
 * 시간 바꾸기 (map_time) — 마을·산 필드 오른쪽 위 버튼으로 아침 → 점심 → 저녁 → 밤 → 아침…
 * 누르면 하늘이 1.6초 동안 다음 시간대로 스르륵 흘러가고, 그 시간에 멈춘다(map_fx.setTime).
 * 나비 강시처럼 "밤에만 나오는" 것들은 isNight() 로 확인한다.
 * map_fx.js 뒤에 불러온다.
 */
(function () {
  var M = window.Moshan;
  var FX = M && M.engine && M.engine.mapFx;
  var R = M && M.engine && M.engine.mapRenderer;
  if (!FX || !R) return;

  // 하루(0~1) 안의 자리: map_fx 의 하늘 색과 맞춘 값
  var SLOTS = [
    { id: "morning", name: "아침", icon: "", p: 0.93, say: "아침 · 사람들이 거리로 나왔어요. 원귀는 숨었어요. (시간 버튼을 누를 때마다 아침 → 점심 → 저녁 → 밤)" },
    { id: "noon", name: "점심", icon: "", p: 0.15, say: "점심 · 사람들과 이야기하기 좋은 시간이에요. 원귀는 밤에만 나와요." },
    { id: "evening", name: "저녁", icon: "", p: 0.4, say: "저녁 · 해가 지고 있어요. 한 번 더 누르면 밤이에요." },
    { id: "night", name: "밤", icon: "", p: 0.65, say: "밤 · 원귀와 밤에만 나오는 영혼이 나타나요! 사람들은 집으로 돌아갔어요." }
  ];
  function isNightAt(p) { return p >= 0.5 && p <= 0.86; }
  function slotOf(p) {
    if (isNightAt(p)) return 3;
    if (p >= 0.3 && p < 0.5) return 2;
    if (p > 0.86 || p < 0.04) return 0;
    return 1;
  }

  var ui = document.getElementById("village-ui");
  var btn = null;
  if (ui) {
    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "v-btn v-time";
    btn.setAttribute("aria-label", "시간대 바꾸기");
    ui.appendChild(btn);
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      next();
    });
  }

  var tween = null; // { from, to, t }
  function next() {
    var now = FX.getTime();
    var cur = tween ? SLOTS.indexOf(tween.slot) : slotOf(now);
    var slot = SLOTS[(cur + 1) % SLOTS.length];
    var to = slot.p;
    if (to <= now) to += 1; // 늘 앞으로(해가 지는 쪽으로) 흘러가게
    tween = { from: now, to: to, t: 0, slot: slot };
    label(slot);
    if (R.toast && slot.say) R.toast(slot.say); // 시간대마다 무엇이 달라지는지 한 줄 설명
    try { var sfx = window.GangsiLab && window.GangsiLab.sfx; if (sfx && sfx.tick) sfx.tick(slot === SLOTS[3] ? 0 : 6); } catch (err) {}
  }
  function label(slot) {
    if (btn) btn.textContent = slot.name + " ▸"; // ▸ : 누르면 다음 시간으로
  }

  var shown = -1;
  var baseRender = R.render;
  R.render = function (ctx, dt) {
    if (tween) {
      tween.t = Math.min(1, tween.t + (dt || 0.016) / 1.6);
      var k = tween.t * tween.t * (3 - 2 * tween.t);
      FX.setTime((tween.from + (tween.to - tween.from) * k) % 1);
      if (tween.t >= 1) { FX.setTime(tween.slot.p); tween = null; }
    } else {
      var s = slotOf(FX.getTime());
      if (s !== shown) { shown = s; label(SLOTS[s]); }
    }
    baseRender(ctx, dt);
  };

  M.engine.mapTime = {
    isNight: function () { return isNightAt(FX.getTime()); },
    slot: function () { return SLOTS[slotOf(FX.getTime())].id; },
    next: next,
    // 테스트용: 바로 그 시간대로 ("morning" | "noon" | "evening" | "night")
    set: function (id) {
      for (var i = 0; i < SLOTS.length; i++) if (SLOTS[i].id === id) { tween = null; FX.setTime(SLOTS[i].p); shown = -1; }
    }
  };
})();
