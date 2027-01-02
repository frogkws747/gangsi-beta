/**
 * 명상수련 스킬 고르기 (hunt_pick) — 깨달음은 쌓이기만 하고, 내가 열 때만 화면이 멈추고 카드가 나옴
 * - 여는 법: Q 또는 왼쪽 위 작은 「스킬 n」 표시. 쌓인 만큼 이어서 고름 · Q / Esc / 「나중에 고르기」 = 남겨 두고 싸우러
 * - 나중에 고르기로 닫아도 나왔던 카드 세 장은 그대로 (닫았다 열어서 다시 뽑기 없음)
 * - 고르기: 1 · 2 · 3 = 바로 고름 / WASD · 방향키로 짚고 스페이스(J · K · Enter)로 고름
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, $ = function (id) { return document.getElementById(id); }, chip = $("btn-cards"), KEY = "gangsi_pick_seen";
  var cardAt = 0, cardOn = -1, shown = "", STEP = { KeyA: -1, KeyW: -1, ArrowLeft: -1, ArrowUp: -1, KeyD: 1, KeyS: 1, ArrowRight: 1, ArrowDown: 1 }, OK = { Space: 1, KeyJ: 1, KeyK: 1, Enter: 1, NumpadEnter: 1 }, seen = false;
  try { seen = window.localStorage.getItem(KEY) === "1"; } catch (e) {}

  function open() {
    var W = H.W; if (!W || !W.due && !W.gift.length || W.over || H.state !== "play" && H.state !== "card") return;
    if (!seen) { seen = true; try { window.localStorage.setItem(KEY, "1"); } catch (e) {} }
    var gift = W.gift[0]; if (!gift) W.hand = W.hand || H.arts.cards(); chip.classList.add("hidden"); shown = "";
    if (H.state !== "card") H.hold("card", "card-screen");
    $("card-title").textContent = gift ? "서낭당의 축복" : "스킬 고르기 · " + W.due + "번 남음"; var sl = H.cards.slots(); $("card-slots").textContent = gift ? "하나를 고르면 바로 시작돼요" : "공격 " + sl[0] + "/" + X.SLOTS + " · 패시브 " + sl[1] + "/" + X.SLOTS;
    $("card-list").innerHTML = ""; cardAt = performance.now(); cardOn = -1;
    (gift || W.hand).forEach(function (c, i) {
      var b = document.createElement("button"); b.className = "ht-card" + (c.kind === "evo" ? " evo" : ""); if (c.g !== undefined && !(c.fresh && c.kind === "art")) { b.style.setProperty("--g", X.CARD[c.g].c); b.classList.add("g"); }
      if (c.c) { b.style.setProperty("--g", c.c); b.classList.add("g"); }
      b.innerHTML = "<i>" + c.tag + "</i><b><u>" + (i + 1) + "</u>" + c.name + "</b><span>" + c.desc + "</span>" + (c.hint ? "<em>" + c.hint + "</em>" : "") + (c.art ? '<img class="ht-cardart" alt="" src="./assets/pixel/' + c.art + '.webp?v=2" />' : "");
      b.onclick = function () { if (performance.now() - cardAt < 350 || H.state !== "card") return; H.sfx.pick(); if (gift) { W.gift.shift(); H.shrine.take(c); } else { H.arts.pick(c); W.hand = null; W.due--; } if (W.due || W.gift.length) open(); else H.go(); }; // 박자 누르던 손에 잘못 눌리지 않게
      $("card-list").appendChild(b);
    });
  }
  function close() { if (H.state === "card" && performance.now() - cardAt >= 200) H.go(); }

  // 싸우는 동안 매 프레임: 고를 것이 있을 때만 작은 표시 (바뀔 때만 손댐)
  function show() {
    var W = H.W, gift = W.gift.length, n = W.over ? 0 : W.due + gift, k = window.GangsiFit ? window.GangsiFit.k : 1, s = n + "|" + k + seen + gift;
    if (s === shown) return;
    if (n && n !== parseInt(shown, 10)) { chip.classList.remove("new"); void chip.offsetWidth; chip.classList.add("new"); }
    shown = s; chip.classList.toggle("hidden", !n); chip.style.setProperty("--k", k);
    chip.innerHTML = "<kbd>Q</kbd>" + (gift ? "축복 <b>" + gift + "</b>" + (H.W.due ? "·스킬 <b>" + H.W.due + "</b>" : "") : (seen ? "스킬 " : "스킬 고르기 ") + "<b>" + n + "</b>");
  }
  chip.onclick = open; $("btn-later").onclick = close;
  window.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyQ") { if (!e.repeat) { if (H.state === "play") open(); else close(); } return; }
    if (H.state !== "card") return;
    if (e.code === "Escape") { close(); return; }
    // 박자를 치던 스페이스에 잘못 골라지지 않게, 스페이스는 카드를 하나 짚은 다음에만 듣고 누른 채로 있던 키는 안 들음
    var L = $("card-list").children, num = /^(?:Digit|Numpad)([1-9])$/.exec(e.code), d = STEP[e.code]; if (!num && !d && !OK[e.code]) return;
    e.preventDefault(); if (e.repeat || performance.now() - cardAt < 350) return;
    if (num) { if (L[num[1] - 1]) L[num[1] - 1].click(); return; }
    if (d) { cardOn = cardOn < 0 ? (d > 0 ? 0 : L.length - 1) : (cardOn + d + L.length) % L.length; for (var i = 0; i < L.length; i++) L[i].classList.toggle("on", i === cardOn); L[cardOn].scrollIntoView({ block: "nearest" }); }
    else if (L[cardOn]) L[cardOn].click();
  });
  H.pick = { open: open, close: close, chip: show, hide: function () { chip.classList.add("hidden"); shown = ""; } };
})();
