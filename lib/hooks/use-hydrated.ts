"use client";

import { useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export function useHydratedReducedMotion() {
  const reduce = useReducedMotion() ?? false;
  return useHydrated() && reduce;
}
