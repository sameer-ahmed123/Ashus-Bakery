"use client";

import Image from "next/image";
import { ArrowLeft, CheckCircle2, Copy, LoaderCircle, UploadCloud, X } from "lucide-react";
import { useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { captureAppError } from "@/lib/analytics";
import { getProductImages } from "@/lib/product-images";
import { keepSingleFeatured } from "@/lib/product-features";
import { adminCardMotion, adminTransition } from "@/lib/motion";
import type { Catalog, DeliveryZone, Product, ProductVariant, StoreSettings } from "@/types/store";

type Tab = "menu" | "zones" | "operations";
const button = "rounded-xl bg-[#a94727] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#8e391f] disabled:opacity-50";

export function AdminDashboard({ initialCatalog }: { initialCatalog: Catalog }) {
  const [catalog, setCatalog] = useState(initialCatalog);
  const [tab, setTab] = useState<Tab>("menu");
  const [product, setProduct] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function request(url: string, method: string, body?: unknown) {
    setError(""); setNotice(""); setBusy(true);
    try {
      const response = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Request failed.");
      setNotice("Saved.");
      return true;
    } catch (e) {
      captureAppError(e, { feature: "admin_request", method, path: url.split("?")[0] });
      setError(e instanceof Error ? e.message : "Request failed.");
      return false;
    }
    finally { setBusy(false); }
  }
  async function logout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    window.location.assign("/admin/login");
  }
  async function stock(item: Product) {
    if (await request("/api/admin/menu", "PATCH", { id: item.id, inStock: !item.inStock })) {
      setCatalog((value) => ({ ...value, products: value.products.map((p) => p.id === item.id ? { ...p, inStock: !p.inStock } : p) }));
    }
  }
  async function saveProduct(data: FormData) {
    const labels = data.getAll("variantLabel").map(String);
    const prices = data.getAll("variantPrice").map(String);
    const ids = data.getAll("variantId").map(String);
    const variants = labels.map((label, index) => ({
      id: ids[index] || crypto.randomUUID(),
      label: label.trim(),
      price: Number(prices[index]),
    }));
    const allowCustomNote = data.get("allowCustomNote") === "on";
    const options = String(data.get("options") || "").split(",").map((value) => value.trim()).filter(Boolean);
    let images: string[] = [];
    try {
      const parsedImages: unknown = JSON.parse(String(data.get("images") || "[]"));
      if (Array.isArray(parsedImages)) images = parsedImages.filter((image): image is string => typeof image === "string");
    } catch {
      setError("Product photos could not be read. Please choose them again.");
      return;
    }
    const item: Product = {
      id: product?.id || crypto.randomUUID(), name: String(data.get("name") || "").trim(),
      category: String(data.get("category") || "").trim(), description: String(data.get("description") || "").trim(),
      images,
      variants,
      optionsLabel: String(data.get("optionsLabel") || "").trim() || undefined,
      options: options.length ? options : undefined,
      allowCustomNote,
      customNoteLabel: allowCustomNote ? String(data.get("customNoteLabel") || "").trim() || undefined : undefined,
      prepTimeNotice: String(data.get("prepTimeNotice") || "").trim() || undefined,
      badge: String(data.get("badge") || "").trim() || undefined,
      inStock: product?.inStock ?? true, isFeatured: data.get("isFeatured") === "on",
    };
    if (!item.name || !item.category || (!product?.id && !item.images.length) || item.images.length > 5 || !variants.length ||
        variants.some((variant) => !variant.label || !Number.isInteger(variant.price) || variant.price <= 0) ||
        (options.length > 0 && !item.optionsLabel)) {
      setError("Complete the required fields, add at least one photo for a new product, and check photo, portion, and option details.");
      return;
    }
    if (await request("/api/admin/menu", "POST", item)) {
      setCatalog((value) => {
        const products = value.products.some((p) => p.id === item.id)
          ? value.products.map((p) => p.id === item.id ? item : p)
          : [...value.products, item];
        return { ...value, products: keepSingleFeatured(products, item.isFeatured ? item.id : undefined) };
      });
      setProduct(null);
    }
  }
  async function deleteProduct(item: Product) {
    if (!window.confirm(`Delete ${item.name}? This cannot be undone.`)) return;
    if (await request(`/api/admin/menu?id=${encodeURIComponent(item.id)}`, "DELETE")) {
      setCatalog((value) => ({ ...value, products: value.products.filter((p) => p.id !== item.id) }));
    }
  }
  async function saveZones(zones: DeliveryZone[]) {
    if (await request("/api/admin/settings", "PATCH", { type: "zones", zones })) setCatalog((value) => ({ ...value, zones }));
  }
  async function saveSettings(settings: StoreSettings) {
    if (await request("/api/admin/settings", "PATCH", { type: "settings", settings })) setCatalog((value) => ({ ...value, settings }));
  }

  return <main className="mx-auto min-h-screen max-w-3xl px-4 pb-14 pt-6 sm:px-6">
    <header className="flex items-center justify-between gap-3"><div className="min-w-0"><a href="/" className="inline-flex items-center gap-1 text-sm text-[#75685e]"><ArrowLeft size={16} /> Storefront</a><h1 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">Kitchen operations</h1></div><button onClick={logout} className="min-h-11 shrink-0 rounded-full border border-[#ded3c7] px-4 py-2 text-sm">Sign out</button></header>
    <div role="tablist" className="sticky top-0 z-20 mt-6 grid grid-cols-3 gap-1 rounded-2xl border border-[#e8dfd5] bg-[#faf7f2] p-1">
      {([["menu", "Menu"], ["zones", "Delivery"], ["operations", "Store"]] as const).map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setError(""); setNotice(""); }} className={`rounded-xl py-3 text-sm font-semibold ${tab === id ? "bg-[#2c1e16] text-white" : "text-[#75685e]"}`}>{label}</button>)}
    </div>
    {error && !product && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && !error && <p role="status" className="mt-4 text-sm text-green-800">{notice}</p>}

    {tab === "menu" && <section className="mt-5">
      <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-serif text-2xl font-semibold">Menu items</h2><button className={`${button} min-h-11 shrink-0`} onClick={() => { setError(""); setNotice(""); setProduct({ id: "", name: "", category: "Custom Cakes", description: "", images: [], variants: [{ id: crypto.randomUUID(), label: "", price: 0 }], allowCustomNote: false, inStock: true }); }}>+ Add item</button></div>
      <div className="space-y-3"><AnimatePresence initial={false}>{catalog.products.slice().reverse().map((item) => <m.article layout key={item.id} variants={adminCardMotion} initial="hidden" animate="visible" exit="exit" className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#e8dfd5] bg-white p-3">
        <div className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efe6dc] text-[#a94727]">{getProductImages(item)[0] ? <Image src={getProductImages(item)[0]} alt={`${item.name}, product photo`} width={400} height={400} sizes="64px" className="h-full w-full object-cover" /> : <UploadCloud aria-hidden="true" size={22} />}</div>
        <div className="min-w-0 flex-1"><h3 className="truncate font-semibold">{item.name}</h3><p className="text-sm text-[#75685e]">From Rs. {Math.min(...item.variants.map((variant) => variant.price)).toLocaleString("en-PK")} · {item.category}</p></div>
        <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
          <button aria-pressed={item.inStock} onClick={() => stock(item)} disabled={busy} className={`min-h-11 rounded-full px-3 py-2 text-xs font-semibold ${item.inStock ? "bg-[#e6eee0] text-[#44633f]" : "bg-[#f3e5dc] text-[#98462a]"}`}><m.span key={String(item.inStock)} initial={{ opacity: 0.6, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={adminTransition}>{item.inStock ? "In stock" : "Sold out"}</m.span></button>
          <button onClick={() => { setError(""); setNotice(""); setProduct(item); }} className="min-h-11 rounded-lg px-3 text-sm underline">Edit</button>
          <button onClick={() => { setError(""); setNotice(""); setProduct({ ...item, id: crypto.randomUUID(), name: `${item.name} (Copy)` }); }} aria-label={`Duplicate ${item.name}`} title="Duplicate" className="grid h-11 w-11 place-items-center rounded-lg text-[#75685e]"><Copy size={17} /></button>
          <button onClick={() => deleteProduct(item)} aria-label={`Delete ${item.name}`} className="grid h-11 w-11 place-items-center rounded-lg text-red-700"><X size={18} /></button>
        </div>
      </m.article>)}</AnimatePresence></div>
    </section>}

    {tab === "zones" && <ZoneEditor zones={catalog.zones} onSave={saveZones} busy={busy} />}
    {tab === "operations" && <OperationsEditor settings={catalog.settings} onSave={saveSettings} busy={busy} />}

    {product !== null && <ProductEditor key={product.id || "new-product"} product={product} onSave={saveProduct} onClose={() => { setProduct(null); setError(""); }} busy={busy} error={error} />}
  </main>;
}

function ProductEditor({ product, onSave, onClose, busy, error }: { product: Product; onSave: (data: FormData) => Promise<void>; onClose: () => void; busy: boolean; error: string }) {
  const [images, setImages] = useState(getProductImages(product));
  const [variants, setVariants] = useState<ProductVariant[]>(product.variants);
  const [allowCustomNote, setAllowCustomNote] = useState(product.allowCustomNote);
  const [uploadState, setUploadState] = useState<"empty" | "uploading" | "uploaded" | "existing" | "error">(images.length ? "existing" : "empty");
  const [uploadError, setUploadError] = useState("");
  const [badge, setBadge] = useState(product.badge || "");
  const isNew = !product?.id;
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSave(new FormData(event.currentTarget));
  }
  async function uploadPhotos(files: FileList | null, input: HTMLInputElement) {
    if (!files?.length) return;
    const remaining = Math.max(0, 5 - images.length);
    const selectedFiles = Array.from(files).slice(0, remaining);
    const skipped = files.length - selectedFiles.length;
    input.value = "";
    if (!selectedFiles.length) {
      setUploadError("A product can have up to 5 photos.");
      setUploadState("error");
      return;
    }
    setUploadState("uploading");
    setUploadError("");
    const uploaded: string[] = [];
    const failures: string[] = [];
    for (const file of selectedFiles) {
      try { uploaded.push(await uploadToCloudinary(file)); }
      catch (uploadFailure) { failures.push(uploadFailure instanceof Error ? uploadFailure.message : "Upload failed."); }
    }
    setImages((current) => [...current, ...uploaded].slice(0, 5));
    if (failures.length || skipped) {
      setUploadError([
        failures.length ? `${failures.length} photo upload${failures.length === 1 ? "" : "s"} failed: ${failures.join(" ")}` : "",
        skipped ? "Only 5 photos are allowed per product." : "",
      ].filter(Boolean).join(" "));
      setUploadState(failures.length || skipped ? "error" : "uploaded");
    } else {
      setUploadState("uploaded");
    }
  }
  function setCover(index: number) {
    setImages((current) => [current[index], ...current.filter((_, itemIndex) => itemIndex !== index)]);
  }
  function removePhoto(index: number) {
    setImages((current) => current.filter((_, photoIndex) => photoIndex !== index));
    setUploadState(images.length > 1 ? "uploaded" : "empty");
    setUploadError("");
  }
  return   <div className="fixed inset-0 z-40 flex items-end justify-center bg-[#21160f]/55 sm:items-center sm:p-5"><form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="product-editor-title" className="max-h-[94dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-3xl bg-[#faf7f2] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl">
  <div className="flex items-center justify-between gap-3"><h2 id="product-editor-title" className="font-serif text-2xl font-semibold">{isNew ? "Add menu item" : "Edit menu item"}</h2><button autoFocus type="button" onClick={onClose} aria-label="Close editor" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-[#efe6dc]"><X size={20} /></button></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-semibold">Name<input required name="name" defaultValue={product.name} className="mt-1 min-h-11 w-full rounded-xl border border-[#ded3c7] bg-white p-3" /></label>
      <label className="text-sm font-semibold">Category<input required name="category" defaultValue={product.category} placeholder="Bento Cakes" className="mt-1 min-h-11 w-full rounded-xl border border-[#ded3c7] bg-white p-3" /></label>
      <label className="text-sm font-semibold sm:col-span-2">Description<textarea name="description" rows={2} defaultValue={product.description} className="mt-1 w-full rounded-xl border border-[#ded3c7] bg-white p-3" /></label>
      <div className="sm:col-span-2">
        <input type="hidden" name="images" value={JSON.stringify(images)} />
        <label className="block text-sm font-semibold">Product photos (up to 5)
          <input type="file" accept="image/*" multiple disabled={images.length >= 5 || uploadState === "uploading"} onChange={(event) => void uploadPhotos(event.target.files, event.currentTarget)} className="mt-2 block min-h-11 w-full rounded-xl border border-[#ded3c7] bg-white p-2 text-sm file:mr-3 file:min-h-9 file:rounded-lg file:border-0 file:bg-[#efe6dc] file:px-3 file:font-semibold disabled:opacity-50" />
        </label>
        <p role="status" aria-live="polite" className={`mt-2 flex min-h-6 items-center gap-2 text-sm ${uploadState === "error" ? "text-red-700" : uploadState === "uploaded" ? "text-green-800" : "text-[#75685e]"}`}>
          {uploadState === "uploading" ? <><LoaderCircle className="animate-spin" size={17} /> Uploading image… please keep this form open.</>
            : uploadState === "uploaded" ? <><CheckCircle2 size={17} /> Photos are ready to save.</>
              : uploadState === "existing" ? <><CheckCircle2 size={17} /> Current photos ready.</>
              : uploadState === "error" ? <><X size={17} /> {uploadError}</>
                : <><UploadCloud size={17} /> Choose photos to upload.</>}
        </p>
        {images.length > 0 && <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <AnimatePresence initial={false}>{images.map((image, index) => <m.div layout key={image} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={adminTransition} className="overflow-hidden rounded-xl border border-[#e8dfd5] bg-white">
            <Image src={image} alt={`${product.name || "New product"} photo ${index + 1}`} width={600} height={450} sizes="(max-width: 640px) 50vw, 200px" className="aspect-[4/3] h-auto w-full object-cover" />
            <div className="flex flex-wrap items-center justify-between gap-1 p-2">
              <button type="button" onClick={() => setCover(index)} disabled={index === 0} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-[#a94727] disabled:text-[#75685e]">{index === 0 ? "Cover photo" : "Set as cover"}</button>
              <button type="button" onClick={() => removePhoto(index)} aria-label={`Remove photo ${index + 1}`} className="grid h-9 w-9 place-items-center rounded-lg text-red-700"><X size={17} /></button>
            </div>
          </m.div>)}</AnimatePresence>
        </div>}
      </div>
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="text-sm font-semibold">Sizes / portions and prices</legend>
        {variants.map((variant, index) => <div key={variant.id} className="grid grid-cols-[minmax(0,1fr)_112px_44px] items-center gap-2">
          <input type="hidden" name="variantId" value={variant.id} />
          <label className="sr-only" htmlFor={`variant-label-${index}`}>Portion label</label>
          <input id={`variant-label-${index}`} required name="variantLabel" value={variant.label} onChange={(event) => setVariants((items) => items.map((item, i) => i === index ? { ...item, label: event.target.value } : item))} placeholder="e.g. Half Tray (4-5 Persons)" className="min-h-11 min-w-0 rounded-xl border border-[#ded3c7] bg-white p-3 text-sm" />
          <label className="sr-only" htmlFor={`variant-price-${index}`}>Price in rupees</label>
          <input id={`variant-price-${index}`} required name="variantPrice" type="number" min="1" step="1" value={variant.price || ""} onChange={(event) => setVariants((items) => items.map((item, i) => i === index ? { ...item, price: Number(event.target.value) } : item))} placeholder="Price (Rs.)" className="min-h-11 w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm" />
          <button type="button" disabled={variants.length === 1} onClick={() => setVariants((items) => items.filter((_, i) => i !== index))} aria-label={`Remove portion ${variant.label || index + 1}`} className="grid h-11 w-11 place-items-center rounded-lg text-red-700 disabled:opacity-30"><X size={17} /></button>
        </div>)}
        <button type="button" onClick={() => setVariants((items) => [...items, { id: crypto.randomUUID(), label: "", price: 0 }])} className="min-h-11 rounded-lg px-2 text-sm font-semibold text-[#a94727]">+ Add size / portion</button>
      </fieldset>
      <label className="text-sm font-semibold sm:col-span-2">Option label <span className="font-normal text-[#75685e]">(e.g. Flavor, Spice Level, Protein Choice)</span><input name="optionsLabel" defaultValue={product.optionsLabel} className="mt-1 min-h-11 w-full rounded-xl border border-[#ded3c7] bg-white p-3" /></label>
      <label className="text-sm font-semibold sm:col-span-2">Choices <span className="font-normal text-[#75685e]">(comma-separated; optional)</span><input name="options" defaultValue={product.options?.join(", ")} className="mt-1 min-h-11 w-full rounded-xl border border-[#ded3c7] bg-white p-3" placeholder="Chicken, Vegetable" /></label>
      <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="allowCustomNote" checked={allowCustomNote} onChange={(event) => setAllowCustomNote(event.target.checked)} className="h-5 w-5" /> Allow special instructions or a cake message</label>
      {allowCustomNote && <label className="text-sm font-semibold sm:col-span-2">Custom note label<input name="customNoteLabel" defaultValue={product.customNoteLabel} placeholder="Cooking / Packaging Instructions" className="mt-1 min-h-11 w-full rounded-xl border border-[#ded3c7] bg-white p-3" /></label>}
      <label className="text-sm font-semibold sm:col-span-2">Preparation notice <span className="font-normal text-[#75685e]">(optional)</span><input name="prepTimeNotice" defaultValue={product.prepTimeNotice} placeholder="Freshly cooked in 45 minutes" className="mt-1 min-h-11 w-full rounded-xl border border-[#ded3c7] bg-white p-3" /></label>
      <label className="text-sm font-semibold sm:col-span-2">Badge<select value={["Best Seller", "24h Advance Order", "Fresh Today", "Spicy"].includes(badge) ? badge : badge ? "Custom" : "None"} onChange={(event) => setBadge(event.target.value === "Custom" || event.target.value === "None" ? "" : event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-[#ded3c7] bg-white p-3"><option value="None">No badge</option><option>Best Seller</option><option>24h Advance Order</option><option>Fresh Today</option><option>Spicy</option><option value="Custom">Custom badge</option></select><input name="badge" value={badge} maxLength={50} onChange={(event) => setBadge(event.target.value)} placeholder="Or enter custom badge text" className="mt-2 min-h-11 w-full rounded-xl border border-[#ded3c7] bg-white p-3" /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isFeatured" defaultChecked={product?.isFeatured} /> Feature on storefront</label>
    </div>
    {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <button type="submit" disabled={busy || uploadState === "uploading" || (isNew && !images.length)} className={`${button} mt-5 min-h-12 w-full`}>{uploadState === "uploading" ? "Uploading photos…" : busy ? "Saving…" : "Save menu item"}</button>
  </form></div>;
}

function ZoneEditor({ zones, onSave, busy }: { zones: DeliveryZone[]; onSave: (zones: DeliveryZone[]) => void; busy: boolean }) {
  const [items, setItems] = useState(zones);
  function add() { setItems((value) => [...value, { id: crypto.randomUUID(), name: "", fee: 0, active: true }]); }
  return <section className="mt-5"><div className="flex items-center justify-between"><h2 className="font-serif text-2xl font-semibold">Delivery zones</h2><button onClick={add} className="rounded-xl border border-[#ded3c7] px-4 py-3 text-sm">+ Add zone</button></div>
    <div className="mt-4 space-y-3">{items.map((zone, i) => <div key={zone.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border border-[#e8dfd5] bg-white p-3">
      <input aria-label="Zone name" value={zone.name} onChange={(e) => setItems((value) => value.map((z, n) => n === i ? { ...z, name: e.target.value } : z))} placeholder="Neighborhood" className="min-h-11 min-w-0 rounded-lg border border-[#ded3c7] p-2 text-sm" />
      <button aria-label={`Remove ${zone.name || "zone"}`} onClick={() => setItems((value) => value.filter((_, n) => n !== i))} className="grid h-11 w-11 place-items-center rounded-lg text-red-700"><X size={17} /></button>
      <div className="col-span-2 flex flex-wrap items-center gap-3">
        <label className="flex min-h-11 items-center gap-2 text-sm text-[#75685e]">Fee (Rs.)<input aria-label="Delivery fee in rupees" type="number" min="0" value={zone.fee} onChange={(e) => setItems((value) => value.map((z, n) => n === i ? { ...z, fee: Number(e.target.value) } : z))} className="w-28 rounded-lg border border-[#ded3c7] p-2 text-sm text-[#2c1e16]" /></label>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input aria-label="Zone active" type="checkbox" checked={zone.active} onChange={(e) => setItems((value) => value.map((z, n) => n === i ? { ...z, active: e.target.checked } : z))} className="h-5 w-5" /> Available</label>
      </div>
    </div>)}</div>
    <button onClick={() => onSave(items)} disabled={busy || items.some((item) => !item.name.trim())} className={`${button} mt-4 w-full`}>Save delivery zones</button>
  </section>;
}

function OperationsEditor({ settings, onSave, busy }: { settings: StoreSettings; onSave: (settings: StoreSettings) => void; busy: boolean }) {
  const [value, setValue] = useState(settings);
  const update = (patch: Partial<StoreSettings>) => setValue((old) => ({ ...old, ...patch }));
  return <section className="mt-5"><h2 className="font-serif text-2xl font-semibold">Store operations</h2>
    <div className="mt-4 space-y-4 rounded-2xl border border-[#e8dfd5] bg-white p-4">
      <label className="flex items-center justify-between gap-4"><span><b>Accepting orders</b><small className="mt-1 block text-[#75685e]">Pause checkout without hiding the menu.</small></span><input type="checkbox" checked={value.isOpen} onChange={(e) => update({ isOpen: e.target.checked })} className="h-5 w-5" /></label>
      <Field label="Store status message" value={value.statusMessage} onChange={(statusMessage) => update({ statusMessage })} />
      <Field label="Paused status message" value={value.closedMessage} onChange={(closedMessage) => update({ closedMessage })} />
      <Field label="Announcement bar" value={value.announcement} onChange={(announcement) => update({ announcement })} />
      <Field label="Lead-time notice" value={value.leadTime} onChange={(leadTime) => update({ leadTime })} />
      <Field label="WhatsApp receiving number" value={value.phone} onChange={(phone) => update({ phone })} />
      <Field label="Business address" value={value.address} onChange={(address) => update({ address })} />
      <Field label="Hero image URL" value={value.heroImageUrl || ""} onChange={(heroImageUrl) => update({ heroImageUrl })} />
      <label className="block text-sm font-semibold">Free delivery threshold (Rs.)<input type="number" min="0" step="1" value={value.freeDeliveryThreshold ?? 0} onChange={(event) => update({ freeDeliveryThreshold: Number(event.target.value) })} className="mt-1 min-h-11 w-full rounded-xl border border-[#ded3c7] p-3 font-normal" /><small className="mt-1 block font-normal text-[#75685e]">Set to 0 to disable free delivery.</small></label>
      <button onClick={() => onSave(value)} disabled={busy} className={`${button} w-full`}>Save store settings</button>
    </div>
  </section>;
}
function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="block text-sm font-semibold">{label}<input value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-xl border border-[#ded3c7] p-3 font-normal" /></label>;
}
