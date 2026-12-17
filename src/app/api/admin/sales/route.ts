import { adminDenied, adminJson } from "@/lib/admin/guard";
import { formatPesos, normalizeBills, suggestChange, sumTender } from "@/lib/sales/cash";
import { quoteManualSale, quoteStoredOrder } from "@/lib/sales/quote";
import { createSaleId, deleteSale, listSales, saveSale } from "@/lib/sales/store";
import { saleOrigins, type PricedSale, type SaleOrigin, type SalePayment, type StoredSale } from "@/lib/sales/types";
import { attachSaleToOrder, getOrder } from "@/lib/wompi/orders";

const ORDER_REF = /^NM-[A-Z0-9]+-[A-Z0-9]+$/;

type SaleBody = {
  origin?: unknown;
  orderReference?: unknown;
  lines?: unknown;
  chargeShipping?: unknown;
  note?: unknown;
  payment?: { type?: unknown; bills?: unknown };
};

function isOrigin(value: unknown): value is SaleOrigin {
  return typeof value === "string" && saleOrigins.some((origin) => origin === value);
}

function parseLines(input: unknown): { ok: true; lines: { slug: string; quantity: number }[] } | { ok: false; error: string } {
  if (!Array.isArray(input)) return { ok: false, error: "Agrega al menos un producto." };
  const lines: { slug: string; quantity: number }[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") return { ok: false, error: "Hay un producto inválido." };
    const slug = (item as { slug?: unknown }).slug;
    const quantity = (item as { quantity?: unknown }).quantity;
    if (typeof slug !== "string" || typeof quantity !== "number") return { ok: false, error: "Hay un producto inválido." };
    lines.push({ slug, quantity });
  }
  return { ok: true, lines };
}

export async function GET() {
  const denied = await adminDenied();
  if (denied) return denied;
  return adminJson({ sales: await listSales() });
}

export async function POST(request: Request) {
  const denied = await adminDenied();
  if (denied) return denied;

  let body: SaleBody;
  try {
    body = (await request.json()) as SaleBody;
  } catch {
    return adminJson({ error: "JSON inválido." }, 400);
  }

  if (!isOrigin(body.origin)) return adminJson({ error: "Elige el origen de la venta." }, 400);

  const note = typeof body.note === "string" ? body.note.trim().replace(/\s+/g, " ").slice(0, 160) : "";
  const reference = typeof body.orderReference === "string" ? body.orderReference.trim() : "";
  const order = reference ? await getOrder(reference) : null;

  if (reference) {
    if (!ORDER_REF.test(reference)) return adminJson({ error: "La referencia de la orden no es válida." }, 400);
    if (!order) return adminJson({ error: "No encontramos esa orden." }, 404);
  }

  let priced: PricedSale | { error: string };
  if (order) {
    priced = quoteStoredOrder(order);
  } else {
    const parsed = parseLines(body.lines);
    priced = parsed.ok ? quoteManualSale(parsed.lines, body.origin, body.chargeShipping !== false) : { error: parsed.error };
  }

  if ("error" in priced) return adminJson({ error: priced.error }, 400);
  if (priced.total <= 0) return adminJson({ error: "El total de la venta debe ser mayor a cero." }, 400);

  const paymentType = body.payment?.type;
  let payment: SalePayment;
  if (paymentType === "efectivo") {
    const bills = normalizeBills(body.payment?.bills ?? []);
    if ("error" in bills) return adminJson({ error: bills.error }, 400);
    const received = sumTender(bills);
    if (received > 20_000_000) return adminJson({ error: "El monto recibido es demasiado alto." }, 400);
    if (received < priced.total) {
      return adminJson({ error: `El pago no alcanza. Faltan ${formatPesos(priced.total - received)}.` }, 400);
    }
    const change = received - priced.total;
    const suggested = suggestChange(change);
    payment = {
      type: "efectivo",
      bills,
      received,
      change,
      changeBills: suggested.bills,
      changeRemainder: suggested.remainder,
    };
  } else if (paymentType === "exacto" || paymentType === "ya_pagado") {
    payment = { type: paymentType, received: priced.total, change: 0 };
  } else {
    return adminJson({ error: "Elige cómo se pagó la venta." }, 400);
  }

  const sale: StoredSale = {
    id: createSaleId(),
    createdAt: new Date().toISOString(),
    origin: body.origin,
    lines: priced.lines,
    subtotal: priced.subtotal,
    shipping: priced.shipping,
    total: priced.total,
    payment,
    ...(note ? { note } : {}),
    ...(order
      ? {
          orderReference: order.reference,
          orderStatus: order.status,
          customerName: order.customer?.fullName,
          customerPhone: order.customer?.phone,
        }
      : {}),
  };

  await saveSale(sale);

  if (order) {
    const marked = await attachSaleToOrder(order.reference, sale.id);
    if (!marked || marked.conflict) {
      await deleteSale(sale.id);
      return adminJson(
        { error: marked?.conflict ? "Esta orden ya fue registrada en ventas." : "No encontramos la orden." },
        marked?.conflict ? 409 : 404,
      );
    }
  }

  return adminJson({ sale }, 201);
}
