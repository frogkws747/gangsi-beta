/**
 * 3페이즈 시험판 — 곡 구간표 · 채보 생성 (stage v1)
 * - 시간은 "초"가 아니라 "마디"로 적습니다. 마디 n 의 시작 = firstBeatSec + n × 4 × (60 / bpm)
 * - play 구간: 패턴(획 · 박자 수 · 쉬는 박)을 반복해 노트를 깔고, dance 구간: 노트 없이 강시 춤 영상
 * - Gravity Anchor 분석값: 120 BPM, 첫 박 0.11초, 28~32초·88~96초·114~120초에 소리가 빠지는 브레이크
 */
(function () {
  var L = window.GangsiLab;
  var S = (L.stage = L.stage || {});

  // 곡 끝: 노래는 잦아드는 여운(80~85마디)까지 연주하고 끝 → 완주 컷신(stage_ending.js).
  // 원귀 배틀은 절정(80마디)까지만: 서로의 공격 횟수(= 채보 수)가 예전과 같게. 명상수련은 배경음악이라 곡 전체
  var PAGE = /battle/.test(location.pathname) ? "battle" : /hunt/.test(location.pathname) ? "hunt" : "play";

  S.SONG = {
    id: "gravity_anchor",
    title: "Gravity Anchor",
    artist: "5년 후, 삼촌이라 부르며 툴툴대는 미미 · 이단 강시 사무소 OST",
    owner: "mimi", // 음악 저장고 LP 라벨 얼굴 (지금 = 5년 후 미미의 곡)
    ownerName: "5년 후 미미",
    needReward: "mimi", // 첫 퀘스트를 끝내면 「엄마의 노래」(stage_song_mimi.js)와 같이 열림
    cover: "./assets/stage/neon_bagua.jpg", // 곡 고르기 카드 배경
    preview: 62, // 곡 고르기 미리듣기 시작(초)
    lpColor: "#4a6cf0", // 음악 저장고 LP판 라벨 색
    url: "./assets/stage/gravity_anchor.mp3?v=2",
    // AI 로 나눈 음원: 드럼+보컬(항상) / 베이스+멜로디(내 연주 = 키음). 못 받으면 url 원곡으로
    stems: { backing: "./assets/stage/ga_backing.mp3", lead: "./assets/stage/ga_lead.mp3" },
    // 곡마다 바뀌는 플레이 배경(영상 mp4 / 그림 jpg). 몇 마디마다 네온처럼 꺼졌다 켜지며 번갈아 나옴
    backgrounds: ["./assets/stage/neon_dance.mp4?v=2", "./assets/stage/neon_bagua.jpg"],
    // 영상 클립(소리 없음). fit: cover = 화면 꽉 / contain = 가로 영상을 잘리지 않게
    clips: {
      solo: { src: "./assets/stage/jiangshi_solo.mp4?v=2", fit: "cover" },
      dance: { src: "./assets/stage/jiangshi_dance.mp4?v=2", fit: "cover" }
    },
    bpm: 120,
    firstBeatSec: 0.11,
    beatsPerBar: 4,
    endSec: { play: 173.1, battle: 162.1, hunt: 180.3 }[PAGE],
    sections: [
      { type: "play", phase: 1, name: "초기", fromBar: 0, toBar: 14, pattern: "p1", leadBeats: 4 },
      { type: "dance", name: "강시가… 박자를 탄다?!", fromBar: 14, toBar: 16, clip: "solo", startAt: 1.5 },
      { type: "play", phase: 2, name: "중기", fromBar: 16, toBar: 44, pattern: "p2", leadBeats: 2 },
      { type: "dance", name: "강시 댄스 타임!", fromBar: 44, toBar: 48, clip: "dance", startAt: 0 },
      { type: "play", phase: 2, name: "중기 후반", fromBar: 48, toBar: 57, pattern: "p2b", leadBeats: 2 },
      { type: "dance", name: "강시 들썩들썩!", fromBar: 57, toBar: 60, clip: "solo", startAt: 4 },
      { type: "play", phase: 3, name: "절정", fromBar: 60, toBar: 80, pattern: "p3", leadBeats: 2 },
      PAGE === "battle" ? { type: "dance", name: "마지막 판정!", fromBar: 80, toBar: 81 } : { type: "play", phase: 2, name: "여운", fromBar: 80, toBar: 85, pattern: "p2", leadBeats: 2 }
    ]
  };

  // 다단히트 러시: 짧은 단획 n개가 연달아 (from = 모양 속 몇 번째 자리부터)
  // 모양: scatter 판 여기저기 · ring 시계 방향 한 바퀴(모두 가운데로) · cross X 베기 · plus 좌우·위아래 십자
  // 리듬: even 박마다(반 박 긋고 반 박 쉼) · pair 두 번 치고 한 박 쉼 · triple 세 번 치고 한 박 쉼
  var RUSH_SHAPES = {
    scatter: null, // = L.DASHES
    ring: ["dash_ct", "dash_tr", "dash_mr", "dash_br", "dash_cb", "dash_bl", "dash_ml", "dash_tl"],
    cross: ["dash_tl", "dash_br", "dash_tr", "dash_bl"],
    plus: ["dash_ml", "dash_mr", "dash_ct", "dash_cb"]
  };
  var RUSH_BEAT = { even: 1, pair: 2, triple: 3 };
  S.RUSH = function (n, from, shape, rhythm) {
    var order = RUSH_SHAPES[shape] || L.DASHES, group = RUSH_BEAT[rhythm] || 1, out = [];
    for (var i = 0; i < n; i++) {
      var last = (i + 1) % group === 0 && group > 1;
      out.push([order[(i + (from || 0)) % order.length], 0.5, last ? 1.5 : 0.5]);
    }
    return out;
  };

  // [획 id, 획 박자 수, 다음 획까지 쉬는 박]
  S.PATTERNS = {
    p1: [["hline", 2, 2], ["vline", 2, 2], ["curve", 2, 2], ["giyeok", 2, 2]],
    p2: [["giyeok", 2, 2], ["vshape", 2, 2], ["digeut", 2, 2]].concat(S.RUSH(4, 0, "cross"), [["curve", 2, 2]], S.RUSH(3, 0, "plus", "triple")),
    p2b: [["curve", 2, 2], ["circle", 3, 1], ["vshape", 1, 1], ["hline", 1, 1]].concat(S.RUSH(6)),
    p3: S.RUSH(8).concat(S.RUSH(4, 0, "ring"), [["vshape", 1, 1], ["hline", 1, 1], ["digeut", 2, 2]], S.RUSH(6, 4), S.RUSH(4, 0, "cross", "pair"), [["giyeok", 1, 1]])
  };

  S.beatSec = function (song) {
    return 60 / song.bpm;
  };

  S.beatTime = function (song, beat) {
    return song.firstBeatSec + beat * S.beatSec(song);
  };

  S.barBeat = function (song, bar) {
    return bar * song.beatsPerBar;
  };

  // 구간·노트 목록 만들기
  S.buildChart = function (song) {
    var sections = [];
    var notes = [];
    var seed = 0;
    try { seed = parseInt(new URLSearchParams(window.location.search).get("seed"), 10) || 0; } catch (err) {}
    var rng = S.makeRng ? S.makeRng(seed) : Math.random;
    for (var i = 0; i < song.sections.length; i++) {
      var sec = song.sections[i];
      var b0 = S.barBeat(song, sec.fromBar);
      var b1 = S.barBeat(song, sec.toBar);
      var info = {
        index: i,
        type: sec.type,
        phase: sec.phase || 0,
        name: sec.name,
        startBeat: b0,
        endBeat: b1,
        t0: S.beatTime(song, b0),
        t1: Math.min(song.endSec, S.beatTime(song, b1)),
        noteCount: 0,
        clip: sec.clip || null,
        startAt: sec.startAt || 0,
        duck: sec.duck || 0
      };
      sections.push(info);
      if (sec.type !== "play") continue;

      // 음원 분석 지도가 있으면 박자 따라 랜덤 채보(stage_beats.js), 없으면 고정 패턴 반복
      var steps = S.autoSteps && !sec.fixed ? S.autoSteps(song, sec, b0, b1, rng) : null;
      if (!steps) {
        steps = [];
        var pat = S.PATTERNS[sec.pattern] || S.PATTERNS.p1;
        for (var cursor = b0 + (sec.leadBeats || 0), k = 0; ; k++) {
          var step = pat[k % pat.length];
          if (!L.STROKES[step[0]] || cursor + step[1] > b1) break;
          steps.push({ id: step[0], beat: cursor, beats: step[1] });
          cursor += step[1] + step[2];
        }
      }
      for (var j = 0; j < steps.length; j++) {
        var sp = steps[j];
        if (!L.STROKES[sp.id]) continue;
        notes.push({
          id: notes.length,
          strokeId: sp.id,
          section: i,
          phase: sec.phase,
          startBeat: sp.beat,
          endBeat: sp.beat + sp.beats,
          beats: sp.beats,
          t0: S.beatTime(song, sp.beat),
          t1: S.beatTime(song, sp.beat + sp.beats),
          state: "pending",
          result: null
        });
        info.noteCount++;
      }
    }
    return { sections: sections, notes: notes, endSec: song.endSec };
  };

  // ---------- 곡 목록 (곡을 더하면 여기에 S.SONGS.새곡id = {...} 로 등록) ----------
  S.SONGS = S.SONGS || {};
  S.SONGS[S.SONG.id] = S.SONG;
  S.SONG_ORDER = [S.SONG.id]; // 스토리 진행 순서(처음 할 곡부터)

  // play.html?song=곡id 로 들어오면 그 곡을 고른다
  try {
    var q = new URLSearchParams(window.location.search).get("song");
    if (q && S.SONGS[q]) S.SONG = S.SONGS[q];
  } catch (err) {}
})();
