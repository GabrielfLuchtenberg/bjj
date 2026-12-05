import type { ComponentProps } from 'react';

const variants = {
    default: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
    outline: 'border border-input bg-background shadow-sm hover:bg-accent',
    ghost: 'hover:bg-accent',
    destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
};

export function buttonVariants(variant: keyof typeof variants = 'default') {
    return `inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 ${variants[variant]}`;
}

export function Button({
    variant,
    className = '',
    ...props
}: ComponentProps<'button'> & { variant?: keyof typeof variants }) {
    return <button className={`${buttonVariants(variant)} ${className}`} {...props} />;
}
