import { CHANNEL_URL } from "@/lib/api";

// Стоит рядом с кнопкой отправки, пока ORDERS_OPEN = false.
export function OrdersClosed() {
  return (
    <div className="mb-3 px-4 py-3 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] text-sm">
      <p className="font-medium">Приём заявок откроется в ближайшее время.</p>
      <p className="mt-1 text-[var(--muted)]">
        Сейчас отправить заявку нельзя. Об открытии напишем в{" "}
        <a
          href={CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--accent)] underline"
        >
          нашем Telegram-канале
        </a>
        .
      </p>
    </div>
  );
}
