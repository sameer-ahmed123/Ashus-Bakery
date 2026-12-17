"use client";

import Image from "next/image";
import { ArrowUpRight, CakeSlice, ChefHat, ChevronLeft, ChevronRight, MapPin, Minus, Plus, Search, ShoppingBag, Trash2, UtensilsCrossed, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type UIEvent } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { captureAppError, trackEvent } from "@/lib/analytics";
import { getProductImages } from "@/lib/product-images";
import { isCustomerProduct } from "@/lib/customer-products";
import { generateWhatsAppOrderUrl, type CustomerDetails } from "@/lib/whatsapp";
import { backdropMotion, cardMotion, drawerMotion, microSpring, modalMotion, sheetMotion } from "@/lib/motion";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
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

export function Storefront({ catalog, bakeryName, neighborhood, city }: { catalog: Catalog; bakeryName: string; neighborhood: string; city: string }) {
  const prefersReducedMotion = useReducedMotion();
  const [isSmallScreen, setIsSmallScreen] = useState(false);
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
  const [reviewCustomer, setReviewCustomer] = useState<CustomerDetails | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 639px)");
    const updateScreenSize = () => setIsSmallScreen(mediaQuery.matches);
    updateScreenSize();
    mediaQuery.addEventListener("change", updateScreenSize);
    return () => mediaQuery.removeEventListener("change", updateScreenSize);
  }, []);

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
          const savedImage = typeof value.imageUrl === "string" ? value.imageUrl :
            typeof value.image === "string" ? value.image : "";
          if (!productId || !name || !Number.isFinite(unitPrice) || unitPrice <= 0 ||
              !Number.isInteger(quantity) || quantity <= 0) return [];
          const product = catalog.products.find((item) => item.id === productId);
          const variant = product?.variants.find((item) => item.id === (typeof value.variantId === "string" ? value.variantId : variantLabel));
          if (!product?.inStock || !variant) return [];
          const item = {
            productId,
            name: product.name,
            imageUrl: getProductImages(product)[0] || getProductImages({ imageUrl: savedImage })[0] || "",
            variantId: variant.id,
            variantLabel: variant.label,
            optionLabel: typeof value.optionLabel === "string" ? value.optionLabel :
              typeof value.flavor === "string" ? "Flavor" : undefined,
            option,
            note,
            unitPrice: variant.price,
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
  }, [catalog.products]);
  useEffect(() => { if (cartHydrated) localStorage.setItem("ashus-cart", JSON.stringify(cart)); }, [cart, cartHydrated]);
  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(searchInput.trim().toLocaleLowerCase()), 180);
    return () => window.clearTimeout(timer);
  }, [searchInput]);
  useEffect(() => setReviewCustomer(null), [cart, zoneId, paymentMethod]);

  useEffect(() => {
    if (!selected && !cartOpen) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (selected) setSelected(null);
        else setCartOpen(false);
      }
      if (event.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>(selected ? '[role="dialog"][aria-labelledby="product-title"]' : '[role="dialog"][aria-label="Your cart and checkout"]');
      if (!dialog) return;
      const controls = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])')];
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [selected, cartOpen]);

  const storefrontProducts = useMemo(() => catalog.products.filter(isCustomerProduct), [catalog.products]);
  const categories = useMemo(() => ["All", ...new Set(storefrontProducts.map((item) => item.category))], [storefrontProducts]);
  const visible = useMemo(() => storefrontProducts.filter((item) => {
    if (category !== "All" && item.category !== category) return false;
    if (!searchQuery) return true;
    const searchable = [item.name, item.description, item.category, ...(item.options || [])].join(" ").toLocaleLowerCase();
    return searchable.includes(searchQuery);
  }).slice().reverse(), [storefrontProducts, category, searchQuery]);
  const subtotal = cart.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const selectedZone = catalog.zones.find((item) => item.id === zoneId && item.active);
  const pickup = selectedZone ? isPickupZone(selectedZone.name) : false;
  const freeDeliveryThreshold = catalog.settings.freeDeliveryThreshold ?? 0;
  const qualifiesForFreeDelivery = Boolean(selectedZone && !pickup && freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold);
  const appliedDeliveryFee = selectedZone ? (pickup || qualifiesForFreeDelivery ? 0 : selectedZone.fee) : 0;
  const galleryImages = selected ? getProductImages(selected) : [];
  const displayGalleryImages = galleryImages;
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
    galleryTrack.current?.scrollTo({ left: index * galleryTrack.current.clientWidth, behavior: prefersReducedMotion ? "auto" : "smooth" });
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
  function prepareCheckout(form: FormData) {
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
    setReviewCustomer(customer);
  }
  function sendReviewedOrder() {
    if (!reviewCustomer) return;
    try {
      const result = generateWhatsAppOrderUrl(cart, reviewCustomer, catalog.settings.phone);
      trackEvent("whatsapp_checkout_initiated", { value: result.total, item_count: itemCount, order_reference: result.reference });
      window.location.assign(result.url);
    } catch (error) {
      captureAppError(error, { feature: "whatsapp_checkout" });
      setCheckoutError("We couldn't open WhatsApp just now. Please try again or contact us directly.");
    }
  }

  function renderProductCard(product: Product, featured = false) {
    const productImage = getProductImages(product)[0];
    const quickAdd = product.variants.length === 1 && !product.options?.length && !product.allowCustomNote;
    const quantity = quickAdd ? quickQuantity(product) : 0;
    return <m.article key={product.id} layout variants={prefersReducedMotion ? undefined : cardMotion} initial={prefersReducedMotion ? false : "hidden"} animate={prefersReducedMotion ? undefined : "visible"} exit={prefersReducedMotion ? undefined : "exit"} transition={microSpring} className={`flex h-full flex-col overflow-hidden rounded-3xl border bg-white ${featured ? "border-[#c85a32]/50 shadow-md sm:col-span-2" : "border-[#e8dfd5]"}`}>
      <button type="button" onClick={() => configure(product)} aria-label={`View ${product.name} details`} className={`pressable flex flex-1 text-left ${featured ? "flex-col sm:flex-row" : "flex-col"}`}>
        <div className={`relative w-full overflow-hidden bg-[#efe6dc] ${featured ? "aspect-[4/3] sm:aspect-auto sm:min-h-72 sm:w-1/2" : "aspect-[4/3]"}`}>
          {productImage
            ? <Image src={productImage} alt={`${product.name}, freshly prepared by ${bakeryName}`} width={900} height={675} sizes={featured ? "(max-width: 640px) 100vw, 50vw" : "(max-width: 768px) 100vw, 33vw"} className="h-full w-full object-cover" />
            : <div aria-hidden="true" className="grid h-full min-h-48 place-items-center text-[#a94727]">{product.category.toLowerCase().includes("cake") || product.category.toLowerCase().includes("dessert") ? <CakeSlice size={48} strokeWidth={1.4} /> : <UtensilsCrossed size={48} strokeWidth={1.4} />}</div>}
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            {!product.inStock && <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#2c1e16]">Sold out</span>}
            {product.badge && <span className="rounded-full bg-[#2c1e16] px-3 py-1.5 text-xs font-semibold text-white">{product.badge}</span>}
          </div>
        </div>
        <div className={`flex w-full flex-1 flex-col p-5 ${featured ? "justify-center sm:w-1/2 sm:p-8" : ""}`}>
          {featured && <p className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-[#a94727]"><ChefHat size={17} /> Featured from our kitchen</p>}
          <p className="text-sm text-[#75685e]">{product.category}</p>
          <div className="mt-1 flex items-start justify-between gap-3"><h3 className="font-display line-clamp-2 min-h-14 min-w-0 break-words text-xl font-semibold">{product.name}</h3><span className="tabular-nums shrink-0 text-sm font-semibold">From {money(Math.min(...product.variants.map((variant) => variant.price)))}</span></div>
          <p className="mt-2 line-clamp-2 text-sm leading-5 text-[#75685e]">{product.description}</p>
        </div>
      </button>
      <div className="px-5 pb-5 pt-0 sm:px-6">
        {!product.inStock || !catalog.settings.isOpen
          ? <button disabled className="min-h-11 w-full rounded-full bg-[#efe6dc] py-3 text-sm font-semibold text-[#2c1e16]">{!product.inStock ? "Sold out" : "Orders paused"}</button>
          : quickAdd
            ? quantity > 0
              ? <div className="flex min-h-11 items-center justify-between rounded-full border border-[#a94727] px-3">
                <button onClick={() => changeQuickQuantity(product, -1)} aria-label={`Remove one ${product.name}`} className="pressable grid h-11 w-11 place-items-center rounded-full hover:bg-[#f3e5dc]"><Minus size={17} /></button>
                <span className="tabular-nums text-sm font-semibold">{quantity} in cart</span>
                <button onClick={() => changeQuickQuantity(product, 1)} aria-label={`Add one ${product.name}`} className="pressable grid h-11 w-11 place-items-center rounded-full hover:bg-[#f3e5dc]"><Plus size={17} /></button>
              </div>
              : <button onClick={() => addQuickProduct(product)} className="pressable min-h-11 w-full rounded-full bg-[#a94727] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#8e391f]">Add to cart</button>
            : <button onClick={() => configure(product)} className="pressable min-h-11 w-full rounded-full bg-[#a94727] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#8e391f]">Choose size &amp; options</button>}
      </div>
    </m.article>;
  }

  const featuredProduct = visible.find((item) => item.isFeatured);
  const regularProducts = visible.filter((item) => item.id !== featuredProduct?.id);

  return <>
    <header className="sticky top-0 z-30 border-b border-[#e8dfd5] bg-[#faf7f2]/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
        <a href="#" className="pressable font-display min-w-0 truncate text-xl font-bold tracking-tight">{bakeryName}<span className="text-[#a94727]">.</span></a>
        <div className="flex shrink-0 items-center gap-3 text-sm sm:gap-5">
          <a href="#menu" className="pressable hidden sm:inline hover:text-[#a94727]">Our menu</a>
          <a href="#menu" className="pressable min-h-11 inline-flex items-center rounded-full px-2 text-sm sm:hidden">Menu</a>
          <button onClick={() => { trackEvent("cart_opened"); setCartOpen(true); }} aria-label={`Review cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`} className="pressable relative grid h-11 w-11 place-items-center rounded-full border border-[#ded3c7]">
            <ShoppingBag size={19} />{itemCount > 0 && <span className="tabular-nums absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#a94727] px-1 text-[11px] text-white">{itemCount}</span>}
          </button>
        </div>
      </nav>
    </header>

    <main>
      <Hero bakeryName={bakeryName} neighborhood={neighborhood} city={city} settings={catalog.settings} zones={catalog.zones} />

      {catalog.settings.announcement && <div className="bg-[#2c1e16] px-5 py-3 text-center text-sm text-[#faf7f2]">{catalog.settings.announcement}</div>}
      <section id="menu" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-12 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div><h2 className="font-display text-3xl font-semibold sm:text-4xl">Explore the menu</h2><p className="mt-2 text-sm text-[#75685e]">Browse by category or search for a dish.</p></div>
        </div>
        <label className="mt-7 flex min-h-12 items-center gap-3 rounded-2xl border border-[#ded3c7] bg-white px-4 focus-within:border-[#a94727]">
          <Search size={18} className="shrink-0 text-[#75685e]" />
          <input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search meals, cakes, flavors..." aria-label="Search menu" className="min-w-0 flex-1 bg-transparent py-3 text-sm" />
          {searchInput && <button type="button" onClick={() => setSearchInput("")} aria-label="Clear menu search" className="pressable grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#75685e] hover:bg-[#f3e5dc]"><X size={18} /></button>}
        </label>
        <div className="mt-2 flex min-h-6 items-center justify-between gap-3 text-xs text-[#75685e]">
          <span aria-live="polite">{visible.length} {visible.length === 1 ? "item" : "items"}</span>
          {(category !== "All" || searchInput) && <button type="button" onClick={() => { setCategory("All"); setSearchInput(""); }} className="pressable min-h-11 px-2 font-semibold text-[#a94727]">Reset filters</button>}
        </div>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-2">{categories.map((item) => <m.button layout transition={microSpring} key={item} onClick={() => setCategory(item)} aria-pressed={category === item} className={`pressable relative min-h-11 shrink-0 rounded-full px-4 py-2 text-sm ${category === item ? "text-white" : "border border-[#ded3c7] hover:border-[#a94727]"}`}>
          {category === item && <m.span layoutId="active-category-pill" className="absolute inset-0 rounded-full bg-[#2c1e16]" transition={microSpring} />}
          <span className="relative z-10">{item}</span>
        </m.button>)}</div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {featuredProduct && renderProductCard(featuredProduct, true)}
            {regularProducts.map((product) => renderProductCard(product))}
          </AnimatePresence>
        </div>
        {!visible.length && <p className="py-12 text-center text-[#75685e]">{searchQuery ? "No menu items match your search." : "No treats in this category just yet."}</p>}
      </section>
      <section aria-labelledby="delivery-title" className="border-y border-[#e3d8cd] bg-[#f3e5dc]">
        <div className="mx-auto grid max-w-6xl gap-7 px-5 py-12 sm:py-14 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
          <div>
            <h2 id="delivery-title" className="font-display text-3xl font-semibold">Delivery &amp; pickup</h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-[#66584d]">Choose a nearby delivery area at checkout, or collect your order yourself.</p>
          </div>
          <ul className="divide-y divide-[#ded3c7] border-y border-[#ded3c7]">
            {catalog.zones.filter((zone) => zone.active).map((zone) => <li key={zone.id} className="flex items-center justify-between gap-4 py-3 text-sm">
              <span className="inline-flex min-w-0 items-center gap-2"><MapPin size={16} className="shrink-0 text-[#a94727]" />{zone.name}</span>
              <b className="tabular-nums shrink-0">{zone.fee ? money(zone.fee) : "Free"}</b>
            </li>)}
            {!catalog.zones.some((zone) => zone.active) && <li className="py-3 text-sm text-[#66584d]">Message us to check delivery in your area.</li>}
          </ul>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <div className="grid gap-6 rounded-[1.75rem] bg-[#2c1e16] p-6 text-[#faf7f2] sm:grid-cols-[1fr_auto] sm:items-center sm:p-10">
          <div>
            <h2 className="font-display max-w-xl text-3xl font-semibold">Planning a celebration or family meal?</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#f3e5dc]">Tell us what you have in mind and we’ll help plan a custom cake or catering platter.</p>
          </div>
          <a href={inquiryUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("custom_inquiry_clicked")} className="pressable inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#faf7f2] px-5 py-3 text-sm font-semibold text-[#2c1e16] transition-colors hover:bg-white">Ask about a custom order <ArrowUpRight size={17} /></a>
        </div>
      </section>
    </main>
    <Footer phone={catalog.settings.phone} address={catalog.settings.address} />
    {cart.length > 0 && !cartOpen && <div className="h-20 md:hidden" aria-hidden="true" />}

    <AnimatePresence initial={false}>
    {selected && <m.div key="product-modal-backdrop" variants={backdropMotion} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 z-50 flex items-end justify-center bg-[#21160f]/55 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
      <m.section role="dialog" aria-modal="true" aria-labelledby="product-title" variants={isSmallScreen ? sheetMotion : modalMotion} initial="hidden" animate="visible" exit="exit" className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#faf7f2] p-6 sm:rounded-3xl" onKeyDown={(event) => { if (event.key === "Escape") setSelected(null); }}>
        <div className="flex justify-between gap-3"><h2 id="product-title" className="font-display text-2xl font-semibold">{selected.name}</h2><button autoFocus onClick={() => setSelected(null)} aria-label="Close product details" className="pressable grid h-11 w-11 shrink-0 place-items-center"><X /></button></div>
        <div className="relative mt-5 overflow-hidden rounded-2xl bg-[#efe6dc] sm:max-h-[420px]">
          {displayGalleryImages.length
            ? <div ref={galleryTrack} onScroll={syncGalleryPosition} className="flex snap-x snap-mandatory overflow-x-auto touch-pan-x motion-reduce:scroll-auto">
              {displayGalleryImages.map((image, index) => <div key={`${image}-${index}`} className="relative aspect-[4/3] w-full flex-none snap-center">
                <Image src={image} alt={`${selected.name}, product photo ${index + 1}`} fill sizes="(max-width: 640px) 100vw, 600px" className="object-cover" />
              </div>)}
            </div>
            : <div aria-hidden="true" className="grid aspect-[4/3] place-items-center bg-gradient-to-br from-[#efe6dc] to-[#e3d2c1] text-[#a94727]">{selected.category.toLowerCase().includes("cake") || selected.category.toLowerCase().includes("dessert") ? <CakeSlice size={52} strokeWidth={1.4} /> : <UtensilsCrossed size={52} strokeWidth={1.4} />}</div>}
          {galleryImages.length > 1 && <>
            <button onClick={() => inspectPhoto((galleryIndex + galleryImages.length - 1) % galleryImages.length)} aria-label="Previous product photo" className="pressable absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90"><ChevronLeft /></button>
            <button onClick={() => inspectPhoto((galleryIndex + 1) % galleryImages.length)} aria-label="Next product photo" className="pressable absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90"><ChevronRight /></button>
          </>}
        </div>
        {galleryImages.length > 1 && <div className="mt-2 flex items-center justify-between text-xs text-[#75685e]"><span className="tabular-nums">Photo {galleryIndex + 1} of {galleryImages.length}</span><span>Swipe or scroll to see more</span></div>}
        {galleryImages.length > 1 && <div role="group" className="mt-3 flex snap-x gap-2 overflow-x-auto pb-1" aria-label={`${selected.name} photo choices`}>
          {galleryImages.map((image, index) => <m.button layout key={image} onClick={() => inspectPhoto(index)} aria-label={`Show product photo ${index + 1}`} aria-pressed={galleryIndex === index} transition={microSpring} className="pressable relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 border-transparent">
            {galleryIndex === index && <m.span layoutId="active-gallery-thumbnail" className="pointer-events-none absolute inset-0 z-10 rounded-lg ring-2 ring-inset ring-[#a94727]" transition={microSpring} />}
            <Image src={image} alt={`${selected.name}, product photo ${index + 1}`} fill sizes="80px" className="object-cover" />
          </m.button>)}
        </div>}
        <label className="mt-5 block text-sm font-semibold">Size / portion<select value={variantId} onChange={(event) => setVariantId(event.target.value)} className="tabular-nums mt-2 w-full rounded-xl border border-[#ded3c7] bg-white p-3">{selected.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.label} — {money(variant.price)}</option>)}</select></label>
        {selected.options?.length ? <label className="mt-4 block text-sm font-semibold">{selected.optionsLabel || "Choose an option"}<select value={option} onChange={(event) => setOption(event.target.value)} className="mt-2 w-full rounded-xl border border-[#ded3c7] bg-white p-3">{selected.options.map((item) => <option key={item}>{item}</option>)}</select></label> : null}
        {selected.allowCustomNote && <label className="mt-4 block text-sm font-semibold">{selected.customNoteLabel || "Special instructions"}<textarea value={note} maxLength={200} onChange={(event) => setNote(event.target.value)} rows={2} className="mt-2 w-full rounded-xl border border-[#ded3c7] bg-white p-3" placeholder="Add a note for the kitchen" /></label>}
        {selected.prepTimeNotice && <p className="mt-4 rounded-xl bg-[#efe6dc] p-3 text-sm text-[#66584d]">{selected.prepTimeNotice}</p>}
        <button onClick={addConfiguredProduct} className="pressable mt-6 min-h-12 w-full rounded-full bg-[#a94727] py-3.5 font-semibold text-white">Add to cart · <span className="tabular-nums">{money(selected.variants.find((variant) => variant.id === variantId)?.price || 0)}</span></button>
      </m.section>
    </m.div>}
    </AnimatePresence>

    <AnimatePresence initial={false}>
    {cartOpen && <m.div key="cart-backdrop" variants={backdropMotion} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 z-50 flex items-end justify-center bg-[#21160f]/55 backdrop-blur-sm sm:items-stretch sm:justify-end" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
      <m.aside role="dialog" aria-modal="true" aria-label="Your cart and checkout" variants={isSmallScreen ? sheetMotion : drawerMotion} initial="hidden" animate="visible" exit="exit" className="flex h-[92dvh] w-full max-w-md flex-col rounded-t-3xl bg-[#faf7f2] shadow-xl sm:h-full sm:rounded-none" onKeyDown={(event) => { if (event.key === "Escape") setCartOpen(false); }}>
        <div className="flex items-center justify-between border-b border-[#e8dfd5] p-5"><h2 className="font-display text-2xl font-semibold">Your order</h2><button autoFocus onClick={() => setCartOpen(false)} aria-label="Close cart" className="pressable grid h-11 w-11 place-items-center"><X /></button></div>
        <div className="flex-1 overflow-y-auto p-5">
          {!cart.length ? <p className="py-10 text-center text-[#75685e]">Your cart is waiting for something delicious.</p> : <AnimatePresence initial={false}>{cart.map((item) => <m.div layout key={item.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={microSpring} className="flex gap-3 border-b border-[#e8dfd5] py-4">
            <div className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#efe6dc] text-[#a94727]">{item.imageUrl ? <Image src={item.imageUrl} alt={`${item.name}, selected for your order`} width={400} height={400} sizes="64px" className="h-full w-full object-cover" /> : <UtensilsCrossed aria-hidden="true" size={24} />}</div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{item.name}</div>
              <div className="text-xs text-[#75685e]">{item.variantLabel}{item.option ? ` · ${item.optionLabel || "Choice"}: ${item.option}` : ""}{item.note ? ` · “${item.note}”` : ""}</div>
              <div className="mt-1 text-xs text-[#75685e]">Unit price: <span className="tabular-nums">{money(item.unitPrice)}</span></div>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <button onClick={() => changeQuantity(item.key, -1)} aria-label={`Remove one ${item.name}`} className="pressable grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#ded3c7]"><Minus size={15} /></button>
                <span aria-label="Quantity" className="tabular-nums min-w-6 text-center text-sm font-semibold">{item.quantity}</span>
                <button onClick={() => changeQuantity(item.key, 1)} aria-label={`Add one ${item.name}`} className="pressable grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#ded3c7]"><Plus size={15} /></button>
                <b className="tabular-nums ml-auto whitespace-nowrap text-sm">Line total: {money(item.unitPrice * item.quantity)}</b>
                <button onClick={() => changeQuantity(item.key, -item.quantity)} aria-label={`Remove ${item.name} from cart`} className="pressable grid h-11 w-11 shrink-0 place-items-center rounded-lg text-red-700"><Trash2 size={17} /></button>
              </div>
            </div>
          </m.div>)}</AnimatePresence>}

          {!!cart.length &&           <form id="checkout-form" onSubmit={(event) => { event.preventDefault(); prepareCheckout(new FormData(event.currentTarget)); }} className="space-y-3 pt-5">
            <fieldset>
              <legend className="font-display mb-2 text-lg font-semibold">Payment method</legend>
              <div className="grid gap-2">
                {paymentMethods.map((method) => <label key={method} className={`pressable flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm ${paymentMethod === method ? "border-[#c85a32] bg-[#f7eee8]" : "border-[#ded3c7] bg-white"}`}>
                  <input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="h-4 w-4 accent-[#c85a32]" />
                  <span>{method}</span>
                </label>)}
              </div>
            </fieldset>
            <h3 className="font-display pt-2 text-lg font-semibold">Delivery details</h3>
            <input required name="name" autoComplete="name" placeholder="Your name" className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm" />
            <input required name="phone" type="tel" autoComplete="tel" placeholder="Phone number" className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm" />
            {!pickup && <input required name="address" autoComplete="street-address" placeholder="Delivery address" className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm" />}
            <select required name="zone" value={zoneId} onChange={(event) => setZoneId(event.target.value)} className="tabular-nums w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm"><option value="" disabled>Delivery area</option>{catalog.zones.filter((zone) => zone.active).map((zone) => <option key={zone.id} value={zone.id}>{zone.name} · {zone.fee ? money(zone.fee) : "Free"}</option>)}</select>
            {selectedZone && <p className="rounded-lg bg-[#efe6dc] px-3 py-2 text-xs text-[#66584d]">{pickup ? "Pickup has no delivery fee." : `${selectedZone.name} delivery: ${money(appliedDeliveryFee)}${freeDeliveryThreshold > 0 && qualifiesForFreeDelivery ? " — free delivery applied" : ""}`}</p>}
            <div className="grid gap-3 sm:grid-cols-2"><input required type="date" name="deliveryDate" min={new Date().toISOString().slice(0, 10)} className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm" /><select required name="timeSlot" defaultValue="" className="w-full rounded-xl border border-[#ded3c7] bg-white p-3 text-sm"><option value="" disabled>Time slot</option><option>10 am – 1 pm</option><option>1 pm – 4 pm</option><option>4 pm – 7 pm</option></select></div>
            {checkoutError && <p role="alert" className="text-sm text-red-700">{checkoutError}</p>}
          </form>}
        </div>
        {!!cart.length && <div className="border-t border-[#e8dfd5] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex justify-between text-sm"><span>Subtotal</span><b className="tabular-nums">{money(subtotal)}</b></div>
          <div className="mt-1 flex justify-between text-sm"><span>Delivery</span><b className="tabular-nums">{selectedZone ? money(appliedDeliveryFee) : "Choose area"}</b></div>
          {freeDeliveryThreshold > 0 && selectedZone && selectedZone.fee > 0 && !pickup && (qualifiesForFreeDelivery
            ? <p className="mt-2 rounded-lg bg-[#e6eee0] px-3 py-2 text-xs font-medium text-[#44633f]">Your order qualifies for free delivery.</p>
            : <p className="mt-2 rounded-lg bg-[#efe6dc] px-3 py-2 text-xs text-[#66584d]">Add <span className="tabular-nums">{money(freeDeliveryThreshold - subtotal)}</span> more for FREE delivery.</p>)}
          <div className="mt-2 flex justify-between border-t border-[#e8dfd5] pt-2 font-semibold"><span>Total</span><b className="tabular-nums">{money(subtotal + appliedDeliveryFee)}</b></div>
          {reviewCustomer ? <div role="alertdialog" aria-label="Review your order" className="mt-3 rounded-2xl border border-[#ded3c7] bg-white p-3">
            <p className="text-sm font-semibold">Review before sending</p>
            <p className="mt-1 text-xs leading-5 text-[#75685e]">{reviewCustomer.name} · {reviewCustomer.phone}<br />{reviewCustomer.zone} · {reviewCustomer.paymentMethod}<br />{reviewCustomer.deliveryDate}, {reviewCustomer.timeSlot}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setReviewCustomer(null)} className="pressable min-h-12 rounded-full border border-[#ded3c7] px-3 text-sm font-semibold">Edit details</button>
              <button type="button" onClick={sendReviewedOrder} className="pressable min-h-12 rounded-full bg-[#a94727] px-3 text-sm font-semibold text-white">Confirm &amp; send</button>
            </div>
          </div> : <>
            <button form="checkout-form" type="submit" disabled={!catalog.settings.isOpen} className="pressable mt-4 min-h-12 w-full rounded-full bg-[#a94727] py-3.5 font-semibold text-white transition-colors hover:bg-[#8e391f] disabled:bg-[#efe6dc] disabled:text-[#66584d]">{catalog.settings.isOpen ? "Review & send on WhatsApp" : "Orders currently paused"}</button>
            <p className="mt-2 text-center text-xs text-[#75685e]">You will review the final amount before opening WhatsApp.</p>
          </>}
        </div>}
      </m.aside>
    </m.div>}
    </AnimatePresence>

    <AnimatePresence initial={false}>
      {cart.length > 0 && !cartOpen && <StickyCartBar itemCount={itemCount} subtotal={subtotal} onOpen={() => { trackEvent("cart_opened"); setCartOpen(true); }} />}
    </AnimatePresence>
  </>;
}
