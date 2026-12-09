import { formatHours, formatTime } from "@/lib/time";
import { RemainingTime } from "./RemainingTime";
import styles from "./TruckHours.module.css";

type Props = {
  status: "open" | "preparing";
  openTime: string | null;
  closeTime: string | null;
  /** 준비 중인데 오픈 예정 시각을 모를 때의 안내. 놓인 자리에 따라 말이 다르다 */
  preparingNote: string;
};

/**
 * 트럭의 영업시간 안내 — 영업시간 한 줄 · (영업 중이면) 마감까지 남은 시간 · (준비 중이면) 언제 여는지.
 * 공유 페이지(`/t/:slug`)와 주변 트럭 시트가 같이 쓴다. 전에는 같은 세 줄이 두 곳에 따로 있었다(2026-12-01에 모음).
 *
 * 줄만 그린다. 묶는 상자는 없다 — 쓰는 쪽의 머리말이 줄 간격을 정한다.
 *
 * 마감 시각이 지나도 상태를 바꾸지 않는다. 남은 시간 표시만 사라진다(RemainingTime, product-rules.md "영업 상태 판정").
 */
export function TruckHours({ status, openTime, closeTime, preparingNote }: Props) {
  const isOpen = status === "open";
  const hours = formatHours(openTime, closeTime);

  return (
    <>
      {hours ? <p className={styles.hours}>영업시간 {hours}</p> : null}

      {isOpen && closeTime ? <RemainingTime openTime={openTime} closeTime={closeTime} /> : null}

      {!isOpen ? (
        <p className={styles.notice}>
          {openTime
            ? `아직 문을 열기 전이에요. ${formatTime(openTime)}에 열 예정이에요`
            : preparingNote}
        </p>
      ) : null}
    </>
  );
}
