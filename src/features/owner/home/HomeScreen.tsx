"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/Button/Button";
import { ConfirmDialog } from "@/components/ConfirmDialog/ConfirmDialog";
import skeleton from "@/components/Skeleton/skeleton.module.css";
import { LoadError } from "@/components/StateMessage/LoadError";
import { useToast } from "@/components/Toast/Toast";
import type { TodaySession } from "@/lib/api/types";
import {
  getSignedInAccount,
  subscribeSession,
  type SignedInAccount,
} from "@/lib/auth/session";
import { PROVIDER_NAME } from "@/lib/auth/social";
import { closeSession, menuSummary, openSession, sessionActionMessage } from "@/lib/api/owner";
import { isLocationRequiredError, setSessionHours } from "@/lib/api/locations";
import { myFoodTruckQuery, patchTodaySession, todaySessionQuery } from "@/lib/query/owner";
import { screenState } from "@/lib/query/screenState";
import { shareSlugFrom, truckPath } from "@/lib/site";
import { formatHours } from "@/lib/time";
import { ClosedNotice } from "./ClosedNotice";
import { HoursSheet } from "./HoursSheet";
import { LogoutButton } from "./LogoutButton";
import { OpenDoneSheet } from "./OpenDoneSheet";
import { canOpen, openHint } from "./openReadiness";
import { SettingRow } from "./SettingRow";
import { ShareCard } from "./ShareCard";
import styles from "./HomeScreen.module.css";

/**
 * 사장님 홈 (/owner). 피그마 `01 홈 / 빈 상태` · `12 홈 / 오픈 준비 완료` · `15 홈 / 영업 중`.
 *
 * 오늘 세션의 status 하나로 화면이 갈린다.
 *   null       → 01. 아직 아무것도 안 정함
 *   preparing  → 12. 정하는 중. 다 채우면 "지금 오픈하기"가 눌린다
 *   open       → 15. 영업 중. 공유 링크와 마감 버튼이 보인다
 *   closed     → 18. 오늘 영업 끝 (ClosedNotice)
 *
 * 트럭이 없는 사장님(가입만 하고 가게 이름을 등록하지 않음)은 가게 이름 등록(/owner/setup)으로 보낸다.
 * 로그인 응답의 is_new_user가 아니라 **트럭이 있는지**로만 판단한다(2026-11-17).
 *
 * 주소 끝에 ?session=none|preparing|open|closed 로 각 상태를,
 * ?mock=slow|error 로 로딩·에러를, ?truck=none 으로 트럭 없는 사장님을 볼 수 있다.
 *
 * 이 파일은 **화면의 흐름**(무엇을 불러오고, 무엇을 저장하고, 어느 상태를 그릴지)만 맡는다(2026-12-01에 나눔).
 *   SettingRow     위치·영업시간·메뉴 한 줄        ShareCard    영업 중의 공유 카드
 *   ClosedNotice   영업 종료 화면                  openReadiness 오픈할 수 있는가 · 무엇이 남았는가
 */
