'use client';
import { withKeys } from '@/lib/withKeys';
import { runTask } from '@/lib/runTask';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import CartCheckIcon from '@/features/cart/components/CartCheckIcon';
import { useCartActions } from '@/features/cart/providers/CartContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { BellRing, Share2, Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { buildProductWhatsAppMessage, createWhatsAppUrl } from '@/lib/whatsapp';
import { SITE_NAME } from '@/lib/siteSeo';
import { requestRestockAction } from '@/features/product/product-actions';
import { getProductTagById } from '@/features/product/product-labels';
import FlashSaleTimer, { useFlashSaleActive } from '@/features/product/components/FlashSaleTimer';
import { useActionLock } from '@/features/product/hooks/use-action-lock';
import { formatPrice } from '@/features/product/product-pricing';

export function ProductShareButton({ product, className = '' }) {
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
                toast.success('Link copied.');
            } catch {
                toast.error('Failed to copy link.');
            }
        }
    };

    return (
        <Button
            onClick={handleShare}
            variant="outline"
            size="icon"
            className={className}
            aria-label="Share this product"
            title="Share"
        >
            <Share2 />
        </Button>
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
        <Button variant="link" onClick={handleWhatsApp} className={className}>
            Order on WhatsApp instead
        </Button>
    );
}

const ADDED_MS = 1800;

/** Turns "Add to cart" into "Added" in place, so the button never changes size. */
function AddToCartLabel({ added, hideIcon = false }) {
    const layer = 'col-start-1 row-start-1 transition-[opacity,translate,filter] duration-300 ease-morph';
    return (
        <span className="inline-flex items-center gap-2">
            {hideIcon ? null : <CartCheckIcon isDone={added} />}
            <span className="grid items-center justify-items-start">
                <span aria-hidden={added} className={cn(layer, added ? '-translate-y-1 opacity-0 blur-xs' : 'translate-y-0 opacity-100 blur-none')}>
                    Add to cart
                </span>
                <span aria-hidden={!added} className={cn(layer, added ? 'translate-y-0 opacity-100 blur-none' : 'translate-y-1 opacity-0 blur-xs')}>
                    Added
                </span>
            </span>
        </span>
    );
}

