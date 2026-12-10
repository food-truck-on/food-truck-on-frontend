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
 * 2-1. GET /api/v1/food-trucks/me — 내 푸드트럭 조회
 *
 * - share_url: 명세 안에서도 표기가 달라 수정을 요청해 둔 상태다. 지금은 명세 그대로 문자열로 둔다
 * - today_session: 오늘 세션이 아직 없을 때 null이 오는지 명세에 없다. 확인 필요
 * - 트럭이 없는 사장님에게는 404가 온다. 목데이터는 그 경우 null을 돌려준다(trucks.ts)
 */
export type MyFoodTruck = {
  id: number;
  name: string;
  share_url: string;
  today_session: {
    status: SessionStatus;
    location_label: string;
    menu_count: number;
  };
};

/**
 * POST /api/v1/food-trucks — 푸드트럭 등록. 요청 본문은 `{ name }` 하나다.
 * 응답에 today_session은 없다.
 */
export type CreateFoodTruckResult = Pick<MyFoodTruck, "id" | "name" | "share_url">;

/** 3-1. GET /api/v1/food-trucks/:foodTruckId/locations — 자주 가는 장소 (배열의 한 칸) */
export type SavedLocation = {
  id: number;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  /**
   * **명세에 없는 칸이다. 2026-09-21 백엔드에 추가를 요청했다(status.md).**
   * 별을 켠 장소는 목록 맨 위에 고정된다. 이름이 다르게 정해지면 여기만 고친다.
   */
  is_favorite: boolean;
};

/** 별 켜기·끄기 응답. 엔드포인트가 아직 없어 요청해 둔 모양이다(status.md) */
export type LocationFavoriteResult = {
  id: number;
  is_favorite: boolean;
};

/**
 * 3-4. PATCH /api/v1/sessions/:sessionId/location — 요청 본문
 *
 * - location_id: 자주 가는 장소에서 골랐을 때만 그 id를 보낸다.
 *   "현재 위치 불러오기"로 정하면 고른 장소가 없어서 **null로 보낸다.**
 *   명세 예시에는 숫자만 있어 null을 받아 주는지 확인이 필요하다(status.md)
 * - location_label: 손님 화면과 홈에 그대로 뜨는 문구. 자주 가는 장소면 address, 현재 위치면 주소 검색 결과
 */
export type SessionLocationRequest = {
  location_id: number | null;
  latitude: number;
  longitude: number;
  location_label: string;
};

/** 3-4. PATCH /api/v1/sessions/:sessionId/location — 응답 */
export type SessionLocationResult = {
  session_id: number;
  location_label: string;
  latitude: number;
  longitude: number;
};

/**
 * 4-1. GET /api/v1/food-trucks/:foodTruckId/menus — 메뉴 목록 조회 (배열의 한 칸)
 *
 * - sold_out_date: 품절이 아니면 null, 품절이면 "2026-09-09" 같은 날짜 글자
 * - 오늘(KST) 날짜가 아니면 서버가 is_sold_out을 false로 내려준다. 프론트에서 날짜를 비교하지 않는다
 */
export type Menu = {
  id: number;
  name: string;
  price: number;
  is_sold_out: boolean;
  sold_out_date: string | null;
  is_active: boolean;
};

/** 4-2. POST /api/v1/food-trucks/:foodTruckId/menus — 메뉴 추가 요청 본문 */
export type NewMenu = Pick<Menu, "name" | "price">;

/**
 * 5-1. GET /api/v1/food-trucks/:foodTruckId/sessions/today — 오늘 세션 조회
 *
 * - 오늘 세션이 아직 없을 때 뭐가 오는지 명세에 없다. 백엔드에 물어봐 둔 상태다(status.md).
 *   답이 오기 전까지 `getTodaySession()`이 null을 돌려주는 것으로 가정하고 화면을 만든다
 * - menus: 명세 예시가 `{ id: 1, name: "타코야끼 8알 외 2개" }`로 **데이터가 아니라 화면 문구**다.
 *   "외 N개"는 프론트가 조합할 몫이라 수정 요청을 걸어 뒀다(status.md). 지금은 명세 그대로 둔다
 * - open_time / close_time이 없다. 피그마 `05 홈 / 영업시간 모달`에서 정한 값을
 *   저장할 곳도, 홈에 다시 띄울 곳도 없다. 손님용 6-1·6-2에만 있다 → status.md에 요청 추가
 */
export type TodaySession = {
  id: number;
  date: string;
  status: SessionStatus;
  location_label: string;
  menu_count: number;
  menus: { id: number; name: string }[];
  /**
   * **아직 명세에 없는 두 칸이다. 2026-09-20 백엔드에 추가를 요청했다.**
   * 손님용 6-1·6-2에는 같은 이름으로 이미 있어서 그 이름을 그대로 썼다.
   * 홈(`12`·`15`)이 영업시간을 표시하므로 없으면 화면을 못 만든다.
   * 답이 오면 이 주석을 지운다. 이름이 다르게 정해지면 여기만 고친다.
   */
  open_time: string | null;
  close_time: string | null;
};

/**
 * 영업시간 저장 — **명세에 없는 엔드포인트다. 2026-09-20 백엔드에 신설을 요청했다(status.md).**
 * 요청해 둔 모양은 `PATCH /api/v1/sessions/:sessionId/hours`. 칸 이름은 6-1·6-2에 이미 있는 것을 따랐다.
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
 * 4-5. POST /api/v1/sessions/:sessionId/menus/import-yesterday — 어제 메뉴 불러오기
 * 어제 세션의 메뉴 스냅샷(SessionMenu)을 오늘 세션으로 복사한다(product-rules.md "영업").
 *
 * - 어제 영업을 안 했을 때 무엇이 오는지 명세에 없다. imported_count가 0으로 온다고 가정한다(status.md)
 */
export type ImportYesterdayResult = {
  imported_count: number;
  menus: { id: number; name: string; price: number; is_sold_out: boolean }[];
};

/**
 * 6-2. GET /api/v1/customer/food-trucks/:shareSlug — 공유 링크로 보는 트럭 한 대
 *
 * - status: **화면이 쓰는 모양이다. 백엔드 응답과 이 칸 하나가 다르다(2026-11-17 배포본 확인).**
 *   백엔드는 오늘 세션이 없어도 "closed"를 주고 null은 주지 않는다. 화면은 "오늘은 쉬어요"(null)와
 *   "영업 종료"(closed)를 가르므로, lib/api/customer.ts가 응답을 받아 null로 바꿔 준다
 * - open_time · close_time: 백엔드 값은 예정 시각이 아니라 오픈·마감을 누른 시각이다. 영업 중에는 close_time이 null이다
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