export function HomeScreen() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  /*
   * 둘은 서로를 기다릴 이유가 없어서 동시에 출발한다.
   * 오늘 세션은 위치 정하기·메뉴 정하기와 같은 캐시를 본다(lib/query/owner.ts).
   * 다른 탭을 다녀오면 전에 받은 값을 바로 보이고 뒤에서 새로 받는다
   */
  const truckQuery = useQuery(myFoodTruckQuery);
  const sessionQuery = useQuery(todaySessionQuery);
  /** 머리말에 보일 로그인 계정. 서버에서 그릴 때는 저장소가 없어서 null이다 */
  const account = useSyncExternalStore(subscribeSession, getSignedInAccount, () => null);
  const [closeAsking, setCloseAsking] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  /** 오픈 직후 뜨는 시트(피그마 13·14). 링크를 바로 보내게 한다 */
  const [openDone, setOpenDone] = useState(false);

  /**
   * 트럭이 없는 사장님(null). 등록 화면으로 보낸다.
   * 새로 받는 중이면 기다린다 — 방금 등록하고 넘어왔는데 캐시에 남은 옛 "없음"을 보고 되돌려 보내면 안 된다
   */
  const noTruck = truckQuery.data === null && !truckQuery.isFetching;
  useEffect(() => {
    // 보여 줄 홈이 없다. 스켈레톤을 그대로 둔 채 보낸다. 뒤로가기로 빈 홈에 돌아오지 않게 기록을 바꿔 넣는다
    if (noTruck) router.replace("/owner/setup");
  }, [noTruck, router]);

  const hoursMutation = useMutation({
    mutationFn: (vars: { sessionId: number; openTime: string; closeTime: string; shareSlug: string }) =>
      setSessionHours(
        vars.sessionId,
        { open_time: vars.openTime, close_time: vars.closeTime },
        vars.shareSlug,
      ),
    onSuccess: (result) => {
      patchTodaySession(queryClient, {
        open_time: result.open_time,
        close_time: result.close_time,
      });
      setHoursOpen(false);
      // "영업시간 저장하기"를 눌렀으니 토스트도 같은 말을 쓴다
      toast("영업시간을 저장했어요");
    },
    // 실패하면 창을 닫지 않는다. 굴려 놓은 값을 그대로 두고 창 안의 문구로 다시 누르게 한다
  });

  const openMutation = useMutation({
    mutationFn: (sessionId: number) => openSession(sessionId),
    onSuccess: (result) => {
      patchTodaySession(queryClient, { status: result.status });
      // 토스트 대신 오픈 완료 시트를 띄운다. 시트 제목이 "오픈했어요"로 같은 말을 한다
      setOpenDone(true);
    },
    // 위치·메뉴가 빠졌으면 서버가 그 까닭을 말한다(409). 그 말을 그대로 보인다
    onError: (error) => {
      toast(sessionActionMessage(error, "오픈"), "notice");
    },
  });

  const closeMutation = useMutation({
    mutationFn: (sessionId: number) => closeSession(sessionId),
    onSuccess: (result) => {
      patchTodaySession(queryClient, { status: result.status });
      setCloseAsking(false);
      toast("오늘 영업을 마감했어요");
    },
    // 실패하면 확인창이 열려 있어 토스트가 창 뒤에 깔린다. 창 안에 보여준다(closeError)
  });

  /** 오픈·마감 요청이 진행 중. 연타로 두 번 보내지 않게 막는다 */
  const pending = openMutation.isPending || closeMutation.isPending;
  /** 창 안에 보여줄 실패 문구. 창이 떠 있는 동안 토스트는 창 뒤에 깔려 보이지 않는다 */
  const hoursError = !hoursMutation.isError
    ? undefined
    : isLocationRequiredError(hoursMutation.error)
      ? "영업시간은 위치를 정한 뒤에 저장할 수 있어요. 위치부터 정해 주세요"
      : "영업시간을 저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요";
  const closeError = closeMutation.isError
    ? sessionActionMessage(closeMutation.error, "마감")
    : undefined;

  function handleSaveHours(session: TodaySession, openTime: string, closeTime: string) {
    const shareUrl = truckQuery.data?.share_url;
    if (hoursMutation.isPending || !shareUrl) return;
    // 영업시간은 오늘 좌표와 함께 보내야 해서, 좌표를 받을 공유 슬러그를 같이 넘긴다(lib/api/locations.ts)
    const shareSlug = shareSlugFrom(shareUrl);
    hoursMutation.mutate({ sessionId: session.id, openTime, closeTime, shareSlug });
  }

  function handleOpen(session: TodaySession) {
    if (pending) return;
    openMutation.mutate(session.id);
  }

  function handleClose(session: TodaySession) {
    if (pending) return;
    closeMutation.mutate(session.id);
  }

  const truck = truckQuery.data;
  const session = sessionQuery.data;

  if (screenState(truckQuery, sessionQuery) === "error") {
    return (
      <main className={styles.screen}>
        {/* 홈을 못 불러와도 나갈 수는 있어야 한다 */}
        <div className={styles.topBar}>
          <LogoutButton />
        </div>
        <LoadError
          titleAs="h1"
          title="오늘 영업 정보를 불러오지 못했어요"
          onRetry={() => {
            void truckQuery.refetch();
            void sessionQuery.refetch();
          }}
        />
      </main>
    );
  }

  // 불러오는 중이거나, 트럭이 없어 등록 화면으로 가는 중이다
  if (!truck || session === undefined) return <HomeSkeleton />;

  if (session?.status === "closed") {
    return (
      <main className={styles.screen}>
        <ClosedNotice session={session} />
      </main>
    );
  }

  const isOpen = session?.status === "open";
  const ready = session ? canOpen(session) : false;
  const hint = openHint(session);
  const shareSlug = shareSlugFrom(truck.share_url);

  return (
    <main className={styles.screen}>
      <header className={isOpen ? styles.headerOpen : styles.header}>
        <div className={styles.headerTop}>
          <div className={styles.identity}>
            {/* 내 가게 이름. 방금 등록한 이름이 맞게 들어갔는지 홈에서 바로 보인다(2026-11-17) */}
            <p className={styles.truckName}>{truck.name}</p>
            {/* 누구로 들어와 있는지. 바로 옆 로그아웃 아이콘과 한 덩어리로 읽힌다 */}
            {account ? <p className={styles.account}>{accountLabel(account)}</p> : null}
          </div>
          {/* 설정·로그아웃은 탭이 아니다. 홈 상단 아이콘으로 둔다(design-system.md BottomNav) */}
          <LogoutButton />
        </div>
        {isOpen ? (
          <p className={styles.openBadge}>
            <span className={styles.openDot} aria-hidden="true" />
            지금 영업 중
          </p>
        ) : (
          <p className={styles.date}>{formatToday(session?.date)}</p>
        )}
        {/*
         * 머리말이 지금 상태를 말한다. 전에는 다 채운 뒤에도 "준비되셨나요?"를 물었다.
         * 긴 제목 둘에는 트럭 그림을 붙이지 않는다 — 360px에서 그림만 혼자 다음 줄로 넘어갔다.
         */}
        <h1 className={styles.title}>
          {isOpen ? (
            "손님들이 지금 찾아오고 있어요"
          ) : ready ? (
            "준비 끝! 이제 오픈만 하면 돼요"
          ) : (
            <>
              {/* 그림은 장식이다. 스크린리더가 "배달 트럭"이라고 읽지 않게 숨긴다(2026-12-01) */}
              오늘 영업 준비되셨나요? <span aria-hidden="true">🚚</span>
            </>
          )}
        </h1>
      </header>

      <ul className={styles.rows} aria-label="오늘 영업 설정">
        <SettingRow
          label="위치"
          value={session?.location_label ?? undefined}
          href="/owner/location"
          plain={isOpen}
        />
        <SettingRow
          label="영업시간"
          value={formatHours(session?.open_time, session?.close_time)}
          // 오늘 세션이 없으면 저장할 곳이 없다. 누를 수 없는 줄로 둔다
          onClick={session ? () => setHoursOpen(true) : undefined}
          plain={isOpen}
        />
        <SettingRow
          label="메뉴"
          value={menuSummary(session)}
          href="/owner/menu"
          plain={isOpen}
        />
      </ul>

      {isOpen ? (
        <ShareCard slug={shareSlug} truckName={truck.name} previewPath={truckPath(shareSlug)} />
      ) : null}

      {/*
       * 오픈 전에는 버튼 위에 "무엇이 남았는지" 한 줄을 둔다(2026-11-11).
       * 전에는 그 안내를 비활성 버튼 안에 넣었다. 비활성 버튼은 흐리게 칠해져서(불투명도 0.4)
       * 대비가 1.62:1이었다 — 빈 화면에서 제일 필요한 말이 제일 안 보였다.
       * 버튼 문구는 켜져 있든 꺼져 있든 "지금 오픈하기"다. 버튼은 누르면 일어날 일만 말한다.
       */}
      <footer
        className={styles.footer}
        data-bottom-cta={!isOpen && hint ? "with-hint" : ""}
      >
        {isOpen ? (
          <Button block variant="secondary" onClick={() => setCloseAsking(true)}>
            오늘 영업 마감하기
          </Button>
        ) : (
          <>
            {hint ? <p className={styles.footerHint}>{hint}</p> : null}
            <Button
              block
              loading={pending}
              disabled={!session || !ready}
              onClick={() => session && handleOpen(session)}
            >
              <span aria-hidden="true">🎉</span> 지금 오픈하기
            </Button>
          </>
        )}
      </footer>

      <ConfirmDialog
        open={closeAsking}
        icon="🌙"
        title="오늘 영업을 마감할까요?"
        description="손님 화면에서 '영업 종료'로 바뀌어요. 오늘은 다시 열 수 없어요"
        confirmLabel="마감하기"
        cancelLabel="계속 영업할래요"
        confirmLoading={pending}
        error={closeError}
        onConfirm={() => session && handleClose(session)}
        onCancel={() => {
          setCloseAsking(false);
          closeMutation.reset();
        }}
      />

      <HoursSheet
        open={hoursOpen}
        openTime={session?.open_time ?? null}
        closeTime={session?.close_time ?? null}
        saving={hoursMutation.isPending}
        error={hoursError}
        onSave={(openTime, closeTime) =>
          session && handleSaveHours(session, openTime, closeTime)
        }
        onClose={() => {
          setHoursOpen(false);
          hoursMutation.reset();
        }}
      />

      <OpenDoneSheet
        open={openDone}
        slug={shareSlug}
        truckName={truck.name}
        onClose={() => setOpenDone(false)}
      />
    </main>
  );
}

