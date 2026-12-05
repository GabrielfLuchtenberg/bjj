import { Head, Link } from '@inertiajs/react';
import { buttonVariants } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { useEffect, useRef, useState } from 'react';

import sky from '../../images/sky.webp';

export default function Welcome() {
    return (
        <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-10">
            <Head title="Mat Journal" />
            <Terrain />
            <main className="relative w-full max-w-lg text-center">
                <Card>
                    <CardHeader>
                        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Mat Journal</h1>
                        <p className="mt-3 text-muted-foreground">
                            A private jiu-jitsu journal for what you practiced and what you want to try next.
                        </p>
                    </CardHeader>
                    <CardContent className="flex flex-wrap justify-center gap-2">
                        <Link href="/register" className={buttonVariants()}>
                            Create an account
                        </Link>
                        <Link href="/journal" className={buttonVariants('outline')}>
                            Open journal
                        </Link>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}

/** Draws the WebGPU terrain, keeping the sky image for browsers without WebGPU. */
function Terrain() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const [rendering, setRendering] = useState(false);

    useEffect(() => {
        let stop: (() => void) | undefined;
        let cancelled = false;

        import('../welcome/terrain')
            .then(({ renderTerrain }) => {
                if (cancelled || !canvas.current) return;
                return renderTerrain(canvas.current);
            })
            .then((dispose) => {
                if (!dispose) return;
                if (cancelled) return dispose();
                stop = dispose;
                setRendering(true);
            })
            .catch(() => undefined);

        return () => {
            cancelled = true;
            stop?.();
        };
    }, []);

    return (
        <>
            {!rendering && (
                <div
                    className="absolute inset-0 bg-cover bg-top bg-no-repeat opacity-20"
                    style={{ backgroundImage: `url(${sky})` }}
                />
            )}
            <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
        </>
    );
}
