"use client";

import { useEffect, useSyncExternalStore } from "react";

// На iPhone во встроенном окне Telegram и MAX страница ЮKassa белая, в Safari открывается. Общая страница перехода
// открывает оплату в Safari; хозяин страницы — «Карта Парк Аватар», правила — ~/oplata-page/PODKLYUCHENIE.md.
const BRIDGE = "https://kristall2002-art.github.io/oplata/";
const BRIDGE_OK = /^https:\/\/yoomoney\.ru\/checkout\/payments\/v2\/contract(\/[a-z]+)?\?orderId=[0-9a-f-]{36}$/; // как на странице

export const IPHONE_BTN = "📱 Оплатить с iPhone";
export const IPHONE_LINE = "С iPhone нажмите «Оплатить с iPhone» — оплата откроется в Safari.";

/** Адрес перехода к этой ссылке ЮKassa; ссылку, которую страница не пустит, открываем напрямую. */
export function iphonePayUrl(url: string): string {
  return BRIDGE_OK.test(url) ? `${BRIDGE}?u=${encodeURIComponent(url)}` : url;
}

const isIphone = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const never = () => () => {};

/** iPhone или iPad: только там нужна вторая кнопка. */
export const useIphone = () => useSyncExternalStore(never, isIphone, () => false);

/** Человек вернулся с белой страницы кнопкой «Назад»: браузер достаёт нашу страницу из памяти, с крутящейся кнопкой. */
export function useBackFromPay(reset: () => void) {
  useEffect(() => {
    const back = (e: PageTransitionEvent) => e.persisted && reset();
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, [reset]);
}
