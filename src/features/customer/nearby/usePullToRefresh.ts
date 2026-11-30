"use client";

import { useEffect, useEffectEvent, useState } from "react";

/** 안내를 띄우기 시작하는 거리. 손가락이 살짝 흔들린 것과 당긴 것을 가른다 */
const START_PX = 12;
/** 이만큼 당긴 채 손을 떼면 새로 찾는다 */
const TRIGGER_PX = 72;

export type PullState = "idle" | "pulling" | "ready";

/**
 * 당겨서 새로고침. 화면 맨 위에서 아래로 당겼다 놓으면 onRefresh를 부른다.
 *
 * 손님 위치는 **화면 진입 시 1회 + 당겨서 새로고침**으로만 다시 잡는다(product-rules.md "위치").
 * 브라우저 기본 당겨서 새로고침은 globals.css의 overscroll-behavior: none으로 꺼져 있다
 * (iOS 고무줄 스크롤로 배경이 드러나지 않게). 그래서 터치를 직접 읽는다.
 *
 * - 지도 위에서 시작한 터치는 지도를 움직이는 손짓이라 무시한다(`data-no-pull` 안쪽)
 * - 창(`<dialog>`)이 열려 있으면 무시한다
 * - 손가락을 떼기 전에는 아무 일도 없다. 당기다가 도로 올리면 취소된다
 */
export function usePullToRefresh(onRefresh: () => void, enabled: boolean): PullState {
  const [pull, setPull] = useState<PullState>("idle");
  const refresh = useEffectEvent(onRefresh);

  useEffect(() => {
    if (!enabled) return;

    let startY: number | null = null;
    let current: PullState = "idle";

    const update = (next: PullState) => {
      if (next === current) return;
      current = next;
      setPull(next);
    };

    const onStart = (event: TouchEvent) => {
      const target = event.target as Element | null;
      if (
        window.scrollY > 0 ||
        event.touches.length !== 1 ||
        target?.closest("[data-no-pull], dialog")
      ) {
        startY = null;
        return;
      }
      startY = event.touches[0].clientY;
    };

    const onMove = (event: TouchEvent) => {
      if (startY === null) return;
      const dy = event.touches[0].clientY - startY;
      update(dy >= TRIGGER_PX ? "ready" : dy >= START_PX ? "pulling" : "idle");
    };

    const onEnd = () => {
      if (startY === null) return;
      startY = null;
      const shouldRefresh = current === "ready";
      update("idle");
      if (shouldRefresh) refresh();
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [enabled]);

  return enabled ? pull : "idle";
}
