"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, Loader2, Send, XCircle } from "lucide-react";
import { getPlanStatus, planFileUrl, type PlanStatusInfo } from "@/lib/api";

const BOT_URL = "https://t.me/businessplan24_bot";
const POLL_MS = 7000;

interface Props {
  // Без token берём его из адреса страницы: ?order=…&t=…&upgraded=…
  token?: string;
}

// Состояние заказа после оплаты: ждём оплату, собираем план, отдаём файл.
export function PlanStatus({ token: tokenProp }: Props) {
  const [token, setToken] = useState<string | null>(tokenProp ?? null);
  const [info, setInfo] = useState<PlanStatusInfo | null>(null);
  const [problem, setProblem] = useState<"no-token" | "not-found" | "offline" | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const current = tokenProp ?? params.get("t");
    const upgraded = params.get("upgraded");
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    async function tick() {
      if (!current) {
        setProblem("no-token");
        return;
      }
      setToken(current);
      try {
        const next = await getPlanStatus(current);
        if (stopped) return;
        if (next === null) {
          setProblem("not-found");
          return;
        }
        // После доплаты старый файл ещё лежит: ждём, пока откроется новый тариф.
        const waitingUpgrade = Boolean(upgraded) && next.tier !== upgraded;
        setProblem(null);
        setInfo(waitingUpgrade ? { ...next, state: "awaiting_payment" } : next);
        if (!waitingUpgrade && (next.state === "ready" || next.state === "cancelled")) return;
      } catch {
        if (stopped) return;
        setProblem("offline");
      }
      timer = setTimeout(tick, POLL_MS);
    }

    timer = setTimeout(tick, 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [tokenProp]);

  const botLink = token && problem !== "not-found" ? `${BOT_URL}?start=${token}` : BOT_URL;
  const botButton = (
    <a
      href={botLink}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
    >
      <Send size={18} /> Получить план в Telegram
    </a>
  );

  if (problem === "no-token" || problem === "not-found") {
    return (
      <Block icon="fail" title="Не нашли заказ по этой ссылке">
        <p>
          Открой страницу по той ссылке, на которую тебя вернула оплата. Если её
          нет — напиши на{" "}
          <a href="mailto:bp24info@mail.ru" className="text-[var(--accent)] underline">
            bp24info@mail.ru
          </a>{" "}
          имя и email из заказа.
        </p>
      </Block>
    );
  }

  if (!info) {
    return (
      <Block icon="wait" title="Проверяем заказ…">
        {problem === "offline" && <p>Нет связи с сервером, пробуем ещё раз.</p>}
      </Block>
    );
  }

  if (info.state === "ready" && token) {
    return (
      <Block icon="ok" title="Твой бизнес-план готов!">
        <p>
          Заказ №{info.order_id}.
          {info.email_sent && " Копию отправили на email."}
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href={planFileUrl(token)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] text-white font-semibold hover:opacity-90 transition-opacity"
          >
            <Download size={18} /> Скачать план ({info.file_type})
          </a>
          {botButton}
        </div>
      </Block>
    );
  }

  if (info.state === "cancelled") {
    return (
      <Block icon="fail" title="Оплата не прошла">
        <p>Счёт по заказу №{info.order_id} отменён или истёк. Оформи заказ ещё раз.</p>
      </Block>
    );
  }

  if (info.state === "awaiting_payment") {
    return (
      <Block icon="wait" title="Ждём подтверждения оплаты">
        <p>
          Заказ №{info.order_id}. Обычно это занимает меньше минуты. Страница
          обновится сама.
        </p>
      </Block>
    );
  }

  return (
    <Block icon="wait" title="Спасибо за заказ! Готовим план">
      <p>
        Заказ №{info.order_id}. Обычно сборка занимает несколько минут. Кнопка
        «Скачать» появится прямо здесь: оставь страницу открытой или сохрани ссылку
        на неё.
      </p>
      <p className="mt-2">Не хочешь ждать — нажми кнопку, и бот сам пришлёт готовый план.</p>
      <div className="mt-6">{botButton}</div>
    </Block>
  );
}

function Block({
  icon,
  title,
  children,
}: {
  icon: "ok" | "wait" | "fail";
  title: string;
  children?: React.ReactNode;
}) {
  const color =
    icon === "ok"
      ? "bg-emerald-500/15 text-emerald-500"
      : icon === "fail"
        ? "bg-rose-500/15 text-rose-500"
        : "bg-[var(--accent-soft)] text-[var(--accent)]";
  return (
    <div aria-live="polite">
      <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full mb-6 ${color}`}>
        {icon === "ok" && <CheckCircle2 size={48} />}
        {icon === "fail" && <XCircle size={48} />}
        {icon === "wait" && <Loader2 size={44} className="animate-spin" />}
      </div>
      <h1 className="text-3xl md:text-4xl font-bold mb-4">{title}</h1>
      <div className="text-[var(--muted)] max-w-xl mx-auto">{children}</div>
    </div>
  );
}
