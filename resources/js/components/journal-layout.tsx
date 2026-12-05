import { Link, useForm } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { ThemeSwitch } from './theme-switch';
import { Button } from './ui/button';

export function JournalLayout({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
    const logout = useForm({});

    return (
        <>
            <header className="border-b border-journal-header-hover bg-journal-header text-journal-header-foreground [--color-accent:var(--color-journal-header-hover)] [--color-ring:#bc7573]">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
                    <Link href="/journal" className="text-lg font-semibold tracking-tight">
                        Mat Journal
                    </Link>
                    <div className="flex flex-wrap items-center justify-end gap-x-2">
                        <ThemeSwitch />
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                logout.post('/logout');
                            }}
                        >
                            <Button variant="ghost" disabled={logout.processing}>
                                Sign out
                            </Button>
                        </form>
                    </div>
                </div>
            </header>
            <main className={`mx-auto px-5 py-6 sm:py-9 ${wide ? 'max-w-6xl' : 'max-w-3xl'}`}>{children}</main>
        </>
    );
}
