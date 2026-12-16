import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * 브라우저가 부르는 트럭 한 대(lib/api/truck.ts). 주변 트럭 시트와 정적 공유 페이지(/t?slug=)가 쓴다.
 * 백엔드 주소가 있으면 목데이터를 쓰지 않는다(2026-12-12).
 */

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

/** 백엔드 주소를 넣고 fetch를 주어진 응답으로 바꾼 뒤 모듈을 새로 읽는다 */
async function withApi(response: Response) {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
  // 부를 때마다 복사본을 준다. 같은 Response를 두 번 주면 두 번째는 본문을 이미 읽은 뒤라 비어 있다
  const fetchMock = vi.fn().mockImplementation(async () => response.clone());
  vi.stubGlobal("fetch", fetchMock);
  vi.resetModules();
  const mod = await import("./truck");
  return { ...mod, fetchMock };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("getTruckBySlug — 실제 API", () => {
  it("없는 트럭(404)이면 null이다", async () => {
    const { getTruckBySlug, fetchMock } = await withApi(
      json({ error: { code: "NOT_FOUND", message: "없음" } }, 404),
    );

    await expect(getTruckBySlug("takoyaki-dalin", "normal")).resolves.toBeNull();
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "/api/v1/customer/food-trucks/takoyaki-dalin",
    );
  });

  it("404가 아닌 오류는 그대로 던진다", async () => {
    const { getTruckBySlug } = await withApi(
      json({ error: { code: "INTERNAL_SERVER_ERROR", message: "오류" } }, 500),
    );

    await expect(getTruckBySlug("real-truck-a1b2c3", "normal")).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
    });
  });

  it("주소로 받은 '..' · 빈 값 · 예약어는 부르지 않고 없는 트럭으로 본다", async () => {
    const { getTruckBySlug, fetchMock } = await withApi(json({}));

    for (const slug of ["..", ".", "", "  ", "nearby", "%2E%2E"]) {
      await expect(getTruckBySlug(slug, "normal")).resolves.toBeNull();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("한글 슬러그는 한 번만 감싸서 보낸다", async () => {
    const { getTruckBySlug, fetchMock } = await withApi(
      json({ error: { code: "NOT_FOUND", message: "없음" } }, 404),
    );

    await getTruckBySlug("%ED%83%80%EC%BD%94-3fa9c1", "normal");
    await getTruckBySlug("타코-3fa9c1", "normal");

    const sent = fetchMock.mock.calls.map(([url]) => String(url));
    expect(sent[0]).toContain("/food-trucks/%ED%83%80%EC%BD%94-3fa9c1");
    expect(sent[1]).toBe(sent[0]);
  });
});

describe("백엔드 주소가 없을 때(로컬 개발)", () => {
  it("목데이터를 쓰고 서버를 부르지 않는다", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.resetModules();
    const { getTruckBySlug } = await import("./truck");

    const truck = await getTruckBySlug("takoyaki-dalin", "normal");

    expect(truck).not.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
