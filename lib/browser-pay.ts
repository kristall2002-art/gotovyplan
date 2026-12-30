"use client";

import { useEffect } from "react";

// Во встроенном окне Telegram и MAX страница ЮKassa бывает белой, в обычном браузере открывается. Общая страница перехода
// открывает оплату в браузере телефона; хозяин страницы — «Карта Парк Аватар», правила — ~/oplata-page/PODKLYUCHENIE.md.
const BRIDGE = "https://oplata.vseti-site.ru/";
const BRIDGE_OK = /^https:\/\/yoomoney\.ru\/checkout\/payments\/v2\/contract(\/[a-z]+)?\?orderId=[0-9a-f-]{36}$/; // как на странице

export const BROWSER_BTN = "🌐 Оплатить в браузере";
export const BROWSER_LINE = "С iPhone или если страница оплаты не открывается, нажмите «Оплатить в браузере».";

/** Адрес перехода к этой ссылке ЮKassa; ссылку, которую страница не пустит, открываем напрямую. */
export function browserPayUrl(url: string): string {
  return BRIDGE_OK.test(url) ? `${BRIDGE}?u=${encodeURIComponent(url)}` : url;
}

/** Человек вернулся с белой страницы кнопкой «Назад»: браузер достаёт нашу страницу из памяти, с крутящейся кнопкой. */
export function useBackFromPay(reset: () => void) {
  useEffect(() => {
    const back = (e: PageTransitionEvent) => e.persisted && reset();
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, [reset]);
}
