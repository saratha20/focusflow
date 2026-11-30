import type { Category } from '../../types';
import styles from './CategoryPill.module.css';

/** Small coloured label: teal "Personal" or purple "Official". */
export function CategoryPill({ category }: { category: Category }) {
  return (
    <span className={`${styles.pill} ${styles[category]}`}>
      {category === 'personal' ? 'Personal' : 'Official'}
    </span>
  );
}
