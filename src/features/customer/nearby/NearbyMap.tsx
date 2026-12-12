"use client";

import skeleton from "@/components/Skeleton/skeleton.module.css";
import type { LatLng } from "@/lib/geo";
import { MapOverlay, MapView } from "@/lib/map/MapView";
import type { MapState } from "@/lib/map/vworld";
import type { NearbyTruck } from "@/lib/api/types";
import styles from "./NearbyMap.module.css";

type Props = {
  /** useMapStatus()의 결과 */
  mapState: MapState;
  center: LatLng;
  /** 손님 위치. 위치 없이 보는 중이면 null — 파란 점을 찍지 않는다 */
  me: LatLng | null;
  trucks: NearbyTruck[];
  selectedId: number | null;
  onSelect: (truck: NearbyTruck) => void;
};

/**
 * 주변 트럭 지도. 피그마 손님 `01 지도`의 지도 자리.
 *
 * 기본 마커 그림은 브랜드 표현이 안 돼서 MapOverlay로 핀을 직접 그린다(docs/frontend.md).
 * 핀은 상태별로 다르다.
 *   영업 중 — 주황으로 꽉 찬 원        준비 중 — 흰 원 + 회색 테두리(속이 빈 모양)
 *   선택됨  — 한 단계 크고 위에 이름표
 * 상태를 색으로만 말하지 않는다. 꽉 참/빔으로 모양이 다르고, 핀마다 "이름, 영업 중" 같은 이름을 붙였다.
 * 같은 내용이 아래 목록에 글자로 다 있어서 지도가 안 떠도 화면은 동작한다.
 */
export function NearbyMap({ mapState, center, me, trucks, selectedId, onSelect }: Props) {
  if (mapState.status === "loading") {
    return <div className={`${styles.skeleton} ${skeleton.bone}`} aria-hidden="true" />;
  }

  if (mapState.status === "error") {
    return (
      <div className={styles.fallback} role="status">
        <p className={styles.fallbackTitle}>지도를 불러오지 못했어요</p>
        <p className={styles.fallbackDesc}>아래 목록에서 트럭을 눌러도 위치와 메뉴를 볼 수 있어요</p>
      </div>
    );
  }

  return (
    // 지도 위 손짓은 지도를 움직이는 것이다. 당겨서 새로고침이 가로채지 않게 표시한다
    <div className={styles.map} data-no-pull>
      <MapView
        leaflet={mapState.leaflet}
        center={center}
        zoom={15}
        className={styles.canvas}
        aria-label="주변 트럭 지도"
      >
        {me ? (
          <MapOverlay position={me} anchor="center" zIndex={1}>
            <span className={styles.me} aria-label="내 위치" role="img" />
          </MapOverlay>
        ) : null}

        {trucks.map((truck) => {
          const selected = truck.id === selectedId;
          const isOpen = truck.status === "open";
          return (
            <MapOverlay
              key={truck.id}
              position={{ lat: truck.latitude, lng: truck.longitude }}
              zIndex={selected ? 3 : 2}
            >
              <button
                type="button"
                className={styles.pin}
                aria-label={`${truck.name}, ${isOpen ? "영업 중" : "준비 중"}`}
                aria-pressed={selected}
                onClick={() => onSelect(truck)}
              >
                {selected ? <span className={styles.pinLabel}>{truck.name}</span> : null}
                <span
                  className={[
                    styles.pinHead,
                    isOpen ? styles.pinOpen : styles.pinPreparing,
                    selected ? styles.pinSelected : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-hidden="true"
                >
                  🚚
                </span>
              </button>
            </MapOverlay>
          );
        })}
      </MapView>

      {/* 핀 모양이 무엇을 뜻하는지. 점 모양은 목록의 상태 배지와 같다 */}
      <ul className={styles.legend} aria-hidden="true">
        {me ? (
          <li className={styles.legendItem}>
            <span className={styles.legendMe} />내 위치
          </li>
        ) : null}
        <li className={styles.legendItem}>
          <span className={styles.legendOpen} />
          영업 중
        </li>
        <li className={styles.legendItem}>
          <span className={styles.legendPreparing} />
          준비 중
        </li>
      </ul>
    </div>
  );
}