/** One choice out of a few, such as a size or a pack. Something is always chosen. */
function OptionGroup({ labelId, options, isSelected, onSelect, renderOption }) {
    const selected = options.find(({ item }) => isSelected(item));
    return (
        <ToggleGroup
            aria-labelledby={labelId}
            value={selected ? [selected.key] : []}
            onValueChange={([key]) => {
                const next = options.find((option) => option.key === key);
                if (next) onSelect(next.item);
            }}
            variant="outline"
            spacing={2}
            className="w-full flex-wrap"
        >
            {options.map(({ item, key }) => (
                <ToggleGroupItem
                    key={key}
                    value={key}
                    className="h-auto min-h-(--control-md) min-w-16 max-w-full shrink cursor-pointer whitespace-normal px-3.5 py-1.5 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
                >
                    {renderOption(item)}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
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
    const addedTimerRef = useRef(null);
    const [quantity, setQuantity] = useState(1);
    const [notifyModalOpen, setNotifyModalOpen] = useState(false);
    const [notifySubmitting, setNotifySubmitting] = useState(false);
    const [notifyForm, setNotifyForm] = useState({
        whatsappNumber: '',
        email: '',
    });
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

    useEffect(() => () => window.clearTimeout(addedTimerRef.current), []);

    useEffect(() => {
        router.prefetch('/checkout');
    }, [router]);

    const increment = () => setQuantity(q => q + 1);
    const decrement = () => setQuantity(q => (q > 1 ? q - 1 : 1));

    const handleAddToCart = () => addLock.run(async () => {
        if (isOutOfStock) return;
        const startedAt = performance.now();
        await runTask(async () => {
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
        }, undefined, () => {
            window.clearTimeout(addedTimerRef.current);
            addedTimerRef.current = window.setTimeout(() => setDidJustAdd(false), ADDED_MS);
        });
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

    const isOutOfStock = product.StockStatus === "Out of Stock" || product.showOnStore === false;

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
        await runTask(async () => {
            const data = await requestRestockAction({
                productId: product._id,
                whatsappNumber: notifyForm.whatsappNumber,
                email: notifyForm.email,
            });

            if (!data.success) {
                throw new Error(data.error || 'Unable to save your request right now.');
            }

            toast.success(data.message || 'We will notify you when this item is back in stock.');
            setNotifyModalOpen(false);
            setNotifyForm({ whatsappNumber: '', email: '' });
        }, (error) => {
            toast.error(error.message || 'Unable to save your request right now.');
        }, () => {
            setNotifySubmitting(false);
        });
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

    const extraTags = (Array.isArray(product.tags) ? product.tags : [])
        .filter((tagId) => tagId !== product.primaryTag)
        .map(getProductTagById)
        .filter(Boolean);

    return (
        <>
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="text-2xl font-bold leading-tight text-foreground tabular-nums">
                        {formatPrice(displayPrice)}
                    </span>
                    {displayComparePrice ? (
                        <>
                            <span className="text-base text-muted-foreground line-through tabular-nums">
                                <span className="sr-only">Was </span>
                                {formatPrice(displayComparePrice)}
                            </span>
                            <Badge variant="destructive" className="tabular-nums">
                                {`Save ${formatPrice(displayComparePrice - displayPrice)}`}
                            </Badge>
                        </>
                    ) : null}
                </div>
                {product.discountType === 'time-based' && discountOn ? (
                    <FlashSaleTimer targetDate={product.discountEndsAt} variant="full" />
                ) : null}
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium">
                    <span className={cn('inline-flex items-center gap-1.5', isOutOfStock ? 'text-muted-foreground' : 'text-success')}>
                        <span className="size-2 rounded-full bg-current" aria-hidden="true" />
                        {isOutOfStock ? 'Out of stock' : 'In stock'}
                    </span>
                    {extraTags.map((tag) => (
                        <span key={tag.id} className="inline-flex items-center gap-1.5 text-muted-foreground">
                            <tag.icon className="size-4" aria-hidden="true" />
                            {tag.label}
                        </span>
                    ))}
                </p>
            </div>

            {variants.length > 0 && (
                <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span id="product-variant-label" className="text-sm font-semibold text-foreground">Select variant</span>
                        {selectedVariant && (
                            <span className="min-w-0 text-sm text-muted-foreground tabular-nums wrap-anywhere">
                                {selectedVariant.name} {Number(selectedVariant.stockQuantity || 0) <= 0 ? '(Out of stock)' : `(${selectedVariant.stockQuantity} available)`}
                            </span>
                        )}
                    </div>
                    <OptionGroup
                        labelId="product-variant-label"
                        options={withKeys(variants, (variant) => variant.id || variant.name)}
                        isSelected={(variant) => selectedVariant?.id ? selectedVariant.id === variant.id : selectedVariant?.name === variant.name}
                        onSelect={setSelectedVariant}
                        renderOption={(variant) => (
                            <span className="flex flex-wrap items-baseline justify-center gap-x-2">
                                <span className="wrap-anywhere">{variant.name}</span>
                                <span className="text-xs font-normal tabular-nums">
                                    {Number(variant.stockQuantity || 0) <= 0 ? 'Out of stock' : formatPrice(variant.price)}
                                </span>
                            </span>
                        )}
                    />
                </div>
            )}

            {packOptions.length > 1 && (
                <div className="flex flex-col gap-2">
                    <span id="product-pack-label" className="text-sm font-semibold text-foreground">Select pack</span>
                    <OptionGroup
                        labelId="product-pack-label"
                        options={withKeys(packOptions, (pack) => pack.label)}
                        isSelected={(pack) => selectedPack?.label === pack.label}
                        onSelect={setSelectedPack}
                        renderOption={(pack) => <span className="wrap-anywhere">{pack.label}</span>}
                    />
                </div>
            )}

            <div ref={mainActionsRef} className="flex flex-col gap-3">
                {isOutOfStock ? (
                    <Button onClick={() => setNotifyModalOpen(true)} size="lg" className="w-full">
                        <BellRing data-icon="inline-start" />
                        Notify me when in stock
                    </Button>
                ) : (
                    <>
                        <div className="flex gap-3">
                            <div role="group" aria-label="Quantity" className="flex h-(--control-lg) shrink-0 items-center rounded-lg border border-field bg-card">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={decrement}
                                    disabled={quantity <= 1}
                                    aria-label="Decrease quantity"
                                >
                                    <Minus />
                                </Button>
                                <span role="status" className="min-w-9 text-center text-base font-semibold text-foreground tabular-nums">{quantity}</span>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={increment}
                                    aria-label="Increase quantity"
                                >
                                    <Plus />
                                </Button>
                            </div>
                            {/* Never disabled while adding: that would drop keyboard focus. The lock ignores extra taps. */}
                            <Button variant="soft" size="lg" onClick={handleAddToCart} className="min-w-0 flex-1 px-3">
                                <AddToCartLabel added={didJustAdd} />
                            </Button>
                        </div>
                        <Button
                            onClick={handleBuyNow}
                            onMouseEnter={() => router.prefetch('/checkout')}
                            disabled={buyLock.isPending || isOutOfStock}
                            aria-busy={buyLock.isPending}
                            size="lg"
                            className="w-full disabled:opacity-90"
                        >
                            {buyLock.isPending ? <Spinner /> : null}
                            {buyLock.isPending ? 'Opening checkout…' : 'Buy it now'}
                        </Button>
                    </>
                )}
            </div>
        </div>
        <Dialog open={notifyModalOpen} onOpenChange={setNotifyModalOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="font-heading text-lg font-semibold pr-8">Notify me when in stock</DialogTitle>
                    <DialogDescription className="wrap-anywhere">
                        Leave your WhatsApp number or email and we will save your restock request for {product.Name}.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleNotifySubmit} className="flex flex-col gap-4">
                    <FieldGroup className="gap-4">
                    <Field>
                        <FieldLabel htmlFor="stock-request-whatsapp">WhatsApp number</FieldLabel>
                        <Input
                            id="stock-request-whatsapp"
                            type="tel"
                            name="tel"
                            autoComplete="tel"
                            value={notifyForm.whatsappNumber}
                            onChange={handleNotifyFieldChange('whatsappNumber')}
                            placeholder="03XXXXXXXXX"
                        />
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="stock-request-email">Email address</FieldLabel>
                        <Input
                            id="stock-request-email"
                            type="email"
                            name="email"
                            autoComplete="email"
                            value={notifyForm.email}
                            onChange={handleNotifyFieldChange('email')}
                            placeholder="you@example.com"
                        />
                    </Field>
                    </FieldGroup>
                    <p className="text-sm text-muted-foreground">
                        Enter at least one contact method. We will only use it for this restock alert.
                    </p>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setNotifyModalOpen(false)}
                            disabled={notifySubmitting}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={notifySubmitting}>
                            {notifySubmitting ? 'Saving…' : 'Save my request'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
        {/* Sticky Mobile Bottom CTA Bar */}
        {!isOutOfStock && showStickyBar && (
            <div
                data-slot="product-purchase-bar"
                className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-linear-to-t from-background via-background/90 to-transparent px-4 pt-8 pb-[calc(env(safe-area-inset-bottom,0px)+var(--mobile-bottom-nav-offset))] transition-[translate,opacity] duration-300 ease-out-soft in-data-[nav-hidden=true]:translate-y-[calc(var(--mobile-bottom-nav-offset)-1rem)] starting:translate-y-full starting:opacity-0 md:hidden"
            >
                <div
                    role="group"
                    aria-label={product.Name}
                    className="mobile-floating-bar pointer-events-auto mx-auto flex max-w-md items-center gap-2 bg-card p-1.5 pl-4"
                >
                    <p className="shrink-0 text-sm font-bold whitespace-nowrap text-foreground tabular-nums min-[375px]:text-base">
                        {formatPrice(displayPrice)}
                    </p>
                    <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
                        <Button
                            type="button"
                            variant="soft"
                            onClick={handleAddToCart}
                            className="min-w-0 flex-[1.2] rounded-full px-2 max-[374px]:text-xs"
                        >
                            <AddToCartLabel added={didJustAdd} hideIcon />
                        </Button>
                        <Button
                            type="button"
                            onClick={handleBuyNow}
                            disabled={buyLock.isPending}
                            aria-label="Buy now"
                            aria-busy={buyLock.isPending}
                            className="min-w-0 flex-1 rounded-full px-2 max-[374px]:text-xs"
                        >
                            {buyLock.isPending ? (
                                <Spinner />
                            ) : (
                                "Buy now"
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        )}
        </>
    );
}
