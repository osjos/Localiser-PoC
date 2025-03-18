import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { Store, Product } from "@shared/schema"
import { getMockInventoryStatus } from "@/pages/home-page"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function hasProductAvailable(store: Store, product: Product): boolean {
  const status = getMockInventoryStatus(store.id, product.id);
  return status === "in_store" || status === "in_warehouse";
}