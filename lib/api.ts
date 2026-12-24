// Из России без VPN сам сервер не открывается, поэтому ходим через посредника на reg.ru
// (~/bp24-backend/regru-proxy). Новый путь API надо добавить и там.
export const API_BASE = "https://rinazolotareva.ru/bp24-api";

// false — приём заявок закрыт: форма на виду, отправка выключена, рядом OrdersClosed
export const ORDERS_OPEN: boolean = false;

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
  return `/gotovyplan/paid/?order=${orderId}&t=${encodeURIComponent(token)}`;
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

export interface OrderPayload {
  source?: "site" | "bot" | "admin";
  tariff: "quick" | "soc" | "full" | "pro" | "try" | "other";
  name?: string;
  telegram?: string;
  email?: string;
  promo_code?: string;
  discount_pct?: number;
  base_price?: number;
  final_price?: number;
  idea?: string;
  business_type?: string;
  region?: string;
  city?: string;
  address?: string;
  lat?: number;
  lon?: number;
  notes?: string;
  has_attachment?: boolean;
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

export async function createOrder(p: OrderPayload): Promise<{ ok: true; id: number; created_at: string; customer_token: string; final_price?: number | null; free?: boolean }> {
  const body: Record<string, unknown> = { source: "site", ...p };
  Object.keys(body).forEach((k) => {
    const v = body[k];
    if (v === "" || v === null || v === undefined) delete body[k];
  });
  const res = await fetch(`${API_BASE}/api/order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Сервер вернул ${res.status}: ${text}`);
  }
  return res.json();
}

export async function uploadAttachment(orderId: number, file: File): Promise<{ ok: true; attachment: string; size: number }> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(`${API_BASE}/api/order/${orderId}/attachment`, {
    method: "POST",
    body: fd,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Файл не загрузился (${res.status}): ${text}`);
  }
  return res.json();
}

export async function createPayment(orderId: number): Promise<{ ok: true; confirmation_url: string; payment_id: string; amount: number }> {
  const res = await fetch(`${API_BASE}/api/order/${orderId}/payment`, {
    method: "POST",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ошибка оплаты (${res.status}): ${text}`);
  }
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

export async function transcribeAudio(blob: Blob): Promise<{ text: string }> {
  const fd = new FormData();
  fd.append("audio", blob, "voice.webm");
  const res = await fetch(`${API_BASE}/api/transcribe`, { method: "POST", body: fd });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text}`);
  }
  return res.json();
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
