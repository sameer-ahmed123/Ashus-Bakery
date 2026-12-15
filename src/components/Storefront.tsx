"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Minus, Plus, Search, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type UIEvent } from "react";
import { captureAppError, trackEvent } from "@/lib/analytics";
import { getProductImages } from "@/lib/product-images";
import { generateWhatsAppOrderUrl, type CustomerDetails } from "@/lib/whatsapp";
import { Footer } from "@/components/Footer";
import { StickyCartBar } from "@/components/StickyCartBar";
import type { CartItem, Catalog, PaymentMethod, Product } from "@/types/store";

const money = (amount: number) => `Rs. ${amount.toLocaleString("en-PK")}`;
const paymentMethods: PaymentMethod[] = ["Cash on Delivery (COD)", "Bank Transfer / RAAST", "EasyPaisa / JazzCash"];

function cartItemKey(item: Pick<CartItem, "productId" | "variantId" | "option" | "note">) {
  return JSON.stringify([item.productId, item.variantId, item.option || "", item.note?.trim() || ""]);
}

function isPickupZone(name: string) {
  return /^self[\s-]*pickup$/i.test(name.trim());
}

function isPaymentMethod(value: FormDataEntryValue | null): value is PaymentMethod {
  return typeof value === "string" && paymentMethods.some((method) => method === value);
}

