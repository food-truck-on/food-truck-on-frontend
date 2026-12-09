"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/Button/Button";
import { useOnline } from "@/lib/network/useOnline";
import { StateMessage } from "./StateMessage";

type Props = Pick<ComponentProps<typeof StateMessage>, "titleAs" | "variant" | "fill"> & {
  /** 무엇을 못 불러왔는지. "메뉴를 불러오지 못했어요" */
  title: string;
  /** "다시 불러오기"를 눌렀을 때. 그 화면의 쿼리를 다시 부른다 */
  onRetry: () => void;
};

/**
 * 데이터를 불러오지 못했을 때의 안내 — 원인 + "다시 불러오기".
 * 전에는 화면 6곳에 같은 블록이 복사돼 있었다(2026-12-01에 모음).
 *
 * **원인을 아는 만큼만 말한다.**
 * - 기기가 오프라인이면 그렇게 말한다. 이때는 서버 탓이 아니라는 게 확실하다
 * - 그 밖에는 연결 문제인지 서버 문제인지 화면이 알 수 없다. 전처럼 둘 다 말한다
 *
 * 연결이 돌아오면 React Query가 저절로 다시 부른다(refetchOnReconnect 기본값). 버튼은 그 전에도 누를 수 있다.
 */
export function LoadError({ title, onRetry, ...rest }: Props) {
  const online = useOnline();

  return (
    <StateMessage
      role="alert"
      title={title}
      description={
        online
          ? "인터넷 연결이 끊겼거나 서버에 문제가 있어요. 연결을 확인한 뒤 다시 불러와 주세요"
          : "인터넷 연결이 끊겨 있어요. 연결을 확인한 뒤 다시 불러와 주세요"
      }
      {...rest}
    >
      <Button variant="secondary" onClick={onRetry}>
        다시 불러오기
      </Button>
    </StateMessage>
  );
}
