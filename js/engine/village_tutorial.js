/**
 * 마을 튜토리얼 — 처음 마을에 온 사람에게 김이단이 화면 아래에서 하나씩 알려 줌 (직접 해 봐야 다음으로)
 * 1) 화면을 눌러 걷기 (2칸 이상 움직이면)  2) 오른쪽 아래 작은 지도 누르기 (전체 지도가 열리면)
 * 3) ! 영혼에게 말 걸기 (퀘스트 대화가 시작되면)  4) 정화 대결 · 리듬 연습 안내 → 끝
 * 첫 앨범(미미)이 아직 없으면: 3) 지도 표시 설명(알겠어)  4) 미미의 노래로 첫 앨범 (▶ 미미의 노래 · 리듬 연습 먼저 · 나중에)
 * 대화 · 메뉴 · 전체 지도가 열려 있으면 잠깐 숨김. 끝나거나 ✕ 를 누르면 localStorage "gangsi.tut.village" = 1.
 * minimap.js · pet_quest.js 뒤에 불러온다.
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  var ui = document.getElementById("village-ui");
  if (!R || !ui) return;
  var KEY = "gangsi.tut.village";
  try { if (localStorage.getItem(KEY) === "1" && !/[?&]tut=1\b/.test(location.search)) return; } catch (e) {}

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
    { t: "마을 튜토리얼 4/4 · 정화", h: "영혼이 남긴 노래로 <b>리듬 대결</b>을 해서 마음을 달래 주면 동료가 돼. 원반 누르기가 처음이면 연습판부터 해 봐!", end: true }
  ];
  // 아직 첫 앨범(미미)이 없으면: 3단계는 표시 설명만(알겠어로 넘김), 4단계는 미미의 노래로 첫 앨범 얻기
  var SONG = "./play.html?song=gravity_anchor", first = false;
  function firstTime() { var Rw = window.GangsiLab && window.GangsiLab.rewards; return !!(Rw && !Rw.has("mimi")); } // 보상 정보는 이 파일보다 늦게 준비될 수 있어 그때그때 확인
  function useFirst() {
    if (first || !firstTime()) return;
    first = true;
    STEPS[2] = { t: "마을 튜토리얼 3/4 · 지도 표시", h: "지도에서 <b class='y'>!</b> 는 새 이야기, <b class='b'>?</b> 는 다시 말 걸기, <b class='p'>✦</b> 는 찾을 물건이야. 금색 화살표가 다음에 갈 곳을 가리켜.", ok: true };
    STEPS[3] = { t: "마을 튜토리얼 4/4 · 첫 노래", h: "먼저 <b>미미의 노래 「Gravity Anchor」</b>를 C 등급 이상으로 깨 봐. <b>첫 앨범</b>을 얻고 미미가 동료가 돼!", first: true, end: true };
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
      var g = document.createElement("a"); g.className = "vt-btn"; g.href = SONG; g.textContent = "▶ 미미의 노래"; g.addEventListener("click", function () { finish(true); });
      var pr = document.createElement("a"); pr.className = "vt-btn sub"; pr.href = "./tutorial.html?back=" + encodeURIComponent(SONG); pr.textContent = "리듬 연습 먼저"; pr.addEventListener("click", function () { finish(true); });
      var lt = document.createElement("button"); lt.type = "button"; lt.className = "vt-btn sub"; lt.textContent = "나중에"; lt.addEventListener("click", function () { finish(); });
      btns.appendChild(g); btns.appendChild(pr); btns.appendChild(lt);
    } else if (s.end) {
      var a = document.createElement("a"); a.className = "vt-btn"; a.href = "./tutorial.html"; a.textContent = "리듬 연습"; a.addEventListener("click", function () { finish(true); });
      var b = document.createElement("button"); b.type = "button"; b.className = "vt-btn sub"; b.textContent = "알겠어"; b.addEventListener("click", function () { finish(); });
      btns.appendChild(a); btns.appendChild(b);
    }
    if (hinted) hinted.classList.remove("vt-hint");
    hinted = s.hint ? document.querySelector(s.hint) : null;
    if (hinted) hinted.classList.add("vt-hint");
  }
  function finish(keep) {
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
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
      if (cur < 0) { if (ui.classList.contains("hidden") || info.col < 0) return; start = { c: info.col, r: info.row }; show(0); }
      if (cur === 0 && Math.abs(info.col - start.c) + Math.abs(info.row - start.r) >= 2) show(1);
      else if (cur === 1 && mm && mm.isOpen()) show(2);
      else if (cur === 2 && !first) {
        if (Q && Q.talking()) talked = true;
        else if (talked || !(Q && Q.targets && Q.targets().length)) show(3);
      }
      box.classList.toggle("hidden", busy(info));
    } catch (e) {}
  };
})();
