/**
 * 곡 데이터 및 3단계 난이도 누적 채보 생성기 (v2 · 2단계)
 * - 모든 노트는 통합 segments 배열 사용: [{ segIndex, time, dir, hit, missed, judge }, ...]
 * - 앞쪽 추상 획으로 워밍업을 채우고 얼굴·후광 결정타 5획을 항상 곡 후반 클라이맥스에 배치해 반전감을 지킵니다.
 * - song.beatTimes 가 채워져 있으면 고정 BPM 계산 대신 실음원 비트 타임스탬프에 노트를 스냅합니다.
 * - song.audioUrl 이 비어 있으면 기존 고정 BPM 채보 + 합성 비트로 동작합니다.
 */
(function () {
  function classifyGesture(dirs) {
    if (dirs.length === 1) {
      if (dirs[0] === "dot") return "dot";
      if (dirs[0].length > 5) return "diagShort";
      return "short";
    }
    if (dirs.length === 2) {
      if (dirs[0] === dirs[1]) return "long";
      if (dirs[0].length > 5 || dirs[1].length > 5) return "diagBend";
      return "bend2";
    }
    return "bend3";
  }

  // 실음원 채보용 beatTimes 정리: 유한한 숫자만 오름차순으로 사용
  function sanitizeBeatTimes(raw) {
    if (!raw || !raw.length) return null;
    var list = [];
    for (var i = 0; i < raw.length; i++) {
      var t = Number(raw[i]);
      if (!isFinite(t) || t < 0) continue;
      if (list.length && t <= list[list.length - 1]) continue;
      list.push(t);
    }
    return list.length ? list : null;
  }

  // beatTimes 노트 시작 시각에 각 노트를 스냅 (모자라면 마지막 간격으로 이어 붙임)
  function snapNotesToBeatTimes(notes, beatTimes, beatSec) {
    var lastInterval = 0;
    if (beatTimes.length >= 2) {
      lastInterval = beatTimes[beatTimes.length - 1] - beatTimes[beatTimes.length - 2];
    }
    if (!(lastInterval > 0)) lastInterval = beatSec;

    var starts = [];
    for (var n = 0; n < notes.length; n++) {
      if (n < beatTimes.length) {
        starts.push(beatTimes[n]);
      } else {
        starts.push(starts[n - 1] + lastInterval);
      }
    }

    for (var i = 0; i < notes.length; i++) {
      var start = starts[i];
      var next = i + 1 < starts.length ? starts[i + 1] : start + lastInterval;
      var span = next - start;
      if (!(span > 0)) span = lastInterval;
      var segs = notes[i].segments;
      for (var s = 0; s < segs.length; s++) {
        if (s === 0) {
          segs[s].time = start;
        } else {
          // 꺾임 획은 박 간격 안쪽에 비례 배치 (박이 촘촘해도 앞뒤 획과 겹치지 않게)
          var frac = segs.length === 2 ? 0.42 : s === 1 ? 0.34 : 0.68;
          segs[s].time = start + span * frac;
        }
      }
    }
    return notes;
  }

  function buildChart(songId, bpm, diff) {
    var beatSec = 60 / bpm;
    var recipe = window.Moshan.data.brushArt.getRecipe(songId);
    var strokes = recipe.strokes;
    var notes = [];
    var songData = window.Moshan.data.songs ? window.Moshan.data.songs[songId] : null;
    var beatTimes = sanitizeBeatTimes(songData && songData.beatTimes);

    var cursorBeat = 2.0;
    var stepRestBeats = diff === "easy" ? 2.0 : diff === "normal" ? 1.5 : 1.0;
    var innerSegBeats = diff === "hard" ? 0.75 : 1.0;

    // 결정타 5획은 항상 끝부분에 두고 앞쪽 추상 획으로 약 25~27초 길이를 맞춤
    var headCount = Math.max(4, strokes.length - 5);
    var headStrokes = strokes.slice(0, headCount);
    var climaxStrokes = strokes.slice(headCount);
    var targetNotes = diff === "easy" ? 25 : diff === "normal" ? 24 : 27;
    var warmupNeeded = Math.max(0, targetNotes - strokes.length);
    var warmup = [];
    for (var w = 0; w < warmupNeeded; w++) {
      warmup.push(headStrokes[w % headStrokes.length]);
    }
    var sequence = warmup.concat(headStrokes, climaxStrokes);

    for (var i = 0; i < sequence.length; i++) {
      var sp = sequence[i];
      var dirs = sp[diff] || sp.easy;
      var gestureType = classifyGesture(dirs);

      var segOffsets = [0];
      var totalSpanBeats = 0;
      if (dirs.length === 1) {
        totalSpanBeats = stepRestBeats;
      } else if (dirs.length === 2) {
        segOffsets.push(innerSegBeats);
        totalSpanBeats = innerSegBeats + stepRestBeats;
      } else {
        var sStep = diff === "hard" ? 0.75 : 1.0;
        segOffsets.push(sStep);
        segOffsets.push(sStep * 2);
        totalSpanBeats = sStep * 2 + (diff === "hard" ? 1.25 : 1.5);
      }

      var segments = [];
      for (var s = 0; s < dirs.length; s++) {
        segments.push({
          segIndex: s,
          time: (cursorBeat + segOffsets[s]) * beatSec,
          dir: dirs[s],
          hit: false,
          missed: false,
          judge: null
        });
      }

      notes.push({
        id: i,
        strokeId: sp.id,
        cell: sp.cell,
        gestureType: gestureType,
        segments: segments,
        segIndex: 0,
        completed: false,
        failed: false
      });

      cursorBeat += totalSpanBeats;
    }

    if (beatTimes) {
      snapNotesToBeatTimes(notes, beatTimes, beatSec);
    }

    var lastNote = notes[notes.length - 1];
    var lastSegTime = lastNote.segments[lastNote.segments.length - 1].time;
    return {
      bpm: bpm,
      beatSec: beatSec,
      notes: notes,
      playEndTime: lastSegTime + 1.8 * beatSec,
      durationSec: lastSegTime + 1.8 * beatSec + 1.0
    };
  }

  window.Moshan.data.songs = {
    pig: {
      id: "pig",
      title: "탐욕 돼지",
      hanja: "貪慾豚",
      subtitle: "전당포 앞 엽전 냄새 맡다 깨어난 강시",
      bpm: 118,
      baseFreq: 196,
      audioUrl: "",
      audioStartOffsetSec: 0,
      beatTimes: [],
      sealText: ["탐욕", "돼지"],
      topSeal: "敕令",
      buildChart: function (diff) {
        return buildChart("pig", 118, diff);
      }
    },
    thumb: {
      id: "thumb",
      title: "합격 따봉",
      hanja: "合格拇",
      subtitle: "야근 30년 차 선배가 남긴 전설의 따봉 기운",
      bpm: 124,
      baseFreq: 220,
      audioUrl: "",
      audioStartOffsetSec: 0,
      beatTimes: [],
      sealText: ["합격", "따봉"],
      topSeal: "大吉",
      buildChart: function (diff) {
        return buildChart("thumb", 124, diff);
      }
    }
  };

  window.Moshan.data.jiangshis = [
    { name: "야근 강시", grade: "일반", robe: "#3e4c7a", hat: "#202430", skin: "#9eb89c", line: "오늘도 칼퇴 실패..." },
    { name: "컵라면 강시", grade: "고급", robe: "#7a3b3b", hat: "#2d1d1d", skin: "#a7c4a0", line: "3분 다 됐는데!" },
    { name: "코인 강시", grade: "희귀", robe: "#2c6b58", hat: "#182c26", skin: "#97bfae", line: "떡상 가즈아!" },
    { name: "트로트 강시", grade: "영웅", robe: "#6d3a7d", hat: "#271730", skin: "#b0c7b4", line: "쿵짝 쿵짝~" },
    { name: "금박 강시", grade: "레전더리", robe: "#9e721a", hat: "#3b2809", skin: "#c2d4a5", line: "어이 김선배!" }
  ];
})();
