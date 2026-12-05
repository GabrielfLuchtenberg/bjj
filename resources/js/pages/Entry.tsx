import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { Field, fieldError } from '../components/field';
import { JournalLayout } from '../components/journal-layout';
import { Button, buttonVariants } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { Checkbox } from '../components/ui/checkbox';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { today, type TrainingEntry, type TryItem } from '../training-entry';

export default function Entry({ entry, items }: { entry: TrainingEntry | null; items: TryItem[] }) {
    const earlierItems = items.filter((item) => item.source_entry_id !== entry?.id);
    const plannedItems = items.filter((item) => item.source_entry_id === entry?.id);
    const form = useForm({
        trained_on: entry?.trained_on ?? today(),
        note: entry?.note ?? '',
        tried_item_ids: earlierItems.filter((item) => item.tried_entry_id !== null).map((item) => item.id),
        new_items: '',
    });
    const newItemsError =
        form.errors.new_items ?? Object.entries(form.errors).find(([field]) => field.startsWith('new_items.'))?.[1];
    const removal = useForm({});
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const title = entry ? 'Edit session' : 'Log a session';
    const busy = form.processing || removal.processing;

    return (
        <JournalLayout>
            <Head title={title} />
            <Card>
                <CardHeader>
                    <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
                </CardHeader>
                <CardContent>
                    <form
                        className="grid gap-5"
                        onSubmit={(event) => {
                            event.preventDefault();
                            form.transform((data) => ({
                                ...data,
                                new_items: data.new_items
                                    .split('\n')
                                    .map((line) => line.trim())
                                    .filter(Boolean),
                            }));
                            if (entry) form.put(`/journal/${entry.id}`);
                            else form.post('/journal');
                        }}
                    >
                        <Field id="trained_on" label="Training date" error={form.errors.trained_on}>
                            <Input
                                id="trained_on"
                                name="trained_on"
                                type="date"
                                required
                                value={form.data.trained_on}
                                onChange={(event) => form.setData('trained_on', event.target.value)}
                                {...fieldError('trained_on', form.errors.trained_on)}
                            />
                        </Field>
                        <Field id="note" label="Session note" error={form.errors.note}>
                            <Textarea
                                id="note"
                                name="note"
                                required
                                rows={5}
                                maxLength={10_000}
                                placeholder="What did you practice or notice?"
                                value={form.data.note}
                                onChange={(event) => form.setData('note', event.target.value)}
                                {...fieldError('note', form.errors.note)}
                            />
                        </Field>
                        {earlierItems.length > 0 && (
                            <fieldset className="grid gap-2">
                                <legend className="mb-2 text-sm font-medium">What did you try?</legend>
                                {earlierItems.map((item) => (
                                    <label
                                        key={item.id}
                                        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border bg-background px-3 py-2 text-sm"
                                    >
                                        <Checkbox
                                            checked={form.data.tried_item_ids.includes(item.id)}
                                            onChange={(event) =>
                                                form.setData(
                                                    'tried_item_ids',
                                                    event.target.checked
                                                        ? [...form.data.tried_item_ids, item.id]
                                                        : form.data.tried_item_ids.filter((id) => id !== item.id),
                                                )
                                            }
                                        />
                                        <span className="whitespace-pre-wrap wrap-anywhere">{item.description}</span>
                                    </label>
                                ))}
                            </fieldset>
                        )}
                        {form.errors.tried_item_ids && (
                            <p role="alert" className="text-sm text-destructive">
                                {form.errors.tried_item_ids}
                            </p>
                        )}
                        {plannedItems.length > 0 && (
                            <div>
                                <p className="text-sm font-medium">Items added in this session</p>
                                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                                    {plannedItems.map((item) => (
                                        <li key={item.id} className="whitespace-pre-wrap wrap-anywhere">
                                            {item.description}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        <Field id="new_items" label="Try next time (optional)" error={newItemsError}>
                            <Textarea
                                id="new_items"
                                name="new_items"
                                rows={3}
                                placeholder="One item per line"
                                value={form.data.new_items}
                                onChange={(event) => form.setData('new_items', event.target.value)}
                                {...fieldError('new_items', newItemsError)}
                            />
                        </Field>
                        <div className="flex flex-wrap gap-2">
                            <Button disabled={busy}>Save session</Button>
                            <Link href="/journal" className={buttonVariants('outline')}>
                                Cancel
                            </Link>
                        </div>
                    </form>
                    {entry && (
                        <div className="mt-6 border-t pt-5">
                            {confirmingDelete ? (
                                <div className="grid gap-3" role="group" aria-label="Confirm deletion">
                                    <p role="status" className="text-sm">
                                        Delete this training session?
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            disabled={busy}
                                            onClick={() => removal.delete(`/journal/${entry.id}`)}
                                        >
                                            Confirm deletion
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={busy}
                                            onClick={() => setConfirmingDelete(false)}
                                        >
                                            Keep session
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={busy}
                                    onClick={() => setConfirmingDelete(true)}
                                >
                                    Delete session
                                </Button>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </JournalLayout>
    );
}
