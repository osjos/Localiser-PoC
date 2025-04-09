import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { Store, Product } from "@shared/schema"
import { Store as StoreIcon, Image } from "lucide-react";
import React from 'react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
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

export function getStoreLogo(chainAffiliation: string | null | undefined): React.FC<LogoProps> {
  return function LogoComponent({ className }: LogoProps) {
    // Add a cache-busting timestamp to prevent the browser from using a cached version
    const timestamp = Date.now();
    const path = chainAffiliation 
      ? `/logos/${chainAffiliation.toLowerCase().replace(/\s+/g, '-')}.png?t=${timestamp}`
      : null;

    return React.createElement(Logo, {
      src: path || '',
      alt: `${chainAffiliation || 'Store'} logo`,
      className: className
    });
  };
}