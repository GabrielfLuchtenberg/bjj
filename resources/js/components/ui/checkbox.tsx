import type { ComponentProps } from 'react';

export function Checkbox(props: Omit<ComponentProps<'input'>, 'type'>) {
    return (
        <input
            type="checkbox"
            className="size-4 shrink-0 rounded-sm border-primary accent-primary shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            {...props}
        />
    );
}