export function Storefront({ catalog }: { catalog: Catalog }) {
  const [category, setCategory] = useState("All");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const galleryIndexRef = useRef(0);
  const galleryTrack = useRef<HTMLDivElement | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [zoneId, setZoneId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash on Delivery (COD)");
  const [variantId, setVariantId] = useState("");
  const [option, setOption] = useState("");
  const [note, setNote] = useState("");
  const [checkoutError, setCheckoutError] = useState("");

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("ashus-cart") || "[]");
      if (Array.isArray(saved)) {
        const restored = saved.flatMap((entry): CartItem[] => {
          if (!entry || typeof entry !== "object") return [];
          const value = entry as Record<string, unknown>;
          const productId = typeof value.productId === "string" ? value.productId : "";
          const name = typeof value.name === "string" ? value.name : "";
          const unitPrice = Number(value.unitPrice);
          const quantity = Number(value.quantity);
          const variantLabel = typeof value.variantLabel === "string" ? value.variantLabel :
            typeof value.size === "string" ? value.size : "Serving";
          const option = typeof value.option === "string" ? value.option :
            typeof value.flavor === "string" ? value.flavor : undefined;
          const note = typeof value.note === "string" ? value.note :
            typeof value.message === "string" ? value.message : undefined;
          if (!productId || !name || !Number.isFinite(unitPrice) || unitPrice <= 0 ||
              !Number.isInteger(quantity) || quantity <= 0) return [];
          const item = {
            productId,
            name,
            imageUrl: typeof value.imageUrl === "string" ? value.imageUrl :
              typeof value.image === "string" ? value.image : "",
            variantId: typeof value.variantId === "string" ? value.variantId : variantLabel,
            variantLabel,
            optionLabel: typeof value.optionLabel === "string" ? value.optionLabel :
              typeof value.flavor === "string" ? "Flavor" : undefined,
            option,
            note,
            unitPrice,
            quantity,
          };
          return [{ ...item, key: cartItemKey(item) }];
        });
        const merged = new Map<string, CartItem>();
        for (const item of restored) {
          const existing = merged.get(item.key);
          merged.set(item.key, existing ? { ...existing, quantity: existing.quantity + item.quantity } : item);
        }
        setCart([...merged.values()]);
      }
    } catch { setCart([]); }
    setCartHydrated(true);
  }, []);
  useEffect(() => { if (cartHydrated) localStorage.setItem("ashus-cart", JSON.stringify(cart)); }, [cart, cartHydrated]);
  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(searchInput.trim().toLocaleLowerCase()), 180);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const categories = useMemo(() => ["All", ...new Set(catalog.products.map((item) => item.category))], [catalog.products]);
  const visible = useMemo(() => catalog.products.filter((item) => {
    if (category !== "All" && item.category !== category) return false;
    if (!searchQuery) return true;
    const searchable = [item.name, item.description, item.category, ...(item.options || [])].join(" ").toLocaleLowerCase();
    return searchable.includes(searchQuery);
  }).slice().reverse(), [catalog.products, category, searchQuery]);
  const subtotal = cart.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const selectedZone = catalog.zones.find((item) => item.id === zoneId && item.active);
  const pickup = selectedZone ? isPickupZone(selectedZone.name) : false;
  const freeDeliveryThreshold = catalog.settings.freeDeliveryThreshold ?? 0;
  const qualifiesForFreeDelivery = Boolean(selectedZone && !pickup && freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold);
  const appliedDeliveryFee = selectedZone ? (pickup || qualifiesForFreeDelivery ? 0 : selectedZone.fee) : 0;
  const galleryImages = selected ? getProductImages(selected) : [];
  const displayGalleryImages = galleryImages.length ? galleryImages : ["/cake-placeholder.svg"];
  const inquiryPhone = catalog.settings.phone.replace(/\D/g, "");
  const inquiryMessage = encodeURIComponent("Hi! I'd like to inquire about a custom cake / catering platter order.");
  const inquiryUrl = `https://wa.me/${inquiryPhone}?text=${inquiryMessage}`;

  function configure(product: Product) {
    trackEvent("menu_item_viewed", { product_id: product.id, product_name: product.name });
    setSelected(product);
    setGalleryIndex(0);
    galleryIndexRef.current = 0;
    setVariantId(product.variants[0]?.id || "");
    setOption(product.options?.[0] || "");
    setNote("");
  }
  function inspectPhoto(index: number) {
    if (index === galleryIndexRef.current || index < 0 || index >= galleryImages.length) return;
    galleryIndexRef.current = index;
    setGalleryIndex(index);
    trackEvent("product_gallery_swiped", { product_id: selected?.id || "", photo_index: index });
    galleryTrack.current?.scrollTo({ left: index * galleryTrack.current.clientWidth, behavior: "smooth" });
  }
  function syncGalleryPosition(event: UIEvent<HTMLDivElement>) {
    const track = event.currentTarget;
    if (!track.clientWidth || galleryImages.length < 2) return;
    const index = Math.min(galleryImages.length - 1, Math.round(track.scrollLeft / track.clientWidth));
    if (index === galleryIndexRef.current) return;
    galleryIndexRef.current = index;
    setGalleryIndex(index);
    trackEvent("product_gallery_swiped", { product_id: selected?.id || "", photo_index: index });
  }
  function addCartLine(line: Omit<CartItem, "key">) {
    const key = cartItemKey(line);
    setCart((items) => {
      const existing = items.find((item) => item.key === key);
      return existing
        ? items.map((item) => item.key === key ? { ...item, quantity: item.quantity + line.quantity } : item)
        : [...items, { ...line, key }];
    });
    trackEvent("add_to_cart", { product_id: line.productId, value: line.unitPrice });
  }
  function addQuickProduct(product: Product) {
    const variant = product.variants[0];
    if (!variant) return;
    addCartLine({
      productId: product.id, name: product.name, imageUrl: getProductImages(product)[0] || "",
      variantId: variant.id, variantLabel: variant.label, unitPrice: variant.price, quantity: 1,
    });
  }
  function addConfiguredProduct() {
    if (!selected) return;
    const variant = selected.variants.find((item) => item.id === variantId);
    if (!variant) return;
    addCartLine({
      productId: selected.id,
      name: selected.name,
      imageUrl: getProductImages(selected)[0] || "",
      variantId: variant.id,
      variantLabel: variant.label,
      optionLabel: selected.optionsLabel,
      option: option || undefined,
      note: selected.allowCustomNote ? note.trim() || undefined : undefined,
      unitPrice: variant.price,
      quantity: 1,
    });
    trackEvent("product_customized", { product_id: selected.id, category: selected.category, variant: variant.label, option });
    trackEvent("cart_opened");
    setSelected(null);
    setCartOpen(true);
  }
  function changeQuantity(key: string, delta: number) {
    setCart((items) => items.map((item) => item.key === key ? { ...item, quantity: item.quantity + delta } : item).filter((item) => item.quantity > 0));
  }
  function quickQuantity(product: Product) {
    const variant = product.variants[0];
    return variant ? cart.filter((item) => item.productId === product.id && item.variantId === variant.id && !item.option && !item.note).reduce((total, item) => total + item.quantity, 0) : 0;
  }
  function changeQuickQuantity(product: Product, delta: number) {
    const variant = product.variants[0];
    if (!variant) return;
    const existing = cart.find((item) => item.productId === product.id && item.variantId === variant.id && !item.option && !item.note);
    if (delta > 0) addQuickProduct(product);
    else if (existing) changeQuantity(existing.key, -1);
  }
  function checkout(form: FormData) {
    setCheckoutError("");
    const zone = catalog.zones.find((item) => item.id === form.get("zone") && item.active);
    if (!zone) { setCheckoutError("Choose an available delivery area."); return; }
    if (!cart.length || !catalog.settings.isOpen) { setCheckoutError("The bakery is not accepting orders right now."); return; }
    const selectedPayment = form.get("paymentMethod");
    if (!isPaymentMethod(selectedPayment)) { setCheckoutError("Choose a payment method."); return; }
    const customer: CustomerDetails = {
      name: String(form.get("name") || "").trim(),
      phone: String(form.get("phone") || "").trim(),
      address: String(form.get("address") || "").trim(),
      zone: zone.name,
      deliveryDate: String(form.get("deliveryDate") || ""),
      timeSlot: String(form.get("timeSlot") || ""),
      deliveryFee: isPickupZone(zone.name) ||
        (freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold) ? 0 : zone.fee,
      paymentMethod: selectedPayment,
    };
    try {
      const result = generateWhatsAppOrderUrl(cart, customer, catalog.settings.phone);
      trackEvent("whatsapp_checkout_initiated", { value: result.total, item_count: itemCount, order_reference: result.reference });
      window.location.assign(result.url);
    } catch (error) {
      captureAppError(error, { feature: "whatsapp_checkout" });
      setCheckoutError("We couldn't open WhatsApp just now. Please try again or contact us directly.");
    }
  }

  return <>
    <header className="sticky top-0 z-30 border-b border-[#e8dfd5] bg-[#faf7f2]/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
        <a href="#" className="min-w-0 truncate font-serif text-xl font-bold tracking-tight">{process.env.NEXT_PUBLIC_BAKERY_NAME || "Ashus Kitchen"}<span className="text-[#c85a32]">.</span></a>
        <div className="flex shrink-0 items-center gap-3 text-sm sm:gap-5">
          <a href="#menu" className="hidden sm:inline hover:text-[#c85a32]">Our menu</a>
          <a href={inquiryUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("custom_inquiry_clicked")} className="hidden rounded-full border border-[#ded3c7] px-3 py-2 text-xs font-semibold hover:border-[#c85a32] sm:inline-flex">Custom inquiry</a>
          <button onClick={() => { trackEvent("cart_opened"); setCartOpen(true); }} aria-label={`Open cart, ${itemCount} items`} className="relative rounded-full border border-[#ded3c7] p-2.5">
            <ShoppingBag size={19} />{itemCount > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#c85a32] px-1 text-[11px] text-white">{itemCount}</span>}
          </button>
        </div>
      </nav>
    </header>

    <main>
      <section className="mx-auto grid max-w-6xl items-center gap-9 px-5 py-14 sm:py-20 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${catalog.settings.isOpen ? "bg-[#e6eee0] text-[#44633f]" : "bg-[#f3e5dc] text-[#98462a]"}`}>
            {catalog.settings.isOpen ? catalog.settings.statusMessage : catalog.settings.closedMessage}
          </span>
          <h1 className="mt-6 max-w-xl font-serif text-3xl font-semibold leading-tight tracking-tight min-[375px]:text-4xl sm:text-6xl">
            {process.env.NEXT_PUBLIC_BAKERY_NAME || "Ashus Kitchen"} — homemade food & custom cakes in {process.env.NEXT_PUBLIC_NEIGHBORHOOD || "your neighborhood"}, {process.env.NEXT_PUBLIC_CITY || "your city"}.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-[#75685e]">Homestyle meals, Chinese favorites and small-batch bakes, all made with care.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#menu" className="inline-flex min-h-11 items-center rounded-full bg-[#c85a32] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#a94727]">Explore the menu <span className="ml-2">↓</span></a>
            <a href={inquiryUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("custom_inquiry_clicked")} className="inline-flex min-h-11 items-center rounded-full border border-[#ded3c7] px-5 py-3.5 text-sm font-semibold text-[#2c1e16] hover:border-[#c85a32]">Custom Order / Inquiry</a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[#75685e]">
            <span>✓ Freshly made to order</span><span>✓ Local delivery & pickup</span><span>✓ Hygienic home kitchen</span>
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-[#efe6dc]">
          <Image src={getProductImages(catalog.products.find((item) => item.isFeatured && item.inStock) || catalog.products[0] || { images: [] })[0] || "/cake-placeholder.svg"} alt={`Homemade food and cakes from ${process.env.NEXT_PUBLIC_BAKERY_NAME || "Ashus Kitchen"}`} width={1200} height={900} priority sizes="(max-width: 768px) 100vw, 45vw" className="h-full w-full object-cover" />
          <div className="absolute bottom-4 left-4 rounded-2xl bg-white/90 px-4 py-3 text-sm shadow"><b>Made fresh, just for you</b><div className="mt-0.5 text-xs text-[#75685e]">From our home kitchen to your table</div></div>
        </div>
      </section>

      {catalog.settings.announcement && <div className="bg-[#2c1e16] px-5 py-3 text-center text-sm text-[#faf7f2]">{catalog.settings.announcement}</div>}
      <section id="menu" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-14 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#c85a32]">Made with care</p><h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">Something delicious</h2></div>
          <p className="text-sm text-[#75685e]">{catalog.settings.leadTime}</p>
        </div>
        <label className="mt-7 flex min-h-12 items-center gap-3 rounded-2xl border border-[#ded3c7] bg-white px-4 focus-within:border-[#c85a32]">
          <Search size={18} className="shrink-0 text-[#9a7560]" />
          <input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search meals, cakes, flavors..." aria-label="Search menu" className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" />
        </label>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">{categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={`shrink-0 rounded-full px-4 py-2 text-sm ${category === item ? "bg-[#2c1e16] text-white" : "border border-[#ded3c7] hover:border-[#c85a32]"}`}>{item}</button>)}</div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((product) => {
            const productImage = getProductImages(product)[0] || "/cake-placeholder.svg";
            const quickAdd = product.variants.length === 1 && !product.options?.length && !product.allowCustomNote;
            const quantity = quickAdd ? quickQuantity(product) : 0;
            return <article key={product.id} className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#e8dfd5] bg-white">
              <button type="button" onClick={() => configure(product)} aria-label={`View ${product.name} details`} className="group flex flex-1 flex-col text-left">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#efe6dc]">
                  <Image src={productImage} alt={`${product.name} homemade in ${process.env.NEXT_PUBLIC_CITY || "your city"}`} width={900} height={675} sizes="(max-width: 768px) 100vw, 33vw" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                    {!product.inStock && <span className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold">Sold out</span>}
                    {product.badge && <span className="rounded-full bg-[#2c1e16]/90 px-3 py-1.5 text-xs font-semibold text-white">{product.badge}</span>}
                  </div>
                </div>
                <div className="flex w-full flex-1 flex-col p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#9a7560]">{product.category}</p>
                  <div className="mt-1 flex items-start justify-between gap-3"><h3 className="line-clamp-2 min-h-14 min-w-0 break-words font-serif text-xl font-semibold">{product.name}</h3><span className="shrink-0 text-sm font-semibold">From {money(Math.min(...product.variants.map((variant) => variant.price)))}</span></div>
                  <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-[#75685e]">{product.description}</p>
                  {product.prepTimeNotice && <p className="mt-2 line-clamp-1 min-h-5 text-xs text-[#9a7560]">{product.prepTimeNotice}</p>}
                </div>
              </button>
              <div className="px-5 pb-5 pt-0">
                {!product.inStock || !catalog.settings.isOpen
                  ? <button disabled className="min-h-11 w-full rounded-full bg-[#d9cfc5] py-3 text-sm font-semibold text-white">{!product.inStock ? "Sold out" : "Orders paused"}</button>
                  : quickAdd
                    ? quantity > 0
                      ? <div className="flex min-h-11 items-center justify-between rounded-full border border-[#c85a32] px-3">
                        <button onClick={() => changeQuickQuantity(product, -1)} aria-label={`Remove one ${product.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-[#f3e5dc]"><Minus size={17} /></button>
                        <span className="text-sm font-semibold">{quantity} in cart</span>
                        <button onClick={() => changeQuickQuantity(product, 1)} aria-label={`Add one ${product.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-[#f3e5dc]"><Plus size={17} /></button>
                      </div>
                      : <button onClick={() => addQuickProduct(product)} className="min-h-11 w-full rounded-full bg-[#c85a32] py-3 text-sm font-semibold text-white enabled:hover:bg-[#a94727]">Add to cart</button>
                    : <button onClick={() => configure(product)} className="min-h-11 w-full rounded-full bg-[#c85a32] py-3 text-sm font-semibold text-white enabled:hover:bg-[#a94727]">Customize & add</button>}
              </div>
            </article>;
          })}
        </div>
        {!visible.length && <p className="py-12 text-center text-[#75685e]">{searchQuery ? "No menu items match your search." : "No treats in this category just yet."}</p>}
      </section>
    </main>
    <Footer phone={catalog.settings.phone} address={catalog.settings.address} />
    {cart.length > 0 && !cartOpen && <div className="h-20 md:hidden" aria-hidden="true" />}

    {selected && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#21160f]/55 sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="product-title" className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#faf7f2] p-6 sm:rounded-3xl">
        <div className="flex justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-[#c85a32]">Make it yours</p><h2 id="product-title" className="mt-1 font-serif text-2xl font-semibold">{selected.name}</h2></div><button onClick={() => setSelected(null)} aria-label="Close customization" className="grid h-11 w-11 shrink-0 place-items-center"><X /></button></div>
        <div className="relative mt-5 overflow-hidden rounded-2xl bg-[#efe6dc]">
          <div ref={galleryTrack} onScroll={syncGalleryPosition} className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth touch-pan-x">
            {displayGalleryImages.map((image, index) => <div key={`${image}-${index}`} className="relative aspect-[4/3] w-full flex-none snap-center">
              <Image src={image} alt={`${selected.name} photo ${index + 1}`} fill sizes="(max-width: 640px) 100vw, 600px" className="object-cover" />
            </div>)}
          </div>
          {galleryImages.length > 1 && <>
            <button onClick={() => inspectPhoto((galleryIndex + galleryImages.length - 1) % galleryImages.length)} aria-label="Previous product photo" className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90"><ChevronLeft /></button>
            <button onClick={() => inspectPhoto((galleryIndex + 1) % galleryImages.length)} aria-label="Next product photo" className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90"><ChevronRight /></button>
          </>}
        </div>
        {galleryImages.length > 1 && <div className="mt-2 flex items-center justify-between text-xs text-[#75685e]"><span>Photo {galleryIndex + 1} of {galleryImages.length}</span><span>Swipe or scroll to see more</span></div>}
        {galleryImages.length > 1 && <div className="mt-3 flex snap-x gap-2 overflow-x-auto pb-1" aria-label="Product photos">
          {galleryImages.map((image, index) => <button key={`${image}-${index}`} onClick={() => inspectPhoto(index)} aria-label={`Show product photo ${index + 1}`} aria-pressed={galleryIndex === index} className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${galleryIndex === index ? "border-[#c85a32]" : "border-transparent"}`}><Image src={image} alt="" fill sizes="80px" className="object-cover" /></button>)}
        </div>}
        <label className="mt-5 block text-sm font-semibold">Size / portion<select value={variantId} onChange={(event) => setVariantId(event.target.value)} className="mt-2 w-full rounded-xl border border-[#ded3c7] bg-white p-3">{selected.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.label} — {money(variant.price)}</option>)}</select></label>
        {selected.options?.length ? <label className="mt-4 block text-sm font-semibold">{selected.optionsLabel || "Choose an option"}<select value={option} onChange={(event) => setOption(event.target.value)} className="mt-2 w-full rounded-xl border border-[#ded3c7] bg-white p-3">{selected.options.map((item) => <option key={item}>{item}</option>)}</select></label> : null}
        {selected.allowCustomNote && <label className="mt-4 block text-sm font-semibold">{selected.customNoteLabel || "Special instructions"}<textarea value={note} maxLength={200} onChange={(event) => setNote(event.target.value)} rows={2} className="mt-2 w-full rounded-xl border border-[#ded3c7] bg-white p-3" placeholder="Add a note for the kitchen" /></label>}
        {selected.prepTimeNotice && <p className="mt-4 rounded-xl bg-[#efe6dc] p-3 text-sm text-[#75685e]">{selected.prepTimeNotice}</p>}
        <button onClick={addConfiguredProduct} className="mt-6 min-h-12 w-full rounded-full bg-[#c85a32] py-3.5 font-semibold text-white">Add to cart · {money(selected.variants.find((variant) => variant.id === variantId)?.price || 0)}</button>
      </section>
    </div>}

    {cartOpen && <div className="fixed inset-0 z-50 flex justify-end bg-[#21160f]/55" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
      <aside role="dialog" aria-modal="true" aria-label="Your cart and checkout" className="flex h-full w-full max-w-md flex-col bg-[#faf7f2] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#e8dfd5] p-5"><h2 className="font-serif text-2xl font-semibold">Your order</h2><button onClick={() => setCartOpen(false)} aria-label="Close cart" className="grid h-11 w-11 place-items-center"><X /></button></div>
        <div className="flex-1 overflow-y-auto p-5">
          {!cart.length ? <p className="py-10 text-center text-[#75685e]">Your cart is waiting for something delicious.</p> : cart.map((item) => <div key={item.key} className="flex gap-3 border-b border-[#e8dfd5] py-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#efe6dc]"><Image src={item.imageUrl || "/cake-placeholder.svg"} alt="" width={400} height={400} sizes="64px" className="h-full w-full object-cover" /></div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{item.name}</div>
              <div className="text-xs text-[#75685e]">{item.variantLabel}{item.option ? ` · ${item.optionLabel || "Choice"}: ${item.option}` : ""}{item.note ? ` · “${item.note}”` : ""}</div>
              <div className="mt-1 text-xs text-[#75685e]">Unit price: {money(item.unitPrice)}</div>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <button onClick={() => changeQuantity(item.key, -1)} aria-label={`Remove one ${item.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#ded3c7]"><Minus size={15} /></button>
                <span aria-label="Quantity" className="min-w-6 text-center text-sm font-semibold">{item.quantity}</span>
                <button onClick={() => changeQuantity(item.key, 1)} aria-label={`Add one ${item.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#ded3c7]"><Plus size={15} /></button>
                <b className="ml-auto whitespace-nowrap text-sm">Line total: {money(item.unitPrice * item.quantity)}</b>
                <button onClick={() => changeQuantity(item.key, -item.quantity)} aria-label={`Remove ${item.name} from cart`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-red-700"><Trash2 size={17} /></button>
              </div>
            </div>
          </div>)}

          {!!cart.length && <form id="checkout-form" onSubmit={(event) => { event.preventDefault(); checkout(new FormData(event.currentTarget)); }} className="space-y-3 pt-5">
            <fieldset>
              <legend className="mb-2 font-serif text-lg font-semibold">Payment method</legend>
              <div className="grid gap-2">
                {paymentMethods.map((method) => <label key={method} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm ${paymentMethod === method ? "border-[#c85a32] bg-[#f7eee8]" : "border-[#ded3c7] bg-white"}`}>
                  <input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="h-4 w-4 accent-[#c85a32]" />
                  <span>{method}</span>
                </label>)}
              </div>
            </fieldset>
            <h3 className="pt-2 font-serif text-lg font-semibold">Delivery details</h3>
            <input required name="name" autoComplete="name" placeholder="Your name" className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm" />
            <input required name="phone" type="tel" autoComplete="tel" placeholder="Phone number" className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm" />
            <input required={!pickup} name="address" autoComplete="street-address" placeholder={pickup ? "Address (not needed for pickup)" : "Delivery address"} className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm" />
            <select required name="zone" value={zoneId} onChange={(event) => setZoneId(event.target.value)} className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm"><option value="" disabled>Delivery area</option>{catalog.zones.filter((zone) => zone.active).map((zone) => <option key={zone.id} value={zone.id}>{zone.name} · {zone.fee ? money(zone.fee) : "Free"}</option>)}</select>
            <div className="grid grid-cols-2 gap-3"><input required type="date" name="deliveryDate" min={new Date().toISOString().slice(0, 10)} className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm" /><select required name="timeSlot" defaultValue="" className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm"><option value="" disabled>Time slot</option><option>10 am – 1 pm</option><option>1 pm – 4 pm</option><option>4 pm – 7 pm</option></select></div>
            {checkoutError && <p role="alert" className="text-sm text-red-700">{checkoutError}</p>}
          </form>}
        </div>
        {!!cart.length && <div className="border-t border-[#e8dfd5] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex justify-between text-sm"><span>Subtotal</span><b>{money(subtotal)}</b></div>
          <div className="mt-1 flex justify-between text-sm"><span>Delivery</span><b>{selectedZone ? money(appliedDeliveryFee) : "Choose area"}</b></div>
          {freeDeliveryThreshold > 0 && selectedZone && selectedZone.fee > 0 && !pickup && (qualifiesForFreeDelivery
            ? <p className="mt-2 rounded-lg bg-[#e6eee0] px-3 py-2 text-xs font-medium text-[#44633f]">Your order qualifies for free delivery.</p>
            : <p className="mt-2 rounded-lg bg-[#efe6dc] px-3 py-2 text-xs text-[#75685e]">Add {money(freeDeliveryThreshold - subtotal)} more for FREE delivery.</p>)}
          <div className="mt-2 flex justify-between border-t border-[#e8dfd5] pt-2 font-semibold"><span>Total</span><b>{money(subtotal + appliedDeliveryFee)}</b></div>
          <button form="checkout-form" type="submit" disabled={!catalog.settings.isOpen} className="mt-4 min-h-12 w-full rounded-full bg-[#c85a32] py-3.5 font-semibold text-white disabled:bg-[#d9cfc5]">{catalog.settings.isOpen ? "Order on WhatsApp" : "Orders currently paused"}</button>
          <p className="mt-2 text-center text-xs text-[#75685e]">Delivery fee and payment method are included in your WhatsApp order.</p>
        </div>}
      </aside>
    </div>}

    {cart.length > 0 && !cartOpen && <StickyCartBar itemCount={itemCount} subtotal={subtotal} onOpen={() => { trackEvent("cart_opened"); setCartOpen(true); }} />}
  </>;
}
