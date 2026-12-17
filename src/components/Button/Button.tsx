import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { isToss } from "@/lib/platform";
import styles from "./Button.module.css";
import { TossExternalLink } from "./TossExternalLink";

export type ButtonVariant = "primary" | "secondary" | "kakao" | "google";

type CommonProps = {
  variant?: ButtonVariant;
  /** 화면 폭을 꽉 채운다. 하단 고정 CTA에 쓴다 */
  block?: boolean;
  children: ReactNode;
};

type ActionProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
    href?: undefined;
    /**
     * 처리 중. 버튼이 비활성화되고 스피너가 붙는다.
     * 문구는 그대로 둔다 — 사라지면 무슨 버튼이었는지 알 수 없다.
     */
    loading?: boolean;
  };

type LinkProps = CommonProps & {
  /** 주면 버튼 모양의 **링크**가 된다. 누르면 다른 화면으로 간다 */
  href: string;
  /**
   * 앱 밖으로 나가는 링크(카카오맵 길찾기 등). 웹은 새 창으로 연다.
   * 토스 빌드는 웹뷰 안에서 SDK `openURL`로 연다(`TossExternalLink`)
   */
  external?: boolean;
};

type Props = ActionProps | LinkProps;

/**
 * 피그마 `Button` 컴포넌트와 이름·variant가 일치한다.
 * variant: primary / secondary / kakao / google
 * state:   default / pressed(:active) / disabled(:disabled) / loading(prop)
 *
 * 문구는 **누르면 무슨 일이 일어나는지** 말한다. "확인"이 아니라 "오픈하기".
 *
 * **다른 화면으로 가는 것은 `href`를 준다(2026-12-01).** 그러면 `<button>`이 아니라 링크(`<a>`)로 그려진다.
 * 전에는 Button이 `<button>`뿐이라, 링크가 필요한 곳마다 같은 모양을 CSS로 따로 맞춰 그렸다
 * (시작 화면의 두 버튼, 공유 페이지와 상세 시트의 "길찾기"). 버튼 모양을 바꾸면 세 군데를 더 고쳐야 했다.
 * 링크에는 disabled · loading이 없다 — 갈 수 없는 링크는 그리지 않는다.
 */
export function Button({ variant = "primary", block = false, children, ...rest }: Props) {
  const className = [styles.button, styles[variant], block ? styles.block : ""]
    .filter(Boolean)
    .join(" ");

  if (rest.href !== undefined) {
    if (rest.external && isToss) {
      return (
        <TossExternalLink className={className} href={rest.href}>
          {children}
        </TossExternalLink>
      );
    }
    return rest.external ? (
      <a className={className} href={rest.href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <Link className={className} href={rest.href}>
        {children}
      </Link>
    );
  }

  const { loading = false, disabled = false, type = "button", ...buttonProps } = rest;

  return (
    <button
      {...buttonProps}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={className}
    >
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
