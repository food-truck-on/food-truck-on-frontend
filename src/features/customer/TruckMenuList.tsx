import { MenuCard } from "@/components/MenuCard/MenuCard";
import type { SharedTruck } from "@/lib/api/types";
import styles from "./TruckMenuList.module.css";

type Props = {
  menus: SharedTruck["menus"];
  /** 메뉴가 아직 없을 때의 안내. 다음에 할 일이 놓인 자리마다 다르다("이 링크를 다시 열어 주세요" 등) */
  emptyText: string;
};

/**
 * 손님이 보는 오늘의 메뉴 목록. 공유 페이지(`/t/:slug`)와 주변 트럭 시트가 같이 쓴다.
 * 전에는 같은 목록과 빈 상태가 두 곳에 따로 있었다(2026-12-01에 모음).
 *
 * **품절 메뉴를 숨기지 않는다.** 숨기면 손님이 그 메뉴가 원래 있는지조차 모른다.
 * 회색 처리 + "품절" 배지로 남긴다(product-rules.md "품절").
 */
export function TruckMenuList({ menus, emptyText }: Props) {
  if (menus.length === 0) {
    return <p className={styles.empty}>{emptyText}</p>;
  }

  return (
    <ul className={styles.list}>
      {menus.map((menu) => (
        <li key={menu.id}>
          <MenuCard name={menu.name} price={menu.price} soldOut={menu.is_sold_out} />
        </li>
      ))}
    </ul>
  );
}
