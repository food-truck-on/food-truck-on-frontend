/**
 * 백엔드 API 응답 모양을 그대로 옮긴 타입.
 * 원본: https://github.com/food-truck-on/food-truck-on-backend/blob/main/API_SPEC.md
 *
 * **필드 이름을 바꾸지 마라.** `is_sold_out` 같은 snake_case도 그대로 둔다.
 * 프론트 입맛대로 `isSoldOut`으로 바꾸면 연동할 때 전부 다시 고쳐야 한다.
 */

/** 소셜 로그인 제공자. 명세 1-1 */
export type SocialProvider = "kakao" | "google";

/**
 * 1-1. POST /api/v1/auth/social — 소셜 로그인 응답
 *
 * - 요청은 `{ provider, provider_token }`이다. frontend.md는 "code를 넘긴다"라고 적었는데
 *   명세는 provider_token이다. 어느 쪽인지 확인이 필요하다(2026-11-05, status.md)
 * - is_new_user: true면 원래는 가게 정보 등록(00-1~00-4)으로 가야 한다. MVP에서 뺀 화면이라 지금은 홈으로 보낸다
 */
export type SocialLoginResult = {
  access_token: string;
  refresh_token: string;
  user: { id: number; nickname: string };
  is_new_user: boolean;
};

/** 오늘 영업 상태. 명세 2-1, 5-1 */
export type SessionStatus = "preparing" | "open" | "closed";

/**
 * FOOD-TRUCK-1. GET /api/v1/food-trucks/me — 내 푸드트럭 조회
 *
 * - share_url: 프론트 주소 + `/t/{슬러그}`. 화면은 슬러그만 떼어 지금 배포된 주소로 링크를 만든다(lib/site.ts)
 * - today_session: 오늘 세션이 아직 없으면 null. 위치를 정하지 않았으면 location_label이 null
 * - 트럭이 없는 사장님에게는 404가 온다. lib/api/owner.ts가 null로 바꾼다
 */
export type MyFoodTruck = {
  id: number;
  name: string;
  /** 트럭 소개글. 없으면 null. 화면에는 아직 쓰지 않는다 */
  description?: string | null;
  share_url: string;
  today_session: {
    status: SessionStatus;
    location_label: string | null;
    menu_count: number;
  } | null;
};

/**
 * FOOD-TRUCK-2. POST /api/v1/food-trucks — 푸드트럭 등록. 요청 본문은 `{ name }`(소개글 `description`은 선택, 지금 화면은 보내지 않는다).
 * 응답에 today_session은 없다.
 */
export type CreateFoodTruckResult = Pick<MyFoodTruck, "id" | "name" | "description" | "share_url">;

/** LOCATION-1. GET /api/v1/food-trucks/:foodTruckId/locations — 자주 가는 장소 (배열의 한 칸) */
export type SavedLocation = {
  id: number;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  /** 맨 위 고정. 별을 켠 장소는 목록 맨 위에 둔다(2026-12-10 백엔드 반영, LOCATION-5) */
  is_favorite: boolean;
};

/** LOCATION-5 별 켜기·끄기 결과. 백엔드는 장소 전체를 주고 화면은 이 두 칸만 쓴다 */
export type LocationFavoriteResult = {
  id: number;
  is_favorite: boolean;
};

/**
 * LOCATION-4. PUT /api/v1/sessions/:sessionId/location — 요청 본문
 *
 * - location_id: 자주 가는 장소에서 골랐을 때만 그 id를 보낸다. "현재 위치 불러오기"로 정하면 null
 * - location_label: 손님 화면과 홈에 그대로 뜨는 문구. 자주 가는 장소면 address, 현재 위치면 주소 검색 결과
 * - open_time · close_time: 영업시간(`HH:mm`). **보내지 않으면 서버가 저장된 값을 그대로 둔다**, null이면 비운다
 */
export type SessionLocationRequest = {
  location_id: number | null;
  latitude: number;
  longitude: number;
  location_label: string;
  open_time?: string | null;
  close_time?: string | null;
};

/** LOCATION-4 응답. 좌표는 소수 7자리로 저장된 값이다 */
export type SessionLocationResult = {
  session_id: number;
  location_label: string;
  latitude: number;
  longitude: number;
  open_time?: string | null;
  close_time?: string | null;
};

/**
 * MENU-1. GET /api/v1/food-trucks/:foodTruckId/menus — 메뉴 목록 조회 (배열의 한 칸)
 *
 * - is_sold_out: **오늘(KST) 품절로 바꾼 메뉴만 true.** 어제 품절은 서버가 false로 내려준다. 프론트에서 날짜를 비교하지 않는다
 * - is_active: 판매 중인지. 오픈 전 오늘 세션의 메뉴는 판매 중 메뉴 전체다(STORE-SESSION-1)
 */
export type Menu = {
  id: number;
  name: string;
  price: number;
  is_sold_out: boolean;
  is_active: boolean;
};

/** MENU-2. POST /api/v1/food-trucks/:foodTruckId/menus — 메뉴 추가 요청 본문. 이름 1~30자, 가격 0~10,000,000 정수 */
export type NewMenu = Pick<Menu, "name" | "price">;

