import type { Catalog } from "@/types/store";

const neighborhood = process.env.NEXT_PUBLIC_NEIGHBORHOOD || "Bahria Town Phase 7";
const city = process.env.NEXT_PUBLIC_CITY || "Gilgit";

export const seedCatalog: Catalog = {
  products: [],
  zones: [
    { id: "pickup", name: "Self-Pickup", fee: 0, active: true },
    { id: "bahria", name: "Bahria Town Phase 7", fee: 250, active: true },
    { id: "dha", name: "DHA Phase 2", fee: 350, active: true },
  ],
  settings: {
    isOpen: true,
    statusMessage: "Taking orders for tomorrow",
    closedMessage: "Orders are temporarily paused. Please check back soon.",
    announcement: "",
    leadTime: "Custom cakes need 24 hours' notice. Fresh meals are prepared to order.",
    phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE || "923236309543",
    address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || `${neighborhood}, ${city}, Pakistan`,
    freeDeliveryThreshold: 0,
  },
};
