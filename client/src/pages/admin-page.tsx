import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Store, Product, Inventory } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, LogOut } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Link } from "wouter";

const ExcelUpload = () => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('Preparing to upload file:', {
      name: file.name,
      type: file.type,
      size: file.size
    });

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/stores/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include', // Include cookies for auth
      });

      if (!response.ok) {
        throw new Error(`Upload failed with status ${response.status}`);
      }

      const data = await response.json();
      console.log('Upload response:', data);

      if (data.errors?.length) {
        console.error('Upload completed with errors:', data.errors);
        toast({
          variant: "destructive",
          title: "Upload failed",
          description: `Failed to import some stores. ${data.errors[0]}`,
        });
      } else {
        console.log(`Successfully imported ${data.imported} stores`);
        toast({
          title: "Upload successful",
          description: `Successfully imported ${data.imported} stores`,
        });
        queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      }
    } catch (error) {
      console.error('Failed to upload Excel file:', error);
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: "Failed to upload Excel file. Please try again.",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />
      <Button
        onClick={handleUploadClick}
        disabled={isUploading}
      >
        {isUploading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Uploading...
          </>
        ) : (
          'Upload Excel'
        )}
      </Button>
    </div>
  );
};

const ProductExcelUpload = () => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await apiRequest("POST", "/api/products/upload", formData);
      console.log('Upload response:', response);

      if (response.errors?.length) {
        console.error('Upload completed with errors:', response.errors);
        toast({
          variant: "destructive",
          title: "Upload failed",
          description: `Failed to import some products. ${response.errors[0]}`,
        });
      } else {
        console.log(`Successfully imported ${response.imported} products`);
        toast({
          title: "Upload successful",
          description: `Successfully imported ${response.imported} products`,
        });
      }

      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
    } catch (error) {
      console.error('Failed to upload Excel file:', error);
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: "Failed to upload Excel file. Please try again.",
      });
    } finally {
      setIsUploading(false);
      // Reset the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />
      <Button
        onClick={handleUploadClick}
        disabled={isUploading}
      >
        {isUploading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Uploading...
          </>
        ) : (
          'Upload Excel'
        )}
      </Button>
    </div>
  );
};

const StoreLogoUpload = ({ store, onSuccess }: { store: Store; onSuccess: () => void }) => {
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      await apiRequest("POST", `/api/store/${store.id}/logo`, formData);
      onSuccess();
    } catch (error) {
      console.error('Failed to upload logo:', error);
    }
  };

  return (
    <div className="flex items-center gap-2 mt-4">
      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        style={{ display: 'none' }}
        id={`store-logo-upload-${store.id}`}
      />
      <label htmlFor={`store-logo-upload-${store.id}`}>
        <span className="cursor-pointer">
          <Button variant="outline" size="sm">Upload Logo</Button>
        </span>
      </label>
    </div>
  );
};

