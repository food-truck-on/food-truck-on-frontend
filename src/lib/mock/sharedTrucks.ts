import { mockFetch, type MockScenario } from "./mockFetch";
import type { SharedTruck } from "@/lib/api/types";

/**
 * 공유 링크(`/t/:slug`) 목데이터. 슬러그마다 영업 상태가 다르게 넣어 두어
 * 주소만 바꿔서 네 화면을 다 볼 수 있다.
 *
 *   /t/takoyaki-dalin              영업 중 (긴 메뉴명 · 품절 메뉴 포함)
 *   /t/gilgeori-tteokbokki         준비 중
 *   /t/wangmandu-halmeoni          영업 종료
 *   /t/sotddukkeong-dakgangjeong   오늘은 쉬어요
 *   /t/yeonnam-bungeoppang         영업 중 (주변 트럭 화면용, 2026-11-30 추가)
 *   /t/dakkochi-hyeongje           준비 중 (주변 트럭 화면용, 2026-11-30 추가)
 *   /t/아무거나                     없는 트럭
 *
 * 손님 주변 트럭 화면(`/nearby`)도 이 트럭들을 쓴다(nearbyTrucks.ts). 목록과 상세 시트가 같은 값을 보이게
 * 원본을 한 곳에 둔다. 주변 화면에 영업 중·준비 중이 둘씩은 있어야 해서 마지막 두 대를 더했다.
 *
 * **슬러그 규칙은 `[미정]`이다(product-rules.md "공유 링크").** 여기 슬러그는 영문 임시값이고,
 * 생성 규칙과 중복 처리는 정하지 않았다. 트럭 이름도 화면흐름도의 예시를 그대로 썼다.
 *
 * 사장님 화면 목데이터(trucks.ts · sessions.ts)와는 따로 논다. 사장님이 오픈해도 여기는 안 바뀐다.
 * 사장님 쪽은 브라우저 메모리에 있고, 이 페이지는 서버에서 그려지기 때문이다. 연동하면 서버 한 곳으로 모인다.
 *
 * **여기 없는 슬러그는 실제 API로 간다(2026-11-17).** 화면은 이 파일이 아니라 lib/api/customer.ts의
 * getSharedTruck을 부르고, 그 함수가 슬러그를 보고 목데이터와 실제 API를 가른다.
 */
const sharedTrucks: Record<string, SharedTruck> = {
  "takoyaki-dalin": {
    id: 1,
    name: "타코야끼 달인",
    status: "open",
    location_label: "홍대입구역 3번 출구 앞",
    open_time: "16:00",
    close_time: "21:00",
    distance_m: null,
    latitude: 37.5577,
    longitude: 126.9248,
    menus: [
      { id: 1, name: "타코야끼 8알", price: 5000, is_sold_out: false },
      { id: 2, name: "타코야끼 12알", price: 7000, is_sold_out: false },
      { id: 3, name: "매콤 크림치즈 타코야끼 세트", price: 9000, is_sold_out: false },
      { id: 4, name: "치즈 타코야끼", price: 6000, is_sold_out: true },
    ],
  },
  "gilgeori-tteokbokki": {
    id: 2,
    name: "길거리 떡볶이",
    status: "preparing",
    location_label: "홍익대 정문 앞",
    open_time: "15:00",
    close_time: "20:00",
    distance_m: null,
    latitude: 37.5513,
    longitude: 126.9249,
    menus: [
      { id: 11, name: "국물 떡볶이", price: 4000, is_sold_out: false },
      { id: 12, name: "모둠 튀김", price: 5000, is_sold_out: false },
    ],
  },
  "wangmandu-halmeoni": {
    id: 3,
    name: "왕만두 할머니",
    status: "closed",
    location_label: "KT&G 상상마당 앞",
    open_time: "10:00",
    close_time: "18:00",
    distance_m: null,
    latitude: 37.5509,
    longitude: 126.9214,
    menus: [{ id: 21, name: "고기 왕만두 5개", price: 5000, is_sold_out: false }],
  },
  "sotddukkeong-dakgangjeong": restDay(4, "솥뚜껑 닭강정"),
  "yeonnam-bungeoppang": {
    id: 5,
    name: "연남 붕어빵",
    status: "open",
    location_label: "경의선숲길 연남동 입구",
    open_time: "13:00",
    close_time: "20:00",
    distance_m: null,
    latitude: 37.5592,
    longitude: 126.9236,
    menus: [
      { id: 31, name: "팥 붕어빵 3개", price: 2000, is_sold_out: false },
      { id: 32, name: "슈크림 붕어빵 3개", price: 2000, is_sold_out: true },
    ],
  },
  "dakkochi-hyeongje": {
    id: 6,
    name: "닭꼬치 형제",
    status: "preparing",
    location_label: "걷고싶은거리 버스킹존 옆",
    open_time: "17:00",
    close_time: "23:00",
    distance_m: null,
    latitude: 37.5548,
    longitude: 126.9221,
    menus: [
      { id: 41, name: "소금 닭꼬치", price: 3500, is_sold_out: false },
      { id: 42, name: "데리야끼 닭꼬치", price: 3500, is_sold_out: false },
      { id: 43, name: "청양마요 닭껍질 꼬치 두 개 세트", price: 6000, is_sold_out: false },
    ],
  },
};

/** 오늘 세션이 없는 트럭. 명세에 없어 가정한 모양이다(types.ts SharedTruck) */
function restDay(id: number, name: string): SharedTruck {
  return {
    id,
    name,
    status: null,
    location_label: null,
    open_time: null,
    close_time: null,
    distance_m: null,
    latitude: null,
    longitude: null,
    menus: [],
  };
}

/** 슬러그와 트럭 목록. 주변 트럭 목데이터(nearbyTrucks.ts)가 이 원본에서 만든다 */
export function mockSharedTruckEntries(): [string, SharedTruck][] {
  return Object.entries(sharedTrucks);
}

/** 목데이터에 있는 슬러그인가. 있으면 실제 API를 부르지 않는다(lib/api/customer.ts) */
export function isMockSharedSlug(slug: string): boolean {
  return Object.hasOwn(sharedTrucks, slug);
}

/**
 * 6-2. GET /api/v1/customer/food-trucks/:shareSlug 의 목데이터. 없는 슬러그면 null.
 *
 * @param scenario 서버에는 주소창이 없어서 페이지가 ?mock= 값을 받아 넘긴다.
 *                 ?mock=empty 는 "오늘은 쉬어요"를 보여준다
 */
export function getMockSharedTruck(
  slug: string,
  scenario: MockScenario,
): Promise<SharedTruck | null> {
  const truck = isMockSharedSlug(slug) ? sharedTrucks[slug] : null;
  const rest = truck ? restDay(truck.id, truck.name) : null;
  return mockFetch(truck, rest, scenario);
}
