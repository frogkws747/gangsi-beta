/**
 * 모산리 시작 마을 맵 데이터 (방식 A: 통짜 베이스 + 동일 좌표 0px 오버레이)
 * - 원본 해상도: 1530x2720 (정확한 18x32 격자, 1타일 = 85px)
 * - 렌더 순서: baseImage -> riverRipples(Canvas 도트 반짝임) -> Y-정렬 캐릭터/NPC -> overlayImage
 */
(function () {
  window.Moshan = window.Moshan || {};
  window.Moshan.data = window.Moshan.data || {};
  window.Moshan.data.maps = window.Moshan.data.maps || {};
  window.Moshan.data.maps.mosanVillage = {
  "id": "mosanVillage",
  "name": "모산리 (시작 마을)",
  "method": "A_SINGLE_BASE_PLUS_OVERLAY",
  "width": 1530,
  "height": 2720,
  "cols": 18,
  "rows": 32,
  "tileSize": 85,
  "assets": {
    "baseImage": "./assets/maps/mosan_village_base.webp",
    "baseFallbackPng": "./assets/maps/mosan_village_base.png",
    "overlayImage": "./assets/maps/mosan_village_overlay.webp",
    "overlayFallbackPng": "./assets/maps/mosan_village_overlay.png"
  },
  "tileLegend": {
    "0": "walkable",
    "1": "blocked",
    "2": "easter_egg_grass",
    "3": "river_water",
    "4": "portal_or_door"
  },
  "collisionGrid": [
    "111111110011111133",
    "111111110011111133",
    "111111110011111331",
    "111111114411111331",
    "111111110011113311",
    "111111110011113311",
    "110000110000133111",
    "100000000000000011",
    "111011110000003111",
    "111011110011113111",
    "111011110011111111",
    "000000000001111111",
    "110011110011111111",
    "110011110011111111",
    "110040000004040400",
    "000000000000000004",
    "000000000000000004",
    "111111100001110011",
    "111111100000000111",
    "111111100001111111",
    "110011100001111111",
    "100011100001111111",
    "111011100001111111",
    "111011100002221111",
    "111011100002221111",
    "100000000002220011",
    "100000000000000003",
    "333333330033333033",
    "333333300033330033",
    "111111110011110011",
    "111111110011111111",
    "111111110011111111"
  ],
  "spawns": {
    "player": {
      "name": "김이단",
      "col": 6,
      "row": 15,
      "px": 532,
      "py": 1345,
      "facing": "right",
      "note": "모산파 출장소 문 바로 앞 시작 지점"
    },
    "starterJiangshi": {
      "name": "게으른 스타터 강시",
      "col": 7,
      "row": 15,
      "px": 594,
      "py": 1350,
      "facing": "right"
    },
    "tutorialRival": {
      "name": "라이벌 백도사 (1대1 튜토리얼)",
      "col": 9,
      "row": 15,
      "px": 805,
      "py": 1355,
      "facing": "left",
      "triggerCols": [
        7,
        8
      ],
      "triggerRows": [
        14,
        15,
        16
      ],
      "triggerNote": "출장소에서 2~3칸 앞으로 걸어 나오면 느낌표(!) 뜨며 1대1 튜토리얼 배틀 개시"
    }
  },
  "portals": [
    {
      "id": "nightMountain",
      "name": "밤산 출몰지 입구",
      "tiles": [
        [
          8,
          3
        ],
        [
          9,
          3
        ]
      ],
      "target": "mountain_01",
      "to": "mountainMid",
      "arrive": [9, 30, "up"]
    },
    {
      "id": "toEdge",
      "name": "모산읍 어귀로 (오른쪽 길)",
      "tiles": [[17, 15], [17, 16]],
      "to": "mosanEdge",
      "arrive": [1, 15, "right"]
    },
    {
      "id": "moshanOffice",
      "name": "모산파 출장소",
      "tiles": [
        [
          4,
          14
        ]
      ],
      "target": "office_interior"
    },
    {
      "id": "convStore",
      "name": "24시 편의점",
      "tiles": [
        [
          11,
          14
        ]
      ],
      "target": "conv_store"
    },
    {
      "id": "pawnShop",
      "name": "전당포",
      "tiles": [
        [
          13,
          14
        ]
      ],
      "target": "pawn_shop"
    },
    {
      "id": "hardwareShop",
      "name": "철물점",
      "tiles": [
        [
          15,
          14
        ]
      ],
      "target": "hardware_shop"
    }
  ],
  "easterEggs": [
    {
      "id": "mosan_golden_grass",
      "name": "반짝이는 숨은 풀숲",
      "col": 12,
      "row": 24,
      "px": 1068,
      "py": 2075,
      "hiddenFromLedgerUntilFound": true,
      "hint": "마을 어딘가 울타리 너머 풀숲에서 금빛이 반짝인다는 소문이 있다."
    }
  ],
  "npcs": [
    {"id": "npc_go_dalbae", "name": "고달배", "col": 5, "row": 14, "x": 480, "y": 1262, "facing": "down", "role": "partner", "sprite": "go"},
    {"id": "npc_soonja", "name": "순자 할매", "col": 12, "row": 18, "x": 1090, "y": 1540, "facing": "down", "role": "rumor", "sprite": "soonja", "line": "순자 할매 · \"아이고 이단아, 밥은 먹고 다니냐? 텃밭 파 좀 가져가라. 강시도 파 먹으면 기운 난대이~\"", "h": 92},
    {"id": "npc_park", "name": "박영감", "col": 12, "row": 7, "x": 1050, "y": 655, "facing": "down", "role": "lore", "sprite": "park", "line": "박영감 · \"에헴! 당산나무 그늘엔 해 진 뒤에 함부로 들어가지 말게. 밤산에서 내려온 것들이 그 그늘을 좋아하거든.\"", "h": 94},
    {"id": "npc_jisoo", "name": "편의점 지수", "col": 12, "row": 14, "x": 1030, "y": 1245, "facing": "down", "role": "side_request", "sprite": "jisoo", "line": "24시 편의점 지수 · \"삑! 컵라면 하나 1,200원이요. 새벽에 강시 손님이 와서 삼각김밥을 통째로 사 갔어요…\"", "h": 96},
    {"id": "npc_minwoo", "name": "민우", "col": 5, "row": 25, "x": 470, "y": 2200, "facing": "right", "role": "kid", "sprite": "minwoo", "line": "동네 꼬마 민우 · \"형! 내 새총 부적 봤어? 이거 맞으면 강시도 멈춘다? …아마도?\"", "h": 82},
    {"id": "npc_han", "name": "한사장", "col": 14, "row": 14, "x": 1232, "y": 1245, "facing": "down", "role": "shop", "sprite": "han", "line": "전당포 한사장 · \"흠… 이 부적, 진품이군. 오래된 물건엔 원귀가 붙기 쉬우니 값은 좀 깎아야겠어.\"", "h": 100},
    {"id": "npc_kang", "name": "강반장", "col": 16, "row": 14, "x": 1388, "y": 1250, "facing": "down", "role": "shop", "sprite": "kang", "line": "철물점 강반장 · \"출장소 문 삐걱대면 말만 해! 렌치 하나면 다 고쳐. 강시 관짝도 고쳐 줄까? 하하!\"", "h": 100},
    {"id": "npc_chulsoo", "name": "철수 삼촌", "col": 4, "row": 26, "x": 394, "y": 2280, "facing": "left", "role": "farmer", "sprite": "chulsoo", "line": "농부 철수 삼촌 · \"올해 배추 농사 대박이여! 근데 밤마다 누가 배추를 콩콩 뛰면서 뽑아 가더라고…\"", "h": 96},
    {"id": "npc_harin", "name": "하린", "col": 7, "row": 14, "x": 610, "y": 1264, "facing": "left", "role": "streamer", "sprite": "harin", "line": "스트리머 하린 · \"여러분 안녕~ 지금 모산리 강시 출장소 앞이에요! 이단 도사님, 한 마디만 해 주세요!\"", "h": 90},
    {"id": "npc_taeho", "name": "태호", "col": 3, "row": 15, "x": 315, "y": 1285, "facing": "right", "role": "rider", "sprite": "taeho", "line": "배달 라이더 태호 · \"부웅~ 모산리 끝까지 15분 컷! 근데 밤산 쪽 주문은 좀… 거긴 강시가 길을 막더라고요.\"", "h": 96}
  ],
  "riverRipples": [
    {
      "x": 1430,
      "y": 118,
      "phase": 0.72
    },
    {
      "x": 1486,
      "y": 118,
      "phase": 1.68
    },
    {
      "x": 1430,
      "y": 162,
      "phase": 1.3
    },
    {
      "x": 1374,
      "y": 250,
      "phase": 1.49
    },
    {
      "x": 1318,
      "y": 338,
      "phase": 1.68
    },
    {
      "x": 1262,
      "y": 426,
      "phase": 1.87
    },
    {
      "x": 1318,
      "y": 426,
      "phase": 2.82
    },
    {
      "x": 1150,
      "y": 558,
      "phase": 1.68
    },
    {
      "x": 1206,
      "y": 558,
      "phase": 2.64
    },
    {
      "x": 1206,
      "y": 602,
      "phase": 3.21
    },
    {
      "x": 1150,
      "y": 690,
      "phase": 3.4
    },
    {
      "x": 1150,
      "y": 734,
      "phase": 3.97
    },
    {
      "x": 1206,
      "y": 734,
      "phase": 4.92
    },
    {
      "x": 1206,
      "y": 778,
      "phase": 5.5
    },
    {
      "x": 1262,
      "y": 866,
      "phase": 1.31
    },
    {
      "x": 1206,
      "y": 2318,
      "phase": 0.4
    },
    {
      "x": 1262,
      "y": 2318,
      "phase": 1.35
    },
    {
      "x": 1430,
      "y": 2318,
      "phase": 4.2
    },
    {
      "x": 1486,
      "y": 2318,
      "phase": 5.16
    },
    {
      "x": 534,
      "y": 2362,
      "phase": 2.1
    },
    {
      "x": 590,
      "y": 2362,
      "phase": 3.06
    },
    {
      "x": 646,
      "y": 2362,
      "phase": 4.01
    },
    {
      "x": 870,
      "y": 2362,
      "phase": 1.54
    },
    {
      "x": 926,
      "y": 2362,
      "phase": 2.49
    },
    {
      "x": 982,
      "y": 2362,
      "phase": 3.44
    },
    {
      "x": 1038,
      "y": 2362,
      "phase": 4.39
    },
    {
      "x": 1094,
      "y": 2362,
      "phase": 5.34
    },
    {
      "x": 1150,
      "y": 2362,
      "phase": 0.02
    },
    {
      "x": 422,
      "y": 2406,
      "phase": 0.77
    },
    {
      "x": 478,
      "y": 2406,
      "phase": 1.72
    }
  ]
};
})();
