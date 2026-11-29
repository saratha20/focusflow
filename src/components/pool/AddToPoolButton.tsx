import styles from './HeaderButtons.module.css';

const PlusIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

/** Navy "+ Add to pool" button in the header (laptops). Shortcut: press N. */
export function AddToPoolButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className={styles.add}
      onClick={onClick}
      aria-keyshortcuts="N"
      title="Add to pool (shortcut: N)"
    >
      <PlusIcon />
      Add to pool
    </button>
  );
}

/** Round floating "+" button in the bottom-right corner (phones), above the tab bar. */
export function FloatingAddButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={styles.fab} onClick={onClick} aria-label="Add to pool">
      <PlusIcon />
    </button>
  );
}
