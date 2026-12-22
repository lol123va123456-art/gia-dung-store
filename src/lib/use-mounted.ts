"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Trả về true sau khi component đã hydrate ở phía client,
 * dùng chuẩn React 19 useSyncExternalStore để tránh lỗi set-state-in-effect.
 */
export function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
