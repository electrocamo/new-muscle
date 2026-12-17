"use client";

import { useAdmin } from "@/components/admin/admin-gate";
import { adminGet, adminPost } from "@/components/admin/http";
import { OriginBadge, OriginChoice } from "@/components/admin/origin-badge";
import { ProductThumb } from "@/components/admin/product-thumb";
import { TenderPad } from "@/components/admin/tender-pad";
import { shippingPolicy } from "@/data/site";
import { describeBills, domicilioShipping, foldText, formatPesos, suggestChange, sumTender } from "@/lib/sales/cash";
import { orderStatusLabel, originMeta, paymentLabel } from "@/lib/sales/labels";
import { saleOrigins, type PosOrder, type PosProduct, type SaleOrigin, type SalePayment, type StoredSale } from "@/lib/sales/types";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Mode = "productos" | "orden";
type PayMode = SalePayment["type"];
type DraftLine = {
  slug: string;
  name: string;
  quantity: number;
  unitPrice: number;
  image?: string;
};

const orderStatusTone = {
  PENDING: "bg-amber-100 text-amber-900",
  APPROVED: "bg-emerald-100 text-emerald-900",
  DECLINED: "bg-neutral-200 text-neutral-600",
  VOIDED: "bg-neutral-200 text-neutral-600",
  ERROR: "bg-neutral-200 text-neutral-600",
} as const;

