// "Recently deleted (N)" at the bottom of the Task Pool, closed until clicked.
// Restore puts a task back; "Delete forever" and "Empty bin" ask first (they can't be undone).
import { useState } from 'react';
import { sortBin } from '../../logic/bin';
import { useAppData } from '../../state/useAppData';
import type { DeletedTask } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { ConfirmDelete } from '../task-detail/ConfirmDelete';
import { DeletedTaskRow } from './DeletedTaskRow';
import pool from './TaskPoolPanel.module.css';
import styles from './RecentlyDeleted.module.css';

/** What "Are you sure?" is about: one task, or the whole bin. */
type Confirming = DeletedTask | 'all' | null;

export function RecentlyDeleted() {
  const { deletedTasks, today, restoreDeletedTask, deleteForever } = useAppData();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState<Confirming>(null);
  const [busy, setBusy] = useState(false);
  if (deletedTasks.length === 0) return null;
  const items = sortBin(deletedTasks);

  async function confirm() {
    if (!confirming) return;
    setBusy(true);
    await deleteForever(confirming === 'all' ? items.map((d) => d.task.id) : [confirming.task.id]);
    setBusy(false);
    setConfirming(null);
  }

  const count = items.length;
  const question =
    confirming === 'all'
      ? // "Delete 1 task …" for one; "Delete all 3 tasks …" for more.
        `Delete ${count === 1 ? '1 task' : `all ${count} tasks`} in Recently deleted forever? This can't be undone.`
      : `Delete '${confirming?.task.title}' forever? This can't be undone.`;

  return (
    <section className={pool.section} aria-label="Recently deleted">
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span aria-hidden="true">{open ? '▾' : '▸'}</span> 🗑️ Recently deleted ({count})
      </button>
      {open && (
        <>
          <p className={styles.help}>Deleted tasks can be restored for 30 days.</p>
          <div>
            <Button variant="danger" onClick={() => setConfirming('all')}>
              Empty bin
            </Button>
          </div>
          <ul className={pool.list}>
            {items.map((item) => (
              <DeletedTaskRow
                key={item.task.id}
                item={item}
                today={today}
                onRestore={() => void restoreDeletedTask(item.task.id)}
                onDeleteForever={() => setConfirming(item)}
              />
            ))}
          </ul>
        </>
      )}
      {confirming && (
        <Modal
          title={confirming === 'all' ? 'Empty bin?' : 'Delete forever?'}
          onClose={() => setConfirming(null)}
        >
          <ConfirmDelete
            message={question}
            confirmLabel={confirming === 'all' ? 'Empty bin' : 'Delete forever'}
            busy={busy}
            onCancel={() => setConfirming(null)}
            onConfirm={() => void confirm()}
          />
        </Modal>
      )}
    </section>
  );
}
