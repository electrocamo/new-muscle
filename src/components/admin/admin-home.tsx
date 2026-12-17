"use client";

import { useAdmin } from "@/components/admin/admin-gate";
import { adminGet } from "@/components/admin/http";
import { OriginBadge } from "@/components/admin/origin-badge";
import { bogotaDay, formatPesos } from "@/lib/sales/cash";
import { originMeta } from "@/lib/sales/labels";
import { saleOrigins, type StoredSale } from "@/lib/sales/types";
import Link from "next/link";
import { useEffect, useState } from "react";

export function AdminHome() {
  const { signOut } = useAdmin();
  const [sales, setSales] = useState<StoredSale[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminGet<{ sales: StoredSale[] }>("/api/admin/sales").then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        if (result.status === 401) void signOut();
        setSales([]);
        return;
      }
      setSales(result.data.sales);
    });
    return () => {
      cancelled = true;
    };
  }, [signOut]);

  const today = bogotaDay(new Date().toISOString());
  const todaySales = (sales ?? []).filter((sale) => bogotaDay(sale.createdAt) === today);
  const collected = todaySales.reduce((sum, sale) => sum + sale.total, 0);
  const change = todaySales.reduce((sum, sale) => sum + sale.payment.change, 0);
  const byOrigin = saleOrigins.map((origin) => ({
    origin,
    count: todaySales.filter((sale) => sale.origin === origin).length,
    total: todaySales.filter((sale) => sale.origin === origin).reduce((sum, sale) => sum + sale.total, 0),
  }));

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">Administración</p>
      <h1 className="mt-2 font-display text-5xl leading-none font-bold uppercase sm:text-6xl">Caja del día</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-neutral-600">
        Cobra productos del catálogo o una orden de la plataforma. Cada venta queda registrada con su origen.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Stat label="Ventas de hoy" value={sales ? String(todaySales.length) : "—"} />
        <Stat label="Recaudado" value={sales ? formatPesos(collected) : "—"} />
        <Stat label="Devuelta entregada" value={sales ? formatPesos(change) : "—"} />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Link href="/admin/caja" className="rounded-[28px] bg-[#121316] p-6 text-white shadow-[0_20px_50px_rgba(16,17,20,0.16)]">
          <p className="text-xs font-semibold tracking-[0.16em] text-white/45 uppercase">Operación</p>
          <h2 className="mt-3 font-display text-4xl leading-none font-bold uppercase">Abrir caja</h2>
          <p className="mt-3 max-w-sm text-sm leading-6 text-white/65">Arma la cuenta, mira el total y calcula la devuelta según los billetes.</p>
        </Link>
        <Link href="/admin/ventas" className="rounded-[28px] bg-white p-6 shadow-sm ring-1 ring-black/5">
          <p className="text-xs font-semibold tracking-[0.16em] text-neutral-400 uppercase">Historial</p>
          <h2 className="mt-3 font-display text-4xl leading-none font-bold uppercase">Ventas</h2>
          <p className="mt-3 max-w-sm text-sm leading-6 text-neutral-600">Revisa cómo se hizo cada cobro: mostrador, domicilio, QR o plataforma.</p>
        </Link>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {byOrigin.map((item) => (
          <article key={item.origin} className="rounded-3xl bg-white p-4 ring-1 ring-black/5">
            <OriginBadge origin={item.origin} />
            <p className="mt-4 font-display text-3xl leading-none font-bold tabular-nums">{sales ? item.count : "—"}</p>
            <p className="mt-2 text-sm text-neutral-500">{sales ? formatPesos(item.total) : originMeta[item.origin].hint}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl bg-white px-4 py-4 ring-1 ring-black/5">
      <p className="text-xs font-semibold tracking-[0.14em] text-neutral-400 uppercase">{label}</p>
      <p className="mt-2 font-display text-3xl leading-none font-bold tabular-nums">{value}</p>
    </article>
  );
}
