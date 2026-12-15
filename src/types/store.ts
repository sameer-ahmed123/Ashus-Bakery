export interface ProductVariant {
  id: string;
  label: string;
  price: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  images: string[];
  imageUrl?: string;
  variants: ProductVariant[];
  optionsLabel?: string;
  options?: string[];
  allowCustomNote: boolean;
  customNoteLabel?: string;
  prepTimeNotice?: string;
  badge?: string;
  inStock: boolean;
  isFeatured?: boolean;
}
export type DeliveryZone = { id: string; name: string; fee: number; active: boolean };
export type StoreSettings = {
  isOpen: boolean;
  statusMessage: string;
  closedMessage: string;
  announcement: string;
  leadTime: string;
  phone: string;
  address: string;
  freeDeliveryThreshold?: number;
  heroImageUrl?: string;
};
export type Catalog = {
  products: Product[];
  zones: DeliveryZone[];
  settings: StoreSettings;
};
export type CartItem = {
  key: string;
  productId: string;
  name: string;
  imageUrl: string;
  variantId: string;
  variantLabel: string;
  optionLabel?: string;
  option?: string;
  note?: string;
  unitPrice: number;
  quantity: number;
};

export type PaymentMethod = "Cash on Delivery (COD)" | "Bank Transfer / RAAST" | "EasyPaisa / JazzCash";
