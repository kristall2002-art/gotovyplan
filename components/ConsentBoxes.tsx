"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { setConsent, useConsent } from "@/lib/consent";

function Box({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex items-start gap-2 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)] cursor-pointer"
      />
      <span className="text-[13px] leading-snug text-[var(--muted)]">{children}</span>
    </label>
  );
}

function Doc({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} target="_blank" rel="noopener" className="text-[var(--accent)] hover:underline">
      {children}
    </Link>
  );
}

// Текст меняется только вместе с CONSENT_VERSION в lib/api.ts.
export function DataConsent() {
  const given = useConsent();
  return (
    <div>
      <Box checked={given} onChange={setConsent}>
        Даю ИП Золотареву Ю. Н. <Doc href="/consent">согласие на обработку персональных данных</Doc> для
        подготовки бизнес-плана, в том числе на передачу описания идеи и текста файлов в Нидерланды и США.
      </Box>
      <p className="mt-1 pl-6 text-xs text-[var(--muted)]">
        Без согласия подготовить план не получится: его составляет зарубежный сервис.
      </p>
    </div>
  );
}

export function ConsentBoxes({ offer, onOffer }: { offer: boolean; onOffer: (v: boolean) => void }) {
  return (
    <div className="space-y-3 mb-4">
      <Box checked={offer} onChange={onOffer}>
        Принимаю условия <Doc href="/offer">Публичной оферты</Doc>. С{" "}
        <Doc href="/privacy">Политикой конфиденциальности</Doc> ознакомлен(а).
      </Box>
      <DataConsent />
    </div>
  );
}
