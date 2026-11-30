import type { BoardView } from '../../types';
import styles from './BoardViewToggle.module.css';

interface Props {
  value: BoardView;
  onChange: (view: BoardView) => void;
}

const OPTIONS: { view: BoardView; label: string; icon: string }[] = [
  { view: 'cards', label: 'Cards', icon: '▦' },
  { view: 'list', label: 'List', icon: '☰' },
];

/** Small "Cards | List" switch on the right of the toolbar row. The choice is saved in settings. */
export function BoardViewToggle({ value, onChange }: Props) {
  return (
    <div className={styles.toggle} role="group" aria-label="Board view">
      {OPTIONS.map(({ view, label, icon }) => (
        <button
          key={view}
          type="button"
          aria-pressed={value === view}
          className={styles.option}
          onClick={() => onChange(view)}
        >
          <span aria-hidden="true">{icon}</span> <span className={styles.label}>{label}</span>
        </button>
      ))}
    </div>
  );
}
