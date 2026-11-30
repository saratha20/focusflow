import type { TabId } from '../../types';
import { AddTaskButton } from '../pool/AddTaskButton';
import { TaskPoolButton } from '../pool/TaskPoolButton';
import { HeaderQuote } from './HeaderQuote';
import { Logo } from './Logo';
import { NavTabs } from './NavTabs';
import styles from './Header.module.css';

interface Props {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  poolCount: number;
  onOpenPool: () => void;
  onAddTask: () => void;
  onOpenSettings: () => void;
}

/** White bar at the top of every tab: logo, tabs, daily quote, Task Pool, Add task and ⚙. */
export function Header(props: Props) {
  const { activeTab, onTabChange, poolCount, onOpenPool, onAddTask, onOpenSettings } = props;
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Logo />
        <NavTabs activeTab={activeTab} onTabChange={onTabChange} />
        {/* The free space between the tabs and Task Pool; the daily quote sits in its middle. */}
        <div className={styles.spacer}>
          <HeaderQuote />
        </div>
        <TaskPoolButton count={poolCount} onClick={onOpenPool} />
        <AddTaskButton onClick={onAddTask} />
        <button
          type="button"
          className={styles.settings}
          onClick={onOpenSettings}
          aria-label="Settings"
          title="Settings"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>
    </header>
  );
}
