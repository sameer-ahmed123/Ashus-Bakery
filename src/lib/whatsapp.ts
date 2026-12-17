import type { CartItem, PaymentMethod } from "@/types/store";

export type CustomerDetails = {
  name: string;
  phone: string;
  address: string;
  zone: string;
  deliveryDate: string;
  timeSlot: string;
  deliveryFee: number;
  paymentMethod: PaymentMethod;
};

export function generateWhatsAppOrderUrl(
  cart: CartItem[],
  customer: CustomerDetails,
  businessPhone: string,
): { url: string; reference: string; total: number } {
  const reference = `VX-${globalThis.crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const total = subtotal + customer.deliveryFee;
  const items = cart.map((item) =>
    `- ${item.quantity}x ${item.name} (${item.variantLabel}) — Rs. ${item.unitPrice * item.quantity}${item.option ? `\n  ${item.optionLabel || "Choice"}: ${item.option}` : ""}${item.note ? `\n  Instructions: "${item.note}"` : ""}`,
  );
  const text = [
    `*Order #${reference}*`,
    "",
    ...items,
    "",
    `*Subtotal:* Rs. ${subtotal}`,
    `*Delivery (${customer.zone}):* Rs. ${customer.deliveryFee}`,
    `*Total: Rs. ${total}*`,
    `*Payment Method:* ${customer.paymentMethod}`,
    "",
    `*Name:* ${customer.name}`,
    `*Phone:* ${customer.phone}`,
    ...(customer.address ? [`*Address:* ${customer.address}`] : []),
    `*Delivery:* ${customer.deliveryDate}, ${customer.timeSlot}`,
  ].join("\n");
  return {
    reference,
    total,
    url: `https://wa.me/${businessPhone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`,
  };
}

export function demo() {
  const result = generateWhatsAppOrderUrl(
    [{ key: "x", productId: "x", name: "Chicken Chow Mein", imageUrl: "", variantId: "single", variantLabel: "Single Serving", optionLabel: "Spice Level", option: "Spicy", note: "Extra sauce", unitPrice: 650, quantity: 1 }],
    { name: "A", phone: "1", address: "Street", zone: "Pickup", deliveryDate: "2026-12-16", timeSlot: "12-2", deliveryFee: 250, paymentMethod: "Cash on Delivery (COD)" },
    "923001234567",
  );
  const message = new URL(result.url).searchParams.get("text") || "";
  if (result.total !== 900 || !message.includes(`*Order #${result.reference}*`) ||
      !message.includes("Single Serving") || !message.includes("Spice Level: Spicy") ||
      !message.includes('Instructions: "Extra sauce"') || !message.includes("*Total: Rs. 900*") ||
      !message.includes("*Payment Method:* Cash on Delivery (COD)") ||
      !result.url.startsWith("https://wa.me/923001234567?text=")) {
    throw new Error("WhatsApp order formatting self-check failed.");
  }
}