export default function AdminPage() {
  const { user, logoutMutation } = useAuth();
  const [selectedStore, setSelectedStore] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("not_in_stock");
  const { toast } = useToast();

  const { data: stores, isLoading: loadingStores } = useQuery<Store[]>({
    queryKey: ["/api/stores"],
  });

  const { data: products, isLoading: loadingProducts } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const deleteStoreMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/stores/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
    },
  });

  const updateInventoryMutation = useMutation({
    mutationFn: async (data: {
      storeId: number;
      productId: number;
      status: string;
    }) => {
      await apiRequest("POST", "/api/inventory/bulk", {
        updates: [{
          ...data,
          stockLevel: 0,
        }],
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
    },
  });

  const handleInventoryUpdate = () => {
    if (!selectedStore || !selectedProduct) return;

    updateInventoryMutation.mutate({
      storeId: selectedStore,
      productId: selectedProduct,
      status: selectedStatus,
    });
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
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img
              src="/lokaliser-logo.png"
              alt="Lokaliser"
              className="h-8"
            />
          </div>
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="outline">View Site</Button>
            </Link>
            <Button
              variant="ghost"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
            >
              {logoutMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              <span className="ml-2">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Dashboard</CardTitle>
            <CardDescription>
              Manage stores, products, and inventory
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="stores">
              <TabsList>
                <TabsTrigger value="stores">Stores</TabsTrigger>
                <TabsTrigger value="products">Products</TabsTrigger>
                <TabsTrigger value="inventory">Inventory</TabsTrigger>
              </TabsList>

              <TabsContent value="stores" className="space-y-4">
                <div className="flex justify-between items-center">
                  <Button>Add Store</Button>
                  <ExcelUpload />
                </div>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stores?.map((store) => (
                        <TableRow key={store.id} className="group">
                          <TableCell colSpan={4} className="p-0">
                            <Accordion type="single" collapsible>
                              <AccordionItem value={store.id.toString()} className="border-0">
                                <AccordionTrigger className="px-4 py-3 hover:no-underline">
                                  <div className="flex flex-1 items-center">
                                    <div className="w-1/4">{store.name}</div>
                                    <div className="w-1/4">{store.city}, {store.streetAddress}</div>
                                    <div className="w-1/4">{store.phone}</div>
                                    <div className="w-1/4 flex justify-end">
                                      <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          deleteStoreMutation.mutate(store.id);
                                        }}
                                        disabled={deleteStoreMutation.isPending}
                                      >
                                        Delete
                                      </Button>
                                    </div>
                                  </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-4 py-2 bg-muted/50">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <h4 className="font-medium mb-2">Store Details</h4>
                                      <div className="space-y-1 text-sm">
                                        <p><strong>Full Address:</strong> {store.streetAddress}, {store.postalCode} {store.city}</p>
                                        <p><strong>Opening Hours:</strong> {store.openingHours}</p>
                                        <p><strong>Chain Affiliation:</strong> {store.chainAffiliation || 'Independent'}</p>
                                        <p><strong>For Professionals:</strong> {store.isForProfessionals ? 'Yes' : 'No'}</p>
                                        <p>
                                          <strong>Product Categories:</strong>{' '}
                                          {store.productCategories && store.productCategories.length > 0 
                                            ? store.productCategories.join(', ') 
                                            : 'All categories'}
                                        </p>
                                      </div>

                                      <div className="mt-4">
                                        <StoreLogoUpload
                                          store={store}
                                          onSuccess={() => {
                                            queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
                                          }}
                                        />
                                      </div>
                                    </div>
                                    <div>
                                      <h4 className="font-medium mb-2">Location</h4>
                                      <div className="space-y-1 text-sm">
                                        <p><strong>Latitude:</strong> {store.latitude}</p>
                                        <p><strong>Longitude:</strong> {store.longitude}</p>
                                      </div>
                                    </div>
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                            </Accordion>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              <TabsContent value="products" className="space-y-4">
                <div className="flex justify-between items-center">
                  <Button>Add Product</Button>
                  <ProductExcelUpload />
                </div>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Article Number</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Image</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {products?.map((product) => (
                        <TableRow key={product.id}>
                          <TableCell>{product.articleNumber}</TableCell>
                          <TableCell className="font-medium">{product.name}</TableCell>
                          <TableCell>
                            {product.imageUrl && (
                              <div className="relative w-24 h-24">
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  className="w-full h-full object-cover rounded"
                                  onError={(e) => {
                                    console.log('Image failed to load:', product.imageUrl);
                                    const target = e.target as HTMLImageElement;
                                    target.src = "https://placehold.co/400x400?text=No+Image";
                                  }}
                                />
                              </div>
                            )}
                            {!product.imageUrl && <div>No Image Available</div>}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => deleteProductMutation.mutate(product.id)}
                              disabled={deleteProductMutation.isPending}
                            >
                              Delete
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              <TabsContent value="inventory" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Update Inventory Status</CardTitle>
                    <CardDescription>
                      Set the stock status for products across stores
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-2 block">Store</label>
                          <Select value={selectedStore?.toString()} onValueChange={(value) => setSelectedStore(parseInt(value))}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a store" />
                            </SelectTrigger>
                            <SelectContent>
                              {stores?.map((store) => (
                                <SelectItem key={store.id} value={store.id.toString()}>
                                  {store.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-2 block">Product</label>
                          <Select value={selectedProduct?.toString()} onValueChange={(value) => setSelectedProduct(parseInt(value))}>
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
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-2 block">Status</label>
                          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="in_store">In Stock</SelectItem>
                              <SelectItem value="in_warehouse">Order</SelectItem>
                              <SelectItem value="not_in_stock">N/A</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Button
                        onClick={handleInventoryUpdate}
                        disabled={!selectedStore || !selectedProduct || updateInventoryMutation.isPending}
                      >
                        {updateInventoryMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : null}
                        Update Inventory
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}