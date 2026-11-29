import type { TabId } from '../../types';
import { AddToPoolButton } from '../pool/AddToPoolButton';
import { TaskPoolButton } from '../pool/TaskPoolButton';
import { Logo } from './Logo';
import { NavTabs } from './NavTabs';
import styles from './Header.module.css';

interface Props {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  poolCount: number;
  onOpenPool: () => void;
  onAddTask: () => void;
}

/** White bar at the top of every tab: logo, tabs, Task Pool and Add to pool. */
export function Header({ activeTab, onTabChange, poolCount, onOpenPool, onAddTask }: Props) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Logo />
        <NavTabs activeTab={activeTab} onTabChange={onTabChange} />
        <div className={styles.spacer} />
        <TaskPoolButton count={poolCount} onClick={onOpenPool} />
        <AddToPoolButton onClick={onAddTask} />
      </div>
    </header>
  );
}
