/**
 * 브이월드 좌표 → 주소(Geocoder API 2.0 getAddress) 응답에서 보여줄 주소 한 줄을 고른다.
 * 부르는 쪽은 lib/map/vworld.ts의 reverseGeocode다. 순수 함수라 따로 두고 테스트한다.
 */

/**
 * 이 파일에서 쓰는 만큼만 적은 응답 모양. 오류여도 HTTP 200이라 status로 판단한다.
 * 가이드 표는 type을 ROAD / PARCEL로 적지만 실제 응답은 소문자(road / parcel)다(2026-12-12 실측).
 * 어느 쪽이 와도 되게 대소문자를 가리지 않는다.
 */
export type VworldAddressResponse = {
  response?: {
    status?: "OK" | "NOT_FOUND" | "ERROR";
    result?: { type?: string; text?: string }[];
  };
};

/**
 * 도로명 주소가 있으면 도로명, 없으면 지번. 둘 다 없거나 오류면 null.
 *
 * @example
 * pickAddress({ response: { status: "OK", result: [
 *   { type: "parcel", text: "서울특별시 중구 태평로1가 31" },
 *   { type: "road", text: "서울특별시 중구 세종대로 110" },
 * ] } }) // "서울특별시 중구 세종대로 110"
 */
export function pickAddress(data: VworldAddressResponse): string | null {
  if (data.response?.status !== "OK") return null;
  const results = data.response.result ?? [];
  const text = (type: "road" | "parcel") =>
    results.find((item) => item.type?.toLowerCase() === type && item.text?.trim())?.text?.trim();
  return text("road") ?? text("parcel") ?? null;
}
