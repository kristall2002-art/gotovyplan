"use client";

import { useEffect } from "react";
import { seen } from "@/lib/seen";

export function SeenOpen() {
  useEffect(() => {
    // /paid — возврат после оплаты, это не новое посещение
    if (!window.location.pathname.includes("/paid")) seen("open");
  }, []);
  return null;
}
