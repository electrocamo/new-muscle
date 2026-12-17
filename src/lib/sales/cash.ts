import type { TenderBill } from "@/lib/sales/types";

export const BILL_DENOMINATIONS = [100000, 50000, 20000, 10000, 5000, 2000, 1000] as const;
export const COIN_DENOMINATIONS = [500, 200, 100, 50] as const;
export const TENDER_DENOMINATIONS = [...BILL_DENOMINATIONS, ...COIN_DENOMINATIONS] as const;

const allowed = new Set<number>(TENDER_DENOMINATIONS);

const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatPesos(value: number) {
  return cop.format(Math.round(value));
}

export function isDenomination(value: number) {
  return allowed.has(value);
}

export function sumTender(bills: TenderBill[]) {
  return bills.reduce((sum, bill) => sum + bill.denomination * bill.count, 0);
}

export function suggestChange(amount: number) {
  let left = Math.max(0, Math.round(amount));
  const bills: TenderBill[] = [];
  for (const denomination of TENDER_DENOMINATIONS) {
    const count = Math.floor(left / denomination);
    if (count <= 0) continue;
    bills.push({ denomination, count });
    left -= count * denomination;
  }
  return { bills, remainder: left };
}

export function describeBills(bills: TenderBill[]) {
  return bills.map((bill) => `${bill.count} × ${formatPesos(bill.denomination)}`).join(" · ");
}

export function domicilioShipping(subtotal: number, fee: number, freeFrom: number, charge: boolean) {
  if (!charge || subtotal <= 0) return 0;
  if (subtotal >= freeFrom) return 0;
  return fee;
}

export function normalizeBills(input: unknown): TenderBill[] | { error: string } {
  if (!Array.isArray(input)) return { error: "Indica los billetes recibidos." };
  if (input.length > 20) return { error: "Hay demasiadas denominaciones." };

  const merged = new Map<number, number>();
  for (const item of input) {
    if (!item || typeof item !== "object") return { error: "Hay un billete inválido." };
    const denomination = Number((item as { denomination?: unknown }).denomination);
    const count = (item as { count?: unknown }).count;
    if (!isDenomination(denomination)) return { error: "Hay una denominación que no reconocemos." };
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0 || count > 200) {
      return { error: "Hay una cantidad de billetes inválida." };
    }
    if (count === 0) continue;
    merged.set(denomination, (merged.get(denomination) ?? 0) + count);
  }

  return TENDER_DENOMINATIONS.filter((denomination) => merged.has(denomination)).map((denomination) => ({
    denomination,
    count: merged.get(denomination) ?? 0,
  }));
}

export function bogotaDay(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatBogotaTime(iso: string) {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function shiftDayKey(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number);
  if (!year || !month || !day) return key;
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDayKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  if (!year || !month || !day) return key;
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function foldText(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
