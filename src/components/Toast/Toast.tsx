"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "@/components/Icon/Icon";
import styles from "./Toast.module.css";

/*
 * 토스트가 떠 있는 시간(ms). **글자 수에 맞춘다(2026-12-01).**
 *
 * 전에는 길이와 상관없이 2.5초였다. "링크를 복사했어요"는 충분한데, 실패 안내는 두 문장이다
 * ("위치 권한이 꺼져 있어요. 휴대폰 설정에서 권한을 켜거나 자주 가는 장소에서 골라 주세요" — 47자).
 * 다음에 할 일이 그 문장 안에만 있는데 야외에서 2.5초에 읽히지 않는다.
 *
 *   짧은 문장  2.5초 그대로 (MIN)
 *   긴 문장    1.5초 + 글자당 0.08초. 47자면 5.3초
 *   상한       7초 (MAX). 그보다 길게 떠 있으면 다음 동작을 가린다
 */
const MIN_DURATION = 2500;
const MAX_DURATION = 7000;
const BASE_DURATION = 1500;
const DURATION_PER_CHAR = 80;

function durationFor(message: string): number {
  const byLength = BASE_DURATION + [...message].length * DURATION_PER_CHAR;
  return Math.min(MAX_DURATION, Math.max(MIN_DURATION, byLength));
}

/**
 * 토스트의 종류. 색으로만 가르지 않고 아이콘 모양으로 가른다.
 *   done   — 누른 일이 끝났다. 체크 표시 (기본값)
 *   notice — 못 했거나, 다음에 할 일을 알려야 한다. 느낌표 표시
 */
export type ToastTone = "done" | "notice";

type ShowToast = (message: string, tone?: ToastTone) => void;

const ToastContext = createContext<ShowToast | null>(null);

/**
 * 앱 전체에 토스트를 띄울 수 있게 한다. `app/layout.tsx`에서 한 번만 감싼다.
 *
 * 한 번에 하나만 띄운다. 새 토스트가 오면 이전 것을 바로 바꾼다.
 * 연달아 쌓이면 사용자가 무엇이 최신인지 알 수 없다.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    tone: ToastTone;
  } | null>(null);
  const nextId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback<ShowToast>((message, tone = "done") => {
    clearTimeout(timer.current);
    nextId.current += 1;
    setToast({ id: nextId.current, message, tone });
    timer.current = setTimeout(() => setToast(null), durationFor(message));
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}

      {/*
       * 스크린리더가 읽으려면 알림 영역이 처음부터 화면에 있어야 한다.
       * 토스트가 뜰 때 영역까지 새로 만들면 내용 변화를 알아채지 못한다.
       */}
      <div role="status" aria-live="polite" className={styles.region}>
        {toast ? (
          <p key={toast.id} className={styles.toast}>
            {/* 아이콘은 장식이다(Icon이 스크린리더에서 숨긴다). 뜻은 문장이 전한다 */}
            <span className={styles.icon}>
              <Icon name={toast.tone === "done" ? "check" : "alert"} size="sm" />
            </span>
            <span className={styles.message}>{toast.message}</span>
          </p>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * 토스트를 띄우는 함수를 돌려준다.
 *
 * 문구는 **끝난 일을 과거형으로** 말한다. 누른 버튼과 같은 단어를 쓴다.
 * "오픈하기"를 눌렀으면 "오픈했어요". "완료되었습니다" 같은 뭉뚱그린 말을 쓰지 마라.
 *
 * 못 했을 때와 다음 행동을 알릴 때는 두 번째 값으로 "notice"를 준다. 체크 대신 느낌표가 붙는다.
 *
 * @example
 * const toast = useToast();
 * toast("링크를 복사했어요");
 * toast("링크를 복사하지 못했어요. 주소를 길게 눌러 복사해 주세요", "notice");
 */
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) {
    throw new Error("useToast는 ToastProvider 안에서만 쓸 수 있다");
  }
  return show;
}
