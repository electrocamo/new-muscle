import { randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StoredSale } from "@/lib/sales/types";

const SALES_DIR = path.join(process.cwd(), ".data", "sales");
const SALE_ID = /^VTA-[A-Z0-9-]+$/;

export function createSaleId() {
  const stamp = Date.now().toString(36).toUpperCase();
  const entropy = randomBytes(3).toString("hex").toUpperCase();
  return `VTA-${stamp}-${entropy}`;
}

function salePath(id: string) {
  if (!SALE_ID.test(id)) throw new Error("Identificador de venta inválido.");
  return path.join(SALES_DIR, `${id}.json`);
}

async function ensureSalesDir() {
  await mkdir(SALES_DIR, { recursive: true });
}

export async function saveSale(sale: StoredSale) {
  await ensureSalesDir();
  const target = salePath(sale.id);
  const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temp, `${JSON.stringify(sale, null, 2)}\n`, "utf8");
  await rename(temp, target);
}

export async function deleteSale(id: string) {
  await unlink(salePath(id)).catch(() => undefined);
}

export async function listSales() {
  try {
    const files = await readdir(SALES_DIR);
    const sales: StoredSale[] = [];
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      try {
        const raw = await readFile(path.join(SALES_DIR, file), "utf8");
        const sale = JSON.parse(raw) as StoredSale;
        if (!sale?.id || !SALE_ID.test(sale.id) || !Array.isArray(sale.lines)) continue;
        sales.push(sale);
      } catch {
        continue;
      }
    }
    sales.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    return sales.slice(0, 400);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}
