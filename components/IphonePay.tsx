"use client";

import { IPHONE_BTN, IPHONE_LINE, useIphone } from "@/lib/iphone";

// Вторая кнопка под главной «Оплатить»: ведёт на ту же оплату через Safari. Видна только на iPhone и iPad.
export function IphonePay({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  if (!useIphone()) return null;
  return (
    <div>
      <p className="text-sm text-[var(--muted)] text-center mt-3 mb-2">{IPHONE_LINE}</p>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="w-full px-8 py-4 rounded-xl border border-[var(--accent)] text-[var(--accent)] font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {IPHONE_BTN}
      </button>
    </div>
  );
}
