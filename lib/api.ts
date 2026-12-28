import { withPlace } from "@/lib/place";

// Приём заявок, оплата и база — в России, на хостинге REG.RU (~/bp24-backend/moscow).
export const API_BASE = "https://rinazolotareva.ru/bp24-api";

// false — приём заявок закрыт: форма на виду, отправка выключена, рядом OrdersClosed
export const ORDERS_OPEN: boolean = true;

export const BOT_URL = "https://t.me/businessplan24_bot";
export const CHANNEL_URL = "https://t.me/+NxIFCQBuxsA3Mzdi";

export interface PlanStatusInfo {
  order_id: number;
  state: "awaiting_payment" | "preparing" | "ready" | "cancelled";
  tier: string;
  file_type: string | null;
  email_sent: boolean;
}

// Страница заказа с кнопкой «Скачать». basePath сайта Next сюда сам не подставит.
export function planPageUrl(orderId: number, token: string): string {
  return `${process.env.NEXT_PUBLIC_BASE}/paid/?order=${orderId}&t=${encodeURIComponent(token)}`;
}

export function planFileUrl(token: string): string {
  return `${API_BASE}/api/plan/${encodeURIComponent(token)}/file`;
}

// null — заказа с таким токеном нет; исключение — нет связи, можно повторить.
export async function getPlanStatus(token: string): Promise<PlanStatusInfo | null> {
  const res = await fetch(`${API_BASE}/api/plan/${encodeURIComponent(token)}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Сервер вернул ${res.status}`);
  return res.json();
}

// Версия текста согласия: пишется в базу вместе с заявкой. Меняется текст галочки или /consent — менять и её.
export const CONSENT_VERSION = "2026-12-24";

export interface OrderPayload {
  tariff: "quick" | "soc" | "full" | "pro" | "try" | "other";
  name?: string;
  telegram?: string;
  email?: string;
  promo_code?: string;
  idea?: string;
  business_type?: string;
  region?: string;
  city?: string;
  file?: string; // номер файла из uploadFile
}

export async function checkPromo(code: string, tariff: string): Promise<{ valid: boolean; discount_pct: number; final_price: number | null }> {
  const res = await fetch(`${API_BASE}/api/promo/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, tariff }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Сервер вернул ${res.status}: ${text}`);
  }
  return res.json();
}

const NOT_SENT = "Заявка не отправилась и не сохранилась. Проверь интернет и попробуй ещё раз через минуту.";

export async function createOrder(p: OrderPayload): Promise<{ ok: true; id: number; customer_token: string; final_price: number | null; free: boolean }> {
  const res = await fetch(`${API_BASE}/api/order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...p, idea: p.idea && withPlace(p.idea), consent: true, consent_version: CONSENT_VERSION }),
    signal: AbortSignal.timeout(60000),
  }).catch(() => null);
  if (res?.status === 422) throw new Error("Заявка не отправилась: проверь, что все поля заполнены верно.");
  if (!res?.ok) throw new Error(NOT_SENT);
  return res.json();
}

// Номер файла для заявки; ошибка с понятным текстом, если текст из файла не взялся.
export async function uploadFile(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("consent", "1");
  fd.append("consent_version", CONSENT_VERSION);
  const res = await fetch(`${API_BASE}/api/file`, { method: "POST", body: fd, signal: AbortSignal.timeout(120000) }).catch(() => null);
  if (!res?.ok) throw new Error(res?.status === 413 ? "Файл больше 10 МБ, он не отправился." : NOT_SENT);
  const r = (await res.json()) as { read: boolean; file?: string };
  if (!r.read || !r.file) {
    throw new Error(`Из файла «${file.name}» не получилось взять текст, в плане он не учтётся. Убери файл, впиши главное в описание и отправь ещё раз.`);
  }
  return r.file;
}

export async function createPayment(orderId: number, token: string): Promise<{ ok: true; confirmation_url: string; amount: number }> {
  const res = await fetch(`${API_BASE}/api/order/${orderId}/payment?t=${encodeURIComponent(token)}`, {
    method: "POST",
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

export async function upgradeRequest(orderId: number, email: string, targetTier: string): Promise<{ ok: true }> {
  const res = await fetch(`${API_BASE}/api/upgrade/request`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order_id: orderId, email, target_tier: targetTier }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text}`);
  }
  return res.json();
}

// Человек открыл форму: пусть распознаватель на ПК проснётся, пока он дойдёт до микрофона.
export function warmVoice() {
  fetch(`${API_BASE}/api/voice/warm`, { method: "POST" }).catch(() => {});
}

// Кусок записи уходит в Россию и расшифровывается на нашем ПК в Рязани; ответа ждём, спрашивая раз в секунду.
export async function transcribeAudio(blob: Blob): Promise<string> {
  const fd = new FormData();
  fd.append("audio", blob, "voice");
  fd.append("consent", "1");
  fd.append("consent_version", CONSENT_VERSION);
  const res = await fetch(`${API_BASE}/api/voice`, { method: "POST", body: fd, signal: AbortSignal.timeout(90000) });
  if (!res.ok) throw new Error(`${res.status}`);
  const { id } = (await res.json()) as { id: string };
  for (const until = Date.now() + 100000; Date.now() < until; ) {
    await new Promise((r) => setTimeout(r, 1000));
    const v = await fetch(`${API_BASE}/api/voice/${id}`, { cache: "no-store", signal: AbortSignal.timeout(15000) }).then((r) => r.json()).catch(() => null);
    if (v?.state === "done") return v.text ?? "";
    if (v?.state === "fail") break;
  }
  throw new Error("voice");
}

export async function upgradeVerify(orderId: number, code: string, targetTier: string): Promise<{
  ok: true;
  confirmation_url: string;
  amount: number;
  from_tier: string;
  to_tier: string;
}> {
  const res = await fetch(`${API_BASE}/api/upgrade/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order_id: orderId, code, target_tier: targetTier }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text}`);
  }
  return res.json();
}
