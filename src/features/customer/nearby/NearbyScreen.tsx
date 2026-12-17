"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import skeleton from "@/components/Skeleton/skeleton.module.css";
import { LoadError } from "@/components/StateMessage/LoadError";
import { StateMessage } from "@/components/StateMessage/StateMessage";
import { LocationConsent } from "@/features/legal/LegalLinks";
import { formatDistance, type LatLng } from "@/lib/geo";
import { DEFAULT_CENTER, useMapStatus } from "@/lib/map/vworld";
import { realApi } from "@/lib/api/client";
import { getNearbyTrucks } from "@/lib/api/nearby";
import { mockPositionOverride } from "@/lib/mock/nearbyTrucks";
import type { NearbyTruck } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";
import { screenState } from "@/lib/query/screenState";
import { formatHours } from "@/lib/time";
import { StatusBadge } from "../StatusBadge";
import { NearbyMap } from "./NearbyMap";
import styles from "./NearbyScreen.module.css";
import { TruckSheet } from "./TruckSheet";
import { usePullToRefresh } from "./usePullToRefresh";

/**
 * 위치를 어떻게 잡았나.
 *   checking  권한 상태를 확인하는 중(눈 깜빡할 사이)
 *   asking    위치를 왜 쓰는지 먼저 알리는 화면. 브라우저 권한 창은 여기서 버튼을 눌러야 뜬다
 *   locating  권한 창 → 좌표를 받는 중
 *   found     위치를 받았다. 거리와 가까운 순이 보인다
 *   none      위치 없이 본다. 목데이터면 거리만 빠지고, 실제 API면 목록이 비고 위치를 켜라고 안내한다
 */
type Where =
  | { kind: "checking" }
  | { kind: "asking" }
  | { kind: "locating" }
  | { kind: "found"; position: LatLng }
  | { kind: "none"; reason: NoLocationReason };

/**
 * 위치 없이 보는 까닭. 안내 문구가 다르다.
 *   skipped      손님이 "위치 없이 둘러보기"를 골랐다 — 다시 켜는 버튼을 준다
 *   denied       권한을 거부했다 — 브라우저가 다시 묻지 않으므로 설정에서 켜라고 안내한다
 *   failed       권한은 있는데 좌표를 못 받았다(실내·시간 초과)
 *   unsupported  기기가 위치를 지원하지 않는다
 */
type NoLocationReason = "skipped" | "denied" | "failed" | "unsupported";

/**
 * 손님 — 주변 트럭 (/nearby). 피그마 손님 `01 지도` + `02 트럭 상세 시트`(화면흐름도 v4).
 * 하단 탭은 없다. 지도 + 목록 + 시트 구조다(design-system.md "BottomNav").
 *
 * 위치 규칙(product-rules.md "위치")
 * - 위치는 **화면 진입 시 1회 + 당겨서 새로고침**으로만 잡는다. 실시간 추적(watchPosition)을 하지 않는다
 * - 권한 창을 맥락 없이 띄우지 않는다. 처음 온 손님에게는 왜 위치가 필요한지 먼저 보이고,
 *   "내 위치로 찾기"를 눌러야 브라우저가 묻는다. 이미 허용한 손님은 바로 찾는다
 * - 권한을 거부해도 화면은 동작한다. 다만 실제 API(CUSTOMER-1)는 위치가 있어야 주변을 찾으므로,
 *   위치가 없으면 빈 목록과 "위치를 켜 달라"는 안내를 보인다(2026-12-12). 목데이터일 때는 거리만 빠진다
 *
 * 목록에는 **영업 중 · 준비 중**만 둔다. 오늘 영업을 마친 트럭은 지금 가도 살 수 없어서 뺐다.
 *
 * 데이터는 `NEXT_PUBLIC_API_BASE_URL`이 있으면 실제 백엔드, 없으면 목데이터다(lib/api/nearby.ts).
 * 목데이터일 때 주소 끝에 붙여 상황을 볼 수 있다.
 *   ?at=hongdae  홍대입구역에 서 있는 것으로(목 트럭이 전부 그 둘레다)
 *   ?mock=slow | error | empty
 */
