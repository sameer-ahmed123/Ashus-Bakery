import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCatalog, removeProduct, updateProduct } from "@/lib/store-db";

const productSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500),
  images: z.array(z.string().url()).max(5).optional(),
  imageUrl: z.string().url().optional(),
  badge: z.string().trim().max(50).optional(),
  variants: z.array(z.object({
    id: z.string().min(1).max(100),
    label: z.string().trim().min(1).max(80),
    price: z.number().int().positive(),
  })).min(1).max(50),
  optionsLabel: z.string().trim().max(80).optional(),
  options: z.array(z.string().trim().min(1).max(80)).max(50).optional(),
  allowCustomNote: z.boolean(),
  customNoteLabel: z.string().trim().max(120).optional(),
  prepTimeNotice: z.string().trim().max(200).optional(),
  inStock: z.boolean(),
  isFeatured: z.boolean().optional(),
});

export async function GET() {
  return NextResponse.json({ products: (await getCatalog()).products });
}

export async function POST(request: NextRequest) {
  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid product details." }, { status: 400 });
  try {
    const catalog = await getCatalog();
    const isExistingProduct = catalog.products.some((product) => product.id === parsed.data.id);
    if (!isExistingProduct && !parsed.data.images?.length && !parsed.data.imageUrl) {
      return NextResponse.json({ error: "New products need at least one photo." }, { status: 400 });
    }
    await updateProduct({
      ...parsed.data,
      images: parsed.data.images?.length ? parsed.data.images : parsed.data.imageUrl ? [parsed.data.imageUrl] : [],
    });
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save product." }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  const parsed = z.object({ id: z.string().min(1), inStock: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid stock update." }, { status: 400 });
  const catalog = await getCatalog();
  const product = catalog.products.find((item) => item.id === parsed.data.id);
  if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  try {
    await updateProduct({ ...product, inStock: parsed.data.inStock });
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update stock." }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Product id is required." }, { status: 400 });
  try {
    await removeProduct(id);
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete product." }, { status: 503 });
  }
}
