"use client";

import { LoginPanel } from "@/components/admin/login-panel";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type AdminSession = {
  signOut: () => Promise<void>;
};

const AdminContext = createContext<AdminSession | null>(null);

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error("La caja no está disponible.");
  return value;
}

const links = [
  { href: "/admin/caja", label: "Caja" },
  { href: "/admin/ventas", label: "Ventas" },
];

export function AdminGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<"loading" | "in" | "out">("loading");
  const [configured, setConfigured] = useState(true);
  const [clock, setClock] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/session")
      .then((response) => response.json())
      .then((data: { authenticated?: boolean; configured?: boolean }) => {
        if (cancelled) return;
        setConfigured(data.configured !== false);
        setState(data.authenticated ? "in" : "out");
      })
      .catch(() => {
        if (!cancelled) setState("out");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (state !== "in") return;
    setClock(
      new Intl.DateTimeFormat("es-CO", {
        timeZone: "America/Bogota",
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(new Date()),
    );
  }, [state]);

  const signOut = useCallback(async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    setState("out");
  }, []);

  const value = useMemo(() => ({ signOut }), [signOut]);

  return (
    <AdminContext.Provider value={value}>
      <div className="flex min-h-dvh flex-col text-[#16171b]">
        {state === "in" ? (
          <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-white/10 bg-[#121316] text-white">
            <div className="mx-auto flex h-full w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6">
              <Link href="/admin" className="font-display text-2xl leading-none font-extrabold tracking-[-0.04em] uppercase">
                New <span className="text-[#ff2a1f]">Muscle</span>
              </Link>
              <nav className="ml-1 flex items-center gap-1">
                {links.map((link) => {
                  const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`rounded-full px-3 py-1.5 text-sm font-semibold ${active ? "bg-white text-[#121316]" : "text-white/70 hover:text-white"}`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>
              <div className="ml-auto flex items-center gap-3">
                {clock ? <span className="hidden text-xs text-white/45 capitalize sm:inline">{clock}</span> : null}
                <button type="button" onClick={() => void signOut()} className="cursor-pointer text-sm font-semibold text-white/80">
                  Salir
                </button>
              </div>
            </div>
          </header>
        ) : null}
        <div className="flex min-h-0 flex-1 flex-col">
          {state === "loading" ? (
            <div className="grid flex-1 place-items-center">
              <div className="text-center">
                <p className="font-display text-4xl font-extrabold tracking-[-0.04em] uppercase">
                  New <span className="text-[#ff2a1f]">Muscle</span>
                </p>
                <p className="mt-3 text-sm text-neutral-500">Abriendo la caja…</p>
              </div>
            </div>
          ) : null}
          {state === "out" ? <LoginPanel configured={configured} onSuccess={() => setState("in")} /> : null}
          {state === "in" ? children : null}
        </div>
      </div>
    </AdminContext.Provider>
  );
}