export function NearbyScreen() {
  const mapState = useMapStatus();
  const [where, setWhere] = useState<Where>({ kind: "checking" });
  const [selected, setSelected] = useState<NearbyTruck | null>(null);
  /** 새로고침으로 위치를 다시 받는 중. 그동안 목록 자리를 스켈레톤으로 둔다 */
  const [relocating, setRelocating] = useState(false);
  const queryClient = useQueryClient();

  const position = where.kind === "found" ? where.position : null;
  const ready = where.kind === "found" || where.kind === "none";

  /*
   * 위치가 곧 쿼리 키다(lib/query/keys.ts). 위치가 바뀌면 다른 목록을 부르고,
   * 늦게 도착한 옛 위치의 응답은 새 위치의 목록을 덮지 않는다.
   * 위치를 정하기 전(권한 확인·안내 화면)에는 부르지 않는다.
   */
  const listQuery = useQuery({
    queryKey: queryKeys.nearbyTrucks(position),
    queryFn: async () => {
      const visitable = (await getNearbyTrucks(position)).filter(isVisitable);
      // 위치가 있으면 서버가 준 가까운 순 그대로. 없으면 영업 중인 곳을 앞으로 (같은 묶음은 받은 순서대로)
      return position ? visitable : visitable.sort(byOpenFirst);
    },
    enabled: ready,
  });

  /**
   * 이 위치의 목록을 처음부터 다시 받는다. 있던 목록을 비우고 스켈레톤부터 그린다.
   * 손님이 당겨서 새로고침했으면 "새로 찾는 중"이 눈에 보여야 한다
   */
  const reload = useCallback(
    (at: LatLng | null) => {
      void queryClient.resetQueries({ queryKey: queryKeys.nearbyTrucks(at), exact: true });
    },
    [queryClient],
  );

  const browseWithout = useCallback((reason: NoLocationReason) => {
    setRelocating(false);
    setWhere({ kind: "none", reason });
  }, []);

  /**
   * 위치를 한 번 받는다. 권한을 아직 정하지 않은 손님이면 이때 브라우저가 묻는다.
   * 그래서 손님이 버튼을 눌렀을 때와, 이미 허용한 손님이 들어왔을 때만 부른다.
   *
   * @param again 새로고침이다. 지도와 위치 문구를 그대로 두고 목록만 스켈레톤으로 바꾼다.
   *              지도를 "위치 찾는 중"으로 걷어 냈다가 다시 그리면 화면이 크게 깜빡인다
   */
  const locate = useCallback((again = false) => {
    const override = mockPositionOverride();
    if (override) {
      if (again) reload(override);
      setWhere({ kind: "found", position: override });
      return;
    }
    if (!("geolocation" in navigator)) {
      browseWithout("unsupported");
      return;
    }

    if (again) setRelocating(true);
    else setWhere({ kind: "locating" });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const position = { lat: coords.latitude, lng: coords.longitude };
        // 같은 자리면 키가 같아서 저절로 다시 받지 않는다. 새로고침이면 직접 비우고 다시 받는다
        if (again) reload(position);
        setRelocating(false);
        setWhere({ kind: "found", position });
      },
      (error) => {
        browseWithout(error.code === error.PERMISSION_DENIED ? "denied" : "failed");
      },
      // 몇 미터 오차는 상관없다. 빨리 받는 쪽을 고른다. 5분 안에 받은 위치는 다시 쓴다
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }, [browseWithout, reload]);

  useEffect(() => {
    let cancelled = false;

    /*
     * 들어오자마자 권한 상태만 본다(권한 창은 뜨지 않는다).
     *   이미 허용 → 바로 찾는다      이미 거부 → 묻지 않고 거리 없이 보인다      처음 → 안내 화면
     * 권한 상태를 알 수 없는 브라우저는 처음 온 것으로 친다.
     */
    async function start() {
      if (mockPositionOverride()) return locate();
      if (!("geolocation" in navigator)) return browseWithout("unsupported");

      let state: PermissionState | null = null;
      try {
        state = (await navigator.permissions?.query({ name: "geolocation" }))?.state ?? null;
      } catch {
        state = null;
      }
      if (cancelled) return;

      if (state === "granted") locate();
      else if (state === "denied") browseWithout("denied");
      else setWhere({ kind: "asking" });
    }

    void start();
    return () => {
      cancelled = true;
    };
  }, [browseWithout, locate]);

  /** 당겨서 새로고침 · 머리말의 "다시 찾기". 위치를 쓰던 손님은 위치부터 다시 받는다 */
  const refresh = useCallback(() => {
    if (where.kind === "found") {
      locate(true);
    } else if (where.kind === "none" && where.reason === "failed") {
      locate();
    } else {
      reload(null);
    }
  }, [where, locate, reload]);

  const listView = ready && !relocating ? screenState(listQuery) : "loading";
  const pull = usePullToRefresh(refresh, ready && selected === null && listView !== "loading");

  if (where.kind === "asking") {
    return <AskLocation onAllow={() => locate()} onSkip={() => browseWithout("skipped")} />;
  }

  const trucks = listView === "success" ? (listQuery.data ?? []) : [];
  const openCount = trucks.filter((t) => t.status === "open").length;
  const first = trucks[0];
  const center = selected
    ? { lat: selected.latitude, lng: selected.longitude }
    : position ?? (first ? { lat: first.latitude, lng: first.longitude } : DEFAULT_CENTER);

  return (
    <main className={styles.screen}>
      {pull !== "idle" ? (
        <p className={styles.pull} role="status">
          {pull === "ready" ? "놓으면 새로 찾아요" : "아래로 당기면 새로 찾아요"}
        </p>
      ) : null}

      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>내 주변 푸드트럭</h1>
          <p className={styles.desc} aria-live="polite">
            {/* 트럭이 0대면 "0곳 영업 중"을 붙이지 않는다. 아래 빈 화면이 말한다 */}
            {summary(where, trucks.length > 0 ? openCount : null)}
          </p>
        </div>
        <button
          type="button"
          className={styles.locate}
          aria-label={position ? "내 위치에서 다시 찾기" : "내 위치로 찾기"}
          disabled={listView === "loading"}
          // "위치 없이 둘러보기"를 골랐던 손님에게는 이 버튼이 위치를 켜는 버튼이다
          onClick={() =>
            where.kind === "none" && where.reason === "skipped" ? locate() : refresh()
          }
        >
          <Icon name="target" />
        </button>
      </header>

      {where.kind === "none" ? (
        <NoLocationNotice reason={where.reason} onLocate={() => locate()} />
      ) : null}

      {ready ? (
        <NearbyMap
          mapState={mapState}
          center={center}
          me={position}
          trucks={trucks}
          selectedId={selected?.id ?? null}
          onSelect={setSelected}
        />
      ) : (
        <div className={`${styles.mapSkeleton} ${skeleton.bone}`} aria-hidden="true" />
      )}

      <section className={styles.section} aria-labelledby="nearby-list-title">
        <h2 id="nearby-list-title" className={styles.sectionTitle}>
          {position ? "가까운 순" : "영업 중인 곳부터"}
        </h2>

        {listView === "loading" ? (
          <ListSkeleton label={ready ? "주변 트럭 불러오는 중" : "내 위치 찾는 중"} />
        ) : null}

        {listView === "error" ? (
          <LoadError
            variant="card"
            title="주변 트럭을 불러오지 못했어요"
            onRetry={() => void listQuery.refetch()}
          />
        ) : null}

        {listView === "success" && trucks.length === 0 && realApi && !position ? (
          <StateMessage
            variant="card"
            icon="📍"
            title="위치를 켜면 주변 트럭을 볼 수 있어요"
            description="주변 트럭은 지금 계신 곳을 기준으로 찾아요"
          >
            {where.kind === "none" && (where.reason === "skipped" || where.reason === "failed") ? (
              <Button variant="secondary" onClick={() => locate()}>
                내 위치로 찾기
              </Button>
            ) : null}
          </StateMessage>
        ) : null}

        {listView === "success" && trucks.length === 0 && (position || !realApi) ? (
          <StateMessage
            variant="card"
            icon="🚚"
            title={
              position ? "근처에 문을 연 트럭이 아직 없어요" : "오늘 문을 연 트럭이 아직 없어요"
            }
            description="트럭은 보통 오후에 문을 열어요. 조금 뒤에 화면을 아래로 당겨 새로 찾아 주세요"
          >
            <Button variant="secondary" onClick={refresh}>
              다시 찾기
            </Button>
          </StateMessage>
        ) : null}

        {trucks.length > 0 ? (
          <ul className={styles.list}>
            {trucks.map((truck) => (
              <li key={truck.id}>
                <TruckRow truck={truck} onSelect={() => setSelected(truck)} />
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <TruckSheet truck={selected} onClose={() => setSelected(null)} />
    </main>
  );
}

/** 지금 가서 살 수 있거나 곧 열 트럭인가. 오늘 마친 트럭은 목록과 지도에서 뺀다 */
function isVisitable(truck: NearbyTruck): boolean {
  return truck.status === "open" || truck.status === "preparing";
}

function byOpenFirst(a: NearbyTruck, b: NearbyTruck): number {
  return Number(b.status === "open") - Number(a.status === "open");
}

/** 머리말 아래 한 줄. 피그마: "현재 위치 기준 · 2곳 영업 중" */
function summary(where: Where, openCount: number | null): string {
  if (where.kind === "checking" || where.kind === "locating") return "내 위치를 찾고 있어요";
  const basis = where.kind === "found" ? "현재 위치 기준" : "위치 없이 보는 중";
  if (openCount === null) return basis;
  return `${basis} · ${openCount}곳 영업 중`;
}

/**
 * 목록 한 칸. 누르면 상세 시트가 열린다.
 * 상태는 배지(점 + 글자)가, 거리는 오른쪽 숫자가 말한다. 위치 없이 보면 거리를 그리지 않는다.
 */
function TruckRow({ truck, onSelect }: { truck: NearbyTruck; onSelect: () => void }) {
  const isOpen = truck.status === "open";
  const hours = formatHours(truck.open_time, truck.close_time);

  return (
    <button type="button" className={styles.row} onClick={onSelect}>
      <span className={isOpen ? styles.rowIconOpen : styles.rowIcon} aria-hidden="true">
        🚚
      </span>
      <span className={styles.rowText}>
        <span className={styles.rowTitle}>
          <span className={styles.rowName}>{truck.name}</span>
          <StatusBadge status={isOpen ? "open" : "preparing"} />
        </span>
        <span className={styles.rowPlace}>{truck.location_label}</span>
        {hours ? <span className={styles.rowHours}>{hours}</span> : null}
      </span>
      {truck.distance_m !== null ? (
        <span className={styles.rowDistance}>{formatDistance(truck.distance_m)}</span>
      ) : null}
      <span className={styles.chevron} aria-hidden="true" />
    </button>
  );
}

/**
 * 위치 권한 요청 화면. **디자인이 없어서 기존 토큰과 컴포넌트로만 만들었다**(product-rules.md "아직 없는 화면").
 *
 * 브라우저 권한 창은 한 번 거부하면 다시 뜨지 않는다. 그래서 먼저 왜 필요한지 보이고,
 * 손님이 "내 위치로 찾기"를 눌러야 권한 창을 띄운다.
 * 목데이터일 때는 거부해도 둘러볼 수 있다고 알리고, 실제 API일 때는 위치가 있어야 찾을 수 있다고 알린다.
 */
function AskLocation({ onAllow, onSkip }: { onAllow: () => void; onSkip: () => void }) {
  return (
    <main className={styles.ask}>
      <section className={styles.askHero}>
        <p className={styles.askIcon} aria-hidden="true">
          📍
        </p>
        <h1 className={styles.askTitle}>내 주변 푸드트럭을 찾아볼게요</h1>
        <p className={styles.askDesc}>
          가까운 트럭부터 보여 드리려고 지금 위치를 한 번 확인해요. 다음에 뜨는 창에서 위치
          사용을 허용해 주세요
        </p>
      </section>

      <div className={styles.askActions}>
        <Button block onClick={onAllow}>
          내 위치로 찾기
        </Button>
        <Button block variant="secondary" onClick={onSkip}>
          위치 없이 둘러보기
        </Button>
        <p className={styles.askNote}>
          {realApi
            ? "주변 트럭은 내 위치를 기준으로 찾아요. 위치를 켜야 트럭이 보여요"
            : "위치를 켜지 않아도 트럭은 볼 수 있어요. 거리만 빠져요"}
        </p>
        {/* 위치정보법 — 위치를 쓰기 직전에 약관을 알리고 동의를 받는다(2026-12-18, features/legal/LegalLinks.tsx) */}
        <LocationConsent />
      </div>
    </main>
  );
}

/** 목데이터: 위치가 없어도 트럭은 보이고 거리만 빠진다 */
const BROWSE_TEXT: Record<NoLocationReason, string> = {
  skipped: "위치 없이 보고 있어요. 위치를 켜면 가까운 순으로 보여요",
  denied: "위치 권한이 꺼져 있어 거리 없이 보여요. 휴대폰 설정에서 위치를 켜면 가까운 순으로 볼 수 있어요",
  failed: "지금 위치를 찾지 못해 거리 없이 보여요. 화면을 아래로 당기면 다시 찾아요",
  unsupported: "이 기기에서는 위치를 찾을 수 없어 거리 없이 보여요",
};

/** 실제 API: 주변 트럭은 위치를 기준으로만 찾으므로, 위치가 없으면 트럭이 보이지 않는다 */
const LOCATION_NEEDED_TEXT: Record<NoLocationReason, string> = {
  skipped: "주변 트럭을 보려면 위치를 켜 주세요",
  denied: "위치 권한이 꺼져 있어 주변 트럭을 찾을 수 없어요. 휴대폰 설정에서 위치를 켜 주세요",
  failed: "지금 위치를 찾지 못했어요. 화면을 아래로 당기면 다시 찾아요",
  unsupported: "이 기기에서는 위치를 찾을 수 없어 주변 트럭을 보여 드릴 수 없어요",
};

/** 위치 없이 보는 중일 때 지도 위 안내. 까닭마다 다음에 할 일이 다르다 */
function NoLocationNotice({
  reason,
  onLocate,
}: {
  reason: NoLocationReason;
  onLocate: () => void;
}) {
  const text = realApi ? LOCATION_NEEDED_TEXT : BROWSE_TEXT;

  return (
    <div className={styles.notice} role="status">
      <span className={styles.noticeIcon}>
        <Icon name="alert" size="sm" />
      </span>
      <p className={styles.noticeText}>{text[reason]}</p>
      {/* 거부했으면 브라우저가 다시 묻지 않는다. 눌러도 아무 일 없는 버튼이 되므로 skipped일 때만 둔다 */}
      {reason === "skipped" ? (
        <button type="button" className={styles.noticeAction} onClick={onLocate}>
          위치 켜기
        </button>
      ) : null}
    </div>
  );
}

/** 목록 스켈레톤. 트럭 카드와 같은 높이 흐름이라 불러온 뒤 화면이 덜 튄다 */
function ListSkeleton({ label }: { label: string }) {
  return (
    <ul className={styles.list} aria-busy="true" aria-label={label}>
      {[0, 1, 2].map((i) => (
        <li key={i} className={styles.skeletonRow} aria-hidden="true">
          <span className={`${styles.skeletonIcon} ${skeleton.bone}`} />
          <span className={styles.skeletonText}>
            <span className={`${styles.skeletonLineWide} ${skeleton.bone}`} />
            <span className={`${styles.skeletonLine} ${skeleton.bone}`} />
          </span>
        </li>
      ))}
    </ul>
  );
}
