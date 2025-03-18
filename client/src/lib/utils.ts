import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { Store, Product } from "@shared/schema"
import { getMockInventoryStatus } from "@/pages/home-page"
import { 
  SiBuildkite, 
  SiHomeassistant,
  SiAwesomelists,
  SiTarget,
  SiShopware
} from "react-icons/si";
import { Store as StoreIcon } from "lucide-react";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function hasProductAvailable(store: Store, product: Product): boolean {
  const status = getMockInventoryStatus(store.id, product.id);
  return status === "in_store" || status === "in_warehouse";
}

// Map store chains to their respective icons
export function getStoreIcon(chainAffiliation: string | null) {
  const Icon = (() => {
    switch (chainAffiliation?.toLowerCase()) {
      case 'byggmax':
        return SiBuildkite;
      case 'bauhaus':
        return SiHomeassistant;
      case 'xl-bygg':
        return SiAwesomelists;
      case 'bolist':
        return SiShopware;
      case 'optimera':
        return SiTarget;
      default:
        return StoreIcon;
    }
  })();

  return Icon;
}