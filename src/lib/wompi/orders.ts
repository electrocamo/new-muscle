import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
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
