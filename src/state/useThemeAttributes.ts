// Puts the chosen colour theme and the "Sticky-note look" on the <html> element, so every
// colour in tokens.css switches at once (no reload). Called once, in App.
import { useEffect } from 'react';
import type { ThemeName } from '../types';

export function useThemeAttributes(theme: ThemeName, stickyNoteLook: boolean): void {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme; // tokens.css: [data-theme='vibrant'] { … }
    if (stickyNoteLook) root.dataset.stickyNotes = 'on';
    else delete root.dataset.stickyNotes;
  }, [theme, stickyNoteLook]);
}
