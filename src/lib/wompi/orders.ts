import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import type { OrderStatus, StoredOrder } from "@/lib/wompi/types";

const ORDERS_DIR = path.join(process.cwd(), ".data", "orders");

function orderPath(reference: string) {
  return path.join(ORDERS_DIR, `${reference}.json`);
}

export function createOrderReference() {
  const stamp = Date.now().toString(36).toUpperCase();
  const entropy = randomBytes(4).toString("hex").toUpperCase();
  return `NM-${stamp}-${entropy}`;
}

async function ensureOrdersDir() {
  await mkdir(ORDERS_DIR, { recursive: true });
}

export async function saveOrder(order: StoredOrder) {
  await ensureOrdersDir();
  const target = orderPath(order.reference);
  const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
  const payload = `${JSON.stringify(order, null, 2)}\n`;
  await writeFile(temp, payload, "utf8");
  await rename(temp, target);
}

export async function getOrder(reference: string) {
  try {
    const raw = await readFile(orderPath(reference), "utf8");
    return JSON.parse(raw) as StoredOrder;
  } catch {
    return null;
  }
}

export async function updateOrderStatus(input: {
  reference: string;
  status: OrderStatus;
  transactionId?: string;
  paymentMethodType?: string;
  customerEmail?: string;
}) {
  const order = await getOrder(input.reference);
  if (!order) return null;

  const next: StoredOrder = {
    ...order,
    status: input.status,
    updatedAt: new Date().toISOString(),
    ...(input.transactionId ? { transactionId: input.transactionId } : {}),
    ...(input.paymentMethodType ? { paymentMethodType: input.paymentMethodType } : {}),
    ...(input.customerEmail ? { customerEmail: input.customerEmail } : {}),
  };
  await saveOrder(next);
  return next;
}

export async function listOrders() {
  await ensureOrdersDir();
  const files = await readdir(ORDERS_DIR);
  const orders: StoredOrder[] = [];

  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    try {
      const raw = await readFile(path.join(ORDERS_DIR, file), "utf8");
      const order = JSON.parse(raw) as StoredOrder;
      if (!order?.reference || !Array.isArray(order.lines)) continue;
      orders.push(order);
    } catch {
      continue;
    }
  }

  orders.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return orders;
}

export async function attachSaleToOrder(reference: string, saleId: string) {
  const order = await getOrder(reference);
  if (!order) return null;
  if (order.saleId && order.saleId !== saleId) return { conflict: true as const, order };

  const next: StoredOrder = {
    ...order,
    saleId,
    collectedAt: order.collectedAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await saveOrder(next);
  return { conflict: false as const, order: next };
}
