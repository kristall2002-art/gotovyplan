export function OrdersClosed() {
  return (
    <div id="order-form" className="rounded-2xl border-2 border-[var(--accent)] bg-[var(--accent-soft)] p-8 mb-8 text-center">
      <h2 className="text-xl font-semibold mb-2">Форма откроется в ближайшее время</h2>
      <p className="text-sm text-[var(--muted)]">
        Сейчас мы её обновляем и заявки не принимаем. Загляни чуть позже.
      </p>
    </div>
  );
}
