/**
 * 중앙역 도심 지도 데이터 (1530x2720, 18x32칸, 85px) — 모산읍 시내 오른쪽 · 큰길 아래 끝은 달빛동 재개발구역 · 고층 빌딩가, 중앙역, 개천, 한옥 공원, 분수 광장, 학교
 * 그림: 사용자 그림 4장(2×2)을 이어 붙임 (아래 두 장 위쪽 흐린 줄은 잘라냄)
 * 깊이맵: 그림의 도로·보도(낮음) / 건물(높음)을 나눠 만든 단순 깊이 (AI 깊이 추정 아님)
 * 가림(overlay): 걸을 수 있는 칸 위로 튀어나온 건물 · 고가철로 · 정류장 지붕 · 나무
 * collisionGrid: 1 막힘 / 0 통과
 */
(function () {
  window.Moshan = window.Moshan || {};
  window.Moshan.data = window.Moshan.data || {};
  window.Moshan.data.maps = window.Moshan.data.maps || {};
  window.Moshan.data.maps.mosanCity = {
 "id": "mosanCity",
 "name": "중앙역 도심",
 "cols": 18,
 "rows": 32,
 "tileSize": 85,
 "width": 1530,
 "height": 2720,
 "assets": {
  "baseImage": "./assets/maps/mosan_city_base.webp?v=1",
  "overlayImage": "./assets/maps/mosan_city_overlay.webp?v=2",
  "depthImage": "./assets/maps/mosan_city_depth.jpg?v=4"
 },
 "collisionGrid": [
  "111111011111111111",
  "111111011111111111",
  "111111011111111111",
  "111111000011100001",
  "111111011111000001",
  "111111011111000001",
  "111111011111011111",
  "111111000000011111",
  "100000000000000000",
  "111111011111011111",
  "111111011111011111",
  "111111011111011111",
  "111111011111011111",
  "000000000000000000",
  "101111011111011111",
  "101111011111011111",
  "101111011111011111",
  "000000000000011111",
  "101101011111000000",
  "101100011111011111",
  "101101011111011111",
  "101101011111011111",
  "000000000000000000",
  "101111011111011111",
  "101111011111011111",
  "101111011111011111",
  "101111011111011111",
  "101011011111011111",
  "000000000000000000",
  "111011011111011111",
  "111011011111011111",
  "111011011111011111"
 ],
 "spawns": {
  "player": {
   "col": 1,
   "row": 13,
   "facing": "right"
  }
 },
 "portals": [
  {
   "id": "toTown",
   "name": "모산읍 시내로",
   "tiles": [
    [
     0,
     13
    ]
   ],
   "to": "mosanTown",
   "arrive": [
    16,
    10,
    "left"
   ]
  },
  { "id": "toMoon", "name": "달빛동 재개발구역으로", "tiles": [[6, 31]], "to": "mosanMoon", "arrive": [8, 1, "down"] }
 ],
 "npcs": [
  {"id": "city_baker", "name": "제과점 보미", "col": 9, "row": 12, "x": 810, "y": 1092, "facing": "down", "role": "rumor", "sprite": "city_baker", "line": "제과점 보미 · \"새벽에 빵 굽다 보면 창밖에 파란 불빛이 둥둥 떠다녀요. 무섭기보단… 쓸쓸해 보였어요.\"", "h": 92},
  {"id": "city_barista", "name": "바리스타 지호", "col": 17, "row": 19, "x": 1450, "y": 1690, "facing": "down", "role": "rumor", "sprite": "city_barista", "line": "바리스타 지호 · \"아메리카노 한 잔 할래요? 밤 손님 중에 컵만 들고 우두커니 서 있다 사라지는 분이 있어요.\"", "h": 92},
  {"id": "city_guide", "name": "교통 안내 용식", "col": 7, "row": 12, "x": 640, "y": 1088, "facing": "down", "role": "rumor", "sprite": "city_guide", "line": "교통 안내 용식 · \"초록불에 건너요~ 신호 지키는 강시는 없어도, 이 할아버지는 지킨다고!\"", "h": 92},
  {"id": "city_police", "name": "경찰 은지", "col": 15, "row": 7, "x": 1330, "y": 655, "facing": "down", "role": "rumor", "sprite": "city_police", "line": "경찰 은지 · \"순찰 중입니다. 밤에 수상한 그림자를 보면 혼자 쫓아가지 말고 신고하세요.\"", "h": 92},
  {"id": "city_mail", "name": "집배원 동준", "col": 3, "row": 12, "x": 330, "y": 1090, "facing": "down", "role": "rumor", "sprite": "city_mail", "line": "집배원 동준 · \"주소 없는 편지가 자꾸 나와요. 받는 사람 이름 칸이 비어 있는 편지… 누가 쓴 걸까요?\"", "h": 92},
  {"id": "city_books", "name": "서점 채연", "col": 8, "row": 21, "x": 720, "y": 1855, "facing": "down", "role": "rumor", "sprite": "city_books", "line": "서점 채연 · \"옛날 책에 그러더라고요. 잃어버린 물건을 찾으면 잃어버린 기억도 돌아온다고.\"", "h": 92},
  {"id": "city_musician", "name": "거리 악사 준우", "col": 9, "row": 17, "x": 801, "y": 1455, "facing": "down", "role": "rumor", "sprite": "city_musician", "line": "거리 악사 준우 · \"이 멜로디 어때? 사람 마음에도 노래가 하나씩 숨어 있대. 들을 줄 아는 사람만 듣는다지.\"", "h": 92},
  {"id": "city_store", "name": "편의점 민지", "col": 2, "row": 27, "x": 225, "y": 2314, "facing": "down", "role": "rumor", "sprite": "city_store", "line": "편의점 민지 · \"어서 오세요~ 24시간 여니까 별 손님이 다 와요. 어젯밤엔 거스름돈 대신 부적을 두고 간 손님도 있었어요.\"", "h": 92},
  {"id": "city_barber", "name": "바버 도윤", "col": 8, "row": 16, "x": 681, "y": 1428, "facing": "down", "role": "rumor", "sprite": "city_barber", "line": "바버 도윤 · \"머리 다듬고 가요! 도사님은 앞머리를 짧게 해야 부적이 잘 붙는다던데? 농담이야.\"", "h": 92},
  {"id": "city_pharma", "name": "약사 유리", "col": 10, "row": 27, "x": 880, "y": 2314, "facing": "down", "role": "rumor", "sprite": "city_pharma", "line": "약사 유리 · \"요즘 밤에 잠 못 드는 분들이 많아요. 다들 무언가에 홀린 것 같은 꿈을 꾼대요.\"", "h": 92},
  {"id": "city_yoga", "name": "요가 강사 소연", "col": 15, "row": 19, "x": 1300, "y": 1660, "facing": "down", "role": "rumor", "sprite": "city_yoga", "line": "요가 강사 소연 · \"분수 소리 들으며 숨 고르기~ 마음이 고요해야 다른 이의 마음도 보인대요.\"", "h": 92},
  {"id": "city_tkd", "name": "태권도 관장 태현", "col": 14, "row": 27, "x": 1215, "y": 2314, "facing": "down", "role": "rumor", "sprite": "city_tkd", "line": "태권도 관장 태현 · \"태권! 우리 애들이 그러는데, 학교 운동장에 밤마다 누가 혼자 공을 찬대.\"", "h": 92},
  {"id": "city_groomer", "name": "펫 미용사 채원", "col": 14, "row": 21, "x": 1210, "y": 1857, "facing": "down", "role": "rumor", "sprite": "city_groomer", "line": "펫 미용사 채원 · \"강아지들이 가끔 아무도 없는 곳을 보고 꼬리를 흔들어요. 우리 눈엔 안 보이는 친구가 있나 봐요.\"", "h": 92},
  {"id": "city_dev", "name": "개발자 현우", "col": 13, "row": 4, "x": 1157, "y": 363, "facing": "down", "role": "rumor", "sprite": "city_dev", "line": "개발자 현우 · \"야근하고 막차 타러 가는 길이에요. 역 플랫폼에서 누가 매일 같은 기차만 기다린대요.\"", "h": 92},
  {"id": "city_office", "name": "회사원 설희", "col": 14, "row": 7, "x": 1200, "y": 655, "facing": "down", "role": "rumor", "sprite": "city_office", "line": "회사원 설희 · \"출근길에 늘 같은 자리에 서 있는 학생이 있었는데… 어느 날 보니 발이 땅에 안 닿더라고요.\"", "h": 92},
  {"id": "city_cleaner", "name": "거리 청소 성진", "col": 2, "row": 15, "x": 205, "y": 1312, "facing": "down", "role": "rumor", "sprite": "city_cleaner", "line": "거리 청소 성진 · \"허허, 젊은이. 이 길 쓴 지 삼십 년이야. 사람도 귀신도 다 이 길로 지나가지.\"", "h": 92},
  {"id": "city_busker", "name": "버스커 태양", "col": 14, "row": 12, "x": 1235, "y": 1092, "facing": "down", "role": "rumor", "sprite": "city_busker", "line": "버스커 태양 · \"오늘 밤도 노래할 거야. 박수 쳐 주는 손님 중에 반은 안 보이는 손님이라는 소문이 있어서 더 신나!\"", "h": 92},
  {"id": "city_skater", "name": "스케이터 하루", "col": 2, "row": 19, "x": 202, "y": 1667, "facing": "down", "role": "rumor", "sprite": "city_skater", "line": "스케이터 하루 · \"놀이터를 빙빙 도는 언니를 봤는데… 발소리가 하나도 안 났어.\"", "h": 92},
  {"id": "city_influencer", "name": "인플루언서 세아", "col": 14, "row": 19, "x": 1198, "y": 1682, "facing": "down", "role": "rumor", "sprite": "city_influencer", "line": "인플루언서 세아 · \"라이브 켰는데 화면에만 누가 같이 찍혔어! 조회수는 터졌는데… 좀 무서워.\"", "h": 92},
  {"id": "city_dogwalker", "name": "산책하는 준영", "col": 4, "row": 21, "x": 365, "y": 1800, "facing": "down", "role": "rumor", "sprite": "city_dogwalker", "line": "산책하는 준영 · \"우리 코코가 자꾸 놀이터 쪽으로 끌고 가요. 거기 뭐가 있나?\"", "h": 92},
  {"id": "city_tourist", "name": "관광객 레이나", "col": 16, "row": 5, "x": 1373, "y": 450, "facing": "down", "role": "rumor", "sprite": "city_tourist", "line": "관광객 레이나 · \"중앙역은 처음이에요! 지도에 없는 골목이 자꾸 보이는데, 여기 원래 이런 곳이에요?\"", "h": 92}
 ],
 "lights": [],
 "falls": [],
 "waterFx": 0,
 "enterLine": "중앙역 도심 · 빗물에 젖은 큰길 위로 간판 불빛이 번진다. 고층 빌딩 사이로 기차 소리가 울린다."
};
})();
