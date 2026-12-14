"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  getCachedWalkHistorySnapshot,
  subscribeWalkStorage,
} from "@/src/walk/storage";
import type { WalkSessionRecord } from "@/src/walk/types";

const SERVER_SNAPSHOT = "[]";

export function useWalkHistory(): WalkSessionRecord[] {
  const json = useSyncExternalStore(
    subscribeWalkStorage,
    getCachedWalkHistorySnapshot,
    () => SERVER_SNAPSHOT,
  );
  return useMemo(() => JSON.parse(json) as WalkSessionRecord[], [json]);
}
