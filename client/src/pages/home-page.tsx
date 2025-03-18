import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Store, Product, Inventory } from "@shared/schema";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UnifiedSearch } from "@/components/ui/unified-search";
import { StoreHeatMap } from "@/components/ui/store-heat-map";
import { Loader2 } from "lucide-react";
import { getStoreLogo } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react"; // Add this import for the X icon

// Add the mock function back at the top of the file
export function getMockInventoryStatus(storeId: number, productId: number): "in_store" | "in_warehouse" | "not_in_stock" {
  // Use a deterministic approach based on store and product IDs
  const sum = storeId + productId;
  if (sum % 3 === 0) return "in_store";
  if (sum % 3 === 1) return "in_warehouse";
  return "not_in_stock";
}

const hasProductAvailable = (store: Store, product: Product): boolean => {
  return getMockInventoryStatus(store.id, product.id) !== "not_in_stock";
};

// Update the getInventoryStatus function to use real data
const getInventoryStatus = (status: string | undefined) => {
  switch (status) {
    case "in_store":
      return <Badge className="bg-green-500">In Stock</Badge>;
    case "in_warehouse":
      return <Badge variant="outline" className="border-blue-500 text-blue-500">Order</Badge>;
    case "not_in_stock":
    default:
      return <Badge variant="destructive">N/A</Badge>;
  }
};

const ProductImage = ({ product }: { product: Product }) => {
  return (
    <div className="relative w-full h-28">
      <img
        src={product.imageUrl}
        alt={product.name}
        className="w-full h-full object-contain rounded-lg border bg-white p-2"
        onError={(e) => {
          const target = e.target as HTMLImageElement;
          console.log('Product image failed to load:', {
            product: product.name,
            articleNumber: product.articleNumber,
            attemptedUrl: product.imageUrl,
            failedSrc: target.src
          });
          // Try with absolute path
          if (!target.src.startsWith(window.location.origin)) {
            target.src = `${window.location.origin}${product.imageUrl}`;
          } else {
            target.src = "https://placehold.co/400x400?text=No+Image";
          }
        }}
      />
    </div>
  );
};

