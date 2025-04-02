import { Link } from 'wouter';
import { useCart, CartItem } from '@/hooks/use-cart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, ShoppingCart, ArrowLeft, Plus, Minus, Truck, Factory, ShoppingBag } from 'lucide-react';
import { getStoreLogo } from '@/lib/utils';
import { hasProductAvailable, getMockInventoryStatus } from '@/lib/inventory-utils';
import { Store } from '@shared/schema';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';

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
  const { items, clearCart, getItemsCount, updateQuantity, removeItem } = useCart();
  const itemCount = getItemsCount();
  
  // Group items by availability status
  const inStockItems = items.filter(item => 
    getMockInventoryStatus(item.store.id, item.product.id) === "in_store");
  
  const orderItems = items.filter(item => 
    getMockInventoryStatus(item.store.id, item.product.id) === "in_warehouse");
    
  // Group in-stock items by store
  const inStockByStore = inStockItems.reduce((acc, item) => {
    const storeId = item.store.id;
    if (!acc[storeId]) {
      acc[storeId] = {
        store: item.store,
        items: []
      };
    }
    acc[storeId].items.push(item);
    return acc;
  }, {} as Record<number, { store: Store, items: CartItem[] }>);
  
  // Group order items by chain
  const orderByChain = orderItems.reduce((acc, item) => {
    const chain = item.store.chainAffiliation || 'Other';
    if (!acc[chain]) {
      acc[chain] = {
        chain,
        items: []
      };
    }
    acc[chain].items.push(item);
    return acc;
  }, {} as Record<string, { chain: string, items: CartItem[] }>);

  if (itemCount === 0) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex justify-between items-center mb-4">
              <Link href="/">
                <Button variant="outline" size="sm" className="gap-2">
                  <ArrowLeft className="h-4 w-4" /> 
                  <span className="hidden sm:inline">Back to Store</span>
                  <span className="sm:hidden">Back</span>
                </Button>
              </Link>
              <Link href="/" className="block sm:hidden">
                <img src="/lokaliser-logo.png" alt="Lokaliser" className="h-8" />
              </Link>
            </div>
            <div className="flex flex-col items-center">
              <Link href="/" className="hidden sm:block">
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
                <ArrowLeft className="h-4 w-4" /> 
                <span className="hidden sm:inline">Back to Store</span>
                <span className="sm:hidden">Back</span>
              </Button>
            </Link>
            <Link href="/" className="block sm:hidden">
              <img src="/lokaliser-logo.png" alt="Lokaliser" className="h-8" />
            </Link>
          </div>
          <div className="flex flex-col items-center">
            <Link href="/" className="hidden sm:block">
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
              {inStockItems.length > 0 && (
                <div className="mb-8">
                  <div className="flex items-center mb-4">
                    <ShoppingBag className="h-5 w-5 mr-2" />
                    <h3 className="text-lg font-medium">In Stock Items (Click & Collect)</h3>
                  </div>
                  
                  {/* Group by store */}
                  {Object.values(inStockByStore).map(storeGroup => (
                    <div key={storeGroup.store.id} className="mb-6 border rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        {(() => {
                          const LogoComponent = getStoreLogo(storeGroup.store.chainAffiliation);
                          return <LogoComponent className="h-8 w-8 p-1 mr-2" />;
                        })()}
                        <h4 className="font-medium">{storeGroup.store.name}</h4>
                      </div>
                      
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Product</TableHead>
                              <TableHead className="hidden sm:table-cell">Quantity</TableHead>
                              <TableHead className="sm:hidden">Qty</TableHead>
                              <TableHead className="w-10"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {storeGroup.items.map((item) => (
                              <TableRow key={`${item.product.id}-${item.store.id}`}>
                                <TableCell className="font-medium">
                                  <div className="flex items-center gap-2 sm:gap-4">
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-md border bg-white p-2">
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
                                      <div className="font-medium text-sm sm:text-base">{item.product.name}</div>
                                      <div className="text-xs text-muted-foreground">{item.product.articleNumber}</div>
                                    </div>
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
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      
                      <div className="flex justify-end mt-3">
                        <Button className="gap-2" size="sm" onClick={() => alert(`Click & Collect order initiated for ${storeGroup.store.name}`)}>
                          <ShoppingBag className="h-4 w-4" />
                          Click & Collect from {storeGroup.store.name}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {orderItems.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center mb-4">
                    <Truck className="h-5 w-5 mr-2" />
                    <h3 className="text-lg font-medium">Order Items (Electronic Delivery Integration)</h3>
                  </div>
                  
                  {/* Group by chain */}
                  {Object.values(orderByChain).map(chainGroup => (
                    <div key={chainGroup.chain} className="mb-6 border rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        {chainGroup.chain !== 'Other' && (() => {
                          const LogoComponent = getStoreLogo(chainGroup.chain);
                          return <LogoComponent className="h-8 w-8 p-1 mr-2" />;
                        })()}
                        <h4 className="font-medium">{chainGroup.chain}</h4>
                      </div>
                      
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Product</TableHead>
                              <TableHead className="hidden md:table-cell">Store</TableHead>
                              <TableHead className="hidden sm:table-cell">Quantity</TableHead>
                              <TableHead className="sm:hidden">Qty</TableHead>
                              <TableHead className="w-10"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {chainGroup.items.map((item) => (
                              <TableRow key={`${item.product.id}-${item.store.id}`}>
                                <TableCell className="font-medium">
                                  <div className="flex items-center gap-2 sm:gap-4">
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-md border bg-white p-2">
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
                                      <div className="font-medium text-sm sm:text-base">{item.product.name}</div>
                                      <div className="text-xs text-muted-foreground">{item.product.articleNumber}</div>
                                      <div className="text-xs text-muted-foreground md:hidden mt-1">{item.store.name}</div>
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell className="hidden md:table-cell">
                                  <div className="flex items-center gap-2">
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
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      
                      <div className="flex justify-end mt-3">
                        <Button className="gap-2" size="sm" variant="outline" onClick={() => alert(`EDI order initiated for ${chainGroup.chain}`)}>
                          <Factory className="h-4 w-4" />
                          EDI Order for {chainGroup.chain}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              <Separator className="my-6" />
              
              <div className="flex justify-start mt-6 items-center">
                <Link href="/">
                  <Button variant="outline" className="gap-2">
                    <ArrowLeft className="h-4 w-4" />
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