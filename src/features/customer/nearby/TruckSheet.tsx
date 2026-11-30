"use client";

import { useEffect, useState } from "react";
import { BottomSheet } from "@/components/BottomSheet/BottomSheet";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { MenuCard } from "@/components/MenuCard/MenuCard";
import { formatDistance } from "@/lib/geo";
import { parseScenario } from "@/lib/mock/mockFetch";
import { getMockSharedTruck } from "@/lib/mock/sharedTrucks";
import type { NearbyTruck, SharedTruck } from "@/lib/mock/types";
import { formatHours, formatTime } from "@/lib/time";
import { directionsUrl } from "../directions";
import { NotifyButton } from "../NotifyButton";
import { RemainingTime } from "../share/RemainingTime";
import { StatusBadge } from "../StatusBadge";
import styles from "./TruckSheet.module.css";

type Props = {
  /** 고른 트럭. null이면 창을 닫는다 */
  truck: NearbyTruck | null;
  onClose: () => void;
};

/**
 * 트럭 상세 시트. 피그마 손님 `02 트럭 상세 시트`.
 *
 * 목록(6-1)에 있는 것 — 상태 · 이름 · 거리 · 영업시간 · 위치 — 은 누르자마자 그린다.
 * 메뉴는 6-1에 없어서 창을 연 뒤 상세(6-2)를 받아 채운다. 그동안 메뉴 자리만 스켈레톤이다.
 *
 * 공유 페이지(`/t/:slug`)와 같은 덩어리를 같은 순서로 쓴다(상태 배지 · 길찾기 · 메뉴 카드 · 알림 버튼).
 * 시트에서 본 트럭과 링크로 받은 트럭이 같은 모양이어야 손님이 헷갈리지 않는다.
 */
export function TruckSheet({ truck, onClose }: Props) {
  return (
    <BottomSheet open={truck !== null} onClose={onClose} labelledBy="truck-sheet-title">
      {/* 트럭이 바뀌면 메뉴 불러오기 상태를 처음부터 다시 시작한다 */}
      {truck ? <SheetBody key={truck.id} truck={truck} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

type Detail =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "success"; detail: SharedTruck | null };

function SheetBody({ truck, onClose }: { truck: NearbyTruck; onClose: () => void }) {
  const [detail, setDetail] = useState<Detail>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    /*
     * 6-2 자리. 목데이터를 바로 부른다 — 실제 6-2 호출(lib/api/customer.ts)은 서버에서만 돈다.
     * 이 화면은 브라우저에서 그려서 CORS가 풀려야 부를 수 있다(frontend.md "API 호출 코드는 아직 쓰지 마라").
     */
    const scenario = parseScenario(new URLSearchParams(window.location.search).get("mock"));
    getMockSharedTruck(truck.share_slug, scenario)
      .then((result) => {
        if (!cancelled) setDetail({ kind: "success", detail: result });
      })
      .catch(() => {
        if (!cancelled) setDetail({ kind: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [truck.share_slug, attempt]);

  function retry() {
    setDetail({ kind: "loading" });
    setAttempt((n) => n + 1);
  }

  const isOpen = truck.status === "open";
  const hours = formatHours(truck.open_time, truck.close_time);
  const href = directionsUrl(truck);

  return (
    <div className={styles.body}>
      <div className={styles.head}>
        <p className={styles.chips}>
          <StatusBadge status={truck.status === "open" ? "open" : "preparing"} />
          {truck.distance_m !== null ? (
            <span className={styles.distance}>{formatDistance(truck.distance_m)}</span>
          ) : null}
        </p>
        <button type="button" className={styles.close} aria-label="닫기" onClick={onClose} />
      </div>

      <div className={styles.titleBlock}>
        <h2 id="truck-sheet-title" className={styles.name}>
          {truck.name}
        </h2>
        {hours ? <p className={styles.hours}>영업시간 {hours}</p> : null}
        {isOpen && truck.close_time ? (
          <RemainingTime openTime={truck.open_time} closeTime={truck.close_time} />
        ) : null}
        {!isOpen ? (
          <p className={styles.notice}>
            {truck.open_time
              ? `아직 문을 열기 전이에요. ${formatTime(truck.open_time)}에 열 예정이에요`
              : "아직 문을 열기 전이에요"}
          </p>
        ) : null}
      </div>

      <section className={styles.location} aria-label="오늘 위치">
        <p className={styles.locationLabel}>
          <span className={styles.locationIcon}>
            <Icon name="pin" size="sm" />
          </span>
          {truck.location_label}
        </p>
        {href ? (
          <a className={styles.directions} href={href} target="_blank" rel="noopener noreferrer">
            길찾기
          </a>
        ) : null}
      </section>

      <section className={styles.menus} aria-labelledby="truck-sheet-menus">
        <h3 id="truck-sheet-menus" className={styles.sectionTitle}>
          오늘의 메뉴
        </h3>

        {detail.kind === "loading" ? (
          <div className={styles.menuList} aria-busy="true" aria-label="메뉴 불러오는 중">
            {[0, 1].map((i) => (
              <span key={i} className={styles.skeletonCard} aria-hidden="true" />
            ))}
          </div>
        ) : null}

        {detail.kind === "error" ? (
          <div className={styles.message} role="alert">
            <p className={styles.messageDesc}>
              메뉴를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 불러와 주세요
            </p>
            <Button variant="secondary" onClick={retry}>
              다시 불러오기
            </Button>
          </div>
        ) : null}

        {detail.kind === "success" ? <MenuList detail={detail.detail} /> : null}
      </section>

      <NotifyButton />
    </div>
  );
}

function MenuList({ detail }: { detail: SharedTruck | null }) {
  if (!detail) {
    // 목록을 받은 뒤 사장님이 트럭을 지웠거나 슬러그가 바뀐 경우
    return (
      <p className={styles.messageDesc}>
        이 트럭의 정보를 찾을 수 없어요. 창을 닫고 목록을 당겨서 새로 찾아 주세요
      </p>
    );
  }

  if (detail.menus.length === 0) {
    return (
      <p className={styles.empty}>
        사장님이 아직 오늘 메뉴를 올리지 않았어요. 잠시 뒤에 다시 열어 주세요
      </p>
    );
  }

  return (
    <ul className={styles.menuList}>
      {detail.menus.map((menu) => (
        <li key={menu.id}>
          {/* 품절 메뉴를 숨기지 않는다. 회색 처리 + "품절" 배지로 남긴다 */}
          <MenuCard name={menu.name} price={menu.price} soldOut={menu.is_sold_out} />
        </li>
      ))}
    </ul>
  );
}
