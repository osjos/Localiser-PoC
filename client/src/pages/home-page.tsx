import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Store, Product, Inventory } from "@shared/schema";
import { Link } from "wouter";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Store as StoreIcon, Package, Search } from "lucide-react";
import { StoreHeatMap } from "@/components/ui/store-heat-map";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Mock function to get consistent inventory status based on store and product IDs
export function getMockInventoryStatus(storeId: number, productId: number): "in_store" | "in_warehouse" | "not_in_stock" {
  // Use a deterministic approach based on store and product IDs
  const sum = storeId + productId;
  if (sum % 3 === 0) return "in_store";
  if (sum % 3 === 1) return "in_warehouse";
  return "not_in_stock";
}

export default function HomePage() {
  const { user } = useAuth();
  const [storeSearch, setStoreSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const { data: stores, isLoading: loadingStores } = useQuery<Store[]>({
    queryKey: ["/api/stores"],
  });

  const { data: products, isLoading: loadingProducts } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const getInventoryStatus = (status: string) => {
    switch (status) {
      case "in_store":
        return <Badge className="bg-green-500">In Store</Badge>;
      case "in_warehouse":
        return <Badge variant="outline" className="border-blue-500 text-blue-500">In Warehouse</Badge>;
      case "not_in_stock":
        return <Badge variant="destructive">Not In Stock</Badge>;
      default:
        return null;
    }
  };

  const filteredStores = stores?.filter(
    (store) =>
      (store.name?.toLowerCase() || "").includes(storeSearch.toLowerCase()) ||
      (store.city?.toLowerCase() || "").includes(storeSearch.toLowerCase())
  );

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
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img
              src="/lokaliser-logo.png"
              alt="Lokaliser"
              className="h-8"
            />
          </div>
          {user?.isAdmin ? (
            <Link href="/admin">
              <Button variant="outline">Admin Dashboard</Button>
            </Link>
          ) : (
            <Link href="/auth">
              <Button variant="outline">Login</Button>
            </Link>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          <div className="space-y-4">
            <h2 className="text-3xl font-bold text-center">
              Find Construction Materials
            </h2>
            <p className="text-muted-foreground text-center">
              Search for stores and check product availability across Sweden
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Product Search</CardTitle>
              <CardDescription>
                Select a product to view its availability across stores
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                value={selectedProduct?.id?.toString() || ""}
                onValueChange={(value) => {
                  const product = products?.find(p => p.id.toString() === value);
                  setSelectedProduct(product || null);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products?.map((product) => (
                    <SelectItem key={product.id} value={product.id.toString()}>
                      {product.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {selectedProduct && stores && stores.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Availability Map</CardTitle>
                    <CardDescription>
                      View availability for {selectedProduct.name} across all stores
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <StoreHeatMap stores={stores} product={selectedProduct} />
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Store Search</CardTitle>
              <CardDescription>
                Find stores by name or city
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Input
                placeholder="Search stores..."
                value={storeSearch}
                onChange={(e) => setStoreSearch(e.target.value)}
              />
            </CardContent>
          </Card>

          <div className="space-y-4">
            {filteredStores?.map((store) => (
              <Card key={store.id}>
                <CardHeader>
                  <CardTitle>{store.name}</CardTitle>
                  <CardDescription>{store.city}</CardDescription>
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
                    </div>

                    {selectedProduct && (
                      <div>
                        <h4 className="font-medium mb-2">Selected Product Availability</h4>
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
                                {getInventoryStatus(getMockInventoryStatus(store.id, selectedProduct.id))}
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}