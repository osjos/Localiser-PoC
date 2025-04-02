import { Link } from 'wouter';
import { useCart, CartItem } from '@/hooks/use-cart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, ShoppingCart, ArrowLeft, Plus, Minus } from 'lucide-react';
import { getStoreLogo } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

function CartItemRow({ item }: { item: CartItem }) {
  const { updateQuantity, removeItem } = useCart();
  const LogoComponent = getStoreLogo(item.store.chainAffiliation);

  return (
    <TableRow>
      <TableCell className="font-medium">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 flex items-center justify-center rounded-md border bg-white p-2">
            {item.product.imageUrl ? (
              <img
                src={item.product.imageUrl}
                alt={item.product.name}
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <ShoppingCart className="h-6 w-6 text-muted-foreground" />
            )}
          </div>
          <div>
            <div className="font-medium">{item.product.name}</div>
            <div className="text-xs text-muted-foreground">{item.product.articleNumber}</div>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <LogoComponent className="h-8 w-8 p-1" />
          <span>{item.store.name}</span>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="icon"
            className="h-6 w-6"
            onClick={() => updateQuantity(item.product.id, item.store.id, item.quantity - 1)}
          >
            <Minus className="h-3 w-3" />
          </Button>
          <span className="w-8 text-center">{item.quantity}</span>
          <Button
            variant="outline"
            size="icon"
            className="h-6 w-6"
            onClick={() => updateQuantity(item.product.id, item.store.id, item.quantity + 1)}
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>
      </TableCell>
      <TableCell>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => removeItem(item.product.id, item.store.id)}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </TableCell>
    </TableRow>
  );
}

export default function CartPage() {
  const { items, clearCart, getItemsCount } = useCart();
  const itemCount = getItemsCount();

  if (itemCount === 0) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex justify-between items-center mb-4">
              <Link href="/">
                <Button variant="outline" size="sm" className="gap-2">
                  <ArrowLeft className="h-4 w-4" /> Back to Store
                </Button>
              </Link>
            </div>
            <div className="flex flex-col items-center">
              <Link href="/">
                <img src="/lokaliser-logo.png" alt="Lokaliser" className="h-12 mb-4" />
              </Link>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-6">
          <div className="max-w-2xl mx-auto space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Your Cart</CardTitle>
                <CardDescription>Your cart is empty</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center p-6">
                <ShoppingCart className="h-16 w-16 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No items in your cart</p>
                <Link href="/">
                  <Button>Continue Shopping</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center mb-4">
            <Link href="/">
              <Button variant="outline" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back to Store
              </Button>
            </Link>
          </div>
          <div className="flex flex-col items-center">
            <Link href="/">
              <img src="/lokaliser-logo.png" alt="Lokaliser" className="h-12 mb-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Your Cart</CardTitle>
                <CardDescription>
                  You have {itemCount} {itemCount === 1 ? 'item' : 'items'} in your cart
                </CardDescription>
              </div>
              <Button variant="outline" onClick={clearCart} className="gap-2">
                <Trash2 className="h-4 w-4" /> Clear Cart
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Store</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <CartItemRow key={`${item.product.id}-${item.store.id}`} item={item} />
                  ))}
                </TableBody>
              </Table>
              
              <div className="flex justify-end mt-6">
                <Link href="/">
                  <Button className="gap-2">
                    Continue Shopping
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}