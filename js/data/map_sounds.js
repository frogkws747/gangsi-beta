/**
 * 지도마다의 소리 (map_sounds) — 소리 만들기는 js/engine/sound_kit.js, 언제 낼지는 js/engine/village_sound.js
 * ground: 칸마다 밟는 바닥 · a 아스팔트 · p 젖은 길 · s 돌/보도 · d 흙 · g 풀 · r 벼/키 큰 풀 · w 나무다리 · '.' 못 가는 칸 (지도 그림에서 뽑음)
 * beds: 계속 깔리는 소리 { k 종류, v 크기, at [[칸,줄],…] 가까울수록 크게(없으면 어디서나), r 들리는 거리(칸), t 시간 }
 * shots: 가끔 나는 소리 { k, v, gap [짧으면, 길면] 초, at, r, t } · doors: 가까이 가면 한 번 나는 소리
 * t(시간): m 아침 · o 점심 · e 저녁 · n 밤 (없으면 늘)
 */
(function () {
  var DAYBIRD = [ // 낮 동네 새
    { k: "sparrow", v: 0.5, gap: [2.5, 7], t: "moe" }, { k: "magpie", v: 0.34, gap: [14, 32], t: "mo" } ];
  var NIGHT = [ { k: "scops", v: 0.4, gap: [9, 20], t: "n" } ];
  var MOUNT = [ // 산새
    { k: "warbler", v: 0.55, gap: [7, 15], t: "moe" }, { k: "tit", v: 0.5, gap: [3, 8], t: "moe" }, { k: "cuckoo", v: 0.5, gap: [12, 26], t: "mo" },
    { k: "sparrow", v: 0.35, gap: [6, 14], t: "m" }, { k: "scops", v: 0.55, gap: [6, 13], t: "n" }, { k: "owl", v: 0.6, gap: [13, 28], t: "n" } ];
  var CARS = { k: "car", v: 0.6, gap: [5, 13], t: "moe" }, LATECAR = { k: "car", v: 0.4, gap: [14, 30], t: "n" };
  function line(x0, y0, x1, y1) { var a = [], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), i; for (i = 0; i <= n; i++) a.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); return a; }

  window.GangsiMapSounds = {
    mosanVillage: {
      beds: [ { k: "wind", v: 0.25 }, { k: "rustle", v: 0.8, at: [[11, 20], [14, 20], [16, 18], [12, 24], [5, 31], [13, 31]], r: 6 },
        { k: "fall", v: 0.7, at: line(16, 1, 14, 9), r: 7 }, { k: "stream", v: 0.8, at: line(0, 28, 17, 26), r: 5 }, { k: "cricket", v: 0.3, t: "ne" } ],
      shots: DAYBIRD.concat(NIGHT, [ { k: "frog", v: 0.45, gap: [1.2, 5], at: [[12, 20], [16, 18], [16, 21]], r: 9, t: "en" }, { k: "bell", v: 0.35, gap: [6, 14], at: [[3, 5], [9, 3]], r: 6 },
        { k: "bubble", v: 0.5, gap: [0.5, 1.8], at: line(0, 28, 17, 26), r: 4 }, { k: "car", v: 0.35, gap: [25, 55], t: "moe" } ]),
      doors: [ { k: "store", v: 0.5, at: [12, 14], r: 1.6 } ] },
    mosanEdge: {
      beds: [ { k: "stream", v: 1, at: line(8.5, 0, 8.5, 31).concat(line(0, 13, 7, 12)), r: 7 }, { k: "wind", v: 0.2 }, { k: "rustle", v: 0.7, at: [[5, 5], [2, 7], [2, 10], [1, 19], [5, 19], [5, 23]], r: 5 },
        { k: "traffic", v: 0.5, at: line(14, 0, 14, 31), r: 7 }, { k: "cricket", v: 0.35, at: line(2, 0, 2, 31), r: 12, t: "en" } ],
      shots: DAYBIRD.concat(NIGHT, [ { k: "frog", v: 0.5, gap: [1.2, 4.5], at: [[5, 5], [2, 7], [1, 19], [5, 20], [5, 23]], r: 8, t: "en" }, { k: "bubble", v: 0.6, gap: [0.4, 1.4], at: line(8.5, 0, 8.5, 31), r: 5 },
        { k: "car", v: 0.5, gap: [8, 20], at: line(13, 15, 13, 16), r: 13, t: "moe" }, LATECAR ]),
      doors: [ { k: "store", v: 0.5, at: [11, 10], r: 1.6 } ] },
    mosanTown: {
      beds: [ { k: "traffic", v: 0.8, t: "moe" }, { k: "traffic", v: 0.4, t: "n" }, { k: "cricket", v: 0.5, at: [[4, 26], [14, 27]], r: 7, t: "n" }, { k: "wind", v: 0.3, at: [[3, 25]], r: 7 } ],
      shots: [ CARS, LATECAR, { k: "sparrow", v: 0.4, gap: [4, 11], t: "mo" }, { k: "horn", v: 0.3, gap: [20, 45], t: "moe" }, { k: "walk", v: 0.4, gap: [9, 16], at: [[8.5, 15.5]], r: 5 },
        { k: "train", v: 0.8, gap: [18, 40], at: [[2, 22], [3, 30]], r: 11 } ],
      doors: [ { k: "store", v: 0.5, at: [6, 14], r: 1.7 }, { k: "door", v: 0.5, at: [4, 14], r: 1.2 }, { k: "door", v: 0.5, at: [13, 14], r: 1.4 }, { k: "door", v: 0.5, at: [11, 19], r: 1.4 } ] },
    mosanCity: {
      beds: [ { k: "traffic", v: 1.1, t: "moe" }, { k: "traffic", v: 0.7, t: "n" }, { k: "fountain", v: 0.7, at: [[14, 19]], r: 5 }, { k: "stream", v: 0.5, at: line(16, 8, 16, 31), r: 4 } ],
      shots: [ { k: "car", v: 0.7, gap: [3, 8], t: "moe" }, { k: "car", v: 0.5, gap: [7, 16], t: "n" }, { k: "horn", v: 0.4, gap: [11, 26], t: "moe" }, { k: "horn", v: 0.25, gap: [30, 60], t: "n" },
        { k: "walk", v: 0.4, gap: [8, 14], at: [[6, 13], [12, 13], [6, 22], [12, 22]], r: 4 }, { k: "train", v: 0.9, gap: [16, 34], at: [[13, 3], [9, 3]], r: 16 }, { k: "station", v: 0.5, gap: [18, 36], at: [[14, 4]], r: 9 } ],
      doors: [] },
    mosanMoon: {
      beds: [ { k: "wind", v: 0.9 }, { k: "neon", v: 0.4, at: [[15, 29]], r: 4 }, { k: "cricket", v: 0.3, at: [[4, 20]], r: 7, t: "n" } ],
      shots: [ { k: "creak", v: 0.6, gap: [6, 15], at: [[2, 26], [6, 26]], r: 10 }, { k: "creak", v: 0.3, gap: [16, 34] }, { k: "crow", v: 0.5, gap: [9, 22], t: "moe" }, { k: "owl", v: 0.5, gap: [12, 26], t: "n" },
        { k: "clank", v: 0.3, gap: [14, 30], at: [[13, 19], [13, 3]], r: 12 }, { k: "train", v: 0.8, gap: [22, 48], at: [[13, 9]], r: 12 } ],
      doors: [] },
    mosanFactory: {
      beds: [ { k: "hum", v: 0.9 }, { k: "wind", v: 0.35 } ],
      shots: [ { k: "clank", v: 0.6, gap: [3, 9] }, { k: "steam", v: 0.6, gap: [8, 18], at: [[4, 9], [6, 2], [13, 8]], r: 11 }, { k: "train", v: 0.9, gap: [24, 48], at: [[8, 19]], r: 14 }, { k: "crow", v: 0.3, gap: [20, 45], t: "mo" } ],
      doors: [] },
    mosanShop: {
      beds: [ { k: "traffic", v: 0.6 }, { k: "fountain", v: 1, at: [[8.5, 15.5]], r: 8 }, { k: "neon", v: 0.7, at: [[3, 28], [5, 30]], r: 4 } ],
      shots: [ { k: "dish", v: 0.45, gap: [2.5, 7], at: [[7, 14], [11, 14], [7, 17], [11, 17]], r: 6, t: "moe" }, { k: "sparrow", v: 0.35, gap: [6, 14], t: "mo" }, CARS, LATECAR, { k: "horn", v: 0.25, gap: [25, 50], t: "moe" },
        { k: "creak", v: 0.3, gap: [9, 20], at: [[4, 28]], r: 5 } ],
      doors: [ { k: "door", v: 0.5, at: [5, 24], r: 1.3 }, { k: "door", v: 0.5, at: [12, 24], r: 1.4 } ] },
    mountainMid: {
      beds: [ { k: "fall", v: 1, at: [[16, 2], [14, 5], [14, 9], [14, 14], [11, 22]], r: 8 }, { k: "stream", v: 0.7, at: line(15, 4, 13, 17).concat(line(12, 19, 11, 25)), r: 5 }, { k: "wind", v: 0.4 }, { k: "rustle", v: 0.3 }, { k: "cricket", v: 0.3, t: "n" } ],
      shots: MOUNT.concat([ { k: "chime", v: 0.5, gap: [5, 12], at: [[6, 13], [11, 13]], r: 7 }, { k: "bubble", v: 0.5, gap: [0.6, 2], at: [[13, 8], [13, 17], [10, 25]], r: 4 } ]),
      doors: [] },
    mountainTop: {
      beds: [ { k: "wind", v: 1.1 }, { k: "rustle", v: 0.4 }, { k: "cricket", v: 0.35, t: "n" } ],
      shots: MOUNT.concat([ { k: "chime", v: 0.7, gap: [3.5, 9], at: [[9, 8]], r: 14 }, { k: "bell", v: 0.35, gap: [6, 14], at: [[4, 7], [12, 6]], r: 6 } ]),
      doors: [] }
  };
  var GROUND = {
    mosanCity: "......p...........|......p...........|......p...........|......pppp...ssss.|......p.....sssss.|......p.....sssss.|......p.....p.....|......ppppppp.....|.ppppppppppppppppp|......p.....p.....|......p.....p.....|......p.....p.....|......p.....p.....|pppppppppppppppppp|.p....p.....p.....|.p....p.....p.....|.p....p.....p.....|ppppppppppppp.....|.p..s.p.....pssgsp|.p..sgp.....p.....|.p..g.p.....p.....|.p..s.p.....p.....|pppppppppppppppppp|.p....p.....p.....|.p....p.....p.....|.p....p.....p.....|.p....p.....p.....|.p.p..p.....p.....|pppppppppppppppppp|...p..p.....p.....|...p..p.....p.....|...p..p.....p.....",
    mosanEdge: "..........g.......|..................|..................|..........g....s..|..........g...a..s|..........g..aa.s.|..........daaaaaaa|..........gs..a...|.......g...s..a...|.......g...s..a...|.......s..gs..a...|....wggg..gsaaaaaa|....w.....gs..a...|.gggdg.g..gs..a...|..dd.......s..a...|aaaaaaaaaaaaaaaaaa|aaaaaaaaaaaaaaaaaa|..dd.......s..a...|..gg.......s..a...|..gd.......s..a...|...g...g..gsaaaaaa|..dd......ds..a...|...d......gs..a...|...g......gs..a...|...g...g..dssaa...|..ddddd...ggsaa...|..dd........s.a...|...d.........aa...|..dd......g..aa...|...d......g.saa...|.ggggd....g..aa...|.............aa...",
    mosanFactory: "........aa........|........aa........|........aa........|........aa........|........aa...aa...|........aa...a....|aaaaaaaaaaaaaaaaaa|........aa........|........aa........|........aa........|........aa........|........aa........|........aa........|aaaaaaaaaaaaaaaaaa|........ss........|........ss........|.......sss........|......sss.........|....ssssssss......|........ss........|........aa........|........aa........|...aa...aa...aaa..|...aa...aa...aa...|...aa...aa...a....|aaaaaaaaaaaaaaaaaa|........aa........|........aa........|.......aaaaaaa....|........aa..aaa...|..................|..................",
    mosanMoon: "........aa........|........aa........|........aa........|........aa........|.sssss..aa.....s..|s..sss.saa..dddd..|aaaaaaaaaaadddd...|...s....aa........|...s....aadddddd..|...s....aa........|...s....aa........|...s....aa........|...s....aa...aa...|...s....aa...aa...|...s....aa...aa...|aaaaaaaaaaaaaaaaaa|...ss..saass......|...s....aa........|...gg...aa........|...gg...aa........|..sggg..aa........|..sgg...aa...ddd..|...g....aa...dd...|ssssssssaasssddd..|aaaaaaaaaaaaaaaaaa|....ssssaas.......|........aa........|........aa........|...s....aa........|..ssss..aa........|....s...aassssssss|...aaaaaaaaaaaaaaa",
    mosanShop: "........aa........|........aa........|........aa........|........aa........|........aa........|........aa........|aaaaaaaaaaaaaaaaaa|........aa........|........aa........|........aa........|........aa........|........aa........|........aa........|........ss........|.......ssss.......|aaaaasss..sssaaaaa|.....sss..sss.....|.......ssss.......|........ss........|........aa........|........aa........|...p....aa........|...p....aa........|...p....aa........|aaapppppaaaaaaaaaa|........aa........|........aa........|........aa........|...pp...aa........|...pp...aa........|....p..paa........|...pppppaa........|aaaaaaaaaaaaaaaaaa|........aa........",
    mosanTown: "........aa........|........aa........|.aaaaaaaaaa...aa..|s..aa...aa.....g..|s..aa...aa....ggg.|...ag...aa....gdg.|aaaaa...aa...dg..g|...aa...aa.sd.d...|...aa...aa.sd.....|...aa...aa..ssss.g|aaaaaaaaaaaaaaaaaa|aaaaaaaaaaaaaaaaaa|.aa.....aa........|.aa.....aa........|.aa.....aa........|aaaaaaaaaaaaaaaaaa|aaaaaaaaaaaaaaaaaa|........aa........|........aa........|........aa........|aaaaaaaaaaaaaaaaaa|.......saas.......|.......daag.......|....dddgaa.s....ss|..dddddgaa.s...gs.|..ddddgdaa.s..gd..|.sddddddaa.ggdd.s.|....dddgaa.dg.d.dg|....d..gaagggg.ggg|.......daagggsss..|.......aaaaaaaaaaa|.......saag.......",
    mosanVillage: "........sg........|........dg........|........gd........|........dd........|........gd........|........ss........|..dddg..ssgg......|.dddddggddggwwdg..|...d....dddgww....|...g....dd........|...g....aa........|aaaaaaaaaaa.......|..aa....aa........|..aa....aa........|..aassssaasssssssg|aaaaaaaaaaaaaaaaaa|gagaaaaaaaaaagaaaa|.......saag...gg..|.......saagdggg...|.......saag.......|..ss...saag.......|.sgd...saas.......|...d...saag.......|...d...saagrrr....|...d...saadrrr....|.ggdddddaagrrrdd..|.ggsgdddaadddgdwg.|........ss.....w..|.......saa....dg..|........aa....gg..|........aa........|........aa........",
    mountainMid: "........sg........|........dg........|........gd........|........ss........|........gd........|.......dsg........|......dsg.........|.dddd.ddd..ddwwgg.|.sdg..ssdddg...gg.|.dgsgggggggd...sg.|gdg...........ggg.|.gdd..........d...|..ss..........ddgg|..gsd..........gdg|...gd..........ssd|..gsgdddddgg....gd|..gggddddgg.....gd|......dddddd...gdg|......dd..dwwwwdgs|.....ss.......gdd.|....gs........gdg.|..gdd.........gdg.|gdddg.........dgd.|ggddg.........ggd.|gggddd.......ggdg.|.....sss.....ddgs.|......ddddgdddgg..|.......ddddg......|.......gddgg......|.......gdddg......|.......gdddg......|.......ddddg......",
    mountainTop: "..................|..................|..................|..................|..................|..................|..................|..................|..................|.....g..s.........|....gd..ddg...g...|...dggddddddsdwww.|..sggg.gddg..gwww.|..gg...ssss..dwww.|g.gd.gssssss.dd...|ddddggsssssssdgg..|gggddsssssss.ggd..|.......gggg...gs..|.....dddssggs.gg..|.....gddddddgg....|.......gdddg......|........dd........|........dd........|........dd........|........dd........|........ss........|........ss........|........ss........|........ss........|........dd........|.......gddd.......|.......dddd......."
  };
  // 밤에는 어디서나: 낮게 웅웅거리는 소리 · 틈새 바람 · 절 종 · 속삭임 · 흐느낌
  var DARK = [ { k: "drone", v: 0.8, t: "n" }, { k: "ghost", v: 0.5, t: "n" } ];
  var EERIE = [ { k: "gong", v: 0.4, gap: [26, 50], t: "n" }, { k: "whisper", v: 0.35, gap: [15, 34], t: "n" }, { k: "moan", v: 0.4, gap: [18, 40], t: "n" } ];
  var MORE = { mosanVillage: "howl", mosanEdge: "howl", mountainMid: "howl", mosanTown: "knock", mosanShop: "knock", mosanMoon: "knock" };
  Object.keys(GROUND).forEach(function (k) {
    var d = window.GangsiMapSounds[k]; d.ground = GROUND[k].split("|");
    d.beds = d.beds.concat(DARK); d.shots = d.shots.concat(EERIE, MORE[k] ? [{ k: MORE[k], v: 0.35, gap: [24, 52], t: "n" }] : []);
  });
})();
