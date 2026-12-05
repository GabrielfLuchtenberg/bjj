import { Head, InfiniteScroll, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { JournalLayout } from '../components/journal-layout';
import { Button, buttonVariants } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import type { TrainingEntry, TryItem } from '../training-entry';

interface HistoryEntry extends TrainingEntry {
    added_items: string[];
    tried_items: string[];
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeZone: 'UTC' });

export default function Journal({
    entries,
    pending,
    canDiscardHistory,
}: {
    entries: { data: HistoryEntry[] };
    pending: TryItem[];
    canDiscardHistory: boolean;
}) {
    const [confirmingDiscard, setConfirmingDiscard] = useState(false);
    const discard = useForm({});
    return (
        <JournalLayout wide>
            <Head title="Training journal" />
            <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 rounded-2xl bg-journal-banner px-6 py-6 text-journal-banner-foreground sm:px-8 sm:py-8">
                <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Training journal</h1>
                <Link href="/journal/new" className={`${buttonVariants()} ring-1 ring-current/15`}>
                    Log a session
                </Link>
            </div>

            <div className="grid gap-x-8 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.52fr)] lg:gap-x-11">
                <aside className="min-w-0 md:col-start-2 md:row-start-1" aria-labelledby="next-time">
                    <Card className="overflow-hidden">
                        <div className="flex items-center justify-between gap-3 border-b bg-accent px-5 py-4">
                            <h2 id="next-time" className="text-base font-semibold tracking-tight">
                                Try next time
                            </h2>
                            {pending.length > 0 && (
                                <span className="text-sm tabular-nums text-muted-foreground">
                                    {pending.length} pending
                                </span>
                            )}
                        </div>
                        <CardContent className="pt-5">
                            {pending.length === 0 ? (
                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    Add something to try when you log a session.
                                </p>
                            ) : (
                                <ul className="divide-y">
                                    {pending.map((item) => (
                                        <li key={item.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                                            <span
                                                aria-hidden="true"
                                                className="mt-1 size-3.5 shrink-0 rounded-sm border border-input"
                                            />
                                            <span className="min-w-0 whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed">
                                                {item.description}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>
                </aside>

                <section aria-labelledby="history" className="min-w-0 md:col-start-1 md:row-start-1">
                    <h2 id="history" className="mb-4 text-xl font-semibold tracking-tight sm:text-2xl">
                        Session history
                    </h2>
                    {canDiscardHistory && entries.data.length > 0 && (
                        <div className="mb-4">
                            {confirmingDiscard ? (
                                <div className="grid gap-2">
                                    <p role="status" className="text-sm">
                                        Permanently delete all session logs and their checklist items?
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            disabled={discard.processing}
                                            onClick={() =>
                                                discard.delete('/journal/history', {
                                                    preserveScroll: true,
                                                    onSuccess: () => setConfirmingDiscard(false),
                                                })
                                            }
                                        >
                                            Confirm discard
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={discard.processing}
                                            onClick={() => setConfirmingDiscard(false)}
                                        >
                                            Cancel
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <Button type="button" variant="ghost" onClick={() => setConfirmingDiscard(true)}>
                                    Discard all
                                </Button>
                            )}
                        </div>
                    )}
                    {entries.data.length === 0 ? (
                        <p className="border-y py-6 text-sm text-muted-foreground">No sessions logged yet.</p>
                    ) : (
                        <InfiniteScroll
                            data="entries"
                            onlyNext
                            preserveUrl
                            buffer={300}
                            next={({ hasNext, loading, fetch }) =>
                                hasNext && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="mt-5"
                                        disabled={loading}
                                        onClick={() => fetch()}
                                    >
                                        {loading ? 'Loading sessions…' : 'Load more sessions'}
                                    </Button>
                                )
                            }
                        >
                            {entries.data.map((entry, index) => {
                                const startsDay = entry.trained_on !== entries.data[index - 1]?.trained_on;
                                const date = dateFormat.format(new Date(`${entry.trained_on}T00:00:00Z`));

                                return (
                                    <article key={entry.id}>
                                        {startsDay && (
                                            <h3 className="mt-6 border-b pb-2 text-sm font-medium text-muted-foreground">
                                                <time dateTime={entry.trained_on}>{date}</time>
                                            </h3>
                                        )}
                                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b py-4">
                                            <div className="min-w-0 py-1.5">
                                                <p className="max-w-[65ch] whitespace-pre-wrap wrap-anywhere text-base leading-relaxed">
                                                    {entry.note}
                                                </p>
                                                <HistoryItems title="Tried" items={entry.tried_items} />
                                                <HistoryItems title="Added to try next" items={entry.added_items} />
                                            </div>
                                            <Link
                                                href={`/journal/${entry.id}/edit`}
                                                aria-label={`Edit session from ${date}`}
                                                className={buttonVariants('ghost')}
                                            >
                                                Edit
                                            </Link>
                                        </div>
                                    </article>
                                );
                            })}
                        </InfiniteScroll>
                    )}
                </section>
            </div>
        </JournalLayout>
    );
}

function HistoryItems({ title, items }: { title: string; items: string[] }) {
    if (items.length === 0) return null;

    return (
        <div className="mt-4 text-sm">
            <p className="font-medium">{title}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                {items.map((description, index) => (
                    <li key={`${index}-${description}`} className="whitespace-pre-wrap wrap-anywhere">
                        {description}
                    </li>
                ))}
            </ul>
        </div>
    );
}
