"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Button } from "@/components/Button/Button";
import { useToast } from "@/components/Toast/Toast";
import { socialLogin } from "@/lib/api/auth";
import { realApi } from "@/lib/api/client";
import { ApiError } from "@/lib/api/error";
import { getSignedInAccount, saveSession } from "@/lib/auth/session";
import { consumeState, PROVIDER_NAME } from "@/lib/auth/social";
import type { SocialProvider } from "@/lib/api/types";
import styles from "./auth.module.css";

type Props = {
  provider: SocialProvider | null;
  /** 인증 페이지가 붙여 준 값. 백엔드에 provider_token으로 넘긴다 */
  code: string | null;
  /** 인증 페이지가 붙여 준 오류. 사용자가 동의하지 않고 닫으면 "access_denied" */
  error: string | null;
  /** 로그인 버튼이 보낸 값이 그대로 돌아온다(lib/auth/social.ts). 실제 로그인일 때만 있다 */
  state: string | null;
};

/**
 * 카카오·구글 인증 페이지에서 돌아오는 자리(/login/callback).
 *
 *   error=access_denied → 취소 화면. 사용자가 일부러 닫은 것이라 실패와 문구를 다르게 쓴다
 *   code 있음          → 로딩 → 백엔드 로그인 → 세션 저장 → 사장님 홈 + "김달인님, 카카오로 로그인했어요"
 *   그 밖              → 실패 화면
 */
export function CallbackScreen({ provider, code, error, state }: Props) {
  const router = useRouter();
  const toast = useToast();
  const name = provider ? PROVIDER_NAME[provider] : "소셜";
  const cancelled = error === "access_denied";
  const invalid = !provider || (!code && !cancelled) || (error !== null && !cancelled);

  /*
   * 백엔드 로그인은 저장(변경)이라 useMutation으로 보낸다(frontend.md "데이터 불러오기").
   * 성공·실패 상태는 여기서 들고, 아래 useEffect는 화면에 들어온 순간 한 번 보내는 일만 한다.
   */
  const login = useMutation({
    mutationFn: (input: { provider: SocialProvider; code: string }) => {
      // 실제 로그인이면 이 브라우저가 보낸 state인지 먼저 확인한다. 아니면 남이 만든 링크다 — 보내지 않는다
      if (realApi && consumeState(state ?? "") !== input.provider) {
        return Promise.reject(new ApiError("INVALID_STATE", "로그인 요청을 확인하지 못했어요"));
      }
      return socialLogin(input.provider, input.code);
    },
    // 인증 code는 한 번 쓰면 버려진다. 다시 보내도 실패하므로 재시도하지 않는다
    retry: false,
    onSuccess: (result, input) => {
      saveSession(result, input.provider);
      /*
       * 누구로 들어왔는지 알린다. 카카오·구글 계정이 여럿인 사장님이 다른 계정으로 들어왔으면
       * 여기서 바로 안다. 토스트는 루트 레이아웃에 있어서 홈으로 넘어가도 남는다.
       * 저장소가 막혀 세션을 못 읽으면 이름 없이 알린다.
       */
      const account = getSignedInAccount();
      const via = PROVIDER_NAME[input.provider];
      toast(account ? `${account.displayName}, ${via}로 로그인했어요` : `${via}로 로그인했어요`);
      // 뒤로가기로 이 화면에 다시 오지 않게 기록을 바꿔 넣는다
      router.replace("/owner");
    },
  });
  const { mutate } = login;

  /*
   * 개발 모드(StrictMode)는 effect를 두 번 실행한다. 실제 인증 code는 한 번 쓰면 버려져서
   * 두 번 보내면 두 번째가 실패한다. 한 번만 보내게 막는다.
   */
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current || !provider || !code || error) return;
    sent.current = true;
    mutate({ provider, code });
  }, [provider, code, error, mutate]);

  if (cancelled) {
    return (
      <Message
        title="로그인을 취소했어요"
        desc={`${name} 화면에서 동의하지 않으면 로그인할 수 없어요. 다시 시작하려면 아래 버튼을 눌러 주세요`}
        onRetry={() => router.replace("/login")}
      />
    );
  }

  if (login.isError || invalid) {
    return (
      <Message
        alert
        title="로그인하지 못했어요"
        desc={failureDesc(login.error)}
        onRetry={() => router.replace("/login")}
      />
    );
  }

  return (
    <main className={styles.screen} aria-busy="true">
      <section className={styles.hero}>
        <span className={styles.spinner} aria-hidden="true" />
        <h1 className={styles.title}>로그인하고 있어요</h1>
        <p className={styles.desc} role="status">
          {name} 계정을 확인하고 있어요. 잠시만 기다려 주세요
        </p>
      </section>
    </main>
  );
}

/**
 * 실패 까닭에 맞춰 안내한다. 인증 정보가 틀렸을 때(만료된 code · 다른 브라우저에서 시작 · 설정 누락)
 * "인터넷을 확인하라"고 하면 사장님이 엉뚱한 것을 고친다.
 */
function failureDesc(error: unknown): string {
  if (isNetworkProblem(error)) {
    return "인터넷 연결이 끊겼거나 서버에 문제가 있어요. 연결을 확인한 뒤 다시 로그인해 주세요";
  }
  return "로그인 정보를 확인하지 못했어요. 처음부터 다시 로그인해 주세요";
}

function isNetworkProblem(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "NETWORK_ERROR" || error.code === "INTERNAL_SERVER_ERROR")
  );
}

function Message({
  title,
  desc,
  alert = false,
  onRetry,
}: {
  title: string;
  desc: string;
  alert?: boolean;
  onRetry: () => void;
}) {
  return (
    <main className={styles.screen}>
      <section className={styles.hero} role={alert ? "alert" : undefined}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.desc}>{desc}</p>
      </section>
      <div className={styles.actions}>
        <Button block onClick={onRetry}>
          다시 로그인하기
        </Button>
      </div>
    </main>
  );
}
