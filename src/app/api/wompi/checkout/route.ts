import { NextResponse } from "next/server";
import {
  getAppUrl,
  getWompiIntegritySecret,
  getWompiPublicKey,
  isWompiConfigured,
  pesosToCents,
} from "@/lib/wompi/config";
import { resolveCartLines } from "@/lib/wompi/cart-totals";
import { createOrderReference, saveOrder } from "@/lib/wompi/orders";
import { buildIntegritySignature } from "@/lib/wompi/signature";
import type {
  CheckoutCustomerInput,
  CheckoutLineInput,
  CheckoutSessionResponse,
} from "@/lib/wompi/types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^3\d{9}$/;

type CheckoutBody = {
  lines?: CheckoutLineInput[];
  customer?: Partial<CheckoutCustomerInput>;
};

function cleanText(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ").slice(0, max);
}

function parseCustomer(raw: Partial<CheckoutCustomerInput> | undefined) {
  const fullName = cleanText(raw?.fullName, 80);
  const email = cleanText(raw?.email, 120).toLowerCase();
  const phone = cleanText(raw?.phone, 15).replace(/\D/g, "");
  const addressLine1 = cleanText(raw?.addressLine1, 120);
  const addressLine2 = cleanText(raw?.addressLine2, 120);
  const city = cleanText(raw?.city, 80);
  const region = cleanText(raw?.region, 80);
  const errors: string[] = [];

  if (fullName.length < 2) errors.push("Escribe tu nombre completo.");
  if (!EMAIL.test(email)) errors.push("Escribe un correo válido.");
  if (!PHONE.test(phone)) errors.push("Escribe un celular colombiano de 10 dígitos (3xxxxxxxxx).");
  if (addressLine1.length < 5) errors.push("Escribe la dirección de envío.");
  if (city.length < 2) errors.push("Escribe la ciudad.");
  if (region.length < 2) errors.push("Escribe el departamento.");

  if (errors.length > 0) return { errors };

  const customer: CheckoutCustomerInput = {
    fullName,
    email,
    phone,
    addressLine1,
    city,
    region,
    ...(addressLine2 ? { addressLine2 } : {}),
  };
  return { customer };
}

export async function POST(request: Request) {
  if (!isWompiConfigured()) {
    return NextResponse.json(
      { error: "Wompi no está configurado. Agrega las llaves en el entorno." },
      { status: 503 },
    );
  }

  let body: CheckoutBody;
  try {
    body = (await request.json()) as CheckoutBody;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const cart = resolveCartLines(body.lines ?? []);
  if ("error" in cart) {
    return NextResponse.json({ error: cart.error }, { status: 400 });
  }

  const parsed = parseCustomer(body.customer);
  if ("errors" in parsed && parsed.errors) {
    return NextResponse.json({ error: parsed.errors.join(" ") }, { status: 400 });
  }
  if (!("customer" in parsed) || !parsed.customer) {
    return NextResponse.json({ error: "Datos de cliente incompletos." }, { status: 400 });
  }

  const reference = createOrderReference();
  const amountInCents = pesosToCents(cart.total);
  const integritySecret = getWompiIntegritySecret();
  const signatureIntegrity = buildIntegritySignature({
    reference,
    amountInCents,
    integritySecret,
  });
  const now = new Date().toISOString();

  await saveOrder({
    reference,
    status: "PENDING",
    currency: "COP",
    amountInCents,
    subtotal: cart.subtotal,
    shipping: cart.shipping,
    total: cart.total,
    lines: cart.lines,
    customer: parsed.customer,
    createdAt: now,
    updatedAt: now,
  });

  const response: CheckoutSessionResponse = {
    publicKey: getWompiPublicKey(),
    currency: "COP",
    amountInCents,
    reference,
    signatureIntegrity,
    redirectUrl: `${getAppUrl()}/pago/resultado`,
    customerData: {
      email: parsed.customer.email,
      fullName: parsed.customer.fullName,
      phoneNumber: parsed.customer.phone,
      phoneNumberPrefix: "+57",
    },
    shippingAddress: {
      addressLine1: parsed.customer.addressLine1,
      ...(parsed.customer.addressLine2 ? { addressLine2: parsed.customer.addressLine2 } : {}),
      country: "CO",
      city: parsed.customer.city,
      phoneNumber: parsed.customer.phone,
      region: parsed.customer.region,
      name: parsed.customer.fullName,
    },
  };

  return NextResponse.json(response);
}