export default function HomePage() {
  const { user } = useAuth();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);

  const { data: stores, isLoading: loadingStores } = useQuery<Store[]>({
    queryKey: ["/api/stores"],
  });

  const { data: products, isLoading: loadingProducts } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  // Add query for product inventory when a product is selected
  const { data: productInventory } = useQuery({
    queryKey: ["/api/inventory/product", selectedProduct?.id],
    enabled: !!selectedProduct?.id, // Only run query when we have a valid product ID
  });


  const getStoreInventoryStatus = (store: Store, product: Product) => {
    return getMockInventoryStatus(store.id, product.id);
  };

  if (loadingStores || loadingProducts) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-end mb-4">
            {user?.isAdmin ? (
              <Link href="/admin">
                <Button variant="outline" size="sm">Admin Dashboard</Button>
              </Link>
            ) : (
              <Link href="/auth">
                <Button variant="outline" size="sm">Login</Button>
              </Link>
            )}
          </div>
          <div className="flex flex-col items-center">
            <img
              src="/lokaliser-logo.png"
              alt="Lokaliser"
              className="h-12 mb-4"
            />
            <p className="text-muted-foreground text-sm mb-6">
              Search for construction materials and stores
            </p>
            {stores && products && (
              <div className="w-full max-w-lg">
                <UnifiedSearch
                  stores={stores}
                  products={products}
                  onStoreSelect={setSelectedStore}
                  onProductSelect={setSelectedProduct}
                  selectedProduct={selectedProduct}
                />
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          {(selectedProduct || selectedStore) && stores && stores.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Store Map</CardTitle>
                <CardDescription>
                  {selectedProduct ?
                    `View availability for ${selectedProduct.name} across all stores` :
                    `View store location${selectedStore ? '' : 's'}`
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <StoreHeatMap
                  stores={stores}
                  product={selectedProduct}
                  selectedStore={selectedStore}
                  productInventory={productInventory}
                />
              </CardContent>
            </Card>
          )}

          <div className="space-y-4">
            {selectedStore ? (
              <Card key={selectedStore.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {(() => {
                        const LogoComponent = getStoreLogo(selectedStore.chainAffiliation);
                        return <LogoComponent className="h-12 w-12 p-1" />;
                      })()}
                      <div>
                        <CardTitle>{selectedStore.name}</CardTitle>
                        <CardDescription>{selectedStore.city}</CardDescription>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSelectedStore(null)}
                      title="Show all stores"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        {selectedStore.streetAddress}, {selectedStore.postalCode}
                      </p>
                      <p className="text-sm">
                        <strong>Opening Hours:</strong> {selectedStore.openingHours}
                      </p>
                      <p className="text-sm">
                        <strong>Phone:</strong> {selectedStore.phone}
                      </p>
                    </div>
                    {selectedProduct && (
                      <div>
                        <h4 className="font-medium mb-2">Selected Product Availability</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div className="space-y-2">
                            {selectedProduct.imageUrl ? (
                              <ProductImage product={selectedProduct} />
                            ) : (
                              <div className="w-full h-28 bg-muted rounded-lg border flex items-center justify-center">
                                <span className="text-muted-foreground">No image available</span>
                              </div>
                            )}
                            {selectedProduct.description && (
                              <p className="text-sm text-muted-foreground">
                                {selectedProduct.description}
                              </p>
                            )}
                          </div>
                          <div>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Product</TableHead>
                                  <TableHead>Category</TableHead>
                                  <TableHead>Status</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                <TableRow>
                                  <TableCell className="font-medium">
                                    {selectedProduct.name}
                                  </TableCell>
                                  <TableCell>{selectedProduct.category}</TableCell>
                                  <TableCell>
                                    {getInventoryStatus(getStoreInventoryStatus(selectedStore, selectedProduct))}
                                  </TableCell>
                                </TableRow>
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : (
              stores?.filter(store => !selectedProduct || hasProductAvailable(store, selectedProduct))
                .map((store) => (
                  <Card key={store.id}>
                    <CardHeader>
                      <div className="flex items-center gap-4">
                        {(() => {
                          const LogoComponent = getStoreLogo(store.chainAffiliation);
                          return <LogoComponent className="h-12 w-12 p-1" />;
                        })()}
                        <div>
                          <CardTitle>{store.name}</CardTitle>
                          <CardDescription>{store.city}</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <p className="text-sm text-muted-foreground">
                            {store.streetAddress}, {store.postalCode}
                          </p>
                          <p className="text-sm">
                            <strong>Opening Hours:</strong> {store.openingHours}
                          </p>
                          <p className="text-sm">
                            <strong>Phone:</strong> {store.phone}
                          </p>
                          {store.chainAffiliation && (
                            <p className="text-sm">
                              <strong>Chain:</strong> {store.chainAffiliation}
                            </p>
                          )}
                        </div>
                        {selectedProduct && (
                          <div>
                            <h4 className="font-medium mb-2">Selected Product Availability</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                              <div className="space-y-2">
                                {selectedProduct.imageUrl ? (
                                  <ProductImage product={selectedProduct} />
                                ) : (
                                  <div className="w-full h-28 bg-muted rounded-lg border flex items-center justify-center">
                                    <span className="text-muted-foreground">No image available</span>
                                  </div>
                                )}
                                {selectedProduct.description && (
                                  <p className="text-sm text-muted-foreground">
                                    {selectedProduct.description}
                                  </p>
                                )}
                              </div>
                              <div>
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead>Product</TableHead>
                                      <TableHead>Category</TableHead>
                                      <TableHead>Status</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    <TableRow>
                                      <TableCell className="font-medium">
                                        {selectedProduct.name}
                                      </TableCell>
                                      <TableCell>{selectedProduct.category}</TableCell>
                                      <TableCell>
                                        {getInventoryStatus(getStoreInventoryStatus(store, selectedProduct))}
                                      </TableCell>
                                    </TableRow>
                                  </TableBody>
                                </Table>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}