import { getWompiApiBase, getWompiPrivateKey } from "@/lib/wompi/config";
import { getOrder, updateOrderStatus } from "@/lib/wompi/orders";
import type { OrderStatus, StoredOrder, WompiTransaction } from "@/lib/wompi/types";

const FINAL_STATUSES = new Set<OrderStatus>(["APPROVED", "DECLINED", "VOIDED", "ERROR"]);

export async function fetchWompiTransaction(transactionId: string) {
  const privateKey = getWompiPrivateKey();
  if (!privateKey) {
    throw new Error("WOMPI_PRIVATE_KEY no está configurada.");
  }

  const response = await fetch(`${getWompiApiBase()}/transactions/${encodeURIComponent(transactionId)}`, {
    headers: {
      Authorization: `Bearer ${privateKey}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`No se pudo consultar la transacción (${response.status}).`);
  }

  const body = (await response.json()) as { data?: WompiTransaction };
  if (!body.data?.id) {
    throw new Error("Respuesta de Wompi sin transacción.");
  }
  return body.data;
}

export async function syncOrderFromTransaction(transaction: WompiTransaction) {
  let order: StoredOrder | null = await getOrder(transaction.reference);

  if (FINAL_STATUSES.has(transaction.status as OrderStatus)) {
    order = await updateOrderStatus({
      reference: transaction.reference,
      status: transaction.status as OrderStatus,
      transactionId: transaction.id,
      paymentMethodType: transaction.payment_method_type ?? undefined,
      customerEmail: transaction.customer_email ?? undefined,
    });
  }

  return order;
}
