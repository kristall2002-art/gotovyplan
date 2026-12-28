"use client";

import { createStore } from "@/lib/store";

// Согласие на обработку данных: одно на страницу, им пользуются форма заказа и запись голоса.
const consent = createStore(false);
export const setConsent = consent.set;
export const useConsent = consent.use;
