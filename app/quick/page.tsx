"use client";

import Link from "next/link";
import { useState } from "react";
import { IdeaInput } from "@/components/IdeaInput";
import { NextStep } from "@/components/NextStep";
import { OrderForm } from "@/components/OrderForm";
import { PlanPreview } from "@/components/PlanPreview";
import { BusinessContext } from "@/components/BusinessContext";

export default function QuickPage() {
  const [idea, setIdea] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [businessType, setBusinessType] = useState("");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");

  const contextValid = Boolean(businessType && region.trim() && city.trim());

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <span className="text-sm text-[var(--accent)] font-medium">Тариф 1</span>
      <h1 className="text-4xl md:text-5xl font-bold mt-2 mb-4">
        Быстрый расчёт
      </h1>
      <p className="text-lg text-[var(--muted)] mb-8">
        Для тех, кто думает: «открыть бы кофейню / шаурму / маникюр» — и хочет
        понять, стоит ли вообще влезать. За 990 ₽ получишь реальный анализ
        своей идеи, чтобы решить — двигаться дальше или нет.
      </p>

      <BusinessContext
        businessType={businessType}
        region={region}
        city={city}
        onBusinessTypeChange={setBusinessType}
        onRegionChange={setRegion}
        onCityChange={setCity}
      />

      <IdeaInput value={idea} onChange={setIdea} onFileChange={setFile} />

      <NextStep
        currentLabel="Получить быстрый анализ"
        currentPrice="990 ₽"
        others={[
          {
            href: "/soc",
            title: "Соцконтракт",
            price: "3 000 ₽",
            hint: "Шаблон для соцзащиты на грант",
          },
          {
            href: "/full",
            title: "Полный бизнес-план",
            price: "от 14 990 ₽",
            hint: "30–40 страниц + Excel-финмодель",
          },
          {
            href: "/pro",
            title: "Конструктор Pro",
            price: "от 9 990 ₽/мес",
            hint: "Для консультантов, подписка",
          },
        ]}
      />

      <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--card-bg)] p-8 mb-8">
        <h2 className="text-xl font-semibold mb-4">
          Что внутри: PDF, 5–7 страниц
        </h2>
        <ul className="space-y-3 text-sm">
          <li>✅ Можно ли это вообще делать: лицензии, ОКВЭД, ограничения</li>
          <li>✅ Какой налоговый режим выгоднее: УСН, ПСН или НПД</li>
          <li>✅ Конкуренты в твоём районе: радиус и плотность</li>
          <li>✅ Диапазон стартовых вложений и срок окупаемости</li>
          <li>✅ Топ-3 риска с оценкой вероятности</li>
          <li>✅ Готов ли регион поддержать субсидией</li>
        </ul>
      </div>

      <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--card-bg)] p-8 mb-8">
        <h2 className="text-xl font-semibold mb-4">Чего нет в этом тарифе</h2>
        <ul className="space-y-3 text-sm text-[var(--muted)]">
          <li>— точных цифр выручки и прибыли (только диапазоны)</li>
          <li>— Excel-финмодели по месяцам</li>
          <li>— подробного маркетинг-плана</li>
          <li>— документов для банка или инвестора</li>
        </ul>
        <p className="text-sm mt-5">
          Нужно подробнее? Тогда смотри{" "}
          <Link href="/full" className="text-[var(--accent)] underline">
            Полный бизнес-план
          </Link>
          .
        </p>
      </div>

      <OrderForm
        tariff="quick"
        basePrice={990}
        buttonLabel="Заказать за"
        idea={idea}
        file={file}
        businessType={businessType}
        region={region}
        city={city}
        contextValid={contextValid}
      />

      <PlanPreview tier="quick" />
    </div>
  );
}
