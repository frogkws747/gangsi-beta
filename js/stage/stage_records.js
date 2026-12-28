/**
 * 음악 저장고 — 끝까지 한 번 플레이한 곡을 LP판처럼 모아 두는 기록 (localStorage)
 * - L.records.add(song, result): 완주하면 등록/갱신 (최고 등급·정확도·플레이 횟수·마지막 플레이)
 * - L.records.list(): 최근에 한 곡부터 정렬된 목록
 * - L.records.has(songId)
 * - L.albums: 앨범 목록. 앨범의 곡을 모두 C 등급 이상으로 깨면 보상(펫 등)을 준다.
 * - L.rewards.has("mimi") / L.rewards.check(): 새로 얻은 보상 id 목록 (주소에 ?mimi=1 이면 시험용으로 바로 받음)
 * - 미미 황금 옷: Gravity Anchor 를 S 랭크로 깨면 (시험: ?mimigold=1). L.rewards.mimiSkin() = 지금 입은 옷 그림 이름
 */
(function () {
  var L = (window.GangsiLab = window.GangsiLab || {});
  var KEY = "gangsi_record_shelf_v1";
  var RANK_ORDER = { S: 5, A: 4, B: 3, C: 2, D: 1 };

  function load() {
    try {
      var data = JSON.parse(window.localStorage.getItem(KEY) || "{}");
      return data && typeof data === "object" ? data : {};
    } catch (err) {
      return {};
    }
  }

  function save(data) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
    } catch (err) {}
  }

  L.records = {
    add: function (song, result) {
      if (!song || !song.id) return null;
      var data = load();
      var r = data[song.id] || { id: song.id, plays: 0, bestAcc: 0, bestRank: "D", fullCombo: false };
      r.title = song.title;
      r.artist = song.artist || "";
      r.bpm = song.bpm;
      r.lpColor = song.lpColor || "#ffd457";
      r.plays += 1;
      r.lastPlayed = Date.now();
      if (result) {
        if ((result.acc || 0) > r.bestAcc) r.bestAcc = result.acc;
        if ((RANK_ORDER[result.rank] || 0) > (RANK_ORDER[r.bestRank] || 0)) r.bestRank = result.rank;
        if (result.fullCombo) r.fullCombo = true;
      }
      data[song.id] = r;
      save(data);
      return r;
    },
    list: function () {
      var data = load();
      return Object.keys(data)
        .map(function (k) { return data[k]; })
        .sort(function (a, b) { return (b.lastPlayed || 0) - (a.lastPlayed || 0); });
    },
    has: function (songId) {
      return !!load()[songId];
    }
  };

  // ---------- 앨범 · 보상 ----------
  // 곡을 더 만들면 songs 에 곡 id 를 넣는다. 다 깨면 reward 를 받는다.
  L.albums = [
    // 첫 퀘스트(당산나무)를 끝내면 미미 + 앨범 2장(5년 전 · 5년 후)을 같이 얻음
    { id: "album_mom", title: "미미의 앨범 · 5년 전", songs: ["mimi_mom"], reward: "mimi" },
    { id: "album1", title: "미미의 앨범 · 5년 후", songs: ["gravity_anchor"], needReward: "mimi", goldReward: "mimi_gold" },
    // 펫 퀘스트로 동료가 생기면 그 동료의 앨범이 열린다 (pet_quest.js 가 rewards.give("pet_나비") 를 부름)
    { id: "album_nabi", title: "나비의 앨범", songs: ["nabi_sunday"], needReward: "pet_nabi" },
    { id: "album_riri", title: "리리의 앨범", songs: ["riri_picture"], needReward: "pet_riri" }, // 리리 퀘스트(pet_quest.js)
    // 유나 에피소드(pet_quest.js · 모산읍 시내 옥탑방 골목)를 끝내면 유나가 동료가 되고 이 앨범이 열린다
    { id: "album_yuna", title: "유나의 앨범", songs: ["yuna_top"], needReward: "yuna" },
    { id: "album_sora", title: "소라의 앨범", songs: ["sora_rail"], needReward: "pet_sora" }, // 소라 퀘스트(pet_quest.js · 중앙역 도심)
    // 화랑 퀘스트(quest_hwarang.js · 상업지구): 앨범 2장(기억을 잃기 전 · 지금)을 같이 얻음
    { id: "album_hwarang", title: "화랑의 앨범 · 그날", songs: ["hwarang_path"], needReward: "pet_hwarang" },
    { id: "album_hwarang2", title: "화랑의 앨범 · 지금", songs: ["hwarang_siren"], needReward: "pet_hwarang" },
    { id: "album_pangpang", title: "팡팡의 앨범", songs: ["pangpang_floor"], needReward: "pet_pangpang" }, // 팡팡 퀘스트(quest_pangpang.js · 공장지대)
    { id: "album_gaksital", title: "하나의 앨범", songs: ["gaksital_smile"], needReward: "pet_gaksital" } // 각시탈 기억 찾기(quest_gaksital.js · 달빛동)
  ];
  L.REWARD_INFO = {
    mimi: { title: "앨범 2장 획득!", name: "아기 강시 미미", desc: "「엄마의 노래」(5년 전) · 「Gravity Anchor」(5년 후)를 얻었어요. 미미는 마을에서 졸졸 따라다니고 배틀에도 함께 나가요", img: "./assets/chars/mimi_portrait.webp?v=1" },
    yuna: { title: "유나가 함께해요!", name: "아이돌 강시 유나", desc: "부적 대전 동료 + 마을에서 졸졸 따라다녀요", img: "./assets/chars/yuna_portrait.webp?v=1" },
    pet_riri: { title: "새 앨범 획득!", name: "리리의 앨범", desc: "리리의 마음에서 읽어 낸 곡 「가질 수 없는 그림」이 곡 고르기에 열렸어요", img: "./assets/chars/riri_portrait.webp?v=2" },
    pet_sora: { title: "새 앨범 획득!", name: "소라의 앨범", desc: "소라의 마음에서 읽어 낸 곡 「레일 위 올라타」가 곡 고르기에 열렸어요", img: "./assets/chars/sora_portrait.webp?v=2" },
    pet_hwarang: { title: "앨범 2장 획득!", name: "화랑의 앨범", desc: "「좁은 길 끝에」(기억을 잃기 전) · 「도심의 사이렌」(지금)이 곡 고르기에 열렸어요", img: "./assets/chars/hwarang_portrait.webp?v=2" },
    pet_pangpang: { title: "새 앨범 획득!", name: "팡팡의 앨범", desc: "팡팡의 마음에서 읽어 낸 곡 「바닥을 깨워」가 곡 고르기에 열렸어요", img: "./assets/chars/pangpang_portrait.webp?v=2" },
    pet_gaksital: { title: "새 앨범 획득!", name: "하나의 앨범", desc: "각시탈 인형귀 하나의 마음에서 읽어 낸 곡 「웃지 않아도 돼」가 곡 고르기에 열렸어요", img: "./assets/chars/ev_gaksital_portrait.webp?v=1" },
    pet_nabi: { title: "새 앨범 획득!", name: "나비의 앨범", desc: "나비의 마음에서 읽어 낸 곡이 곡 고르기에 열렸어요", img: "./assets/chars/nabi_portrait.webp?v=1" },
    mimi_gold: { title: "S랭크 달성!", name: "미미 황금 옷", desc: "미미가 반짝이는 황금 옷으로 갈아입어요 (마을 · 배틀)", img: "./assets/chars/mimi_gold_portrait.webp?v=1" }
  };
  var RKEY = "gangsi_rewards_v1";
  function loadR() {
    try { return JSON.parse(window.localStorage.getItem(RKEY) || "{}") || {}; } catch (err) { return {}; }
  }
  function albumCleared(al, minRank) {
    var data = load();
    for (var i = 0; i < al.songs.length; i++) {
      var r = data[al.songs[i]];
      if (!r || (RANK_ORDER[r.bestRank] || 0) < RANK_ORDER[minRank || "C"]) return false;
    }
    return al.songs.length > 0;
  }
  L.rewards = {
    has: function (id) { return !!loadR()[id]; },
    // 퀘스트 등에서 보상을 바로 준다(이미 있으면 그대로). 새로 받았으면 true
    give: function (id) {
      var got = loadR();
      if (got[id]) return false;
      got[id] = { at: Date.now() };
      try { window.localStorage.setItem(RKEY, JSON.stringify(got)); } catch (err) {}
      return true;
    },
    // 이 곡이 열렸나: 곡에 needReward 가 있으면 그 보상(동료)을 얻어야 열림.
    // 테스트 서버(js/test_mode.js)에서만 전곡 열림 · ?pet=all 이면 동료 전부 (본섭에는 없음)
    allSongs: function () {
      if (!window.GANGSI_TEST) return false;
      if (/[?&]pet=all\b/.test(window.location.search)) ["yuna", "pet_nabi", "pet_riri", "pet_sora", "pet_hwarang", "pet_pangpang", "pet_gaksital"].forEach(function (id) { if (!L.rewards.has(id)) L.rewards.give(id); });
      return true;
    },
    songOpen: function (songId) {
      var s = L.stage && L.stage.SONGS && L.stage.SONGS[songId];
      if (!s || !s.needReward) return true;
      if (L.rewards.allSongs()) return true;
      return L.rewards.has(s.needReward);
    },
    albumCleared: function (albumId) {
      for (var i = 0; i < L.albums.length; i++) if (L.albums[i].id === albumId) return albumCleared(L.albums[i]);
      return false;
    },
    // 새로 깬 앨범의 보상을 저장하고, 새로 얻은 보상 id 들을 돌려준다
    check: function () {
      var got = loadR(), fresh = [];
      var test = /[?&]mimi=1\b/.test(window.location.search);
      var testGold = /[?&]mimigold=1\b/.test(window.location.search);
      for (var i = 0; i < L.albums.length; i++) {
        var al = L.albums[i];
        if (al.reward && !got[al.reward] && (albumCleared(al) || ((test || testGold) && al.reward === "mimi"))) {
          got[al.reward] = { at: Date.now(), album: al.id };
          fresh.push(al.reward);
        }
        // S 랭크 보상 (황금 옷)
        if (al.goldReward && !got[al.goldReward] && (albumCleared(al, "S") || (testGold && al.goldReward === "mimi_gold"))) {
          got[al.goldReward] = { at: Date.now(), album: al.id };
          fresh.push(al.goldReward);
        }
      }
      if (fresh.length) {
        try { window.localStorage.setItem(RKEY, JSON.stringify(got)); } catch (err) {}
      }
      return fresh;
    },
    // 미미가 지금 입은 옷: 황금 옷이 있으면 기본은 황금, 메뉴에서 바꿔 입을 수 있음
    mimiSkin: function () {
      if (!L.rewards.has("mimi_gold")) return "mimi";
      var pref = null;
      try { pref = window.localStorage.getItem("gangsi_mimi_skin"); } catch (err) {}
      return pref === "basic" ? "mimi" : "mimi_gold";
    },
    toggleMimiSkin: function () {
      var next = L.rewards.mimiSkin() === "mimi_gold" ? "basic" : "gold";
      try { window.localStorage.setItem("gangsi_mimi_skin", next); } catch (err) {}
      return L.rewards.mimiSkin();
    }
  };
})();
