"use client";

import { useAdmin } from "@/components/admin/admin-gate";
import { adminGet } from "@/components/admin/http";
import { OriginBadge, originAccent } from "@/components/admin/origin-badge";
import { bogotaDay, describeBills, foldText, formatBogotaTime, formatDayKey, formatPesos, shiftDayKey } from "@/lib/sales/cash";
import { orderStatusLabel, originMeta, paymentLabel } from "@/lib/sales/labels";
import { saleOrigins, type SaleOrigin, type StoredSale } from "@/lib/sales/types";
import { useEffect, useMemo, useState } from "react";

type OriginFilter = "todas" | SaleOrigin;

export function VentasBoard() {
  const { signOut } = useAdmin();
  const [sales, setSales] = useState<StoredSale[] | null>(null);
  const [error, setError] = useState("");
  const [origin, setOrigin] = useState<OriginFilter>("todas");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminGet<{ sales: StoredSale[] }>("/api/admin/sales").then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        if (result.status === 401) void signOut();
        setError(result.error);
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

  const filtered = useMemo(() => {
    const text = foldText(query.trim());
    return (sales ?? []).filter((sale) => {
      if (origin !== "todas" && sale.origin !== origin) return false;
      if (!text) return true;
      const haystack = foldText(
        [
          sale.id,
          sale.note ?? "",
          sale.orderReference ?? "",
          sale.customerName ?? "",
          sale.customerPhone ?? "",
          sale.lines.map((line) => line.name).join(" "),
        ].join(" "),
      );
      return haystack.includes(text);
    });
  }, [origin, query, sales]);

  const groups = useMemo(() => {
    const map = new Map<string, StoredSale[]>();
    for (const sale of filtered) {
      const key = bogotaDay(sale.createdAt) || "sin-fecha";
      const list = map.get(key) ?? [];
      list.push(sale);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <p className="text-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">Historial</p>
      <h1 className="mt-2 font-display text-5xl leading-none font-bold uppercase sm:text-6xl">Ventas</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-600">
        Cada cobro de la caja queda aquí con el origen: en mostrador, domicilio, QR o plataforma.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <article className="rounded-3xl bg-white px-4 py-4 ring-1 ring-black/5">
          <p className="text-xs font-semibold tracking-[0.14em] text-neutral-400 uppercase">Hoy</p>
          <p className="mt-2 font-display text-3xl leading-none font-bold tabular-nums">{sales ? todaySales.length : "—"}</p>
        </article>
        <article className="rounded-3xl bg-white px-4 py-4 ring-1 ring-black/5">
          <p className="text-xs font-semibold tracking-[0.14em] text-neutral-400 uppercase">Recaudado hoy</p>
          <p className="mt-2 font-display text-3xl leading-none font-bold tabular-nums">{sales ? formatPesos(collected) : "—"}</p>
        </article>
        <article className="rounded-3xl bg-white px-4 py-4 ring-1 ring-black/5">
          <p className="text-xs font-semibold tracking-[0.14em] text-neutral-400 uppercase">Devuelta de hoy</p>
          <p className="mt-2 font-display text-3xl leading-none font-bold tabular-nums">{sales ? formatPesos(change) : "—"}</p>
        </article>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar producto, cliente, orden o nota"
          className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#121316] sm:max-w-sm"
        />
        <div className="flex gap-2 overflow-x-auto">
          <FilterChip active={origin === "todas"} onClick={() => setOrigin("todas")}>Todas</FilterChip>
          {saleOrigins.map((item) => (
            <FilterChip key={item} active={origin === item} onClick={() => setOrigin(item)}>
              {originMeta[item].label}
            </FilterChip>
          ))}
        </div>
      </div>

      {error ? <p className="mt-6 text-sm text-red-700">{error}</p> : null}
      {sales === null ? <div className="mt-6 h-28 animate-pulse rounded-3xl bg-white" /> : null}
      {sales && filtered.length === 0 ? (
        <div className="mt-6 rounded-[28px] bg-white px-5 py-10 text-sm leading-6 text-neutral-500 ring-1 ring-black/5">
          {sales.length === 0 ? "Todavía no hay ventas registradas. El primer cobro de la caja aparece aquí." : "Ninguna venta coincide con este filtro."}
        </div>
      ) : null}

      <div className="mt-6 space-y-8">
        {groups.map(([day, items]) => (
          <section key={day}>
            <h2 className="text-sm font-semibold tracking-[0.14em] text-neutral-500 uppercase">
              {day === today ? "Hoy" : day === shiftDayKey(today, -1) ? "Ayer" : formatDayKey(day)}
              <span className="ml-2 font-medium tracking-normal text-neutral-400 normal-case">{items.length}</span>
            </h2>
            <div className="mt-3 space-y-3">
              {items.map((sale) => {
                const open = openId === sale.id;
                const summary = sale.lines.map((line) => `${line.quantity}× ${line.name}`).join(", ");
                return (
                  <article key={sale.id} className="overflow-hidden rounded-3xl bg-white ring-1 ring-black/5">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? null : sale.id)}
                      className="flex w-full cursor-pointer items-stretch text-left"
                    >
                      <span className={`w-1.5 shrink-0 ${originAccent[sale.origin]}`} />
                      <span className="flex min-w-0 flex-1 flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center">
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <OriginBadge origin={sale.origin} />
                            <span className="text-xs text-neutral-400">{formatBogotaTime(sale.createdAt)}</span>
                          </span>
                          <span className="mt-2 block truncate text-sm text-neutral-700">{summary}</span>
                          {sale.customerName ? <span className="mt-1 block text-xs text-neutral-500">{sale.customerName}</span> : null}
                        </span>
                        <span className="text-left sm:text-right">
                          <span className="block font-display text-3xl leading-none font-bold tabular-nums">{formatPesos(sale.total)}</span>
                          <span className="mt-1 block text-xs text-neutral-500">
                            {sale.payment.change > 0 ? `Devuelta ${formatPesos(sale.payment.change)}` : paymentLabel[sale.payment.type]}
                          </span>
                        </span>
                      </span>
                    </button>
                    {open ? <SaleDetail sale={sale} /> : null}
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

function SaleDetail({ sale }: { sale: StoredSale }) {
  return (
    <div className="space-y-4 border-t border-black/5 px-5 py-4 text-sm">
      <ul className="space-y-2">
        {sale.lines.map((line) => (
          <li key={line.slug} className="flex justify-between gap-3">
            <span>
              {line.quantity} × {line.name}
              <span className="block text-xs text-neutral-400">{formatPesos(line.unitPrice)} c/u</span>
            </span>
            <span className="font-semibold tabular-nums">{formatPesos(line.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="grid gap-2 border-t border-black/5 pt-3 sm:grid-cols-2">
        <Detail label="Origen" value={originMeta[sale.origin].label} />
        <Detail label="Pago" value={paymentLabel[sale.payment.type]} />
        <Detail label="Subtotal" value={formatPesos(sale.subtotal)} />
        <Detail label="Envío" value={sale.shipping > 0 ? formatPesos(sale.shipping) : "Sin cobro"} />
        <Detail label="Recibido" value={formatPesos(sale.payment.received)} />
        <Detail label="Devuelta" value={formatPesos(sale.payment.change)} />
        {sale.customerName ? <Detail label="Cliente" value={sale.customerName} /> : null}
        {sale.customerPhone ? <Detail label="Celular" value={sale.customerPhone} /> : null}
        {sale.orderReference ? <Detail label="Orden" value={sale.orderReference} /> : null}
        {sale.orderStatus ? <Detail label="Estado de la orden" value={orderStatusLabel[sale.orderStatus]} /> : null}
        {sale.note ? <Detail label="Nota" value={sale.note} /> : null}
      </dl>
      {sale.payment.type === "efectivo" && sale.payment.bills.length > 0 ? (
        <p className="text-neutral-600">Recibió {describeBills(sale.payment.bills)}.</p>
      ) : null}
      {sale.payment.type === "efectivo" && sale.payment.changeBills.length > 0 ? (
        <p className="text-neutral-600">
          Devuelta sugerida: {describeBills(sale.payment.changeBills)}
          {sale.payment.changeRemainder > 0 ? ` y ${formatPesos(sale.payment.changeRemainder)} en monedas menores` : ""}.
        </p>
      ) : null}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold tracking-[0.14em] text-neutral-400 uppercase">{label}</dt>
      <dd className="mt-1 text-neutral-800">{value}</dd>
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold ${active ? "bg-[#121316] text-white" : "bg-white text-neutral-600 ring-1 ring-black/5"}`}>
      {children}
    </button>
  );
}
