import { seedCatalog } from "@/data/menu";
import { getFirebaseDatabase } from "@/lib/firebase-admin";
import { getProductImages } from "@/lib/product-images";
import { keepSingleFeatured } from "@/lib/product-features";
import type { Catalog, DeliveryZone, Product, StoreSettings } from "@/types/store";

const paths = {
  menu: "bakery/menu",
  zones: "bakery/zones",
  settings: "bakery/settings",
} as const;

async function readOrSeed<T>(path: string, fallback: T): Promise<T> {
  const database = getFirebaseDatabase();
  if (!database) return structuredClone(fallback);

  const snapshot = await database.ref(path).get();
  return snapshot.exists() ? snapshot.val() as T : structuredClone(fallback);
}

function requireDatabase() {
  const database = getFirebaseDatabase();
  if (!database) throw new Error("Configure Firebase Realtime Database credentials to save admin changes.");
  return database;
}

export async function getCatalog(): Promise<Catalog> {
  const [storedProducts, zones, storedSettings] = await Promise.all([
    readOrSeed(paths.menu, seedCatalog.products),
    readOrSeed(paths.zones, seedCatalog.zones),
    readOrSeed(paths.settings, seedCatalog.settings),
  ]);
  const products = keepSingleFeatured(storedProducts).map((product) => ({
    ...product,
    images: getProductImages(product),
  }));
  const settings = {
    ...seedCatalog.settings,
    ...storedSettings,
    freeDeliveryThreshold: Number.isFinite(storedSettings.freeDeliveryThreshold) ? storedSettings.freeDeliveryThreshold : 0,
  };
  return { products, zones, settings };
}

export async function updateProduct(product: Product): Promise<void> {
  const reference = requireDatabase().ref(paths.menu);
  await reference.transaction((current: Product[] | null) => {
    const products = keepSingleFeatured(Array.isArray(current) ? current : structuredClone(seedCatalog.products));
    const index = products.findIndex((item) => item.id === product.id);
    if (index < 0) products.push(product);
    else products[index] = product;
    return keepSingleFeatured(products, product.isFeatured ? product.id : undefined);
  });
}

export async function removeProduct(id: string): Promise<void> {
  const reference = requireDatabase().ref(paths.menu);
  await reference.transaction((current: Product[] | null) =>
    (Array.isArray(current) ? current : structuredClone(seedCatalog.products)).filter((item) => item.id !== id),
  );
}

export async function saveZones(zones: DeliveryZone[]): Promise<void> {
  await requireDatabase().ref(paths.zones).set(zones);
}

export async function saveSettings(settings: StoreSettings): Promise<void> {
  await requireDatabase().ref(paths.settings).set(settings);
}
