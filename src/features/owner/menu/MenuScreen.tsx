"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { MenuCard } from "@/components/MenuCard/MenuCard";
import skeleton from "@/components/Skeleton/skeleton.module.css";
import { LoadError } from "@/components/StateMessage/LoadError";
import { StateMessage } from "@/components/StateMessage/StateMessage";
import { useToast } from "@/components/Toast/Toast";
import { ApiError } from "@/lib/api/error";
import { addMenu, getMenus, importYesterdayMenus, toggleSoldOut } from "@/lib/api/menus";
import type { Menu, NewMenu, TodaySession } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";
import { myFoodTruckQuery, todaySessionQuery } from "@/lib/query/owner";
import { screenState } from "@/lib/query/screenState";
import { AddMenuForm } from "./AddMenuForm";
import styles from "./MenuScreen.module.css";

/**
 * 메뉴 정하기 (/owner/menu). 피그마 사장님 07~11.
 * 로딩 · 에러 · 빈 상태 · 성공 네 상태를 갖는다.
 *
 * 피그마와 다르게 만든 것
 * - 품절 토글도 메뉴 추가도 **누르는 순간 저장된다.** 피그마의 "저장"처럼 눌러야 저장되는 버튼은 두지 않았다.
 *   그런 버튼이 있으면 "추가했는데 저장은 안 된" 상태가 생겨 손님 화면과 어긋난다
 * - 대신 맨 아래에 **"이 메뉴로 정하기"**를 뒀다(2026-11-11). 저장이 아니라 "다 골랐다"는 마무리다.
 *   누르면 홈으로 돌아가 오픈 버튼 앞에 선다. 위치 정하기의 "이 위치로 정하기"와 같은 자리, 같은 역할이다.
 *   전에는 메뉴를 다 넣고 나서 끝났다는 표시가 없어, 하단 탭을 직접 눌러 홈으로 가야 했다.
 *   이 버튼을 누르지 않고 탭으로 나가도 잃는 것은 없다
 * - 메뉴 수정(연필)·삭제(휴지통)는 아직 만들지 않았다. product-rules.md "아직 없는 화면"에 올라가 있다
 *
 * **이 화면의 목록이 곧 오늘 팔 메뉴다(2026-11-11).** 빈 목록에서 시작해 어제 메뉴를 불러오거나 직접 추가한다.
 * 불러와도 추가해도 목록과 홈의 "메뉴" 줄이 같이 채워진다.
 * 실제 백엔드에서는 트럭 메뉴 중 판매 중(is_active)인 것이 오픈 전 오늘 세션의 메뉴다(lib/api/menus.ts).
 *
 * 주소 끝에 ?mock=slow / error / empty 를 붙여 각 상태를 볼 수 있다.
 */
