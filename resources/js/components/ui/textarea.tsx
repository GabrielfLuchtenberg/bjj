import type { ComponentProps } from 'react';

export function Textarea(props: ComponentProps<'textarea'>) {
    return (
        <textarea
            className="flex min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive md:text-sm"
            {...props}
        />
    );
}
