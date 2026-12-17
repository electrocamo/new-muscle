import { createHash } from "node:crypto";

export function sha256Hex(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function buildIntegritySignature(input: {
  reference: string;
  amountInCents: number;
  currency?: string;
  integritySecret: string;
  expirationTime?: string;
}) {
  const currency = input.currency ?? "COP";
  const parts = [
    input.reference,
    String(input.amountInCents),
    currency,
    ...(input.expirationTime ? [input.expirationTime] : []),
    input.integritySecret,
  ];
  return sha256Hex(parts.join(""));
}

function readProperty(data: Record<string, unknown>, path: string) {
  const segments = path.split(".");
  let current: unknown = data;
  for (const segment of segments) {
    if (!current || typeof current !== "object" || !(segment in current)) return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

export function buildEventChecksum(input: {
  data: Record<string, unknown>;
  properties: string[];
  timestamp: number;
  eventsSecret: string;
}) {
  const propertyValues = input.properties.map((property) => {
    const value = readProperty(input.data, property);
    return value === undefined || value === null ? "" : String(value);
  });
  return sha256Hex(`${propertyValues.join("")}${input.timestamp}${input.eventsSecret}`);
}
