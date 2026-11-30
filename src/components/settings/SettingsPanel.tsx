// The ⚙ Settings popup: three separate cards, in this order (DESIGN.md decision 77):
// 🎨 Appearance, 🎉 Sounds, 💾 Backup — then where your data is kept.
import { Modal } from '../common/Modal';
import { AppearanceSettings } from './AppearanceSettings';
import { BackupSection } from './BackupSection';
import { SettingsCard } from './SettingsCard';
import { SoundSettings } from './SoundSettings';
import styles from './SettingsPanel.module.css';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Settings" onClose={onClose} variant="sheet">
      <div className={styles.panel}>
        <SettingsCard id="appearance" icon="🎨" title="Appearance">
          <AppearanceSettings />
        </SettingsCard>
        <SettingsCard id="sounds" icon="🎉" title="Sounds (celebration)">
          <SoundSettings />
        </SettingsCard>
        <SettingsCard id="backup" icon="💾" title="Backup">
          <BackupSection />
        </SettingsCard>
        <p className={styles.note}>
          🔒 Your data is saved only in this browser — use Export backup regularly.
        </p>
      </div>
    </Modal>
  );
}
