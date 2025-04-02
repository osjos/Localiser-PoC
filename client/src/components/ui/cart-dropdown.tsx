import { useState } from 'react';
import { Link } from 'wouter';
import { useCart } from '@/hooks/use-cart';
import { Button } from '@/components/ui/button';
import { ShoppingCart, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

export function CartDropdown() {
  const { items, getItemsCount, removeItem } = useCart();
  const [open, setOpen] = useState(false);
  const itemCount = getItemsCount();
  
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="relative">
          <ShoppingCart className="h-5 w-5" />
          {itemCount > 0 && (
            <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center">
              {itemCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-medium">Your Cart ({itemCount})</h3>
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        {itemCount === 0 ? (
          <div className="text-center py-6">
            <ShoppingCart className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">Your cart is empty</p>
          </div>
        ) : (
          <>
            <ScrollArea className="h-[240px] pr-4">
              <div className="space-y-3">
                {items.map((item) => (
                  <div 
                    key={`${item.product.id}-${item.store.id}`}
                    className="flex items-center justify-between gap-2 border-b pb-2"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 bg-muted rounded-md border flex items-center justify-center">
                        {item.product.imageUrl ? (
                          <img
                            src={item.product.imageUrl}
                            alt={item.product.name}
                            className="w-8 h-8 object-cover rounded"
                          />
                        ) : (
                          <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-medium truncate max-w-[150px]">
                          {item.product.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Qty: {item.quantity} · {item.store.name}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => removeItem(item.product.id, item.store.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
            
            <div className="pt-4">
              <Link href="/cart" onClick={() => setOpen(false)}>
                <Button className="w-full">Go to Cart</Button>
              </Link>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}