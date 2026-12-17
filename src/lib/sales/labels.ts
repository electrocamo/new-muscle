import type { SaleOrigin, SalePayment } from "@/lib/sales/types";

export const originMeta: Record<SaleOrigin, { label: string; hint: string }> = {
  mostrador: { label: "En mostrador", hint: "El cliente paga en el punto de venta." },
  domicilio: { label: "Domicilio", hint: "La venta se entrega y se cobra a domicilio." },
  qr: { label: "QR", hint: "El cobro o el pedido llegó por código QR." },
  plataforma: { label: "Plataforma", hint: "La orden se hizo en la tienda web." },
};

export const paymentLabel: Record<SalePayment["type"], string> = {
  efectivo: "Efectivo",
  exacto: "Pago exacto",
  ya_pagado: "Ya pagado",
};

export const orderStatusLabel = {
  PENDING: "Pendiente",
  APPROVED: "Aprobado",
  DECLINED: "Rechazado",
  VOIDED: "Anulado",
  ERROR: "Error",
} as const;
