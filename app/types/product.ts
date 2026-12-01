export type StoreProduct = {
  id: string;
  name: string;
  description: string;
  priceClp: number;
  stock: number;
  imageUrl: string | null;
};

export type AdminProduct = StoreProduct & {
  costClp: number;
  createdAt: string;
};
