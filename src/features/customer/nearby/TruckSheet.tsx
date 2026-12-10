"use client";

import { useQuery } from "@tanstack/react-query";
import { BottomSheet } from "@/components/BottomSheet/BottomSheet";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import skeleton from "@/components/Skeleton/skeleton.module.css";
import { StateMessage } from "@/components/StateMessage/StateMessage";
import { formatDistance } from "@/lib/geo";
import { parseScenario } from "@/lib/mock/mockFetch";
import { mockParam } from "@/lib/mock/scenario";
import { useOnline } from "@/lib/network/useOnline";
import { getMockSharedTruck } from "@/lib/mock/sharedTrucks";
import type { NearbyTruck, SharedTruck } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";
import { screenState } from "@/lib/query/screenState";
import { directionsUrl } from "../directions";
import { NotifyButton } from "../NotifyButton";
import { StatusBadge } from "../StatusBadge";
import { TruckHours } from "../TruckHours";
import { TruckMenuList } from "../TruckMenuList";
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
 * 한 번 연 트럭은 다시 열면 받아 둔 메뉴를 바로 보이고 뒤에서 새로 받는다.
 *
 * 공유 페이지(`/t/:slug`)와 같은 덩어리를 같은 순서로 쓴다(상태 배지 · 길찾기 · 메뉴 카드 · 알림 버튼).
 * 시트에서 본 트럭과 링크로 받은 트럭이 같은 모양이어야 손님이 헷갈리지 않는다.
 */
export function TruckSheet({ truck, onClose }: Props) {
  return (
    <BottomSheet open={truck !== null} onClose={onClose} labelledBy="truck-sheet-title">
      {/* 트럭이 바뀌면 창 안을 처음부터 다시 그린다 */}
      {truck ? <SheetBody key={truck.id} truck={truck} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function SheetBody({ truck, onClose }: { truck: NearbyTruck; onClose: () => void }) {
  /*
   * 6-2 자리. 목데이터를 바로 부른다 — 실제 6-2 호출(lib/api/customer.ts)은 서버에서만 돈다.
   * 이 화면은 브라우저에서 그려서 CORS가 풀려야 부를 수 있다(frontend.md "API 호출 코드는 아직 쓰지 마라").
   */
  const online = useOnline();
  const detailQuery = useQuery({
    queryKey: queryKeys.sharedTruck(truck.share_slug),
    queryFn: () =>
      getMockSharedTruck(
        truck.share_slug,
        parseScenario(mockParam("mock")),
      ),
  });
  const detail = screenState(detailQuery);

  // 목록에는 영업 중 · 준비 중인 트럭만 있다(NearbyScreen의 isVisitable)
  const status = truck.status === "open" ? "open" : "preparing";
  const href = directionsUrl(truck);

  return (
    <div className={styles.body}>
      <div className={styles.head}>
        <p className={styles.chips}>
          <StatusBadge status={status} />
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
        {/* 영업시간 · 남은 시간 · 준비 중 안내. 공유 페이지와 같은 줄이다 */}
        <TruckHours
          status={status}
          openTime={truck.open_time}
          closeTime={truck.close_time}
          preparingNote="아직 문을 열기 전이에요"
        />
      </div>

      <section className={styles.location} aria-label="오늘 위치">
        <p className={styles.locationLabel}>
          <span className={styles.locationIcon}>
            <Icon name="pin" size="sm" />
          </span>
          {truck.location_label}
        </p>
        {href ? (
          // 앱 밖(카카오맵)으로 나가는 링크다. 시트에서 주황은 이것 하나다 — 알림 버튼은 secondary + 비활성
          <Button external href={href}>
            길찾기
          </Button>
        ) : null}
      </section>

      <section className={styles.menus} aria-labelledby="truck-sheet-menus">
        <h3 id="truck-sheet-menus" className={styles.sectionTitle}>
          오늘의 메뉴
        </h3>

        {detail === "loading" ? (
          <div className={styles.menuList} aria-busy="true" aria-label="메뉴 불러오는 중">
            {[0, 1].map((i) => (
              <span
                key={i}
                className={`${styles.skeletonCard} ${skeleton.bone}`}
                aria-hidden="true"
              />
            ))}
          </div>
        ) : null}

        {detail === "error" ? (
          // 창 안의 좁은 자리라 제목 없이 한 문장으로 말한다
          <StateMessage
            variant="inline"
            role="alert"
            description={
              // 목록(LoadError)과 같은 상황을 같은 말로 — 오프라인이면 그렇다고 말한다
              online
                ? "메뉴를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 불러와 주세요"
                : "메뉴를 불러오지 못했어요. 인터넷 연결이 끊겨 있어요"
            }
          >
            <Button variant="secondary" onClick={() => void detailQuery.refetch()}>
              다시 불러오기
            </Button>
          </StateMessage>
        ) : null}

        {detail === "success" ? <MenuList detail={detailQuery.data ?? null} /> : null}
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

  return (
    <TruckMenuList
      menus={detail.menus}
      emptyText="사장님이 아직 오늘 메뉴를 올리지 않았어요. 잠시 뒤에 다시 열어 주세요"
    />
  );
}
