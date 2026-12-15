'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useCartActions } from '@/context/CartContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import ProductWishlistButton from '@/components/ProductWishlistButton';
import { cn } from '@/lib/utils';
import { BellRing, ShoppingCart, Share2, Minus, Plus, BadgeCheck, PackageCheck, Truck, ShieldCheck } from 'lucide-react';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { toast } from 'sonner';
import { buildProductWhatsAppMessage, createWhatsAppUrl } from '@/lib/whatsapp';
import { SITE_NAME } from '@/lib/siteSeo';
import { DELIVERY_DAYS_MAJOR_CITIES, DELIVERY_DAYS_OTHER_CITIES, DISPATCH_HOURS, RETURN_WINDOW_DAYS } from '@/lib/storePolicy';
import { getProductTagById } from '@/lib/productTags';
import { flyToCart } from '@/lib/flyToCart';
import FlashSaleTimer, { useFlashSaleActive } from '@/components/FlashSaleTimer';
import { useActionLock } from '@/hooks/useActionLock';
import { formatPrice } from '@/lib/pricing';

export function ProductSocialActions({ product, className = '' }) {
    const handleShare = async () => {
        const url = typeof window !== 'undefined' ? window.location.href : '';
        const title = product.Name || product.name || 'Check out this product!';

        if (navigator.share) {
            try {
                await navigator.share({ title, url });
            } catch (err) {
                // User cancelled
            }
        } else {
            try {
                await navigator.clipboard.writeText(url);
                toast.success('Link copied to clipboard!');
            } catch {
                toast.error('Failed to copy link.');
            }
        }
    };

    const secondaryActionClass =
        "h-11 shrink-0 rounded-xl border-[color:color-mix(in_oklab,var(--color-primary)_16%,var(--color-border))] bg-[color:color-mix(in_oklab,var(--color-input)_92%,white)] text-foreground shadow-[0_1px_0_color-mix(in_oklab,var(--color-background)_65%,white)] transition-all duration-300 hover:bg-[color:color-mix(in_oklab,var(--color-muted)_74%,white)] active:scale-[0.96]";

    return (
        <div className={cn('flex gap-3', className)}>
            <Button
                onClick={handleShare}
                variant="outline"
                className={cn(secondaryActionClass, "size-11 px-0 hover:text-blue-500 hover:border-blue-500/40 hover:bg-blue-50/50 dark:hover:bg-blue-500/10")}
                title="Share"
            >
                <Share2 className="size-5" />
            </Button>
            <ProductWishlistButton
                product={product}
                mode="detail"
                className={cn(secondaryActionClass, "hidden md:inline-flex size-11 shrink-0 px-0 [&>span]:hidden hover:text-red-500 hover:border-red-500/40 hover:bg-red-50/50 dark:hover:bg-red-500/10")}
                title="Save to Wishlist"
            />
        </div>
    );
}

export function ProductWhatsAppOrderButton({ product, whatsappNumber = '', storeName = SITE_NAME, className = '' }) {
    const handleWhatsApp = () => {
        const name = product.Name || product.name || 'this product';
        const url = typeof window !== 'undefined' ? window.location.href : '';
        const message = buildProductWhatsAppMessage({
            productName: name,
            productUrl: url,
            storeName,
        });
        const whatsappUrl = createWhatsAppUrl(whatsappNumber, message);
        if (!whatsappUrl) {
            toast.error('WhatsApp number is not available right now.');
            return;
        }
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    };

    return (
        <button
            type="button"
            onClick={handleWhatsApp}
            className={cn(
                "w-full h-9 flex items-center justify-center gap-2 rounded-lg border border-border bg-card hover:bg-muted/60 text-foreground font-medium text-sm transition-all duration-200 active:scale-[0.98] cursor-pointer shadow-none",
                className
            )}
        >
            <WhatsAppIcon className="size-4.5 text-[#25D366] shrink-0" />
            <span className="font-medium text-[13.5px] text-foreground">Order on WhatsApp</span>
        </button>
    );
}

