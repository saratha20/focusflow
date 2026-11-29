import { useContext } from 'react';
import { BackupContext, type BackupState } from './backup';

/** Gives a component access to backups. Must be used inside <BackupProvider>. */
export function useBackup(): BackupState {
  const backup = useContext(BackupContext);
  if (!backup) throw new Error('useBackup must be used inside <BackupProvider>');
  return backup;
}
