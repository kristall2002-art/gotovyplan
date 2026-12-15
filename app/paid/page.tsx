import type { Metadata } from "next";
import Link from "next/link";
import { PlanStatus } from "@/components/PlanStatus";

export const metadata: Metadata = {
  title: "Твой заказ",
  description: "Состояние заказа и готовый бизнес-план.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PaidPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 text-center">
      <PlanStatus />
      <Link
        href="/"
        className="mt-10 inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
      >
        ← На главную
      </Link>
    </div>
  );
}
