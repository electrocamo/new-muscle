import { shippingPolicy } from "@/data/site";
import { getProduct } from "@/lib/catalog";
import { domicilioShipping } from "@/lib/sales/cash";
import type { PricedSale, SaleLine, SaleOrigin } from "@/lib/sales/types";
import type { StoredOrder } from "@/lib/wompi/types";

const MAX_QUANTITY = 99;

export function quoteManualSale(
  input: { slug: string; quantity: number }[],
  origin: SaleOrigin,
  chargeShipping: boolean,
): PricedSale | { error: string } {
  if (!Array.isArray(input) || input.length === 0) return { error: "Agrega al menos un producto." };
  if (input.length > 80) return { error: "Hay demasiados productos en la venta." };

  const merged = new Map<string, number>();
  for (const line of input) {
    if (!line || typeof line.slug !== "string" || line.slug.length < 1 || line.slug.length > 160) {
      return { error: "Hay un producto inválido." };
    }
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_QUANTITY) {
      return { error: "Hay una cantidad inválida." };
    }
    const next = (merged.get(line.slug) ?? 0) + line.quantity;
    if (next > MAX_QUANTITY) return { error: "La cantidad máxima por producto es 99." };
    merged.set(line.slug, next);
  }

  const lines: SaleLine[] = [];
  for (const [slug, quantity] of merged) {
    const product = getProduct(slug);
    if (!product) return { error: "Hay un producto que ya no está en el catálogo." };
    const unitPrice = Math.round(product.salePrice);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) return { error: `Precio inválido para ${product.name}.` };
    lines.push({
      slug: product.slug,
      name: product.name,
      quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const shipping =
    origin === "domicilio"
      ? domicilioShipping(subtotal, shippingPolicy.fee, shippingPolicy.freeFrom, chargeShipping)
      : 0;

  return { lines, subtotal, shipping, total: subtotal + shipping };
}

export function quoteStoredOrder(order: StoredOrder): PricedSale | { error: string } {
  if (order.saleId) return { error: "Esta orden ya fue registrada en ventas." };
  if (order.status !== "PENDING" && order.status !== "APPROVED") {
    return { error: "Solo puedes cobrar órdenes pendientes o aprobadas." };
  }
  if (!Array.isArray(order.lines) || order.lines.length === 0) return { error: "La orden no tiene productos." };

  const lines: SaleLine[] = [];
  for (const line of order.lines) {
    if (!line || typeof line.slug !== "string" || typeof line.name !== "string") {
      return { error: "La orden tiene un producto inválido." };
    }
    if (!Number.isInteger(line.quantity) || line.quantity < 1) return { error: "La orden tiene una cantidad inválida." };
    const unitPrice = Math.round(line.unitPrice);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) return { error: "La orden tiene un precio inválido." };
    lines.push({
      slug: line.slug,
      name: line.name,
      quantity: line.quantity,
      unitPrice,
      lineTotal: unitPrice * line.quantity,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const shipping = Number.isFinite(order.shipping) ? Math.max(0, Math.round(order.shipping)) : 0;
  return { lines, subtotal, shipping, total: subtotal + shipping };
}
