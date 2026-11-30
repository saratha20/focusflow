import { createContext } from 'react';

export interface Notice {
  message: string;
  action?: { label: string; onClick: () => void };
  durationMs?: number;
}

/** Shows a short message at the bottom of the screen (a newer one replaces the older one). */
export const NoticeContext = createContext<((notice: Notice) => void) | null>(null);
