"use client";

import { useSyncExternalStore } from "react";

// Значение, одно на страницу: его видят и форма, и голос, и поля, которые друг о друге не знают.
export function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((l) => l());
    },
    use: () => useSyncExternalStore(subscribe, () => value, () => initial),
  };
}
