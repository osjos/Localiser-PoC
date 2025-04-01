/**
 * Mock inventory utility functions for the Lokaliser application.
 * These functions provide deterministic inventory status simulation.
 */

/**
 * Generates a deterministic inventory status based on store and product IDs
 */
export function getMockInventoryStatus(storeId: number, productId: number): "in_store" | "in_warehouse" | "not_in_stock" {
  // Use a deterministic approach based on store and product IDs
  const sum = storeId + productId;
  if (sum % 3 === 0) return "in_store";
  if (sum % 3 === 1) return "in_warehouse";
  return "not_in_stock";
}

/**
 * Checks if a product is available (either in store or in warehouse)
 */
export function hasProductAvailable(storeId: number, productId: number): boolean {
  return getMockInventoryStatus(storeId, productId) !== "not_in_stock";
}