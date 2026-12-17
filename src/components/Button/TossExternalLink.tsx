"use client";

import type { MouseEvent, ReactNode } from "react";
import { isTossWebView } from "@/lib/platform";

type Props = {
  className: string;
  href: string;
  children: ReactNode;
};

/**
 * 토스 빌드의 "앱 밖으로 나가는 링크"(6단계, 2026-12-18). `Button`의 `external`이 토스 빌드에서만 이걸 그린다.
 *
 * - 앱인토스 웹뷰 안: 기본 이동을 막고 SDK `Device.openURL(href)`로 기기 브라우저·카카오맵 앱에서 연다
 * - 웹뷰가 아니면(토스 빌드 `out/`을 일반 브라우저로 열 때): 막지 않는다. 웹 빌드와 같은 `target="_blank"` 링크로 동작한다
 * - SDK 호출이 실패하면: 일반 링크처럼 새 창으로 연다
 *
 * 마크업은 웹 빌드의 링크와 같다(`href` · `target` · `rel`). 스크립트가 붙기 전에 눌러도 링크로 동작한다.
 */
export function TossExternalLink({ className, href, children }: Props) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!isTossWebView()) return;
    event.preventDefault();
    void openInToss(href);
  }

  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
    >
      {children}
    </a>
  );
}

async function openInToss(href: string) {
  /*
   * 웹 빌드에 SDK가 들어가지 않게 토스 빌드일 때만 불러온다(docs/frontend.md "SDK 격리").
   * `isToss`를 import해서 쓰면 안 된다 — 번들러가 다른 모듈의 값으로는 이 import를 잘라내지 못해
   * 웹 빌드에도 SDK 청크(약 57KB)가 만들어졌다(2026-12-18 빌드 결과로 확인). 같은 줄에서 직접 비교한다
   */
  if (process.env.NEXT_PUBLIC_PLATFORM !== "toss") return;
  try {
    const { openExternalURL } = await import("@/lib/platform/toss");
    await openExternalURL(href);
  } catch {
    // noopener를 주면 window.open은 늘 null을 돌려준다. 결과로 성공을 판단하지 않는다
    window.open(href, "_blank", "noopener,noreferrer");
  }
}
