"use client";

import { useState, type FormEvent } from "react";

export function LoginPanel({ configured, onSuccess }: { configured: boolean; onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "No se pudo entrar.");
        return;
      }
      setPassword("");
      onSuccess();
    } catch {
      setError("No se pudo entrar. Revisa la conexión.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid flex-1 place-items-center px-4 py-16">
      <div className="w-full max-w-md rounded-[28px] bg-[#121316] p-8 text-white shadow-[0_30px_80px_rgba(16,17,20,0.28)]">
        <p className="font-display text-4xl leading-none font-extrabold tracking-[-0.04em] uppercase">
          New <span className="text-[#ff2a1f]">Muscle</span>
        </p>
        <h1 className="mt-8 font-display text-5xl leading-none font-bold uppercase">Caja</h1>
        <p className="mt-3 text-sm leading-6 text-white/60">Entra para cobrar en mostrador y revisar cómo se hizo cada venta.</p>
        {configured ? (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="block">
              <span className="text-xs font-semibold tracking-[0.16em] text-white/50 uppercase">Clave</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none placeholder:text-white/30 focus:border-[#ff2a1f]"
              />
            </label>
            {error ? <p className="text-sm text-[#ffb4ae]">{error}</p> : null}
            <button
              type="submit"
              disabled={pending || password.length === 0}
              className="h-12 w-full cursor-pointer rounded-2xl bg-[#ff2a1f] text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40"
            >
              {pending ? "Entrando…" : "Entrar"}
            </button>
          </form>
        ) : (
          <p className="mt-8 text-sm leading-6 text-white/70">
            Define <span className="font-semibold text-white">ADMIN_PASSWORD</span> en el servidor, con al menos 8 caracteres, y reinicia la aplicación.
          </p>
        )}
      </div>
    </div>
  );
}
