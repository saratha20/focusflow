import type { TabId } from '../../types';
import { Logo } from './Logo';
import { NavTabs } from './NavTabs';
import styles from './Header.module.css';

interface Props {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

/** White bar at the top of every tab. "Task Pool" and "Add to pool" buttons arrive in Sprint 1. */
export function Header({ activeTab, onTabChange }: Props) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Logo />
        <NavTabs activeTab={activeTab} onTabChange={onTabChange} />
        <div className={styles.spacer} />
      </div>
    </header>
  );
}
