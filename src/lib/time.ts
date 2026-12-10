/**
 * 영업시간 표시용 유틸. 사장님 홈과 손님 공유 페이지가 같은 문구를 쓰게 한 곳에 둔다.
 *
 * 시각은 명세대로 "16:00" 같은 24시간제 글자로 오간다(6-1 · 6-2).
 */

/**
 * 오늘 날짜(한국 시각)를 "2026-09-20" 모양으로. 서버가 세션의 `date`와 품절의 `sold_out_date`에 넣는 값과 같은 모양이다.
 * 기기 시간대와 무관하다 — 해외에서 열어도 한국 날짜가 나온다.
 */
export function todayKst(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
}

/** "16:00" → "오후 4시", "16:30" → "오후 4시 30분" */
export function formatTime(value: string): string {
  const [hour, minute] = value.split(":").map(Number);
  const meridiem = hour < 12 ? "오전" : "오후";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return minute === 0
    ? `${meridiem} ${display}시`
    : `${meridiem} ${display}시 ${minute}분`;
}

/** "16:00" "21:00" → "오후 4시 ~ 오후 9시". 한쪽이라도 없으면 null */
export function formatHours(
  open: string | null | undefined,
  close: string | null | undefined,
): string | null {
  if (!open || !close) return null;
  return `${formatTime(open)} ~ ${formatTime(close)}`;
}

const MINUTES_PER_DAY = 24 * 60;
const KST_OFFSET_MINUTES = 9 * 60;

function toMinutes(value: string): number {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

/**
 * 마감까지 남은 분. 마감 시각이 지났으면 null.
 *
 * **이 값으로 영업 상태를 바꾸지 마라.** 마감 시각은 손님에게 보여주는 안내일 뿐이고,
 * 영업 종료는 사장님이 직접 누른다(product-rules.md "영업 상태 판정").
 * 마감 시각이 지났는데 아직 영업 중이면 남은 시간 표시만 지운다. 음수를 보여주지 않는다.
 *
 * 마감이 오픈보다 이르면(오후 6시 ~ 새벽 2시) 자정을 넘겨 닫는 것으로 본다.
 *
 * **영업시간 밖의 시각은 마감과 오픈 중 가까운 쪽으로 본다(2026-12-10).**
 * 영업 중인데 지금이 영업시간 밖이면 둘 중 하나다 — 마감 시각을 넘겨 계속 파는 중이거나, 오픈 시각보다 일찍 열었거나.
 * 전에는 시계 숫자만 비교해서 둘 다 틀렸다.
 *   - 오전 10시 ~ 오후 6시 트럭이 마감을 안 누른 채 새벽 0시 30분 → "17시간 30분 남았어요"(마감이 지났으니 숨겨야 한다)
 *   - 오후 6시 ~ 새벽 2시 트럭이 오후 5시 30분에 일찍 열면 → 표시가 사라졌다(8시간 30분 남았다)
 *
 * @param nowMs  지금 시각(epoch ms). 기기 시간대와 무관하게 한국 시각으로 계산한다
 */
export function minutesUntilClose(
  nowMs: number,
  openTime: string | null,
  closeTime: string,
): number | null {
  const now =
    (Math.floor(nowMs / 60_000) + KST_OFFSET_MINUTES) % MINUTES_PER_DAY;
  const close = toMinutes(closeTime);

  // 오픈 시각을 모르면 같은 날 마감까지만 센다
  if (!openTime) {
    const left = close - now;
    return left > 0 ? left : null;
  }

  const open = toMinutes(openTime);
  /** a에서 b까지 시계 방향으로 몇 분인가(0 ~ 1439) */
  const forward = (a: number, b: number) => (b - a + MINUTES_PER_DAY) % MINUTES_PER_DAY;

  const length = forward(open, close) || MINUTES_PER_DAY; // 영업시간 길이. 오픈 = 마감이면 하루 종일
  const sinceOpen = forward(open, now);

  // 영업시간 안
  if (sinceOpen < length) return length - sinceOpen;

  // 영업시간 밖 — 마감 직후에 더 가까우면 마감이 지난 것, 오픈 직전에 더 가까우면 일찍 연 것
  const sinceClose = forward(close, now);
  const untilOpen = forward(now, open);
  return untilOpen < sinceClose ? untilOpen + length : null;
}

/** 130 → "2시간 10분", 40 → "40분", 120 → "2시간" */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}분`;
  return rest === 0 ? `${hours}시간` : `${hours}시간 ${rest}분`;
}
