"use client";

import { originMeta } from "@/lib/sales/labels";
import type { SaleOrigin } from "@/lib/sales/types";

const tone: Record<SaleOrigin, string> = {
  mostrador: "bg-[#121316] text-white",
  domicilio: "bg-sky-100 text-sky-950",
  qr: "bg-violet-100 text-violet-950",
  plataforma: "bg-emerald-100 text-emerald-950",
};

export const originAccent: Record<SaleOrigin, string> = {
  mostrador: "bg-[#ff2a1f]",
  domicilio: "bg-sky-500",
  qr: "bg-violet-500",
  plataforma: "bg-emerald-500",
};

export function OriginIcon({ origin, className = "h-5 w-5" }: { origin: SaleOrigin; className?: string }) {
  const props = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    "aria-hidden": true as const,
  };

  if (origin === "mostrador") {
    return (
      <svg {...props}>
        <path d="M4 10h16v9H4z" />
        <path d="M3 10 5.2 5h13.6L21 10" />
        <path d="M9 19v-5h6v5" />
      </svg>
    );
  }
  if (origin === "domicilio") {
    return (
      <svg {...props}>
        <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
        <circle cx="12" cy="10" r="2.2" />
      </svg>
    );
  }
  if (origin === "qr") {
    return (
      <svg {...props}>
        <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" />
        <path d="M14 14h2.2v2.2H14zM17.8 14H20v2.2h-2.2zM14 17.8h2.2V20H14zM17.8 17.8H20V20h-2.2z" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <rect x="3" y="5" width="18" height="12" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

export function OriginChoice({
  origin,
  selected,
  onSelect,
}: {
  origin: SaleOrigin;
  selected: boolean;
  onSelect: (origin: SaleOrigin) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(origin)}
      className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-3 py-3 text-sm font-semibold ${selected ? "bg-[#121316] text-white" : "bg-white text-neutral-700 ring-1 ring-black/5"}`}
    >
      <OriginIcon origin={origin} className="h-4 w-4" />
      {originMeta[origin].label}
    </button>
  );
}

export function OriginBadge({ origin }: { origin: SaleOrigin }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase ${tone[origin]}`}>
      <OriginIcon origin={origin} className="h-3.5 w-3.5" />
      {originMeta[origin].label}
    </span>
  );
}
