import styles from './TaskBits.module.css';

/** ✏️ on each card / row: opens Task details (clicking the card itself now selects it). */
export function EditTaskButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className={styles.iconButton}
      onClick={onClick}
      aria-label={`Edit ${title}`}
      title="Edit details"
    >
      <span aria-hidden="true">✏️</span>
    </button>
  );
}
