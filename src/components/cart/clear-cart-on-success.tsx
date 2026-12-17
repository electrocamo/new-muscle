"use client";

import { useCart } from "@/lib/cart-context";
import { useEffect } from "react";

export function ClearCartOnSuccess({ active }: { active: boolean }) {
  const { clear } = useCart();

  useEffect(() => {
    if (active) clear();
  }, [active, clear]);

  return null;
}
