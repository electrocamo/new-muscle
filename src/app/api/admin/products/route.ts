import { categories, products } from "@/data/catalog";
import { adminDenied, adminJson } from "@/lib/admin/guard";
import type { PosProduct } from "@/lib/sales/types";

export async function GET() {
  const denied = await adminDenied();
  if (denied) return denied;

  const labels = new Map(categories.map((category) => [category.id, category.label]));
  const payload: PosProduct[] = products
    .map((product) => ({
      slug: product.slug,
      name: product.name,
      price: product.salePrice,
      category: product.category,
      categoryLabel: labels.get(product.category) ?? product.category,
      image: product.image,
      inStock: product.inStock,
      servings: product.servings,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  return adminJson({
    products: payload,
    categories: categories.map((category) => ({ id: category.id, label: category.label })),
  });
}
