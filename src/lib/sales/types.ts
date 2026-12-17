import type { OrderStatus } from "@/lib/wompi/types";

export const saleOrigins = ["mostrador", "domicilio", "qr", "plataforma"] as const;

export type SaleOrigin = (typeof saleOrigins)[number];

export type SaleLine = {
  slug: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type TenderBill = {
  denomination: number;
  count: number;
};

export type SalePayment =
  | {
      type: "efectivo";
      bills: TenderBill[];
      received: number;
      change: number;
      changeBills: TenderBill[];
      changeRemainder: number;
    }
  | { type: "exacto"; received: number; change: 0 }
  | { type: "ya_pagado"; received: number; change: 0 };

export type StoredSale = {
  id: string;
  createdAt: string;
  origin: SaleOrigin;
  lines: SaleLine[];
  subtotal: number;
  shipping: number;
  total: number;
  payment: SalePayment;
  note?: string;
  orderReference?: string;
  orderStatus?: OrderStatus;
  customerName?: string;
  customerPhone?: string;
};

export type PricedSale = {
  lines: SaleLine[];
  subtotal: number;
  shipping: number;
  total: number;
};

export type PosProduct = {
  slug: string;
  name: string;
  price: number;
  category: string;
  categoryLabel: string;
  image: string;
  inStock: boolean;
  servings: string;
};

export type PosOrder = {
  reference: string;
  status: OrderStatus;
  createdAt: string;
  subtotal: number;
  shipping: number;
  total: number;
  saleId?: string;
  paymentMethodType?: string;
  customer: {
    fullName: string;
    phone: string;
    city: string;
    addressLine1: string;
  };
  lines: SaleLine[];
};
