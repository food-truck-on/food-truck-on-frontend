import type { SavedLocation } from "@/lib/api/types";

/*
 * 자주 가는 장소의 순서. 위치 정하기 화면(LocationScreen)이 쓴다.
 * 화면과 떼어 둔 순수 함수라 따로 확인할 수 있다(favoriteOrder.test.ts).
 */

/**
 * 처음 불러올 때 한 번만 쓴다. 별을 켠 장소를 맨 위로, 같은 묶음 안에서는 서버가 준 순서 그대로
 * (sort는 안정 정렬이다). 서버가 정렬해서 줄지는 정해지지 않아 프론트에서 맞춘다.
 */
export function sortByFavorite(places: SavedLocation[]): SavedLocation[] {
  return [...places].sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite));
}

/**
 * 별을 누른 뒤의 목록 순서.
 * - 켜면: 고정 묶음 안으로 들어간다. 나머지 순서는 그대로
 * - 끄면: 원래 자리를 찾아가지 않고 **남은 고정 장소 바로 아래**에 둔다(2026-09-21 결정).
 *   방금 누른 자리 근처에 머물러야 목록이 덜 튄다
 *
 * 이 순서는 화면에만 있다. 다시 불러오면 sortByFavorite 순서로 돌아간다.
 * 서버에 순서 칸이 없어서다(MenuItem의 display_order 요청과 같은 문제).
 */
export function applyFavorite(
  places: SavedLocation[],
  id: number,
  isFavorite: boolean,
): SavedLocation[] {
  const target = places.find((p) => p.id === id);
  if (!target) return places;

  const updated = { ...target, is_favorite: isFavorite };
  if (isFavorite) {
    return sortByFavorite(places.map((p) => (p.id === id ? updated : p)));
  }

  const rest = places.filter((p) => p.id !== id);
  const favoriteCount = rest.filter((p) => p.is_favorite).length;
  return [...rest.slice(0, favoriteCount), updated, ...rest.slice(favoriteCount)];
}
