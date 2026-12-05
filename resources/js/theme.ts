export type ThemePreference = 'system' | 'light' | 'dark';

const themeKey = 'mat-journal-theme';

export function themePreference(): ThemePreference {
    const theme = document.documentElement.dataset.theme;
    return theme === 'light' || theme === 'dark' ? theme : 'system';
}

function applyTheme(theme: ThemePreference) {
    if (theme === 'system') {
        delete document.documentElement.dataset.theme;
    } else {
        document.documentElement.dataset.theme = theme;
    }
}

export function initializeTheme() {
    if (typeof document === 'undefined') return;
    try {
        const stored = localStorage.getItem(themeKey);
        applyTheme(stored === 'light' || stored === 'dark' ? stored : 'system');
    } catch {
        applyTheme('system');
    }
}

export function setTheme(theme: 'light' | 'dark') {
    applyTheme(theme);
    try {
        localStorage.setItem(themeKey, theme);
    } catch {
        // Keep the preference for this page when storage is unavailable.
    }
}
