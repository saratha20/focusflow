// The ⚙ Settings popup. For now: sound settings and where your data is kept.
// (Name, Export/Import backup come in a later sprint.)
import { Modal } from '../common/Modal';
import { SoundSettings } from './SoundSettings';
import styles from './SettingsPanel.module.css';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Settings" onClose={onClose}>
      <div className={styles.panel}>
        <SoundSettings />
        <p className={styles.note}>
          🔒 Your data is saved only in this browser. Backup and restore are coming soon.
        </p>
      </div>
    </Modal>
  );
}
