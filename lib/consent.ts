"use client";

import { useSyncExternalStore } from "react";

// Согласие на обработку данных: одно на страницу, им пользуются форма заказа и запись голоса.
let given = false;
const listeners = new Set<() => void>();

export function setConsent(value: boolean) {
  given = value;
  listeners.forEach((l) => l());
}

export function useConsent(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => given,
    () => false,
  );
}
