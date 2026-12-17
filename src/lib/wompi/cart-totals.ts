import { shippingPolicy } from "@/data/site";
import { getProduct } from "@/lib/catalog";
import type { CheckoutLineInput, StoredOrderLine } from "@/lib/wompi/types";

const MAX_QUANTITY = 8;

export type ResolvedCart = {
  lines: StoredOrderLine[];
  subtotal: number;
  shipping: number;
  total: number;
};

export function resolveCartLines(input: CheckoutLineInput[]): ResolvedCart | { error: string } {
  if (!Array.isArray(input) || input.length === 0) {
    return { error: "El carrito está vacío." };
  }

  const merged = new Map<string, number>();
  for (const line of input) {
    if (!line || typeof line.slug !== "string" || typeof line.quantity !== "number") {
      return { error: "Hay un ítem inválido en el carrito." };
    }
    const quantity = Math.floor(line.quantity);
    if (!Number.isFinite(quantity) || quantity < 1) {
      return { error: "Hay una cantidad inválida en el carrito." };
    }
    merged.set(line.slug, Math.min(MAX_QUANTITY, (merged.get(line.slug) ?? 0) + quantity));
  }

  const lines: StoredOrderLine[] = [];
  for (const [slug, quantity] of merged) {
    const product = getProduct(slug);
    if (!product) return { error: `Producto no encontrado: ${slug}` };
    if (!product.inStock) return { error: `${product.name} no tiene stock.` };
    const lineTotal = product.salePrice * quantity;
    lines.push({
      slug: product.slug,
      name: product.name,
      quantity,
      unitPrice: product.salePrice,
      lineTotal,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const shipping = subtotal >= shippingPolicy.freeFrom ? 0 : shippingPolicy.fee;
  return { lines, subtotal, shipping, total: subtotal + shipping };
}
