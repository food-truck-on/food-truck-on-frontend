"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

const getSnapshot = () => navigator.onLine;
/** 서버에서 그릴 때는 알 수 없다. 연결돼 있다고 치고, 브라우저에서 실제 값으로 바뀐다 */
const getServerSnapshot = () => true;

/**
 * 기기가 인터넷에 연결돼 있는가.
 *
 * **`false`만 믿는다.** 브라우저는 "네트워크에 붙어 있는가"만 안다. 와이파이에는 붙었는데
 * 인터넷이 안 되는 경우에도 `true`다. 그래서 `false`일 때만 "연결이 끊겼다"고 단정해 말하고,
 * `true`일 때는 원인을 단정하지 않는다(LoadError · OfflineNotice).
 */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