export function ProductWhatsAppTextLink({ product, whatsappNumber = '', storeName = SITE_NAME, className = '' }) {
    const handleWhatsApp = (e) => {
        e.preventDefault();
        const name = product.Name || product.name || 'this product';
        const url = typeof window !== 'undefined' ? window.location.href : '';
        const message = buildProductWhatsAppMessage({
            productName: name,
            productUrl: url,
            storeName,
        });
        const whatsappUrl = createWhatsAppUrl(whatsappNumber, message);
        if (!whatsappUrl) {
            toast.error('WhatsApp number is not available right now.');
            return;
        }
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    };

    return (
        <a
            href="#"
            onClick={handleWhatsApp}
            className={cn(
                "inline-flex items-center text-[14px] font-medium text-muted-foreground hover:text-foreground transition-colors underline underline-offset-4",
                className
            )}
        >
            Order on WhatsApp instead
        </a>
    );
}

export default function ProductActions({ product, whatsappNumber = '', storeName = SITE_NAME, basePrice = 0, compareAtPrice = null }) {
    const { addToCart, setIsCartOpen, setIsSidebarOpen } = useCartActions();
    const router = useRouter();
    const packOptions = Array.isArray(product?.packOptions) ? product.packOptions : [];
    const [selectedPack, setSelectedPack] = useState(packOptions.length > 0 ? packOptions[0] : null);
    const variants = Array.isArray(product?.variants) ? product.variants : [];
    const [selectedVariant, setSelectedVariant] = useState(variants.length > 0 ? variants[0] : null);
    const addLock = useActionLock();
    const buyLock = useActionLock();
    const [didJustAdd, setDidJustAdd] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [notifyModalOpen, setNotifyModalOpen] = useState(false);
    const [notifySubmitting, setNotifySubmitting] = useState(false);
    const [notifyForm, setNotifyForm] = useState({
        whatsappNumber: '',
        email: '',
    });
    const [isBottomNavHidden, setIsBottomNavHidden] = useState(false);
    const mainActionsRef = useRef(null);
    const [showStickyBar, setShowStickyBar] = useState(false);

    useEffect(() => {
        const target = mainActionsRef.current;
        if (!target || typeof IntersectionObserver === 'undefined') return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
            },
            { threshold: 0 }
        );

        observer.observe(target);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        router.prefetch('/checkout');
    }, [router]);

    useEffect(() => {
        const updateFromAttr = () => {
            const isHidden = document.documentElement.getAttribute('data-nav-hidden') === 'true';
            setIsBottomNavHidden(prev => prev !== isHidden ? isHidden : prev);
        };

        const observer = new MutationObserver(updateFromAttr);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-nav-hidden'] });

        let frameId = null;
        let lastScrollY = window.scrollY;
        const handleScroll = () => {
            if (frameId !== null) return;
            frameId = window.requestAnimationFrame(() => {
                frameId = null;
                const currentScrollY = window.scrollY;
                let nextHidden = false;
                if (currentScrollY <= 16) {
                    nextHidden = false;
                } else if (currentScrollY > lastScrollY + 30 && currentScrollY > 80) {
                    nextHidden = true;
                } else if (currentScrollY < lastScrollY - 12) {
                    nextHidden = false;
                } else {
                    lastScrollY = currentScrollY;
                    return;
                }
                lastScrollY = currentScrollY;
                setIsBottomNavHidden(prev => prev !== nextHidden ? nextHidden : prev);
            });
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', handleScroll);
            if (frameId !== null) window.cancelAnimationFrame(frameId);
        };
    }, []);

    const increment = () => setQuantity(q => q + 1);
    const decrement = () => setQuantity(q => (q > 1 ? q - 1 : 1));

    const handleAddToCart = (event) => addLock.run(async () => {
        if (isOutOfStock) return;
        if (event?.currentTarget) {
            const imageSrc = product?.Images?.[0]?.url || product?.images?.[0]?.url || (typeof product?.images?.[0] === 'string' ? product.images[0] : '') || product?.image || '';
            flyToCart({ sourceEl: event.currentTarget, imageSrc });
        }
        const startedAt = performance.now();
        try {
            const finalPackPrice = selectedPack ? getPackDiscountedPrice(selectedPack.price) : 0;
            const effectivePrice = selectedPack 
                ? selectedPack.price 
                : (selectedVariant ? Number(selectedVariant.price) : product.Price);
            const productToAdd = {
                ...product,
                Price: effectivePrice,
                compareAtPrice: selectedVariant?.compareAtPrice ? Number(selectedVariant.compareAtPrice) : product.compareAtPrice,
                discountedPrice: discountOn ? (selectedPack ? finalPackPrice : product.discountedPrice) : null,
                discountPercentage: discountOn ? product.discountPercentage : 0,
                isDiscounted: discountOn,
                packLabel: selectedPack ? selectedPack.label : (selectedVariant ? selectedVariant.name : ''),
                variantId: selectedVariant ? String(selectedVariant.id || selectedVariant._id || '') : undefined,
                variantName: selectedVariant ? selectedVariant.name : undefined,
                isFreeDelivery: Boolean(product?.isFreeDelivery),
            };

            const result = await addToCart(productToAdd, quantity);
            if (result?.success) {
                setDidJustAdd(true);
            }
            const elapsed = performance.now() - startedAt;
            const remaining = Math.max(140 - elapsed, 0);
            if (remaining > 0) {
                await new Promise((resolve) => window.setTimeout(resolve, remaining));
            }
        } finally {
            window.setTimeout(() => setDidJustAdd(false), 650);
        }
    });

    const handleBuyNow = () => buyLock.run(async () => {
        if (isOutOfStock) return;
        try {
            const finalPackPrice = selectedPack ? getPackDiscountedPrice(selectedPack.price) : 0;
            const effectivePrice = selectedPack 
                ? selectedPack.price 
                : (selectedVariant ? Number(selectedVariant.price) : product.Price);
            const productToAdd = selectedPack ? {
                ...product,
                Price: selectedPack.price,
                discountedPrice: discountOn ? finalPackPrice : null,
                discountPercentage: discountOn ? product.discountPercentage : 0,
                isDiscounted: discountOn,
                packLabel: selectedPack.label,
                isFreeDelivery: Boolean(product?.isFreeDelivery),
            } : {
                ...product,
                Price: effectivePrice,
                compareAtPrice: selectedVariant?.compareAtPrice ? Number(selectedVariant.compareAtPrice) : product.compareAtPrice,
                discountedPrice: discountOn ? product.discountedPrice : null,
                discountPercentage: discountOn ? product.discountPercentage : 0,
                isDiscounted: discountOn,
                packLabel: selectedVariant ? selectedVariant.name : '',
                variantId: selectedVariant ? String(selectedVariant.id || selectedVariant._id || '') : undefined,
                variantName: selectedVariant ? selectedVariant.name : undefined,
                isFreeDelivery: Boolean(product?.isFreeDelivery),
            };

            const result = await addToCart(productToAdd, quantity, { silent: true });
            if (result?.success) {
                toast.dismiss();
                setIsCartOpen?.(false);
                setIsSidebarOpen?.(false);
                router.push('/checkout');
            }
        } catch (error) {
            toast.error('Failed to proceed to checkout.');
        }
    });

    const handleWhatsApp = () => {
        const name = product.Name || product.name || 'this product';
        const url = typeof window !== 'undefined' ? window.location.href : '';
        const message = buildProductWhatsAppMessage({
            productName: name,
            productUrl: url,
            storeName,
        });
        const whatsappUrl = createWhatsAppUrl(whatsappNumber, message);
        if (!whatsappUrl) {
            toast.error('WhatsApp number is not available right now.');
            return;
        }
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    };

    const isOutOfStock = product.StockStatus === "Out of Stock" || product.showOnStore === false;
    const secondaryActionClass =
        "h-11 shrink-0 rounded-xl border-[color:color-mix(in_oklab,var(--color-primary)_16%,var(--color-border))] bg-[color:color-mix(in_oklab,var(--color-input)_92%,white)] text-foreground shadow-[0_1px_0_color-mix(in_oklab,var(--color-background)_65%,white)] transition-[border-color,background-color,box-shadow,color,transform] duration-200 hover:bg-[color:color-mix(in_oklab,var(--color-muted)_74%,white)] hover:text-foreground active:scale-[0.96]";

    const handleNotifyFieldChange = (field) => (event) => {
        setNotifyForm((previous) => ({ ...previous, [field]: event.target.value }));
    };

    const handleNotifySubmit = async (event) => {
        event.preventDefault();

        if (!notifyForm.whatsappNumber.trim() && !notifyForm.email.trim()) {
            toast.error('Please enter a WhatsApp number or an email address.');
            return;
        }

        setNotifySubmitting(true);
        try {
            const response = await fetch('/api/stock-requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    productId: product._id,
                    whatsappNumber: notifyForm.whatsappNumber,
                    email: notifyForm.email,
                }),
            });

            const data = await response.json();
            if (!response.ok || !data.success) {
                throw new Error(data.message || data.error || 'Unable to save your request right now.');
            }

            toast.success(data.message || 'We will notify you when this item is back in stock.');
            setNotifyModalOpen(false);
            setNotifyForm({ whatsappNumber: '', email: '' });
        } catch (error) {
            toast.error(error.message || 'Unable to save your request right now.');
        } finally {
            setNotifySubmitting(false);
        }
    };

    const flashLive = useFlashSaleActive(product.discountType === 'time-based' ? product.discountEndsAt : null);
    const discountOn = product.discountType === 'time-based'
        ? flashLive
        : Boolean(product.isDiscounted && product.discountPercentage > 0);

    const getPackDiscountedPrice = (packPrice) => {
        if (discountOn && product.discountPercentage > 0) {
            return Math.round(packPrice * (1 - product.discountPercentage / 100));
        }
        return packPrice;
    };

    const listPrice = selectedVariant ? Number(selectedVariant.price) : Number(product.Price || product.price || basePrice || 0);
    const salePrice = product.discountedPrice != null ? Number(product.discountedPrice) : basePrice;
    const displayPrice = selectedPack ? getPackDiscountedPrice(selectedPack.price) : (selectedVariant ? Number(selectedVariant.price) : (discountOn ? salePrice : listPrice));
    const effectiveCompareAt = selectedVariant?.compareAtPrice ? Number(selectedVariant.compareAtPrice) : compareAtPrice;
    const displayComparePrice = (() => {
        if (!effectiveCompareAt) {
            // If no compare price is set globally but pack option is discounted, show original pack price as compare price
            if (selectedPack && discountOn && product.discountPercentage > 0) {
                return selectedPack.price > displayPrice ? selectedPack.price : null;
            }
            return null;
        }
        
        if (!selectedPack) return effectiveCompareAt > displayPrice ? effectiveCompareAt : null;
        
        const match = selectedPack.label.match(/\d+/);
        const quantity = match ? parseInt(match[0], 10) : 1;
        const calculatedCompare = effectiveCompareAt * quantity;
        
        return calculatedCompare > displayPrice ? calculatedCompare : null;
    })();

    return (
        <>
        <div className="flex flex-col gap-6 md:gap-8">
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                {product.discountType === 'time-based' && discountOn ? (
                    <FlashSaleTimer targetDate={product.discountEndsAt} variant="full" />
                ) : null}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                        {formatPrice(displayPrice)}
                    </span>
                    {displayComparePrice ? (
                        <div className="flex items-center gap-2.5">
                            <span className="text-[15px] font-medium text-muted-foreground line-through">
                                {formatPrice(displayComparePrice)}
                            </span>
                            <Badge className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 tracking-tight border-none shadow-none hover:bg-emerald-500/15 transition-colors">
                                {`Save ${formatPrice(displayComparePrice - displayPrice)}`}
                            </Badge>
                        </div>
                    ) : null}
                    
                    <div className="flex items-center gap-1 text-primary font-semibold text-[13px] ml-1">
                        <BadgeCheck className="size-4" />
                        <span>COD Available</span>
                    </div>
                </div>
                </div>

                {/* Trust Highlights Grid */}
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/70 bg-muted/30 p-2.5 text-xs">
                    <div className="flex items-center gap-2">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <PackageCheck className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="font-semibold text-foreground leading-tight truncate">
                                {isOutOfStock ? "Out of Stock" : "In Stock & Ready"}
                            </p>
                            <p className="text-[10.5px] text-muted-foreground leading-tight truncate">Dispatched within {DISPATCH_HOURS} hrs</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                            <Truck className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="font-semibold text-foreground leading-tight truncate">{DELIVERY_DAYS_MAJOR_CITIES} Days Delivery</p>
                            <p className="text-[10.5px] text-muted-foreground leading-tight truncate">Elsewhere {DELIVERY_DAYS_OTHER_CITIES} days</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <BadgeCheck className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="font-semibold text-foreground leading-tight truncate">Cash on Delivery</p>
                            <p className="text-[10.5px] text-muted-foreground leading-tight truncate">Pay when received</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            <ShieldCheck className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="font-semibold text-foreground leading-tight truncate">{RETURN_WINDOW_DAYS}-Day Replacement</p>
                            <p className="text-[10.5px] text-muted-foreground leading-tight truncate">Damaged or incorrect items</p>
                        </div>
                    </div>
                </div>

                {/* Variant Options Selector */}
                {variants.length > 0 && (
                    <div className="space-y-2 mt-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs sm:text-[13px] font-semibold text-muted-foreground">Select Variant:</span>
                            {selectedVariant && (
                                <span className="text-xs font-semibold text-foreground">
                                    {selectedVariant.name} {Number(selectedVariant.stockQuantity || 0) <= 0 ? '(Out of stock)' : `(${selectedVariant.stockQuantity} available)`}
                                </span>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                            {variants.map((variant, idx) => {
                                const isSelected = selectedVariant?.id ? selectedVariant.id === variant.id : selectedVariant?.name === variant.name;
                                const isOutOfStock = Number(variant.stockQuantity || 0) <= 0;
                                return (
                                    <button
                                        key={variant.id || idx}
                                        type="button"
                                        onClick={() => setSelectedVariant(variant)}
                                        className={cn(
                                            "flex h-9 min-w-[70px] items-center justify-center whitespace-nowrap rounded-lg px-4 text-xs sm:text-[13.5px] font-bold transition-all duration-200 active:scale-[0.96] outline-none cursor-pointer border shadow-xs gap-1.5",
                                            isSelected
                                                ? "bg-foreground text-background border-foreground shadow-sm ring-1 ring-foreground ring-offset-1"
                                                : "bg-card text-foreground/80 border-border hover:border-foreground/50 hover:text-foreground hover:bg-muted/30",
                                            isOutOfStock && "opacity-60 border-dashed"
                                        )}
                                    >
                                        <span>{variant.name}</span>
                                        <span className="text-[11px] font-normal opacity-80 font-mono">
                                            Rs. {Number(variant.price || 0).toLocaleString('en-PK')}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {packOptions.length > 1 && (
                    <div className="space-y-2 mt-2">
                        <span className="text-xs sm:text-[13px] font-semibold text-muted-foreground">Select Pack:</span>
                        <div className="flex flex-wrap gap-2.5">
                            {packOptions.map((pack, idx) => {
                                const isSelected = selectedPack?.label === pack.label;
                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setSelectedPack(pack)}
                                        className={cn(
                                            "flex h-9 min-w-[70px] items-center justify-center whitespace-nowrap rounded-lg px-4 text-xs sm:text-[13.5px] font-bold transition-all duration-200 active:scale-[0.96] outline-none cursor-pointer border shadow-xs",
                                            isSelected
                                                ? "bg-foreground text-background border-foreground shadow-sm ring-1 ring-foreground ring-offset-1"
                                                : "bg-card text-foreground/80 border-border hover:border-foreground/50 hover:text-foreground hover:bg-muted/30"
                                        )}
                                    >
                                        {pack.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {Array.isArray(product.tags) && product.tags.filter(tagId => tagId !== product.primaryTag).length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                        {product.tags.filter(tagId => tagId !== product.primaryTag).map(tagId => {
                            const tag = getProductTagById(tagId);
                            if (!tag) return null;
                            const Icon = tag.icon;
                            return (
                                <Badge 
                                    key={tag.id}
                                    variant="outline" 
                                    className={cn("text-[11px] sm:text-xs font-semibold px-2 py-0.5 rounded-md border-0 shadow-none flex items-center gap-1.5", tag.bgColor, tag.color)}
                                >
                                    <Icon className="size-3.5" />
                                    {tag.label}
                                </Badge>
                            );
                        })}
                    </div>
                )}
            </div>



            <div className="space-y-4 pt-2">
                {!isOutOfStock ? (
                    <div className="space-y-1.5">
                        <span className="text-sm font-medium text-muted-foreground block">Quantity</span>
                        <div className="inline-flex h-11 w-32 items-center justify-between rounded-lg bg-background border border-border overflow-hidden">
                            <button
                                onClick={decrement}
                                className="inline-flex h-full w-10 items-center justify-center bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                aria-label="Decrease quantity"
                            >
                                <Minus className="size-4" />
                            </button>
                            <span className="inline-flex flex-1 items-center justify-center text-[15px] font-medium text-foreground">{quantity}</span>
                            <button
                                onClick={increment}
                                className="inline-flex h-full w-10 items-center justify-center bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                aria-label="Increase quantity"
                            >
                                <Plus className="size-4" />
                            </button>
                        </div>
                    </div>
                ) : null}

                <div ref={mainActionsRef} className="flex flex-col gap-3">
                    {isOutOfStock ? (
                        <Button
                            onClick={() => setNotifyModalOpen(true)}
                            size="lg"
                            className="h-12 w-full rounded-xl active:scale-[0.96] shadow-none font-semibold text-[15px]"
                        >
                            <BellRing className="size-5 mr-2" />
                            Notify Me When In Stock
                        </Button>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={handleAddToCart}
                                disabled={addLock.isPending || isOutOfStock}
                                className={cn(
                                    "add-to-cart-button h-12 w-full inline-flex items-center justify-center rounded-xl active:scale-[0.98] font-medium text-[15px] transition-all duration-200 border border-border bg-background text-foreground hover:bg-muted disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
                                    addLock.isPending || isOutOfStock ? "opacity-80" : ""
                                )}
                            >
                                {addLock.isPending ? (
                                    <Spinner className="absolute size-5 is-visible" />
                                ) : (
                                    <span>{didJustAdd ? "Added" : "Add to cart"}</span>
                                )}
                            </button>
                            <Button
                                onClick={handleBuyNow}
                                onMouseEnter={() => router.prefetch('/checkout')}
                                disabled={buyLock.isPending || isOutOfStock}
                                className={cn(
                                    "buy-now-button h-12 w-full rounded-xl active:scale-[0.98] font-medium text-[15px] transition-all duration-200 bg-primary text-primary-foreground hover:bg-primary/90",
                                    buyLock.isPending ? "opacity-90 cursor-wait" : ""
                                )}
                            >
                                {buyLock.isPending ? (
                                    <span className="flex items-center justify-center gap-1.5">
                                        <Spinner className="size-4 animate-spin text-white" />
                                        <span>Opening Checkout...</span>
                                    </span>
                                ) : (
                                    <span>Buy it now</span>
                                )}
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </div>
        <Dialog open={notifyModalOpen} onOpenChange={setNotifyModalOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Notify Me When In Stock</DialogTitle>
                    <DialogDescription>
                        Leave your WhatsApp number or email and we will save your restock request for {product.Name}.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleNotifySubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="stock-request-whatsapp">WhatsApp Number</Label>
                        <Input
                            id="stock-request-whatsapp"
                            type="tel"
                            value={notifyForm.whatsappNumber}
                            onChange={handleNotifyFieldChange('whatsappNumber')}
                            placeholder="03XXXXXXXXX"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="stock-request-email">Email Address</Label>
                        <Input
                            id="stock-request-email"
                            type="email"
                            value={notifyForm.email}
                            onChange={handleNotifyFieldChange('email')}
                            placeholder="you@example.com"
                        />
                    </div>
                    <p className="text-xs leading-5 text-muted-foreground">
                        Enter at least one contact method. We will only use it for this restock alert.
                    </p>
                    <DialogFooter className="gap-2 sm:gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setNotifyModalOpen(false)}
                            disabled={notifySubmitting}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={notifySubmitting}>
                            {notifySubmitting ? 'Saving...' : 'Save My Request'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
        {/* Sticky Mobile Bottom CTA Bar */}
        {!isOutOfStock && showStickyBar && (
            <div
                className={cn(
                    "fixed left-0 right-0 z-40 border-t border-border bg-background/95 backdrop-blur-md px-3.5 py-2.5 shadow-lg md:hidden transition-all duration-300 ease-out",
                    isBottomNavHidden
                        ? "bottom-0 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]"
                        : "bottom-[calc(env(safe-area-inset-bottom)+var(--mobile-bottom-nav-offset,3.5rem))]"
                )}
            >
                <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-foreground leading-tight">{product.Name}</p>
                        <p className="text-sm font-bold text-primary tabular-nums leading-tight">{formatPrice(displayPrice)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={handleAddToCart}
                            disabled={addLock.isPending}
                            className="h-10 px-3.5 rounded-xl text-xs font-bold border border-border bg-background hover:bg-muted text-foreground transition-all active:scale-[0.97] cursor-pointer inline-flex items-center justify-center gap-1.5"
                        >
                            {addLock.isPending ? (
                                <Spinner className="size-3.5" />
                            ) : didJustAdd ? (
                                "Added"
                            ) : (
                                "Add to Cart"
                            )}
                        </button>
                        <Button
                            type="button"
                            onClick={handleBuyNow}
                            disabled={buyLock.isPending}
                            className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold transition-all active:scale-[0.97] inline-flex items-center justify-center gap-1.5"
                        >
                            {buyLock.isPending ? (
                                <>
                                    <Spinner className="size-3.5 animate-spin text-white" />
                                    <span>Opening...</span>
                                </>
                            ) : (
                                "Buy Now"
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        )}
        </>
    );
}
