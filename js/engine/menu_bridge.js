/**
 * 메뉴 ↔ 플레이 화면(play.html) 연결 + 음악 저장고(LP판 목록)
 * - ▶ 플레이: 아직 안 해본 다음 곡(스토리 순서)으로, 다 해봤으면 첫 곡으로 play.html 이동
 * - 음악 저장고: 앨범처럼 곡마다 LP판 (라벨 = 곡 주인 강시 얼굴). 누르면 판이 돌며 그 곡으로 이동
 *   ALL_OPEN = true (시험판): 안 해본 곡도 전부 꽂혀 있음(NEW). false 면 완주한 곡만
 * - ?village=1 : 라이벌전에서 돌아오면 마을을 열고 승패를 반영
 */
(function () {
  var L = window.GangsiLab;
  var S = L && L.stage;
  if (!S || !S.SONGS) return;

  function $(id) { return document.getElementById(id); }
  var ALL_OPEN = true; // 시험판: 모든 곡 해금

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function openOrder() { // 아직 안 열린 동료 곡(needReward)은 빼고
    return (S.SONG_ORDER || Object.keys(S.SONGS)).filter(function (id) { return !L.rewards || !L.rewards.songOpen || L.rewards.songOpen(id); });
  }
  function nextSong() {
    var order = openOrder();
    for (var i = 0; i < order.length; i++) {
      if (!L.records.has(order[i])) return { song: S.SONGS[order[i]], fresh: true };
    }
    return { song: S.SONGS[order[0]], fresh: false };
  }

  function go(songId, extra) {
    window.location.href = "./play.html?song=" + encodeURIComponent(songId) + (extra || "");
  }

  function renderPlay() {
    var n = nextSong();
    var btn = $("btn-play");
    var desc = $("play-desc");
    if (!btn) return;
    if (!n.song) { // 아직 열린 곡이 없음 (미미를 만나기 전) → 마을로
      btn.textContent = "▶ 마을에서 첫 노래 찾기";
      if (desc) desc.textContent = "당산나무 아래 아기 강시를 만나면 첫 앨범이 열려요";
      btn.onclick = function () { $("btn-village").click(); };
      return;
    }
    btn.textContent = n.fresh ? "▶ 플레이 — 새 곡 「" + n.song.title + "」" : "▶ 플레이 — 「" + n.song.title + "」 다시";
    if (desc) {
      desc.textContent = n.fresh
        ? "끝까지 플레이하면 음악 저장고에 LP판으로 꽂혀요"
        : "모든 곡을 해봤어요! 저장고에서 골라서 다시 할 수 있어요";
    }
    btn.onclick = function () {
      if (window.Moshan.engine.openSongSelect) window.Moshan.engine.openSongSelect(n.song.id); // 곡 고르기 화면 (그 곡부터)
      else go(n.song.id);
    };
  }

  function renderShelf() {
    var box = $("record-shelf");
    if (!box) return;
    var list = L.records.list().filter(function (r) { return S.SONGS[r.id]; });
    if (ALL_OPEN) {
      // 곡 순서(앨범 순서)대로, 안 해본 곡은 NEW 판으로
      var rec = {};
      list.forEach(function (r) { rec[r.id] = r; });
      list = openOrder().map(function (id) {
        var s = S.SONGS[id];
        return rec[id] || { id: id, title: s.title, bpm: s.bpm, lpColor: s.lpColor || "#ffd457", plays: 0, fresh: true };
      });
    }
    if ($("shelf-count")) $("shelf-count").textContent = list.length ? list.length + "장" + (ALL_OPEN ? " · 시험판 전곡 해금" : "") : "";
    if (!list.length) {
      box.innerHTML = '<p class="shelf-empty">아직 비어 있어요. 곡을 끝까지 플레이하면 LP판이 꽂혀요</p>';
      return;
    }
    // 작은 LP 줄 하나 → 누르면 곡 고르기 화면 (곡 하나씩 카드, 위아래 스와이프)
    if (window.Moshan.engine.openSongSelect) {
      box.innerHTML = '<button type="button" class="shelf-open"><span class="mini">' + list.map(function (r) {
        var o = (S.SONGS[r.id] || {}).owner;
        return '<span style="background-color:' + esc(r.lpColor) + (o ? ";background-image:url(./assets/chars/" + esc(o) + "_portrait.webp?v=" + ((S.SONGS[r.id] || {}).ownerVer || 1) + ")" : "") + '"></span>';
      }).join("") + "</span><b>곡 고르기</b><small>위아래로 넘기며 골라요 ›</small></button>";
      box.querySelector(".shelf-open").addEventListener("click", function () { window.Moshan.engine.openSongSelect(); });
      return;
    }
    var html = "";
    list.forEach(function (r) {
      var s = S.SONGS[r.id] || {};
      var face = s.owner ? ";background-image:url(./assets/chars/" + esc(s.owner) + "_portrait.webp?v=" + (s.ownerVer || 1) + ")" : "";
      html +=
        '<button type="button" class="lp' + (r.fresh ? " fresh" : "") + '" data-song="' + esc(r.id) + '">' +
        '<span class="lp-disc"><span class="lp-label' + (face ? " face" : "") + '" style="background-color:' + esc(r.lpColor) + face + '"></span></span>' +
        '<span class="lp-info">' +
        '<b class="lp-title">' + esc(r.title) + "</b>" +
        '<span class="lp-meta">' + (s.ownerName ? "" + esc(s.ownerName) + "의 마음 · " : "") + esc(r.bpm) + " BPM" +
        (r.fresh ? "" : " · " + esc(r.plays) + "회") + "</span>" +
        "</span>" +
        (r.fresh ? '<span class="lp-rank lp-new">NEW</span>'
          : '<span class="lp-rank rank-' + esc(r.bestRank) + '">' + esc(r.bestRank) + (r.fullCombo ? "<small>FC</small>" : "") + "</span>") +
        "</button>";
    });
    box.innerHTML = html;
    box.querySelectorAll(".lp").forEach(function (el) {
      el.addEventListener("click", function () {
        if (el.classList.contains("spinning")) return;
        el.classList.add("spinning");
        var id = el.getAttribute("data-song");
        window.setTimeout(function () { go(id); }, 650);
      });
    });
  }

  // 펫 칸: 첫 앨범 보상 미미 (잠김 / 얻음)
  function renderPet() {
    var shelf = $("record-shelf");
    if (!shelf || !L.rewards) return;
    L.rewards.check();
    var card = $("pet-card");
    if (!card) {
      card = document.createElement("div");
      card.id = "pet-card";
      shelf.parentNode.insertBefore(card, shelf);
    }
    var info = L.REWARD_INFO.mimi;
    var got = L.rewards.has("mimi");
    var gold = L.rewards.has("mimi_gold");
    var wearing = L.rewards.mimiSkin ? L.rewards.mimiSkin() : "mimi";
    var img = wearing === "mimi_gold" ? L.REWARD_INFO.mimi_gold.img : info.img;
    card.className = "pet-card" + (got ? " got" : " locked") + (wearing === "mimi_gold" ? " gold" : "");
    card.innerHTML = '<img src="' + esc(img) + '" alt="">' +
      "<span><b>" + (got ? "" + esc(info.name) + " 함께하는 중" : "첫 퀘스트 · ???") + "</b>" +
      "<small>" + (got ? (gold ? "황금 옷 획득!" : "마을에서 졸졸 따라다녀요 · Gravity Anchor S랭크면 황금 옷!") : "마을 왼쪽 위 당산나무 아래에서 만나요") + "</small></span>" +
      (gold ? '<button class="pet-skin" type="button">' + (wearing === "mimi_gold" ? "기본 옷" : "황금 옷") + "</button>" : "");
    var sb = card.querySelector(".pet-skin");
    if (sb) sb.addEventListener("click", function () { L.rewards.toggleMimiSkin(); renderPet(); });
  }

  renderPlay();
  renderShelf();
  renderPet();
  // 마을에서 동료 앨범을 얻었을 때(pet_quest.js) 목록 새로고침
  window.Moshan.engine.refreshMenu = function () { renderPlay(); renderShelf(); renderPet(); };
  // 다른 탭/뒤로가기로 돌아왔을 때 목록 새로고침
  window.addEventListener("pageshow", function () {
    renderPlay();
    renderShelf();
    renderPet();
    document.querySelectorAll(".lp.spinning").forEach(function (el) { el.classList.remove("spinning"); });
  });

  // 마을 라이벌전에서 돌아옴
  var params = new URLSearchParams(window.location.search);
  if (params.get("village") === "1") {
    var result = null;
    try {
      result = window.localStorage.getItem("gangsi_rival_return");
      window.localStorage.removeItem("gangsi_rival_return");
    } catch (err) {}
    var vbtn = $("btn-village");
    if (vbtn) vbtn.click();
    var map = window.Moshan && window.Moshan.engine.mapRenderer;
    if (result && map && map.finishRival) map.finishRival(result === "win" ? "win" : "lose");
    // 한 번 이긴 백도사는 다시 도전하지 않음 (배틀에서 이기면 battle_main.js 가 적어 둠)
    var beat = false;
    try { beat = window.localStorage.getItem("gangsi_rival_cleared") === "1"; } catch (err) {}
    if (beat && map && map.clearRival) map.clearRival();
  }

  // 마을 라이벌전 → 부적 대전(battle.html) 첫 배틀 (app.js 의 startRivalBattle 이 부른다)
  window.Moshan.engine.startRivalPlay = function () {
    window.location.href = "./battle.html?from=village";
  };
})();
