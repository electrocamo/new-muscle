"use client";

import { BILL_DENOMINATIONS, COIN_DENOMINATIONS, formatPesos } from "@/lib/sales/cash";
import { useState } from "react";

const billTone: Record<number, string> = {
  100000: "bg-[#0e7a45]",
  50000: "bg-[#6840a3]",
  20000: "bg-[#d4651a]",
  10000: "bg-[#c23b55]",
  5000: "bg-[#b8862b]",
  2000: "bg-[#157e96]",
  1000: "bg-[#8d6230]",
};

export function TenderPad({
  counts,
  onBump,
  onClear,
}: {
  counts: Record<number, number>;
  onBump: (denomination: number, delta: number) => void;
  onClear: () => void;
}) {
  const [coinsOpen, setCoinsOpen] = useState(false);
  const coinActive = COIN_DENOMINATIONS.some((denomination) => (counts[denomination] ?? 0) > 0);
  const hasMoney = Object.values(counts).some((count) => count > 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold tracking-[0.16em] text-neutral-500 uppercase">Billetes recibidos</p>
        {hasMoney ? (
          <button type="button" onClick={onClear} className="cursor-pointer text-xs font-semibold text-neutral-500">
            Limpiar
          </button>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {BILL_DENOMINATIONS.map((denomination) => {
          const count = counts[denomination] ?? 0;
          return (
            <div key={denomination} className="relative">
              <button
                type="button"
                onClick={() => onBump(denomination, 1)}
                aria-label={`Agregar billete de ${formatPesos(denomination)}. Llevas ${count}.`}
                className={`flex min-h-24 w-full cursor-pointer flex-col justify-between rounded-2xl px-3 py-3 text-left text-white ${billTone[denomination]}`}
              >
                <span className="text-[10px] font-semibold tracking-[0.16em] text-white/70 uppercase">Billete</span>
                <span className="font-display text-[1.7rem] leading-none font-bold tabular-nums">{formatPesos(denomination)}</span>
                <span className="text-xs text-white/80">{count > 0 ? `${count} · ${formatPesos(denomination * count)}` : "Toca para sumar"}</span>
              </button>
              {count > 0 ? (
                <button
                  type="button"
                  onClick={() => onBump(denomination, -1)}
                  aria-label={`Quitar un billete de ${formatPesos(denomination)}`}
                  className="absolute top-2 right-2 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-black/25 text-lg leading-none text-white"
                >
                  −
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => setCoinsOpen((open) => !open)}
        className="cursor-pointer text-sm font-semibold text-neutral-600"
        aria-expanded={coinsOpen || coinActive}
      >
        {coinsOpen || coinActive ? "Ocultar monedas" : "Agregar monedas"}
      </button>
      {coinsOpen || coinActive ? (
        <div className="grid grid-cols-4 gap-2">
          {COIN_DENOMINATIONS.map((denomination) => {
            const count = counts[denomination] ?? 0;
            return (
              <div key={denomination} className="relative">
                <button
                  type="button"
                  onClick={() => onBump(denomination, 1)}
                  aria-label={`Agregar moneda de ${formatPesos(denomination)}. Llevas ${count}.`}
                  className="w-full cursor-pointer rounded-xl bg-neutral-100 px-2 py-2 text-left text-neutral-900"
                >
                  <span className="block text-sm font-semibold tabular-nums">{formatPesos(denomination)}</span>
                  <span className="block text-[11px] text-neutral-500">{count > 0 ? count : "Sumar"}</span>
                </button>
                {count > 0 ? (
                  <button
                    type="button"
                    onClick={() => onBump(denomination, -1)}
                    aria-label={`Quitar una moneda de ${formatPesos(denomination)}`}
                    className="absolute top-1 right-1 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-white text-sm text-neutral-700 shadow-sm"
                  >
                    −
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
