/**
 * 미리보기 이미지에 쓸 주아체를 **이미지에 들어갈 글자만** 잘라 받는다.
 *
 * 주아체 전체 파일은 한글 때문에 MB 단위라 next/og 용량 제한(500KB)을 넘는다.
 * 구글 폰트는 `text=`에 글자를 넘기면 그 글자만 담은 TTF를 준다. 수십 KB로 끝난다.
 *
 * 받아 오지 못하면 null. 그때 next/og는 한글을 기본 고딕으로 그린다 — 미리보기가 안 뜨는 것보다 낫다.
 *
 * **두 번의 요청 모두 2초에 끊는다(2026-12-01).** 전에는 기다리는 시간에 끝이 없었다.
 * 구글 폰트가 느리면 이미지가 그만큼 늦게 나오고, 링크 미리보기 크롤러는 오래 기다리지 않는다.
 * 서체를 못 받은 이미지가 아예 안 뜨는 이미지보다 낫다.
 */
const FONT_TIMEOUT_MS = 2_000;

export async function loadJuaSubset(text: string): Promise<ArrayBuffer | null> {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Jua&text=${encodeURIComponent(text)}`;
    const css = await (
      await fetch(cssUrl, { signal: AbortSignal.timeout(FONT_TIMEOUT_MS) })
    ).text();
    const fontUrl = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!fontUrl) return null;

    const font = await fetch(fontUrl, { signal: AbortSignal.timeout(FONT_TIMEOUT_MS) });
    return font.ok ? await font.arrayBuffer() : null;
  } catch {
    return null;
  }
}
