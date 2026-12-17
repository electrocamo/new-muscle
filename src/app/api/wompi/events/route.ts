import { NextResponse } from "next/server";
import { getWompiEventsSecret } from "@/lib/wompi/config";
import { updateOrderStatus } from "@/lib/wompi/orders";
import { buildEventChecksum } from "@/lib/wompi/signature";
import type { OrderStatus } from "@/lib/wompi/types";

type WompiEventPayload = {
  event?: string;
  data?: {
    transaction?: {
      id?: string;
      status?: string;
      amount_in_cents?: number;
      reference?: string;
      customer_email?: string | null;
      payment_method_type?: string | null;
    };
  };
  signature?: {
    properties?: string[];
    checksum?: string;
  };
  timestamp?: number;
};

const FINAL_STATUSES = new Set<OrderStatus>(["APPROVED", "DECLINED", "VOIDED", "ERROR"]);

export async function POST(request: Request) {
  const eventsSecret = getWompiEventsSecret();
  if (!eventsSecret) {
    return NextResponse.json({ error: "Eventos Wompi no configurados." }, { status: 503 });
  }

  let payload: WompiEventPayload;
  try {
    payload = (await request.json()) as WompiEventPayload;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (payload.event !== "transaction.updated") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const properties = payload.signature?.properties;
  const checksum = payload.signature?.checksum;
  const timestamp = payload.timestamp;
  const headerChecksum = request.headers.get("x-event-checksum");

  if (!properties?.length || !checksum || typeof timestamp !== "number" || !payload.data) {
    return NextResponse.json({ error: "Evento incompleto." }, { status: 400 });
  }

  const expected = buildEventChecksum({
    data: payload.data as Record<string, unknown>,
    properties,
    timestamp,
    eventsSecret,
  }).toUpperCase();

  const provided = (headerChecksum || checksum).toUpperCase();
  if (expected !== provided) {
    return NextResponse.json({ error: "Firma inválida." }, { status: 401 });
  }

  const transaction = payload.data.transaction;
  const reference = transaction?.reference;
  const status = transaction?.status;

  if (!reference || !status || !FINAL_STATUSES.has(status as OrderStatus)) {
    return NextResponse.json({ ok: true });
  }

  await updateOrderStatus({
    reference,
    status: status as OrderStatus,
    transactionId: transaction.id,
    paymentMethodType: transaction.payment_method_type ?? undefined,
    customerEmail: transaction.customer_email ?? undefined,
  });

  return NextResponse.json({ ok: true });
}
