/**
 * 펫 얻기 퀘스트 (pet_quest) — 펫마다 같은 틀로 "말 걸기 → 심부름 → 다시 말 걸기 → 동료!" 를 만든다.
 * 세계관: 모든 강시는 기억을 잃은 채, 본능적으로 살던 곳·추억이 깃든 곳으로 모여든다(이유는 본인도 모름).
 *   김이단은 모든 영혼의 과거를 흐릿하게 볼 수 있다 → 그 환영을 단서로 물건을 찾아 주고 기억을 되찾게 해 준다.
 *   물건(추억의 단서)을 찾아 주면 이름과 기억이 돌아오고, 곡은 이단이 그 마음을 읽고 떠올린 가락이다(강시가 부르는 노래가 아님).
 *
 * 새 펫 추가 = 아래 PETS 에 한 덩어리 추가하면 끝.
 *   npc   : 아직 동료가 아닐 때 지도에 서 있는 자리 { map, col, row, facing }
 *   steps : 차례대로 깨는 단계. at 이 "npc" 면 그 펫에게 가서 말 걸기, { map, col, row } 면 그 칸 근처로 가기.
 *           say(대사 여러 줄), tracker(위쪽 퀘스트 안내), item(얻는 물건 이름), join(true 면 이 단계를 깨면 동료)
 *   wait  : 아직 심부름 중일 때 펫에게 다시 말 걸면 하는 말
 *   night : true 면 밤에만 지도에 나타나고 말을 걸 수 있다
 *   unknown : 동료가 되기 전(이름을 모를 때) 대화창에 보이는 이름
 *   purify: 마지막 단계에 두면 대화 끝에 그 곡(정화의 부적)을 플레이하러 간다. 완주하고 돌아오면 after 대사 → 동료.
 *           완주 못 하고 돌아오면 다시 말 걸 때 retry 대사 → 다시 도전. (play.html ?from=pet 이 완주를 기록)
 *   album : 동료가 되면 함께 얻는 앨범 { title, song } — rewards.give("pet_" + id) 로 그 곡이 열린다(stage_records.js)
 *   reward: 있으면 "pet_"+id 대신 이 보상을 준다(유나 = "yuna": 배틀 동료 · 마을 펫 · 앨범). 이미 그 보상이 있으면 동료로 친다
 *   story : 배틀로 이미 동료가 된 원귀의 기억 찾기. 그 원귀(story = 원귀 id)를 정화한 뒤에만 열린다. pet = 마을에서 따라올 때 이름
 *           (window.GangsiStories 에 담아 둠 — js/data/quest_gaksital.js 처럼 이야기마다 파일 하나)
 * 진행 상황은 localStorage "gangsi.petQuest" 에 저장. 주소 ?petreset=1 은 처음부터, ?pet=nabi · ?pet=all 은 바로 얻기(테스트 서버에서만).
 * 미미: 첫 퀘스트(당산나무). 보상 "mimi" 라 동료가 되면 mimi_pet.js 가 owned() 목록 앞에 붙여 따라오게 한다.
 *   대사 한 줄에 cut: "그림 주소" 를 붙이면 대화 도중 컷신 그림이 뜬다(cut: false 면 내림).
 * map_travel.js 뒤에 불러온다. (컷신 효과·노래는 cut_fx.js)
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  if (!R) return;
  var TILE = 85;

  // 대사 한 줄은 글자 그대로(펫이 말함) 또는 { who: "idan", text } (다른 사람이 말함 — 얼굴·이름이 바뀜)
  var SPEAKERS = { idan: { name: "김이단", face: "./assets/chars/kim_idan_portrait.webp?v=1" } };
  var I = "\u0001"; // 줄 앞에 붙이면 이단이 말함(물건을 주웠을 때 같은 혼잣말)
  var PETS = [
    {
      // 「엄마의 노래」 — 첫 동료. 5년 전 당산나무 아래 울던, 500년도 더 전에 기억을 잃은 아기 강시. 이단이 처음으로 영혼의 기억(환영)을 보고 마음속 가락을 듣는다.
      //   = 이단이 자기 능력을 처음 깨닫는 이야기. "5년 전이었다" 로 시작해 끝에 지금(5년 후, 삼촌이라 부르며 툴툴대는 미미)으로 돌아온다.
      //   대사 중 cut 은 컷신 그림, song 은 그때부터 깔리는 노래 시각(초) · vol 은 크기 (cut_fx.js: 선율에 맞춰 햇살 빛가루)
      // 동료가 되면 보상 "mimi"(앨범 2장 · 동료) — 예전에 첫 곡으로 미미를 얻은 저장은 이미 동료로 친다.
      id: "mimi", name: "미미", unknown: "당산나무 아래 아기 강시", sprite: "mimi", h: 70, reward: "mimi", tune: "mimi_mom",
      album: { title: "미미의 앨범 2장", song: "mimi_mom", got: "5년 전 「엄마의 노래」 · 5년 후 「Gravity Anchor」 두 곡이 열렸어요" },
      face: "./assets/chars/mimi_portrait.webp?v=1",
      npcSprite: "mimi_sit", sitH: 46, // 만나기 전에는 앉아 있는 그림
      npc: { map: "mosanVillage", col: 2, row: 6, dx: -22, dy: 40, facing: "down" }, // 마을 왼쪽 위 당산나무 아래: 왼쪽 앞뿌리에 등을 기댄 자리 (주인공이 와서 서는 칸에 안 가려짐)
      steps: [
        {
          at: "npc",
          say: [
            { who: "idan", cut: "./assets/stage/mimi_cut1.webp?v=2", song: 0.6, vol: 0.18, text: "<b>미미와의 만남은, 5년 전이었다.</b>" },
            { who: "idan", text: "(당산나무 아래… 아주 작은 강시가 무릎을 끌어안고 떨고 있다. 한쪽 발엔 신발이 없다.)" },
            { who: "idan", text: "\"…아기 강시? 괜찮아, 무서워하지 마. 나 나쁜 도사 아니야.\"" },
            { who: "idan", text: "\"…아니, 모산파에서 쫓겨났으니 도사도 아니지만.\"" },
            "…흐, 흐윽… 미… 미…",
            { who: "idan", cut: "./assets/stage/mimi_cut2.webp?v=1", text: "(손을 내밀자, 작은 손이 소매 끝을 꼭 붙잡는다.)" },
            { who: "idan", cut: "./assets/stage/mimi_cut3.webp?v=1", vol: 0.45, text: "(그 순간 — 눈앞이 따뜻하게 번진다. 등불 켜진 방, 흥얼거리는 노랫소리, 작은 발에 <b>꽃신</b>을 신겨 주는 손…)" },
            { who: "idan", text: "\"…방금 그건 뭐지? 이 아이의… 기억? 저 집도, 옷도… <b>500년</b>도 더 된 옛날이잖아.\"" },
            { who: "idan", text: "\"그럼 넌… 500년이 넘도록, 네 이름도 잊은 채 혼자 있었던 거야?\"" },
            { who: "idan", cut: "./assets/stage/mimi_cut4.webp?v=1", vol: 0.6, text: "\"그리고 이 노래… 귀가 아니라 가슴으로 들려. 이 아이 마음속에서 울리고 있어.\"" },
            { who: "idan", text: "\"모산파에선 부적으로 영혼을 묶으라고만 가르쳤는데… 나는 <b>영혼의 마음이 들리는 거</b>였구나.\"" },
            { who: "idan", text: "\"환영 속 그 꽃신… 검은 비단에 빨간 꽃. 네가 잃어버린 건 그거지? 찾아 줄게. 여기서 기다려.\"" },
            "…미… (고개를 끄덕이며 소매를 놓는다)"
          ],
          tracker: "꽃신 찾기 · 모산리 당산나무 뒤쪽 뿌리"
        },
        {
          at: { map: "mosanVillage", col: 1, row: 7 },
          item: "아기 꽃신",
          say: [
            { who: "idan", cut: "./assets/stage/mimi_cut5.webp?v=1", song: 27.4, vol: 0.35, text: "(당산나무 뿌리 틈, 이끼 사이에서 무언가 희미하게 빛난다 — 검은 비단에 빨간 꽃 자수. 환영에서 본 그 꽃신이다.)" },
            { who: "idan", text: "\"…이렇게 가까이 있었는데. 혼자서는 못 찾았구나.\"" }
          ],
          tracker: "꽃신을 아기 강시에게 · 모산리 당산나무 아래"
        },
        {
          at: "npc",
          purify: { song: "mimi_mom", button: "정화의 부적 그리기" },
          say: [
            "…! (꽃신을 보자 눈이 동그래진다)",
            { who: "idan", cut: "./assets/stage/mimi_mom_walk.webp?v=1", song: 40.7, vol: 0.45, text: "(꽃신을 신겨 주자, 환영이 또 번진다. 꽃잎 날리는 봄길, 엄마 손을 꼭 잡고 노란 나비를 쫓는 아이.)" },
            { who: "idan", text: "\"엄마가 불러 주던 노래였구나. <b>「엄마의 노래」</b>… 이제 또렷하게 들려.\"" },
            { who: "idan", cut: "./assets/stage/mimi_cut6.webp?v=1", vol: 0.6, text: "\"붓 끝이 안 떨려… 이 가락에 맞추면 부적을 그을 수 있을 것 같아!\"" },
            { who: "idan", text: "\"박자에 맞춰 <b>정화의 부적</b>을 끝까지 그릴게. 조금만 참아.\"" }
          ],
          retry: [
            "…미… (울먹이며 소매를 잡는다)",
            { who: "idan", text: "\"괜찮아. 다시 한 번, 그 가락 그대로.\"" }
          ],
          after: [
            { cut: "./assets/stage/mimi_cut7.webp?v=1", song: 134.4, vol: 0.5, text: "…미미! (처음으로 또박또박) 엄마가… 미미라고 불렀어!" },
            { cut: "./assets/stage/mimi_mom_step.webp?v=1", text: "꽃신 신고 아장아장 걸으면, 엄마가 두 팔 벌려 기다려 줬어." },
            { cut: "./assets/stage/mimi_mom_braid.webp?v=1", text: "머리도 땋아 줬어. 빨간 댕기로, 이렇게 양쪽으로!" },
            { cut: "./assets/stage/mimi_mom_snow.webp?v=1", text: "눈 오는 날엔 죽도 떠먹여 주고… 잠들 때까지 노래 불러 줬어. 이제 다 기억나!" },
            { cut: "./assets/stage/mimi_mom_hug.webp?v=1", text: "엄마는 멀리 있어도 괜찮아. 엄마 노래가 미미 안에 있으니까!" },
            { who: "idan", text: "\"미미. 예쁜 이름이다.\"" },
            { who: "idan", text: "\"…너처럼 길을 잃은 영혼이 또 있겠지? 이제 알 것 같아. 내가 할 일이 뭔지.\"" },
            { cut: "./assets/stage/mimi_cut8.webp?v=1", text: "미미도 같이 갈래! 도사님 따라갈래! 콩콩!" },
            { who: "idan", text: "\"좋아. 오늘부터 이단 강시 사무소, 첫 번째 식구다.\"" },
            { who: "idan", cut: false, vol: 0, text: "<b>그리고… 5년이 흘렀다.</b>" },
            "삼촌! 또 멍하니 서 있어? 사무소 문 열 시간 지났거든?",
            { who: "idan", text: "\"…도사님, 도사님 하면서 따라오던 애가 언제 이렇게 됐지.\"" },
            "흥! 삼촌이 자꾸 길 잃으니까 미미가 같이 가 주는 거야. 빨리 와, 콩콩!"
          ]
        }
      ],
      wait: "…미… (당산나무 뒤쪽을 손가락으로 가리킨다)"
    },
    {
      // 「꼭대기까지」 — 데뷔를 꿈꾸던 연습생. 기억은 없지만 살던 옥탑방 근처 골목이 이유도 모르게 마음 편해 머문다.
      //   사람들은 놀라 도망치고, 도망가지 않은 건 이단뿐. 연습생 시절 다이어리(이름·안무·가사·스케줄)로 기억을 되찾는다.
      // 동료가 되면 보상 "yuna"(배틀 동료 · 마을 펫 · 「꼭대기까지」 앨범) — 예전에 곡으로 유나를 얻은 저장은 이미 동료로 친다.
      id: "yuna", name: "유나", unknown: "골목을 서성이는 강시", sprite: "yuna", h: 84, reward: "yuna",
      album: { title: "유나의 앨범", song: "yuna_top" },
      face: "./assets/chars/yuna_portrait.webp?v=1",
      npc: { map: "mosanTown", col: 4, row: 9, dx: -48, facing: "right" }, // 모산읍 시내 위쪽 · 옥탑방 건물 옆 골목
      steps: [
        {
          at: "npc",
          say: [
            I + "(골목에 들어서자 사람들이 비명을 지르며 흩어진다 — \"가, 강시다! 도망쳐!\")",
            "…또예요. 다들 저만 보면 소리 지르고 도망가요. 저 아무것도 안 했는데…",
            I + "\"드디어 찾았다!\"",
            "…어? 오빠는 왜 도망 안 가요? 제가 안 무서워요?",
            I + "\"강시 만나는 게 내 일이라서. 그리고 넌 하나도 안 무서운데.\"",
            "그럼… 제발 제 이야기 좀 들어 주세요. 저는 이름도, 기억도 없어요. 그런데 이 골목, 저 <b>옥탑방</b> 근처에 있으면 이상하게 마음이 편해요.",
            "그리고… 뭔가 아주 소중한 걸 잃어버린 것 같아요. 그게 뭔지도 모르는데, 자꾸 가슴 한쪽이 비어 있어요.",
            I + "(강시 소녀를 바라보자, 눈앞에 흐릿한 과거가 번진다 — 새벽 옥탑방 옥상, 같은 동작을 몇 번이고 되풀이하는 소녀. 편의점 조끼를 입고 계산대 밑에 <b>분홍색 수첩</b>을 넣어 두는 손…)",
            I + "\"…뭔지 알 것 같아. <b>분홍색 다이어리</b>야. 아래쪽 <b>동네 마트</b>에 있어.\"",
            "다이어리요…? 제 거라고요? …찾아 주실 수 있어요? 저 여기서 기다릴게요. 아무 데도 안 가요."
          ],
          tracker: "분홍 다이어리 찾기 · 모산읍 시내 가운데 동네 마트 앞"
        },
        {
          at: { map: "mosanTown", col: 6, row: 15 },
          item: "유나의 다이어리",
          say: [
            I + "동네 마트 사장님이 계산대 밑에서 낡은 분홍 다이어리를 꺼내 준다. \"알바하던 애가 두고 간 건데… 언젠가 찾으러 올까 봐 못 버렸어.\"",
            I + "표지에 반짝이 스티커 — <b>\"YUNA ♡ 데뷔까지 D-100\"</b>",
            I + "안에는 이름 <b>유나</b>, 안무 동선 그림, 줄 그어 가며 고친 노래 가사, 그리고 빽빽한 연습생 스케줄. <b>06:00 조깅 · 14:00 편의점 알바 · 22:00 연습실 · 02:00 옥상에서 혼자 복습</b>"
          ],
          tracker: "다이어리를 골목의 강시에게 · 모산읍 시내 위쪽 옥탑방 골목"
        },
        {
          at: "npc",
          purify: { song: "yuna_top", button: "정화의 부적 그리기" },
          say: [
            "그 수첩… (떨리는 손으로 받아 든다) …유나. <b>유나</b>. 제 이름이에요.",
            "(한 장씩 넘기며) 이 동작… 이 가사… 다 기억나요. 데뷔하고 싶어서 매일 새벽까지 연습했어요. 저 옥탑방 옥상에서, 혼자서요.",
            "알바 끝나고 컵라면 먹으면서 가사 외우고… 그런데, 그런데 왜… 왜 무대에 못 섰는지는 기억이 안 나요…",
            "(다이어리를 끌어안고 그 자리에 주저앉는다) …너무 많은 게 한꺼번에 밀려와요… 머리가 터질 것 같아요…",
            I + "\"괜찮아, 유나. 한꺼번에 다 떠올리지 않아도 돼. 네 마음을 읽으니까 가락이 들려. <b>「꼭대기까지」</b>.\"",
            I + "\"그 박자에 맞춰 <b>정화의 부적</b>을 끝까지 그릴게. 미련은 풀고, 꿈꾸던 마음만 남겨 줄게.\"",
            "…꼭대기까지. (눈물을 닦으며) 네. 그거, 제가 제일 좋아하던 말이에요. …부탁해요, 오빠."
          ],
          retry: [
            "…아직 마음이 떨려요. 무대에 올라가다 만 기분이에요.",
            I + "\"한 번 더. 이번엔 꼭대기까지 간다.\""
          ],
          after: [
            "…이상해요. 그렇게 무겁던 게 다 사라졌어요. 무대에 못 선 건 아쉽지만… 이제 울고 싶지 않아요.",
            I + "\"무대는 다시 만들면 돼. 같이 가자, 유나. 부적 대전도 꽤 큰 무대거든.\"",
            "진짜요? …좋아요! 오늘부터 이단 강시 사무소 소속 아이돌, 유나예요! 미미야, 잘 부탁해~ ♪"
          ]
        }
      ],
      wait: "분홍 다이어리… 동네 마트에 있다고 했죠? 저 여기서 기다릴게요."
    },
    {
      // 「막내를 기다리는 강시」 — 등산객들이 본 "고양이 안은 강시"가 바로 나비. 이름도 살던 곳도 잊었다.
      id: "nabi", name: "나비", unknown: "고양이 안은 강시", sprite: "nabi", h: 88,
      album: { title: "나비의 앨범", song: "nabi_sunday" }, // 동료가 되면 함께 얻는 앨범(곡 고르기에 열림)
      face: "./assets/chars/nabi_portrait.webp?v=1",
      npc: { map: "mountainTop", col: 2, row: 13, facing: "right" },
      night: true, // 강시라 밤에만 나타난다(시간 바꾸기: map_time.js)
      steps: [
        {
          at: "npc",
          say: [
            I + "\"드디어 찾았다!\"",
            "…! 도, 도사님이세요? 해치지 마세요… 저 아무한테도 나쁜 짓 안 했어요.",
            "저는… 제 이름도, 어디 살았는지도 기억이 안 나요. 머릿속에 <b>방울 소리</b>만 딸랑딸랑 남아 있어요.",
            "그런데 매일 밤 이 아이가 산을 올라와서 제 품에 안겨요. 꼭 저를 아는 것처럼요.",
            "근데 오늘은… 이 아이 목에 늘 달려 있던 <b>방울 이름표</b>가 없어요. 어디서 잃어버렸는지도 모르겠어요.",
            I + "(고양이를 안은 강시를 바라보자, 눈앞에 흐릿한 과거가 번진다 — 달빛 아래 커다란 나무 뿌리, 고양이 목에서 딸랑 하고 굴러떨어지는 방울…)",
            I + "\"…보여. 밤산 <b>중턱의 신목</b> 아래야. 거기서 떨어졌어.\"",
            "보, 보인다고요…? 도사님은 그런 것도 보여요? …그럼 찾아 주실 수 있어요? 그 방울 소리를 들으면… 뭔가 기억날 것 같아요."
          ],
          tracker: "고양이의 방울 이름표 찾기 · 밤산 중턱 왼쪽 위 신목으로"
        },
        {
          at: { map: "mountainMid", col: 2, row: 7 },
          item: "방울 이름표",
          say: [
            I + "신목 뿌리 틈에서 작은 방울이 딸랑… 고양이 목걸이에 달린 <b>방울 이름표</b>를 주웠다.",
            I + "이름표 뒷면에 삐뚤빼뚤한 아이 글씨. <b>\"모산리 나비네 막내\"</b>",
            I + "…주인을 잃은 고양이가, 매일 산책하듯 이 산을 올라 누군가를 찾아가고 있었던 걸까."
          ],
          tracker: "방울 이름표를 고양이 안은 강시에게 · 밤산 정상(밤)"
        },
        {
          at: "npc",
          // 마지막: 정화의 부적 — 이단이 나비의 마음에서 읽어 낸 가락에 맞춰 부적을 끝까지 그리면(곡 완주) 미련이 풀리고 동료 + 앨범
          purify: { song: "nabi_sunday", button: "정화의 부적 그리기" },
          say: [
            "(딸랑—) …이 소리. 이 소리예요.",
            "\"나비네 막내\"… 나비. 제 이름이… <b>나비</b>였어요.",
            "막내야… 너였구나. 내가 없어진 뒤로도 그동안 혼자 날 찾아 산을 올라왔구나…",
            "스님이 그러셨어요. 정이 남은 강시는 떠날 곳도 없이 산을 떠돈다고. …도사님, 저 이제 어떻게 해요?",
            I + "\"퇴치는 안 해. 대신 이거— <b>정화의 부적</b>. 미련은 풀어 주고, 마음엔 평온만 남겨 주는 부적이야.\"",
            I + "\"이 부적은 붓을 끝까지 놓지 않고 그려야 효험이 있어. 네 마음을 읽으면 들려오는 가락이 있거든. 그 가락에 맞춰 그려 줄게. 막내도 옆에서 잘 들어.\"",
            "제 마음에서… 가락이요? (딸랑—) …막내랑 보낸 일요일 아침이 떠올라요. …부탁해요, 도사님."
          ],
          retry: [
            "도사님… 아직 가슴 한쪽이 무거워요. 부적이 마음 끝까지 닿지 않았나 봐요.",
            I + "\"걱정 마. 부적은 몇 번이고 다시 그리면 돼. 이번엔 끝까지 간다.\""
          ],
          // 곡을 끝까지 그리고 마을로 돌아오면
          after: [
            "…신기해요. 가슴이 하나도 안 무거워요. 미련 대신 따뜻한 것만 남았어요.",
            I + "\"이제 산에 묶여 있을 이유는 없지. 같이 가자, 나비. 막내도.\"",
            "…같이요? 정말요? …네! 오늘부터 도사님 일행이에요. 미미야, 잘 부탁해! 막내도 인사해~ 야옹!"
          ]
        }
      ],
      wait: "막내의 방울 이름표… 중턱 신목 근처에 있을 거예요. 부탁해요, 도사님."
    },
    {
      // 「가질 수 없는 그림」 — 기억을 잃은 채, 이유도 모르고 그냥 마음이 편하고 그림이 좋아서 굴다리에 머무는 강시. 살아 있을 땐 새벽마다 이 벽에 우주를 그리던 소녀.
      id: "riri", name: "리리", unknown: "벽 앞을 서성이는 강시", sprite: "riri", h: 92,
      album: { title: "리리의 앨범", song: "riri_picture" },
      face: "./assets/chars/riri_portrait.webp?v=2",
      npc: { map: "mosanTown", col: 4, row: 24, facing: "left" }, // 모산읍 시내 · 기찻길 아래 공터(굴다리 앞)
      night: true,
      steps: [
        {
          at: "npc",
          say: [
            I + "\"드디어 찾았다!\"",
            "…! 또 쫓아내러 왔어요? …이상하죠. 누가 다가오기만 하면 몸이 먼저 도망치려고 해요. 왜 그런지는 모르겠어요.",
            "저는 제가 누군지 몰라요. 이름도, 어디서 왔는지도. 그냥… 이 굴다리에 있으면 이상하게 마음이 편해요. 그래서 밤마다 여기 있어요.",
            I + "\"쫓아내러 온 거 아니야. …뒤에 저 벽 봐. 지워지다 만 별 그림이랑 글씨가 있네. <b>RiRi</b>… 꽤 멋진데.\"",
            "…도사님도 그렇게 생각해요? 저도 이 그림이 너무 좋아요. 누가 그렸는지는 몰라도, 보고 있으면 가슴이 두근거려요.",
            I + "(강시 소녀를 바라보자, 눈앞에 흐릿한 과거가 번진다 — 새벽, 손전등 불빛, 누군가의 고함. 소녀가 뛰다가 <b>물소리 나는 다리 밑</b>으로 가방을 휙 던진다…)",
            I + "\"…너, 예전에 쫓기다가 뭔가를 던졌어. 개울 위 다리 밑— <b>모산읍 어귀 개울가</b>야.\"",
            "제가요…? 하나도 기억 안 나는데… 도사님 눈엔 그런 게 보여요? …그거 찾으면, 제가 누군지 알 수 있을까요? 도와주실래요?"
          ],
          tracker: "환영 속 가방 찾기 · 모산읍 어귀 다리 밑 개울가(오른쪽 둑)"
        },
        {
          at: { map: "mosanEdge", col: 10, row: 20 },
          item: "낡은 락카 가방",
          say: [
            I + "갈대 사이에 형광 분홍 테이프를 감은 낡은 가방이 걸려 있다. 흔들자 빈 락카 캔이 달그락…",
            I + "가방 끈에 매직으로 쓴 이름 <b>RiRi</b>. 안에는 물에 젖었다 마른 스케치북. 첫 장에 삐뚤빼뚤한 글씨 — <b>\"언젠가 이 동네 모든 벽에 우주를\"</b>",
            I + "…굴다리 벽의 그 태그랑 같은 이름이다. 지워진 그림들의 밑그림이 전부 여기 남아 있었구나."
          ],
          tracker: "락카 가방을 굴다리 앞 강시에게 · 모산읍 시내 기찻길 아래 공터(밤)"
        },
        {
          at: "npc",
          purify: { song: "riri_picture", button: "정화의 부적 그리기" },
          say: [
            "…그 가방. (끈의 글씨를 손끝으로 더듬는다) …리리. <b>리리</b>. …제 이름이에요.",
            "(스케치북을 넘기며) 은하수, 토성, 별자리… 기억나요. 새벽 두 시마다 몰래 나와서 이 굴다리에 그렸어요. 사람들은 <b>낙서</b>라고 부르고 다음 날이면 회색 페인트로 덮었지만요.",
            "관리 아저씨한테 쫓기다가 가방을 던지고 도망쳤던 것도요. …이유도 모르고 그냥 여기가 편했고, 이 그림이 좋았는데… 제가 그린 거였네요.",
            I + "\"리리, 네 그림은 세상이 못 가져도 돼. 네 마음을 읽으니까 가락이 하나 들려. <b>「가질 수 없는 그림」</b>. 그 박자에 맞춰 내가 <b>정화의 부적</b>을 끝까지 그릴게.\"",
            I + "\"미련은 풀고, 그리고 싶은 마음만 남겨 줄 거야. 박자 놓치지 말고 따라와.\"",
            "…제 마음에서 그런 소리가 나요? …좋아요. 좀 시끄러워도 괜찮죠? 칙— 시작해요!"
          ],
          retry: [
            "…아직 벽이 다 안 채워진 느낌이에요. 한 번 더 그려 줄래요?",
            I + "\"당연하지. 그래피티도 덧칠하면서 완성되는 거잖아.\""
          ],
          after: [
            "…와. 가슴이 텅 빈 회색 벽 같았는데, 지금은 우주가 가득해요.",
            I + "\"이제 쫓겨 다닐 필요 없어. 같이 가자, 리리. 출장소 벽은 네 마음대로 칠해.\"",
            "진짜요?! 약속했어요! 오늘부터 이단 강시 사무소 전속 화가, 리리예요. 미미야, 잘 부탁해! 칙칙—♪"
          ]
        }
      ],
      wait: "도사님이 봤다는 그 다리 밑… 모산읍 어귀 개울가요. 저도 궁금해요, 거기 뭐가 있는지."
    },
    {
      // 「레일 위 올라타」 — 넘어져도 깔깔 웃으며 다시 보드에 오르던 스케이터 소녀. 기억을 잃은 채 중앙역 도심 한옥 공원
      //   팔각정 놀이터를 이유도 모르고 맴돈다. 이단이 본 환영(분수 광장 돌다리에서 날아간 보드)을 따라 스케이트보드를 찾아 주면
      //   보드 밑판의 이름 스티커와 함께 이름 · 기억이 돌아온다.
      id: "sora", name: "소라", unknown: "놀이터를 맴도는 강시", sprite: "sora", npcSprite: "sora_q", h: 88, // 보드를 찾기 전엔 보드 없는 그림
      album: { title: "소라의 앨범", song: "sora_rail" },
      face: "./assets/chars/sora_portrait.webp?v=2",
      npc: { map: "mosanCity", col: 5, row: 19, dx: -78, dy: 14, facing: "left" }, // 중앙역 도심 · 한옥 공원 팔각정 놀이터
      steps: [
        {
          at: "npc",
          say: [
            I + "(팔각정 옆 놀이터. 녹색 모자를 쓴 강시 소녀가 미끄럼틀 앞을 빙글빙글 맴돌고 있다)",
            I + "\"드디어 찾았다!\"",
            "…! 누, 누구세요?! 오지 마요—",
            I + "\"놀라지 마. 해치러 온 거 아니야. 도우러 왔어.\" (천천히 손을 내민다)",
            "…도우러요? (내민 손을 한참 바라보다가) …저를요?",
            "저… 뭔가를 잃어버렸어요. 그런데 그게 뭔지 모르겠어요. 발밑이 자꾸 허전하고, 몸이 근질근질한데… 왜 그런지 몰라요.",
            "이름도, 어디서 왔는지도, 아무것도 기억이 안 나요. 그냥 이 놀이터에 있으면 이상하게 웃음이 나요.",
            "…도와주세요. 제가 뭘 잃어버렸는지만이라도 알고 싶어요.",
            I + "(강시 소녀를 바라보자, 눈앞에 흐릿한 과거가 번진다 — 햇살 가득한 오후, 바퀴 구르는 소리. 계단을 박차고 뛰어오르는 소녀, 공중에서 빙글 도는 <b>보드</b>. 꽈당! 넘어지고도 깔깔 웃는 얼굴. 그리고 분수 광장 옆 <b>돌다리</b> 난간에서 미끄러져 개천 쪽으로 날아가는 보드…)",
            I + "\"…보여. 네가 잃어버린 건 <b>스케이트보드</b>야. 오른쪽 <b>분수 광장 옆 돌다리</b> 쪽으로 날아갔어.\"",
            "스케이트…보드? (발끝을 꼼지락거린다) …그 말 들으니까 발이 막 근질근질해요. 찾아 주실래요? 저 여기서 기다릴게요!"
          ],
          tracker: "스케이트보드 찾기 · 중앙역 도심 오른쪽 분수 광장 옆 돌다리"
        },
        {
          at: { map: "mosanCity", col: 15, row: 18 },
          item: "용 그림 스케이트보드",
          say: [
            I + "돌다리 아래 개천 둑, 풀숲에 바퀴 네 개가 하늘을 보고 있다. 낡은 <b>스케이트보드</b>다.",
            I + "밑판엔 금빛 용 그림과 덕지덕지 붙은 스티커들. 긁힌 자국이 수백 개 — 수없이 넘어지고, 수없이 다시 탄 흔적이다.",
            I + "꼬리 쪽 스티커에 매직으로 쓴 글씨 — <b>\"SORA · 넘어져도 다시 올라타!\"</b>"
          ],
          tracker: "스케이트보드를 놀이터의 강시에게 · 중앙역 도심 한옥 공원 팔각정"
        },
        {
          at: "npc",
          purify: { song: "sora_rail", button: "정화의 부적 그리기" },
          say: [
            "그거…! (보드를 받아 들자 손이 떨린다) 바퀴 소리… 이 소리예요. 계속 귀에 맴돌던 소리.",
            "(꼬리 스티커를 손끝으로 쓸며) …소라. <b>소라</b>. 제 이름이에요!",
            "기억나요…! 학교 끝나면 매일 이 공원이랑 도심 골목을 보드 타고 누볐어요. 스케이트 숍 언니가 스티커도 붙여 줬고요.",
            "킥플립 연습하다 몇 번을 넘어졌는지 몰라요. 무릎이 다 까져도 반창고 하나 붙이고 깔깔 웃었어요. 넘어지는 게 하나도 안 무서웠어요.",
            "그런데… 그 다리에서 미끄러진 다음은… 거기서부터는 기억이 안 나요. (보드를 꼭 끌어안는다)",
            I + "\"괜찮아, 소라. 거기까진 안 떠올려도 돼. 네 마음을 읽으니까 가락이 들려. <b>「레일 위 올라타」</b>.\"",
            I + "\"그 박자에 맞춰 <b>정화의 부적</b>을 끝까지 그릴게. 미련은 풀고, 신나게 달리던 마음만 남겨 줄게.\"",
            "레일 위 올라타… (씨익 웃는다) 좋아요! 넘어져도 다시 올라타는 거죠? 부탁해요, 도사님!"
          ],
          retry: [
            "…아직 착지를 못 한 기분이에요. 한 번 더요!",
            I + "\"넘어져도 다시 올라타는 거라며. 이번엔 깔끔하게 착지하자.\""
          ],
          after: [
            "…우와. 발밑이 하나도 허전하지 않아요. 바람 가르는 기분만 남았어요!",
            I + "\"그 보드, 이제 계속 타도 돼. 같이 가자, 소라. 출장소 앞마당 꽤 넓거든.\"",
            "진짜요?! 오늘부터 이단 강시 사무소 스케이터, 소라예요! 미미야, 잘 부탁해! 피스~ ✌"
          ]
        }
      ],
      wait: "스케이트보드… 분수 광장 옆 돌다리 쪽이라고 했죠? 저 여기서 발 구르며 기다릴게요!"
    }
  ];

  PETS = PETS.concat(window.GangsiStories || []); // 원귀의 기억 찾기

  // ---------- 저장 ----------
  var KEY = "gangsi.petQuest";
  var st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { st = {}; }
  try {
    if (/[?&]petreset=1/.test(location.search)) {
      st = {};
      // 동료 앨범 보상도 되돌리기(곡이 다시 잠김)
      var rw = JSON.parse(localStorage.getItem("gangsi_rewards_v1") || "{}") || {};
      PETS.forEach(function (p) { delete rw[p.reward || "pet_" + p.id]; });
      localStorage.setItem("gangsi_rewards_v1", JSON.stringify(rw));
      localStorage.removeItem("gangsi_pet_purify");
    }
    var q = /[?&]pet=(\w+)/.exec(location.search);
    if (q && window.GANGSI_TEST) PETS.forEach(function (p) { if (p.id === q[1] || q[1] === "all") st[p.id] = p.steps.length; }); // ?pet=all 은 시험용 전부
  } catch (e) {}
  // 동료가 된 펫의 앨범 보상 주기(예전에 깬 저장도 챙김)
  function giveAlbum(p) {
    var Rw = window.GangsiLab && window.GangsiLab.rewards;
    if (!p.album || !Rw || !Rw.give) return false;
    var fresh = Rw.give(p.reward || "pet_" + p.id);
    if (fresh && M.engine.refreshMenu) try { M.engine.refreshMenu(); } catch (e) {}
    return fresh;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function stepOf(p) { return st[p.id] || 0; }
  function owned(p) {
    if (stepOf(p) >= p.steps.length) return true;
    var Rw = window.GangsiLab && window.GangsiLab.rewards;
    return !!(p.reward && Rw && Rw.has(p.reward)); // 예전에 곡 보상으로 이미 얻은 동료(유나)
  }
  function isNight() { var T = M.engine.mapTime; return T ? T.isNight() : true; }
  // 열렸나: 원귀 이야기는 그 원귀를 이긴 다음부터
  function open(p) { return !owned(p) && (!p.story || !!(window.GangsiSpirits && window.GangsiSpirits.isWon(p.story))); }
  function follows(p) { var MP = M.engine.mapPet; return !!(p.story && MP && MP.following && MP.following().indexOf(p.pet) >= 0); }
  function here(p, info) { return open(p) && info.mapId === p.npc.map && (!p.night || isNight()); } // 지금 지도에 서 있나

  // ---------- 화면(대화창 · 퀘스트 안내 · 동료 축하) ----------
  var ui = document.getElementById("village-ui");
  function mk(tag, cls, parent) { var e = document.createElement(tag); e.className = cls; (parent || ui).appendChild(e); return e; }
  var box = null, face, nameEl, textEl, nextBtn, tracker, joinEl, cutEl, cutBox, cutImg;
  function buildUi() {
    if (box || !ui) return;
    box = mk("div", "v-dialog pq-dialog hidden");
    face = mk("img", "v-dialog-face pq-face", box);
    nameEl = mk("p", "v-dialog-name pq-name", box);
    textEl = mk("p", "v-dialog-text", box);
    nextBtn = mk("button", "btn-primary pq-next", box);
    nextBtn.type = "button";
    nextBtn.addEventListener("click", nextLine);
    tracker = mk("div", "pq-tracker hidden");
    joinEl = mk("div", "pq-join hidden");
    cutEl = mk("div", "pq-cut hidden"); // 대화 도중 컷신 그림 (대사의 cut)
    cutBox = mk("div", "pq-cut-box", cutEl); // 앨범 틀 (종이 테두리 + 청동 모서리)
    cutImg = mk("img", "pq-cut-img", cutBox);
    cutImg.addEventListener("load", function () { shapeCut(cutImg); });
    window.addEventListener("resize", function () { window.setTimeout(fitCut, 60); });
  }
  // 컷신 칸을 그림 비율에 맞춤 (가로 그림은 wide) — 틀과 그림이 딱 맞고 화면이 허락하는 만큼 크게 (css/ui_fit.css)
  function shapeCut(im) {
    if (!im || !im.naturalWidth) return;
    var ar = im.naturalWidth / im.naturalHeight;
    cutEl.style.setProperty("--ar", ar.toFixed(4));
    cutEl.classList.toggle("wide", ar > 1.1);
    fitCut();
  }
  // 그림이 쓸 수 있는 높이 = 대화창 위까지. 대사 길이마다 그림 크기가 바뀌지 않게, 그림이 떠 있는 동안 가장 긴 대사를 기준으로 잡는다
  function fitCut() {
    if (!talk || !talk.cuts || !box) return;
    var on = false;
    var now = textEl.innerHTML, top = Infinity, all = cutEl.parentNode.getBoundingClientRect();
    talk.lines.forEach(function (ln) {
      if (ln && typeof ln === "object" && "cut" in ln) on = !!ln.cut;
      if (on) { textEl.innerHTML = typeof ln === "string" ? ln.replace(I, "") : ln.text; top = Math.min(top, box.getBoundingClientRect().top); }
    });
    textEl.innerHTML = now;
    if (all.height && top < Infinity) cutEl.style.bottom = Math.max(0, Math.min(70, (1 - (top - all.top) / all.height) * 100)).toFixed(2) + "%";
  }
  var talk = null; // { pet, lines, i, done }
  function openTalk(p, lines, done, lastLabel) {
    buildUi();
    if (!box) return;
    // 미미를 아직 못 만났으면 "미미야, 잘 부탁해" 인사는 뺀다
    var Rw = window.GangsiLab && window.GangsiLab.rewards;
    if (p.id !== "mimi" && !(Rw && Rw.has("mimi"))) lines = lines.map(function (ln) { return typeof ln === "string" ? ln.replace(/ ?미미야, 잘 부탁해[!~]*/, "") : ln; });
    talk = { pet: p, lines: lines, i: 0, done: done, last: lastLabel };
    talk.cuts = {};
    lines.forEach(function (ln) { if (ln && ln.cut) { var im = talk.cuts[ln.cut] = new Image(); im.src = ln.cut; } }); // 컷신 미리 불러오기
    showLine();
    box.classList.remove("hidden");
    fitCut();
    document.body.classList.add("pq-open"); // 대화 중엔 아래쪽 다른 버튼 숨기기
  }
  function showLine() {
    var ln = talk.lines[talk.i], p = talk.pet, who = null, text = ln;
    if (typeof ln === "string" && ln.charAt(0) === I) { who = "idan"; text = ln.slice(1); }
    else if (ln && typeof ln === "object") { who = ln.who; text = ln.text; }
    var sp = who && SPEAKERS[who];
    face.src = sp ? sp.face : p.face;
    nameEl.textContent = sp ? sp.name : owned(p) ? p.name + " · 동료" : (p.unknown || p.name) + (p.story ? " · 기억 찾기" : " · 동료 퀘스트"); // 이름을 되찾기 전엔 '이름 모를' 이름으로
    textEl.innerHTML = text;
    // 컷신: 대사에 cut 이 있으면 그 그림을 띄우고, 다음 cut 이 나오거나 cut: false 이거나 대화가 끝날 때까지 둔다
    if (ln && typeof ln === "object" && "cut" in ln) {
      if (ln.cut) { cutImg.src = ln.cut; shapeCut(talk.cuts[ln.cut]); cutEl.classList.remove("hidden"); cutEl.classList.remove("pq-cut-in"); void cutEl.offsetWidth; cutEl.classList.add("pq-cut-in"); }
      else cutEl.classList.add("hidden");
    }
    // 이야기의 노래: song 이 있으면 그 시각부터, vol 만 있으면 크기만
    var CF = M.engine.cutFx;
    if (CF && p.tune && ln && typeof ln === "object" && (ln.song != null || ln.vol != null)) { if (ln.vol === 0) CF.stop(); else CF.play(p.tune, ln.song, ln.vol); }
    nextBtn.textContent = talk.i < talk.lines.length - 1 ? "다음 ▶" : (talk.last || "알겠어!");
  }
  function nextLine() {
    if (!talk) return;
    if (talk.i < talk.lines.length - 1) { talk.i++; showLine(); return; }
    var done = talk.done;
    talk = null;
    if (M.engine.cutFx) M.engine.cutFx.stop();
    box.classList.add("hidden");
    if (cutEl) cutEl.classList.add("hidden");
    document.body.classList.remove("pq-open");
    if (done) done();
  }
  function setTracker() {
    buildUi();
    if (!tracker) return;
    var text = "";
    for (var i = 0; i < PETS.length && !text; i++) {
      var p = PETS[i], s = stepOf(p);
      if (s > 0 && s < p.steps.length) text = (p.steps[s - 1].tracker || "");
      var pd = pending();
      if (pd && pd.pet === p.id && !owned(p)) text = "정화의 부적 다시 그리기 · " + (p.night ? "밤에 " : "") + (p.unknown || p.name) + "에게";
    }
    var quest = !!text;
    if (!quest && M.engine.nextGoal) text = M.engine.nextGoal(); // 진행 중인 퀘스트가 없으면 다음 목표 (next_goal.js)
    tracker.innerHTML = text;
    tracker.classList.toggle("hidden", !text);
    tracker.classList.toggle("goal", !quest);
  }
  var joinTimer = 0;
  // 받침이 있으면 앞엣것, 없으면 뒤엣것 (이/가)
  function josa(w, a, b) { var c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? a : b; }
  function showJoin(p) {
    buildUi();
    if (!joinEl) return;
    var song = p.album && window.GangsiLab && window.GangsiLab.stage && window.GangsiLab.stage.SONGS[p.album.song];
    joinEl.innerHTML = '<img src="' + p.face + '" alt="" /><b>' + (p.joined ? '<i style="font-style:normal;white-space:nowrap">' + p.joined.title + "</i>" : "새 동료!") + "</b><span>" + (p.joined ? p.joined.text : p.name + josa(p.name, "이", "가") + " 일행이 되었다") + "</span>" +
      (p.album ? '<em class="pq-album">앨범 획득 · ' + p.album.title + (song ? "<small>" + (p.album.got || "「" + song.title + "」 곡이 열렸어요") + "</small>" : "") + "</em>" : "");
    joinEl.classList.remove("hidden");
    joinTimer = p.album ? 4.6 : 3.2;
    var sfx = window.GangsiLab && window.GangsiLab.sfx;
    try { if (sfx && sfx.tick) { sfx.tick(0); setTimeout(function () { sfx.tick(4); }, 120); setTimeout(function () { sfx.tick(8); }, 240); } } catch (e) {}
  }

  // ---------- 단계 진행 ----------
  // ---------- 정화의 부적(곡 플레이) ----------
  var PKEY = "gangsi_pet_purify"; // { pet, song, at, cleared } — play.html(stage_play.js)이 완주하면 cleared = true
  function pending() { try { return JSON.parse(localStorage.getItem(PKEY) || "null"); } catch (e) { return null; } }
  function startPurify(p, step) {
    try { localStorage.setItem(PKEY, JSON.stringify({ pet: p.id, song: step.purify.song, at: Date.now() })); } catch (e) {}
    var diff = "";
    try { diff = localStorage.getItem("gangsi.diff") || ""; } catch (e) {}
    location.href = "./play.html?song=" + encodeURIComponent(step.purify.song) + "&from=pet&pet=" + p.id + (diff ? "&diff=" + diff : "");
  }
  // 곡을 끝까지 그리고 마을로 돌아왔으면: after 대사 → 동료 + 앨범
  function finishPurify() {
    var pd = pending();
    if (!pd || !pd.cleared) return;
    try { localStorage.removeItem(PKEY); } catch (e) {}
    for (var i = 0; i < PETS.length; i++) {
      var p = PETS[i];
      if (p.id !== pd.pet || stepOf(p) >= p.steps.length) continue; // 보상(유나)은 곡 완주 때 먼저 받으니 단계로 판단
      var step = p.steps[p.steps.length - 1];
      st[p.id] = p.steps.length;
      save();
      setTracker();
      openTalk(p, step.after || [], function () { giveAlbum(p); showJoin(p); });
      return;
    }
  }

  function advance(p) {
    var s = stepOf(p), step = p.steps[s];
    if (step.purify) {
      var pd = pending();
      var again = pd && pd.pet === p.id && step.retry;
      openTalk(p, again ? step.retry : step.say, function () { startPurify(p, step); }, step.purify.button);
      return;
    }
    openTalk(p, step.say, function () {
      st[p.id] = s + 1;
      save();
      setTracker();
      if (step.join) { giveAlbum(p); showJoin(p); }
    });
  }
  function near(info, map, col, row) {
    return info.mapId === map && Math.abs(info.col - col) <= 1 && Math.abs(info.row - row) <= 1;
  }
  var lastKey = "";
  function check(info) {
    var key = info.mapId + ":" + info.col + "," + info.row + (isNight() ? "n" : "d");
    if (key === lastKey || info.moving || talk) return;
    lastKey = key;
    for (var i = 0; i < PETS.length; i++) {
      var p = PETS[i], s = stepOf(p);
      if (!open(p)) continue;
      var at = p.steps[s].at;
      var atNpc = here(p, info) && near(info, p.npc.map, p.npc.col, p.npc.row);
      if (at === "npc" && atNpc) { advance(p); return; }
      if (at !== "npc" && near(info, at.map, at.col, at.row)) { advance(p); return; }
      if (atNpc && s > 0) { openTalk(p, [p.wait], null); return; }
    }
  }

  // ---------- 지도 위: 아직 동료가 아닌 펫 세우기 + 머리 위 표시 ----------
  var npcObj = {};
  function npcOf(p) {
    if (!npcObj[p.id]) {
      if (p.id === "yuna" && M.engine.addSpriteSet) M.engine.addSpriteSet("yuna", "yuna_", ["front", "back", "left", "right", "action"]);
      if (p.story && M.engine.addSpriteSet) M.engine.addSpriteSet(p.sprite, p.sprite + "_", ["front", "back", "left", "right", "action"]);
      npcObj[p.id] = { id: "pet_npc_" + p.id, name: p.name, sprite: p.npcSprite || p.sprite, col: p.npc.col, row: p.npc.row,
        px: p.npc.col * TILE + TILE / 2 + (p.npc.dx || 0), py: p.npc.row * TILE + TILE * 0.62 + (p.npc.dy || 0), facing: p.npc.facing || "down", near: false, h: p.sitH || p.h, lift: p.sitH ? 0 : null }; // 앉은 아이는 콩콩 뛰지 않음
    }
    return npcObj[p.id];
  }
  var Pet = M.engine.mapPet;
  if (Pet) {
    var baseAdd = Pet.addItems;
    Pet.addItems = function (items, player, follower, dt) {
      var info = R.getInfo();
      for (var i = 0; i < PETS.length; i++) {
        var p = PETS[i];
        if (!here(p, info)) continue;
        if (stepOf(p) === 0 && follows(p)) continue; // 아직 시작 전이고 따라다니는 중이면 옆에 있으니 따로 세우지 않음
        var o = npcOf(p);
        o.near = Math.abs(info.col - o.col) <= 1 && Math.abs(info.row - o.row) <= 1;
        if (p.sitH) { var t = performance.now() / 1000; o.pose = o.near ? "action" : t % 4.6 < 0.16 ? "blink" : t % 2.4 < 1.2 ? "front" : "breath"; } // 훌쩍훌쩍 · 가까이 가면 고개를 듦
        items.push({ kind: "npc", y: o.py, obj: o });
      }
      baseAdd(items, player, follower, dt);
    };
  }

  function bubble(ctx, x, y, mark, t) {
    y -= Math.abs(Math.sin(t * 4)) * 6;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.fillStyle = mark === "!" ? "#ffd23f" : "#9fd8ff";
    ctx.strokeStyle = "#2a1b06";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -18, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#2a1b06";
    ctx.font = "900 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(mark, 0, -11);
    ctx.restore();
  }
  function sparkle(ctx, x, y, t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var k = 0; k < 5; k++) {
      var a = Math.max(0, Math.sin(t * 3 + k * 1.3));
      ctx.fillStyle = "rgba(255,230,140," + (a * 0.9).toFixed(2) + ")";
      var sx = x + Math.cos(k * 2.1 + t) * 22, sy = y - 30 + Math.sin(k * 1.7 + t * 1.3) * 18;
      ctx.fillRect(sx - 1, sy - 5, 2, 10);
      ctx.fillRect(sx - 5, sy - 1, 10, 2);
    }
    ctx.restore();
  }

  var time = 0, tracked = false;
  var baseRender = R.render;
  R.render = function (ctx, dt) {
    baseRender(ctx, dt);
    time += dt || 0.016;
    if (cutEl && talk && M.engine.cutFx) M.engine.cutFx.frame(cutBox, cutImg, dt || 0.016);
    if (!tracked) { tracked = true; setTracker(); PETS.forEach(function (p) { if (owned(p)) giveAlbum(p); }); finishPurify(); }
    if (joinTimer > 0 && (joinTimer -= dt) <= 0 && joinEl) joinEl.classList.add("hidden");
    var TR = M.engine.mapTravel;
    if (TR && TR.busy()) return;
    var info = R.getInfo();
    try {
      check(info);
      for (var i = 0; i < PETS.length; i++) {
        var p = PETS[i], s = stepOf(p);
        if (!open(p)) continue;
        var at = p.steps[s].at;
        if (here(p, info)) {
          var o = npcOf(p);
          bubble(ctx, o.px - info.camX, o.py - info.camY - o.h - 8, at === "npc" ? (s === 0 ? "!" : "?") : "…", time);
        }
        if (at !== "npc" && info.mapId === at.map) sparkle(ctx, at.col * TILE + TILE / 2 - info.camX, at.row * TILE + TILE * 0.62 - info.camY, time);
      }
    } catch (e) {}
  };

  M.engine.petQuest = {
    pets: PETS,
    // 동료가 된 퀘스트 펫 목록(얻은 차례) → mimi_pet 이 줄줄이 따라오게 그린다
    owned: function () { return PETS.filter(function (p) { return owned(p) && !p.reward; }).map(function (p) { return { id: p.id, sprite: p.sprite, name: p.name, h: p.h }; }); },
    stepOf: function (id) { for (var i = 0; i < PETS.length; i++) if (PETS[i].id === id) return stepOf(PETS[i]); return -1; },
    talking: function () { return !!talk; },
    // 이야기 도중(1단계를 들은 뒤)엔 그 자리에서 기다리므로 따라오는 줄에서 잠깐 빠진다 (mimi_pet.js)
    waiting: function (petId) { return PETS.some(function (p) { return p.story && p.pet === petId && open(p) && stepOf(p) > 0; }); },
    // 이제 시작할 수 있는 원귀 이야기의 안내 한 줄 (next_goal.js)
    storyGoal: function () { for (var i = 0; i < PETS.length; i++) if (PETS[i].story && open(PETS[i]) && stepOf(PETS[i]) === 0) return PETS[i].goal; return ""; },
    // 미니맵(minimap.js)에 찍을 퀘스트 목표: 진행 중인 펫 전부 + 아직 시작 안 한 펫 중 맨 앞 하나
    targets: function () {
      var out = [], fresh = false, Rw = window.GangsiLab && window.GangsiLab.rewards;
      // 원귀 이야기는 안내 글(next_goal.js)과 같은 차례로: 미미를 만난 뒤면 맨 앞
      var list = PETS.slice();
      if (Rw && Rw.has("mimi")) list.sort(function (a, b) { return (b.story ? 1 : 0) - (a.story ? 1 : 0); });
      list.forEach(function (p) {
        if (!open(p)) return;
        var s = stepOf(p), at = p.steps[s].at;
        if (s === 0 && !p.story) { if (fresh) return; fresh = true; }
        if (at === "npc") out.push({ map: p.npc.map, col: p.npc.col, row: p.npc.row, mark: s === 0 ? "!" : "?", name: p.unknown || p.name, night: !!p.night });
        else out.push({ map: at.map, col: at.col, row: at.row, mark: "✦", name: p.steps[s].item || "단서", night: false });
      });
      return out;
    },
    reset: function () { st = {}; save(); setTracker(); lastKey = ""; }
  };
})();