/** 로딩 스켈레톤. 불러온 뒤 줄 수가 같아서 화면이 튀지 않는다 */
function HomeSkeleton() {
  return (
    <main className={styles.screen} aria-busy="true">
      <div className={styles.header} aria-hidden="true">
        <span className={`${styles.skeletonLine} ${skeleton.bone}`} />
        <span className={`${styles.skeletonLine} ${skeleton.bone}`} />
        <span className={`${styles.skeletonLineWide} ${skeleton.bone}`} />
      </div>
      <ul className={styles.rows} aria-label="오늘 영업 정보 불러오는 중">
        {[0, 1, 2].map((i) => (
          <li key={i} className={`${styles.skeletonRow} ${skeleton.bone}`} aria-hidden="true" />
        ))}
      </ul>
    </main>
  );
}

/** "김달인님 · 카카오 로그인". 제공자를 모르는 예전 세션이면 이름만 */
function accountLabel(account: SignedInAccount): string {
  return account.provider
    ? `${account.displayName} · ${PROVIDER_NAME[account.provider]} 로그인`
    : account.displayName;
}

/** "2026-09-20" → "2026년 9월 20일 (일요일)". 값이 없으면 오늘 날짜를 쓴다 */
function formatToday(date?: string): string {
  const base = date ? new Date(`${date}T00:00:00+09:00`) : new Date();
  return base.toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}
