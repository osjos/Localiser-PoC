import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Store, Product, Inventory } from "@shared/schema";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Link } from "wouter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Store as StoreIcon, Package } from "lucide-react";
import { StoreMap } from "@/components/ui/store-map";
import { StoreHeatMap } from "@/components/ui/store-heat-map";

export default function HomePage() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");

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

  if (loadingStores || loadingProducts) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  const filteredStores = stores?.filter(
    (store) =>
      store.name.toLowerCase().includes(search.toLowerCase()) ||
      store.city.toLowerCase().includes(search.toLowerCase())
  );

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

          {stores && stores.length > 0 && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Store Locations</CardTitle>
                <CardDescription>
                  View all store locations and inventory levels
                </CardDescription>
              </CardHeader>
              <CardContent>
                <StoreHeatMap stores={stores} />
              </CardContent>
            </Card>
          )}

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
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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

                    <div>
                      <h4 className="font-medium mb-2">Available Products</h4>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Product</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {products?.map((product) => (
                            <TableRow key={product.id}>
                              <TableCell className="font-medium">
                                {product.name}
                              </TableCell>
                              <TableCell>{product.category}</TableCell>
                              <TableCell>
                                {/* For now, hardcoded status - will be replaced with actual inventory data */}
                                {getInventoryStatus("in_store")}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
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