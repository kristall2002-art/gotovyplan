import { BROWSER_BTN, BROWSER_LINE } from "@/lib/browser-pay";

// Вторая кнопка под главной «Оплатить»: та же оплата, но в обычном браузере телефона.
export function BrowserPay({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <div>
      <p className="text-sm text-[var(--muted)] text-center mt-3 mb-2">{BROWSER_LINE}</p>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="w-full px-8 py-4 rounded-xl border border-[var(--accent)] text-[var(--accent)] font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {BROWSER_BTN}
      </button>
    </div>
  );
}
