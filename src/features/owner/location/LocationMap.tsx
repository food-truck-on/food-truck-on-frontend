"use client";

import { Icon } from "@/components/Icon/Icon";
import skeleton from "@/components/Skeleton/skeleton.module.css";
import { MapOverlay, MapView } from "@/lib/map/MapView";
import type { MapState } from "@/lib/map/vworld";
import styles from "./LocationScreen.module.css";

type Props = {
  /** useMapStatus()의 결과 */
  mapState: MapState;
  /** 지도 가운데. 고른 위치가 있으면 그 위치 */
  center: { lat: number; lng: number };
  /** 고른 위치. 없으면 핀을 찍지 않는다 */
  picked: { lat: number; lng: number; name: string } | null;
};

/**
 * 위치 정하기 화면의 지도. 피그마 `02` `03`의 지도 목업 자리.
 *
 * 기본 마커 그림은 브랜드 표현이 안 돼서 MapOverlay로 핀을 직접 그린다(docs/frontend.md).
 * 핀 위에 장소 이름을 붙인다. "현재 위치 불러오기"로 고르면 목록에 선택 표시가 없어서
 * 무엇을 골랐는지 알려줄 곳이 지도뿐이다.
 *
 * 지도가 안 떠도 화면은 동작한다. 아래 목록에서 고르면 그대로 저장된다.
 */
export function LocationMap({ mapState, center, picked }: Props) {
  if (mapState.status === "loading") {
    return <div className={`${styles.mapSkeleton} ${skeleton.bone}`} aria-hidden="true" />;
  }

  if (mapState.status === "error") {
    return (
      <div className={styles.mapFallback} role="status">
        <p className={styles.mapFallbackTitle}>지도를 불러오지 못했어요</p>
        <p className={styles.mapFallbackDesc}>
          아래 자주 가는 장소에서 골라도 위치를 정할 수 있어요
        </p>
      </div>
    );
  }

  return (
    <div className={styles.map}>
      <MapView
        leaflet={mapState.leaflet}
        center={center}
        zoom={16}
        className={styles.mapCanvas}
        aria-label={picked ? `지도. ${picked.name}에 핀이 있어요` : "지도"}
      >
        {picked ? (
          <MapOverlay position={picked}>
            <div className={styles.pin}>
              <span className={styles.pinLabel}>{picked.name}</span>
              <span className={styles.pinHead}>
                <Icon name="pin" size="sm" />
              </span>
              <span className={styles.pinTail} />
            </div>
          </MapOverlay>
        ) : null}
      </MapView>
    </div>
  );
}
