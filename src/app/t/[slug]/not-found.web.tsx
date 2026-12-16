import { TruckNotFound } from "@/features/customer/share/TruckNotFound";

/**
 * 없는 슬러그로 들어왔을 때. 화면은 정적 공유 페이지(`/t?slug=`)와 같이 쓴다(features/customer/share/TruckNotFound.tsx).
 */
export default function SharedTruckNotFound() {
  return <TruckNotFound />;
}
