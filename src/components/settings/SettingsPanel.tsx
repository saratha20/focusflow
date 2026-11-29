// The ⚙ Settings popup: sound settings, backup, and where your data is kept.
// (Changing your name comes in a later sprint.)
import { Modal } from '../common/Modal';
import { BackupSection } from './BackupSection';
import { SoundSettings } from './SoundSettings';
import styles from './SettingsPanel.module.css';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Settings" onClose={onClose}>
      <div className={styles.panel}>
        <SoundSettings />
        <BackupSection />
        <p className={styles.note}>
          🔒 Your data is saved only in this browser — use Export backup regularly.
        </p>
      </div>
    </Modal>
  );
}
