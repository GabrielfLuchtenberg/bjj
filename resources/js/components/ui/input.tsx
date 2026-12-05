import type { ComponentProps } from 'react';

export function Input(props: ComponentProps<'input'>) {
    return (
        <input
            className="flex h-10 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive md:text-sm"
            {...props}
        />
    );
}
