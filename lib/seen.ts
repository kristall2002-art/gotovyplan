import { API_BASE } from "@/lib/api";

// Счётчик посещений без личных данных: посредник (~/bp24-backend/regru-proxy) прибавляет единицу
// к числу за день. Ни cookies, ни номера посетителя; шаг считается один раз за загрузку сайта.
type Step = "open" | "form" | "submit" | "pay";
const sent = new Set<Step>();

export function seen(step: Step) {
  if (sent.has(step) || navigator.webdriver) return; // наши проверки и роботы не в счёт
  sent.add(step);
  fetch(`${API_BASE}/api/seen/${step}`, {
    method: "POST",
    mode: "no-cors",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true, // страница может сразу уйти на оплату
  }).catch(() => {});
}
