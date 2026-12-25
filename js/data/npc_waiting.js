/**
 * 대기 중인 주민 명단 — 중앙역 도심에서 어울리는 자리가 없어 잠시 뺀 사람들 (게임에는 안 나옴 · 어느 페이지에서도 안 불러옴)
 * 쓰는 법: 새 마을 지도 파일의 "npcs" 에 한 줄을 옮기고 col/row(칸)와 x/y(발 위치 픽셀)를 적는다. 대사는 그 마을에 맞게 고친다.
 * 그림: assets/chars/<sprite>_front.webp (정면 한 장) · js/engine/kim_sprites.js 의 도심 주민 목록에 이름(city_ 뺀 것)을 다시 적으면 나옴
 */
window.Moshan = window.Moshan || {};
window.Moshan.waitingNpcs = [
 {"id": "city_chef", "name": "푸드트럭 만수", "facing": "down", "role": "rumor", "sprite": "city_chef", "line": "푸드트럭 만수 · \"떡볶이 한 컵 먹고 가! 요즘 밤만 되면 트럭 옆에서 누가 냄새만 맡고 사라진다니까?\"", "h": 92},
 {"id": "city_florist", "name": "꽃집 수연", "facing": "down", "role": "rumor", "sprite": "city_florist", "line": "꽃집 수연 · \"꽃은 기억을 담는대요. 이름을 잊은 영혼한테도 꽃 한 송이쯤은 필요하지 않을까요?\"", "h": 92},
 {"id": "city_rider", "name": "배달 민수", "facing": "down", "role": "rumor", "sprite": "city_rider", "line": "배달 민수 · \"중앙역 쪽은 길이 복잡해! 아, 놀이터에 강시가 있다는 소문 들었어? 배달 갈 때 무섭더라.\"", "h": 92},
 {"id": "city_fire", "name": "소방관 상호", "facing": "down", "role": "rumor", "sprite": "city_fire", "line": "소방관 상호 · \"불은 안 났는데 신고가 자꾸 들어와. 차가운 파란 불꽃이 보였다나? 그건 우리 일이 아닌 것 같은데…\"", "h": 92},
 {"id": "city_sanit", "name": "환경미화원 선희", "facing": "down", "role": "rumor", "sprite": "city_sanit", "line": "환경미화원 선희 · \"새벽에 청소하다 보면 별걸 다 주워. 누군가 애타게 찾던 물건일지도 모르니까 함부로 못 버려.\"", "h": 92},
 {"id": "city_fitness", "name": "트레이너 민혁", "facing": "down", "role": "rumor", "sprite": "city_fitness", "line": "트레이너 민혁 · \"하나, 둘! 강시는 뛸 때 무릎을 안 굽힌다던데, 그럼 하체 운동은 어떻게 하지?\"", "h": 92},
 {"id": "city_mechanic", "name": "정비공 진수", "facing": "down", "role": "rumor", "sprite": "city_mechanic", "line": "정비공 진수 · \"고칠 수 없는 건 없어! …라고 말하고 싶은데, 부서진 마음은 내 공구로는 안 되더라.\"", "h": 92},
 {"id": "city_police2", "name": "경찰 지원", "facing": "down", "role": "rumor", "sprite": "city_police2", "line": "경찰 지원 · \"교차로 정리 중입니다! 요즘 '도사'라는 분이 시내에 왔다던데, 혹시 그쪽이세요?\"", "h": 92},
 {"id": "city_emt", "name": "구급대원 민석", "facing": "down", "role": "rumor", "sprite": "city_emt", "line": "구급대원 민석 · \"출동했는데 아무도 없었어. 대신 바닥에 오래된 운동화 한 짝만 있더라.\"", "h": 92}
];
