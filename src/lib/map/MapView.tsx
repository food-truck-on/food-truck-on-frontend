"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { LatLng } from "@/lib/geo";
import { MAP_ATTRIBUTION, MAP_MAX_ZOOM, MAP_MIN_ZOOM, MAP_TILE_URL } from "./vworld";

/**
 * 지도 그리기. 화면은 Leaflet을 직접 부르지 않고 여기(MapView · MapOverlay)만 거친다.
 *
 * Leaflet은 불러오는 순간 window를 찾아서 서버에서 그리면 깨진다. 그래서 정적으로 import하지 않고
 * useMapStatus()가 브라우저에서 불러 둔 모듈(leaflet)을 받아 쓴다. 지도는 status가 "ready"일 때만 그린다
 * (그래서 이 파일의 컴포넌트는 브라우저에서만 그려진다 — document를 바로 써도 된다).
 */

type MapContextValue = { L: typeof Leaflet; map: Leaflet.Map };

const MapContext = createContext<MapContextValue | null>(null);

type MapViewProps = {
  /** useMapStatus()가 "ready"일 때 준 Leaflet 모듈 */
  leaflet: typeof Leaflet;
  /** 지도 가운데. 바뀌면 부드럽게 옮겨 간다 */
  center: LatLng;
  /** 처음 확대 단계. 클수록 가깝다(16 ≈ 동네 골목, 15 ≈ 동네 한 바퀴) */
  zoom: number;
  className?: string;
  "aria-label"?: string;
  children?: ReactNode;
};

/**
 * 지도 한 장. 브이월드 배경지도 위에 children(MapOverlay)을 올린다.
 *
 * 처음 만들 때의 center·zoom으로 지도를 만들고, 그 뒤 center가 바뀌면 panTo로 옮긴다
 * (카카오맵 isPanto와 같은 동작). zoom은 처음 값만 쓴다 — 사용자가 손으로 바꾼 확대를 덮지 않는다.
 */
export function MapView({
  leaflet: L,
  center,
  zoom,
  className,
  "aria-label": ariaLabel,
  children,
}: MapViewProps) {
  const [map, setMap] = useState<Leaflet.Map | null>(null);
  /** 처음 만들 때만 쓰는 값. 바뀌어도 지도를 다시 만들지 않는다 */
  const initial = useRef({ center, zoom });

  // 칸이 화면에 붙는 순간 지도를 만들고, 떨어지면 치운다(React 19 ref 정리 함수)
  const containerRef = useCallback(
    (container: HTMLDivElement | null) => {
      if (!container) return;
      const instance = L.map(container, {
        center: initial.current.center,
        zoom: initial.current.zoom,
        minZoom: MAP_MIN_ZOOM,
        maxZoom: MAP_MAX_ZOOM,
        zoomControl: false,
        attributionControl: false,
      });
      L.control.attribution({ prefix: false }).addAttribution(MAP_ATTRIBUTION).addTo(instance);
      L.tileLayer(MAP_TILE_URL, { minZoom: MAP_MIN_ZOOM, maxZoom: MAP_MAX_ZOOM }).addTo(instance);

      setMap(instance);
      return () => {
        instance.remove();
        setMap(null);
      };
    },
    [L],
  );

  // 가운데가 바뀌면 옮긴다. 처음 그릴 때는 이미 그 자리라 움직이지 않는다
  useEffect(() => {
    if (!map) return;
    const current = map.getCenter();
    if (current.lat === center.lat && current.lng === center.lng) return;
    map.panTo(center);
  }, [map, center.lat, center.lng]); // eslint-disable-line react-hooks/exhaustive-deps -- 좌표 값이 같으면 새 객체여도 옮기지 않는다

  return (
    <div ref={containerRef} className={className} role="region" aria-label={ariaLabel}>
      {map ? <MapContext.Provider value={{ L, map }}>{children}</MapContext.Provider> : null}
    </div>
  );
}

type MapOverlayProps = {
  position: LatLng;
  /**
   * 좌표가 내용의 어디를 가리키나.
   *   bottom  아래 가운데(핀 끝) — 카카오 CustomOverlayMap yAnchor=1
   *   center  한가운데(내 위치 점)
   */
  anchor?: "bottom" | "center";
  /** 겹칠 때 위에 올 순서. 클수록 위 */
  zIndex?: number;
  children: ReactNode;
};

/**
 * 지도 위에 React로 그린 내용을 올린다. 기본 마커 그림은 브랜드 표현이 안 돼서 쓰지 않는다(docs/frontend.md).
 *
 * 크기 0짜리 Leaflet 마커를 좌표에 두고, 그 안에 children을 포털로 그린다.
 * 마커 자체는 손짓을 받지 않는다(interactive: false). 안쪽 버튼만 누를 수 있다 — 버튼에 pointer-events: auto를 준다.
 */
export function MapOverlay({ position, anchor = "bottom", zIndex = 0, children }: MapOverlayProps) {
  const context = useContext(MapContext);
  /** children을 그려 넣을 칸. 마커가 이 칸을 그대로 아이콘으로 쓴다 */
  const [element] = useState(() => document.createElement("div"));
  const markerRef = useRef<Leaflet.Marker | null>(null);

  useEffect(() => {
    if (!context) return;
    const { L, map } = context;
    const marker = L.marker(position, {
      icon: L.divIcon({ className: "", html: element, iconSize: [0, 0] }),
      interactive: false,
      keyboard: false,
    }).addTo(map);
    // 누른 손짓이 지도 끌기·확대로 번지지 않게 한다
    L.DomEvent.disableClickPropagation(element);
    markerRef.current = marker;
    return () => {
      marker.remove();
      markerRef.current = null;
    };
  }, [context, element]); // eslint-disable-line react-hooks/exhaustive-deps -- 위치·순서는 아래에서 바꾼다. 마커를 다시 만들지 않는다

  useEffect(() => {
    markerRef.current?.setLatLng(position);
  }, [position.lat, position.lng]); // eslint-disable-line react-hooks/exhaustive-deps -- 좌표 값으로만 비교한다

  useEffect(() => {
    markerRef.current?.setZIndexOffset(zIndex * 1000);
  }, [zIndex, context]);

  return createPortal(
    <div
      style={{
        position: "absolute",
        transform: anchor === "bottom" ? "translate(-50%, -100%)" : "translate(-50%, -50%)",
      }}
    >
      {children}
    </div>,
    element,
  );
}
