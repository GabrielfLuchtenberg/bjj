import type { ReactNode } from 'react';

export function Field({
    id,
    label,
    error,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    children: ReactNode;
}) {
    return (
        <div className="grid gap-2">
            <label htmlFor={id} className="text-sm font-medium">
                {label}
            </label>
            {children}
            {error && (
                <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}

export function fieldError(id: string, error?: string) {
    return {
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? `${id}-error` : undefined,
    };
}
