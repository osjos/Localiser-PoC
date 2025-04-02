import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { Product, Store } from '@shared/schema';

export type CartItem = {
  product: Product;
  store: Store;
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  addItem: (product: Product, store: Store) => void;
  removeItem: (productId: number, storeId: number) => void;
  updateQuantity: (productId: number, storeId: number, quantity: number) => void;
  clearCart: () => void;
  getItemsCount: () => number;
  getCartTotal: () => number;
};

export const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  // Load cart from localStorage when component mounts
  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        setItems(JSON.parse(savedCart));
      } catch (e) {
        console.error('Failed to parse cart from localStorage:', e);
      }
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items));
  }, [items]);

  const addItem = (product: Product, store: Store) => {
    setItems(currentItems => {
      // Check if the item is already in the cart
      const existingItemIndex = currentItems.findIndex(
        item => item.product.id === product.id && item.store.id === store.id
      );

      if (existingItemIndex >= 0) {
        // Item exists, update quantity
        const updatedItems = [...currentItems];
        updatedItems[existingItemIndex] = {
          ...updatedItems[existingItemIndex],
          quantity: updatedItems[existingItemIndex].quantity + 1
        };
        return updatedItems;
      } else {
        // New item, add to cart
        return [...currentItems, { product, store, quantity: 1 }];
      }
    });
  };

  const removeItem = (productId: number, storeId: number) => {
    setItems(currentItems => 
      currentItems.filter(
        item => !(item.product.id === productId && item.store.id === storeId)
      )
    );
  };

  const updateQuantity = (productId: number, storeId: number, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId, storeId);
      return;
    }

    setItems(currentItems => 
      currentItems.map(item => 
        item.product.id === productId && item.store.id === storeId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const getItemsCount = () => {
    return items.reduce((total, item) => total + item.quantity, 0);
  };

  const getCartTotal = () => {
    // If products had prices, we would calculate the total here
    return items.length;
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        getItemsCount,
        getCartTotal
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}