export function CajaDesk() {
  const { signOut } = useAdmin();
  const [mode, setMode] = useState<Mode>("productos");
  const [origin, setOrigin] = useState<SaleOrigin>("mostrador");
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [order, setOrder] = useState<PosOrder | null>(null);
  const [chargeShipping, setChargeShipping] = useState(true);
  const [note, setNote] = useState("");
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [payMode, setPayMode] = useState<PayMode>("efectivo");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("todas");
  const [products, setProducts] = useState<PosProduct[]>([]);
  const [categories, setCategories] = useState<{ id: string; label: string }[]>([]);
  const [orders, setOrders] = useState<PosOrder[]>([]);
  const [orderQuery, setOrderQuery] = useState("");
  const [showClosed, setShowClosed] = useState(false);
  const [pane, setPane] = useState<"catalog" | "ticket">("catalog");
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<StoredSale | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingCatalog(true);
    setCatalogError("");
    fetch("/api/admin/products", { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) {
          await signOut();
          return null;
        }
        if (!response.ok) throw new Error("catalog");
        return (await response.json()) as { products: PosProduct[]; categories: { id: string; label: string }[] };
      })
      .then((data) => {
        if (!data) return;
        setProducts(data.products);
        setCategories(data.categories);
      })
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name === "AbortError") return;
        setCatalogError("No pudimos cargar el catálogo.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingCatalog(false);
      });
    return () => controller.abort();
  }, [catalogAttempt, signOut]);

  async function loadOrders() {
    setLoadingOrders(true);
    setOrdersError("");
    const result = await adminGet<{ orders: PosOrder[] }>("/api/admin/orders");
    setLoadingOrders(false);
    if (!result.ok) {
      if (result.status === 401) {
        await signOut();
        return;
      }
      setOrdersError(result.error);
      return;
    }
    setOrders(result.data.orders);
  }

  const results = useMemo(() => {
    const text = foldText(query.trim());
    const browsing = text.length > 0 || category !== "todas";
    if (!browsing) return { items: [] as PosProduct[], total: 0, browsing };
    const list = products.filter((product) => {
      if (category !== "todas" && product.category !== category) return false;
      if (text && !foldText(product.name).includes(text)) return false;
      return true;
    });
    list.sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.name.localeCompare(b.name, "es"));
    return { items: list.slice(0, 40), total: list.length, browsing };
  }, [category, products, query]);

  const visibleOrders = useMemo(() => {
    const text = foldText(orderQuery.trim());
    return orders.filter((item) => {
      const chargeable = !item.saleId && (item.status === "PENDING" || item.status === "APPROVED");
      if (!showClosed && !chargeable) return false;
      if (!text) return true;
      const haystack = foldText(`${item.reference} ${item.customer.fullName} ${item.customer.phone} ${item.customer.city} ${item.lines.map((line) => line.name).join(" ")}`);
      return haystack.includes(text);
    });
  }, [orderQuery, orders, showClosed]);

  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const shipping = order
    ? order.shipping
    : origin === "domicilio"
      ? domicilioShipping(subtotal, shippingPolicy.fee, shippingPolicy.freeFrom, chargeShipping)
      : 0;
  const total = subtotal + shipping;
  const bills = Object.entries(counts).flatMap(([denomination, count]) => {
    const value = Number(denomination);
    return count > 0 ? [{ denomination: value, count }] : [];
  });
  const received = payMode === "efectivo" ? sumTender(bills) : total;
  const short = payMode === "efectivo" && received < total;
  const change = payMode === "efectivo" ? Math.max(0, received - total) : 0;
  const suggestion = change > 0 ? suggestChange(change) : { bills: [], remainder: 0 };
  const canCharge = lines.length > 0 && total > 0 && !short && !saving;
  const locked = Boolean(order);

  function switchMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setOrder(null);
    setLines([]);
    setCounts({});
    setNote("");
    setError("");
    setPayMode("efectivo");
    setPane("catalog");
    setOrigin(next === "orden" ? "plataforma" : "mostrador");
    if (next === "orden" && orders.length === 0) void loadOrders();
  }

  function addProduct(product: PosProduct) {
    setLines((current) => {
      const found = current.find((line) => line.slug === product.slug);
      if (!found) {
        return [...current, { slug: product.slug, name: product.name, quantity: 1, unitPrice: product.price, image: product.image }];
      }
      return current.map((line) => (line.slug === product.slug ? { ...line, quantity: Math.min(99, line.quantity + 1) } : line));
    });
    setError("");
  }

  function setQuantity(slug: string, quantity: number) {
    setLines((current) => {
      if (quantity < 1) return current.filter((line) => line.slug !== slug);
      return current.map((line) => (line.slug === slug ? { ...line, quantity: Math.min(99, quantity) } : line));
    });
  }

  function selectOrder(next: PosOrder) {
    if (next.saleId || (next.status !== "PENDING" && next.status !== "APPROVED")) return;
    setOrder(next);
    setLines(next.lines.map((line) => ({ ...line, image: products.find((product) => product.slug === line.slug)?.image })));
    setOrigin(next.shipping > 0 ? "domicilio" : "plataforma");
    setPayMode(next.status === "APPROVED" ? "ya_pagado" : "efectivo");
    setError("");
    setPane("ticket");
  }

  function reset() {
    setMode("productos");
    setOrigin("mostrador");
    setLines([]);
    setOrder(null);
    setChargeShipping(true);
    setNote("");
    setCounts({});
    setPayMode("efectivo");
    setQuery("");
    setCategory("todas");
    setError("");
    setPane("catalog");
    setReceipt(null);
  }

  async function registerSale() {
    if (!canCharge) return;
    setSaving(true);
    setError("");
    const result = await adminPost<{ sale: StoredSale }>("/api/admin/sales", {
      origin,
      ...(order ? { orderReference: order.reference } : { lines: lines.map((line) => ({ slug: line.slug, quantity: line.quantity })) }),
      chargeShipping,
      note,
      payment: payMode === "efectivo" ? { type: "efectivo", bills } : { type: payMode },
    });
    setSaving(false);
    if (!result.ok) {
      if (result.status === 401) {
        await signOut();
        return;
      }
      setError(result.error);
      return;
    }
    if (order) {
      const saleId = result.data.sale.id;
      const reference = order.reference;
      setOrders((current) => current.map((item) => (item.reference === reference ? { ...item, saleId } : item)));
    }
    setReceipt(result.data.sale);
  }

  const dueLabel = short ? "Faltan" : "A devolver";
  const dueValue = short ? total - received : change;
  const hint = lines.length === 0
    ? mode === "orden"
      ? "Elige una orden para cobrarla."
      : "Agrega productos para cobrar."
    : short
      ? "El efectivo todavía no cubre el total."
      : "Quedará registrada en ventas con este origen.";

  return (
    <div className="flex flex-1 flex-col lg:h-[calc(100dvh-4rem)] lg:overflow-hidden">
      <h1 className="sr-only">Caja</h1>
      <div className="grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)] lg:overflow-hidden">
        <section className={`${pane === "ticket" ? "hidden lg:flex" : "flex"} min-h-0 flex-col gap-4 px-4 py-4 sm:px-6 lg:overflow-y-auto`}>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => switchMode("productos")} aria-pressed={mode === "productos"} className={`cursor-pointer rounded-2xl px-3 py-3 text-sm font-semibold ${mode === "productos" ? "bg-[#ff2a1f] text-white" : "bg-white text-neutral-700 ring-1 ring-black/5"}`}>
              Productos
            </button>
            <button type="button" onClick={() => switchMode("orden")} aria-pressed={mode === "orden"} className={`cursor-pointer rounded-2xl px-3 py-3 text-sm font-semibold ${mode === "orden" ? "bg-[#ff2a1f] text-white" : "bg-white text-neutral-700 ring-1 ring-black/5"}`}>
              Orden de la plataforma
            </button>
          </div>

          <div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {saleOrigins.map((item) => (
                <OriginChoice key={item} origin={item} selected={origin === item} onSelect={setOrigin} />
              ))}
            </div>
            <p className="mt-2 text-sm text-neutral-500">{originMeta[origin].hint}</p>
          </div>

          {mode === "productos" ? (
            <>
              <label className="block">
                <span className="sr-only">Buscar producto</span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar proteína, creatina, marca…"
                  className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#121316]"
                />
              </label>
              <div className="flex gap-2 overflow-x-auto pb-1">
                <CategoryChip active={category === "todas"} onClick={() => setCategory("todas")}>Todas</CategoryChip>
                {categories.map((item) => (
                  <CategoryChip key={item.id} active={category === item.id} onClick={() => setCategory(item.id)}>
                    {item.label}
                  </CategoryChip>
                ))}
              </div>
              {loadingCatalog ? (
                <div className="space-y-2">
                  {Array.from({ length: 6 }, (_, index) => (
                    <div key={index} className="h-16 animate-pulse rounded-2xl bg-white" />
                  ))}
                </div>
              ) : null}
              {catalogError ? (
                <div className="rounded-2xl bg-white p-4 text-sm ring-1 ring-black/5">
                  <p>{catalogError}</p>
                  <button type="button" onClick={() => setCatalogAttempt((value) => value + 1)} className="mt-3 cursor-pointer font-semibold">
                    Reintentar
                  </button>
                </div>
              ) : null}
              {!loadingCatalog && !results.browsing ? (
                <div className="rounded-[28px] bg-white px-5 py-8 text-sm leading-6 text-neutral-500 ring-1 ring-black/5">
                  Busca un producto o elige una categoría. El precio que ves es el que se cobra.
                </div>
              ) : null}
              {results.browsing && results.total === 0 ? <p className="text-sm text-neutral-500">No hay productos con ese filtro.</p> : null}
              <div className="flex flex-col gap-2 pb-24 lg:pb-2">
                {results.items.map((product) => {
                  const quantity = lines.find((line) => line.slug === product.slug)?.quantity ?? 0;
                  return (
                    <button key={product.slug} type="button" onClick={() => addProduct(product)} className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white p-2.5 text-left ring-1 ring-black/5 hover:ring-black/15">
                      <ProductThumb src={product.image} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold uppercase">{product.name}</span>
                        <span className="mt-0.5 block truncate text-xs text-neutral-500">
                          {product.categoryLabel}
                          {product.servings ? ` · ${product.servings}` : ""}
                          {!product.inStock ? " · Agotado en web" : ""}
                        </span>
                      </span>
                      <span className="text-sm font-bold tabular-nums">{formatPesos(product.price)}</span>
                      <span className={`grid h-9 min-w-9 place-items-center rounded-full px-2 text-sm font-semibold ${quantity > 0 ? "bg-[#ff2a1f] text-white" : "bg-[#121316] text-white"}`}>
                        {quantity > 0 ? quantity : "+"}
                      </span>
                    </button>
                  );
                })}
              </div>
              {results.total > results.items.length ? (
                <p className="text-xs text-neutral-500">Mostrando {results.items.length} de {results.total}. Afina la búsqueda para ver el resto.</p>
              ) : null}
              <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black/5 bg-[#f4f1ec]/95 p-3 backdrop-blur lg:hidden">
                <button type="button" onClick={() => setPane("ticket")} className="flex w-full cursor-pointer items-center justify-between rounded-2xl bg-[#121316] px-4 py-3 text-white">
                  <span>
                    <span className="block text-[11px] tracking-[0.14em] text-white/50 uppercase">Cuenta</span>
                    <span className="text-sm">{lines.length} {lines.length === 1 ? "producto" : "productos"}</span>
                  </span>
                  <span className="font-display text-3xl leading-none tabular-nums">{formatPesos(total)}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3 pb-8">
              <div className="flex gap-2">
                <input
                  value={orderQuery}
                  onChange={(event) => setOrderQuery(event.target.value)}
                  placeholder="Buscar por cliente, celular o referencia"
                  className="min-w-0 flex-1 rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#121316]"
                />
                <button type="button" onClick={() => void loadOrders()} className="cursor-pointer rounded-2xl bg-white px-4 text-sm font-semibold ring-1 ring-black/5">
                  Actualizar
                </button>
              </div>
              <label className="flex items-center gap-2 text-sm text-neutral-600">
                <input type="checkbox" checked={showClosed} onChange={(event) => setShowClosed(event.target.checked)} />
                Ver cobradas y rechazadas
              </label>
              {loadingOrders ? <div className="h-24 animate-pulse rounded-2xl bg-white" /> : null}
              {ordersError ? <p className="text-sm text-red-700">{ordersError}</p> : null}
              {!loadingOrders && visibleOrders.length === 0 ? (
                <div className="rounded-[28px] bg-white px-5 py-8 text-sm leading-6 text-neutral-500 ring-1 ring-black/5">
                  No hay órdenes para cobrar con este filtro.
                </div>
              ) : null}
              {visibleOrders.map((item) => {
                const chargeable = !item.saleId && (item.status === "PENDING" || item.status === "APPROVED");
                return (
                  <button
                    key={item.reference}
                    type="button"
                    disabled={!chargeable}
                    onClick={() => selectOrder(item)}
                    className="rounded-2xl bg-white p-4 text-left ring-1 ring-black/5 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span>
                        <span className="block font-semibold">{item.customer.fullName || "Cliente sin nombre"}</span>
                        <span className="mt-1 block text-xs text-neutral-500">{item.customer.city} · {item.reference}</span>
                      </span>
                      <span className="font-display text-2xl leading-none font-bold tabular-nums">{formatPesos(item.total)}</span>
                    </span>
                    <span className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-wide uppercase">
                      <span className={`rounded-full px-2 py-1 ${orderStatusTone[item.status]}`}>{orderStatusLabel[item.status]}</span>
                      {item.saleId ? <span className="rounded-full bg-neutral-200 px-2 py-1 text-neutral-600">Ya en ventas</span> : null}
                      <span className="font-medium tracking-normal text-neutral-400 normal-case">{item.lines.length} productos · {timeAgo(item.createdAt)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className={`${pane === "catalog" ? "hidden lg:flex" : "flex"} min-h-0 flex-col bg-white lg:border-l lg:border-black/5`}>
          <div className="flex items-center justify-between gap-3 border-b border-black/5 px-4 py-4 sm:px-5">
            <div>
              <button type="button" onClick={() => setPane("catalog")} className="mb-1 cursor-pointer text-xs font-semibold text-neutral-500 lg:hidden">
                Volver
              </button>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-3xl leading-none font-bold uppercase">Cuenta</h2>
                <OriginBadge origin={origin} />
              </div>
            </div>
            {lines.length > 0 ? (
              <button type="button" onClick={reset} className="cursor-pointer text-sm font-semibold text-neutral-500">
                Vaciar
              </button>
            ) : null}
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
            {order ? (
              <div className="rounded-2xl bg-[#f6f4f0] p-3 text-sm">
                <p className="font-semibold">{order.customer.fullName}</p>
                <p className="text-neutral-500">{order.customer.phone}</p>
                <p className="text-neutral-500">{order.customer.addressLine1}{order.customer.city ? ` · ${order.customer.city}` : ""}</p>
                <p className="mt-2 font-mono text-xs text-neutral-500">{order.reference}</p>
                <p className="mt-2 text-xs leading-5 text-neutral-500">El total sale de la orden. El origen indica cómo la estás entregando.</p>
                <button
                  type="button"
                  onClick={() => {
                    setOrder(null);
                    setLines([]);
                    setPayMode("efectivo");
                  }}
                  className="mt-2 cursor-pointer text-sm font-semibold"
                >
                  Quitar orden
                </button>
              </div>
            ) : null}

            {lines.length === 0 ? <p className="text-sm leading-6 text-neutral-500">La cuenta está vacía.</p> : null}
            <ul className="space-y-3">
              {lines.map((line) => (
                <li key={line.slug} className="flex items-center gap-3">
                  {line.image ? <ProductThumb src={line.image} /> : null}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold uppercase">{line.name}</p>
                    <p className="text-xs text-neutral-500 tabular-nums">{formatPesos(line.unitPrice)}</p>
                  </div>
                  {locked ? (
                    <p className="text-sm font-semibold tabular-nums">×{line.quantity}</p>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setQuantity(line.slug, line.quantity - 1)} aria-label={`Quitar uno de ${line.name}`} className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-neutral-100">−</button>
                      <span className="w-6 text-center text-sm font-semibold tabular-nums">{line.quantity}</span>
                      <button type="button" onClick={() => setQuantity(line.slug, line.quantity + 1)} aria-label={`Agregar uno de ${line.name}`} className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-neutral-100">+</button>
                    </div>
                  )}
                  <p className="w-24 text-right text-sm font-bold tabular-nums">{formatPesos(line.unitPrice * line.quantity)}</p>
                </li>
              ))}
            </ul>

            {order || origin === "domicilio" ? (
              <div className="space-y-1 text-sm text-neutral-600">
                <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatPesos(subtotal)}</span></div>
                <div className="flex justify-between"><span>Envío</span><span className="tabular-nums">{shipping === 0 ? "Sin cobro" : formatPesos(shipping)}</span></div>
              </div>
            ) : null}

            {!order && origin === "domicilio" ? (
              <label className="flex items-start gap-3 rounded-2xl bg-[#f6f4f0] px-3 py-3 text-sm">
                <input type="checkbox" className="mt-1" checked={chargeShipping} onChange={(event) => setChargeShipping(event.target.checked)} />
                <span>
                  <span className="block font-semibold">Cobrar envío</span>
                  <span className="block text-neutral-500">{formatPesos(shippingPolicy.fee)}. Gratis desde {formatPesos(shippingPolicy.freeFrom)}.</span>
                </span>
              </label>
            ) : null}

            <label className="block">
              <span className="text-xs font-semibold tracking-[0.14em] text-neutral-500 uppercase">Nota</span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value.slice(0, 160))}
                rows={2}
                placeholder="Cliente, dirección o referencia"
                className="mt-2 w-full resize-none rounded-2xl border border-black/10 px-3 py-2 text-sm outline-none focus:border-[#121316]"
              />
            </label>

            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#f6f4f0] p-1">
              {(["efectivo", "exacto", "ya_pagado"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={payMode === item}
                  onClick={() => setPayMode(item)}
                  className={`cursor-pointer rounded-xl px-2 py-2 text-xs font-semibold ${payMode === item ? "bg-white shadow-sm" : "text-neutral-500"}`}
                >
                  {item === "exacto" ? "Exacto" : paymentLabel[item]}
                </button>
              ))}
            </div>
            {payMode === "efectivo" ? (
              <TenderPad counts={counts} onBump={(denomination, delta) => setCounts((current) => ({ ...current, [denomination]: Math.max(0, (current[denomination] ?? 0) + delta) }))} onClear={() => setCounts({})} />
            ) : (
              <p className="text-sm leading-6 text-neutral-500">
                {payMode === "exacto" ? "El cliente paga el valor exacto, sin desglose de billetes." : "El cobro ya se hizo. La venta queda registrada sin devuelta."}
              </p>
            )}
          </div>

          <div className="sticky bottom-0 z-10 space-y-3 border-t border-black/5 bg-white/95 px-4 py-4 backdrop-blur sm:px-5 lg:static">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">Total</p>
                <p className="font-display text-4xl leading-none font-bold tabular-nums">{formatPesos(total)}</p>
                <p className="mt-1 text-xs text-neutral-500 tabular-nums">Recibido {formatPesos(received)}</p>
              </div>
              <div className="text-right">
                <p className={`text-[11px] font-semibold tracking-[0.16em] uppercase ${short ? "text-amber-700" : "text-emerald-700"}`}>{dueLabel}</p>
                <p className={`font-display text-4xl leading-none font-bold tabular-nums ${short ? "text-amber-700" : "text-emerald-700"}`}>{formatPesos(dueValue)}</p>
              </div>
            </div>
            <p className="sr-only" aria-live="polite">
              {short ? `Faltan ${formatPesos(dueValue)}` : `A devolver ${formatPesos(dueValue)}`}
            </p>
            {payMode === "efectivo" && change > 0 ? (
              <div className="space-y-2">
                <ul className="flex flex-wrap gap-1.5">
                  {suggestion.bills.map((bill) => (
                    <li key={bill.denomination} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                      {bill.count} × {formatPesos(bill.denomination)}
                    </li>
                  ))}
                </ul>
                {suggestion.remainder > 0 ? <p className="text-xs text-neutral-500">Ajusta {formatPesos(suggestion.remainder)} en monedas menores.</p> : null}
              </div>
            ) : null}
            {error ? <p className="text-sm text-red-700">{error}</p> : null}
            <button
              type="button"
              onClick={() => void registerSale()}
              disabled={!canCharge}
              className="h-14 w-full cursor-pointer rounded-2xl bg-[#ff2a1f] text-base font-semibold text-white disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
            >
              {saving ? "Registrando…" : total > 0 ? `Registrar ${formatPesos(total)}` : "Registrar venta"}
            </button>
            <p className="text-center text-xs text-neutral-500">{hint}</p>
          </div>
        </section>
      </div>

      {receipt ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
          <div className="max-h-[min(760px,calc(100dvh-2rem))] w-full max-w-md overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl">
            <OriginBadge origin={receipt.origin} />
            <h2 id="receipt-title" className="mt-4 font-display text-4xl leading-none font-bold uppercase">Venta registrada</h2>
            <p className="mt-2 text-sm text-neutral-500">{paymentLabel[receipt.payment.type]} · {receipt.id}</p>
            <p className="mt-6 text-[11px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">Total</p>
            <p className="font-display text-5xl leading-none font-bold tabular-nums">{formatPesos(receipt.total)}</p>
            <p className={`mt-6 font-display text-5xl leading-none font-bold tabular-nums ${receipt.payment.change > 0 ? "text-emerald-700" : "text-neutral-900"}`}>
              {receipt.payment.change > 0 ? formatPesos(receipt.payment.change) : "Sin devuelta"}
            </p>
            <p className="mt-2 text-sm text-neutral-500">{receipt.payment.change > 0 ? "Entrégale esto al cliente." : "El pago cubre el total."}</p>
            {receipt.payment.type === "efectivo" && receipt.payment.changeBills.length > 0 ? (
              <p className="mt-3 text-sm text-neutral-600">Sugerencia: {describeBills(receipt.payment.changeBills)}.</p>
            ) : null}
            <ul className="mt-5 space-y-2 border-t border-black/5 pt-4 text-sm">
              {receipt.lines.map((line) => (
                <li key={line.slug} className="flex justify-between gap-3">
                  <span>{line.quantity} × {line.name}</span>
                  <span className="font-semibold tabular-nums">{formatPesos(line.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <button type="button" onClick={reset} autoFocus className="mt-6 h-12 w-full cursor-pointer rounded-2xl bg-[#121316] text-sm font-semibold text-white">
              Nueva venta
            </button>
            <Link href="/admin/ventas" className="mt-3 block text-center text-sm font-semibold text-neutral-600">
              Ver en ventas
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CategoryChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold ${active ? "bg-[#121316] text-white" : "bg-white text-neutral-600 ring-1 ring-black/5"}`}>
      {children}
    </button>
  );
}

function timeAgo(iso: string) {
  const delta = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(delta / 60000);
  if (minutes < 1) return "ahora";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  return `hace ${days} d`;
}
