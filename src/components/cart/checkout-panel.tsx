"use client";

import { useCart } from "@/lib/cart-context";
import type { CheckoutSessionResponse } from "@/lib/wompi/types";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const WIDGET_SRC = "https://checkout.wompi.co/widget.js";

let widgetLoader: Promise<void> | null = null;

function loadWompiWidget() {
  if (typeof window === "undefined") return Promise.reject(new Error("Solo disponible en el navegador."));
  if (window.WidgetCheckout) return Promise.resolve();
  if (widgetLoader) return widgetLoader;

  widgetLoader = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${WIDGET_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("No se pudo cargar Wompi.")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = WIDGET_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      widgetLoader = null;
      reject(new Error("No se pudo cargar Wompi."));
    };
    document.body.appendChild(script);
  });

  return widgetLoader;
}

type CheckoutPanelProps = {
  configured: boolean;
};

export function CheckoutPanel({ configured }: CheckoutPanelProps) {
  const { lines, clear } = useCart();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || pending) return;

    setPending(true);
    setError("");

    const form = new FormData(event.currentTarget);
    const customer = {
      fullName: String(form.get("fullName") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      addressLine1: String(form.get("addressLine1") ?? ""),
      addressLine2: String(form.get("addressLine2") ?? ""),
      city: String(form.get("city") ?? ""),
      region: String(form.get("region") ?? ""),
    };

    try {
      const response = await fetch("/api/wompi/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines, customer }),
      });
      const payload = (await response.json()) as CheckoutSessionResponse & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "No se pudo iniciar el pago.");
      }

      await loadWompiWidget();
      if (!window.WidgetCheckout) {
        throw new Error("El widget de Wompi no está disponible.");
      }

      const checkout = new window.WidgetCheckout({
        currency: payload.currency,
        amountInCents: payload.amountInCents,
        reference: payload.reference,
        publicKey: payload.publicKey,
        signature: { integrity: payload.signatureIntegrity },
        redirectUrl: payload.redirectUrl,
        customerData: payload.customerData,
        shippingAddress: payload.shippingAddress,
      });

      checkout.open((result) => {
        if (result.transaction.status === "APPROVED") {
          clear();
        }
        router.push(`/pago/resultado?id=${encodeURIComponent(result.transaction.id)}`);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo abrir el pago.");
    } finally {
      setPending(false);
    }
  }

  if (!configured) {
    return (
      <p className="mt-4 text-xs leading-relaxed text-white/60">
        El pago en línea aún no está configurado. Agrega las llaves de Wompi en el entorno del servidor.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-5 space-y-3 border-t border-white/15 pt-5" noValidate>
      <p className="text-xs font-bold tracking-[0.14em] text-white/70 uppercase">Datos para pagar y enviar</p>
      <label className="block text-xs">
        Nombre completo
        <input
          name="fullName"
          required
          maxLength={80}
          autoComplete="name"
          className="mt-1 w-full border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-white"
        />
      </label>
      <label className="block text-xs">
        Correo
        <input
          name="email"
          type="email"
          required
          maxLength={120}
          autoComplete="email"
          className="mt-1 w-full border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-white"
        />
      </label>
      <label className="block text-xs">
        Celular
        <input
          name="phone"
          required
          inputMode="numeric"
          maxLength={10}
          placeholder="3001234567"
          autoComplete="tel-national"
          className="mt-1 w-full border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-white"
        />
      </label>
      <label className="block text-xs">
        Dirección
        <input
          name="addressLine1"
          required
          maxLength={120}
          autoComplete="address-line1"
          className="mt-1 w-full border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-white"
        />
      </label>
      <label className="block text-xs">
        Apto / referencia
        <input
          name="addressLine2"
          maxLength={120}
          autoComplete="address-line2"
          className="mt-1 w-full border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-white"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs">
          Ciudad
          <input
            name="city"
            required
            maxLength={80}
            autoComplete="address-level2"
            defaultValue="Medellín"
            className="mt-1 w-full border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-white"
          />
        </label>
        <label className="block text-xs">
          Departamento
          <input
            name="region"
            required
            maxLength={80}
            autoComplete="address-level1"
            defaultValue="Antioquia"
            className="mt-1 w-full border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-white"
          />
        </label>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="mt-2 w-full cursor-pointer bg-[#e10600] px-5 py-3 text-xs font-bold tracking-[0.16em] text-white uppercase disabled:opacity-60"
      >
        {pending ? "Abriendo Wompi…" : "Pagar con Wompi"}
      </button>
      <p className="text-[11px] leading-relaxed text-white/55">
        Tarjetas, PSE, Nequi y Bancolombia. New Muscle no guarda datos de tarjeta; el cobro lo procesa Wompi.
      </p>
      {error ? (
        <p aria-live="polite" className="text-xs text-[#ffb4b0]">
          {error}
        </p>
      ) : null}
    </form>
  );
}
