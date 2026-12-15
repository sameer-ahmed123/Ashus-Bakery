import type { Product } from "@/types/store";

const placeholderCopy = /^(?:test|demo|sample)(?:\s*\d+)?$|^lorem ipsum$/i;

export function isCustomerProduct(product: Pick<Product, "name" | "description">): boolean {
  const name = product.name.trim();
  return Boolean(name) && !placeholderCopy.test(name) && !placeholderCopy.test(product.description.trim());
}
