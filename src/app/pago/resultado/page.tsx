import { ClearCartOnSuccess } from "@/components/cart/clear-cart-on-success";
import { formatMoney } from "@/lib/money";
import { fetchWompiTransaction, syncOrderFromTransaction } from "@/lib/wompi/transactions";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Resultado del pago",
  description: "Estado de tu pago con Wompi en New Muscle.",
};

type ResultPageProps = {
  searchParams: Promise<{ id?: string | string[] }>;
};

const STATUS_COPY: Record<string, { title: string; body: string }> = {
  APPROVED: {
    title: "Pago aprobado",
    body: "Recibimos tu pago. Te contactaremos al correo del pedido para coordinar el envío.",
  },
  PENDING: {
    title: "Pago en proceso",
    body: "Wompi aún está confirmando la transacción. Si usaste PSE o Nequi, puede tardar unos minutos.",
  },
  DECLINED: {
    title: "Pago rechazado",
    body: "La transacción no se completó. Puedes volver al carrito e intentar con otro medio de pago.",
  },
  VOIDED: {
    title: "Pago anulado",
    body: "La transacción quedó anulada. No se cobró el pedido.",
  },
  ERROR: {
    title: "Error en el pago",
    body: "Hubo un problema al procesar el pago. Intenta de nuevo o escríbenos si el cobro aparece en tu extracto.",
  },
};

export default function PaymentResultPage({ searchParams }: ResultPageProps) {
  return (
    <section className="mx-auto w-full max-w-[720px] px-4 py-14 sm:px-8">
      <p className="text-xs font-bold tracking-[0.18em] text-neutral-500 uppercase">Pago</p>
      <h1 className="font-display mt-2 text-5xl font-extrabold uppercase">Resultado</h1>
      <div className="mt-8">
        <Suspense fallback={<p className="text-sm text-neutral-500">Consultando la transacción…</p>}>
          <PaymentResultDetails searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

async function PaymentResultDetails({ searchParams }: ResultPageProps) {
  const params = await searchParams;
  const rawId = params.id;
  const transactionId = Array.isArray(rawId) ? rawId[0] : rawId;

  if (!transactionId) {
    return (
      <div className="bg-white p-6">
        <p className="text-lg font-semibold">No encontramos el identificador de la transacción.</p>
        <Link href="/carrito" className="mt-6 inline-flex bg-neutral-950 px-5 py-3 text-xs font-bold tracking-[0.16em] text-white uppercase">
          Volver al carrito
        </Link>
      </div>
    );
  }

  try {
    const transaction = await fetchWompiTransaction(transactionId);
    const order = await syncOrderFromTransaction(transaction);
    const copy = STATUS_COPY[transaction.status] ?? {
      title: `Estado: ${transaction.status}`,
      body: "Consulta el detalle con el número de referencia si necesitas ayuda.",
    };

    return (
      <div className="bg-white p-6">
        <ClearCartOnSuccess active={transaction.status === "APPROVED"} />
        <p className="text-lg font-semibold">{copy.title}</p>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">{copy.body}</p>
        <dl className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between gap-4 border-b border-neutral-100 py-2">
            <dt className="text-neutral-500">Referencia</dt>
            <dd className="font-medium">{transaction.reference}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-neutral-100 py-2">
            <dt className="text-neutral-500">Transacción</dt>
            <dd className="font-medium break-all">{transaction.id}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-neutral-100 py-2">
            <dt className="text-neutral-500">Monto</dt>
            <dd className="font-medium">{formatMoney(transaction.amount_in_cents / 100)}</dd>
          </div>
          {transaction.payment_method_type ? (
            <div className="flex justify-between gap-4 border-b border-neutral-100 py-2">
              <dt className="text-neutral-500">Medio</dt>
              <dd className="font-medium">{transaction.payment_method_type}</dd>
            </div>
          ) : null}
          {order ? (
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-neutral-500">Pedido local</dt>
              <dd className="font-medium">{order.status}</dd>
            </div>
          ) : null}
        </dl>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/catalogo" className="inline-flex bg-neutral-950 px-5 py-3 text-xs font-bold tracking-[0.16em] text-white uppercase">
            Seguir comprando
          </Link>
          {transaction.status !== "APPROVED" ? (
            <Link href="/carrito" className="inline-flex border border-neutral-300 px-5 py-3 text-xs font-bold tracking-[0.16em] uppercase">
              Reintentar pago
            </Link>
          ) : null}
        </div>
      </div>
    );
  } catch (error) {
    return (
      <div className="bg-white p-6">
        <p className="text-lg font-semibold">No pudimos confirmar el pago ahora</p>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          {error instanceof Error ? error.message : "Error al consultar Wompi."} Guarda el ID de la transacción y escríbenos si el cobro aparece en tu banco.
        </p>
        <p className="mt-4 break-all text-xs text-neutral-500">ID: {transactionId}</p>
        <Link href="/carrito" className="mt-6 inline-flex bg-neutral-950 px-5 py-3 text-xs font-bold tracking-[0.16em] text-white uppercase">
          Volver al carrito
        </Link>
      </div>
    );
  }
}
