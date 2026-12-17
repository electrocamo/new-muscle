import { adminDenied, adminJson } from "@/lib/admin/guard";
import type { PosOrder, SaleLine } from "@/lib/sales/types";
import { listOrders } from "@/lib/wompi/orders";
import type { StoredOrder } from "@/lib/wompi/types";

function toPosOrder(order: StoredOrder): PosOrder | null {
  if (!Array.isArray(order.lines) || order.lines.length === 0) return null;
  const lines: SaleLine[] = [];
  for (const line of order.lines) {
    if (!line?.slug || !line.name || !Number.isFinite(line.unitPrice) || !Number.isFinite(line.quantity)) return null;
    const quantity = Math.round(line.quantity);
    const unitPrice = Math.round(line.unitPrice);
    lines.push({
      slug: line.slug,
      name: line.name,
      quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const shipping = Number.isFinite(order.shipping) ? Math.max(0, Math.round(order.shipping)) : 0;

  return {
    reference: order.reference,
    status: order.status,
    createdAt: order.createdAt,
    subtotal,
    shipping,
    total: subtotal + shipping,
    ...(order.saleId ? { saleId: order.saleId } : {}),
    ...(order.paymentMethodType ? { paymentMethodType: order.paymentMethodType } : {}),
    customer: {
      fullName: order.customer?.fullName ?? "",
      phone: order.customer?.phone ?? "",
      city: order.customer?.city ?? "",
      addressLine1: order.customer?.addressLine1 ?? "",
    },
    lines,
  };
}

export async function GET() {
  const denied = await adminDenied();
  if (denied) return denied;

  const orders = await listOrders();
  const payload = orders.flatMap((order) => {
    const pos = toPosOrder(order);
    return pos ? [pos] : [];
  });
  return adminJson({ orders: payload.slice(0, 300) });
}
