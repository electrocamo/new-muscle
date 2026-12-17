const DEFAULT_APP_URL = "http://localhost:3000";

function trim(value: string | undefined) {
  return value?.trim() ?? "";
}

export function getWompiPublicKey() {
  return trim(process.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY);
}

export function getWompiIntegritySecret() {
  return trim(process.env.WOMPI_INTEGRITY_SECRET);
}

export function getWompiEventsSecret() {
  return trim(process.env.WOMPI_EVENTS_SECRET);
}

export function getWompiPrivateKey() {
  return trim(process.env.WOMPI_PRIVATE_KEY);
}

export function getAppUrl() {
  return trim(process.env.NEXT_PUBLIC_APP_URL).replace(/\/$/, "") || DEFAULT_APP_URL;
}

export function isWompiConfigured() {
  return Boolean(getWompiPublicKey() && getWompiIntegritySecret());
}

/** Solo llave pública: seguro de leer en páginas prerenderizadas. */
export function isWompiPublicConfigured() {
  return Boolean(getWompiPublicKey());
}

export function getWompiApiBase() {
  const publicKey = getWompiPublicKey();
  return publicKey.startsWith("pub_prod_")
    ? "https://production.wompi.co/v1"
    : "https://sandbox.wompi.co/v1";
}

export function pesosToCents(pesos: number) {
  return Math.round(pesos * 100);
}
