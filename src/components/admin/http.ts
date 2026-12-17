export async function adminGet<T>(url: string): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const response = await fetch(url);
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok) {
    return { ok: false, status: response.status, error: data?.error ?? "No se pudo cargar la información." };
  }
  return { ok: true, data: data as T };
}

export async function adminPost<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok) {
    return { ok: false, status: response.status, error: data?.error ?? "No se pudo completar la operación." };
  }
  return { ok: true, data: data as T };
}
