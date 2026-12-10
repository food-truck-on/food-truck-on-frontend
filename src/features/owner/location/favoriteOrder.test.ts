import { describe, expect, it } from "vitest";
import type { SavedLocation } from "@/lib/api/types";
import { applyFavorite, sortByFavorite } from "./favoriteOrder";

function place(id: number, isFavorite = false): SavedLocation {
  return {
    id,
    name: `장소 ${id}`,
    address: `주소 ${id}`,
    latitude: 37.55,
    longitude: 126.92,
    is_favorite: isFavorite,
  };
}

const ids = (places: SavedLocation[]) => places.map((p) => p.id);

describe("sortByFavorite", () => {
  it("별을 켠 장소가 위로 오고, 같은 묶음 안에서는 받은 순서 그대로다", () => {
    const sorted = sortByFavorite([place(1), place(2, true), place(3), place(4, true)]);
    expect(ids(sorted)).toEqual([2, 4, 1, 3]);
  });

  it("받은 배열을 고치지 않는다", () => {
    const original = [place(1), place(2, true)];
    sortByFavorite(original);
    expect(ids(original)).toEqual([1, 2]);
  });
});

describe("applyFavorite", () => {
  it("별을 켜면 고정 묶음으로 올라간다. 나머지 순서는 그대로다", () => {
    const next = applyFavorite([place(1, true), place(2), place(3), place(4)], 3, true);
    expect(ids(next)).toEqual([1, 3, 2, 4]);
    expect(next[1].is_favorite).toBe(true);
  });

  it("별을 끄면 원래 자리로 가지 않고 남은 고정 장소 바로 아래에 머문다", () => {
    const next = applyFavorite([place(1, true), place(2, true), place(3), place(4)], 1, false);
    expect(ids(next)).toEqual([2, 1, 3, 4]);
    expect(next[1].is_favorite).toBe(false);
  });

  it("하나뿐인 고정을 끄면 맨 위에 그대로 있다", () => {
    const next = applyFavorite([place(2, true), place(1), place(3)], 2, false);
    expect(ids(next)).toEqual([2, 1, 3]);
  });

  it("없는 장소면 아무것도 바꾸지 않는다", () => {
    const places = [place(1), place(2)];
    expect(applyFavorite(places, 99, true)).toBe(places);
  });
});