export function MenuScreen() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  // 둘은 서로를 기다릴 이유가 없다. 세션은 어제 메뉴 불러오기에 id가 필요해서 받는다
  const menusQuery = useQuery({
    queryKey: queryKeys.menus,
    // 주소에 트럭 id가 들어간다. 내 트럭은 홈과 같은 캐시에서 얻는다
    queryFn: async ({ client }) => {
      const truck = await client.ensureQueryData(myFoodTruckQuery);
      return truck ? getMenus(truck.id) : [];
    },
    // 사용 안 함(is_active: false) 처리된 메뉴는 오늘 목록에 보이지 않는다
    select: (menus) => menus.filter((m) => m.is_active),
  });
  const sessionQuery = useQuery(todaySessionQuery);
  /** 메뉴 추가 입력 카드가 열려 있는가 (피그마 10) */
  const [adding, setAdding] = useState(false);

  /** 메뉴 API 주소에 들어갈 내 트럭 id. 이 화면에 왔으면 트럭이 있다 */
  async function truckId(): Promise<number> {
    const truck = await queryClient.ensureQueryData(myFoodTruckQuery);
    if (!truck) throw new ApiError("NOT_FOUND", "등록한 푸드트럭이 없어요");
    return truck.id;
  }

  /** 캐시에 든 메뉴(사용 안 함 포함)를 고친다. 다시 불러오지 않아도 목록이 바로 바뀐다 */
  function updateMenus(update: (menus: Menu[]) => Menu[]) {
    queryClient.setQueryData<Menu[]>(queryKeys.menus, (prev) => (prev ? update(prev) : prev));
  }

  /**
   * 메뉴를 넣으면 오늘 세션의 메뉴 요약도 바뀐다(lib/mock/sessions.ts syncSessionMenus).
   * 홈의 "메뉴" 줄과 "지금 오픈하기"가 이 값을 보므로 새로 받아 둔다
   */
  function refreshSession() {
    void queryClient.invalidateQueries({ queryKey: todaySessionQuery.queryKey });
  }

  /** 캐시에 든 메뉴 하나의 품절 여부만 바꾼다 */
  function setSoldOut(menuId: number, soldOut: boolean) {
    updateMenus((menus) =>
      menus.map((m) => (m.id === menuId ? { ...m, is_sold_out: soldOut } : m)),
    );
  }

  /**
   * 품절 요청이 나가 있는 메뉴. 응답이 오기 전에 **같은 메뉴**를 또 누르면 무시한다 —
   * MENU-6이 "반전"이라 두 번 가면 도로 돌아온다. 다른 메뉴는 기다리지 않고 바로 누를 수 있다.
   */
  const togglingIds = useRef(new Set<number>());

  /*
   * 스위치는 누르는 순간 바뀐다(2026-12-01). 서버 답을 기다리지 않고 먼저 그리고, 실패하면 되돌린다.
   *
   * 전에는 답이 온 뒤에야 스위치가 움직였고, 그동안 다른 메뉴를 눌러도 아무 반응이 없었다
   * (요청 하나가 끝날 때까지 전부 막았다). 줄 선 손님 앞에서 품절 두 개를 연달아 누르면 하나가 빠졌다.
   */
  const toggleMutation = useMutation({
    mutationFn: async (menu: Menu) => toggleSoldOut(await truckId(), menu.id),
    onMutate: async (menu) => {
      // 뒤에서 다시 받던 목록이 늦게 도착해 방금 바꾼 값을 덮지 않게 멈춘다
      await queryClient.cancelQueries({ queryKey: queryKeys.menus });
      setSoldOut(menu.id, !menu.is_sold_out);
    },
    onSuccess: (result) => {
      setSoldOut(result.id, result.is_sold_out);
      // 저장 버튼이 없어서 배지만 바뀌면 서버에 저장됐는지 알 수 없다.
      // 품절은 손님 화면에 바로 나가는 정보라 "저장됐고 손님에게도 보인다"를 토스트로 알린다(2026-09-22)
      toast(
        result.is_sold_out
          ? "품절로 바꿨어요. 손님 화면에도 바로 보여요"
          : "다시 판매로 바꿨어요. 손님 화면에도 바로 보여요",
      );
    },
    onError: (_error, menu) => {
      // 먼저 그려 둔 것을 누르기 전으로 되돌린다. 다른 메뉴는 건드리지 않는다
      setSoldOut(menu.id, menu.is_sold_out);
      toast(
        "품절 상태를 바꾸지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요",
        "notice",
      );
    },
    onSettled: (_result, _error, menu) => {
      togglingIds.current.delete(menu.id);
    },
  });

  const importMutation = useMutation({
    mutationFn: async (sessionId: number) => {
      const result = await importYesterdayMenus(sessionId);
      // 불러온 메뉴가 목록에 바로 보여야 한다. 있던 목록을 그대로 둔 채 뒤에서 다시 받는다 — 스켈레톤으로 깜빡이지 않는다
      await queryClient.invalidateQueries({ queryKey: queryKeys.menus });
      return result;
    },
    onSuccess: (result) => {
      refreshSession();
      const count =
        queryClient.getQueryData<Menu[]>(queryKeys.menus)?.filter((m) => m.is_active).length ?? 0;
      // "불러오기"를 눌렀으니 토스트도 같은 말을 쓴다. 빈 결과면 다음 행동을 알려준다
      if (result.imported_count > 0) {
        toast(`어제 메뉴 ${result.imported_count}개를 불러왔어요`);
      } else if (count > 0) {
        toast("어제 메뉴가 이미 다 들어 있어요", "notice");
      } else {
        toast("어제 영업한 메뉴가 없어요. 아래에서 메뉴를 추가해 주세요", "notice");
      }
    },
    onError: (error) => {
      // 409: 이미 오픈·마감한 세션. 연결 문제가 아니므로 다시 누르라고 하지 않는다
      toast(
        error instanceof ApiError && error.code === "CONFLICT"
          ? "오픈한 뒤에는 어제 메뉴를 불러올 수 없어요"
          : "어제 메뉴를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요",
        "notice",
      );
    },
  });

  const addMutation = useMutation({
    mutationFn: async (menu: NewMenu) => addMenu(await truckId(), menu),
    onSuccess: (created) => {
      updateMenus((menus) => [...menus, created]);
      refreshSession();
      setAdding(false);
      // "추가하기"를 눌렀으니 토스트도 같은 말을 쓴다
      toast("메뉴를 추가했어요");
    },
    onError: () => {
      // 입력 카드를 닫지 않는다. 적어 둔 이름·가격을 그대로 두고 다시 누르게 한다
      toast(
        "메뉴를 추가하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요",
        "notice",
      );
    },
  });

  /** 같은 메뉴의 요청이 아직 나가 있으면 무시한다. 연타로 두 번 뒤집히지 않게 막는다 */
  function handleToggle(menu: Menu) {
    if (togglingIds.current.has(menu.id)) return;
    togglingIds.current.add(menu.id);
    toggleMutation.mutate(menu);
  }

  function handleImport(session: TodaySession) {
    if (importMutation.isPending) return;
    importMutation.mutate(session.id);
  }

  function handleAdd(menu: NewMenu) {
    if (addMutation.isPending) return;
    addMutation.mutate(menu);
  }

  /**
   * 메뉴는 넣는 순간 이미 저장돼 있다. 여기서는 끝났다고 알리고 홈으로 돌아가기만 한다.
   * "이 메뉴로 정하기"를 눌렀으니 토스트도 같은 말을 쓴다. 토스트는 앱 전체에 걸려 있어 홈에서도 보인다
   */
  function handleDone(count: number) {
    toast(`메뉴 ${count}개를 정했어요`);
    router.push("/owner");
  }

  const view = screenState(menusQuery, sessionQuery);
  const menus = menusQuery.data ?? [];
  const session = sessionQuery.data ?? null;

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.title}>메뉴 정하기</h1>
        <p className={styles.desc}>
          오늘 팔 메뉴를 정해 주세요. 다 팔린 메뉴는 품절로 바꿀 수 있고, 품절은
          오늘 하루만 유지돼요
        </p>
      </header>

      {/* 오늘 세션이 없으면 넣을 곳이 없다. 누를 수 없는 버튼을 두지 않고 숨긴다 */}
      {view === "success" && session ? (
        <Button
          variant="secondary"
          block
          loading={importMutation.isPending}
          onClick={() => handleImport(session)}
        >
          <Icon name="history" size="sm" />
          어제 메뉴 불러오기
        </Button>
      ) : null}

      {view === "loading" ? <MenuSkeleton /> : null}

      {view === "error" ? (
        <LoadError
          titleAs="h2"
          title="메뉴를 불러오지 못했어요"
          onRetry={() => {
            void menusQuery.refetch();
            void sessionQuery.refetch();
          }}
        />
      ) : null}

      {view === "success" && menus.length === 0 ? (
        <StateMessage
          titleAs="h2"
          title="오늘 팔 메뉴가 아직 없어요"
          description={
            session
              ? "위의 “어제 메뉴 불러오기”를 누르거나 “메뉴 추가하기”로 직접 넣어 주세요"
              : "아래 “메뉴 추가하기”를 누르면 손님 페이지에 메뉴와 가격이 보여요"
          }
        />
      ) : null}

      {view === "success" && menus.length > 0 ? (
        <ul className={styles.list} aria-label="메뉴 목록">
          {menus.map((menu) => (
            <li key={menu.id}>
              <MenuCard
                name={menu.name}
                price={menu.price}
                soldOut={menu.is_sold_out}
                onToggleSoldOut={() => handleToggle(menu)}
              />
            </li>
          ))}
        </ul>
      ) : null}

      {view === "success" ? (
        adding ? (
          <AddMenuForm
            saving={addMutation.isPending}
            onSubmit={(menu) => handleAdd(menu)}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <Button variant="secondary" block onClick={() => setAdding(true)}>
            <Icon name="plus" size="sm" />
            메뉴 추가하기
          </Button>
        )
      ) : null}

      {/*
       * 마무리 버튼. 입력 카드가 열려 있을 때는 숨긴다 — 그때의 주 버튼은 카드 안의 "추가하기" 하나여야 한다.
       * 메뉴가 없으면 누를 수 없다. 무엇을 하면 되는지는 위의 빈 상태 문구가 이미 말한다.
       */}
      {view === "success" && !adding ? (
        <footer className={styles.footer} data-bottom-cta>
          <Button
            block
            disabled={menus.length === 0}
            onClick={() => handleDone(menus.length)}
          >
            이 메뉴로 정하기
          </Button>
        </footer>
      ) : null}
    </main>
  );
}

/** 로딩 스켈레톤. MenuCard와 같은 크기 흐름을 따라 불러온 뒤 화면이 튀지 않게 한다 */
function MenuSkeleton() {
  return (
    <ul className={styles.list} aria-busy="true" aria-label="메뉴 불러오는 중">
      {[0, 1, 2].map((i) => (
        <li key={i} className={styles.skeletonCard} aria-hidden="true">
          <span className={`${styles.skeletonLineWide} ${skeleton.bone}`} />
          <span className={`${styles.skeletonLine} ${skeleton.bone}`} />
        </li>
      ))}
    </ul>
  );
}
