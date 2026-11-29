import type { Priority } from '../../types';
import styles from './PriorityBadge.module.css';

/**
 * Priority badge. The three levels differ by SHAPE, FILL and ICON, not just colour:
 * - High: solid red pill, white bold "HIGH", ▲, slightly bigger
 * - Medium: light yellow pill with a thin border, dark brown "Medium", ●
 * - Low: grey outline pill, grey "Low", ▼
 */
const BADGES: Record<Priority, { icon: string; label: string }> = {
  high: { icon: '▲', label: 'HIGH' },
  medium: { icon: '●', label: 'Medium' },
  low: { icon: '▼', label: 'Low' },
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { icon, label } = BADGES[priority];
  return (
    <span className={`${styles.badge} ${styles[priority]}`}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      {label}
      <span className={styles.srOnly}> priority</span>
    </span>
  );
}
