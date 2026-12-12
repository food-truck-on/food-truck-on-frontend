"use client";

import { useQuery } from "@tanstack/react-query";
import type * as Leaflet from "leaflet";
import { queryKeys } from "@/lib/query/keys";
import { pickAddress, type VworldAddressResponse } from "./address";

/**
 * 브이월드(국토교통부 공간정보 오픈플랫폼) 지도 설정. 화면은 브이월드를 직접 부르지 않고 여기만 거친다.
 * 지도 그리기는 MapView.tsx(Leaflet)가 맡는다.
 *
 * 키는 `.env`의 NEXT_PUBLIC_VWORLD_KEY. 브이월드 > 오픈API > 인증키 발급에서 받는다(무료, 카드 등록 없음).
 * **인증키 발급 때 적은 서비스 URL(도메인)에서만 동작한다.** 로컬·배포 주소를 모두 등록해야 지도가 뜬다.
 * 인증키에는 유효기간이 있다. 만료되면 지도가 "error"가 된다 — 인증키 관리 화면에서 연장한다.
 *
 * 카카오맵에서 옮겼다(2026-12-12). 카카오는 계정당 앱 하나만 무료라 이 앱에서는 비즈월렛(신용카드)이 필요했다.
 */

/**
 * 지도 상태.
 *   loading  Leaflet을 불러오고 인증키를 확인하는 중
 *   ready    지도를 그릴 수 있다. leaflet을 MapView에 넘긴다
 *   error    키가 없거나, 등록 안 된 주소거나, 만료됐거나, 브이월드가 응답하지 않는다
 */
export type MapState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; leaflet: typeof Leaflet };

/** 지도 기본 중심. 보여줄 위치가 하나도 없을 때만 쓴다 (서울시청) */
export const DEFAULT_CENTER = { lat: 37.5666, lng: 126.9784 };

const KEY = process.env.NEXT_PUBLIC_VWORLD_KEY ?? "";

/**
 * 배경지도(WMTS) 타일 주소. 위가 0인 XYZ 방식이라 Leaflet 기본값 그대로 쓴다.
 * Base 레이어는 6~19단계만 있다. 6보다 멀리 빼면 빈 화면이 된다.
 */
export const MAP_TILE_URL = `https://api.vworld.kr/req/wmts/1.0.0/${KEY}/Base/{z}/{y}/{x}.png`;
export const MAP_MIN_ZOOM = 6;
export const MAP_MAX_ZOOM = 19;

/**
 * 출처 표기. 브이월드 이용약관 제13조가 오픈플랫폼으로 만들었음을 표기하라고 한다. 가리거나 지우지 않는다.
 * 정해진 문구는 찾지 못해서 기관 이름을 적었다.
 */
export const MAP_ATTRIBUTION = "© 브이월드(국토교통부)";

/**
 * 인증키를 확인하는 타일 하나(7단계 서울). 키가 틀리거나 등록 안 된 주소면 그림 대신 XML 오류가 와서
 * 이미지 불러오기가 실패한다. 이걸로 "지도를 불러오지 못했어요"를 보일지 정한다.
 */
const PROBE_TILE_URL = MAP_TILE_URL.replace("{z}", "7").replace("{y}", "49").replace("{x}", "109");

function probeTile(): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("브이월드 지도 타일을 불러오지 못했어요"));
    image.src = PROBE_TILE_URL;
  });
}

async function loadMap(): Promise<typeof Leaflet> {
  if (!KEY) throw new Error("NEXT_PUBLIC_VWORLD_KEY가 비어 있어요");
  const [leafletModule] = await Promise.all([import("leaflet"), probeTile()]);
  // leaflet은 CommonJS라 번들러에 따라 default 안에 들어 있다
  return ((leafletModule as { default?: typeof Leaflet }).default ??
    leafletModule) as typeof Leaflet;
}

/**
 * 지도를 그릴 준비. 여러 화면에서 불러도 Leaflet과 확인 타일은 한 번만 받는다(같은 쿼리 키).
 * Leaflet은 브라우저에서만 불러온다 — 서버에서 불러오면 window가 없어서 깨진다.
 */
export function useMapStatus(): MapState {
  const query = useQuery({
    queryKey: queryKeys.mapSdk,
    queryFn: loadMap,
    staleTime: Infinity,
    gcTime: Infinity,
    // 모듈 객체는 일반 객체가 아니다. 이전 값과 비교해 섞지 않는다
    structuralSharing: false,
  });

  if (query.isPending) return { status: "loading" };
  if (query.isError) return { status: "error" };
  return { status: "ready", leaflet: query.data };
}

let callbackSeq = 0;

/**
 * 좌표를 사람이 읽는 주소로 바꾼다. 도로명 주소가 있으면 도로명, 없으면 지번.
 *
 * 브이월드 주소 API는 다른 주소에서 fetch로 부를 수 없다(CORS 헤더가 없다). 대신 JSONP(callback)를 지원해서
 * script 태그로 부른다. 서버(Cloudflare Worker)에서 중계하는 방법은 해외·클라우드 IP를 막는다는 보고가 있어 쓰지 않았다.
 *
 * @example
 * await reverseGeocode(37.5666, 126.9784) // "서울특별시 중구 세종대로 110"
 */
export function reverseGeocode(lat: number, lng: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const callbackName = `__vworldAddress${++callbackSeq}`;
    const callbacks = window as unknown as Record<string, unknown>;
    const script = document.createElement("script");

    const timer = window.setTimeout(() => finish(new Error("주소 응답이 늦어요")), 8000);

    function finish(result: string | Error) {
      window.clearTimeout(timer);
      delete callbacks[callbackName];
      script.remove();
      if (result instanceof Error) reject(result);
      else resolve(result);
    }

    callbacks[callbackName] = (data: VworldAddressResponse) => {
      const address = pickAddress(data);
      finish(address ?? new Error(`주소를 찾지 못했어요 (${data.response?.status ?? "응답 없음"})`));
    };

    const params = new URLSearchParams({
      service: "address",
      request: "getAddress",
      version: "2.0",
      crs: "epsg:4326",
      point: `${lng},${lat}`,
      type: "both",
      zipcode: "false",
      format: "json",
      key: KEY,
      callback: callbackName,
    });
    script.src = `https://api.vworld.kr/req/address?${params}`;
    script.onerror = () => finish(new Error("주소 서버에 연결하지 못했어요"));
    document.head.appendChild(script);
  });
}
