import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { Store, Product } from "@shared/schema"
import { getMockInventoryStatus } from "@/pages/home-page"
import { Store as StoreIcon, Image } from "lucide-react";
import React from 'react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function hasProductAvailable(store: Store, product: Product): boolean {
  const status = getMockInventoryStatus(store.id, product.id);
  return status === "in_store" || status === "in_warehouse";
}

interface LogoProps {
  className?: string;
}

const Logo: React.FC<{ src: string; alt: string; className?: string }> = ({ 
  src, 
  alt, 
  className 
}) => {
  const [fallback, setFallback] = React.useState(false);

  if (fallback) {
    return React.createElement(Image, {
      className: className,
      'aria-label': alt
    });
  }

  return React.createElement('img', {
    src: src,
    alt: alt,
    className: className,
    style: { objectFit: 'contain' },
    onError: () => setFallback(true)
  });
};

export function getStoreLogo(chainAffiliation: string | null): React.FC<LogoProps> {
  return function LogoComponent({ className }: LogoProps) {
    const path = chainAffiliation 
      ? `/logos/${chainAffiliation.toLowerCase().replace(/\s+/g, '-')}.png`
      : null;

    return React.createElement(Logo, {
      src: path || '',
      alt: `${chainAffiliation || 'Store'} logo`,
      className: className
    });
  };
}