/**
 * MENU-6. PUT /api/v1/food-trucks/:foodTruckId/menus/:menuId/sold-out — 품절 반전 결과
 * sold_out_date: 품절이면 오늘(KST, "2026-12-12"), 해제면 null
 */
export type SoldOutResult = Pick<Menu, "id" | "name" | "is_sold_out"> & {
  sold_out_date: string | null;
};

/**
 * STORE-SESSION-1. GET /api/v1/food-trucks/:foodTruckId/sessions/today — 오늘 세션 조회 혹은 생성
 *
 * - 오늘 세션이 없으면 백엔드가 만들어 준다(status "preparing", 위치 없음). 실제 API에서는 null이 오지 않는다
 * - menus: 오픈 전에는 트럭의 판매 중 메뉴 전체, 오픈 뒤에는 오픈 때 저장한 메뉴. `{ id, name }` 목록이다.
 *   "… 외 N개" 같은 요약은 화면이 만든다(lib/api/owner.ts `menuSummary`)
 * - location_label · open_time · close_time: 정하지 않았으면 null. 영업시간은 위치 설정(LOCATION-4)과 함께 저장한다
 */
export type TodaySession = {
  id: number;
  date: string;
  status: SessionStatus;
  location_label: string | null;
  menu_count: number;
  menus: { id: number; name: string }[];
  open_time: string | null;
  close_time: string | null;
};

/**
 * 영업시간 저장. 영업시간만 바꾸는 API는 없고 위치 설정(LOCATION-4)에 함께 보낸다(lib/api/locations.ts `setSessionHours`).
 */
export type SessionHoursRequest = {
  open_time: string;
  close_time: string;
};

export type SessionHoursResult = {
  session_id: number;
  open_time: string;
  close_time: string;
};

/**
 * MENU-5. POST /api/v1/sessions/:sessionId/menus/import-yesterday — 어제 메뉴 불러오기
 * 어제 세션의 메뉴 스냅샷을 트럭 메뉴로 되살린다(지워진 메뉴는 새로 만들고, 있던 메뉴는 판매 중으로 돌린다).
 *
 * - 어제 영업이 없으면 imported_count 0, menus 빈 배열
 * - imported_count는 **이미 판매 중이던 메뉴도 센다.** 새로 생긴 개수가 아니다
 * - 오늘 세션이 이미 오픈·종료했으면 409
 */
export type ImportYesterdayResult = {
  imported_count: number;
  menus: { id: number; name: string; price: number; is_sold_out: boolean }[];
};

/**
 * 6-2. GET /api/v1/customer/food-trucks/:shareSlug — 공유 링크로 보는 트럭 한 대
 *
 * - status: 오늘 세션이 없거나 위치를 정하지 않았으면 null이다. 화면은 "오늘은 쉬어요"로 그린다(2026-12-10 명세 확인)
 * - open_time · close_time: 사장님이 위치를 정할 때 넣은 영업 예정 시각. 넣지 않았으면 null이다
 * - 없는 슬러그는 404가 온다(배포본 확인). 함수는 null을 돌려준다
 * - distance_m: 명세에 있지만 6-2에는 lat·lng를 보낼 칸이 없어 계산할 수 없다(9/8 요청).
 *   이 화면은 위치 권한을 묻지 않으므로 거리를 쓰지 않는다
 */
export type SharedTruck = {
  id: number;
  name: string;
  status: SessionStatus | null;
  location_label: string | null;
  open_time: string | null;
  close_time: string | null;
  distance_m: number | null;
  latitude: number | null;
  longitude: number | null;
  menus: { id: number; name: string; price: number; is_sold_out: boolean }[];
};

/**
 * 6-1. GET /api/v1/customer/food-trucks/nearby?lat=&lng= — 주변 트럭 (배열의 한 칸)
 *
 * **응답 모양을 확인하지 못했다(2026-11-30).** 백엔드 문서 서버가 잠들어 답하지 않았다.
 * 6-2 응답(`SharedTruck`)에서 메뉴를 빼고 아래 한 칸을 더한 모양으로 가정했다. 연동할 때 맞춘다.
 *
 * - share_slug: **명세에 없는 칸이다.** 2026-09-15에 추가를 요청했다(status.md).
 *   6-1은 id만 주는데 상세(6-2)는 슬러그로 조회해서, 이 칸이 없으면 목록에서 상세로 갈 길이 없다
 * - status: 오늘 세션이 있는 트럭만 온다고 본다. 쉬는 트럭(6-2의 null)은 목록에 없다
 * - distance_m: 위치를 보내지 않았으면 null. 미터
 * - 메뉴는 없다. 시트를 열 때 6-2로 따로 받는다
 */
export type NearbyTruck = {
  id: number;
  name: string;
  share_slug: string;
  status: SessionStatus;
  location_label: string;
  open_time: string | null;
  close_time: string | null;
  distance_m: number | null;
  latitude: number;
  longitude: number;
};

/** 5-2. POST /api/v1/sessions/:sessionId/open — 오픈하기 */
export type OpenResult = {
  id: number;
  status: SessionStatus;
  opened_at: string;
  share_url: string;
};

/** 5-3. POST /api/v1/sessions/:sessionId/close — 영업 종료 */
export type CloseResult = {
  id: number;
  status: SessionStatus;
};
