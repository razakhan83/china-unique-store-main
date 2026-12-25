import { Clock, Flame, Truck, Star, Zap, Gift } from 'lucide-react';

export const PRODUCT_TAGS = [
    {
        id: 'limited-stock',
        label: 'Limited stock',
        icon: Clock,
        color: 'text-warning-foreground',
        bgColor: 'bg-warning/20',
        borderColor: 'border-warning/40'
    },
    {
        id: 'hot-selling',
        label: 'Hot selling',
        icon: Flame,
        color: 'text-primary',
        bgColor: 'bg-primary/10',
        borderColor: 'border-primary/15'
    },
    {
        id: 'free-shipping',
        label: 'Free shipping',
        icon: Truck,
        color: 'text-success',
        bgColor: 'bg-success/10',
        borderColor: 'border-success/15'
    },
    {
        id: 'top-rated',
        label: 'Top rated',
        icon: Star,
        color: 'text-warning-foreground',
        bgColor: 'bg-rating/20',
        borderColor: 'border-rating/40'
    },
    {
        id: 'new-arrival',
        label: 'New arrival',
        icon: Zap,
        color: 'text-info',
        bgColor: 'bg-info/10',
        borderColor: 'border-info/15'
    },
    {
        id: 'special-offer',
        label: 'Special offer',
        icon: Gift,
        color: 'text-primary',
        bgColor: 'bg-primary/10',
        borderColor: 'border-primary/15'
    }
];

export const getProductTagById = (id) => {
    return PRODUCT_TAGS.find(tag => tag.id === id);
};
