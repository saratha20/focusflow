import type { TabId } from '../../types';
import styles from './NavTabs.module.css';

const TABS: { id: TabId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'habits', label: 'Habits' },
  { id: 'productivity', label: 'Productivity' },
];

interface Props {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

/** Today / Habits / Productivity switcher. A pill in the header on laptops, a bottom bar on phones. */
export function NavTabs({ activeTab, onTabChange }: Props) {
  return (
    <nav aria-label="Main" className={styles.nav}>
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={tab.id === activeTab ? `${styles.tab} ${styles.active}` : styles.tab}
          aria-current={tab.id === activeTab ? 'page' : undefined}
          onClick={() => onTabChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
