import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCatalog, saveSettings, saveZones } from "@/lib/store-db";

const zoneSchema = z.array(z.object({
  id: z.string().min(1).max(100), name: z.string().trim().min(1).max(100),
  fee: z.number().int().nonnegative(), active: z.boolean(),
})).max(100);
const heroImageUrlSchema = z.union([
  z.literal(""),
  z.string().url().refine((value) => {
    const url = new URL(value);
    return url.protocol === "https:" && ["res.cloudinary.com", "images.unsplash.com"].includes(url.hostname);
  }),
]).optional();
const settingsSchema = z.object({
  isOpen: z.boolean(), statusMessage: z.string().trim().min(1).max(160),
  closedMessage: z.string().trim().min(1).max(160),
  announcement: z.string().max(300), leadTime: z.string().max(160),
  phone: z.string().regex(/^\+?[0-9\s()-]{7,20}$/), address: z.string().trim().min(1).max(300),
  freeDeliveryThreshold: z.number().int().nonnegative().optional(),
  heroImageUrl: heroImageUrlSchema,
});

export async function GET() {
  const { zones, settings } = await getCatalog();
  return NextResponse.json({ zones, settings });
}

export async function PATCH(request: NextRequest) {
  const parsed = z.discriminatedUnion("type", [
    z.object({ type: z.literal("zones"), zones: zoneSchema }),
    z.object({ type: z.literal("settings"), settings: settingsSchema }),
  ]).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
  try {
    if (parsed.data.type === "zones") await saveZones(parsed.data.zones);
    else await saveSettings({ ...parsed.data.settings, freeDeliveryThreshold: parsed.data.settings.freeDeliveryThreshold ?? 0 });
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save settings." }, { status: 503 });
  }
}
