"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { StoreProduct } from "@/app/types/product";

type CartItem = {
  product: StoreProduct;
  quantity: number;
};

type StorefrontContextValue = {
  cartItems: CartItem[];
  products: StoreProduct[];
  isCatalogLoaded: boolean;
  productSearch: string;
  isCartReady: boolean;
  pendingProductIds: string[];
  cartNotice: string;
  completeCheckout: (productStocks: Array<{ id: string; stock: number }>) => void;
  addToCart: (product: StoreProduct) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  setCartQuantity: (productId: string, quantity: number) => Promise<void>;
  setProducts: (products: StoreProduct[]) => void;
  setCatalogLoaded: (loaded: boolean) => void;
  setProductSearch: (query: string) => void;
};

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function StorefrontProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [isCatalogLoaded, setCatalogLoaded] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [isCartReady, setIsCartReady] = useState(false);
  const [pendingProductIds, setPendingProductIds] = useState<string[]>([]);
  const [cartNotice, setCartNotice] = useState("");
  const pendingProductIdsRef = useRef(new Set<string>());

  useEffect(() => {
    let active = true;

    async function loadReservations() {
      try {
        const response = await fetch("/api/cart/reservations", {
          cache: "no-store",
        });
        const result = (await response.json()) as {
          error?: string;
          reservations?: CartItem[];
        };
        if (!response.ok) {
          throw new Error(result.error ?? "No se pudo cargar el carrito.");
        }
        if (active) setCartItems(result.reservations ?? []);
      } catch (error) {
        console.error("No se pudo cargar el carrito:", error);
        if (active) {
          setCartNotice(
            error instanceof Error
              ? error.message
              : "No se pudo cargar el carrito.",
          );
        }
      } finally {
        if (active) setIsCartReady(true);
      }
    }

    void loadReservations();
    return () => {
      active = false;
    };
  }, []);

  const changeReservation = useCallback(
    async (
      productId: string,
      operation: "add" | "decrease" | "remove",
    ) => {
      if (pendingProductIdsRef.current.has(productId)) return;
      pendingProductIdsRef.current.add(productId);
      setPendingProductIds((current) => [...current, productId]);
      setCartNotice("");
      try {
        const response = await fetch("/api/cart/reservations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, operation }),
        });
        const result = (await response.json()) as {
          error?: string;
          product?: StoreProduct;
          reservation?: { quantity: number } | null;
        };
        const updatedProduct = result.product;

        if (updatedProduct) {
          setProducts((current) =>
            current.map((product) =>
              product.id === productId
                ? { ...product, stock: updatedProduct.stock }
                : product,
            ),
          );
          setCartItems((current) =>
            current.map((item) =>
              item.product.id === productId
                ? { ...item, product: updatedProduct }
                : item,
            ),
          );
        }
        if (!response.ok) {
          if (response.status === 409 && updatedProduct) {
            setCartItems((current) => {
              const otherItems = current.filter(
                (item) => item.product.id !== productId,
              );
              return result.reservation
                ? [
                    ...otherItems,
                    {
                      product: updatedProduct,
                      quantity: result.reservation.quantity,
                    },
                  ]
                : otherItems;
            });
          }
          setCartNotice(result.error ?? "No se pudo actualizar el carrito.");
          return;
        }

        setCartItems((current) => {
          const otherItems = current.filter(
            (item) => item.product.id !== productId,
          );
          return result.reservation && updatedProduct
            ? [
                ...otherItems,
                {
                  product: updatedProduct,
                  quantity: result.reservation.quantity,
                },
              ]
            : otherItems;
        });
      } catch (error) {
        console.error("No se pudo actualizar la reserva del carrito:", error);
        setCartNotice("No se pudo conectar para actualizar el carrito.");
      } finally {
        pendingProductIdsRef.current.delete(productId);
        setPendingProductIds((current) =>
          current.filter((id) => id !== productId),
        );
      }
    },
    [],
  );

  const addToCart = useCallback(
    (product: StoreProduct) => changeReservation(product.id, "add"),
    [changeReservation],
  );

  const removeFromCart = useCallback(
    (productId: string) => changeReservation(productId, "remove"),
    [changeReservation],
  );

  const setCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      const currentQuantity =
        cartItems.find((item) => item.product.id === productId)?.quantity ?? 0;
      if (quantity === currentQuantity) return Promise.resolve();

      const operation = quantity < currentQuantity ? "decrease" : "add";
      return changeReservation(productId, operation);
    },
    [cartItems, changeReservation],
  );

  const completeCheckout = useCallback(
    (productStocks: Array<{ id: string; stock: number }>) => {
      const stockByProductId = new Map(
        productStocks.map(({ id, stock }) => [id, stock]),
      );
      setProducts((current) =>
        current.map((product) => {
          const stock = stockByProductId.get(product.id);
          return stock === undefined ? product : { ...product, stock };
        }),
      );
      setCartItems([]);
      setCartNotice("");
    },
    [],
  );

  const contextValue = useMemo(
    () => ({
      cartItems,
      products,
      isCatalogLoaded,
      productSearch,
      isCartReady,
      pendingProductIds,
      cartNotice,
      completeCheckout,
      addToCart,
      removeFromCart,
      setCartQuantity,
      setProducts,
      setCatalogLoaded,
      setProductSearch,
    }),
    [
      addToCart,
      cartItems,
      cartNotice,
      completeCheckout,
      isCatalogLoaded,
      isCartReady,
      pendingProductIds,
      productSearch,
      products,
      removeFromCart,
      setCartQuantity,
      setCatalogLoaded,
      setProducts,
    ],
  );

  return (
    <StorefrontContext.Provider value={contextValue}>
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const context = useContext(StorefrontContext);
  if (!context) {
    throw new Error("useStorefront debe usarse dentro de StorefrontProvider.");
  }
  return context;
}
