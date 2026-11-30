import type { ReactNode } from 'react';
import styles from './TaskBits.module.css';

interface Props {
  title: string;
  selected: boolean;
  onSelect: () => void;
  className?: string;
  children: ReactNode;
}

/**
 * The task's name as a real button that covers the WHOLE card / row (an invisible layer, see
 * TaskBits.module.css), so a click anywhere on the card selects it, and keyboard users reach it
 * with Tab and press Enter or Space. The ✏️ and ⠿ buttons sit above that layer.
 */
export function SelectTaskButton({ title, selected, onSelect, className, children }: Props) {
  return (
    <button
      type="button"
      className={`${styles.select} ${className ?? ''}`}
      aria-pressed={selected}
      aria-label={`Select ${title}`}
      onClick={onSelect}
    >
      {children}
    </button>
  );
}
