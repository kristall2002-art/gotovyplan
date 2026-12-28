"use client";

import { createStore } from "@/lib/store";

// Место будущей точки: одно на страницу. Поле — в BusinessContext, в заявку уходит строкой описания идеи (createOrder).
const place = createStore("");
export const setPlace = place.set;
export const usePlace = place.use;

/** Описание идеи вместе с местом. Строку «Место точки: …» читает сборщик планов (place_of в bp24-backend/main.py). */
export function withPlace(idea: string): string {
  const p = place.get().trim();
  return p ? `${idea}\n\nМесто точки: ${p}` : idea;
}
