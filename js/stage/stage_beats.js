/**
 * 박자 따라 랜덤 채보 — 음원을 미리 분석한 "소리 세기 지도" + 획 고르는 생성기
 * - S.BEATS[곡id]: 반 박마다 소리가 얼마나 세게 치는지 0~9 (첫 박부터). GA 는 내 연주(리드) 음원 기준
 * - 센 소리가 몰리면 단획 러시(다단히트), 소리가 이어지면 긴 획(놓는 순간도 센 박에), 조용하면 쉼
 * - 판마다 새로 섞인다. 같은 채보로 하려면 play.html?seed=숫자
 * stage_chart.js 의 S.buildChart 가 부른다 (곡 파일들 다음에 불러오기)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;

  S.BEATS = {
    gravity_anchor: "653333321112112111112111111111122221121111111021111101211111122543443322221111211121111111211122222221221222224332242423222411233636362333122232211611213445544523242121120211311319212124233523231421111222223344464233446414313166566654219843110101002039592534485835531001001424233424452454994545565422643213131342422959232356564663131112332444454445566732323222200010232000411162625384744141212010204330924111404053525110311020112032318331223244455555543432212213323132133152245547513323817256377653434466333322224056465701363306615241452547350222364546314423342534131423241536674634350115231662667256263535311255455757472749142323262544255554443333222122222292322111111112222111111010",
    nabi_sunday: "2111321231203001302020022003022397499734998416090416240525062605021634174635772935256521502252215336732278749428846594340020514531122226232234273323342645253526222343353332423451528342503041430030314221405051405002711005231411163416362546174323541757155122100145732413311170200010201032445254621622122416332324263425251532133425332233264034522250565142313351434261532582736344941423242113232514223326243432264714462600212032112040413131417120540001212100005002050231000100510020010",
    hwarang_siren: "15222425183929311122431519408622412414512124589341332522323331268324723352989093932572439093732292235356404475957232615561529329225222723272214333432162636233532243222223822252334322723213324223331254223352343322222332262323233632233426342322223232232522254227223622322253962722351926322523392226152532243238312439252215223933432541524323921381459292915252222222626412432223222232338223222242228363645362112123234322234592322433622332726232723352223351622342424332734242334223242253223243343422222233272322343623234425223322222232362523253326222823322322223000000000",
    yuna_top: "161771911224331241634314552562326482848573726565667555488842925156759392675984929796976965875352768594829837826455955126223111112130311320213110212211112032111121111010221121116111120111133442233153131323534335333655453527423444432426152533454335152725556145475433143354534532364526534632251311221121231111211112321133221912141211151121141101001107111111111212111131211021234412332472445475824267399172965996426638967364645232436575545486945685679588757762447355735685956355747591539544311121212113212121212221111021321110111110201211212151111211111332342231432512233544353345463536274334434434251525335543352437255651454543331332544346223534264436332433212211112311112121121111342310122211121100001400101014001112291232333123344564455662816485667555555441347173834684855246529292465585646593858897958764659365835574546232222141184232911515191113265551237238144645425251535334543352437254731444533331334454336434535353536344635452326322513253335444643354316148914126737357648361714694647765826251524342425233523352327243425252425343524362345344645463427223426291111",
    riri_picture: "91423366524113453134413436978764525379885993969542414894526365653163377373943445628646636366343242436452534443344342432254434282635476313345343242633773626522433243334243521332315242645323234472421434235214332362253423231312524738937774494642454955969432323235378374834967446557857373354335635342524542454343543255351392624444333335443134642463626533534243234243431333316333634334242662545557625443676262736566553664927368839494859432637693777584443222222242453332224333323343348362552344523333434353233331653464433335376133333423532434236323343433434313440433501129299156578443665695401"
  };

  // 획 길이별 후보 (박). 페이즈가 오를수록 빠른 획이 섞인다
  var POOL = {
    1: ["hline", "vline", "vshape"],
    2: ["hline", "vline", "curve", "giyeok", "vshape", "digeut"],
    3: ["circle"] // 계단은 뺌
  };
  // 페이즈별 성격: 러시 최대 길이 · 러시 나올 확률 · 쓸 수 있는 획 길이 · 획 뒤 쉼(박)
  var PH = {
    1: { rush: 3, pRush: 0.25, lens: [2, 2, 3], rest: 2 },
    2: { rush: 6, pRush: 0.55, lens: [1, 2, 2, 3], rest: 1.5 },
    3: { rush: 10, pRush: 0.8, lens: [1, 1, 2, 3], rest: 1 }
  };
  // 난이도 (play.html?diff=easy|normal|hard, 곡 고르기에서 넘어옴)
  //  EASY: 한 단계 쉬운 페이즈 성격 + 러시 짧고 드물게 + 1박 획 없음 + 쉼 1박 더
  //  HARD: 한 단계 어려운 페이즈 성격 + 러시 길고 잦게 + 1박 획 섞임
  //  EXPERT: 처음부터 절정 성격, 러시 최대 14타, 러시끼리 바로 이어지기도, 획 사이 쉼 반 박
  S.DIFF = "normal";
  try { var dq = new URLSearchParams(window.location.search).get("diff"); if (dq === "easy" || dq === "hard" || dq === "expert") S.DIFF = dq; } catch (err) {}
  S.DIFF_NAME = { easy: "EASY", normal: "NORMAL", hard: "HARD", expert: "EXPERT" };
  function tune(phase) {
    var d = S.DIFF;
    if (d === "easy") {
      var e = PH[Math.max(1, phase - 1)];
      return { rush: Math.max(2, Math.round(e.rush * 0.6)), pRush: e.pRush * 0.5, lens: [2, 2, 3], rest: e.rest + 1, pStar: 0.45 };
    }
    if (d === "expert") { // 처음부터 절정 성격 + 긴 러시가 쉴 틈 없이, 획 사이 쉼도 반 박까지
      return { rush: 14, pRush: 0.95, lens: [1, 1, 2, 2, 3], rest: phase >= 3 ? 0.5 : 1, minRest: 0.5, chain: 0.5, strongQ: 0.45, quietQ: 0.08 };
    }
    if (d === "hard") {
      var h = PH[Math.min(3, phase + 1)];
      return { rush: h.rush + 3, pRush: Math.min(0.95, h.pRush + 0.2), lens: [1, 1, 2, 2, 3], rest: Math.max(1, h.rest - 0.5), strongQ: 0.58, quietQ: 0.18 };
    }
    return PH[phase] || PH[1];
  }
  var SHAPES = ["scatter", "ring", "cross", "plus"];
  var RING = ["dash_ct", "dash_tr", "dash_mr", "dash_br", "dash_cb", "dash_bl", "dash_ml", "dash_tl"];
  var ORDER = { ring: RING, cross: ["dash_tl", "dash_br", "dash_tr", "dash_bl"], plus: ["dash_ml", "dash_mr", "dash_ct", "dash_cb"] };

  // 시드 난수 (seed 없으면 판마다 다름)
  S.makeRng = function (seed) {
    var s = (seed >>> 0) || ((Math.random() * 4294967296) >>> 0) || 1;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  };
  function pick(rng, arr, avoid) {
    var a = arr.filter(function (x) { return x !== avoid; });
    if (!a.length) a = arr;
    return a[Math.floor(rng() * a.length)];
  }

  // 한 구간(b0~b1 박)의 노트 목록: [{id, beat, beats}]
  S.autoSteps = function (song, sec, b0, b1, rng) {
    var map = S.BEATS[song.id];
    if (!map) return null;
    var lv = function (beat) { var c = map.charCodeAt(Math.round(beat * 2)) - 48; return c >= 0 && c <= 9 ? c : 0; };
    // 이 구간 안에서의 "센 소리" 기준 = 구간 소리 세기의 상위 35%
    var vals = [];
    for (var b = b0; b < b1; b += 0.5) vals.push(lv(b));
    vals.sort(function (a, c) { return a - c; });
    var P = tune(sec.phase || 1);
    var strong = Math.max(2, vals[Math.floor(vals.length * (P.strongQ || 0.65))] || 0);
    var quiet = Math.max(1, vals[Math.floor(vals.length * (P.quietQ || 0.25))] || 0);
    var out = [], last = "", cool = false, cur = b0 + (sec.leadBeats || 0);
    // 다음 시작점: 지금부터 1박 안에서 가장 센 반 박 (같으면 정박)
    var snap = function (from) {
      var best = from, bv = -1;
      for (var d = 0; d <= 1; d += 0.5) { var v = lv(from + d) - d * 0.6; if (v > bv) { bv = v; best = from + d; } }
      return best;
    };
    cur = snap(cur);
    while (cur < b1 - 1) {
      // 앞으로 2박이 조용하면 쉼
      var ahead = 0, hits = 0;
      for (var q = 0; q < 4; q++) { var v = lv(cur + q * 0.5); ahead = Math.max(ahead, v); if (v >= strong) hits++; }
      if (ahead <= quiet) { cur = snap(cur + 1); continue; }
      // 센 소리가 몰려 있으면 단획 러시 — 단획은 센 박 위에, 간격 1박 또는 1.5박(엇박)
      if (!cool && hits >= 2 && rng() < P.pRush) {
        // 그림 그리기: 단획을 이어 그어 별 ☆ · 십자가 ✝ · 만자 卍 · X자 ✕ 완성 (lab_core.js L.FIGURES)
        if (L.FIGURES && rng() < (P.pStar || 0.3)) {
          var groups = L.FIGURE_GROUPS || [Object.keys(L.FIGURES)], names = groups[Math.floor(rng() * groups.length)]; // 그림 반 · 한글 반
          var fig = L.FIGURES[names[Math.floor(rng() * names.length)]](rng), total = 0;
          fig.forEach(function (f) { total += f[1] + f[2]; });
          if (cur + total + 1 <= b1) {
            for (var e = 0; e < fig.length; e++) {
              out.push({ id: fig[e][0], beat: cur, beats: fig[e][1] });
              var nx = cur + fig[e][1] + fig[e][2];
              cur = lv(nx + 0.5) > lv(nx) + 1 && e < fig.length - 1 ? nx + 0.5 : nx; // 더 센 박이 바로 뒤면 그쪽에
            }
            last = "";
            cool = true;
            cur = snap(cur + 0.5);
            continue;
          }
        }
        var shape = SHAPES[Math.floor(rng() * SHAPES.length)];
        var order = ORDER[shape] || L.DASHES, k = Math.floor(rng() * order.length), n = 0;
        var maxN = 2 + Math.floor(rng() * (P.rush - 1));
        while (n < maxN && cur + 0.5 <= b1) {
          out.push({ id: order[(k + n) % order.length], beat: cur, beats: 0.5 });
          n++;
          var a1 = lv(cur + 1), a15 = lv(cur + 1.5);
          if (Math.max(a1, a15) < strong * 0.7 && n >= 2) { cur += 1; break; } // 소리가 빠지면 러시 끝
          cur += a15 > a1 + 1 ? 1.5 : 1;
        }
        last = "";
        cool = !(P.chain && rng() < P.chain); // 러시 다음엔 일반 획 하나 (EXPERT 는 반쯤 러시가 바로 이어짐)
        cur = snap(cur + 0.5);
        continue;
      }
      // 일반 획: 길이 후보 중 "놓는 순간"이 센 박인 쪽을 고름 (조금 랜덤)
      var bestL = 0, bestS = -99;
      for (var i = 0; i < P.lens.length; i++) {
        var len = P.lens[i];
        if (cur + len > b1) continue;
        var sc = lv(cur + len) + rng() * 4;
        if (sc > bestS) { bestS = sc; bestL = len; }
      }
      if (!bestL) break;
      var id = pick(rng, POOL[bestL], last);
      out.push({ id: id, beat: cur, beats: bestL });
      last = id;
      cool = false;
      cur = snap(cur + bestL + Math.max(P.minRest || 1, P.rest - (rng() < 0.3 ? 0.5 : 0)));
    }
    return out;
  };
})();
