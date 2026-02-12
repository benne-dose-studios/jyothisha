'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { get, set } from 'idb-keyval';

type Theme = 'light' | 'sepia' | 'dark';

interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_KEY = 'bj-app-theme';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setThemeState] = useState<Theme>('light');

    // Load saved theme
    useEffect(() => {
        get(THEME_KEY).then((saved) => {
            if (saved && ['light', 'sepia', 'dark'].includes(saved)) {
                setThemeState(saved as Theme);
            }
        });
    }, []);

    // Apply theme to document
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
    }, [theme]);

    const setTheme = useCallback((newTheme: Theme) => {
        setThemeState(newTheme);
        set(THEME_KEY, newTheme);
    }, []);

    const cycleTheme = useCallback(() => {
        setThemeState((current) => {
            const next = current === 'light' ? 'sepia' : current === 'sepia' ? 'dark' : 'light';
            set(THEME_KEY, next);
            return next;
        });
    }, []);

    return (
        <ThemeContext.Provider value={{ theme, setTheme, cycleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
