import { formatShortDate } from '../../logic/dates';
import { useAppData } from '../../state/useAppData';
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

/**
 * Today / Habits / Productivity switcher. A pill in the header on laptops, a bottom bar on phones.
 * The Today tab also shows the date on the same line: "Today · 30 Nov" (the app's date, so a
 * ?today= test link shows the pretend date). Very narrow phones show just "Today".
 */
export function NavTabs({ activeTab, onTabChange }: Props) {
  const { today } = useAppData();
  const shortDate = formatShortDate(today);
  return (
    <nav aria-label="Main" className={styles.nav}>
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={tab.id === activeTab ? `${styles.tab} ${styles.active}` : styles.tab}
          aria-current={tab.id === activeTab ? 'page' : undefined}
          onClick={() => onTabChange(tab.id)}
          aria-label={tab.id === 'today' ? `Today, ${shortDate}` : undefined}
        >
          {tab.label}
          {tab.id === 'today' && (
            <span className={styles.date} aria-hidden="true">
              <span className={styles.dot}> · </span>
              {shortDate}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}
