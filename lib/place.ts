"use client";

import { useSyncExternalStore } from "react";

// Место будущей точки: одно на страницу. Поле — в BusinessContext, в заявку уходит строкой описания идеи (createOrder).
let place = "";
const listeners = new Set<() => void>();

export function setPlace(value: string) {
  place = value;
  listeners.forEach((l) => l());
}

export function usePlace(): string {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => place,
    () => "",
  );
}

/** Описание идеи вместе с местом. Строку «Место точки: …» читает сборщик планов (place_of в bp24-backend/main.py). */
export function withPlace(idea: string): string {
  return place.trim() ? `${idea}\n\nМесто точки: ${place.trim()}` : idea;
}
