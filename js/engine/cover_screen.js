/**
 * 첫 화면(표지) — 「이단 퇴마사」 표지(수묵 태극)를 띄우고, 터치하면 메뉴(#title-screen)로 넘어간다.
 * - 첫 터치에서 오디오를 깨워(모바일 자동재생 제한) 바로 소리가 나게 한다.
 * - 짧은 '착!' 효과음 + 표지가 위로 빨려 들어가며 사라지는 연출.
 * - 한 번 넘긴 뒤 '처음으로'를 눌러도 표지는 다시 나오지 않는다(메뉴로 바로).
 */
(function () {
  var cover = document.getElementById("cover-screen");
  if (!cover) return;
  var leaving = false;

  function stampSfx() {
    var audio = window.Moshan.engine.audio;
    if (!audio || audio.isMuted()) return;
    var ctx = audio.getContext();
    if (!ctx) return;
    var now = ctx.currentTime + 0.01;
    // 북 '쿵' + 높은 '착'
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(150, now);
    o.frequency.exponentialRampToValueAtTime(45, now + 0.22);
    g.gain.setValueAtTime(0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.28);

    var o2 = ctx.createOscillator();
    var g2 = ctx.createGain();
    o2.type = "triangle";
    o2.frequency.setValueAtTime(1320, now);
    o2.frequency.exponentialRampToValueAtTime(660, now + 0.09);
    g2.gain.setValueAtTime(0.16, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    o2.connect(g2);
    g2.connect(ctx.destination);
    o2.start(now);
    o2.stop(now + 0.13);
  }

  function enter() {
    if (leaving) return;
    leaving = true;
    var audio = window.Moshan.engine.audio;
    if (audio) audio.unlock();
    stampSfx();
    if (navigator.vibrate) navigator.vibrate(18);
    cover.classList.add("leaving");
    window.setTimeout(function () {
      cover.classList.add("hidden");
    }, 520);
  }

  // 플레이 화면에서 메뉴/마을로 돌아올 때(?menu=1 · ?village=1)는 표지를 건너뛴다
  var q = window.location.search;
  if (/[?&](menu|village)=1/.test(q)) {
    cover.classList.add("hidden");
    return;
  }

  cover.addEventListener("pointerup", enter);
  cover.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") enter();
  });
})();
