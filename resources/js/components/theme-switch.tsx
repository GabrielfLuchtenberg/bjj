import { useEffect, useState } from 'react';
import { setTheme, themePreference, type ThemePreference } from '../theme';
import { Button } from './ui/button';

export function ThemeSwitch() {
    const [preference, setPreference] = useState<ThemePreference>('system');
    const [systemDark, setSystemDark] = useState(false);

    useEffect(() => {
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const updateSystem = () => setSystemDark(media.matches);
        updateSystem();
        setPreference(themePreference());
        media.addEventListener('change', updateSystem);
        return () => media.removeEventListener('change', updateSystem);
    }, []);

    const dark = preference === 'system' ? systemDark : preference === 'dark';

    function changeTheme(theme: 'light' | 'dark') {
        setTheme(theme);
        setPreference(theme);
    }

    return (
        <Button
            type="button"
            variant="ghost"
            role="switch"
            aria-checked={dark}
            aria-label="Dark mode"
            title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-10 px-0!"
            onClick={() => changeTheme(dark ? 'light' : 'dark')}
        >
            <svg
                aria-hidden="true"
                className="size-5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                {dark ? (
                    <>
                        <circle cx="12" cy="12" r="4" />
                        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42" />
                    </>
                ) : (
                    <path d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z" />
                )}
            </svg>
        </Button>
    );
}
