"use client";

import { useCallback, useEffect, useState } from "react";
import { Tag, Check, Loader2 } from "lucide-react";
import { BOT_URL, CHANNEL_URL, ORDERS_OPEN, checkPromo, createOrder, createPayment, planPageUrl, uploadFile } from "@/lib/api";
import { ConsentBoxes } from "@/components/ConsentBoxes";
import { BrowserPay } from "@/components/BrowserPay";
import { useConsent } from "@/lib/consent";
import { browserPayUrl, useBackFromPay } from "@/lib/browser-pay";
import { OrdersClosed } from "@/components/OrdersClosed";
import { VOICE_BUSY_TEXT, voiceBusy } from "@/lib/recorder";
import { seen } from "@/lib/seen";

interface Props {
  buttonLabel: string;
  basePrice: number;
  tariff: "quick" | "soc" | "full" | "pro" | "other";
  idea?: string;
  file?: File | null;
  businessType?: string;
  region?: string;
  city?: string;
  contextValid?: boolean;
}

function isValidEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export function OrderForm({
  buttonLabel,
  basePrice,
  tariff,
  idea,
  file,
  businessType,
  region,
  city,
  contextValid = true,
}: Props) {
  const [name, setName] = useState("");
  const [telegram, setTelegram] = useState("");
  const [email, setEmail] = useState("");
  const [showPromo, setShowPromo] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoStatus, setPromoStatus] = useState<"idle" | "applied" | "invalid">("idle");
  const [discountPct, setDiscountPct] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Заявка сохранена, но счёт не создался: оплата временно не работает.
  const [unpaid, setUnpaid] = useState<{ id: number; token: string } | null>(null);
  const [offerAccepted, setOfferAccepted] = useState(false);
  const consentGiven = useConsent();

  useEffect(() => seen("form"), []);
  useBackFromPay(useCallback(() => setSubmitting(false), []));

  const finalPrice = Math.round(basePrice * (1 - discountPct / 100));

  // Промокоды проверяет сервер: списка кодов в браузере нет.
  async function applyPromo(): Promise<number> {
    const code = promoCode.trim().toUpperCase();
    if (!code) return 0;
    if (tariff === "other") {
      setPromoStatus("invalid");
      setDiscountPct(0);
      return 0;
    }
    try {
      const r = await checkPromo(code, tariff);
      if (r.valid) {
        setDiscountPct(r.discount_pct);
        setPromoStatus("applied");
        return r.discount_pct;
      }
    } catch {
      // нет связи — считаем код непроверенным, сервер всё равно пересчитает цену
    }
    setPromoStatus("invalid");
    setDiscountPct(0);
    return 0;
  }

  async function submit(viaBrowser: boolean) {
    setError(null);
    setUnpaid(null);
    if (voiceBusy.get()) {
      setError(VOICE_BUSY_TEXT);
      return;
    }
    if (!contextValid) {
      setError("Заполни тип бизнеса, регион и город — без этого не получится посчитать цифры.");
      return;
    }
    if (!idea || idea.trim().length < 10) {
      setError("Расскажи идею голосом или текстом, хотя бы 10 символов: без неё план не собрать.");
      return;
    }
    if (!name.trim()) {
      setError("Укажи имя — как к тебе обращаться.");
      return;
    }
    if (!email.trim() || !isValidEmail(email)) {
      setError("Email нужен для отправки чека и плана. Проверь формат.");
      return;
    }
    if (!offerAccepted || !consentGiven) {
      setError("Поставь обе галочки: без них принять заказ не можем.");
      return;
    }
    // Авто-применение если код введён но забыли нажать «Применить»
    const typedCode = promoCode.trim().toUpperCase();
    let effectiveDiscount = discountPct;
    if (promoStatus !== "applied" && typedCode) {
      effectiveDiscount = await applyPromo();
    }
    const code = effectiveDiscount > 0 ? typedCode : undefined;

    setSubmitting(true);
    seen("submit");
    try {
      const fileId = file ? await uploadFile(file) : undefined;
      const order = await createOrder({
        tariff,
        name: name.trim(),
        telegram: telegram.trim() || undefined,
        email: email.trim(),
        promo_code: code,
        idea: idea?.trim() || undefined,
        business_type: businessType || undefined,
        region: region?.trim() || undefined,
        city: city?.trim() || undefined,
        file: fileId,
      });
      if (order.free) {
        window.location.href = planPageUrl(order.id, order.customer_token);
        return;
      }
      const payment = await createPayment(order.id, order.customer_token).catch(() => null);
      if (!payment) {
        setUnpaid({ id: order.id, token: order.customer_token });
        setSubmitting(false);
        return;
      }
      seen("pay");
      window.location.href = viaBrowser ? browserPayUrl(payment.confirmation_url) : payment.confirmation_url;
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  }

  const blocked = !ORDERS_OPEN || submitting || !offerAccepted || !consentGiven || !name.trim() || !email.trim();

  return (
    <div
      id="order-form"
      className="rounded-2xl border border-[var(--card-border)] bg-[var(--card-bg)] p-6 scroll-mt-24"
    >
      <div className="space-y-3 mb-4">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ваше имя"
          className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--muted-bg)] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
        <input
          type="text"
          value={telegram}
          onChange={(e) => setTelegram(e.target.value)}
          placeholder="Telegram (@username) — необязательно"
          className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--muted-bg)] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email — обязательно для чека и плана"
          className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--muted-bg)] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
        />

        {!showPromo ? (
          <button
            type="button"
            onClick={() => setShowPromo(true)}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--accent)] hover:underline"
          >
            <Tag size={14} /> Есть промокод?
          </button>
        ) : (
          <div>
            <div className="flex gap-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => {
                  setPromoCode(e.target.value);
                  setPromoStatus("idle");
                }}
                onBlur={applyPromo}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyPromo();
                  }
                }}
                placeholder="ПРОМОКОД"
                className="flex-1 px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--muted-bg)] uppercase tracking-wider text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={applyPromo}
                className="px-5 rounded-xl border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] text-sm font-medium transition-colors"
              >
                Применить
              </button>
            </div>
            {promoStatus === "applied" && (
              <p className="mt-2 text-xs text-emerald-500 inline-flex items-center gap-1">
                <Check size={14} /> Скидка {discountPct}% применена
              </p>
            )}
            {promoStatus === "invalid" && (
              <p className="mt-2 text-xs text-rose-500">
                Промокод не найден или истёк
              </p>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-3 px-3 py-2 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-sm">
          {error}
        </div>
      )}

      {unpaid && (
        <div className="mb-3 px-3 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-sm">
          <p className="font-medium">Оплата временно не работает, скоро вернётся.</p>
          <p className="mt-1">
            Заявка №{unpaid.id} сохранена, деньги не списаны. Открой{" "}
            <a
              href={`${BOT_URL}?start=${unpaid.token}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent)] underline"
            >
              нашего бота в Telegram
            </a>{" "}
            и нажми «Старт»: напишем туда, как только можно будет оплатить.
          </p>
        </div>
      )}

      <ConsentBoxes offer={offerAccepted} onOffer={setOfferAccepted} />

      {!ORDERS_OPEN && <OrdersClosed />}

      <button
        type="button"
        onClick={() => submit(false)}
        disabled={blocked}
        className="w-full px-8 py-4 rounded-xl bg-[var(--accent)] text-white font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {submitting ? (
          <>
            <Loader2 size={18} className="animate-spin" /> Готовим оплату…
          </>
        ) : (
          <>
            {buttonLabel} {finalPrice.toLocaleString("ru-RU")} ₽
            {discountPct > 0 && (
              <span className="ml-2 text-sm opacity-80 line-through">
                {basePrice.toLocaleString("ru-RU")} ₽
              </span>
            )}
          </>
        )}
      </button>

      <BrowserPay onClick={() => submit(true)} disabled={blocked} />

      <p className="text-xs text-[var(--muted)] text-center mt-3">
        Оплата через ЮKassa: карта, СБП, SberPay, YandexPay. Чек на email.
      </p>

      <p className="text-xs text-[var(--muted)] text-center mt-3">
        Подпишись на{" "}
        <a
          href={CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--accent)] hover:underline"
        >
          Telegram-канал
        </a>{" "}
        — там разыгрываем промокоды со скидками до 100%.
      </p>
    </div>
  );
}
