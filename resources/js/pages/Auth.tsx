import { Head, Link, useForm } from '@inertiajs/react';
import { Field, fieldError } from '../components/field';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { Input } from '../components/ui/input';

export default function Auth({ registering }: { registering: boolean }) {
    const form = useForm({ name: '', email: '', password: '', password_confirmation: '' });
    const title = registering ? 'Create your account' : 'Sign in';

    return (
        <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
            <Head title={title} />
            <Link href="/" className="mb-6 self-start text-xl font-semibold tracking-tight">
                Mat Journal
            </Link>
            <Card>
                <CardHeader>
                    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                    <p className="text-sm text-muted-foreground">Your private jiu-jitsu training journal.</p>
                </CardHeader>
                <CardContent>
                    <form
                        className="grid gap-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            form.post(registering ? '/register' : '/login', {
                                onError: () => form.reset('password', 'password_confirmation'),
                            });
                        }}
                    >
                        {registering && (
                            <Field id="name" label="Name" error={form.errors.name}>
                                <Input
                                    id="name"
                                    name="name"
                                    autoComplete="name"
                                    required
                                    maxLength={255}
                                    value={form.data.name}
                                    onChange={(event) => form.setData('name', event.target.value)}
                                    {...fieldError('name', form.errors.name)}
                                />
                            </Field>
                        )}
                        <Field id="email" label="Email" error={form.errors.email}>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                maxLength={255}
                                value={form.data.email}
                                onChange={(event) => form.setData('email', event.target.value)}
                                {...fieldError('email', form.errors.email)}
                            />
                        </Field>
                        <Field id="password" label="Password" error={form.errors.password}>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                required
                                autoComplete={registering ? 'new-password' : 'current-password'}
                                value={form.data.password}
                                onChange={(event) => form.setData('password', event.target.value)}
                                {...fieldError('password', form.errors.password)}
                            />
                        </Field>
                        {registering && (
                            <Field
                                id="password_confirmation"
                                label="Confirm password"
                                error={form.errors.password_confirmation}
                            >
                                <Input
                                    id="password_confirmation"
                                    name="password_confirmation"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    value={form.data.password_confirmation}
                                    onChange={(event) => form.setData('password_confirmation', event.target.value)}
                                    {...fieldError('password_confirmation', form.errors.password_confirmation)}
                                />
                            </Field>
                        )}
                        <Button disabled={form.processing}>{title}</Button>
                    </form>
                    <Link
                        href={registering ? '/login' : '/register'}
                        className="mt-5 inline-block text-sm underline underline-offset-4"
                    >
                        {registering ? 'Already have an account? Sign in' : 'Create an account'}
                    </Link>
                </CardContent>
            </Card>
        </main>
    );
}
