/**
 * 마을 튜토리얼 — 처음 마을에 온 사람에게 김이단이 화면 아래에서 하나씩 알려 줌 (직접 해 봐야 다음으로)
 * 1) 화면을 눌러 걷기 (2칸 이상 움직이면)  2) 오른쪽 아래 작은 지도 누르기 (전체 지도가 열리면)
 * 3) ! 영혼에게 말 걸기 (퀘스트 대화가 시작되면)  4) 정화 대결 · 리듬 연습 안내 → 끝
 * 첫 앨범(미미)이 아직 없으면: 3) 지도 표시 설명(알겠어)  4) 당산나무 아래 아기 강시(미미 퀘스트)에게 가 보기 (알겠어 · 리듬 연습 먼저)
 * 대화 · 메뉴 · 전체 지도가 열려 있으면 잠깐 숨김. 한 번 걸었거나 ✕ 를 누르면 localStorage "gangsi.tut.village" = 1 → 다음에 마을에 올 때부터 안 나옴.
 * minimap.js · pet_quest.js 뒤에 불러온다.
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  var ui = document.getElementById("village-ui");
  if (!R || !ui) return;
  var KEY = "gangsi.tut.village";
  var AGAIN = /[?&]tut=1\b/.test(location.search); // 주소에 ?tut=1 이면 언제든 다시 보기
  try { if (localStorage.getItem(KEY) === "1" && !AGAIN) return; } catch (e) {}

  var box = document.createElement("div"); box.className = "vt-coach hidden";
  box.innerHTML = '<img class="vt-face" src="./assets/chars/kim_idan_portrait.webp?v=1" alt="김이단" />' +
    '<div class="vt-body"><p class="vt-step"></p><p class="vt-text"></p><div class="vt-btns"></div></div>' +
    '<button type="button" class="vt-x" aria-label="튜토리얼 끄기">✕</button>';
  ui.appendChild(box);
  var stepEl = box.querySelector(".vt-step"), textEl = box.querySelector(".vt-text"), btns = box.querySelector(".vt-btns");
  ["pointerdown", "touchstart", "mousedown", "click"].forEach(function (ev) { box.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
  box.querySelector(".vt-x").addEventListener("click", function () { finish(); });

  var STEPS = [
    { t: "마을 튜토리얼 1/4 · 걷기", h: "나는 김이단. 가고 싶은 곳을 <b>화면에서 누르면</b> 그리로 걸어가. 한번 걸어 볼래?" },
    { t: "마을 튜토리얼 2/4 · 지도", h: "잘했어! <b>오른쪽 아래 작은 지도</b>를 눌러 봐. 모산 전체 지도가 펼쳐져.", hint: ".mm-wrap" },
    { t: "마을 튜토리얼 3/4 · 영혼 찾기", h: "지도에서 <b class='y'>!</b> 는 새 이야기, <b class='b'>?</b> 는 다시 말 걸기, <b class='p'>✦</b> 는 찾을 물건이야. 머리 위에 <b class='y'>!</b> 가 뜬 영혼을 찾아가 눌러서 말을 걸어 봐." },
    { t: "마을 튜토리얼 4/4 · 정화", h: "영혼의 마음에서 들리는 가락에 맞춰 <b>정화의 부적</b>을 끝까지 그려 주면 동료가 돼. 원반 누르기가 처음이면 연습판부터 해 봐!", end: true }
  ];
  // 아직 미미가 없으면: 3단계는 표시 설명만(알겠어로 넘김), 4단계는 당산나무 아래 미미 퀘스트로 안내
  var first = false;
  function firstTime() { var Rw = window.GangsiLab && window.GangsiLab.rewards; return !!(Rw && !Rw.has("mimi")); } // 보상 정보는 이 파일보다 늦게 준비될 수 있어 그때그때 확인
  function useFirst() {
    if (first || !firstTime()) return;
    first = true;
    STEPS[2] = { t: "마을 튜토리얼 3/4 · 지도 표시", h: "지도에서 <b class='y'>!</b> 는 새 이야기, <b class='b'>?</b> 는 다시 말 걸기, <b class='p'>✦</b> 는 찾을 물건이야. 금색 화살표가 다음에 갈 곳을 가리켜.", ok: true };
    STEPS[3] = { t: "마을 튜토리얼 4/4 · 첫 만남", h: "마을 왼쪽 위 <b>당산나무</b> 아래에서 누군가 울고 있어. <b>금색 화살표</b>를 따라가서 눌러 말을 걸어 봐.", first: true, end: true };
  }
  var cur = -1, start = null, talked = false, hinted = null;

  function show(i) {
    if (i >= 2) useFirst();
    cur = i; var s = STEPS[i];
    stepEl.textContent = s.t; textEl.innerHTML = s.h; btns.innerHTML = "";
    if (s.ok) {
      var k = document.createElement("button"); k.type = "button"; k.className = "vt-btn"; k.textContent = "알겠어";
      k.addEventListener("click", function () { show(3); }); btns.appendChild(k);
    }
    if (s.first) {
      var lt = document.createElement("button"); lt.type = "button"; lt.className = "vt-btn"; lt.textContent = "알겠어"; lt.addEventListener("click", function () { finish(); });
      var pr = document.createElement("a"); pr.className = "vt-btn sub"; pr.href = "./tutorial.html"; pr.textContent = "리듬 연습 먼저"; pr.addEventListener("click", function () { finish(true); });
      btns.appendChild(lt); btns.appendChild(pr);
    } else if (s.end) {
      var a = document.createElement("a"); a.className = "vt-btn"; a.href = "./tutorial.html"; a.textContent = "리듬 연습"; a.addEventListener("click", function () { finish(true); });
      var b = document.createElement("button"); b.type = "button"; b.className = "vt-btn sub"; b.textContent = "알겠어"; b.addEventListener("click", function () { finish(); });
      btns.appendChild(a); btns.appendChild(b);
    }
    if (hinted) hinted.classList.remove("vt-hint");
    hinted = s.hint ? document.querySelector(s.hint) : null;
    if (hinted) hinted.classList.add("vt-hint");
  }
  function seen() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }
  function finish(keep) {
    seen();
    if (hinted) hinted.classList.remove("vt-hint");
    cur = 99; if (!keep) box.remove(); else box.classList.add("hidden");
  }

  function busy(info) {
    var Q = M.engine.petQuest, mm = M.engine.minimap;
    return ui.classList.contains("hidden") || info.dialogOpen || (Q && Q.talking()) || (mm && mm.isOpen()) ||
      !!document.querySelector(".vm.on");
  }
  var acc = 0, baseRender = R.render;
  R.render = function (ctx, dt) {
    baseRender(ctx, dt);
    acc += dt || 0.016;
    if (acc < 0.12 || cur >= 99) return;
    acc = 0;
    try {
      var info = R.getInfo(), Q = M.engine.petQuest, mm = M.engine.minimap;
      if (cur < 0 && !AGAIN && window.GangsiLab.rewards && window.GangsiLab.rewards.has("mimi")) { finish(); return; } // 첫 이야기를 이미 깬 사람
      if (cur < 0) { if (ui.classList.contains("hidden") || info.col < 0) return; start = { c: info.col, r: info.row }; show(0); }
      if (cur === 0 && Math.abs(info.col - start.c) + Math.abs(info.row - start.r) >= 2) { seen(); show(1); }
      else if (cur === 1 && mm && mm.isOpen()) show(2);
      else if (cur === 2 && !first) {
        if (Q && Q.talking()) talked = true;
        else if (talked || !(Q && Q.targets && Q.targets().length)) show(3);
      }
      box.classList.toggle("hidden", busy(info));
    } catch (e) {}
  };
})();
