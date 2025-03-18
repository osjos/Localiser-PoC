import { useState, useEffect } from "react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Store, Product } from "@shared/schema";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasProductAvailable } from "@/lib/utils";

interface UnifiedSearchProps {
  stores: Store[];
  products: Product[];
  onStoreSelect: (store: Store) => void;
  onProductSelect: (product: Product) => void;
  selectedProduct: Product | null;
}

export function UnifiedSearch({
  stores,
  products,
  onStoreSelect,
  onProductSelect,
  selectedProduct,
}: UnifiedSearchProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Filter stores based on search term and product availability
  const filteredStores = stores?.filter((store) => {
    const matchesSearch = store.name.toLowerCase().includes(search.toLowerCase()) ||
                         store.city.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  }) || [];

  const filteredProducts = products?.filter(
    (product) =>
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      product.articleNumber.toString().includes(search.toLowerCase()) ||
      (product.category?.toLowerCase() || "").includes(search.toLowerCase())
  ) || [];

  return (
    <>
      <Button
        variant="outline"
        className="w-full justify-start text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <Search className="mr-2 h-4 w-4" />
        <span>Search stores and products... (⌘K)</span>
      </Button>
      <CommandDialog 
        open={open} 
        onOpenChange={setOpen}
        className="fixed inset-0 z-[9999] bg-background/80 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
      >
        <div className="fixed inset-0 z-[9999] overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="w-full max-w-xl rounded-lg bg-background shadow-xl">
              <CommandInput 
                placeholder="Search stores and products..."
                value={search}
                onValueChange={setSearch}
                className="border-none focus:ring-0"
              />
              <CommandList className="max-h-[300px] overflow-y-auto">
                <CommandEmpty>No results found.</CommandEmpty>
                {filteredProducts.length > 0 && (
                  <CommandGroup heading="Products">
                    {filteredProducts.map((product) => (
                      <CommandItem
                        key={product.id}
                        onSelect={() => {
                          onProductSelect(product);
                          setOpen(false);
                          setSearch("");
                        }}
                      >
                        <span>{product.name}</span>
                        {product.category && (
                          <span className="ml-2 text-muted-foreground">
                            in {product.category}
                          </span>
                        )}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {filteredStores.length > 0 && (
                  <CommandGroup heading="Stores">
                    {filteredStores.map((store) => (
                      <CommandItem
                        key={store.id}
                        onSelect={() => {
                          onStoreSelect(store);
                          setOpen(false);
                          setSearch("");
                        }}
                      >
                        <span>{store.name}</span>
                        <span className="ml-2 text-muted-foreground">
                          in {store.city}
                        </span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
              </CommandList>
            </div>
          </div>
        </div>
      </CommandDialog>
    </>
  );
}